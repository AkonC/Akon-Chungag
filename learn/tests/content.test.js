// Checks the subject catalog, then every lesson in every unit of every subject: structure,
// answers that the checker accepts, circuits that solve at every slider extreme, and goals
// that can actually be reached.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, subjects, findSubject, findUnit, findLesson } from '../subjects/index.js';
import { resolve, shownAnswer } from '../js/lesson-run.js';
import { checkNumeric, checkComplex, checkText, formatValue } from '../js/answer.js';
import { Complex } from '../js/complex.js';
import { makeRng } from '../js/random.js';
import { simKind, simState, simControls, controlGrid, startCtrl, layoutProblems } from '../js/sim-state.js';
import { validateScene } from '../js/scene.js';
import { validateLogic } from '../js/logic.js';
import { checkPrograms, checkProgramSim } from './program-checks.js';
import { validateProgram } from '../js/program.js';
import { HAVE_PY, skipNotice, runPythonMany, outputMatches } from './programs.js';

const STEP_TYPES = new Set(['explain', 'sim', 'choice', 'numeric', 'text', 'code', 'sim-task']);

// Every combination of control values when there are at most 5000 of them (so goals that
// need two controls set together are found); otherwise sweep the first control only.
function* controlSettings(controls) {
  const grids = controls.map(controlGrid);
  const size = grids.reduce((n, g) => n * g.length, 1);
  if (size <= 5000) {
    const idx = grids.map(() => 0);
    for (let k = 0; k < size; k++) {
      yield Object.fromEntries(controls.map((c, j) => [c.id, grids[j][idx[j]]]));
      for (let j = 0; j < idx.length && ++idx[j] === grids[j].length; j++) idx[j] = 0;
    }
    return;
  }
  const start = startCtrl(controls);
  for (const v of grids[0]) yield { ...start, [controls[0].id]: v };
}

// A sequential logic sim (a latch, a flip-flop) remembers, so what it shows depends on the
// order its inputs were flipped: "reachable" means by single flips, one at a time, from the
// start. Every state on the way must settle (evaluate throws on one that doesn't).
const isSequential = (sim, vals) => simKind(sim) === 'logic' && Boolean(resolve(sim.circuit, vals).sequential);
function sequentialReach(sim, vals, check) {
  const controls = simControls(sim, vals);
  const start = startCtrl(controls);
  const queue = [[start, simState(sim, start, vals)]];
  const seen = new Set();
  while (queue.length) {
    const [ctrl, state] = queue.shift();
    const key = JSON.stringify([ctrl, state]);
    if (seen.has(key)) continue;
    seen.add(key);
    if (check(state, ctrl)) return true;
    for (const c of controls) {
      const next = { ...ctrl, [c.id]: !ctrl[c.id] };
      queue.push([next, simState(sim, next, vals, state)]);
    }
  }
  return false;
}

function goalReachable(step, controls, vals) {
  if (isSequential(step.sim, vals)) return sequentialReach(step.sim, vals, (s, c) => step.goal.check(s, c, vals));
  // A grid too big to search (over 5000 settings, like four 16-step sliders) names a setting
  // that meets the goal: goal.reach(vals) must sit on every control's grid and pass the check.
  if (step.goal.reach) {
    const ctrl = { ...startCtrl(controls), ...step.goal.reach(vals) };
    for (const c of controls) assert.ok(controlGrid(c).includes(ctrl[c.id]), `goal.reach puts ${c.id} at ${ctrl[c.id]}, off its grid`);
    return step.goal.check(simState(step.sim, ctrl, vals), ctrl, vals);
  }
  for (const ctrl of controlSettings(controls)) {
    if (step.goal.check(simState(step.sim, ctrl, vals), ctrl, vals)) return true;
  }
  return false;
}

// The three settings every sim must handle: all controls at their low end, at the start, at the high end.
const LOW = (c) => (c.type === 'toggle' ? false : c.type === 'step' ? c.value : c.min);
const HIGH = (c) => (c.type === 'toggle' ? true : c.type === 'step' ? c.max : c.max);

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

