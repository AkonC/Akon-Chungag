import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solveDC } from '../js/solver.js';
import { kvlCircuit, kclCircuit, spCircuit } from '../subjects/ca/unit2.js';

test('KVL: the three drops add up to the 12 V battery at every R2 on the slider', () => {
  for (let k = 1; k <= 20; k += 1) {
    const s = solveDC(kvlCircuit(500 * k));
    const sum = s.vd.R1 + s.vd.R2 + s.vd.R3;
    assert.ok(Math.abs(sum - 12) < 1e-9, `R2 = ${500 * k}: sum ${sum}`);
  }
});

test('KCL: the battery current equals the three branch currents at every R3 on the slider', () => {
  for (let k = 1; k <= 12; k += 1) {
    const s = solveDC(kclCircuit(500 * k));
    const branches = s.i.R1 + s.i.R2 + s.i.R3;
    assert.ok(Math.abs(Math.abs(s.i.V1) - branches) < 1e-12, `R3 = ${500 * k}`);
  }
});

test('series-parallel: R3 = 2 kΩ puts 6 V across the parallel pair', () => {
  const s = solveDC(spCircuit(2000));
  assert.ok(Math.abs(s.vd.R2 - 6) < 1e-9);
  assert.ok(Math.abs(s.i.R3 - 0.003) < 1e-12);
});
