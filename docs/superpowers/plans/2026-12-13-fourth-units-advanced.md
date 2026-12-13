# Fourth Units, Stage 18 (Robotics, RF & Wireless, AI & ML, PCB Design) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 4 playable in the four advanced subjects, matched to Temple's ECE 3412/3432, 4512, 4527 and 3614: Robotics "PID control", RF "Modulation", AI "Training & overfitting" and PCB "Design rules", 12 lessons in all.

**Architecture:**
- **No engine change.** Every sim is a `kind: 'scene'` sim (sliders, toggles, `compute(c, v)`, `draw(c, v, s)`, `readouts`), as in the stage 13 units. `draw` gets the step's `gen` values, so a sim-task can draw its target faintly behind the student's.
- **Pure helpers:** each unit exports its few pure helpers, and one test file per unit pins them, written first (RED).
- **Wiring:** each unit is `learn/subjects/<id>/unit4.js`, imported by `learn/subjects/<id>.js` in place of the `<id>-u4` placeholder. The subject file's top comment lists unit 4.

**Tech Stack:** vanilla ES modules, SVG scenes, node:test, Playwright smoke. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 4: fourth units, matched to Temple ECE" (stage 18), plus Quality checks and Sources.

## Global Constraints

- **Copy and numbers:** copy Ohmie's format and subject list only, never its name, logo, art or wording. Lesson text is in our own words. No book problems; our numbers differ from the books' examples:
  - MR's single joint (M = 0.5 kg·m², m = 1 kg, r = 0.1 m, b = 0.1 N·m·s/rad), its PI root locus (K_p = 20 with K_i = 44.4, 100, 400), its overshoot list (ζ = 0.1, 0.5, 0.8 → 73 %, 16 %, 1.5 %) and its Fig. 11.13 gains (K_d = 2, K_p = 2.205, K_i = 1). Ours: M = 0.2 kg·m², b = 0.05 N·m·s/rad.
  - Steer's efficiency example (2 Mbit/s in 1 MHz; 1.5 Mbit/s information) and its GSM numbers (200 kHz at 1 GHz, 1.35 bit/s/Hz).
  - d2l's cubic f*(x) = 5 + 1.2x − 3.4x² + 5.6x³ with σ = 0.1, n = 20, degrees 1, 3, 19. Ours: y = sin(πx) + noise on [−1, 1], with 10 training and 30 test points.
  - The PCB book's 800 V clearance example (1.715 mm) and Tony's pad/drill sizes as answers (60/28, 60/35, 70/38 mil).
