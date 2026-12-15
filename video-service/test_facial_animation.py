import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np
from PIL import Image, ImageChops

import facial_animation as animation
from face_rig import detect_features, mouth_contour, prepare_rig, speaker_head


def panel(image=None):
    image = image or Image.new("RGB", (400, 400), "#f4dabd")
    return SimpleNamespace(img=image, w=image.width, h=image.height, is_page=False, id="panel_1",
                           d_speaker="fox", d_text="Maybe pick grapes.", chars=["fox"],
                           heads=[{"id": "fox", "sp": True, "fx": .48, "fy": .40, "fr": .24}])


class FacialAnimationTests(unittest.TestCase):
    def test_exact_speaker_required(self):
        p = panel()
        self.assertIsNotNone(speaker_head(p, "fox"))
        self.assertIsNone(speaker_head(p, "bunny"))
        p.heads[0]["sp"] = False
        self.assertIsNone(speaker_head(p, "fox"))
        p.heads[0]["sp"] = True
        p.heads.append({"id": "bunny", "fx": .55, "fy": .40, "fr": .20})
        self.assertIsNone(speaker_head(p, "fox"))

    def test_facial_patches_require_valid_bounds(self):
        p = panel()
        self.assertIsNone(detect_features(p.img, speaker_head(p, "fox")))
        with self.assertRaises(ValueError):
            prepare_rig(p.img, {"mouth": (1, 40, 30, 65)}, "approved")
        with self.assertRaises(ValueError):
            prepare_rig(p.img, {"mouth": (110, 145, 170, 174), "eyes": [(115, 148, 147, 176)]}, "approved")

    def test_mouth_contour_must_cross_midface_and_enclose_the_whole_smile(self):
        luma = np.full((128, 128), 230)
        luma[80:83, 70:74] = 0
        self.assertIsNone(mouth_contour(luma, (70, 80, 74, 83), 64, 40))
        luma[81:83, 52:72] = 0
        self.assertEqual(mouth_contour(luma, (70, 80, 74, 83), 64, 40), (52, 80, 74, 83))

    def test_cue_timing_neutral_and_closed(self):
        c = animation.parse_cues('{"mouthCues":[{"start":0.08,"end":0.21,"value":"A"},'
                                 '{"start":0.21,"end":0.65,"value":"D"}]}', 1)
        self.assertEqual([c.shape(t) for t in (-.1, 0, .08, .209, .21, .75)], ["X", "X", "A", "A", "D", "X"])
        for invalid in ('{}', '{"mouthCues":[{"start":0,"end":20,"value":"A"}]}',
                        '{"mouthCues":[{"start":0,"end":0.2,"value":"q"}]}',
                        '{"mouthCues":[{"start":0.1,"end":0.2,"value":"A"},{"start":0.0,"end":0.1,"value":"B"}]}'):
            with self.assertRaises(ValueError):
                animation.parse_cues(invalid, 1)
        p = panel()
        rig = prepare_rig(p.img, {"mouth": (110, 145, 170, 174)}, "approved")
        anim = animation.Animation(rig, c, .5, None)
        for ts, shape in ((.45, "X"), (.59, "A"), (.75, "D"), (1.3, "X")):
            self.assertIs(next(anim.patches(ts))[1], rig.mouth.frames[shape])

    def test_exact_panel_and_matching_dialogue_required(self):
        p = panel()
        segment = {"speaker": "fox", "text": "Maybe pick grapes.", "panel_id": "panel_1", "dur": 1}
        beat = {"kind": "dialogue", "panel": p, "_animation_segment": segment}
        self.assertIs(animation.speaking_segment(beat), segment)
        segment["panel_id"] = "panel_2"
        self.assertIsNone(animation.speaking_segment(beat))
        segment.update(panel_id="panel_1", text="Maybe pick apples.")
        self.assertIsNone(animation.speaking_segment(beat))

    def test_camera_projection_changes_only_mask_and_source_restores(self):
        p = panel()
        rig = prepare_rig(p.img, {"mouth": (110, 145, 170, 174), "eyes": [(100, 88, 124, 123), (153, 88, 172, 124)]}, "approved")
        anim = animation.Animation(rig, animation.Cues((0,), (1,), ("D",)), .1, .3)
        source = p.img.copy()
        chunks = anim.patches(.3)
        mask = Image.new("L", source.size)
        for region, _ in chunks:
            mask.paste(region.mask, region.xy)
        for camera in ((0, 0, 400, 400), (31, 55, 322, 355)):
            size = (276, 244)
            original = source.resize(size, Image.Resampling.BILINEAR, box=camera)
            rendered = animation.animated_window(p.img, size, camera, anim, .3)
            diff = ImageChops.difference(original, rendered)
            self.assertIsNotNone(diff.getbbox())
            projected = mask.point(lambda p: 255 if p else 0).resize(size, Image.Resampling.BILINEAR, box=camera)
            outside = np.asarray(projected) == 0
            self.assertEqual(np.count_nonzero(np.asarray(diff)[outside]), 0)
            self.assertIsNone(ImageChops.difference(source, p.img).getbbox())
        with self.assertRaises(ValueError):
            animation.animated_window(p.img, (10, 10), (0, 0, 1000, 1000), anim, .3)
        self.assertIsNone(ImageChops.difference(source, p.img).getbbox())

    def test_subprocess_timeout_cleans_temporary_audio(self):
        with tempfile.TemporaryDirectory() as parent:
            with patch.object(animation.subprocess, "run", side_effect=animation.subprocess.TimeoutExpired("rhubarb", .2)):
                with self.assertRaises(animation.subprocess.TimeoutExpired):
                    animation.analyze_audio("rhubarb", np.zeros(400), 44100, "Hi", .2, parent)
            self.assertEqual(list(Path(parent).iterdir()), [])
        with patch.object(animation, "rhubarb_binary", return_value=None):
            self.assertEqual(animation.prepare_animations([{}], 44100, None)["beats"], 0)

    def test_batch_slices_use_each_clips_exact_sample_offset(self):
        a = {"x": np.zeros(10), "text": "First."}
        b = {"x": np.zeros(10), "text": "Second."}
        cues = animation.Cues((.02, .25, .43), (.08, .40, .48), ("A", "X", "D"))
        with patch.object(animation, "analyze_audio", return_value=cues) as analyze:
            result = animation.analyze_batch("rhubarb", {"a": a, "b": b}, 100, 1, None)
        self.assertEqual(len(analyze.call_args.args[1]), 50)
        self.assertEqual(result["a"].shape(.03), "A")
        self.assertEqual(result["b"].shape(.06), "D")
        self.assertEqual(result["b"].shape(.01), "X")

    def test_renderer_without_animation_uses_same_static_path(self):
        import server

        p = panel()
        p.win, p.bw, p.bh = (0, 0, 400, 400), 1.0, 1.0
        p.is_page = True
        beat = {"panel": p, "t0": 0, "dur": 1, "cam0": (.5, .5, 1.0), "cam1": (.5, .5, 1.0), "move": 1,
                "mask": None}
        original = server.render_beat(beat, .3, 0, {"width": 400, "height": 400})
        self.assertIsNone(ImageChops.difference(p.img, original).getbbox())
        with patch.object(server, "animated_window", side_effect=ValueError("fixture")):
            beat["animation"] = True
            fallback = server.render_beat(beat, .3, 0, {"width": 400, "height": 400})
            self.assertIsNone(ImageChops.difference(p.img, fallback).getbbox())


if __name__ == "__main__":
    unittest.main()
