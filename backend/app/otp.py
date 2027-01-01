import hmac
import logging
import math
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .emailer import EmailConfigurationError, EmailDeliveryError, send_otp_email
from .models import OtpCode, utcnow
from .security import generate_otp, hash_otp

log = logging.getLogger("storyspark.otp")


class OtpError(Exception):
    def __init__(self, status: int, code: str, message: str, retry_after: int | None = None):
        self.status, self.code, self.message, self.retry_after = status, code, message, retry_after


def issue_otp(db: Session, email: str, name: str, purpose: str, *, context: str = "") -> None:
    """Create/replace the OTP for (email, purpose) and email it. Commits on success."""
    if not settings.smtp_configured:
        raise OtpError(503, "email_not_configured", "Email delivery isn't configured on the server yet.")

    now = utcnow()
    row = db.scalar(select(OtpCode).where(OtpCode.email == email, OtpCode.purpose == purpose).with_for_update())
    if row:
        elapsed = (now - row.last_sent_at).total_seconds()
        if elapsed < settings.otp_resend_cooldown_seconds:
            wait = math.ceil(settings.otp_resend_cooldown_seconds - elapsed)
            raise OtpError(429, "cooldown", f"Please wait {wait}s before requesting another code.", wait)
        if now - row.window_start >= timedelta(hours=1):
            row.window_start, row.send_count = now, 0
        if row.send_count >= settings.otp_max_sends_per_hour:
            wait = max(1, math.ceil((row.window_start + timedelta(hours=1) - now).total_seconds()))
            raise OtpError(429, "too_many_codes", "Too many codes requested. Please try again later.", wait)
    else:
        row = OtpCode(email=email, purpose=purpose, window_start=now, send_count=0, code_hash="", expires_at=now)
        db.add(row)

    code = generate_otp()
    row.code_hash = hash_otp(email, purpose, code + context)
    row.expires_at = now + timedelta(minutes=settings.otp_ttl_minutes)
    row.attempts = 0
    row.last_sent_at = now
    row.send_count += 1
    db.flush()

    try:
        send_otp_email(email, name, code, purpose)
    except EmailConfigurationError:
        db.rollback()
        raise OtpError(503, "email_unavailable",
                       "Lernova can't send a code right now. Please contact support.")
    except EmailDeliveryError:
        db.rollback()
        raise OtpError(503, "email_failed", "We couldn't send the email. Please try again in a moment.")
    db.commit()


def check_otp(db: Session, email: str, purpose: str, code: str, *, context: str = "") -> None:
    """Validate a code. On success the row is deleted (caller must commit)."""
    row = db.scalar(select(OtpCode).where(OtpCode.email == email, OtpCode.purpose == purpose).with_for_update())
    if not row:
        raise OtpError(400, "invalid_code", "That code isn't valid. Please request a new one.")
    if row.expires_at < utcnow():
        db.delete(row)
        db.commit()
        raise OtpError(400, "code_expired", "That code has expired. Please request a new one.")
    if row.attempts >= settings.otp_max_attempts:
        raise OtpError(429, "too_many_attempts", "Too many incorrect attempts. Please request a new code.")
    if not hmac.compare_digest(row.code_hash, hash_otp(email, purpose, code + context)):
        row.attempts += 1
        db.commit()
        left = settings.otp_max_attempts - row.attempts
        if left <= 0:
            raise OtpError(429, "too_many_attempts", "Too many incorrect attempts. Please request a new code.")
        raise OtpError(400, "invalid_code", f"Incorrect code. {left} attempt{'s' if left != 1 else ''} left.")
    db.delete(row)
