"""Shared test data. Fake items for tests only; never published."""

from datetime import datetime

from suggester.weekend import IST

# A Wednesday. The weekend is then Fri 21 Nov 6pm -> Sun 23 Nov 11:59pm.
WEDNESDAY = datetime(2026, 11, 19, 12, 0, tzinfo=IST)


def make_item(**overrides):
    item = {
        "id": "test-comedy-night",
        "city": "gurugram",
        "category": "comedy",
        "title": "Test comedy night",
        "venue": "Test Venue",
        "area": "Sector 29",
        "start": "2026-11-22T20:00:00+05:30",
        "end": "2026-11-22T22:00:00+05:30",
        "price_text": None,
        "link_url": "https://example.com/event",
        "link_label": "Book on Example",
        "mood_tags": ["squad"],
        "who_tags": ["group"],
        "reason": "Fake item for tests.",
        "verified": True,
        "verified_on": "2026-11-18",
        "expires_on": None,
    }
    item.update(overrides)
    return item
