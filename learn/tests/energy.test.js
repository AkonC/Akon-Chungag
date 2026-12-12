import test from 'node:test';
import assert from 'node:assert/strict';
import unit2, { G, kinetic, dropSpeed, work } from '../subjects/phys/unit2.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);

test('kinetic energy is ½mv²', () => {
  assert.equal(kinetic(2, 10), 100);
});

test('a drop from h lands at √(2gh), with g = 9.8', () => {
  assert.equal(G, 9.8);
  close(dropSpeed(5), Math.sqrt(98));
});

test('a force at right angles does exactly zero work, not 3e-15', () => {
  assert.equal(work(10, 10, 90), 0);
  close(work(40, 10, 60), 200);
});

test('the drop sim balances K and U at half height only', () => {
  const step = unit2.lessons[1].steps.find((s) => s.type === 'sim');
  const hits = [];
  for (let y = 0; y <= 10; y += 0.5) if (step.goal.check(step.sim.compute({ y }), { y })) hits.push(y);
  assert.deepEqual(hits, [5]);
});
