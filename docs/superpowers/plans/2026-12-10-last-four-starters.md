# The Last Four Starters (Robotics, RF & Wireless, AI & ML, PCB Design) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build stage 6 of the all-subjects spec. Robotics, RF & Wireless, AI & Machine Learning and PCB Design each get a starter unit of 3 scene lessons, grounded in their textbooks. After this, all 18 subjects have a playable first unit.

**Architecture:**
- Content only, on the existing scene engine: shapes, `plot`, sliders, toggles, and step counters with reset.
- One test change first. The content tests check every scene at every control setting, not only at each control's ends. These lessons draw arms at in-between angles and iterate controllers and gradient descent, which is where a NaN or a runaway value would hide.
- One answer change. A length answer typed in cm is read; λ = 12.5 cm is how people write it.

**Tech Stack:** vanilla ES modules, SVG, node:test, Playwright smoke (no build step, no new dependencies).

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`. The relevant parts are the Starter courses table (rows Robotics, RF & Wireless, AI & ML, PCB Design), Quality checks, Sources, and Build order item 6.

## Global Constraints

- Copy Ohmie's format and subject list only. Never copy its name, logo, art or wording. All lesson text is our own words, and no problems are copied from the books.
- Starter topics (spec table):
  - Robotics: "Sensors and actuators [scene] | A two-link arm: forward kinematics [scene] | Feedback: a proportional controller [scene]".
  - RF & Wireless: "Frequency and wavelength, λ = c/f [scene] | Decibels: dB and dBm [scene] | AM and FM [scene]".
  - AI & ML: "Fitting a line: what a model is [scene] | Gradient descent [scene, step button] | A perceptron classifier [scene]".
  - PCB Design: "What's on a board: layers, traces, pads, vias [scene] | Trace resistance, R = ρL/A [scene] | From schematic to layout [scene]".
- Every lesson has 5–9 steps, at least one sim or sim-task, and `sources` citing the sections it uses. Simplifications are said out loud in the lesson.
- Sources (all fetched and readable from this environment):
  - Lynch & Park, *Modern Robotics* (Cambridge University Press, 2017), preprint at `hades.mech.northwestern.edu/images/2/25/MR-v2.pdf`: ch. 1 Preview, ch. 4 opening, §8.9.1, §11.3.1. "Personal use only": cite it, never copy its figures or text. Cite CUP 2017, as the preprint asks.
  - Steer, *Microwave and RF Design I: Radio Systems*, on LibreTexts (CC BY-NC per its pages): §1.6 RF Power Calculations, §2.4 Analog Modulation.
  - Kuphaldt, ModEL `mod_rfintro.pdf` (CC BY 4.0): §3.1 "Characteristics of RF" (λ = c/f, band table).
  - *Dive into Deep Learning*, d2l.ai (text CC BY-SA 4.0): §2.1 Linear Regression, §9.1 Landscapes and Gradient Descent, §4.1 Multilayer Perceptrons (§4.1.1 the XOR limit of a linear rule).
  - Kuphaldt, ModEL `mod_pcb.pdf` (CC BY 4.0): §3.3–3.6 and §4.1 (layers, vias, nets and ratsnest, DRC, Gerber files, 1 oz copper ≈ 0.035 mm, wider and shorter traces).
  - LIEC Vol I ch. 12, "Specific resistance": copper's resistivity.
  - The spec names Kardam's KiCad book for PCB; it was not found online, so ModEL `pcb` (the spec's backup) is the main source.
- Answers are computed by code from the shown values, every numeric question runs with 25 seeds, and every goal is reachable on the controls' grid and not met at the start. These tests already exist.
- Phone width 320 px: nothing overflows, and tap targets are at least about 28 px.

## Review Focus

1. **A scene drawn at an in-between setting** (arm at θ1 = −165°, a controller with a gain that runs away, gradient descent with η = 1.2). Expected: it is still a valid scene with finite readouts. Pinned by Task 1 (every setting checked).
2. **A numeric answer at or near zero** (an arm's x at θ1 = 90°, 0 dBm), typed rounded ("0", "0.07"). Expected: accepted when it rounds the true value sensibly. Each such step sets an `absTol` (Tasks 2 and 4), and the 25-seed check runs with the shown answer.
3. **A wave drawn with too few samples** (RF at the top frequency) looks like a different, slower wave (aliasing). Expected: at least 24 points per cycle at every setting. Pinned by `learn/tests/rf.test.js` in Task 3 (≥ 24 points per cycle at 1000 MHz).
4. **A length answer written in cm** ("12.5 cm" for 0.125 m). Expected: read as 0.125 m. Pinned by the Task 1 answer test.
5. **Runaway values in step sims** (unstable P control, divergent gradient descent) overflow the chart or the readout text. Expected: the chart clips (the scene engine already does) and readouts stay finite and formatted. Pinned by Task 1, plus a 320 px smoke look in Task 6.

---

### Task 1: Checks every scene setting; lengths in cm (`learn/tests/content.test.js`, `learn/js/answer.js`)

**Interfaces:** Produces the stricter content check that Tasks 2–5 rely on.

- [ ] Test (answer.test.js): `checkNumeric('12.5 cm', 0.125, { unit: 'm' }).status === 'correct'`, `checkNumeric('125 mm', 0.125, { unit: 'm' }).status === 'correct'`, and `parseNumber('5 cV', 'V') === null` (centi only for metres).
- [ ] Run `cd learn && node --test tests/answer.test.js`. Expected: the cm case fails.
- [ ] `parseNumber`: when the asked unit is `m`, a rest of `cm` scales by 10⁻². No other unit gets centi.
- [ ] Content test: for every sim and figure whose control grid has at most 5000 settings, `simState` must not throw at any setting, every readout must be finite, and a scene's `validateScene(draw(...))` must be empty. Larger grids keep the three-point check.
- [ ] Run `cd learn && npm test`. Expected: all pass. If an existing scene fails, fix that scene and ledger it. Then mutation-check the new test by breaking one existing scene at an interior setting (e.g. NaN at one slider value), watch it fail, and restore.
- [ ] Commit `test: check every scene setting; read cm lengths`.

### Task 2: Robotics starter (`learn/subjects/robo/unit1.js`, `robo-u1`, "Moving & sensing")

**Interfaces:** Consumes `plot` from `js/scene.js` and `pick` from `js/random.js`. Produces the default export `{ id: 'robo-u1', title: 'Moving & sensing', lessons }`, imported by `learn/subjects/robo.js` in place of the first placeholder unit.

- **robo-u1-l1 Sensors and actuators** (MR ch. 1, §8.9.1):
  - Explain: a robot arm's links and joints; motors (actuators) drive joints; sensors measure them. Encoders, potentiometers or resolvers measure a joint's position, tachometers its speed, force–torque sensors forces, and cameras find objects. Figure: one joint with its motor and encoder disc.
  - Choice: which sensor reads a joint's angle (encoder).
  - Choice: what a tachometer measures (speed).
  - Explain: motors spin fast with little torque, so a gearhead with ratio G gives ω_out = ω_motor/G and, ideally, τ_out = G·τ_motor.
  - Sim: a 6000 rpm, 0.02 N·m motor; G slider 5–200 in steps of 5; bars for joint speed and torque. Goal: the joint turns at 60 rpm (G = 100).
  - Numeric: ideal output torque G·τ, with G ∈ {50, 100, 150} and τ ∈ {0.01, 0.02, 0.05} N·m (unit `N·m`).
  - Sim-task: hit a joint speed of {40, 50, 120} rpm (G = 150, 120, 50).
  - Numeric: a real gearhead's τ_out = η·G·τ with η = 0.8, G = 100, τ = 0.02 N·m → 1.6 N·m.
- **robo-u1-l2 A two-link arm: forward kinematics** (MR ch. 4 opening, eq. 4.1–4.3 with the third link removed):
  - Explain: forward kinematics finds the tip from the joint angles: x = L1 cos θ1 + L2 cos(θ1+θ2), y = L1 sin θ1 + L2 sin(θ1+θ2). Figure: the arm at θ1 = 30°, θ2 = 45°.
  - Sim: L1 = L2 = 1 m; θ1 slider −180…180° and θ2 slider −150…150°, both in steps of 15°; start 30°/30°; readouts x and y. Goal: the tip at (1, 1), which holds within 0.01 m at θ1 = 0°, θ2 = 90° and at θ1 = 90°, θ2 = −90°.
  - Numeric: x for L1 = 1, L2 = 0.5, θ1 and θ2 ∈ {0, 30, 60, 90}° (`tol { relTol: 0.01, absTol: 0.005 }`, unit `m`).
  - Choice: the farthest the tip can reach (L1 + L2, with the arm straight, θ2 = 0).
  - Sim-task: put the tip on a target dot. Targets come from grid angles: (θ1, θ2) ∈ {(60, −60), (120, −90), (−45, 90)}, shown as a point, matched within 0.01 m.
  - Numeric: the tip's orientation φ = θ1 + θ2 (degrees).
- **robo-u1-l3 Feedback: a proportional controller** (MR §11.3.1):
  - Explain: feedforward needs no sensor; feedback measures the joint. The P controller commands velocity θ̇ = Kp(θd − θ); Kp is like a virtual spring.
  - Sim: θd = 1 rad from θ = 0; a digital controller with servo period Δt = 0.1 s does θ ← θ + Kp·Δt·(θd − θ) once per tick. Kp slider 1–25 (step 1); a step counter, ticks 0–30, labelled "Servo ticks" with a "▶ Next tick" button. A plot of θ against time with a dashed target line. Goal: within 2% of θd.
  - Numeric: commanded speed Kp·error with Kp ∈ {2, 4, 5} and error ∈ {0.25, 0.5, 1.2} rad (unit `rad/s`).
  - Numeric: the 2% settling time 4/Kp for Kp ∈ {2, 4, 8} (unit `s`).
  - Choice: a larger Kp gives a faster response.
  - Sim-task (generated mode, one of two): make θ overshoot the target (some θ_k > θd, which needs Kp > 10), or make it run away (|error| growing, which needs Kp > 20). Hint: each tick multiplies the error by (1 − Kp·Δt).
  - Choice: why gains can't be made huge (joint speed limits, and a digital controller acting on stale data can go unstable).

### Task 3: RF & Wireless starter (`learn/subjects/rf/unit1.js`, `rf-u1`, "Waves & decibels")

- **rf-u1-l1 Frequency and wavelength** (ModEL rfintro §3.1; Steer §1.2):
  - Explain: a radio signal is an electromagnetic wave; λ = c/f with c ≈ 3.00 × 10⁸ m/s (rounded from 2.998 × 10⁸, said in the text).
  - Sim: f slider 100–1000 MHz in steps of 25; a wave drawn over 3 m; readout λ. Goal: λ = 0.5 m (600 MHz). The wave is drawn by an exported `waveShape(fMHz)` that uses `plot` with n = 24 × ceil(cycles shown) points. Test `learn/tests/rf.test.js`: `waveShape(1000).points.length - 1 >= 24 * 10` (10 cycles in 3 m at 1000 MHz), written before the unit.
  - Numeric: λ for f ∈ {100 MHz, 900 MHz, 2.4 GHz, 5 GHz} (unit `m`; cm accepted after Task 1).
  - Choice: doubling f halves λ.
  - Numeric: f for λ ∈ {0.1, 1, 2, 3} m (unit `Hz`, so "300 MHz" is read).
  - Sim-task: λ targets {1.0, 0.75, 0.5, 0.4} m → f = 300, 400, 600, 750 MHz (on the grid).
  - Choice: the band 2.4 GHz falls in (UHF, 300 MHz–3 GHz, from ModEL's table; drop this step if the table's band edges differ).
- **rf-u1-l2 Decibels: dB and dBm** (Steer §1.6):
  - Explain: a power ratio in dB is 10 log₁₀(P/P_ref). dBm uses P_ref = 1 mW and dBW uses 1 W. Gains in dB add.
  - Sim: a 1 mW (0 dBm) input into an amplifier; gain slider 0–30 dB (step 1); readouts output in mW and dBm; a bar on a log scale. Goal: 100 mW out (20 dB).
  - Numeric: P → dBm for P ∈ {0.1, 1, 10, 100, 1000} mW (`tol { absTol: 0.05 }`; unit `dBm`).
  - Numeric: dBm → W for {−10, 20, 30} dBm (unit `W`, so "100 mW" is read).
  - Choice: +3 dB is about double the power (only if Steer or ModEL rfintro says so; otherwise use +10 dB = ×10).
  - Numeric: a chain, e.g. −10 dBm in, +23 dB amplifier, −3 dB cable → 10 dBm (values generated).
  - Sim-task: gain for an output of {10, 1000, 2} mW (10, 30, 3 dB; 2 mW is matched within 1%: 3 dB gives 1.995 mW).
- **rf-u1-l3 AM and FM** (Steer §2.4):
  - Explain: in AM, x(t) = A[1 + m·y(t)] cos(2π f_c t). The message slowly varies the carrier's amplitude; the outline (envelope) follows the message.
  - Sim: m slider 0–1 in steps of 0.1; carrier (20 cycles in view), message (2 cycles), dashed envelope. Goal: m = 0.5 ("50% modulated").
  - Choice: which property of the carrier carries an AM message (amplitude).
  - Numeric: the peak amplitude A(1 + m) for A = 1 and m ∈ {0.25, 0.5, 0.8}.
  - Explain: in FM, the message varies the carrier's frequency and the amplitude stays the same. Figure: an FM wave next to its message.
  - Sim-task: make the AM wave 100% modulated (m = 1; the envelope just touches zero).
  - Choice: what changes in FM (frequency).

### Task 4: AI & ML starter (`learn/subjects/ai/unit1.js`, `ai-u1`, "Models & learning")

- **ai-u1-l1 Fitting a line: what a model is** (d2l §2.1):
  - Explain: a model maps an input to a prediction, ŷ = w·x + b. w is a weight and b a bias, and learning means choosing them. The squared error l = ½(ŷ − y)²; the loss L averages it over the data.
  - Sim: 6 fixed points, all exactly on y = 2x + 1 except two, each moved ±0.5; w slider −1…4 and b slider −2…4, both in steps of 0.25; draw the line, the points and residual segments; readout L. Goal: L below a threshold met only at w = 2, b = 1 (computed in the file, asserted by the reachability test).
  - Numeric: ŷ for w ∈ {2, 3, −1}, b ∈ {1, 0.5}, x ∈ {2, 4}.
  - Numeric: l = ½(ŷ − y)² for generated pairs.
  - Choice: an error of 3 costs 9 times as much as an error of 1.
  - Sim-task: data exactly on a generated line (w, b) ∈ {(1, 2), (−0.5, 3), (3, −1)}; get L = 0.
- **ai-u1-l2 Gradient descent** (d2l §9.1):
  - Explain: step against the gradient, x ← x − η f′(x). For f(x) = x², f′ = 2x, so each step multiplies x by (1 − 2η).
  - Sim: η slider 0.05–1.2 (step 0.05) and a step counter 0–20 ("▶ Take a step"); from x₀ = 4; plot f with the iterates joined. Goal: |x| < 0.01.
  - Numeric: one step for x ∈ {3, −2, 5} and η ∈ {0.1, 0.25}.
  - Choice: what too large an η does (overshoots, and past a limit grows).
  - Numeric: the stability limit η < 2/λ for curvature λ ∈ {0.5, 4, 10} (d2l: contracts iff |1 − λη| < 1).
  - Sim-task (generated mode): zig-zag in to the minimum (x changes sign each step yet shrinks: 0.5 < η < 1), or run away (|x| grows: η > 1).
- **ai-u1-l3 A linear classifier** (d2l §4.1.1; the spec's "perceptron classifier" uses the same rule, called a linear classifier here):
  - Explain: predict class 1 if w₁x₁ + w₂x₂ + b > 0, else class 0. The boundary w₁x₁ + w₂x₂ + b = 0 is a straight line.
  - Sim: the four corners of the unit square labelled like AND; w₁ and w₂ sliders −2…2 and b slider −3…1, all in steps of 0.5; points drawn with their true class (filled or hollow) and predicted side (colour), plus the boundary line. Goal: all four right.
  - Numeric: the score w·x + b for generated values.
  - Choice: the class for a given score's sign.
  - Sim-task: the labels of a generated gate, OR or NAND. Both are reachable on the grid (OR: 1, 1, −0.5; NAND: −1, −1, 1.5).
  - Choice: XOR's labels can't be separated by any line (d2l's proposition).

### Task 5: PCB Design starter (`learn/subjects/pcb/unit1.js`, `pcb-u1`, "Board basics")

- **pcb-u1-l1 What's on a board** (ModEL pcb §3.x tutorial):
  - Explain: copper traces carry the connections; a pad (land) is where a part is soldered; a via is a plated hole joining copper layers. Soldermask covers the copper to stop solder bridges, and silkscreen prints labels on top.
  - Sim: a two-layer board drawn as a scene, with four toggles: top copper, bottom copper, soldermask, silkscreen. Goal: show only the bottom copper (to follow the trace on the back).
  - Choice: what a via does.
  - Choice: what soldermask is for.
  - Sim-task (generated): show only the layer that {labels the parts, keeps solder from bridging, holds the traces on the back}.
  - Choice: what a pad is.
- **pcb-u1-l2 Trace resistance, R = ρL/A** (ModEL §3.6, the copper thickness passage; LIEC I ch. 12):
  - Explain: R = ρL/A with ρ(copper) = 1.68 × 10⁻⁸ Ω·m, and A = width × thickness. 1 oz copper is about 0.035 mm thick.
  - Sim: L slider 10–200 mm (step 10) and width slider 0.1–2.0 mm (step 0.1); a trace drawn to scale; readouts R and drop at 1 A. Goal: under 50 mΩ for the 100 mm start length (w ≥ 1.0 mm).
  - Numeric: R for generated L and w (unit `Ω`; "192 mΩ" is read).
  - Choice: doubling the width halves R.
  - Numeric: 2 oz copper (0.070 mm) for the same trace: R halves.
  - Numeric: the voltage drop I·R for a generated current.
  - Sim-task: a generated R target within 5%.
- **pcb-u1-l3 From schematic to layout** (ModEL §3.3, §3.4 and the tutorial bullets):
  - Explain: schematic capture draws the circuit in the abstract; layout places real parts and routes copper. A net is a set of connected terminals; the ratsnest shows unrouted nets as thin lines.
  - Sim: a step counter through the stages of laying out an LED, resistor and connector board: 0 schematic, 1 parts placed with their ratsnest, 2–4 one trace routed per tick, 5 DRC passed. A readout of unrouted connections. Goal: none unrouted.
  - Choice: what the ratsnest shows.
  - Choice: what DRC checks (clearances and minimum trace widths).
  - Choice: what Gerber files are (one file per layer, for the maker).
  - Choice: the order of the steps.

### Task 6: Smoke test, catalog, docs

**Files:** `learn/subjects/{robo,rf,ai,pcb}.js` (import `unit1`), `learn/tests/e2e/smoke.mjs`, `README.md`, `learn/index.html` meta.

- [ ] Smoke:
  - No 'soon' tiles. All 18 subjects show a progress count.
  - Every new lesson plays to the end, with slider targets for each sim goal.
  - The empty-unit redirect check moves to `#practice-robo-u2` → `#subject-robo`.
  - At 320 px the arm sim and the classifier sim don't scroll sideways.
- [ ] README: all 18 subjects playable. Meta mentions robot arms, radio waves, learning models and circuit boards.
- [ ] Run `cd learn && npm test` and `node tests/e2e/smoke.mjs` twice. Expected: all pass.
- [ ] Commit `test: smoke covers the last four starters; docs`.

### Task 7: Fact-check (`docs/superpowers/factchecks/2026-12-10-stage6.md`)

- [ ] Read each cited section from the fetched pages. List every factual claim with its supporting quote, fix mismatches in the unit files (each with a test if an answer changes), and cut unsupported claims. Confirm each book's licence or terms on the book itself.
- [ ] Run `cd learn && npm test`. Expected: all pass.
- [ ] Commit `docs: stage 6 fact-check`.
