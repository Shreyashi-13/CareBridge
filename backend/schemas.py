from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator

MoodType = Literal["Energetic", "Good", "Neutral", "Fatigued", "Unwell"]
RoleType = Literal["patient", "caregiver"]


def _clean_email(v: str) -> str:
    v = v.strip().lower()
    if "@" not in v or "." not in v.split("@")[-1]:
        raise ValueError("Enter a valid email address")
    return v


class LoginRequest(BaseModel):
    email: str
    password: str
    role: Optional[RoleType] = None


class RegisterRequest(BaseModel):
    email: str
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=255)
    role: RoleType = "patient"
    # A caregiver must link with the invite code shown on the patient's account.
    invite_code: Optional[str] = Field(default=None, max_length=16)

    @field_validator("email")
    @classmethod
    def email_must_look_valid(cls, v: str) -> str:
        return _clean_email(v)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    full_name: str
    email: str
    patient_id: Optional[int] = None
    email_verified: bool = True


class RegisterResponse(BaseModel):
    status: str = "registered"
    email: str
    message: str
    email_sent: bool = False
    verification_link: Optional[str] = None


class VerifyEmailRequest(BaseModel):
    token: str


class EmailOnlyRequest(BaseModel):
    email: str

    @field_validator("email")
    @classmethod
    def email_must_look_valid(cls, v: str) -> str:
        return _clean_email(v)


class ForgotPasswordResponse(BaseModel):
    message: str
    email_sent: bool = False
    reset_link: Optional[str] = None


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


class AccountUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    email: Optional[str] = None
    current_password: Optional[str] = None
    new_password: Optional[str] = Field(default=None, min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def email_must_look_valid(cls, v: Optional[str]) -> Optional[str]:
        return _clean_email(v) if v else v


class AccountUpdateResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    full_name: str
    email: str
    patient_id: Optional[int] = None
    email_verified: bool = True
    verification_link: Optional[str] = None
    message: str = "Account updated"


class AccountDeleteRequest(BaseModel):
    password: str


class CaregiverLinkRequest(BaseModel):
    invite_code: str = Field(min_length=4, max_length=16)
    relation: str = Field(default="Caregiver", max_length=120)


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    age: Optional[int] = Field(default=None, ge=0, le=130)
    blood_group: Optional[str] = None
    conditions: Optional[List[str]] = None
    allergies: Optional[List[str]] = None
    medications: Optional[List[str]] = None
    caregiver_name: Optional[str] = None
    caregiver_phone: Optional[str] = None


class CareTaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    category: Literal["medication", "measurement", "exercise", "diet", "lifestyle"] = "medication"
    time_slot: str = Field(default="09:00 AM", max_length=64)


class JournalCreate(BaseModel):
    mood: MoodType = "Good"
    symptoms: List[str] = Field(default_factory=list)
    severity: int = Field(default=1, ge=1, le=5)
    bp: str = Field(default="120/80", max_length=32)
    heart_rate: int = Field(default=72, ge=30, le=250)
    water_intake_liters: float = Field(default=2.0, ge=0, le=15)
    glucose: Optional[int] = Field(default=None, ge=20, le=600)
    weight: Optional[float] = Field(default=None, ge=10, le=400)
    sleep_hours: Optional[float] = Field(default=None, ge=0, le=24)
    notes: str = ""

    @field_validator("bp")
    @classmethod
    def bp_must_be_slash_pair(cls, v: str) -> str:
        txt = v.replace("mmHg", "").strip()
        parts = txt.split("/")
        if len(parts) != 2 or not all(p.strip().isdigit() for p in parts):
            raise ValueError("Blood pressure must look like 120/80")
        return txt


class RecordCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    record_type: str = "Lab Report"
    provider: str = "CareBridge Diagnostics"
    date_label: str = "Today"
    summary: str = ""
    status: str = "Reviewed"


class AppointmentCreate(BaseModel):
    doctor_name: str = Field(min_length=1, max_length=255)
    specialty: str = "Cardiology"
    scheduled_at: datetime
    mode: Literal["Telehealth", "In-Clinic"] = "Telehealth"


class AppointmentRescheduleRequest(BaseModel):
    scheduled_at: datetime


class TriageChatRequest(BaseModel):
    query: str = Field(min_length=1, max_length=1000)


class EmergencySOSRequest(BaseModel):
    symptoms: str = "Acute distress / SOS triggered"
    location: str = "Home Residence"
