// Calculus II, unit 3: integrals as totals, averages and RMS values of ECE waveforms.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import unit3, { integrate, average, rms, sine, halfWave, fullWave, pulse, triangle, ramp, chargeUpTo, WAVES, AVG_STEP } from '../subjects/calc2/unit3.js';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

test('the midpoint rule integrates a line exactly', () => {
  assert.ok(near(integrate((x) => x, 0, 2), 2, 1e-12));
});

test('a sine averages to 0 over a period; rectified, to 2/π and 1/π', () => {
  assert.ok(near(average(sine, 0, 1), 0));
  assert.ok(near(average(fullWave, 0, 1), 2 / Math.PI));
  assert.ok(near(average(halfWave, 0, 1), 1 / Math.PI));
  assert.ok(near(average(ramp, 0, 1), 0.5));
});

test('RMS by sampling: a sine is V_p/√2, a triangle V_p/√3 and a pulse train V_p·√D', () => {
  assert.ok(near(rms(sine, 0, 1), 1 / Math.SQRT2));
  assert.ok(near(rms(triangle, 0, 1), 1 / Math.sqrt(3)));
  for (const D of [0.25, 0.4, 0.64]) assert.ok(near(rms(pulse(D), 0, 1), Math.sqrt(D)), `D = ${D}`);
});

test('for each average-value waveform, exactly one slider height balances the areas, and it is the nearest to the average', () => {
  for (const [key, w] of Object.entries(WAVES)) {
    const avg = 10 * average(w.f, 0, 1);
    const ok = [];
    for (let k = 0; k <= 40; k++) if (Math.abs(k * AVG_STEP - avg) <= AVG_STEP / 2 + 1e-9) ok.push(k * AVG_STEP);
    assert.equal(ok.length, 1, `${key}: ${ok}`);
    // the rectangle of that height over the 10 ms period has the curve's area, to half a step
    assert.ok(Math.abs(10 * ok[0] - 10 * integrate((t) => 10 * w.f(t / 10), 0, 10) / 10) <= 10 * AVG_STEP / 2 + 1e-9);
  }
});

test('the charge sim: 12 µC flows in by 5 ms, back to 6 µC by 8 ms', () => {
  assert.equal(chargeUpTo(0), 0);
  assert.ok(near(chargeUpTo(2), 3));
  assert.ok(near(chargeUpTo(5), 12));
  assert.ok(near(chargeUpTo(5.5), 12.75));
  assert.ok(near(chargeUpTo(8), 6));
  assert.ok(near(chargeUpTo(3.3), integrate(() => 0, 0, 1) + 3 + 3 * 1.3));
});

test('the unit has three lessons', () => {
  assert.deepEqual(unit3.lessons.map((l) => l.id), ['calc2-u3-l1', 'calc2-u3-l2', 'calc2-u3-l3']);
});
