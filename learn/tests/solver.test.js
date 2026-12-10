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

// ---- Stage 4: switches, LEDs, op amps, scaled threshold ----
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const V = (id, n1, n2, value) => ({ id, type: 'V', n1, n2, value });
const R = (id, n1, n2, value) => ({ id, type: 'R', n1, n2, value });

test('huge resistances solve', () => {
  const s = solveDC({ elements: [V('V1', 'a', 'gnd', 10), R('R1', 'a', 'm', 1e13), R('R2', 'm', 'gnd', 1e13)] });
  assert.ok(near(s.v.m, 5), `midpoint ${s.v.m}`);
});

test('switch closed carries current, open carries none', () => {
  const loop = (closed) => ({ elements: [
    V('V1', 'a', 'gnd', 9), { id: 'S1', type: 'S', n1: 'a', n2: 'b', closed }, R('R1', 'b', 'gnd', 1000)] });
  const on = solveDC(loop(true));
  assert.ok(near(on.i.S1, 0.009) && near(on.i.R1, 0.009));
  assert.equal(on.mode.S1, 'closed');
  const off = solveDC(loop(false));
  assert.equal(off.i.S1, 0);
  assert.ok(Math.abs(off.i.R1) < 1e-15);
  assert.equal(off.mode.S1, 'open');
});

const ledLoop = (v, { reversed = false, closed = true, r = 150 } = {}) => ({ elements: [
  reversed ? V('V1', 'gnd', 'a', v) : V('V1', 'a', 'gnd', v),
  { id: 'S1', type: 'S', n1: 'a', n2: 'b', closed },
  R('R1', 'b', 'c', r),
  { id: 'D1', type: 'D', n1: 'c', n2: 'gnd', vf: 2 }] });

test('LED lights forward with vf drop', () => {
  const s = solveDC(ledLoop(5));
  assert.ok(near(s.i.D1, 0.02), `i ${s.i.D1}`);
  assert.ok(near(s.vd.D1, 2));
  assert.equal(s.mode.D1, 'on');
});

test('LED reversed or under vf stays dark', () => {
  for (const s of [solveDC(ledLoop(5, { reversed: true })), solveDC(ledLoop(1.5))]) {
    assert.equal(s.i.D1, 0);
    assert.equal(s.mode.D1, 'off');
    assert.ok(Math.abs(s.i.R1) < 1e-15);
  }
});

test('open switch in an LED loop solves', () => {
  const s = solveDC(ledLoop(9, { closed: false, r: 330 }));
  assert.equal(s.i.D1, 0);
  assert.equal(s.i.S1, 0);
  assert.ok(Math.abs(s.i.R1) < 1e-15);
  assert.equal(s.mode.D1, 'off');
});

const inverting = (vin, rf) => ({ elements: [
  V('V1', 'in', 'gnd', vin), R('Ri', 'in', 'n', 1000), R('Rf', 'n', 'out', rf),
  { id: 'U1', type: 'OA', plus: 'gnd', minus: 'n', out: 'out', lo: -12, hi: 12 }] });

test('inverting op amp', () => {
  const s = solveDC(inverting(1, 2000));
  assert.ok(near(s.v.out, -2));
  assert.ok(Math.abs(s.v.n) < 1e-12);
  assert.equal(s.mode.U1, 'linear');
  assert.ok(near(s.vd.U1, -2));
  assert.ok(near(s.i.U1, 0.001), `current into the output pin ${s.i.U1}`); // 1 mA flows Ri → Rf → into the output
});

test('op amp clips at the rail', () => {
  const lo = solveDC(inverting(2, 10000));
  assert.ok(near(lo.v.out, -12));
  assert.equal(lo.mode.U1, 'low');
  const hi = solveDC(inverting(-2, 10000));
  assert.ok(near(hi.v.out, 12));
  assert.equal(hi.mode.U1, 'high');
});

test('two LEDs in parallel paths: the lower forward voltage takes the current', () => {
  const s = solveDC({ elements: [
    V('V1', 'a', 'gnd', 5), R('R1', 'a', 'n', 100),
    { id: 'Dr', type: 'D', n1: 'n', n2: 'gnd', vf: 1.8 },
    { id: 'Dg', type: 'D', n1: 'n', n2: 'gnd', vf: 2.2 }] });
  assert.equal(s.mode.Dr, 'on');
  assert.equal(s.mode.Dg, 'off');
  assert.ok(near(s.i.Dr, 0.032));
  assert.equal(s.i.Dg, 0);
});

test('a part cut off from current reads exactly zero, not round-off', () => {
  // series bulbs with the second filament broken: bulb 1 and the battery carry nothing
  const s = solveDC({ elements: [V('V1', 'a', 'gnd', 6), R('B1', 'a', 'm', 100),
    { id: 'F2', type: 'S', n1: 'm', n2: 'f', closed: false }, R('B2', 'f', 'gnd', 100)] });
  assert.equal(s.i.B1, 0);
  assert.equal(s.i.V1, 0);
  assert.equal(s.p.B1, 0);
  // and real small currents survive: 10 V across 2e13 Ω is 0.5 pA
  const big = solveDC({ elements: [V('V1', 'a', 'gnd', 10), R('R1', 'a', 'm', 1e13), R('R2', 'm', 'gnd', 1e13)] });
  assert.ok(near(big.i.R1, 5e-13));
});
