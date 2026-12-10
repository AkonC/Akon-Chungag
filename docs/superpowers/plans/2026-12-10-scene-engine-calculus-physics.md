# Stage 2: Scene engine + Calculus I–III and Physics — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A second interactive engine ("scene": live graphs and diagrams) and the 3-lesson starter units for Calculus I, II, III and Physics, each fact-checked against OpenStax.

**Architecture:** `sim.kind: 'scene'` plugs into the existing `sim` / `sim-task` / `figure` steps. A DOM-free `sim-state.js` computes a sim's state for both the player and the content tests; `scene.js` holds pure helpers (ticks, plot, validation) plus the SVG renderer. Lessons describe what to draw in world coordinates; the engine maps it to the screen.

**Tech Stack:** Plain ES modules, SVG, `node:test`, Playwright smoke test. No build step.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md` (Engines §2 Scene, Starter courses, Quality checks, Sources, Build order step 2).

## Global Constraints

- Plain HTML/CSS/JS, no build step. Phone first, 320 px minimum.
- Hash routes stay plain names (`#home`, `#subject-<id>`, `#lesson-<id>`, `#practice-<unitId>`).
- Copying rule: Ohmie's format and subject list only; our own name, look and wording.
- Every computed answer comes from code. No wrong maths or science (anti-goal).
- Every lesson: 6–8 steps, at least one interactive (`sim` or `sim-task`) step, and `sources` citing the OpenStax section it follows. Lesson text is our own words.
- Existing lessons and saved progress keep working unchanged (`kind` defaults to `'circuit'`).
- Ids: units `calc1-u1`, lessons `calc1-u1-l1` … (prefix = subject id).

## Review Focus

1. **Answers typed the way maths and physics students type them**: `8/3`, `-2`, `5 m`, `12 m/s`, `0.333`. Today `5 m` parses as 5 milli. Expected: fractions accepted; a unit the step asks for is read as that unit, not a prefix. (Task 1 tests.)
2. **Functions undefined at a point** (a hole at x = 1, a jump at x = 0). Expected: the curve breaks there with no stray vertical line or NaN in the SVG, and a readout says "undefined" instead of "NaN". (Task 2 tests: `plot` breaks; readout formatting.)
3. **Goals that need two controls** (set both components of a vector). Expected: reachable, and graded on both. (Task 2: reachability sweeps the full grid when it has ≤ 5000 points.)
4. **Step-button and toggle controls**: the counter starts fresh each time the step is shown, stops at its max, and a figure on the same step doesn't share its state. (Task 5 smoke.)
5. **320 px screens**: graph tick labels and lesson text don't overflow or overlap the controls. (Task 5 smoke at 320 px.)

---

### Task 1: Answers for maths and physics

**Files:**
- Modify: `learn/js/answer.js`, `learn/js/lesson-run.js`, `learn/js/player.js` (unparseable message only)
- Test: `learn/tests/answer.test.js`, `learn/tests/lesson-run.test.js`

**Interfaces:**
- Produces: `parseNumber(str, unit = '')`, `checkNumeric(input, expected, { relTol, absTol, unit })`, `formatValue(value, unit = '')`, `isSIUnit(unit) → boolean`. Later tasks format every readout, control value and shown answer with `formatValue`.

- [ ] **Step 1: Write the failing tests** in `answer.test.js`:

