"""Tests fetch_movies with fake API replies, so no keys or internet needed."""

import tempfile
import unittest
from datetime import date
from pathlib import Path

from fetch_movies import ApiError, Omdb, Tmdb, fetch, read_env

SECRET = "abc123SECRET"


def details(tmdb_id, title="Film", imdb="tt0000001"):
    return {"id": tmdb_id, "title": title, "genres": [{"name": "Comedy"}], "runtime": 125,
            "original_language": "hi", "overview": "", "poster_path": "/p.jpg",
            "release_date": "2026-11-14", "external_ids": {"imdb_id": imdb}}


class FakeApi:
    def __init__(self, fail=()):
        self.fail, self.urls = fail, []

    def __call__(self, url, headers=None):
        self.urls.append(url)
        if any(f in url for f in self.fail):
            raise ApiError("HTTP 500")
        if "omdbapi" in url:
            return {"imdbRating": "7.9"}
        if "/movie/now_playing" in url:
            return {"results": [{"id": 1, "release_date": "2026-11-14"}], "total_pages": 1}
        if "/movie/upcoming" in url:
            return {"results": [{"id": 2, "release_date": "2026-11-21"},     # this Friday: keep
                                {"id": 3, "release_date": "2026-12-25"}],    # too late: skip
                    "total_pages": 1}
        tmdb_id = int(url.split("/movie/")[1].split("?")[0])
        return details(tmdb_id, f"Film {tmdb_id}", f"tt{tmdb_id:07d}")


SUNDAY = date(2026, 11, 22)
TODAY = date(2026, 11, 19)


class FetchTests(unittest.TestCase):
    def run_fetch(self, api, old=(), cache=None):
        cache = {} if cache is None else cache
        return fetch(Tmdb(SECRET, api, pause=0), Omdb(SECRET, cache, TODAY, api), list(old), SUNDAY)

    def test_fetches_now_playing_and_this_weekends_releases(self):
        movies, problems = self.run_fetch(FakeApi())
        self.assertEqual([m["tmdb_id"] for m in movies], [1, 2])
        self.assertEqual(problems, [])
        m = movies[0]
        self.assertEqual(m["imdb_rating"], 7.9)
        self.assertEqual(m["language"], "Hindi")
        self.assertEqual(m["genres"], ["Comedy"])
        self.assertNotIn("overview", m)   # empty -> omitted, never invented

    def test_failed_film_keeps_old_values(self):
        old = [{"tmdb_id": 2, "title": "Old copy", "imdb_rating": 6.5}]
        movies, problems = self.run_fetch(FakeApi(fail=["/movie/2?"]), old)
        self.assertIn({"tmdb_id": 2, "title": "Old copy", "imdb_rating": 6.5}, movies)
        self.assertTrue(problems)

    def test_list_failure_keeps_whole_old_file(self):
        old = [{"tmdb_id": 9, "title": "Kept"}]
        movies, _ = self.run_fetch(FakeApi(fail=["now_playing", "upcoming"]), old)
        self.assertEqual(movies, old)

    def test_omdb_failure_keeps_old_rating(self):
        old = [{"tmdb_id": 1, "title": "x", "imdb_rating": 8.1}]
        movies, _ = self.run_fetch(FakeApi(fail=["omdbapi"]), old)
        self.assertEqual(movies[0]["imdb_rating"], 8.1)

    def test_omdb_cache_avoids_repeat_calls(self):
        cache = {"tt0000001": {"rating": 7.0, "fetched_on": "2026-11-18"}}
        api = FakeApi()
        movies, _ = self.run_fetch(api, cache=cache)
        self.assertEqual(movies[0]["imdb_rating"], 7.0)
        self.assertEqual(sum("i=tt0000001" in u for u in api.urls), 0)

    def test_omdb_daily_budget_respected(self):
        cache = {"_usage": {"date": TODAY.isoformat(), "count": 900}}
        api = FakeApi()
        self.run_fetch(api, cache=cache)
        self.assertFalse(any("omdbapi" in u for u in api.urls))

    def test_errors_never_contain_the_key(self):
        _, problems = self.run_fetch(FakeApi(fail=["/movie/1?", "/movie/2?"]))
        self.assertTrue(problems)
        self.assertFalse(any(SECRET in p for p in problems))


class EnvTests(unittest.TestCase):
    def test_key_is_taken_out_of_a_pasted_link(self):
        with tempfile.TemporaryDirectory() as d:
            env = Path(d, ".env")
            env.write_text("# note\nTMDB_API_KEY= abc123\n"
                           "OMDB_API_KEY= http://www.omdbapi.com/?i=tt1&apikey=fake1234\n")
            self.assertEqual(read_env(env), {"TMDB_API_KEY": "abc123", "OMDB_API_KEY": "fake1234"})


if __name__ == "__main__":
    unittest.main()
