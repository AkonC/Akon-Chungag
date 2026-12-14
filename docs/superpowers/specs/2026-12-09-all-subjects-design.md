# Circuit Path: 18 subjects — design

Extends the Circuit Path app (`learn/`, see
`2026-12-09-circuits-learning-app-design.md`) from one course into 18 subjects,
each starting with a short **starter course**, in the format of Ohmie: Learn
Electronics.

## Intent

Akon wants the app to cover the same breadth of subjects Ohmie does, not only
their Circuits I course. They chose **breadth first**: every subject appears
right away with a starter course of about 3 lessons, and subjects get deepened
later based on what Akon actually uses. Success: the home screen shows all 18
subjects, every one of them has playable lessons with something to interact
with, and it all feels like one app.

**Copying rule (unchanged):** copy the format and the subject list. Our own name,
look, level names and lesson text. No Ohmie name, logo, art, screens or wording.

## Goals

- 18 subjects, grouped by level on a new home screen.
- Every subject: one starter unit of 3 lessons (6–8 steps each, at least one
  interactive step per lesson), a Practice round, and 2–5 "Coming soon" unit
  titles showing where the subject goes next.
- Circuit Analysis is the existing course: its Unit 1 is its starter, Units 2–9
  stay "Coming soon".
- Four interactive engines (one exists, three are new) that lessons reuse.
- XP, streak, hints, worked solutions, banners: all as today, across subjects.

## Non-goals

- Full-depth courses for any subject (later rounds).
- Accounts, sync, payments, ads, AI tutor, leaderboards (unchanged).
- Compiling or running C++ in the browser.
- 3D graphics (Calculus III uses 2D views: level curves, slices, projections).
- A free-form circuit / logic / code editor beyond what a step asks for.

## Anti-goals

- A wrong answer key or wrong science/maths in any subject. Every computed
  answer comes from code; every code exercise's expected output is produced by
  actually running the reference solution in the content tests (CPython for
  Python, g++ for C++).
- Subjects that are only text and multiple choice: each lesson needs a live,
  interactive step.
- Losing the progress Akon already has in the preview.

## Constraints

- All of the original constraints, with one exception: **Python lessons may load
  the Pyodide runtime from `cdn.jsdelivr.net/pyodide/`** (allowed by both GitHub
  Pages and the claude.ai viewer). It loads only when a Python code step opens,
  never on the home screen or other subjects. If it can't load (offline), the
  step says so and lets the student continue without XP.
- Plain HTML/CSS/JS, no build step. Phone first, 320 px minimum.
- Hash routes stay plain names (`#home`, `#subject-<id>`, `#lesson-<id>`,
  `#practice-<unitId>`).
- Existing saved progress (lesson ids `u1-l1`…`u1-l3`, XP, streak) must carry
  over.

## Approaches considered

1. **Extend the existing app (chosen).** Subjects become a level above units;
   the lesson player, XP, streak, banners and circuit engine are reused; new
   engines plug into the same "sim" step. Only sensible option.
2. A separate app per subject: rejected, it repeats the same work 18 times and
   splits XP and streak.
3. Generate lesson content with an AI at runtime: rejected (key, server, cost,
   and it could teach wrong things).

Depth was chosen by Akon from three options (starter for all 18 / one subject at
full depth at a time / their classes first): **starter for all 18**.

## Subjects and levels

Level names are ours. Subject order within a level is the display order.

| Level | Subjects |
|---|---|
| **Foundations** | Electronics · Embedded Systems |
| **Core** | Semiconductors · Physics · Digital Logic · Computer Architecture · PCB Design · Robotics · RF & Wireless |
| **Advanced** | Circuit Analysis · Analog Electronics · Power Electronics · Calculus I · Calculus II · Calculus III · AI & Machine Learning |
| **Programming** | Python · C++ |

## What Akon sees

### Home: subject picker

```
┌──────────────────────────────────────────┐
│ Circuit Path            🔥 4    ⭐ 860 XP │
├──────────────────────────────────────────┤
│ Continue: Ohm's law (Circuit Analysis) ▶ │
│                                          │
│ FOUNDATIONS                              │
│ ┌──────────┐ ┌──────────┐                │
│ │ [icon]   │ │ [icon]   │                │
│ │Electronics│ │Embedded  │               │
│ │ ▓▓░░ 1/3 │ │ ░░░ 0/3  │                │
│ └──────────┘ └──────────┘                │
│ CORE                                     │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐   │
│ ...                                      │
└──────────────────────────────────────────┘
```

- Tiles in a responsive grid (2 columns on phones, more on wider screens), each
  with a simple line icon of our own (inline SVG), title, and starter progress.
