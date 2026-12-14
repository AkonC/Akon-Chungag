# Fifth Units, Stage 23 (Calculus II and III) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 5 playable in Calculus II ("Taylor series", MATH 1042) and Calculus III ("Line & surface integrals", ECE 3712). 6 lessons. This is the last stage of round 5.

**Architecture:**
- **No engine changes.** Every sim is `kind: 'scene'` (function plots, partial-sum dots, a path in a field, a loop round two wires, a tilted plate).
- **Pure helpers:** each unit exports its models. One test file per unit pins them, written first (RED).
- **Wiring:** each unit is `learn/subjects/<id>/unit5.js`, imported by `learn/subjects/<id>.js` in place of the `<id>-u5` placeholder. The subject file's top comment lists unit 5.

**Tech Stack:** vanilla ES modules, SVG, node:test, Playwright smoke. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 5: fifth units, Calculus last" (stage 23), plus Quality checks and Sources. Task 3 fills in the spec's two "planned in the last stage" rows.

## Global Constraints

- **Copy and numbers:** copy Ohmie's format and subject list only, never its name, logo, art or wording. Lesson text is in our own words. No book problems; our numbers differ from these examples:
  - Active Calculus 8.1–8.6: eˣ at 0.5, −½, ±1; ln(1+x) degree 5, 10, 20; 9(3+x)⁻¹; sin(x²); ln x at 1; sin degree 5 and 9 plots.
  - Guichard 16.2: r(t) = ⟨t, t²⟩ from (−1, 1) to (2, 4) with F = ⟨x sin y, y⟩. 16.7: the cone z = √(x²+y²) with ⟨x, y, z⁴⟩.
  - Ellingson 5.5: the point charge at the origin. 7.5: the wire of radius a.
