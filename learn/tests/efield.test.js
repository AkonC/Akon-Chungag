// Physics, unit 3: Coulomb's law, the field of point charges (superposition) and the uniform
// field between plates.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import unit3, { K, coulomb, fieldAt, potentialAt, plateField, PAIRS, GAP, nullX, PROBE_X } from '../subjects/phys/unit3.js';

const close = (a, b, rel = 1e-9) => Math.abs(a - b) <= rel * Math.abs(b);

test('Coulomb: two 1 nC charges 1 cm apart push with 8.99×10⁻⁵ N; opposite charges pull', () => {
  assert.ok(close(coulomb(1e-9, 1e-9, 0.01), 8.99e-5, 1e-12));
  assert.ok(coulomb(1e-9, -2e-9, 0.01) < 0);
  assert.equal(K, 8.99e9);
});

test('a 1 nC charge makes 8.99 V/m pointing away from it 1 m off, and 8.99 V there', () => {
  const [ex, ey] = fieldAt([{ q: 1e-9, at: [0, 0] }], [1, 0]);
  assert.ok(close(ex, 8.99) && ey === 0);
  const [nx] = fieldAt([{ q: -1e-9, at: [0, 0] }], [1, 0]);
  assert.ok(nx < 0, 'towards a negative charge');
  assert.ok(close(potentialAt([{ q: 1e-9, at: [0, 0] }], [1, 0]), 8.99));
});

test('100 V across 1 cm is 10 kV/m', () => {
  assert.equal(plateField(100, 0.01), 1e4);
});

test('every charge pair has its null point on the probe grid, where the field cancels', () => {
  for (const [q1, q2] of PAIRS) {
    const x = nullX(q1, q2);
    assert.ok(PROBE_X.some((p) => Math.abs(p - x) < 1e-9), `${q1}, ${q2}: null at ${x} cm is off the grid`);
    const charges = [{ q: q1 * 1e-9, at: [0, 0] }, { q: q2 * 1e-9, at: [GAP / 100, 0] }];
    const one = Math.hypot(...fieldAt(charges.slice(0, 1), [x / 100, 0]));
    assert.ok(Math.hypot(...fieldAt(charges, [x / 100, 0])) <= 1e-9 * one, `${q1}, ${q2}`);
  }
});

test('no probe position sits on a charge', () => {
  assert.ok(PROBE_X.every((x) => x > 0 && x < GAP));
});

test('the unit has three lessons', () => {
  assert.deepEqual(unit3.lessons.map((l) => l.id), ['phys-u3-l1', 'phys-u3-l2', 'phys-u3-l3']);
});
