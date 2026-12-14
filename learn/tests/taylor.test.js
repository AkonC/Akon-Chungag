import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cosT, sinT, geoSum, geoF, lagrange, leastDegree } from '../subjects/calc2/unit5.js';

test('cos Taylor polynomials close in on cos 3, and the least degree for 0.01 is even', () => {
  assert.ok(Math.abs(cosT(10, 3) - Math.cos(3)) < 0.00106);
  assert.equal(leastDegree(cosT, Math.cos, 3, 0.01), 10);
  assert.equal(leastDegree(cosT, Math.cos, 2, 0.01), 6);
  assert.equal(cosT(11, 3), cosT(10, 3), 'cos has no odd terms');
});

test('sin Taylor polynomial of degree 5', () => {
  assert.ok(Math.abs(sinT(5, 1) - (1 - 1 / 6 + 1 / 120)) < 1e-12);
  assert.equal(sinT(0, 1), 0);
});

test('geometric partial sums and 1/(1 − x)', () => {
  assert.ok(Math.abs(geoSum(7, 0.5) - 2) < 0.01);
  assert.ok(Math.abs(geoSum(6, 0.5) - 2) >= 0.01);
  assert.ok(Number.isNaN(geoF(1)));
  assert.ok(Number.isNaN(geoF(1 + 1e-15)), 'float noise near 1 is still no value');
  assert.equal(geoF(0.5), 2);
});

test('the Lagrange bound for sin and cos (M = 1)', () => {
  assert.ok(lagrange(9, 2) < 0.001 && lagrange(8, 2) >= 0.001);
  assert.ok(Math.abs(lagrange(3, 0.3) - 0.3 ** 4 / 24) < 1e-15);
  for (let n = 1; n <= 12; n++) for (const x of [0.25, 1, 2, 3]) {
    assert.ok(Math.abs(Math.sin(x) - sinT(n, x)) <= lagrange(n, x) + 1e-15, `bound holds at n=${n}, x=${x}`);
  }
});