- A "Continue" row at the top jumps to the next unfinished lesson in the most
  recently played subject (hidden until something has been played).
- Tap a tile → the **subject page**: today's lesson path (units, lessons, ✓/▶/○,
  Practice, "Coming soon" units), with a back arrow to the picker.

### Lessons

Same player, banners and end screen as today. "Next lesson" stays within the
subject.

## Engines (the interactive parts)

All engines plug into the existing `sim` / `sim-task` step types through a
`kind` field on the Sim (`'circuit'` is the default, so existing lessons don't
change). Every engine follows the same contract: controls → a computed `state`
→ drawing + readouts, and goals are `check(state, ctrl, vals)`.

1. **Circuit** (exists). Add: a **switch** (open/closed), an **LED/diode** with a
   fixed forward voltage (on/off solved by trying "on" and dropping it if its
   current would be negative), and an **ideal op amp** (with output clamped to
   its supply rails). Scale the solver's singular-matrix threshold to the
   matrix (a review recommendation) before adding these.
2. **Scene** (new). The lesson supplies `draw(ctrl, vals) → shapes` in world
   coordinates plus an optional axes box: line, polyline, polygon/area, circle,
   rect, arrow, text, and a `plot` helper for y = f(x). This one engine serves
   graphs (calculus, RF waves, diode curves, AI fits, controller responses),
   physics (projectiles, forces), robot arms, PCB diagrams and memory/CPU
   pictures. Control types: range slider (as now), toggle, and a **step button**
   (a counter, for "take one gradient-descent step" or "next clock cycle").
3. **Logic** (new). Combinational gates (AND, OR, NOT, NAND, NOR, XOR) drawn as
   standard symbols; inputs are tappable toggles, outputs are lamps; wires
   colour by value. `state` = every signal's value. Truth-table display helper.
   No flip-flops in the starter courses.
4. **Code** (new step type `code`). Python: an editor box (a plain monospace
   textarea with tab-to-indent), Run, output pane; graded by comparing stdout
   (trailing whitespace ignored) with the expected output, or by named checks.
   C++: no execution; C++ lessons use multiple choice ("what does this print?"),
   numeric answers, and a new **`text` answer** (fill in a blank, compared with
   a list of accepted answers after trimming).

## Starter courses (proposed topics; the builder may adjust within each subject)

Three lessons each. Engine in brackets.

