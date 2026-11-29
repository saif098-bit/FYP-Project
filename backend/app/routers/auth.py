import logging
import uuid
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import OtpCode, User, utcnow
from ..otp import OtpError, check_otp, issue_otp
from ..rate_limit import limiter
from ..schemas import (
    EmailIn,
    LoginIn,
    MessageOut,
    OtpSentOut,
    RegisterIn,
    ResetPasswordIn,
    ResetTokenOut,
    UserOut,
    VerifyCodeIn,
)
from ..security import (
    DUMMY_HASH,
    create_token,
    decode_token,
    hash_password,
    password_fingerprint,
    verify_password,
)

log = logging.getLogger("storyspark.auth")

CSRF_HEADER = "x-requested-with"
CSRF_VALUE = "StorySpark"


def require_csrf_header(request: Request) -> None:
    """Custom header forces a CORS preflight, which only our configured origin passes."""
    if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get(CSRF_HEADER) != CSRF_VALUE:
        raise HTTPException(403, {"code": "csrf", "message": "Invalid request."})


router = APIRouter(prefix="/auth", tags=["auth"], dependencies=[Depends(require_csrf_header)])


def api_error(status: int, code: str, message: str, retry_after: int | None = None) -> HTTPException:
    detail: dict = {"code": code, "message": message}
    if retry_after is not None:
        detail["retry_after"] = retry_after
    return HTTPException(status, detail, headers={"Retry-After": str(retry_after)} if retry_after else None)


def otp_http_error(e: OtpError) -> HTTPException:
    return api_error(e.status, e.code, e.message, e.retry_after)


def sent_response(email: str) -> OtpSentOut:
    return OtpSentOut(
        message="If the details are valid, a verification code is on its way.",
        email=email,
        cooldown_seconds=settings.otp_resend_cooldown_seconds,
        expires_in_seconds=settings.otp_ttl_minutes * 60,
    )


def set_session_cookie(response: Response, user: User, remember: bool) -> None:
    lifetime = timedelta(days=settings.remember_days) if remember else timedelta(hours=settings.access_token_hours)
    token = create_token(str(user.id), "access", lifetime, password_fingerprint(user.password_hash))
    response.set_cookie(
        settings.cookie_name,
        token,
        max_age=int(lifetime.total_seconds()) if remember else None,  # session cookie when not remembered
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        settings.cookie_name,
        path="/",
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
    )


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    unauthorized = api_error(401, "unauthorized", "Please sign in to continue.")
    token = request.cookies.get(settings.cookie_name)
    payload = decode_token(token, "access") if token else None
    if not payload:
        raise unauthorized
    try:
        user = db.get(User, uuid.UUID(payload["sub"]))
    except (ValueError, KeyError):
        raise unauthorized
    if not user or not user.is_verified or payload.get("pwf") != password_fingerprint(user.password_hash):
        raise unauthorized
    return user


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


# ---------- Registration ----------

@router.post("/register", response_model=OtpSentOut, status_code=201)
def register(body: RegisterIn, db: Session = Depends(get_db)):
    if not settings.smtp_configured:
        raise api_error(503, "email_not_configured", "Email delivery isn't configured on the server yet.")

    user = db.scalar(select(User).where(User.email == body.email))
    if user and user.is_verified:
        raise api_error(409, "email_exists", "An account with this email already exists. Try signing in.")

    if user:  # unverified leftover: let the person restart with new details
        user.name = body.name
        user.password_hash = hash_password(body.password)
    else:
        db.add(User(name=body.name, email=body.email, password_hash=hash_password(body.password)))
    db.flush()

    try:
        issue_otp(db, body.email, body.name, "register")
    except OtpError as e:
        db.rollback()
        raise otp_http_error(e)
    return sent_response(body.email)


@router.post("/verify-email", response_model=UserOut)
def verify_email(body: VerifyCodeIn, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email))
    if not user or user.is_verified:
        raise api_error(400, "invalid_code", "That code isn't valid. Please request a new one.")
    try:
        check_otp(db, body.email, "register", body.code)
    except OtpError as e:
        raise otp_http_error(e)
    user.is_verified = True
    user.verified_at = utcnow()
    db.commit()
    set_session_cookie(response, user, remember=False)
    return user


