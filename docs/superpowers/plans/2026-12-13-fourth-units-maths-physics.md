# Fourth Units, Stage 19 (Calculus I–III, Physics) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 4 playable in Calculus I ("Integrals", MATH 1041 + ECE 2342), Calculus II ("Sequences & series", MATH 1042 + ECE 3512), Calculus III ("Vector fields", ECE 3712) and Physics ("Magnetism", PHYS 1062, ECE 3712). 12 lessons. This finishes round 4: every subject then has four units.

**Architecture:**
- **No engine change.** Every sim is a `kind: 'scene'` sim (sliders, toggles, `compute(c, v)`, `draw(c, v)`, `readouts`), as in stage 14. A free sim's `draw` gets `{}` as `v`, so test a generated key (`v.k !== undefined`), not `v` itself.
- **Pure helpers:** each unit exports its few pure helpers, and one test file per unit pins them, written first (RED).
- **Wiring:** each unit is `learn/subjects/<id>/unit4.js`, imported by `learn/subjects/<id>.js` in place of the `<id>-u4` placeholder; the subject file's top comment lists unit 4.

**Tech Stack:** vanilla ES modules, SVG scenes, node:test, Playwright smoke. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 4: fourth units, matched to Temple ECE" (stage 19), plus Quality checks and Sources.

## Global Constraints

- **Copy and numbers:** copy Ohmie's format and subject list only, never its name, logo, art or wording. Lesson text is in our own words. No book problems; our numbers differ from the books' examples:
  - AC §8.3's 1 + ½ + ¼ + … = 2 and §8.6's Σ(−4/5)ᵏ = 5/9 and its 0.0099 error bound.
  - LIEC AC ch. 7's 50 Hz square wave built from harmonics 1–9 (ours: no fixed frequency in the sim; numerics use 60, 400, 1000 Hz).
  - Ellingson Vol. 2 §2.2's DC cable (12 V, 10 Ω, 1.2 A, 3 mm, 96 µN); Vol. 1 §5.25's multicore example; §4.6's A₀x and A₀/r fields; §4.8's H₀/ρ circulation.
- **Lesson shape:** every lesson has 5–9 steps, at least one sim or sim-task, and `sources` citing the sections it uses. Simplifications are said out loud: wires are long and straight, fields are 2-D slices, the sampled capacitor closes the same fraction of its gap each sample.
- **No re-teaching:** Calculus I 1–3 have limits, derivatives and their rules, optimization, related rates, linear approximation; Calculus II 1–3 have Riemann sums, the FTC, **geometric series**, substitution, parts, numerical integration, charge from current, average value, RMS; Calculus III 1–3 have vectors, level curves, partial and directional derivatives, **the gradient**, tangent planes, multiple integrals; Physics 1–3 have kinematics, Newton's laws, energy, work and power, Coulomb's law, E fields, potential.
- **Never OpenStax.** Sources, all readable here (scratchpad `src-stage19/`):
  - **AC:** Boelkins, *Active Calculus* 2nd ed. (`https://activecalculus.org/single2e/`): §4.4 The Fundamental Theorem of Calculus (§4.4.3 basic antiderivatives), §5.1 Constructing accurate graphs of antiderivatives (§5.1.3 antiderivatives of one function differ by a constant; knowing F(a) fixes F), §4.1 Determining distance traveled from velocity (area under a rate is the total change), §8.3 Geometric series (partial sums Sₙ form a sequence; rⁿ → 0 when |r| < 1), §8.4 Taylor series (§8.4.2 the Ratio Test: |r| < 1 converges, > 1 doesn't, = 1 can't tell), §8.6 (§8.6.2 Alternating Series Test and Estimation Theorem: error below the next term).
  - **LIEC:** Kuphaldt, *Lessons In Electric Circuits* (`https://www.ibiblio.org/kuphaldt/electricCircuits/`): DC ch. 13 "Capacitors and calculus" (i = C dv/dt), DC ch. 16 "Voltage and current calculations" (every time constant the values move about 63 % closer to their final values), AC ch. 7 "Square wave signals" (a square wave is a sum of odd harmonics).
  - **Ell1:** Ellingson, *Electromagnetics* Vol. 1 (Virginia Tech, CC BY-SA 4.0, engineering LibreTexts): §2.5 Magnetic flux density (motion is required for a magnetic force), §4.5 Gradient (E = −∇V), §4.6 Divergence (∇·A = ∂Ax/∂x + ∂Ay/∂y + ∂Az/∂z; a uniform field has zero divergence), §4.8 Curl (circulation; the z-part ∂Ay/∂x − ∂Ax/∂y; a uniform field has zero circulation), §5.9 Independence of path, §5.10 KVL for electrostatics (∮E·dl = 0), §5.11 (∇ × E = 0), §5.25 Electrostatic energy (W = ½CV²), §7.4 Ampere's circuital law, §7.5 Field of an infinitely-long straight wire (H = I/(2πρ); right-hand rule).
  - **Ell2:** Ellingson, *Electromagnetics* Vol. 2: §2.1 Lorentz force (F = q(E + v × B)), §2.2 Magnetic force on a current-carrying wire (F = I l × B; parallel wires µ₀I₁I₂/(2πd), attract for same direction; net force on a closed loop in a uniform field is zero).
  - LIEC DC ch. 14 uses the electron-flow left-hand rule; we use conventional current and Ellingson's right-hand rule, and don't cite ch. 14.
