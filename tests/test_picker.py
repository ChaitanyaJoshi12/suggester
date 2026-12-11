import json
import random
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

import config
from suggester.cards import curated_card, movie_card, movie_reason, picker_settings
from suggester.picker import day_window_ms, pick, rng_from_seed, weekend_window_ms
from suggester.weekend import IST, day_window, weekend_window
from tests.helpers import WEDNESDAY, make_item

ROOT = Path(__file__).parent.parent
SETTINGS = picker_settings()
NOW_MS = int(WEDNESDAY.timestamp() * 1000)


def event(id, category="comedy", day=22, **kw):
    return curated_card(make_item(id=id, category=category, venue=kw.pop("venue", f"Venue {id}"),
                                  start=f"2026-11-{day}T20:00:00+05:30",
                                  end=f"2026-11-{day}T22:00:00+05:30", **kw))


def anytime(id, **kw):
    return curated_card(make_item(id=id, category="anytime", start=None, end=None, venue=None, **kw))


def cafe(id, **kw):
    return curated_card(make_item(id=id, category="cafe", start=None, end=None, venue=f"V {id}", **kw))


def film(tmdb_id, genres=("Comedy",), rating=7.0, release="2026-11-14"):
    return movie_card({"tmdb_id": tmdb_id, "title": f"Film {tmdb_id}", "genres": list(genres),
                       "runtime": 120, "imdb_rating": rating, "release_date": release},
                      "2026-11-19", WEDNESDAY.date())


def prefs(**kw):
    p = {"city": "gurugram", "mood": "squad", "intent": "surprise", "who": "any", "day": "any", "seed": 7}
    p.update(kw)
    return p


def ids(result):
    return [p["id"] for p in result["picks"]]


