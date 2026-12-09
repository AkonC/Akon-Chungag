import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solve, solveDC } from '../js/solver.js';
import { Complex } from '../js/complex.js';

const close = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));

test("single loop: Ohm's law and signs", () => {
  const s = solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 10 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 5000 } ] });
  assert.ok(close(s.v.a, 10));
  assert.equal(s.v.gnd, 0);
  assert.ok(close(s.i.R1, 0.002));
  assert.ok(close(s.i.V1, -0.002)); // current flows − to + inside the source
  assert.ok(close(s.vd.R1, 10));
  assert.ok(close(s.p.R1, 0.02));
  assert.ok(close(s.p.V1, -0.02));  // delivering power
});

test('voltage divider', () => {
  const s = solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 12 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'b', value: 4000 },
    { id: 'R2', type: 'R', n1: 'b', n2: 'gnd', value: 8000 } ] });
  assert.ok(close(s.v.b, 8));
  assert.ok(close(s.i.R1, 0.001));
});

test('current source into a resistor', () => {
  const s = solveDC({ elements: [
    { id: 'I1', type: 'I', n1: 'gnd', n2: 'a', value: 0.003 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 1000 } ] });
  assert.ok(close(s.v.a, 3));
  assert.ok(close(s.i.I1, 0.003));
  assert.ok(close(s.p.I1, -0.009)); // source delivers 9 mW
});

test('two-source nodal check', () => {
  // 10V -1k- a -2k- gnd, and 1mA injected into a → v(a) = (10/1k + 1m)/(1/1k + 1/2k) = 22/3
  const s = solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 's', n2: 'gnd', value: 10 },
    { id: 'R1', type: 'R', n1: 's', n2: 'a', value: 1000 },
    { id: 'R2', type: 'R', n1: 'a', n2: 'gnd', value: 2000 },
    { id: 'I1', type: 'I', n1: 'gnd', n2: 'a', value: 0.001 } ] });
  assert.ok(Math.abs(s.v.a - 22 / 3) < 1e-9);
});

test("ground can be named '0'", () => {
  const s = solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: '0', value: 5 },
    { id: 'R1', type: 'R', n1: 'a', n2: '0', value: 100 } ] });
  assert.ok(close(s.i.R1, 0.05));
});

test('solve returns complex values', () => {
  const s = solve({ elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 10 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 5000 } ] });
  assert.ok(s.v.a instanceof Complex && s.i.R1 instanceof Complex && s.vd.R1 instanceof Complex);
});

test('errors', () => {
  assert.throws(() => solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 5 },
    { id: 'R1', type: 'R', n1: 'b', n2: 'c', value: 100 } ] }), /cannot be solved/);
  assert.throws(() => solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 5 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 0 } ] }), /must be > 0/);
  assert.throws(() => solveDC({ elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 5 },
    { id: 'V2', type: 'V', n1: 'a', n2: 'gnd', value: 3 } ] }), /cannot be solved/);
});
