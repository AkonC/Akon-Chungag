import test from 'node:test';
import assert from 'node:assert/strict';
import { toSigned, alu } from '../subjects/arch/unit2.js';

const ADD = 2, SUB = 3;

test('toSigned reads the top bit as negative', () => {
  assert.equal(toSigned(13, 4), -3);
  assert.equal(toSigned(7, 4), 7);
});

test('ADD 7 + 1 overflows to −8', () => {
  assert.deepEqual(alu(ADD, 7, 1), { r: 8, n: 1, z: 0, c: 0, v: 1 });
});

test('ADD 15 + 1 wraps to 0 with a carry out', () => {
  assert.deepEqual(alu(ADD, 15, 1), { r: 0, n: 0, z: 1, c: 1, v: 0 });
});

test('SUB 2 − 3 gives −1, negative and without overflow', () => {
  const out = alu(SUB, 2, 3);
  assert.equal(out.r, 15);
  assert.equal(toSigned(out.r, 4), -1);
  assert.equal(out.n, 1);
  assert.equal(out.v, 0);
});

test('SUB of equal numbers sets Z', () => {
  assert.equal(alu(SUB, 5, 5).z, 1);
});

test('AND works bit by bit and never carries', () => {
  assert.deepEqual(alu(0, 12, 10), { r: 8, n: 1, z: 0, c: 0, v: 0 });
});
