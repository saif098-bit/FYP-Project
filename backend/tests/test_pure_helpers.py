"""Unit tests for the dependency-free helpers. Run from backend/:  python -m unittest discover -s tests -v
No FastAPI, database or Pillow needed."""
import base64
import subprocess
import tempfile
import unittest
from pathlib import Path

from app import generation_media as gm
from app import pdf_builder as pdf
from app.story_content import clean_story_content

JPEGS = {
    "rgb": "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAeACgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCrRRRXkH0gUUUUAFFFFABRRRQAUUUUAFFFFAH/2Q==",
    "gray": "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//wAALCAAUABQBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/ACiiiiiiiiv/2Q==",
    "progressive": "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wgARCAAkABgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAH/xAAWAQEBAQAAAAAAAAAAAAAAAAAAAwX/2gAMAwEAAhADEAAAAaIYwAAAAH//xAAUEAEAAAAAAAAAAAAAAAAAAAAw/9oACAEBAAEFAn//xAAUEQEAAAAAAAAAAAAAAAAAAAAg/9oACAEDAQE/AV//xAAUEQEAAAAAAAAAAAAAAAAAAAAg/9oACAECAQE/AV//xAAUEAEAAAAAAAAAAAAAAAAAAAAw/9oACAEBAAY/An//xAAUEAEAAAAAAAAAAAAAAAAAAAAw/9oACAEBAAE/IX//2gAMAwEAAgADAAAAEAwwwww//8QAFBEBAAAAAAAAAAAAAAAAAAAAIP/aAAgBAwEBPxBf/8QAFBEBAAAAAAAAAAAAAAAAAAAAIP/aAAgBAgEBPxBf/8QAFBABAAAAAAAAAAAAAAAAAAAAMP/aAAgBAQABPxB//9k=",
    "cmyk": "/9j/7gAOQWRvYmUAZAAAAAAA/9sAQwANCQoLCggNCwoLDg4NDxMgFRMSEhMnHB4XIC4pMTAuKS0sMzpKPjM2RjcsLUBXQUZMTlJTUjI+WmFaUGBKUVJP/8AAFAgACAAIBEMRAE0RAFkRAEsRAP/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/aAA4EQwBNAFkASwAAPwD06vTq9Or06v/Z",
}


def write(tmp: Path, name: str, key: str) -> Path:
    p = tmp / name
    p.write_bytes(base64.b64decode(JPEGS[key]))
    return p


class MediaHelpers(unittest.TestCase):
    def test_filenames(self):
        self.assertEqual(gm.asset_filename("cover", 0, "image/png"), "cover.png")
        self.assertEqual(gm.asset_filename("scene_image", 3, "image/webp"), "scene_003.webp")
        self.assertEqual(gm.asset_filename("intro_page", 2, "image/jpeg"), "intro_002.jpg")
        self.assertEqual(gm.asset_filename("comic_page", 7, "image/jpeg"), "page_007.jpg")
        self.assertEqual(gm.asset_filename("video", 0, "video/mp4"), "story.mp4")

    def test_pages_are_jpeg_only(self):
        self.assertEqual(list(gm.allowed_types("comic_page")), ["image/jpeg"])
        self.assertEqual(list(gm.allowed_types("intro_page")), ["image/jpeg"])
        self.assertIn("image/png", gm.allowed_types("scene_image"))
        self.assertEqual(list(gm.allowed_types("video")), ["video/mp4"])

    def test_sniff(self):
        self.assertEqual(gm.sniff_content_type(base64.b64decode(JPEGS["rgb"])[:16]), "image/jpeg")
        self.assertEqual(gm.sniff_content_type(b"\x00\x00\x00\x18ftypisom"), "video/mp4")
        self.assertIsNone(gm.sniff_content_type(b"<html>not an image"))

    def test_resolve_asset_path_stays_inside_root(self):
        with tempfile.TemporaryDirectory() as t:
            root = Path(t) / "media"
            (root / "u").mkdir(parents=True)
            (root / "u" / "a.jpg").write_bytes(b"x")
            self.assertEqual(gm.resolve_asset_path(root, "u/a.jpg"), (root / "u" / "a.jpg").resolve())
            self.assertIsNone(gm.resolve_asset_path(root, "../secret.txt"))
            self.assertIsNone(gm.resolve_asset_path(root, "u/../../secret.txt"))
            self.assertIsNone(gm.resolve_asset_path(root, str(Path(t) / "secret.txt")))
            self.assertIsNone(gm.resolve_asset_path(root, ""))

    def test_download_name(self):
        self.assertEqual(gm.safe_download_name("Ali & the Clean Park!", "-comic.pdf"), "ali-the-clean-park-comic.pdf")
        self.assertEqual(gm.safe_download_name("../../etc/passwd", ".mp4"), "etc-passwd.mp4")
        self.assertEqual(gm.safe_download_name("کہانی", ".mp4"), "story.mp4")
        self.assertEqual(gm.safe_download_name("", ".mp4"), "story.mp4")