- **Lesson shape:** every lesson has 5–9 steps, at least one sim or sim-task, and `sources` citing the sections it uses. A teaching simplification is said out loud: the joint is a rigid link with viscous friction, the message is one tone, the clearance table is the book's "approximate guide" for soldermask-coated traces, and a fab's own rules win.
- **No re-teaching:** a fourth unit doesn't re-teach units 1–3: Robotics has P control (velocity inputs, 4/K_p, the digital-instability limit), motors and gearing, kinematics; RF has AM (modulation index, envelope), FM (constant envelope), dB, antennas, lines; AI has regression, gradient descent, the linear classifier, softmax and cross-entropy, metrics, MLPs and backprop; PCB has layers, trace resistance, footprints, soldermask, trace width and current, vias, ground planes.
- **Sources,** all readable here (scratchpad `books6/` and `src-stage18/`; never OpenStax):
  - **MR:** Lynch & Park, *Modern Robotics* (CUP 2017; Dec 2019 preprint, personal use only: cite, never copy), `https://hades.mech.northwestern.edu/images/2/25/MR-v2.pdf`: §11.2.2.2 Second-Order Error Dynamics (ζ, ω_n; overshoot e^(−πζ/√(1−ζ²)); 2 % settling ≈ 4/(ζω_n)), §11.3.1.2 Feedback Control ("PI Control and Second-Order Error Dynamics": P tracking a ramp lags by c/K_p; PI gives ω_n = √K_i, ζ = K_p/(2√K_i); critical damping K_i = K_p²/4), §11.4.1.1 Feedback Control: PID Control (PD: ζ = (b + K_d)/(2√(K_p M)), ω_n = √(K_p/M); PD leaves error K_p·θ_e = disturbance; PID stability (b + K_d)K_p/M > K_i > 0; "K_i = 0 for many robot controllers"; anti-windup).
  - **Steer:** *Microwave and RF Design I: Radio Systems* (LibreTexts), base `https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Microwave_and_RF_Design_I_-_Radio_Systems_(Steer)/02%3A_Modulation/`: §2.4 Analog Modulation (AM's carrier and sidebands at f_c ± f_m, each as wide as the message; both sidebands carry the same information; FM sidebands spaced f_m with Bessel amplitudes J_n; Carson's rule BW = 2(f_m + Δf) holds about 98 % of the energy; wideband vs narrowband FM), §2.5 Digital Modulation (ASK, FSK, PSK; modulation efficiency = bit rate / bandwidth), §2.6 FSK, §2.13 PSK (BPSK two phases; 2ⁿ states carry n bits).
  - **d2l:** *Dive into Deep Learning*, `https://d2l.ai/chapter_linear-regression/generalization.html` §2.6 Generalization (2.6.1 training vs generalization error; 2.6.2 underfitting and overfitting, polynomial curve fitting, model complexity, dataset size; 2.6.3 validation sets, K-fold cross-validation) and `https://d2l.ai/chapter_linear-regression/weight-decay.html` §2.7 Weight Decay (2.7.1.1 penalized loss L + (λ/2)‖w‖²; 2.7.1.2 the step w ← (1 − ηλ)w − η∇L; the bias is not penalized).
  - **PCB:** Kuphaldt, *Printed Circuit Boards* (ModEL), `https://www.ibiblio.org/kuphaldt/socratic/model/mod_pcb.pdf`: §3.5 Basic layout elements (DRC: clearances to prevent arcing and solder bridges, minimum widths and hole sizes), §3.9.3 Design rule checking using KiCad, §4.2 Trace voltage ratings (IPC-2221 coated: ≤ 30 V 0.05 mm, 31–100 V 0.13 mm, 101–300 V 0.4 mm, 301–500 V 0.8 mm, + 0.00305 mm per volt over 500 V; bare copper needs more; altitude), §4.3 Tony's PCB layout recommendations (pad diameters with drill sizes).
  - **Solder:** Kuphaldt, *Soldering* (ModEL), `https://www.ibiblio.org/kuphaldt/socratic/model/mod_solder.pdf` §2.1 Basic concepts of soldering ("The size of the copper pad surrounding a PCB hole determines the bonding strength of that pad to the fiberglass substrate").
- **Checks:** answers are computed by code. Numeric questions run 25 seeds with finite, non-zero answers. Goals are reachable (`goal.reach` past 5000 settings) and not met at the start. Sliders have at most 40 steps. Readouts are finite at every setting. Negative numbers use "−" (U+2212); units with a space use a no-break space.
- **Phone width:** at 320 px nothing overflows, and labels don't collide.
- Commits end with the two attribution lines. Push only to `ccr-97035f9d-cl4k53`.

## Review Focus

1. **PID beyond MR's stability bound:** with K_i above (b + K_d)K_p/M the simulated error grows; below it, it settles; every readout stays finite over the plotted time at every slider setting. Pinned in `tests/pid.test.js` (Task 1).
2. **Overshoot at and past critical damping:** `overshoot(1)` and `overshoot(1.5)` are 0, never NaN. Pinned in `tests/pid.test.js` (Task 1).
3. **Bessel lines at the largest β on the sliders:** Σ J_n(β)² over |n| ≤ ⌈β⌉ + 10 is within 1e-6 of 1, and J₀ is near 0 at 2.4048. Pinned in `tests/modulation.test.js` (Task 2).
4. **Fitting degree 9 through 10 points** (exact interpolation, badly conditioned): finite weights and training MSE < 1e-9; any λ > 0 gives a smaller ‖w‖. Pinned in `tests/overfit.test.js` (Task 3).
5. **Design-rule helpers at their edges:** a gap narrower than one clearance fits 0 traces (never negative); a drill as big as the pad gives a ring ≤ 0 that fails, not NaN; the clearance is 0.8 mm at exactly 500 V and rises from there. Pinned in `tests/drc.test.js` (Task 4).

---

### Task 1: Robotics unit 4, "PID control" (`learn/subjects/robo/unit4.js`)

