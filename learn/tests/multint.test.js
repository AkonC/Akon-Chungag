// Calculus III, unit 3: double sums, iterated integrals and polar rings, all adding up charge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import unit3, { doubleMidpoint, iterated, ringSum, diskCharge, plateSigma, PLATE, PLATE_Q, fewestCells, fewestRings, DISK } from '../subjects/calc3/unit3.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const plateSum = (m, n) => doubleMidpoint(plateSigma, PLATE.x, PLATE.y, m, n);

test('a constant density 1 over a 2 × 3 rectangle sums to its area', () => {
  assert.ok(near(doubleMidpoint(() => 1, [0, 2], [0, 3], 1, 1), 6));
});

test('iterated integrals: ∫₀¹∫₀² xy dy dx = 1', () => {
  assert.ok(near(iterated((x, y) => x * y, [0, 1], [0, 2]), 1, 1e-6));
});

test('a disk of radius 1 with density 1 holds π', () => {
  assert.ok(near(diskCharge(() => 1, 1), Math.PI, 1e-6));
});

test('the plate holds 26 nC, and its midpoint sum falls short by 4.5/m² + 2/n²', () => {
  assert.ok(near(PLATE_Q, 26));
  assert.ok(near(iterated(plateSigma, PLATE.x, PLATE.y), 26, 1e-5));
  for (const [m, n] of [[1, 1], [3, 2], [7, 4], [10, 10]]) assert.ok(near(plateSum(m, n), 26 - 4.5 / m ** 2 - 2 / n ** 2, 1e-9), `${m} × ${n}`);
});

test('sums converge: 10 × 10 cells and 20 rings are each within 1 %', () => {
  assert.ok(Math.abs(plateSum(10, 10) - PLATE_Q) / PLATE_Q < 0.01);
  const exact = diskCharge(DISK.sigma, DISK.R);
  assert.ok(Math.abs(ringSum(DISK.sigma, DISK.R, 20) - exact) / exact < 0.01);
});

test('the fewest cells and rings for each error target', () => {
  assert.equal(fewestCells(5).cells, 6);
  assert.equal(fewestCells(2).cells, 12);
  assert.equal(fewestCells(1).cells, 24);
  assert.equal(fewestRings(5), 3);
  assert.equal(fewestRings(2), 4);
  assert.equal(fewestRings(0.5), 8);
});

test('the unit has three lessons', () => {
  assert.deepEqual(unit3.lessons.map((l) => l.id), ['calc3-u3-l1', 'calc3-u3-l2', 'calc3-u3-l3']);
});

// The lessons link activecalculus.org/multi/, so they cite its section numbers (the 2021
// source said §10.x and §11.x; the site now says §11.x and §12.x).
test('Calc III cites Active Calculus – Multivariable by the linked site\'s section numbers', async () => {
  const { subjects } = await import('../subjects/index.js');
  const LIVE = {
    'Linearization: Tangent Planes and Differentials': '11.6', 'Directional Derivatives and the Gradient': '11.8',
    'Optimization': '11.10', 'Double Riemann Sums and Double Integrals over Rectangles': '12.2',
    'Iterated Integrals': '12.3', 'Applications of Double Integrals': '12.5', 'Double Integrals in Polar Coordinates': '12.6',
  };
  const cited = subjects.find((s) => s.id === 'calc3').units.flatMap((u) => u.lessons).flatMap((l) => l.sources)
    .filter((s) => s.title.includes('Active Calculus'));
  assert.ok(cited.length >= 7);
  for (const { where } of cited) {
    const [, num, title] = where.match(/^§([\d.]+) ([^(]+?)(?: \(|$)/);
    assert.equal(num, LIVE[title], where);
  }
});
