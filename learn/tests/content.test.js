// Checks every lesson in every unit: structure, answers that the checker accepts,
// circuits that solve at every slider extreme, and goals that can actually be reached.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { units, findLesson } from '../lessons/index.js';
import { resolve } from '../js/lesson-run.js';
import { solveDC } from '../js/solver.js';
import { checkNumeric, formatSI } from '../js/answer.js';
import { makeRng } from '../js/random.js';

const STEP_TYPES = new Set(['explain', 'sim', 'choice', 'numeric', 'sim-task']);

// Sweep the first control across its slider grid (others at their start value).
function goalReachable(step, controls, vals) {
  const [first, ...rest] = controls;
  const base = Object.fromEntries(rest.map((c) => [c.id, c.value]));
  const n = Math.round((first.max - first.min) / first.step);
  for (let k = 0; k <= n; k++) {
    const ctrl = { ...base, [first.id]: Number((first.min + k * first.step).toFixed(10)) };
    if (step.goal.check(solveDC(step.sim.build(ctrl, vals)), ctrl, vals)) return true;
  }
  return false;
}

test('nine units in course order', () => {
  assert.deepEqual(units.map((u) => u.id), ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9']);
  assert.equal(units[0].title, 'Basics');
  assert.equal(units[8].title, 'AC power');
});

test('lesson ids are unique', () => {
  const ids = units.flatMap((u) => u.lessons.map((l) => l.id));
  assert.equal(new Set(ids).size, ids.length);
});

for (const unit of units) for (const lesson of unit.lessons) {
  test(`${lesson.id} structure`, () => {
    assert.ok(lesson.steps.length >= 5 && lesson.steps.length <= 9, `${lesson.steps.length} steps`);
    assert.ok(lesson.steps.some((s) => s.type === 'sim' || s.type === 'sim-task'), 'needs a live circuit');
    assert.ok(lesson.steps.every((s) => STEP_TYPES.has(s.type)));
  });

  lesson.steps.forEach((step, k) => test(`${lesson.id} step ${k + 1} (${step.type})`, () => {
    for (let seed = 1; seed <= 25; seed++) {
      const vals = step.gen ? step.gen(makeRng(seed)) : {};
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
        assert.ok(Number.isFinite(e) && e !== 0, 'answer must be a finite non-zero number');
        assert.equal(checkNumeric(formatSI(e, step.unit), e).status, 'correct');
        assert.ok(resolve(step.solution, vals).length >= 1);
        assert.ok(resolve(step.hint, vals).length > 0);
      }
      if (step.type === 'sim-task') {
        assert.ok(resolve(step.solution, vals).length >= 1);
        assert.ok(resolve(step.hint, vals).length > 0);
      }
      const sim = step.sim ?? step.figure;
      if (sim) {
        const controls = resolve(sim.controls, vals) ?? [];
        for (const c of controls) {
          // a phone slider is ~260 px wide: more than 40 steps makes each step too small for a finger
          const steps = Math.round((c.max - c.min) / c.step);
          assert.ok(steps <= 40, `slider ${c.id} has ${steps} steps (max 40)`);
        }
        for (const which of ['min', 'value', 'max']) {
          const ctrl = Object.fromEntries(controls.map((c) => [c.id, c[which]]));
          const sol = solveDC(sim.build(ctrl, vals)); // must not throw at any slider extreme
          for (const r of sim.readouts ?? []) assert.ok(Number.isFinite(r.get(sol, ctrl)), `readout ${r.label}`);
        }
      }
      if (step.type === 'sim-task' || (step.type === 'sim' && step.goal)) {
        const controls = resolve(step.sim.controls, vals);
        assert.ok(goalReachable(step, controls, vals), 'goal not reachable');
        // and not already met at the start, or there's nothing to do
        const start = Object.fromEntries(controls.map((c) => [c.id, c.value]));
        assert.equal(step.goal.check(solveDC(step.sim.build(start, vals)), start, vals), false, 'goal met at start');
      }
    }
  }));
}

test('findLesson walks across lessons', () => {
  assert.equal(findLesson('u1-l1').next.id, 'u1-l2');
  assert.equal(findLesson('u1-l2').unit.id, 'u1');
  assert.equal(findLesson('u1-l3').next, null); // units 2–9 are empty for now
  assert.equal(findLesson('nope'), null);
});
