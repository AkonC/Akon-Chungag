import test from 'node:test';
import assert from 'node:assert/strict';
import { tracesBetween, ring, worstRing, minSpacing } from '../subjects/pcb/unit4.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b} (±${tol})`);

test('two traces fit a 0.84 mm gap at 0.15/0.15', () => {
  assert.equal(tracesBetween(0.84, 0.15, 0.15), 2);
});

test('an exact fit counts: 3 traces of 0.1 with 4 spaces of 0.1 fill 0.7 mm', () => {
  assert.equal(tracesBetween(0.7, 0.1, 0.1), 3);
});

test('a gap narrower than one clearance fits no trace, never a negative count', () => {
  assert.equal(tracesBetween(0.1, 0.2, 0.25), 0);
  assert.equal(tracesBetween(0.5, 0.25, 0.25), 0); // one trace needs 0.25 + 2 × 0.25 = 0.75
  assert.equal(tracesBetween(0, 0.1, 0.1), 0);
});

test('the annular ring and its worst side', () => {
  close(ring(1.6, 0.9), 0.35);
  close(worstRing(1.6, 0.9, 0.1), 0.25);
});

test('a drill as big as the pad leaves no ring and fails, never NaN', () => {
  close(ring(1, 1), 0);
  assert.ok(worstRing(1, 1, 0.1) < 0);
  assert.ok(worstRing(1, 1.2, 0) < 0);
  assert.ok(Number.isFinite(worstRing(1, 1.2, 0.2)));
});

test('clearance table', () => {
  const rows = [[30, 0.05], [31, 0.13], [100, 0.13], [101, 0.4], [300, 0.4], [301, 0.8], [600, 1.105]];
  for (const [v, mm] of rows) close(minSpacing(v), mm);
});

test('the clearance is 0.8 mm at exactly 500 V and rises from there', () => {
  close(minSpacing(500), 0.8);
  assert.ok(minSpacing(525) > 0.8);
  close(minSpacing(525), 0.8 + 25 * 0.00305);
  for (let v = 0; v < 1000; v += 25) assert.ok(minSpacing(v + 25) >= minSpacing(v), `${v} V`);
});
