"""Checks colours meet WCAG AA (4.5:1 for normal text)."""

import unittest
from pathlib import Path

import config

INK = "#2b1233"      # main text colour (must match static/style.css)
MUTED = "#65506b"    # secondary text
PAPER = "#fff6ee"    # warm off-white background
CARD = "#ffffff"
DUSK = ["#b79af0", "#ff9fb8", "#ffbd8a"]   # welcome screen sky


def luminance(hex_colour):
    rgb = [int(hex_colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contrast(a, b):
    hi, lo = sorted([luminance(a), luminance(b)], reverse=True)
    return (hi + 0.05) / (lo + 0.05)


class ContrastTests(unittest.TestCase):
    def test_text_on_backgrounds(self):
        for bg in [PAPER, CARD]:
            self.assertGreaterEqual(contrast(INK, bg), 4.5)
            self.assertGreaterEqual(contrast(MUTED, bg), 4.5)

    def test_ink_on_welcome_sky(self):
        for bg in DUSK:
            self.assertGreaterEqual(contrast(INK, bg), 4.5)

    def test_ink_on_the_desk(self):
        for bg in ["#e4dfd6", "#c2bbb0", "#b3a596", "#f59a68", "#d5ccab", "#cdbfb9", "#ffe14d", "#ff8fb3"]:
            with self.subTest(bg=bg):
                self.assertGreaterEqual(contrast(INK, bg), 4.5)

    def test_test_colours_match_the_stylesheet(self):
        css = (Path(__file__).parent.parent / "static" / "style.css").read_text()
        for colour in [INK, MUTED, PAPER, *DUSK]:
            self.assertIn(colour, css)

    def test_ink_on_every_mood_accent(self):
        for mood in config.MOODS:
            with self.subTest(mood=mood["id"]):
                self.assertGreaterEqual(contrast(INK, mood["accent"]), 4.5)
                self.assertGreaterEqual(contrast(INK, mood["accent2"]), 4.5)


if __name__ == "__main__":
    unittest.main()
