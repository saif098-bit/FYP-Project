import unittest
from types import SimpleNamespace

import server


class CameraMotionTests(unittest.TestCase):
    def test_zoom_in_and_out_share_a_noticeable_reversible_range(self):
        panel = SimpleNamespace(bw=1.0, bh=1.0)
        zoom_in = server.preset_cams("zoom_in", panel)
        zoom_out = server.preset_cams("zoom_out", panel)

        self.assertGreater(zoom_in[1][2], 1.15)
        self.assertEqual(zoom_in[0], zoom_out[1])
        self.assertEqual(zoom_in[1], zoom_out[0])

    def test_pan_presets_move_in_the_named_direction_without_exposing_edges(self):
        for bw, bh in ((1.0, 1.0), (1.0, 0.5), (0.7, 1.0)):
            panel = SimpleNamespace(bw=bw, bh=bh)
            left = server.preset_cams("pan_left", panel)
            right = server.preset_cams("pan_right", panel)
            up = server.preset_cams("pan_up", panel)
            down = server.preset_cams("pan_down", panel)

            self.assertLess(left[1][0], left[0][0])
            self.assertGreater(right[1][0], right[0][0])
            self.assertLess(up[1][1], up[0][1])
            self.assertGreater(down[1][1], down[0][1])
            for start, end in (left, right, up, down):
                for camera in (start, end):
                    x0, y0, x1, y1 = server.rect_of(camera, bw, bh)
                    self.assertGreaterEqual(x0, 0)
                    self.assertGreaterEqual(y0, 0)
                    self.assertLessEqual(x1, 1)
                    self.assertLessEqual(y1, 1)


if __name__ == "__main__":
    unittest.main()
