// Calculus I, unit 3: the load-power curve and its derivative, the capacitor's rate, and the
// tangent-line estimate of a diode's exponential current.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import unit3, { loadPower, dPdR, tangentLine, diodeError, SIM_RS } from '../subjects/calc1/unit3.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

test('a 12 V source with 20 Ω inside gives a matched load 1.8 W, and the slope there is 0', () => {
  assert.ok(near(loadPower(20, 12, 20), 1.8));
  assert.ok(near(dPdR(20, 12, 20), 0));
  assert.equal(loadPower(0, 12, 20), 0);
});

test('dPdR is the derivative of loadPower', () => {
  for (const [RL, V, Rs] of [[5, 12, 20], [37.5, 9, 15], [80, 24, 50]]) {
    const h = 1e-4, slope = (loadPower(RL + h, V, Rs) - loadPower(RL - h, V, Rs)) / (2 * h);
    assert.ok(near(dPdR(RL, V, Rs), slope, 1e-7), `at ${RL} Ω`);
  }
});

test('for every source the l1 sim offers, the slope changes sign at R_L = R_s', () => {
  for (const Rs of [20, ...SIM_RS]) {
    assert.ok(dPdR(Rs - 2.5, 12, Rs) > 0, `just below ${Rs} Ω`);
    assert.ok(dPdR(Rs + 2.5, 12, Rs) < 0, `just above ${Rs} Ω`);
    assert.ok(Number.isFinite(loadPower(0, 12, Rs)) && Number.isFinite(dPdR(0, 12, Rs)));
  }
});

test('the tangent to eˣ at 0 is 1 + x', () => {
  assert.ok(near(tangentLine(Math.exp, Math.exp, 0)(0.1), 1.1));
  assert.ok(near(tangentLine(Math.sqrt, (x) => 0.5 / Math.sqrt(x), 16)(18), 4.25));
});

test('the tangent to a diode current is within 1 % up to 3 mV and not at 4 mV', () => {
  assert.equal(diodeError(0), 0);
  assert.ok(diodeError(0.003) < 0.01);
  assert.ok(diodeError(0.004) > 0.01);
  assert.ok(diodeError(-0.003) < 0.01 && diodeError(-0.004) > 0.01);
});

test('the unit has three lessons', () => {
  assert.deepEqual(unit3.lessons.map((l) => l.id), ['calc1-u3-l1', 'calc1-u3-l2', 'calc1-u3-l3']);
});
