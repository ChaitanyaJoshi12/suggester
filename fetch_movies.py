"""Fetch films playing / about to release in India -> data/movies.json.

Runs on YOUR laptop only. Reads TMDB_API_KEY and OMDB_API_KEY from .env.
Keys are never printed, logged or written to any output file.

    .venv/bin/python fetch_movies.py
"""

import json
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, timedelta
from pathlib import Path

from suggester.weekend import now_ist, today_ist, weekend_window

ROOT = Path(__file__).parent
MOVIES_FILE = ROOT / "data" / "movies.json"
OMDB_CACHE_FILE = ROOT / "data" / "cache" / "omdb.json"

TMDB_BASE = "https://api.themoviedb.org/3"
TMDB_IMAGE = "https://image.tmdb.org/t/p/w342"
TMDB_PAUSE = 0.3          # seconds between TMDB calls -> ~33 per 10s (limit is 40)
TMDB_LIST_PAGES = 2       # pages of now_playing / upcoming (20 films each)
OMDB_DAILY_BUDGET = 900   # stay well under OMDb's 1,000/day free limit
OMDB_REFRESH_DAYS = 7     # re-check a film's IMDb rating at most once a week

LANGUAGES = {
    "hi": "Hindi", "en": "English", "ta": "Tamil", "te": "Telugu", "ml": "Malayalam",
    "kn": "Kannada", "mr": "Marathi", "bn": "Bengali", "pa": "Punjabi", "gu": "Gujarati",
    "ko": "Korean", "ja": "Japanese", "fr": "French", "es": "Spanish", "zh": "Chinese",
}


class ApiError(Exception):
    """An API call failed. The message never contains the key."""


def read_env(path=ROOT / ".env"):
    values = {}
    if not path.exists():
        return values
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            name, _, value = line.partition("=")
            value = value.strip().strip('"').strip("'")
            if "://" in value:   # pasted OMDb's whole sample link: keep only the key in it
                query = urllib.parse.parse_qs(urllib.parse.urlparse(value).query)
                value = query.get("apikey", [value])[0]
            values[name.strip()] = value
    return values


def secure_context():
    """Python from python.org can lack a list of trusted sites; then use macOS's own list.
    Certificate checking always stays on."""
    context = ssl.create_default_context()
    mac_list = Path("/etc/ssl/cert.pem")
    if not context.cert_store_stats()["x509_ca"] and mac_list.exists():
        context.load_verify_locations(mac_list)
    return context


