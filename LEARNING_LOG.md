# Learning log

What each step taught me: commands, concepts and why they matter.

## Step 1 — Project setup

**Commands**
- `mkdir -p ~/code/suggester` — make a folder (`-p` = also make parents, no error if it exists).
- `git init -b main` — turn the folder into a git repo whose first branch is called `main`.
- `git remote add origin <url>` — tell git where the GitHub copy lives. `origin` is just the nickname.
- `python3 -m venv .venv` — make a *virtual environment*: a private Python just for this project, so packages installed here don't affect anything else on the laptop.
- `.venv/bin/pip install -r requirements.txt` — install the packages listed in `requirements.txt` into that private Python.
- `git status` / `git add` / `git commit -m "..."` — see what changed, stage it, save a snapshot.

**Concepts**
- **`.gitignore` first.** Git only ignores files that were never committed. Adding `.env` to `.gitignore` *before* the first commit means the API keys can never sneak into history. Removing a secret from git history later is painful, and once it's on public GitHub you must assume it's leaked.
- **`.env` vs `.env.example`.** `.env` holds real secrets and stays on my laptop. `.env.example` has the same names with empty values. It's committed, so future-me (or a friend) knows which keys to create.
- **Static site.** Python runs on my laptop and writes plain HTML/CSS/JS into `/docs`. GitHub Pages just serves those files, so there's no server to pay for or hack, and no keys in the browser.

## Step 2 — Curated data, validation and tests

**Commands**
- `.venv/bin/python -m suggester.validate` — check every curated file; prints problems or "OK".
- `.venv/bin/python -m unittest -v` — run all tests (`-v` = show each test name).

**Concepts**
- **JSON** is just text in a strict format: `{ }` objects, `[ ]` lists, `"strings"`, `true/false/null`. One missing comma breaks the whole file, which is why the build checks it.
- **Validation = failing loudly.** It's better for the build to stop with "link_url must be a full https:// URL" than to publish a broken card. The validator collects *all* problems at once so I can fix them in one go.
- **ISO dates with timezones.** `2026-11-22T19:30:00+05:30` means 7:30 pm in India. Without `+05:30` a computer can't know which 7:30 pm I meant, so the validator refuses it.
- **Unit tests** are tiny programs that check my code. `make_item(...)` builds a fake item and each test changes one thing (a bad URL, a missing field) and checks the validator complains. I broke the URL rule on purpose and a test went red. That's how you know a test is actually testing something.
- **verified:false by default.** Drafts live in the repo but never reach the site until I personally check them and flip `verified` to `true` with today's date in `verified_on`.
- **WCAG contrast.** Text needs at least 4.5:1 contrast against its background to be readable. `tests/test_contrast.py` does the maths for every mood colour so I can't accidentally pick an unreadable one.

## Step 3 — Fetching movies from TMDB and OMDb

**Commands**
- `.venv/bin/python fetch_movies.py` — call TMDB + OMDb and rewrite `data/movies.json`.

**Concepts**
- **API** = a website meant for programs, not people. You send a URL, it sends back JSON.
- **API keys are passwords.** They're read from `.env` at run time and never printed. Errors are shown as just "HTTP 401" (`raise ... from None` hides the full URL, which contains the key). There's even a test that checks no error message contains the key.
- **Rate limits.** TMDB allows 40 calls per 10 s, so the script waits 0.3 s between calls. OMDb allows 1,000/day, so the script counts its calls in `data/cache/omdb.json`, stops at 900, and only re-asks for a film's rating once a week.
- **Cache + fallbacks.** If a call fails, the script keeps last time's value instead of wiping it. If *everything* fails (no internet), `movies.json` is left exactly as it was.
- **Fake APIs in tests.** `FakeApi` pretends to be TMDB/OMDb, so tests run offline and never spend real calls. This is called "dependency injection": the code accepts *how* to fetch as a parameter.
- **Omit, don't invent.** If TMDB has no overview or runtime, that field is simply left out of the JSON.

## Step 4 — Picking logic (Python + JavaScript, kept in sync)

**Commands**
- `.venv/bin/python -m unittest tests.test_picker` — run only the picker tests.
- `osascript -l JavaScript file.js` — macOS can run JavaScript without Node. The tests use it to run the browser's picking code.

