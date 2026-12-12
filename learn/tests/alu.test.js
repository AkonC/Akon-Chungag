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

test('the arch unit 2 wording reads right: "a 16-bit", "an 8-bit", and "−8 and 2"', async () => {
  const unit = (await import('../subjects/arch/unit2.js')).default;
  const steps = unit.lessons[0].steps;
  const smallest = steps.find((s) => s.type === 'numeric' && String(s.text({ n: 4 })).includes('smallest'));
  assert.match(smallest.text({ n: 16 }), / a 16-bit/);
  assert.match(smallest.text({ n: 4 }), / a 4-bit/);
  assert.match(smallest.text({ n: 8 }), / an 8-bit/);
  const read = steps.find((s) => s.type === 'numeric' && String(s.text({ u: 10, s: -6 })).includes('stand for'));
  assert.equal(read.solution({ u: 10, s: -6 })[0], 'The 1 bits are worth −8 and 2.');
  assert.equal(read.solution({ u: 14, s: -2 })[0], 'The 1 bits are worth −8, 4 and 2.');
});
