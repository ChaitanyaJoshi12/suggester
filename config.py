"""Settings for Suggester. Edit values here; build.py reads them.

Nothing in this file is secret. API keys live only in .env.
"""

# Paste your real Google Form (or other) link here when you have it.
# While it's empty, the site shows "Feedback form coming soon" instead of a link.
FEEDBACK_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSfrLudZspE5yAcfyvwP4qRg9WOJEkrfI7ElWqDBM3tVmmLiDg/viewform"

SITE_TITLE = "Suggester"
TIMEZONE_OFFSET = "+05:30"  # IST

# Events must have been verified within this many days to be shown.
EVENT_MAX_AGE_DAYS = 10

CITIES = {
    "gurugram": {
        "name": "Gurugram",
        "emoji": "🏙️",
        # Only URLs we've confirmed load. District's city-specific pages 404,
        # and BookMyShow blocks automated checks, so we use District's movies page.
        "showtimes_url": "https://www.district.in/movies/",
        "showtimes_label": "Check showtimes on District",
    },
    "bengaluru": {
        "name": "Bengaluru",
        "emoji": "🌳",
        "showtimes_url": "https://www.district.in/movies/",
        "showtimes_label": "Check showtimes on District",
    },
    "mumbai": {
        "name": "Mumbai",
        "emoji": "🌊",
        "showtimes_url": "https://www.district.in/movies/",
        "showtimes_label": "Check showtimes on District",
    },
}

# Category id -> label shown on cards.
CATEGORIES = {
    "movie": "Movie",
    "comedy": "Comedy",
    "play": "Play",
    "music": "Music",
    "sports": "Sports",
    "boardgame_cafe": "Board-game café",
    "anytime": "Anytime idea",
}
CATEGORY_EMOJI = {"movie": "🎬", "comedy": "🎤", "play": "🎭", "music": "🎶", "sports": "🏏", "boardgame_cafe": "🎲", "anytime": "🌤️"}
EVENT_CATEGORIES = {"comedy", "play", "music", "sports"}

# The "something in mind?" step. Each choice maps to categories.
INTENTS = [
    {"id": "movie", "emoji": "🎬", "label": "A movie", "categories": ["movie"]},
    {"id": "stage", "emoji": "🎤", "label": "Comedy or a play", "categories": ["comedy", "play"]},
    {"id": "music", "emoji": "🎶", "label": "Live music", "categories": ["music"]},
    {"id": "sports", "emoji": "🏏", "label": "Sports", "categories": ["sports"]},
    {"id": "boardgame_cafe", "emoji": "🎲", "label": "Board-game café", "categories": ["boardgame_cafe"]},
    {"id": "surprise", "emoji": "🎁", "label": "Surprise me",
     "categories": ["movie", "comedy", "play", "music", "sports", "boardgame_cafe", "anytime"]},
]

# Accent colours are used as backgrounds behind dark ink text (--ink in static/style.css).
# tests/test_contrast.py checks they pass WCAG AA (4.5:1).
MOODS = [
    {"id": "touch_grass", "emoji": "🌿", "name": "Touch grass",
     "line": "Get out, move a bit.", "weekend": "touch-grass", "accent": "#8fd694", "accent2": "#e6ee7a"},
    {"id": "main_character", "emoji": "✨", "name": "Main character energy",
     "line": "Go big. Brag later.", "weekend": "main-character", "accent": "#ffb05c", "accent2": "#ff93a8"},
    {"id": "lowkey_lazy", "emoji": "🛋️", "name": "Lowkey lazy",
     "line": "Zero effort. Comfy.", "weekend": "lowkey lazy", "accent": "#b3bdff", "accent2": "#e5bdff"},
    {"id": "squad", "emoji": "🍕", "name": "Squad assembled",
     "line": "Fun for the gang.", "weekend": "squad", "accent": "#ffdb5c", "accent2": "#ffa866"},
    {"id": "date_mode", "emoji": "💘", "name": "Date mode",
     "line": "Plans made for two.", "weekend": "date-mode", "accent": "#ff9ac4", "accent2": "#ffb9a3"},
    {"id": "empty_head", "emoji": "🫠", "name": "No thoughts head empty",
     "line": "Switch off. Enjoy.", "weekend": "no-thoughts", "accent": "#8fd9ee", "accent2": "#a9f0cf"},
]
MOOD_IDS = [m["id"] for m in MOODS]
WHO_TAGS = ["solo", "two", "group"]

# How well each category suits each mood (0 = meh, 2 = great). Used in scoring.
MOOD_CATEGORY_FIT = {
    "touch_grass":    {"sports": 2, "anytime": 2, "music": 1},
    "main_character": {"music": 2, "comedy": 2, "play": 1, "sports": 1},
    "lowkey_lazy":    {"movie": 2, "boardgame_cafe": 1, "anytime": 1},
    "squad":          {"boardgame_cafe": 2, "comedy": 2, "sports": 1, "music": 1},
    "date_mode":      {"play": 2, "music": 2, "movie": 1, "comedy": 1},
    "empty_head":     {"movie": 2, "comedy": 2, "anytime": 1},
}

# Scoring weights (plain code, no AI). Shared with the browser via site-data.json.
SCORING = {
    "mood_tag": 3,        # item is tagged with the chosen mood
    "who_tag": 2,         # item is tagged for who's coming
    "fit": 1,             # multiplied by MOOD_CATEGORY_FIT value
    "good_rating": 1,     # movie with IMDb rating >= 7.5
    "jitter": 1.5,        # random 0..jitter added so reshuffle gives new picks
    "max_per_category": 2,
    "max_movies_in_mix": 1,   # 40 films vs a handful of everything else: stop them taking over
    "max_results": 5,
    "min_results": 3,
}

# Shown when the site can't load its data (offline) or nothing is verified.
# Deliberately generic: no venues, prices or times, so nothing can be wrong.
EVERGREEN_IDEAS = [
    {"emoji": "🍳", "title": "Cook something new", "line": "Pick a recipe with what's already in the kitchen."},
    {"emoji": "🚶", "title": "Walk with no destination", "line": "Head to the nearest park or market and wander."},
    {"emoji": "📞", "title": "Call someone you miss", "line": "The friend you keep meaning to catch up with."},
    {"emoji": "🃏", "title": "Cards or board games at home", "line": "Invite two people over; snacks optional, chaos guaranteed."},
    {"emoji": "🎞️", "title": "Rewatch a comfort film", "line": "No decisions required."},
]

# Movie genre (TMDB name) -> moods it suits.
GENRE_MOODS = {
    "Action": ["main_character", "squad"],
    "Adventure": ["main_character", "squad"],
    "Animation": ["lowkey_lazy", "empty_head"],
    "Comedy": ["empty_head", "squad", "date_mode"],
    "Crime": ["main_character"],
    "Drama": ["date_mode", "lowkey_lazy"],
    "Family": ["lowkey_lazy", "squad"],
    "Fantasy": ["empty_head", "main_character"],
    "Horror": ["squad"],
    "Music": ["date_mode", "main_character"],
    "Mystery": ["lowkey_lazy"],
    "Romance": ["date_mode"],
    "Science Fiction": ["main_character", "empty_head"],
    "Thriller": ["main_character", "squad"],
}