**Concepts**
- **Why two copies?** The site is static: there's no server to ask, so the browser must do the picking when you tap a mood. Python has the same rules so I can test them properly.
- **Parity test.** `test_js_matches_python` feeds 60 random situations to both versions and checks they pick exactly the same cards. I proved it works by deliberately changing one rule in the JS. The first attempt *didn't* fail, because my fake data had no film rated between 7.0 and 7.5. Lesson: a test is only as good as the data it uses.
- **Seeded randomness.** "Reshuffle" needs randomness, but tests need repeatable answers. A *seeded* random generator (mulberry32) gives the same sequence for the same seed, in both languages.
- **Scoring.** Each card gets points: +3 mood tag, +2 who's coming, +1/+2 if the category suits the mood, +1 for IMDb 7.5+, plus up to 1.5 random. Highest first, but max 2 per category and 1 per venue so results aren't samey.
- **Fallbacks.** Fewer than 3 real matches → add verified "anytime ideas" → then "closest vibes" from other categories, each clearly labelled.
- **Timestamps in milliseconds.** Python and JS both count milliseconds since 1 Jan 1970 (UTC). Doing date maths on these plain numbers avoids timezone surprises; IST is just +5.5 hours.

## Step 5 — Building the website

**Commands**
- `.venv/bin/python build.py` — tests → validate → write `docs/`. One command for everything.
- `.venv/bin/python build.py --preview` — same, but shows unverified drafts, written to `preview/` (git-ignored).
- `.venv/bin/python -m http.server 8766 --directory docs` — a tiny local web server, so the site works like it will on GitHub Pages.

**Concepts**
- **Templates (Jinja2).** `templates/base.html` holds the shared header/footer; `index.html` and `about.html` "extend" it and fill in `{% block %}`s. `{{ name }}` inserts a value, `{% for %}` repeats HTML for each mood or city.
- **Generated folder.** `docs/` is *output*. Never edit it by hand; edit templates/static/data and rebuild.
- **Relative URLs.** The site lives at `/suggester/`, not `/`, so links are written as `style.css`, not `/style.css`.
- **Content Security Policy.** A `<meta>` tag tells the browser: only run scripts and styles from this site, only load images from here or TMDB. It even blocked my lazy blank favicon (`data:`), which is how I learned it works.
- **Accessibility basics.** Choices are real radio buttons inside `<fieldset>`/`<legend>`, so screen readers say "Where are you this weekend? Gurugram, radio button, 1 of 3". Emoji are `aria-hidden` (decorative). The results message is in a `role="status"` area, so it's read out when it changes. Focus moves to the right place on every step.
- **Tap vs keyboard.** Tapping a tile jumps to the next step. Keyboard users move with arrow keys and press Enter, so arrowing through choices doesn't accidentally skip ahead (`event.detail === 0` means "not a real click").
- **`textContent`, not `innerHTML`.** Card text is inserted as plain text, so a weird title can never inject code into the page.
- **Reduced motion.** `@media (prefers-reduced-motion: reduce)` swaps the pop and slide animations for quick fades.

## Step 6 — Checking it in a browser

**What I checked:** phone width (375px) and laptop width; mouse flow; keyboard-only flow (Tab, arrows, Enter); every tap target ≥ 44px tall; offline/error state (hid the data file → friendly message + Retry → works again); event, movie and fallback cards (with fake TEST data in the preview only); the empty public build says "Nothing verified … yet" instead of inventing things; no console errors.

**Lesson:** testing the *unhappy* paths (offline, empty, nothing matches) found more issues than the happy path.

## Step 7a — Getting ready to publish

**Concepts**
- **Checksums.** A checksum is a file's fingerprint. Before installing GitHub's `gh` tool, its fingerprint was compared with the one GitHub publishes. A match means the download wasn't damaged or swapped.
- **Commits contain your email.** Every commit stores the author's name and email, and a public repo shows them to everyone. GitHub offers a private "noreply" address for this.
- **Rewriting history is normally a no.** Changing the email replaced all 6 commits with new copies. That was safe only because nothing had been uploaded yet. After sharing, rewriting history breaks other people's copies.
- **Attribution.** Free APIs often ask for credit. TMDB wants its logo and a set notice, so both are on the About page.

