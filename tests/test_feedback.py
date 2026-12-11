"""The website and the Google Apps Script must agree on the allowed answers."""

import contextlib
import io
import json
import re
import unittest
from pathlib import Path

import build
import config

SCRIPT = (Path(__file__).parent.parent / "apps-script" / "feedback.gs.txt").read_text(encoding="utf-8")


class FeedbackTests(unittest.TestCase):
    def test_allowed_answers_match(self):
        allowed = json.loads(re.search(r"var ALLOWED = (\{.*?\});\n// end of list", SCRIPT, re.S).group(1))
        expected = {
            "city": [c["name"] for c in config.CITIES.values()],
            "mood": [m["name"] for m in config.MOODS],
            "activity": [a["name"] for a in config.ACTIVITIES],
            **{q["id"]: q["options"] for q in config.FEEDBACK_QUESTIONS},
        }
        self.assertEqual(allowed, expected)

    def test_public_values_are_checked(self):
        with contextlib.redirect_stdout(io.StringIO()):
            self.check_values()

    def check_values(self):
        self.assertEqual(build.public_value("", build.COUNTER_SHAPE, "x"), "")
        self.assertEqual(build.public_value("my-code", build.COUNTER_SHAPE, "x"), "my-code")
        self.assertEqual(build.public_value("evil.com/ 'x'", build.COUNTER_SHAPE, "x"), "")
        good = "https://script.google.com/macros/s/AKfy-cb_123/exec"
        self.assertEqual(build.public_value(good, build.ENDPOINT_SHAPE, "x"), good)
        self.assertEqual(build.public_value(good.replace("/exec", "/dev"), build.ENDPOINT_SHAPE, "x"), "")


if __name__ == "__main__":
    unittest.main()