// Every check one step must pass for one set of generated values.
function checkStep(step, vals) {
  assert.equal(typeof resolve(step.text, vals), 'string');
  if (step.type === 'choice') {
    const opts = resolve(step.options, vals), a = resolve(step.answer, vals);
    assert.ok(Number.isInteger(a) && a >= 0 && a < opts.length);
    assert.equal(new Set(opts).size, opts.length, 'duplicate options');
    assert.equal(typeof resolve(step.why, vals), 'string');
    assert.ok(resolve(step.hint, vals).length > 0);
  }
  if (step.type === 'numeric') {
    const e = resolve(step.answer, vals);
    // the answer the player shows after a miss is accepted when typed back, at the step's own tolerance
    if (e instanceof Complex) {
      assert.ok(Number.isFinite(e.abs()) && e.abs() > 0, 'a complex answer must be finite and non-zero');
      assert.equal(checkComplex(shownAnswer(e, step), e, step.tol).status, 'correct', `shown answer ${shownAnswer(e, step)}`);
    } else {
      assert.ok(Number.isFinite(e) && e !== 0, 'answer must be a finite non-zero number');
      assert.equal(checkNumeric(shownAnswer(e, step), e, { ...step.tol, unit: step.unit ?? '' }).status, 'correct', `shown answer ${shownAnswer(e, step)} for ${e}`);
    }
    assert.ok(resolve(step.solution, vals).length >= 1);
    assert.ok(resolve(step.hint, vals).length > 0);
  }
  if (step.type === 'text') {
    const accept = resolve(step.accept, vals);
    assert.ok(Array.isArray(accept) && accept.length >= 1 && accept.every((a) => typeof a === 'string' && a.trim()), 'accept');
    assert.equal(checkText(accept[0], accept, { caseSensitive: step.caseSensitive }), 'correct');
    assert.ok(resolve(step.hint, vals).length > 0);
  }
  if (step.asks === 'output') assert.ok(resolve(step.listing, vals), 'an output question needs a listing');
  checkPrograms(step, vals);
  if (step.type === 'sim-task') {
    assert.ok(resolve(step.solution, vals).length >= 1);
    assert.ok(resolve(step.hint, vals).length > 0);
  }
  for (const sim of [step.figure, step.sim].filter(Boolean)) {
    assert.ok(['circuit', 'scene', 'logic', 'program'].includes(simKind(sim)), `unknown sim kind ${sim.kind}`);
    if (simKind(sim) === 'logic') assert.deepEqual(validateLogic(resolve(sim.circuit, vals)), [], 'logic circuit');
    // a pad's tap area is 52 × 44 (viewBox units, 84 per column, 52 per row): two that
    // overlap steal each other's taps
    if (simKind(sim) === 'logic') {
      const ins = resolve(sim.circuit, vals).inputs;
      for (const [j, a] of ins.entries()) {
        for (const b of ins.slice(j + 1)) {
          const apart = Math.abs(a.at[0] - b.at[0]) * 84 >= 52 || Math.abs(a.at[1] - b.at[1]) * 52 >= 44;
          assert.ok(apart, `pads ${a.id} and ${b.id} overlap`);
        }
      }
    }
    // a truth table lists outputs by inputs alone, which a circuit with memory doesn't have
    if (isSequential(sim, vals)) assert.equal(sim.table, undefined, 'a sequential circuit has no truth table');
    assert.deepEqual(layoutProblems(sim, vals), [], 'layout names elements its circuit lacks');
    const controls = simControls(sim, vals);
    for (const c of controls.filter((c) => !c.type)) {
      // a phone slider is ~260 px wide: more than 40 steps makes each step too small for a finger
      const steps = Math.round((c.max - c.min) / c.step);
      assert.ok(steps <= 40, `slider ${c.id} has ${steps} steps (max 40)`);
      const k = (c.value - c.min) / c.step;
      assert.ok(c.min <= c.value && c.value <= c.max && Math.abs(k - Math.round(k)) < 1e-6, `slider ${c.id} starts off its grid`);
    }
    for (const pick of [LOW, (c) => c.value, HIGH]) {
      const ctrl = Object.fromEntries(controls.map((c) => [c.id, pick(c)]));
      const state = simState(sim, ctrl, vals); // must not throw at any control extreme
      for (const r of sim.readouts ?? []) assert.ok(Number.isFinite(r.get(state, ctrl)), `readout ${r.label}`);
      if (simKind(sim) === 'scene') assert.deepEqual(validateScene(sim.draw(ctrl, vals, state)), [], 'scene');
      if (simKind(sim) === 'program') assert.deepEqual(validateProgram(state), [], 'program view');
    }
    // and in between: every setting (or a sweep of the first control for huge grids), where
    // an arm angle or a runaway iteration could make a NaN the ends never show
    if (simKind(sim) !== 'program') {
      for (const ctrl of controlSettings(controls)) {
        const at = JSON.stringify(ctrl);
        const state = simState(sim, ctrl, vals);
        // NaN is allowed here: the player shows it as "undefined", which some lessons mean
        // (f(1) of a function with a hole, an input in the undefined band); ±Infinity is not
        for (const r of sim.readouts ?? []) {
          const v = r.get(state, ctrl);
          assert.ok(typeof v === 'number' && (Number.isFinite(v) || Number.isNaN(v)), `readout ${r.label} at ${at} is ${v}`);
        }
        if (simKind(sim) === 'scene') assert.deepEqual(validateScene(sim.draw(ctrl, vals, state)), [], `scene at ${at}`);
      }
    }
    if (simKind(sim) === 'program') checkProgramSim(sim, vals, sim.frames ? [] : [...controlSettings(controls)]);
  }
  if (step.type === 'sim-task' && simKind(step.sim) === 'logic' && step.sim.table) {
    // a truth table with the outputs showing would give the answer away
    const outs = resolve(step.sim.circuit, vals).outputs.map((o) => o.id);
    const hide = step.sim.table.hide ?? [];
    assert.ok(outs.every((id) => hide.includes(id)), 'a logic sim-task table must hide every output');
  }
  if (step.type === 'sim-task' || (step.type === 'sim' && step.goal)) {
    const controls = simControls(step.sim, vals);
    assert.ok(goalReachable(step, controls, vals), 'goal not reachable');
    // and not already met at the start, or there's nothing to do
    const start = startCtrl(controls);
    assert.equal(step.goal.check(simState(step.sim, start, vals), start, vals), false, 'goal met at start');
  }
  if (step.type === 'code') checkCode(step, vals);
}

