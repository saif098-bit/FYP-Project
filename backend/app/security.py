import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from .config import settings

ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8")[:72], password_hash.encode("utf-8"))
    except ValueError:
        return False


# Used to keep login timing similar when the email does not exist.
DUMMY_HASH = hash_password("storyspark-timing-equalizer")


def password_fingerprint(password_hash: str) -> str:
    """Changes whenever the password changes, so old sessions/reset tokens stop working."""
    return hashlib.sha256(password_hash.encode("utf-8")).hexdigest()[:16]


def generate_otp() -> str:
    return f"{secrets.randbelow(10**6):06d}"


def hash_otp(email: str, purpose: str, code: str) -> str:
    msg = f"{email}:{purpose}:{code}".encode("utf-8")
    return hmac.new(settings.secret_key.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def create_token(subject: str, purpose: str, expires_in: timedelta, pwf: str, *, session_version: int | None = None,
                 email_verified_session: bool = False, challenge_id: str | None = None) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": subject, "purpose": purpose, "pwf": pwf, "iat": now, "exp": now + expires_in}
    if session_version is not None:
        payload["sv"] = session_version
    if email_verified_session:
        payload["admin_email"] = True
    if challenge_id is not None:
        payload["challenge_id"] = challenge_id
    return jwt.encode(payload, settings.secret_key, algorithm=ALGORITHM)


def decode_token(token: str, purpose: str) -> dict | None:
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None
    if payload.get("purpose") != purpose:
        return None
    return payload
