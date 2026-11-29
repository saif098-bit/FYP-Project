"""Developer tool: prove that a stored story survives restarts and is private to its owner, WITHOUT running n8n.

Run from the backend folder, with the API running (uvicorn) and N8N_CALLBACK_SECRET set in backend/.env:

    python -m app.tools_verify_persistence seed      # creates 2 throw-away users + 1 story with synthetic files,
                                                     # uploaded through the real n8n callback endpoints
    (now stop uvicorn, restart Docker/PostgreSQL, start uvicorn again)
    python -m app.tools_verify_persistence check     # logs in again and verifies everything from disk + database
    python -m app.tools_verify_persistence cleanup   # removes ONLY the two throw-away users and their files

Only users whose e-mail starts with "persist-check-" and ends with "@storyspark.invalid" are ever touched.
The files are synthetic (a tiny JPEG and a fake MP4 header), so this checks storage/auth/streaming, not video quality.
Optional: --base-url http://127.0.0.1:8000
"""
import base64
import hashlib
import hmac
import http.cookiejar
import json
import shutil
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone

from sqlalchemy import select

from .database import SessionLocal
from .generation_models import GenerationJob
from .generation_security import make_job_token
from .generation_settings import gen_settings
from .config import settings
from .models import Story, User
from .security import hash_password

DOMAIN = "@example.com"
USERS = {"a": f"persist-check-a{DOMAIN}", "b": f"persist-check-b{DOMAIN}"}
TITLE = "Persistence check story"
_JPEG = base64.b64decode(
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAeACgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDPBTqVTgT/2Q=="
)


def _jpeg_for(label: str) -> bytes:
    # Valid JPEG + a few trailing marker bytes so every file has different content (lets us check page ORDER).
    return _JPEG + b"\n" + label.encode()


def _video_bytes() -> bytes:
    head = b"\x00\x00\x00\x18ftypisom\x00\x00\x02\x00isomiso2"
    return head + bytes((i * 31 + 7) % 251 for i in range(300_000))


def _password(label: str) -> str:
    return hmac.new(settings.secret_key.encode(), f"persistence-check:{label}".encode(), hashlib.sha256).hexdigest()[:24] + "Aa1!"


class Client:
    def __init__(self, base: str):
        self.base = base.rstrip("/")
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def call(self, method, path, body=None, headers=None):
        req = urllib.request.Request(self.base + path, data=body, method=method, headers=headers or {})
        try:
            with self.opener.open(req, timeout=120) as r:
                return r.status, dict(r.headers), r.read()
        except urllib.error.HTTPError as e:
            return e.code, dict(e.headers), e.read()

    def login(self, label):
        body = json.dumps({"email": USERS[label], "password": _password(label), "remember_me": False}).encode()
        status, _, data = self.call(
            "POST", "/api/auth/login", body, {"Content-Type": "application/json", "X-Requested-With": "StorySpark"}
        )
        if status != 200:
            sys.exit(f"login as user {label} failed ({status}): {data[:200]!r}. Did you run 'seed'?")


def _get_users(db):
    return {k: db.scalar(select(User).where(User.email == e)) for k, e in USERS.items()}


