# Akon-Chungag

Personal website (`index.html`) and **Circuit Path** (`learn/`).

## Circuit Path

A study app for 18 engineering, maths and programming subjects, in short game-like lessons. Each lesson mixes quick explanations, something live to play with (a circuit, a graph or a logic-gate diagram you adjust with sliders, switches and buttons), and questions with hints and worked solutions. It also has XP, a daily streak and a Practice round for each unit. Progress is saved in your browser.

The home screen lists the subjects in four groups: Foundations, Core, Advanced and Programming. Right now seven subjects have a playable first unit of 3 lessons: Circuit Analysis (voltage & current, Ohm's law, power), Calculus I (limits, the derivative as a slope, the power rule), Calculus II (Riemann sums, the fundamental theorem, geometric series), Calculus III (vectors, level curves, partial derivatives), Physics (position & velocity graphs, projectile motion, Newton's second law), Digital Logic (AND, OR and NOT; NAND, XOR and truth tables; De Morgan's laws) and Computer Architecture (bits, bytes and hex; the half and full adder; fetch, decode, execute). Each of the other 11 subjects gets a starter unit of 3 lessons next.

Lessons live in `learn/subjects/`, one file per subject. Each lesson is based on free textbooks (such as Kuphaldt's *Lessons In Electric Circuits* and OpenStax) and lists the sections it draws on at its end. The lesson text is written fresh, not copied. Fact-check records are in `docs/superpowers/factchecks/`.

### Open it

- **GitHub Pages:** in the repo's Settings → Pages, choose "Deploy from a branch" and pick the branch. The app is then at `https://<user>.github.io/Akon-Chungag/learn/`.
- **On your computer:** from the repo folder run `python3 -m http.server`, then open <http://localhost:8000/learn/>. Opening `learn/index.html` straight from disk won't work, because browsers block the app's modules from `file://`.

### Tests

- Unit tests (Node 22+, no install needed): `cd learn && npm test`
- Browser smoke test (needs Playwright with Chromium): `node learn/tests/e2e/smoke.mjs`. Set `SMOKE_SHOTS=/some/folder` to also save screenshots.

Every lesson is checked automatically. Answers are computed by code from the same values the question shows (never typed in by hand), each question is run with 25 sets of random values, every circuit is solved at each slider's extremes, and every slider goal is confirmed to be reachable.
