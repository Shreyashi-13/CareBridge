"""Lightweight schema updates for existing SQLite databases.

create_all() creates new tables, but it does not add new columns to tables
that already exist. This module adds the missing columns and backfills data.
"""
from datetime import date, datetime, timedelta
import secrets
from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from models import Appointment, CareTask, CaregiverLink, HealthJournalEntry, PatientProfile, User


def _add_column(engine: Engine, table: str, column: str, ddl_type: str):
    inspector = inspect(engine)
    existing = {c["name"] for c in inspector.get_columns(table)}
    if column in existing:
        return
    with engine.begin() as conn:
        conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {ddl_type}"))


def _new_invite_code(db: Session) -> str:
    for _ in range(20):
        code = secrets.token_hex(4).upper()
        if not db.query(PatientProfile).filter(PatientProfile.invite_code == code).first():
            return code
    return secrets.token_hex(5).upper()


def apply_migrations(engine: Engine, db: Session):
    _add_column(engine, "care_tasks", "last_completed_date", "VARCHAR(32)")
    _add_column(engine, "health_journal", "severity", "INTEGER DEFAULT 1")
    _add_column(engine, "health_journal", "water_intake_liters", "FLOAT DEFAULT 2.0")
    _add_column(engine, "appointments", "scheduled_at", "DATETIME")
    _add_column(engine, "medical_records", "status", "VARCHAR(64) DEFAULT 'Reviewed'")
    _add_column(engine, "medical_records", "file_name", "VARCHAR(255)")
    _add_column(engine, "medical_records", "stored_name", "VARCHAR(255)")
    _add_column(engine, "medical_records", "mime_type", "VARCHAR(120)")
    _add_column(engine, "medical_records", "file_size", "INTEGER")
    _add_column(engine, "appointments", "meeting_link", "TEXT")
    _add_column(engine, "patient_profiles", "invite_code", "VARCHAR(16)")
    _add_column(engine, "users", "email_verified", "BOOLEAN DEFAULT 1")

    changed = False
    today = date.today().isoformat()

    # Existing accounts were created before email verification existed.
    for user in db.query(User).filter(User.email_verified.is_(None)).all():
        user.email_verified = True
        changed = True

    # Give every existing patient a shareable invite code.
    for profile in db.query(PatientProfile).filter(PatientProfile.invite_code.is_(None)).all():
        profile.invite_code = _new_invite_code(db)
        changed = True

    # Old task rows only had a boolean. Treat completed rows as done today.
    for task in db.query(CareTask).filter(CareTask.completed.is_(True), CareTask.last_completed_date.is_(None)).all():
        task.last_completed_date = today
        changed = True

    # Old mood values did not match the journal mood list.
    mood_map = {"Calm": "Good", "Slightly Tired": "Fatigued"}
    for entry in db.query(HealthJournalEntry).all():
        if entry.mood in mood_map:
            entry.mood = mood_map[entry.mood]
            changed = True

    # Old appointments had only text labels. Give them real timestamps.
    now = datetime.now()
    offset_days = 1
    for appt in db.query(Appointment).filter(Appointment.scheduled_at.is_(None)).order_by(Appointment.id).all():
        appt.scheduled_at = (now + timedelta(days=offset_days)).replace(hour=10, minute=30, second=0, microsecond=0)
        appt.date_label = appt.scheduled_at.strftime("%b %d, %Y")
        appt.time_label = appt.scheduled_at.strftime("%I:%M %p").lstrip("0")
        offset_days += 3
        changed = True

    # Older telehealth bookings had no video room. Give them a real Jitsi room.
    for appt in db.query(Appointment).filter(Appointment.mode == "Telehealth", Appointment.meeting_link.is_(None)).all():
        appt.meeting_link = f"https://meet.jit.si/CareBridge-{appt.patient_id}-{secrets.token_hex(4)}"
        changed = True

    # Move legacy single patient links into the caregiver_links table.
    for user in db.query(User).filter(User.role == "caregiver", User.linked_patient_id.isnot(None)).all():
        exists = (
            db.query(CaregiverLink)
            .filter(
                CaregiverLink.caregiver_user_id == user.id,
                CaregiverLink.patient_id == user.linked_patient_id,
            )
            .first()
        )
        if not exists:
            profile = db.query(PatientProfile).filter(PatientProfile.id == user.linked_patient_id).first()
            if profile:
                db.add(
                    CaregiverLink(
                        caregiver_user_id=user.id,
                        patient_id=profile.id,
                        relation=profile.caregiver_relation or "Caregiver",
                    )
                )
                changed = True

    if changed:
        db.commit()
