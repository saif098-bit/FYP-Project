import io
import os
import wave
from pathlib import Path
from typing import Optional, List

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
from piper import PiperVoice
from piper.config import SynthesisConfig

app = FastAPI()

VOICE_DIR = Path(os.getenv("VOICE_DIR", "/voices"))
_voice_cache = {}


# ============================================================
# SETTINGS  (all can be changed with environment variables,
#            no code change needed. Defaults are made for kids.)
# ============================================================

def _env_float(name, default):
    try:
        return float(os.getenv(name, default))
    except ValueError:
        return float(default)


# use a "-high" voice automatically when its file exists next to the "-medium" one
PREFER_HIGH = os.getenv("PREFER_HIGH_QUALITY", "1") == "1"

# loudness: every clip is brought to the same average volume
NORMALIZE_LOUDNESS = os.getenv("NORMALIZE_LOUDNESS", "1") == "1"
TARGET_RMS = _env_float("TARGET_RMS", 0.10)          # about -20 dBFS (clear, not too loud)
MAX_GAIN_DB = _env_float("MAX_GAIN_DB", 12)          # never boost or cut more than this
SOFT_LIMIT = _env_float("SOFT_LIMIT", 0.70)          # peaks above this are gently rounded (no harsh clipping)

# silence (seconds)
PAD_START = _env_float("PAD_START_SECONDS", 0.25)    # at the very start of a scene/clip
PAD_END = _env_float("PAD_END_SECONDS", 0.40)        # at the very end of a scene/clip
GAP_BETWEEN_SEGMENTS = _env_float("GAP_BETWEEN_SEGMENTS_SECONDS", 0.30)   # when the speaker changes
DEFAULT_SENTENCE_SILENCE = _env_float("DEFAULT_SENTENCE_SILENCE", 0.0)    # used when a request has no sentence_silence
FADE_SECONDS = _env_float("FADE_SECONDS", 0.015)     # tiny fade in/out, removes clicks

DEFAULT_VOICE = os.getenv("DEFAULT_VOICE", "en_US-lessac-medium")


# ============================================================
# VOICE LOADING
# ============================================================

def resolve_voice_name(name: str) -> str:
    """Return the best installed voice for this name (high quality if available)."""
    if PREFER_HIGH:
        for quality in ("-medium", "-low", "-x_low"):
            if name.endswith(quality):
                high = name[: -len(quality)] + "-high"
                if (VOICE_DIR / f"{high}.onnx").exists() and (VOICE_DIR / f"{high}.onnx.json").exists():
                    return high
    return name


def get_voice(requested: str) -> PiperVoice:
    name = resolve_voice_name(requested)

    if name not in _voice_cache:
        model_path = VOICE_DIR / f"{name}.onnx"
        config_path = VOICE_DIR / f"{name}.onnx.json"

        if not model_path.exists():
            raise HTTPException(
                status_code=400,
                detail=f"Voice '{name}' not found: {model_path}",
            )

        if not config_path.exists():
            raise HTTPException(
                status_code=400,
                detail=f"Voice config not found: {config_path}",
            )

        print(f"Loading voice: {model_path}" + (f" (requested {requested})" if name != requested else ""))

        _voice_cache[name] = PiperVoice.load(
            str(model_path),
            config_path=str(config_path),
        )

        print(
            f"Voice loaded. "
            f"Sample rate={_voice_cache[name].config.sample_rate}"
        )

    return _voice_cache[name]


# ============================================================
# REQUEST MODELS
# ============================================================

class SynthesizeRequest(BaseModel):
    text: str
    voice: str = DEFAULT_VOICE

    length_scale: Optional[float] = None
    noise_scale: Optional[float] = None
    noise_w: Optional[float] = None
    sentence_silence: Optional[float] = None


class SceneSegment(BaseModel):
    text: str
    voice: str = DEFAULT_VOICE

    length_scale: Optional[float] = None
    noise_scale: Optional[float] = None
    noise_w: Optional[float] = None
    sentence_silence: Optional[float] = None   # pause after each sentence (seconds)


class SceneSynthesizeRequest(BaseModel):
    segments: List[SceneSegment]


# ============================================================
# AUDIO HELPERS  (numpy, no extra packages)
# ============================================================

def to_float(int16_bytes: bytes) -> np.ndarray:
    return np.frombuffer(int16_bytes, dtype=np.int16).astype(np.float32) / 32768.0


def silence(seconds: float, rate: int) -> np.ndarray:
    return np.zeros(int(max(0.0, seconds) * rate), dtype=np.float32)


def resample(x: np.ndarray, from_rate: int, to_rate: int) -> np.ndarray:
    if from_rate == to_rate or len(x) == 0:
        return x
    n = int(round(len(x) * to_rate / from_rate))
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)


def soft_limit(x: np.ndarray) -> np.ndarray:
    """Keep the sound inside -1..1 without harsh clipping."""
    t = SOFT_LIMIT
    a = np.abs(x)
    over = a > t
    if over.any():
        room = 0.98 - t
        y = x.copy()
        y[over] = np.sign(x[over]) * (t + room * np.tanh((a[over] - t) / room))
        return y
    return x


def normalize(x: np.ndarray) -> np.ndarray:
    """Same average loudness for every voice and every clip."""
    if not NORMALIZE_LOUDNESS or len(x) == 0:
        return x
    active = x[np.abs(x) > 0.01]
    if len(active) < 100:
        return x
    rms = float(np.sqrt(np.mean(active ** 2)))
    if rms < 1e-5:
        return x
    gain = TARGET_RMS / rms
    lim = 10 ** (MAX_GAIN_DB / 20)
    gain = max(1 / lim, min(lim, gain))
    return soft_limit(x * gain)


