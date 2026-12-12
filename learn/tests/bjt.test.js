import { test } from 'node:test';
import assert from 'node:assert/strict';
import unit3, { BETA, VA, collector, icFromVbe } from '../subjects/semi/unit3.js';

test('the BJT model uses β = 150 and V_A = 100 V', () => {
  assert.equal(BETA, 150);
  assert.equal(VA, 100);
});

test('collector current tilts up with V_CE (Early effect)', () => {
  // At 6 V the knee term is 1 − e^(−60), so the current is β·I_B·(1 + 6/100).
  assert.ok(Math.abs(collector(30e-6, 6) - 150 * 30e-6 * 1.06) < 1e-9);
});

test('no collector current at V_CE = 0', () => {
  assert.equal(collector(40e-6, 0), 0);
});

test('I_C at V_BE = 0.7 V is about 4.92 mA', () => {
  assert.ok(Math.abs(icFromVbe(0.7) - 4.92e-3) / 4.92e-3 < 0.02);
});

test('lesson 1 readouts are finite with no base current', () => {
  const sim = unit3.lessons[0].steps.find((s) => s.type === 'sim').sim;
  const c = Object.fromEntries(sim.controls.map((k) => [k.id, k.value]));
  c.ib = 0;
  const s = sim.compute(c);
  for (const r of sim.readouts) assert.ok(Number.isFinite(r.get(s, c)), r.label);
});
