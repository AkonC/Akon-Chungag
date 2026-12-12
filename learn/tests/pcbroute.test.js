import test from 'node:test';
import assert from 'node:assert/strict';
import unit3, { ampacity, widthFor, viaResistance, loopArea } from '../subjects/pcb/unit3.js';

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

test("the trace-width lesson never lands on a row of ModEL's 1 oz / 10 °C ampacity table", async () => {
  const { makeRng } = await import('../js/random.js');
  const TABLE = [[15, 1], [25, 1.5], [40, 2.2], [55, 3], [85, 4], [125, 5], [150, 6], [190, 7], [225, 8], [260, 9], [300, 10]];
  const lesson = unit3.lessons.find((l) => l.id === 'pcb-u3-l1');
  // the free sim's goal is met by no table width
  const sim = lesson.steps.find((s) => s.type === 'sim');
  for (const [w] of TABLE) {
    const c = { w, oz: 1, dT: 10 };
    assert.ok(!sim.goal.check(sim.sim.compute(c), c), `the sim's answer is the table's ${w} mil`);
  }
  // no question asks about a table row
  for (const step of lesson.steps.filter((s) => s.gen)) {
    for (let seed = 1; seed <= 50; seed++) {
      const v = step.gen(makeRng(seed));
      if (v.oz !== 1 || v.dT !== 10) continue;
      assert.ok(!TABLE.some(([w, I]) => v.w === w || v.I === I), `a question on the table's row (${v.w ?? v.I})`);
    }
  }
});
