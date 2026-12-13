import test from 'node:test';
import assert from 'node:assert/strict';
import { M, B, piTrack, pidStep, zetaPI, zetaPD, overshoot, kiMax } from '../subjects/robo/unit4.js';

const close = (a, b, tol) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b} (±${tol})`);
const last = (arr) => arr[arr.length - 1];

test('the joint is our own: M = 0.2 kg·m², b = 0.05 N·m·s/rad', () => {
  assert.equal(M, 0.2);
  assert.equal(B, 0.05);
});

test('P control tracking a ramp lags by c/Kp', () => {
  close(last(piTrack(5, 0, 1, 3).e), 0.2, 1e-3);
});

test('PI control removes the lag', () => {
  close(last(piTrack(10, 25, 1, 3).e), 0, 1e-3);
});

test('with Ki = 0, PI matches the closed form e(t) = (c/Kp)(1 − e^(−Kp·t))', () => {
  const r = piTrack(4, 0, 1.5, 1);
  const k = r.t.findIndex((t) => Math.abs(t - 0.5) < 1e-9);
  assert.ok(k > 0, 'a sample at t = 0.5 s');
  close(r.e[k], (1.5 / 4) * (1 - Math.exp(-4 * 0.5)), 1e-4);
});

test('PD overshoot matches e^(−πζ/√(1−ζ²))', () => {
  const r = pidStep({ Kp: 10, Ki: 0, Kd: 0.4 }, 6);
  close(Math.max(...r.theta) - 1, overshoot(zetaPD(10, 0.4)), 0.005);
});

test('a PD joint under a load torque stops short by tau/Kp', () => {
  close(last(pidStep({ Kp: 10, Ki: 0, Kd: 1, tau: 0.5 }, 8).theta), 1 - 0.05, 1e-3);
});

test('adding the integral term removes that error', () => {
  close(last(pidStep({ Kp: 10, Ki: 20, Kd: 1, tau: 0.5 }, 8).theta), 1, 1e-3);
});

test('damping ratios and the PID stability limit', () => {
  close(zetaPI(12, 36), 1, 1e-12);
  close(zetaPD(5, 1.95), 1, 1e-12);
  close(kiMax(10, 0.2), 12.5, 1e-12);
});

// Review Focus 1: above MR's bound (b + Kd)Kp/M the error grows; below it, the joint settles.
// Every point stays finite either way, over the longest time a lesson plots.
test('PID beyond the stability limit grows; below it settles; all finite', () => {
  const unstable = pidStep({ Kp: 10, Ki: 20, Kd: 0.2 }, 5);
  const stable = pidStep({ Kp: 10, Ki: 6, Kd: 0.2 }, 30);
  assert.ok(Math.abs(1 - last(unstable.theta)) > 1, 'error at 5 s > 1 rad above the limit');
  close(last(stable.theta), 1, 0.01);
  for (const Kp of [1, 20]) for (const Kd of [0, 3.8]) for (const Ki of [0, 20]) {
    const r = pidStep({ Kp, Ki, Kd, tau: 0.5 }, 5);
    assert.ok(r.theta.every(Number.isFinite), `finite at Kp ${Kp}, Kd ${Kd}, Ki ${Ki}`);
  }
});

// Review Focus 2: no NaN from √(1 − ζ²) at or past critical damping.
test('overshoot is 0 at and past critical damping', () => {
  assert.equal(overshoot(1), 0);
  assert.equal(overshoot(1.5), 0);
  close(overshoot(0.6), Math.exp(-Math.PI * 0.6 / 0.8), 1e-12);
});
