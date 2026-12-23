"""Encode and decode one synthetic illustrated scene without contacting a model."""
import base64
import io
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import wave

import numpy as np
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "video-service"))
os.environ["OUTPUT_DIR"] = ""
import server

def b64(stream):
    return base64.b64encode(stream.getvalue()).decode()

panel, track = io.BytesIO(), io.BytesIO()
sky = Image.new("RGB", (640, 360), "#bde7ef")
ImageDraw.Draw(sky).ellipse((240, 100, 400, 260), fill="gold")
sky.save(panel, "PNG")
with wave.open(track, "wb") as wav:
    wav.setparams((1, 2, 22050, 0, "NONE", ""))
    wav.writeframes((6000*np.sin(440*2*np.pi*np.arange(22050)/22050)).astype("<i2").tobytes())
clip = {"audio_b64": b64(track), "text": "Sunlight"}
data = {"title": "A sunny morning", "cover": clip, "recap": clip, "closing": clip,
        "scenes": [{"scene_id": "scene_1", "kind": "story", "title": "Sun",
                    "panels": [{"panel_id": "a", "image_b64": b64(panel)}],
                    "segments": [dict(clip, panel_id="a", speaker="narrator")]}],
        "options": {"width": 640, "height": 360, "fps": 10}}
with TestClient(server.app) as client, TemporaryDirectory() as folder:
    assert client.get("/health").json()["ffmpeg"]
    result = client.post("/render", json=data)
    assert result.status_code == 200, result.content[:250]
    file = Path(folder) / "sample.mp4"
    file.write_bytes(result.content)
    info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-of", "json", str(file)]))
    assert {"h264", "aac"} <= {stream["codec_name"] for stream in info["streams"]}
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", str(file), "-f", "null", "-"], check=True)
    print("H.264 and AAC decoded successfully.")

