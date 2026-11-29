"""FastAPI -> n8n: build the job request and POST it to the n8n Webhook (standard library only).

Nothing here touches the database, so it can be tested against a fake n8n server.
The webhook secret is sent only in the X-StorySpark-Secret header and is never logged.
"""
import json
import logging
import socket
import urllib.error
import urllib.request
from dataclasses import dataclass
from urllib.parse import urlsplit

from .log_safety import redact

log = logging.getLogger("storyspark.dispatch")

CONTRACT_VERSION = 2


@dataclass(frozen=True)
class DispatchResult:
    ok: bool
    code: str = "ok"
    message: str = ""
    retryable: bool = False


def build_job_payload(
    *, job_id, story_id, attempt: int, title: str, topic: str, age_group: str,
    learning_objectives: list[str], notes: str | None, callback_base_url: str, token: str,
) -> dict:
    """The exact body n8n receives. No user id and no e-mail are ever included."""
    return {
        "contract_version": CONTRACT_VERSION,
        "job_id": str(job_id),
        "story_id": str(story_id),
        "attempt": attempt,
        "title": title,
        "topic": topic,
        "age_group": age_group,
        "learning_objectives": list(learning_objectives or []),
        "notes": notes,
        "callback": {"base_url": callback_base_url.rstrip("/"), "token": token},
    }


def _host(url: str) -> str:
    parts = urlsplit(url)
    return parts.netloc or "?"  # log only host:port: the path may identify the webhook


def post_job(url: str, secret: str, payload: dict, timeout: float = 15.0) -> DispatchResult:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url, data=data, method="POST",
        headers={"Content-Type": "application/json", "X-StorySpark-Secret": secret, "User-Agent": "StorySpark-Backend"},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:  # noqa: S310 (URL comes from server-side config only)
            resp.read(2048)
            if 200 <= resp.status < 300:
                return DispatchResult(True)
            return DispatchResult(False, "n8n_error", f"n8n answered with status {resp.status}.", True)
    except urllib.error.HTTPError as exc:
        status = exc.code
        exc.close()
        if status in (401, 403):
            log.error("n8n at %s rejected the webhook secret (HTTP %s)", _host(url), status)
            return DispatchResult(False, "n8n_rejected_secret", "n8n rejected the request (secret mismatch). Check N8N_WEBHOOK_SECRET and the n8n credential.", False)
        if status == 404:
            log.error("n8n at %s has no active webhook at the configured path (HTTP 404)", _host(url))
            return DispatchResult(False, "n8n_webhook_not_found", "n8n has no active webhook at the configured address. Is the workflow active and N8N_WEBHOOK_URL the production URL?", True)
        log.error("n8n at %s answered HTTP %s", _host(url), status)
        return DispatchResult(False, "n8n_error", f"n8n answered with status {status}.", status >= 500)
    except (urllib.error.URLError, socket.timeout, TimeoutError, ConnectionError, OSError) as exc:
        reason = redact(str(getattr(exc, "reason", exc)))
        log.error("could not reach n8n at %s: %s", _host(url), reason)
        return DispatchResult(False, "n8n_unreachable", "Could not reach n8n. Is it running?", True)
