from contextlib import asynccontextmanager
from datetime import date, datetime, time as dt_time, timedelta
import asyncio
import hashlib
import json
from pathlib import Path
import secrets
import shutil
from urllib.parse import quote

from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from auth import (
    create_access_token,
    get_current_user,
    get_linked_patients,
    get_primary_patient_id,
    hash_password,
    resolve_patient_profile,
    verify_password,
)
from config import settings
from database import Base, SessionLocal, engine, get_db
from migrations import apply_migrations
from models import (
    Appointment,
    CareTask,
    CaregiverAlert,
    CaregiverLink,
    HealthJournalEntry,
    HealthMetric,
    MedicalRecord,
    NotificationDelivery,
    PatientProfile,
    User,
)
from rate_limit import rate_limit
from schemas import (
    AccountDeleteRequest,
    AccountUpdateRequest,
    AccountUpdateResponse,
    AppointmentCreate,
    AppointmentRescheduleRequest,
    CareTaskCreate,
    CaregiverLinkRequest,
    EmailOnlyRequest,
    EmergencySOSRequest,
    ForgotPasswordResponse,
    JournalCreate,
    LoginRequest,
    ProfileUpdateRequest,
    RecordCreate,
    RegisterRequest,
    RegisterResponse,
    ResetPasswordRequest,
    TokenResponse,
    TriageChatRequest,
    VerifyEmailRequest,
)
from seed import seed_database, seed_metrics_for_profile
from services.fda_service import check_drug_safety
from services.groq_service import generate_dr_priya_response
from services.notifications import notify_caregivers, send_email


# --- LIVE SYNC (WebSocket) ---
class ConnectionManager:
    """Keeps WebSocket clients grouped by patient profile id."""

    def __init__(self):
        self.connections: dict[int, set[WebSocket]] = {}
        self.loop: asyncio.AbstractEventLoop | None = None

    async def register(self, ws: WebSocket, patient_ids: list[int]):
        await ws.accept()
        for pid in patient_ids:
            self.connections.setdefault(pid, set()).add(ws)

    def unregister(self, ws: WebSocket):
        for pid in list(self.connections.keys()):
            group = self.connections.get(pid)
            if group and ws in group:
                group.discard(ws)
                if not group:
                    self.connections.pop(pid, None)

    async def broadcast(self, patient_id: int, message: dict):
        for ws in list(self.connections.get(patient_id, set())):
            try:
                await ws.send_json(message)
            except Exception:
                self.connections.get(patient_id, set()).discard(ws)

    def broadcast_threadsafe(self, patient_id: int, message: dict):
        if self.loop is None or not self.loop.is_running():
            return
        future = asyncio.run_coroutine_threadsafe(self.broadcast(patient_id, message), self.loop)
        future.add_done_callback(lambda f: f.cancelled() or f.exception())


manager = ConnectionManager()


