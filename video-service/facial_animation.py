"""Prepare speech and blink plans before the existing render workers are forked."""
from bisect import bisect_right
from collections import OrderedDict
from dataclasses import dataclass
from hashlib import sha256
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from time import monotonic
import wave

import numpy as np
from PIL import Image

from face_rig import FaceRig, MOUTHS, approved_rigs, detect_features, image_key, prepare_rig, speaker_head

LOCAL_RHUBARB = Path(__file__).with_name(".rhubarb") / "rhubarb"
IMAGE_RHUBARB = Path("/opt/storyspark/rhubarb/rhubarb")
MAX_PREPARATION_SECONDS = 24
MAX_CLIP_SECONDS = 12
MAX_ANALYZED_SECONDS = 48
MAX_DISTINCT_CLIPS = 14
MAX_RIGS = 16
_rig_cache = OrderedDict()


@dataclass(frozen=True)
class Cues:
    starts: tuple
    ends: tuple
    shapes: tuple

    def shape(self, seconds):
        index = bisect_right(self.starts, seconds) - 1
        return self.shapes[index] if index >= 0 and seconds < self.ends[index] else "X"


@dataclass(frozen=True)
class Animation:
    rig: FaceRig
    cues: Cues
    voice_offset: float
    blink_at: float | None

    def patches(self, time):
        shape = self.cues.shape(time - self.voice_offset)
        yield self.rig.mouth, self.rig.mouth.frames[shape]
        if self.blink_at is not None:
            distance = abs(time - self.blink_at)
            if distance < .082:
                state = "closed" if distance <= .036 else "half"
                for eye in self.rig.eyes:
                    yield eye, eye.frames[state]


def rhubarb_binary():
    preferred = os.getenv("RHUBARB_BINARY")
    if preferred:
        return shutil.which(preferred)
    for binary in (IMAGE_RHUBARB, LOCAL_RHUBARB):
        if binary.is_file() and os.access(binary, os.X_OK):
            return str(binary)
    return shutil.which("rhubarb")


def parse_cues(output, duration):
    data = json.loads(output)
    raw = data.get("mouthCues") if isinstance(data, dict) else None
    if not isinstance(raw, list) or not raw or len(raw) > 2200:
        raise ValueError("invalid mouth cue list")
    starts, ends, shapes = [], [], []
    min_start = 0
    for item in raw:
        start, end, shape = float(item["start"]), float(item["end"]), item["value"]
        if not (math.isfinite(start) and math.isfinite(end) and min_start <= start < end <= duration + .03
                and shape in MOUTHS):
            raise ValueError("invalid mouth cue interval")
        starts.append(start)
        ends.append(min(end, duration))
        shapes.append(shape)
        min_start = end - .0001
    if not any(shape != "X" for shape in shapes):
        raise ValueError("no usable speech cues")
    return Cues(tuple(starts), tuple(ends), tuple(shapes))


def analyze_audio(binary, audio, sample_rate, text, timeout, workdir):
    pcm = (np.clip(audio, -1, 1) * 32767).astype("<i2")
    with tempfile.TemporaryDirectory(prefix="mouth_", dir=workdir) as scratch:
        wav = Path(scratch) / "voice.wav"
        transcript = Path(scratch) / "script.txt"
        with wave.open(str(wav), "wb") as stream:
            stream.setparams((1, 2, sample_rate, 0, "NONE", "not compressed"))
            stream.writeframes(pcm.tobytes())
        transcript.write_text(text, encoding="utf-8")
        result = subprocess.run(
            [binary, "--threads", "1", "--recognizer", "pocketSphinx", "--extendedShapes", "GHX",
             "--exportFormat", "json", "--dialogFile", str(transcript), str(wav)],
            stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            timeout=timeout, check=True,
        )
        return parse_cues(result.stdout, len(audio) / sample_rate)


def segment_cues(cues, lo, hi):
    sliced = [(max(start, lo) - lo, min(end, hi) - lo, shape)
              for start, end, shape in zip(cues.starts, cues.ends, cues.shapes) if start < hi and lo < end]
    if not any(shape != "X" for _, _, shape in sliced):
        return None
    return Cues(tuple(s for s, _, _ in sliced), tuple(e for _, e, _ in sliced), tuple(v for _, _, v in sliced))


def analyze_batch(binary, segments, sample_rate, timeout, workdir):
    # Individual unmixed dialogue clips share a recognizer process. The separator is
    # analysis-only, so the render and clip-local cue offsets are unaffected.
    pause = np.zeros(round(sample_rate * .3), dtype=np.float32)
    audio, positions, text, samples = [], {}, [], 0
    for key, segment in segments.items():
        start = samples
        audio.extend((segment["x"], pause))
        samples += len(segment["x"]) + len(pause)
        positions[key] = (start / sample_rate, (start + len(segment["x"])) / sample_rate)
        text.append(segment["text"])
    cues = analyze_audio(binary, np.concatenate(audio[:-1]), sample_rate, "\n".join(text), timeout, workdir)
    return {key: segment_cues(cues, lo, hi) for key, (lo, hi) in positions.items()}


