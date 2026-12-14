import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cycles, bubbles, branchCPI, cacheRun, strideAddrs, pairAddrs, amat } from '../subjects/arch/unit5.js';

test('pipelined cycles: k + n − 1, against n·k without overlap', () => {
  assert.equal(cycles(9, 5, true), 13);
  assert.equal(cycles(3, 4, false), 12);
  for (const k of [3, 4, 5, 6]) assert.equal(cycles(1, k, true), k, 'one instruction still takes k cycles');
});

test('bubbles: 2, 1, 0 as the gap grows; none with forwarding', () => {
  assert.deepEqual([0, 1, 2, 3].map((g) => bubbles(g, false)), [2, 1, 0, 0]);
  assert.deepEqual([0, 1, 2, 3].map((g) => bubbles(g, true)), [0, 0, 0, 0]);
});

test('branch CPI is exact at the 95 % boundary', () => {
  assert.equal(branchCPI(0.2, 95, 3), 1 + (0.2 * 5 * 3) / 100);
  assert.ok(branchCPI(0.2, 95, 3) <= 1.03 + 1e-12);
  assert.ok(branchCPI(0.2, 90, 3) > 1.03 + 1e-12);
  assert.equal(branchCPI(0.2, 100, 3), 1);
});

test('unit stride hits 15 of 16; stride 4 hits 3 of 4; stride 16 never hits', () => {
  const rate = (s) => cacheRun(strideAddrs(s), 64, 64).rate;
  assert.equal(rate(1), 0.9375);
  assert.equal(rate(4), 0.75);
  assert.equal(rate(16), 0);
});

test('two arrays a whole cache size apart thrash; any other start does not', () => {
  const rate = (b) => cacheRun(pairAddrs(b), 8, 64).rate;
  assert.equal(rate(1024), 0);
  assert.equal(rate(1536), 0);
  assert.equal(rate(1152), 0.9375);
  assert.equal(rate(256), 0.9375);
});

test('average access time weighs the hit and the miss', () => {
  assert.ok(Math.abs(amat(0.95, 1, 80) - 4.95) < 1e-12);
  assert.equal(amat(1, 2, 100), 2);
});
