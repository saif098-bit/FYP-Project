"""
video-service v3  -  motion-comic MP4 from the comic panels + Piper narration.

Same look as the first version of the project (framed panels on a soft blurred background, gentle camera
moves, spotlight + name tag on the speaker, whoosh / pop sounds) with a more professional finish:
  * a designed COVER card with the story title (cover art = the story's own artwork)
  * a small CHAPTER label at the start of every scene
  * clean CAPTIONS under the picture (optional)
  * "LET'S REMEMBER" and "YOUR TURN" end cards that carry the lesson
Everything is dynamic: titles, names, texts and colours come from the payload, nothing is hard-coded per story.
No AI video generation: Pillow draws every frame, numpy builds the audio, FFmpeg encodes H.264 + AAC.
Frames are streamed into bounded FFmpeg slices for encoding.

POST /render   JSON body (see below) -> MP4        GET /health
Add  "options": {"dry_run": true}  to get the planned timeline as JSON without rendering.

PAYLOAD
{
  "title": "The Friendship Boundary Adventure",
  "cover": {"kicker": "A story about respect", "subtitle": "For ages 7-11", "chips": ["Friendship", "Boundaries"],
            "audio_b64": "optional narration of the title"},
  "characters": {"maya": {"name": "Maya"}, "leo": {"name": "Leo"}},
  "scenes": [
    {"scene_id": "opening_page_1", "kind": "opening", "page_kind": "meet_the_characters",
     "characters_shown": ["maya", "leo"],
     "panels":   [{"image_b64": "<the whole page>"}],
     "segments": [{"speaker": "maya", "text": "...", "audio_b64": "..."}]},
    {"scene_id": "scene_1", "kind": "story", "title": "Friendly Teasing",
     "panels":   [{"panel_id": "p1_1", "image_b64": "...", "heads": [...], "characters": ["maya"],
                   "dialogue": [{"character_id": "maya", "text": "..."}], "speaker_side": "left", "head_y": 0.4}],
     "segments": [{"seg_id": "..", "panel_id": "p1_1", "speaker": "narrator", "text": "...", "audio_b64": "..."}]}
  ],
  "recap":   {"heading": "Let's Remember", "text": "...", "audio_b64": "..."},
  "closing": {"heading": "Your Turn",      "text": "...", "audio_b64": "..."},
  "options": {"quality": "final", "captions": true, "chapter_labels": true}
}
"""
import base64
import glob
import io
import math
import multiprocessing as _mp
import os
import re
import shutil
import subprocess
import tempfile
import threading
import time
import traceback
import wave

import numpy as np
from fastapi import Body, FastAPI, HTTPException
from fastapi.responses import FileResponse
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
from starlette.background import BackgroundTask

from facial_animation import animated_window, prepare_animations, rhubarb_binary
from shot_direction import predict as predict_shot, shot_features

SR = 44100
ASSETS = os.environ.get("ASSETS_DIR", "/assets")      # optional: /assets/music/*.mp3, /assets/sfx/whoosh.wav, /assets/sfx/pop.wav, /assets/fonts/*.ttf
OUT_DIR = os.environ.get("OUTPUT_DIR", "/output")     # a copy of every MP4 is saved here when this folder exists
MUSIC_DIRS = [os.path.join(ASSETS, "music"), os.environ.get("MUSIC_DIR", "/music")]

app = FastAPI()
RENDER_LOCK = threading.Lock()

DEFAULTS = {
    "quality": "final",            # "final" = 1920x1080, 30 fps | "preview" = 960x540, 15 fps (fast check)
    "fps": 30,
    "width": 1920,
    "height": 1080,
    "transition_scene": "crossfade",   # crossfade | fade | cut      (between scenes / cards)
    "transition_scene_sec": 0.6,
    "transition_inner": "crossfade",   # crossfade | fade | cut      (between panels inside a scene)
    "transition_inner_sec": 0.3,
    "camera": "subtle",            # subtle | none
    "shot_direction": "legacy",  # legacy | rules | model
    "speaker_focus": True,         # zoom + spotlight + name tag on the speaking character
    "facial_animation": True,      # optional, only for a recognized speaking face
    "captions": True,              # text of the spoken line under the picture
    "chapter_labels": True,        # "CHAPTER 2 - title" for the first seconds of every scene
    "cover": True,                 # title card at the start
    "cover_sec": 3.6,              # length of the cover when it has no narration
    "end_cards": True,             # "Let's remember" / "Your turn" cards
    "think_cards": True,           # "Pause & Think" card after the scene that has a decision point
    "sfx": True,
    "sfx_volume": 1.0,
    "music": True,                 # only used when a file exists in /assets/music (or /music)
    "music_volume": 0.07,
    "fade_in_sec": 0.6,
    "fade_out_sec": 1.0,
    "preset": None,                # x264 preset for the final video: veryfast (default) | faster | medium (smaller file, slower)
    "dry_run": False,
}

PALETTE = [(230, 90, 70), (60, 140, 220), (60, 170, 110), (240, 170, 40), (150, 90, 200), (230, 100, 160)]
NARRATOR_CYCLE = ["zoom_in", "pan_right", "zoom_out", "pan_left", "zoom_in", "pan_down", "pan_up"]
INK, TEAL, ORANGE, CREAM, YELLOW = (27, 42, 65), (31, 166, 166), (255, 138, 61), (255, 250, 240), (255, 216, 77)

# opening pages: positions measured from the "Add Opening Pages" layout (fractions of the 1600x2200 page)
P1_TITLE_Y = 0.10            # title ribbon
P1_CARDS_TOP, P1_CARDS_BOTTOM = 360 / 2200, 2144 / 2200
P2_PICTURE_Y, P2_BUBBLE_Y, P2_BOTTOM_Y = 0.30, 0.71, 0.90


class BuildError(Exception):
    """a problem with the payload (shown to the caller as HTTP 400)"""


# ----------------------------------------------------------------------------- small helpers
def log(msg):
    print(msg, flush=True)


def clamp(v, a, b):
    return max(a, min(b, v))


def smooth(x):
    x = clamp(x, 0.0, 1.0)
    return x * x * x * (x * (6 * x - 15) + 10)


def words(t):
    return set(re.sub(r"[^a-z0-9 ]", " ", str(t or "").lower()).split())


def jaccard(a, b):
    a, b = words(a), words(b)
    return len(a & b) / len(a | b) if a and b else 0.0


def clean(t):
    return re.sub(r"\s+", " ", str(t if t is not None else "")).strip()


_FONT_FILES = {}
_FONTS = {}


def font_file(bold=True):
    if bold in _FONT_FILES:
        return _FONT_FILES[bold]
    cands = [os.path.join(ASSETS, "fonts", "ComicNeue-Bold.ttf" if bold else "ComicNeue-Regular.ttf")]
    try:
        out = subprocess.run(["fc-match", "-f", "%{file}", "Comic Neue:bold" if bold else "Comic Neue"],
                             stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=10).stdout.decode().strip()
        if out and "comic" in out.lower():
            cands.append(out)
    except Exception:
        pass
    cands += ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
    path = next((p for p in cands if p and os.path.exists(p)), None)
    _FONT_FILES[bold] = path
    return path


def get_font(size, bold=True):
    key = (int(size), bold)
    if key not in _FONTS:
        try:
            _FONTS[key] = ImageFont.truetype(font_file(bold), int(size))
        except Exception:
            try:
                _FONTS[key] = ImageFont.load_default(int(size))
            except Exception:
                _FONTS[key] = ImageFont.load_default()
    return _FONTS[key]


_PROBE = ImageDraw.Draw(Image.new("RGB", (8, 8)))


def wrap_lines(text, font, max_w):
    out, cur = [], ""
    for w in clean(text).split(" "):
        t = (cur + " " + w).strip()
        if cur and _PROBE.textlength(t, font=font) > max_w:
            out.append(cur)
            cur = w
        else:
            cur = t
    if cur:
        out.append(cur)
    return out


def fit_text(text, max_w, max_h, start, minimum, bold=True, gap=1.14, max_lines=None):
    """biggest font size (start..minimum) for which the wrapped text fits the box"""
    for size in range(int(start), int(minimum) - 1, -2):
        f = get_font(size, bold)
        lines = wrap_lines(text, f, max_w)
        if len(lines) * int(size * gap) <= max_h and (max_lines is None or len(lines) <= max_lines):
            return f, lines, size
    f = get_font(minimum, bold)
    return f, wrap_lines(text, f, max_w), int(minimum)


def text_centered(d, lines, font, cx, y, fill, size, stroke=0, stroke_fill=None, gap=1.14):
    for ln in lines:
        w = d.textlength(ln, font=font)
        d.text((cx - w / 2, y), ln, font=font, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
        y += int(size * gap)
    return y


def star_points(cx, cy, r, inner=0.46):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * inner
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


def cover_crop(img, W, H):
    """crop an image to the shape W x H (like CSS 'cover') and resize"""
    w, h = img.size
    if w / h > W / H:
        bw = h * W / H
        box = ((w - bw) / 2, 0, (w + bw) / 2, h)
    else:
        bh = w * H / W
        box = (0, (h - bh) / 2, w, (h + bh) / 2)
    return img.resize((W, H), Image.BICUBIC, box=box)


# ----------------------------------------------------------------------------- audio
def decode_audio(data, label):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", "pipe:0", "-f", "f32le", "-ac", "1", "-ar", str(SR), "pipe:1"],
                       input=data, capture_output=True)
    if p.returncode != 0 or not p.stdout:
        raise BuildError(f"Cannot decode audio for {label}: {p.stderr.decode(errors='ignore')[:200]}")
    return np.frombuffer(p.stdout, dtype=np.float32).copy()