- **Checks:** answers are computed by code. Numeric questions run 25 seeds with finite, non-zero answers. Goals are reachable (`goal.reach` past 5000 settings) and not met at the start. Sliders have at most 40 steps. Readouts are finite at every setting. Negative numbers use "−" (U+2212); units with a space use a no-break space (U+00A0, written with Python if the Write tool flattens it).
- **Phone width:** at 320 px nothing overflows and labels don't collide.
- Commits end with the two attribution lines. Push only to `ccr-97035f9d-cl4k53`.

## Review Focus

1. **Sequences at their edges:** k = 1 closes the whole gap in one sample (vₙ = V for n ≥ 1, v₀ = 0); r = 0 and r = −1 give finite dots; `samplesWithin` never loops forever (k > 0). Pinned in `tests/sequences.test.js` (Task 2).
2. **Partial sums at the jump:** the square-wave sum is exactly 0 at x = 0 and π for every N; the Parseval rms error matches a 4000-point sampled rms within 1e-3. Pinned in `tests/sequences.test.js` (Task 2).
3. **Divergent series stay finite:** S_N, the ratio and the next term of Σ1.2ⁿ/n are finite for N ≤ 30. Pinned in `tests/sequences.test.js` (Task 2).
4. **Zero-length path pieces:** a waypoint on A or B gives the straight-path work, finite. Pinned in `tests/vecfield.test.js` (Task 3).
5. **No force cases:** v = 0, v ∥ B, I₁ = 0 or I₂ = 0 give a force of exactly 0, a "no force" label and no arrow (never NaN). Pinned in `tests/magnet.test.js` (Task 4).

---

### Task 1: Calculus I unit 4, "Integrals" (`learn/subjects/calc1/unit4.js`)

**Interfaces:**
- `antiPoly(c)`: coefficients [c₀, c₁, …] of f(t) = Σ cₖtᵏ → those of the antiderivative with F(0) = 0: [0, c₀, c₁/2, c₂/3, …]. `polyAt(c, t)`.
- `capVolts(v0, k, t)` = v0 + k·t²/2: C = 1 µF, a ramp current i = k·t (k in mA/ms, t in ms, v in V).
- `chargeEnergy(I, T, C)` → `{ Q, V, E }` for a constant current I (mA) for T (ms) into C (µF): Q = I·T µC, V = Q/C, E = Q²/(2C) µJ (the area under p = I²t/C).

