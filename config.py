"""Settings for Suggester. Edit values here; build.py reads them.

Nothing in this file is secret. API keys live only in .env.
"""

# Both of these are PUBLIC values: anyone can see them in the page. Empty = feature off, site still works.
GOATCOUNTER_CODE = "chaitanyawebsite"    # visit counter: the CODE in https://CODE.goatcounter.com
FEEDBACK_ENDPOINT = "https://script.google.com/macros/s/AKfycbyHJ5JgBHL8LvzW_AU1v_KgQf99NQ51q0TdCpirnZj7_1ALfZNe9VkG9MP9zofsvRue/exec"   # feedback card: your Apps Script web app address, ending in /exec
# The old Google Form. Used as a plain link until FEEDBACK_ENDPOINT is filled in.
FEEDBACK_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSfrLudZspE5yAcfyvwP4qRg9WOJEkrfI7ElWqDBM3tVmmLiDg/viewform"

# The three taps on the feedback card. apps-script/feedback.gs.txt only accepts these exact
# answers, and a test checks the two lists match.
FEEDBACK_QUESTIONS = [
    {"id": "would_do", "ask": "Would you actually do one of these?", "options": ["Yes", "Maybe", "No"]},
    {"id": "missing", "ask": "What was missing?", "options": [
        "Not enough options for my city", "Not my kind of plans", "Felt outdated or wrong", "Too generic", "Other"]},
    {"id": "again", "ask": "Open it again next weekend?", "options": ["Definitely", "Probably", "Not sure", "No"]},
]

SITE_TITLE = "Suggester"
TIMEZONE_OFFSET = "+05:30"  # IST

# Events must have been verified within this many days to be shown.
EVENT_MAX_AGE_DAYS = 10