def prepare_clip(x):
    """cut the silence around a Piper clip (the planner controls the pauses) and bring it to one loudness"""
    idx = np.where(np.abs(x) > 0.008)[0]
    if len(idx):
        x = x[max(0, idx[0] - int(0.04 * SR)): min(len(x), idx[-1] + int(0.12 * SR))]
    live = x[np.abs(x) > 0.008]
    rms = float(np.sqrt(np.mean(live ** 2))) if len(live) else 0.1
    x = x * clamp(0.12 / max(rms, 1e-4), 0.3, 5.0)
    peak = float(np.max(np.abs(x))) if len(x) else 0
    if peak > 0.9:
        x = x * (0.9 / peak)
    return x.astype(np.float32)


def read_clip(b64, label):
    if not b64:
        raise BuildError(f"{label}: no audio (audio_b64 is empty).")
    try:
        raw = base64.b64decode(b64)
    except Exception:
        raise BuildError(f"{label}: audio_b64 is not valid base64.")
    x = prepare_clip(decode_audio(raw, label))
    if len(x) < SR // 20:
        raise BuildError(f"{label}: the audio is empty or silent.")
    return x


def synth_whoosh(dur=0.7):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = np.random.default_rng(7).standard_normal(n)
    cutoff = 250 + 3800 * (t / dur) ** 1.6
    a = 1 - np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros(n)
    s = 0.0
    for i in range(n):
        s += a[i] * (noise[i] - s)
        y[i] = s
    y *= np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return (y / (np.max(np.abs(y)) + 1e-9) * 0.30).astype(np.float32)


def synth_pop(dur=0.12):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 520 + 380 * (t / dur)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 28) * (1 - np.exp(-t * 900))
    return (y * 0.22).astype(np.float32)


def load_sfx(name, fallback):
    for ext in ("wav", "mp3", "ogg"):
        p = os.path.join(ASSETS, "sfx", f"{name}.{ext}")
        if os.path.exists(p):
            try:
                x = decode_audio(open(p, "rb").read(), p)
                return (x / (np.max(np.abs(x)) + 1e-9) * 0.3).astype(np.float32)
            except Exception:
                pass
    return fallback()


def music_files():
    out = []
    for d in MUSIC_DIRS:
        out += sorted(f for f in glob.glob(os.path.join(d, "*.*")) if f.lower().endswith((".mp3", ".wav", ".ogg", ".m4a", ".flac")))
    return out