def broadcast(patient_id: int, reason: str):
    manager.broadcast_threadsafe(
        patient_id,
        {
            "type": "dashboard_updated",
            "patientId": patient_id,
            "reason": reason,
            "at": datetime.utcnow().isoformat(),
        },
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    manager.loop = asyncio.get_running_loop()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        apply_migrations(engine, db)
        if settings.SEED_DEMO_DATA:
            seed_database(db)
    finally:
        db.close()
    yield
    manager.loop = None


app = FastAPI(title="CareBridge AI Backend", version="1.2.0", lifespan=lifespan)

allowed_origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Helpers ---
def _today_iso() -> str:
    return date.today().isoformat()


def _to_local_naive(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is not None:
        return dt.astimezone().replace(tzinfo=None)
    return dt


def _task_done(task: CareTask) -> bool:
    return task.last_completed_date == _today_iso()


def _adherence(tasks: list[CareTask]) -> int:
    if not tasks:
        return 0
    done = sum(1 for t in tasks if _task_done(t))
    return round(done / len(tasks) * 100)


def _format_date(dt: datetime) -> str:
    return dt.strftime("%b %d, %Y")


def _format_time(dt: datetime) -> str:
    return dt.strftime("%I:%M %p").lstrip("0")


def _split_bp(bp: str) -> tuple[int, int]:
    parts = bp.replace("mmHg", "").strip().split("/")
    return int(parts[0]), int(parts[1])


# --- UPLOADED MEDICAL DOCUMENTS ---
UPLOAD_ROOT = (
    Path(settings.UPLOAD_DIR)
    if Path(settings.UPLOAD_DIR).is_absolute()
    else Path(__file__).resolve().parent / settings.UPLOAD_DIR
) / "records"
ALLOWED_RECORD_TYPES = {
    "pdf": "application/pdf",
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "doc": "application/msword",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}
RECORD_CATEGORIES = ["Lab Report", "Prescription", "Cardiology", "Imaging", "Clinical Summary", "Vaccination"]
MAX_RECORD_BYTES = 50 * 1024 * 1024


def _format_file_size(size: int | None) -> str:
    if not size:
        return "—"
    if size >= 1024 * 1024:
        return f"{size / (1024 * 1024):.1f} MB"
    return f"{max(1, round(size / 1024))} KB"


def _record_payload(r: MedicalRecord) -> dict:
    return {
        "id": r.id,
        "title": r.title,
        "recordType": r.record_type,
        "provider": r.provider,
        "dateLabel": r.date_label,
        "summary": r.summary,
        "status": r.status,
        "fileName": r.file_name,
        "mimeType": r.mime_type,
        "fileSize": r.file_size,
        "fileSizeLabel": _format_file_size(r.file_size),
        "hasFile": bool(r.stored_name),
    }


def _record_path(rec: MedicalRecord) -> Path | None:
    if not rec.stored_name:
        return None
    return UPLOAD_ROOT / str(rec.patient_id) / Path(rec.stored_name).name


def _get_record_for_user(record_id: int, user: User, db: Session) -> MedicalRecord:
    rec = db.query(MedicalRecord).filter(MedicalRecord.id == record_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Record not found")
    if user.role == "patient":
        profile = resolve_patient_profile(user, db)
        if rec.patient_id != profile.id:
            raise HTTPException(status_code=403, detail="This record is not yours")
    else:
        link = (
            db.query(CaregiverLink)
            .filter(CaregiverLink.caregiver_user_id == user.id, CaregiverLink.patient_id == rec.patient_id)
            .first()
        )
        if not link:
            raise HTTPException(status_code=403, detail="You are not linked to this patient")
    return rec


def _new_invite_code(db: Session) -> str:
    for _ in range(20):
        code = secrets.token_hex(4).upper()
        if not db.query(PatientProfile).filter(PatientProfile.invite_code == code).first():
            return code
    return secrets.token_hex(5).upper()


def _ensure_invite_code(profile: PatientProfile, db: Session) -> str:
    if not profile.invite_code:
        profile.invite_code = _new_invite_code(db)
        db.commit()
    return profile.invite_code


def _pwd_sig(user: User) -> str:
    return hashlib.sha256(user.password_hash.encode()).hexdigest()[:16]


def _frontend_link(param: str, token: str) -> str:
    return f"{settings.FRONTEND_URL.rstrip('/')}/?{param}={token}"


def _decode_scoped_token(token: str, purpose: str) -> dict:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        raise HTTPException(status_code=400, detail="This link is invalid or has expired.")
    if payload.get("purpose") != purpose or not payload.get("sub"):
        raise HTTPException(status_code=400, detail="This link is invalid or has expired.")
    return payload


def _send_verification(user: User) -> tuple[str, bool]:
    token = create_access_token({"sub": user.email, "purpose": "verify_email"}, 60 * 24)
    link = _frontend_link("verify_token", token)
    result = send_email(
        user.email,
        "Verify your CareBridge AI email",
        (
            f"Hello {user.full_name},\n\n"
            f"Confirm your CareBridge AI email address with this link:\n{link}\n\n"
            "The link is valid for 24 hours. If you did not create this account, ignore this email.\n"
        ),
    )
    return link, result["status"] == "sent"


def _send_password_reset(user: User) -> tuple[str, bool]:
    token = create_access_token(
        {"sub": user.email, "purpose": "reset_password", "pwd_sig": _pwd_sig(user)},
        30,
    )
    link = _frontend_link("reset_token", token)
    result = send_email(
        user.email,
        "Reset your CareBridge AI password",
        (
            f"Hello {user.full_name},\n\n"
            f"Reset your password with this link:\n{link}\n\n"
            "The link is valid for 30 minutes. If you did not ask for a reset, ignore this email.\n"
        ),
    )
    return link, result["status"] == "sent"


def _auth_payload(user: User, db: Session) -> dict:
    return {
        "access_token": create_access_token({"sub": user.email, "role": user.role}),
        "token_type": "bearer",
        "role": user.role,
        "full_name": user.full_name,
        "email": user.email,
        "patient_id": get_primary_patient_id(user, db),
        "email_verified": bool(user.email_verified),
    }


def _require_patient(user: User) -> None:
    if user.role != "patient":
        raise HTTPException(status_code=403, detail="Only patient accounts can do this")


def _create_alert(
    db: Session,
    profile: PatientProfile,
    title: str,
    message: str,
    severity: str = "info",
    reason: str = "alert",
    send_email_alert: bool = False,
    send_sms_alert: bool = False,
) -> tuple[CaregiverAlert, list[dict]]:
    alert = CaregiverAlert(patient_id=profile.id, title=title, message=message, severity=severity)
    db.add(alert)
    db.flush()
    deliveries: list[dict] = []
    if send_email_alert or send_sms_alert:
        deliveries = notify_caregivers(
            db,
            profile,
            title,
            message,
            alert_id=alert.id,
            send_email_alert=send_email_alert,
            send_sms_alert=send_sms_alert,
        )
    db.commit()
    broadcast(profile.id, reason)
    return alert, deliveries


# --- DOCTOR DIRECTORY & APPOINTMENT SLOTS ---
DOCTORS = [
    {
        "id": "dr-vance",
        "name": "Dr. Elena Vance",
        "specialty": "Cardiology",
        "clinic": "CareBridge Heart Center, Room 4B",
        "slots": ["09:00", "10:30", "14:00", "16:15"],
    },
    {
        "id": "dr-thorne",
        "name": "Dr. Marcus Thorne",
        "specialty": "Endocrinology",
        "clinic": "CareBridge Diabetes Clinic, Room 2A",
        "slots": ["09:30", "11:00", "14:30", "16:30"],
    },
    {
        "id": "dr-mitchell",
        "name": "Dr. Sarah Mitchell",
        "specialty": "Primary Care",
        "clinic": "CareBridge Family Clinic, Room 1C",
        "slots": ["09:00", "11:30", "14:00", "15:45"],
    },
    {
        "id": "dr-kapoor",
        "name": "Dr. Rohan Kapoor",
        "specialty": "General Medicine",
        "clinic": "CareBridge Family Clinic, Room 3A",
        "slots": ["10:00", "12:00", "15:00", "17:00"],
    },
]


def _find_doctor(name: str) -> dict | None:
    return next((d for d in DOCTORS if d["name"].lower() == (name or "").strip().lower()), None)


def _slot_dt(day: date, hhmm: str) -> datetime:
    hour, minute = [int(p) for p in hhmm.split(":")]
    return datetime.combine(day, dt_time(hour=hour, minute=minute))


def _slot_taken(db: Session, doctor_name: str, when: datetime, exclude_id: int | None = None) -> bool:
    rows = (
        db.query(Appointment)
        .filter(Appointment.doctor_name == doctor_name, Appointment.status != "Cancelled")
        .all()
    )
    for row in rows:
        if exclude_id is not None and row.id == exclude_id:
            continue
        if row.scheduled_at and abs((_to_local_naive(row.scheduled_at) - when).total_seconds()) < 60:
            return True
    return False


def _parse_slot_time(slot: str) -> dt_time | None:
    text = (slot or "").strip().replace(".", "")
    for fmt in ("%I:%M %p", "%I %p", "%H:%M"):
        try:
            return datetime.strptime(text, fmt).time()
        except ValueError:
            continue
    return None


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "CareBridge AI FastAPI"}


# --- AUTH ---
@app.post("/api/auth/login", response_model=TokenResponse, dependencies=[Depends(rate_limit("login", 15, 60))])
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.strip().lower()).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if req.role and req.role != user.role:
        raise HTTPException(
            status_code=401,
            detail=f"This account is registered as a {user.role}. Select {user.role} to sign in.",
        )
    if not user.email_verified:
        raise HTTPException(
            status_code=403,
            detail="Email not verified. Open the verification link, or request a new one.",
        )
    return TokenResponse(**_auth_payload(user, db))


@app.post("/api/auth/register", response_model=RegisterResponse, dependencies=[Depends(rate_limit("register", 5, 60))])
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    email = req.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    invited_profile: PatientProfile | None = None
    invitation_relation = "Caregiver"
    if req.role == "caregiver":
        code = (req.invite_code or "").strip().upper()
        if not code:
            raise HTTPException(status_code=400, detail="Enter the patient's invite code to continue")
        invited_profile = db.query(PatientProfile).filter(PatientProfile.invite_code == code).first()
        if not invited_profile:
            raise HTTPException(status_code=400, detail="Invite code not found. Check the code with the patient.")
        invitation_relation = invited_profile.caregiver_relation or "Caregiver"

    user = User(
        email=email,
        password_hash=hash_password(req.password),
        full_name=req.full_name.strip(),
        role=req.role,
        email_verified=False,
        linked_patient_id=None,
    )
    db.add(user)
    db.flush()

    if req.role == "patient":
        profile = PatientProfile(
            user_id=user.id,
            name=req.full_name.strip(),
            adherence_score=0,
            invite_code=_new_invite_code(db),
        )
        db.add(profile)
    elif invited_profile is not None:
        user.linked_patient_id = invited_profile.id
        db.add(
            CaregiverLink(
                caregiver_user_id=user.id,
                patient_id=invited_profile.id,
                relation=invitation_relation,
            )
        )
    db.commit()

    link, email_sent = _send_verification(user)
    return RegisterResponse(
        email=email,
        message=(
            "Account created. Check your email for the verification link."
            if email_sent
            else "Account created. Email delivery is not configured, so use the verification link below."
        ),
        email_sent=email_sent,
        verification_link=None if email_sent else link,
    )


@app.post("/api/auth/verify-email", response_model=TokenResponse)
def verify_email(req: VerifyEmailRequest, db: Session = Depends(get_db)):
    payload = _decode_scoped_token(req.token, "verify_email")
    user = db.query(User).filter(User.email == payload["sub"]).first()
    if not user:
        raise HTTPException(status_code=400, detail="This verification link is no longer valid.")
    user.email_verified = True
    db.commit()
    return TokenResponse(**_auth_payload(user, db))


@app.post(
    "/api/auth/resend-verification",
    response_model=RegisterResponse,
    dependencies=[Depends(rate_limit("resend", 5, 60))],
)
def resend_verification(req: EmailOnlyRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.strip().lower()).first()
    if not user or user.email_verified:
        return RegisterResponse(
            email=req.email,
            message="If the account needs verification, a new link has been sent.",
        )
    link, email_sent = _send_verification(user)
    return RegisterResponse(
        email=user.email,
        message=(
            "A new verification email has been sent."
            if email_sent
            else "Email delivery is not configured, so use the verification link below."
        ),
        email_sent=email_sent,
        verification_link=None if email_sent else link,
    )


@app.post(
    "/api/auth/forgot-password",
    response_model=ForgotPasswordResponse,
    dependencies=[Depends(rate_limit("forgot", 5, 60))],
)
def forgot_password(req: EmailOnlyRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.strip().lower()).first()
    generic = "If this email is registered, a password reset link has been sent."
    if not user:
        return ForgotPasswordResponse(message=generic)
    link, email_sent = _send_password_reset(user)
    return ForgotPasswordResponse(
        message=(
            generic
            if email_sent
            else "Email delivery is not configured, so use the reset link below."
        ),
        email_sent=email_sent,
        reset_link=None if email_sent else link,
    )


@app.post("/api/auth/reset-password", dependencies=[Depends(rate_limit("reset", 5, 60))])
def reset_password(req: ResetPasswordRequest, db: Session = Depends(get_db)):
    payload = _decode_scoped_token(req.token, "reset_password")
    user = db.query(User).filter(User.email == payload["sub"]).first()
    if not user or payload.get("pwd_sig") != _pwd_sig(user):
        raise HTTPException(status_code=400, detail="This reset link is invalid or has already been used.")
    user.password_hash = hash_password(req.new_password)
    db.commit()
    return {"status": "reset", "message": "Password updated. Sign in with your new password."}


# --- ACCOUNT ---
@app.put("/api/account", response_model=AccountUpdateResponse)
def update_account(req: AccountUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    email_changed = False
    if req.email and req.email.strip().lower() != user.email:
        if not req.current_password or not verify_password(req.current_password, user.password_hash):
            raise HTTPException(status_code=400, detail="Enter your current password to change your email.")
        new_email = req.email.strip().lower()
        if db.query(User).filter(User.email == new_email, User.id != user.id).first():
            raise HTTPException(status_code=400, detail="That email is already in use.")
        user.email = new_email
        user.email_verified = False
        email_changed = True

    if req.new_password:
        if not req.current_password or not verify_password(req.current_password, user.password_hash):
            raise HTTPException(status_code=400, detail="Current password is incorrect.")
        user.password_hash = hash_password(req.new_password)

    if req.full_name:
        user.full_name = req.full_name.strip()
        if user.role == "patient":
            profile = db.query(PatientProfile).filter(PatientProfile.user_id == user.id).first()
            if profile:
                profile.name = user.full_name

    db.commit()
    verification_link = None
    if email_changed and not user.email_verified:
        verification_link, _ = _send_verification(user)

    payload = _auth_payload(user, db)
    return AccountUpdateResponse(
        **payload,
        verification_link=verification_link,
        message=(
            "Account updated. Verify your new email to keep using email login."
            if email_changed
            else "Account updated"
        ),
    )


@app.delete("/api/account")
def delete_account(req: AccountDeleteRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Password is incorrect.")

    if user.role == "patient":
        profile = db.query(PatientProfile).filter(PatientProfile.user_id == user.id).first()
        if profile:
            pid = profile.id
            caregiver_ids = [
                row[0]
                for row in db.query(CaregiverLink.caregiver_user_id)
                .filter(CaregiverLink.patient_id == pid)
                .all()
            ]
            for model in (
                NotificationDelivery,
                CaregiverAlert,
                CareTask,
                HealthJournalEntry,
                HealthMetric,
                MedicalRecord,
                Appointment,
                CaregiverLink,
            ):
                db.query(model).filter(model.patient_id == pid).delete(synchronize_session=False)
            shutil.rmtree(UPLOAD_ROOT / str(pid), ignore_errors=True)
            db.flush()
            for caregiver_id in caregiver_ids:
                caregiver = db.query(User).filter(User.id == caregiver_id).first()
                if not caregiver:
                    continue
                nxt = (
                    db.query(CaregiverLink.patient_id)
                    .filter(CaregiverLink.caregiver_user_id == caregiver_id)
                    .order_by(CaregiverLink.id)
                    .first()
                )
                caregiver.linked_patient_id = nxt[0] if nxt else None
            db.delete(profile)
            broadcast(pid, "patient_deleted")
    else:
        db.query(CaregiverLink).filter(CaregiverLink.caregiver_user_id == user.id).delete(synchronize_session=False)

    db.delete(user)
    db.commit()
    return {"status": "deleted"}


# --- FULL DASHBOARD SYNC (used by both Patient & Caregiver tabs) ---
@app.get("/api/dashboard")
def get_dashboard(
    patient_id: int | None = Query(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    linked_patients_payload: list[dict] = []
    if user.role == "caregiver":
        linked = get_linked_patients(user, db)
        for linked_profile, relation in linked:
            linked_tasks = db.query(CareTask).filter(CareTask.patient_id == linked_profile.id).all()
            linked_patients_payload.append(
                {
                    "id": linked_profile.id,
                    "name": linked_profile.name,
                    "age": linked_profile.age,
                    "relation": relation,
                    "adherenceScore": _adherence(linked_tasks),
                }
            )
        if not linked:
            return {
                "viewerRole": "caregiver",
                "viewerName": user.full_name,
                "viewerEmail": user.email,
                "emailVerified": bool(user.email_verified),
                "today": _today_iso(),
                "profile": None,
                "tasks": [],
                "metrics": [],
                "journal": [],
                "records": [],
                "appointments": [],
                "alerts": [],
                "linkedPatients": [],
                "linkedCaregivers": [],
                "inviteCode": None,
            }

    profile = resolve_patient_profile(user, db, patient_id if user.role == "caregiver" else None)
    invite_code = _ensure_invite_code(profile, db) if user.role == "patient" else None

    tasks = db.query(CareTask).filter(CareTask.patient_id == profile.id).order_by(CareTask.time_slot).all()
    journal = (
        db.query(HealthJournalEntry)
        .filter(HealthJournalEntry.patient_id == profile.id)
        .order_by(HealthJournalEntry.created_at.desc())
        .all()
    )
    records = (
        db.query(MedicalRecord)
        .filter(MedicalRecord.patient_id == profile.id)
        .order_by(MedicalRecord.created_at.desc())
        .all()
    )
    appointments = (
        db.query(Appointment)
        .filter(Appointment.patient_id == profile.id)
        .order_by(Appointment.scheduled_at)
        .all()
    )
    alerts = (
        db.query(CaregiverAlert)
        .filter(CaregiverAlert.patient_id == profile.id)
        .order_by(CaregiverAlert.created_at.desc())
        .limit(15)
        .all()
    )
    metrics = (
        db.query(HealthMetric)
        .filter(HealthMetric.patient_id == profile.id)
        .order_by(HealthMetric.metric_date)
        .all()
    )

    adherence = _adherence(tasks)
    if profile.adherence_score != adherence:
        profile.adherence_score = adherence
        db.commit()

    linked_caregivers_payload: list[dict] = []
    if user.role == "patient":
        for link, caregiver in (
            db.query(CaregiverLink, User)
            .join(User, User.id == CaregiverLink.caregiver_user_id)
            .filter(CaregiverLink.patient_id == profile.id)
            .order_by(CaregiverLink.id)
            .all()
        ):
            linked_caregivers_payload.append(
                {
                    "id": caregiver.id,
                    "name": caregiver.full_name,
                    "email": caregiver.email,
                    "relation": link.relation or "Caregiver",
                }
            )

    def date_label(iso: str) -> str:
        try:
            return datetime.strptime(iso, "%Y-%m-%d").strftime("%a")
        except ValueError:
            return iso

    return {
        "viewerRole": user.role,
        "viewerName": user.full_name,
        "viewerEmail": user.email,
        "emailVerified": bool(user.email_verified),
        "today": _today_iso(),
        "inviteCode": invite_code,
        "linkedPatients": linked_patients_payload,
        "linkedCaregivers": linked_caregivers_payload,
        "profile": {
            "id": profile.id,
            "name": profile.name,
            "age": profile.age,
            "bloodGroup": profile.blood_group,
            "conditions": json.loads(profile.conditions or "[]"),
            "allergies": json.loads(profile.allergies or "[]"),
            "medications": json.loads(profile.medications or "[]"),
            "adherenceScore": adherence,
            "latestBp": profile.latest_bp,
            "latestHr": profile.latest_hr,
            "caregiverName": profile.caregiver_name,
            "caregiverRelation": profile.caregiver_relation,
            "caregiverPhone": profile.caregiver_phone,
        },
        "tasks": [
            {
                "id": t.id,
                "title": t.title,
                "category": t.category,
                "timeSlot": t.time_slot,
                "completed": _task_done(t),
                "openFdaVerified": t.open_fda_verified,
                "fdaSummary": t.fda_summary,
            }
            for t in tasks
        ],
        "metrics": [
            {
                "date": date_label(m.metric_date),
                "isoDate": m.metric_date,
                "systolic": m.systolic,
                "diastolic": m.diastolic,
                "heartRate": m.heart_rate,
                "glucose": m.glucose,
                "weight": m.weight,
                "sleepHours": m.sleep_hours,
            }
            for m in metrics
        ],
        "journal": [
            {
                "id": j.id,
                "mood": j.mood,
                "symptoms": json.loads(j.symptoms or "[]"),
                "severity": j.severity,
                "bp": j.bp,
                "heartRate": j.heart_rate,
                "waterIntakeLiters": j.water_intake_liters,
                "notes": j.notes,
                "createdAt": j.created_at.isoformat(),
            }
            for j in journal
        ],
        "records": [_record_payload(r) for r in records],
        "appointments": [
            {
                "id": a.id,
                "doctorName": a.doctor_name,
                "specialty": a.specialty,
                "dateLabel": a.date_label,
                "timeLabel": a.time_label,
                "scheduledAt": _to_local_naive(a.scheduled_at).isoformat() if a.scheduled_at else None,
                "mode": a.mode,
                "status": a.status,
                "meetingLink": a.meeting_link,
                "clinic": (_find_doctor(a.doctor_name) or {}).get("clinic", "CareBridge Clinic"),
            }
            for a in appointments
        ],
        "alerts": [
            {
                "id": al.id,
                "title": al.title,
                "message": al.message,
                "severity": al.severity,
                "isRead": al.is_read,
                "createdAt": al.created_at.isoformat(),
            }
            for al in alerts
        ],
    }


@app.put("/api/profile")
def update_profile(req: ProfileUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    if req.name is not None:
        profile.name = req.name
    if req.age is not None:
        profile.age = req.age
    if req.blood_group is not None:
        profile.blood_group = req.blood_group
    if req.conditions is not None:
        profile.conditions = json.dumps(req.conditions)
    if req.allergies is not None:
        profile.allergies = json.dumps(req.allergies)
    if req.medications is not None:
        profile.medications = json.dumps(req.medications)
    if req.caregiver_name is not None:
        profile.caregiver_name = req.caregiver_name
    if req.caregiver_phone is not None:
        profile.caregiver_phone = req.caregiver_phone

    _create_alert(
        db,
        profile,
        "Patient Profile Updated",
        f"{profile.name}'s clinical profile was updated.",
        severity="info",
        reason="profile_updated",
    )
    return {"status": "updated"}


# --- CAREGIVER LINKING (invite codes, multiple patients) ---
@app.post("/api/caregiver/link")
def link_patient(req: CaregiverLinkRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role != "caregiver":
        raise HTTPException(status_code=403, detail="Only caregiver accounts can link patients")
    code = req.invite_code.strip().upper()
    profile = db.query(PatientProfile).filter(PatientProfile.invite_code == code).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Invite code not found. Check the code with the patient.")

    existing = (
        db.query(CaregiverLink)
        .filter(CaregiverLink.caregiver_user_id == user.id, CaregiverLink.patient_id == profile.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="This patient is already linked to your account.")

    db.add(
        CaregiverLink(
            caregiver_user_id=user.id,
            patient_id=profile.id,
            relation=(req.relation or "Caregiver").strip() or "Caregiver",
        )
    )
    if not user.linked_patient_id:
        user.linked_patient_id = profile.id
    profile.caregiver_name = user.full_name
    profile.caregiver_relation = (req.relation or "Caregiver").strip() or "Caregiver"
    db.add(
        CaregiverAlert(
            patient_id=profile.id,
            title="Caregiver Linked",
            message=f"{user.full_name} joined {profile.name}'s care team.",
            severity="info",
        )
    )
    db.commit()
    broadcast(profile.id, "caregiver_linked")
    return {"status": "linked", "patientId": profile.id, "name": profile.name}


@app.delete("/api/caregiver/patients/{patient_id}")
def unlink_patient(patient_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role != "caregiver":
        raise HTTPException(status_code=403, detail="Only caregiver accounts can unlink patients")
    link = (
        db.query(CaregiverLink)
        .filter(CaregiverLink.caregiver_user_id == user.id, CaregiverLink.patient_id == patient_id)
        .first()
    )
    if not link:
        raise HTTPException(status_code=404, detail="Patient link not found")
    db.delete(link)
    db.flush()
    if user.linked_patient_id == patient_id:
        nxt = (
            db.query(CaregiverLink.patient_id)
            .filter(CaregiverLink.caregiver_user_id == user.id)
            .order_by(CaregiverLink.id)
            .first()
        )
        user.linked_patient_id = nxt[0] if nxt else None
    db.commit()
    broadcast(patient_id, "caregiver_unlinked")
    return {"status": "unlinked"}


@app.post("/api/patient/invite-code/rotate")
def rotate_invite_code(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role != "patient":
        raise HTTPException(status_code=403, detail="Only patient accounts have an invite code")
    profile = resolve_patient_profile(user, db)
    profile.invite_code = _new_invite_code(db)
    db.commit()
    return {"inviteCode": profile.invite_code}


# --- CARE PLAN & OPENFDA ---
@app.post("/api/careplan/tasks")
def add_task(req: CareTaskCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    task = CareTask(
        patient_id=profile.id,
        title=req.title,
        category=req.category,
        time_slot=req.time_slot,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    broadcast(profile.id, "task_added")
    return {"id": task.id, "title": task.title}


@app.post("/api/careplan/tasks/{task_id}/toggle")
def toggle_task(task_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    task = db.query(CareTask).filter(CareTask.id == task_id, CareTask.patient_id == profile.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    today = _today_iso()
    was_done = task.last_completed_date == today
    task.last_completed_date = None if was_done else today
    task.completed = not was_done

    all_tasks = db.query(CareTask).filter(CareTask.patient_id == profile.id).all()
    profile.adherence_score = _adherence(all_tasks)

    if not was_done:
        db.add(
            CaregiverAlert(
                patient_id=profile.id,
                title="Care Task Completed",
                message=f"{profile.name} completed: {task.title}",
                severity="success",
            )
        )
    db.commit()
    broadcast(profile.id, "task_toggled")
    return {"completed": not was_done, "adherenceScore": profile.adherence_score}


@app.get("/api/fda/check")
async def fda_check(drug: str, task_id: int | None = None, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = await check_drug_safety(drug)
    if task_id is not None:
        _require_patient(user)
        profile = resolve_patient_profile(user, db)
        task = db.query(CareTask).filter(CareTask.id == task_id, CareTask.patient_id == profile.id).first()
        if task:
            task.open_fda_verified = bool(result.get("verified"))
            task.fda_summary = result.get("purpose", "Checked with OpenFDA")
            db.commit()
            broadcast(profile.id, "fda_checked")
    return result


# --- JOURNAL & VITALS ---
@app.post("/api/journal")
def add_journal(req: JournalCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    entry = HealthJournalEntry(
        patient_id=profile.id,
        mood=req.mood,
        symptoms=json.dumps(req.symptoms),
        severity=req.severity,
        bp=req.bp,
        heart_rate=req.heart_rate,
        water_intake_liters=req.water_intake_liters,
        notes=req.notes,
    )
    db.add(entry)

    systolic, diastolic = _split_bp(req.bp)
    profile.latest_bp = f"{systolic}/{diastolic} mmHg"
    profile.latest_hr = req.heart_rate

    # Keep one metric row per day so trends come from real saved data.
    today = _today_iso()
    metric = (
        db.query(HealthMetric)
        .filter(HealthMetric.patient_id == profile.id, HealthMetric.metric_date == today)
        .first()
    )
    if not metric:
        metric = HealthMetric(patient_id=profile.id, metric_date=today)
        db.add(metric)
    metric.systolic = systolic
    metric.diastolic = diastolic
    metric.heart_rate = req.heart_rate
    if req.glucose is not None:
        metric.glucose = req.glucose
    if req.weight is not None:
        metric.weight = req.weight
    if req.sleep_hours is not None:
        metric.sleep_hours = req.sleep_hours

    db.commit()
    _create_alert(
        db,
        profile,
        "New Vitals & Journal Logged",
        f"BP: {profile.latest_bp}, HR: {req.heart_rate} bpm, Mood: {req.mood}",
        severity="info",
        reason="journal_added",
    )
    return {"status": "saved"}


# --- MEDICAL RECORDS ---
@app.post("/api/records")
def add_record(req: RecordCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    rec = MedicalRecord(
        patient_id=profile.id,
        title=req.title,
        record_type=req.record_type,
        provider=req.provider,
        date_label=req.date_label,
        summary=req.summary,
        status=req.status,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    broadcast(profile.id, "record_added")
    return {"status": "saved", "id": rec.id}


@app.post("/api/records/upload")
def upload_record(
    file: UploadFile = File(...),
    title: str = Form(""),
    record_type: str = Form("Lab Report"),
    provider: str = Form("Patient Upload"),
    date_label: str = Form(""),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    original_name = Path(file.filename or "document").name.strip() or "document"
    ext = original_name.rsplit(".", 1)[-1].lower() if "." in original_name else ""
    if ext not in ALLOWED_RECORD_TYPES:
        raise HTTPException(status_code=400, detail="Only PDF, JPG, PNG, DOC and DOCX files are supported.")

    folder = UPLOAD_ROOT / str(profile.id)
    stored_name = f"{secrets.token_hex(12)}.{ext}"
    target = folder / stored_name
    size = 0
    try:
        folder.mkdir(parents=True, exist_ok=True)
        with target.open("wb") as out:
            while True:
                chunk = file.file.read(1024 * 1024)
                if not chunk:
                    break
                size += len(chunk)
                if size > MAX_RECORD_BYTES:
                    raise HTTPException(status_code=413, detail="File is larger than 50MB.")
                out.write(chunk)
    except HTTPException:
        target.unlink(missing_ok=True)
        raise
    except Exception:
        target.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail="Could not save the file. Try again.")
    finally:
        file.file.close()

    if size == 0:
        target.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="The selected file is empty.")

    category = record_type.strip() if record_type.strip() in RECORD_CATEGORIES else "Lab Report"
    clean_title = title.strip()[:255] or Path(original_name).stem[:255] or "Medical Document"
    upload_date = date_label.strip()[:64] or _format_date(datetime.now())
    size_label = _format_file_size(size)
    rec = MedicalRecord(
        patient_id=profile.id,
        title=clean_title,
        record_type=category,
        provider=provider.strip()[:255] or "Patient Upload",
        date_label=upload_date,
        summary=(
            f'"{original_name}" ({size_label}) was uploaded on {_format_date(datetime.now())}. '
            "Open the file to read the full document."
        ),
        status="Pending Review",
        file_name=original_name[:255],
        stored_name=stored_name,
        mime_type=ALLOWED_RECORD_TYPES[ext],
        file_size=size,
    )
    db.add(rec)
    db.flush()
    db.add(
        CaregiverAlert(
            patient_id=profile.id,
            title="New Medical Record Uploaded",
            message=f"{profile.name} uploaded {original_name} ({size_label}).",
            severity="info",
        )
    )
    db.commit()
    db.refresh(rec)
    broadcast(profile.id, "record_added")
    return {"status": "uploaded", **_record_payload(rec)}


@app.get("/api/records/{record_id}/file")
def get_record_file(record_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rec = _get_record_for_user(record_id, user, db)
    path = _record_path(rec)
    if path is None or not path.is_file():
        raise HTTPException(status_code=404, detail="The file for this record is not available.")
    download_name = rec.file_name or f"record-{rec.id}{path.suffix}"
    return FileResponse(
        path,
        media_type=rec.mime_type or "application/octet-stream",
        headers={"Content-Disposition": f"inline; filename*=UTF-8''{quote(download_name)}"},
    )


@app.delete("/api/records/{record_id}")
def delete_record(record_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    rec = db.query(MedicalRecord).filter(MedicalRecord.id == record_id, MedicalRecord.patient_id == profile.id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Record not found")
    path = _record_path(rec)
    if path is not None:
        path.unlink(missing_ok=True)
    db.delete(rec)
    db.commit()
    broadcast(profile.id, "record_deleted")
    return {"status": "deleted"}


# --- APPOINTMENTS (doctor list, slots, real telehealth room) ---
@app.get("/api/doctors")
def list_doctors(user: User = Depends(get_current_user)):
    return {
        "doctors": [
            {
                "id": d["id"],
                "name": d["name"],
                "specialty": d["specialty"],
                "clinic": d["clinic"],
                "slots": [_format_time(_slot_dt(date.today(), s)) for s in d["slots"]],
            }
            for d in DOCTORS
        ]
    }


@app.get("/api/appointments/slots")
def appointment_slots(
    doctor_name: str = Query(...),
    date_str: str = Query(..., alias="date"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resolve_patient_profile(user, db)
    doctor = _find_doctor(doctor_name)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    try:
        day = date.fromisoformat(date_str)
    except ValueError:
        raise HTTPException(status_code=400, detail="Choose a valid date")
    if day < date.today():
        raise HTTPException(status_code=400, detail="Choose today or a future date")

    slots = []
    for hhmm in doctor["slots"]:
        when = _slot_dt(day, hhmm)
        available = not _slot_taken(db, doctor["name"], when)
        slots.append(
            {
                "iso": when.isoformat(),
                "time": _format_time(when),
                "available": available,
            }
        )
    return {"doctorName": doctor["name"], "specialty": doctor["specialty"], "clinic": doctor["clinic"], "date": date_str, "slots": slots}


@app.post("/api/appointments")
def add_appointment(req: AppointmentCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    doctor = _find_doctor(req.doctor_name)
    if not doctor:
        raise HTTPException(status_code=400, detail="Select a doctor from the available list.")
    when = _to_local_naive(req.scheduled_at)
    if when is None or when < datetime.now() - timedelta(minutes=1):
        raise HTTPException(status_code=400, detail="Choose a future date and time.")
    if _slot_taken(db, doctor["name"], when):
        raise HTTPException(status_code=409, detail="This slot is already booked. Pick another time.")

    meeting_link = None
    if req.mode == "Telehealth":
        meeting_link = f"https://meet.jit.si/CareBridge-{profile.id}-{secrets.token_hex(4)}"

    appt = Appointment(
        patient_id=profile.id,
        doctor_name=doctor["name"],
        specialty=doctor["specialty"],
        scheduled_at=when,
        date_label=_format_date(when),
        time_label=_format_time(when),
        mode=req.mode,
        status="Confirmed",
        meeting_link=meeting_link,
    )
    db.add(appt)
    db.flush()
    db.add(
        CaregiverAlert(
            patient_id=profile.id,
            title="Appointment Booked",
            message=(
                f"{profile.name} booked {doctor['name']} ({doctor['specialty']}) on "
                f"{_format_date(when)} at {_format_time(when)} ({req.mode})."
            ),
            severity="info",
        )
    )
    db.commit()
    broadcast(profile.id, "appointment_booked")
    return {
        "status": "booked",
        "id": appt.id,
        "scheduledAt": when.isoformat(),
        "meetingLink": meeting_link,
        "clinic": doctor["clinic"] if req.mode == "In-Clinic" else "Video Consultation",
    }


@app.put("/api/appointments/{appointment_id}/reschedule")
def reschedule_appointment(
    appointment_id: int,
    req: AppointmentRescheduleRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    appt = (
        db.query(Appointment)
        .filter(Appointment.id == appointment_id, Appointment.patient_id == profile.id)
        .first()
    )
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.status == "Completed":
        raise HTTPException(status_code=400, detail="Completed appointments cannot be moved.")
    when = _to_local_naive(req.scheduled_at)
    if when is None or when < datetime.now() - timedelta(minutes=1):
        raise HTTPException(status_code=400, detail="Choose a future date and time.")
    if _slot_taken(db, appt.doctor_name, when, exclude_id=appt.id):
        raise HTTPException(status_code=409, detail="This slot is already booked. Pick another time.")
    appt.scheduled_at = when
    appt.date_label = _format_date(when)
    appt.time_label = _format_time(when)
    appt.status = "Confirmed"
    db.add(
        CaregiverAlert(
            patient_id=profile.id,
            title="Appointment Rescheduled",
            message=f"{profile.name} moved {appt.doctor_name} to {_format_date(when)} at {_format_time(when)}.",
            severity="info",
        )
    )
    db.commit()
    broadcast(profile.id, "appointment_rescheduled")
    return {"status": "rescheduled", "scheduledAt": when.isoformat()}


@app.post("/api/appointments/{appointment_id}/cancel")
def cancel_appointment(appointment_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    appt = (
        db.query(Appointment)
        .filter(Appointment.id == appointment_id, Appointment.patient_id == profile.id)
        .first()
    )
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.status == "Completed":
        raise HTTPException(status_code=400, detail="Completed appointments cannot be cancelled.")
    if appt.status == "Cancelled":
        return {"status": "cancelled"}
    appt.status = "Cancelled"
    db.add(
        CaregiverAlert(
            patient_id=profile.id,
            title="Appointment Cancelled",
            message=f"{profile.name} cancelled {appt.doctor_name} ({appt.date_label} at {appt.time_label}).",
            severity="info",
        )
    )
    db.commit()
    broadcast(profile.id, "appointment_cancelled")
    return {"status": "cancelled"}


# --- REMINDERS (in-app + browser notifications) ---
@app.get("/api/reminders")
def get_reminders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = resolve_patient_profile(user, db)
    now = datetime.now()
    today = now.date()
    reminders: list[dict] = []

    tasks = db.query(CareTask).filter(CareTask.patient_id == profile.id).all()
    for task in tasks:
        if _task_done(task):
            continue
        slot_time = _parse_slot_time(task.time_slot)
        if slot_time is None:
            continue
        due_at = datetime.combine(today, slot_time)
        minutes_diff = (due_at - now).total_seconds() / 60
        status = "overdue" if minutes_diff < -20 else "due" if minutes_diff <= 60 else "upcoming"
        reminders.append(
            {
                "id": f"task-{task.id}",
                "type": "medication" if task.category == "medication" else "task",
                "taskId": task.id,
                "title": task.title,
                "time": task.time_slot,
                "dueAt": due_at.isoformat(),
                "status": status,
                "message": (
                    f"{task.title} was due at {task.time_slot}."
                    if status == "overdue"
                    else f"{task.title} is due at {task.time_slot}."
                ),
            }
        )

    appointments = (
        db.query(Appointment)
        .filter(Appointment.patient_id == profile.id, Appointment.status == "Confirmed")
        .all()
    )
    for appt in appointments:
        if not appt.scheduled_at:
            continue
        when = _to_local_naive(appt.scheduled_at)
        delta = (when - now).total_seconds()
        if 0 <= delta <= 24 * 3600:
            reminders.append(
                {
                    "id": f"appt-{appt.id}",
                    "type": "appointment",
                    "title": f"{appt.doctor_name} ({appt.specialty})",
                    "time": _format_time(when),
                    "dueAt": when.isoformat(),
                    "status": "due" if delta <= 3600 else "upcoming",
                    "message": f"{_format_date(when)} at {_format_time(when)} • {appt.mode}",
                }
            )

    reminders.sort(key=lambda r: r["dueAt"])
    return {"now": now.isoformat(), "reminders": reminders}


# --- CAREGIVER LIVE SYNC ---
@app.post("/api/caregiver/sync")
def caregiver_sync(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    tasks = db.query(CareTask).filter(CareTask.patient_id == profile.id).all()
    score = _adherence(tasks)
    alert, deliveries = _create_alert(
        db,
        profile,
        "Live Family Sync",
        (
            f"{profile.name} shared a status update. Adherence today: {score}%. "
            f"Latest BP: {profile.latest_bp}, HR: {profile.latest_hr} bpm."
        ),
        severity="info",
        reason="caregiver_sync",
        send_email_alert=True,
        send_sms_alert=False,
    )
    return {"status": "sent", "caregiverNotified": profile.caregiver_name, "deliveries": deliveries}


# --- DR. PRIYA AI TRIAGE (Gemini primary, Groq/rule fallback) ---
@app.post("/api/triage/chat", dependencies=[Depends(rate_limit("triage", 20, 60))])
async def triage_chat(req: TriageChatRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    result = await generate_dr_priya_response(
        query=req.query,
        patient_name=profile.name,
        conditions=json.loads(profile.conditions or "[]"),
        meds=json.loads(profile.medications or "[]"),
        bp=profile.latest_bp,
        hr=profile.latest_hr,
    )
    if result.get("triageLevel") == "urgent_er":
        _create_alert(
            db,
            profile,
            "URGENT: Dr. Priya ER Escalation",
            f"Patient reported: '{req.query[:80]}'. Immediate attention advised.",
            severity="urgent",
            reason="triage_urgent",
            send_email_alert=True,
            send_sms_alert=True,
        )
    return result


# --- EMERGENCY SOS ---
@app.post("/api/emergency/sos", dependencies=[Depends(rate_limit("sos", 5, 60))])
def trigger_sos(req: EmergencySOSRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_patient(user)
    profile = resolve_patient_profile(user, db)
    _alert, deliveries = _create_alert(
        db,
        profile,
        "EMERGENCY SOS DISPATCHED",
        f"{profile.name} triggered SOS ({req.symptoms}) at {req.location}. Blood group: {profile.blood_group}.",
        severity="urgent",
        reason="sos",
        send_email_alert=True,
        send_sms_alert=True,
    )
    return {"status": "dispatched", "caregiverNotified": profile.caregiver_name, "deliveries": deliveries}


# --- ALERT ACKNOWLEDGEMENT ---
@app.post("/api/alerts/{alert_id}/read")
def mark_alert_read(alert_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    alert = db.query(CaregiverAlert).filter(CaregiverAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    if user.role == "patient":
        profile = resolve_patient_profile(user, db)
        if alert.patient_id != profile.id:
            raise HTTPException(status_code=403, detail="This alert is not yours")
    else:
        link = (
            db.query(CaregiverLink)
            .filter(CaregiverLink.caregiver_user_id == user.id, CaregiverLink.patient_id == alert.patient_id)
            .first()
        )
        if not link:
            raise HTTPException(status_code=403, detail="You are not linked to this patient")
    if not alert.is_read:
        alert.is_read = True
        db.commit()
        broadcast(alert.patient_id, "alert_read")
    return {"status": "read"}


# --- WEBSOCKET LIVE UPDATES ---
@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket, token: str = Query("")):
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("purpose"):
            raise JWTError()
        email = payload.get("sub")
        if not email:
            raise JWTError()
    except JWTError:
        await ws.close(code=4401)
        return

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if not user:
            await ws.close(code=4401)
            return
        if user.role == "caregiver":
            patient_ids = [
                row[0]
                for row in db.query(CaregiverLink.patient_id)
                .filter(CaregiverLink.caregiver_user_id == user.id)
                .all()
            ]
        else:
            profile = db.query(PatientProfile).filter(PatientProfile.user_id == user.id).first()
            patient_ids = [profile.id] if profile else []
    finally:
        db.close()

    await manager.register(ws, patient_ids)
    try:
        while True:
            text = await ws.receive_text()
            if text == "ping":
                await ws.send_json({"type": "pong"})
    except WebSocketDisconnect:
        pass
    finally:
        manager.unregister(ws)


# --- SERVE THE BUILT FRONTEND (single-service deploy) ---
# When a production build exists in ../dist, FastAPI serves it on the same origin.
_dist_dir = Path(__file__).resolve().parent.parent / "dist"
if _dist_dir.is_dir():
    app.mount("/", StaticFiles(directory=str(_dist_dir), html=True), name="frontend")
