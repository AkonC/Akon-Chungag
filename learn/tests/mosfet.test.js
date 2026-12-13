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
