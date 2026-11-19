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
