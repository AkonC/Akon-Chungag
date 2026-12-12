import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solveDC } from '../js/solver.js';
import { tCircuit } from '../subjects/ca/unit3.js';

const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

test('node-voltage: V2 = 4 V puts node n at 5 V', () => {
  assert.ok(close(solveDC(tCircuit({ V2: 4 })).v.n, 5));
});

test('superposition: each source alone adds up to both together, across the V2 grid', () => {
  for (let k = 0; k <= 24; k++) {
    const V2 = k / 2;
    const both = solveDC(tCircuit({ V2 })).v.n;
    const one = solveDC(tCircuit({ V2, on2: false })).v.n;
    const two = solveDC(tCircuit({ V2, on1: false })).v.n;
    assert.ok(close(both, one + two), `V2 = ${V2}`);
  }
});

test('mesh: V2 = 9 V and R3 = 6 kΩ leave V2 carrying nothing', () => {
  assert.equal(solveDC(tCircuit({ V2: 9, R3: 6000 })).i.R2, 0);
});

test('mesh: the shared resistor carries I1 − I2 for every R3 on the grid', () => {
  for (let k = 1; k <= 20; k++) {
    const s = solveDC(tCircuit({ V2: 9, R3: 500 * k }));
    assert.ok(close(s.i.R3, s.i.R1 - s.i.R2, 1e-9), `R3 = ${500 * k}`);
  }
});
