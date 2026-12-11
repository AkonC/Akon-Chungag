import { test } from 'node:test';
import assert from 'node:assert/strict';
import { waveShape } from '../subjects/rf/unit1.js';

test('the wave has at least 24 points per cycle, even at 1000 MHz', () => {
  // 1000 MHz is λ = 0.3 m: 10 cycles across the 3 m view
  assert.ok(waveShape(1000).points.length - 1 >= 24 * 10);
  assert.ok(waveShape(100).points.length - 1 >= 24);
});
