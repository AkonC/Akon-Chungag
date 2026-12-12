# Second units, stage 9 (Robotics, RF, AI, PCB) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Robotics, RF & Wireless, AI & Machine Learning and PCB Design a playable unit 2 of three lessons each.

**Architecture:** Each unit is one file, `learn/subjects/<id>/unit2.js`, wired into `learn/subjects/<id>.js` in place of its "Coming soon" placeholder. The units use the existing scene engine and add no engine code. Each unit exports its few pure helpers, and a test file pins them.

**Tech Stack:** Vanilla ES modules, `node --test`, Playwright smoke.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md` (section "Round 2: second units").

## Global Constraints

- Lessons follow the starter rules. Each has 5–9 steps and at least one sim or sim-task. Every answer is computed from the shown values. Each lesson lists its sources. The text is our own words, and no book problem is copied.
- Use the unit titles the subjects already show: robo-u2 "Motors & drivers", rf-u2 "Antennas", ai-u2 "Classification", pcb-u2 "Footprints & parts".
- Each unit builds on its unit 1 and doesn't repeat it. Robotics unit 1 already covers G, ωout = ωmotor/G, τout = G·τmotor and efficiency η.
- Books:
  - **MR**: Lynch & Park, *Modern Robotics*, §8.9 (opening), §8.9.1 and §8.9.2. The preprint is "personal use only": cite it, never copy from it.
  - **Steer**: *Microwave and RF Design I: Radio Systems* (LibreTexts), §4.3 Resonant Antennas and §4.5 Antenna Parameters.
  - **RFINTRO**: Kuphaldt, *Introduction to RF* (ModEL), Tutorial: the 1/4-wave whip and the 1/2-wave dipole.
  - **d2l**: *Dive into Deep Learning*, §3.1 Softmax Regression and §3.4 Measuring Classifiers.
  - **PCB**: Kuphaldt, *Printed Circuit Boards* (ModEL), §3.2, §3.5 and §4.4.3.
- Don't reuse book examples: Steer's 13 dBi (×20), its 11 dBi base station at 40 W and its 13 dBi antenna at 50% efficiency; d2l's 60/40 shirt and its 99%-healthy screening numbers; MR's G = 10 and G = 100 inertia example.
- Numeric answers are finite and non-zero. Sliders have at most 40 steps. Goals are not met at the start. Grids of 5000 settings or fewer are checked in full.
- Commits end with the two attribution lines. Push only to `ccr-97035f9d-cl4k53`.

## Review Focus

1. **Motor edge points.** At τ = 0 the speed is V/kt. At the stall torque the speed is 0. Past stall, the speed is clipped to 0, not negative. A geared load beyond the output stall torque shows 0 speed. Pinned by `tests/motor.test.js` (Task 1).
2. **Softmax with large scores** (1001, 1002, 1003) gives the same result as (1, 2, 3), with no NaN or Infinity. Pinned by `tests/softmax.test.js` (Task 3).
3. **Threshold edges.** A score exactly at the threshold counts as positive. Precision with no positive predictions is reported as 0, not NaN. Pinned by `tests/softmax.test.js` (Task 3).
4. **The cos^n pattern at n = 0** gives directivity 2 (3.01 dBi), and the dBi readout is never −Infinity. Pinned by `tests/antenna.test.js` (Task 2).
5. **Narrow screens.** The polar pattern, the speed–torque chart and the confusion readouts fit at 320 px. Pinned by the smoke test's 320 px checks (Task 5).

---

### Task 1: Robotics unit 2 (`learn/subjects/robo/unit2.js`, `robo-u2` "Motors & drivers")

**Interfaces (Produces):**
- `motorSpeed(V, tau, kt, R)` = max(0, V/kt − R·tau/kt²)
- `stallTorque(V, kt, R)` = kt·V/R
- `gearedSpeed(G, tauLoad, w0, tauStall)` = max(0, (w0 − w0·(tauLoad/G)/tauStall)/G)

The motor for every sim has kt = 0.02 N·m/A, R = 1 Ω and V = 12 V, so ω0 = 600 rad/s and τstall = 0.24 N·m.

- [ ] `tests/motor.test.js` (RED first):
  - motorSpeed(12, 0, 0.02, 1) = 600; motorSpeed(12, 0.12, 0.02, 1) = 300; motorSpeed(12, 0.3, 0.02, 1) = 0;
  - stallTorque(12, 0.02, 1) = 0.24;
  - gearedSpeed(25, 3, 600, 0.24) = 12; gearedSpeed(5, 3, 600, 0.24) = 0.
- [ ] **l1 "Torque, current and back-emf"** (MR §8.9 opening, §8.9.1):
  - explain: τ = kt·I. A spinning motor makes a back-emf kt·ω. V = I·R + kt·ω. A driver (amplifier) turns a torque command into a current command and adjusts the voltage to get it.
  - sim: ω slider 0–600, step 25, start 0. A stacked bar splits the 12 V into back-emf and I·R. Readouts I and τ. Goal: I = 0, at ω = 600.
  - numeric: I = (V − kt·ω)/R, with V ∈ {6, 9, 12} and ω ∈ {100, 200}.
  - choice: turning the shaft with the leads open gives a voltage (a generator).
  - numeric: τ = kt·I, with kt ∈ {0.02, 0.05} and I ∈ {2, 5}.
  - choice: a stalled motor draws the most current because there is no back-emf.
- [ ] **l2 "The speed–torque curve"** (MR §8.9.1, Fig. 8.12):
  - explain: ω = V/kt − (R/kt²)·τ; no-load speed ω0 = V/kt; stall torque τstall = kt·V/R; the load sets the operating point; mechanical power τ·ω is greatest at half the stall torque (derived).
  - sim: load slider 0–0.24, step 0.01, start 0.02. The chart shows the line, the point and a power readout. Goal: maximum power, at τ = 0.12.
  - numeric: ω0 for V ∈ {6, 9, 24} and kt ∈ {0.03, 0.05}.
  - numeric: τstall for kt ∈ {0.03, 0.05}, V ∈ {6, 12} and R ∈ {0.5, 2}.
  - choice: the continuous torque is limited by heating.
  - sim-task: a V slider (0–24, step 0.5) at a fixed load. Hit the target speed exactly, with (τ, ω) ∈ {(0.05, 300), (0.05, 400), (0.1, 300)}, which need V = 8.5, 10.5 and 11.
- [ ] **l3 "Matching a gearhead to a load"** (MR §8.9.1, §8.9.2):
  - explain: through G the output has no-load speed ω0/G and stall torque G·τstall. Too small a G stalls under the load; too large is slow. The motor's rotor inertia seen at the output grows as G².
  - sim: G slider 5–60, step 5, start 5, with a load of 3 N·m. Output chart and speed readout. Goal: output speed at least 10 rad/s (G = 20 to 40).
  - numeric: output stall torque G·τstall, with G ∈ {20, 50, 64}.
  - numeric: apparent inertia G²·I_rotor, with I_rotor ∈ {2, 5} × 10⁻⁶ kg·m² and G ∈ {20, 50}.
  - choice: why a huge G is a bad choice for a fast joint.
  - sim-task: (τload, minimum speed) ∈ {(2, 15), (4, 6)}.
- [ ] Wire `robo.js`, run `npm test`, render at 320 px. Commit `feat: Robotics unit 2 (Motors & drivers)`.

### Task 2: RF unit 2 (`learn/subjects/rf/unit2.js`, `rf-u2` "Antennas")

**Interfaces (Produces):** `dipoleLength(f)` = c/(2f); `whipLength(f)` = c/(4f), with c = 3e8 as in unit 1; `cosnDirectivity(n)` = 2(n + 1); `toDbi(G)` = 10·log10(G).

- [ ] `tests/antenna.test.js` (RED first): dipoleLength(150e6) = 1; whipLength(300e6) = 0.25; cosnDirectivity(0) = 2; cosnDirectivity(4) = 10; toDbi(10) = 10; toDbi(2) ≈ 3.01.
- [ ] **l1 "Antenna length"** (Steer §4.3; RFINTRO Tutorial):
  - explain: a wire antenna works best at resonance, with a standing wave of current that is zero at its open ends. A half-wave dipole is λ/2 long and fed in the middle. A quarter-wave whip is λ/4 long over ground.
  - sim: a dipole at 300 MHz (λ = 1 m); length slider 0.1–1.5 m, step 0.05, start 0.2; the current envelope is drawn. Goal: L = 0.5 m.
  - numeric: dipole length for f ∈ {50, 150, 600} MHz.
  - numeric: whip length for f ∈ {144, 446} MHz.
  - choice: why an AM broadcast mast is tall (λ/4 at 1 MHz is 75 m).
  - sim-task: a whip length slider (0.05–1.0, step 0.05) for f ∈ {150, 250, 500} MHz.
- [ ] **l2 "Gain and directivity"** (Steer §4.5):
  - explain: the isotropic reference; directivity; gain in dBi = 10·log10(G); an antenna focuses power, and adds none.
  - sim: a simple cos^n model (power ∝ cos^n θ in front, none behind) has D = 2(n + 1). The n slider runs 0–38, step 1, start 0. The polar lobe is drawn with length ∝ √D, next to a dashed isotropic circle. Readout: gain in dBi. Goal: 10 dBi, at n = 4.
  - numeric: dBi from factors {4, 50, 200}.
  - numeric: factor from dBi {20, 30}.
  - choice: a 10 dBi antenna doesn't radiate 10× the power.
  - sim-task: D ∈ {16, 24, 40}, so n ∈ {7, 11, 19}.
- [ ] **l3 "EIRP and polarization"** (Steer §4.5):
  - explain: EIRP; EIRP(dBm) = P(dBm) + G(dBi) with a lossless feed; regulators limit EIRP. A linear antenna's polarization follows its wire, so crossed antennas receive almost nothing, and air barely rotates polarization.
  - sim: P slider 0–30 dBm and G slider 0–15 dBi, both step 1, starting at 10 and 0. Goal: EIRP = 30 dBm with P ≤ 20.
  - numeric: EIRP in dBm for P ∈ {17, 23} and G ∈ {6, 9}.
  - numeric: EIRP in watts, P·10^(G/10), for P ∈ {0.5, 2} W and G ∈ {3, 10} dBi.
  - choice: crossed polarization.
  - choice: why limits are set on EIRP.
  - sim-task: G only, at P = 20 dBm, with target EIRP ∈ {26, 29, 33}.
- [ ] Wire `rf.js`, run `npm test`, render at 320 px. Commit `feat: RF unit 2 (Antennas)`.

### Task 3: AI unit 2 (`learn/subjects/ai/unit2.js`, `ai-u2` "Classification")

**Interfaces (Produces):** `softmax(os)` subtracts the max before exponentiating; `crossEntropy(p)` = −ln p; `confusion(points, t)` counts {tp, fp, fn, tn}, with score ≥ t predicted positive; `metrics(c)` gives {accuracy, precision, recall}, where a 0/0 is reported as 0.

- [ ] `tests/softmax.test.js` (RED first):
  - softmax([0, 0, 0]) gives thirds;
  - softmax([1, 2, 3]) ≈ [0.0900, 0.2447, 0.6652], and so does softmax([1001, 1002, 1003]);
  - crossEntropy(1) = 0 and crossEntropy(0.5) = ln 2;
  - confusion: a score equal to t counts as positive;
  - metrics({tp: 0, fp: 0, fn: 3, tn: 7}) gives precision 0 and recall 0.
- [ ] **l1 "Scores to probabilities"** (d2l §3.1):
  - explain: one-hot labels; a score (logit) per class; softmax gives probabilities that are positive and sum to 1; the biggest score is still the prediction.
  - sim: classes resistor / capacitor / LED; three sliders from −2 to 2, step 0.5 (729 settings), all starting at 0; bars show the probabilities. Goal: LED ≥ 0.8.
  - choice: the one-hot vector for LED.
  - numeric: two-class probability 1/(1 + e^−(o1−o2)), for differences {1, 3, −1}.
  - choice: adding 5 to every score changes nothing.
  - choice: which class is predicted.
  - sim-task: one of "all three equal", "capacitor ≥ 0.7", or "resistor = capacitor with LED < 0.1".
- [ ] **l2 "Cross-entropy loss"** (d2l §3.1):
  - explain: loss = −ln(the probability given to the true class); 0 when sure and right; grows without limit when sure and wrong; averaged over the data.
  - sim: p slider 0.05–1, step 0.05, start 0.3, with the −ln p curve. Goal: loss < 0.1.
  - numeric: loss for p ∈ {0.5, 0.25, 0.8}.
  - choice: of two models, which has the lower loss.
  - numeric: loss from scores, for (2, 0, 0), (1, 1, 0) and (0, 2, 0), with class 1 true.
  - choice: you can't train on accuracy because it has no slope.
  - sim-task: p ∈ {0.5, 0.1, 0.8} for a loss of 0.69, 2.30 or 0.22.
- [ ] **l3 "Measuring a classifier"** (d2l §3.4):
  - explain: accuracy; the confusion matrix; recall = TP/(TP + FN); precision = TP/(TP + FP); accuracy misleads when one class is rare; the threshold trades recall against precision.
  - sim: a solder-joint checker scores 6 faulty joints (0.35, 0.5, 0.6, 0.7, 0.8, 0.9) and 10 good ones (0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.45, 0.55, 0.65, 0.75). Threshold slider 0–1, step 0.05, start 0.95. Goal: recall 1 with the fewest false alarms (t = 0.35).
  - numeric: accuracy, recall and precision from counts, e.g. (40, 10, 5, 45) and (8, 2, 12, 78).
  - choice: 1 board in 50 is faulty; always answering "good" scores 98% but finds none.
  - choice: raising the threshold.
  - sim-task: either "no false alarms, most catches" (t = 0.8) or "highest accuracy" (computed over the grid).
- [ ] Wire `ai.js`, run `npm test`, render at 320 px. Commit `feat: AI unit 2 (Classification)`.

### Task 4: PCB unit 2 (`learn/subjects/pcb/unit2.js`, `pcb-u2` "Footprints & parts")

**Interfaces (Produces):** `rowLength(n, pitch)` = (n − 1)·pitch.

- [ ] `tests/footprint.test.js` (RED first): rowLength(8, 2.54) = 17.78; rowLength(2, 5) = 5.
- [ ] **l1 "Through-hole and surface-mount"** (PCB §3.2):
  - explain: THT leads go through plated holes ringed by a pad and are wave soldered. SMD terminals sit on hole-less pads and are reflowed: paste through a stencil, place, then the oven. Molten solder pulls SMDs into line.
  - sim: a cross-section with a "Surface-mount" toggle and "▶ Next step", 0–3. Goal: an SMD reflowed (step 3).
  - choices: wave soldering is for THT; what the stencil is for; why SMDs self-align; a THT pad versus a via.
- [ ] **l2 "Footprints"** (PCB §4.4.3, §3.5):
  - explain: a symbol shows pins and function; a footprint is the copper (pads and holes) the part sits on; one symbol can have many footprints; the footprint must match the real part.
  - sim: pad-spacing slider 5–15 mm, step 0.5, start 6, for a part with leads 10 mm apart. Goal: a match.
  - numeric: rowLength for n ∈ {4, 6, 8} and pitch ∈ {2.54, 2.0}.
  - choices: the footprint field on a generic part; one resistor with two footprints.
  - sim-task: spacing ∈ {7.5, 12.5}.
- [ ] **l3 "Soldermask, silkscreen and thermal reliefs"** (PCB §3.2, §3.5, layout examples):
  - explain: soldermask covers everything but the pads; silkscreen prints the designators (R1, C1, D1) and outlines; thermal reliefs tie a pad to a copper fill with thin spokes, so the fill can't sink the soldering heat.
  - sim (a labelled cartoon, no temperatures): a pad in a fill, with a "Thermal relief" toggle and "▶ Heat with the iron", 0–6. The solder melts by step 6 only with the relief. Goal: melted.
  - choices: what soldermask does; vias are masked but pads aren't; D is the designator letter for an LED.
  - sim-task: layer toggles (copper, mask, silk) to show one of three named stages.
- [ ] Wire `pcb.js`, run `npm test`, render at 320 px. Commit `feat: PCB unit 2 (Footprints & parts)`.

### Task 5: Smoke and docs

- [ ] `smoke.mjs`:
  - add robo, rf, ai and pcb to `TWO_UNITS`;
  - play all 12 lessons to the end with slider targets;
  - open each unit 2 Practice round;
  - add 320 px checks for the antenna pattern (rf-u2-l2) and the threshold sim (ai-u2-l3).
- [ ] README and the `index.html` search meta list the new units.
- [ ] `npm test` and the smoke test. Expected: "smoke: all checks passed". Commit `test: smoke plays the stage 9 second units; docs`.

### Task 6: Fact-check (`docs/superpowers/factchecks/2026-12-12-stage9.md`)

- [ ] Read every cited section. List each lesson's claims with a quote or a Derived/Run verdict. Fix any mismatch, record the licences, and check that no book problem is reused. Commit `docs: stage 9 fact-check`.
