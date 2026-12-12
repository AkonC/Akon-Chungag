import test from 'node:test';
import assert from 'node:assert/strict';
import { clipOut, clampOut } from '../subjects/analog/unit2.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test('a clipper passes the input untouched below its clip level', () => {
  close(clipOut(5, 9.5), 5);
});

test('a biased clipper flattens the top at the bias plus 0.7 V', () => {
  close(clipOut(8, 3), 3.7);
});

test('with the clamper disconnected the output is the input', () => {
  close(clampOut(-5, 5, 0, false), -5);
});

test('a positive clamper puts the negative peak at −0.7 V', () => {
  close(clampOut(-5, 5, 0, true), -0.7);
});

test('a biased clamper lifts the positive peak to 2Vp + Vbias − 0.7', () => {
  close(clampOut(5, 5, 2, true), 11.3);
});
