"""Turns curated items and movies into one simple "card" shape for the site."""

from datetime import date, datetime

import config
from suggester.validate import event_end
from suggester.weekend import IST

MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
DAYS = "Mon Tue Wed Thu Fri Sat Sun".split()


def nice_date(d):
    return f"{d.day} {MONTHS[d.month - 1]} {d.year}"


def nice_time(dt):
    hour = dt.hour % 12 or 12
    return f"{hour}:{dt.minute:02d} {'am' if dt.hour < 12 else 'pm'}"


def when_text(start_iso, end_iso):
    s = datetime.fromisoformat(start_iso).astimezone(IST)
    day = f"{DAYS[s.weekday()]} {s.day} {MONTHS[s.month - 1]}"
    if not end_iso:   # end time unknown: don't guess, just show the start
        return f"{day}, {nice_time(s)}"
    e = datetime.fromisoformat(end_iso).astimezone(IST)
    if s.date() == e.date():
        return f"{day}, {nice_time(s)} – {nice_time(e)}"
    return f"{day}, {nice_time(s)} – {DAYS[e.weekday()]} {e.day} {MONTHS[e.month - 1]}"


def runtime_text(minutes):
    h, m = divmod(minutes, 60)
    return f"{h}h {m}m" if h and m else (f"{h}h" if h else f"{m}m")


def movie_reason(movie):
    """Fixed template from genre, runtime and IMDb rating. Missing parts are skipped."""
    noun = f"{movie['genres'][0].lower()} film" if movie.get("genres") else "film"
    if movie.get("runtime"):
        text = f"A {runtime_text(movie['runtime'])} {noun}"
    else:
        text = ("An " if noun[0] in "aeiou" else "A ") + noun
    if movie.get("imdb_rating"):
        text += f", rated {movie['imdb_rating']:.1f} on IMDb"
    return text + "."


def curated_card(item):
    cat = item["category"]
    is_event = cat in config.EVENT_CATEGORIES
    city_name = config.CITIES[item["city"]]["name"]
    if is_event:
        when = when_text(item["start"], item["end"])
    elif cat in ("boardgame_cafe", "cafe"):
        when = "Check opening hours on site"
    else:
        when = "This weekend. Check opening hours first"   # many parks have gates and closing times
    place = ", ".join(p for p in [item["venue"], item["area"]] if p)
    return {
        "id": item["id"], "city": item["city"], "category": cat,
        "type_label": config.CATEGORIES[cat], "title": item["title"],
        "when_text": when, "start": item["start"], "end": event_end(item).isoformat() if is_event else None, "is_event": is_event,
        "venue": item["venue"], "where_text": place or city_name,
        "price_text": item["price_text"],
        "link_url": item["link_url"], "link_label": item["link_label"],
        "maps_query": f"{place}, {city_name}" if place else None,
        "mood_tags": item["mood_tags"], "who_tags": item["who_tags"],
        "reason": item["reason"],
        "verified_on": item["verified_on"], "expires_on": item["expires_on"],
        "trust_text": f"Verified on {nice_date(date.fromisoformat(item['verified_on']))}",
    }


def movie_card(movie, fetched_on, today):
    moods = sorted({m for g in movie.get("genres", []) for m in config.GENRE_MOODS.get(g, [])})
    released = movie.get("release_date")
    if released and released > today.isoformat():
        r = date.fromisoformat(released)
        when = f"Releases {DAYS[r.weekday()]} {r.day} {MONTHS[r.month - 1]}"
    else:
        when = "Listed as now playing (check showtimes)"
    bits = [b for b in [movie.get("language"), runtime_text(movie["runtime"]) if movie.get("runtime") else None] if b]
    return {
        "id": f"movie-{movie['tmdb_id']}", "city": "*", "category": "movie",
        "type_label": "Movie" + (f" · {' · '.join(bits)}" if bits else ""),
        "title": movie["title"], "when_text": when,
        "start": None, "end": None, "is_event": False, "venue": None,
        "available_from": released if released and released > today.isoformat() else None,
        "where_text": None,            # filled in by the browser: "Cinemas in <city>"
        "price_text": None,
        "link_url": None, "link_label": None,   # browser uses the city's showtimes link
        "maps_query": None,
        "mood_tags": moods or ["empty_head", "lowkey_lazy"],
        "who_tags": list(config.WHO_TAGS),
        "reason": movie_reason(movie),
        "rating": movie.get("imdb_rating"),
        "poster": movie.get("poster"),
        "verified_on": None, "expires_on": None,
        "trust_text": f"Film info from TMDB, updated {nice_date(date.fromisoformat(fetched_on))}" if fetched_on else "Film info from TMDB",
    }


def intent_categories():
    """Activity id -> categories. Surprise me gets its own list per mood, e.g. surprise_squad."""
    cats = {i["id"]: i["categories"] for i in config.INTENTS}
    for mood in config.MOODS:
        cats[f"surprise_{mood['id']}"] = [c for act in mood["mix"] for c in cats[act]]
    return cats


def related_categories():
    """Activity id -> the next-best categories, used to reach 5 ideas."""
    related = {i["id"]: i["related"] for i in config.INTENTS}
    for mood in config.MOODS:
        related[f"surprise_{mood['id']}"] = related["surprise"]
    return related


def picker_settings():
    """The subset of config the picker needs. Sent to the browser too."""
    return {
        "scoring": config.SCORING,
        "fit": config.MOOD_CATEGORY_FIT,
        "intents": intent_categories(),
        "related": related_categories(),
        "event_max_age_days": config.EVENT_MAX_AGE_DAYS,
    }