// A Python code step: the reference solution prints the expected output, the starter code
// doesn't, and the fallback (used where Python can't run) is a sound question of its own.
function checkCode(step, vals) {
  for (const f of ['text', 'starter', 'expect', 'solution', 'hint']) assert.equal(typeof resolve(step[f], vals), 'string', f);
  const fb = step.fallback;
  assert.ok(fb && ['choice', 'text', 'numeric'].includes(fb.type), 'a code step needs a choice, text or numeric fallback');
  assert.equal(fb.gen, undefined, 'the fallback uses the code step\'s values');
  checkStep(fb, vals);
  if (!HAVE_PY) { skipNotice('python3'); return; }
  const files = resolve(step.files, vals);
  const [ref, starter] = runPythonMany([resolve(step.solution, vals), resolve(step.starter, vals)].map((src) => ({ src, files })));
  assert.equal(ref.error, undefined, `the reference solution raises ${ref.error}`);
  assert.ok(outputMatches(ref.out, resolve(step.expect, vals)), `the reference solution prints ${JSON.stringify(ref.out)}`);
  assert.ok(starter.error || !outputMatches(starter.out, resolve(step.expect, vals)), 'the starter code already passes');
}

// The keys each step type may carry: the ones the player and the lesson runner read.
const COMMON = ['type', 'text', 'gen'];
const STEP_KEYS = {
  explain: [...COMMON, 'figure', 'listing'],
  sim: [...COMMON, 'sim', 'goal'],
  'sim-task': [...COMMON, 'sim', 'goal', 'hint', 'solution'],
  choice: [...COMMON, 'figure', 'listing', 'asks', 'options', 'answer', 'hint', 'why'],
  numeric: [...COMMON, 'figure', 'listing', 'asks', 'unit', 'answer', 'tol', 'hint', 'solution'],
  text: [...COMMON, 'figure', 'listing', 'accept', 'caseSensitive', 'expect', 'hint', 'why'],
  code: [...COMMON, 'starter', 'files', 'expect', 'solution', 'hint', 'fallback'],
};

