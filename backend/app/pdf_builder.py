"""Minimal PDF writer for the comic recap (standard library only; no Pillow/reportlab dependency).

Each story page is an already-stored JPEG, embedded byte-for-byte with /DCTDecode, so quality is unchanged.
Pages are validated first (inspect_jpeg) and then streamed one page at a time, so memory stays small and a bad
file is reported BEFORE any bytes are sent.
"""
from dataclasses import dataclass
from pathlib import Path
from typing import Iterator, Sequence

PAGE_WIDTH_PT = 595.0  # A4 width; height follows each picture's own aspect ratio
MAX_PAGE_HEIGHT_PT = 14000.0  # PDF viewers cap pages at 14400 pt

# JPEG start-of-frame markers that /DCTDecode can decode: baseline, extended sequential, progressive
_SOF_OK = {0xC0, 0xC1, 0xC2}
_SOF_ALL = {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}


class PdfBuildError(ValueError):
    """A page file cannot be placed in a PDF."""


@dataclass(frozen=True)
class JpegInfo:
    path: Path
    width: int
    height: int
    components: int


def inspect_jpeg(path: Path) -> JpegInfo:
    try:
        with open(path, "rb") as f:
            if f.read(2) != b"\xff\xd8":
                raise PdfBuildError(f"{path.name}: not a JPEG file.")
            while True:
                b = f.read(1)
                if not b:
                    raise PdfBuildError(f"{path.name}: JPEG ended before its size header.")
                if b != b"\xff":
                    continue
                m = f.read(1)
                while m == b"\xff":  # padding
                    m = f.read(1)
                if not m:
                    raise PdfBuildError(f"{path.name}: truncated JPEG.")
                marker = m[0]
                if marker == 0x00 or marker == 0x01 or 0xD0 <= marker <= 0xD8:
                    continue  # stuffed byte / standalone markers carry no length
                if marker in (0xD9, 0xDA):
                    raise PdfBuildError(f"{path.name}: JPEG has no size header.")
                raw_len = f.read(2)
                if len(raw_len) < 2:
                    raise PdfBuildError(f"{path.name}: truncated JPEG.")
                seg_len = int.from_bytes(raw_len, "big")
                if marker in _SOF_ALL:
                    if marker not in _SOF_OK:
                        raise PdfBuildError(f"{path.name}: unsupported JPEG encoding.")
                    hdr = f.read(6)
                    if len(hdr) < 6:
                        raise PdfBuildError(f"{path.name}: truncated JPEG.")
                    precision = hdr[0]
                    height = int.from_bytes(hdr[1:3], "big")
                    width = int.from_bytes(hdr[3:5], "big")
                    comps = hdr[5]
                    if precision != 8 or width < 1 or height < 1 or comps not in (1, 3):
                        raise PdfBuildError(f"{path.name}: unsupported JPEG (need 8-bit gray or RGB).")
                    return JpegInfo(path, width, height, comps)
                f.seek(seg_len - 2, 1)
    except OSError as exc:
        raise PdfBuildError(f"{path.name}: cannot be read ({exc.strerror or 'I/O error'}).") from exc


def inspect_pages(paths: Sequence[Path]) -> list[JpegInfo]:
    return [inspect_jpeg(p) for p in paths]


def _text_string(s: str) -> bytes:
    s = "".join(ch for ch in (s or "") if ch >= " " and ch != "\x7f")[:200]
    if s.isascii():
        esc = s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        return b"(" + esc.encode("ascii") + b")"
    return b"<FEFF" + s.encode("utf-16-be").hex().upper().encode("ascii") + b">"


class _Out:
    """Tracks the byte position so the cross-reference table is exact."""

    def __init__(self) -> None:
        self.pos = 0
        self.offsets: dict[int, int] = {}

    def put(self, data: bytes) -> bytes:
        self.pos += len(data)
        return data

    def obj(self, num: int, data: bytes) -> bytes:
        self.offsets[num] = self.pos
        return self.put(data)


def iter_pdf(pages: Sequence[JpegInfo], title: str = "") -> Iterator[bytes]:
    if not pages:
        raise PdfBuildError("A PDF needs at least one page.")
    n = len(pages)
    total = 3 + 3 * n  # 1 Catalog, 2 Pages, 3 Info, then (Page, Content, Image) per page
    out = _Out()

    yield out.put(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    yield out.obj(1, b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n")
    kids = b" ".join(f"{4 + 3 * i} 0 R".encode() for i in range(n))
    yield out.obj(2, b"2 0 obj\n<< /Type /Pages /Count " + str(n).encode() + b" /Kids [" + kids + b"] >>\nendobj\n")
    yield out.obj(3, b"3 0 obj\n<< /Title " + _text_string(title) + b" /Producer (StorySpark AI) >>\nendobj\n")

    for i, info in enumerate(pages):
        page_no, content_no, image_no = 4 + 3 * i, 5 + 3 * i, 6 + 3 * i
        w = PAGE_WIDTH_PT
        h = round(w * info.height / info.width, 2)
        if h > MAX_PAGE_HEIGHT_PT:
            w, h = round(w * MAX_PAGE_HEIGHT_PT / h, 2), MAX_PAGE_HEIGHT_PT
        yield out.obj(
            page_no,
            (
                f"{page_no} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {w} {h}] "
                f"/Resources << /XObject << /Im0 {image_no} 0 R >> >> /Contents {content_no} 0 R >>\nendobj\n"
            ).encode(),
        )
        stream = f"q {w} 0 0 {h} 0 0 cm /Im0 Do Q".encode()
        yield out.obj(
            content_no,
            f"{content_no} 0 obj\n<< /Length {len(stream)} >>\nstream\n".encode() + stream + b"\nendstream\nendobj\n",
        )
        try:
            data = info.path.read_bytes()
        except OSError as exc:
            raise PdfBuildError(f"{info.path.name}: cannot be read.") from exc
        cs = b"/DeviceRGB" if info.components == 3 else b"/DeviceGray"
        head = (
            f"{image_no} 0 obj\n<< /Type /XObject /Subtype /Image /Width {info.width} /Height {info.height} "
            f"/ColorSpace ".encode()
            + cs
            + f" /BitsPerComponent 8 /Filter /DCTDecode /Length {len(data)} >>\nstream\n".encode()
        )
        yield out.obj(image_no, head)
        yield out.put(data)
        yield out.put(b"\nendstream\nendobj\n")

    xref_pos = out.pos
    rows = [b"0000000000 65535 f \n"] + [f"{out.offsets[k]:010d} 00000 n \n".encode() for k in range(1, total + 1)]
    yield out.put(
        f"xref\n0 {total + 1}\n".encode()
        + b"".join(rows)
        + f"trailer\n<< /Size {total + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode()
    )
