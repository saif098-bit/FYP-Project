import html
import logging
import smtplib
import ssl
from email.message import EmailMessage

from .config import settings

log = logging.getLogger("storyspark.email")


class EmailDeliveryError(Exception):
    pass


_COPY = {
    "register": ("Verify your StorySpark AI email", "Use this code to verify your email address and finish creating your account."),
    "reset": ("Reset your StorySpark AI password", "Use this code to reset your password. If you didn't ask for this, you can ignore this email."),
}


def send_otp_email(to_email: str, name: str, code: str, purpose: str) -> None:
    if not settings.smtp_configured:
        raise EmailDeliveryError("SMTP is not configured")

    subject, intro = _COPY[purpose]
    minutes = settings.otp_ttl_minutes
    safe_name = html.escape(name)

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = f"{settings.smtp_from_name} <{settings.smtp_from_email}>"
    msg["To"] = to_email
    msg.set_content(
        f"Hi {name},\n\n{intro}\n\nYour code: {code}\n\n"
        f"It expires in {minutes} minutes. Never share this code with anyone.\n\n- StorySpark AI"
    )
    msg.add_alternative(
        f"""<!doctype html><html lang="en"><body style="margin:0;background:#f8f6ef;color:#244438;font:16px Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background:#fffefa;border:1px solid #d7ddcd;border-radius:16px">
<tr><td style="background:#244b3d;padding:20px 26px;color:#fff2cd;font:bold 22px Georgia,serif">StorySpark AI</td></tr>
<tr><td style="padding:26px"><h1 style="font:normal 30px Georgia,serif;margin:0 0 18px">{'Verify your email' if purpose == 'register' else 'Reset your password'}</h1>
<p>Hi {safe_name},</p><p style="line-height:1.55">{html.escape(intro)}</p>
<p style="margin:20px 0 0;font-size:14px">Your one-time code</p>
<p dir="ltr" style="margin:8px 0 20px;padding:18px 8px;background:#e9efe2;color:#204334;text-align:center;font:bold 32px monospace;letter-spacing:5px">{html.escape(code)}</p>
<p style="font-size:14px;line-height:1.5">This code expires in {minutes} minutes. Keep it private.</p>
</td></tr></table></td></tr></table></body></html>""",
        subtype="html",
    )

    try:
        if settings.smtp_port == 465:
            with smtplib.SMTP_SSL(settings.smtp_host, 465, timeout=15, context=ssl.create_default_context()) as s:
                s.login(settings.smtp_username, settings.smtp_password)
                s.send_message(msg)
        else:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as s:
                s.starttls(context=ssl.create_default_context())
                s.login(settings.smtp_username, settings.smtp_password)
                s.send_message(msg)
    except (smtplib.SMTPException, OSError) as exc:
        # Never log the code or recipient details beyond the error type.
        log.error("SMTP send failed: %s", type(exc).__name__)
        raise EmailDeliveryError(type(exc).__name__) from exc