const units = subjects.flatMap((s) => s.units);
for (const unit of units) for (const lesson of unit.lessons) {
  test(`${lesson.id} cites the textbook sections it is based on`, () => {
    assert.ok(Array.isArray(lesson.sources) && lesson.sources.length >= 1, 'needs at least one source');
    for (const s of lesson.sources) {
      assert.ok(typeof s.title === 'string' && s.title.trim().length > 0, 'source title');
      assert.ok(typeof s.where === 'string' && s.where.trim().length > 0, `${s.title}: which section`);
      assert.match(s.url, /^https:\/\/[^\s"<>]+$/, `${s.title}: url`);
    }
  });

  test(`${lesson.id} structure`, () => {
    assert.ok(lesson.steps.length >= 5 && lesson.steps.length <= 9, `${lesson.steps.length} steps`);
    assert.ok(lesson.steps.some((s) => s.type === 'sim' || s.type === 'sim-task'), 'needs an interactive step');
    assert.ok(lesson.steps.every((s) => STEP_TYPES.has(s.type)));
    // the player ignores a key it doesn't read, so a misspelt one (tolerance for tol) fails silently
    lesson.steps.forEach((s, k) => {
      const extra = Object.keys(s).filter((key) => !STEP_KEYS[s.type].includes(key));
      assert.deepEqual(extra, [], `step ${k + 1} (${s.type}) has keys nothing reads`);
    });
  });

  lesson.steps.forEach((step, k) => test(`${lesson.id} step ${k + 1} (${step.type})`, () => {
    for (let seed = 1; seed <= 25; seed++) checkStep(step, step.gen ? step.gen(makeRng(seed)) : {});
  }));
}

// Lessons whose programs read a data file: one of their sims must show the file.
const FILE_LESSONS = ['py-u4-l3'];
test('lessons that read data files show them', () => {
  for (const id of FILE_LESSONS) {
    const lesson = findLesson(id)?.lesson;
    assert.ok(lesson, `${id} is missing`);
    const shows = (s) => s.sim && simKind(s.sim) === 'program' && simState(s.sim, startCtrl(simControls(s.sim, {})), {}).files;
    assert.ok(lesson.steps.some(shows), `${id} shows no data file`);
  }
});

// Lessons that trace a std::vector: some frame must show one as its elements, {…}.
const VECTOR_LESSONS = ['cpp-u4-l2'];
test('lessons that trace a vector show its elements', () => {
  for (const id of VECTOR_LESSONS) {
    const lesson = findLesson(id)?.lesson;
    assert.ok(lesson, `${id} is missing`);
    const frames = lesson.steps.flatMap((s) => s.sim?.frames ?? []);
    assert.ok(frames.some((f) => Object.values(f.vars ?? {}).some((v) => /^\{[^{}]*\}$/.test(v))), `${id} traces no vector`);
  }
});

test('findLesson and findUnit stay inside one subject', () => {
  const f = findLesson('ca-u1-l1');
  assert.equal(f.subject.id, 'ca');
  assert.equal(f.unit.id, 'ca-u1');
  assert.equal(f.next.id, 'ca-u1-l2');
  assert.equal(findLesson('ca-u1-l3').next.id, 'ca-u2-l1'); // the next unit of the same subject
  assert.equal(findLesson('ca-u2-l3').next.id, 'ca-u3-l1');
  assert.equal(findLesson('ca-u3-l3').next.id, 'ca-u4-l1');
  assert.equal(findLesson('ca-u4-l3').next.id, 'ca-u5-l1');
  assert.equal(findLesson('ca-u5-l3').next.id, 'ca-u6-l1');
  assert.equal(findLesson('ca-u6-l3').next.id, 'ca-u7-l1');
  assert.equal(findLesson('ca-u7-l3').next.id, 'ca-u8-l1');
  assert.equal(findLesson('ca-u8-l3').next.id, 'ca-u9-l1');
  assert.equal(findLesson('ca-u9-l3').next, null); // the last playable lesson
  assert.equal(findLesson('cpp-u5-l3').next.id, 'cpp-u6-l1');
  assert.equal(findLesson('cpp-u6-l3').next, null); // C++'s last lesson
  assert.equal(findLesson('u1-l1'), null); // old ids are upgraded by the router, not here
  assert.equal(findLesson('nope'), null);
  for (const s of subjects) for (const u of s.units) for (const l of u.lessons) {
    const n = findLesson(l.id).next;
    assert.ok(n === null || findLesson(n.id).subject.id === s.id, `${l.id} next leaves ${s.id}`);
  }
  assert.equal(findUnit('ca-u1').subject.id, 'ca');
  assert.equal(findUnit('py-u2').unit.title, 'Lists & loops');
  assert.equal(findUnit('zz-u1'), null);
});

test('calc2-u1-l3 series task: one step of r off the answer is visibly off the target', () => {
  const step = findLesson('calc2-u1-l3').lesson.steps[3];
  assert.equal(step.type, 'sim-task');
  assert.match(resolve(step.text, { T: 2 }), /dashed/, 'the text says what the dashed line is');
  for (const T of [2, 5, 1.25, 2.5]) {
    const [y0, y1] = step.sim.draw({ r: 0 }, { T }, {}).y;
    const rStar = 1 - 1 / T;
    for (const r of [rStar - 0.1, rStar + 0.1]) {
      const gap = Math.abs(1 / (1 - r) - T);
      // 3 % of the plot height is about 6 px on a phone
      assert.ok(gap / (y1 - y0) >= 0.03, `target ${T}, r = ${r.toFixed(1)}: sum is ${(100 * gap / (y1 - y0)).toFixed(1)} % of the height from the target`);
    }
  }
});