@router.post("/resend-verification", response_model=OtpSentOut)
def resend_verification(body: EmailIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email))
    if not user or user.is_verified:
        return sent_response(body.email)  # generic: nothing to resend
    wait = limiter.retry_after(f"resend:{body.email}", 1, settings.otp_resend_cooldown_seconds)
    if wait:
        raise api_error(429, "cooldown", f"Please wait {wait}s before requesting another code.", wait)
    limiter.record(f"resend:{body.email}")
    try:
        issue_otp(db, body.email, user.name, "register")
    except OtpError as e:
        raise otp_http_error(e)
    return sent_response(body.email)


# ---------- Login / session ----------

@router.post("/login", response_model=UserOut)
def login(body: LoginIn, request: Request, response: Response, db: Session = Depends(get_db)):
    key = f"login:{client_ip(request)}:{body.email}"
    wait = limiter.retry_after(key, 5, 15 * 60)
    if wait:
        raise api_error(429, "too_many_attempts", "Too many sign-in attempts. Please try again later.", wait)

    user = db.scalar(select(User).where(User.email == body.email))
    ok = verify_password(body.password, user.password_hash if user else DUMMY_HASH)
    if not user or not ok:
        limiter.record(key)
        raise api_error(401, "invalid_credentials", "Incorrect email or password.")
    limiter.clear(key)

    if not user.is_verified:
        try:
            issue_otp(db, user.email, user.name, "register")
        except OtpError as e:
            log.info("Could not send verification on login: %s", e.code)
        raise api_error(403, "email_not_verified", "Please verify your email to continue.")

    set_session_cookie(response, user, remember=body.remember_me)
    return user


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.post("/logout", response_model=MessageOut)
def logout(response: Response):
    clear_session_cookie(response)
    return MessageOut(message="Signed out.")


# ---------- Password reset ----------

@router.post("/forgot-password", response_model=OtpSentOut)
def forgot_password(body: EmailIn, db: Session = Depends(get_db)):
    if not settings.smtp_configured:
        raise api_error(503, "email_not_configured", "Email delivery isn't configured on the server yet.")

    # Same limits and same response whether or not the account exists (no enumeration).
    key = f"forgot:{body.email}"
    wait = limiter.retry_after(key, 1, settings.otp_resend_cooldown_seconds)
    if not wait:
        wait = limiter.retry_after(f"{key}:hour", settings.otp_max_sends_per_hour, 3600)
    if wait:
        raise api_error(429, "cooldown", f"Please wait {wait}s before requesting another code.", wait)
    limiter.record(key)
    limiter.record(f"{key}:hour")

    user = db.scalar(select(User).where(User.email == body.email, User.is_verified.is_(True)))
    if user:
        try:
            issue_otp(db, user.email, user.name, "reset")
        except OtpError as e:
            log.info("Reset code not sent: %s", e.code)
    return sent_response(body.email)


@router.post("/verify-reset-code", response_model=ResetTokenOut)
def verify_reset_code(body: VerifyCodeIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email, User.is_verified.is_(True)))
    if not user:
        raise api_error(400, "invalid_code", "That code isn't valid. Please request a new one.")
    try:
        check_otp(db, body.email, "reset", body.code)
    except OtpError as e:
        raise otp_http_error(e)
    db.commit()
    token = create_token(str(user.id), "reset", timedelta(minutes=10), password_fingerprint(user.password_hash))
    return ResetTokenOut(reset_token=token)


@router.post("/reset-password", response_model=MessageOut)
def reset_password(body: ResetPasswordIn, db: Session = Depends(get_db)):
    invalid = api_error(400, "invalid_reset_token", "This reset session has expired. Please start again.")
    payload = decode_token(body.reset_token, "reset")
    if not payload:
        raise invalid
    try:
        user = db.get(User, uuid.UUID(payload["sub"]))
    except (ValueError, KeyError):
        raise invalid
    # The fingerprint makes the token single-use: it stops matching once the password changes.
    if not user or payload.get("pwf") != password_fingerprint(user.password_hash):
        raise invalid
    user.password_hash = hash_password(body.password)
    db.execute(delete(OtpCode).where(OtpCode.email == user.email))
    db.commit()
    return MessageOut(message="Your password has been updated. You can sign in now.")