def analysis_groups(segments):
    group, seconds = {}, 0.0
    for key, segment in segments.items():
        duration = segment["dur"] + .3
        if group and seconds + duration > 8:
            yield group
            group, seconds = {}, 0.0
        group[key] = segment
        seconds += duration
    if group:
        yield group


def speaking_segment(beat):
    segment = beat.get("_animation_segment")
    panel = beat.get("panel")
    if not segment or not panel or beat.get("kind") != "dialogue":
        return None
    speaker, text = segment["speaker"], segment["text"]
    # Only explicit panel-to-line bindings qualify. Keep heuristic matches for camera motion.
    if not speaker or speaker == "narrator" or not panel.id or segment["panel_id"] != panel.id:
        return None
    if any(char.isalpha() and not char.isascii() for char in text) or not .25 <= segment["dur"] <= MAX_CLIP_SECONDS or len(text) > 450:
        return None
    if re.findall(r"[a-z0-9]+", text.casefold()) != re.findall(r"[a-z0-9]+", panel.d_text.casefold()):
        return None
    return segment


def cached_rig(panel, speaker, head, key):
    cache_key = (key, speaker, tuple(round(value) for value in head))
    if cache_key in _rig_cache:
        _rig_cache.move_to_end(cache_key)
        return _rig_cache[cache_key]
    approved = approved_rigs().get(key)
    if approved and approved.get("speaker") == speaker:
        features, source = approved, "approved"
    else:
        features, source = detect_features(panel.img, head), "localized"
    rig = prepare_rig(panel.img, features, source) if features else None
    _rig_cache[cache_key] = rig
    if len(_rig_cache) > MAX_RIGS:
        _rig_cache.popitem(last=False)
    return rig


def prepare_animations(beats, sample_rate, workdir):
    """Prepare one render's optional facial plans. Each failure leaves the beat static."""
    started = monotonic()
    binary = rhubarb_binary()
    stats = {"beats": 0, "localized": 0, "approved": 0, "eligible": 0, "skipped": 0, "seconds": 0.0,
             "unconfirmed_speaker": 0, "unconfirmed_face": 0, "invalid_mask": 0}
    if not binary:
        stats["unavailable"] = True
        return stats
    segments, image_keys, prior_blinks = {}, {}, {}
    prepared, analysis_seconds = [], 0.0
    for beat in beats:
        segment = speaking_segment(beat)
        if not segment:
            continue
        stats["eligible"] += 1
        remaining = MAX_PREPARATION_SECONDS - (monotonic() - started)
        if remaining < .3:
            stats["skipped"] += 1
            continue
        panel = beat["panel"]
        try:
            speaker = segment["speaker"]
            head = speaker_head(panel, speaker)
            if head is None:
                stats["skipped"] += 1
                stats["unconfirmed_speaker"] += 1
                continue
            if panel not in image_keys:
                image_keys[panel] = image_key(panel.img)
            key = image_keys[panel]
            rig = cached_rig(panel, speaker, head, key)
            if rig is None:
                stats["skipped"] += 1
                stats["unconfirmed_face"] += 1
                continue
            audio_key = (sha256(segment["x"].tobytes()).digest(), segment["text"])
            if audio_key not in segments:
                next_duration = analysis_seconds + segment["dur"] + .3
                if len(segments) >= MAX_DISTINCT_CLIPS or next_duration > MAX_ANALYZED_SECONDS:
                    stats["skipped"] += 1
                    continue
                analysis_seconds = next_duration
                segments[audio_key] = segment
            prepared.append((beat, rig, segment, audio_key))
        except (OSError, ValueError, TypeError, IndexError, KeyError):
            stats["skipped"] += 1
            stats["invalid_mask"] += 1

    if prepared:
        audio_cache = {}
        for group in analysis_groups(segments):
            remaining = MAX_PREPARATION_SECONDS - (monotonic() - started)
            if remaining < 2:
                break
            try:
                audio_cache.update(analyze_batch(binary, group, sample_rate, min(15.0, remaining), workdir))
            except (OSError, ValueError, TypeError, IndexError, KeyError, subprocess.SubprocessError) as exc:
                stats["recognizer_fallback"] = type(exc).__name__
        for beat, rig, segment, key in prepared:
            cues = audio_cache.get(key)
            if cues is None:
                stats["skipped"] += 1
                continue
            blink_at = None
            offset = beat["_voice_start"] - beat["t0"]
            blink = offset + min(1.25, segment["dur"] * .53)
            speaker = segment["speaker"]
            if rig.eyes and segment["dur"] >= 1.35 and beat["t0"] + blink - prior_blinks.get(speaker, -10) >= 3.6:
                blink_at = blink
                prior_blinks[speaker] = beat["t0"] + blink
            beat["animation"] = Animation(rig, cues, offset, blink_at)
            stats["beats"] += 1
            stats[rig.source] += 1
    stats["seconds"] = round(monotonic() - started, 3)
    return stats


def animated_window(image, size, box, animation, time):
    """Use the renderer's exact source crop. Restore only the touched regions."""
    touched = []
    try:
        for patch, pixels in animation.patches(time):
            touched.append(patch)
            image.paste(pixels, patch.xy)
        return image.resize(size, Image.Resampling.BILINEAR, box=box)
    finally:
        for patch in reversed(touched):
            image.paste(patch.original, patch.xy)
