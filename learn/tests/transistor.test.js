import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solveDC } from '../js/solver.js';
import { ledSwitch, flyback } from '../subjects/el/unit3.js';

const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

test('LED switch: no base drive is cutoff, and nothing flows', () => {
  const s = solveDC(ledSwitch({ vin: 0 }));
  assert.equal(s.mode.Q1, 'cutoff');
  assert.equal(s.i.Q1, 0);
  assert.equal(s.i['Q1.b'], 0);
  assert.equal(s.i.D1, 0);
});

test('LED switch: 1.5 V in is the active region, I_C = β·I_B = 8 mA', () => {
  const s = solveDC(ledSwitch({ vin: 1.5 }));
  assert.equal(s.mode.Q1, 'active');
  assert.ok(close(s.i.Q1, 8e-3));
});

test('LED switch: a low-β part saturates at R_B = 8.5 kΩ but not at 9 kΩ', () => {
  assert.equal(solveDC(ledSwitch({ vin: 3.3, rb: 8500, beta: 50 })).mode.Q1, 'saturation');
  assert.equal(solveDC(ledSwitch({ vin: 3.3, rb: 9000, beta: 50 })).mode.Q1, 'active');
});

test('flyback: with the diode the coil current falls to 1/e of 0.2 A after one τ = 1 ms', () => {
  assert.ok(close(flyback(1, true).i, 0.2 / Math.E));
  assert.ok(close(flyback(1, true).vPeak, 12.7));
});

test('flyback: without the diode the current is gone and the spike is finite', () => {
  const f = flyback(0.5, false);
  assert.equal(f.i, 0);
  assert.ok(Number.isFinite(f.vPeak));
  assert.ok(close(f.vPeak, 12012));
});