def fade(x: np.ndarray, rate: int) -> np.ndarray:
    n = int(FADE_SECONDS * rate)
    if n <= 0 or len(x) < 2 * n:
        return x
    x = x.copy()
    ramp = np.linspace(0.0, 1.0, n, dtype=np.float32)
    x[:n] *= ramp
    x[-n:] *= ramp[::-1]
    return x


def to_wav_bytes(x: np.ndarray, rate: int) -> bytes:
    pcm = (np.clip(x, -1.0, 1.0) * 32767.0).astype(np.int16)
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(rate)
        wav_file.writeframes(pcm.tobytes())
    return buffer.getvalue()


# ============================================================
# PIPER SYNTHESIS HELPER
# ============================================================

def synthesize_segment(segment: SceneSegment):
    """Returns (float audio, sample_rate). One pause after every sentence except the last."""
    if not segment.text or not segment.text.strip():
        raise HTTPException(
            status_code=400,
            detail="Segment text is required.",
        )

    voice = get_voice(segment.voice)

    syn_config = None

    if (
        segment.length_scale is not None
        or segment.noise_scale is not None
        or segment.noise_w is not None
    ):
        syn_config = SynthesisConfig(
            length_scale=segment.length_scale,
            noise_scale=segment.noise_scale,
            noise_w_scale=segment.noise_w,
        )

    chunks = list(
        voice.synthesize(
            segment.text.strip(),
            syn_config=syn_config,
        )
    )

    if not chunks:
        raise HTTPException(
            status_code=500,
            detail="Piper generated no audio chunks.",
        )

    rate = chunks[0].sample_rate
    pause = segment.sentence_silence if segment.sentence_silence is not None else DEFAULT_SENTENCE_SILENCE

    parts = []
    for i, chunk in enumerate(chunks):
        parts.append(to_float(chunk.audio_int16_bytes))
        if i < len(chunks) - 1 and pause > 0:
            parts.append(silence(pause, rate))

    audio = np.concatenate(parts) if parts else np.zeros(0, dtype=np.float32)

    if len(audio) == 0:
        raise HTTPException(
            status_code=500,
            detail="Piper generated empty audio bytes.",
        )

    return fade(normalize(audio), rate), rate


# ============================================================
# EXISTING SINGLE-CLIP ENDPOINT
# ============================================================

@app.post("/synthesize")
def synthesize(req: SynthesizeRequest):
    if not req.text or not req.text.strip():
        raise HTTPException(
            status_code=400,
            detail="text is required",
        )

    segment = SceneSegment(
        text=req.text,
        voice=req.voice,
        length_scale=req.length_scale,
        noise_scale=req.noise_scale,
        noise_w=req.noise_w,
        sentence_silence=req.sentence_silence,
    )

    audio, rate = synthesize_segment(segment)
    audio = np.concatenate([silence(PAD_START, rate), audio, silence(PAD_END, rate)])
    wav_data = to_wav_bytes(audio, rate)

    print(
        f"Generated single audio clip: "
        f"voice={req.voice}, "
        f"WAV={len(wav_data)} bytes"
    )

    return Response(
        content=wav_data,
        media_type="audio/wav",
        headers={
            "Content-Disposition": 'attachment; filename="narration.wav"'
        },
    )


# ============================================================
# COMPLETE SCENE AUDIO ENDPOINT
# ============================================================

@app.post("/synthesize_scene")
def synthesize_scene(req: SceneSynthesizeRequest):
    if not req.segments:
        raise HTTPException(
            status_code=400,
            detail="At least one scene segment is required.",
        )

    print(
        f"Starting scene synthesis: "
        f"segments={len(req.segments)}"
    )

    rate = None
    pieces = []

    for index, segment in enumerate(req.segments, start=1):

        print(
            f"Scene segment {index}/{len(req.segments)}: "
            f"voice={segment.voice}"
        )

        audio, seg_rate = synthesize_segment(segment)

        if rate is None:
            rate = seg_rate
            pieces.append(silence(PAD_START, rate))
        else:
            # different voices can have different sample rates: bring them to the first one
            audio = resample(audio, seg_rate, rate)
            pieces.append(silence(GAP_BETWEEN_SEGMENTS, rate))

        pieces.append(audio)

    pieces.append(silence(PAD_END, rate))

    final_audio = np.concatenate(pieces)

    if len(final_audio) == 0:
        raise HTTPException(
            status_code=500,
            detail="Scene audio assembly produced empty audio.",
        )

    final_wav = to_wav_bytes(final_audio, rate)

    print(
        f"Scene synthesis complete: "
        f"segments={len(req.segments)}, "
        f"output_wav_bytes={len(final_wav)}, "
        f"seconds={len(final_audio) / rate:.2f}, "
        f"sample_rate={rate}"
    )

    return Response(
        content=final_wav,
        media_type="audio/wav",
        headers={
            "Content-Disposition": 'attachment; filename="scene.wav"'
        },
    )


# ============================================================
# HEALTH CHECK
# ============================================================

@app.get("/health")
def health():
    return {
        "status": "ok",
        "voices_loaded": list(_voice_cache.keys()),
        "prefer_high": PREFER_HIGH,
        "normalize_loudness": NORMALIZE_LOUDNESS,
    }