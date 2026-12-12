import test from 'node:test';
import assert from 'node:assert/strict';
import unit2, { softmax, crossEntropy, confusion, metrics } from '../subjects/ai/unit2.js';

const closeAll = (a, b, tol = 1e-4) => b.forEach((x, k) => assert.ok(Math.abs(a[k] - x) < tol, `${a} ≠ ${b}`));

test('softmax of equal scores gives equal probabilities', () => {
  closeAll(softmax([0, 0, 0]), [1 / 3, 1 / 3, 1 / 3]);
});

test('softmax of large scores matches the small ones, with no overflow', () => {
  closeAll(softmax([1, 2, 3]), [0.0900, 0.2447, 0.6652]);
  const big = softmax([1001, 1002, 1003]);
  assert.ok(big.every(Number.isFinite));
  closeAll(big, [0.0900, 0.2447, 0.6652]);
});

test('crossEntropy is −ln p', () => {
  assert.equal(crossEntropy(1), 0);
  assert.ok(Math.abs(crossEntropy(0.5) - Math.LN2) < 1e-12);
});

test('confusion counts a score equal to the threshold as positive', () => {
  const pts = [{ s: 0.5, y: 1 }, { s: 0.5, y: 0 }, { s: 0.2, y: 1 }, { s: 0.1, y: 0 }];
  assert.deepEqual(confusion(pts, 0.5), { tp: 1, fp: 1, fn: 1, tn: 1 });
});

test('metrics reports 0, not NaN, when nothing is predicted positive', () => {
  assert.deepEqual(metrics({ tp: 0, fp: 0, fn: 3, tn: 7 }), { accuracy: 0.7, precision: 0, recall: 0 });
});

test('the confusion-matrix question asks for a decimal, since the checker cannot read 85%', () => {
  const step = unit2.lessons[2].steps.find((s) => s.type === 'numeric');
  const v = { c: { tp: 40, fp: 10, fn: 5, tn: 45 }, w: { k: 'accuracy', how: () => '' } };
  assert.match(step.text(v), /as a decimal/);
});