## Step 7b — Going live

**Commands**
- `gh auth login` — connect this laptop to GitHub. Being signed in on the website is separate and doesn't count.
- `gh repo create ChaitanyaJoshi12/suggester --public` — make the public repo.
- `git push -u origin main` — upload the commits. `-u` remembers the destination, so next time plain `git push` is enough.

**Concepts**
- **GitHub Pages** is free web hosting from a repo. It's set to serve the `docs/` folder of `main`, so every push that changes `docs/` updates the live site within a minute or two.
- **Public means public.** Anyone can read the code, so I checked the list of files before uploading. `.env` isn't in it, and asking the live site for `/.env` gives "404 Not Found".
- **Check the real thing.** A site can work on my laptop and break online, for example from a wrong path. So the whole flow was tested again on the live address.

## Step 8 — Publishing the first verified places

- I checked all 9 places on Google Maps myself, then each one was changed to `"verified": true` with the date in `"verified_on"`.
- **Weekly loop:** edit data → `build.py` → commit → push. The live site only changes after a successful build and a push.
- **A test can have a bug too.** One test compared my real data with a fixed date (19 Nov), so it failed as soon as I verified something later. Fake data can use a fixed date; real data needs today's date.
- **Stop when the build fails.** The data was pushed once even though the build had failed. The live site was fine because `docs/` hadn't changed, but the right order is: build passes first, then push.

## Step 9 — First real movie fetch

- **Read real data before publishing it.** The films looked fine, but "In cinemas now" was a promise we can't keep for a film released 7 weeks ago. The card now says "Listed as now playing (check showtimes)".
- **Forgiving input.** OMDb emails a whole sample link, not just the key. The script now finds the key inside a pasted link, and the "never publish a key" check uses the same logic.
- **SSL certificates.** To trust a secure website, a program needs a list of trusted certificate authorities. My Python had no list, so every `https://` call failed. The script now uses the Mac's own list. Turning checking *off* would also have "worked", but it would have been unsafe.

## Step 10 — Finding events and cafés

- **Drafts, not facts.** 18 events and cafés were added as `"verified": false`. They're in the data but not on the site until I check each link.
- **"Unknown" is a real answer.** Some listings don't print a finish time. The validator used to demand one, which would have pushed us to invent it. Now `end` can be `null` and the card shows only the start. Behind the scenes the event hides 3 hours after it starts.
- **Go to the source.** Listing sites disagreed on prices, venues and even dates, so the organiser's own page wins when there is one.

## Step 11 — First events and cafés go live

- I checked all 18 drafts and they were published with the date in `verified_on`.
- **Events clean up after themselves.** Each one hides once it's over, and any event not re-checked for 10 days disappears. Next weekend's events appear from Monday, because the site only shows "this weekend".
- **A good rule can go wrong with little data.** "Only one pick per venue" keeps results varied, but it hid one of NCPA's two concerts and then said "Only 1 match". Now the rule relaxes when there are fewer than 3 picks. I only spotted it by trying the live site with real events.

## Step 12 — Feedback form

- **One setting, every page.** The form link lives only in `config.py`. Rebuilding put it on the results page, the About page and the footer.
- **Edit link vs answer link.** A Google Form has two addresses. The one ending in `/edit` is mine; the one ending in `/viewform` is for everyone else. Only the second goes on the site.
- **Test it as a stranger.** The form was opened without being signed in, because friends won't be signed in as me.

## What I learned (beta summary)

- **A website can be just files.** Python builds plain HTML, CSS and JavaScript into `docs/`, and GitHub Pages serves that folder for free. No server or database to look after.
- **Git is a save history; GitHub is the shared copy.** `git commit` saves a step on my Mac, and `git push` uploads it. Pushing is what updates the live site.
- **Secrets stay on my computer.** API keys live in `.env`, git ignores that file, and the build stops if a key ever shows up in the published files.
- **Tests let me change things safely.** One command checks everything first. If it fails, I don't publish.
- **Honest data beats more data.** If a price or end time is unknown, the site says so or leaves it out. Nothing shows until I've checked it.
- **Try the real thing.** Real events, the live site and a real phone showed me things the tests couldn't.
- **Small steps are easier to fix.** Each change had one purpose, so when something broke I knew where to look.

# Redesign

