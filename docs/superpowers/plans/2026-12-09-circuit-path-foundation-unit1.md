# Circuit Path: Foundation + Unit 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the app's engine (circuit solver, answer grading, progress/XP/streaks, schematic drawing, lesson player, lesson path) and ship Unit 1 (Basics: 3 lessons + Practice) as a working app in `learn/`.

**Architecture:** Static ES-module web app with no build step. Pure logic modules (complex math, MNA solver, answer parsing, progress rules, lesson-run state machine, routing) are unit-tested in Node. Thin DOM modules (schematic renderer, lesson player UI, home screen) are verified with a Playwright smoke test. Lessons are data files whose expected answers are always computed by code.

**Tech Stack:** HTML, CSS, vanilla JavaScript (ES modules). Tests use Node 22's built-in `node:test` and `node:assert/strict`. The browser smoke test uses the preinstalled `playwright`. Local serving uses `python3 -m http.server`.

**Spec:** `docs/superpowers/specs/2026-12-09-circuits-learning-app-design.md`

**Scope of this plan:** foundation + Unit 1 only. The visual overlays (node-voltage colors, KVL height, KCL arrows, mesh loops), plots and phasor diagrams come in the plans for the units that need them. Units 2–9 come in later plans. Those plans extend the solver (capacitors, inductors, op amps, AC), add plots and phasor visuals, and add unit files. Each later plan only adds files under `learn/lessons/` and new visual or solver features.

## Global Constraints

- Plain HTML, CSS and JavaScript. No framework, no build step, no npm dependencies for the app.
- Static files only, served from `learn/`. Do not modify the existing `/index.html`.
- No requests to other sites: no CDN scripts, no web fonts (system font stack only).
- Mobile first: tap targets ≥ 44 px, readable at 375 px wide, no horizontal scroll down to 320 px, and it also looks right at 1280 px.
- Look: dark navy background `#0f172a`, cards `#1e293b`, borders `#334155`, text `#f8fafc`, muted `#94a3b8`, accent sky blue `#38bdf8`, right `#22c55e`, wrong `#ef4444`, rounded cards.
- Copying rule: copy Ohmie's *format* only. Never use the name "Ohmie", its logo, mascot, art or wording. The app name shown in the UI is **Circuit Path**.
- Every expected answer is computed by code from the same values shown in the circuit. Never hand-type an answer.
- Explain steps: at most ~3 short sentences. Every lesson contains at least one live circuit (`sim` or `sim-task`).
- No hearts or lives, and no locked lessons.
- XP: +10 first-try correct, +5 later-try correct, +20 lesson finished, +10 Practice round finished.
- Streak: consecutive local calendar days with ≥1 lesson or Practice finished. A missed day resets it to 0.
- Numbers: SI prefixes `p n u µ m k M G`, trailing unit ignored, 1% relative tolerance (tiny absolute tolerance near zero).
- Phasors: polar `5∠30`, `5<30`, `5 /_ 30`; rectangular `4.33+2.5j`, `4.33+2.5i`, `-3-4j`. Degrees, 1% magnitude, ±1° angle, angle compared modulo 360°.
- Passive sign convention throughout.

## Review Focus

1. **Opening `learn/index.html` straight from disk (`file://`).** ES modules don't load that way. The page must show a short message saying to use the GitHub Pages link or a local server, not a blank screen. (Owner: Task 8)
2. **`localStorage` that throws (Safari private mode) or holds corrupt JSON.** The app must still run, falling back to fresh in-memory progress, never crash. (Owner: Task 4)
3. **Unreadable typed answers** (`0,5`, empty, `abc`). Show "Couldn't read that number" and don't count it as a wrong attempt or cost XP. (Owner: Task 6)
4. **Pressing Check twice (double tap) on a correct answer.** XP is awarded once. (Owner: Task 6)
5. **Very narrow phones (320 px).** The schematic, sliders and buttons fit without horizontal scrolling. (Owner: Task 9)

---

## File Structure

```
learn/
  index.html            app shell, file:// guard, loads js/app.js
  package.json          {"type":"module","private":true,"scripts":{"test":...}}
  css/app.css           all styles
  js/complex.js         Complex number class
  js/random.js          seeded RNG + pick/shuffle/E-series helpers
  js/answer.js          parse/check/format numbers and phasors
  js/solver.js          MNA circuit solver (R, V, I)
  js/progress.js        XP + streak rules, persistent store
  js/layouts.js         reusable schematic layouts (seriesLoop)
  js/schematic.js       SVG schematic renderer + current dots
  js/lesson-run.js      pure lesson state machine + buildPractice
  js/player.js          lesson player UI (uses lesson-run, schematic)
  js/home.js            lesson path UI + nextLessonId/unitProgress
  js/app.js             router + wiring
  lessons/index.js      unit registry (all 9 units; 2–9 empty)
  lessons/unit1.js      Unit 1: Basics
  tests/*.test.js       node:test unit tests
  tests/e2e/smoke.mjs   Playwright smoke test (not part of `npm test`)
```

Run unit tests from `learn/`: `node --test "tests/*.test.js"`.

---

### Task 1: Project scaffold, complex numbers, seeded random

**Files:**
- Create: `learn/package.json`, `learn/js/complex.js`, `learn/js/random.js`
- Test: `learn/tests/complex.test.js`, `learn/tests/random.test.js`

**Interfaces:**
- Produces:
  - `class Complex { constructor(re: number, im = 0); re; im; add(z); sub(z); mul(z); div(z); neg(); abs(): number; argDeg(): number; static from(x: number|Complex): Complex; static fromPolar(mag: number, deg: number): Complex }`. Instances are immutable. Arithmetic methods accept a number or a Complex.
  - `makeRng(seed: number): () => number` (mulberry32, returns [0,1)).
  - `randInt(rng, lo: number, hi: number): number` (inclusive).
  - `pick(rng, arr: T[]): T`.
  - `shuffle(rng, arr: T[]): T[]` (returns a new array, Fisher–Yates).
  - `E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]`.
  - `pickResistor(rng, minOhms: number, maxOhms: number): number` (an E12 value × power of ten within [min, max]).

- [ ] **Step 1: Create `learn/package.json`**

```json
{ "name": "circuit-path", "private": true, "type": "module",
  "scripts": { "test": "node --test \"tests/*.test.js\"" } }
```

- [ ] **Step 2: Write failing tests**

