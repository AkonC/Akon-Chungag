import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capCurrent, indVoltage, energy, seriesC, parallelC, seriesL, parallelL, firstOrder, dividerRC } from '../subjects/ca/unit6.js';

const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

test('a capacitor\'s current is C times the slope of its voltage (µF × V/ms = mA)', () => {
  assert.ok(close(capCurrent(2, 3), 6));
  assert.ok(close(capCurrent(4.7e-6, 500), 2.35e-3));
  assert.ok(close(capCurrent(5, -1.5), -7.5));
});

test('an inductor\'s voltage is L times the slope of its current (mH × A/ms = V)', () => {
  assert.ok(close(indVoltage(40, 0.3), 12));
  assert.ok(close(indVoltage(15e-3, 400), 6));
});

test('stored energy is ½kx² for ½Cv² and ½Li²', () => {
  assert.ok(close(energy(220e-6, 12), 0.01584));
  assert.ok(close(energy(50e-3, 2), 0.1));
});

test('capacitors in parallel add; inductors in series add; the others combine like parallel resistors', () => {
  assert.ok(close(parallelC(10, 22), 32));
  assert.ok(close(seriesC(10, 15), 6));
  assert.ok(close(seriesL(12, 12), 24));
  assert.ok(close(parallelL(30, 20), 12));
});

test('a first-order transient heads from its start to its final value with time constant τ', () => {
  assert.ok(close(firstOrder(0, 4, 2, 2), 4 * (1 - Math.exp(-1))));
  assert.ok(close(firstOrder(9, 0, 47, 30), 9 * Math.exp(-30 / 47)));
  assert.equal(firstOrder(3, 8, 5, 0), 3);
});

test('the divider RC: 12 V through R1 to C ∥ R2 settles at 12·R2/(R1+R2) with τ = (R1 ∥ R2)·1 µF', () => {
  assert.deepEqual(dividerRC(6, 3), { vf: 4, tau: 2 });
  assert.deepEqual(dividerRC(3, 6), { vf: 8, tau: 2 });
  assert.deepEqual(dividerRC(5, 5), { vf: 6, tau: 2.5 });
});

// The response pulse (amber) must be visible at each sim's start: at least 0.3 scene units tall
// (about 10 px at phone width), and never taller than its panel at the sliders' ends.
test('the ramp scenes draw a visible pulse that stays inside its panel', async () => {
  const { default: unit } = await import('../subjects/ca/unit6.js');
  for (const k of [0, 1]) {
    const sim = unit.lessons[k].steps[1].sim;
    const at = (pick) => Object.fromEntries(sim.controls.map((c) => [c.id, pick(c)]));
    const pulse = (ctrl) => {
      const p = sim.draw(ctrl).shapes.find((s) => s.type === 'polyline' && s.tone === 'amber').points;
      return p[1][1] - p[0][1];
    };
    assert.ok(Math.abs(pulse(at((c) => c.value))) >= 0.3, `${unit.lessons[k].id} start pulse`);
    for (const end of [(c) => c.min, (c) => c.max]) {
      const ctrl = at((c) => c.value);
      for (const c of sim.controls) ctrl[c.id] = end(c);
      assert.ok(Math.abs(pulse(ctrl)) <= 2.2, `${unit.lessons[k].id} pulse inside its panel`);
    }
  }
});
