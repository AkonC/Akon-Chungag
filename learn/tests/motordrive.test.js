import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bridge, ripple, brake } from '../subjects/power/unit4.js';

const near = (a, b, tol) => Math.abs(a - b) <= tol;
const ALL = Array.from({ length: 16 }, (_, n) => ({ s1: !!(n & 1), s2: !!(n & 2), s3: !!(n & 4), s4: !!(n & 8) }));

test('bridge: every one of the 16 switch settings gives finite currents and a named state', () => {
  for (const sw of ALL) {
    const b = bridge(sw);
    assert.ok(Number.isFinite(b.iMotor) && Number.isFinite(b.iSupply), JSON.stringify(sw));
    assert.ok(['forward', 'reverse', 'brake', 'coast', 'short'].includes(b.state), JSON.stringify(sw));
    const legShorted = (sw.s1 && sw.s2) || (sw.s3 && sw.s4);
    assert.equal(b.state === 'short', legShorted, `short named for ${JSON.stringify(sw)}`);
  }
});

test('bridge: diagonal pairs drive, low or high pairs brake, a leg shorts the supply', () => {
  assert.deepEqual(bridge({ s1: true, s4: true }), { state: 'forward', iMotor: 2, iSupply: 2 });
  assert.equal(bridge({ s2: true, s3: true }).state, 'reverse');
  assert.equal(bridge({ s2: true, s3: true }).iMotor, -2);
  assert.equal(bridge({ s2: true, s4: true }).state, 'brake');
  assert.equal(bridge({ s1: true, s3: true }).state, 'brake');
  assert.equal(bridge({}).state, 'coast');
  assert.ok(near(bridge({ s1: true, s2: true }).iSupply, 12 / 0.14, 1e-9));
  assert.ok(near(bridge({ s1: true, s2: true, s3: true, s4: true }).iSupply, 12 / 0.12, 1e-9));
});

test('ripple: 0.2 A at 50 % and 15 kHz, and never so big the current goes negative', () => {
  assert.ok(near(ripple(0.5, 15e3), 0.2, 1e-12));
  for (let f = 1e3; f <= 40e3; f += 1e3) {
    for (let d = 5; d <= 100; d += 5) assert.ok(ripple(d / 100, f) <= 4, `ripple at ${d} %, ${f} Hz`);
  }
});

test('brake: 12 A and a 24.69 ms time constant straight into a short', () => {
  const b = brake(0);
  assert.ok(near(b.i0, 12, 1e-12));
  assert.ok(near(b.tau, 24.69e-3, 0.01e-3), `tau ${b.tau}`);
  assert.ok(near(brake(4).tau, 117.6e-3, 0.1e-3));
});
