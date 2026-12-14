import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wave, omega, shiftDeg, polar, sameAngle, sumMag } from '../subjects/ca/unit7.js';

const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

test('a sinusoid is Vm sin(2πft + φ), with φ in degrees', () => {
  assert.ok(close(wave(10, 50, 30, 0.002), 10 * Math.sin((66 * Math.PI) / 180)));
  assert.ok(close(wave(5, 100, -45, 0.0015), 5 * Math.sin((9 * Math.PI) / 180)));
  assert.ok(close(omega(400), 800 * Math.PI));
});

test('a time shift is a phase shift of 360·f·Δt degrees', () => {
  assert.ok(close(shiftDeg(50, 0.004), 72));
  assert.ok(close(shiftDeg(1000, 0.000125), 45));
});

test('polar gives the magnitude and the angle in (−180°, 180°]', () => {
  assert.ok(close(polar(-3, 5).deg, 120.96375653207352));
  const p = polar(4.5, -6);
  assert.ok(close(p.mag, 7.5));
  assert.ok(close(p.deg, -53.13010235415598));
  assert.ok(close(polar(-4, -4).deg, -135));
});

test('angles compare modulo 360', () => {
  assert.equal(sameAngle(180, -180), true);
  assert.equal(sameAngle(-90, 270), true);
  assert.equal(sameAngle(90, -90), false);
  assert.equal(sameAngle(0.5, 0), false);
});

test('the sum 6∠0 + 2.5∠φ has the law-of-cosines magnitude', () => {
  assert.ok(close(sumMag(6, 2.5, 90), 6.5));
  assert.ok(close(sumMag(6, 2.5, -90), 6.5));
  assert.ok(close(sumMag(6, 2.5, 180), 3.5));
  assert.ok(close(sumMag(6, 2.5, 0), 8.5));
});
