"""Per-job callback tokens. n8n gets one token per (job, attempt); it works for that job only."""
import hashlib
import hmac


def make_job_token(secret: str, job_id, attempt: int) -> str:
    msg = f"storyspark-job:{job_id}:{attempt}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def verify_job_token(secret: str, job_id, attempt: int, presented: str) -> bool:
    return hmac.compare_digest(make_job_token(secret, job_id, attempt), presented or "")
