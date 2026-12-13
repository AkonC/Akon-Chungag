import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solveDC } from '../js/solver.js';
import { network, thevenin, norton } from '../subjects/ca/unit4.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

test('the network: V_th = 8 V open, 6 V across 6 kΩ, 4 mA into a short', () => {
  assert.ok(near(solveDC(network({ RL: 6000 })).v.A, 6));
  assert.ok(near(solveDC(network({ RL: 6000, load: false })).v.A, 8));
  const shorted = solveDC(network({ RL: 6000, short: true }));
  assert.ok(near(shorted.i.SS, 0.004));
  assert.ok(near(shorted.v.A, 0));
});

test('the network, its Thevenin and its Norton equivalents agree for every load on the grid', () => {
  for (let RL = 500; RL <= 20000; RL += 500) {
    const vNet = solveDC(network({ RL })).v.A;
    assert.ok(near(solveDC(thevenin(RL)).v.A, vNet), `Thevenin at ${RL}`);
    assert.ok(near(solveDC(norton(RL)).v.A, vNet), `Norton at ${RL}`);
    assert.ok(near(solveDC(norton(RL)).i.RL, vNet / RL), `Norton load current at ${RL}`);
  }
});
