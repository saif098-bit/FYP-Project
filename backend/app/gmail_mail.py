"""Submit transactional email through Gmail's HTTPS API."""
import base64
import json
import logging
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from .config import settings
from .emailer import EmailDeliveryError

log = logging.getLogger(__name__)


def deliver(message):
    refresh = urlencode({
        "grant_type": "refresh_token",
        "client_id": settings.gmail_client_id,
        "client_secret": settings.gmail_client_secret,
        "refresh_token": settings.gmail_refresh_token,
    }).encode()
    try:
        with urlopen(Request("https://oauth2.googleapis.com/token", data=refresh), timeout=10) as response:
            access_token = json.load(response)["access_token"]
        raw = base64.urlsafe_b64encode(message.as_bytes()).decode()
        request = Request(
            "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
            data=json.dumps({"raw": raw}).encode(),
            headers={"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"},
        )
        with urlopen(request, timeout=12) as response:
            if not json.load(response).get("id"):
                raise ValueError("Gmail returned no message ID")
    except (OSError, KeyError, ValueError) as exc:
        log.warning("Gmail API %s status=%s", type(exc).__name__, getattr(exc, "code", None))
        raise EmailDeliveryError("Gmail API delivery failed") from exc
