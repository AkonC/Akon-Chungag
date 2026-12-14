import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arcWork, lineWork, WIRES, hField, circulation, plateFlux, dAt } from '../subjects/calc3/unit5.js';

const close = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;

test('the swirl field along r(t) = (t, kt²) does kT³/3 of work', () => {
  const swirl = ([x, y]) => [-y, x];
  for (const [k, T] of [[3, 2], [2, 1.5], [1, 3], [1.5, 2]]) {
    const W = lineWork(swirl, (t) => [t, k * t * t], (t) => [1, 2 * k * t], 0, T, 2000);
    assert.ok(close(W, (k * T ** 3) / 3, 1e-5), `k=${k}, T=${T}: ${W}`);
  }
  assert.ok(close(lineWork(swirl, (t) => [t, 3 * t * t], (t) => [1, 6 * t], 0, 2, 2000), 8, 1e-5));
});

test('the swirl field along a circle arc does r²θ of work', () => {
  assert.ok(close(arcWork(2, 90), 2 * Math.PI, 1e-12));
  assert.ok(close(arcWork(1, 360), 2 * Math.PI, 1e-12));
  assert.equal(arcWork(3, 0), 0);
});

test('the two wires are +3 A and −1 A, and H circles each one', () => {
  assert.deepEqual(WIRES, [{ x: -1, y: 0, I: 3 }, { x: 1, y: 0, I: -1 }]);
  // Just above wire A, H points in −x (counterclockwise round a current out of the page), size about 3/(2π·0.1).
  const [hx, hy] = hField(-1, 0.1);
  assert.ok(hx < 0 && Math.abs(hy) < Math.abs(hx));
});

test('every loop on the slider grid encloses a whole number of the wires', () => {
  const allowed = [0, 3, -1, 2];
  for (let cx = -3; cx <= 3 + 1e-9; cx += 0.5) {
    for (let r = 0.25; r <= 2.75 + 1e-9; r += 0.5) {
      const C = circulation(cx, 0, r);
      assert.ok(allowed.some((a) => close(C, a)), `centre ${cx}, radius ${r}: ${C}`);
    }
  }
  assert.ok(close(circulation(1, 0, 0.75), -1));
  assert.ok(close(circulation(0, 0, 1.25), 2));
  assert.ok(close(circulation(-1, 0, 0.25), 3));
  assert.ok(close(circulation(-3, 0, 0.25), 0));
});

test('flux through the tilted plate is D·A·cos θ in µC', () => {
  assert.ok(close(plateFlux(0), 1, 1e-12));
  assert.ok(close(plateFlux(60), 0.5, 1e-12));
  assert.ok(close(plateFlux(90), 0, 1e-12));
  assert.ok(close(plateFlux(180), -1, 1e-12));
});

test('D round a point charge is q/(4πr²)', () => {
  assert.ok(close(dAt(4 * Math.PI, 1), 1, 1e-12));
  assert.ok(close(dAt(8, 2), 8 / (16 * Math.PI), 1e-12));
});