## Redesign 1 — Design tokens and the welcome scene

- **Branches.** `git switch -c redesign` made a parallel copy of the project. The live site is built from `main`, so friends keep the working version while I experiment on `redesign`.
- **Design tokens.** Colours, fonts, spacing and timings are named once at the top of `style.css` (like `--ink`). Change one line and the whole site follows.
- **Self-hosted fonts.** Two free fonts (Open Font License) live in `static/fonts` with their licences, so the page never asks another website for them. Together they're about 61 KB.
- **Drawing with code.** The skyline is inline SVG: shapes described as text. It's tiny and stays sharp on any screen.
- **Never hide the words.** The first version faded the headline in, and a screenshot caught it nearly invisible. Now the words only slide, so they can always be read.
- **Look at several sizes.** The first skyline looked fine on a phone but stopped short on a laptop.

## Redesign 2 — The desk and the 3-tap break

- **One number runs the scene.** The page stores the tap count (`data-taps="0"` to `"3"`), and the CSS decides what each number looks like: small crack, big cracks, smash. The JavaScript mostly just counts.
- **Colour flood with variables.** Every object uses a named colour like `--mug`. Breaking the laptop swaps the whole list from grey to bright, so the scene changes at once.
- **Drawing cracks.** A crack is a line with one long dash, hidden by sliding the dash out of view. Sliding it back makes the line look like it's being drawn.
- **Shards that fit.** The shards are cut along the same lines as the cracks (`clip-path` cuts a shape out of a box), so it looks like one screen breaking.
- **A real button.** The laptop is a `<button>`, so Enter, Space and screen readers work without extra code.
- **Reduced motion is its own design.** No shaking, shards or flying paper. The cracks just appear and the light fades in.
- **Freeze the action.** I paused the smash partway and took a screenshot. That showed light washing over the words, which is too quick to notice at full speed.

### Redesign 2b — Changes after my first look

- **Less text, more picture.** I asked for fewer words, so the jokes on the notes and emails became scribbles and bars. The scene says "too much work" without anyone reading it.
- **Light and shadow make things look real.** Each object now has a light side and a dark side (an SVG gradient) and a soft shadow underneath. The keys get wider towards you, which gives depth.
- **Pacing.** The wait after the smash went from 1.3 seconds to about half a second. A pause that feels nice once gets slow the second time.
- **Change your mind in place.** The results page has a mood switcher, so nobody has to start again to try another mood.
- **Sound from maths.** The Web Audio API makes sounds from waves: a square wave is the classic old video-game bleep, and filtered random noise sounds like glass. The old sound files are gone.
- **Measure what you can't hear.** A check of each sound's loudness showed two were nearly silent.
- **Don't let an animation hold the door.** The next screen waited for "animation finished", which arrives late on a slow device. Now a timer moves things on and the animation is only decoration.

### Redesign 2c — Second round of changes

- **"Only movies" was a real bug.** Reshuffle moves ideas I've already seen to the bottom. With 40 films and only about 5 other ideas per city, two new films always won the top spots, and on a phone the top is all you see. Now a mix has at most one film, shown last, and "Surprise me" includes walks and parks.
- **Copy the problem before fixing it.** A short script pressed "Reshuffle" 8 times for every city and mood. The pattern was obvious in one look, and the same script proved the fix.
- **A test can describe an old rule.** One test failed because I changed the rule on purpose. I updated the test to match, after checking that was really why.
- **Realism is mostly light.** The light comes from the window on the left, so every object is brighter on the left and its shadow falls to the right. Wood boards that spread towards you add depth.
- **What makes a sound pleasant.** Harsh square waves and deep thumps became smooth sine waves, soft key clicks and bells, with the very high sounds filtered out.

## Redesign 3 — City and mood on one screen

