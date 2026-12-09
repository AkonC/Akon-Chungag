# Circuit Path: Subjects Platform (stage 1 of 6) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the one-course app into an 18-subject app: a subject picker home screen, a page per subject, Circuit Analysis moved in as the first real subject, and the other 17 visible with "Coming soon" units. Saved progress and old links keep working.

**Architecture:** A new subject layer (`learn/subjects/`) sits above units. Each subject is its own data file, registered in `learn/subjects/index.js`, which also finds lessons and units across subjects. The old `u1…` ids are upgraded to `ca-u1…` in exactly one place (`js/ids.js`), and both the progress store and the router use it. The home screen becomes a grid of subject tiles. The existing lesson path moves to a subject page. Player, lesson-run, solver and schematic are untouched.

**Tech Stack:** Unchanged. Vanilla ES modules with no build step, `node:test` for unit tests, the preinstalled Playwright for the smoke test, `python3 -m http.server` for serving.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md` (build step 1), building on `docs/superpowers/specs/2026-12-09-circuits-learning-app-design.md`.

## Global Constraints

- Plain HTML, CSS and JavaScript. No framework, no build step, no npm dependencies for the app. No requests to other sites in this stage.
- Mobile first: tap targets ≥ 44 px, readable at 375 px, no horizontal scroll down to 320 px, and it must also look right at 1280 px.
- Look stays the same: bg `#0f172a`, cards `#1e293b`, borders `#334155`, text `#f8fafc`, muted `#94a3b8`, accent `#38bdf8`, right `#22c55e`, wrong `#ef4444`.
- Copying rule: copy Ohmie's *format* and subject list only. Level names, icons and text are our own. Never write "Ohmie" in the app.
- App name in the UI stays **Circuit Path**.
- Hash routes are plain names only: `#home`, `#subject-<id>`, `#lesson-<id>`, `#practice-<unitId>`.
- Saved progress carries over. Storage key stays `circuitpath.v1`. Old lesson ids `u1-l1`…`u1-l3` become `ca-u1-l1`…`ca-u1-l3`. XP and streak are untouched.
- Ids are globally unique and prefixed by subject: unit `<subject>-uN`, lesson `<subject>-uN-lM`.
- XP and streak rules are unchanged and global across subjects.
- Levels and display order are exactly:

| Level (id → title) | Subjects, in order |
|---|---|
| `foundations` → Foundations | Electronics, Embedded Systems |
| `core` → Core | Semiconductors, Physics, Digital Logic, Computer Architecture, PCB Design, Robotics, RF & Wireless |
| `advanced` → Advanced | Circuit Analysis, Analog Electronics, Power Electronics, Calculus I, Calculus II, Calculus III, AI & Machine Learning |
| `programming` → Programming | Python, C++ |

## Review Focus

1. **Akon's existing saved progress.** Storage still holds `u1-l1` and the other old ids. Those lessons must show as done under Circuit Analysis, with XP and streak unchanged, and the "Continue" row must point into Circuit Analysis. (Owner: Task 1 unit test, Task 4 smoke)
2. **Old links** (`#lesson-u1-l2`, `#practice-u1`) must open the same lesson or Practice, not bounce to home. (Owner: Task 1 unit test, Task 4 smoke)
3. **Unknown or empty subject links** (`#subject-xyz`, `#subject-`) go to the picker without an error. Practice for a unit with no lessons also goes back. (Owner: Task 3, Task 4 smoke)
4. **Phones at 320 px.** Tiles must sit 2 per row. Long titles ("AI & Machine Learning", "Computer Architecture") wrap inside the tile, and nothing scrolls sideways. (Owner: Task 4 smoke)
5. **Leaving a lesson** with ✕ or "Back to path" returns to *that subject's* page, not the picker. "Next lesson" never jumps into another subject. (Owner: Task 2 content test, Task 4 smoke)

---

### Task 1: Old ids carry over (storage + links)

**Files:**
- Create: `learn/js/ids.js`
- Modify: `learn/js/progress.js`, `learn/js/routes.js`
- Test: `learn/tests/progress.test.js`, `learn/tests/app.test.js`

