"""Submit transactional email through Gmail's HTTPS API."""
import base64
import json
import logging
import time
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from .config import settings
from .emailer import EmailConfigurationError, EmailDeliveryError

log = logging.getLogger(__name__)
OAUTH_URL = "https://oauth2.googleapis.com/token"
SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"
REAUTH_ERRORS = {"invalid_grant", "invalid_client", "unauthorized_client", "access_denied"}


def _oauth_error(response: HTTPError) -> str | None:
    try:
        payload = json.loads(response.read(4096))
    except (OSError, ValueError):
        return None
    error = payload.get("error") if isinstance(payload, dict) else None
    return error if isinstance(error, str) and error in REAUTH_ERRORS else None


def _retry_delay(response: HTTPError) -> int | None:
    # A request cannot remain open indefinitely for a provider quota reset.
    seconds = response.headers.get("Retry-After") if response.headers else None
    if seconds is None:
        return 1
    if seconds.isascii() and seconds.isdecimal() and len(seconds) <= 2:
        delay = int(seconds)
        if delay <= 2:
            return max(1, delay)
    return None


def _request_json(request: Request, *, stage: str, timeout: int) -> dict:
    for attempt in range(2):
        try:
            with urlopen(request, timeout=timeout) as response:
                payload = json.load(response)
            if not isinstance(payload, dict):
                raise ValueError("Expected a JSON object")
            return payload
        except HTTPError as exc:
            with exc:
                reason = _oauth_error(exc) if stage == "oauth" else None
                if reason or (stage == "submit" and exc.code == 401):
                    log.error("Gmail needs reauthorization stage=%s status=%s reason=%s", stage, exc.code, reason)
                    raise EmailConfigurationError("Gmail sender authorization needs attention") from exc
                # A rejected rate-limited request is safe to replay. A failed
                # message submission can be ambiguous, so don't replay 5xx.
                transient = exc.code == 429 or (stage == "oauth" and exc.code in (500, 502, 503, 504))
                delay = _retry_delay(exc) if transient and attempt == 0 else None
                log.warning("Gmail stage=%s status=%s retry=%s", stage, exc.code, delay is not None)
                if delay is None:
                    raise EmailDeliveryError("Gmail rejected the request") from exc
            time.sleep(delay)
        except (OSError, ValueError) as exc:
            retry = stage == "oauth" and attempt == 0 and isinstance(exc, OSError)
            log.warning("Gmail stage=%s failure=%s retry=%s", stage, type(exc).__name__, retry)
            if not retry:
                raise EmailDeliveryError("Gmail request failed") from exc
            time.sleep(1)
    raise EmailDeliveryError("Gmail retry exhausted")


def deliver(message):
    refresh = urlencode({
        "grant_type": "refresh_token",
        "client_id": settings.gmail_client_id,
        "client_secret": settings.gmail_client_secret,
        "refresh_token": settings.gmail_refresh_token,
    }).encode()
    token = _request_json(Request(OAUTH_URL, data=refresh), stage="oauth", timeout=4).get("access_token")
    if not isinstance(token, str) or not token:
        log.error("Gmail OAuth response has no access token")
        raise EmailDeliveryError("Gmail returned no access token")

    raw = base64.urlsafe_b64encode(message.as_bytes()).decode()
    request = Request(
        SEND_URL,
        data=json.dumps({"raw": raw}).encode(),
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
    )
    if not _request_json(request, stage="submit", timeout=8).get("id"):
        log.error("Gmail submission response has no message ID")
        raise EmailDeliveryError("Gmail returned no message ID")
