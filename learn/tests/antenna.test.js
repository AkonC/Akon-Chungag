import test from 'node:test';
import assert from 'node:assert/strict';
import { dipoleLength, whipLength, cosnDirectivity, toDbi } from '../subjects/rf/unit2.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);

test('a half-wave dipole is c/(2f) and a quarter-wave whip c/(4f)', () => {
  close(dipoleLength(150e6), 1);
  close(whipLength(300e6), 0.25);
});

test('the cos^n model has directivity 2(n + 1), so n = 0 is a hemisphere at 3.01 dBi', () => {
  assert.equal(cosnDirectivity(0), 2);
  assert.equal(cosnDirectivity(4), 10);
  close(toDbi(cosnDirectivity(0)), 3.0103, 1e-4);
});

test('toDbi is 10·log10 and is finite for every model gain', () => {
  close(toDbi(10), 10);
  for (let n = 0; n <= 24; n++) assert.ok(Number.isFinite(toDbi(cosnDirectivity(n))));
});
