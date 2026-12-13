import test from 'node:test';
import assert from 'node:assert/strict';
import { TRAIN, TEST, polyFit, polyEval, mse, LAMBDAS } from '../subjects/ai/unit4.js';

const close = (a, b, tol) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b} (±${tol})`);
const xs = TRAIN.map((p) => p[0]), ys = TRAIN.map((p) => p[1]);
const sq = (w) => w.slice(1).reduce((s, c) => s + c * c, 0); // the penalized weights, not the bias

test('the data: 10 training and 30 test points from sin(πx) on [−1, 1]', () => {
  assert.equal(TRAIN.length, 10);
  assert.equal(TEST.length, 30);
  for (const [x, y] of [...TRAIN, ...TEST]) {
    assert.ok(x >= -1 && x <= 1);
    assert.ok(Math.abs(y - Math.sin(Math.PI * x)) < 1, 'noise of a few tenths, not more');
  }
});

test('polyFit recovers an exact quadratic', () => {
  const px = [-1, -0.6, -0.2, 0.2, 0.6, 1];
  const w = polyFit(px, px.map((x) => 1 - 2 * x + 3 * x * x), 2);
  [1, -2, 3].forEach((c, j) => close(w[j], c, 1e-9));
});

test('polyFit matches the normal equations for a small degree', () => {
  const k = 3, w = polyFit(xs, ys, k);
  // Solve (XᵀX)w = Xᵀy by Gaussian elimination as an independent check.
  const A = Array.from({ length: k + 1 }, (_, i) => Array.from({ length: k + 1 }, (_, j) => xs.reduce((s, x) => s + x ** (i + j), 0)));
  const b = Array.from({ length: k + 1 }, (_, i) => xs.reduce((s, x, n) => s + x ** i * ys[n], 0));
  for (let c = 0; c <= k; c++) for (let r = c + 1; r <= k; r++) {
    const f = A[r][c] / A[c][c];
    for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j];
    b[r] -= f * b[c];
  }
  const v = new Array(k + 1).fill(0);
  for (let r = k; r >= 0; r--) v[r] = (b[r] - A[r].slice(r + 1).reduce((s, a, j) => s + a * v[r + 1 + j], 0)) / A[r][r];
  v.forEach((c, j) => close(w[j], c, 1e-8));
});

test('weight decay shrinks the weights as λ rises', () => {
  const norms = LAMBDAS.map((l) => sq(polyFit(xs, ys, 9, l)));
  for (let i = 1; i < norms.length; i++) assert.ok(norms[i] < norms[i - 1], `‖w‖² at λ = ${LAMBDAS[i]} is not below λ = ${LAMBDAS[i - 1]}`);
});

test('the bias is not penalized: degree 0 fits the mean for any λ', () => {
  const mean = ys.reduce((s, y) => s + y, 0) / ys.length;
  for (const l of [0, 0.01, 1, 100]) close(polyFit(xs, ys, 0, l)[0], mean, 1e-12);
});

test('test error is U-shaped in the degree, lowest at degree 3 to 5', () => {
  const errs = Array.from({ length: 10 }, (_, k) => mse(polyFit(xs, ys, k), TEST));
  const best = errs.indexOf(Math.min(...errs));
  assert.ok(best >= 3 && best <= 5, `lowest at degree ${best}`);
  assert.ok(errs[0] > 5 * errs[best] && errs[9] > 5 * errs[best], 'both ends far worse than the best');
});

test('polyEval and mse', () => {
  assert.equal(polyEval([1, 2, 3], 2), 17);
  assert.equal(mse([0], [[0, 1], [1, 3]]), 5);
});

// Review Focus 4: degree 9 through 10 points is an exact, badly conditioned interpolation.
test('degree 9 through 10 points interpolates with finite weights; any λ > 0 shrinks them', () => {
  const w = polyFit(xs, ys, 9);
  assert.ok(w.every(Number.isFinite));
  assert.ok(mse(w, TRAIN) < 1e-9, `training MSE ${mse(w, TRAIN)}`);
  assert.ok(sq(polyFit(xs, ys, 9, 1e-6)) < sq(w));
});

test('more weights than points still gives a finite fit through every point', () => {
  const w = polyFit(xs.slice(0, 4), ys.slice(0, 4), 9);
  assert.ok(w.every(Number.isFinite));
  assert.ok(mse(w, TRAIN.slice(0, 4)) < 1e-6);
});
