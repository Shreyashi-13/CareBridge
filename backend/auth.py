from datetime import datetime, timedelta
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session
from config import settings
from database import get_db
from models import CaregiverLink, PatientProfile, User

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict, expires_minutes: int | None = None) -> str:
    to_encode = data.copy()
    minutes = expires_minutes if expires_minutes is not None else settings.ACCESS_TOKEN_EXPIRE_MINUTES
    expire = datetime.utcnow() + timedelta(minutes=minutes)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("purpose"):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

    user = db.query(User).filter(User.email == email).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user


def get_linked_patients(user: User, db: Session) -> list[tuple[PatientProfile, str]]:
    """Return (profile, relation) pairs for a caregiver account."""
    rows = (
        db.query(PatientProfile, CaregiverLink.relation)
        .join(CaregiverLink, CaregiverLink.patient_id == PatientProfile.id)
        .filter(CaregiverLink.caregiver_user_id == user.id)
        .order_by(CaregiverLink.id)
        .all()
    )
    return [(profile, relation) for profile, relation in rows]


def get_primary_patient_id(user: User, db: Session) -> int | None:
    if user.role == "caregiver":
        first = (
            db.query(CaregiverLink.patient_id)
            .filter(CaregiverLink.caregiver_user_id == user.id)
            .order_by(CaregiverLink.id)
            .first()
        )
        return first[0] if first else None
    profile = db.query(PatientProfile).filter(PatientProfile.user_id == user.id).first()
    return profile.id if profile else None


def resolve_patient_profile(user: User, db: Session, patient_id: int | None = None) -> PatientProfile:
    if user.role == "caregiver":
        if patient_id is not None:
            row = (
                db.query(PatientProfile)
                .join(CaregiverLink, CaregiverLink.patient_id == PatientProfile.id)
                .filter(CaregiverLink.caregiver_user_id == user.id, PatientProfile.id == patient_id)
                .first()
            )
            if not row:
                raise HTTPException(status_code=403, detail="You are not linked to this patient")
            return row
        linked = get_linked_patients(user, db)
        if not linked:
            raise HTTPException(status_code=404, detail="No patient linked to this caregiver account yet")
        return linked[0][0]

    profile = db.query(PatientProfile).filter(PatientProfile.user_id == user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Patient profile not found")
    return profile
