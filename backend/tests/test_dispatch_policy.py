"""Dispatcher client (against a fake n8n webhook), stale-job policy and secret redaction. Standard library only.
Run from backend/:  python -m unittest discover -s tests -t . -v"""
import json
import threading
import time
import unittest
import uuid
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from app.generation_dispatch import build_job_payload, post_job
from app.generation_policy import STORY_STATUS_FOR_JOB, defer_stale_video, render_resume_deadline, stale_reason
from app.log_safety import redact

SECRET = "webhook-secret-for-tests-123456"


class RenderResumePolicyTests(unittest.TestCase):
    def test_render_can_report_after_host_resume_without_bypassing_other_timeouts(self):
        now = datetime(2026, 12, 3, tzinfo=timezone.utc)
        deadline = render_resume_deadline(now, now - timedelta(hours=1), None, 30)
        self.assertEqual(deadline, now + timedelta(minutes=5))
        self.assertTrue(defer_stale_video("running", "video", now, deadline))
        self.assertFalse(defer_stale_video("running", "images", now, deadline))
        self.assertFalse(defer_stale_video("dispatched", "video", now, deadline))
        self.assertFalse(defer_stale_video("running", "video", deadline, deadline))
        self.assertEqual(render_resume_deadline(now + timedelta(seconds=30), now, deadline, 30), deadline)

    def test_normal_ticks_do_not_postpone_stale_deadline(self):
        now = datetime(2026, 12, 3, tzinfo=timezone.utc)
        self.assertIsNone(render_resume_deadline(now, now - timedelta(seconds=31), None, 30))
        self.assertEqual(render_resume_deadline(now, None, None, 30), now + timedelta(minutes=5))


class FakeN8n:
    def __init__(self, status=200, delay=0.0, expect_secret=SECRET):
        self.received = []
        outer = self

        class H(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_POST(self):
                body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
                time.sleep(outer.delay)
                outer.received.append({"path": self.path, "headers": {k.lower(): v for k, v in self.headers.items()}, "body": json.loads(body or b"{}")})
                code = outer.status if self.headers.get("X-StorySpark-Secret") == outer.expect_secret else 403
                data = b'{"message":"Workflow was started"}'
                self.send_response(code)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

        self.status, self.delay, self.expect_secret = status, delay, expect_secret
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), H)
        self.url = f"http://127.0.0.1:{self.server.server_address[1]}/webhook/storyspark-generate"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def close(self):
        self.server.shutdown()
        self.server.server_close()


def payload(**over):
    base = dict(job_id=uuid.uuid4(), story_id=uuid.uuid4(), attempt=1, title="Ali and the Clean Park", topic="Keeping parks clean",
                age_group="5-7", learning_objectives=["Use the bin", "Care for shared places"], notes="A friendly dog",
                callback_base_url="http://host.docker.internal:8000/", token="a" * 64)
    base.update(over)
    return build_job_payload(**base)


