"""Build the whole site with one command:

    .venv/bin/python build.py            # tests -> validate -> write docs/ (published)
    .venv/bin/python build.py --preview  # also show UNVERIFIED drafts, written to preview/ (never published)

No API keys are used here. Only fetch_movies.py touches keys.
"""

import argparse
import json
import re
import shutil
import subprocess
import sys
from datetime import date
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, select_autoescape
from markupsafe import Markup

import config
from fetch_movies import read_env
from suggester.cards import curated_card, movie_card, nice_date, picker_settings
from suggester.validate import ValidationError, is_visible, load_curated
from suggester.weekend import now_ist, today_ist

ROOT = Path(__file__).parent
STATIC = ROOT / "static"
SCRIPTS = ["picker.js", "sound.js", "pip.js", "scenes.js", "office.js", "feedback.js", "ui.js"]   # joined into app.js
STYLES = ["style.css", "office.css"]                                                          # joined into style.css
COUNTER_SHAPE = r"[a-z0-9-]+"
ENDPOINT_SHAPE = r"https://script\.google\.com/macros/s/[\w-]+/exec"


def public_value(value, shape, name):
    """A missing or mistyped value never breaks the build: that feature just stays off."""
    value = value.strip()
    if value and not re.fullmatch(shape, value):
        print(f"    Note: {name} in config.py doesn't look right, so that feature is off.")
        return ""
    return value


COUNTER = public_value(config.GOATCOUNTER_CODE, COUNTER_SHAPE, "GOATCOUNTER_CODE")
ENDPOINT = public_value(config.FEEDBACK_ENDPOINT, ENDPOINT_SHAPE, "FEEDBACK_ENDPOINT")
PRIVACY_LINE = ("No accounts, no cookies. "
                + ("We count visits anonymously, and feedback is up to you." if COUNTER else "Feedback is up to you."))


def security_policy():
    """Extra addresses the page may talk to. Only the features switched on in config.py are allowed."""
    csp = {"img": "", "script": "", "connect": ""}
    if COUNTER:
        counter = f" https://{COUNTER}.goatcounter.com"
        csp = {"img": counter, "script": " https://gc.zgo.at", "connect": counter}
    if ENDPOINT:
        csp["connect"] += " https://script.google.com https://script.googleusercontent.com"
    return csp


def browser_config():
    """What the page needs to know. Everything here is public."""
    return {"moods": config.MOODS, "activities": config.ACTIVITIES, "counter": COUNTER,
            "endpoint": ENDPOINT}


def run_tests():
    print("1/3 Running tests…", flush=True)
    result = subprocess.run([sys.executable, "-m", "unittest", "-q"], cwd=ROOT)
    if result.returncode != 0:
        sys.exit("Tests failed, so nothing was built. Fix the failures above first.")


def collect_cards(preview):
    print("2/3 Checking curated data…")
    now = now_ist()
    today = today_ist(now)
    try:
        items = load_curated(ROOT / "data" / "curated", today)
    except ValidationError as e:
        sys.exit("Curated data has problems, so nothing was built:\n" + str(e))

    cards, drafts = [], 0
    for item in items:
        is_draft = preview and not item["verified"]
        if is_draft:
            item = {**item, "verified": True, "verified_on": today.isoformat()}
        if not is_visible(item, now):
            continue
        card = curated_card(item)
        if is_draft:
            card["trust_text"] = "DRAFT — not verified yet (preview only)"
            drafts += 1
        cards.append(card)

    movies = json.loads((ROOT / "data" / "movies.json").read_text(encoding="utf-8"))
    for m in movies["movies"]:
        cards.append(movie_card(m, movies.get("fetched_on"), today))

    shown = len(cards) - len(movies["movies"])
    print(f"    {len(items)} curated items valid, {shown} shown"
          + (f" ({drafts} drafts, preview only)" if preview else "")
          + f", {len(movies['movies'])} films.")
    return cards, movies.get("fetched_on"), today


