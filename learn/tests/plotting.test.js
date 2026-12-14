import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toPx, binOf, histogram, movingAverage, pyFloat } from '../subjects/py/unit5.js';

test('toPx maps the axis ends to the chart ends', () => {
  assert.equal(toPx(1, 1, 3.5, 200), 0);
  assert.equal(toPx(3.5, 1, 3.5, 200), 200);
  assert.equal(toPx(1.5, 1, 3.5, 200), 40);
});

test('binOf truncates, and a reading on the top edge lands one past the last bin', () => {
  assert.equal(binOf(2.1, 2, 1), 0);
  assert.equal(binOf(3.7, 2, 1), 1);
  assert.equal(binOf(6, 2, 1), 4, 'with 4 bins over [2, 6), 6.0 gives bin 4: an IndexError in Python');
});

test('histogram counts every reading once', () => {
  const xs = [2.1, 3.7, 2.8, 4.4, 3.2];
  const h = histogram(xs, 2, 1, 4);
  assert.deepEqual(h, [2, 2, 1, 0]);
  assert.equal(h.reduce((a, b) => a + b, 0), xs.length);
});

test('movingAverage averages each full window; k = 1 gives the samples; a window longer than the data gives nothing', () => {
  assert.deepEqual(movingAverage([4, 8, 6, 10, 2], 3), [6, 8, 6]);
  assert.deepEqual(movingAverage([4, 8, 6], 1), [4, 8, 6]);
  assert.deepEqual(movingAverage([4, 8, 6, 10, 2], 6), []);
});

test('pyFloat prints a float the way Python does', () => {
  assert.equal(pyFloat(6), '6.0');
  assert.equal(pyFloat(6.5), '6.5');
  assert.equal(pyFloat(1 / 3), '0.3333333333333333');
});
