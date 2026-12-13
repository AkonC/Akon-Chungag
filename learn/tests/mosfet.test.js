import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drainCurrent, lowSide } from '../js/mosfet.js';

const A = { k: 1e-3, vth: 1.5 };            // a small-signal device
const B = { k: 5, vth: 2.5 };               // a power device
const near = (a, b, tol) => Math.abs(a - b) <= tol;

test('drainCurrent: off, ohmic and saturation, continuous at the edge', () => {
  assert.equal(drainCurrent(1.5, 5, A), 0);
  assert.equal(drainCurrent(1.0, 5, A), 0);
  assert.ok(near(drainCurrent(3.5, 2, A), 4e-3, 1e-15));
  assert.ok(near(drainCurrent(3.5, 2 - 1e-9, A), drainCurrent(3.5, 2 + 1e-9, A), 1e-9));
  assert.ok(near(drainCurrent(3.5, 1, A), 1e-3 * (2 * 2 * 1 - 1), 1e-15));
  assert.equal(drainCurrent(3.5, 0, A), 0);
});

test('lowSide: device B with 12 V and a 4 Ω load', () => {
  const p = { vdd: 12, rd: 4, ...B };
  assert.deepEqual(lowSide({ vg: 2.5, ...p }), { id: 0, vds: 12, region: 'off' });
  const s = lowSide({ vg: 3, ...p });
  assert.equal(s.region, 'saturation');
  assert.ok(near(s.id, 1.25, 1e-12) && near(s.vds, 7, 1e-12));
  const o = lowSide({ vg: 3.5, ...p });
  assert.equal(o.region, 'ohmic');
  assert.ok(near(o.vds, 0.3537, 1e-4));
  assert.ok(near(lowSide({ vg: 10, ...p }).vds, 0.03997, 1e-5));
});

test('lowSide: KVL and the square law hold across the gate grid', () => {
  const cases = [
    { p: { vdd: 12, rd: 4, ...B }, max: 10, step: 0.25 },
    { p: { vdd: 12, rd: 1500, ...A }, max: 7, step: 0.05 },
  ];
  for (const { p, max, step } of cases) {
    for (let n = 0; n * step <= max + 1e-9; n++) {
      const vg = n * step;
      const { id, vds } = lowSide({ vg, ...p });
      assert.ok(Number.isFinite(id) && Number.isFinite(vds), `finite at ${vg}`);
      assert.ok(near(p.vdd - id * p.rd, vds, 1e-9), `KVL at ${vg}`);
      assert.ok(near(id, drainCurrent(vg, vds, p), 1e-9 * Math.max(1, id)), `square law at ${vg}`);
    }
  }
});

test('semi-u4 switch sim: finite readouts on the whole gate grid, nothing wasted while off', async () => {
  const { simState } = await import('../js/sim-state.js');
  const { switchSim } = await import('../subjects/semi/unit4.js');
  const { default: unit } = await import('../subjects/semi/unit4.js');
  const read = (vg) => {
    const s = simState(switchSim, { vg }, {});
    return Object.fromEntries(switchSim.readouts.map((r) => [r.label, r.get(s, { vg })]));
  };
  for (let n = 0; n <= 40; n++) {
    for (const [label, v] of Object.entries(read(n * 0.25))) assert.ok(Number.isFinite(v), `${label} at ${n * 0.25} V`);
  }
  // readouts in order: I_D, V_DS, the MOSFET's power, the load's power
  const [id, vds, pm, pl] = Object.values(read(0));
  assert.deepEqual([id, vds, pm, pl].map((v) => Math.round(v * 1e9) / 1e9), [0, 12, 0, 0], 'off: no current, the whole 12 V across it');
  const [, vds3, pm3] = Object.values(read(3));
  assert.ok(near(vds3, 7, 1e-9) && near(pm3, 8.75, 1e-9), 'half on at 3 V: 7 V across it, 8.75 W wasted');
  const goal = unit.lessons[2].steps[1].goal.check;
  const at = (vg) => goal(simState(switchSim, { vg }, {}), { vg });
  assert.equal(at(0), false);
  assert.equal(at(6), false);
  assert.equal(at(6.25), true);
});