**Interfaces:** `M = 0.2`, `B = 0.05`.
- `piTrack(Kp, Ki, c, T, dt = 0.001)` → `{ t: [], e: [] }`: a velocity-input joint (θ̇ = K_p θ_e + K_i ∫θ_e) tracking θ_d = c·t from θ = 0 (MR §11.3.1.2).
- `pidStep({ Kp, Ki, Kd, tau = 0 }, T, dt = 0.001)` → `{ t: [], theta: [] }`: M θ̈ + B θ̇ = τ_PID − tau, setpoint θ_d = 1 rad from rest (MR §11.4.1.1). Integrate with RK4 (or semi-implicit Euler at dt = 0.0005); keep ~300 points for drawing.
- `zetaPI(Kp, Ki)` = K_p/(2√K_i); `zetaPD(Kp, Kd)` = (B + K_d)/(2√(K_p M)); `overshoot(z)` = z < 1 ? e^(−πz/√(1−z²)) : 0; `kiMax(Kp, Kd)` = (B + K_d)K_p/M.

- **robo-u4-l1 "PI control":** explain (P control tracking a ramp θ_d = c·t lags by c/K_p: it needs an error to command any speed); sim: θ_e(t) over 0–2 s for c = 1 rad/s, sliders K_p 1–20 s⁻¹ (step 1, start 4) and K_i 0–100 s⁻² (step 4, start 0), readout error at 2 s; goal |θ_e(2 s)| < 0.01 rad; numeric (lag c/K_p, c ∈ {0.5, 1.5, 3}, K_p ∈ {5, 8, 25}); choice (the integral keeps growing while any error is left, so it supplies the speed without an error); explain (θ̈_e + K_p θ̇_e + K_i θ_e = 0: ω_n = √K_i, ζ = K_p/(2√K_i)); numeric (ζ from K_p, K_i); sim-task (gen K_p ∈ {8, 12, 16}: set K_i for critical damping, K_i = K_p²/4 = 16, 36, 64).
- **robo-u4-l2 "PD control":** explain (with torque inputs the joint has inertia, so a P term alone swings past the target: only friction b damps it; K_d acts as a virtual damper); sim: θ(t) over 0–3 s, sliders K_p 1–20 N·m/rad (step 1, start 5) and K_d 0–3.8 N·m·s/rad (step 0.2, start 0), readouts overshoot (%), ζ; goal overshoot < 2 %; numeric (ζ from K_p, K_d with M, b given); numeric (overshoot % from ζ ∈ {0.2, 0.3, 0.6, 0.7}); choice (K_d works like a damper); numeric (K_d for critical damping, 2√(K_p M) − b); sim-task (gen K_p and an overshoot band, e.g. 10–20 % or 25–40 %, reachable on the K_d grid).
- **robo-u4-l3 "Tuning a PID controller":** explain (a load torque τ_d holds a PD joint off target where K_p θ_e = τ_d; the I term supplies that torque with zero error, MR §11.4.1.1); sim: θ(t) over 0–5 s with τ_d = 0.5 N·m, sliders K_p 1–20, K_d 0–3.8 (step 0.2), K_i 0–20 N·m/(rad·s) (step 1), readouts error at 5 s and overshoot; goal final error < 0.01 rad and overshoot < 10 % (`reach`); numeric (PD error τ_d/K_p); numeric (K_i limit (b + K_d)K_p/M); choice (which gain fixes which fault: P speed/stiffness, I steady error, D overshoot); choice (why many robot controllers use K_i = 0, anti-windup); sim-task (gen K_p, K_d: find a K_i that makes the joint unstable, error at 5 s > 1 rad).
- [ ] **Step 1: Write the failing tests** in `learn/tests/pid.test.js`: 'P tracking lags by c/Kp' (`piTrack(5, 0, 1, 3)` ends within 1e-3 of 0.2); 'PI removes the lag' (`piTrack(10, 25, 1, 3)` ends within 1e-3 of 0); 'PI matches the closed form when Ki = 0' (e(t) = (c/K_p)(1 − e^(−K_p t)) at t = 0.5 within 1e-4); 'PD settles with overshoot e^(−πζ/√(1−ζ²))' (simulated peak − 1 within 0.005 of `overshoot(zetaPD(10, 0.4))`); 'PD leaves tau/Kp' (`pidStep({ Kp: 10, Ki: 0, Kd: 1, tau: 0.5 }, 8)` ends within 1e-3 of 1 − 0.05); 'PID removes it' (Ki = 20 ends within 1e-3 of 1); Review Focus 1 and 2.
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL (module missing).
- [ ] **Step 3: Build** the unit and wire `robo.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check the three lessons at 320 px. Expected: all pass, nothing overflows.
- [ ] **Step 5: Commit** `feat: Robotics unit 4 (PID control)`.

### Task 2: RF & Wireless unit 4, "Modulation" (`learn/subjects/rf/unit4.js`)

**Interfaces:**
- `amLines(fc, fm, m)` → `[{ f, a }]`: carrier a = 1 and sidebands at fc ± fm with a = m/2; `amBandwidth(fmax)` = 2·fmax.
- `besselJ(n, x)` by the integral J_n(x) = (1/π)∫₀^π cos(nτ − x sin τ) dτ (trapezoid, ≥ 2(|n| + x) + 64 points, which converges fast for a periodic integrand); J₋ₙ = (−1)ⁿ Jₙ.
- `fmLines(fc, df, fm)` → `[{ f, a = |J_n(β)| }]` for |n| ≤ ⌈β⌉ + 4, β = df/fm; `carson(df, fm)` = 2(df + fm); `carsonShare(beta)` = Σ_{|n| ≤ ⌊β⌋+1} J_n(β)².
- `keyed(bits, scheme, t)`: the waveform of 4 bits (MSB first, one bit per unit time, carrier 3 cycles per bit) for scheme 0 ASK (off/on), 1 FSK (2 and 4 cycles per bit), 2 BPSK (0° / 180°).

- **rf-u4-l1 "AM sidebands and bandwidth":** explain (a tone at f_m makes two side tones at f_c ± f_m, each m/2 of the carrier; a message band gives two sidebands each as wide as the message, Steer §2.4); sim: spectrum around f_c = 1000 kHz, sliders f_m 1–10 kHz (step 0.5, start 2) and m 0–1 (step 0.05, start 0.5), readouts lower and upper sideband (kHz), bandwidth; goal: the signal just fills an 8 kHz-wide channel (f_m = 4 kHz); numeric (bandwidth of AM for a message up to f_max, e.g. 3.4, 4.5, 7.5 kHz); numeric (the upper sideband's frequency); choice (both sidebands carry the same message, so single sideband needs half the bandwidth); sim-task (gen a channel width: fill it exactly).
- **rf-u4-l2 "FM and Carson's rule":** explain (FM makes many side tones spaced f_m, with heights from J_n(β), β = Δf/f_m; they never quite end, so Carson's rule BW ≈ 2(f_m + Δf) is the width holding about 98 %); sim: spectrum lines with the Carson band shaded, sliders Δf 5–75 kHz (step 5, start 15) and f_m 5–15 kHz (step 1, start 5), readouts β, Carson BW, share inside; goal Carson BW = 120 kHz with β = 5 (Δf 50, f_m 10); numeric (Carson BW); numeric (β); choice (wideband FM: Δf ≫ f_m); sim-task (Carson targets 60, 100, 150 kHz on the grid; any matching pair passes).
- **rf-u4-l3 "ASK, FSK and PSK":** explain (digital modulation switches the carrier between a few states at each clock tick: amplitude (ASK), frequency (FSK) or phase (PSK), Steer §2.5); sim: the 4-bit waveform with the bits printed over it, sliders bits 0–15 (start 0) and scheme 0–2 (start 0, its name printed in the scene); goal: show 1011 in BPSK; choice (which scheme keeps a constant envelope: FSK and PSK); numeric (bits per symbol log₂M, M ∈ {4, 8, 16}); numeric (bit rate = symbol rate · log₂M); numeric (modulation efficiency = bit rate / bandwidth, our own numbers); sim-task (the target waveform drawn faintly from `v`: match its bits and scheme).
- [ ] **Step 1: Write the failing tests** in `learn/tests/modulation.test.js`: 'AM puts sidebands at fc ± fm with height m/2'; 'J0 is near zero at 2.4048 and J1(1.8412) is its peak 0.5819 (±1e-4)'; 'Carson's rule' (`carson(50, 10)` = 120); 'Carson's band holds about 98 %' (`carsonShare(5)` between 0.97 and 1); 'BPSK flips the carrier for a 0'; 'FSK changes cycles per bit, ASK switches off for a 0'; Review Focus 3.
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL.
- [ ] **Step 3: Build** the unit and wire `rf.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check at 320 px. Expected: all pass.
- [ ] **Step 5: Commit** `feat: RF & Wireless unit 4 (Modulation)`.