`complex.test.js`:
```js
test('arithmetic', () => {
  const a = new Complex(3, 4), b = new Complex(1, -2);
  assert.deepEqual([a.add(b).re, a.add(b).im], [4, 2]);
  assert.deepEqual([a.mul(b).re, a.mul(b).im], [11, -2]);
  const q = a.div(b); assert.ok(Math.abs(q.re + 1) < 1e-12 && Math.abs(q.im - 2) < 1e-12);
  assert.equal(a.abs(), 5);
  assert.ok(Math.abs(new Complex(0, 1).argDeg() - 90) < 1e-12);
  assert.equal(a.add(2).re, 5); // numbers accepted
});
test('fromPolar', () => {
  const z = Complex.fromPolar(10, 30);
  assert.ok(Math.abs(z.re - 8.660254) < 1e-6 && Math.abs(z.im - 5) < 1e-9);
});
```
`random.test.js`:
```js
test('same seed, same sequence', () => {
  const a = makeRng(42), b = makeRng(42);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});
test('randInt inclusive range', () => { const r = makeRng(1);
  for (let i = 0; i < 200; i++) { const n = randInt(r, 2, 4); assert.ok(n >= 2 && n <= 4 && Number.isInteger(n)); } });
test('shuffle keeps elements, new array', () => { const src = [1,2,3,4,5];
  const s = shuffle(makeRng(3), src); assert.notEqual(s, src); assert.deepEqual([...s].sort(), src); });
test('pickResistor stays in range and on E12', () => { const r = makeRng(9);
  for (let i = 0; i < 200; i++) { const v = pickResistor(r, 1000, 10000);
    assert.ok(v >= 1000 && v <= 10000);
    const m = v / 10 ** Math.floor(Math.log10(v) + 1e-9);
    assert.ok(E12.some(e => Math.abs(e - m) < 1e-9)); } });
```

- [ ] **Step 3: Run tests, verify they fail**

Run (in `learn/`): `node --test "tests/*.test.js"`
Expected: FAIL (cannot find module `../js/complex.js`).

- [ ] **Step 4: Implement `learn/js/complex.js` and `learn/js/random.js`**

mulberry32:
```js
export function makeRng(seed) { let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
```

- [ ] **Step 5: Run tests, verify they pass**

Run: `node --test "tests/*.test.js"`. Expected: all PASS.

- [ ] **Step 6: Commit** `feat(learn): scaffold, Complex and seeded random`

---

### Task 2: Answer parsing, checking and formatting

**Files:**
- Create: `learn/js/answer.js`
- Test: `learn/tests/answer.test.js`

**Interfaces:**
- Consumes: `Complex` (Task 1).
- Produces:
  - `parseNumber(str: string): number | null`
  - `parseComplex(str: string): Complex | null`
  - `checkNumeric(input: string, expected: number, opts?: {relTol=0.01, absTol=1e-9}): {status: 'correct'|'wrong'|'unparseable', value: number|null}`
  - `checkComplex(input: string, expected: Complex, opts?: {relTol=0.01, angleTolDeg=1}): {status, value: Complex|null}`
  - `formatSI(value: number, unit = '', digits = 3): string`
  - `near(a: number, b: number, relTol = 0.01): boolean`

Rules:
- `parseNumber`: optional sign, decimal or exponent (`2.5e-3`, `.5`), optional spaces, optional prefix (case-sensitive: `p n u µ μ m k M G`), optional unit (case-insensitive: `Ω ohm ohms v a w f h hz s va var`). Anything else → `null`. **Commas → `null`** (no guessing between `0,5` and `1,000`).
- `parseComplex`: polar `MAG ∠|<|/_ ANGLE [°]`, where MAG may carry a prefix/unit (parsed with `parseNumber`). Rectangular `a±bj`, `a±jb`, `bj`, `jb`, `j`, `-j`, with `i` allowed for `j`. A plain real number is also accepted. Whitespace is allowed anywhere.
- `checkNumeric`: correct iff `|x − e| ≤ max(relTol·|e|, absTol)`.
- `checkComplex`: magnitude within relTol. If `|expected| > 1e-9`, the angle difference normalized to (−180, 180] must have absolute value ≤ angleTolDeg.
- `formatSI`: 3 significant figures, prefix chosen **after** rounding (999.6 → `1.00 k`), `0` → `0 unit`, negative keeps sign, no prefix for 1 ≤ |v| < 1000. Uses `µ` for micro. Unit separated by a space.

- [ ] **Step 1: Write failing tests** (`answer.test.js`)

```js
test('parseNumber basics and prefixes', () => {
  assert.equal(parseNumber('4.7k'), 4700);
  assert.equal(parseNumber(' 4.7 kΩ '), 4700);
  assert.equal(parseNumber('2.2m'), 0.0022);
  assert.equal(parseNumber('2.2 mA'), 0.0022);
  assert.equal(parseNumber('3V'), 3);
  assert.equal(parseNumber('5 MΩ'), 5e6);
  assert.equal(parseNumber('10u'), 1e-5);
  assert.equal(parseNumber('10µF'), 1e-5);
  assert.equal(parseNumber('-2.5e-3'), -0.0025);
  assert.equal(parseNumber('.5'), 0.5);
  assert.equal(parseNumber('12 ohms'), 12);
});
test('parseNumber rejects junk and commas', () => {
  for (const s of ['', '  ', 'abc', '0,5', '1,000', '5 kg', '4..7', 'k5']) assert.equal(parseNumber(s), null, s);
});
test('parseComplex polar and rectangular', () => {
  const close = (z, re, im) => Math.abs(z.re - re) < 1e-3 && Math.abs(z.im - im) < 1e-3;
  assert.ok(close(parseComplex('5∠30'), 4.330, 2.5));
  assert.ok(close(parseComplex('5<30'), 4.330, 2.5));
  assert.ok(close(parseComplex('5 /_ 30°'), 4.330, 2.5));
  assert.ok(close(parseComplex('5∠-30'), 4.330, -2.5));
  assert.ok(close(parseComplex('4.33+2.5j'), 4.33, 2.5));
  assert.ok(close(parseComplex('4.33 + j2.5'), 4.33, 2.5));
  assert.ok(close(parseComplex('-3-4j'), -3, -4));
  assert.ok(close(parseComplex('2.5i'), 0, 2.5));
  assert.ok(close(parseComplex('-j'), 0, -1));
  assert.ok(close(parseComplex('7'), 7, 0));
  assert.equal(parseComplex('5∠'), null);
  assert.equal(parseComplex('hello'), null);
});
test('checkNumeric tolerance and statuses', () => {
  assert.equal(checkNumeric('2m', 0.002).status, 'correct');
  assert.equal(checkNumeric('0.00201', 0.002).status, 'correct');   // 0.5%
  assert.equal(checkNumeric('0.00203', 0.002).status, 'wrong');     // 1.5%
  assert.equal(checkNumeric('0', 0).status, 'correct');
  assert.equal(checkNumeric('0,5', 0.5).status, 'unparseable');
  assert.equal(checkNumeric('', 1).status, 'unparseable');
});
test('checkComplex magnitude and angle wrap', () => {
  const e = Complex.fromPolar(10, 179.5);
  assert.equal(checkComplex('10∠-180', e).status, 'correct');      // wraps
  assert.equal(checkComplex('10∠175', e).status, 'wrong');
  assert.equal(checkComplex('10.5∠179.5', e).status, 'wrong');
  assert.equal(checkComplex('-10', Complex.fromPolar(10, 180)).status, 'correct');
});
test('formatSI', () => {
  assert.equal(formatSI(0.002, 'A'), '2.00 mA');
  assert.equal(formatSI(4700, 'Ω'), '4.70 kΩ');
  assert.equal(formatSI(999.6, 'Ω'), '1.00 kΩ');
  assert.equal(formatSI(12, 'V'), '12.0 V');
  assert.equal(formatSI(0, 'A'), '0 A');
  assert.equal(formatSI(-0.0045, 'W'), '-4.50 mW');
  assert.equal(formatSI(1e-5, 'F'), '10.0 µF');
});
test('formatted answers are accepted by the checker', () => {
  for (const v of [0.0012345, 4.4449, 98765, 0.333333, 7.77e-7])
    assert.equal(checkNumeric(formatSI(v, 'A'), v).status, 'correct', String(v));
});
```