class PickerTests(unittest.TestCase):
    def test_ok_returns_five(self):
        cards = [event(f"e{i}", cat) for i, cat in enumerate(["comedy", "music", "play", "sports", "comedy", "music"])]
        r = pick(cards, prefs(), SETTINGS, NOW_MS)
        self.assertEqual(r["status"], "ok")
        self.assertEqual(len(r["picks"]), 5)
        self.assertTrue(all(p["label"] == "match" for p in r["picks"]))

    def test_other_cities_excluded(self):
        cards = [event("here"), event("there", city="mumbai")]
        self.assertNotIn("there", ids(pick(cards, prefs(), SETTINGS, NOW_MS)))

    def test_intent_filters_category(self):
        cards = [event("c1", "comedy"), event("m1", "music"), event("p1", "play")]
        got = ids(pick(cards, prefs(intent="stage"), SETTINGS, NOW_MS))
        self.assertIn("c1", got)
        self.assertIn("p1", got)
        self.assertEqual([p["label"] for p in pick(cards, prefs(intent="stage"), SETTINGS, NOW_MS)["picks"]
                          if p["id"] == "m1"], ["related"])

    def test_who_filter(self):
        cards = [event("group-only", who_tags=["group"]), event("for-two", who_tags=["two"])]
        r = pick(cards, prefs(who="two"), SETTINGS, NOW_MS)
        self.assertEqual(r["picks"][0], {"id": "for-two", "label": "match"})

    def test_day_filter(self):
        cards = [event("sat", day=21), event("sun", day=22)]
        r = pick(cards, prefs(day="sat"), SETTINGS, NOW_MS)
        self.assertEqual(r["picks"][0]["id"], "sat")
        self.assertNotIn("sun", ids(r))  # Sunday event isn't on Saturday, even as a fallback

    def test_friday_evening_counts_for_any(self):
        fri = curated_card(make_item(id="fri", start="2026-11-20T19:00:00+05:30", end="2026-11-20T21:00:00+05:30"))
        fri_lunch = curated_card(make_item(id="lunch", start="2026-11-20T12:00:00+05:30", end="2026-11-20T14:00:00+05:30"))
        got = ids(pick([fri, fri_lunch], prefs(), SETTINGS, NOW_MS))
        self.assertIn("fri", got)
        self.assertNotIn("lunch", got)

    def test_mood_raises_score(self):
        cards = [event("match", "music", mood_tags=["date_mode"]), event("other", "music", mood_tags=["touch_grass"])]
        for seed in range(20):
            r = pick(cards, prefs(mood="date_mode", seed=seed, intent="music"), SETTINGS, NOW_MS)
            self.assertEqual(r["picks"][0]["id"], "match")

    def test_variety_max_two_per_category_and_one_per_venue(self):
        cards = [event(f"c{i}", "comedy") for i in range(5)] + [event("m1", "music"), event("m2", "music"), event("s1", "sports")]
        cards += [event("same-venue", "play", venue="Venue c0")]
        for seed in range(20):
            r = pick(cards, prefs(seed=seed), SETTINGS, NOW_MS)
            got = ids(r)
            self.assertLessEqual(sum(i.startswith("c") for i in got), 2)
            self.assertFalse("same-venue" in got and "c0" in got)

    def test_films_do_not_take_over_when_reshuffling(self):
        cards = [film(i) for i in range(30)] + [
            event("e1", "comedy", venue="A"), event("e2", "music", venue="B"), event("e3", "play", venue="C"),
            anytime("walk"), anytime("park")]
        films, shown = {c["id"] for c in cards if c["category"] == "movie"}, []
        for seed in range(1, 12):
            r = pick(cards, prefs(intent="surprise", seed=seed, exclude=shown), SETTINGS, NOW_MS)
            shown = [p["id"] for p in r["picks"]]
            self.assertEqual(len(shown), 5)
            self.assertLessEqual(len(films & set(shown)), 1)
            self.assertNotIn(shown[0], films)

    def test_same_venue_allowed_when_results_are_thin(self):
        cards = [event("sat", "music", day=21, venue="Hall"), event("sun", "music", day=22, venue="Hall"), anytime("walk")]
        r = pick(cards, prefs(intent="music"), SETTINGS, NOW_MS)
        self.assertEqual([p["label"] for p in r["picks"]], ["match", "match", "closest"])

    def test_single_category_intent_not_capped(self):
        cards = [film(i) for i in range(1, 7)]
        self.assertEqual(len(pick(cards, prefs(intent="movie"), SETTINGS, NOW_MS)["picks"]), 5)

    def test_always_five_exact_first_then_related_in_order(self):
        cards = [cafe(f"c{i}") for i in range(4)] + [film(i) for i in range(9)] + [anytime("walk")]
        cards += [curated_card(make_item(id=f"b{i}", category="boardgame_cafe", venue=f"B{i}", start=None, end=None)) for i in range(2)]
        for seed in range(20):
            r = pick(cards, prefs(intent="boardgame_cafe", seed=seed), SETTINGS, NOW_MS)
            self.assertEqual(r["status"], "thin")
            self.assertEqual({p["id"][0] for p in r["picks"][:2]}, {"b"})
            self.assertEqual({p["id"][0] for p in r["picks"][2:]}, {"c"})
            self.assertEqual([p["label"] for p in r["picks"]], ["match"] * 2 + ["related"] * 3)

    def test_shuffle_shows_new_ideas_until_they_run_out(self):
        cards = [cafe(f"c{i}") for i in range(7)] + [anytime(f"w{i}") for i in range(3)]
        seen = []
        first = ids(pick(cards, prefs(intent="cafe", seed=1), SETTINGS, NOW_MS))
        second = pick(cards, prefs(intent="cafe", seed=2, exclude=first), SETTINGS, NOW_MS)
        self.assertEqual([p["label"] for p in second["picks"]], ["match"] * 2 + ["related"] * 3)
        seen = first + ids(second)
        self.assertEqual(len(set(seen)), 10)
        third = pick(cards, prefs(intent="cafe", seed=3, exclude=seen), SETTINGS, NOW_MS)
        self.assertEqual([p["label"] for p in third["picks"]], ["match"] * 5)

    def test_every_activity_and_mood_has_related_categories(self):
        self.assertEqual(set(SETTINGS["related"]), set(SETTINGS["intents"]))
        self.assertEqual(len({m["best"] for m in config.MOODS}), len(config.MOODS), "two moods share a best pick")

    def test_thin_results_fall_back_to_other_ideas(self):
        cards = [event("only-one"), anytime("walk"), anytime("picnic")]
        r = pick(cards, prefs(intent="stage"), SETTINGS, NOW_MS)
        self.assertEqual(r["status"], "thin")
        self.assertEqual([p["label"] for p in r["picks"]], ["match", "closest", "closest"])

    def test_no_matches_shows_closest_vibes(self):
        cards = [event("comedy-show", "comedy")]
        r = pick(cards, prefs(intent="sports"), SETTINGS, NOW_MS)
        self.assertEqual(r["status"], "none")
        self.assertEqual(r["picks"], [{"id": "comedy-show", "label": "closest"}])

    def test_nothing_at_all(self):
        r = pick([], prefs(), SETTINGS, NOW_MS)
        self.assertEqual(r, {"status": "none", "picks": []})

    def test_reshuffle_prefers_unseen_items(self):
        cards = [event(f"e{i}", cat) for i, cat in enumerate(["comedy", "music", "play", "sports", "comedy", "music", "play", "sports"])]
        first = pick(cards, prefs(), SETTINGS, NOW_MS)
        second = pick(cards, prefs(seed=99, exclude=ids(first)), SETTINGS, NOW_MS)
        self.assertGreater(len(set(ids(second)) - set(ids(first))), 0)

    def test_same_seed_same_answer(self):
        cards = [event(f"e{i}") for i in range(8)]
        self.assertEqual(pick(cards, prefs(), SETTINGS, NOW_MS), pick(cards, prefs(), SETTINGS, NOW_MS))

    def test_upcoming_movie_only_if_out_by_weekend(self):
        cards = [film(1, release="2026-11-21"), film(2, release="2026-12-25")]
        got = ids(pick(cards, prefs(intent="movie"), SETTINGS, NOW_MS))
        self.assertIn("movie-1", got)
        self.assertNotIn("movie-2", got)

    def test_stale_event_dropped_at_runtime(self):
        late_now = NOW_MS + 4 * 86400 * 1000   # Sunday: verified_on 2026-11-18 still fine
        cards = [event("e1", verified_on="2026-11-05")]
        self.assertEqual(ids(pick(cards, prefs(), SETTINGS, late_now)), [])