- **Three screens became one.** City, mood and plan type used to be three steps. Now city and mood share a screen, and plan type is tucked away and starts on "Surprise me". Fewer taps, same choices.
- **`<details>` is a free fold-away.** The browser opens and closes "Got something specific in mind?" by itself, keyboard included. No JavaScript needed.
- **A button that explains itself.** "Find my weekend" says what's missing ("Now pick a mood"). I used `aria-disabled` rather than `disabled`, so it can still be tapped and takes you to the missing choice.
- **Hide the join.** The glowing laptop screen and this page use the same gradient, so one seems to turn into the other.
- **Measure the fit.** On a short phone the button covered two moods. Shorter lines and tighter tiles for small screens fixed it, checked at five sizes.
- **Sound can fall asleep.** Safari can pause a page's sound (after switching tabs, for example). The site now wakes it, or starts a fresh one, before playing. The old version also passed my Safari-engine test, so I haven't proved this was the cause of the silence I noticed.
- **Say the state.** The speaker icon now says "Off" or "On", because each browser starts with sound off.

## Redesign 4 — Results

- **Show the answer first.** Four rows of options pushed the first idea almost off a phone screen. The mood switcher stayed, and the other three rows folded into "Fine-tune", which shows the current choices in one line.
- **One label colours the page.** The page's `<body>` gets `data-mood="squad"`, and the header, chips and cards all pick up that mood's two colours. Switching mood repaints everything.
- **Check which element a rule hits.** A faint box appeared because my background rule matched two elements with the same attribute. Writing `body[...]` fixed it.
- **Design the bad days too.** I faked each problem (offline, one match, nothing at all) to see its message. Offline opened scrolled to the bottom, because the focused button was down there, so I moved the button up.
- **Decoration must be safe to lose.** The sparkles play once, clean up after themselves, and never run with reduced motion. Nothing waits for them.
- **Don't make people start over.** "Change city" keeps the mood and plan already chosen.

## Redesign 5 — Vibration and final checks

- **Tiny buzzes.** `navigator.vibrate(15)` buzzes an Android phone for 15 thousandths of a second. iPhones don't offer this to websites, so the code checks first and quietly does nothing.
- **Check by script, then by eye.** A script looked at 5 screens at 6 sizes for sideways overflow, small buttons and controls with no name. Then I looked at all 30 pictures together, which shows things a script can't.
- **A number gave away a bug.** The desk page grew 8 pixels after the second tap, because a longer headline wrapped and nudged the laptop. Now space for two lines is always reserved.
- **Screen readers announce changes.** Two reshuffles in a row gave the same message, which may stay silent. An invisible space now makes each message different.
- **Read the brief again at the end.** Going through it line by line showed exactly what was left to do: vibration.

# Redesign v3

## v3 sample — Agree the look before building

- **A style sample is cheap to change.** I made one small page (the bunny, six cards and one finished card back) to react to before any real screens. Changing a drawing now takes minutes; changing it after ten steps takes days.
- **Keep experiments out of `/docs`.** The sample lives in `design/`, so it's never on the live site. I share only that folder over Wi-Fi, because the main folder also holds my secret `.env`.
- **Soft colours come from close neighbours.** Each card blends three related shades instead of one loud colour.
- **How a thrown card works.** It starts tiny in the bunny's hand, spins as it rises, then drops upright into its place with a small bounce. The cards leave 0.19 seconds apart, which makes it feel like dealing.
- **Inspired by, not copied from.** Famous cartoon characters are protected, so Pip has his own colours, clothes and face.

## v3 sample, round 2 — Dealer Pip, real scenes, no extra button

- **Cut the step that does nothing.** Flipping a card and then pressing "This one!" asked for the same decision twice. Now one click flips the card, zooms it up, shows the scene and moves on by itself. A tap skips the wait.
- **Reuse parts to draw fast.** One small "draw a friend" helper takes skin, hair, clothes and mood. Seven scenes share it, so everyone looks like they live in the same world and the files stay small.
- **Bend at the elbow.** Pip's forearm turns around his elbow point. With the pivot in the wrong place, his whole elbow dropped. Getting the pivot right is most of character animation.
- **One clock for linked animations.** The card's turn and the swap of its two sides used separate timers, so a slow device could show mirrored text. Now they share one timing.
- **Show the choices.** The old fold-out hid the activities and quietly chose "Surprise me". Now all six are on screen and nothing is chosen for you.

## v3 sample, round 3 — Pip recommends, you can say no

