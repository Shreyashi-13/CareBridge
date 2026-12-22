import json
from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session
from auth import hash_password
from models import (
    Appointment,
    CareTask,
    CaregiverAlert,
    CaregiverLink,
    HealthJournalEntry,
    HealthMetric,
    MedicalRecord,
    PatientProfile,
    User,
)

SEED_METRICS = [
    # (days_ago, systolic, diastolic, hr, glucose, weight, sleep)
    (6, 122, 80, 72, 95, 68.2, 7.2),
    (5, 124, 82, 75, 98, 68.0, 6.8),
    (4, 119, 79, 70, 92, 67.9, 7.5),
    (3, 126, 83, 78, 104, 68.3, 6.2),
    (2, 121, 81, 71, 96, 67.8, 7.8),
    (1, 118, 78, 68, 91, 67.5, 8.1),
    (0, 120, 80, 72, 94, 67.6, 7.6),
]


def seed_metrics_for_profile(db: Session, patient_id: int):
    """Create one week of sample metrics for a profile if it has none."""
    if db.query(HealthMetric).filter(HealthMetric.patient_id == patient_id).first():
        return
    today = date.today()
    for days_ago, sys, dia, hr, glucose, weight, sleep in SEED_METRICS:
        db.add(
            HealthMetric(
                patient_id=patient_id,
                metric_date=(today - timedelta(days=days_ago)).isoformat(),
                systolic=sys,
                diastolic=dia,
                heart_rate=hr,
                glucose=glucose,
                weight=weight,
                sleep_hours=sleep,
            )
        )
    db.commit()


def seed_database(db: Session):
    if db.query(User).first():
        return

    patient_user = User(
        email="johnathan@carebridge.ai",
        password_hash=hash_password("patient123"),
        full_name="Johnathan Doe",
        role="patient",
        email_verified=True,
    )
    db.add(patient_user)
    db.flush()

    profile = PatientProfile(
        user_id=patient_user.id,
        name="Johnathan Doe",
        age=42,
        blood_group="O Positive (O+)",
        conditions=json.dumps(["Essential Hypertension", "Type 2 Diabetes"]),
        allergies=json.dumps(["Penicillin", "Sulfa Drugs"]),
        medications=json.dumps(["Lisinopril 10mg", "Metformin 500mg", "Atorvastatin 20mg"]),
        adherence_score=50,
        latest_bp="120/80 mmHg",
        latest_hr=72,
        caregiver_name="Eleanor Doe",
        caregiver_relation="Spouse & Primary Health Guardian",
        caregiver_phone="+1 (555) 392-8190",
        invite_code="JOHN2026",
    )
    db.add(profile)
    db.flush()

    caregiver_user = User(
        email="eleanor@carebridge.ai",
        password_hash=hash_password("caregiver123"),
        full_name="Eleanor Doe",
        role="caregiver",
        linked_patient_id=profile.id,
        email_verified=True,
    )
    db.add(caregiver_user)
    db.flush()
    db.add(
        CaregiverLink(
            caregiver_user_id=caregiver_user.id,
            patient_id=profile.id,
            relation="Spouse & Primary Health Guardian",
        )
    )

    today = date.today().isoformat()
    tasks = [
        CareTask(
            patient_id=profile.id,
            title="Lisinopril 10mg (Morning)",
            category="medication",
            time_slot="08:00 AM",
            last_completed_date=today,
            open_fda_verified=True,
            fda_summary="ACE inhibitor for essential hypertension. Verified via OpenFDA.",
        ),
        CareTask(
            patient_id=profile.id,
            title="Metformin 500mg (With Breakfast)",
            category="medication",
            time_slot="08:30 AM",
            last_completed_date=today,
            open_fda_verified=True,
            fda_summary="First-line biguanide for glycemic control. Verified via OpenFDA.",
        ),
        CareTask(
            patient_id=profile.id,
            title="30-Min Brisk Walk & Hydration (2.5L)",
            category="lifestyle",
            time_slot="10:30 AM",
        ),
        CareTask(
            patient_id=profile.id,
            title="Atorvastatin 20mg (Evening)",
            category="medication",
            time_slot="08:00 PM",
            open_fda_verified=False,
        ),
    ]
    db.add_all(tasks)

    journal = [
        HealthJournalEntry(
            patient_id=profile.id,
            mood="Good",
            symptoms=json.dumps(["None"]),
            severity=1,
            bp="120/80",
            heart_rate=72,
            water_intake_liters=2.4,
            notes="Feeling steady after morning walk and breakfast.",
            created_at=datetime.utcnow() - timedelta(hours=8),
        ),
        HealthJournalEntry(
            patient_id=profile.id,
            mood="Fatigued",
            symptoms=json.dumps(["Mild Fatigue"]),
            severity=2,
            bp="124/82",
            heart_rate=76,
            water_intake_liters=2.0,
            notes="Afternoon screen fatigue, hydrated with 500ml water.",
            created_at=datetime.utcnow() - timedelta(hours=2),
        ),
    ]
    db.add_all(journal)

    records = [
        MedicalRecord(
            patient_id=profile.id,
            title="Comprehensive Metabolic Panel (CMP)",
            record_type="Lab Report",
            provider="CareBridge Diagnostics",
            date_label="Oct 14, 2026",
            summary="Fasting glucose 108 mg/dL, Potassium 4.2 mEq/L, eGFR > 90.",
        ),
        MedicalRecord(
            patient_id=profile.id,
            title="Cardiology ECG & Echo Review",
            record_type="Imaging / ECG",
            provider="Dr. Elena Vance, MD",
            date_label="Sep 28, 2026",
            summary="Normal sinus rhythm, LVEF 62%, no acute ischemic changes.",
        ),
    ]
    db.add_all(records)

    now = datetime.now()
    appointments = [
        Appointment(
            patient_id=profile.id,
            doctor_name="Dr. Elena Vance",
            specialty="Cardiology",
            scheduled_at=(now + timedelta(days=1)).replace(hour=10, minute=30, second=0, microsecond=0),
            date_label="Tomorrow",
            time_label="10:30 AM",
            mode="Telehealth",
            status="Confirmed",
        ),
        Appointment(
            patient_id=profile.id,
            doctor_name="Dr. Marcus Thorne",
            specialty="Endocrinology",
            scheduled_at=(now + timedelta(days=7)).replace(hour=14, minute=0, second=0, microsecond=0),
            date_label="Next week",
            time_label="02:00 PM",
            mode="In-Clinic",
            status="Confirmed",
        ),
    ]
    db.add_all(appointments)

    alerts = [
        CaregiverAlert(
            patient_id=profile.id,
            title="Morning Medication Verified",
            message="Johnathan logged Lisinopril 10mg. OpenFDA database cross-checked successfully.",
            severity="success",
        ),
        CaregiverAlert(
            patient_id=profile.id,
            title="Daily Vital Check Completed",
            message="Resting Blood Pressure measured at 120/80 mmHg (Normal Envelope).",
            severity="info",
        ),
    ]
    db.add_all(alerts)

    seed_metrics_for_profile(db, profile.id)
    db.commit()
