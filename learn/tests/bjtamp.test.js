import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solveDC } from '../js/solver.js';
import { biasCircuit, re, ceOut } from '../subjects/analog/unit3.js';

test('divider bias with R1 = 17 kΩ puts V_CE near mid-supply', () => {
  const s = solveDC(biasCircuit(17000));
  assert.equal(s.mode.Q1, 'active');
  assert.ok(Math.abs(s.vd.Q1 - 6.095) < 1e-3, `V_CE = ${s.vd.Q1}`);
});

test('r′e is 26 mV over the collector current', () => {
  assert.ok(Math.abs(re(0.002) - 13) < 1e-9);
});

test('a 100 Ω swamping resistor sets the gain to −20', () => {
  assert.ok(Math.abs(ceOut(100, 0.01).gain + 20) < 1e-9);
});

test('an unswamped stage with 20 mV in clips but stays between its limits', () => {
  const o = ceOut(0, 0.02);
  assert.ok(o.lo >= 2.8 && o.hi <= 12, `${o.lo}..${o.hi}`);
  assert.equal(o.lo, 2.8); // the bottom is clipped by saturation
  assert.ok(Number.isFinite(o.vppOut) && o.vppOut > 0);
});