class StoryContent(unittest.TestCase):
    def test_none_and_empty(self):
        self.assertIsNone(clean_story_content(None))
        self.assertIsNone(clean_story_content({}))
        self.assertIsNone(clean_story_content({"unknown": "x"}))

    def test_rejects_non_object(self):
        with self.assertRaises(ValueError):
            clean_story_content(["a"])

    def test_cleaning_and_limits(self):
        out = clean_story_content({
            "curiosity_question": "  Why do\x00 trees   drop leaves?  ",
            "final_answer": "x" * 900,
            "key_facts": ["a", "", 5, "b"] + ["f"] * 20,
            "characters": [{"name": "Ali", "role": "hero"}, {"role": "no name"}, "bad"],
            "scenes": [{"scene_number": 1, "text": "Hello"}, {"scene_number": True, "text": "x"}, {"scene_number": 2}],
            "evil": "dropped",
        })
        self.assertEqual(out["curiosity_question"], "Why do trees drop leaves?")
        self.assertEqual(len(out["final_answer"]), 500)
        self.assertEqual(len(out["key_facts"]), 6)
        self.assertEqual(out["characters"], [{"name": "Ali", "role": "hero"}])
        self.assertEqual(out["scenes"], [{"scene_number": 1, "text": "Hello"}])
        self.assertNotIn("evil", out)


class PdfBuilder(unittest.TestCase):
    def build(self, tmp: Path, keys, title="Test"):
        paths = [write(tmp, f"p{i}.jpg", k) for i, k in enumerate(keys)]
        infos = pdf.inspect_pages(paths)
        return infos, b"".join(pdf.iter_pdf(infos, title))

    def test_inspect_dimensions(self):
        with tempfile.TemporaryDirectory() as t:
            i = pdf.inspect_jpeg(write(Path(t), "a.jpg", "rgb"))
            self.assertEqual((i.width, i.height, i.components), (40, 30, 3))
            i = pdf.inspect_jpeg(write(Path(t), "b.jpg", "gray"))
            self.assertEqual((i.width, i.height, i.components), (20, 20, 1))
            i = pdf.inspect_jpeg(write(Path(t), "c.jpg", "progressive"))
            self.assertEqual((i.width, i.height), (24, 36))

    def test_rejects_bad_files(self):
        with tempfile.TemporaryDirectory() as t:
            png = Path(t) / "x.jpg"
            png.write_bytes(b"\x89PNG\r\n\x1a\n" + b"0" * 50)
            with self.assertRaises(pdf.PdfBuildError):
                pdf.inspect_jpeg(png)
            with self.assertRaises(pdf.PdfBuildError):
                pdf.inspect_jpeg(write(Path(t), "cmyk.jpg", "cmyk"))
            with self.assertRaises(pdf.PdfBuildError):
                pdf.inspect_jpeg(Path(t) / "missing.jpg")
            trunc = Path(t) / "t.jpg"
            trunc.write_bytes(base64.b64decode(JPEGS["rgb"])[:20])
            with self.assertRaises(pdf.PdfBuildError):
                pdf.inspect_jpeg(trunc)
        with self.assertRaises(pdf.PdfBuildError):
            list(pdf.iter_pdf([], "x"))

    def test_structure_and_xref_offsets(self):
        with tempfile.TemporaryDirectory() as t:
            infos, data = self.build(Path(t), ["rgb", "gray", "progressive"])
        self.assertTrue(data.startswith(b"%PDF-1.4"))
        self.assertTrue(data.rstrip().endswith(b"%%EOF"))
        start = int(data.rsplit(b"startxref\n", 1)[1].split(b"\n")[0])
        self.assertEqual(data[start:start + 4], b"xref")
        rows = data[start:].split(b"\n")[2:2 + 1 + 3 + 3 * 3]
        for num, row in enumerate(rows[1:], start=1):
            off = int(row[:10])
            self.assertEqual(data[off:off + len(f"{num} 0 obj".encode())], f"{num} 0 obj".encode())

    def test_poppler_reads_it(self):
        with tempfile.TemporaryDirectory() as t:
            tmp = Path(t)
            infos, data = self.build(tmp, ["rgb", "gray", "progressive"], title="Ali & the Park (1)")
            f = tmp / "out.pdf"
            f.write_bytes(data)
            try:
                info = subprocess.run(["pdfinfo", str(f)], capture_output=True, text=True, timeout=30)
            except FileNotFoundError:
                self.skipTest("poppler (pdfinfo) not installed")
            self.assertEqual(info.returncode, 0, info.stderr)
            self.assertIn("Pages:           3", info.stdout)
            self.assertIn("Ali & the Park (1)", info.stdout)
            sizes = subprocess.run(["pdfinfo", "-f", "1", "-l", "3", str(f)], capture_output=True, text=True).stdout
            self.assertRegex(sizes, r"Page\s+1 size:\s+595 x 446\.25")  # 40x30 picture -> 595 wide
            self.assertRegex(sizes, r"Page\s+3 size:\s+595 x 892\.5")  # 24x36 picture
            r = subprocess.run(["pdftoppm", "-r", "20", "-png", str(f), str(tmp / "pg")], capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertEqual(len(list(tmp.glob("pg-*.png"))), 3)

    def test_unicode_title(self):
        with tempfile.TemporaryDirectory() as t:
            _, data = self.build(Path(t), ["rgb"], title="کہانی")
        self.assertIn(b"<FEFF", data)


if __name__ == "__main__":
    unittest.main()