**Interfaces:**
- Produces:
  - `upgradeId(id: string): string` in `js/ids.js`. It maps `'u1'` → `'ca-u1'` and `'u1-l2'` → `'ca-u1-l2'` (pattern `^u\d+(-l\d+)?$`). Any other id comes back unchanged.
  - The store's `view()` returns `{ xp, streak, done, lastSubject }`, where `lastSubject` is a `string | null`.
  - New store method `setLastSubject(id: string): void`, which saves.
  - `parseRoute` returns `{ name: 'subject', id }` for `#subject-<id>`, and passes lesson and practice ids through `upgradeId`.
  - `routeHash({ name: 'subject', id })` returns `'#subject-<id>'`.

- [ ] **Step 1: Write the failing tests**

In `tests/progress.test.js`:
```js
test('old Circuit Analysis ids are migrated once and written back', () => {
  const st = memStorage();
  st.setItem('circuitpath.v1', JSON.stringify({ xp: 70, streak: 3, lastDay: '2026-12-09', done: { 'u1-l1': true, 'u1-l2': true } }));
  const s = createStore({ storage: st, now: () => d('2026-12-09') });
  const v = s.view();
  assert.deepEqual(v.done, { 'ca-u1-l1': true, 'ca-u1-l2': true });
  assert.equal(v.xp, 70);
  assert.equal(v.streak, 3);
  assert.equal(v.lastSubject, 'ca');                       // Continue points into Circuit Analysis
  const raw = JSON.parse(st.getItem('circuitpath.v1'));
  assert.deepEqual(Object.keys(raw.done).sort(), ['ca-u1-l1', 'ca-u1-l2']); // old keys gone from storage
});

test('lastSubject is saved and cleared by reset', () => {
  const st = memStorage();
  const s = createStore({ storage: st });
  assert.equal(s.view().lastSubject, null);
  s.setLastSubject('py');
  assert.equal(createStore({ storage: st }).view().lastSubject, 'py');
  s.reset();
  assert.equal(s.view().lastSubject, null);
});

test('new-style ids are left alone and lastSubject is not invented', () => {
  const st = memStorage();
  st.setItem('circuitpath.v1', JSON.stringify({ xp: 20, streak: 1, lastDay: '2026-12-09', done: { 'py-u1-l1': true } }));
  const v = createStore({ storage: st }).view();
  assert.deepEqual(v.done, { 'py-u1-l1': true });
  assert.equal(v.lastSubject, null);
});
```

Also in `tests/progress.test.js`, change `xp accumulates and persists` to use `'ca-u1-l1'`. With `'u1-l1'`, the second store would migrate the key and the test would fail for the wrong reason.

In `tests/app.test.js`, change the existing route tests so lesson and practice ids are upgraded. `parseRoute('#lesson-u1-l2')` should now give `{ name: 'lesson', id: 'ca-u1-l2' }`, and `parseRoute('#practice-u1')` should give `{ name: 'practice', unitId: 'ca-u1' }`. The round-trip list should use `ca-u3-l1` and `ca-u9`. `routeHash` itself doesn't upgrade. Then add:
```js
import { upgradeId } from '../js/ids.js';

test('upgradeId maps only the old Circuit Analysis ids', () => {
  assert.equal(upgradeId('u1'), 'ca-u1');
  assert.equal(upgradeId('u1-l3'), 'ca-u1-l3');
  assert.equal(upgradeId('u12-l10'), 'ca-u12-l10');
  for (const same of ['ca-u1-l1', 'py-u1', 'u1-x', 'lesson', '']) assert.equal(upgradeId(same), same);
});

test('subject routes', () => {
  assert.deepEqual(parseRoute('#subject-ca'), { name: 'subject', id: 'ca' });
  assert.deepEqual(parseRoute('#subject-'), { name: 'home' });
  assert.equal(routeHash({ name: 'subject', id: 'calc1' }), '#subject-calc1');
  assert.deepEqual(parseRoute('#lesson-ca-u1-l2'), { name: 'lesson', id: 'ca-u1-l2' });
  for (const r of [{ name: 'subject', id: 'py' }, { name: 'lesson', id: 'py-u1-l2' }, { name: 'practice', unitId: 'cpp-u1' }])
    assert.deepEqual(parseRoute(routeHash(r)), r);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd learn && node --test tests/progress.test.js tests/app.test.js`
