import test from 'node:test';
import assert from 'node:assert/strict';
import { minimalSOP } from '../subjects/logic/unit2.js';

// A map from the cells that hold 1 (cell k = 4A + 2B + C).
const map = (...cells) => Array.from({ length: 8 }, (_, k) => cells.includes(k));

test('an all-0 map is "0" and an all-1 map is "1"', () => {
  assert.equal(minimalSOP(map()).text, '0');
  assert.equal(minimalSOP(map(0, 1, 2, 3, 4, 5, 6, 7)).text, '1');
});

test('a block of four simplifies to one letter', () => {
  assert.equal(minimalSOP(map(2, 3, 6, 7)).text, 'B');
  assert.equal(minimalSOP(map(0, 1, 2, 3)).text, 'A′');
});

test('the majority function needs all three pairs', () => {
  assert.equal(minimalSOP(map(3, 5, 6, 7)).text, 'AB + AC + BC');
});

test('a checkerboard of A and C cannot be grouped', () => {
  assert.equal(minimalSOP(map(1, 3, 4, 6)).text, 'A′C + AC′');
});

test('a group can wrap from the left edge to the right', () => {
  const r = minimalSOP(map(0, 2, 4, 6));
  assert.equal(r.text, 'C′');
  assert.deepEqual(r.groups, ['--0']);
});
