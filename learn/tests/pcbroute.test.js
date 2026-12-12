import test from 'node:test';
import assert from 'node:assert/strict';
import { ampacity, widthFor, viaResistance, loopArea } from '../subjects/pcb/unit3.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);

test('ampacity follows the IPC-2221 formula k·ΔT^0.44·(1.38·w·z)^0.725', () => {
  close(ampacity(15, 10, 1), 0.048 * 10 ** 0.44 * (1.38 * 15) ** 0.725);
  const i = ampacity(15, 10, 1);
  assert.ok(i > 1 && i < 1.3, `a 15 mil outer trace at 10 °C rise carries ${i} A, not just above the table's 1 A`);
});

test('an inner-layer trace (k = 0.024) carries half the outer current', () => {
  close(ampacity(40, 10, 1, 0.024), ampacity(40, 10, 1) / 2);
});

test('widthFor inverts ampacity, outer and inner', () => {
  for (const k of [0.048, 0.024]) {
    for (const w of [5, 15, 40, 100]) close(widthFor(ampacity(w, 20, 2, k), 20, 2, k), w, 1e-9);
  }
});

test('viaResistance is ρh/(π·d·t), shared by n vias in parallel', () => {
  close(viaResistance(0.3, 1), (1.68e-8 * 1.6e-3) / (Math.PI * 0.3e-3 * 25e-6));
  assert.ok(Math.abs(viaResistance(0.3, 1) - 1.14e-3) < 0.01e-3);
  close(viaResistance(0.3, 4), viaResistance(0.3, 1) / 4);
});

test('loopArea is length times separation', () => {
  close(loopArea(50, 1.6), 80);
});