### Task 3: AI & ML unit 4, "Training & overfitting" (`learn/subjects/ai/unit4.js`)

**Interfaces:**
- `TRAIN` (10 points) and `TEST` (30 points): x evenly spread on [−1, 1] (test points offset from training points), y = sin(πx) + noise from the project's seeded random (`js/random.js`), σ = 0.2, fixed seeds, frozen at module load.
- `polyFit(xs, ys, k, lambda = 0)` → `w` (k + 1 coefficients): least squares on features (1, x, …, x^k) minimizing (1/n)Σ½(ŷ − y)² + (λ/2)Σ_{j≥1} w_j² (the bias w₀ is not penalized, as in d2l §2.7), solved by Householder QR on the design matrix stacked over √(nλ)·I rows (no normal equations).
- `polyEval(w, x)`, `mse(w, pts)` = mean of (ŷ − y)².

- **ai-u4-l1 "Training and test error":** explain (training error is measured on the examples the model learned from; what we care about is error on new examples, estimated on a held-out test set, d2l §2.6.1); sim: degree 0–9 (start 0), points and the fitted curve drawn, readouts training MSE and test MSE; goal: the degree with the lowest test MSE (computed); numeric (MSE of 3 predictions against 3 labels, seeded); choice (training MSE 0.001 but test MSE 0.9: overfitting); choice (both errors high and close: underfitting); sim-task (gen: make the training error tiny, < 1e-6, then read the test error; the solution is degree 9).
- **ai-u4-l2 "Model complexity":** explain (a degree-k polynomial has k + 1 parameters; more parameters bend around the noise, d2l §2.6.2.3; more data makes that harder, §2.6.2.4); sim: degree 1–9 plus the number of training points used, 4–10 (the first n of TRAIN), readouts training and test MSE; goal: at degree 5, the fewest points that leave the training error above 1e-6 (n = 7: with k + 1 or fewer points the curve passes through them all); numeric (parameters k + 1); numeric (K-fold: each fit trains on n(K − 1)/K examples); choice (tune on a validation set, never on the test set, §2.6.3.1); sim-task (gen a degree: find the smallest n that leaves training error above 1e-6, n = k + 2).
- **ai-u4-l3 "Weight decay":** explain (add (λ/2)‖w‖² to the loss, so big weights cost something; each step shrinks w by (1 − ηλ) before the gradient step, d2l §2.7.1); sim: degree 9 on all 10 points, slider λ index 0–12 giving λ = 0 then 10⁻⁶ … 10⁰ (half-decades), readouts λ, training MSE, test MSE, ‖w‖²; goal: test MSE below half its λ = 0 value; numeric (one decay step: w(1 − ηλ) with the data gradient zero); numeric (penalized loss L + (λ/2)‖w‖²); choice (λ → ∞: weights → 0, the model underfits); sim-task (gen a band of test MSE to land in).
- [ ] **Step 1: Write the failing tests** in `learn/tests/overfit.test.js`: 'polyFit recovers an exact quadratic' (y = 1 − 2x + 3x² at 6 points, k = 2, within 1e-9); 'polyFit matches normal equations for small k' (k = 3 on TRAIN within 1e-8); 'weight decay shrinks the weights' (‖w‖² strictly falls as λ rises across the slider); 'the bias is not penalized' (k = 0 gives the mean of y for any λ); 'test error is U-shaped' (test MSE at degree 0 and 9 both exceed the minimum over 0–9, and the minimum is at degree 3–5); Review Focus 4.
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL.
- [ ] **Step 3: Build** the unit and wire `ai.js`. If the frozen data don't give a U shape with its minimum at degree 3–5, change the seeds, not the test.
- [ ] **Step 4: Run** `npm --prefix learn test`; check at 320 px. Expected: all pass.
- [ ] **Step 5: Commit** `feat: AI & ML unit 4 (Training & overfitting)`.

