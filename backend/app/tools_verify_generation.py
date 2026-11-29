"""Developer tool: test the whole chain  browser API -> job -> dispatcher -> n8n webhook -> callbacks -> stored story
with a FAKE n8n (a small web server that behaves like the workflow). It needs the real backend + PostgreSQL, not n8n.

Prepare backend/.env (temporarily) so the backend talks to the fake n8n, then restart uvicorn:
    N8N_CALLBACK_SECRET=<32+ chars>        N8N_WEBHOOK_SECRET=<16+ chars>
    N8N_WEBHOOK_URL=http://127.0.0.1:5679/webhook/storyspark-generate
    N8N_CALLBACK_BASE_URL=http://127.0.0.1:8000
Run from backend/ on an otherwise idle system (the real n8n must not be generating at the same time):
    python -m app.tools_verify_generation run        # about 1-2 minutes, prints PASS/FAIL per check
    (restart uvicorn and Docker/PostgreSQL)
    python -m app.tools_verify_generation check      # the completed story is still there, files intact
    python -m app.tools_verify_generation cleanup    # removes ONLY the two throw-away users and their files
Options: --base-url http://127.0.0.1:8000   --fake-port 5679
Afterwards restore your real N8N_* values in backend/.env and restart uvicorn.
"""
import hashlib
import json
import sys
import threading
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

from sqlalchemy import select

from .database import SessionLocal
from .generation_security import make_job_token
from .generation_settings import gen_settings
from .models import Story, User
from .security import hash_password
from .tools_verify_persistence import USERS, Client, _get_users, _jpeg_for, _password, _video_bytes, cleanup

CSRF = {"X-Requested-With": "StorySpark"}
JSON_H = {"Content-Type": "application/json", **CSRF}
RESULTS: list[tuple[str, bool, str]] = []


def ok(name: str, cond, detail: str = "") -> None:
    RESULTS.append((name, bool(cond), detail))


def jcall(c: Client, method: str, path: str, obj=None):
    status, headers, data = c.call(method, path, None if obj is None else json.dumps(obj).encode(), JSON_H)
    try:
        return status, json.loads(data) if data else None
    except ValueError:
        return status, None


def ensure_users() -> dict:
    with SessionLocal() as db:
        users = _get_users(db)
        for k, u in users.items():
            if u is None:
                db.add(User(name=f"Persistence check {k.upper()}", email=USERS[k], password_hash=hash_password(_password(k)),
                            is_verified=True, verified_at=datetime.now(timezone.utc)))
        db.commit()
    return {k: None for k in USERS}


