"""Local browser fixture for the built story experience."""

import argparse
import json
import zipfile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
RUN = ROOT.parent / "video-service" / "live-test-output"
VIDEO = "/fixture-video.mp4"
ACTIVITIES = [
    {"kind": "choice", "prompt": "What should Mia do with the wrapper?",
     "feedback": "Use the bin to keep the park clean.",
     "options": ["Leave it on the ground", "Put it in the bin"], "answer_index": 1},
    {"kind": "recall", "prompt": "How can we keep a shared park clean?",
     "feedback": "Put litter in the right bin."},
    {"kind": "reflect", "prompt": "When could you use this lesson?",
     "feedback": "Tell someone how you would help during a picnic."},
]
MISSIONS = [
    {"kind": "branch", "mode": "practice", "setup": "Mia is holding an orange wrapper at the park.", "scene_number": 1,
     "prompt": "What should Mia do with the wrapper?", "hint": "Look for somewhere litter belongs.",
     "feedback": "Use the bin to keep the park clean.", "options": ["Leave it on the ground", "Put it in the bin"],
     "consequences": ["The wrapper stays where others play.", "The playground stays clean."], "answer_index": 1},
    {"kind": "branch", "mode": "transfer", "setup": "A paper cup rolls under your picnic table.",
     "prompt": "What could you do with the cup?", "hint": "Think about the people who will use the table next.",
     "feedback": "Put litter in the right bin.", "options": ["Find a bin", "Leave it under the table"],
     "consequences": ["You leave the picnic area clean.", "The next person still finds litter."], "answer_index": 0},
]


class Fixture(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / "dist"), **kwargs)

    def do_GET(self):
        route = urlsplit(self.path).path
        if route == "/api/auth/me":
            self.send_json({"id": "fixture", "name": "Preview", "email": "preview@example.invalid"})
        elif route == "/fixture-park.jpg":
            with zipfile.ZipFile(ROOT.parents[2] / "project fyp.zip") as archive:
                image = next(name for name in archive.namelist()
                             if "06616392-945f-4f52-b70d-8583a05e8711" in name and name.endswith("/scene_002.jpg"))
                data = archive.read(image)
            self.send_response(200)
            self.send_header("Content-Type", "image/jpeg")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        elif route in ("/api/stories/quiz-fixture/experience", "/api/stories/legacy-fixture/experience",
                       "/api/stories/mission-fixture/experience"):
            story_id = route.split("/")[3]
            content = {"quiz": {"version": 1, "activities": MISSIONS if story_id == "mission-fixture" else ACTIVITIES}}
            self.send_json({
                "story": {"id": story_id, "title": "The Clean Park",
                          "topic": "Keeping the park clean", "age_group_label": "Ages 5-7", "status": "completed"},
                "completed_at": None, "curious_image_url": None,
                "content": content if story_id != "legacy-fixture" else None, "warnings": [],
                "assets": {"cover": None, "scene_images": [{"index": 1, "url": "/fixture-park.jpg"}] if story_id == "mission-fixture" else [], "intro_pages": [], "comic_pages": [],
                           "video": None, "pdf_url": None},
            })
        elif route == "/api/stories/generated-fixture/experience":
            report = json.loads((RUN / "run-summary.json").read_text(encoding="utf-8"))
            quiz = json.loads((RUN / "story-quiz.json").read_text(encoding="utf-8"))
            self.send_json({
                "story": {"id": "generated-fixture", "title": report["story"]["title"],
                          "topic": report["story"]["topic"], "age_group_label": "Story preview",
                          "status": "completed"},
                "completed_at": None, "curious_image_url": None,
                "content": {"quiz": quiz, "final_answer": report["story"]["lesson"]}, "warnings": [],
                "assets": {
                    "cover": None, "scene_images": [], "intro_pages": [], "comic_pages": [],
                    "video": {"url": VIDEO, "download_url": VIDEO, "content_type": "video/mp4", "size_bytes": 0},
                    "pdf_url": None,
                },
            })
        else:
            if route.endswith("/learn"):
                self.path = "/index.html"
            super().do_GET()

    def translate_path(self, path):
        if urlsplit(path).path == VIDEO:
            report = json.loads((RUN / "run-summary.json").read_text(encoding="utf-8"))
            return str(RUN / Path(report["video"]["filename"]).name)
        return super().translate_path(path)

    def send_json(self, content):
        raw = json.dumps(content).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=15301)
    ThreadingHTTPServer(("127.0.0.1", parser.parse_args().port), Fixture).serve_forever()
