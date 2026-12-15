import html
import logging
import smtplib
import ssl
from datetime import datetime, timezone
from email.message import EmailMessage
from pathlib import Path

from .config import settings

log = logging.getLogger("storyspark.email")
_EMAIL_LOGO_PATH = Path(__file__).resolve().parents[2] / "frontend" / "src" / "assets" / "logo-horizontal.png"
_EMAIL_LOGO_HEADER = """<tr><td style="background:#fffefa;padding:16px 26px;border-bottom:1px solid #d6dece">
<img src="cid:lernova-logo" width="220" height="58" alt="Lernova AI" style="display:block;width:220px;max-width:100%;height:auto"></td></tr>"""


class EmailDeliveryError(Exception):
    pass


def _add_html_with_logo(msg: EmailMessage, content: str) -> None:
    try:
        logo = _EMAIL_LOGO_PATH.read_bytes()
    except OSError as exc:
        log.error("Email logo read failed: %s", type(exc).__name__)
        raise EmailDeliveryError("Email logo asset is unavailable") from exc
    msg.add_alternative(content, subtype="html")
    html_part = msg.get_body(preferencelist=("html",))
    if html_part is None:
        raise EmailDeliveryError("HTML email body is unavailable")
    html_part.add_related(
        logo,
        maintype="image",
        subtype="png",
        cid="<lernova-logo>",
        disposition="inline",
        filename="lernova-logo.png",
    )


_COPY = {
    "register": ("Verify your Lernova AI email", "Verify your email", "Use this code to verify your email address and finish creating your account."),
    "reset": ("Reset your Lernova AI password", "Reset your password", "Use this code to reset your password. If you didn't ask for this, you can ignore this email."),
    "admin_login": ("Confirm your Lernova AI administrator sign-in", "Confirm your administrator sign-in",
                    "Enter this code in the browser where you signed in. If you did not start this sign-in, do not share the code."),
}


def _deliver_message(msg: EmailMessage) -> None:
    if not settings.smtp_configured:
        raise EmailDeliveryError("SMTP is not configured")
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
        log.error("SMTP send failed: %s", type(exc).__name__)
        raise EmailDeliveryError(type(exc).__name__) from exc


def send_otp_email(to_email: str, name: str, code: str, purpose: str) -> None:
    if not settings.smtp_configured:
        raise EmailDeliveryError("SMTP is not configured")
    subject, heading, intro = _COPY[purpose]
    minutes = settings.otp_ttl_minutes
    safe_name = html.escape(name)

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = f"{settings.smtp_from_name} <{settings.smtp_from_email}>"
    msg["To"] = to_email
    msg.set_content(
        f"Hi {name},\n\n{intro}\n\nYour code: {code}\n\n"
        f"It expires in {minutes} minutes. Never share this code with anyone.\n\n- Lernova AI"
    )
    _add_html_with_logo(
        msg,
        f"""<!doctype html><html lang="en"><body style="margin:0;background:#f8f6ef;color:#244438;font:16px Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background:#fffefa;border:1px solid #d7ddcd;border-radius:16px">
{_EMAIL_LOGO_HEADER}
<tr><td style="padding:26px"><h1 style="font:normal 30px Georgia,serif;margin:0 0 18px">{heading}</h1>
<p>Hi {safe_name},</p><p style="line-height:1.55">{html.escape(intro)}</p>
<p style="margin:20px 0 0;font-size:14px">Your one-time code</p>
<p dir="ltr" style="margin:8px 0 20px;padding:18px 8px;background:#e9efe2;color:#204334;text-align:center;font:bold 32px monospace;letter-spacing:5px">{html.escape(code)}</p>
<p style="font-size:14px;line-height:1.5">This code expires in {minutes} minutes. Keep it private.</p>
</td></tr></table></td></tr></table></body></html>""",
    )

    _deliver_message(msg)


def send_admin_account_change_email(to_email: str, name: str, changes: list[str], changed_at: datetime) -> None:
    if changed_at.tzinfo is None:
        changed_at = changed_at.replace(tzinfo=timezone.utc)
    timestamp = changed_at.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    safe_name = html.escape(name)
    safe_changes = [html.escape(change) for change in changes]
    details = "\n".join(f"- {change}" for change in changes)
    html_details = "".join(f"<li>{change}</li>" for change in safe_changes)

    msg = EmailMessage()
    msg["Subject"] = "Security alert: Lernova AI account updated"
    msg["From"] = f"{settings.smtp_from_name} <{settings.smtp_from_email}>"
    msg["To"] = to_email
    msg.set_content(
        f"Hi {name},\n\nAn administrator changed details on your Lernova AI account.\n\n"
        f"Changes:\n{details}\n\nTime: {timestamp}\n\n"
        "Your password is never included in this notification. If you did not expect these changes, "
        "sign in directly to Lernova AI, change your password, and contact support through the website.\n\n"
        "- Lernova AI"
    )
    _add_html_with_logo(
        msg,
        f"""<!doctype html><html lang="en"><body style="margin:0;background:#fbfaf4;color:#193b31;font:16px Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#fffefa;border:1px solid #d6dece;border-radius:16px">
{_EMAIL_LOGO_HEADER}
<tr><td style="padding:26px"><h1 style="font:normal 28px Georgia,serif;margin:0 0 18px">Security alert</h1>
<p>Hi {safe_name},</p><p style="line-height:1.55">An administrator changed details on your Lernova AI account.</p>
<ul style="padding-left:22px;line-height:1.65">{html_details}</ul>
<p style="font-size:14px;color:#506156">Time: {timestamp}</p>
<p style="line-height:1.55">Your password is never included in this notification. If you did not expect these changes,
sign in directly to Lernova AI, change your password, and contact support through the website.</p>
</td></tr></table></td></tr></table></body></html>""",
    )
    _deliver_message(msg)