def http_get_json(url, headers=None):
    req = urllib.request.Request(url, headers={"Accept": "application/json", **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=20, context=secure_context()) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raise ApiError(f"HTTP {e.code}") from None   # `from None` hides the URL (and key)
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
        raise ApiError(type(e).__name__) from None


class Tmdb:
    def __init__(self, key, get_json=http_get_json, pause=TMDB_PAUSE):
        self.key, self.get_json, self.pause = key, get_json, pause
        self.calls = 0

    def get(self, path, **params):
        headers = {}
        if self.key.startswith("eyJ"):          # long "read access token"
            headers["Authorization"] = f"Bearer {self.key}"
        else:                                    # short v3 API key
            params["api_key"] = self.key
        url = f"{TMDB_BASE}{path}?{urllib.parse.urlencode(params)}"
        if self.calls:
            time.sleep(self.pause)
        self.calls += 1
        return self.get_json(url, headers)


class Omdb:
    def __init__(self, key, cache, today, get_json=http_get_json):
        self.key, self.cache, self.today, self.get_json = key, cache, today, get_json
        usage = cache.setdefault("_usage", {})
        if usage.get("date") != today.isoformat():
            usage.update(date=today.isoformat(), count=0)

    def rating(self, imdb_id):
        entry = self.cache.get(imdb_id)
        if entry and date.fromisoformat(entry["fetched_on"]) > self.today - timedelta(days=OMDB_REFRESH_DAYS):
            return entry.get("rating")
        usage = self.cache["_usage"]
        if usage["count"] >= OMDB_DAILY_BUDGET:
            return entry.get("rating") if entry else None
        usage["count"] += 1
        try:
            data = self.get_json("https://www.omdbapi.com/?" + urllib.parse.urlencode({"i": imdb_id, "apikey": self.key}))
        except ApiError:
            return entry.get("rating") if entry else None   # keep the old value
        raw = data.get("imdbRating")
        rating = float(raw) if raw and raw != "N/A" else None
        self.cache[imdb_id] = {"rating": rating, "fetched_on": self.today.isoformat()}
        return rating


def build_movie(details, rating):
    genres = [g["name"] for g in details.get("genres", [])]
    poster = details.get("poster_path")
    movie = {
        "title": details["title"],
        "tmdb_id": details["id"],
        "imdb_id": (details.get("external_ids") or {}).get("imdb_id") or details.get("imdb_id"),
        "poster": f"{TMDB_IMAGE}{poster}" if poster else None,
        "genres": genres,
        "runtime": details.get("runtime") or None,
        "language": LANGUAGES.get(details.get("original_language"), (details.get("original_language") or "").upper() or None),
        "overview": details.get("overview") or None,
        "release_date": details.get("release_date") or None,
        "imdb_rating": rating,
        "tmdb_url": f"https://www.themoviedb.org/movie/{details['id']}",
    }
    return {k: v for k, v in movie.items() if v not in (None, "", [])}   # omit unknowns


def fetch(tmdb, omdb, old_movies, weekend_end):
    """Return (movies, problems). Falls back to old data for any film that fails."""
    old_by_id = {m["tmdb_id"]: m for m in old_movies}
    problems, ids = [], []
    for list_name in ["now_playing", "upcoming"]:
        for page in range(1, TMDB_LIST_PAGES + 1):
            try:
                data = tmdb.get(f"/movie/{list_name}", region="IN", language="en-IN", page=page)
            except ApiError as e:
                problems.append(f"{list_name} page {page}: {e}")
                break
            for m in data.get("results", []):
                released = m.get("release_date") or ""
                if list_name == "upcoming" and (not released or released > weekend_end.isoformat()):
                    continue   # not out by this weekend
                if m["id"] not in ids:
                    ids.append(m["id"])
            if page >= data.get("total_pages", 1):
                break

    if not ids:   # whole list call failed -> keep yesterday's file as it is
        return old_movies, problems + ["no films fetched; kept old movies.json"]

    movies = []
    for tmdb_id in ids:
        try:
            details = tmdb.get(f"/movie/{tmdb_id}", language="en-IN", append_to_response="external_ids")
        except ApiError as e:
            problems.append(f"film {tmdb_id}: {e}")
            if tmdb_id in old_by_id:
                movies.append(old_by_id[tmdb_id])
            continue
        imdb_id = (details.get("external_ids") or {}).get("imdb_id")
        rating = omdb.rating(imdb_id) if imdb_id else None
        if rating is None and tmdb_id in old_by_id:
            rating = old_by_id[tmdb_id].get("imdb_rating")
        movies.append(build_movie(details, rating))
    return movies, problems


def main():
    env = read_env()
    missing = [k for k in ["TMDB_API_KEY", "OMDB_API_KEY"] if not env.get(k)]
    if missing:
        print(f"Missing in .env: {', '.join(missing)}. Copy .env.example to .env and fill them in.")
        return 1

    now = now_ist()
    old = json.loads(MOVIES_FILE.read_text()) if MOVIES_FILE.exists() else {"movies": []}
    cache = json.loads(OMDB_CACHE_FILE.read_text()) if OMDB_CACHE_FILE.exists() else {}

    tmdb = Tmdb(env["TMDB_API_KEY"])
    omdb = Omdb(env["OMDB_API_KEY"], cache, today_ist(now))
    movies, problems = fetch(tmdb, omdb, old["movies"], weekend_window(now)[1].date())

    out = {
        "fetched_on": today_ist(now).isoformat() if movies is not old["movies"] else old.get("fetched_on"),
        "source": "TMDB (films) + OMDb (IMDb ratings)",
        "movies": movies,
    }
    MOVIES_FILE.parent.mkdir(parents=True, exist_ok=True)
    OMDB_CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    MOVIES_FILE.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    OMDB_CACHE_FILE.write_text(json.dumps(cache, indent=2, sort_keys=True) + "\n", encoding="utf-8")

    print(f"Saved {len(movies)} films. TMDB calls: {tmdb.calls}. OMDb calls today: {cache['_usage']['count']}.")
    for p in problems:
        print("  warning:", p)
    return 0


if __name__ == "__main__":
    sys.exit(main())