def seed(base: str) -> None:
    if not gen_settings.callbacks_configured:
        sys.exit("Set N8N_CALLBACK_SECRET (32+ chars) in backend/.env first.")
    with SessionLocal() as db:
        users = _get_users(db)
        for k, u in users.items():
            if u is None:
                u = User(name=f"Persistence check {k.upper()}", email=USERS[k], password_hash=hash_password(_password(k)),
                         is_verified=True, verified_at=datetime.now(timezone.utc))
                db.add(u)
                db.flush()
                users[k] = u
        story = Story(user_id=users["a"].id, title=TITLE, topic="Keeping parks clean", age_group="5-7",
                      learning_objectives=["Use the bin"], status="generating")
        db.add(story)
        db.flush()
        job = GenerationJob(story_id=story.id, user_id=users["a"].id, status="dispatched", attempt=1, input_snapshot={})
        db.add(job)
        db.commit()
        job_id, attempt, story_id = job.id, job.attempt, story.id
    token = make_job_token(gen_settings.n8n_callback_secret, job_id, attempt)
    c = Client(base)

    def put(kind, index, data, ctype):
        s, _, body = c.call("PUT", f"/api/internal/n8n/jobs/{job_id}/assets/{kind}?index={index}", data,
                            {"Authorization": f"Bearer {token}", "Content-Type": ctype})
        if s != 200:
            sys.exit(f"upload {kind}/{index} failed ({s}): {body[:200]!r}")

    put("cover", 0, _jpeg_for("cover"), "image/jpeg")
    for i in (1, 2):
        put("scene_image", i, _jpeg_for(f"scene{i}"), "image/jpeg")
        put("intro_page", i, _jpeg_for(f"intro{i}"), "image/jpeg")
    for i in (1, 2, 3):
        put("comic_page", i, _jpeg_for(f"page{i}"), "image/jpeg")
    put("video", 0, _video_bytes(), "video/mp4")
    content = {"curiosity_question": "Why should we keep our park clean?", "final_answer": "Clean parks are safe and fun for everyone."}
    s, _, body = c.call("POST", f"/api/internal/n8n/jobs/{job_id}/complete",
                        json.dumps({"scene_count": 2, "page_count": 3, "content": content}).encode(),
                        {"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    if s != 200:
        sys.exit(f"complete failed ({s}): {body[:300]!r}")
    print(f"SEED OK. story_id={story_id} job_id={job_id}\nNow restart uvicorn / Docker, then run:  python -m app.tools_verify_persistence check")


def check(base: str) -> int:
    with SessionLocal() as db:
        users = _get_users(db)
        if not users["a"] or not users["b"]:
            sys.exit("Throw-away users not found. Run 'seed' first.")
        story = db.scalar(select(Story).where(Story.user_id == users["a"].id, Story.title == TITLE).order_by(Story.created_at.desc()))
        if not story:
            sys.exit("Seeded story not found. Run 'seed' first.")
        sid = str(story.id)
    a, b, anon = Client(base), Client(base), Client(base)
    a.login("a")
    b.login("b")
    results: list[tuple[str, bool, str]] = []

    def ok(name, cond, detail=""):
        results.append((name, bool(cond), detail))

    s, _, d = a.call("GET", "/api/history")
    hist = json.loads(d) if s == 200 else {}
    ok("A: history lists the story", s == 200 and any(i["story"]["id"] == sid for i in hist.get("items", [])), f"status {s}")
    s, _, d = b.call("GET", "/api/history")
    ok("B: history does NOT list A's story", s == 200 and all(i["story"]["id"] != sid for i in json.loads(d)["items"]), f"status {s}")

    s, _, d = a.call("GET", f"/api/stories/{sid}/experience")
    exp = json.loads(d) if s == 200 else {}
    assets = exp.get("assets", {})
    ok("A: experience loads", s == 200, f"status {s}")
    ok("A: question persisted", (exp.get("content") or {}).get("curiosity_question") == "Why should we keep our park clean?")
    ok("A: 3 story pages, 2 intro pages kept separate", len(assets.get("comic_pages", [])) == 3 and len(assets.get("intro_pages", [])) == 2)
    ok("A: curious image present", bool(exp.get("curious_image_url")))

    def sha(x):
        return hashlib.sha256(x).hexdigest()

    s, _, d = a.call("GET", f"/api/stories/{sid}/media/cover")
    ok("A: cover bytes identical to what was uploaded", s == 200 and sha(d) == sha(_jpeg_for("cover")), f"status {s}")
    for i in (1, 2, 3):
        s, _, d = a.call("GET", f"/api/stories/{sid}/media/comic_page?index={i}")
        ok(f"A: story page {i} identical (order preserved)", s == 200 and sha(d) == sha(_jpeg_for(f"page{i}")), f"status {s}")
    s, h, d = a.call("GET", f"/api/stories/{sid}/media/video")
    ok("A: full MP4 identical", s == 200 and sha(d) == sha(_video_bytes()), f"status {s}")
    s, h, d = a.call("GET", f"/api/stories/{sid}/media/video", headers={"Range": "bytes=100-199"})
    ok("A: video Range request -> 206, 100 bytes", s == 206 and len(d) == 100 and d == _video_bytes()[100:200], f"status {s}")
    s, h, d = a.call("GET", f"/api/stories/{sid}/media/video?download=1")
    ok("A: video download has attachment header", s == 200 and "attachment" in h.get("Content-Disposition", h.get("content-disposition", "")), f"status {s}")
    s, h, d = a.call("GET", f"/api/stories/{sid}/comic.pdf")
    ok("A: PDF has exactly the 3 story pages", s == 200 and d.startswith(b"%PDF") and d.count(b"/Type /Page /Parent") == 3, f"status {s}")

    for name, path in (("experience", f"/api/stories/{sid}/experience"), ("cover", f"/api/stories/{sid}/media/cover"),
                       ("video", f"/api/stories/{sid}/media/video"), ("PDF", f"/api/stories/{sid}/comic.pdf"),
                       ("page 1", f"/api/stories/{sid}/media/comic_page?index=1")):
        s, _, _ = b.call("GET", path)
        ok(f"B (other user): {name} -> 404", s == 404, f"status {s}")
        s, _, _ = anon.call("GET", path)
        ok(f"Signed-out: {name} -> 401", s == 401, f"status {s}")
    s, _, _ = a.call("GET", f"/api/stories/{sid}/media/..%2F..%2F.env")
    ok("A: path-traversal kind -> 404", s == 404, f"status {s}")
    s, _, _ = a.call("GET", f"/api/stories/{sid}/media/comic_page?index=99")
    ok("A: missing page -> 404", s == 404, f"status {s}")

    width = max(len(n) for n, _, _ in results)
    for n, passed, detail in results:
        print(f"{'PASS' if passed else 'FAIL'}  {n.ljust(width)}  {'' if passed else detail}")
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
    return 1 if failed else 0


def cleanup() -> None:
    with SessionLocal() as db:
        for u in _get_users(db).values():
            if u is None or not (u.email.startswith("persist-check-") and u.email.endswith(DOMAIN)):
                continue
            folder = gen_settings.media_root / str(u.id)
            db.delete(u)  # stories/jobs/assets rows follow through ON DELETE CASCADE
            db.commit()
            shutil.rmtree(folder, ignore_errors=True)
            print(f"removed {u.email} and {folder}")


if __name__ == "__main__":
    args = [x for x in sys.argv[1:]]
    base = "http://127.0.0.1:8000"
    if "--base-url" in args:
        i = args.index("--base-url")
        base = args[i + 1]
        del args[i:i + 2]
    cmd = args[0] if args else ""
    if cmd == "seed":
        seed(base)
    elif cmd == "check":
        sys.exit(check(base))
    elif cmd == "cleanup":
        cleanup()
    else:
        sys.exit(__doc__)
