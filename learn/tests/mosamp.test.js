import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dividerBias, gm, csGain } from '../subjects/analog/unit4.js';

const near = (a, b, tol) => Math.abs(a - b) <= tol;

test('dividerBias: mid-supply at 120 kΩ, switched on hard at 400 kΩ', () => {
  const q = dividerBias(120e3);
  assert.equal(q.region, 'saturation');
  assert.ok(near(q.vds, 6.42, 0.01), `V_DS ${q.vds}`);
  assert.equal(dividerBias(400e3).region, 'ohmic');
  assert.equal(dividerBias(20e3).region, 'off');
});

test('gm: 2k(V_GS − V_th) for the small nMOS', () => {
  assert.ok(near(gm(3.5), 4e-3, 1e-15));
  assert.ok(near(gm(2.5), 2e-3, 1e-15));
});

test('csGain: swamping and the load both lower the gain', () => {
  assert.ok(near(csGain(0, false), -6, 1e-12));
  assert.ok(near(csGain(250, false), -3, 1e-12));
  assert.ok(near(csGain(250, true), -2, 1e-12));
  assert.ok(near(csGain(500, true), -4 / 3, 1e-12));
});
