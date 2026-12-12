import test from 'node:test';
import assert from 'node:assert/strict';
import { sysTickSeconds, pwmDuty } from '../subjects/emb/unit2.js';

const close = (a, b) => Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b));

test('RELOAD = n repeats every n + 1 bus clocks', () => {
  assert.ok(close(sysTickSeconds(79999, 80e6), 1e-3), '1 ms needs RELOAD 79,999 at 80 MHz');
  assert.ok(close(sysTickSeconds(799999, 80e6), 0.01), '10 ms needs RELOAD 799,999');
});

test('the 24-bit RELOAD tops out near 210 ms at 80 MHz', () => {
  assert.ok(Math.abs(sysTickSeconds(0xFFFFFF, 80e6) - 0.2097) < 1e-4);
});

test('duty cycle is the high time over the period', () => {
  assert.equal(pwmDuty(2000, 6000), 0.25);
});
