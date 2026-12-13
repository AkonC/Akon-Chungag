import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db, cutoff, highPass, closedBW, noiseGain, DB_MIN, onChart } from '../subjects/analog/unit5.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

test('decibels of a voltage gain', () => {
  assert.ok(near(db(10), 20));
  assert.ok(near(db(100), 40));
  assert.ok(near(db(0.1), -20));
});

test('the coupling capacitor sets the cut-off', () => {
  assert.ok(near(cutoff(10000, 0.8e-6), 19.894, 0.01));
});

test('the high-pass is 3 dB down at f_c and about 20 dB down a decade below', () => {
  assert.ok(near(db(highPass(500, 500)), -3.0103, 1e-4));
  assert.ok(near(db(highPass(50, 500)), -20, 0.05));
  assert.ok(near(highPass(5e6, 500), 1, 1e-6));
});

test('gain-bandwidth: f2 = GBW / noise gain', () => {
  assert.equal(closedBW(5e6, 20), 250000);
  assert.equal(noiseGain(0, 1000), 1); // a follower keeps the whole GBW
  assert.equal(closedBW(3e6, noiseGain(0, 1000)), 3e6);
  assert.equal(noiseGain(10000, 10000), 2); // an inverting gain of −1 still has noise gain 2
});

test('gains far below the chart clamp to its floor', () => {
  assert.equal(onChart(db(highPass(1, 1000))), DB_MIN);
  assert.equal(onChart(-3), -3);
  assert.ok(Number.isFinite(onChart(db(highPass(0, 1000)))));
});