```js
test('fractions are accepted as plain numbers', () => {
  assert.equal(parseNumber('8/3'), 8 / 3);
  assert.equal(parseNumber('-1/2'), -0.5);
  assert.equal(parseNumber(' 3 / 4 '), 0.75);
  assert.equal(parseNumber('1/0'), null);
  assert.equal(parseNumber('1/2/3'), null);
});
test('the step unit is read as a unit, not a prefix', () => {
  assert.equal(parseNumber('5 m', 'm'), 5);
  assert.equal(parseNumber('5 km', 'm'), 5000);
  assert.equal(parseNumber('12 m/s', 'm/s'), 12);
  assert.equal(parseNumber('9.8 m/s²', 'm/s²'), 9.8);
  assert.equal(parseNumber('12 N', 'N'), 12);
  assert.equal(parseNumber('5 m'), 0.005);           // no step unit: old meaning kept
  assert.equal(parseNumber('2.2 mA', 'A'), 0.0022);  // electrical units unchanged
  assert.equal(checkNumeric('5 m', 5, { unit: 'm' }).status, 'correct');
});
test('formatValue: SI prefixes only for electrical units', () => {
  assert.equal(formatValue(0.0022, 'A'), '2.20 mA');
  assert.equal(formatValue(0.5, 's'), '500 ms');
  assert.equal(formatValue(2.5, ''), '2.5');
  assert.equal(formatValue(1 / 3, ''), '0.333');
  assert.equal(formatValue(1234, 'm'), '1230 m');
  assert.equal(formatValue(12, 'm/s'), '12 m/s');
  assert.equal(formatValue(45, '°'), '45°');
  assert.equal(formatValue(-0.5, 'm/s²'), '-0.5 m/s²');
  assert.equal(formatValue(0, ''), '0');
  for (const [v, u] of [[1 / 3, ''], [8 / 3, ''], [20.41, 'm'], [0.0022, 'A'], [7.5, 'm/s²']])
    assert.equal(checkNumeric(formatValue(v, u), v, { unit: u }).status, 'correct');
});
```

In `lesson-run.test.js`, a numeric step with `unit: 'm'` and answer 5 accepts `'5 m'` as correct and shows `correctAnswer` `'5 m'`.

- [ ] **Step 2: Run** `cd learn && npm test` — Expected: the new tests FAIL (`formatValue` not exported; `'5 m'` gives 0.005).

- [ ] **Step 3: Implement.** In `answer.js`: `isSIUnit(u)` = `u !== '' && UNITS.has(u.toLowerCase())`; `parseNumber(str, unit)` first tries a whole-string fraction `NUM / NUM` (finite result only), then, when `unit` is given and the rest equals the unit (case-insensitive) returns the value, or a prefix + the unit returns the scaled value, else the existing rules. `formatValue`: `isSIUnit(unit)` → `formatSI(value, unit)`; otherwise `String(Number(value.toPrecision(3)))` followed by `' ' + unit` (`'°'` with no space; nothing when unit is empty). `checkNumeric` passes `unit` to `parseNumber`. In `lesson-run.js`: numeric grading passes `{ ...step.tol, unit: step.unit }`; `formatAnswer` uses `formatValue` for real numbers. In `player.js`, the unparseable banner reads "Try something like 4.7k or 0.002" when `isSIUnit(step.unit)`, else "Try something like 2.5, -3 or 8/3".

- [ ] **Step 4: Run** `cd learn && npm test` — Expected: all pass (the existing CA tests still pass: their units are electrical).

- [ ] **Step 5: Commit** `feat(learn): answers accept fractions and non-electrical units`.

---

### Task 2: The scene engine

**Files:**
- Create: `learn/js/scene.js`, `learn/js/sim-state.js`, `learn/tests/scene.test.js`
- Modify: `learn/js/player.js`, `learn/js/lesson-run.js`, `learn/css/app.css`, `learn/tests/content.test.js`, `learn/tests/lesson-run.test.js`

