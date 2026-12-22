from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="patient")  # "patient" | "caregiver"
    # Kept as the primary patient for old rows. New links live in caregiver_links.
    linked_patient_id = Column(Integer, nullable=True)
    email_verified = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class PatientProfile(Base):
    __tablename__ = "patient_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    name = Column(String(255), nullable=False)
    age = Column(Integer, default=42)
    blood_group = Column(String(32), default="O Positive (O+)")
    conditions = Column(Text, default='["Essential Hypertension", "Type 2 Diabetes"]')
    allergies = Column(Text, default='["Penicillin", "Sulfa Drugs"]')
    medications = Column(Text, default='["Lisinopril 10mg", "Metformin 500mg", "Atorvastatin 20mg"]')
    adherence_score = Column(Integer, default=86)
    latest_bp = Column(String(32), default="120/80 mmHg")
    latest_hr = Column(Integer, default=72)
    caregiver_name = Column(String(255), default="Eleanor Doe")
    caregiver_relation = Column(String(120), default="Spouse & Primary Health Guardian")
    caregiver_phone = Column(String(64), default="+1 (555) 392-8190")
    # Short code a patient shares with a caregiver to link accounts.
    invite_code = Column(String(16), unique=True, index=True, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class CaregiverLink(Base):
    __tablename__ = "caregiver_links"
    __table_args__ = (UniqueConstraint("caregiver_user_id", "patient_id", name="uq_caregiver_patient"),)

    id = Column(Integer, primary_key=True, index=True)
    caregiver_user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=False, index=True)
    relation = Column(String(120), default="Caregiver")
    created_at = Column(DateTime, default=datetime.utcnow)


class CareTask(Base):
    __tablename__ = "care_tasks"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=False)
    title = Column(String(255), nullable=False)
    category = Column(String(64), default="medication")
    time_slot = Column(String(64), default="08:00 AM")
    completed = Column(Boolean, default=False)
    # ISO date (YYYY-MM-DD) on which this daily task was last completed.
    last_completed_date = Column(String(32), nullable=True)
    open_fda_verified = Column(Boolean, default=False)
    fda_summary = Column(Text, nullable=True)


class HealthJournalEntry(Base):
    __tablename__ = "health_journal"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=False)
    mood = Column(String(64), default="Good")
    symptoms = Column(Text, default="[]")
    severity = Column(Integer, default=1)
    bp = Column(String(32), default="120/80")
    heart_rate = Column(Integer, default=72)
    water_intake_liters = Column(Float, default=2.0)
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)


class HealthMetric(Base):
    __tablename__ = "health_metrics"
    __table_args__ = (UniqueConstraint("patient_id", "metric_date", name="uq_metric_day"),)

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=False)
    # ISO date string (YYYY-MM-DD). One row per patient per day.
    metric_date = Column(String(10), nullable=False)
    systolic = Column(Integer, default=120)
    diastolic = Column(Integer, default=80)
    heart_rate = Column(Integer, default=72)
    glucose = Column(Integer, nullable=True)
    weight = Column(Float, nullable=True)
    sleep_hours = Column(Float, nullable=True)


class MedicalRecord(Base):
    __tablename__ = "medical_records"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=False)
    title = Column(String(255), nullable=False)
    record_type = Column(String(64), default="Lab Report")
    provider = Column(String(255), default="CareBridge Diagnostics")
    date_label = Column(String(64), default="Today")
    summary = Column(Text, default="")
    status = Column(String(64), default="Reviewed")
    file_name = Column(String(255), nullable=True)
    stored_name = Column(String(255), nullable=True)
    mime_type = Column(String(120), nullable=True)
    file_size = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=False)
    doctor_name = Column(String(255), nullable=False)
    specialty = Column(String(120), default="Cardiology")
    scheduled_at = Column(DateTime, nullable=True)
    date_label = Column(String(64), nullable=False, default="")
    time_label = Column(String(64), nullable=False, default="")
    mode = Column(String(64), default="Telehealth")
    status = Column(String(64), default="Confirmed")  # Confirmed | Cancelled | Completed
    meeting_link = Column(Text, nullable=True)


class CaregiverAlert(Base):
    __tablename__ = "caregiver_alerts"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    severity = Column(String(32), default="info")  # "info" | "success" | "warning" | "urgent"
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class NotificationDelivery(Base):
    __tablename__ = "notification_deliveries"

    id = Column(Integer, primary_key=True, index=True)
    alert_id = Column(Integer, ForeignKey("caregiver_alerts.id"), nullable=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=False)
    channel = Column(String(16), nullable=False)  # "email" | "sms"
    target = Column(String(255), nullable=False)
    status = Column(String(16), nullable=False)  # "sent" | "failed" | "skipped"
    detail = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