- [ ] **Step 2: Run, verify FAIL** (`node --test "tests/*.test.js"`: module not found).
- [ ] **Step 3: Implement `learn/js/answer.js`** to the rules above.
- [ ] **Step 4: Run, verify all PASS.**
- [ ] **Step 5: Commit** `feat(learn): answer parsing, checking and SI formatting`

---

### Task 3: MNA circuit solver (DC: R, V, I)

**Files:**
- Create: `learn/js/solver.js`
- Test: `learn/tests/solver.test.js`

**Interfaces:**
- Consumes: `Complex` (Task 1).
- Produces:
  - Circuit shape: `{ elements: Array<{ id: string, type: 'R'|'V'|'I', n1: string, n2: string, value: number }> }`. The ground node is named `'gnd'` (`'0'` is also accepted). For `V`, `n1` is the + terminal. For `I`, the source's arrow points from `n1` to `n2` (current is pulled out of node `n1` and pushed into node `n2`).
  - `solve(circuit): { v: Record<node, Complex>, i: Record<id, Complex>, vd: Record<id, Complex> }`
  - `solveDC(circuit): { v: Record<node, number>, i: Record<id, number>, vd: Record<id, number>, p: Record<id, number> }`
  - For every element: `vd = v[n1] − v[n2]` and `i` = current through the element from `n1` to `n2`. `p = vd · i` is the power **absorbed** (passive sign convention), so a source delivering power shows `p < 0`.
  - Throws `Error('Circuit cannot be solved (floating node or short circuit)')` on a singular matrix, and `Error('Resistor <id> must be > 0 Ω')` for R ≤ 0.

Algorithm (complex arithmetic throughout so AC can be added later):
```
unknowns: one voltage per non-ground node, then one current per V source
R  (G = 1/R) between a,b:  A[a][a]+=G; A[b][b]+=G; A[a][b]-=G; A[b][a]-=G
I  (n1→n2, value I):        b[n1] -= I; b[n2] += I
V  (n1=+, n2, row k):        A[n1][k]+=1; A[n2][k]-=1; A[k][n1]+=1; A[k][n2]-=1; b[k]=V
   x[k] is the current through the source from n1 to n2.
(skip any row/column that is ground)
Gaussian elimination with partial pivoting. |pivot| < 1e-12 → throw.
```

- [ ] **Step 1: Write failing tests** (`solver.test.js`)

```js
const close = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));
test('single loop: Ohm\'s law and signs', () => {
  const s = solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 10 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 5000 } ] });
  assert.ok(close(s.v.a, 10));
  assert.ok(close(s.i.R1, 0.002));
  assert.ok(close(s.i.V1, -0.002));          // current flows − to + inside the source
  assert.ok(close(s.p.R1, 0.02));
  assert.ok(close(s.p.V1, -0.02));           // delivering power
});
test('voltage divider', () => {
  const s = solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 12 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'b', value: 4000 },
    { id: 'R2', type: 'R', n1: 'b', n2: 'gnd', value: 8000 } ] });
  assert.ok(close(s.v.b, 8));
});
test('current source into a resistor', () => {
  const s = solveDC({ elements: [
    { id: 'I1', type: 'I', n1: 'gnd', n2: 'a', value: 0.003 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 1000 } ] });
  assert.ok(close(s.v.a, 3));
});
test('two-source nodal check', () => {
  // 10V -1k- a -2k- gnd, and 1mA injected into a  → v(a) = (10/1k + 1m)/(1/1k+1/2k) = 7.3333
  const s = solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 's', n2: 'gnd', value: 10 },
    { id: 'R1', type: 'R', n1: 's', n2: 'a', value: 1000 },
    { id: 'R2', type: 'R', n1: 'a', n2: 'gnd', value: 2000 },
    { id: 'I1', type: 'I', n1: 'gnd', n2: 'a', value: 0.001 } ] });
  assert.ok(Math.abs(s.v.a - 22 / 3) < 1e-9);
});
test('errors', () => {
  assert.throws(() => solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 5 },
    { id: 'R1', type: 'R', n1: 'b', n2: 'c', value: 100 } ] }), /cannot be solved/);
  assert.throws(() => solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 5 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 0 } ] }), /must be > 0/);
});
```

- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement `learn/js/solver.js`.**
- [ ] **Step 4: Run, verify all PASS.**
- [ ] **Step 5: Commit** `feat(learn): MNA circuit solver for DC`

---

### Task 4: Progress store (XP, streaks, completed lessons)

**Files:**
- Create: `learn/js/progress.js`
- Test: `learn/tests/progress.test.js`

