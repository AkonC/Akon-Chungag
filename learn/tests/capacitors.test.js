import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rcCharge, BOUNCES, debounce, railDip, tauOf } from '../subjects/el/unit4.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

test('rcCharge: one time constant is 63 % of the way', () => {
  assert.ok(near(rcCharge(0.1, 10e3, 10e-6, 5), 5 * (1 - Math.exp(-1))));
  assert.equal(rcCharge(0, 10e3, 10e-6, 5), 0);
});

// A slow, independent count: step the filter 1 µs at a time.
function steppedCount(edges, tau, tEnd = 20, dt = 0.001) {
  let v = 3.3, high = true, count = 0;
  for (let t = 0; t < tEnd; t += dt) {
    const closed = edges.filter((e) => t >= e).length % 2 === 1;
    const target = closed ? 0 : 3.3;
    v = target + (v - target) * Math.exp(-dt / tau);
    if (high && v < 1.3) { high = false; count++; } else if (!high && v > 2.0) high = true;
  }
  return count;
}

test('debounce: the smallest capacitor that counts one press, per bounce pattern', () => {
  const cmin = { A: 70, B: 60, C: 90 }; // nF, with R = 10 kΩ
  for (const [name, edges] of Object.entries(BOUNCES)) {
    for (const c of [cmin[name] - 10, cmin[name]]) {
      const tau = tauOf(c);
      assert.equal(debounce(edges, tau).count, steppedCount(edges, tau), `${name} at ${c} nF`);
    }
    assert.equal(debounce(edges, tauOf(cmin[name])).count, 1, `${name} counts one at ${cmin[name]} nF`);
    assert.ok(debounce(edges, tauOf(cmin[name] - 10)).count > 1, `${name} counts more below`);
  }
});

test('debounce: at least one press and a finite delay for every capacitor on the grid', () => {
  for (const edges of Object.values(BOUNCES)) for (let c = 10; c <= 400; c += 10) {
    const d = debounce(edges, tauOf(c));
    assert.ok(d.count >= 1 && Number.isFinite(d.delay) && d.delay > 0, `at ${c} nF`);
    assert.ok(Number.isFinite(d.v(5)));
  }
});

test('railDip: the lowest point of the rail, from the charge sag or the inductive spike', () => {
  // near: max(0.4 nC/C + 0.05 V, 4 nC/C)
  assert.ok(near(railDip({ C: 40e-9, near: true }), 0.1));
  assert.ok(near(railDip({ C: 100e-9, near: true }), 0.054));
  assert.ok(near(railDip({ C: 10e-9, near: false }), 0.79));
  for (let c = 10; c <= 400; c += 10) for (const n of [true, false]) assert.ok(Number.isFinite(railDip({ C: c * 1e-9, near: n })));
});
