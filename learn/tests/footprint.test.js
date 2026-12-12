import test from 'node:test';
import assert from 'node:assert/strict';
import { rowLength } from '../subjects/pcb/unit2.js';

test('rowLength is the distance from the first pad centre to the last', () => {
  assert.ok(Math.abs(rowLength(8, 2.54) - 17.78) < 1e-9);
  assert.equal(rowLength(2, 5), 5);
});