**Interfaces:**
- Produces:
  - `XP = { FIRST_TRY: 10, RETRY: 5, LESSON: 20, PRACTICE: 10 }`
  - `dayKey(date: Date): string`: local `YYYY-MM-DD`.
  - `dayDiff(fromKey: string, toKey: string): number`: whole days, computed via `Date.UTC` on the parts (DST-safe).
  - `createStore({ storage?: Storage-like, now?: () => Date }): Store`, where `storage` defaults to `globalThis.localStorage` and `now` to `() => new Date()`.
  - `Store.view(): { xp: number, streak: number, done: Record<lessonId, true> }`. `streak` shows 0 if `lastDay` is more than 1 day before today.
  - `Store.addXp(n: number): void`
  - `Store.completeLesson(lessonId: string): { xp: number, streak: number, streakUp: boolean }`. Adds `XP.LESSON`, marks it done, bumps the streak.
  - `Store.completePractice(unitId: string): { xp: number, streak: number, streakUp: boolean }`. Adds `XP.PRACTICE` and bumps the streak.
  - `Store.reset(): void`
- Storage key `'circuitpath.v1'`. State: `{ xp, streak, lastDay, done }`. Every write saves to storage. Reads and writes are wrapped in try/catch: on failure, keep working in memory. Corrupt or missing JSON → fresh state.
- Streak bump: `lastDay === today` → unchanged (`streakUp: false`). `dayDiff(lastDay, today) === 1` → `streak + 1`. Otherwise (null, a gap, or a **future** `lastDay` from a clock change) → `1`. `streakUp` is true when the streak shown afterwards is greater than the streak `view()` showed before.

- [ ] **Step 1: Write failing tests** (`progress.test.js`), using a fake storage `{ getItem, setItem }` backed by a Map and a mutable `now`.

```js
test('xp accumulates and persists', () => {
  const st = memStorage(); const s1 = createStore({ storage: st, now: () => d('2026-12-09') });
  s1.addXp(10); s1.completeLesson('u1-l1');
  const s2 = createStore({ storage: st, now: () => d('2026-12-09') });
  assert.equal(s2.view().xp, 30); assert.equal(s2.view().done['u1-l1'], true);
});
test('streak: same day, next day, gap', () => {
  let today = d('2026-12-09'); const s = createStore({ storage: memStorage(), now: () => today });
  assert.deepEqual(s.completeLesson('a'), { xp: 20, streak: 1, streakUp: true });
  assert.equal(s.completePractice('u1').streakUp, false);       // same day
  today = d('2026-12-10'); assert.equal(s.completeLesson('b').streak, 2);
  today = d('2026-12-12'); assert.equal(s.view().streak, 0);    // missed the 11th
  assert.equal(s.completeLesson('c').streak, 1);
});
test('clock moved backwards does not crash', () => {
  let today = d('2026-12-20'); const s = createStore({ storage: memStorage(), now: () => today });
  s.completeLesson('a'); today = d('2026-12-09');
  assert.equal(s.completeLesson('b').streak, 1);
});
test('dayDiff across DST change', () => assert.equal(dayDiff('2026-03-07', '2026-03-09'), 2));
test('corrupt JSON and throwing storage fall back to memory', () => {
  const bad = memStorage(); bad.setItem('circuitpath.v1', '{oops');
  assert.equal(createStore({ storage: bad }).view().xp, 0);
  const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const s = createStore({ storage: throwing }); s.addXp(5); assert.equal(s.view().xp, 5);
});
test('reset', () => { const s = createStore({ storage: memStorage() });
  s.addXp(50); s.reset(); assert.deepEqual(s.view(), { xp: 0, streak: 0, done: {} }); });
```
(`d('YYYY-MM-DD')` = `new Date(y, m-1, day, 12)`, local noon.)

- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement `learn/js/progress.js`.**
- [ ] **Step 4: Run, verify all PASS.**
- [ ] **Step 5: Commit** `feat(learn): progress store with XP and streaks`

---

### Task 5: Schematic renderer and layouts

**Files:**
- Create: `learn/js/schematic.js`, `learn/js/layouts.js`
- Test: `learn/tests/schematic.test.js`

**Interfaces:**
- Consumes: `formatSI` (Task 2), solver output from `solveDC` (Task 3).
- Produces:
  - Layout shape:
    ```
    { w, h,                                   // SVG viewBox size
      parts: [{ el, draw: 'battery'|'resistor'|'isource'|'bulb', a: [x,y], b: [x,y], label?: 1|-1|false }],
      wires: [{ pts: [[x,y], ...], flow: [{ el, sign: 1|-1 }] }],
      terminals?: [{ at: [x,y], text }] }
    ```
    `a` is the element's `n1` end. Parts sit on horizontal or vertical segments. The symbol is drawn in the middle 40 units, with leads filling the rest. `label` is the side the value label goes on (default 1, `false` hides it). For a wire, the sum of `sign · i[el]` is the current flowing along `pts` in order.
  - `polylineLength(pts): number`, `pointAt(pts, dist): [x, y]` (clamped to the ends), `dotSpeed(amps: number, scale: number): number` = `min(160, |amps|·scale)`, or 0 when `|amps| < 1e-9`.
  - `createSchematic(container: HTMLElement, layout, opts?: { dotScale = 8000, maxBulbW = 1 }): { update(circuit, solution): void, destroy(): void }`
    - Draws an inline SVG that scales to the container width (`width:100%`, preserving the viewBox aspect ratio).
    - Value labels: R → `formatSI(value,'Ω')`, V → `'V'`, I → `'A'`. A bulb shows no value label.
    - Current dots: every 20 units along each wire and each part segment. They move in the direction of positive current at `dotSpeed`, using one `requestAnimationFrame` loop. With `prefers-reduced-motion: reduce`, dots stay still. `destroy()` cancels the loop.
    - Bulb glow: a circle behind the bulb whose opacity is `clamp(p / maxBulbW, 0, 1)`.
    - If `solution` is null (the circuit failed to solve), dots stop and labels stay as they are.
  - `seriesLoop({ source = 'V1', load = 'R1', loadDraw = 'resistor' }): Layout`. The source is on the left (+ at the top) and the load on the right (`a` at the top). The top and bottom wires carry `{ el: load, sign: 1 }`, with points ordered in the direction of flow.

- [ ] **Step 1: Write failing tests** for the pure helpers and the layout.

```js
test('polyline helpers', () => {
  const pts = [[0,0],[30,0],[30,40]];
  assert.equal(polylineLength(pts), 70);
  assert.deepEqual(pointAt(pts, 50), [30, 20]);
  assert.deepEqual(pointAt(pts, 999), [30, 40]);
});
test('dotSpeed proportional and capped', () => {
  assert.equal(dotSpeed(0.002, 8000), 16);
  assert.equal(dotSpeed(-0.002, 8000), 16);
  assert.equal(dotSpeed(1, 8000), 160);
  assert.equal(dotSpeed(1e-12, 8000), 0);
});
test('seriesLoop layout references its elements', () => {
  const L = seriesLoop({ load: 'B1', loadDraw: 'bulb' });
  assert.deepEqual(L.parts.map(p => p.el).sort(), ['B1', 'V1']);
  assert.equal(L.parts.find(p => p.el === 'B1').draw, 'bulb');
  assert.ok(L.wires.every(w => w.flow.every(f => f.el === 'B1' && f.sign === 1)));
});
```

- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement `layouts.js` and `schematic.js`.** Symbols use standard US forms: a zigzag resistor (6 peaks), a battery as long and short plates with a `+` mark, a circle with an arrow for a current source, and a circle with a looped filament for a bulb. Wires use `stroke: #94a3b8`, dots `fill: #38bdf8`, labels `fill: #f8fafc` in the system font.
- [ ] **Step 4: Run, verify all PASS.**
- [ ] **Step 5: Visual check.** Serve the repo root (`python3 -m http.server 8000`). In a throwaway Playwright script in the scratchpad, use `page.route('http://localhost:8000/__check.html', …)` to serve an inline page from the same origin. The page imports `/learn/js/schematic.js`, `/learn/js/layouts.js` and `/learn/js/solver.js`, and renders `seriesLoop()` for a 10 V / 5 kΩ circuit plus a bulb version at 1 W. Screenshot it at 375 px wide. Check that symbols, labels, dots and glow look right and that the console is clean. Commit nothing from this step.
- [ ] **Step 6: Commit** `feat(learn): SVG schematic renderer with current dots`

---

### Task 6: Lesson model, lesson-run state machine and player UI

**Files:**
- Create: `learn/js/lesson-run.js`, `learn/js/player.js`
- Test: `learn/tests/lesson-run.test.js`

**Interfaces:**
- Consumes: `checkNumeric`, `checkComplex`, `formatSI` (Task 2); `Complex` (Task 1); `solveDC` (Task 3); `createSchematic` (Task 5); `XP` (Task 4); `shuffle` (Task 1).
- Produces: **the lesson data format** (later plans write content against this):
  ```
  Unit   = { id: 'u1', title: 'Basics', lessons: Lesson[] }
  Lesson = { id: 'u1-l2', title: "Ohm's law", steps: Step[] }
  Step   = common: { type, gen?: (rng) => vals, text: Field<string> }
    'explain'  + { figure?: Sim }                       // Sim without controls
    'sim'      + { sim: Sim, goal?: Goal }               // ungraded; goal gates Continue
    'choice'   + { options: Field<string[]>, answer: Field<number>, why: Field<string>,
                   hint: Field<string>, figure?: Sim }
    'numeric'  + { answer: Field<number|Complex>, unit: string, hint: Field<string>,
                   solution: Field<string[]>, why?: Field<string>, tol?: object, figure?: Sim }
    'sim-task' + { sim: Sim, goal: Goal, hint: Field<string>, solution: Field<string[]>, why?: Field<string> }
  Field<T> = T | ((vals) => T)
  Sim  = { layout: Field<Layout>, build: (ctrl, vals) => Circuit,
           controls?: Field<Array<{ id, label, min, max, step, value, unit }>>,
           readouts?: Array<{ label, unit, get: (sol, ctrl) => number }>,
           dotScale?: number, maxBulbW?: number }
  Goal = { check: (sol, ctrl, vals) => boolean, done?: string }   // `done` = message shown when met
  ```
  Text fields may contain trusted inline HTML (`<b>`, `<sub>`, `<i>`). Lesson content is authored, never user input.
  - `resolve(field, vals)`: calls the field if it's a function, otherwise returns it.
  - `isGraded(step): boolean`: true for `choice`, `numeric` and `sim-task`.
  - `buildPractice(unit, rng, n = 8): Step[]`: all graded steps of the unit, shuffled, first `n`.
  - `createRun(steps: Step[], { rng }): Run`
    - `run.index`, `run.total`
    - `run.current(): { step, vals, graded: boolean, state: 'open'|'wrong'|'correct' }`. `vals` = `step.gen(rng)`, computed once when the step is entered.
    - `run.submit(answer): { status: 'correct'|'wrong'|'unparseable', xp: number, why?: string, solution?: string[], correctAnswer?: string }`. `why` is included on both correct and wrong when the step defines it.
      - The answer is an option index for `choice`, a string for `numeric`, and `{ sol, ctrl }` for `sim-task` (checked with `goal.check`).
      - `numeric` uses `checkComplex` when the expected answer is a `Complex`, otherwise `checkNumeric(input, expected, step.tol)`. `correctAnswer` is `formatSI(expected, unit)`, or polar `mag∠deg` for Complex.
      - `unparseable` → nothing changes (not an attempt, no XP).
      - First correct → `xp = attempts === 0 ? XP.FIRST_TRY : XP.RETRY`. A later submit on an already-correct step → `{ status: 'correct', xp: 0 }`.
      - `wrong` returns `why` (choice) or `solution` (numeric/sim-task) and `correctAnswer`.
    - `run.canAdvance(): boolean`: an ungraded step with no goal, a goal already reported met, or a graded step that is `correct` or `wrong`.
    - `run.goalMet(sol, ctrl): boolean`: evaluates `goal.check` and remembers a true result for `canAdvance`.
    - `run.next(): boolean`: advances. Returns false when the run is finished.
    - `run.summary(): { xp: number, graded: number, firstTry: number, accuracy: number }`. `accuracy` = firstTry / graded (1 when graded = 0).
  - `mountRun(container, { run, title, mode: 'lesson'|'practice', onXp: (n) => void, onFinish: (summary) => void, onExit: () => void }): { destroy() }`

