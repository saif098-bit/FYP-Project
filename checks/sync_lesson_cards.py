"""Embed the same QA-tested cards in n8n, where the code node has no filesystem access."""
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "backend"))
from app.lesson_quality import _HONESTY, _SHARING, _general

path = root / "n8n/veloura-v16.3.template.json"
data = path.read_text(encoding="utf-8")
node = next(n for n in json.loads(data)["nodes"] if n["name"] == "Check Story Response")
code = node["parameters"]["jsCode"]
cards = json.dumps([_HONESTY, _SHARING, _general("GOAL_TEXT")], ensure_ascii=False, separators=(",", ":"))
start = "  // Local scenario repair"
end = "  // Detect collisions"
block = (root / "n8n/scenario-repair.inc.js").read_text(encoding="utf-8-sig").rstrip().replace("CARD_DATA", cards)
quiz = next(n for n in json.loads(data)["nodes"] if n["name"] == "Build Story Quiz")["parameters"]["jsCode"]
helper = quiz[quiz.index("function similarOption"):quiz.index("function createQuiz")].strip()
block = block.replace("OPTION_HELPER", helper)
updated = code[:code.index(start)] + block + "\n" + code[code.index(end):]
if "--write" in sys.argv:
    encode = lambda s: json.dumps(s, ensure_ascii=False)
    assert data.count(encode(code)) == 1
    path.write_text(data.replace(encode(code), encode(updated)), encoding="utf-8", newline="\n")
elif updated != code:
    raise SystemExit("Regenerate the planner using checks/sync_lesson_cards.py --write")