### Task 4: PCB Design unit 4, "Design rules" (`learn/subjects/pcb/unit4.js`)

**Interfaces:**
- `tracesBetween(gap, width, space)` = max(0, ⌊(gap − space)/(width + space) + 1e-9⌋): n traces need n·width + (n + 1)·space ≤ gap.
- `ring(pad, drill)` = (pad − drill)/2; `worstRing(pad, drill, offset)` = ring − offset.
- `minSpacing(volts)`: 0.05 mm (≤ 30 V), 0.13 (≤ 100), 0.4 (≤ 300), 0.8 (≤ 500), 0.8 + 0.00305·(V − 500) above. The PCB book's table prints the 0.8 mm row as "301 to 800 Volts" but its worked example adds the per-volt term above 500 V; we follow the example (ruling at fact-check).

- **pcb-u4-l1 "Trace and space":** explain (a design-rule check (DRC) tests the layout against minimum widths, clearances and hole sizes; clearance prevents arcing and solder bridges, PCB §3.5, §3.9.3); sim: two header pads on a 2.54 mm pitch (pads 1.7 mm, so a 0.84 mm gap) with the traces that fit drawn between them, sliders width 0.10–0.40 mm and space 0.10–0.40 mm (step 0.02, start 0.25/0.25), readouts traces that fit; goal: 2 traces between the pads; numeric (traces between pads, seeded gap, width, space); numeric (gap = pitch − pad); choice (why clearance); sim-task (gen 1, 2 or 3 traces: fit exactly that many).
- **pcb-u4-l2 "Drills and annular rings":** explain (the copper ring left around a hole, the annular ring, is (pad − drill)/2; a bigger pad bonds more strongly to the board, Solder §2.1; the drill can wander, so the ring must survive an offset); sim: a pad and its hole, sliders pad 1.0–2.0 mm (step 0.05, start 1.2), drill 0.6–1.2 mm (step 0.05, start 1.0), offset 0–0.2 mm (step 0.05, start 0.1), readouts ring and worst-side ring; goal: worst-side ring ≥ 0.15 mm; numeric (ring from pad and drill, our own sizes); numeric (smallest pad for a drill, a ring and an offset); choice (what happens when the drill breaks out of the pad); sim-task (gen a drill size and offset: choose a pad with worst ring between 0.15 and 0.25 mm).
- **pcb-u4-l3 "Voltage clearance":** explain (the voltage between two conductors sets how far apart they must be; the book's IPC-2221 table for coated traces; bare copper needs more, and altitude more again, PCB §4.2); sim: two traces at the minimum spacing, slider voltage 0–1000 V (step 25, start 50), readouts spacing (mm) and (mil); goal: the lowest voltage on the slider needing more than 1 mm (575 V); numeric (spacing above 500 V, not 800 V); numeric (the highest voltage a given spacing above 0.8 mm allows); choice (why bare copper and high altitude need more); sim-task (gen a spacing band: set a voltage that needs it).
- [ ] **Step 1: Write the failing tests** in `learn/tests/drc.test.js`: 'two traces fit a 0.84 mm gap at 0.15/0.15' (`tracesBetween(0.84, 0.15, 0.15)` = 2), and exact fits count (`tracesBetween(0.7, 0.1, 0.1)` = 3); 'the annular ring' (`ring(1.6, 0.9)` = 0.35; `worstRing(1.6, 0.9, 0.1)` = 0.25); 'clearance table' (30 → 0.05, 31 → 0.13, 100 → 0.13, 101 → 0.4, 300 → 0.4, 301 → 0.8, 600 → 1.105); Review Focus 5.
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL.
- [ ] **Step 3: Build** the unit and wire `pcb.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check at 320 px. Expected: all pass.
- [ ] **Step 5: Commit** `feat: PCB Design unit 4 (Design rules)`.

### Task 5: Smoke, docs, fact-check, review, push, preview

- [ ] **Step 1:** `learn/tests/e2e/smoke.mjs`: add the four subjects to `FOUR_UNITS`; a stage-18 section that plays every new lesson's sims to their goals; 320 px checks for the PID plot, the FM spectrum, the overfit plot and the annular-ring scene.
- [ ] **Step 2:** README fourth-unit sentence and the `index.html` claude:search meta gain the stage 18 topics.
- [ ] **Step 3:** Fact-check every lesson against its sources into `docs/superpowers/factchecks/2026-12-13-stage18.md`; quote each claim's source line; ledger any number moved off a book example.
- [ ] **Step 4:** Run the smoke in the background on a copy of the tree. Expected: "smoke: all checks passed".
- [ ] **Step 5:** Self-review the whole stage (no subagent tool), update the ledger, commit, push, and republish the preview.
