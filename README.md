# Akon-Chungag

Personal website (`index.html`) and **Circuit Path** (`learn/`).

## Circuit Path

A study app for Circuits I in short, game-like lessons. Each lesson mixes quick explanations, live circuits you can adjust with sliders, and questions with hints and worked solutions. It also has XP, a daily streak and a Practice round for each unit. Progress is saved in your browser.

Right now Unit 1 (Basics: voltage & current, Ohm's law, power) is ready. Units 2–9 are coming.

### Open it

- **GitHub Pages:** in the repo's Settings → Pages, choose "Deploy from a branch" and pick the branch. The app is then at `https://<user>.github.io/Akon-Chungag/learn/`.
- **On your computer:** from the repo folder run `python3 -m http.server`, then open <http://localhost:8000/learn/>. Opening `learn/index.html` straight from disk won't work, because browsers block the app's modules from `file://`.

### Tests

- Unit tests (Node 22+, no install needed): `cd learn && npm test`
- Browser smoke test (needs Playwright with Chromium): `node learn/tests/e2e/smoke.mjs`. Set `SMOKE_SHOTS=/some/folder` to also save screenshots.

Every lesson is checked automatically. Answers are computed by code from the same values the question shows (never typed in by hand), each question is run with 25 sets of random values, every circuit is solved at each slider's extremes, and every slider goal is confirmed to be reachable.
