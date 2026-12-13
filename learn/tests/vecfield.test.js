import test from 'node:test';
import assert from 'node:assert/strict';
import { FIELDS, work, div, curl, linear } from '../subjects/calc3/unit4.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b} (±${tol})`);
const A = [-2, 1], B = [2, 2];
const gradXY = ([x, y]) => [y, x]; // ∇(xy)
const swirl = ([x, y]) => [-y, x];

test('four named fields', () => {
  assert.equal(FIELDS.length, 4);
  const [P, Q] = FIELDS[2].F([2, 0]); // the swirl field at (2, 0) points straight up
  assert.deepEqual([P + 0, Q], [0, 2]);
});

test('div and curl of a linear field are a + d and c − b', () => {
  const p = { a: 1.5, b: -0.5, c: 2, d: -1 };
  for (const pt of [[0, 0], [1.3, -2], [-2.5, 0.7]]) {
    close(div(linear(p), pt), 0.5, 1e-6);
    close(curl(linear(p), pt), 2.5, 1e-6);
  }
});

test('work in a gradient field is the same along every path', () => {
  for (const W of [[0, 0], [3, -3], [-1, 2.5]]) close(work(gradXY, [A, W, B]), 6, 1e-6);
});

test('the swirl field circulates 2πR² around a circle', () => {
  const R = 2, pts = Array.from({ length: 65 }, (_, k) => [R * Math.cos((2 * Math.PI * k) / 64), R * Math.sin((2 * Math.PI * k) / 64)]);
  assert.ok(Math.abs(work(swirl, pts) - 8 * Math.PI) / (8 * Math.PI) < 0.01);
});

test('the curl of a gradient is 0', () => {
  const g = ([x, y]) => [2 * x * y, x * x]; // ∇(x²y)
  for (const pt of [[1, 2], [-1.5, 0.5]]) close(curl(g, pt), 0, 1e-5);
});

test('a waypoint on A or B gives the straight-path work', () => {
  const straight = work(swirl, [A, B]);
  assert.ok(Number.isFinite(straight));
  close(work(swirl, [A, A, B]), straight, 1e-9);
  close(work(swirl, [A, B, B]), straight, 1e-9);
  close(straight, -6, 1e-9);
});
