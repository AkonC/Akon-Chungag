import { test } from 'node:test';
import assert from 'node:assert/strict';
import { junction, sinkNeeded, maxPower, conduction, SINKS } from '../subjects/power/unit5.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

test('temperatures add up the ladder', () => {
  const t = junction(20, 25, [1.2, 0.4, 3]);
  assert.ok(near(t.Ts, 85));
  assert.ok(near(t.Tc, 93));
  assert.ok(near(t.Tj, 117));
});

test('sinkNeeded is the largest θsa that still works', () => {
  const need = sinkNeeded(12, 150, 50, 1.0, 0.5);
  assert.ok(near(need, 6.83, 0.01));
  assert.ok(SINKS[1].theta <= need, 'the 6.5 °C/W sink fits');
  assert.ok(SINKS[0].theta > need, 'the 9 °C/W sink does not');
  assert.deepEqual(SINKS.map((s) => s.theta), [9, 6.5, 4.2, 2.6, 1.2]);
});

test('maxPower and the 15 A answer', () => {
  assert.ok(near(maxPower(150, 60, 8), 11.25));
  assert.ok(near(conduction(15, 0.05), 11.25));
  assert.ok(conduction(15.5, 0.05) > 11.25);
});

test('impossible or empty budgets: no power keeps the ambient, too much power needs a negative θ', () => {
  const t = junction(0, 40, [1.2, 0.4, 3]);
  assert.equal(t.Tj, 40);
  assert.equal(t.Tc, 40);
  assert.equal(t.Ts, 40);
  assert.ok(sinkNeeded(40, 125, 70, 1, 0.5) < 0);
});
