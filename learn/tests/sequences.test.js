import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rTerms, sampled, samplesWithin, smallestK,
  squareSum, squareRms, squarePeak,
  SERIES, partial, ratioAt, nextTerm, fewestTerms,
} from '../subjects/calc2/unit4.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b} (±${tol})`);

test('sampled charging closes the gap: within 1 % of 5 V by sample 10 at k = 0.4', () => {
  assert.ok(Math.abs(5 - sampled(5, 0.4, 10)) <= 0.05);
  assert.equal(samplesWithin(0.4, 0.01), 10);
  assert.equal(smallestK(10, 0.01), 0.4);
});

test('k = 1 closes the whole gap in one sample', () => {
  assert.equal(sampled(5, 1, 0), 0);
  for (const n of [1, 2, 20]) assert.equal(sampled(5, 1, n), 5);
  assert.equal(samplesWithin(1, 0.01), 1);
});

test('samplesWithin ends for a small k', () => {
  assert.equal(samplesWithin(0.05, 0.001), Math.ceil(Math.log(0.001) / Math.log(0.95)));
});

test('rⁿ dots are finite for r = 0, −1 and 1.5', () => {
  assert.deepEqual(rTerms(0, 3), [1, 0, 0, 0]);
  assert.deepEqual(rTerms(-1, 3), [1, -1, 1, -1]);
  assert.ok(rTerms(1.5, 15).every(Number.isFinite));
});

test('the square-wave sum approaches the square wave', () => {
  close(squareSum(25, Math.PI / 2), 1, 0.03);
  close(squareSum(25, (3 * Math.PI) / 2), -1, 0.03);
});

test('the square-wave sum is 0 at the jumps for every N', () => {
  for (let N = 1; N <= 25; N++) {
    assert.equal(squareSum(N, 0), 0);
    close(squareSum(N, Math.PI), 0, 1e-12);
  }
});

test('Parseval rms error: below 0.2 first at N = 6', () => {
  assert.ok(squareRms(6) < 0.2 && squareRms(5) >= 0.2, `${squareRms(5)}, ${squareRms(6)}`);
});

test('Parseval rms matches a sampled rms', () => {
  for (const N of [1, 3, 9]) {
    const n = 4000;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * 2 * Math.PI) / n;
      sum += (squareSum(N, x) - Math.sign(Math.sin(x))) ** 2;
    }
    close(Math.sqrt(sum / n), squareRms(N), 1e-3);
  }
});

test('the peak next to a jump stays near 1.18', () => {
  close(squarePeak(25), 1.179, 0.005);
  close(squarePeak(1), 4 / Math.PI, 1e-6);
});

test('series partial sums settle on their sums', () => {
  close(partial(0, 30), 2, 1e-6);
  close(partial(1, 30), Math.LN2, 1 / 31);
  close(partial(2, 30), Math.PI ** 2 / 12, 1 / 31 ** 2);
  assert.equal(SERIES.length, 4);
});

test('the ratio of terms tends to the series\' ratio', () => {
  close(ratioAt(0, 29), 0.5, 0.02);
  close(ratioAt(3, 29), 1.2, 0.05);
});

test('fewestTerms: the alternating harmonic series needs 20 terms for an error below 0.05', () => {
  assert.equal(fewestTerms(1, 0.05), 20);
  assert.equal(fewestTerms(2, 0.005), 14);
});

test('a divergent series stays finite on the slider', () => {
  for (let N = 1; N <= 30; N++) {
    assert.ok(Number.isFinite(partial(3, N)) && Number.isFinite(ratioAt(3, N)) && Number.isFinite(nextTerm(3, N)));
  }
});