class WindowParityTests(unittest.TestCase):
    """The ms-based windows (used by the browser) match the datetime-based ones."""
    def test_windows_agree(self):
        for hours in range(0, 24 * 14, 5):
            now = WEDNESDAY.timestamp() + hours * 3600
            from datetime import datetime
            dt = datetime.fromtimestamp(now, IST)
            ms = int(now * 1000)
            s, e = weekend_window(dt)
            self.assertEqual(weekend_window_ms(ms), (int(s.timestamp() * 1000), int(e.timestamp() * 1000)))
            for day in ["sat", "sun"]:
                s, e = day_window(dt, day)
                self.assertEqual(day_window_ms(ms, day), (int(s.timestamp() * 1000), int(e.timestamp() * 1000)))


class MovieReasonTests(unittest.TestCase):
    def test_card_never_promises_a_film_is_showing(self):
        self.assertIn("check showtimes", film(1)["when_text"])
        self.assertIsNone(film(1)["verified_on"])

    def test_template(self):
        self.assertEqual(movie_reason({"genres": ["Comedy"], "runtime": 125, "imdb_rating": 7.9}),
                         "A 2h 5m comedy film, rated 7.9 on IMDb.")
        self.assertEqual(movie_reason({"genres": ["Action"]}), "An action film.")
        self.assertEqual(movie_reason({}), "A film.")


