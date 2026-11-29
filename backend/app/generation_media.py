"""Pure helpers (standard library only) for validating and locating stored media."""
import re
from pathlib import Path

IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
# The workflow produces every comic/opening page as JPEG (Add Bubbles and Captions, Add Opening Pages).
# Restricting pages to JPEG lets the PDF export embed the stored bytes untouched (no image library needed).
PAGE_TYPES = {"image/jpeg": ".jpg"}
VIDEO_TYPES = {"video/mp4": ".mp4"}


def allowed_types(kind: str) -> dict[str, str]:
    if kind == "video":
        return VIDEO_TYPES
    if kind in ("comic_page", "intro_page"):
        return PAGE_TYPES
    return IMAGE_TYPES


def sniff_content_type(head: bytes) -> str | None:
    """Identify the real file type from its first bytes (the Content-Type header is not trusted)."""
    if head.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "image/webp"
    if head[4:8] == b"ftyp":
        return "video/mp4"
    return None


def asset_filename(kind: str, index: int, content_type: str) -> str:
    ext = allowed_types(kind)[content_type]
    if kind == "cover":
        return f"cover{ext}"
    if kind == "scene_image":
        return f"scene_{index:03d}{ext}"
    if kind == "intro_page":
        return f"intro_{index:03d}{ext}"
    if kind == "comic_page":
        return f"page_{index:03d}{ext}"
    return f"story{ext}"


def job_dir(root: Path, user_id, story_id, job_id) -> Path:
    """Built only from UUIDs, so no client text ever becomes part of a path."""
    return root / str(user_id) / str(story_id) / str(job_id)


def resolve_asset_path(root: Path, rel_path: str) -> Path | None:
    """Turn a stored relative path into an absolute one, or None if it would leave `root`.
    Defence in depth: rel_path is server-generated, but a tampered database row must never read other files."""
    if not rel_path or Path(rel_path).is_absolute():
        return None
    base = root.resolve()
    candidate = (base / rel_path).resolve()
    try:
        candidate.relative_to(base)
    except ValueError:
        return None
    return candidate


def safe_download_name(title: str, suffix: str, fallback: str = "story") -> str:
    """ASCII-only file name for Content-Disposition, e.g. 'ali-and-the-clean-park-comic.pdf'."""
    slug = re.sub(r"[^a-z0-9]+", "-", (title or "").lower()).strip("-")[:50].strip("-") or fallback
    return f"{slug}{suffix}"
