"""Validation of the story text n8n sends with `complete` (standard library only).

The content is stored as-is inside generation_jobs.result["content"] (JSON column that already exists),
so no database migration is needed. Unknown keys are dropped; nothing is invented when a field is absent.
"""
import re
from typing import Any

_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
MAX_CONTENT_CHARS = 60_000  # total text budget, protects the database row


def _text(v: Any, limit: int) -> str | None:
    if not isinstance(v, str):
        return None
    v = " ".join(_CONTROL.sub("", v).split())
    return v[:limit] or None


def _text_list(v: Any, max_items: int, limit: int) -> list[str]:
    if not isinstance(v, list):
        return []
    out = [t for t in (_text(x, limit) for x in v) if t]  # drop unusable items first, then cap
    return out[:max_items]


def _quiz(raw: Any) -> dict | None:
    if not isinstance(raw, dict) or type(raw.get("version")) is not int or raw["version"] != 1:
        return None
    activities = raw.get("activities")
    if not isinstance(activities, list):
        return None
    cleaned = []
    for value in activities[:6]:
        if not isinstance(value, dict):
            continue
        kind = value.get("kind")
        prompt = _text(value.get("prompt"), 240)
        feedback = _text(value.get("feedback"), 400)
        if kind not in ("choice", "branch", "recall", "reflect") or not prompt or not feedback:
            continue
        item = {"kind": kind, "prompt": prompt, "feedback": feedback}
        if kind in ("choice", "branch"):
            options = value.get("options")
            answer = value.get("answer_index")
            if not isinstance(options, list) or not 2 <= len(options) <= 4:
                continue
            labels = [_text(option, 180) for option in options]
            if any(label is None for label in labels) or len({label.casefold() for label in labels}) != len(labels):
                continue
            if type(answer) is not int or not 0 <= answer < len(labels):
                continue
            item.update(options=labels, answer_index=answer)
        if kind == "branch":
            mode = value.get("mode")
            hint = _text(value.get("hint"), 220)
            setup = _text(value.get("setup"), 600 if mode == "transfer" else 180) or ""
            consequences = value.get("consequences")
            if mode not in ("practice", "transfer") or not hint or not isinstance(consequences, list):
                continue
            if len(consequences) != len(item["options"]) or any(not isinstance(text, str) for text in consequences):
                continue
            outcomes = [_text(text, 300) or "" for text in consequences]
            if mode == "transfer" and (not setup or not all(outcomes)):
                continue
            item.update(mode=mode, hint=hint, setup=setup, consequences=outcomes)
            scene_number = value.get("scene_number")
            if type(scene_number) is int and 1 <= scene_number <= 40:
                item["scene_number"] = scene_number
        cleaned.append(item)
    return {"version": 1, "activities": cleaned} if cleaned else None


def clean_story_content(raw: Any) -> dict | None:
    """Return a cleaned content dict, or None when nothing usable was sent. Raises ValueError for a non-object."""
    if raw is None:
        return None
    if not isinstance(raw, dict):
        raise ValueError("content must be an object.")

    out: dict[str, Any] = {}
    for key, limit in (("curiosity_question", 300), ("final_answer", 500)):
        t = _text(raw.get(key), limit)
        if t:
            out[key] = t
    facts = _text_list(raw.get("key_facts"), 6, 300)
    if facts:
        out["key_facts"] = facts
    objectives = _text_list(raw.get("learning_objectives"), 5, 200)
    if objectives:
        out["learning_objectives"] = objectives
    quiz = _quiz(raw.get("quiz"))
    if quiz:
        out["quiz"] = quiz

    chars = []
    for c in raw.get("characters") if isinstance(raw.get("characters"), list) else []:
        if not isinstance(c, dict):
            continue
        name = _text(c.get("name"), 60)
        if not name:
            continue
        item = {"name": name}
        for k, lim in (("role", 60), ("description", 300)):
            t = _text(c.get(k), lim)
            if t:
                item[k] = t
        chars.append(item)
    if chars:
        out["characters"] = chars[:6]

    scenes = []
    for s in raw.get("scenes") if isinstance(raw.get("scenes"), list) else []:
        if not isinstance(s, dict):
            continue
        num = s.get("scene_number")
        text = _text(s.get("text"), 1500)
        if isinstance(num, bool) or not isinstance(num, int) or not 1 <= num <= 99 or not text:
            continue
        scenes.append({"scene_number": num, "text": text})
    if scenes:
        out["scenes"] = scenes[:40]

    if not out:
        return None
    if sum(len(str(v)) for v in out.values()) > MAX_CONTENT_CHARS:
        raise ValueError("content is too large.")
    return out
