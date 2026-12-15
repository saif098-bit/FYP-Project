"""Prepare bounded, reusable patches in the original panel's pixel coordinates."""
from dataclasses import dataclass
from functools import lru_cache
from hashlib import sha256
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RIGS = Path(__file__).with_name("face-rigs.json")
MOUTHS = {
    "X": (0.63, 0.00), "A": (0.68, 0.00), "B": (0.83, 0.23),
    "C": (0.87, 0.56), "D": (0.78, 0.94), "E": (0.62, 0.68),
    "F": (0.48, 0.51), "G": (0.75, 0.31), "H": (0.81, 0.52),
}


@dataclass(frozen=True)
class Patch:
    xy: tuple
    original: Image.Image
    frames: dict
    mask: Image.Image


@dataclass(frozen=True)
class FaceRig:
    mouth: Patch
    eyes: tuple
    source: str


@lru_cache(maxsize=1)
def approved_rigs():
    try:
        return json.loads(RIGS.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def image_key(image):
    return f"{image.width}x{image.height}:{sha256(image.tobytes()).hexdigest()}"


def speaker_head(panel, speaker):
    """An approximate framing fallback is insufficient for facial animation."""
    if panel.is_page or panel.d_speaker != speaker or speaker not in panel.chars:
        return None
    heads = [h for h in panel.heads if isinstance(h, dict) and h.get("id") == speaker]
    if len(heads) != 1 or heads[0].get("sp") is not True:
        return None
    try:
        x, y, radius = (float(heads[0][name]) for name in ("fx", "fy", "fr"))
    except (TypeError, ValueError, KeyError):
        return None
    if not (0 < x < 1 and 0 < y < 1 and 0.082 <= radius <= 0.34):
        return None
    rx = radius * panel.w
    cx, cy = x * panel.w, y * panel.h
    if min(cx, cy, panel.w - cx, panel.h - cy) < .81 * rx:
        return None
    for other in panel.heads:
        if not isinstance(other, dict) or other is heads[0]:
            continue
        try:
            ox, oy = float(other["fx"]) * panel.w, float(other["fy"]) * panel.h
            other_radius = float(other["fr"]) * panel.w
        except (TypeError, ValueError, KeyError):
            return None
        if not all(math.isfinite(value) for value in (ox, oy, other_radius)):
            return None
        if math.hypot(ox - cx, oy - cy) < 0.84 * (rx + other_radius):
            return None
    return cx, cy, rx


def components(mask):
    pending = set(zip(*np.nonzero(mask)))
    while pending:
        first = pending.pop()
        pixels, queue = [first], [first]
        for y, x in queue:
            for neighbor in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if neighbor in pending:
                    pending.remove(neighbor)
                    queue.append(neighbor)
                    pixels.append(neighbor)
        if len(pixels) >= 10:
            ys, xs = zip(*pixels)
            yield (min(xs), min(ys), max(xs) + 1, max(ys) + 1), np.asarray(pixels)


def mouth_contour(luma, candidate, middle, separation):
    x0, y0, x1, y1 = candidate
    center_y = (y0 + y1) / 2
    left = max(0, round(middle - separation * .59))
    right = min(128, round(middle + separation * .59))
    top = max(0, round(center_y - separation * .19))
    bottom = min(128, round(center_y + separation * .23))
    ys, xs = np.nonzero(luma[top:bottom, left:right] < 104)
    if len(xs) < 9:
        return None
    new_box = left + int(xs.min()), top + int(ys.min()), left + int(xs.max()) + 1, top + int(ys.max()) + 1
    a, b, c, d = new_box
    if not (.36 * separation <= c - a <= 1.11 * separation and a < middle < c
            and abs((a + c) / 2 - middle) <= .15 * separation and d - b <= .46 * separation):
        return None
    if a == left or c == right or b == top or d == bottom:
        return None
    return new_box


def locate_features(image, head):
    """Accept only separated, near-frontal eyes and a visible illustrated mouth interior."""
    cx, cy, radius = head
    left, top = round(cx - radius * .80), round(cy - radius * .69)
    right, bottom = round(cx + radius * .80), round(cy + radius * .86)
    crop = image.crop((left, top, right, bottom)).resize((128, 128), Image.Resampling.BILINEAR)
    rgb = np.asarray(crop, dtype=np.int16)
    luma = (3 * rgb[:, :, 0] + 6 * rgb[:, :, 1] + rgb[:, :, 2]) / 10
    eyes, mouths = [], []
    for box, pixels in components(luma < 92):
        x0, y0, x1, y1 = box
        width, height = x1 - x0, y1 - y0
        x, y = (x0 + x1) / 2, (y0 + y1) / 2
        area = len(pixels)
        if 8 <= width <= 31 and 8 <= height <= 34 and .54 <= width / height <= 1.85 and area >= .30 * width * height:
            if 21 < y < 76 and (14 < x < 56 or 72 < x < 114):
                region = luma[y0:y1, x0:x1]
                # A pupil with a visible catchlight is less likely to be a brow or hair.
                if (region > 192).sum() >= 2:
                    eyes.append((box, x, y, area))
        if 9 <= width <= 53 and 4 <= height <= 25 and 1.02 <= width / height <= 4.8 and 41 < x < 87:
            pad = rgb[max(0, y0 - 1):min(128, y1 + 1), max(0, x0 - 1):min(128, x1 + 1)]
            warm = (pad[:, :, 0] - pad[:, :, 1] > 37) & (pad[:, :, 2] > 40) & (pad[:, :, 1] < 151)
            if warm.sum() >= max(4, width * height * .09):
                mouths.append((box, x, y, False))
                continue
        if 12 <= width <= 48 and 2 <= height <= 10 and width / height >= 3.0 and 45 < x < 83:
            upper = luma[max(0, y0 - 7):max(0, y0 - 2), x0:x1]
            lower = luma[min(128, y1 + 2):min(128, y1 + 7), x0:x1]
            if upper.size and lower.size and min(np.median(upper), np.median(lower)) > 139:
                mouths.append((box, x, y, True))
                continue
        if 14 <= width <= 56 and 5 <= height <= 22 and 1.75 <= width / height <= 5.2 and 41 < x < 87:
            inner = rgb[y0:y1, x0:x1]
            nearly_white = (inner.min(axis=2) > 180) & (np.ptp(inner, axis=2) < 43)
            if nearly_white.sum() >= max(5, width * height * .09) and area >= width * height * .13:
                mouths.append((box, x, y, False))

    matches = []
    for a in eyes:
        for b in eyes:
            separation = b[1] - a[1]
            if not (25 <= separation <= 70 and abs(a[2] - b[2]) <= separation * .20
                    and .48 <= a[3] / b[3] <= 2.1):
                continue
            middle, eye_y = (a[1] + b[1]) / 2, (a[2] + b[2]) / 2
            for mouth in mouths:
                mbox, mx, my, closed = mouth
                if (abs(mx - middle) < .20 * separation and (.46 if closed else .32) * separation < my - eye_y < .98 * separation
                        and (not closed or mbox[2] - mbox[0] >= .34 * separation)):
                    matches.append((mbox, a[0], b[0], closed))
    if len(matches) != 1:
        return None

    def unscale(box):
        return [round(left + box[0] * (right - left) / 128), round(top + box[1] * (bottom - top) / 128),
                round(left + box[2] * (right - left) / 128), round(top + box[3] * (bottom - top) / 128)]

    mouth, left_eye, right_eye, closed = matches[0]
    eye_a = (left_eye[0] + left_eye[2]) / 2
    eye_b = (right_eye[0] + right_eye[2]) / 2
    mouth = mouth_contour(luma, mouth, (eye_a + eye_b) / 2, eye_b - eye_a)
    if mouth is None:
        return None
    x0, y0, x1, y1 = mouth
    w, h = x1 - x0, y1 - y0
    mouth_outline = (x0 - w * .11, y0 - h * .04, x1 + w * .11, y1 + max(h * .06, w * .15 if closed else 0))
    eyelids = []
    for x0, y0, x1, y1 in (left_eye, right_eye):
        w, h = x1 - x0, y1 - y0
        eyelids.append(unscale((x0 - w * .34, y0 - h * .26, x1 + w * .34, y1 + h * .08)))
    return {"mouth": unscale(mouth), "mouth_outline": unscale(mouth_outline), "eyes": eyelids, "closed": closed}


def detect_features(image, head):
    direct = locate_features(image, head)
    if direct:
        return direct
    x, y, radius = head
    # Head estimates may include hair or ears. Accept a corrected search window
    # only if two independent windows agree on all three facial regions.
    candidates = []
    for center_shift, scale in ((.13, 1.06), (.18, 1.13), (-.06, 1.07), (.08, .90)):
        candidate_head = (x, y + radius * center_shift, radius * scale)
        cx, cy, r = candidate_head
        if not (cx - .8 * r >= 0 and cx + .8 * r <= image.width and
                cy - .69 * r >= 0 and cy + .86 * r <= image.height):
            continue
        candidate = locate_features(image, candidate_head)
        if candidate is None:
            continue
        for previous in candidates:
            current_boxes = [candidate["mouth"], *candidate["eyes"]]
            prior_boxes = [previous["mouth"], *previous["eyes"]]
            if candidate["closed"] == previous["closed"] and all(
                max(abs(a - b) for a, b in zip(box, prior)) <= max(3, radius * .055)
                for box, prior in zip(current_boxes, prior_boxes)
            ):
                return previous
        candidates.append(candidate)
    return None


def patch_area(image, rect, minimum, *, lower_padding=None):
    if len(rect) != 4 or any(type(value) is not int for value in rect):
        raise ValueError("invalid face patch")
    x0, y0, x1, y1 = rect
    w, h = x1 - x0, y1 - y0
    if not (minimum <= w <= min(230, image.width * .34) and 6 <= h <= min(160, image.height * .26)):
        raise ValueError("face patch out of size bounds")
    margin = max(4, round(min(w, h) * .22))
    bottom = margin if lower_padding is None else min(margin, lower_padding)
    box = (x0 - margin, y0 - margin, x1 + margin, y1 + bottom)
    if box[0] < 0 or box[1] < 0 or box[2] > image.width or box[3] > image.height:
        raise ValueError("face patch outside the panel")
    original = image.crop(box)
    mask = Image.new("L", original.size)
    ImageDraw.Draw(mask).rounded_rectangle((2, 2, original.width - 3, original.height - 3),
                                          radius=max(3, margin + 1), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(max(.6, margin / 5)))
    ImageDraw.Draw(mask).rectangle((0, 0, original.width - 1, original.height - 1), outline=0)
    pixels = np.asarray(original, dtype=np.float32)
    # Restore the local fur/skin gradient from the sides and soften scanline noise.
    left = np.median(pixels[:, :3, :], axis=1)
    right = np.median(pixels[:, -3:, :], axis=1)
    ramp = np.linspace(0, 1, original.width, dtype=np.float32)[None, :, None]
    plate = Image.fromarray((left[:, None, :] * (1 - ramp) + right[:, None, :] * ramp).astype(np.uint8))
    return original, mask, plate.filter(ImageFilter.GaussianBlur(max(1, margin / 2))), box[:2]


def draw_mouth(plate, width, height, opening):
    scale = 3
    canvas = plate.resize((plate.width * scale, plate.height * scale), Image.Resampling.BICUBIC)
    draw = ImageDraw.Draw(canvas)
    cx, cy = canvas.width / 2, canvas.height * .51
    half = width * scale / 2
    line = max(2, round(canvas.width * .024))
    ink = (66, 36, 29)
    if opening == 0:
        points = [(cx + half * u, cy + canvas.height * .08 * (1 - u * u)) for u in np.linspace(-1, 1, 21)]
        draw.line(points, fill=ink, width=line)
    else:
        depth = height * scale
        edge = []
        for u in np.linspace(-1, 1, 25):
            edge.append((cx + half * u, cy - .31 * depth * (1 - u * u)))
        for u in np.linspace(1, -1, 25):
            edge.append((cx + half * u, cy + .69 * depth * (1 - u * u)))
        draw.polygon(edge, fill=(79, 38, 38))
        draw.line(edge + edge[:1], fill=ink, width=line)
        if opening >= .5:
            draw.ellipse((cx - half * .40, cy + depth * .23, cx + half * .42, cy + depth * .56), fill=(202, 101, 107))
        if opening >= .52 and width >= plate.width * .49:
            draw.rounded_rectangle((cx - half * .56, cy - depth * .24, cx + half * .56, cy - depth * .065),
                                   radius=max(1, line // 2), fill=(255, 239, 218))
    return canvas.resize(plate.size, Image.Resampling.LANCZOS)


def prepare_rig(image, features, source):
    mouth_box = features["mouth"]
    raw, mask, plate, xy = patch_area(image, features.get("mouth_outline", mouth_box), 11)
    width, height = mouth_box[2] - mouth_box[0], mouth_box[3] - mouth_box[1]
    height = max(height, width * .29)
    forms = {key: Image.composite(draw_mouth(plate, width * wide, height * open_, open_), raw, mask)
             for key, (wide, open_) in MOUTHS.items()}
    if features.get("closed"):
        forms["X"] = raw
    mouth = Patch(xy, raw, forms, mask)
    eyes = []
    for rect in features.get("eyes", []):
        raw, mask, plate, xy = patch_area(image, rect, 10, lower_padding=6 if source == "localized" else None)
        w, h = raw.size
        draw = ImageDraw.Draw(plate)
        draw.arc((round(w * .20), round(h * .36), round(w * .80), round(h * .69)),
                 5, 175, fill=(58, 38, 29), width=max(2, round(w * .05)))
        closed = Image.composite(plate, raw, mask)
        eyes.append(Patch(xy, raw, {"half": Image.blend(raw, closed, .62), "closed": closed}, mask))
    regions = [mouth, *eyes]
    for index, patch in enumerate(regions):
        x, y = patch.xy
        x1, y1 = x + patch.original.width, y + patch.original.height
        for prior in regions[:index]:
            u, v = prior.xy
            if max(x, u) < min(x1, u + prior.original.width) and max(y, v) < min(y1, v + prior.original.height):
                raise ValueError("overlapping facial patches")
    return FaceRig(mouth, tuple(eyes), source)
