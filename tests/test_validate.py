import json
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path

import config
from suggester.cards import curated_card
from suggester.validate import ValidationError, is_visible, load_curated, validate_item
from suggester.weekend import IST, day_window, now_ist, today_ist, weekend_window
from tests.helpers import WEDNESDAY, make_item

TODAY = WEDNESDAY.date()


class ValidateItemTests(unittest.TestCase):
    def assertValid(self, item):
        self.assertEqual(validate_item(item, today=TODAY), [])

    def assertProblem(self, item, text):
        problems = validate_item(item, today=TODAY)
        self.assertTrue(any(text in p for p in problems), f"expected {text!r} in {problems}")

    def test_good_item_passes(self):
        self.assertValid(make_item())

    def test_missing_field_fails(self):
        item = make_item()
        del item["price_text"]
        self.assertProblem(item, "missing fields: price_text")

    def test_typo_field_fails(self):
        self.assertProblem(make_item(titel="x"), "unknown fields")

    def test_empty_title_fails(self):
        self.assertProblem(make_item(title=""), "title must not be empty")

    def test_bad_url_fails(self):
        for url in ["http://example.com", "example.com", "https://", "https://exa mple.com"]:
            self.assertProblem(make_item(link_url=url), "link_url")

    def test_bad_dates_fail(self):
        self.assertProblem(make_item(start="22/11/2026 8pm"), "start is not a valid date-time")
        self.assertProblem(make_item(start="2026-11-22T20:00:00"), "timezone")
        self.assertProblem(make_item(end="2026-11-22T19:00:00+05:30"), "end must be after start")
        self.assertProblem(make_item(verified_on="18-11-2026"), "verified_on is not a valid date")
        self.assertProblem(make_item(verified_on="2026-12-01"), "in the future")
        self.assertProblem(make_item(expires_on="2026-02-30"), "expires_on is not a valid date")

    def test_events_need_times_and_venue(self):
        self.assertProblem(make_item(start=None), "events need a start")
        self.assertProblem(make_item(venue=None), "events need a venue")

    def test_event_end_may_be_unknown(self):
        item = make_item(end=None)
        self.assertValid(item)
        card = curated_card(item)
        self.assertEqual(card["when_text"], "Sun 22 Nov, 8:00 pm")   # no made-up end shown
        during = datetime(2026, 11, 22, 22, 30, tzinfo=IST)
        after = datetime(2026, 11, 22, 23, 30, tzinfo=IST)
        self.assertTrue(is_visible(item, during))
        self.assertFalse(is_visible(item, after))

    def test_anytime_idea_can_skip_times(self):
        self.assertValid(make_item(category="anytime", start=None, end=None))

    def test_unknown_tags_fail(self):
        self.assertProblem(make_item(mood_tags=["vibes"]), "mood_tags has unknown tags")
        self.assertProblem(make_item(who_tags=["everyone"]), "who_tags has unknown tags")

    def test_verified_needs_date(self):
        self.assertProblem(make_item(verified_on=None), "verified items need verified_on")
        self.assertValid(make_item(verified=False, verified_on=None))

    def test_movies_not_allowed_in_curated(self):
        self.assertProblem(make_item(category="movie"), "category must be one of")


class LoadCuratedTests(unittest.TestCase):
    def write(self, folder, items_by_city):
        for city in config.CITIES:
            items = items_by_city.get(city, [])
            Path(folder, f"{city}.json").write_text(json.dumps({"city": city, "items": items}))

    def test_bad_file_fails_the_build(self):
        with tempfile.TemporaryDirectory() as d:
            self.write(d, {"gurugram": [make_item(link_url="nope")]})
            with self.assertRaises(ValidationError):
                load_curated(d, TODAY)

    def test_duplicate_ids_fail(self):
        with tempfile.TemporaryDirectory() as d:
            self.write(d, {"gurugram": [make_item(), make_item()]})
            with self.assertRaisesRegex(ValidationError, "duplicate id"):
                load_curated(d, TODAY)

    def test_wrong_city_in_file_fails(self):
        with tempfile.TemporaryDirectory() as d:
            self.write(d, {"mumbai": [make_item()]})  # item says gurugram
            with self.assertRaisesRegex(ValidationError, "doesn't match file"):
                load_curated(d, TODAY)

    def test_real_data_files_are_valid(self):
        folder = Path(__file__).parent.parent / "data" / "curated"
        # Real data needs the real date; the fixed TODAY is only for fake items.
        load_curated(folder, today_ist(now_ist()))  # raises if anything is wrong


class VisibilityTests(unittest.TestCase):
    def test_unverified_hidden(self):
        self.assertFalse(is_visible(make_item(verified=False, verified_on=None), WEDNESDAY))

    def test_verified_recent_event_shown(self):
        self.assertTrue(is_visible(make_item(), WEDNESDAY))

    def test_expired_hidden(self):
        self.assertFalse(is_visible(make_item(expires_on="2026-11-18"), WEDNESDAY))
        self.assertTrue(is_visible(make_item(expires_on="2026-11-19"), WEDNESDAY))

    def test_event_already_over_hidden(self):
        sunday_night = datetime(2026, 11, 23, 23, 0, tzinfo=IST)
        self.assertFalse(is_visible(make_item(), sunday_night))

    def test_stale_event_hidden_after_10_days(self):
        self.assertTrue(is_visible(make_item(verified_on="2026-11-09"), WEDNESDAY))   # 10 days
        self.assertFalse(is_visible(make_item(verified_on="2026-11-08"), WEDNESDAY))  # 11 days

    def test_old_verification_ok_for_anytime_ideas(self):
        item = make_item(category="anytime", start=None, end=None, verified_on="2026-01-01")
        self.assertTrue(is_visible(item, WEDNESDAY))


class WeekendTests(unittest.TestCase):
    def test_weekday_points_to_coming_weekend(self):
        start, end = weekend_window(WEDNESDAY)
        self.assertEqual(start, datetime(2026, 11, 20, 18, 0, tzinfo=IST))
        self.assertEqual(end, datetime(2026, 11, 22, 23, 59, 59, tzinfo=IST))

    def test_saturday_is_still_this_weekend(self):
        saturday = datetime(2026, 11, 21, 10, 0, tzinfo=IST)
        self.assertEqual(weekend_window(saturday)[0].date().isoformat(), "2026-11-20")

    def test_monday_moves_to_next_weekend(self):
        monday = datetime(2026, 11, 23, 9, 0, tzinfo=IST)
        self.assertEqual(weekend_window(monday)[0].date().isoformat(), "2026-11-27")

    def test_works_from_utc_time(self):
        # 20:00 UTC Sunday is already Monday 01:30 in India -> next weekend.
        utc_sunday_night = datetime(2026, 11, 22, 20, 0, tzinfo=IST.utc)
        self.assertEqual(weekend_window(utc_sunday_night)[0].date().isoformat(), "2026-11-27")

    def test_day_windows(self):
        sat = day_window(WEDNESDAY, "sat")
        self.assertEqual(sat[0], datetime(2026, 11, 21, 0, 0, tzinfo=IST))
        sun = day_window(WEDNESDAY, "sun")
        self.assertEqual(sun[1] - sun[0], timedelta(hours=23, minutes=59, seconds=59))


if __name__ == "__main__":
    unittest.main()
