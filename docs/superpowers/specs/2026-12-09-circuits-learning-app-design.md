# Circuit Path — design

A personal study app for Akon's Circuits I course, built in the format of
*Ohmie: Learn Electronics*. ("Circuit Path" is a working name; Akon can
rename it.)

## Intent

Akon is an EE student at Temple taking the first course of the ECE
sequence: DC and AC circuits with R, L and C, op amps, KVL/KCL, phasors,
complex impedance, AC power, and Thevenin/Norton equivalents. They want an app
like Ohmie to learn and practice those topics: short, game-like lessons
with live circuit simulations, XP, streaks and hints.

It's for their own use only. Success is that they open it between classes,
finish a lesson in a few minutes, and come out understanding the concept
well enough to do the homework and exams.

**Copying rule:** copy how Ohmie works (the lesson format, the live
circuits, XP, streaks, hints). Do not copy its name, logo, mascot, art,
screens or lesson text. The lessons are written fresh for this course.

## Goals

- Lessons covering all nine units of the course (curriculum below).
- Each lesson is short: 6–8 steps, about 3–5 minutes.
- Live circuit simulations inside lessons. They respond instantly to
  sliders and switches, with readouts and animations.
- Questions in lessons: multiple choice, typed numeric answers, and
  "do it on the circuit" tasks (e.g. "set R so the current is 2 mA").
- XP, a daily streak, a lesson path showing progress, and a hint button on
  every question.
- A **Practice** button per unit that replays that unit's questions with
  fresh numbers, so they can drill before an exam.
- Works in a phone browser and a laptop browser. Progress is saved on the
  device.

## Non-goals

- Accounts, logins, syncing between devices.
- Payments, a "Pro" tier, ads.
- An AI tutor or AI-generated questions. Hints are written in advance.
- A native iPhone/Android app.
- A free-form circuit editor (drag-and-drop building of any circuit).
- Leaderboards or social features.

## Anti-goals (it fails if…)

- **It marks a right answer wrong, or teaches wrong physics.** Every
  expected answer must be computed by code from the circuit's values, never
  typed in by hand.
- It looks like Ohmie, or uses its name, art or wording.
- Lessons turn into walls of text. Each explain step is at most about
  three short sentences, and every lesson includes a live circuit.
- It punishes mistakes in a way that blocks learning (no "hearts" or lives
  that lock you out).

## Constraints

- Plain HTML, CSS and JavaScript. No framework, no build step, no npm
  dependencies for the app itself.
- Static files only, so it can be served by GitHub Pages from this repo.
- Lives in its own folder (`learn/`) and must not break the existing
  personal site at `/index.html`.
- No requests to other sites: no CDN scripts, no web fonts (system fonts
  only). An offline mode (service worker) is not required for v1.
- Mobile first: big tap targets, readable at 375 px wide, and it also looks
  right on a laptop.

## Approaches considered

1. **Plain web app (chosen).** Same technology as Akon's existing site,
   nothing to install, opens on phone and laptop, can be hosted on GitHub
   Pages. Akon picked this one.
2. **React app with a build step.** Tidier structure for a very large app,
   but it adds tooling and setup that a one-person study tool doesn't need.
3. **Native iPhone app, like Ohmie itself.** Ruled out: it needs a Mac,
   Xcode and an Apple developer account, and can't be built or tested here.
4. **AI-generated questions and tutor.** Ruled out: it needs an API key, a
   server and per-use costs, and it could mark correct answers wrong.

Along the way two other formats were discussed: a pure practice-problem
generator, and a visual "explore" sandbox per unit. Akon chose to stay
close to Ohmie's format. That format covers both: lessons are built around
live visuals, and every unit has a Practice mode.

## What Akon sees

### Home: the lesson path

```
┌──────────────────────────────────────────┐
│ Circuit Path            🔥 4    ⭐ 860 XP │
├──────────────────────────────────────────┤
│ UNIT 2 · KVL & KCL          ▓▓▓▓░░  2/3  │
│        ✓ KCL at a node                   │
│        ✓ KVL around a loop               │
│        ▶ Series, parallel & dividers ←   │
│                         [ Practice ]     │
│ UNIT 3 · Nodal & mesh       ░░░░░░  0/3  │
│        ○ Node voltages                   │
│        ...                               │
└──────────────────────────────────────────┘
```

- Units are listed in course order, each with its lessons and a progress
  bar.
- The next lesson is highlighted, but **every lesson can be opened**, with
  nothing locked. (They need to jump to whatever the next exam covers.)
- Completed lessons show a check and can be replayed.

### A lesson

One step per screen, a progress bar at the top, and an ✕ to leave.

```
┌──────────────────────────────────────────┐
│ ✕  ▓▓▓▓▓▓▓▓░░░░░░░░                       │
│                                          │
│   Drag R until the current is 2 mA.      │
│                                          │
│     ┌──[ 10 V ]──/\/\/\──┐   → → →       │
│     └────────────────────┘   (moving     │
│                               dots)      │
│   R ━━━━━●━━━━━  5.0 kΩ     I = 2.00 mA  │
│                                          │
│   [ 💡 Hint ]                [ Check ]   │
└──────────────────────────────────────────┘
```

Step types:

| Type | What it is |
|---|---|
| `explain` | Short text plus a diagram or small animation. "Continue" button. |
| `sim` | A live circuit with controls. Free play, or an optional goal ("get I to 2 mA") that must be met to continue. |
| `choice` | A question with 2–4 options, optionally with a circuit or plot. |
| `numeric` | A question with a typed answer. Values are randomized within sensible ranges each time the lesson runs. |
| `sim-task` | Like `sim`, but the goal is graded as a question (counts for XP). |

