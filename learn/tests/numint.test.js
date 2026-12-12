import test from 'node:test';
import assert from 'node:assert/strict';
import unit2, { trapezoid, midpoint, simpson, partsAreas, NUMINT_TASKS, GOAL_ERR, ruleError } from '../subjects/calc2/unit2.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);
const q = (x) => x * x + 1;

test('trapezoid, midpoint and Simpson on x² + 1 over [0, 2]', () => {
  close(trapezoid(q, 0, 2, 2), 5);
  close(midpoint(q, 0, 2, 2), 4.5);
  close(simpson(5, 4.5), 14 / 3); // exact, since Simpson's rule is exact for quadratics
});

test('the parts picture tiles: the two areas add up to the rectangle uv', () => {
  for (const b of [0.2, 1, 2]) {
    const { under, left, rect } = partsAreas(b);
    close(under + left, rect);
  }
});

test('every error bar sits at least 10% away from every error value, n = 1 to 12', () => {
  for (const bar of [GOAL_ERR, ...NUMINT_TASKS.map((t) => t.err)]) {
    for (const mid of [false, true]) {
      for (let n = 1; n <= 12; n++) {
        const e = ruleError(mid, n);
        assert.ok(Math.abs(e - bar) >= 0.1 * bar, `bar ${bar}, ${mid ? 'M' : 'T'}${n} error ${e}`);
      }
    }
  }
});

test('each "fewest subintervals" task is met at exactly one n, with its own rule', () => {
  const step = unit2.lessons[2].steps.find((s) => s.type === 'sim-task');
  for (const v of NUMINT_TASKS) {
    const hits = [];
    for (const mid of [false, true]) {
      for (let n = 1; n <= 12; n++) if (step.goal.check({}, { mid, n }, v)) hits.push([mid, n]);
    }
    assert.equal(hits.length, 1, JSON.stringify(v));
    assert.equal(hits[0][0], v.mid);
  }
});