def load_music(total_samples):
    for p in music_files():
        try:
            x = decode_audio(open(p, "rb").read(), p)
        except Exception:
            continue
        if len(x) < SR:
            continue
        reps = int(math.ceil(total_samples / len(x)))
        x = np.tile(x, reps)[:total_samples]
        f = min(int(1.5 * SR), len(x) // 2)
        x[:f] *= np.linspace(0, 1, f)
        x[-f:] *= np.linspace(1, 0, f)
        return (x / (np.max(np.abs(x)) + 1e-9)).astype(np.float32)
    return None


def smooth_series(v, attack, release):
    out = np.zeros_like(v)
    s = 0.0
    for i, x in enumerate(v):
        s += (attack if x > s else release) * (x - s)
        out[i] = s
    return out


# ----------------------------------------------------------------------------- panels / camera
class Panel:
    def __init__(self, meta, img, W, H, is_page, with_caption, fit_page=False):
        self.meta, self.img = meta, img
        self.w, self.h = img.size
        self.id = meta.get("panel_id")
        self.heads = meta.get("heads") or []
        self.chars = meta.get("characters") or []
        d = meta.get("dialogue") or []
        self.d_speaker = d[0].get("character_id") if d else None
        self.d_text = d[0].get("text") if d else ""
        self.is_page = is_page
        self.fit_page = fit_page
        self.bg = None
        self.bg_plain = None
        self.W, self.H = W, H
        # base window = the biggest part of the image that has the video's shape (pages), or the whole panel (comic panels)
        if fit_page:
            self.bw = self.bh = 1.0
            scale = min(W / self.w, H / self.h)
            ww, wh = round(self.w * scale), round(self.h * scale)
            self.win = ((W - ww) // 2, (H - wh) // 2, ww, wh)
        elif is_page:
            if self.w / self.h >= W / H:
                self.bh, self.bw = 1.0, (self.h * W / H) / self.w
            else:
                self.bw, self.bh = 1.0, (self.w * H / W) / self.h
            self.win = (0, 0, W, H)
        else:
            self.bw = self.bh = 1.0
            area_h = H * (0.80 if with_caption else 0.90)
            s = min(W * 0.90 / self.w, area_h / self.h)
            ww, wh = int(self.w * s) // 2 * 2, int(self.h * s) // 2 * 2
            top = int(H * 0.045) + (int(area_h) - wh) // 2 if with_caption else (H - wh) // 2
            self.win = ((W - ww) // 2, top, ww, wh)

    def background(self):
        if self.is_page:
            return None
        if self.bg is None:
            W, H = self.W, self.H
            small = self.img.resize((W // 8, H // 8), Image.BILINEAR, box=self._cover_box(W, H))
            bg = small.filter(ImageFilter.GaussianBlur(6)).resize((W, H), Image.BICUBIC)
            bg = Image.eval(bg, lambda v: int(v * 0.45))
            self.bg_plain = bg                 # the same background without the picture's shadow (used when pictures dissolve)
            wx, wy, ww, wh = self.win
            sh = Image.new("L", (W, H), 0)
            ImageDraw.Draw(sh).rectangle([wx + 10, wy + 14, wx + ww + 10, wy + wh + 14], fill=150)
            sh = sh.filter(ImageFilter.GaussianBlur(14))
            bg = Image.composite(Image.new("RGB", (W, H), (0, 0, 0)), bg, sh)
            self.bg = bg
        return self.bg

    def _cover_box(self, W, H):
        if self.w / self.h > W / H:
            bw = self.h * W / H
            return ((self.w - bw) / 2, 0, (self.w + bw) / 2, self.h)
        bh = self.w * H / W
        return (0, (self.h - bh) / 2, self.w, (self.h + bh) / 2)


def rect_of(cam, bw, bh):
    cx, cy, z = cam
    w, h = bw / z, bh / z
    cx, cy = clamp(cx, w / 2, 1 - w / 2), clamp(cy, h / 2, 1 - h / 2)
    return cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2


def preset_cams(name, p):
    amp = 0.16
    if name == "static":
        return (0.5, 0.5, 1.0), (0.5, 0.5, 1.0)
    if name == "zoom_in":
        return (0.5, 0.5, 1.0), (0.5, 0.5, 1 + amp)
    if name == "zoom_out":
        return (0.5, 0.5, 1 + amp), (0.5, 0.5, 1.0)
    z = 1 + amp * 1.2
    sx, sy = (1 - p.bw / z) / 2 * 0.8, (1 - p.bh / z) / 2 * 0.8
    return {
        "pan_left": ((0.5 + sx, 0.5, z), (0.5 - sx, 0.5, z)),
        "pan_right": ((0.5 - sx, 0.5, z), (0.5 + sx, 0.5, z)),
        "pan_up": ((0.5, 0.5 + sy, z), (0.5, 0.5 - sy, z)),
        "pan_down": ((0.5, 0.5 - sy, z), (0.5, 0.5 + sy, z)),
    }.get(name, ((0.5, 0.5, 1.0), (0.5, 0.5, 1.0)))


def make_mask(p, cx, cy, rx, ry, dark, power=1.0, size=480):
    """brightness map in panel coordinates: 1.0 around (cx,cy), `dark` far away"""
    mw, mh = size, max(8, int(round(size * p.h / p.w)))
    xs = (np.arange(mw) + 0.5) / mw
    ys = (np.arange(mh) + 0.5) / mh
    d2 = ((xs[None, :] - cx) / rx) ** 2 + ((ys[:, None] - cy) / ry) ** 2
    f = np.exp(-(d2 ** power))
    m = dark + (1 - dark) * f
    return Image.fromarray((m * 255).astype(np.uint8), "L")


def make_tag(name, color):
    f = get_font(46)
    probe = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    bbox = probe.textbbox((0, 0), name.upper(), font=f, stroke_width=2)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    w, h = 84 + tw + 34, 78
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([3, 3, w - 3, h - 3], radius=h // 2, fill=color + (245,), outline=(20, 20, 20, 255), width=5)
    d.text((70, (h - th) // 2 - bbox[1]), name.upper(), font=f, fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=(20, 20, 20, 255))
    return im


# ----------------------------------------------------------------------------- cards (cover, lesson, question)
def card_background(art, W, H, left_dark):
    """soft, dark, blurred version of the story's own artwork"""
    base = cover_crop(art, W // 8, H // 8).filter(ImageFilter.GaussianBlur(3)).resize((int(W * 1.06), int(H * 1.06)), Image.BICUBIC)
    arr = np.asarray(base).astype(np.float32) * 0.42
    bw, bh = base.size
    gx = np.linspace(0.78 if left_dark else 1.0, 1.0, bw)[None, :, None]
    yy, xx = np.mgrid[0:bh, 0:bw]
    vig = 1.0 - 0.45 * (((xx - bw / 2) / (bw / 2)) ** 2 + ((yy - bh / 2) / (bh / 2)) ** 2) / 2
    arr = arr * gx * vig[:, :, None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def drop_shadow(size, box, radius, blur=18, opacity=150, offset=(10, 16)):
    sh = Image.new("L", size, 0)
    x0, y0, x1, y1 = box
    ImageDraw.Draw(sh).rounded_rectangle([x0 + offset[0], y0 + offset[1], x1 + offset[0], y1 + offset[1]], radius=radius, fill=opacity)
    return sh.filter(ImageFilter.GaussianBlur(blur))


class Card:
    """a designed full-screen card. kind = cover | recap | closing"""

    def __init__(self, kind, W, H, art, info):
        self.kind, self.W, self.H, self.info = kind, W, H, info
        self.bg = card_background(art, W, H, left_dark=(kind == "cover"))
        self.art = art
        self.fg = self._build()
        self.alpha = self.fg.split()[3]
        self.fg_rgb = self.fg.convert("RGB")

    # ---- layout helpers
    def _pill(self, d, x, y, text, size, fill, text_fill=(255, 255, 255), outline=INK):
        f = get_font(size)
        tw = d.textlength(text, font=f)
        w, h = int(tw + size * 1.5), int(size * 1.75)
        d.rounded_rectangle([x, y, x + w, y + h], radius=h // 2, fill=fill + (255,), outline=outline + (255,), width=max(3, size // 9))
        d.text((x + size * 0.75, y + (h - size) / 2 - size * 0.12), text, font=f, fill=text_fill)
        return w, h

    def _build(self):
        W, H, k = self.W, self.H, self.kind
        fg = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(fg)
        u = H / 1080.0                       # everything is designed for 1080p and scaled
        if k == "cover":
            self._cover(fg, d, u)
        elif k == "think":
            self._think(fg, d, u)
        else:
            self._message(fg, d, u)
        return fg

    def _cover(self, fg, d, u):
        W, H, info = self.W, self.H, self.info
        x0, tw = int(W * 0.07), int(W * 0.47)
        title = clean(info.get("title")) or "Our Story"
        kicker = clean(info.get("kicker")).upper()
        sub = clean(info.get("subtitle"))
        chips = [clean(c) for c in (info.get("chips") or []) if clean(c)][:4]
        tf, tl, tsize = fit_text(title, tw, 400 * u, 124 * u, 58 * u, max_lines=3, gap=1.08)
        stroke = max(5, int(tsize / 12))
        # block height -> vertical centre
        kh = int(34 * u * 1.75) if kicker else 0
        th = len(tl) * int(tsize * 1.08)
        sh_ = int(46 * u * 1.3) if sub else 0
        chip_rows = 0
        cf = get_font(int(30 * u))
        cx, rows = x0, []
        rowx = x0
        for c in chips:
            cw = int(d.textlength(c, font=cf) + 54 * u)
            if rowx + cw > x0 + tw and rowx > x0:
                chip_rows += 1
                rowx = x0
            rows.append((c, rowx, chip_rows, cw))
            rowx += cw + int(14 * u)
        chip_h = int(30 * u * 1.9)
        ch = (chip_rows + 1) * (chip_h + int(12 * u)) if chips else 0
        gap = int(30 * u)
        total = kh + (gap if kh else 0) + th + (gap if sh_ else 0) + sh_ + (gap if ch else 0) + ch
        y = (H - total) // 2
        if kicker:
            self._pill(d, x0, y, kicker, int(34 * u), TEAL)
            y += kh + gap
        # shadow copy then the title
        for ln in tl:
            d.text((x0 + 7, y + 9), ln, font=tf, fill=(0, 0, 0, 120), stroke_width=stroke, stroke_fill=(0, 0, 0, 120))
            d.text((x0, y), ln, font=tf, fill=(255, 255, 255, 255), stroke_width=stroke, stroke_fill=INK + (255,))
            y += int(tsize * 1.08)
        if sub:
            y += gap
            sf = get_font(int(46 * u))
            d.text((x0, y), sub, font=sf, fill=YELLOW + (255,), stroke_width=3, stroke_fill=INK + (255,))
            y += sh_
        if chips:
            y += gap
            for (c, rx, row, cw) in rows:
                ry = y + row * (chip_h + int(12 * u))
                d.rounded_rectangle([rx, ry, rx + cw, ry + chip_h], radius=chip_h // 2, fill=(255, 255, 255, 235), outline=INK + (255,), width=4)
                d.text((rx + 27 * u, ry + (chip_h - 30 * u) / 2 - 4 * u), c, font=cf, fill=INK + (255,))
        # tilted picture frame with the story's own artwork
        aw, ah = int(W * 0.37), int(H * 0.63)
        s = min(aw / self.art.width, ah / self.art.height)
        pic = self.art.resize((max(8, int(self.art.width * s)), max(8, int(self.art.height * s))), Image.BICUBIC)
        b = int(16 * u)
        framed = Image.new("RGBA", (pic.width + 2 * b + 8, pic.height + 2 * b + 8), (0, 0, 0, 0))
        fd = ImageDraw.Draw(framed)
        fd.rectangle([0, 0, framed.width - 1, framed.height - 1], fill=INK + (255,))
        fd.rectangle([4, 4, framed.width - 5, framed.height - 5], fill=(255, 255, 255, 255))
        framed.paste(pic, (b + 4, b + 4))
        sh = Image.new("RGBA", (framed.width + 80, framed.height + 80), (0, 0, 0, 0))
        sh.paste((0, 0, 0, 150), (40, 52, 40 + framed.width, 52 + framed.height))
        sh = sh.filter(ImageFilter.GaussianBlur(16))
        sh.alpha_composite(framed, (40, 40))
        sh = sh.rotate(4, resample=Image.BICUBIC, expand=True)
        px, py = int(W * 0.76 - sh.width / 2), int(H * 0.50 - sh.height / 2)
        fg.alpha_composite(sh, (px, py))

    def _message(self, fg, d, u):
        W, H, info, k = self.W, self.H, self.info, self.kind
        pw = int(W * 0.76)
        px = (W - pw) // 2
        accent = TEAL if k == "recap" else ORANGE
        head = clean(info.get("heading")) or ("Let's Remember" if k == "recap" else "Your Turn")
        hf = get_font(int(62 * u))
        hw = d.textlength(head.upper(), font=hf)
        rw, rh = int(hw + 150 * u), int(112 * u)
        body_w, max_h = pw - int(180 * u), int(H * 0.46)
        text = clean(info.get("text"))
        foot = clean(info.get("footer")) if k == "closing" else ""
        # ---- measure the content first, so the card fits its text
        if k == "recap":
            text = re.sub(r"^\s*(let'?s|let us)\s+remember\W*", "", text, flags=re.I)
            items = [s_.strip() for s_ in re.split(r"(?<=[.!?])\s+", text) if s_.strip()][:4] or [text]
            size = int(58 * u)
            while True:
                f = get_font(size)
                blocks = [wrap_lines(s_, f, body_w - 100 * u) for s_ in items]
                content_h = sum(len(b_) * int(size * 1.16) + int(26 * u) for b_ in blocks) - int(26 * u)
                if content_h <= max_h or size <= int(34 * u):
                    break
                size -= 2
        else:
            f, lines, size = fit_text(text, body_w, max_h, 84 * u, 44 * u)
            content_h = len(lines) * int(size * 1.14)
        pad_top = rh // 2 + int(48 * u)
        pad_bot = int(64 * u) + (int(56 * u) if foot else 0)
        ph = max(int(H * 0.40), pad_top + content_h + pad_bot)
        py = (H - (ph + rh // 2)) // 2 + rh // 2
        # ---- draw
        sh = drop_shadow((W, H), (px, py, px + pw, py + ph), int(40 * u))
        fg.paste((0, 0, 0, 255), (0, 0), sh)
        d.rounded_rectangle([px, py, px + pw, py + ph], radius=int(40 * u), fill=CREAM + (246,), outline=INK + (255,), width=int(8 * u))
        rx, ry = W // 2 - rw // 2, py - rh // 2
        d.rounded_rectangle([rx, ry, rx + rw, ry + rh], radius=rh // 2, fill=accent + (255,), outline=INK + (255,), width=int(7 * u))
        d.text((W // 2 - hw / 2, ry + (rh - 62 * u) / 2 - 8 * u), head.upper(), font=hf, fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=INK + (255,))
        for sx in (rx - 70 * u, rx + rw + 70 * u):
            d.polygon(star_points(sx, ry + rh / 2, 34 * u), fill=YELLOW + (255,), outline=INK + (255,))
        y = py + pad_top
        if k == "recap":
            tx = px + int(90 * u)
            for b_ in blocks:
                cy = y + int(size * 0.58)
                r = int(size * 0.46)
                d.ellipse([tx, cy - r, tx + 2 * r, cy + r], fill=TEAL + (255,), outline=INK + (255,), width=4)
                d.line([(tx + r * 0.52, cy), (tx + r * 0.88, cy + r * 0.38), (tx + r * 1.5, cy - r * 0.42)], fill=(255, 255, 255, 255), width=max(5, int(size * 0.1)), joint="curve")
                for ln in b_:
                    d.text((tx + 2 * r + 30 * u, y), ln, font=f, fill=INK + (255,))
                    y += int(size * 1.16)
                y += int(26 * u)
        else:
            text_centered(d, lines, f, W // 2, y, INK + (255,), size)
            if foot:
                ff = get_font(int(32 * u))
                fw = d.textlength(foot.upper(), font=ff)
                d.text((W // 2 - fw / 2, py + ph - 70 * u), foot.upper(), font=ff, fill=(110, 120, 140, 255))

    def _think(self, fg, d, u):
        """question + up to 3 answer chips, a countdown bar, then the right answer is highlighted"""
        W, H, info = self.W, self.H, self.info
        pw = int(W * 0.78)
        px = (W - pw) // 2
        accent = (112, 76, 200)
        head = "Pause & Think"
        hf = get_font(int(62 * u))
        hw = d.textlength(head.upper(), font=hf)
        rw, rh = int(hw + 150 * u), int(112 * u)
        body_w = pw - int(160 * u)
        qf, qlines, qsize = fit_text(clean(info.get("question")), body_w, int(H * 0.17), 66 * u, 42 * u, max_lines=3)
        q_h = len(qlines) * int(qsize * 1.14)
        choices = [c for c in (info.get("choices") or []) if clean(c.get("text"))][:3]
        cf = get_font(int(40 * u))
        layout = []
        for c in choices:
            lines = wrap_lines(clean(c.get("text")), cf, body_w - 150 * u)[:2]
            layout.append((lines, max(int(84 * u), len(lines) * int(46 * u) + int(34 * u))))
        gap = int(20 * u)
        chips_h = sum(h for _, h in layout) + gap * max(0, len(layout) - 1)
        pad_top = rh // 2 + int(40 * u)
        ph = pad_top + q_h + int(34 * u) + chips_h + int(130 * u)
        py = (H - (ph + rh // 2)) // 2 + rh // 2
        sh = drop_shadow((W, H), (px, py, px + pw, py + ph), int(40 * u))
        fg.paste((0, 0, 0, 255), (0, 0), sh)
        d.rounded_rectangle([px, py, px + pw, py + ph], radius=int(40 * u), fill=CREAM + (246,), outline=INK + (255,), width=int(8 * u))
        rx, ry = W // 2 - rw // 2, py - rh // 2
        d.rounded_rectangle([rx, ry, rx + rw, ry + rh], radius=rh // 2, fill=accent + (255,), outline=INK + (255,), width=int(7 * u))
        d.text((W // 2 - hw / 2, ry + (rh - 62 * u) / 2 - 8 * u), head.upper(), font=hf, fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=INK + (255,))
        for sx in (rx - 70 * u, rx + rw + 70 * u):
            d.polygon(star_points(sx, ry + rh / 2, 34 * u), fill=YELLOW + (255,), outline=INK + (255,))
        y = py + pad_top
        text_centered(d, qlines, qf, W // 2, y, INK + (255,), qsize)
        y += q_h + int(34 * u)
        self.chips, self.chip_masks, self.correct = [], [], None
        cw = body_w
        x0 = px + (pw - cw) // 2
        letters = "ABC"
        for i, (lines, h) in enumerate(layout):
            d.rounded_rectangle([x0, y, x0 + cw, y + h], radius=int(26 * u), fill=(255, 255, 255, 255), outline=INK + (255,), width=int(5 * u))
            r = int(30 * u)
            cx, cy = x0 + int(24 * u) + r, y + h // 2
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=accent + (255,), outline=INK + (255,), width=4)
            lf = get_font(int(36 * u))
            d.text((cx - d.textlength(letters[i], font=lf) / 2, cy - 22 * u), letters[i], font=lf, fill=(255, 255, 255, 255))
            ty = y + (h - len(lines) * int(46 * u)) // 2 - int(2 * u)
            for ln in lines:
                d.text((x0 + int(24 * u) + 2 * r + int(24 * u), ty), ln, font=cf, fill=INK + (255,))
                ty += int(46 * u)
            m = Image.new("L", (cw + 1, h + 1), 0)
            ImageDraw.Draw(m).rounded_rectangle([0, 0, cw, h], radius=int(26 * u), fill=255)
            self.chips.append((x0, y, x0 + cw, y + h))
            self.chip_masks.append(m)
            if self.correct is None and choices[i].get("correct"):
                self.correct = i
            y += h + gap
        bw = int(pw * 0.5)
        self.bar = (W // 2 - bw // 2, y + int(26 * u), W // 2 + bw // 2, y + int(26 * u) + int(16 * u))
        hint = "Think about your answer..."
        hf2 = get_font(int(30 * u))
        d.text((W // 2 - d.textlength(hint, font=hf2) / 2, self.bar[3] + int(18 * u)), hint, font=hf2, fill=(110, 120, 140, 255))

    def _think_dynamic(self, canvas, lt, dur, u):
        info = self.info
        ve = float(info.get("voice_end", 0))
        reveal = dur - 2.0
        x0, y0, x1, y1 = self.bar
        d = ImageDraw.Draw(canvas)
        d.rounded_rectangle([x0, y0, x1, y1], radius=(y1 - y0) // 2, fill=(222, 226, 236), outline=INK, width=3)
        p = clamp((lt - ve) / max(reveal - ve, 0.5), 0, 1) if lt > ve else 0.0
        left = 1.0 - p
        if left > 0.01:
            d.rounded_rectangle([x0 + 3, y0 + 3, x0 + 3 + int((x1 - x0 - 6) * left), y1 - 3], radius=(y1 - y0) // 2 - 3, fill=ORANGE)
        if lt > reveal and self.correct is not None:
            a = smooth((lt - reveal) / 0.4)
            for i, (cx0, cy0, cx1, cy1) in enumerate(self.chips):
                if i == self.correct:
                    canvas.paste((70, 180, 110), (cx0, cy0), self.chip_masks[i].point(lambda v: int(v * 0.60 * a)))
                    cx, cy, r = cx1 - int(60 * u), (cy0 + cy1) // 2, int(26 * u)
                    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(46, 150, 90), outline=INK, width=4)
                    d.line([(cx - r * 0.5, cy), (cx - r * 0.1, cy + r * 0.4), (cx + r * 0.55, cy - r * 0.4)], fill=(255, 255, 255), width=max(5, int(7 * u)), joint="curve")
                else:
                    canvas.paste(CREAM, (cx0, cy0), self.chip_masks[i].point(lambda v: int(v * 0.65 * a)))

    # ---- per frame
    def render(self, lt, dur, env):
        W, H = self.W, self.H
        prog = clamp(lt / max(dur, 0.1), 0, 1)
        bw, bh = self.bg.size
        zx, zy = int((bw - W) * (0.2 + 0.6 * prog)), int((bh - H) * (0.3 + 0.4 * prog))
        canvas = self.bg.crop((zx, zy, zx + W, zy + H))
        a = smooth((lt - 0.12) / 0.55)
        if a > 0.01:
            dy = int(34 * (1 - a) * H / 1080)
            alpha = self.alpha.point(lambda v: int(v * a))
            canvas.paste(self.fg_rgb, (0, dy), alpha)
        if self.kind == "think" and a >= 0.99:
            self._think_dynamic(canvas, lt, dur, H / 1080.0)
        return canvas


# ----------------------------------------------------------------------------- timeline planning
def load_scenes(data, W, H, opts):
    chars = data.get("characters") or {}
    scenes = []
    for sc in data.get("scenes") or []:
        sid = sc.get("scene_id")
        is_page = sc.get("kind") == "opening"
        panels = []
        for n, pm in enumerate(sc.get("panels") or []):
            if not pm.get("image_b64"):
                raise BuildError(f"Scene {sid}: panel {pm.get('panel_id') or n + 1} has no image.")
            try:
                img = Image.open(io.BytesIO(base64.b64decode(pm["image_b64"]))).convert("RGB")
            except Exception:
                raise BuildError(f"Scene {sid}: panel {pm.get('panel_id') or n + 1} is not a readable image.")
            panels.append(Panel(pm, img, W, H, is_page, bool(opts["captions"]),
                                fit_page=(is_page and sc.get("page_kind") == "todays_adventure"
                                          and sc.get("page_motion") != "picture_to_question")))
        segs = []
        for k, sg in enumerate(sc.get("segments") or []):
            x = read_clip(sg.get("audio_b64"), f"scene {sid}, line {k + 1}")
            segs.append({"seg_id": sg.get("seg_id"), "panel_id": sg.get("panel_id"), "speaker": sg.get("speaker") or "narrator",
                         "text": clean(sg.get("text")), "x": x, "dur": len(x) / SR})
        if not panels:
            raise BuildError(f"Scene {sid} has no panel image.")
        if not segs:
            raise BuildError(f"Scene {sid} has no narration audio.")
        scenes.append({"meta": sc, "panels": panels, "segs": segs, "is_page": is_page})
    if not scenes:
        raise BuildError("No scenes in the payload.")
    return chars, scenes


def match_dialogue(panels, segs):
    """audio decides: every spoken character line gets the panel where that character speaks"""
    used, assigned = set(), {}
    for si, sg in enumerate(segs):
        if sg["speaker"] == "narrator":
            continue
        best = None
        for pi, p in enumerate(panels):
            if pi in used or p.d_speaker != sg["speaker"]:
                continue
            key = (jaccard(sg["text"], p.d_text), -pi)
            if best is None or key > best[0]:
                best = (key, pi)
        if best is None:
            for pi, p in enumerate(panels):
                if pi not in used and sg["speaker"] in p.chars:
                    best = ((0, -pi), pi)
                    break
        if best is None:
            for pi, p in enumerate(panels):
                if sg["speaker"] in p.chars:
                    best = ((0, -pi), pi)
                    break
        if best is None:
            best = ((0, 0), 0)
        used.add(best[1])
        assigned[si] = best[1]
    return assigned, used


def snap_to_pause(x, target, lo, hi):
    """move a panel change to the quietest moment (a pause between sentences) near `target` seconds"""
    a, b = int(max(lo, 0) * SR), int(min(hi, len(x) / SR) * SR)
    if b - a < SR // 5:
        return target
    win = int(0.12 * SR)
    seg = np.abs(x[a:b])
    c = np.convolve(seg, np.ones(win) / win, mode="valid")
    return (a + int(np.argmin(c)) + win // 2) / SR


def pick_art(scenes, last=False):
    """a picture for the cover (first story panel with the most characters) or the end cards (last panel)"""
    story = [s for s in scenes if not s["is_page"]]
    if not story:
        return scenes[0]["panels"][0].img
    if last:
        return story[-1]["panels"][-1].img
    first = story[0]["panels"]
    best = max(first, key=lambda p: len(p.heads))
    return best.img


def plan(data, opts):
    W, H, fps = opts["width"], opts["height"], opts["fps"]
    chars, scenes = load_scenes(data, W, H, opts)
    names = {cid: (c.get("name") if isinstance(c, dict) else None) or str(cid).replace("_", " ").title() for cid, c in chars.items()}
    colors = {cid: PALETTE[i % len(PALETTE)] for i, cid in enumerate(chars.keys())}

    def name_of(spk):
        return names.get(spk) or str(spk).replace("_", " ").title()

    focus_on = bool(opts["speaker_focus"])
    cam_on = opts["camera"] != "none"
    title = clean(data.get("title"))
    cover = data.get("cover") or {}
    recap, closing = data.get("recap") or {}, data.get("closing") or {}
    want_cover = bool(opts["cover"]) and bool(title or cover.get("title"))
    want_recap = bool(opts["end_cards"]) and bool(clean(recap.get("text")))
    want_closing = bool(opts["end_cards"]) and bool(clean(closing.get("text")))
    has_end = want_recap or want_closing

    beats, voice, sfx, scene_marks = [], [], [], []
    t = 0.0

    def add_card(kind, info, audio_b64, label, pre, post, min_sec, art, scene_id):
        nonlocal t
        x = read_clip(audio_b64, label) if audio_b64 else None
        dur_audio = len(x) / SR if x is not None else 0.0
        total = max(min_sec, pre + dur_audio + post)
        info = dict(info, voice_end=pre + dur_audio, total=total)
        prev = beats[-1] if beats else None
        bt = {"panel": None, "card": Card(kind, W, H, art, info), "t0": t, "dur": total, "speaker": None, "move": 1.0, "mask": None,
              "tag": None, "scene_id": scene_id, "kind": "card", "cam0": (0.5, 0.5, 1.0), "cam1": (0.5, 0.5, 1.0), "caption": None}
        bt["trans"] = ("fade_in", opts["fade_in_sec"]) if prev is None else (opts["transition_scene"], opts["transition_scene_sec"])
        if bt["trans"][0] == "cut":
            bt["trans"] = ("cut", 0.0)
        beats.append(bt)
        scene_marks.append({"scene_id": scene_id, "t": round(t, 3)})
        if x is not None:
            voice.append((t + pre, x))
        if prev is not None:
            sfx.append(("whoosh", t, 1.0))
        t += total

    # ---------------- cover
    if want_cover:
        info = {"title": cover.get("title") or title, "kicker": cover.get("kicker"), "subtitle": cover.get("subtitle"), "chips": cover.get("chips")}
        add_card("cover", info, cover.get("audio_b64"), "cover narration", 0.8, 1.0, float(opts["cover_sec"]), pick_art(scenes), "cover")

    # ---------------- story
    n_story = 0
    for si, sc in enumerate(scenes):
        panels, segs = sc["panels"], sc["segs"]
        meta = sc["meta"]
        is_last_scene = si == len(scenes) - 1
        explicit = (not sc["is_page"]) and all(sg.get("panel_id") and any(p.id == sg["panel_id"] for p in panels) for sg in segs)
        animate_panels = explicit and len({p.id for p in panels}) == len(panels)
        if sc["is_page"]:
            assigned, used = {}, set()
        elif explicit:
            by_id = {p.id: i for i, p in enumerate(panels)}
            assigned, used = {k: by_id[sg["panel_id"]] for k, sg in enumerate(segs)}, set()
        else:
            assigned, used = match_dialogue(panels, segs)
        narr_panels = [p for i, p in enumerate(panels) if i not in used] or [panels[0]]
        np_ptr = 0
        first_beat_of_scene = True
        scene_start = t
        chapter = None
        if not sc["is_page"]:
            n_story += 1
            if opts["chapter_labels"] and clean(meta.get("title")):
                chapter = (n_story, clean(meta.get("title")))
        scene_marks.append({"scene_id": meta.get("scene_id"), "t": round(t, 3)})
        for k, sg in enumerate(segs):
            last = k == len(segs) - 1
            if k == 0:
                pre = opts["fade_in_sec"] if not beats else 0.5
            else:
                pre = 0.22
            if last:
                post = (0.5 if has_end else opts["fade_out_sec"]) if is_last_scene else 0.5
            else:
                post = 0.30
            a0 = t + pre
            a1 = a0 + sg["dur"]
            t_end = a1 + post
            voice.append((a0, sg["x"]))
            speaker = sg["speaker"]
            is_char = speaker != "narrator"

            # ---- the picture(s) for this stretch of audio
            pieces = []   # (panel, start, end)
            if sc["is_page"]:
                pieces.append((panels[0], t, t_end))
            elif k in assigned and (is_char or explicit):
                pieces.append((panels[assigned[k]], t, t_end))
            else:
                remaining = len(narr_panels) - np_ptr
                n_use = int(clamp(math.floor(sg["dur"] / 2.2), 1, max(1, remaining))) if remaining > 0 else 1
                chosen = narr_panels[np_ptr: np_ptr + n_use] or [narr_panels[-1]]
                np_ptr += len(chosen)
                bounds = [t]
                for j in range(1, len(chosen)):
                    tgt = sg["dur"] * j / len(chosen)
                    bounds.append(a0 + snap_to_pause(sg["x"], tgt, tgt - 0.18 * sg["dur"] / len(chosen) * 2, tgt + 0.18 * sg["dur"] / len(chosen) * 2))
                bounds.append(t_end)
                for j, pn in enumerate(chosen):
                    pieces.append((pn, bounds[j], bounds[j + 1]))

            for (pn, b0, b1) in pieces:
                caption = None
                if opts["captions"] and not sc["is_page"] and sg["text"]:
                    caption = ("\u201c" + sg["text"] + "\u201d") if is_char else sg["text"]
                bt = {"panel": pn, "t0": b0, "dur": b1 - b0, "speaker": speaker if (is_char or sc["is_page"]) else None,
                      "move": 1.0, "mask": None, "tag": None, "scene_id": meta.get("scene_id"), "kind": "narrator" if not is_char else "dialogue",
                      "caption": caption, "chapter": chapter, "scene_t0": scene_start}
                if opts["facial_animation"] is True and animate_panels and is_char and speaker in chars:
                    bt["_animation_segment"] = sg
                    bt["_voice_start"] = a0
                prev = beats[-1] if beats else None
                same_panel = prev is not None and prev.get("panel") is pn
                # ---- camera
                if sc["is_page"]:
                    cam0, cam1, mv, mask, tag = page_motion(meta, pn, k, len(segs), speaker, prev if same_panel else None, name_of, colors, focus_on)
                    bt.update(cam0=cam0, cam1=cam1, move=mv, mask=mask, tag=tag)
                elif is_char and focus_on:
                    cam0, cam1, mask = speaker_motion(pn, speaker, cam_on)
                    if same_panel:
                        cam0 = prev["cam1"]
                    bt.update(cam0=cam0, cam1=cam1, move=0.82, mask=mask,
                              tag=(name_of(speaker), colors.get(speaker, PALETTE[0])))
                else:
                    name = NARRATOR_CYCLE[(len(beats) + si) % len(NARRATOR_CYCLE)] if cam_on else "static"
                    c0, c1 = preset_cams(name, pn)
                    if same_panel:
                        c0 = prev["cam1"]
                    bt.update(cam0=c0, cam1=c1, move=0.82)
                    bt["preset"] = name
                if cam_on and not sc["is_page"] and not is_char and opts["shot_direction"] != "legacy":
                    features = shot_features(pn, speaker, is_char)
                    if opts["shot_direction"] == "model":
                        action = predict_shot(features)
                    elif features["tight"]:
                        action = "hold"
                    elif features["key_action"]:
                        action = "pan"
                    elif features["dialogue"] or features["subjects"] == 1:
                        action = "zoom"
                    else:
                        action = "hold"
                    target = features["subject_x"]
                    if features["key_action"] or features["subjects"] != 1:
                        action = "hold"
                    if action == "hold":
                        start, end = preset_cams("static", pn)
                    elif action == "pan":
                        start, end = preset_cams("pan_left" if target < 0.5 else "pan_right", pn)
                    else:
                        start, end = (0.5, 0.5, 1.0), (target, features["subject_y"], 1.08)
                    bt.update(cam0=start, cam1=end, shot_action=action)
                # ---- transition into this beat
                if prev is None:
                    bt["trans"] = ("fade_in", opts["fade_in_sec"])
                elif same_panel and not sc["is_page"]:
                    bt["trans"] = ("cut", 0.0)
                elif first_beat_of_scene:
                    bt["trans"] = (opts["transition_scene"], opts["transition_scene_sec"])
                else:
                    bt["trans"] = (opts["transition_inner"], opts["transition_inner_sec"])
                if bt["trans"][0] == "cut":
                    bt["trans"] = ("cut", 0.0)
                beats.append(bt)
                first_beat_of_scene = False

            if k == 0 and beats and len(beats) > len(pieces):
                sfx.append(("whoosh", scene_start, 1.0))
            if is_char and not sc["is_page"]:
                sfx.append(("pop", a0 - 0.11, 0.8))
            t = t_end

        th = meta.get("think")
        if th and opts["think_cards"] and not sc["is_page"] and clean(th.get("question")):
            add_card("think", {"question": th.get("question"), "choices": th.get("choices") or []}, th.get("audio_b64"),
                     "think question", 0.6, 5.6, 6.0, panels[-1].img, f"{meta.get('scene_id')}_think")

    # ---------------- end cards
    end_art = pick_art(scenes, last=True)
    if want_recap:
        add_card("recap", {"heading": recap.get("heading") or "Let's Remember", "text": recap.get("text")}, recap.get("audio_b64"),
                 "recap narration", 0.5, 0.9, 3.5, end_art, "recap")
    if want_closing:
        add_card("closing", {"heading": closing.get("heading") or "Your Turn", "text": closing.get("text"), "footer": title},
                 closing.get("audio_b64"), "closing narration", 0.5, opts["fade_out_sec"] + 0.6, 3.5, end_art, "closing")
    total = t
    return {"chars": chars, "names": names, "beats": beats, "voice": voice, "sfx": sfx, "total": total, "marks": scene_marks}


def speaker_motion(p, spk, cam_on):
    head = next((h for h in p.heads if h.get("id") == spk), None) or next((h for h in p.heads if h.get("sp")), None)
    if head:
        fx, fy, fr = float(head["fx"]), float(head["fy"]), float(head.get("fr") or 0.12)
    else:
        side = {"left": 0.27, "center": 0.5, "right": 0.73}.get(p.meta.get("speaker_side"), 0.5)
        hy = p.meta.get("head_y")
        fx, fy, fr = side, float(hy) if hy is not None else 0.45, 0.14
    z1 = clamp(0.34 / (2 * fr), 1.10, 1.35) if cam_on else 1.0
    z0 = 1 + (z1 - 1) * 0.3
    tcx, tcy = fx, fy + fr * (p.w / p.h) * 0.9
    cam0 = (0.5 + (tcx - 0.5) * 0.35, 0.5 + (tcy - 0.5) * 0.35, z0)
    cam1 = (tcx, tcy, z1)
    mask = make_mask(p, fx, tcy, fr * 2.6, fr * (p.w / p.h) * 3.8, 0.55)
    return cam0, cam1, mask


def page_motion(meta, p, k, n, speaker, prev, name_of, colors, focus_on):
    kind = meta.get("page_kind")
    bh = p.bh
    lo, hi = bh / 2, 1 - bh / 2
    if kind == "meet_the_characters":
        shown = meta.get("characters_shown") or []
        m = max(1, len(shown))
        idx = shown.index(speaker) if speaker in shown else min(k, m - 1)
        card_h = (P1_CARDS_BOTTOM - P1_CARDS_TOP) / m
        cy = clamp(P1_CARDS_TOP + (idx + 0.5) * card_h, lo, hi)
        start = prev["cam1"] if prev is not None else (0.5, clamp(P1_TITLE_Y, lo, hi), 1.0)
        mask = make_mask(p, 0.5, cy, 0.85, card_h * 0.62, 0.62, power=2.0) if focus_on else None
        tag = (name_of(speaker), colors.get(speaker, PALETTE[0])) if (focus_on and speaker != "narrator") else None
        return start, (0.5, cy, 1.0), 0.45, mask, tag
    if p.fit_page:
        wide = (0.5, 0.5, 1.0)
        return wide, wide, 1.0, None, None
    if kind == "todays_adventure":
        ys = [P2_PICTURE_Y, P2_BUBBLE_Y, P2_BOTTOM_Y]
        a = ys[min(k, 1)] if n > 1 else ys[0]
        b = ys[min(k + 1, 2)] if n > 1 else ys[1]
        a = prev["cam1"][1] if prev is not None else a
        return (0.5, clamp(a, lo, hi), 1.0), (0.5, clamp(b, lo, hi), 1.0 if k == 0 or n == 1 else 1.08), 1.0, None, None
    return (0.5, 0.5, 1.0), (0.5, 0.5, 1.06), 1.0, None, None


# ----------------------------------------------------------------------------- audio mix
def build_audio(pl, opts, path):
    total = int(math.ceil(pl["total"] * SR))
    vtrack = np.zeros(total, dtype=np.float32)
    for (t0, x) in pl["voice"]:
        i = int(t0 * SR)
        j = min(total, i + len(x))
        vtrack[i:j] += x[: j - i]
    mix = vtrack.copy()
    if opts["sfx"]:
        fx = {"whoosh": load_sfx("whoosh", synth_whoosh), "pop": load_sfx("pop", synth_pop)}
        for (name, tc, vol) in pl["sfx"]:
            x = fx[name] * vol * opts["sfx_volume"]
            i = int(max(0.0, tc - (len(x) / SR / 2 if name == "whoosh" else 0.0)) * SR)
            j = min(total, i + len(x))
            mix[i:j] += x[: j - i]
    if opts["music"]:
        music = load_music(total)
        if music is not None:
            blk = SR // 100                      # 100 values per second is plenty for a volume curve
            n100 = total // blk
            env = np.sqrt((vtrack[: n100 * blk].reshape(n100, blk) ** 2).mean(axis=1))
            duck = smooth_series((env > 0.02).astype(np.float64), 0.08, 0.015)
            gain = 1.0 - 0.65 * np.interp(np.arange(total) / blk, np.arange(n100), duck)
            mix += music * opts["music_volume"] * gain.astype(np.float32)
            pl["music"] = True
    peak = float(np.max(np.abs(mix))) if total else 0
    if peak > 0.97:
        mix *= 0.97 / peak
    pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes(np.repeat(pcm[:, None], 2, axis=1).tobytes())
    return vtrack


def voice_envelope(vtrack, fps, frames):
    hop = SR / fps
    e = np.zeros(frames)
    for f in range(frames):
        a = int(f * hop)
        seg = vtrack[a: a + int(hop)]
        e[f] = np.sqrt(np.mean(seg ** 2)) if len(seg) else 0
    ref = np.percentile(e[e > 0.005], 95) if np.any(e > 0.005) else 1.0
    return smooth_series(np.clip(e / max(ref, 1e-4), 0, 1), 0.7, 0.25)


# ----------------------------------------------------------------------------- frames
def make_caption(text, W, H, band_top):
    """caption image (RGBA, full width) for the band under the picture"""
    u = H / 1080.0
    band_h = H - band_top
    f, lines, size = fit_text(text, int(W * 0.84), band_h - 26 * u, 50 * u, 30 * u, max_lines=3, gap=1.12)
    d_probe = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    th = len(lines) * int(size * 1.12)
    im = Image.new("RGBA", (W, band_h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    text_centered(d, lines, f, W // 2, max(0, (band_h - th) // 2 - int(size * 0.08)), (255, 255, 255, 255), size, stroke=max(3, int(size / 12)), stroke_fill=(10, 14, 24, 255), gap=1.12)
    return im


def make_chapter(num, title, W, H):
    u = H / 1080.0
    f1, f2 = get_font(int(26 * u)), get_font(int(40 * u))
    a, b = f"CHAPTER {num}", title
    w = int(max(_PROBE.textlength(a, font=f1), _PROBE.textlength(b, font=f2)) + 56 * u)
    h = int(112 * u)
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=int(26 * u), fill=INK + (215,), outline=(255, 255, 255, 235), width=3)
    d.text((28 * u, 12 * u), a, font=f1, fill=YELLOW + (255,))
    d.text((28 * u, 50 * u), b, font=f2, fill=(255, 255, 255, 255))
    return im


def render_beat(bt, lt, env, opts):
    if bt.get("card") is not None:
        return bt["card"].render(lt, bt["dur"], env)
    p = bt["panel"]
    W, H = opts["width"], opts["height"]
    prog = smooth(lt / (bt["dur"] * bt["move"])) if bt["dur"] > 0 else 1.0
    c0, c1 = bt["cam0"], bt["cam1"]
    cam = tuple(c0[i] + (c1[i] - c0[i]) * prog for i in range(3))
    x0, y0, x1, y1 = rect_of(cam, p.bw, p.bh)
    wx, wy, ww, wh = p.win
    box = (x0 * p.w, y0 * p.h, x1 * p.w, y1 * p.h)
    win = None
    if bt.get("animation") is not None:
        try:
            win = animated_window(p.img, (ww, wh), box, bt["animation"], lt)
        except Exception as exc:
            bt["animation"] = None
            log(f"Facial animation skipped for a beat: {type(exc).__name__}")
    if win is None:
        win = p.img.resize((ww, wh), Image.BICUBIC, box=box)
    mask = bt["mask"]
    if mask is not None:
        s = smooth((lt - 0.05) / 0.45) * (1 - smooth((lt - (bt["dur"] - 0.3)) / 0.3)) * (0.85 + 0.15 * env)
        if s > 0.01:
            lut = [int(255 - (255 - v) * s) for v in range(256)]
            mw, mh = mask.size
            m = mask.resize((ww, wh), Image.BILINEAR, box=(x0 * mw, y0 * mh, x1 * mw, y1 * mh)).point(lut)
            win = ImageChops.multiply(win, Image.merge("RGB", (m, m, m)))
    if p.fit_page:
        canvas = Image.new("RGB", (W, H), (20, 28, 34))
        canvas.paste(win, (wx, wy))
    elif p.is_page:
        canvas = win
    else:
        canvas = p.background().copy()
        canvas.paste(win, (wx, wy))
        ImageDraw.Draw(canvas).rectangle([wx - 3, wy - 3, wx + ww + 2, wy + wh + 2], outline=(20, 20, 20), width=6)
    T = bt["t0"] + lt
    # chapter label (first seconds of a scene)
    ch = bt.get("chapter")
    if ch is not None and not p.is_page:
        ts = T - bt["scene_t0"]
        a = smooth((ts - 0.25) / 0.35) * (1 - smooth((ts - 3.2) / 0.4))
        if a > 0.01:
            if "_chapter" not in bt:
                bt["_chapter"] = make_chapter(ch[0], ch[1], W, H)
            im = bt["_chapter"]
            alpha = im.split()[3].point(lambda v: int(v * a))
            canvas.paste(im.convert("RGB"), (wx + int(24 * H / 1080), wy + int(22 * H / 1080)), alpha)
    # speaker name tag + voice bars
    tag = bt.get("tag")
    if tag is not None:
        a = smooth((lt - 0.05) / 0.2) * (1 - smooth((lt - (bt["dur"] - 0.25)) / 0.25))
        if a > 0.01:
            if "_img" not in bt:
                bt["_img"] = make_tag(tag[0], tag[1])
            ti = bt["_img"].copy()
            d = ImageDraw.Draw(ti)
            for i in range(3):   # three bars that move with the voice: shows who is talking
                hgt = 8 + 30 * clamp(env * (0.65 + 0.35 * math.sin(lt * 11 + i * 2.1)), 0, 1)
                bx = 24 + i * 14
                d.rectangle([bx, 39 - hgt / 2, bx + 8, 39 + hgt / 2], fill=(255, 255, 255, 255))
            alpha = ti.split()[3].point(lambda v: int(v * a))
            canvas.paste(ti.convert("RGB"), (wx + 28, wy + wh - 28 - ti.size[1]), alpha)
    # caption under the picture
    cap = bt.get("caption")
    if cap and not p.is_page:
        band_top = int(H * 0.855)
        if "_cap" not in bt:
            bt["_cap"] = make_caption(cap, W, H, band_top)
        a = smooth((lt - 0.05) / 0.2) * (1 - smooth((lt - (bt["dur"] - 0.2)) / 0.2))
        if a > 0.01:
            im = bt["_cap"]
            alpha = im.split()[3].point(lambda v: int(v * a))
            canvas.paste(im.convert("RGB"), (0, band_top), alpha)
    return canvas


def frame_at(T, pl, opts, venv, fps):
    beats, W, H = pl["beats"], opts["width"], opts["height"]
    f = min(len(venv) - 1, int(T * fps))
    env = float(venv[f])
    i = 0
    while i + 1 < len(beats) and beats[i + 1]["t0"] <= T:
        i += 1
    k = None
    if i + 1 < len(beats) and beats[i + 1]["trans"][0] not in ("cut", "fade_in") and T >= beats[i + 1]["t0"] - beats[i + 1]["trans"][1] / 2:
        k = i + 1
    elif i >= 1 and beats[i]["trans"][0] not in ("cut", "fade_in") and T < beats[i]["t0"] + beats[i]["trans"][1] / 2:
        k = i
    if k is None:
        img = render_beat(beats[i], T - beats[i]["t0"], env, opts)
    else:
        kind, sec = beats[k]["trans"]
        a = clamp((T - (beats[k]["t0"] - sec / 2)) / sec, 0, 1)
        bgA, bgB = backdrop(beats[k - 1]), backdrop(beats[k])
        if bgA is not None and bgB is not None and beats[k - 1]["panel"].win != beats[k]["panel"].win:
            # two pictures of different shape: the old picture dissolves into the soft background, the new one grows out of it
            # (a plain cross-fade would show both frames on top of each other)
            mix = Image.blend(bgA, bgB, smooth(a))
            if a < 0.5:
                img = Image.blend(render_beat(beats[k - 1], T - beats[k - 1]["t0"], env, opts), mix, smooth(a * 2))
            else:
                img = Image.blend(mix, render_beat(beats[k], T - beats[k]["t0"], env, opts), smooth((a - 0.5) * 2))
            return finish_frame(img, T, pl, opts)
        A = render_beat(beats[k - 1], T - beats[k - 1]["t0"], env, opts)
        if kind == "fade":
            img = Image.blend(A, Image.new("RGB", A.size), a * 2) if a < 0.5 else Image.blend(Image.new("RGB", A.size), render_beat(beats[k], T - beats[k]["t0"], env, opts), (a - 0.5) * 2)
        else:
            img = Image.blend(A, render_beat(beats[k], T - beats[k]["t0"], env, opts), smooth(a))
    return finish_frame(img, T, pl, opts)


def backdrop(bt):
    """the soft blurred background of a picture beat (None for cards and full-page beats)"""
    p = bt.get("panel")
    if p is None or bt.get("card") is not None or p.is_page:
        return None
    p.background()
    return p.bg_plain


def finish_frame(img, T, pl, opts):
    fi, fo = opts["fade_in_sec"], opts["fade_out_sec"]
    if T < fi:
        img = Image.blend(Image.new("RGB", img.size), img, smooth(T / fi))
    if T > pl["total"] - fo:
        img = Image.blend(img, Image.new("RGB", img.size), smooth((T - (pl["total"] - fo)) / fo))
    return img


def warm(pl, opts):
    """build every cached helper image once, before the worker processes start (they only read)"""
    W, H = opts["width"], opts["height"]
    for bt in pl["beats"]:
        p = bt.get("panel")
        if p is None:
            continue
        if not p.is_page:
            p.background()
        ch = bt.get("chapter")
        if ch is not None and not p.is_page and "_chapter" not in bt:
            bt["_chapter"] = make_chapter(ch[0], ch[1], W, H)
        if bt.get("tag") is not None and "_img" not in bt:
            bt["_img"] = make_tag(bt["tag"][0], bt["tag"][1])
        if bt.get("caption") and not p.is_page and "_cap" not in bt:
            bt["_cap"] = make_caption(bt["caption"], W, H, int(H * 0.855))


_SHARED = {}                           # filled before the workers are forked


def _env_int(name, default):
    try:
        v = int(os.environ.get(name, "0"))
    except ValueError:
        v = 0
    return v if v > 0 else default


def render_workers():
    return _env_int("RENDER_WORKERS", max(1, min(4, os.cpu_count() or 1)))


def _render_chunk(job):
    idx, f0, f1, path = job
    pl, opts, venv = _SHARED["pl"], _SHARED["opts"], _SHARED["venv"]
    fps, W, H = opts["fps"], opts["width"], opts["height"]
    if opts["quality"] == "final":
        crf, preset = "20", opts.get("preset") or "veryfast"
    else:
        crf, preset = "28", "ultrafast"
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(fps),
           "-i", "pipe:0", "-an", "-c:v", "libx264", "-preset", preset, "-crf", crf, "-profile:v", "high",
           "-pix_fmt", "yuv420p", "-threads", str(_SHARED["ff_threads"]), "-f", "mpegts", path]
    t0 = time.time()
    with open(path + ".log", "wb") as lg:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=lg)
        try:
            for f in range(f0, f1):
                proc.stdin.write(frame_at(f / fps, pl, opts, venv, fps).tobytes())
            proc.stdin.close()
        except BrokenPipeError:
            pass
        rc = proc.wait()
    if rc != 0:
        err = open(path + ".log", "rb").read().decode("utf-8", "replace")[-400:]
        raise RuntimeError(f"ffmpeg failed on frames {f0}-{f1} (exit code {rc}): {err}")
    return idx, f1 - f0, time.time() - t0


def render(pl, opts, out_path, workdir):
    fps = opts["fps"]
    frames = int(math.ceil(pl["total"] * fps))
    wav = os.path.join(workdir, "mix.wav")
    vtrack = build_audio(pl, opts, wav)
    venv = voice_envelope(vtrack, fps, frames)
    warm(pl, opts)
    if opts["facial_animation"] is True:
        try:
            pl["animation_stats"] = prepare_animations(pl["beats"], SR, workdir)
        except Exception as exc:
            for beat in pl["beats"]:
                beat.pop("animation", None)
            pl["animation_stats"] = {"beats": 0, "error": type(exc).__name__}
        log(f"facial animation: {pl['animation_stats']}")

    workers = max(1, min(render_workers(), frames // 30 or 1))
    size = int(max(45, min(150, math.ceil(frames / (workers * 4)))))      # small slices keep every worker busy
    jobs = [(i, s, min(s + size, frames), os.path.join(workdir, f"v{i:04d}.ts")) for i, s in enumerate(range(0, frames, size))]
    _SHARED.update(pl=pl, opts=opts, venv=venv, ff_threads=_env_int("FFMPEG_THREADS", 2))
    log(f"rendering {frames} frames in {len(jobs)} slices with {workers} worker process(es)")
    t0, done = time.time(), 0

    def progress(n, secs):
        nonlocal done
        done += n
        el = time.time() - t0
        log(f"  {done}/{frames} frames  ({el:.0f}s elapsed, {done / max(el, 0.01):.1f} frames/s)")

    def run_slices_in_processes():
        ctx = _mp.get_context("fork")
        counter, results = ctx.Value("i", 0), ctx.Queue()

        def worker():
            try:
                while True:
                    with counter.get_lock():
                        i = counter.value
                        counter.value += 1
                    if i >= len(jobs):
                        break
                    results.put(("ok",) + _render_chunk(jobs[i]))
            except BaseException as e:           # report the problem instead of dying silently
                results.put(("err", f"{type(e).__name__}: {e}"))

        procs = [ctx.Process(target=worker, daemon=True) for _ in range(workers)]
        for pr in procs:
            pr.start()
        got = 0
        try:
            while got < len(jobs):
                try:
                    msg = results.get(timeout=5)
                except Exception:                # nothing yet: make sure the workers are still alive
                    if not any(pr.is_alive() for pr in procs):
                        raise RuntimeError("the render workers stopped unexpectedly (most likely out of memory: lower RENDER_WORKERS)")
                    continue
                if msg[0] == "err":
                    raise RuntimeError(msg[1])
                got += 1
                progress(msg[2], msg[3])
        finally:
            for pr in procs:
                if pr.is_alive():
                    pr.terminate()
            for pr in procs:
                pr.join(timeout=5)

    if workers > 1:
        run_slices_in_processes()
    else:
        for job in jobs:
            _idx, n, secs = _render_chunk(job)
            progress(n, secs)

    # join the slices (MPEG-TS pieces are stitched with the concat demuxer, no re-encoding) and add the sound
    lst = os.path.join(workdir, "slices.txt")
    with open(lst, "w") as w:
        for (_i, _a, _b, p) in jobs:
            w.write("file '" + p.replace("'", "'\\''") + "'\n")
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-i", wav,
           "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
           "-movflags", "+faststart", "-t", f"{frames / fps:.3f}", out_path]
    p = subprocess.run(cmd, capture_output=True)
    if p.returncode != 0:
        # safety net: if this ffmpeg build cannot join the slices, render the whole video as ONE stream (slower, but it always works)
        log(f"joining the slices failed (exit code {p.returncode}) - falling back to a single-stream render")
        for (_i, _a, _b, pth) in jobs:
            for ext in ("", ".log"):
                try:
                    os.remove(pth + ext)
                except OSError:
                    pass
        render_single_stream(pl, opts, out_path, wav, venv, frames)
    return frames


def render_single_stream(pl, opts, out_path, wav, venv, frames):
    fps, W, H = opts["fps"], opts["width"], opts["height"]
    if opts["quality"] == "final":
        crf, preset = "20", opts.get("preset") or "veryfast"
    else:
        crf, preset = "28", "ultrafast"
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(fps), "-i", "pipe:0",
           "-i", wav, "-c:v", "libx264", "-preset", preset, "-crf", crf, "-profile:v", "high", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-t", f"{frames / fps:.3f}", out_path]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    t0 = time.time()
    try:
        for f in range(frames):
            proc.stdin.write(frame_at(f / fps, pl, opts, venv, fps).tobytes())
            if f % (fps * 10) == 0:
                log(f"  single stream: frame {f}/{frames}  ({time.time() - t0:.0f}s)")
        proc.stdin.close()
    except BrokenPipeError:
        pass
    err = proc.stderr.read().decode("utf-8", "replace")[-600:]
    if proc.wait() != 0:
        raise RuntimeError(f"ffmpeg failed while encoding the video (exit code {proc.returncode}): {err}")


def summary(pl, opts):
    return {
        "total_seconds": round(pl["total"], 2),
        "scenes": pl["marks"],
        "beats": [{"scene_id": b["scene_id"], "panel_id": (b["panel"].id if b.get("panel") is not None else None), "t0": round(b["t0"], 2),
                   "dur": round(b["dur"], 2), "kind": b["kind"], "speaker": b["speaker"], "transition": b["trans"],
                   "caption": b.get("caption"), "chapter": b.get("chapter"),
                   "name_tag": b["tag"][0] if b.get("tag") else None,
                   **({"shot_action": b["shot_action"]} if "shot_action" in b else {})} for b in pl["beats"]],
        "voice": [{"start": round(a, 2), "end": round(a + len(x) / SR, 2)} for a, x in pl["voice"]],
        "sfx": [{"name": n, "t": round(t, 2)} for n, t, _ in pl["sfx"]],
    }


def make_opts(raw):
    o = dict(DEFAULTS)
    o.update({k: v for k, v in (raw or {}).items() if k in DEFAULTS})
    if o["shot_direction"] not in ("legacy", "rules", "model"):
        raise BuildError("shot_direction must be legacy, rules, or model.")
    if o["quality"] == "preview":
        o.update(width=960, height=540, fps=15)
    o["width"], o["height"], o["fps"] = int(o["width"]) // 2 * 2, int(o["height"]) // 2 * 2, int(o["fps"])
    return o


@app.get("/health")
def health():
    ok = subprocess.run(["ffmpeg", "-version"], capture_output=True).returncode == 0
    fam = os.path.basename(font_file(True) or "none")
    return {"status": "ok" if ok else "ffmpeg missing", "ffmpeg": ok, "font": fam, "music_files": len(music_files()), "version": "3.4-fast",
            "cpus": os.cpu_count(), "render_workers": render_workers(), "facial_animation": rhubarb_binary() is not None}


@app.post("/render")
def render_endpoint(data: dict = Body(...)):
    t0 = time.time()
    with RENDER_LOCK:                       # one render at a time (a second request simply waits)
        tmp = tempfile.mkdtemp(prefix="render_")
        try:
            opts = make_opts(data.get("options"))
            pl = plan(data, opts)
            if opts["dry_run"]:
                shutil.rmtree(tmp, ignore_errors=True)
                return summary(pl, opts)
            out = os.path.join(tmp, "story.mp4")
            frames = render(pl, opts, out, tmp)
            if os.path.isdir(OUT_DIR):
                try:
                    shutil.copyfile(out, os.path.join(OUT_DIR, time.strftime("story_%Y%m%d_%H%M%S.mp4")))
                except Exception as e:
                    log(f"could not save a copy: {e}")
            if opts["shot_direction"] != "legacy":
                choices = {}
                for beat in pl["beats"]:
                    action = beat.get("shot_action")
                    if action:
                        choices[action] = choices.get(action, 0) + 1
                log(f"shot direction {opts['shot_direction']}: {choices}")
            log(f"done: {frames} frames, {pl['total']:.1f}s video, {time.time() - t0:.0f}s render")
            return FileResponse(out, media_type="video/mp4", filename="story.mp4",
                                headers={"X-Video-Seconds": f"{pl['total']:.2f}",
                                         "X-Animated-Beats": str(pl.get("animation_stats", {}).get("beats", 0))},
                                background=BackgroundTask(shutil.rmtree, tmp, True))
        except BuildError as e:
            shutil.rmtree(tmp, ignore_errors=True)
            log(f"ERROR: {e}")
            raise HTTPException(status_code=400, detail=str(e))
        except Exception as e:
            shutil.rmtree(tmp, ignore_errors=True)
            traceback.print_exc()
            raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {e}")
        finally:
            _SHARED.clear()
