import test from 'node:test';
import assert from 'node:assert/strict';
import { wheelSpeed, diffDrive, odometryStep } from '../subjects/robo/unit3.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);
const R = 0.03, D = 0.06; // wheel radius 30 mm, wheels 2d = 120 mm apart

test('wheelSpeed is r·ω with ω = 2π·rpm/60', () => {
  close(wheelSpeed(60, 0.05), 0.1 * Math.PI);
  close(wheelSpeed(0, 0.05), 0);
});

test('diffDrive gives v = r(uL + uR)/2 and ω = r(uR − uL)/(2d)', () => {
  const straight = diffDrive(5, 5, R, D);
  close(straight.v, 0.15); close(straight.w, 0);
  const spin = diffDrive(-5, 5, R, D);
  close(spin.v, 0); close(spin.w, 2.5);
});

test('odometryStep: equal wheel turns drive straight ahead', () => {
  const p = odometryStep({ x: 0, y: 0, phi: 0 }, 10, 10, R, D);
  close(p.x, 0.3); close(p.y, 0); close(p.phi, 0);
});

test('odometryStep: opposite wheel turns spin in place', () => {
  const p = odometryStep({ x: 0, y: 0, phi: 0 }, -2, 2, R, D);
  close(p.x, 0); close(p.y, 0); close(p.phi, 1);
});

test('odometryStep: an arc of radius 0.3 m through 90° ends at (0.3, 0.3)', () => {
  const p = odometryStep({ x: 0, y: 0, phi: 0 }, 4 * Math.PI, 6 * Math.PI, R, D);
  close(p.x, 0.3); close(p.y, 0.3); close(p.phi, Math.PI / 2);
});

test('odometryStep moves along the current heading', () => {
  const p = odometryStep({ x: 1, y: 2, phi: Math.PI / 2 }, 10, 10, R, D);
  close(p.x, 1); close(p.y, 2.3); close(p.phi, Math.PI / 2);
});

test('odometryStep with a tiny turn matches the straight result, never NaN', () => {
  const p = odometryStep({ x: 0, y: 0, phi: 0 }, 10, 10 + 1e-12, R, D);
  assert.ok([p.x, p.y, p.phi].every(Number.isFinite));
  close(p.x, 0.3, 1e-9); close(p.y, 0, 1e-9);
});