**Interfaces:**
- Consumes: `formatValue` (Task 1).
- Produces (lessons in Tasks 3–4 use exactly these):
  - Sim: `{ kind: 'scene', controls?, compute?(ctrl, vals) → state, draw(ctrl, vals, state) → Scene, readouts?: [{ label, unit, get(state, ctrl) }] }`. Without `compute`, state is `{}`. Goals: `check(state, ctrl, vals)` for both kinds (for circuits, state is the solver's solution, as now).
  - Controls: range `{ id, label, min, max, step, value, unit }` (no `type`, as now); toggle `{ type: 'toggle', id, label, value: false }`; step button `{ type: 'step', id, label, value, max }` (each press adds 1 up to `max`; a Reset button returns it to `value`).
  - `Scene = { x: [x0, x1], y: [y0, y1], aspect = 1.5, axes = { x: 'x', y: 'y' } | null, grid = true, shapes: Shape[] }`.
  - `Shape` (world coordinates; `tone` ∈ `accent | right | amber | wrong | muted | ink`, default `accent`): `line {from, to, dash?, width?}`, `polyline {points: ([x, y] | null)[], dash?, width?}` (null breaks the line), `area {points}` and `rect {from, to}` (filled at 25 %), `circle {at, r = 5 (px), hollow?}`, `arrow {from, to, width?}`, `text {at, text, anchor = 'start', dx?, dy? (px)}`.
  - `scene.js` exports: `plot(f, x0, x1, { n = 200, tone, dash, width } = {}) → polyline` (null where f is non-finite or |f| > 1e6), `niceTicks(lo, hi, maxTicks) → number[]`, `validateScene(scene) → string[]` (problems; empty = valid), `createScene(parent) → { update(scene), destroy() }`.
  - `sim-state.js` exports: `simKind(sim)`, `simState(sim, ctrl, vals)` (circuit: `solveDC(sim.build(ctrl, vals))`; scene: `compute` or `{}`), `controlGrid(control) → values[]` (range: min..max by step, rounded with `toFixed(10)`; toggle: `[false, true]`; step: value..max), `startCtrl(controls) → ctrl`.
  - `lesson-run`: a sim-task answer is `{ state, ctrl }`; `goalMet(state, ctrl)`.

- [ ] **Step 1: Write the failing tests.** `scene.test.js`:

```js
test('niceTicks picks 1-2-5 steps inside the range', () => {
  assert.deepEqual(niceTicks(0, 10, 6), [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(niceTicks(-4, 4, 9), [-4, -3, -2, -1, 0, 1, 2, 3, 4]);
  assert.deepEqual(niceTicks(0, 2.5, 6), [0, 0.5, 1, 1.5, 2, 2.5]);
  assert.deepEqual(niceTicks(-0.5, 3.5, 5), [0, 1, 2, 3]);
});
test('plot breaks the curve where f is undefined', () => {
  const p = plot((x) => (x * x - 1) / (x - 1), 0, 2, { n: 4 }); // x = 0, .5, 1, 1.5, 2
  assert.equal(p.type, 'polyline');
  assert.equal(p.points[2], null);
  assert.deepEqual(p.points[0], [0, 1]);
  assert.equal(plot((x) => 1 / x, -1, 1, { n: 2 }).points[1], null);
});
test('validateScene reports bad scenes', () => {
  const ok = { x: [0, 1], y: [0, 1], shapes: [{ type: 'line', from: [0, 0], to: [1, 1] }] };
  assert.deepEqual(validateScene(ok), []);
  assert.ok(validateScene({ ...ok, x: [1, 0] }).length);
  assert.ok(validateScene({ ...ok, shapes: [{ type: 'blob' }] }).length);
  assert.ok(validateScene({ ...ok, shapes: [{ type: 'circle', at: [NaN, 0] }] }).length);
  assert.ok(validateScene({ ...ok, shapes: [{ type: 'text', at: [0, 0], text: '' }] }).length);
});
test('controlGrid and simState', () => {
  assert.deepEqual(controlGrid({ id: 'x', min: 0, max: 1, step: 0.25, value: 0 }), [0, 0.25, 0.5, 0.75, 1]);
  assert.deepEqual(controlGrid({ type: 'toggle', id: 't', value: false }), [false, true]);
  assert.deepEqual(controlGrid({ type: 'step', id: 'n', value: 1, max: 4 }), [1, 2, 3, 4]);
  assert.deepEqual(simState({ kind: 'scene', compute: (c) => ({ y: c.x * 2 }) }, { x: 3 }, {}), { y: 6 });
  assert.deepEqual(simState({ kind: 'scene' }, {}, {}), {});
});
```

In `lesson-run.test.js`, change the sim-task submits to `{ state: null, ctrl: … }` (the goal receives `state` first). In `content.test.js`: rename "needs a live circuit" → "needs an interactive step"; evaluate goals and readouts with `simState`; check every scene draw with `validateScene` at the min, start and max of every control (toggle: both; step: start and max); apply the ≤ 40-step slider rule to range controls only; `goalReachable` sweeps the full cartesian grid of all controls when it has ≤ 5000 points, else the first control only.

- [ ] **Step 2: Run** `cd learn && npm test` — Expected: FAIL (modules missing; lesson-run test still passes `sol`).

- [ ] **Step 3: Implement** `sim-state.js`, then `scene.js` (pure parts first, then `createScene`: an SVG with viewBox `360 × 360/aspect`, padding left 34 / bottom 22 / top 10 / right 12, grid lines at `niceTicks` (≈ 7 x-ticks, 5 y-ticks), axis lines through 0 when 0 is in view (else along the edge), tick labels with `formatValue(t, '')`, axis labels at the far ends, shapes clipped to the plot box except `text`, tone classes `s-<tone>`, `role="img"`). Refactor `player.js` `mountSim`: shared controls (range as now; toggle = a switch button with `aria-pressed`; step = "＋ label" button showing the count, disabled at max, plus "Reset"); readouts via `formatValue`, showing "undefined" when the value isn't finite; engine branch: circuit as now, scene → `createScene` + `draw(ctrl, vals, state)`. `onChange({ state, ctrl })`. `lesson-run.js`: `grade` uses `answer.state`, `goalMet(state, ctrl)`. CSS: `.scene` sizing like `.sim-figure svg`, tones from the existing colour variables, styles for the toggle and step controls.

- [ ] **Step 4: Run** `cd learn && npm test` — Expected: all pass, including every CA step under the generalised checks.

- [ ] **Step 5: Commit** `feat(learn): scene engine for live graphs and diagrams`.

---

### Task 3: Calculus I and II starters

**Files:**
- Create: `learn/subjects/calc1/unit1.js`, `learn/subjects/calc2/unit1.js`
- Modify: `learn/subjects/calc1.js`, `learn/subjects/calc2.js` (import unit 1, keep the other units "Coming soon", update the stage comment)

**Interfaces:** Consumes the Sim/Scene/control shapes and `plot` from Task 2, `formatValue` from Task 1, `pick` from `random.js`.

Lessons (step type: content; all numbers computed in code; `unit: ''` for maths answers). Sources: OpenStax *Calculus* (title `OpenStax, Calculus Vol. 1` / `Vol. 2`, url `https://openstax.org/books/calculus-volume-N/pages/<slug>`).

**calc1-u1-l1 Limits** — source Vol 1 §2.2 The Limit of a Function (`2-2-the-limit-of-a-function`).
1. explain: lim f(x) as x→a = the value f(x) approaches as x approaches a from both sides, whatever f(a) is. Figure: y = (x² − 1)/(x − 1), hollow circle at (1, 2).
2. sim: slider x 0…2 step 0.05, start 0; readouts x, f(x) ("undefined" at 1). Goal: 0 < |x − 1| ≤ 0.1. Done: values close in on 2 from both sides.
3. choice: lim x→1 of (x² − 1)/(x − 1)? `0 | 1 | 2 | does not exist` → 2. Why: for x ≠ 1 it equals x + 1.
4. explain: one-sided limits must agree. Figure: y = |x|/x, hollow circles at (0, −1) and (0, 1).
5. choice: lim x→0 of |x|/x? `−1 | 0 | 1 | does not exist` → does not exist.
6. numeric: a ∈ {1, 2, 3, 4}: lim x→a of (x² − a²)/(x − a) = 2a. Hint: factor the top.

**calc1-u1-l2 The derivative as a slope** — Vol 1 §3.1 Defining the Derivative (`3-1-defining-the-derivative`).
1. explain: secant slope [f(a + h) − f(a)]/h; as h → 0 it becomes the tangent slope f′(a). Figure: y = x², secant from 1 to 2.
2. sim: f = x², a = 1, slider h 0.1…2 step 0.1, start 2; draw curve, secant (extended), both points; readout secant slope = 2 + h. Goal: slope ≤ 2.2.
3. choice: slope of the tangent to y = x² at x = 1? `1 | 2 | 3 | 4` → 2.
4. sim-task: a ∈ {−1, 0.5, 1.5, 2}; slider m −4…4 step 0.25, start 0; line through (a, a²) with slope m. Goal: m = 2a. Hint: line it up so it touches without cutting through. Solution: f′(a) = 2a.
5. explain: f′(a) = lim h→0 [f(a + h) − f(a)]/h.
6. numeric: a ∈ {1, 2, 3, 4}: secant slope of x² from a to a + 1 = 2a + 1.
7. numeric: a ∈ {2, 3, 4, 5}: f(x) = x² + 3x, f′(a) from the definition = 2a + 3. Solution shows [f(a + h) − f(a)]/h = 2a + 3 + h.

**calc1-u1-l3 The power rule** — Vol 1 §3.3 Differentiation Rules (`3-3-differentiation-rules`).
1. explain: d/dx xⁿ = n·xⁿ⁻¹; constant multiple and sum rules; derivative of a constant is 0.
2. sim: f = x³, slider x −2…2 step 0.1, start 0; curve + tangent at x; readouts x, slope 3x². Goal: slope = 3 (x = ±1).
3. choice: d/dx x⁵? `5x⁴ | x⁴ | 5x⁵ | 4x⁵` → 5x⁴.
4. numeric: n ∈ {2, 3, 4, 5}, a ∈ {1, 2, 3}: f = xⁿ, f′(a) = n·aⁿ⁻¹.
5. numeric: c ∈ {2, 3, 4, 5}, n ∈ {2, 3, 4}, a ∈ {1, 2}: f = c·xⁿ + 5x, f′(a) = c·n·aⁿ⁻¹ + 5.
6. choice: d/dx 7? `7 | 1 | 0 | 7x` → 0.

**calc2-u1-l1 Riemann sums** — Vol 2 §1.1 Approximating Areas (`1-1-approximating-areas`).
1. explain: n rectangles of width Δx = (b − a)/n; left or right endpoints. Figure: x² on [0, 2], n = 4, left.
2. sim: x² on [0, 2]; slider n 1…40 step 1, start 4; toggle "Right endpoints"; rectangles + curve; readouts sum, exact 8/3. Goal: |sum − 8/3| < 0.2.
3. choice: for an increasing f, the left sum is `an underestimate | exact | an overestimate` → underestimate.
4. numeric: b ∈ {2, 4, 6}: left sum, n = 2, of x² on [0, b] = b³/8.
5. numeric: c ∈ {1, 2, 3}: right sum, n = 4, of c·x on [0, 4] = 10c.
6. explain: as n → ∞ the sums approach the definite integral ∫ₐᵇ f(x) dx.

**calc2-u1-l2 The fundamental theorem** — Vol 2 §1.3 The Fundamental Theorem of Calculus (`1-3-the-fundamental-theorem-of-calculus`).
1. explain: area function A(x) = ∫₀ˣ f(t) dt. Figure: f(t) = t, shaded 0 to 2.
2. sim: f(t) = t; slider x 0…3 step 0.1, start 1; shaded area; readouts A(x) = x²/2, f(x) = x. Goal: A = 2.
3. choice: A′(x)? `f(x) | f′(x) | A(x)/x | 0` → f(x).
4. explain: ∫ₐᵇ f(x) dx = F(b) − F(a) for any F with F′ = f; ∫₀² x² dx = 8/3 matches the Riemann sums.
5. numeric: b ∈ {1, 2, 3, 4}: ∫₀ᵇ x² dx = b³/3.
6. numeric: a ∈ {0, 1}, b ∈ {2, 3, 4}, c ∈ {1, 2, 3}: ∫ₐᵇ (2x + c) dx = (b² − a²) + c(b − a).
7. sim-task: T ∈ {2, 4.5, 8}; slider x 0…5 step 0.5, start 1; f(t) = t. Goal: area = T (x = 2, 3, 4). Hint: area = x²/2.

**calc2-u1-l3 Geometric series** — Vol 2 §5.2 Infinite Series (`5-2-infinite-series`).
1. explain: Σ a·rⁿ (n from 0) = a/(1 − r) when |r| < 1; diverges when |r| ≥ 1; partial sums S_N.
2. sim: a = 1, r = ½; step control "Add a term" value 1, max 12; segments 1, ½, ¼ … laid end to end with a dashed line at 2; readout S_N. Goal: 2 − S_N < 0.05 (N ≥ 6).
3. choice: 1 + ⅓ + ⅑ + …? `3/2 | 3 | 2 | diverges` → 3/2.
4. sim-task: target ∈ {2, 5, 1.25, 2.5}; slider r −0.9…0.9 step 0.1, start 0; dots S_1…S_15 and a dashed line at 1/(1 − r); readout r. Goal: 1/(1 − r) = target (r = 0.5, 0.8, 0.2, 0.6). Hint: the sum is 1/(1 − r).
5. choice: does 1 + 2 + 4 + 8 + … converge? `No: |r| ≥ 1 | Yes, to 15 | Yes, to 2` → No.
6. numeric: a ∈ {2, 3, 4, 6}, r ∈ {½, ⅓, ¼}: Σ a·rⁿ = a/(1 − r).

- [ ] **Step 1:** Add the two units (lessons above) to `calc1.js` / `calc2.js`.
- [ ] **Step 2: Run** `cd learn && npm test` — Expected: all pass (structure, sources, every step at 25 seeds, scene validity, goals reachable and not met at start). A failure here is a content bug: fix the lesson, not the test.
- [ ] **Step 3: Commit** `feat(learn): Calculus I and II starter units`.

---

### Task 4: Calculus III and Physics starters

**Files:**
- Create: `learn/subjects/calc3/unit1.js`, `learn/subjects/phys/unit1.js`
- Modify: `learn/subjects/calc3.js`, `learn/subjects/phys.js`

**Interfaces:** As Task 3. Physics uses g = 9.8 m/s² and units `m`, `s`, `m/s`, `m/s²`, `N`. Sources: OpenStax *Calculus* Vol. 3 and *University Physics* Vol. 1 (`https://openstax.org/books/university-physics-volume-1/pages/<slug>`).

**calc3-u1-l1 Vectors** — Vol 3 §2.1 Vectors in the Plane (`2-1-vectors-in-the-plane`). Scenes use equal scales (x range : y range = 3 : 2).
1. explain: v = ⟨x, y⟩, ‖v‖ = √(x² + y²). Figure: ⟨3, 4⟩ with dashed components.
2. sim: sliders x, y −4…4 step 0.5, start (1, 4); arrow + components; readout ‖v‖. Goal: ‖v‖ = 5.
3. numeric: x ∈ {1, 2, 3, 5, 6}, y ∈ {2, 4, 7, 8}: ‖⟨x, y⟩‖.
4. explain: add component-wise (tip to tail); k·v scales the length by |k|. Figure: u, v, u + v.
5. sim-task: u ∈ {⟨1, 2⟩, ⟨−2, 1⟩, ⟨3, −1⟩}, target v_t integers in [−3, 3]², not ⟨0, 0⟩; sliders vx, vy −4…4 step 1, start 0; show u, v, u + v and the target point u + v_t. Goal: v = v_t. Solution: v = target − u.
6. numeric: k ∈ {2, 3}, v ∈ {⟨3, 4⟩, ⟨6, 8⟩, ⟨5, 12⟩}: ‖k·v‖ = k‖v‖.

**calc3-u1-l2 Level curves** — Vol 3 §4.1 Functions of Several Variables (`4-1-functions-of-several-variables`).
1. explain: z = f(x, y); a level curve is where f(x, y) = c; a contour map shows several. Figure: x² + y² = 1, 4, 9.
2. sim: f = x² + y²; slider c 0.5…9 step 0.5, start 1; the curve f = c bold, others faint, point (2, 0); readout radius √c. Goal: c = 4.
3. choice: level curves of x² + y² are `circles centred at the origin | straight lines | parabolas | single points` → circles.
4. sim-task: f = x + 2y; point ∈ {(1, 2), (2, −3), (−4, 1), (3, 2)}; slider c −8…8 step 1, start 0; line x + 2y = c and the point. Goal: c = px + 2py. Hint: put the point into f.
5. numeric: a ∈ {1, 2, 3}, b ∈ {−2, −1, 5}: the level of f = x² − y through (a, b) is c = a² − b.
6. choice (kept only if §4.1 supports it; the fact-check decides): close-together level curves mean `the surface is steep there | the surface is flat there | f is negative there` → steep.

**calc3-u1-l3 Partial derivatives** — Vol 3 §4.3 Partial Derivatives (`4-3-partial-derivatives`).
1. explain: ∂f/∂x: differentiate in x holding y constant; the slope of the slice y = b.
2. sim: f = x²y; slider b 0.5…3 step 0.5, start 1; the slice g(x) = b·x² and its tangent at x = 1; readout ∂f/∂x at (1, b) = 2b. Goal: 4 (b = 2).
3. numeric: a ∈ {1, 2, 3}, b ∈ {1, 2, 4, −1}: ∂/∂x (x²y) at (a, b) = 2ab.
4. numeric: a ∈ {1, 2, 3}, b ∈ {1, 2, −2}: ∂/∂y (x²y + 3y²) at (a, b) = a² + 6b.
5. choice: ∂/∂y (x³ + 5y)? `5 | 3x² | 3x² + 5 | 0` → 5.
6. choice: ∂/∂x (4xy)? `4y | 4x | 4 | 4xy` → 4y.

**phys-u1-l1 Position and velocity graphs** — UP Vol 1 §3.1 Position, Displacement, and Average Velocity (`3-1-position-displacement-and-average-velocity`) and §3.2 Instantaneous Velocity and Speed (`3-2-instantaneous-velocity-and-speed`).
1. explain: displacement Δx = x_f − x_i; average velocity Δx/Δt; on an x–t graph it is the slope.
2. sim: slider v −3…3 m/s step 0.5, start 0.5; plot x = v·t for 0…5 s; readouts v, x(5 s). Goal: x(5 s) = 10 m.
3. choice: slope of a position–time graph is `velocity | acceleration | displacement | time` → velocity.
4. numeric (m/s): x1 ∈ {−4, 2, 5}, x2 ∈ {10, 14, −6}, t ∈ {2, 4, 5}: (x2 − x1)/t.
5. explain: instantaneous velocity v = dx/dt, the tangent slope. Figure: x = t² with a tangent.
6. sim-task: x = t²; target v ∈ {2, 4, 6, 8}; slider t 0…5 s step 0.5, start 0; curve + tangent; readouts t, x only. Goal: 2t = v. Hint: v = dx/dt = 2t.

**phys-u1-l2 Projectile motion** — UP Vol 1 §4.3 Projectile Motion (`4-3-projectile-motion`).
1. explain: horizontal and vertical motion are independent; aₓ = 0, a_y = −g. Figure: v₀ = 15 m/s at 45°.
2. sim: v₀ = 15 m/s; slider θ 10…80° step 5, start 20; trajectory; readouts range R = v₀² sin 2θ / g, height H = (v₀ sin θ)²/(2g). Goal: θ = 45° (longest range).
3. choice: vertical velocity at the top is `zero | maximum | v₀ | g` → zero.
4. numeric (s): v₀ ∈ {10, 15, 20, 25}, θ ∈ {30, 45, 60}: T = 2v₀ sin θ / g.
5. numeric (m): v₀ ∈ {10, 15, 20}, θ ∈ {30, 45, 60}: R = v₀² sin 2θ / g.
6. sim-task: D ∈ {15, 20, 25, 30} m, θ = 45°; slider v₀ 5…25 m/s step 0.5, start 5; flag at D. Goal: R within 3 % of D. Hint: at 45°, R = v₀²/g.

**phys-u1-l3 Newton's second law** — UP Vol 1 §5.3 Newton's Second Law (`5-3-newtons-second-law`).
1. explain: a = F_net/m, in the direction of F_net; 1 N = 1 kg·m/s².
2. sim: m = 4 kg; slider F 0…20 N step 1, start 4; block, force arrow, acceleration arrow; readouts F, a. Goal: a = 3 m/s².
3. choice: same force, double the mass: a `halves | doubles | stays the same` → halves.
4. numeric (m/s²): F ∈ {10, 12, 20, 30}, m ∈ {2, 4, 5}: a = F/m.
5. sim-task: m = 2 kg; opposing force F_o ∈ {4, 6, 8} N; target a ∈ {1, 2, 3}; slider F 0…20 N step 1, start 0. Goal: (F − F_o)/m = a. Hint: F_net = F − F_o = m·a.
6. numeric (m/s²): F1 ∈ {20, 30, 40} right, F2 ∈ {5, 10, 15} left, m ∈ {2, 5}: (F1 − F2)/m.

- [ ] **Step 1:** Add the two units.
- [ ] **Step 2: Run** `cd learn && npm test` — Expected: all pass.
- [ ] **Step 3: Commit** `feat(learn): Calculus III and Physics starter units`.

---

### Task 5: Smoke test, docs and screenshots

**Files:** Modify `learn/tests/e2e/smoke.mjs`, `README.md`, `learn/index.html` (claude:search meta).

- [ ] **Step 1: Update the smoke test first:** 13 tiles marked soon (5 subjects have lessons); Calculus I tile `0/3`; play `calc1-u1-l2` to the end (slider target h = 0.1; the sim-task step is graded as-is); on `calc2-u1-l3` step 2 the step button increments a visible count, is disabled at 12, Reset returns to 1, and Continue enables after 6 presses; on `calc2-u1-l1` step 2 the toggle flips `aria-pressed`; at 320 px a scene step has no horizontal overflow; the end screen of `calc1-u1-l2` lists its OpenStax source. Teach `playStep` to press a step button until Continue enables.
- [ ] **Step 2: Run** `node learn/tests/e2e/smoke.mjs` — Expected before docs: passes (Tasks 2–4 exist); if anything fails, fix the code.
- [ ] **Step 3:** README: subjects with lessons now include Calculus I–III and Physics; mention graphs. Meta: "live circuit diagrams and graphs".
- [ ] **Step 4: Run** `cd learn && npm test && node tests/e2e/smoke.mjs` with `SMOKE_SHOTS` set; look at the scene screenshots at 375 and 1280.
- [ ] **Step 5: Commit** `test(learn): smoke covers scene lessons; docs`.

### Task 6: Fact-check (spec: Sources)

**Files:** Create `docs/superpowers/factchecks/2026-12-10-stage2.md`; modify lesson files only where a claim fails.

- [ ] **Step 1:** Fetch each cited OpenStax section (openstax.org is allowed in this environment) and list every factual claim of the 12 lessons with the quote that supports it, as in `2026-12-10-ca-unit1.md`. Confirm the license line on each book.
- [ ] **Step 2:** Fix any claim the book doesn't support (cut or reword); rerun `cd learn && npm test`.
- [ ] **Step 3: Commit** `docs: stage 2 fact-check`.