| Subject | Lesson 1 | Lesson 2 | Lesson 3 |
|---|---|---|---|
| Electronics | Parts & symbols: battery, resistor, switch, LED [circuit] | LEDs and the current-limiting resistor [circuit] | Series vs parallel bulbs [circuit] |
| Embedded Systems | Digital signals: HIGH, LOW and logic thresholds [scene] | A GPIO pin driving an LED [circuit] | Reading a button: pull-up resistors [circuit] |
| Semiconductors | Conductors, insulators, semiconductors (band gap) [scene] | Doping: n-type and p-type [scene] | The diode I–V curve [scene] |
| Physics | Position and velocity graphs [scene] | Projectile motion [scene] | Newton's second law, F = ma [scene] |
| Digital Logic | AND, OR, NOT [logic] | NAND, XOR and truth tables [logic] | De Morgan's laws [logic] |
| Computer Architecture | Bits, bytes and hex [scene] | Adding binary: the half and full adder [logic] | Fetch–decode–execute [scene, step button] |
| PCB Design | What's on a board: layers, traces, pads, vias [scene] | Trace resistance, R = ρL/A [scene] | From schematic to layout [scene] |
| Robotics | Sensors and actuators [scene] | A two-link arm: forward kinematics [scene] | Feedback: a proportional controller [scene] |
| RF & Wireless | Frequency and wavelength, λ = c/f [scene] | Decibels: dB and dBm [scene] | AM and FM [scene] |
| Circuit Analysis | (existing Unit 1: voltage & current, Ohm's law, power) | | |
| Analog Electronics | Voltage dividers and loading [circuit] | The inverting op-amp amplifier [circuit] | The RC low-pass filter [scene] |
| Power Electronics | Power and efficiency [circuit] | Linear vs switching regulators [scene] | The buck converter: Vout = D·Vin [scene] |
| Calculus I | Limits [scene] | The derivative as a slope [scene] | The power rule [scene] |
| Calculus II | Area under a curve: Riemann sums [scene] | The fundamental theorem: area and antiderivative [scene] | Geometric series [scene] |
| Calculus III | Vectors: components and magnitude [scene] | Functions of two variables: level curves [scene] | Partial derivatives [scene] |
| AI & Machine Learning | Fitting a line: what a model is [scene] | Gradient descent [scene, step button] | A perceptron classifier [scene] |
| Python | print and variables [code] | Maths in Python: Ohm's law [code] | if and for [code] |
| C++ | Anatomy of a program [text/choice] | Types: int vs double [text/choice] | Loops and functions [text/choice] |

## Data model changes

- `Subject = { id, title, level, icon, units: Unit[] }` in
  `learn/subjects/<id>.js`, registered in `learn/subjects/index.js`.
- Ids are globally unique and prefixed by subject: unit `py-u1`, lesson
  `py-u1-l2`. Circuit Analysis uses prefix `ca` (`ca-u1-l1`); the progress store
  migrates saved `u1-lN` ids to `ca-u1-lN` once, keeping XP and streak.
- `Sim.kind: 'circuit' | 'scene' | 'logic'` (default `'circuit'`).
- New step type `code`; new step type `text` (`accept: string[]`,
  `caseSensitive?: boolean`), a fill-in-the-blank answer.
- The progress store also remembers the last lesson played (for the
  "Continue" row). Old `#lesson-u1-lN` links open `ca-u1-lN`.
- Practice draws from choice, numeric, text and sim-task steps. Code steps
  are left out of Practice (they need the Python runtime).
- A subject whose starter isn't built yet shows its tile with "Coming soon"
  until its build step lands.

## Quality checks

- The existing content test runs over **every subject**: structure, 25 seeds
  per question, formatted answers accepted, circuits solvable at slider
  extremes, slider grids ≤ 40 steps, goals reachable and not met at start.
- Scene and logic goals are checked for reachability the same way (sweep the
  first control; for toggles, all combinations).
- Python code steps: the test runs each step's reference solution with `python3`
  and requires its stdout to equal the step's expected output; the student's
  starter code must **not** already pass.
- C++ steps: the test compiles each program shown in a question with `g++` and
  checks that the answer key matches the real output.
- If `python3` or `g++` is missing on the machine running the tests, those
  checks are skipped with a printed notice instead of failing.
- Smoke test: opens every subject page and plays one lesson per engine.
- Every lesson cites at least one textbook section (see Sources); the content
  test fails a lesson without one.

## Sources (free textbooks)

Lessons are grounded in free textbooks, not memory.

- **Data:** every lesson has `sources: [{ title, where, url }]`, where `where`
  names the chapter or section. The lesson's end screen lists them under
  "Based on", as links that open in a new tab.
- **Facts follow the book:** definitions, units, notation and sign conventions
  come from the cited section. Where books differ, the course uses the
  engineering convention and says so (e.g. Kuphaldt's *Lessons In Electric
  Circuits* uses electron flow; the course uses conventional current, as most
  engineering books do).
- **Our own words:** no copied sentences, figures or problems. Question numbers
  are generated and checked by our own tests. This also keeps us inside the
  NonCommercial and NoDerivatives licenses below; the app is personal and
  non-commercial.
- **Simplifications are said out loud** in the lesson, e.g. "we treat this
  bulb as a fixed 100 Ω resistor".
- **Fact-check per stage:** each build stage's plan ends with a fact-check
  task. Read each cited section from the book itself, list every factual claim
  in that stage's lessons with the quote that supports it, fix mismatches, and
  record the result in `docs/superpowers/factchecks/`. A claim with no support
  is sourced or cut.
- **Network:** the cloud environment `akon-chungag` allows the book hosts
  (`ibiblio.org`, `openstax.org`, …). Each stage adds its book's host if needed.

| Subject | Main source | Backup | License |
|---|---|---|---|
| Electronics | Kuphaldt, *Lessons In Electric Circuits* (LIEC) Vol I | Kuphaldt ModEL modules | CC BY ✔ |
| Embedded Systems | Valvano & Yerraballi, *Introduction to Embedded Systems* | Kuphaldt ModEL `mcu_430` | CC BY-NC-ND (listing) |
| Semiconductors | Fiore, *Semiconductor Devices* | LIEC Vol III; ModEL `semi`, `pn` | CC BY-NC-SA (listing) |
| Physics | OpenStax, *University Physics* Vol 1–3 | | CC BY-NC-SA ✔ (Vol 1–2 pages) |
| Digital Logic | LIEC Vol IV (Digital) | ModEL `logicgates`, `boolean` | CC BY ✔ |
| Computer Architecture | *Dive into Systems* | LIEC Vol IV (Digital) | CC BY-NC-ND 4.0 ✔ |
| PCB Design | Kardam, *Intro to PCB Design and Layout using KiCad* | ModEL `pcb` | CC BY (listing) |
| Robotics | Lynch & Park, *Modern Robotics* | | free preprint, personal use |
| RF & Wireless | Steer, *Microwave and RF Design* | Ellingson, *Electromagnetics*; ModEL `rfintro` | CC BY-NC / CC BY-SA (listing) |
| Circuit Analysis | LIEC Vol I–II; ModEL modules; OpenStax *University Physics* Vol 2 | Ulaby et al., *Circuit Analysis and Design* 3e | CC BY ✔ / CC BY-NC-SA ✔ |
| Analog Electronics | Fiore, *Operational Amplifiers & Linear ICs* 3e | ModEL `opamp`, `filters` | CC BY-NC-SA (listing) |
| Power Electronics | ModEL `dc2dc` (no full open textbook found) | | CC BY ✔ |
| Calculus I–III | OpenStax, *Calculus* Vol 1–3 | | CC BY-NC-SA ✔ |
| AI & ML | *Dive into Deep Learning* | *An Introduction to Statistical Learning* | CC BY-SA (listing) / not stated |
| Python | Downey, *Think Python* | ModEL `python` | CC BY-NC (listing) |
| C++ | Downey, *Think C++* | Ghunaim, *Introduction to C++* Vol I | CC BY-NC-SA / CC BY (listing) |

✔ = license read on the book itself. "Listing" = from a catalogue or search
result; the stage's fact-check confirms it on the book. Ulaby's open-access
edition (DOI 10.3998/mpub.13162125) sits behind a bot check that blocks
automated reading, so it is not cited until it can be read.

## Build order (each step ships something usable)

1. **Subjects platform**: picker home, subject page, routes, id migration,
   Circuit Analysis moved in, 17 subjects visible with "Coming soon" starters.
2. **Scene engine** + Calculus I, II, III and Physics starters.
3. **Logic engine** + Digital Logic, Computer Architecture starters.
4. **Circuit additions** (switch, LED, op amp, solver threshold) + Electronics,
   Embedded, Analog, Power Electronics, Semiconductors starters.
5. **Code steps** (Pyodide, `text` answers) + Python and C++ starters. This
   step starts by checking that Pyodide really loads in the claude.ai viewer
   (its WebAssembly and file downloads). If the viewer blocks it, Python steps
   there fall back to the C++ style (predict the output, fill in a blank) and
   run for real only on GitHub Pages.
6. Remaining scene subjects: Robotics, RF & Wireless, AI & ML, PCB Design.

Each step gets its own implementation plan and its own review, like the first
build. Each plan's last task is the fact-check described under Sources.

## Left to the builder

- Exact lesson wording, value ranges, and small topic adjustments within a
  subject's starter (keep 3 lessons, keep at least one interactive step each).
- Icons (simple, our own line drawings), tile layout details, scene styling.
- The "Coming soon" unit titles for each subject.

## Calls made without Akon's input (to check)

- Level names: Foundations, Core, Advanced, Programming (ours, not Ohmie's).
- The starter topics in the table above.
- The app keeps the name **Circuit Path** for now, though it now covers calculus
  and programming too. Easy to rename.
- Python runs for real in the browser (roughly a 10 MB download the first time
  a Python lesson opens); C++ is questions and fill-in-the-blank only.
- Practice rounds leave out Python code steps.
- Calculus III stays 2D (level curves and slices), no 3D graphics.
- Sources: Circuit Analysis cites Kuphaldt and OpenStax rather than Ulaby (Ulaby
  could not be read). OpenStax's pages now show CC BY-NC-SA, not the CC BY
  that catalogues list.

## Round 2: second units (added 2026-12-12)

Akon asked for "second units for all subjects". Full-depth courses were a non-goal
of the first round; this round adds one more unit per subject and nothing else.

- **What:** each subject's first "Coming soon" unit becomes playable, with the
  title already on its subject page (e.g. Circuit Analysis "KVL & KCL", Python
  "Lists & loops"). Later units stay "Coming soon".
- **Same rules as the starters:** 3 lessons of 5–9 steps, at least one live sim
  or sim-task per lesson, our own words and numbers, every lesson citing the
  sections it uses, simplifications said out loud, and the same content tests.
- **Builds on unit 1:** a second unit doesn't re-teach its unit 1 (e.g.
  Electronics unit 1 already sizes an LED's resistor, so unit 2 moves on to
  resistor power, colours and several LEDs).
- **Build order:** four stages, each with its own plan, fact-check, review,
  push and preview:
  7. Circuit Analysis, Electronics, Semiconductors, Analog, Power.
  8. Digital Logic, Computer Architecture, Embedded, Python, C++.
  9. Robotics, RF & Wireless, AI & ML, PCB Design.
  10. Calculus I, II, III and Physics.
- **Sources change for Calculus and Physics.** OpenStax's pages now say its
  books "may not be used in the training of large language models or otherwise
  be ingested into large language models or generative AI offerings without
  OpenStax's prior written permission", so round 2 does not read OpenStax.
  Calculus second units use Boelkins et al., *Active Calculus* and *Active
  Calculus Multivariable* (activecalculus.org, CC BY-NC-SA 4.0). Physics uses
  Crowell, *Light and Matter* on Physics LibreTexts (CC BY-SA). Both hosts were
  added to the environment with Akon's approval. Licences are confirmed on the
  books during each stage's fact-check.

### Calls made without Akon's input (round 2)

- The four-stage grouping above.
- Each unit's three lesson topics (listed in that stage's plan).
- Switching Calculus and Physics away from OpenStax for new lessons; their
  unit 1 lessons still cite OpenStax and are not re-checked.

