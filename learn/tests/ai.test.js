import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIT_POINTS, FIT_GOAL, lineLoss } from '../subjects/ai/unit1.js';

test('the line-fit goal is met only at w = 2, b = 1 on the sliders\' grid', () => {
  const hits = [];
  for (let w = -1; w <= 4; w += 0.25) for (let b = -2; b <= 4; b += 0.25) {
    if (lineLoss(w, b, FIT_POINTS) < FIT_GOAL) hits.push([w, b]);
  }
  assert.deepEqual(hits, [[2, 1]]);
});

test('the line-fit data is y = 2x + 1 with two points moved by 0.5', () => {
  const off = FIT_POINTS.map(([x, y]) => y - (2 * x + 1)).filter((d) => d !== 0);
  assert.deepEqual(off.map(Math.abs), [0.5, 0.5]);
  assert.equal(FIT_POINTS.length, 6);
});
