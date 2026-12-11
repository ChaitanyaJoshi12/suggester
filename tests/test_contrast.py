"""Checks colours meet WCAG AA (4.5:1 for normal text)."""

import unittest
from pathlib import Path

import config

INK = "#33283d"      # main text colour (must match static/style.css)
SOFT = "#64566a"     # secondary text
PAPER = "#fff8ef"    # page
CARD = "#fffaf3"     # cards; also the light text on dark buttons


def luminance(hex_colour):
    rgb = [int(hex_colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contrast(a, b):
    hi, lo = sorted([luminance(a), luminance(b)], reverse=True)
    return (hi + 0.05) / (lo + 0.05)


class ContrastTests(unittest.TestCase):
    def test_text_on_backgrounds(self):
        for bg in [PAPER, CARD, "#f1e7da", "#f6ecdf"]:
            self.assertGreaterEqual(contrast(INK, bg), 4.5)
            self.assertGreaterEqual(contrast(SOFT, bg), 4.5)

    def test_office_words_before_and_after_the_burst(self):
        for bg in ["#e0dcd7", "#cfcac6", "#f6cfc0", "#fbe3c4", "#f5c9a4"]:
            with self.subTest(bg=bg):
                self.assertGreaterEqual(contrast(INK, bg), 4.5)
                self.assertGreaterEqual(contrast("#564a5e", bg), 4.5)

    def test_test_colours_match_the_stylesheets(self):
        static = Path(__file__).parent.parent / "static"
        css = (static / "style.css").read_text() + (static / "office.css").read_text()
        for colour in [INK, SOFT, PAPER, CARD, "#564a5e", "#e0dcd7", "#f6cfc0"]:
            self.assertIn(colour, css)

    def test_text_at_the_top_of_every_mood_page(self):
        for mood in config.MOODS:
            with self.subTest(mood=mood["id"]):
                self.assertGreaterEqual(contrast(INK, mood["a"]), 4.5)
                self.assertGreaterEqual(contrast(SOFT, mood["a"]), 4.5)


if __name__ == "__main__":
    unittest.main()
