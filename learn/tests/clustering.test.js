import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POINTS, STARTS, dist, nearest, assign, centroids, kmeansSteps, objective, bestObjective } from '../subjects/ai/unit5.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;

test('distance, and the nearest centre (a tie goes to the first)', () => {
  assert.equal(dist([1, 2], [4, 6]), 5);
  assert.equal(nearest([5, 5], [[0, 0], [9, 9], [5, 6]]), 2);
  assert.equal(nearest([2, 0], [[0, 0], [4, 0]]), 0, 'equally far: the lower index wins');
  assert.deepEqual(assign([[0, 0], [9, 9]], [[1, 1], [8, 8]]), [0, 1]);
});

test('a centroid is the average of its cluster; an empty cluster keeps its centre', () => {
  const pts = [[1, 1], [3, 1], [2, 4], [8, 8]];
  const cs = centroids(pts, [0, 0, 0, 1], [[0, 0], [5, 5], [7, 1]]);
  assert.deepEqual(cs[0], [2, 2]);
  assert.deepEqual(cs[1], [8, 8]);
  assert.deepEqual(cs[2], [7, 1], 'no points: no NaN, it stays put');
});

test('objective: the average squared distance to each point\'s own centroid', () => {
  const pts = [[1, 1], [3, 1], [6, 5]];
  assert.ok(near(objective(pts, [[2, 1], [6, 5]], [0, 0, 1]), 2 / 3));
});

test('k-means from the corner converges: the last step moves no point', () => {
  const run = kmeansSteps(POINTS, [[0, 0], [1, 0], [0, 1]]);
  assert.deepEqual(run.map((s) => s.changed), [15, 3, 2, 0]);
  const last = run.at(-1);
  assert.ok(near(objective(POINTS, last.centres, last.labels), 0.8533333333333333));
});

test('start 1 ends in a worse clustering than the best start', () => {
  const ends = STARTS.map((idx) => {
    const last = kmeansSteps(POINTS, idx.map((i) => POINTS[i])).at(-1);
    return objective(POINTS, last.centres, last.labels);
  });
  const best = Math.min(...ends);
  assert.ok(near(best, 0.8533333333333333));
  assert.ok(ends[0] > best + 5);
  assert.equal(ends.filter((e) => near(e, best)).length, 3);
});

test('the elbow is at k = 3: a big drop before it, a small one after', () => {
  const obj = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => bestObjective(POINTS, k));
  for (let k = 1; k < 8; k++) assert.ok(obj[k] <= obj[k - 1] + 1e-12, `k = ${k + 1} is no worse`);
  const drop = (k) => obj[k - 2] - obj[k - 1]; // from k − 1 to k
  assert.ok(drop(3) > 5 * drop(4));
  assert.ok(drop(2) > 5 * drop(4));
  assert.ok(near(obj[2], 0.8533333333333333));
});