- **No re-teaching:**
  - Calculus I unit 3: the tangent line L(x) (a diode's linearisation). Calculus II units 1–4: geometric series, the Ratio Test, the Alternating Series Test and its error bound.
  - Calculus III unit 4: vector fields, ∫F·dl for gradient fields and path independence, ∮E·dl = 0, divergence and curl. Physics unit 4: B = μ₀I/(2πr) beside a wire.
  - Build on those.
- **Never OpenStax.** Sources, all read here (scratchpad `src-r23/`):
  - **AC:** Boelkins, *Active Calculus* 2e (`activecalculus.org/single2e/`):
    - §8.1 and §8.2 (`sec-8-1-linear-poly`, `sec-8-2-taylor-poly`): Tₙ matches f and its first n derivatives at a; c_k = f⁽ᵏ⁾(a)/k!; the quadratic approximation stays close for more x.
    - §8.4 (`sec-8-4-taylor-series`): the Taylor series; 1/(1−x) = 1 + x + x² + … for |x| < 1; sin x equals its series for every x.
    - §8.5 (`sec-8-5-finding-using-taylor-series`): new series by substitution.
    - §8.6 (`sec-8-6-accuracy-of-approx`): the Lagrange Error Bound |f(c) − Tₙ(c)| ≤ M|c − a|ⁿ⁺¹/(n+1)!.
  - **Guichard,** *Calculus* (Mathematics LibreTexts `Calculus_(Guichard)/16:_Vector_Calculus`):
    - 16.2: work ≈ F·r′Δt; ∫F·r′ dt = ∫_C F·dr.
    - 16.7: flux ∬F·N dS, with the normals pointing the same way through the surface.
    - 16.9: the Divergence Theorem for a boundary surface oriented outward.
  - **ELL1,** Ellingson, *Electromagnetics* Vol. 1 (Engineering LibreTexts):
    - §7.4: ∮H·dl = I_encl, with the right-hand rule for its sign.
    - §7.5: a circle round a wire gives H = I/(2πρ).
    - §5.5: ∮D·ds = Q_encl. §2.4: the flux through a sphere round a charge doesn't depend on its radius; D = εE in C/m².
- **Our models are said out loud:**
  - cos x and sin x centred at 0.
  - The swirl field (−y, x) on circle arcs.
  - Wires A (−1, 0) +3 A and B (1, 0) −1 A. Loop radii 0.25 to 2.75 in steps of 0.5, so a wire never sits on the loop.
  - A plate of 0.5 m² in a uniform D of 2 µC/m².
- **Checks:**
  - Answers are computed by code. Numeric questions run 25 seeds with finite, non-zero answers.
  - Goals are reachable and not met at the start. Sliders have at most 40 steps.
  - Negative numbers use "−" (U+2212).
- **Phone width:** at 320 px nothing overflows and labels don't collide.
- Commits end with the two attribution lines. Push only to `ccr-97035f9d-cl4k53`.

## Review Focus

1. **Even and odd degrees:** T₁₁ = T₁₀ for cos, so "the least degree" must be the even one. The goals check c.n === the least n, which tests pin (cos at 3 is 10; the sin bound at 2 is 9).
2. **x = 1 in the geometric sim:** 1/(1−x) has no value there. Its readout must be NaN, never a huge finite number from float noise.
3. **A wire on the loop:** the radii are chosen so that this cannot happen. A test asserts every grid setting gives an integer circulation to 1e-6.
4. **Float compare in goals:** r²θ and cos θ are compared with `near`, never ===.
5. **Small values and units:** D in nC/m² and flux in µC, so that no answer needs scientific notation.

---

### Task 1: Calculus II unit 5 (Taylor series)

**Files:** Create `learn/subjects/calc2/unit5.js`, `learn/tests/taylor.test.js`. Modify `learn/subjects/calc2.js`.

**Interfaces:**
- Produces `cosT(n, x)` and `sinT(n, x)`: Taylor polynomials at 0.
- Produces `geoSum(n, x)` = Σ_{k=0..n} xᵏ, and `geoF(x)` = 1/(1−x), NaN at x = 1.
- Produces `lagrange(n, x)` = |x|ⁿ⁺¹/(n+1)! (M = 1 for sin and cos).
- Produces `leastDegree(T, f, x, tol)`.

- [ ] **Step 1: tests (RED).**
  - cosT(10, 3) is within 0.00106 of cos 3. leastDegree(cos, x = 3, 0.01) = 10; at x = 2 it is 6.
  - sinT(5, 1) = 1 − 1/6 + 1/120.
  - geoSum(7, 0.5) is within 0.01 of 2. geoF(1) is NaN.
  - lagrange(9, 2) < 0.001 < lagrange(8, 2). lagrange(3, 0.3) = 0.3⁴/24.
- [ ] **Step 2: the unit.**
  - **l1 "Taylor polynomials"** (AC 8.1, 8.2):
    - explain: match the derivatives; c_k = f⁽ᵏ⁾(a)/k!.
    - sim: cos and Tₙ. n from 0 to 12 (start 0); x from 0 to 5, step 0.5 (start 3). Goal: x = 3 and n = 10 (the least n with error < 0.01).
    - numeric: the coefficient of xᵏ for e^{cx}, cᵏ/k!, with (c, k) ∈ (2, 3), (3, 2), (−1, 4), (0.5, 3).
    - numeric: c₂ of √x at a ∈ 4, 9, 16, 25, = −1/(8a^{3/2}).
    - choice: raising the degree leaves the lower coefficients alone.
    - sim-task: X ∈ 1, 2, 4, 5 with error < 0.01.
  - **l2 "Taylor series & where they converge"** (AC 8.4, 8.5):
    - explain: the series; eˣ, sin and cos converge for every x; 1/(1−x) only for |x| < 1.
    - sim: partial sums S₀…Sₙ as dots, with the line at 1/(1−x). x from −1.5 to 1.5, step 0.1 (start 0.5); n from 1 to 30 (start 1). Goal: |x| ≥ 1 and x ≠ 1.
    - numeric: the xᵏ coefficient of 1/(1 − cx), = cᵏ.
    - numeric: its radius, 1/|c|.
    - choice: which series works for every x.
    - sim-task: X ∈ 0.3, −0.5, 0.6, −0.4 with gap < 0.01.
  - **l3 "How accurate is Tₙ?"** (AC 8.6):
    - explain: the Lagrange Error Bound; for sin and cos, M = 1.
    - sim: sin, with readouts of the actual error and the bound. n from 1 to 12; x from 0 to 3, step 0.25 (start 1). Goal: x = 2 and n = 9.
    - numeric: the bound for (x, n) ∈ (0.3, 3), (1.2, 4), (0.8, 5), (1.5, 6).
    - numeric: the largest θ with θ³/6 ≤ tol, for tol ∈ 10⁻³, 10⁻⁴, 5 × 10⁻⁴, 2 × 10⁻³.
    - choice: the bound is never below the actual error.
    - sim-task: X ∈ 1, 1.5, 2.5, 3 with bound < 0.001.
- [ ] **Step 3:** wire `calc2.js`. Run the content, wording and taylor tests (GREEN), and take 320 px screenshots.
- [ ] **Step 4:** commit `feat: Calculus II unit 5 (Taylor series)`.

### Task 2: Calculus III unit 5 (Line & surface integrals)

**Files:** Create `learn/subjects/calc3/unit5.js`, `learn/tests/lineint.test.js`. Modify `learn/subjects/calc3.js`.

**Interfaces:**
- Produces `arcWork(r, deg)` = r²θ for the swirl field.
- Produces `lineWork(F, r, dr, t0, t1, N)`, a midpoint sum.
- Produces `WIRES`, `hField(x, y)` and `circulation(cx, cy, r, N = 720)`.
- Produces `plateFlux(deg)` = D·A·cos θ (µC).
- Produces `dAt(q, r)` = q/(4πr²).

- [ ] **Step 1: tests (RED).**
  - lineWork for the swirl on r(t) = (t, kt²) equals kT³/3 for (3, 2) → 8.
  - arcWork(2, 90) ≈ 2π.
  - circulation at every grid setting is within 1e-6 of one of 0, 3, −1, 2.
  - circulation(1, 0, 0.75) ≈ −1 and circulation(0, 0, 1.25) ≈ 2.
  - plateFlux(60) ≈ 0.5. plateFlux(90) ≈ 0.
- [ ] **Step 2: the unit.**
  - **l1 "Line integrals along a path"** (Guichard 16.2):
    - explain: r(t), work ≈ F·r′Δt, ∫F·r′ dt.
    - sim: the swirl field and an arc. r from 0.5 to 3 (start 1); θ from 0° to 360°, step 15° (start 90°). Goal: near(work, 2π).
    - numeric: a uniform F along a segment, F·(Q − P).
    - numeric: the swirl on (t, kt²), kT³/3.
    - choice: a radial field round a circle does no work.
    - sim-task: W ∈ π, 3π, 4π, 8π.
  - **l2 "Circulation & Ampère's law"** (ELL1 7.4, 7.5):
    - explain: ∮H·dl = I_encl and the right-hand rule.
    - sim: a circle round wires A and B. Centre x from −3 to 3 (start −3); radius from 0.25 to 2.75 (start 0.25). Readout ∮H·dl. Goal: −1 A.
    - numeric: H = I/(2πρ).
    - numeric: a signed sum of enclosed currents.
    - choice: why ∮ = 0 with no current inside, though H ≠ 0.
    - sim-task: target 2 or 3.
  - **l3 "Flux & Gauss's law"** (Guichard 16.7, 16.9; ELL1 2.4, 5.5):
    - explain: ∬F·N dS; for a flat plate in a uniform field, |F|A cos θ.
    - sim: the plate tilt θ from 0° to 180°, step 15° (start 0°). Goal: flux 0.5 µC (60°).
    - numeric: E·A·cos θ.
    - explain: ∮D·ds = Q_encl.
    - numeric: the net flux through a closed surface (nC).
    - numeric: D = q/(4πr²) in nC/m².
    - choice: no charge inside means zero net flux.
    - sim-task: flux −0.5, 0, −1, 0.707.
- [ ] **Step 3:** wire `calc3.js`. Run the content, wording and lineint tests (GREEN), and take 320 px screenshots.
- [ ] **Step 4:** commit `feat: Calculus III unit 5 (Line & surface integrals)`.

### Task 3: Smoke, docs, fact-check, review

- [ ] **Step 1:** in `learn/tests/e2e/smoke.mjs`:
  - `FIVE_UNITS` adds calc2 and calc3.
  - Add play targets, checked first with a node script.
  - Add 320 px checks for calc2-u5-l1 and calc3-u5-l2.
- [ ] **Step 2:** update the README (every subject now has its planned units, except Circuit Analysis 6–9 and C++ 6), the `claude:search` meta, and the spec's two Calculus rows.
- [ ] **Step 3:** write `docs/superpowers/factchecks/2026-12-14-stage23.md`, with a quote for every lesson claim. Fix whatever fails.
- [ ] **Step 4:** run the smoke on a copy (`scratchpad/tree23/learn`). Expected: "smoke: all checks passed".
- [ ] **Step 5:** commit `test: stage 23 smoke, docs and fact-check`. Push, self-review, and republish the preview.
