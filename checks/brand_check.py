"""Check the shared logo assets and compose every email with a mocked delivery."""
import base64
from datetime import datetime, timezone
from pathlib import Path
import os
import struct
import xml.etree.ElementTree as ET
from unittest.mock import PropertyMock, patch

from app.config import Settings
from app import emailer

root = Path(__file__).resolve().parents[1]
public = root / "frontend/public"
for name in ("lernova-wordmark-v3.svg", "lernova-wordmark-reversed-v3.svg", "favicon.svg"):
    logo = ET.fromstring((public / name).read_bytes())
    assert logo.tag.endswith("svg") and logo.attrib.get("viewBox")
    assert not any(node.tag.endswith(("script", "image", "text")) for node in logo.iter())

png = (root / "backend/app/lernova-email.png").read_bytes()
assert png == (public / "lernova-social.png").read_bytes()
assert png == (root / "frontend/src/assets/logo-horizontal.png").read_bytes()
assert struct.unpack(">II", png[16:24]) == (2400, 655)

with patch.object(emailer, "_deliver_message") as deliver, patch.object(
    Settings, "smtp_configured", new_callable=PropertyMock, return_value=True
):
    for purpose in ("register", "reset", "admin_login"):
        emailer.send_otp_email("reader@example.invalid", "Test Reader", "000000", purpose)
    emailer.send_admin_account_change_email(
        "reader@example.invalid", "Test Reader", ["Display name updated."], datetime.now(timezone.utc)
    )
assert deliver.call_count == 4
for index, call in enumerate(deliver.call_args_list):
    message = call.args[0]
    html = message.get_body(preferencelist=("html",)).get_content()
    embedded = [part for part in message.walk() if part.get_content_type() == "image/png"]
    assert len(embedded) == 1 and embedded[0].get_payload(decode=True) == png
    assert 'width="220" height="60"' in html and "cid:lernova-logo" in html
    folder = os.environ.get("LERNOVA_EMAIL_PREVIEW_DIR")
    if folder:
        target = Path(folder)
        target.mkdir(parents=True, exist_ok=True)
        inline = "data:image/png;base64," + base64.b64encode(png).decode()
        (target / f"email-{index}.html").write_text(html.replace("cid:lernova-logo", inline), encoding="utf8")
print("Light/dark artwork and all four email types passed with mocked delivery.")
