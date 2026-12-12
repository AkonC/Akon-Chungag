# Second units, stage 10 (Calculus I–III, Physics) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Calculus I, Calculus II, Calculus III and Physics a playable unit 2 of three lessons each, so all 18 subjects have two units.

**Architecture:** Each unit is one file, `learn/subjects/<id>/unit2.js`, wired into `learn/subjects/<id>.js` in place of its "Coming soon" placeholder. The units use the existing scene engine and add no engine code. Each unit exports its few pure helpers, and a test file pins them.

**Tech Stack:** Vanilla ES modules, `node --test`, Playwright smoke.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md` (section "Round 2: second units").

## Global Constraints

- Lessons follow the starter rules. Each has 5–9 steps and at least one sim or sim-task. Every answer is computed from the shown values. Each lesson lists its sources. The text is our own words, and no book problem is copied.
- Use the unit titles the subjects already show: calc1-u2 "Derivative rules", calc2-u2 "Integration techniques", calc3-u2 "Gradients", phys-u2 "Energy & work".
- Each unit builds on its unit 1 and doesn't repeat it. Calculus I unit 1 already covers limits, the slope of a tangent and the power rule.
- **No OpenStax** (its pages forbid machine reading). Unit 2 files use their own book constants; unit 1's OpenStax citations stay as they are.
- Books:
  - **AC**: Boelkins, *Active Calculus* 2nd ed. (CC BY-SA), §2.2, §2.3, §2.5, §5.3, §5.4 and §5.6. Read from the authors' PreTeXt source on GitHub; activecalculus.org blocks automated reads with a bot check.
  - **ACM**: Schlicker et al., *Active Calculus Multivariable*, §10.4 Linearization and §10.6 Directional Derivatives and the Gradient (PreTeXt source on GitHub).
  - **GB**: Gea-Banacloche, *University Physics I – Classical Mechanics* (LibreTexts, CC BY-NC 4.0), §4.1, §5.1, §5.2, §5.4, §5.5, §7.2, §7.5 and §7.6.
- Don't reuse book examples or exercises:
  - AC: z³cos z, sin t/2ᵗ, C(x) = sin(x²), sin(2x), e^{x²}, x·e^{x²}, (5x − 3)⁶, x cos x, x sin x, x eˣ, ln x, x ln x, x² ln x, e^{2x}, sin(3x), 1/(1 + x²), 1/x² on [1, 2], 1 − x² on [0, 1], e^{−x²} on [0, 1].
  - ACM: the walker through (2, 1) along ⟨3, 4⟩; f = −x + 2xy − y at (1, 2); the estimates f(2.2, 1), f(2, 0.8) and f(2.2, 0.8); x²y.
  - GB: the carts (1 kg and 2 kg); Tarzan's 15 m swing at 90 kg and 70 kg.
- The answer checker reads decimals, fractions and 1.5e2, but not π, e, √ or %. Questions with such answers ask for a decimal.
- Numeric answers are finite and non-zero. Sliders have at most 40 steps. Goals are not met at the start. Grids of 5000 settings or fewer are checked in full.
- Commits end with the two attribution lines. Push only to `ccr-97035f9d-cl4k53`.

## Review Focus

1. **Float dust in readouts.** cos(π/2) = 6.1e−17 and 4cos 135° + 4sin 135° = 4.4e−16 must read "0", not "6.12e-17", and the goals must accept them. Every unit snaps |x| < 1e−9 to 0 before showing it. Pinned by `tests/rules.test.js` and `tests/gradient.test.js`.
2. **Slider steps of π/12.** The grid stores values rounded to 10 decimals, so a goal of "slope = −1" must use a tolerance, not ===. Pinned by `tests/rules.test.js` (the goal holds at the grid's 12th value).
3. **"Fewest subintervals" tasks** depend on where the error first drops below the bar. The bars must sit well away from any error value, so float noise can't move the answer. Pinned by `tests/numint.test.js`, which computes the error at each n and checks the margins.
4. **The parts picture** must tile: ∫v du + ∫u dv = uv at every b, so the readouts add up. Pinned by `tests/numint.test.js`.
5. **Narrow screens.** The parts picture, the trapezoid chart with 12 strips, the gradient map and the energy bars fit at 320 px. Pinned by the smoke test's 320 px checks (Task 5).

---

### Task 1: Calculus I unit 2 (`learn/subjects/calc1/unit2.js`, `calc1-u2` "Derivative rules")

**Interfaces (Produces):** `clean(x)` = 0 when |x| < 1e−9, else x; `numDeriv(f, x)` = (f(x + h) − f(x − h))/(2h) with h = 1e−5.

- [ ] `tests/rules.test.js` (RED first): numDeriv(Math.sin, 0) ≈ 1; numDeriv(x ↦ x³, 2) ≈ 12; clean(Math.cos(Math.PI / 2)) === 0; the l1 sim's goal holds at the slider's 12th grid value (a = π) and not at its start.
- [ ] **l1 "Sine, cosine and eˣ"** (AC §2.2, §2.1):
  - explain: d/dx sin x = cos x; d/dx cos x = −sin x; d/dx eˣ = eˣ.
  - sim: a point at a on y = sin x with its tangent; a slider 0–2π, step π/12, start 0. The dashed cos curve and a dot at (a, cos a) show that the slope traces cos. Goal: slope −1, at a = π.
  - numeric: f(x) = a·sin x + b·eˣ; f′(0) = a + b, with a ∈ {2, 3, 5} and b ∈ {1, 4}.
  - choices: the derivative of cos x; the function that is its own derivative.
  - sim-task: a slope slider (0–4, step 0.25, start 0) for the tangent to eˣ where y ∈ {0.5, 1, 2, 3}.
- [ ] **l2 "Product and quotient rules"** (AC §2.3):
  - explain: (fg)′ = f g′ + g f′; (f/g)′ = (g f′ − f g′)/g².
  - sim: the area model. A rectangle f × g, with f = 2 + t and g = 1 + 2t, grows by Δt (slider 0.05–0.5, step 0.05, start 0.5). The two strips and the corner are drawn. Goal: the corner Δf·Δg is under 5% of the change (Δt ≤ 0.1).
  - numeric: d/dx (x² + 1)(3x − 2) at a ∈ {1, 2, 3} gives 8, 31, 72.
  - numeric: d/dx (3x + 1)/(x + 2) = 5/(x + 2)², at a ∈ {0, 1, 3}.
  - numeric: (fg)′(2) from a table of f(2), f′(2), g(2) and g′(2), three sets.
  - choice: (fg)′ is not f′g′ (x · x).
  - sim-task: a slope slider (−2 to 5, step 0.25, start 0) for the tangent to x²(x − 2) at a ∈ {1, 1.5, 2}, so slopes −1, 0.75, 4.
- [ ] **l3 "The chain rule"** (AC §2.5):
  - explain: d/dx f(g(x)) = f′(g(x))·g′(x): outside derivative at the inside, times the inside's derivative.
  - sim: y = sin(kx) with its tangent at 0; a k slider 0.5–4, step 0.5, start 1. Goal: slope 3 at 0.
  - numeric: d/dx (x² + 1)³ at a ∈ {1, 2, −1}.
  - numeric: d/dx √(x² + 9) = x/√(x² + 9) at a ∈ {4, −4, 3}.
  - choices: d/dx (3x + 1)⁵; d/dx e^{5x}.
  - sim-task: target slopes at 0 of 1.5, 2.5 or 4.
- [ ] Wire `calc1.js`, run `npm test`, render at 320 px. Commit `feat: Calculus I unit 2 (Derivative rules)`.

### Task 2: Calculus II unit 2 (`learn/subjects/calc2/unit2.js`, `calc2-u2` "Integration techniques")

**Interfaces (Produces):** `trapezoid(f, a, b, n)`, `midpoint(f, a, b, n)`, `simpson(T, M)` = (2M + T)/3; `partsAreas(b)` = {under: eᵇ − 1, left: (b − 1)eᵇ + 1, rect: b·eᵇ} for u = t, v = eᵗ on [0, b].

- [ ] `tests/numint.test.js` (RED first):
  - trapezoid(x ↦ x² + 1, 0, 2, 2) = 5; midpoint(same, 2) = 4.5; simpson(5, 4.5) = 14/3, the exact value;
  - partsAreas(b).under + .left = .rect for b ∈ {0.2, 1, 2};
  - for 1/x on [1, 2] (exact ln 2), each sim-task bar sits at least 10% away from every error value for n = 1–12.
- [ ] **l1 "Substitution"** (AC §5.3):
  - explain: substitution undoes the chain rule. With u = g(x) and du = g′(x) dx, ∫f(g(x))g′(x) dx = ∫f(u) du. In a definite integral, change the limits to u-values.
  - sim: area under 2x·cos(x²) from 0 to b; a b slider 0–2, step 0.1, start 0.5. Readouts: u runs 0 to b², area sin(b²). Goal: area ≥ 0.99 (b = 1.2 or 1.3).
  - numeric: ∫₀ᵃ 2x(x² + 1)² dx = ((a² + 1)³ − 1)/3, with a ∈ {1, 2, 3}.
  - numeric: ∫₀ᵃ 2x/(x² + 1) dx = ln(a² + 1), with a ∈ {1, 2, 3}, as a decimal.
  - choices: the u for ∫cos x·e^{sin x} dx; the new limits for u = x² + 1 on [0, 2].
- [ ] **l2 "Integration by parts"** (AC §5.4):
  - explain: from the product rule, ∫u dv = uv − ∫v du. Pick u so that du is simpler and v is easy to find.
  - sim: the curve (u, v) = (t, eᵗ) for t ∈ [0, b]; a b slider 0.2–2, step 0.1, start 0.5. The area under the curve (∫v du) and the area to its left (∫u dv) fill the rectangle uv. Goal: ∫u dv > ∫v du (b ≥ 1.6).
  - numeric: ∫₀ᵃ x·e^{−x} dx = 1 − (1 + a)e^{−a}, with a ∈ {1, 2, 3}.
  - numeric: ∫₁ᵃ x³ ln x dx = a⁴ ln a/4 − (a⁴ − 1)/16, with a ∈ {2, 3}.
  - choices: u for ∫x cos(5x) dx; parts undoes the product rule.
- [ ] **l3 "Numerical integration"** (AC §5.6):
  - explain: the trapezoid rule T_n and the midpoint rule M_n; if f is concave up, T_n overestimates and M_n underestimates; S_{2n} = (2M_n + T_n)/3; Simpson's rule is exact for quadratics and cubics.
  - sim: 1/x on [1, 2], exact ln 2 = 0.6931; a "Midpoint" toggle (off = trapezoid) and an n slider 1–12, step 1, start 1. Readouts: estimate, error. Goal: error < 0.003 (M at n = 4 or T at n = 5).
  - numeric: T_n or M_n for x² + 1 on [0, 2], with n ∈ {2, 4} (5, 4.75, 4.5, 4.625).
  - numeric: S_{2n} from a given T_n and M_n, three sets.
  - choice: concave up means T over, M under.
  - sim-task: the fewest subintervals, by a named rule, for an error under 0.01 or 0.003.
- [ ] Wire `calc2.js`, run `npm test`, render at 320 px. Commit `feat: Calculus II unit 2 (Integration techniques)`.

### Task 3: Calculus III unit 2 (`learn/subjects/calc3/unit2.js`, `calc3-u2` "Gradients")

**Interfaces (Produces):** for f = x² + 2y²: `f(x, y)`, `grad(x, y)` = [2x, 4y], `dirDeriv(x, y, deg)` = clean(∇f · (cos θ, sin θ)); `linear(dx, dy)` = 6 + 4dx + 4dy, the plane at P = (2, 1).

- [ ] `tests/gradient.test.js` (RED first): grad(2, 1) = [4, 4]; dirDeriv(2, 1, 135) === 0; dirDeriv(2, 1, 45) ≈ 4√2; f(2.1, 1.1) − linear(0.1, 0.1) ≈ 0.03.
- [ ] **l1 "Directional derivatives"** (ACM §10.6):
  - explain: D_u f = ∇f · u for a unit vector u; it is the slope of f when you walk in u's direction.
  - sim: the contour of f through P = (2, 1), ∇f = (4, 4), and a unit arrow at angle θ (slider 0–345°, step 15, start 0). Readout D_u f. Goal: D_u f = 0 (135° or 315°).
  - numeric: D_u f at P for u ∈ {(0.8, 0.6), (−0.6, 0.8), (0.28, 0.96)}.
  - numeric: a non-unit direction (1, 3) or (2, −3): divide by its length first.
  - choice: why u must be a unit vector.
  - sim-task: steepest ascent (45°), steepest descent (225°), or D_u f = −4 (180° or 270°).
- [ ] **l2 "The gradient"** (ACM §10.6):
  - explain: ∇f points the way f rises fastest, at the rate |∇f|; it is at right angles to the level curve; −∇f is steepest descent; ∇f = 0 at a minimum.
  - sim: the contour map with x and y sliders (−2 to 2, step 0.5, start (1.5, 1)) and the gradient arrow. Goal: ∇f = 0, at (0, 0).
  - numeric: |∇f| for f = x² + xy at (1, 2), (2, 1) and (3, 1).
  - choices: the gradient is perpendicular to the level curve; the way to walk downhill fastest.
  - sim-task: ∇f = (2, 8), (−4, 4) or (2, −4).
- [ ] **l3 "Tangent planes"** (ACM §10.4):
  - explain: the linearization L(x, y) = f(a, b) + f_x(a, b)(x − a) + f_y(a, b)(y − b) is the tangent plane; near P it is close to f.
  - sim: Δx and Δy sliders (−1 to 1, step 0.05, start (0.5, 0.5)); readouts f, L and the error f − L. Goal: move at least 0.2 from P with error ≤ 0.05 (only along x works, since the error is Δx² + 2Δy²).
  - numeric: L at P + (Δx, Δy) for (0.1, 0.1), (−0.1, 0.2), (0.3, −0.1).
  - numeric: L(1.1, 2.1) for f = xy² at (1, 2).
  - choice: the error grows like the distance squared.
  - sim-task: L = 7, 5 or 8.
- [ ] Wire `calc3.js`, run `npm test`, render at 320 px. Commit `feat: Calculus III unit 2 (Gradients)`.

### Task 4: Physics unit 2 (`learn/subjects/phys/unit2.js`, `phys-u2` "Energy & work")

**Interfaces (Produces):** `G = 9.8`; `kinetic(m, v)` = ½mv²; `dropSpeed(h)` = √(2gh); `work(F, d, deg)` = clean(F·d·cos θ).

- [ ] `tests/energy.test.js` (RED first): kinetic(2, 10) = 100; dropSpeed(5) ≈ 9.899; work(10, 10, 90) === 0; work(40, 10, 60) ≈ 200.
- [ ] **l1 "Kinetic energy"** (GB §4.1, §4.3):
  - explain: K = ½mv²; a scalar, never negative; joules.
  - sim: m slider 1–10 kg, step 0.5, start 2; v slider 0–20 m/s, step 1, start 2. A cart with a speed arrow and a K bar. Goal: K = 100 J.
  - numeric: K for (m, v) ∈ {(0.5, 4), (3, 6), (1200, 15)}.
  - numeric: v = √(2K/m) for (K, m) ∈ {(50, 4), (90, 5), (200, 1)}.
  - choice: doubling the speed quadruples K.
  - sim-task: K = 36, 75 or 400 J.
- [ ] **l2 "Potential energy and conservation"** (GB §5.1, §5.2, §5.4, §5.5):
  - explain: U = mgy near the ground; with only conservative forces E = K + U stays constant; friction turns mechanical energy into thermal energy.
  - sim: a 2 kg ball dropped from 10 m; a y slider 0–10, step 0.5, start 10. K and U bars and speed √(2g(10 − y)). Goal: K = U (y = 5).
  - numeric: v = √(2gh) for h ∈ {5, 20, 45}.
  - numeric: U = mgh for (m, h) ∈ {(2, 3), (0.5, 8), (70, 4)}.
  - choices: a frictionless ramp and a drop from the same height give the same speed; where the energy goes with friction.
  - sim-task: K = 3U (y = 2.5), U = 3K (y = 7.5) or K = 39.2 J (y = 8).
- [ ] **l3 "Work and power"** (GB §7.2, §7.5, §7.6):
  - explain: W = F·Δr = F d cos θ; a force at right angles does no work; for a particle, net work = ΔK; power P = W/Δt = F v.
  - sim: a crate pulled 10 m by a rope; F slider 0–50 N, step 5, start 10; θ slider 0–90°, step 15, start 60. Goal: W = 200 J.
  - numeric: W for (F, d, θ) ∈ {(30, 5, 60), (40, 12, 30), (25, 8, 0)}.
  - numeric: final speed from rest, v = √(2W/m), for (W, m) ∈ {(64, 2), (225, 2), (36, 0.5)}.
  - numeric: lifting power mgh/t for (m, h, t) ∈ {(50, 4, 10), (20, 3, 6), (80, 10, 40)}.
  - choice: a force perpendicular to the motion does no work.
  - sim-task: W = 300, 125 or 250 J.
- [ ] Wire `phys.js`, run `npm test`, render at 320 px. Commit `feat: Physics unit 2 (Energy & work)`.

### Task 5: Smoke and docs

- [ ] `smoke.mjs`:
  - add calc1, calc2, calc3 and phys to `TWO_UNITS`;
  - play all 12 lessons to the end with slider targets;
  - open each unit 2 Practice round;
  - add 320 px checks for the parts picture (calc2-u2-l2), the trapezoid chart (calc2-u2-l3), the gradient map (calc3-u2-l2) and the energy bars (phys-u2-l2).
- [ ] README ("Eighteen subjects also have a playable second unit") and the `index.html` search meta list the new units.
- [ ] `npm test` and the smoke test. Expected: "smoke: all checks passed". Commit `test: smoke plays the stage 10 second units; docs`.

### Task 6: Fact-check (`docs/superpowers/factchecks/2026-12-12-stage10.md`)

- [ ] Read every cited section. List each lesson's claims with a quote or a Derived/Run verdict. Fix any mismatch, record the licences (and the ACM licence discrepancy), and check that no book problem is reused. Commit `docs: stage 10 fact-check`.
