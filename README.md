# Suggester (beta)

A tiny, free website that helps you decide what to do this weekend in Gurugram, Bengaluru or Mumbai.
Break the laptop → pick a mood card → take Pip's pick (or another) → get 3–5 ideas.

Live: https://chaitanyajoshi12.github.io/suggester/

How it works: Python on your laptop reads `data/` and writes a plain static website into `docs/`.
GitHub Pages serves `docs/`. No server, no database, no accounts, no API keys in the site.

## First-time setup

```bash
cd ~/code/suggester
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env        # then paste your TMDB and OMDb keys into .env (never commit it)
```

## Build the site (one command)

```bash
.venv/bin/python build.py
```

This runs all tests, checks the curated data (stops with a clear list of problems if anything is wrong), and writes `docs/`.

To look at it locally:

```bash
.venv/bin/python -m http.server 8766 --directory docs
```

Then open http://localhost:8766.

**On your phone:** put the phone on the same Wi-Fi as the Mac, run `ipconfig getifaddr en0` to get the Mac's address, then open `http://THAT-ADDRESS:8766` on the phone.

**Preview your unverified drafts** (writes to `preview/`, which is git-ignored and never published):

```bash
.venv/bin/python build.py --preview
.venv/bin/python -m http.server 8765 --directory preview
```

## Weekly routine (about 20 minutes, e.g. every Thursday)

1. **Refresh movies**
   ```bash
   .venv/bin/python fetch_movies.py
   ```
   Uses about 40–80 TMDB calls and only re-checks IMDb ratings older than a week.
2. **Update curated items** in `data/curated/<city>.json` (see below).
3. **Re-verify events.** Open each event's link, check that the date, time, venue and price are still right, then set `"verified_on"` to today. Events not re-verified for 10 days disappear from the site automatically.
4. **Build and check**
   ```bash
   .venv/bin/python build.py
   ```
5. **Publish**
   ```bash
   git add -A
   git commit -m "Weekly update: movies + curated items"
   git push
   ```
   GitHub Pages updates within a minute or two.

## Adding a curated item

Copy this into the `"items"` list of the right city file. Every field must be present; use `null` when something doesn't apply or you don't know it. **Never guess a price or time.** Leave `price_text` as `null` and the card says "Check price on site".

```json
{
  "id": "blr-some-comedy-show-2026-11-22",
  "city": "bengaluru",
  "category": "comedy",
  "title": "Name of the show",
  "venue": "Venue name",
  "area": "Indiranagar",
  "start": "2026-11-22T19:30:00+05:30",
  "end": "2026-11-22T21:00:00+05:30",
  "price_text": null,
  "link_url": "https://the-real-ticket-page",
  "link_label": "Book on <site name>",
  "mood_tags": ["main_character", "squad"],
  "who_tags": ["two", "group"],
  "reason": "One short line, in your own words, on why it's a good pick.",
  "verified": false,
  "verified_on": null,
  "expires_on": "2026-11-22"
}
```

- `category`: `comedy`, `play`, `music`, `sports` (events: need start and venue; set `end` to `null` if the listing does not say), `boardgame_cafe` and `cafe` (need venue), `anytime` (parks, walks, museums; shown as "Out and about").
- `mood_tags`: `touch_grass`, `main_character`, `lowkey_lazy`, `squad`, `date_mode`, `empty_head`.
- `who_tags`: `solo`, `two`, `group`.
- **To publish an item:** after you've checked it yourself, set `"verified": true` and `"verified_on": "YYYY-MM-DD"` (today).
- Check your edits any time: `.venv/bin/python -m suggester.validate`

## Settings

`config.py` has everything you might tweak: moods (names, lines, colours, Pip's pick and why), activities, feedback questions, scoring weights, and the showtimes link per city.
Every search shows 5 ideas (`results` in `SCORING`). If there aren't 5 of the real thing, the gaps are filled from that activity's `related` list, in order, and labelled "Also fits".
If you change scoring rules in `suggester/picker.py`, change `static/picker.js` the same way. `tests/test_picker.py` will fail until they match.

## Visit counter and feedback

Both are optional. The site works without them. Both values are public, so they're safe in `config.py`:

- `GOATCOUNTER_CODE`: the CODE part of your `https://CODE.goatcounter.com` address.
- `FEEDBACK_ENDPOINT`: your Apps Script web app address, ending in `/exec`. Until it's set, the live site links to the old Google Form.

The script to paste into your Google Sheet is `apps-script/feedback.gs.txt`. Run `setup` in it once, then deploy it as a web app (Execute as: Me, Who has access: Anyone).
**After any change to the script:** Deploy > Manage deployments > pencil > Version: New version > Deploy. Otherwise the site keeps using the old version.

- **See visits:** open `https://CODE.goatcounter.com`. Visits from your own Mac and home Wi-Fi preview aren't counted.
- **See feedback:** open the sheet's "Feedback" tab.
- If you change a mood name, activity name or feedback answer in `config.py`, change the list in the script too (a test reminds you).

## Tests

```bash
.venv/bin/python -m unittest -v
```

## Terms to re-check from time to time

These services' rules can change, so it's worth re-reading them every few months:
- TMDB API terms and attribution rules: https://www.themoviedb.org/api-terms-of-use and https://www.themoviedb.org/about/logos-attribution
- OMDb API (free tier is 1,000 calls/day): https://www.omdbapi.com/
- BookMyShow / District: we only *link* to them. No scraping, no copying.

## Project layout

```
build.py            one command: tests -> validate -> write docs/
fetch_movies.py     local only; reads .env; writes data/movies.json
config.py           settings (no secrets)
suggester/          validate.py, picker.py, cards.py, weekend.py
data/               movies.json, cache/omdb.json, curated/<city>.json
templates/          Jinja2 HTML templates
static/             pip.js (the bunny), scenes.js (pictures), office.js (hammer), sound.js, feedback.js,
                    picker.js, ui.js (joined into app.js); style.css + office.css (joined); fonts
apps-script/        feedback.gs.txt, pasted into your Google Sheet (not published)
tests/              unittest tests (incl. Python-vs-JS picker comparison)
docs/               GENERATED site, published by GitHub Pages
```
