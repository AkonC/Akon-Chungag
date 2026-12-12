# Third Units, Stage 14 (Calculus I–III, Physics) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 3 playable in Calculus I ("Using derivatives", MATH 1041 + ECE 2342), Calculus II ("Using integrals", MATH 1042 + ECE 2342), Calculus III ("Multiple integrals", ECE 3712) and Physics ("Electric fields", PHYS 1062, ECE 3712). 12 lessons. This finishes round 3: every subject then has three units.

**Architecture:**
- No engine change: every sim is a `kind: 'scene'` sim (sliders and toggles, `compute(ctrl, vals)`, `draw(ctrl, vals)`, `readouts`), as in stages 10 and 13. A sim-task's generated values reach `compute` and `draw` as `vals`.
- Each unit is `learn/subjects/<id>/unit3.js`, imported by `learn/subjects/<id>.js` in place of the `<id>-u3` placeholder; each subject file's top comment becomes "Units 1 (…), 2 (…) and 3 (…) are playable; later units are "Coming soon"."
- Each unit exports its few pure helpers, and one test file per unit pins them (RED first).

**Tech Stack:** vanilla ES modules, SVG scenes, node:test, Playwright smoke. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 3: third units, matched to Temple ECE" (stage 14), plus Quality checks and Sources.

## Global Constraints