class Dispatch(unittest.TestCase):
    def test_payload_carries_real_inputs_and_no_user_identity(self):
        p = payload()
        self.assertEqual((p["title"], p["topic"], p["age_group"], p["notes"]), ("Ali and the Clean Park", "Keeping parks clean", "5-7", "A friendly dog"))
        self.assertEqual(p["learning_objectives"], ["Use the bin", "Care for shared places"])
        self.assertEqual(p["callback"]["base_url"], "http://host.docker.internal:8000")  # trailing slash removed
        self.assertEqual(p["contract_version"], 2)
        self.assertEqual(set(p), {"contract_version", "job_id", "story_id", "attempt", "title", "topic", "age_group", "learning_objectives", "notes", "callback"})

    def test_success_sends_secret_header_and_exact_body(self):
        n8n = FakeN8n()
        self.addCleanup(n8n.close)
        p = payload()
        r = post_job(n8n.url, SECRET, p, timeout=5)
        self.assertTrue(r.ok)
        got = n8n.received[0]
        self.assertEqual(got["path"], "/webhook/storyspark-generate")
        self.assertEqual(got["headers"]["x-storyspark-secret"], SECRET)  # header names are case-insensitive
        self.assertEqual(got["body"], json.loads(json.dumps(p)))

    def test_wrong_secret_is_reported_as_configuration_problem(self):
        n8n = FakeN8n(expect_secret="something-else-entirely")
        self.addCleanup(n8n.close)
        r = post_job(n8n.url, SECRET, payload(), timeout=5)
        self.assertEqual((r.ok, r.code, r.retryable), (False, "n8n_rejected_secret", False))

    def test_inactive_workflow_404(self):
        n8n = FakeN8n(status=404)
        self.addCleanup(n8n.close)
        r = post_job(n8n.url, SECRET, payload(), timeout=5)
        self.assertEqual((r.ok, r.code, r.retryable), (False, "n8n_webhook_not_found", True))

    def test_server_error_is_retryable(self):
        n8n = FakeN8n(status=500)
        self.addCleanup(n8n.close)
        r = post_job(n8n.url, SECRET, payload(), timeout=5)
        self.assertEqual((r.ok, r.code, r.retryable), (False, "n8n_error", True))

    def test_unreachable_n8n(self):
        n8n = FakeN8n()
        url = n8n.url
        n8n.close()
        time.sleep(0.2)
        r = post_job(url, SECRET, payload(), timeout=2)
        self.assertEqual((r.ok, r.code, r.retryable), (False, "n8n_unreachable", True))

    def test_slow_n8n_times_out(self):
        n8n = FakeN8n(delay=2.0)
        self.addCleanup(n8n.close)
        started = time.time()
        r = post_job(n8n.url, SECRET, payload(), timeout=0.5)
        self.assertEqual((r.ok, r.code), (False, "n8n_unreachable"))
        self.assertLess(time.time() - started, 1.8)

    def test_secret_and_token_never_appear_in_logs_or_messages(self):
        n8n = FakeN8n(status=500)
        self.addCleanup(n8n.close)
        p = payload()
        with self.assertLogs("storyspark.dispatch", level="DEBUG") as cm:
            r = post_job(n8n.url, SECRET, p, timeout=5)
        text = "\n".join(cm.output) + r.message
        self.assertNotIn(SECRET, text)
        self.assertNotIn(p["callback"]["token"], text)
        self.assertNotIn("/webhook/storyspark-generate", text)  # only host:port is logged


class Policy(unittest.TestCase):
    NOW = datetime(2026, 10, 18, 12, 0, tzinfo=timezone.utc)

    def stale(self, status, **ago):
        t = lambda m: None if m is None else self.NOW - timedelta(minutes=m)
        return stale_reason(status, self.NOW, created_at=t(ago.get("created", 100)), dispatched_at=t(ago.get("dispatched")),
                            last_heartbeat_at=t(ago.get("beat")), stale_dispatched_minutes=10, stale_running_minutes=45)

    def test_dispatched_without_progress(self):
        self.assertIsNone(self.stale("dispatched", dispatched=9, beat=9))
        self.assertEqual(self.stale("dispatched", dispatched=11, beat=11)[0], "n8n_no_start")

    def test_running_silence_must_exceed_video_render_timeout(self):
        self.assertIsNone(self.stale("running", beat=44))  # Render Video may take up to 30 minutes silently
        self.assertEqual(self.stale("running", beat=46)[0], "stale_job")

    def test_other_states_never_stale(self):
        for s in ("queued", "completed", "failed", "cancelled"):
            self.assertIsNone(self.stale(s, beat=999, dispatched=999))

    def test_story_status_mapping(self):
        self.assertEqual(STORY_STATUS_FOR_JOB["running"], "generating")
        self.assertEqual(STORY_STATUS_FOR_JOB["dispatched"], "queued")
        self.assertEqual(STORY_STATUS_FOR_JOB["failed"], "failed")


class Redaction(unittest.TestCase):
    def test_secrets_are_removed(self):
        key = "gsk_" + "A1b2C3d4E5f6G7h8I9j0K1l2"
        tok = "0123456789abcdef" * 4
        s = redact(f"Groq failed with {key}; Authorization: Bearer abcdefghijklmnop1234; token={tok}; api_key: hunter2hunter2")
        for leak in (key, "abcdefghijklmnop1234", tok, "hunter2hunter2"):
            self.assertNotIn(leak, s)
        self.assertIn("Groq failed", s)

    def test_plain_text_untouched(self):
        self.assertEqual(redact("Step \"Render Video\" failed: connect ECONNREFUSED video-service:5001"),
                         "Step \"Render Video\" failed: connect ECONNREFUSED video-service:5001")
        self.assertIsNone(redact(None))


if __name__ == "__main__":
    unittest.main()