- **calc1-u4-l1 "Antiderivatives":** explain (F is an antiderivative of f when F′ = f; the power rule backwards, tⁿ → tⁿ⁺¹/(n + 1); one function has a whole family F + C, AC §4.4.3, §5.1.3); sim: f(t) = 3t² − 4t drawn on 0 ≤ t ≤ 3 with the slope of the learner's F(t) = a·t³ + b·t², sliders a 0–2 (step 0.25, start 0) and b −3–1 (step 0.25, start 0), readouts F′(2) and f(2); goal a = 1, b = −2; numeric (F(T) for f = a·tⁿ with F(0) = 0; a ∈ {4, 6, 15}, n ∈ {1, 2, 4}, T ∈ {2, 3}); choice (two antiderivatives of one f differ only by a constant); numeric (f = a·eᵗ, F(0) = 0, so F(T) = a(eᵀ − 1); a ∈ {2, 5}, T ∈ {0.5, 1, 2}); sim-task (gen (a, b) ∈ {(0.5, 1), (1.5, −1), (2, −3), (0.75, −0.5)}, f = 3a·t² + 2b·t printed: match it).
- **calc1-u4-l2 "A capacitor's voltage":** explain (i = C dv/dt, LIEC DC 13, so v is an antiderivative of i/C; the starting voltage fixes the constant: v(t) = v(0) + (1/C)∫₀ᵗ i dτ, AC §5.1); sim: C = 1 µF, a ramp current i = k·t for 0–4 ms, v(t) drawn, sliders v(0) −4–4 V (step 0.5, start 0) and k 0–1 mA/ms (step 0.05, start 0), readouts v(4 ms) and i(4 ms); goal: start at −2 V, end at 4 V (k = 0.75); numeric (constant current: v0 + IT/C; I ∈ {0.5, 2, 5} mA, C ∈ {10, 47, 100} µF, T ∈ {10, 20} ms, v0 ∈ {−3, 1.5} V); numeric (ramp: v0 + kT²/(2C); k ∈ {0.2, 0.5} mA/ms, T ∈ {2, 3, 5} ms, C ∈ {1, 2.2, 4.7} µF, v0 ∈ {0, −1.5} V); choice (same current, same time, one starts 3 V higher: it ends 3 V higher); numeric (back out v(0) from v(T)); sim-task (gen (v0, v_end) ∈ {(−4, 2), (0, 6.8), (2.5, 4.5), (−1, 7)}).
- **calc1-u4-l3 "Energy from power":** explain (power is the rate energy arrives, p = dE/dt, so E = ∫p dt, the area under the power curve, AC §4.1, §4.4); numeric (a ramp up to P over T: E = ½PT; P ∈ {40, 60, 150} W, T ∈ {2, 5, 8} s); numeric (p = k·t²: E = kT³/3; k ∈ {3, 12} W/s², T ∈ {2, 4, 5} s); explain (a constant current into a capacitor: v = It/C and p = vi = I²t/C, a ramp; its triangle is ½CV², matching Ell1 §5.25); sim: C = 100 µF, p(t) drawn with the area shaded, sliders I 0–20 mA (step 1, start 5) and T 0–40 ms (step 2, start 10), readouts V, E (µJ); goal E = 450 µJ; numeric (½CV²; C ∈ {47, 220, 1000} µF, V ∈ {5, 12, 24} V, in mJ); choice (twice the voltage stores four times the energy); sim-task (gen E ∈ {50, 200, 800, 1800} µJ).
- [ ] **Step 1: Write the failing tests** in `learn/tests/antideriv.test.js`: 'antiPoly reverses the power rule' (3t² − 4t → t³ − 2t², and the derivative of the result, by central difference, matches f at t = 0.7 within 1e-6); 'capVolts starts at v0' and 'matches v0 + (1/C)∫i' (trapezoid of i = k·t over 0–4 ms within 1e-6); 'chargeEnergy is ½CV²' and 'is the area under p = I²t/C' (midpoint sum within 1e-6 relative).
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL (module missing).
- [ ] **Step 3: Build** the unit and wire `calc1.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check the three lessons at 320 px. Expected: all pass, nothing overflows.
- [ ] **Step 5: Commit** `feat: Calculus I unit 4 (Integrals)`.

### Task 2: Calculus II unit 4, "Sequences & series" (`learn/subjects/calc2/unit4.js`)

**Interfaces:**
- `sampled(V, k, n)` = V(1 − (1 − k)ⁿ); `samplesWithin(k, p)` = the smallest n ≥ 0 with (1 − k)ⁿ ≤ p (1e-12 slack); `smallestK(n, p)`: the smallest k on the 0.05 grid with `samplesWithin(k, p)` ≤ n.
- `squareSum(N, x)` = (4/π) Σ_{j=1..N} sin((2j − 1)x)/(2j − 1); `squareRms(N)` = √(1 − (8/π²) Σ_{j≤N} 1/(2j − 1)²) (Parseval); `squarePeak(N)`: the largest `squareSum` on (0, π) (≈ 1.18 for large N).
- `SERIES`: [{ name, term(n) }]: Σn/2ⁿ (sum 2), Σ(−1)ⁿ⁺¹/n (ln 2), Σ(−1)ⁿ⁺¹/n² (π²/12), Σ1.2ⁿ/n (diverges); `partial(s, N)`; `fewestTerms(s, tol)` = smallest N with |a_{N+1}| < tol.

- **calc2-u4-l1 "Sequences":** explain (a sequence a₁, a₂, … is a list made by a rule; it converges to L when its terms get and stay as close to L as we like; rⁿ → 0 when |r| < 1, AC §8.3); sim A: dots rⁿ for n = 0–15, slider r −1.5–1.5 (step 0.1, start 0.5), dots past ±2.5 clamp to the edge with a marker, readouts r¹⁵; goal: terms that alternate in sign and are below 0.01 by n = 15 (−0.7 ≤ r < 0); choice (which r converges: −0.95, against −1, −1.05, 1.02); explain (a capacitor charging through a resistor, sampled at equal times, closes the same fraction k of its gap each sample, LIEC DC 16, so vₙ = V(1 − (1 − k)ⁿ)); sim B: V = 5 V, dots vₙ for n = 0–20 with a 1 % band, slider k 0.05–1 (step 0.05, start 0.1), readouts v₁₀ and the first n within 1 %; goal: the smallest k within 1 % by sample 10 (k = 0.4); numeric (vₙ; V ∈ {5, 12}, k ∈ {0.2, 0.3, 0.5}, n ∈ {3, 4, 6}); numeric (samples to within p %; k ∈ {0.1, 0.25, 0.4}, p ∈ {5, 2}); sim-task (gen n ∈ {5, 7, 14, 20}: the smallest k, 0.65, 0.5, 0.3, 0.25).
- **calc2-u4-l2 "A square wave from sines":** explain (a square wave of height ±1 is the series (4/π)(sin x + sin 3x/3 + sin 5x/5 + …), odd harmonics only, LIEC AC 7; S_N keeps the first N terms, AC §8.3); sim: S_N over one period with the square wave dashed, slider N 1–25 (start 1), readouts the top harmonic 2N − 1, rms error, peak; goal rms error < 0.2 (N = 6); numeric (harmonic amplitude 4A/(πk); A ∈ {1, 5, 12} V, k ∈ {3, 5, 7, 9}); numeric (frequency of the N-th term (2N − 1)f₀; f₀ ∈ {60, 400, 1000} Hz, N ∈ {3, 4, 6}); choice (the peak next to each jump stays about 18 % high as N grows; only its width shrinks: what the sim shows, computed); numeric (S_N(π/2) = (4/π)(1 − ⅓ + ⅕ − …), N ∈ {2, 3, 4}); sim-task (gen p ∈ {0.3, 0.25, 0.15, 0.12}: the fewest terms with rms error below p, N = 3, 4, 9, 15).
- **calc2-u4-l3 "Convergence tests":** explain (a series converges when its partial sums settle; the Ratio Test, AC §8.4.2; the Alternating Series Test and its error bound, AC §8.6.2); sim: S_n dots for the chosen series, sliders series 0–3 (its name printed) and N 1–30 (start series 0, N 5), readouts S_N, ratio |a_{N+1}/a_N|, next term |a_{N+1}|; goal: the alternating harmonic series with its error guaranteed below 0.05 in the fewest terms (N = 20); numeric (Σcⁿ/n!'s ratio at n, c/(n + 1); c ∈ {3, 5}, n ∈ {4, 9}); choice (ratio → 1: the test can't tell); numeric (alternating bound 1/(N + 1)ᵖ; p ∈ {2, 3}, N ∈ {4, 6, 9}); choice (Σ1.2ⁿ/n: ratio → 1.2 > 1, diverges); sim-task (gen (series, tol) ∈ {(1, 0.06), (1, 0.035), (2, 0.005), (2, 0.0015)} → N = 16, 28, 14, 25).
- [ ] **Step 1: Write the failing tests** in `learn/tests/sequences.test.js`: 'sampled closes the gap' (`sampled(5, 0.4, 10)` within 1 % of 5, `samplesWithin(0.4, 0.01)` = 10, `smallestK(10, 0.01)` = 0.4); 'square sum approaches the square wave' (`squareSum(25, π/2)` within 0.03 of 1); 'Parseval rms' (`squareRms(6)` < 0.2 ≤ `squareRms(5)`); 'the peak stays near 1.18' (`squarePeak(25)` within 0.005 of 1.179); 'series partial sums' (Σn/2ⁿ at N = 30 within 1e-6 of 2; alternating harmonic at N = 30 within 1/31 of ln 2); 'fewestTerms' (series 1, 0.05 → 20); Review Focus 1–3.
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL.
- [ ] **Step 3: Build** the unit and wire `calc2.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check at 320 px. Expected: all pass.
- [ ] **Step 5: Commit** `feat: Calculus II unit 4 (Sequences & series)`.

