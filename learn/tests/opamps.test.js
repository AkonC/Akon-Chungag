import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solveDC } from '../js/solver.js';
import { nonInv, follower, summer, diffAmp } from '../subjects/ca/unit5.js';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

test('non-inverting gain is 1 + Rf/Ri', () => {
  const s = solveDC(nonInv({ vin: 0.5, rf: 10000 }));
  assert.ok(near(s.v.out, 3), `got ${s.v.out}`);
  assert.equal(s.mode.U1, 'linear');
});

test('the follower restores the divider', () => {
  // 10 kΩ over (10 kΩ ∥ 1 kΩ) from 5 V
  assert.ok(near(solveDC(follower({ rl: 1000, buffered: false })).v.load, 0.41667, 1e-4));
  assert.ok(near(solveDC(follower({ rl: 1000, buffered: true })).v.load, 2.5));
});

test('the summer adds', () => {
  assert.ok(near(solveDC(summer({ v1: 1, v2: 2, r1: 10000, r2: 10000, rf: 10000 })).v.out, -3));
  assert.ok(near(solveDC(summer({ v1: 5, v2: 5, r1: 10000, r2: 20000, rf: 4000 })).v.out, -3));
  assert.ok(near(solveDC(summer({ v1: 5, v2: 0, r1: 10000, r2: 20000, rf: 4000 })).v.out, -2));
});

test('the difference amp subtracts and rejects the common part', () => {
  assert.ok(near(solveDC(diffAmp({ v1: 3, v2: 3, r2: 10000 })).v.out, 0));
  assert.ok(near(solveDC(diffAmp({ v1: 1, v2: 3, r2: 10000 })).v.out, 2));
  assert.ok(near(solveDC(diffAmp({ v1: 1.2, v2: 1.5, r2: 150000 })).v.out, 4.5));
});

test('a clipped amp is not linear and its output sits on the rail', () => {
  const s = solveDC(nonInv({ vin: 2, rf: 20000 }));
  assert.notEqual(s.mode.U1, 'linear');
  assert.ok(near(s.v.out, 12));
  assert.ok(Number.isFinite(s.v.n));
});
