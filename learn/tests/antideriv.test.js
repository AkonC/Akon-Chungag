import test from 'node:test';
import assert from 'node:assert/strict';
import { antiPoly, polyAt, capVolts, chargeEnergy } from '../subjects/calc1/unit4.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b} (±${tol})`);

test('antiPoly reverses the power rule: 3t² − 4t → t³ − 2t²', () => {
  const F = antiPoly([0, -4, 3]);
  assert.deepEqual(F.map((x) => x + 0), [0, 0, -2, 1]);
});

test('the derivative of antiPoly(f) is f', () => {
  const f = [1.5, -4, 3, 0.25], F = antiPoly(f), h = 1e-5, t = 0.7;
  close((polyAt(F, t + h) - polyAt(F, t - h)) / (2 * h), polyAt(f, t), 1e-6);
  close(polyAt(F, 0), 0);
});

test('capVolts starts at v0', () => {
  close(capVolts(-2, 0.75, 0), -2);
});

test('capVolts is v0 + (1/C)∫i for a ramp current (C = 1 µF, mA and ms)', () => {
  const k = 0.75, n = 4000, T = 4;
  let area = 0; // mA·ms = µC, so over 1 µF this is volts
  for (let i = 0; i < n; i++) area += (T / n) * ((k * i * T) / n + (k * (i + 1) * T) / n) / 2;
  close(capVolts(-2, k, T), -2 + area, 1e-6);
  close(capVolts(-2, k, T), 4);
});

test('chargeEnergy is ½CV²', () => {
  const { Q, V, E } = chargeEnergy(10, 30, 100);
  close(Q, 300);
  close(V, 3);
  close(E, 0.5 * 100 * 3 * 3); // µF·V² = µJ
});

test('chargeEnergy is the area under p = I²t/C', () => {
  const I = 12, T = 22, C = 100, n = 2000;
  let area = 0; // p in mA²·ms/µF = mW, times ms = µJ
  for (let i = 0; i < n; i++) area += (T / n) * ((I * I * ((i + 0.5) * T / n)) / C);
  const { E } = chargeEnergy(I, T, C);
  assert.ok(Math.abs(area - E) / E < 1e-6, `${area} vs ${E}`);
});
