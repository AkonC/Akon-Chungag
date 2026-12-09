import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Complex } from '../js/complex.js';

test('arithmetic', () => {
  const a = new Complex(3, 4), b = new Complex(1, -2);
  assert.deepEqual([a.add(b).re, a.add(b).im], [4, 2]);
  assert.deepEqual([a.sub(b).re, a.sub(b).im], [2, 6]);
  assert.deepEqual([a.mul(b).re, a.mul(b).im], [11, -2]);
  const q = a.div(b);
  assert.ok(Math.abs(q.re + 1) < 1e-12 && Math.abs(q.im - 2) < 1e-12);
  assert.equal(a.abs(), 5);
  assert.deepEqual([a.neg().re, a.neg().im], [-3, -4]);
  assert.ok(Math.abs(new Complex(0, 1).argDeg() - 90) < 1e-12);
  assert.equal(a.add(2).re, 5); // numbers accepted
  assert.equal(a.mul(2).im, 8);
});

test('immutable and from()', () => {
  const a = new Complex(1, 1);
  a.add(new Complex(5, 5));
  assert.deepEqual([a.re, a.im], [1, 1]);
  assert.ok(Complex.from(3) instanceof Complex);
  assert.equal(Complex.from(a), a);
  assert.ok(Object.isFrozen(a));
});

test('fromPolar', () => {
  const z = Complex.fromPolar(10, 30);
  assert.ok(Math.abs(z.re - 8.660254) < 1e-6 && Math.abs(z.im - 5) < 1e-9);
});
