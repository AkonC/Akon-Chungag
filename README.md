# Akon-Chungag

Personal website (`index.html`) and **Circuit Path** (`learn/`).

## Circuit Path

A study app for 18 engineering, maths and programming subjects, in short game-like lessons. Each lesson mixes quick explanations, something live to play with (a circuit with switches, LEDs and op amps, a graph or a logic-gate diagram you adjust with sliders, switches and buttons), and questions with hints and worked solutions. It also has XP, a daily streak and a Practice round for each unit. Progress is saved in your browser.

The home screen lists the subjects in four groups: Foundations, Core, Advanced and Programming. Right now twelve subjects have a playable first unit of 3 lessons: Circuit Analysis (voltage & current, Ohm's law, power), Calculus I (limits, the derivative as a slope, the power rule), Calculus II (Riemann sums, the fundamental theorem, geometric series), Calculus III (vectors, level curves, partial derivatives), Physics (position & velocity graphs, projectile motion, Newton's second law), Digital Logic (AND, OR and NOT; NAND, XOR and truth tables; De Morgan's laws), Computer Architecture (bits, bytes and hex; the half and full adder; fetch, decode, execute), Electronics (parts and symbols; LEDs and the current-limiting resistor; series vs parallel bulbs), Embedded Systems (logic levels; a GPIO pin driving an LED; pull-up resistors), Semiconductors (band gap; doping; the diode's I–V curve), Analog Electronics (dividers and loading; the inverting op amp; the RC low-pass filter) and Power Electronics (efficiency; linear vs switching regulators; the buck converter). Each of the other 6 subjects gets a starter unit of 3 lessons next.

Lessons live in `learn/subjects/`, one file per subject. Each lesson is based on free textbooks (such as Kuphaldt's *Lessons In Electric Circuits*, Fiore's electronics texts, Valvano's embedded-systems book and OpenStax) and lists the sections it draws on at its end. The lesson text is written fresh, not copied. Fact-check records are in `docs/superpowers/factchecks/`.

### Open it

- **GitHub Pages:** in the repo's Settings → Pages, choose "Deploy from a branch" and pick the branch. The app is then at `https://<user>.github.io/Akon-Chungag/learn/`.
- **On your computer:** from the repo folder run `python3 -m http.server`, then open <http://localhost:8000/learn/>. Opening `learn/index.html` straight from disk won't work, because browsers block the app's modules from `file://`.

### Tests

- Unit tests (Node 22+, no install needed): `cd learn && npm test`
- Browser smoke test (needs Playwright with Chromium): `node learn/tests/e2e/smoke.mjs`. Set `SMOKE_SHOTS=/some/folder` to also save screenshots.

Every lesson is checked automatically. Answers are computed by code from the same values the question shows (never typed in by hand), each question is run with 25 sets of random values, every circuit is solved at each slider's extremes, and every slider goal is confirmed to be reachable.