After **Check**:
- Correct: green banner with the XP gained and a one-line "why".
- Wrong: red banner with a short explanation of the mistake and the worked
  steps. They can try again (fewer XP), or continue.
- **Hint**: shows the question's pre-written hint (the first step of the
  method, never the answer).

At the end of the lesson, a summary screen shows XP earned, accuracy and the
streak (with a little celebration when the streak goes up).

### Practice

Practice is per unit. It strings together about 8 of that unit's graded
questions (`choice`, `numeric`, `sim-task`) with fresh random values. It
uses the same banners and hints, and earns XP.

## Gamification rules (proposed)

- +10 XP for a question right on the first try, +5 on a later try.
- +20 XP for finishing a lesson. +10 for finishing a Practice round.
- **Streak:** consecutive calendar days (local time) with at least one
  lesson or Practice round finished. Missing a day resets it to 0.
- All of it is stored in `localStorage`. There's a "reset progress" option
  in a small settings menu.

## Answers and grading

- **Numbers:** accept SI prefixes (`p n u µ m k M G`), so `4.7k` = 4700 and
  `2.2m` = 0.0022. A trailing unit is ignored (`4.7 kΩ`, `3V`). Correct if
  within 1% relative error, or within a tiny absolute tolerance for answers
  near zero.
- **Complex/phasor answers:** accept polar (`5∠30`, `5<30`, `5 /_ 30`) and
  rectangular (`4.33+2.5j`, `4.33+2.5i`, `-3-4j`). Angles in degrees. Both
  magnitude and angle are checked (1% on magnitude, ±1° on angle). Angles
  are compared modulo 360°.
- **Conventions:** passive sign convention. Questions always say whether a
  sinusoidal value is **peak** or **rms**, so either textbook convention
  for AC power is unambiguous.
- Expected answers are always computed by the simulation code from the
  same values shown in the circuit.

## Visuals

- **Schematics:** SVG, standard US symbols (zigzag resistor, battery and
  source circles, capacitor plates, inductor coils, op-amp triangle,
  ground). Component values are labelled next to each part.
- **Current animation (DC):** dots move along wires in the direction of
  conventional current, at a speed proportional to the current.
- **Optional overlays:** node voltages as colors, voltage "height" around
  a loop (KVL), current arrows at a node (KCL), mesh loops.
- **Plots:** hand-drawn SVG or canvas line plots (no chart library).
  Sine waves, RC/RL curves with a τ marker, v(t)/i(t)/p(t) together.
- **Phasor diagram:** a rotating arrow on the complex plane whose
  projection traces the sine wave beside it. Phasor addition is shown
  tip to tail.
- **Look:** Akon's own style, matching their personal site (dark navy
  background, sky-blue accent, rounded cards), with green and red for
  right and wrong. Friendly and uncluttered.

## Curriculum (v1)

Nine units and 28 lessons. Titles are a starting point; the builder can
merge or split lessons as the content demands.

1. **Basics:** Voltage & current · Ohm's law · Power
2. **KVL & KCL:** KCL at a node · KVL around a loop · Series, parallel &
   dividers
3. **Nodal & mesh:** Node voltages · Nodal analysis · Mesh analysis
4. **Thevenin & Norton:** The equivalent-circuit idea · Finding V_th and
   R_th · Norton & source transformation · Maximum power transfer
5. **Op amps:** Ideal op-amp rules · Inverting & non-inverting ·
   Summing, difference & saturation
6. **Capacitors & inductors:** The capacitor · The inductor · RC/RL
   transients and τ
7. **Phasors:** Sinusoids (amplitude, frequency, phase) · The rotating
   phasor · Complex numbers, polar & rectangular
8. **Impedance & AC analysis:** Impedance of R, L, C vs frequency ·
   Series/parallel impedance & AC dividers · AC nodal and Thevenin
9. **AC power:** Instantaneous & average power · Complex power & the power
   triangle · Power factor correction

**Build order:** unit by unit, in course order. Each unit should be
usable as soon as it's done, so Akon can start studying before all nine
exist.

## How it's built (direction for the builder)

- **Circuit math:** a small solver using modified nodal analysis (MNA)
  that handles DC and AC (complex) circuits described as data: resistors,
  sources, capacitors and inductors as impedances, and an ideal op amp.
  First-order RC/RL transients use the closed-form formulas. Op-amp
  saturation clamps the output at the supply rails. One solver means the
  same circuit data drives the drawing, the readouts and the answer key.
- **Lessons as data:** each lesson is a JS module or object listing its
  steps, circuits, value ranges, questions, hints and worked-solution
  templates. A lesson player renders them. Adding a lesson should mean
  writing content, not new UI code.
- **Suggested layout:** `learn/index.html`, `learn/css/`, `learn/js/`
  (solver, schematic renderer, plots, answer parser, lesson player,
  progress store), `learn/lessons/` (one file per unit).
- **Tests:** unit tests for the solver, the answer parser and the XP and
  streak rules, run with Node's built-in test runner (no dependencies).
  Check each finished unit visually in a real browser at phone and laptop
  sizes.

## Left to the builder

- Exact screen layout, spacing, animation timing and the wording of
  lesson text (within the limits above).
- How schematics are laid out (grid coordinates, hand-placed per circuit).
- Value ranges for randomized questions, as long as the answers come out
  to sensible numbers.
- File and module structure beyond the suggestion above.

## Calls made without Akon's input (to check)

- Working name "Circuit Path".
- No locked lessons and no hearts/lives.
- Per-unit Practice mode included (they earlier said they wanted it for
  practice).
- Pre-written hints instead of an AI "ask" feature.
- Look based on their personal site's colors.
- Lives in `learn/`. A link from the personal site's "Project One" card
  is added only if they want it.
- Hosting: GitHub Pages has to be turned on in the repo's settings, which
  Akon does themselves.