CITIES = {
    "gurugram": {
        "name": "Gurugram",
        # Only URLs we've confirmed load. District's city-specific pages 404,
        # and BookMyShow blocks automated checks, so we use District's movies page.
        "showtimes_url": "https://www.district.in/movies/",
        "showtimes_label": "Check showtimes on District",
    },
    "bengaluru": {
        "name": "Bengaluru",
        "showtimes_url": "https://www.district.in/movies/",
        "showtimes_label": "Check showtimes on District",
    },
    "mumbai": {
        "name": "Mumbai",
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
    "cafe": "Café",
    "anytime": "Out and about",
}
EVENT_CATEGORIES = {"comedy", "play", "music", "sports"}

# What each activity on screen 3 searches for. "outdoors" is our list of places to wander.
# "related": where to look next, in this order, when there are fewer than 5 of the real thing.
INTENTS = [
    {"id": "movie", "categories": ["movie"], "related": ["comedy", "play", "cafe"]},
    {"id": "stage", "categories": ["comedy", "play"], "related": ["music", "cafe", "boardgame_cafe"]},
    {"id": "music", "categories": ["music"], "related": ["comedy", "play", "cafe"]},
    {"id": "boardgame_cafe", "categories": ["boardgame_cafe"], "related": ["cafe", "comedy", "anytime"]},
    {"id": "cafe", "categories": ["cafe"], "related": ["boardgame_cafe", "anytime"]},
    {"id": "outdoors", "categories": ["anytime"], "related": ["cafe", "boardgame_cafe"]},
    {"id": "sports", "categories": ["sports"], "related": ["anytime", "boardgame_cafe"]},   # not offered yet: no sports listings
    {"id": "surprise", "categories": ["movie", "comedy", "play", "music", "sports", "boardgame_cafe", "cafe", "anytime"],
     "related": ["cafe", "anytime", "boardgame_cafe"]},
]
# The cards people choose from. "art" is a scene in static/scenes.js.
ACTIVITIES = [
    {"id": "movie", "art": "movie", "name": "Movie", "why": "Big screen, bigger popcorn."},
    {"id": "stage", "art": "standup", "name": "Stand-up or a play", "why": "Good jokes, good stories, great seats."},
    {"id": "music", "art": "gig", "name": "Live music", "why": "Loud, live and worth the late night."},
    {"id": "boardgame_cafe", "art": "games", "name": "Board games", "why": "Dice, snacks and a little drama."},
    {"id": "cafe", "art": "cafe", "name": "Cafés", "why": "Good coffee, a corner table, no clock."},
    {"id": "outdoors", "art": "walk", "name": "Out and about", "why": "Fresh air, nice views, no big plan."},
    {"id": "surprise", "art": "surprise", "name": "Surprise me", "why": ""},
]

# Each mood: "line" is on the card front, "good_for" on the back, "best" is the activity Pip
# recommends and "why" his pitch. "mix" is what Surprise me draws from; its order is also
# Pip's next-best choice when a city has none of the best one.
# a/b/c are the gradient (light to dark). tests/test_contrast.py checks text on them is readable.
MOODS = [
    {"id": "empty_head", "art": "fried", "back": "movie", "name": "Brain: fried", "line": "Zero effort, please.",
     "good_for": "A light film, a few easy laughs", "weekend": "brain-off", "best": "movie",
     "why": "Sit back, switch off, let the screen do the work.", "mix": ["movie", "stage", "outdoors"],
     "a": "#eaf1f4", "b": "#b9cfdb", "c": "#8ea9c3"},
    {"id": "lowkey_lazy", "art": "cozy", "back": "home", "name": "Cozy mode", "line": "Blanket. Snacks. Bliss.",
     "good_for": "Slow cafés, a good film, staying warm", "weekend": "cozy", "best": "cafe",
     "why": "Warm cup, soft chair, nowhere to be.", "mix": ["cafe", "movie", "boardgame_cafe"],
     "a": "#f3e9f5", "b": "#cfbfe0", "c": "#a594c5"},
    {"id": "touch_grass", "art": "grass", "back": "walk", "name": "Touch grass", "line": "Need air. And a tree.",
     "good_for": "Parks, long walks, open skies", "weekend": "fresh-air", "best": "outdoors",
     "why": "Trees, fresh air and zero notifications.", "mix": ["outdoors", "cafe", "music"],
     "a": "#f3f1d8", "b": "#bdd2ab", "c": "#83ab93"},
    {"id": "squad", "art": "squad", "back": "games", "name": "Squad up", "line": "People over plans.",
     "good_for": "Board games, comedy nights", "weekend": "squad", "best": "boardgame_cafe",
     "why": "One table, big laughs, mild betrayal.", "mix": ["boardgame_cafe", "stage", "music"],
     "a": "#fdefd2", "b": "#f2cb93", "c": "#d99d68"},
    {"id": "main_character", "art": "main", "back": "gig", "name": "Main character", "line": "The city's your film set.",
     "good_for": "Live gigs, big nights out", "weekend": "main-character", "best": "music",
     "why": "Lights, music, and you in the middle of it.", "mix": ["music", "stage", "outdoors"],
     "a": "#fbe3d0", "b": "#e8a58d", "c": "#b96f8b"},
    {"id": "date_mode", "art": "date", "back": "dinner", "name": "Date mode", "line": "Just us two. No chaos.",
     "good_for": "A show, a cosy café, a long dinner", "weekend": "date", "best": "stage",
     "why": "Laugh together first. Dinner after.", "mix": ["stage", "cafe", "outdoors"],
     "a": "#f9dcd6", "b": "#cf8fa3", "c": "#70517b"},
]
MOOD_IDS = [m["id"] for m in MOODS]
WHO_TAGS = ["solo", "two", "group"]

# How well each category suits each mood (0 = meh, 2 = great). Used in scoring.
MOOD_CATEGORY_FIT = {
    "touch_grass":    {"sports": 2, "anytime": 2, "cafe": 1, "music": 1},
    "main_character": {"music": 2, "comedy": 2, "play": 1, "sports": 1},
    "lowkey_lazy":    {"cafe": 2, "movie": 2, "boardgame_cafe": 1, "anytime": 1},
    "squad":          {"boardgame_cafe": 2, "comedy": 2, "sports": 1, "music": 1},
    "date_mode":      {"play": 2, "music": 2, "cafe": 2, "movie": 1, "comedy": 1},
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
    "results": 5,         # always this many, if the city has that many of anything
}

# Shown when the site can't load its data (offline) or nothing is verified.
# Deliberately generic: no venues, prices or times, so nothing can be wrong.
EVERGREEN_IDEAS = [
    {"title": "Cook something new", "line": "Pick a recipe with what's already in the kitchen."},
    {"title": "Walk with no destination", "line": "Head to the nearest park or market and wander."},
    {"title": "Call someone you miss", "line": "The friend you keep meaning to catch up with."},
    {"title": "Cards or board games at home", "line": "Invite two people over; snacks optional, chaos guaranteed."},
    {"title": "Rewatch a comfort film", "line": "No decisions required."},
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