def build(out_dir, preview):
    cards, movies_fetched_on, today = collect_cards(preview)
    print(f"3/3 Writing site to {out_dir.relative_to(ROOT)}/ …")
    if out_dir.exists():
        shutil.rmtree(out_dir)
    (out_dir / "data").mkdir(parents=True)

    site_data = {
        "built_on": today.isoformat(),
        "cities": {k: {"name": v["name"], "showtimes_url": v["showtimes_url"],
                       "showtimes_label": v["showtimes_label"]} for k, v in config.CITIES.items()},
        "settings": picker_settings(),
        "cards": cards,
    }
    (out_dir / "data" / "site-data.json").write_text(json.dumps(site_data, ensure_ascii=False), encoding="utf-8")

    env = Environment(loader=FileSystemLoader(ROOT / "templates"), autoescape=select_autoescape(["html"]))
    ideas = env.from_string('<ul class="evergreen">{% for i in ideas %}<li><strong>{{ i.title }}</strong> {{ i.line }}</li>{% endfor %}</ul>',
                            globals={"ideas": config.EVERGREEN_IDEAS})
    env.globals["ideas_at_home"] = lambda: Markup(ideas.render())
    context = {
        "title": config.SITE_TITLE, "cities": config.CITIES, "feedback_url": config.FEEDBACK_FORM_URL,
        "questions": config.FEEDBACK_QUESTIONS, "feedback_on": bool(ENDPOINT), "counter_on": bool(COUNTER),
        "privacy_line": PRIVACY_LINE, "csp": security_policy(), "preview": preview,
        "built_on": nice_date(today),
        "movies_on": nice_date(date.fromisoformat(movies_fetched_on)) if movies_fetched_on else None,
        "has_tmdb_logo": (STATIC / "tmdb-logo.svg").exists(),
    }
    for page in ["index.html", "about.html"]:
        (out_dir / page).write_text(env.get_template(page).render(page=page, **context), encoding="utf-8")

    # Mood names, activities and public settings come from config.py, so they're written into app.js here.
    js = "var CONFIG = " + json.dumps(browser_config(), ensure_ascii=False) + ";\n"
    js += "\n".join((STATIC / f).read_text(encoding="utf-8") for f in SCRIPTS)
    (out_dir / "app.js").write_text(js, encoding="utf-8")
    mood_css = "\n/* Generated from config.MOODS by build.py */\n" + "\n".join(
        f'[data-mood="{m["id"]}"] {{ --a: {m["a"]}; --b: {m["b"]}; --c: {m["c"]}; }}' for m in config.MOODS) + "\n"
    css = "".join((STATIC / f).read_text(encoding="utf-8") for f in STYLES)
    (out_dir / "style.css").write_text(css + mood_css, encoding="utf-8")
    if (STATIC / "tmdb-logo.svg").exists():
        shutil.copy(STATIC / "tmdb-logo.svg", out_dir / "tmdb-logo.svg")
    for name in ["favicon.svg", "noscript.css"]:
        shutil.copy(STATIC / name, out_dir / name)
    shutil.copytree(STATIC / "fonts", out_dir / "fonts")
    (out_dir / ".nojekyll").write_text("")   # tells GitHub Pages to serve files as-is

    check_no_secrets(out_dir)
    print(f"Done. Open {out_dir.relative_to(ROOT)}/index.html via a local server (see README).")


def check_no_secrets(out_dir):
    """Belt and braces: refuse to publish if a key from .env appears in the output."""
    env_file = ROOT / ".env"
    if not env_file.exists():
        return
    secrets = [s for s in read_env(env_file).values() if len(s) >= 8]
    for f in out_dir.rglob("*"):
        if f.is_file() and f.suffix in {".html", ".js", ".json", ".css", ".txt"}:
            text = f.read_text(encoding="utf-8", errors="ignore")
            if any(s in text for s in secrets):
                shutil.rmtree(out_dir)
                sys.exit(f"STOP: an API key was found in {f.name}. Output deleted; nothing published.")


def main():
    parser = argparse.ArgumentParser(description="Build the Suggester site.")
    parser.add_argument("--preview", action="store_true", help="include unverified drafts; writes to preview/")
    parser.add_argument("--skip-tests", action="store_true")
    args = parser.parse_args()
    if not args.skip_tests:
        run_tests()
    build(ROOT / ("preview" if args.preview else "docs"), args.preview)


if __name__ == "__main__":
    main()