Expected: FAIL. `js/ids.js` is not found, `lastSubject` is undefined, and the routes return home.

- [ ] **Step 3: Implement**

- `js/ids.js`: `upgradeId` as described above.
- `progress.js`:
  - `fresh()` gains `lastSubject: null`.
  - `load()` reads `lastSubject` (a string or null) and rebuilds `done` through `upgradeId`. If any key changed and `lastSubject` isn't a string, it sets `lastSubject = 'ca'`.
  - `createStore` saves once right after loading if anything was migrated.
  - `view()` includes `lastSubject`.
  - Add `setLastSubject`.
- `routes.js`: add the `subject-<id>` pattern (same character class), run lesson and practice ids through `upgradeId`, and add the subject case to `routeHash`.

- [ ] **Step 4: Run all unit tests**

Run: `cd learn && npm test`
Expected: all pass. (The app itself can't open lessons between Task 1 and Task 2, because routes give `ca-` ids before the lessons carry them. Task 2 closes that gap.)

- [ ] **Step 5: Commit**

```bash
git add learn/js/ids.js learn/js/progress.js learn/js/routes.js learn/tests/progress.test.js learn/tests/app.test.js
git commit -m "feat(learn): carry old ids into subjects (storage and links)"
```

---

### Task 2: The subject catalog (18 subjects, Circuit Analysis moved in)

**Files:**
- Create: `learn/subjects/index.js`, and one file per subject `learn/subjects/<id>.js` (18 files)
- Move: `learn/lessons/unit1.js` → `learn/subjects/ca/unit1.js` (`git mv`), with its ids renamed
- Delete: `learn/lessons/index.js` (and the empty `learn/lessons/` folder)
- Modify: `learn/js/app.js` (import path only, see Step 3), `learn/tests/content.test.js`

**Interfaces:**
- Consumes: nothing from Task 1.
- Produces, from `learn/subjects/index.js`:
  - `LEVELS: { id: string, title: string }[]`, the four levels in order.
  - `subjects: Subject[]`, in display order, where `Subject = { id, title, level, icon, units: Unit[] }`. `icon` is the inner markup of a 24×24 line drawing.
  - `findSubject(id): Subject | null`
  - `findUnit(unitId): { subject, unit } | null`
  - `findLesson(id): { subject, unit, lesson, next } | null`. `next` is the following lesson *in the same subject*, or `null`.

Subject ids, titles and units (the first unit is the starter, which stays empty until its build stage; later units are "Coming soon"):

| id | title | level | units (starter first) |
|---|---|---|---|
| `el` | Electronics | foundations | First circuits · Diodes & LEDs · Transistors as switches · Capacitors in practice · Sensors |
| `emb` | Embedded Systems | foundations | Pins & signals · Timers & PWM · Analog input · Serial buses · Interrupts |
| `semi` | Semiconductors | core | Inside a semiconductor · The p–n junction · BJTs · MOSFETs |
| `phys` | Physics | core | Motion & force · Energy & work · Electric fields · Magnetism · Waves |
| `logic` | Digital Logic | core | Gates · Boolean algebra & K-maps · Latches & flip-flops · Counters & state machines |
| `arch` | Computer Architecture | core | Bits to adders · The ALU · Registers & memory · Instruction sets · Pipelines & caches |
| `pcb` | PCB Design | core | Board basics · Footprints & parts · Routing & ground planes · Design rules · Manufacturing files |
| `robo` | Robotics | core | Moving & sensing · Motors & drivers · Kinematics · PID control · Path planning |
| `rf` | RF & Wireless | core | Waves & decibels · Antennas · Transmission lines · Modulation · Link budgets |
| `ca` | Circuit Analysis | advanced | (existing) Basics · KVL & KCL · Nodal & mesh · Thevenin & Norton · Op amps · Capacitors & inductors · Phasors · Impedance & AC analysis · AC power |
| `analog` | Analog Electronics | advanced | Dividers, op amps & filters · Diode circuits · BJT amplifiers · MOSFET amplifiers · Frequency response |
| `power` | Power Electronics | advanced | Power & converters · Boost & buck-boost · Rectifiers · Motor drives · Thermal design |
| `calc1` | Calculus I | advanced | Limits & derivatives · Derivative rules · Using derivatives · Integrals |
| `calc2` | Calculus II | advanced | Integrals & series · Integration techniques · Using integrals · Sequences & series · Taylor series |
| `calc3` | Calculus III | advanced | Vectors & surfaces · Gradients · Multiple integrals · Vector fields · Line & surface integrals |
| `ai` | AI & Machine Learning | advanced | Models & learning · Classification · Neural networks · Training & overfitting · Clustering |
| `py` | Python | programming | Python basics · Lists & loops · Functions · Dictionaries & files · Plotting data |
| `cpp` | C++ | programming | C++ basics · Control flow · Functions · Arrays & vectors · Pointers & references · Classes |

Unit ids are `<id>-u1`, `<id>-u2`, … in that order. Circuit Analysis keeps its unit titles; its ids become `ca-u1` … `ca-u9`, and its lessons `ca-u1-l1` … `ca-u1-l3`.

- [ ] **Step 1: Rewrite `tests/content.test.js` to cover every subject (failing)**

Import `{ LEVELS, subjects, findSubject, findUnit, findLesson }` from `../subjects/index.js`, and loop the existing per-lesson checks over `subjects.flatMap((s) => s.units)`. Keep every per-step assertion unchanged. Replace the `nine units` and `findLesson` tests with:
```js
const ORDER = ['el', 'emb', 'semi', 'phys', 'logic', 'arch', 'pcb', 'robo', 'rf',
  'ca', 'analog', 'power', 'calc1', 'calc2', 'calc3', 'ai', 'py', 'cpp'];

test('18 subjects in display order, grouped into the four levels', () => {
  assert.deepEqual(subjects.map((s) => s.id), ORDER);
  assert.deepEqual(LEVELS.map((l) => l.title), ['Foundations', 'Core', 'Advanced', 'Programming']);
  const byLevel = (lv) => subjects.filter((s) => s.level === lv).map((s) => s.id);
  assert.deepEqual(byLevel('foundations'), ['el', 'emb']);
  assert.deepEqual(byLevel('programming'), ['py', 'cpp']);
  assert.equal(findSubject('ca').title, 'Circuit Analysis');
  assert.equal(findSubject('nope'), null);
});

test('every subject: 3+ units, prefixed unique ids, an icon of plain shapes', () => {
  const unitIds = [], lessonIds = [];
  for (const s of subjects) {
    assert.ok(s.units.length >= 3, `${s.id} has ${s.units.length} units`);
    assert.ok(LEVELS.some((l) => l.id === s.level), `${s.id} level`);
    // only these SVG elements: no scripts, links, images or text
    assert.match(s.icon, /^(\s*<(path|circle|rect|line|polyline|polygon|ellipse)\b[^<>]*\/>)+\s*$/, `${s.id} icon`);
    s.units.forEach((u, k) => {
      assert.equal(u.id, `${s.id}-u${k + 1}`);
      unitIds.push(u.id);
      u.lessons.forEach((l, m) => { assert.equal(l.id, `${u.id}-l${m + 1}`); lessonIds.push(l.id); });
    });
  }
  assert.equal(new Set(unitIds).size, unitIds.length);
  assert.equal(new Set(lessonIds).size, lessonIds.length);
});

test('Circuit Analysis keeps its course', () => {
  const ca = findSubject('ca');
  assert.equal(ca.units.length, 9);
  assert.equal(ca.units[0].title, 'Basics');
  assert.equal(ca.units[8].title, 'AC power');
  assert.deepEqual(ca.units[0].lessons.map((l) => l.id), ['ca-u1-l1', 'ca-u1-l2', 'ca-u1-l3']);
});

test('findLesson and findUnit stay inside one subject', () => {
  const f = findLesson('ca-u1-l1');
  assert.equal(f.subject.id, 'ca');
  assert.equal(f.unit.id, 'ca-u1');
  assert.equal(f.next.id, 'ca-u1-l2');
  assert.equal(findLesson('ca-u1-l3').next, null);
  assert.equal(findLesson('u1-l1'), null);              // old ids are upgraded by the router, not here
  assert.equal(findLesson('nope'), null);
  for (const s of subjects) for (const u of s.units) for (const l of u.lessons) {
    const n = findLesson(l.id).next;
    assert.ok(n === null || findLesson(n.id).subject.id === s.id, `${l.id} next leaves ${s.id}`);
  }
  assert.equal(findUnit('ca-u1').subject.id, 'ca');
  assert.equal(findUnit('py-u2').unit.title, 'Lists & loops');
  assert.equal(findUnit('zz-u1'), null);
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `cd learn && node --test tests/content.test.js`
Expected: FAIL with module not found `../subjects/index.js`.

- [ ] **Step 3: Implement**

- Each `learn/subjects/<id>.js` default-exports its Subject. The 17 new ones only have units with `lessons: []`. Draw each `icon` yourself as our own simple line drawing: at most 6 elements, in the 0–24 box. The tile's `<svg>` sets `fill="none"` and `stroke="currentColor"`. An element may add `fill="currentColor"` for a solid dot, but sets no other colours.
- `subjects/ca.js` imports `./ca/unit1.js` and lists the eight coming-soon units.
- `subjects/index.js` imports all 18 files in display order.
- In `ca/unit1.js`, change only the ids (`'u1'` → `'ca-u1'`, `'u1-lN'` → `'ca-u1-lN'`).
- `app.js`: point the import at `../subjects/index.js` and set `const units = findSubject('ca').units;`. That keeps the old one-course home working until Task 3 replaces it. Everything else in `app.js` stays.

- [ ] **Step 4: Run all unit tests and the smoke test**

Run: `cd learn && npm test`
Expected: all pass.

Run: `node learn/tests/e2e/smoke.mjs`
Expected: it fails only where it uses the old `u1-l…` hrefs and ids. That is fixed in Task 4, so record the failing assertion in the ledger and move on.

- [ ] **Step 5: Commit**

```bash
git add -A learn/subjects learn/lessons learn/js/app.js learn/tests/content.test.js
git commit -m "feat(learn): 18-subject catalog with Circuit Analysis moved in"
```

---

### Task 3: Subject picker, subject page and wiring

**Files:**
- Modify: `learn/js/home.js`, `learn/js/app.js`, `learn/css/app.css`
- Test: `learn/tests/app.test.js`

**Interfaces:**
- Consumes:
  - From Task 1: `parseRoute` / `routeHash` with `subject`, and the store's `setLastSubject` / `view().lastSubject`.
  - From Task 2: `LEVELS`, `subjects`, `findSubject`, `findUnit` and `findLesson`.
- Produces, in `home.js`:
  - `subjectProgress(subject, done): { done: number, total: number }`, counted over every lesson in every unit.
  - `continueTarget(subjects, view): { subject, lesson } | null`. It returns the next unfinished lesson in `view.lastSubject`, or null if that subject is unknown, finished, or has no lessons.
  - `renderHome(container, { subjects, levels, view, onReset })` draws the picker.
  - `renderSubject(container, { subject, view })` draws the lesson path that today's `renderHome` draws.
  - Keeps `nextLessonId` and `unitProgress`.

- [ ] **Step 1: Write the failing tests** in `tests/app.test.js`

```js
import { subjectProgress, continueTarget } from '../js/home.js';

const fake = [
  { id: 'aa', units: [{ id: 'aa-u1', lessons: [{ id: 'aa-u1-l1', title: 'One' }, { id: 'aa-u1-l2', title: 'Two' }] }, { id: 'aa-u2', lessons: [] }] },
  { id: 'bb', units: [{ id: 'bb-u1', lessons: [] }] },
];

test('subjectProgress counts every lesson in the subject', () => {
  assert.deepEqual(subjectProgress(fake[0], { 'aa-u1-l2': true }), { done: 1, total: 2 });
  assert.deepEqual(subjectProgress(fake[1], {}), { done: 0, total: 0 });
});

test('continueTarget picks the next lesson in the last subject played', () => {
  const v = (lastSubject, done = {}) => ({ lastSubject, done });
  assert.equal(continueTarget(fake, v('aa')).lesson.id, 'aa-u1-l1');
  assert.equal(continueTarget(fake, v('aa', { 'aa-u1-l1': true })).lesson.title, 'Two');
  assert.equal(continueTarget(fake, v('aa', { 'aa-u1-l1': true })).subject.id, 'aa');
  assert.equal(continueTarget(fake, v('aa', { 'aa-u1-l1': true, 'aa-u1-l2': true })), null); // finished
  assert.equal(continueTarget(fake, v('bb')), null);   // no lessons yet
  assert.equal(continueTarget(fake, v('zz')), null);   // unknown
  assert.equal(continueTarget(fake, v(null)), null);   // nothing played
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `cd learn && node --test tests/app.test.js`
Expected: FAIL, because `subjectProgress` is not a function.

- [ ] **Step 3: Implement**

`home.js`:
- **Picker.** It shows the same header as today: "Circuit Path", 🔥/⭐ and the ⚙ reset menu. When `continueTarget` is non-null, an `a.continue` row follows, reading "Continue: <lesson title> · <subject title>" and linking to that lesson. Then for each level comes an `h2.level-title`, followed by `div.tiles` holding one `a.tile` per subject that links to `#subject-<id>`. Each tile has:
  - an icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">` + `subject.icon`, set through `h`'s `html`, and `aria-hidden`
  - the title
  - either "<done>/<total>" with a thin bar, or "Coming soon" with class `soon` when total is 0.
- **Subject page.** At the top sits `a.back` "← All subjects" linking to `#home`. Next comes `h1` with the subject's icon and title, plus the same 🔥/⭐ chips (no ⚙). Below that are the unit cards, moved unchanged from today's `renderHome`.

`app.js`:
- **`subject` route.** It calls `renderSubject`. An unknown id goes home.
- **`lesson` route.** It looks up `findLesson(route.id)`. If found, it calls `store.setLastSubject(subject.id)`, and ✕ (`onExit`) goes to `#subject-<subject.id>`.
- **`practice` route.** It looks up `findUnit(route.unitId)`, also calls `setLastSubject`, and ✕ goes to the subject page as well. A unit with no gradable steps goes to the subject page.
- **End screen.** `renderEnd` takes a `backHref`. "Back to path" links to the subject page, and "Next lesson" uses `found.next`, which stays inside the subject.
- **Home.** It calls `renderHome` with `LEVELS` and `subjects`.
- **Page titles.** `document.title` is "Circuit Path" for the picker and "<subject> · Circuit Path" for a subject page.

`app.css`:
- The tile grid shows **2 columns at 320 px** and more on wider screens, for example `repeat(auto-fill, minmax(128px, 1fr))` with a 10–12 px gap.
- Tiles are cards at least 112 px tall. The icon is 32 px in the accent colour. The title is bold and wraps (`overflow-wrap: anywhere`). The `.soon` text is muted.
- The continue row is a full-width accent-tinted card, at least 48 px tall.
- `.level-title` is muted, about 0.9rem. (No tracked capitals: write it in plain sentence case.)
- `a.back` is at least 44 px tall.

- [ ] **Step 4: Run all unit tests**

Run: `cd learn && npm test`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add learn/js/home.js learn/js/app.js learn/css/app.css learn/tests/app.test.js
git commit -m "feat(learn): subject picker home and subject pages"
```

---

### Task 4: Smoke test, docs, preview, review

**Files:**
- Modify: `learn/tests/e2e/smoke.mjs`, `learn/index.html` (the `claude:search` meta), `README.md`

**Interfaces:**
- Consumes: the selectors from Task 3 (`.tile`, `.tile .soon`, `.level-title`, `a.continue`, `a.back`, `.unit-card`) and the routes from Task 1.

- [ ] **Step 1: Update the smoke test (it fails until the selectors and ids match)**

Change the flow to:
1. **Fresh picker at 375 px.** 4 `.level-title`, 18 `.tile`, and 17 `.tile .soon`. The Circuit Analysis tile reads `0/3`. No `a.continue` yet.
2. **Open Circuit Analysis.** Click the Circuit Analysis tile, then check that `.unit-card` shows 3 `a.lesson` and that `a.back` exists.
3. **Play `ca-u1-l1` to the end.** "Back to path" lands on `#subject-ca`, and `a.lesson[href="#lesson-ca-u1-l1"].done` is present. Back on the picker, the tile reads `1/3` and `a.continue` links to `#lesson-ca-u1-l2`.
4. **Keep the existing checks** for an unreadable answer, a wrong answer, the double tap on Check, reset and the real double-click, all on the `ca-u1-…` ids. After reset, `a.continue` is gone.
5. **✕ in a lesson** (`.player` close button) returns to `#subject-ca`.
6. **Old link.** `#lesson-u1-l2` shows a step (`.step-text`), not the picker.
7. **Old storage.** On a new page, set `circuitpath.v1` to `{"xp":70,"streak":0,"lastDay":null,"done":{"u1-l1":true}}` and reload. The Circuit Analysis tile reads `1/3` and ⭐ shows 70.
8. **Every subject page.** For each of the 18 subject ids, `#subject-<id>` shows ≥ 3 `.unit-card`. Also, `#subject-xyz` shows the picker, and `#practice-py-u1` (a unit with no lessons yet) shows the Python subject page.
9. **320 px.** The first two `.tile`s share a top edge (same `boundingBox().y`), and nothing scrolls sideways on the picker, on `#subject-ca` or on `#subject-ai`. The ⚙ menu check stays as it is.
10. **Laptop screenshots** (when `SMOKE_SHOTS` is set): the picker at 1280 px and `#subject-ca`.

- [ ] **Step 2: Run it**

Run: `node learn/tests/e2e/smoke.mjs`
Expected: `smoke: all checks passed`. Fix code, not assertions, if it doesn't.

- [ ] **Step 3: Docs**

- **`claude:search` meta.** Two to four sentences saying it's a study app with 18 engineering, maths and programming subjects in short game-like lessons. Circuit lessons have live diagrams. Learners earn XP and a daily streak. Dark navy and sky blue, phone first.
- **README.** The Circuit Path paragraph should say it covers 18 subjects, that Circuit Analysis has lessons and the others are coming, and that lesson files live in `learn/subjects/`.

- [ ] **Step 4: Full verification, then commit and push**

Run: `cd learn && npm test && cd .. && node learn/tests/e2e/smoke.mjs`
Expected: all unit tests pass, and the smoke test prints `smoke: all checks passed`.

```bash
git add learn/tests/e2e/smoke.mjs learn/index.html README.md
git commit -m "test(learn): smoke test for subjects; docs"
git push -u origin ccr-97035f9d-cl4k53
```

- [ ] **Step 5: Republish the preview**

Use `list_files` on the "Circuit Path" artifact (slug `25d67ab3-d0b4-44d6-bcf5-8ba92b794a39`). Republish with `publish_files` with every served file under `learn/` except `tests/` and `package.json`. Remove the old `lessons/index.js` and `lessons/unit1.js`, and check that the picker shows in the viewer.

- [ ] **Step 6: Final whole-branch review** (fresh reviewer, merge base `994acd1`), then the fix pass, as in the first build.
