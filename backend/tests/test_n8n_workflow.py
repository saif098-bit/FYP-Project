"""Checks of n8n/veloura.storyspark.json. Run from backend/:  python -m unittest discover -s tests -t . -v

* Structure tests need only Python.
* Behaviour tests need Node.js (they run the REAL Code-node source and the REAL expressions of the workflow with a
  mocked n8n environment) against a small fake StorySpark server. The fake server is a MODEL of the callback API:
  it reuses the real token, file-sniffing and content-cleaning modules, but it is not FastAPI. They are skipped when
  Node.js is missing. None of this proves behaviour inside a real n8n; see the project README for live integration testing.
"""
import base64
import json
import re
import shutil
import subprocess
import tempfile
import threading
import unittest
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from app.generation_media import allowed_types, sniff_content_type
from app.generation_security import make_job_token
from app.story_content import clean_story_content
from tests.test_pure_helpers import JPEGS

ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = ROOT / "n8n" / "veloura.storyspark.json"
HARNESS = Path(__file__).resolve().parent / "n8n_node_harness.js"
SECRET = "unit-test-callback-secret-0123456789abcdef"
STAGES = ["planning", "script", "characters", "images", "narration", "comic", "video"]  # = generation_models.STAGES
KINDS = ("cover", "scene_image", "intro_page", "comic_page", "video")
INDEXED = ("scene_image", "intro_page", "comic_page")


class FakeBackend:
    """Model of /api/internal/n8n/* (same rules as routers/n8n_callbacks.py)."""

    def __init__(self):
        self.jobs: dict[str, dict] = {}
        self.requests = 0
        outer = self

        class H(BaseHTTPRequestHandler):
            def log_message(self, *a):  # quiet
                pass

            def _reply(self, status, obj):
                data = json.dumps(obj).encode()
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def _handle(self, method):
                outer.requests += 1
                u = urlsplit(self.path)
                m = re.fullmatch(r"/api/internal/n8n/jobs/([0-9a-f-]{36})/(progress|complete|assets/([a-z_]+))", u.path)
                length = int(self.headers.get("Content-Length") or 0)
                body = self.rfile.read(length) if length else b""
                if not m:
                    return self._reply(404, {"detail": {"code": "not_found"}})
                job = outer.jobs.get(m.group(1))
                token = self.headers.get("Authorization", "")[7:]
                if not job or token != make_job_token(SECRET, m.group(1), job["attempt"]):
                    return self._reply(401, {"detail": {"code": "invalid_job_token"}})
                if job["status"] not in ("dispatched", "running"):
                    return self._reply(409, {"detail": {"code": "job_not_active"}})
                what = m.group(2)
                if what == "progress" and method == "POST":
                    b = json.loads(body)
                    if b["stage"] not in STAGES or b["state"] not in ("started", "completed"):
                        return self._reply(422, {"detail": {"code": "validation_error"}})
                    job["status"] = "running"
                    job["events"].append((b["stage"], b["state"], b.get("n8n_execution_id")))
                    return self._reply(200, {"status": "running"})
                if what.startswith("assets/") and method == "PUT":
                    kind = m.group(3)
                    idx = int(parse_qs(u.query).get("index", ["0"])[0])
                    ctype = self.headers.get("Content-Type", "").split(";")[0]
                    if kind not in KINDS:
                        return self._reply(400, {"detail": {"code": "invalid_kind"}})
                    if (kind in INDEXED and not 1 <= idx <= 40) or (kind not in INDEXED and idx != 0):
                        return self._reply(400, {"detail": {"code": "invalid_index"}})
                    if ctype not in allowed_types(kind):
                        return self._reply(415, {"detail": {"code": "unsupported_type"}})
                    if sniff_content_type(body[:16]) != ctype:
                        return self._reply(415, {"detail": {"code": "content_mismatch"}})
                    job["assets"][(kind, idx)] = body
                    return self._reply(200, {"kind": kind, "index": idx, "content_type": ctype, "size_bytes": len(body)})
                if what == "complete" and method == "POST":
                    b = json.loads(body)
                    pages = sorted(i for k, i in job["assets"] if k == "comic_page")
                    intro = sorted(i for k, i in job["assets"] if k == "intro_page")
                    problems = []
                    if ("video", 0) not in job["assets"]:
                        problems.append("video missing")
                    if not pages or pages != list(range(1, len(pages) + 1)):
                        problems.append("pages")
                    if intro and intro != list(range(1, len(intro) + 1)):
                        problems.append("intro")
                    if b.get("page_count") is not None and b["page_count"] != len(pages):
                        problems.append("page_count")
                    if problems:
                        return self._reply(409, {"detail": {"code": "incomplete_assets", "message": ", ".join(problems)}})
                    job["status"] = "completed"
                    job["complete"] = {**b, "content": clean_story_content(b.get("content"))}
                    return self._reply(200, {"status": "completed"})
                return self._reply(405, {"detail": {"code": "bad_method"}})

            def do_POST(self):
                self._handle("POST")

            def do_PUT(self):
                self._handle("PUT")

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), H)
        self.url = f"http://127.0.0.1:{self.server.server_address[1]}"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def new_job(self, status="dispatched", attempt=1) -> tuple[str, str]:
        jid = str(uuid.uuid4())
        self.jobs[jid] = {"attempt": attempt, "status": status, "events": [], "assets": {}, "complete": None}
        return jid, make_job_token(SECRET, jid, attempt)

    def close(self):
        self.server.shutdown()
        self.server.server_close()


