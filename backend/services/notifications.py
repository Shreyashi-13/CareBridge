"""Email and SMS delivery.

Every channel is optional. If credentials are missing, the send is reported as
"skipped" with a clear reason so the API and UI stay honest about delivery.
"""
import re
import smtplib
import ssl
from email.message import EmailMessage
import httpx
from sqlalchemy.orm import Session
from config import settings
from models import CaregiverLink, NotificationDelivery, PatientProfile, User


def _clean_phone(phone: str) -> str:
    return re.sub(r"[^\d+]", "", phone or "")


def send_email(to: str, subject: str, body: str) -> dict:
    if not to:
        return {"channel": "email", "target": "", "status": "skipped", "detail": "No email address"}
    if not (settings.SMTP_HOST and settings.SMTP_FROM):
        return {"channel": "email", "target": to, "status": "skipped", "detail": "SMTP is not configured"}
    try:
        msg = EmailMessage()
        msg["From"] = settings.SMTP_FROM
        msg["To"] = to
        msg["Subject"] = subject
        msg.set_content(body)
        port = int(settings.SMTP_PORT or 587)
        if port == 465:
            with smtplib.SMTP_SSL(settings.SMTP_HOST, port, context=ssl.create_default_context(), timeout=15) as server:
                if settings.SMTP_USER:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
        else:
            with smtplib.SMTP(settings.SMTP_HOST, port, timeout=15) as server:
                server.ehlo()
                server.starttls(context=ssl.create_default_context())
                server.ehlo()
                if settings.SMTP_USER:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
        return {"channel": "email", "target": to, "status": "sent", "detail": "Email sent"}
    except Exception as exc:
        return {"channel": "email", "target": to, "status": "failed", "detail": str(exc)[:200]}


def send_sms(to: str, body: str) -> dict:
    phone = _clean_phone(to)
    if not phone:
        return {"channel": "sms", "target": "", "status": "skipped", "detail": "No phone number"}
    if settings.TWILIO_ACCOUNT_SID and settings.TWILIO_AUTH_TOKEN and settings.TWILIO_FROM_NUMBER:
        try:
            url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json"
            resp = httpx.post(
                url,
                data={"From": settings.TWILIO_FROM_NUMBER, "To": phone, "Body": body},
                auth=(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN),
                timeout=15.0,
            )
            if resp.status_code in (200, 201):
                return {"channel": "sms", "target": phone, "status": "sent", "detail": "SMS sent via Twilio"}
            return {
                "channel": "sms",
                "target": phone,
                "status": "failed",
                "detail": resp.text[:200],
            }
        except Exception as exc:
            return {"channel": "sms", "target": phone, "status": "failed", "detail": str(exc)[:200]}
    if settings.SENT_API_KEY and settings.SENT_PROJECT_ID:
        try:
            from sent import SentClient  # optional package: pip install sent-sdk

            client = SentClient(api_key=settings.SENT_API_KEY, project_id=settings.SENT_PROJECT_ID)
            client.sms.send(to=phone, body=body)
            return {"channel": "sms", "target": phone, "status": "sent", "detail": "SMS sent via Sent"}
        except Exception as exc:
            return {"channel": "sms", "target": phone, "status": "failed", "detail": str(exc)[:200]}
    return {"channel": "sms", "target": phone, "status": "skipped", "detail": "SMS provider is not configured"}


def notify_caregivers(
    db: Session,
    profile: PatientProfile,
    title: str,
    message: str,
    alert_id: int | None = None,
    send_email_alert: bool = True,
    send_sms_alert: bool = False,
) -> list[dict]:
    """Send alerts to linked caregivers and record each delivery attempt."""
    results: list[dict] = []

    if send_email_alert:
        emails: list[str] = []
        links = db.query(CaregiverLink).filter(CaregiverLink.patient_id == profile.id).all()
        for link in links:
            caregiver = db.query(User).filter(User.id == link.caregiver_user_id).first()
            if caregiver and caregiver.email and caregiver.email not in emails:
                emails.append(caregiver.email)
        for email in emails:
            results.append(send_email(email, f"[CareBridge] {title}", message))

    if send_sms_alert and profile.caregiver_phone:
        results.append(send_sms(profile.caregiver_phone, f"CareBridge alert: {title}. {message}"))

    for item in results:
        db.add(
            NotificationDelivery(
                alert_id=alert_id,
                patient_id=profile.id,
                channel=item["channel"],
                target=item["target"],
                status=item["status"],
                detail=item["detail"],
            )
        )
    return results