Player UI (`player.js`), per the spec's lesson mock:
- A top bar with ✕ (calls `onExit`) and a progress bar (`index/total`).
- A step body: text, then a figure/sim when present. A sim shows its schematic, then one labelled range input per control (showing the current value with `formatSI`), then readouts. On every input it calls `solveDC(sim.build(ctrl, vals))`. On a solver error the readouts show `—` and `update(circuit, null)` is called.
- `choice` shows one full-width button per option. `numeric` shows a text input (`inputmode="decimal"`) followed by the unit, and Enter submits. `sim-task` grades the current sim state when Check is pressed.
- A bottom bar with **💡 Hint** (graded steps only; reveals the hint text inline) and **Check**/**Continue**.
- Feedback banner: correct → green, `+N XP` and `why`. Wrong → red, `why` or the numbered `solution` steps, `correctAnswer`, plus **Try again** and **Continue**. Unparseable → amber "Couldn't read that number. Try something like 4.7k or 0.002". Check is disabled while a result is showing, which together with the run's idempotence stops double taps from awarding twice.
- For an ungraded `sim` with a goal, Continue stays disabled until `run.goalMet` is true, and then `goal.done` shows in green.
- When the run finishes, it calls `onFinish(run.summary())`. The end screen itself is rendered by `app.js` (Task 8).

- [ ] **Step 1: Write failing tests** (`lesson-run.test.js`) with small inline fixture steps.

```js
const numStep = { type: 'numeric', gen: () => ({ V: 10, R: 5000 }), text: v => `I for ${v.V} V`,
  answer: v => v.V / v.R, unit: 'A', hint: 'I = V/R', solution: v => ['I = V/R', `= ${v.V/v.R}`] };
const choiceStep = { type: 'choice', text: 'Q', options: ['a', 'b'], answer: 1, why: 'because', hint: 'h' };
const explainStep = { type: 'explain', text: 'hi' };
const goalStep = { type: 'sim', text: 's', sim: { layout: {}, build: () => ({ elements: [] }) },
  goal: { check: (sol, ctrl) => ctrl.R === 5 } };

test('first-try correct gives 10 XP once (double tap safe)', () => {
  const run = createRun([numStep], { rng: makeRng(1) });
  assert.deepEqual(run.submit('2m').xp, 10);
  assert.deepEqual(run.submit('2m'), { status: 'correct', xp: 0 });
  assert.equal(run.summary().xp, 10);
});
test('wrong then right gives 5 XP and a solution', () => {
  const run = createRun([numStep], { rng: makeRng(1) });
  const w = run.submit('3m'); assert.equal(w.status, 'wrong');
  assert.deepEqual(w.solution, ['I = V/R', '= 0.002']); assert.equal(w.correctAnswer, '2.00 mA');
  assert.equal(run.canAdvance(), true);
  assert.equal(run.submit('2m').xp, 5);
  assert.deepEqual(run.summary(), { xp: 5, graded: 1, firstTry: 0, accuracy: 0 });
});
test('unparseable is not an attempt', () => {
  const run = createRun([numStep], { rng: makeRng(1) });
  assert.equal(run.submit('0,002').status, 'unparseable');
  assert.equal(run.canAdvance(), false);
  assert.equal(run.submit('2m').xp, 10);
});
test('choice grading and why', () => {
  const run = createRun([choiceStep], { rng: makeRng(1) });
  assert.equal(run.submit(0).why, 'because');
  assert.equal(run.submit(1).status, 'correct');
});
test('explain advances freely; goal gates sim', () => {
  const run = createRun([explainStep, goalStep], { rng: makeRng(1) });
  assert.equal(run.canAdvance(), true); assert.equal(run.next(), true);
  assert.equal(run.canAdvance(), false);
  run.goalMet(null, { R: 4 }); assert.equal(run.canAdvance(), false);
  run.goalMet(null, { R: 5 }); assert.equal(run.canAdvance(), true);
  assert.equal(run.next(), false);
});
test('buildPractice picks only graded steps, at most n', () => {
  const unit = { id: 'u', title: 'U', lessons: [{ id: 'l', title: 'L',
    steps: [explainStep, numStep, choiceStep, goalStep, numStep, choiceStep] }] };
  const p = buildPractice(unit, makeRng(2), 3);
  assert.equal(p.length, 3); assert.ok(p.every(isGraded));
});
```

- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement `learn/js/lesson-run.js`.**
- [ ] **Step 4: Run, verify all PASS.**
- [ ] **Step 5: Implement `learn/js/player.js`** (`mountRun`) as described. It gets exercised end to end in Task 9.
- [ ] **Step 6: Commit** `feat(learn): lesson data format, run state machine and player UI`

---

### Task 7: Unit 1 content (Basics) and content validation

**Files:**
- Create: `learn/lessons/unit1.js`, `learn/lessons/index.js`
- Test: `learn/tests/content.test.js`

**Interfaces:**
- Consumes: the lesson format, `resolve`, `isGraded`, `createRun` (Task 6); `seriesLoop` (Task 5); `solveDC` (Task 3); `formatSI`, `checkNumeric`, `near` (Task 2); `pickResistor`, `pick` (Task 1).
- Produces:
  - `lessons/unit1.js`: `export default` the Unit `{ id: 'u1', title: 'Basics', lessons: [...] }`.
  - `lessons/index.js`: `export const units: Unit[]` (all nine units in course order). Units 2–9 have `lessons: []` and titles taken from the spec: 'KVL & KCL', 'Nodal & mesh', 'Thevenin & Norton', 'Op amps', 'Capacitors & inductors', 'Phasors', 'Impedance & AC analysis', 'AC power'. Also `findLesson(id): { unit, lesson, next: Lesson|null } | null`, where `next` is the following lesson in course order, across units.

**Lesson outlines** (write fresh wording, keep each explain step to ~3 sentences or fewer, and use `formatSI` for every displayed value):

*u1-l1 "Voltage & current"* (7 steps)
1. explain: current = flow of charge, in amperes (A). figure: `seriesLoop`, 9 V / 1 kΩ, dots moving.
2. explain: voltage = the push between two points, in volts (V). A battery holds its + terminal higher.
3. sim: V slider 1–12 V (step 0.5, start 3), R fixed 1 kΩ. Readouts V and I. goal: V ≥ 9 ("Faster dots = more current").
4. choice: doubling V makes I… [doubles, halves, stays the same, drops to zero] → 0.
5. explain: conventional current leaves the + terminal, goes around the circuit, and returns to −. Electrons drift the other way, but circuits use conventional current.
6. choice: conventional current leaves a battery from its… [+ terminal, − terminal] → 0.
7. choice: 0.004 A is the same as… [4 mA, 40 mA, 0.4 mA, 4 kA] → 0.

*u1-l2 "Ohm's law"* (7 steps)
1. explain: V = I·R. Resistance R (ohms, Ω) sets how much current a voltage can push.
2. sim: V = 10 V fixed, R slider 1–10 kΩ (step 100). Readouts R and I. goal: `near(I, 0.002)` (R = 5 kΩ). done: "Right: 10 V / 5 kΩ = 2 mA".
3. choice: R goes up with V fixed, so I… [decreases, increases, stays the same] → 0.
4. numeric: gen V ∈ {5, 6, 9, 12}, R = `pickResistor(1k, 10k)`. "Find I." answer V/R, unit A. hint "Rearrange V = IR to I = V/R." solution: formula, then the numbers with `formatSI`.
5. numeric: gen I ∈ {1, 2, 2.5, 3, 4, 5} mA, R = `pickResistor(1k, 4.7k)`. "Find V." answer I·R, unit V.
6. numeric: gen V ∈ {3, 5, 9, 12}, I ∈ {0.5, 1, 1.5, 2, 3} mA. "Find R." answer V/I, unit Ω.
7. sim-task: gen R ∈ {1k, 2k, 4k, 5k}, target ∈ {1, 2, 3, 4} mA (so V comes out a whole number of volts ≤ 20). V slider 0–20 (step 0.1, start 0). goal `near(I, target)`. solution: V = I·R = ….

*u1-l3 "Power"* (8 steps)
1. explain: P = V·I, in watts (W). In a resistor the energy turns into heat, and in a bulb into light.
2. sim: `seriesLoop({ load: 'B1', loadDraw: 'bulb' })`, B1 = 100 Ω, V slider 0–12 (step 0.5, start 2). Readouts V, I and P. `maxBulbW: 1.44`. goal: P > 1 W.
3. explain: combining with Ohm's law gives P = I²R = V²/R.
4. numeric: gen V ∈ {5, 9, 12, 24}, I ∈ {0.1, 0.25, 0.5, 2} A. answer V·I, unit W.
5. numeric: gen I ∈ {1, 2, 5, 10} mA, R = `pickResistor(100, 10k)`. answer I²R, unit W.
6. choice: 100 Ω and 1 kΩ each across 10 V. Which gets hotter? [100 Ω, 1 kΩ, same] → 0. why: P = V²/R, so smaller R means more power.
7. explain: passive sign convention. If current enters a part's + terminal, VI is power absorbed. A battery that's delivering power has negative absorbed power.
8. choice: 9 V battery, 0.5 A leaving its + terminal. Absorbed power… [−4.5 W, +4.5 W, 18 W, 0 W] → 0.

Every `sim` and `sim-task` uses `seriesLoop` with elements `V1` (n1 `'a'`, n2 `'gnd'`) and the load (`R1` or `B1`, n1 `'a'`, n2 `'gnd'`). The bulb is an `R` element drawn as a bulb.

- [ ] **Step 1: Write the failing content test** (`content.test.js`). It runs over **every unit in `units`**, so later units are checked automatically:

```js
for (const unit of units) for (const lesson of unit.lessons) {
  test(`${lesson.id} structure`, () => {
    assert.ok(lesson.steps.length >= 5 && lesson.steps.length <= 9);
    assert.ok(lesson.steps.some(s => s.type === 'sim' || s.type === 'sim-task'), 'needs a live circuit');
  });
  lesson.steps.forEach((step, k) => test(`${lesson.id} step ${k + 1} (${step.type})`, () => {
    for (let seed = 1; seed <= 25; seed++) {
      const vals = step.gen ? step.gen(makeRng(seed)) : {};
      assert.equal(typeof resolve(step.text, vals), 'string');
      if (step.type === 'choice') {
        const opts = resolve(step.options, vals), a = resolve(step.answer, vals);
        assert.ok(Number.isInteger(a) && a >= 0 && a < opts.length);
        assert.equal(new Set(opts).size, opts.length, 'duplicate options');
      }
      if (step.type === 'numeric') {
        const e = resolve(step.answer, vals);
        assert.ok(Number.isFinite(e) && e !== 0, 'answer must be a finite non-zero number');
        assert.equal(checkNumeric(formatSI(e, step.unit), e).status, 'correct');
        assert.ok(resolve(step.solution, vals).length >= 1);
        assert.ok(resolve(step.hint, vals).length > 0);
      }
      const sim = step.sim ?? step.figure;
      if (sim) {
        const controls = resolve(sim.controls, vals) ?? [];
        for (const pick of ['min', 'value', 'max']) {
          const ctrl = Object.fromEntries(controls.map(c => [c.id, c[pick]]));
          solveDC(sim.build(ctrl, vals)); // must not throw at any slider extreme
        }
      }
      if (step.type === 'sim-task' || (step.type === 'sim' && step.goal)) {
        // goal must be reachable on the slider grid
        const controls = resolve(step.sim.controls, vals);
        assert.ok(goalReachable(step, controls, vals), 'goal not reachable');
      }
    }
  }));
}
test('findLesson walks across lessons', () => {
  assert.equal(findLesson('u1-l1').next.id, 'u1-l2');
  assert.equal(findLesson('u1-l3').next, null);   // units 2–9 are empty for now
  assert.equal(findLesson('nope'), null);
});
```
Later plans extend the `numeric` check to `Complex` answers (using `formatSI` → polar and `checkComplex`). `goalReachable` is a helper in the test file. It steps the first control from min to max by `step` (other controls at `value`), and returns true if `goal.check(solveDC(build(ctrl, vals)), ctrl, vals)` holds anywhere.

- [ ] **Step 2: Run, verify FAIL** (missing `lessons/index.js`).
- [ ] **Step 3: Write `lessons/index.js` and `lessons/unit1.js`** to the outlines.
- [ ] **Step 4: Run, verify all PASS.** Fix any content the validator rejects. Never loosen the validator.
- [ ] **Step 5: Commit** `feat(learn): Unit 1 Basics lessons with content validation`

---

### Task 8: App shell, lesson path (home), routing and end screen

**Files:**
- Create: `learn/index.html`, `learn/css/app.css`, `learn/js/home.js`, `learn/js/app.js`
- Test: `learn/tests/app.test.js`

**Interfaces:**
- Consumes: `units`, `findLesson` (Task 7); `createStore`, `XP` (Task 4); `createRun`, `buildPractice`, `mountRun` (Task 6); `makeRng` (Task 1).
- Produces:
  - `home.js`: `nextLessonId(units, done): string|null` (the first lesson in course order not in `done`), `unitProgress(unit, done): { done: number, total: number }`, `renderHome(container, { units, view, onReset }): void`.
  - `app.js`: `parseRoute(hash: string): { name: 'home' } | { name: 'lesson', id } | { name: 'practice', unitId }`. Routes: `#/`, `#/lesson/<id>`, `#/practice/<unitId>`. Anything unknown → home. When run in the browser, `app.js` boots the app (guard the boot with `typeof document !== 'undefined'` so Node can import it for tests).

Behavior:
- **Home** (spec mock): a header reading "Circuit Path" with 🔥 streak and ⭐ XP, and a ⚙ menu containing "Reset progress" (behind `confirm()`). Unit cards are listed in order, each with its title, a progress bar `done/total` and its lessons. Lesson states: ✓ done, ▶ next (accent highlight), ○ not started. Every lesson links to `#/lesson/<id>`, and every unit with lessons has a **Practice** button → `#/practice/<unitId>`. Units with no lessons show greyed out with "Coming soon".
- **Lesson route:** `findLesson(id)` (unknown → home), then `createRun(lesson.steps, { rng: makeRng(Date.now() >>> 0) })`, then `mountRun` with `onXp → store.addXp`. On finish: `store.completeLesson(id)`, then the end screen.
- **Practice route:** `buildPractice(unit, rng, 8)`, then the same flow with `mode: 'practice'`. On finish: `store.completePractice(unitId)`. A unit with no graded steps redirects home.
- **End screen:** title ("Lesson complete!" or "Practice complete!"), total XP earned (run XP + completion bonus), accuracy %, and the streak, with a 🔥 "+1" animation when `streakUp`. Buttons: **Back to path** and, after a lesson that has a `next`, **Next lesson**.
- **`index.html`:** `<meta name="viewport" content="width=device-width, initial-scale=1">`, title "Circuit Path", `css/app.css`, `<div id="app">`, and `<script type="module" src="js/app.js">`. Before the module, an **inline classic script**: if `location.protocol === 'file:'`, put a message in `#app`: "Circuit Path needs to be opened from a web address. Use the GitHub Pages link, or run `python3 -m http.server` in the repo folder and open http://localhost:8000/learn/." Add `<noscript>` text too.
- **CSS:** global constraints palette, system font stack (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`), centered column `max-width: 640px`, buttons ≥ 44 px tall, full-width option buttons, feedback banner fixed to the bottom of the column, and `prefers-reduced-motion` respected.

- [ ] **Step 1: Write failing tests** (`app.test.js`)

```js
test('parseRoute', () => {
  assert.deepEqual(parseRoute(''), { name: 'home' });
  assert.deepEqual(parseRoute('#/'), { name: 'home' });
  assert.deepEqual(parseRoute('#/lesson/u1-l2'), { name: 'lesson', id: 'u1-l2' });
  assert.deepEqual(parseRoute('#/practice/u1'), { name: 'practice', unitId: 'u1' });
  assert.deepEqual(parseRoute('#/bogus/x'), { name: 'home' });
});
test('nextLessonId and unitProgress', () => {
  const us = [{ id: 'u1', lessons: [{ id: 'a' }, { id: 'b' }] }, { id: 'u2', lessons: [{ id: 'c' }] }];
  assert.equal(nextLessonId(us, {}), 'a');
  assert.equal(nextLessonId(us, { a: true }), 'b');
  assert.equal(nextLessonId(us, { a: true, b: true, c: true }), null);
  assert.deepEqual(unitProgress(us[0], { b: true }), { done: 1, total: 2 });
});
```

- [ ] **Step 2: Run, verify FAIL.**
- [ ] **Step 3: Implement** `home.js`, `app.js`, `index.html`, `app.css`.
- [ ] **Step 4: Run, verify all PASS.**
- [ ] **Step 5: Manual look.** From the repo root run `python3 -m http.server 8000`, then use Playwright to screenshot `http://localhost:8000/learn/` at 375×800. Check that the header, Unit 1 with three lessons, Practice and the "Coming soon" units render, with a clean console.
- [ ] **Step 6: Commit** `feat(learn): app shell, lesson path, routing and end screen`

---

### Task 9: End-to-end smoke test, narrow-screen check, README

**Files:**
- Create: `learn/tests/e2e/smoke.mjs`
- Modify: `README.md`

**Interfaces:**
- Consumes: the whole app at `http://localhost:8000/learn/`.

`smoke.mjs` (plain Node script using `playwright`, exits non-zero on failure). It starts `python3 -m http.server 8000` from the repo root as a child process and kills it at the end. Then:
1. Opens `/learn/` at 375×800 with fresh storage. Asserts the text "Circuit Path", 3 lesson links in Unit 1 and "Coming soon".
2. Plays `#/lesson/u1-l1` to the end. Explain → Continue. Sim → set the range input to its max with `fill`, dispatch `input`, then Continue enables. Choice → click options in order until the green banner appears, then Continue.
3. Asserts the end screen shows "Lesson complete!" and XP > 0. Back to path → u1-l1 shows ✓, ⭐ > 0 and 🔥 1.
4. Opens `#/lesson/u1-l2` and passes the earlier steps the same way as in 2 (set the R slider to 5000 for the goal). At the first numeric step it types `0,5` → amber "Couldn't read" banner. Then it types `999` → red banner with a numbered solution and the correct answer.
5. Double-tap check: still on that step, read `xp` from `JSON.parse(localStorage['circuitpath.v1'])`, press Try again, type the correct answer shown in the banner, and click Check twice quickly. `xp` in storage rises by exactly 5.
6. **Narrow screens:** at 320×640, on home and on a sim step of u1-l2, asserts `document.documentElement.scrollWidth <= innerWidth`.
7. **file:// guard:** opens `file://<repo>/learn/index.html` and asserts the "needs to be opened from a web address" text.
8. Collects `console` errors and `pageerror` across all pages and fails if there are any.
9. Saves screenshots (home, a sim step, a wrong-answer banner, the end screen) at 375 px and 1280 px to the scratchpad, for looking over by eye.

- [ ] **Step 1: Write `learn/tests/e2e/smoke.mjs`** as above.
- [ ] **Step 2: Run** `node learn/tests/e2e/smoke.mjs` from the repo root. Expected: it prints `smoke: all checks passed` and exits 0. Fix the app, not the test, for real failures.
- [ ] **Step 3: Look at the screenshots.** Check the layout at both sizes against the spec mocks: readable text, nothing overlapping, dots and bulb visible.
- [ ] **Step 4: Update `README.md`** with a short section: what Circuit Path is, opening it (GitHub Pages: Settings → Pages → deploy from branch, then `/learn/`; locally: `python3 -m http.server`, then `localhost:8000/learn/`), and running tests (`cd learn && npm test`; smoke: `node learn/tests/e2e/smoke.mjs`).
- [ ] **Step 5: Run the full unit suite again**, `cd learn && node --test "tests/*.test.js"`. Expected: all PASS.
- [ ] **Step 6: Commit** `test(learn): end-to-end smoke test; docs: how to open and test`, then push the branch.

---

### Task 10: Preview link

**Files:** none in the repo.

- [ ] **Step 1:** Read the artifacts guide (`pages` topic) and check that multi-file ES-module pages work there. If they do, publish `learn/` (all files, keeping paths) as a private artifact titled "Circuit Path" with icon `bolt`, so Akon can open it on a phone right away. If the artifact runtime can't serve it as is, skip publishing and say so. The GitHub Pages route in the README still works.
- [ ] **Step 2:** Open the published link (or the local server) once more and confirm that home loads and a lesson starts.