# ------------------------------------------------------------------ fake n8n
class FakeN8n:
    """Behaves like the StorySpark workflow, driven by the story title prefix:
    GC-ok (finish after `release`), GC-fail (call /fail), GC-exec (report an execution id and then 'crash')."""

    def __init__(self, port: int, secret: str):
        self.secret, self.received, self.release = secret, [], threading.Event()
        outer = self

        class H(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_POST(self):
                body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
                if self.headers.get("X-StorySpark-Secret") != outer.secret:
                    self.send_response(403)
                    self.end_headers()
                    return
                payload = json.loads(body)
                outer.received.append(payload)
                data = b'{"message":"Workflow was started"}'
                self.send_response(200)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                threading.Thread(target=outer.play, args=(payload,), daemon=True).start()

        self.server = ThreadingHTTPServer(("127.0.0.1", port), H)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def close(self):
        self.server.shutdown()
        self.server.server_close()

    @staticmethod
    def _cb(payload, path, method="POST", data=None, ctype="application/json"):
        url = f"{payload['callback']['base_url']}/api/internal/n8n/jobs/{payload['job_id']}/{path}"
        req = urllib.request.Request(url, data=data, method=method,
                                     headers={"Authorization": f"Bearer {payload['callback']['token']}", "Content-Type": ctype})
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status

    def play(self, p: dict) -> None:
        try:
            title = p["title"]
            prog = lambda stage, state, **kw: self._cb(p, "progress", data=json.dumps({"stage": stage, "state": state, **kw}).encode())
            prog("planning", "started", n8n_execution_id=("GC-EXEC-" + p["job_id"][:8]) if title.startswith("GC-exec") else "GC-1")
            if title.startswith("GC-exec"):
                return  # the test plays the n8n error handler
            if title.startswith("GC-fail"):
                prog("images", "started")
                self._cb(p, "fail", data=json.dumps({"stage": "images", "code": "scene_image_failed", "retryable": True,
                                                     "message": "Groq error with key gsk_" + "x" * 24 + " Bearer abcdefghijklmnop"}).encode())
                return
            self.release.wait(120)
            for stage in ("planning", "characters", "script", "images", "narration", "comic", "video"):
                prog(stage, "completed")
            put = lambda kind, idx, blob, ct="image/jpeg": self._cb(p, f"assets/{kind}?index={idx}", "PUT", blob, ct)
            for i in (1, 2):
                put("intro_page", i, _jpeg_for(f"intro{i}"))
                put("scene_image", i, _jpeg_for(f"scene{i}"))
            for i in (1, 2, 3):
                put("comic_page", i, _jpeg_for(f"page{i}"))
            put("video", 0, _video_bytes(), "video/mp4")
            self._cb(p, "complete", data=json.dumps({"scene_count": 2, "page_count": 3, "content": {
                "curiosity_question": f"Why does {p['topic']} matter?", "final_answer": "Because it helps everyone."}}).encode())
        except Exception as exc:  # noqa: BLE001
            print(f"  (fake n8n worker error: {type(exc).__name__}: {exc})")


def wait_for(fn, timeout=60, every=0.5):
    end = time.time() + timeout
    while time.time() < end:
        v = fn()
        if v:
            return v
        time.sleep(every)
    return None


def generation(c: Client, sid: str):
    s, d = jcall(c, "GET", f"/api/stories/{sid}/generation")
    return d["job"] if s == 200 and d else None


def new_story(c: Client, title: str, **kw) -> str:
    body = {"title": title, "topic": kw.get("topic", "Keeping parks clean"), "age_group": "5-7",
            "learning_objectives": kw.get("objectives", ["Use the bin", "Care for shared places"]), "notes": kw.get("notes", "A friendly dog")}
    s, d = jcall(c, "POST", "/api/stories", body)
    if s != 201:
        sys.exit(f"could not create a story ({s}): {d}")
    return d["id"]


def run(base: str, port: int) -> int:
    if not gen_settings.dispatch_configured:
        sys.exit("N8N_CALLBACK_SECRET (32+), N8N_WEBHOOK_URL and N8N_WEBHOOK_SECRET (16+) must be set in backend/.env.")
    if urlsplit(gen_settings.n8n_webhook_url).port != port:
        sys.exit(f"N8N_WEBHOOK_URL must point to the fake n8n on port {port} (see the header of this file).")
    ensure_users()
    a, b, anon = Client(base), Client(base), Client(base)
    a.login("a")
    b.login("b")
    fake = FakeN8n(port, gen_settings.n8n_webhook_secret)

    # ---- story 1: the happy path, observed step by step
    s1 = new_story(a, "GC-ok story", topic="Why parks need our help", objectives=["Put rubbish in the bin", "Care for shared places"], notes="A friendly dog")
    st, _ = jcall(anon, "POST", f"/api/stories/{s1}/generate")
    ok("signed-out user cannot start generation (401)", st == 401, str(st))
    st, _ = jcall(b, "POST", f"/api/stories/{s1}/generate")
    ok("another user cannot start generation for my story (404)", st == 404, str(st))

    results: list = []
    def go():
        results.append(jcall(a, "POST", f"/api/stories/{s1}/generate"))
    threads = [threading.Thread(target=go) for _ in range(5)]  # five simultaneous clicks
    [t.start() for t in threads]
    [t.join() for t in threads]
    ids = {r[1]["job"]["id"] for r in results if r[1]}
    ok("5 simultaneous submits -> one job", len(ids) == 1 and all(r[0] in (200, 202) for r in results), str([r[0] for r in results]))
    ok("exactly one of them created it (202), the rest were told it is already active", sorted(r[0] for r in results).count(202) == 1, str([r[0] for r in results]))
    job_id = next(iter(ids)) if ids else ""
    wait_for(lambda: fake.received, 15)
    time.sleep(1.5)
    ok("n8n received exactly ONE webhook", len(fake.received) == 1, f"{len(fake.received)} received")
    if fake.received:
        p = fake.received[0]
        ok("webhook carries the real inputs", (p["title"], p["topic"], p["age_group"], p["learning_objectives"], p["notes"]) ==
           ("GC-ok story", "Why parks need our help", "5-7", ["Put rubbish in the bin", "Care for shared places"], "A friendly dog"), str(p))
        ok("webhook has no user id / e-mail", not any(k in p for k in ("user_id", "email", "user")), str(sorted(p)))
        ok("callback token is the per-job HMAC", p["callback"]["token"] == make_job_token(gen_settings.n8n_callback_secret, p["job_id"], p["attempt"]))
        ok("webhook job_id equals the API's job id", p["job_id"] == job_id)
    st, other = jcall(a, "POST", "/api/stories", {"title": "GC-second", "topic": "Another topic", "age_group": "5-7", "learning_objectives": ["x y z"], "notes": None})
    s_other = other["id"] if st == 201 else None
    st, d = jcall(a, "POST", f"/api/stories/{s_other}/generate") if s_other else (0, None)
    ok("a second story while one is active -> 409 generation_active", st == 409 and d["detail"]["code"] == "generation_active", f"{st} {d}")
    st, d = jcall(a, "DELETE", f"/api/stories/{s1}")
    ok("cannot delete a story while it is being generated (409)", st == 409, str(st))

    # callback authentication
    body = json.dumps({"stage": "script", "state": "started"}).encode()
    for label, hdr in (("no token", {}), ("wrong token", {"Authorization": "Bearer " + "0" * 64}),
                       ("token of another job", {"Authorization": "Bearer " + make_job_token(gen_settings.n8n_callback_secret, uuid.uuid4(), 1)})):
        stt, _, _ = Client(base).call("POST", f"/api/internal/n8n/jobs/{job_id}/progress", body, {"Content-Type": "application/json", **hdr})
        ok(f"callback with {label} -> 401", stt == 401, str(stt))

    j = wait_for(lambda: (generation(a, s1) or {}).get("status") == "running" and generation(a, s1), 20)
    ok("status becomes 'running' after n8n's first progress call", bool(j), str(generation(a, s1)))
    fake.release.set()
    j = wait_for(lambda: (generation(a, s1) or {}).get("status") in ("completed", "failed") and generation(a, s1), 90)
    ok("job completes", bool(j) and j["status"] == "completed", str(j))
    st, story = jcall(a, "GET", f"/api/stories/{s1}")
    ok("story.status mirrors the job (completed)", st == 200 and story["status"] == "completed", str(story and story.get("status")))
    st, exp = jcall(a, "GET", f"/api/stories/{s1}/experience")
    ok("experience readable after n8n finished", st == 200 and exp["content"]["curiosity_question"] == "Why does Why parks need our help matter?", str(st))
    if st == 200:
        ok("story pages 3, intro pages 2 kept apart", len(exp["assets"]["comic_pages"]) == 3 and len(exp["assets"]["intro_pages"]) == 2)
    stp, _, pdf = a.call("GET", f"/api/stories/{s1}/comic.pdf")
    ok("PDF contains only the 3 story pages", stp == 200 and pdf.count(b"/Type /Page /Parent") == 3, str(stp))
    stv, _, vid = a.call("GET", f"/api/stories/{s1}/media/video")
    ok("MP4 is byte-identical to what n8n uploaded", stv == 200 and hashlib.sha256(vid).hexdigest() == hashlib.sha256(_video_bytes()).hexdigest(), str(stv))
    for what, path in (("experience", f"/api/stories/{s1}/experience"), ("video", f"/api/stories/{s1}/media/video"), ("PDF", f"/api/stories/{s1}/comic.pdf"),
                       ("generation status", f"/api/stories/{s1}/generation")):
        stb, _, _ = b.call("GET", path)
        ok(f"user B cannot read A's {what} (404)", stb == 404, str(stb))
    st, d = jcall(a, "POST", f"/api/stories/{s1}/generate")
    ok("re-submitting a completed story is refused (409 already_generated)", st == 409 and d["detail"]["code"] == "already_generated", f"{st} {d}")
    late = Client(base).call("POST", f"/api/internal/n8n/jobs/{job_id}/complete", b"{}", {"Authorization": f"Bearer {fake.received[0]['callback']['token']}", "Content-Type": "application/json"})[0] if fake.received else 0
    ok("a late/duplicate 'complete' callback is harmless (200, still completed)", late == 200 and (generation(a, s1) or {}).get("status") == "completed", str(late))
    if s_other:
        jcall(a, "DELETE", f"/api/stories/{s_other}")

    # ---- story 2: n8n reports a failure
    s2 = new_story(a, "GC-fail story")
    st, d = jcall(a, "POST", f"/api/stories/{s2}/generate")
    j = wait_for(lambda: (generation(a, s2) or {}).get("status") == "failed" and generation(a, s2), 40)
    ok("failure reported by n8n is recorded", bool(j) and j["error"]["stage"] == "images" and j["error"]["code"] == "scene_image_failed", str(j))
    if j:
        blob = json.dumps(j)
        ok("secrets in the n8n error text are redacted", "gsk_ABCDEFGH" not in blob and "abcdefghijklmnop" not in blob, blob[:300])
    st, story = jcall(a, "GET", f"/api/stories/{s2}")
    ok("story.status = failed", story and story["status"] == "failed", str(story and story.get("status")))
    first_job = j["id"] if j else ""
    st, d = jcall(a, "POST", f"/api/stories/{s2}/generate")
    ok("after a failure the user can try again (new job)", st == 202 and d["job"]["id"] != first_job, f"{st}")
    wait_for(lambda: (generation(a, s2) or {}).get("status") == "failed", 40)

    # ---- story 3: n8n crashes; the error handler reports by execution id
    s3 = new_story(a, "GC-exec story")
    jcall(a, "POST", f"/api/stories/{s3}/generate")
    j = wait_for(lambda: (generation(a, s3) or {}).get("status") == "running" and generation(a, s3), 30)
    exec_id = next((f"GC-EXEC-{x['job_id'][:8]}" for x in fake.received if x["title"].startswith("GC-exec")), "")
    c = Client(base)
    st, _, _ = c.call("POST", "/api/internal/n8n/executions/fail", json.dumps({"execution_id": exec_id, "node": "Render Video"}).encode(),
                      {"Content-Type": "application/json", "X-StorySpark-Secret": "wrong-secret-value-xxxx"})
    ok("execution-failure endpoint rejects a wrong secret (401)", st == 401, str(st))
    st, _, raw = c.call("POST", "/api/internal/n8n/executions/fail", json.dumps({"execution_id": exec_id, "node": "Render Video", "message": "connect ECONNREFUSED video-service:5001"}).encode(),
                        {"Content-Type": "application/json", "X-StorySpark-Secret": gen_settings.n8n_webhook_secret})
    ok("execution-failure endpoint accepts the shared secret (200)", st == 200, f"{st} {raw[:200]!r}")
    j = generation(a, s3)
    ok("job failed with the n8n step name", bool(j) and j["status"] == "failed" and j["error"]["code"] == "n8n_execution_failed" and "Render Video" in (j["error"]["message"] or ""), str(j))

    # ---- story 4: n8n is down
    fake.close()
    s4 = new_story(a, "GC-down story")
    jcall(a, "POST", f"/api/stories/{s4}/generate")
    j = wait_for(lambda: (generation(a, s4) or {}).get("status") == "failed" and generation(a, s4), 40)
    ok("n8n unreachable -> job failed with code n8n_unreachable (retryable)", bool(j) and j["error"]["code"] == "n8n_unreachable" and j["error"]["retryable"], str(j))

    width = max(len(n) for n, _, _ in RESULTS)
    for n, passed, detail in RESULTS:
        print(f"{'PASS' if passed else 'FAIL'}  {n.ljust(width)}  {'' if passed else detail}")
    failed = [r for r in RESULTS if not r[1]]
    print(f"\n{len(RESULTS) - len(failed)}/{len(RESULTS)} checks passed.  Now restart uvicorn + Docker, then run:  python -m app.tools_verify_generation check")
    return 1 if failed else 0


def check(base: str) -> int:
    a, b = Client(base), Client(base)
    a.login("a")
    b.login("b")
    with SessionLocal() as db:
        u = db.scalar(select(User).where(User.email == USERS["a"]))
        story = db.scalar(select(Story).where(Story.user_id == u.id, Story.title == "GC-ok story")) if u else None
    if not story:
        sys.exit("The completed test story was not found. Run 'run' first.")
    sid = str(story.id)
    ok("story still completed in the database", story.status == "completed", story.status)
    st, exp = jcall(a, "GET", f"/api/stories/{sid}/experience")
    ok("experience readable after the restart (n8n not involved)", st == 200 and exp["content"]["final_answer"] == "Because it helps everyone.", str(st))
    stv, _, vid = a.call("GET", f"/api/stories/{sid}/media/video")
    ok("MP4 intact after the restart", stv == 200 and hashlib.sha256(vid).hexdigest() == hashlib.sha256(_video_bytes()).hexdigest(), str(stv))
    for i in (1, 2, 3):
        s, _, d = a.call("GET", f"/api/stories/{sid}/media/comic_page?index={i}")
        ok(f"story page {i} intact", s == 200 and d == _jpeg_for(f"page{i}"), str(s))
    stp, _, pdf = a.call("GET", f"/api/stories/{sid}/comic.pdf")
    ok("PDF still builds (3 story pages)", stp == 200 and pdf.count(b"/Type /Page /Parent") == 3, str(stp))
    st, hist = jcall(a, "GET", "/api/history")
    ok("story is in A's history", st == 200 and any(i["story"]["id"] == sid for i in hist["items"]), str(st))
    by_title = {i["story"]["title"]: i for i in hist["items"]} if st == 200 else {}
    done = by_title.get("GC-ok story", {})
    ok("History: the completed story has cover, video and 3 story pages", bool(done) and bool(done["cover_url"]) and done["has_video"] and done["page_count"] == 3, str(done))
    failed = by_title.get("GC-fail story", {})
    ok("History: a failed story is listed (status failed, no files)", bool(failed) and failed["story"]["status"] == "failed" and failed["cover_url"] is None and not failed["has_video"], str(failed))
    ok("History: never lists drafts that were not generated", all(i["story"]["status"] != "draft" for i in hist.get("items", [])))
    stb, _, _ = b.call("GET", f"/api/stories/{sid}/media/video")
    ok("user B still cannot read it (404)", stb == 404, str(stb))
    width = max(len(n) for n, _, _ in RESULTS)
    for n, passed, detail in RESULTS:
        print(f"{'PASS' if passed else 'FAIL'}  {n.ljust(width)}  {'' if passed else detail}")
    failed = [r for r in RESULTS if not r[1]]
    print(f"\n{len(RESULTS) - len(failed)}/{len(RESULTS)} checks passed")
    return 1 if failed else 0


if __name__ == "__main__":
    args = sys.argv[1:]
    base, port = "http://127.0.0.1:8000", 5679
    for flag in ("--base-url", "--fake-port"):
        if flag in args:
            i = args.index(flag)
            value = args[i + 1]
            del args[i:i + 2]
            if flag == "--base-url":
                base = value
            else:
                port = int(value)
    cmd = args[0] if args else ""
    if cmd == "run":
        sys.exit(run(base, port))
    elif cmd == "check":
        sys.exit(check(base))
    elif cmd == "cleanup":
        cleanup()
    else:
        sys.exit(__doc__)
