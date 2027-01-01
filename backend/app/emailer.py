import html
import logging
import smtplib
import ssl
from datetime import datetime, timezone
from email.message import EmailMessage
from pathlib import Path

from .config import settings

log = logging.getLogger("storyspark.email")
_EMAIL_LOGO_PATH = Path(__file__).with_name("lernova-email.png")


def _email_layout(heading: str, recipient: str, body: str, footer: str) -> str:
    """Shared email shell. Body is trusted markup with escaped dynamic fields."""
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(heading)}</title></head>
<body style="margin:0;background:#edf6f1;color:#103f37">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#edf6f1">
<tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border:1px solid #d6e5dc;border-radius:22px">
<tr><td style="padding:22px 26px;background:#fffdf7;border-radius:22px 22px 0 0;border-bottom:1px solid #d6e5dc">
<img src="cid:lernova-logo" width="220" height="55" alt="Lernova AI" style="display:block;width:220px;max-width:100%;height:auto;color:#103f37;font:bold 24px Arial,sans-serif">
</td></tr>
<tr><td style="padding:28px 26px;font:16px/1.6 Arial,sans-serif;color:#304e46;overflow-wrap:anywhere;word-break:break-word">
<h1 style="font:bold 27px/1.2 Arial,sans-serif;color:#103f37;letter-spacing:-0.6px;margin:0 0 20px">{html.escape(heading)}</h1>
<p style="margin:0 0 8px">Hi {html.escape(recipient)},</p>
{body}
</td></tr>
<tr><td style="background:#f7fbf8;border-radius:0 0 22px 22px;border-top:1px solid #d6e5dc;padding:18px 26px;font:14px/1.55 Arial,sans-serif;color:#405e56">{html.escape(footer)}</td></tr>
</table></td></tr></table></body></html>"""


class EmailDeliveryError(Exception):
    pass


class EmailConfigurationError(EmailDeliveryError):
    """The sender needs operator attention before delivery can resume."""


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
    "admin_login": ("Confirm your Lernova AI administrator sign-in", "Verify admin login",
                    "Enter this code in the browser where you signed in. If you did not start this sign-in, do not share the code."),
}


import socket
import time
from email.utils import make_msgid


class _DualStack:
    """Try one resolved address per family first. Keep Gmail's name for TLS."""
    def _get_socket(self, host, port, timeout):
        addresses = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
        unique = {}
        for family, _, _, _, addr in addresses:
            unique.setdefault(family, addr)
        last = None
        for family in (socket.AF_INET6, socket.AF_INET):
            if family not in unique:
                continue
            raw = socket.socket(family, socket.SOCK_STREAM)
            try:
                raw.settimeout(3)
                raw.connect(unique[family])
                raw.settimeout(timeout)
            except OSError as exc:
                raw.close()
                last = exc
                continue
            if isinstance(self, smtplib.SMTP_SSL):
                try:
                    return self.context.wrap_socket(raw, server_hostname=host)
                except Exception:
                    raw.close()
                    raise
            return raw
        raise last or OSError("No SMTP address")


class _StartTLS(_DualStack, smtplib.SMTP):
    pass


class _ImplicitTLS(_DualStack, smtplib.SMTP_SSL):
    pass


def _deliver_message(msg: EmailMessage) -> None:
    if not settings.smtp_configured:
        raise EmailDeliveryError("SMTP is not configured")
    if settings.cloud_library:
        from .gmail_mail import deliver
        deliver(msg)
        return
    host = settings.smtp_host
    ports = [settings.smtp_port]
    gmail = host.lower() == "smtp.gmail.com" and ports[0] in (465, 587)
    if gmail:
        ports.append(465 if ports[0] == 587 else 587)
    if not msg.get("Message-ID"):
        msg["Message-ID"] = make_msgid(domain=settings.smtp_from_email.rsplit("@", 1)[-1])
    for i, port in enumerate(ports):
        phase = "connect"
        try:
            tls = ssl.create_default_context()
            if port == 465:
                transport = (_ImplicitTLS if gmail else smtplib.SMTP_SSL)(host, port, timeout=10, context=tls)
            else:
                transport = (_StartTLS if gmail else smtplib.SMTP)(host, port, timeout=10)
            with transport as smtp:
                if port != 465:
                    phase = "starttls"
                    smtp.starttls(context=tls)
                phase = "login"
                smtp.login(settings.smtp_username, settings.smtp_password)
                phase = "submit"
                smtp.send_message(msg)
                phase = "accepted"
            return
        except OSError as exc:
            if phase == "accepted":
                return  # The server accepted DATA. A failed QUIT must not invalidate the code.
            code = getattr(exc, "smtp_code", None)
            retryable = (400 <= code < 500 if code else
                         phase != "submit" and (not isinstance(exc, smtplib.SMTPException)
                                                or isinstance(exc, smtplib.SMTPServerDisconnected)))
            retry = retryable and i+1 < len(ports) and not isinstance(exc, ssl.SSLCertVerificationError)
            log.warning("Mail failure stage=%s port=%s type=%s errno=%s smtp=%s retry=%s",
                        phase, port, type(exc).__name__, exc.errno, code, retry)
            if not retry:
                raise EmailDeliveryError(type(exc).__name__) from exc
            time.sleep(0.5)




def send_otp_email(to_email: str, name: str, code: str, purpose: str) -> None:
    if not settings.smtp_configured:
        raise EmailDeliveryError("SMTP is not configured")
    subject, heading, intro = _COPY[purpose]
    minutes = settings.otp_ttl_minutes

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
        _email_layout(
            heading, name,
            f"""<p style="margin:0 0 20px">{html.escape(intro)}</p>
<table role="presentation" cellspacing="0" cellpadding="0" width="100%"><tr>
<td align="center" style="background:#e5f6ed;border:1px solid #c1e8d5;border-radius:16px;padding:18px 5px;color:#105442">
<p style="font:bold 14px Arial,sans-serif;margin:0 0 8px">Your one-time code</p>
<div dir="ltr" style="font:bold 32px/1.3 'Courier New',monospace;letter-spacing:4px;color:#103f37">{html.escape(code)}</div>
<p style="font:14px Arial,sans-serif;margin:8px 0 0">Expires in <strong>{minutes} minutes</strong></p>
</td></tr></table>""",
            "Keep this code private. Lernova will never ask you to share it by email or phone.",
        ),
    )

    _deliver_message(msg)


def send_admin_account_change_email(to_email: str, name: str, changes: list[str], changed_at: datetime) -> None:
    if changed_at.tzinfo is None:
        changed_at = changed_at.replace(tzinfo=timezone.utc)
    timestamp = changed_at.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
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
        _email_layout(
            "Your account was updated", name,
            f"""<p style="margin:0 0 18px">An administrator changed your Lernova AI account details.</p>
<div style="background:#fff6df;border-left:4px solid #efb53b;border-radius:8px;padding:14px 16px;color:#463618">
<strong>What changed</strong><ul style="padding-left:20px;margin:6px 0 12px">{html_details}</ul>
<p style="font-size:14px;margin:0">{timestamp}</p></div>
<p style="margin:20px 0 0"><strong>Didn't expect these changes?</strong><br>
Sign in directly to Lernova AI, change your password and contact support through the website.</p>""",
            "For your security, this notification never includes your password.",
        ),
    )
    _deliver_message(msg)