@unittest.skipUnless(shutil.which("osascript"), "needs macOS osascript to run JavaScript")
class JavaScriptParityTests(unittest.TestCase):
    """Runs static/picker.js and checks it picks exactly what Python picks."""

    def test_js_matches_python(self):
        rnd = random.Random(42)
        cats = ["comedy", "play", "music", "sports", "boardgame_cafe", "cafe"]
        moods = ["touch_grass", "main_character", "lowkey_lazy", "squad", "date_mode", "empty_head"]
        cards = []
        for i in range(40):
            cat = rnd.choice(cats)
            kw = dict(city=rnd.choice(["gurugram", "mumbai"]), mood_tags=rnd.sample(moods, 2),
                      who_tags=rnd.sample(["solo", "two", "group"], rnd.randint(1, 3)),
                      verified_on=rnd.choice(["2026-11-05", "2026-11-12", "2026-11-18"]))
            if cat in ("boardgame_cafe", "cafe"):
                cards.append(curated_card(make_item(id=f"x{i}", category=cat, start=None, end=None, **kw)))
            else:
                cards.append(event(f"x{i}", cat, venue=f"Hall {i % 4}", day=rnd.choice([20, 21, 22, 23]), **kw))
        cards += [anytime(f"a{i}", mood_tags=rnd.sample(moods, 2)) for i in range(4)]
        cards += [film(i, genres=[rnd.choice(["Comedy", "Drama", "Action"])], rating=rnd.choice([6.0, 7.2, 8.0]),
                       release=rnd.choice(["2026-11-14", "2026-11-21", "2026-12-25"])) for i in range(6)]

        cases = []
        for n in range(60):
            p = {"city": rnd.choice(["gurugram", "mumbai", "bengaluru"]), "mood": rnd.choice(moods),
                 "intent": rnd.choice(list(SETTINGS["intents"])), "who": rnd.choice(["any", "solo", "two", "group"]),
                 "day": rnd.choice(["any", "sat", "sun"]), "seed": rnd.randint(1, 2**31),
                 "exclude": [c["id"] for c in rnd.sample(cards, rnd.choice([0, 0, 15, 30]))]}
            now = NOW_MS + rnd.randint(0, 5 * 24) * 3600 * 1000
            cases.append({"prefs": p, "now": now})

        expected = [pick(cards, c["prefs"], SETTINGS, c["now"]) for c in cases]
        rngs = [round(rng_from_seed(s)(), 12) for s in [1, 7, 123456789, 2**32 - 1]]

        script = (ROOT / "static" / "picker.js").read_text()
        script += "\nvar D = " + json.dumps({"cards": cards, "cases": cases, "settings": SETTINGS}) + ";\n"
        script += ("JSON.stringify({picks: D.cases.map(function(c){return Picker.pick(D.cards, c.prefs, D.settings, c.now);}),"
                   " rngs: [1, 7, 123456789, 4294967295].map(function(s){return Math.round(Picker.rngFromSeed(s)()*1e12)/1e12;})});")
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as f:
            f.write(script)
        out = subprocess.run(["osascript", "-l", "JavaScript", f.name], capture_output=True, text=True, timeout=60)
        Path(f.name).unlink()
        self.assertEqual(out.returncode, 0, out.stderr)
        got = json.loads(out.stdout)
        self.assertEqual(got["rngs"], rngs)
        statuses = {e["status"] for e in expected}
        self.assertEqual(statuses, {"ok", "thin", "none"}, "test cases should cover every status")
        for case, py, js in zip(cases, expected, got["picks"]):
            self.assertEqual(js, py, f"mismatch for {case}")


if __name__ == "__main__":
    unittest.main()
