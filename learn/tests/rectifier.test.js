import { test } from 'node:test';
import assert from 'node:assert/strict';
import unit3, { halfAvg, rectOut, ripple, filtered } from '../subjects/power/unit3.js';

test('halfAvg matches a numerical average of the half-wave output', () => {
  const N = 20000;
  let sum = 0;
  for (let k = 0; k < N; k++) sum += rectOut((2 * Math.PI * (k + 0.5)) / N, 12, false);
  assert.ok(Math.abs(halfAvg(12) - sum / N) < 1e-4, `${halfAvg(12)} vs ${sum / N}`);
});

test('the rectified output is never negative', () => {
  for (const bridge of [false, true]) {
    for (let k = 0; k <= 360; k++) assert.ok(rectOut((k * Math.PI) / 180, 2, bridge) >= 0);
  }
});

test('the bridge loses two drops at both peaks', () => {
  assert.ok(Math.abs(rectOut(Math.PI / 2, 17, true) - 15.6) < 1e-9);
  assert.ok(Math.abs(rectOut((3 * Math.PI) / 2, 17, true) - 15.6) < 1e-9);
  assert.equal(rectOut((3 * Math.PI) / 2, 17, false), 0);
});

test('2000 µF with 0.24 A at 120 Hz gives 1 V of ripple', () => {
  assert.ok(Math.abs(ripple(0.002) - 1) < 1e-12);
});

test('the smallest filter capacitor keeps the output above 0 and readouts finite', () => {
  const { pts } = filtered(200e-6);
  assert.ok(pts.length > 100);
  for (const [, v] of pts) assert.ok(v >= 0 && v <= 15.6 + 1e-9);
  const sim = unit3.lessons[2].steps.find((s) => s.type === 'sim').sim;
  const c = Object.fromEntries(sim.controls.map((k) => [k.id, k.value]));
  const s = sim.compute(c);
  for (const r of sim.readouts) assert.ok(Number.isFinite(r.get(s, c)), r.label);
});
