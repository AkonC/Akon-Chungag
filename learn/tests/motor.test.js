import test from 'node:test';
import assert from 'node:assert/strict';
import { motorSpeed, stallTorque, gearedSpeed } from '../subjects/robo/unit2.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test('motorSpeed follows the speed–torque line V/kt − R·τ/kt²', () => {
  close(motorSpeed(12, 0, 0.02, 1), 600);
  close(motorSpeed(12, 0.12, 0.02, 1), 300);
});

test('past the stall torque the speed is 0, not negative', () => {
  assert.equal(motorSpeed(12, 0.3, 0.02, 1), 0);
});

test('stallTorque is kt·V/R', () => {
  close(stallTorque(12, 0.02, 1), 0.24);
});

test('gearedSpeed divides the motor speed at the reflected load by G', () => {
  close(gearedSpeed(25, 3, 600, 0.24), 12);
  assert.equal(gearedSpeed(5, 3, 600, 0.24), 0);
});