### Task 3: Calculus III unit 4, "Vector fields" (`learn/subjects/calc3/unit4.js`)

**Interfaces:**
- `FIELDS`: [uniform (1, 0.5), outward (x, y), swirl (−y, x), saddle (x, −y)], each `{ name, F([x, y]) }`.
- `work(F, pts, n = 400)`: ∫F·dl along the polyline `pts` (midpoint rule per piece; a zero-length piece adds 0).
- `div(F, [x, y], h = 1e-4)` and `curl(F, [x, y], h = 1e-4)` (the z-part) by central differences; `linear({ a, b, c, d })` = (ax + by, cx + dy).

- **calc3-u4-l1 "Vector fields":** explain (a vector field attaches an arrow to every point, F(x, y) = (P, Q): E around charges, B around a wire, Ell1 §4.5, §2.5); sim: a 7 × 7 grid of arrows for the chosen field and a probe, sliders field 0–3 (name printed, start 1), x and y −3–3 (step 0.5, start 1, 1), readouts P, Q, |F|; goal: in the swirl field, find where F = (0, 2) (x = 2, y = 0); numeric (|F| at a point for F = (xy, x − y)); choice ((x, y) points straight away from the origin, longer farther out); numeric (Q at a point for F = (y², x + 2y)); sim-task (gen field and target: outward (−2, 1.5) → (−2, 1.5); swirl (1, −2.5) → (−2.5, −1); saddle (2.5, 1) → (2.5, −1)).
- **calc3-u4-l2 "Gradient fields and potential":** explain (a field that is a gradient, F = ∇f, has work from A to B = f(B) − f(A), whatever the path; E = −∇V gives V_B − V_A = −∫E·dl, Ell1 §4.5, §5.9); sim: A = (−2, 1), B = (2, 2), a bent path A → W → B and the straight path, sliders field 0–1 (gradient (y, x) = ∇(xy), swirl (−y, x); start 0), waypoint x, y −3–3 (step 0.5, start 0, 0), readouts bent-path work, straight-path work; goal: make the two works differ by at least 4 (only the swirl field can); numeric (work in ∇(x²y) from A to B, seeded points); choice (∮E·dl around any closed loop in an electrostatic field is 0, KVL, Ell1 §5.10); numeric (circulation of (−y, x) around a circle of radius R: 2πR²; R ∈ {0.5, 1.5, 2, 3}); choice (so (−y, x) is not a gradient field); sim-task (gen target work ∈ {−10, 0, 4, 9} in the swirl field: any waypoint giving it).
- **calc3-u4-l3 "Divergence and curl":** explain (divergence ∂P/∂x + ∂Q/∂y is net outflow per unit area: a source or a sink, Ell1 §4.6; curl ∂Q/∂x − ∂P/∂y is circulation per unit area, Ell1 §4.8); sim: arrows of (ax + by, cx + dy), sliders a, b, c, d −2–2 (step 0.5; start 1, 0, 0, 1), readouts div, curl; goal div = 0 and curl = 2 (reach a = 0, b = −1, c = 1, d = 0); numeric (div of (x²y, xy³) at a point: 2xy + 3xy²); numeric (curl of (−xy², x³) at a point: 3x² + 2xy); choice (∇ × E = 0 for an electrostatic field, Ell1 §5.11); choice (a uniform field has zero divergence and zero curl); sim-task (gen (div, curl) ∈ {(−2, 0), (0, −3), (1, 2), (3, −1)}, with `reach`).
- [ ] **Step 1: Write the failing tests** in `learn/tests/vecfield.test.js`: 'div and curl of a linear field' (a + d and c − b within 1e-6 at three points); 'gradient work is path-independent' (∇(xy) from A to B via three waypoints all within 1e-6 of 6); 'swirl circulation' (around a 64-gon of radius 2 within 1 % of 8π); 'curl of a gradient is 0' (∇(x²y) at two points within 1e-5); Review Focus 4.
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL.
- [ ] **Step 3: Build** the unit and wire `calc3.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check at 320 px. Expected: all pass.
- [ ] **Step 5: Commit** `feat: Calculus III unit 4 (Vector fields)`.

### Task 4: Physics unit 4, "Magnetism" (`learn/subjects/phys/unit4.js`)

**Interfaces:** `MU0 = 4π × 10⁻⁷`.
- `magForce(q, [vx, vy], Bz)` → [Fx, Fy] = q·Bz·(vy, −vx): F = q v × B with B out of the page (Ell2 §2.1).
- `wireB(I, rho)` = µ₀I/(2πρ) (SI; Ell1 §7.5, B = µ₀H in free space).
- `wirePull(I1, I2, d)` = µ₀I₁I₂/(2πd) per metre, positive = attract (Ell2 §2.2); `segmentForce(I, L, B, deg)` = I·L·B·sin θ.

- **phys-u4-l1 "Force on a moving charge":** explain (a magnetic field pushes only on moving charge, Ell1 §2.5: F = q v × B, size |q|vB sin θ, at right angles to both v and B, Ell2 §2.1); sim: top view, B out of (⊙) or into (⊗) the page, q = +2 µC, sliders speed 0–1000 m/s (step 50, start 200), B −0.5–0.5 T (step 0.05, start 0.2), direction 0–315° (step 45, start 0), readouts |F| (mN) and its direction; goal: force straight up (+y) of 0.3 mN; numeric (|F| = |q|vB sin θ; q ∈ {1.5, 3} µC, v ∈ {400, 2500} m/s, B ∈ {0.2, 0.8} T, θ ∈ {30, 90, 150}°); choice (an electron feels the opposite direction); choice (at rest or moving along B: no magnetic force); numeric (velocity selector: qE balances qvB when v = E/B; E ∈ {6, 15, 40} kV/m, B ∈ {0.02, 0.05, 0.12} T); sim-task (gen direction and size: +x 0.6 mN, −x 0.2 mN, +y 0.45 mN, −y 1 mN).
- **phys-u4-l2 "Field of a wire":** explain (a long straight current makes a field that circles it, B = µ₀I/(2πρ), falling as 1/ρ; thumb along the current, fingers curl with B, Ell1 §7.4, §7.5); sim: top view, the wire at the centre (current out of the page for I > 0), circling arrows and a probe, sliders I −20–20 A (step 2, start 4) and ρ 1–10 cm (step 0.5, start 5), readouts B (µT) and its sense (counter-clockwise or clockwise); goal 100 µT counter-clockwise; numeric (B at ρ; I ∈ {3, 25, 120} A, ρ ∈ {2, 5, 30} cm, in µT); numeric (the distance where B falls to a value; I ∈ {10, 40} A, B ∈ {20, 50, 80} µT, in cm); choice (current north, point east: B into the page); choice (twice as far, half the field); sim-task (gen B and sense ∈ {40 cw, 160 ccw, 60 ccw, 24 cw}).
- **phys-u4-l3 "Force on a wire":** explain (current is moving charge, so a wire in B feels F = I l × B, size ILB sin θ; two parallel wires each sit in the other's field: µ₀I₁I₂/(2πd) per metre, attracting for currents the same way, Ell2 §2.2); sim: two parallel wires side view with current arrows and force arrows, sliders I₁ 0–20 A (step 2, start 10), I₂ −20–20 A (step 2, start 10), d 2–20 mm (step 2, start 10), readouts force per metre (mN/m) and attract/repel; goal repel at 2 mN/m; numeric (ILB sin θ; I ∈ {2, 7.5} A, L ∈ {5, 30} cm, B ∈ {50, 400} mT, θ ∈ {30, 90}°); numeric (force per metre; I₁ ∈ {15, 60} A, I₂ ∈ {25, 40} A, d ∈ {4, 8, 25} mm, in mN/m); choice (same direction: attract); choice (a closed loop in a uniform field: no net force, but it can turn: the idea behind a motor); sim-task (gen force and sense ∈ {repel 0.8, attract 3.2, repel 6, attract 0.5} mN/m).
- [ ] **Step 1: Write the failing tests** in `learn/tests/magnet.test.js`: 'F = qv × B' (`magForce(2e-6, [300, 0], 0.5)` = [0, −3e-4] within 1e-12, and +y for v along −x); 'force is perpendicular to v' (dot product 0 at 8 angles); 'field of a wire' (`wireB(10, 0.02)` = 1e-4 within 1e-9, and halves at twice the distance); 'parallel wires' (`wirePull(10, −10, 0.01)` = −2e-3 within 1e-12, positive for same-sign currents); 'segment force' (`segmentForce(2, 0.5, 0.4, 30)` = 0.2 within 1e-12); Review Focus 5.
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL.
- [ ] **Step 3: Build** the unit and wire `phys.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check at 320 px. Expected: all pass.
- [ ] **Step 5: Commit** `feat: Physics unit 4 (Magnetism)`.

### Task 5: Smoke, docs, fact-check, review, push, preview

- [ ] **Step 1:** `learn/tests/e2e/smoke.mjs`: add the four subjects to `FOUR_UNITS` (now all 18); a stage-19 section that plays every new lesson's free sim to its goal (targets checked against the goal functions first); 320 px checks for the square-wave plot, the divergence-curl field and the wire field.
- [ ] **Step 2:** README: every subject has a playable fourth unit; the maths and physics lesson lists; `index.html` claude:search meta gains the stage 19 topics.
- [ ] **Step 3:** Fact-check every lesson against its sources into `docs/superpowers/factchecks/2026-12-13-stage19.md`; quote each claim's source line; ledger any number moved off a book example.
- [ ] **Step 4:** Run the smoke in the background on a copy of the tree. Expected: "smoke: all checks passed".
- [ ] **Step 5:** Self-review the whole stage (no subagent tool), update the ledger, commit, push, and republish the preview.
