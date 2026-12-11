"""Chooses 3-5 suggestions. Plain rules, no AI.

The browser runs the same rules (static/app.js -> Picker). tests/test_picker.py
checks both give identical answers, so if you change one, change the other.

Steps:
  1. keep cards for this city that are still showable right now
  2. keep cards that happen on the chosen day and match category + who's coming
  3. score: mood tag, who tag, how well the category fits the mood, good rating,
     plus a small random "jitter" so Reshuffle gives a different mix
  4. pick top scores with variety (max 2 per category, 1 per venue unless results are thin);
     in a mix, at most 1 film, shown after the other ideas
  5. too few? add anytime ideas, then "closest vibes" from other categories
"""

from datetime import datetime, timedelta, timezone

IST_OFFSET_MS = int(5.5 * 3600 * 1000)
DAY_MS = 86400 * 1000
M32 = 0xFFFFFFFF


# ---- seeded random numbers (same sequence as the JS version) ----
def _imul(a, b):
    return (a * b) & M32


def rng_from_seed(seed):
    """mulberry32: tiny, repeatable random generator."""
    state = seed & M32

    def next_float():
        nonlocal state
        state = (state + 0x6D2B79F5) & M32
        t = _imul(state ^ (state >> 15), 1 | state)
        t = ((t + _imul(t ^ (t >> 7), 61 | t)) & M32) ^ t
        return ((t ^ (t >> 14)) & M32) / 4294967296

    return next_float


# ---- time helpers, all in epoch milliseconds so Python and JS agree ----
def ist_date_str(ms):
    d = datetime.fromtimestamp((ms + IST_OFFSET_MS) / 1000, tz=timezone.utc)
    return d.strftime("%Y-%m-%d")


def iso_to_ms(value):
    return int(datetime.fromisoformat(value).timestamp() * 1000)


def date_to_ms(value):
    """Midnight IST at the start of a YYYY-MM-DD date."""
    y, m, d = (int(x) for x in value.split("-"))
    return int(datetime(y, m, d, tzinfo=timezone.utc).timestamp() * 1000) - IST_OFFSET_MS


def weekend_window_ms(now_ms):
    local_midnight = ((now_ms + IST_OFFSET_MS) // DAY_MS) * DAY_MS - IST_OFFSET_MS
    weekday = (((now_ms + IST_OFFSET_MS) // DAY_MS) + 3) % 7   # 1970-01-01 was a Thursday; Mon=0
    days_to_friday = (4 - weekday) if weekday <= 4 else -(weekday - 4)
    friday = local_midnight + days_to_friday * DAY_MS
    return friday + 18 * 3600 * 1000, friday + 3 * DAY_MS - 1000


def day_window_ms(now_ms, day):
    start, end = weekend_window_ms(now_ms)
    if day == "any":
        return start, end
    sat = start - 18 * 3600 * 1000 + DAY_MS
    day_start = sat if day == "sat" else sat + DAY_MS
    return day_start, day_start + DAY_MS - 1000


# ---- the rules ----
def visible_now(card, now_ms, max_age_days):
    today = ist_date_str(now_ms)
    if card.get("expires_on") and card["expires_on"] < today:
        return False
    if card.get("is_event"):
        if iso_to_ms(card["end"]) < now_ms:
            return False
        if date_to_ms(card["verified_on"]) < date_to_ms(today) - max_age_days * DAY_MS:
            return False
    return True


def available(card, window, now_ms):
    w_start, w_end = window
    if card.get("start") and card.get("end"):
        s, e = iso_to_ms(card["start"]), iso_to_ms(card["end"])
        return s <= w_end and w_start <= e and e >= now_ms
    if card.get("available_from"):
        return date_to_ms(card["available_from"]) <= w_end
    return True


def score(card, prefs, settings, rng):
    w = settings["scoring"]
    s = 0.0
    if prefs["mood"] in card["mood_tags"]:
        s += w["mood_tag"]
    if prefs["who"] != "any" and prefs["who"] in card["who_tags"]:
        s += w["who_tag"]
    s += w["fit"] * settings["fit"].get(prefs["mood"], {}).get(card["category"], 0)
    if (card.get("rating") or 0) >= 7.5:
        s += w["good_rating"]
    s += w["jitter"] * rng()
    if card["id"] in prefs.get("exclude", []):
        s -= 100   # already shown: prefer something new, but allow if nothing else
    return s


def ranked(cards, prefs, settings, rng):
    scored = [(score(c, prefs, settings, rng), c) for c in cards]
    scored.sort(key=lambda sc: (-sc[0], sc[1]["id"]))
    return [c for _, c in scored]


def pick(cards, prefs, settings, now_ms):
    """prefs: city, mood, intent, who ('any'|'solo'|'two'|'group'), day ('any'|'sat'|'sun'),
    seed (int), exclude (ids already shown). Returns {status, picks:[{id, label}]}."""
    w = settings["scoring"]
    rng = rng_from_seed(prefs.get("seed", 1))
    categories = settings["intents"][prefs["intent"]]
    window = day_window_ms(now_ms, prefs["day"])

    pool = [c for c in cards
            if c["city"] in (prefs["city"], "*")
            and visible_now(c, now_ms, settings["event_max_age_days"])
            and available(c, window, now_ms)]
    strict = [c for c in pool
              if c["category"] in categories
              and (prefs["who"] == "any" or prefs["who"] in c["who_tags"])]

    picks, used_ids, used_venues, per_cat = [], set(), set(), {}

    def add(card, label, cap_categories, one_per_venue=True):
        if card["id"] in used_ids:
            return False
        if one_per_venue and card.get("venue") and card["venue"] in used_venues:
            return False
        cap = w["max_movies_in_mix"] if card["category"] == "movie" else w["max_per_category"]
        if cap_categories and per_cat.get(card["category"], 0) >= cap:
            return False
        picks.append({"id": card["id"], "label": label})
        used_ids.add(card["id"])
        if card.get("venue"):
            used_venues.add(card["venue"])
        per_cat[card["category"]] = per_cat.get(card["category"], 0) + 1
        return True

    best = ranked(strict, prefs, settings, rng)
    for c in best:
        if len(picks) >= w["max_results"]:
            break
        add(c, "match", cap_categories=len(categories) > 1)
    for c in best:   # still thin: a second event at the same venue beats a filler
        if len(picks) >= w["min_results"]:
            break
        add(c, "match", cap_categories=len(categories) > 1, one_per_venue=False)
    matches = len(picks)
    if len(categories) > 1:
        films = {c["id"] for c in best if c["category"] == "movie"}
        picks.sort(key=lambda p: p["id"] in films)   # keeps the order, films last

    if matches < w["min_results"]:
        anytime = [c for c in pool if c["category"] == "anytime"]
        for c in ranked(anytime, prefs, settings, rng):
            if len(picks) >= w["min_results"]:
                break
            add(c, "anytime", cap_categories=False)
    if len(picks) < w["min_results"]:
        others = [c for c in pool if c["category"] != "anytime"]
        for c in ranked(others, prefs, settings, rng):
            if len(picks) >= w["min_results"]:
                break
            add(c, "closest", cap_categories=True)

    status = "ok" if matches >= w["min_results"] else ("thin" if matches else "none")
    return {"status": status, "picks": picks}
