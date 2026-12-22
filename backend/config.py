from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "CareBridge AI API"
    DATABASE_URL: str = "sqlite:///./carebridge.db"
    SECRET_KEY: str = "dev-only-change-this-secret-key"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    # Comma separated list of allowed frontend origins
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    FRONTEND_URL: str = "http://127.0.0.1:5173"
    # Folder for uploaded medical record files, relative to the backend folder.
    UPLOAD_DIR: str = "uploads"
    # Create the demo patient/caregiver accounts on first start. Turn off on a public server.
    SEED_DEMO_DATA: bool = True

    # AI providers. Primary model is Gemini 3.1 Flash Lite; others are fallbacks.
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.1-flash-lite"
    GEMINI_FALLBACK_MODELS: str = "gemini-3.5-flash-lite,gemini-flash-lite-latest,gemini-2.5-flash,gemini-flash-latest"
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"

    # Email delivery (for verification, password reset and caregiver alerts).
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""

    # SMS delivery (Twilio or Sent). Leave empty to skip SMS.
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_FROM_NUMBER: str = ""
    SENT_API_KEY: str = ""
    SENT_PROJECT_ID: str = ""

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
