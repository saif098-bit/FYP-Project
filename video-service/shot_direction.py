"""Optional shot selection for the copied motion-comic renderer."""

import json
import math
import struct
from functools import lru_cache
from pathlib import Path

ACTION_PANELS = {"character_action", "object_detail", "learning_concept", "cause_effect"}


@lru_cache(maxsize=1)
def load_model():
    path = Path(__file__).with_name("shot-model.json")
    model = json.loads(path.read_text(encoding="utf-8"))
    if model["format"] != "veloura-shot-chooser-v1":
        raise ValueError("Unsupported shot model format.")
    return model


def normalized(value, fallback):
    try:
        value = float(value)
    except (TypeError, ValueError):
        return fallback
    return min(1.0, max(0.0, value)) if math.isfinite(value) else fallback


def shot_features(panel, speaker, is_dialogue):
    head = next((head for head in panel.heads if head.get("id") == speaker), None)
    if head is None and len(panel.heads) == 1:
        head = panel.heads[0]
    side = {"left": 0.27, "right": 0.73}.get(panel.meta.get("speaker_side"), 0.5)
    target = normalized(head.get("fx"), side) if head else side
    kind = panel.meta.get("panel_type")
    return {
        "subjects": len(set(panel.chars)) if panel.chars else len(panel.heads),
        "dialogue": int(is_dialogue),
        "key_action": int(kind in ACTION_PANELS),
        "reading_card": 0,
        "subject_x": target,
        "subject_y": normalized(head.get("fy"), 0.5) if head else 0.5,
        "tight": int(kind == "close_up" or any(normalized(h.get("fr"), 0) >= 0.19 for h in panel.heads)),
    }


def predict(features):
    model = load_model()
    values = [struct.unpack("f", struct.pack("f", features[key]))[0] for key in model["features"]]
    scores = [0.0] * len(model["classes"])
    for tree in model["trees"]:
        node = tree[0]
        while "probabilities" not in node:
            key = "left" if values[node["feature"]] <= node["threshold"] else "right"
            node = tree[node[key]]
        scores = [a + b for a, b in zip(scores, node["probabilities"])]
    return model["classes"][scores.index(max(scores))]
