# Akon-Chungag

Personal website (`index.html`) and **Circuit Path** (`learn/`).

## Circuit Path

A study app for 18 engineering, maths and programming subjects, in short game-like lessons. Each lesson mixes quick explanations, something live to play with (a circuit with switches, LEDs and op amps, a graph, a logic-gate diagram, or a program you step through line by line), and questions with hints and worked solutions. Python lessons also have small coding tasks that run in the browser. It also has XP, a daily streak and a Practice round for each unit. Progress is saved in your browser.

The home screen lists the subjects in four groups: Foundations, Core, Advanced and Programming. All 18 subjects have a playable first unit of 3 lessons: Circuit Analysis (voltage & current, Ohm's law, power), Calculus I (limits, the derivative as a slope, the power rule), Calculus II (Riemann sums, the fundamental theorem, geometric series), Calculus III (vectors, level curves, partial derivatives), Physics (position & velocity graphs, projectile motion, Newton's second law), Digital Logic (AND, OR and NOT; NAND, XOR and truth tables; De Morgan's laws), Computer Architecture (bits, bytes and hex; the half and full adder; fetch, decode, execute), Electronics (parts and symbols; LEDs and the current-limiting resistor; series vs parallel bulbs), Embedded Systems (logic levels; a GPIO pin driving an LED; pull-up resistors), Semiconductors (band gap; doping; the diode's I–V curve), Analog Electronics (dividers and loading; the inverting op amp; the RC low-pass filter), Power Electronics (efficiency; linear vs switching regulators; the buck converter), Python (print and variables; maths and Ohm's law; if and for), C++ (a first program; int and double; loops and functions), Robotics (sensors, motors and gearing; a two-link arm's forward kinematics; P control), RF & Wireless (frequency and wavelength; dB and dBm; AM and FM), AI & Machine Learning (fitting a line; gradient descent; a linear classifier) and PCB Design (a board's layers; trace resistance; from schematic to layout). Ten subjects also have a playable second unit: Circuit Analysis (Kirchhoff's voltage law; Kirchhoff's current law; series-parallel circuits), Electronics (the diode as a one-way valve; LED colours and resistor power; LEDs in series or parallel), Semiconductors (the depletion region; bias and breakdown; the Zener regulator), Analog Electronics (diode models; clippers; clampers), Power Electronics (the boost converter; power in, power out; the inverting buck-boost), Digital Logic (Boolean rules; simplifying circuits; Karnaugh maps), Computer Architecture (two's complement; subtraction and overflow; inside the ALU), Embedded Systems (the SysTick timer; accurate delays; PWM), Python (lists; looping over a list; building lists) and C++ (if and else; else if and logical operators; while loops and tables). Later units in each subject are marked "Coming soon".

Python coding tasks run with Pyodide, which the app loads from the jsDelivr CDN the first time a coding step opens (about 10 MB). Where it can't load (offline, or inside the claude.ai preview, which blocks it), each coding task turns into a question instead, so every lesson can still be finished. C++ lessons don't compile code in the browser: you read and trace programs instead.

Lessons live in `learn/subjects/`, one file per subject. Each lesson is based on free textbooks (such as Kuphaldt's *Lessons In Electric Circuits*, Fiore's electronics texts, Valvano's embedded-systems book, OpenStax, Downey's *Think Python* and *Think C++*, Steer's *Microwave and RF Design*, *Dive into Deep Learning*, and Lynch & Park's *Modern Robotics*, which is cited but never copied) and lists the sections it draws on at its end. The lesson text is written fresh, not copied. Fact-check records are in `docs/superpowers/factchecks/`.

### Open it

- **GitHub Pages:** in the repo's Settings → Pages, choose "Deploy from a branch" and pick the branch. The app is then at `https://<user>.github.io/Akon-Chungag/learn/`.
- **On your computer:** from the repo folder run `python3 -m http.server`, then open <http://localhost:8000/learn/>. Opening `learn/index.html` straight from disk won't work, because browsers block the app's modules from `file://`.

### Tests

- Unit tests (Node 22+, no install needed): `cd learn && npm test`
- Browser smoke test (needs Playwright with Chromium): `node learn/tests/e2e/smoke.mjs`. Set `SMOKE_SHOTS=/some/folder` to also save screenshots.

Every lesson is checked automatically. Answers are computed by code from the same values the question shows (never typed in by hand), each question is run with 25 sets of random values, every circuit is solved at each slider's extremes, and every slider goal is confirmed to be reachable. Every code listing is run too: Python with `python3` and C++ with `g++` (when they are installed), so each output shown in a lesson is the real output.