- **Recommend one thing, then offer the rest.** Every mood has one best activity with a big "Yes, let's do this". The others sit below, smaller. One clear pick is easier than six equal ones.
- **Check the pick is real.** Gurugram has no live music listed, so Main character offers stand-up there and says why. A recommendation must never lead to an empty page.
- **Surprise me means a mix for your mood**, not something random.
- **Ask late, not early.** If someone says yes before choosing a city, their choice is kept and the page simply asks "Nice. Which city?"
- **Patterns add detail cheaply.** Pip's pinstripes are one tiny repeating pattern laid over every piece of the suit.
- **Borrow the feeling, not the character.** Po belongs to DreamWorks, so he can't go on a public site. We kept what makes him fun (round, confident, silly) and drew our own tiger instead. He also fits Pip's world better than a human did.
- **Loud is not the same as confident.** The bright tiger looked like a clown. Pip quietly tipping his hat at dusk, in the page's own muted colours, says "main character" better. Reusing him also meant one new arm instead of a whole new character.
- **Quiet beats busy.** Pip's "old money" outfit came mostly from taking things away: no stripes, gold chain, feather or two-tone shoes. Plain colours (navy, cream, stone, brown) and one nice texture, the cable-knit, do the work. Because he's one shared drawing, every scene changed at once.

## v3 sample, round 4 — Tap it, see it big

- **Show the result of a tap where people are looking.** A tapped activity used to get only a thin border. Now it grows into the big frame, and the old pick moves down to the small cards.
- **FLIP animation:** note where the small card was, put the big one in its final place, then animate from the old spot to the new one. Only position and scale change, so it stays smooth on phones.
- **Don't carry a "yes" over to something else.** If someone agreed to live music and then picked a city with none, the page says so and asks again.
- **One character, two looks.** The dealer Pip has his own body and face, but shares the hat, hands and cards with the others.

## v3 build — The real site

- **Stages in the address bar.** Each screen has its own ending (`#moods`, `#plans`, `#ideas`). Changing it doesn't reload the page, and the Back button works for free.
- **Draw in colour, then turn it down.** The office is drawn once, in full colour. A CSS `grayscale` filter makes it look tired, and removing the filter *is* the colour burst.
- **Let the pivot do the acting.** Pip's hammer arm turns around his shoulder. My first wave swung too far and hid his face, so the angle range is smaller now.
- **Settings in one place.** Moods, activities and Pip's reasons live in `config.py`. Python writes them into the page, so there's no second copy to forget.
- **Work out what's available, don't list it by hand.** The page asks the picker "does this city have any live music this weekend?" before showing the card.
- **An invisible element can still take up space.** A hidden drawing took the first column of the laptop layout and pushed everything out of place.
- **Measure sounds.** A script played each sound silently and reported its loudness and pitch. The "volume safety" tool (a compressor) was making the hammer quieter, so I removed it.
- **`no-cors` in plain words.** Google won't let my page read its reply, so the page can't see "got it". It only knows if the message couldn't be delivered. No error means sent.
- **Never trust a public address.** Anyone can send anything to the feedback link, so the script checks it all again: known answers only, 200 characters, no spreadsheet formulas, 120 an hour. A hidden box catches simple robots.
- **Optional parts must fail quietly.** A missing or mistyped counter code switches that feature off. It never breaks the build.
- **Test a pretend version first.** I ran a fake feedback server that accepted one message and dropped the next, to see both endings before using the real one.

## More options — Five ideas, every time

- **Code can't invent places.** The site looked thin because the data was thin: one board-game café per city. Better rules helped, but the real fix was researching 59 places and publishing only the ones that passed a check.
- **Fill gaps honestly.** Exact matches first, then a short list of related categories, labelled "Also fits". The line on top says how many are spot on.
- **Remember everything shown, not just the last set.** Shuffle used to forget after one go, so old ideas came back quickly. Now it keeps a list, and starts again only when the real matches run out.
- **Two copies of a rule need one referee.** The picker exists in Python and JavaScript. The same random test cases run through both, so they can't drift apart.
- **Two moods, one answer = one mood too many.** Cozy mode and Brain: fried both said "movie". Cozy mode now says cafés, and a test fails if two moods ever share a best pick.
- **Flip, don't swap.** The FRIDAY sign turns to WEEKEND by squashing to zero width, changing sides, then widening again (`scaleX`).
- **A link that opens isn't proof.** A Google Maps search link opens for anything. Opening each one showed places that articles still recommend but Maps marks as closed. 51 of 59 passed.