class WorkflowStructure(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.wf = json.loads(WORKFLOW.read_text(encoding="utf-8"))
        cls.nodes = {n["name"]: n for n in cls.wf["nodes"]}

    def test_unique_names_and_valid_links(self):
        names = [n["name"] for n in self.wf["nodes"]]
        self.assertEqual(len(names), len(set(names)))
        for src, kinds in self.wf["connections"].items():
            self.assertIn(src, self.nodes)
            for outs in kinds.values():
                for branch in outs:
                    for c in branch:
                        self.assertIn(c["node"], self.nodes)

    def test_webhook_is_authenticated_and_answers_immediately(self):
        p = self.nodes["StorySpark Webhook"]["parameters"]
        self.assertEqual((p["httpMethod"], p["authentication"], p.get("responseMode", "onReceived")),
                         ("POST", "headerAuth", "onReceived"))
        self.assertEqual(self.wf["connections"]["StorySpark Webhook"]["main"][0][0]["node"], "Input")
        self.assertIn("When clicking ‘Execute workflow’", self.wf["connections"])  # manual trigger kept

    def test_no_new_secret_literals(self):
        for name, n in self.nodes.items():
            if name.startswith(("SS ", "StorySpark")):
                blob = json.dumps(n)
                self.assertNotRegex(blob, r"gsk_[A-Za-z0-9]{8,}", name)
                self.assertNotRegex(blob, r"[0-9a-f]{40,}", name)

    def test_progress_nodes_are_side_branches_listed_first(self):
        for src, kinds in self.wf["connections"].items():
            outs = kinds.get("main", [[]])[0]
            prog = [c["node"] for c in outs if c["node"].startswith("SS Progress")]
            if prog:
                self.assertEqual(outs[0]["node"], prog[0])
                self.assertNotIn("main", self.wf["connections"].get(prog[0], {}))  # leaf: cannot alter the pipeline


@unittest.skipUnless(shutil.which("node"), "Node.js not installed")
class NodeBehaviour(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fake = FakeBackend()
        cls.tmp = Path(tempfile.mkdtemp())

    @classmethod
    def tearDownClass(cls):
        cls.fake.close()
        shutil.rmtree(cls.tmp, ignore_errors=True)

    ORDER = ["planning started", "plan ready", "characters ready", "script ready", "drawing scenes", "scenes drawn",
             "comic started", "pages ready", "narration ready"]

    def run_node(self, job_id, token, **over):
        body = {
            "contract_version": 2, "job_id": job_id, "story_id": str(uuid.uuid4()), "attempt": 1,
            "title": "Ali and the Clean Park", "topic": "Why we keep parks clean", "age_group": "5-7",
            "learning_objectives": ["Put rubbish in the bin", "Care for shared places"],
            "notes": "Please include a friendly dog.",
            "callback": {"base_url": self.fake.url, "token": token},
        }
        cfg = {
            "workflow": str(WORKFLOW), "scenario": "x", "body": body, "jpeg": JPEGS["rgb"],
            "mp4": base64.b64encode(b"\x00\x00\x00\x18ftypisom" + bytes(range(200)) * 50).decode(),
            "plan": {"adventure_question": "Why do parks need our help?", "final_answer": "Clean parks keep everyone safe.",
                     "key_facts": ["Litter harms animals", "Bins keep parks tidy"], "learning_objectives": ["Put rubbish in the bin"],
                     "characters_needed": [{"name": "Ali", "role": "hero", "description": "A kind boy"}]},
            "progress_order": [f"SS Progress: {n}" for n in self.ORDER],
        }
        cfg.update(over)
        f = self.tmp / f"{uuid.uuid4().hex}.json"
        f.write_text(json.dumps(cfg))
        r = subprocess.run(["node", str(HARNESS), str(f)], capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stderr)
        return json.loads(r.stdout.strip().splitlines()[-1])

    def test_real_inputs_reach_input_node_and_planner_prompt(self):
        jid, tok = self.fake.new_job()
        out = self.run_node(jid, tok)
        i = out["input"]
        self.assertEqual((i["topic"], i["age_group"], i["title"], i["attempt"]), ("Why we keep parks clean", "5-7", "Ali and the Clean Park", 1))
        self.assertEqual(i["learning_objective"], "Put rubbish in the bin; Care for shared places")
        self.assertEqual((i["job_id"], i["callback_token"]), (jid, tok))
        head = out["planner_prompt_head"]
        for needle in ("Why we keep parks clean", "Target age: 5-7", "Put rubbish in the bin; Care for shared places",
                       "Requested story title", "Ali and the Clean Park", "friendly dog"):
            self.assertIn(needle, head)
        self.assertNotIn("No Bullying", head)  # the hard-coded example never replaces the request

    def test_planner_retry_models_keep_the_real_request_schema(self):
        for model in ("openai/gpt-oss-120b", "openai/gpt-oss-20b"):
            with self.subTest(model=model):
                jid, tok = self.fake.new_job()
                out = self.run_node(jid, tok, planner_model=model)
                self.assertEqual(out["planner_model"], model)
                self.assertTrue(out["planner_strict"])

    def test_empty_objectives_fall_back_to_topic_not_to_the_example(self):
        cfgbody = {"learning_objectives": [], "notes": None}
        jid2, tok2 = self.fake.new_job()
        f = self.tmp / "empty.json"
        cfg = {"workflow": str(WORKFLOW), "scenario": "x", "jpeg": JPEGS["rgb"], "mp4": "AAAAGGZ0eXBpc29t", "plan": {},
               "progress_order": [], "body": {"job_id": jid2, "attempt": 1, "title": "T", "topic": "Sharing toys", "age_group": "7-11",
               **cfgbody, "callback": {"base_url": self.fake.url, "token": tok2}}}
        f.write_text(json.dumps(cfg))
        r = subprocess.run(["node", str(HARNESS), str(f)], capture_output=True, text=True, timeout=60)
        o = json.loads(r.stdout.strip().splitlines()[-1])
        self.assertEqual(o["input"]["learning_objective"], "Sharing toys")
        self.assertEqual(o["input"]["notes"], "")

    def test_manual_run_keeps_original_example_and_sends_nothing(self):
        before = self.fake.requests
        out = self.run_node("", "", manual=True)
        self.assertEqual(out["input"]["topic"], "No Bullying Just Friends")
        self.assertEqual(out["input"]["job_id"], "")
        self.assertEqual(out["built"], [])
        self.assertNotIn("thrown", out)
        self.assertEqual(self.fake.requests, before)  # not a single HTTP call

    def test_full_run_progress_files_order_and_completion(self):
        jid, tok = self.fake.new_job()
        out = self.run_node(jid, tok)
        self.assertNotIn("thrown", out, out.get("thrown"))
        self.assertEqual(out["errors"], [])
        job = self.fake.jobs[jid]
        self.assertEqual(job["status"], "completed")
        events = [(s, st) for s, st, _ in job["events"]]
        self.assertEqual(events[0], ("planning", "started"))
        self.assertEqual(events[-1], ("video", "completed"))
        self.assertEqual(len(events), 14)
        self.assertTrue(all(e[2] == "4711" for e in job["events"]))  # execution id sent for diagnosis
        kinds = sorted(job["assets"])
        self.assertEqual(kinds, sorted([("intro_page", 1), ("intro_page", 2)] + [("comic_page", i) for i in (1, 2, 3, 4)]
                                       + [("scene_image", i) for i in (1, 2, 3, 4, 5)] + [("video", 0)]))
        a = job["assets"]
        self.assertTrue(a[("intro_page", 1)].endswith(b"page1") and a[("intro_page", 2)].endswith(b"page2"))
        # story pages are numbered from 1 and keep reading order (workflow pages 3..6)
        for story_idx, wf_page in zip((1, 2, 3, 4), (3, 4, 5, 6)):
            self.assertTrue(a[("comic_page", story_idx)].endswith(f"page{wf_page}".encode()))
        for n in (1, 2, 3, 4, 5):
            self.assertTrue(a[("scene_image", n)].endswith(f"scene{n}".encode()))
        done = job["complete"]
        self.assertEqual((done["page_count"], done["scene_count"]), (4, 5))
        self.assertEqual(done["content"]["curiosity_question"], "Why do parks need our help?")
        self.assertEqual(done["content"]["characters"], [{"name": "Ali", "role": "hero", "description": "A kind boy"}])

    def test_wrong_token_never_breaks_progress_but_uploads_fail(self):
        jid, _ = self.fake.new_job()
        out = self.run_node(jid, "0" * 64)
        self.assertEqual(out["errors"], [])  # progress is informational
        self.assertIn("HTTP 401", out["thrown"])
        self.assertEqual(self.fake.jobs[jid]["assets"], {})

    def test_upload_to_finished_job_is_refused(self):
        jid, tok = self.fake.new_job(status="failed")
        out = self.run_node(jid, tok)
        self.assertIn("HTTP 409", out["thrown"])

    def test_unknown_page_kind_is_a_loud_error(self):
        jid, tok = self.fake.new_job()
        out = self.run_node(jid, tok, page_kinds=["meet_the_characters", "mystery", "comic"])
        self.assertIn('unknown page_kind "mystery"', out["thrown"])
        self.assertEqual(self.fake.jobs[jid]["assets"], {})

    def test_finish_refuses_when_a_file_is_not_confirmed(self):
        jid, tok = self.fake.new_job()
        out = self.run_node(jid, tok, drop_response=True)
        self.assertIn("only", out["thrown"])
        self.assertNotEqual(self.fake.jobs[jid]["status"], "completed")


if __name__ == "__main__":
    unittest.main()
