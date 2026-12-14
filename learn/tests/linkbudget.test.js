import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fspl, rxPower, noiseFloor, sensitivity, margin } from '../subjects/rf/unit5.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;

test('free-space path loss: 1 km at 1000 MHz is about 92.44 dB', () => {
  assert.ok(near(fspl(1, 1000), 20 * Math.log10((4 * Math.PI * 1000 * 1e9) / 3e8)));
  assert.ok(near(fspl(1, 1000), 92.44, 0.005));
});

test('the 120 dB boundary at 1800 MHz: 13 km is inside, 14 km is over', () => {
  assert.ok(fspl(13, 1800) <= 120);
  assert.ok(fspl(14, 1800) > 120);
});

test('ten times the distance (or the frequency) adds exactly 20 dB', () => {
  assert.ok(near(fspl(30, 900) - fspl(3, 900), 20));
  assert.ok(near(fspl(5, 2400) - fspl(5, 240), 20));
});

test('noise floor: −174 dBm in 1 Hz, −114 dBm in 1 MHz', () => {
  assert.equal(noiseFloor(1), -174);
  assert.ok(near(noiseFloor(1e6), -114));
});

test('the 600 kHz boundary: the widest bandwidth with sensitivity ≤ −100 dBm at NF 6, SNR 10', () => {
  assert.ok(sensitivity(600e3, 6, 10) <= -100);
  assert.ok(sensitivity(700e3, 6, 10) > -100);
  assert.ok(near(sensitivity(1, 0, 0), -174));
});

test('received power adds gains and subtracts losses', () => {
  assert.equal(rxPower({ ptx: 20, gt: 6, gr: 6, lt: 2, lr: 2, path: 100 }), -72);
  assert.equal(margin(-72, -95), 23);
});

test('a 25 km link at 900 MHz: 12 dBi antennas keep a 20 dB margin, 9 dBi do not', () => {
  const at = (g) => margin(rxPower({ ptx: 20, gt: g, gr: g, lt: 2, lr: 2, path: fspl(25, 900) }), -100);
  assert.ok(at(12) >= 20);
  assert.ok(at(9) < 20);
});