- Copy Ohmie's format and subject list only; never its name, logo, art or wording. Lesson text is our own words. No problems copied from the books: numbers differ from their worked examples and exercises (checked at fact-check, ledgered if moved).
- Every lesson has 5–9 steps, at least one sim or sim-task, and `sources` citing the sections it uses. Simplifications are said out loud.
- A third unit doesn't re-teach units 1–2: Calculus I 1–2 have limits, the derivative as a slope, the power, product, quotient and chain rules and the derivatives of sin, cos, eˣ; Calculus II 1–2 have Riemann sums, the FTC, geometric series, substitution, parts, numerical integration; Calculus III 1–2 have vectors, level curves, partial derivatives, directional derivatives, the gradient, tangent planes; Physics 1–2 have kinematics, projectiles, Newton's second law, energy, work and power.
- **Never OpenStax.** Sources, all readable here (scratchpad `src-stage14/`):
  - **AC**: Boelkins, *Active Calculus* 2nd ed. (`activecalculus.org/single2e/`, CC BY-SA per its source): §1.8 The tangent line approximation, §3.1 Related rates, §3.5 Using derivatives to solve optimization problems (global extrema: critical points and endpoints), §3.6 Applied optimization, §4.1 Determining distance traveled from velocity, §4.3 The definite integral (§4.3.4 average value, (1/(b − a))∫f), §6.3 Density, mass, and center of mass.
  - **ACM**: Schlicker, Austin & Boelkins, *Active Calculus – Multivariable* (`activecalculus.org/multi/`): §11.1 Double Riemann sums and double integrals over rectangles (a density's double integral is a total, "such as electric charge"), §11.2 Iterated integrals (Fubini), §11.4 Applications of double integrals (charge density), §11.5 Double integrals in polar coordinates (dA = r dr dθ).
  - **Ellingson**: Ellingson, *Electromagnetics* Vol. 1 (Virginia Tech, CC BY-SA 4.0), on engineering LibreTexts, ch. 5: §5.1 Coulomb's law (F = q₁q₂/(4πεR²), E = F/q), §5.2 Field due to point charges (superposition), §5.3 Charge distributions (surface density ρ_s, Q = ∫ρ_s ds), §5.8 Force, energy and potential difference (W = qV), §5.12 Potential due to point charges (V = q/(4πεr)), §5.14 E = −∇V, §5.16 Potential field within a parallel-plate capacitor (E = V/d between the plates).
  - **LIEC II**: Kuphaldt, *Lessons In Electric Circuits* Vol. II ch. 1 "Measurements of AC magnitude" (a sine's average is 0; "practical" average; RMS as the DC value that heats a resistor the same; peak, average and RMS coefficients).
- Don't reuse book examples: AC §3.1's 13 V across a resistance rising 0.4 Ω/s, its sand cone; AC §3.5's 20 cm wire; ACM §11.4's disks x² + y² ≤ 12 (σ = 14 + x² + y²) and ≤ 14 (σ = 7 + …); LIEC II's 2 Ω / 50 W heating example.
- Answers are computed by code. Numeric questions run 25 seeds with finite, non-zero answers; goals are reachable and not met at the start; sliders have at most 40 steps; readouts return finite numbers (no R = 0 on a Coulomb slider).
- Phone width 320 px: nothing overflows. Units with a space use a no-break space in step text. Worked solutions write powers of ten with `formatSci`, and "a"/"an" before a number with `article` (both in `js/answer.js`); `tests/wording.test.js` covers the new lessons automatically.
- Commits end with the two attribution lines. Push only to `ccr-97035f9d-cl4k53`.

## Review Focus

1. **Maximum power:** for every source resistance the l1 sim offers, `dPdR` is positive just below R_L = R_s and negative just above, and P(0) = 0 is finite. Pinned in `tests/optimize.test.js` (Task 1).
2. **RMS by sampling:** `rms` of a sampled sine over whole periods equals V_p/√2 within 1e-6, and of a pulse train V_p·√D. Pinned in `tests/rms.test.js` (Task 2).
3. **Average-value balance:** for each l2 waveform, the line h at which the areas above and below balance equals `average(f, a, b)`. Pinned in `tests/rms.test.js` (Task 2).
4. **Sums converge:** the l1 double midpoint sum at 10 × 10 is within 1 % of the exact charge, and the l3 ring sum at its finest setting within 1 % of the exact disk charge. Pinned in `tests/multint.test.js` (Task 3).
5. **A field null on the grid:** for each l2 charge pair, `fieldAt` at the probe position the sliders reach is 0 (to 1e-9 relative), and no slider puts the probe on a charge. Pinned in `tests/efield.test.js` (Task 4).

---

### Task 1: Calculus I unit 3 (`calc1-u3`, "Using derivatives")

**Interfaces:** Exports `loadPower(RL, V, Rs)` = V²·RL/(Rs + RL)²; `dPdR(RL, V, Rs)` = V²(Rs − RL)/(Rs + RL)³; `tangentLine(f, df, a)` → `(x) => f(a) + df(a)(x − a)`.

- **calc1-u3-l1 "Maximum power":** scene: P(R_L) for V = 12 V and R_s = 20 Ω (0 ≤ R_L ≤ 100 Ω), the tangent at the slider's R_L; slider R_L 0–100 Ω (step 4... chosen so 20 is on the grid); readouts P, dP/dR_L. Explain (AC §3.5: a global max is at a critical point or an endpoint; maximum power transfer as the ECE 2342 case); sim (goal: dP/dR_L = 0); numeric (P_max = V²/(4R_s)); numeric (the critical point of a solar-panel style P(V) = V(I₀ − kV), V* = I₀/(2k)); choice (on a closed interval check the endpoints too); sim-task (R_s variants 10, 40, 60 Ω drawn from `vals`).
- **calc1-u3-l2 "Related rates":** scene: a capacitor charged by a constant current: v(t) = (I/C)·t as a line, with its slope; sliders I 0.5–5 mA, C 1–10 µF; readout dv/dt (V/ms). Explain (AC §3.1: differentiate the equation that links the quantities with respect to time; q = Cv, i = dq/dt, so dv/dt = i/C); sim (goal: dv/dt = 0.5 V/ms); numeric (dv/dt from i and C); numeric (P = V²/R with V rising: dP/dt = 2V·(dV/dt)/R); choice (why both sides are differentiated with respect to t); sim-task (dv/dt targets).
- **calc1-u3-l3 "Linear approximation":** scene: y = eˣ near a point a with its tangent line, a second point a + Δx, and the gap between curve and line; sliders a, Δx; readouts f(a + Δx), L(a + Δx), error %. Explain (AC §1.8: L(x) = f(a) + f′(a)(x − a); the small-signal idea: near an operating point a curve acts like its tangent); sim (goal: the largest Δx with error under 1 % at a = 0); numeric (estimate √x near a perfect square); numeric (estimate f(a + Δx) from f(a) and f′(a) given as numbers); choice (concave up → the tangent line under-estimates, AC §1.8); sim-task (error-bound targets).
- [ ] Test `tests/optimize.test.js` first (RED): `loadPower(20, 12, 20)` = 1.8; `dPdR(20, 12, 20)` = 0; Review Focus 1; `tangentLine(Math.exp, Math.exp, 0)(0.1)` = 1.1. Build, wire `calc1.js`, `npm test`, 320 px. Commit `feat: Calculus I unit 3 (Using derivatives)`.

### Task 2: Calculus II unit 3 (`calc2-u3`, "Using integrals")

**Interfaces:** Exports `integrate(f, a, b, n = 2000)` (midpoint rule); `average(f, a, b)` = integrate/(b − a); `rms(f, a, b)` = √average(f²); waveforms `sine(t)`, `halfWave(t)`, `fullWave(t)`, `pulse(D)(t)` with period 1.

- **calc2-u3-l1 "Charge from current":** scene: a current i(t) (a decaying pulse I₀e^(−t/τ) and a ramp-then-hold shape, by toggle), the area from 0 to T shaded; slider T; readout q (µC). Explain (AC §4.1: the area under a rate curve is the total change; i = dq/dt so q = ∫i dt; area below the axis counts negative); sim (goal: q = a target); numeric (charge from a constant then ramped current, by areas); numeric (q = I₀τ(1 − e^(−T/τ))); choice (a current that reverses sends charge back: net vs total); sim-task (charge targets).
- **calc2-u3-l2 "Average value":** scene: one period of a waveform (toggle between half-wave, full-wave and a ramp) and a horizontal line at height h, with the area above the line and the gap below shaded; slider h; readouts the two areas. Explain (AC §4.3.4: f_avg = (1/(b − a))∫f, the height of the rectangle with the same area; LIEC II: a sine's average over a cycle is 0); sim (goal: the areas balance); numeric (average of a ramp or step shape); numeric (full-wave average 2V_p/π); choice (why a meter's "average" of a sine uses its rectified shape, LIEC II); sim-task (other waveforms).
- **calc2-u3-l3 "RMS":** scene: v(t) and v(t)² over one period, with the mean of v² and the DC level whose square matches; slider a DC voltage; readouts the AC power and the DC power in a 10 Ω load. Explain (LIEC II: RMS is the DC value that heats a resistor the same; V_rms = √(average of v²); sine V_p/√2); sim (goal: DC power equals the AC power); numeric (V_rms of a sine from V_p); numeric (V_rms of a pulse train, V_p√D); choice (RMS vs average for power); sim-task (other waveforms).
- [ ] Test `tests/rms.test.js` first (RED): `integrate(x => x, 0, 2)` = 2; `average(sine, 0, 1)` ≈ 0; `average(fullWave, 0, 1)` ≈ 2/π; Review Focus 2 and 3. Build, wire `calc2.js`, `npm test`, 320 px. Commit `feat: Calculus II unit 3 (Using integrals)`.

### Task 3: Calculus III unit 3 (`calc3-u3`, "Multiple integrals")

**Interfaces:** Exports `doubleMidpoint(f, [a, b], [c, d], m, n)`; `iterated(f, [a, b], [c, d])` (inner in y, outer in x); `ringSum(sigma, R, n)` = Σ σ(r_i)·2π·r_i·Δr at ring midpoints; `diskCharge(sigma, R)` (the polar integral, fine sum).

- **calc3-u3-l1 "Double sums":** scene: a rectangular plate cut into m × n cells, each shaded by a charge density σ(x, y) at its midpoint; sliders m, n 1–10; readouts the double sum and the exact charge. Explain (ACM §11.1: Σ f(x_ij, y_ij)ΔA → ∬f dA; a density's integral is a total, "such as electric charge"); sim (goal: within 1 %); numeric (a 2 × 2 midpoint sum by hand); numeric (uniform density: Q = σ·area); choice (what ∬σ dA means); sim-task (error targets).
- **calc3-u3-l2 "Iterated integrals":** scene: the plate with a slice at x, the slice's integral A(x) = ∫σ(x, y)dy as a bar, and the running total ∫A(x)dx; slider x; readouts A(x), total so far. Explain (ACM §11.2: integrate one variable at a time; Fubini: either order on a rectangle); sim (goal: sweep to the end); numeric (∬ of a product form over a rectangle); numeric (∬ of a sum form); choice (swapping the order gives the same answer on a rectangle); sim-task (stop where the total reaches a fraction).
- **calc3-u3-l3 "Polar: charge on a disk":** scene: a disk cut into n rings, each shaded by σ(r); slider n 1–20 and toggle σ uniform / σ ∝ r; readouts the ring sum and the exact charge. Explain (ACM §11.5: dA = r dr dθ, a polar cell's area grows with r; Ellingson §5.3: Q = ∫ρ_s ds); sim (goal: within 1 %); numeric (uniform σ: Q = σπR²); numeric (σ = kr: Q = 2πkR³/3); choice (why the extra r); sim-task (targets).
- [ ] Test `tests/multint.test.js` first (RED): `doubleMidpoint((x, y) => 1, [0, 2], [0, 3], 1, 1)` = 6; `iterated((x, y) => x * y, [0, 1], [0, 2])` = 1; `diskCharge(() => 1, 1)` ≈ π; Review Focus 4. Build, wire `calc3.js`, `npm test`, 320 px. Commit `feat: Calculus III unit 3 (Multiple integrals)`.

### Task 4: Physics unit 3 (`phys-u3`, "Electric fields")

**Interfaces:** Exports `K = 8.99e9`; `coulomb(q1, q2, R)` = K·q₁q₂/R² (signed: + repels); `fieldAt(charges, [x, y])` → `[Ex, Ey]` by superposition; `potentialAt(charges, [x, y])` = Σ K·q/r; `plateField(V, d)` = V/d.

- **phys-u3-l1 "Coulomb's law":** scene: two charges on a line with equal and opposite force arrows (length on a log scale); sliders q₁, q₂ (−5…5 nC, step 1, zero skipped or allowed with F = 0), R 1–10 cm; readouts F (N), "repel"/"attract". Explain (Ellingson §5.1: F ∝ q₁q₂/R², 1/(4πε)); sim (goal: an attracting force above a threshold); numeric (F from charges and distance); numeric (doubling R quarters F, asked as a new force); choice (in a material with larger ε the force is smaller); sim-task (force targets).
- **phys-u3-l2 "Field of point charges":** scene: two fixed charges and a probe point, with E₁, E₂ and their sum drawn as arrows; sliders probe x, y (grid steps that include each pair's null point); readouts |E|, Ex, Ey. Explain (Ellingson §5.1–5.2: E = F/q; superposition; away from + charges); sim (goal: find where E = 0 between two like charges); numeric (|E| of one charge at r); numeric (E midway between +q and −q); choice (direction of E near a negative charge); sim-task (null points for other charge pairs).
- **phys-u3-l3 "Uniform field and potential":** scene: two parallel plates, field arrows between them, and a charge moving from one plate to the other; sliders V 0–100 V, d 1–10 mm; readouts E (kV/m), energy gained by an electron (eV). Explain (Ellingson §5.16: between plates E = V/d, uniform; §5.8: W = qV; §5.14: E points from high to low potential); sim (goal: E = 10 kV/m); numeric (E from V and d); numeric (V = q/(4πεr) of a point charge, §5.12); choice (which way E points relative to V); sim-task (E targets).
- [ ] Test `tests/efield.test.js` first (RED): `coulomb(1e-9, 1e-9, 0.01)` ≈ 8.99e-5; `fieldAt([{ q: 1e-9, at: [0, 0] }], [1, 0])` ≈ [8.99, 0]; `plateField(100, 0.01)` = 1e4; Review Focus 5. Build, wire `phys.js`, `npm test`, 320 px. Commit `feat: Physics unit 3 (Electric fields)`.

### Task 5: Smoke, docs, fact-check, review, push, preview

- [ ] `tests/e2e/smoke.mjs`: THREE_UNITS becomes every subject; a stage-14 section plays every new lesson to its end (sim and sim-task targets) and checks unit 3 is playable and Practice opens for each; 320 px checks for one scene per unit (the power curve, the RMS plot, the ring disk, the field arrows).
- [ ] README: "All 18 subjects … also have a playable third unit" and the four new unit lists; the claude:search meta in `index.html` gains the new topics.
- [ ] Fact-check every lesson against its cited sections, `docs/superpowers/factchecks/2026-12-12-stage14.md`, fixes made test-first.
- [ ] Self-review of the stage (no subagent tool), ledger `Final review: self-review (no subagent tool)`; Critical/Important fixed test-first; minors ledgered.
- [ ] `task-done 5`, archive the ledger to `scratchpad/ledgers/stage14.md`, delete the workspace, push, republish the preview.
