"""Checks curated data files and decides which items the site may show.

Run directly to check all files:  .venv/bin/python -m suggester.validate
"""

import json
import re
import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.parse import urlparse

import config
from suggester.weekend import today_ist

FIELDS = [
    "id", "city", "category", "title", "venue", "area", "start", "end",
    "price_text", "link_url", "link_label", "mood_tags", "who_tags",
    "reason", "verified", "verified_on", "expires_on",
]
NEVER_EMPTY = ["id", "city", "category", "title", "link_url", "link_label",
               "mood_tags", "who_tags", "reason"]
CURATED_CATEGORIES = set(config.CATEGORIES) - {"movie"}  # movies come from TMDB
ID_PATTERN = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
MAX_REASON = 140


class ValidationError(Exception):
    pass


def parse_datetime(value):
    """ISO 8601 with a timezone, e.g. 2026-11-22T19:30:00+05:30."""
    dt = datetime.fromisoformat(value)
    if dt.tzinfo is None:
        raise ValueError("needs a timezone like +05:30")
    return dt


def event_end(item):
    """Real end time if known. Otherwise start + 3 hours, used ONLY to decide when
    to hide the event. The site never shows this guess."""
    if item["end"]:
        return parse_datetime(item["end"])
    return parse_datetime(item["start"]) + timedelta(hours=3)


def parse_date(value):
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        raise ValueError("must look like YYYY-MM-DD")
    return date.fromisoformat(value)


def is_good_url(value):
    if not isinstance(value, str) or " " in value:
        return False
    parts = urlparse(value)
    return parts.scheme == "https" and "." in parts.netloc


def validate_item(item, city=None, today=None):
    """Return a list of human-readable problems (empty list = all good)."""
    errors = []
    if not isinstance(item, dict):
        return ["item is not an object"]
    label = item.get("id") or "(no id)"

    def err(msg):
        errors.append(f"{label}: {msg}")

    missing = [f for f in FIELDS if f not in item]
    if missing:
        err(f"missing fields: {', '.join(missing)}")
    extra = [f for f in item if f not in FIELDS]
    if extra:
        err(f"unknown fields (typo?): {', '.join(extra)}")
    for f in NEVER_EMPTY:
        if f in item and item[f] in (None, "", []):
            err(f"{f} must not be empty")
    if errors:
        return errors

    if not ID_PATTERN.match(item["id"]):
        err("id must be lowercase-words-with-dashes")
    if item["city"] not in config.CITIES:
        err(f"unknown city {item['city']!r}")
    if city and item["city"] != city:
        err(f"city {item['city']!r} doesn't match file {city!r}")
    cat = item["category"]
    if cat not in CURATED_CATEGORIES:
        err(f"category must be one of {sorted(CURATED_CATEGORIES)}")

    for f in ["title", "link_label", "reason"]:
        if not isinstance(item[f], str):
            err(f"{f} must be text")
    if isinstance(item["reason"], str) and len(item["reason"]) > MAX_REASON:
        err(f"reason is over {MAX_REASON} characters")
    for f in ["venue", "area", "price_text"]:
        if item[f] is not None and (not isinstance(item[f], str) or not item[f].strip()):
            err(f"{f} must be text or null (leave it null if unknown)")

    if not is_good_url(item["link_url"]):
        err(f"link_url must be a full https:// URL, got {item['link_url']!r}")

    for f, allowed in [("mood_tags", config.MOOD_IDS), ("who_tags", config.WHO_TAGS)]:
        tags = item[f]
        if not isinstance(tags, list):
            err(f"{f} must be a list")
        else:
            bad = [t for t in tags if t not in allowed]
            if bad:
                err(f"{f} has unknown tags {bad}; allowed: {allowed}")

    if not isinstance(item["verified"], bool):
        err("verified must be true or false")

    # Dates
    start = end = None
    for f in ["start", "end"]:
        if item[f] is not None:
            try:
                parsed = parse_datetime(item[f])
                start, end = (parsed, end) if f == "start" else (start, parsed)
            except (TypeError, ValueError) as e:
                err(f"{f} is not a valid date-time ({e})")
    if cat in config.EVENT_CATEGORIES:
        if item["start"] is None:
            err("events need a start (end may be null if the listing doesn't say)")
        if item["venue"] is None:
            err("events need a venue")
    if start and end and end <= start:
        err("end must be after start")
    if cat in ("boardgame_cafe", "cafe") and item["venue"] is None:
        err("board-game cafés need a venue")

    for f in ["verified_on", "expires_on"]:
        if item[f] is not None:
            try:
                d = parse_date(item[f])
                if f == "verified_on" and today and d > today:
                    err("verified_on is in the future")
            except (TypeError, ValueError) as e:
                err(f"{f} is not a valid date ({e})")
    if item["verified"] is True and item["verified_on"] is None:
        err("verified items need verified_on")
    return errors


def load_curated(folder, today=None):
    """Load and check every city file. Raises ValidationError listing all problems."""
    folder = Path(folder)
    items, errors, seen = [], [], set()
    for city in config.CITIES:
        path = folder / f"{city}.json"
        if not path.exists():
            errors.append(f"{path}: file missing")
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            errors.append(f"{path}: not valid JSON ({e})")
            continue
        if not isinstance(data, dict) or not isinstance(data.get("items"), list):
            errors.append(f"{path}: must be an object with an \"items\" list")
            continue
        for item in data["items"]:
            problems = validate_item(item, city=city, today=today)
            errors += [f"{path.name}: {p}" for p in problems]
            if isinstance(item, dict) and item.get("id"):
                if item["id"] in seen:
                    errors.append(f"{path.name}: duplicate id {item['id']}")
                seen.add(item["id"])
            if not problems:
                items.append(item)
    if errors:
        raise ValidationError("\n".join(errors))
    return items


def is_visible(item, now, max_age_days=config.EVENT_MAX_AGE_DAYS):
    """The site shows only verified, unexpired, recently-checked items."""
    today = today_ist(now)
    if item.get("verified") is not True:
        return False
    if item.get("expires_on") and parse_date(item["expires_on"]) < today:
        return False
    if item["category"] in config.EVENT_CATEGORIES:
        if event_end(item) < now:
            return False
        if parse_date(item["verified_on"]) < today - timedelta(days=max_age_days):
            return False
    return True


if __name__ == "__main__":
    from suggester.weekend import now_ist
    try:
        found = load_curated(Path(__file__).parent.parent / "data" / "curated", today_ist(now_ist()))
    except ValidationError as e:
        print("Problems found:\n" + str(e))
        sys.exit(1)
    shown = [i for i in found if is_visible(i, now_ist())]
    print(f"OK: {len(found)} items valid, {len(shown)} would be shown on the site.")