## Round 3: third units, matched to Temple ECE (added 2026-12-12)

Akon asked for third units in every subject, "relevant to ece coursework", using Temple's
site to check. Same rules as round 2: one more unit per subject, 3 lessons of 5–9 steps,
a live sim or sim-task in each lesson, our own words and numbers, cited sections, no book
problems, and the same content tests. A third unit builds on units 1 and 2 and doesn't
re-teach them.

**Temple pages read** (Undergraduate Bulletin, `bulletin.temple.edu`, added to the
environment with Akon's approval): the ECE course list (`/courses/ece/`) and the BSECE
plans for the Electrical and Computer Engineering concentrations. Facts used:
- Year 2: ECE 2342 Circuits and Electronics I (KVL/KCL, phasors, Thevenin, op amps),
  ECE 2352 Circuits and Electronics II (diodes, BJTs, FETs, biasing, amplifiers),
  ECE 2612 Digital Circuit Design (combinational and sequential logic, state machines,
  Verilog), ECE 1111 Engineering Computation I (loops, subroutines, scope, pointers),
  ENGR 2011 (linear algebra, complex numbers), MATH 2041 Differential Equations I.
- Year 3: ECE 3516 Signals and Systems, ECE 3612 Processor Systems (AVR assembly and C,
  addressing modes, stack, interrupts, timers, PWM, A/D), ECE 3822 (Python, Java).
- Year 4 and electives: ECE 3712 Electromagnetic Fields and Waves (Coulomb, Gauss,
  transmission lines), ECE 3614 PCB Design (KiCad, 1- and 2-layer routing), ECE 3432
  Robotic Control using ROS (motor drive, sensors, autonomous movement), ECE 4527 Machine
  Learning and Pattern Recognition, ECE 4722 Power Electronics (rectification, converters).
- Maths and science: MATH 1041/1042 (Calculus I and II), PHYS 1061/1062. Calculus III is
  not in the BSECE plan, but ECE 3712 uses its integrals.

**Unit 3 per subject** (unit titles are the existing placeholders; lesson topics are planned
and each stage's plan pins them):

| Subject | Unit 3 | Temple course it serves | Lessons |
|---|---|---|---|
| Circuit Analysis | Nodal & mesh | ECE 2342 | node-voltage, mesh-current, superposition |
| Electronics | Transistors as switches | ECE 1012, 2352 | the transistor switch, sizing the base resistor, flyback diode |
| Semiconductors | BJTs | ECE 2352, 3312 | inside an npn, collector curves, I_C vs V_BE |
| Analog | BJT amplifiers | ECE 2352 | voltage-divider bias, small-signal r′e, common-emitter gain |
| Power | Rectifiers | ECE 1012, 4722 | half-wave, full-wave bridge, filter capacitor and ripple |
| Digital Logic | Latches & flip-flops | ECE 2612 | SR latch, D latch and flip-flop, toggling and dividing by two |
| Architecture | Registers & memory | ECE 3612 | registers, memory addresses, the stack |
| Embedded | Analog input | ECE 3612 | ADC resolution, reading a sensor, sampling rate |
| Python | Functions | ECE 1111, 3822 | def and return, parameters and defaults, scope |
| C++ | Functions | ECE 1111 | declaring and calling, value vs reference, scope |
| Robotics | Kinematics | ECE 3432, 1012 | wheel speed, differential drive, odometry |
| RF & Wireless | Transmission lines | ECE 3712, 3722 | characteristic impedance, reflection, SWR |
| AI & ML | Neural networks | ECE 4527 | a neuron, a hidden layer (XOR), backpropagation |
| PCB Design | Routing & ground planes | ECE 3614 | trace width and current, vias and two layers, ground planes |
| Calculus I | Using derivatives | MATH 1041 + ECE 2342 | maxima (maximum power), related rates, linear approximation |
| Calculus II | Using integrals | MATH 1042 + ECE 2342 | charge from current, average value, RMS |
| Calculus III | Multiple integrals | ECE 3712 | double sums, iterated integrals, polar (charge on a disk) |
| Physics | Electric fields | PHYS 1062, ECE 3712 | Coulomb's law, field of point charges, uniform field and potential |

- **Build order:** four stages, like round 2: 11 circuits (CA, EL, Semi, Analog, Power);
  12 digital and code (Logic, Arch, Embedded, Python, C++); 13 advanced (Robotics, RF,
  AI, PCB); 14 maths and physics.
- **One engine change in stage 11:** the solver gets an npn BJT (cutoff, forward-active
  with I_C = β·I_B and V_BE = 0.7 V, saturation with V_CE(sat) = 0.2 V) and the schematic an
  npn symbol, because three circuit units need a transistor in a live circuit. These are
  the textbook large-signal approximations (Fiore ch. 4), said out loud in the lessons.
- **Sources stay free and readable here**, never OpenStax. Stage 11 uses Kuphaldt's LIEC
  (Vol. I ch. 10, Vol. III ch. 3–4) and Fiore's *Semiconductor Devices* (ch. 3, 4, 5, 7).
  Each later stage's plan names its own.

### Calls made without Akon's input (round 3)

- Keeping every placeholder unit title; Temple's sequence already matches them.
- Each unit's three lesson topics above, picked for the Temple course listed.
- Robotics "Kinematics" covers a wheeled robot (ECE 3432 and the ECE 1012 robot car),
  not more arm maths, since unit 1 already has a two-link arm.
- Electronics teaches the BJT switch and the flyback diode, not a MOSFET switch; MOSFETs
  stay with the later "MOSFETs" units.
- Calculus III keeps "Multiple integrals" though Temple's BSECE doesn't require Calc III,
  and points it at ECE 3712 (charge from a density).

## Round 4: fourth units, matched to Temple ECE (added 2026-12-13)

Akon's standing request is to keep going until the app is finished; round 4 gives every
subject its fourth unit. Same rules as round 3: one unit per subject, 3 lessons of 5–9
steps, a live sim or sim-task in each lesson, our own words and numbers, cited sections,
no book problems, the same content and wording tests. A fourth unit builds on units 1–3
and doesn't re-teach them.

**Temple pages** (same Undergraduate Bulletin pages as round 3). Course descriptions used
for round 4: ECE 3312 Microelectronics I (MOSFETs, biasing, gain); ECE 3412 Classical
Control Systems (feedback, time-domain design); ECE 3732 Electromechanical Energy Systems
(DC motors); ECE 4512 Digital Communication Systems (AM, FM, ASK/FSK/PSK); ECE 2612
(state machines); ECE 3612 (addressing modes, I2C, PWM, interrupts); ECE 1111 (file and
data I/O, data structures, arrays).

**Unit 4 per subject** (titles are the existing placeholders):

| Subject | Unit 4 | Temple course it serves | Lessons |
|---|---|---|---|
| Circuit Analysis | Thevenin & Norton | ECE 2342 | Thevenin equivalent, Norton and source transformation, loading a real source |
| Electronics | Capacitors in practice | ECE 1012, 2342 | RC charging and the time constant, debouncing a button, decoupling capacitors |
| Semiconductors | MOSFETs | ECE 2352, 3312 | inside an nMOS (threshold), drain curves (triode and saturation), the MOSFET switch (R_DS(on), loss) |
| Analog | MOSFET amplifiers | ECE 3312 | gate bias, transconductance, common-source gain |
| Power | Motor drives | ECE 3732, 3432 | the H-bridge, PWM speed control and current ripple, braking |
| Digital Logic | Counters & state machines | ECE 2612 | binary counters, mod-N counters, a Moore state machine |
| Architecture | Instruction sets | ECE 3612 | opcodes and encoding, addressing modes, branches and loops |
| Embedded | Serial buses | ECE 3612 | UART framing and baud, SPI, I2C addresses and acknowledge |
| Python | Dictionaries & files | ECE 1111, 3822 | dictionaries, counting with a dictionary, reading a data file |
| C++ | Arrays & vectors | ECE 1111 | arrays, std::vector, looping over samples |
| Robotics | PID control | ECE 3412, 3432 | PI (removing steady-state error), PD (damping overshoot), tuning |
| RF & Wireless | Modulation | ECE 4512 | AM sidebands and bandwidth, FM and Carson's rule, ASK/FSK/PSK |
| AI & ML | Training & overfitting | ECE 4527 | training vs test error, model complexity, regularization |
| PCB Design | Design rules | ECE 3614 | trace and space, drills and annular rings, voltage clearance |
| Calculus I | Integrals | MATH 1041 + ECE 2342 | antiderivatives, initial values (a capacitor's voltage), energy from power |
| Calculus II | Sequences & series | MATH 1042 + ECE 3512 | sequences, partial sums (a square wave from sines), convergence tests |
| Calculus III | Vector fields | ECE 3712 | vector fields, gradient fields and potential, divergence and curl |
| Physics | Magnetism | PHYS 1062, ECE 3712 | force on a moving charge, field of a wire, force on a wire |

- **Build order:** four stages like round 3: 16 circuits (CA, EL, Semi, Analog, Power);
  17 digital and code (Logic, Arch, Embedded, Python, C++); 18 advanced (Robotics, RF,
  AI, PCB); 19 maths and physics.
- **No new solver device.** A square-law MOSFET is not piecewise linear, so the solver's
  mode search can't hold it. The MOSFET lessons use scene sims computed from the textbook
  square law (stated in the lessons), and the CA and EL units use the existing solver.
- **Sources stay free and readable here**, never OpenStax; each stage's plan names its own.

### Calls made without Akon's input (round 4)

- Keeping every placeholder unit title.
- Calculus I "Integrals" covers antiderivatives, initial values and energy, because
  Calculus II unit 1 already teaches Riemann sums and the Fundamental Theorem.
- Robotics "PID control" starts from unit 1's P control and adds I and D.
- RF "Modulation" goes past unit 1's AM/FM introduction to bandwidth and digital schemes.
- Power "Motor drives" teaches the drive electronics (H-bridge, PWM ripple, braking);
  Robotics unit 2 already has the motor's back-emf and speed–torque curve.

## Round 5: fifth units, Calculus last (added 2026-12-13)

Akon: "Keep going leave calc 1 to 3 for last". Round 5 gives a fifth unit to every subject
that has one planned; Calculus II and III come last, and Calculus I, Digital Logic and
Semiconductors are already complete at four units. Same rules as rounds 3 and 4: 3 lessons
of 5–9 steps, a live sim or sim-task in each, our own words and numbers, cited sections, no
book problems, the same content and wording tests, and no re-teaching of units 1–4.

**Temple pages** (Undergraduate Bulletin ECE course list, `bulletin.temple.edu/courses/ece/`,
read again 2026-12-13): ECE 2342 (operational amplifiers), ECE 3312 Microelectronics I (op
amps, gain and bandwidth), ECE 4722 Power Electronics (converters), ECE 3612 Processor
Systems (interrupts, timers), ECE 5622 Introduction to Computer Architecture (caches and
memory systems; a graduate-level course), ECE 1111 (memory management, pointers), ECE 3822
(Python), ECE 3432 (autonomous movement, sensor integration), ECE 3712/3722 (wave
propagation, antennas), ECE 4527 Machine Learning and Pattern Recognition, ECE 3614 (PCB
manufacturing).

**Unit 5 per subject** (titles are the existing placeholders):

| Subject | Unit 5 | Temple course it serves | Lessons |
|---|---|---|---|
| Circuit Analysis | Op amps | ECE 2342 | the ideal rules and the non-inverting amplifier (and follower), the summing amplifier, the difference amplifier |
| Electronics | Sensors | ECE 1012, 3432 | a thermistor in a divider, a light-sensing switch, a bridge for small changes |
| Analog | Frequency response | ECE 3312, 2352 | decibels and Bode plots, a coupling capacitor's low cut-off, op-amp gain–bandwidth |
| Power | Thermal design | ECE 4722 | thermal resistance and junction temperature, heatsinks in series, conduction loss and derating |
| Architecture | Pipelines & caches | ECE 3612, 5622 | pipelining and throughput, hazards and stalls, caches and hit rate |
| Embedded | Interrupts | ECE 3612 | polling vs interrupts, latency and short handlers, shared data (volatile, critical sections) |
| Python | Plotting data | ECE 3822, 1111 | scaling data to a chart, binning into a histogram, smoothing with a moving average |
| C++ | Pointers & references | ECE 1111 | addresses and pointers, pointers over arrays, references and nullptr |
| Robotics | Path planning | ECE 3432 | grid maps and breadth-first search, costs and Dijkstra, A* and a heuristic |
| RF & Wireless | Link budgets | ECE 3722, 4512 | free-space path loss, received power and sensitivity, noise and link margin |
| AI & ML | Clustering | ECE 4527 | distance and nearest centre, k-means steps, choosing k |
| PCB Design | Manufacturing files | ECE 3614 | Gerber layers, drill files, assembly files (BOM and placement) |
| Physics | Waves | PHYS 1062, ECE 3712 | a travelling wave, superposition and standing waves, electromagnetic waves |
| Calculus II | Taylor series | MATH 1042 | Taylor polynomials (cos x, matching derivatives), the Taylor series and where it converges (the geometric series, substitution), how accurate Tₙ is (the Lagrange Error Bound, small angles) |
| Calculus III | Line & surface integrals | ECE 3712 | line integrals along a path (the swirl field on arcs), circulation and Ampère's law (a loop round two wires), flux and Gauss's law (a tilted plate, closed surfaces) |

- **Build order:** 20 circuits (CA, EL, Analog, Power); 21 digital and code (Arch,
  Embedded, Python, C++); 22 advanced and physics (Robotics, RF, AI, PCB, Physics);
  23 Calculus II and III.
- **Sources stay free and readable here**, never OpenStax; each stage's plan names its own.

### Calls made without Akon's input (round 5)

- Power unit 5 teaches conduction loss and thermal derating instead of switching loss: none of the allowed sources covers switching loss; ModEL covers I²·R_DS(on) and derating.
- Keeping every placeholder unit title, and not inventing fifth units for the three
  subjects that have none planned.
- Physics moves into stage 22 so that only Calculus is left for the end.
- Circuit Analysis "Op amps" doesn't repeat Analog unit 1's inverting amplifier: it adds
  the non-inverting amplifier, the summer and the difference amplifier, solved with the
  ideal rules.
- Architecture's caches come from a graduate-level Temple course (ECE 5622); the lessons
  keep to hit rate and average access time.
- Python "Plotting data" prints its charts as text and lets the lesson draw the data:
  matplotlib would be a download of tens of megabytes in the browser.

## Round 6: the last "Coming soon" units (added 2026-12-14)

Akon: "Finish circuit analysis then c+++". Round 6 builds the five units still marked
"Coming soon": Circuit Analysis units 6–9, as the first spec's curriculum planned them
(`2026-12-09-circuits-learning-app-design.md`, "Curriculum (v1)"), then C++ unit 6. After
it every subject has all its planned units. Same rules as rounds 3–5: 3 lessons of 5–9
steps, a live sim or sim-task in each, our own words and numbers, cited sections, no book
problems, the same content and wording tests, no re-teaching.

**Temple pages** (Undergraduate Bulletin, `bulletin.temple.edu/courses/ece/`, read
2026-12-14): ECE 2312 (inductors, capacitors, first-order circuits), ECE 2322 (sinusoidal
steady-state analysis, AC power), ECE 2342 (phasor methods, complex impedance, AC power),
ECE 1111 (objects, data structures).

| Subject | Unit | Temple course | Lessons |
|---|---|---|---|
| Circuit Analysis | 6 Capacitors & inductors | ECE 2312, 2342 | the capacitor (i = C dv/dt, energy, series and parallel), the inductor (v = L di/dt, energy, series and parallel), RC and RL transients (any start and end, τ from the Thevenin resistance) |
| Circuit Analysis | 7 Phasors | ECE 2322, 2342 | sinusoids (amplitude, frequency, phase), the rotating phasor and adding sinusoids, complex numbers in polar and rectangular form |
| Circuit Analysis | 8 Impedance & AC analysis | ECE 2322, 2342 | impedance of R, L and C against frequency, series and parallel impedance and the AC divider, AC nodal analysis and the Thevenin equivalent |
| Circuit Analysis | 9 AC power | ECE 2322, 2342 | instantaneous and average power, complex power and the power triangle, power-factor correction |
| C++ | 6 Classes | ECE 1111 | a struct with members, a class with private data and methods, constructors |

- **Engine:** stage 24 gives the solver capacitors and inductors at DC (open and short) and
  the schematic capacitor and inductor symbols. Stage 25 adds an AC solve, chosen when the
  circuit names ω, with impedances 1/(jωC) and jωL, and an AC-source symbol; in an AC
  circuit the dots swing back and forth, slowed to a visible pace, each branch at its own
  phase.
- **Build order:** 24 the engine with Circuit Analysis units 6 and 7; 25 units 8 and 9; 26
  C++ unit 6.
- **No re-teaching:** Electronics unit 4 (RC charging, τ = RC, 63 %, 5τ), Calculus I unit 4
  (a capacitor's voltage from its current), Calculus II unit 3 (RMS), Analog unit 5
  (decibels, the low cut-off), Electronics unit 3 (the flyback diode). Build on those.
- **Sources:** Kuphaldt, *Lessons In Electric Circuits* Vol. I ch. 13, 15, 16 and Vol. II
  (AC) on ibiblio; Fiore's AC circuit analysis text on Engineering LibreTexts; for C++, the
  same books as units 1–5. Never OpenStax.
