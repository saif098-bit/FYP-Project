"""Pure rules for job state (standard library only)."""
from datetime import datetime, timedelta

# Story.status mirrors the job (docs/N8N_INTEGRATION_CONTRACT.md section 2).
STORY_STATUS_FOR_JOB = {
    "queued": "queued",
    "dispatched": "queued",  # accepted by n8n but nothing reported yet
    "running": "generating",
    "completed": "completed",
    "failed": "failed",
    "cancelled": "draft",
}


def stale_reason(
    status: str, now: datetime, *, created_at: datetime, dispatched_at: datetime | None,
    last_heartbeat_at: datetime | None, stale_dispatched_minutes: int, stale_running_minutes: int,
) -> tuple[str, str] | None:
    """Return (error_code, message) when an active job has gone silent, else None."""
    if status == "dispatched":
        since = last_heartbeat_at or dispatched_at or created_at
        if now - since > timedelta(minutes=stale_dispatched_minutes):
            return ("n8n_no_start", "n8n accepted the job but never started reporting progress. Is the workflow active and able to reach this API?")
    elif status == "running":
        since = last_heartbeat_at or dispatched_at or created_at
        if now - since > timedelta(minutes=stale_running_minutes):
            return ("stale_job", f"No progress was reported for {stale_running_minutes} minutes, so this run was marked as failed.")
    return None
