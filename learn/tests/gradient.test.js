import test from 'node:test';
import assert from 'node:assert/strict';
import unit2, { f, grad, dirDeriv, linear } from '../subjects/calc3/unit2.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);

test('the gradient of x² + 2y² at (2, 1) is (4, 4)', () => {
  assert.deepEqual(grad(2, 1), [4, 4]);
});

test('the directional derivative is exactly 0 across the gradient, not 4e-16', () => {
  assert.equal(dirDeriv(2, 1, 135), 0);
  assert.equal(dirDeriv(2, 1, 315), 0);
  close(dirDeriv(2, 1, 45), 4 * Math.SQRT2);
});

test('the tangent plane at (2, 1) misses f by Δx² + 2Δy²', () => {
  close(f(2.1, 1.1) - linear(0.1, 0.1), 0.03);
});

test('the directional-derivative sim is met at 135° and 315° only', () => {
  const step = unit2.lessons[0].steps.find((s) => s.type === 'sim');
  const hits = [];
  for (let deg = 0; deg <= 345; deg += 15) if (step.goal.check({}, { deg })) hits.push(deg);
  assert.deepEqual(hits, [135, 315]);
});
