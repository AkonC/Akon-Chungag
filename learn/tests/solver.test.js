import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solve, solveDC, solveAC, solveCircuit } from '../js/solver.js';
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

// An op amp with no feedback is a comparator: it skips the linear mode (which has no solution
// without feedback) and sits on whichever rail its inputs point to.
const comparator = (vplus, vminus) => ({ elements: [
  V('VP', 'p', 'gnd', vplus), V('VM', 'm', 'gnd', vminus), R('RL', 'out', 'gnd', 1000),
  { id: 'U1', type: 'OA', plus: 'p', minus: 'm', out: 'out', lo: 0, hi: 5, comparator: true }] });

test('a comparator sits on the rail its inputs point to', () => {
  const hi = solveDC(comparator(1.5, 1.2));
  assert.equal(hi.mode.U1, 'high');
  assert.ok(near(hi.v.out, 5));
  const lo = solveDC(comparator(1.5, 1.8));
  assert.equal(lo.mode.U1, 'low');
  assert.ok(near(lo.v.out, 0));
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

// ---- npn BJT ----
// V_CC 9 V → R_C 470 Ω → collector; V_in → R_B 10 kΩ → base; emitter to ground; β = 100.
const bjtSwitch = (vin, beta = 100) => ({ elements: [
  { id: 'VCC', type: 'V', n1: 'vcc', n2: 'gnd', value: 9 },
  { id: 'RC', type: 'R', n1: 'vcc', n2: 'c', value: 470 },
  { id: 'VIN', type: 'V', n1: 'in', n2: 'gnd', value: vin },
  { id: 'RB', type: 'R', n1: 'in', n2: 'b', value: 10000 },
  { id: 'Q1', type: 'Q', c: 'c', b: 'b', e: 'gnd', beta } ] });

test('BJT in cutoff: below 0.7 V of base drive nothing flows', () => {
  const s = solveDC(bjtSwitch(0.5));
  assert.equal(s.mode.Q1, 'cutoff');
  assert.equal(s.i.Q1, 0);
  assert.equal(s.i['Q1.b'], 0);
  assert.ok(close(s.vd.Q1, 9));
});

test('BJT in the active region: I_C = β·I_B', () => {
  const s = solveDC(bjtSwitch(1.5));
  assert.equal(s.mode.Q1, 'active');
  assert.ok(close(s.i['Q1.b'], 0.08e-3));
  assert.ok(close(s.i.Q1, 8e-3));
  assert.ok(close(s.vd['Q1.b'], 0.7));
  assert.ok(close(s.vd.Q1, 9 - 8e-3 * 470));
  assert.ok(close(s.p.Q1 + s.p['Q1.b'], s.vd.Q1 * 8e-3 + 0.7 * 0.08e-3));
});

test('BJT in saturation: V_CE = 0.2 V and the load sets I_C', () => {
  const s = solveDC(bjtSwitch(4));
  assert.equal(s.mode.Q1, 'saturation');
  assert.ok(close(s.vd.Q1, 0.2));
  assert.ok(close(s.i.Q1, 8.8 / 470));
  assert.ok(close(s.i['Q1.b'], 3.3e-4));
});

test('BJT never goes below V_CE(sat) or above β·I_B across the base-drive range', () => {
  for (let k = 0; k <= 40; k++) {
    const s = solveDC(bjtSwitch(k / 10));
    assert.ok(s.vd.Q1 >= 0.2 - 1e-9, `V_CE at ${k / 10} V`);
    assert.ok(s.i.Q1 <= 100 * s.i['Q1.b'] + 1e-12, `I_C at ${k / 10} V`);
    assert.ok(s.i.Q1 >= 0 && s.i['Q1.b'] >= 0);
  }
});

test('BJT voltage-divider bias solves with the base current included', () => {
  const s = solveDC({ elements: [
    { id: 'VCC', type: 'V', n1: 'vcc', n2: 'gnd', value: 12 },
    { id: 'R1', type: 'R', n1: 'vcc', n2: 'b', value: 17000 },
    { id: 'R2', type: 'R', n1: 'b', n2: 'gnd', value: 4700 },
    { id: 'RC', type: 'R', n1: 'vcc', n2: 'c', value: 2200 },
    { id: 'RE', type: 'R', n1: 'e', n2: 'gnd', value: 1000 },
    { id: 'Q1', type: 'Q', c: 'c', b: 'b', e: 'e', beta: 150 } ] });
  assert.equal(s.mode.Q1, 'active');
  assert.ok(Math.abs(s.vd.Q1 - 6.095) < 1e-3, `V_CE ${s.vd.Q1}`);
  assert.ok(close(s.i.RE, s.i.Q1 + s.i['Q1.b']));
});

test('BJT in cutoff with its collector fed only through an LED solves to zero', () => {
  const s = solveDC({ elements: [
    { id: 'VCC', type: 'V', n1: 'vcc', n2: 'gnd', value: 9 },
    { id: 'RC', type: 'R', n1: 'vcc', n2: 'k', value: 470 },
    { id: 'D1', type: 'D', n1: 'k', n2: 'c', vf: 2 },
    { id: 'Q1', type: 'Q', c: 'c', b: 'b', e: 'gnd', beta: 100 },
    { id: 'RB', type: 'R', n1: 'b', n2: 'gnd', value: 10000 } ] });
  assert.equal(s.mode.Q1, 'cutoff');
  assert.equal(s.i.Q1, 0);
  assert.equal(s.i.D1, 0);
});

test('an LED behind an open switch solves: no current, and the gap takes the rest', () => {
  const s = solveDC({ elements: [
    { id: 'VCC', type: 'V', n1: 'vcc', n2: 'gnd', value: 9 },
    { id: 'RC', type: 'R', n1: 'vcc', n2: 'k', value: 470 },
    { id: 'D1', type: 'D', n1: 'k', n2: 'c', vf: 2 },
    { id: 'S1', type: 'S', n1: 'c', n2: 'gnd', closed: false } ] });
  assert.equal(s.i.D1, 0);
  assert.equal(s.i.RC, 0);
  assert.ok(close(s.vd.S1, 7));
});

// ---- Stage 24: capacitors and inductors at DC ----
test('a capacitor at DC is open: no current, the whole source across it', () => {
  const s = solveDC({ elements: [
    V('V1', 'a', 'gnd', 9), R('R1', 'a', 'b', 1000),
    { id: 'C1', type: 'C', n1: 'b', n2: 'gnd', value: 10e-6 }] });
  assert.equal(s.i.C1, 0);
  assert.equal(s.i.R1, 0);
  assert.ok(near(s.vd.C1, 9));
});

test('an inductor at DC is a short: V/R flows and it drops nothing', () => {
  const s = solveDC({ elements: [
    V('V1', 'a', 'gnd', 6), R('R1', 'a', 'b', 200),
    { id: 'L1', type: 'L', n1: 'b', n2: 'gnd', value: 5e-3 }] });
  assert.ok(near(s.i.L1, 0.03));
  assert.equal(s.vd.L1, 0);
});

test('a node reached only through a capacitor still solves, at 0 A', () => {
  const s = solveDC({ elements: [
    V('V1', 'a', 'gnd', 5), R('R1', 'a', 'x', 100),
    { id: 'C1', type: 'C', n1: 'x', n2: 'y', value: 1e-6 }, R('R2', 'y', 'gnd', 100)] });
  assert.equal(s.i.C1, 0);
  assert.equal(s.v.y, 0);
  assert.ok(near(s.v.x, 5));
});

test('a capacitor or inductor needs a value above 0', () => {
  for (const type of ['C', 'L']) {
    assert.throws(() => solveDC({ elements: [V('V1', 'a', 'gnd', 5), R('R1', 'a', 'b', 100), { id: 'X1', type, n1: 'b', n2: 'gnd', value: 0 }] }), /must be > 0/);
  }
});

// ---- Stage 25: the AC steady state ----
const at = (z, mag, deg) => near(z.abs(), mag) && Math.abs(z.argDeg() - deg) < 0.01;

test('AC series R–L: the current lags, and 8 V and 6 V make 10 V as phasors', () => {
  const s = solveAC({ omega: 1000, elements: [
    V('V1', 'a', 'gnd', 10), R('R1', 'a', 'b', 400), { id: 'L1', type: 'L', n1: 'b', n2: 'gnd', value: 0.3 }] });
  assert.equal(s.omega, 1000);
  assert.ok(at(s.i.R1, 0.02, -36.8699), `i = ${s.i.R1.abs()}∠${s.i.R1.argDeg()}`);
  assert.ok(at(s.vd.L1, 6, 53.1301));
  assert.ok(near(s.vd.R1.abs(), 8));
  assert.ok(at(s.i.L1, 0.02, -36.8699));
});

test('AC capacitor: jωC in parallel with a resistor at a node', () => {
  const s = solveAC({ omega: 1000, elements: [
    V('V1', 'a', 'gnd', 12), R('R1', 'a', 'n', 1000), R('R2', 'n', 'gnd', 1000),
    { id: 'C1', type: 'C', n1: 'n', n2: 'gnd', value: 1.5e-6 }] });
  assert.ok(at(s.v.n, 4.8, -36.8699), `v = ${s.v.n.abs()}∠${s.v.n.argDeg()}`);
  assert.ok(at(s.i.C1, 4.8 * 1.5e-3, 53.1301));
});

test('an AC source takes a phase in degrees', () => {
  const s = solveAC({ omega: 500, elements: [{ id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 5, phase: 90 }, R('R1', 'a', 'gnd', 100)] });
  assert.ok(at(s.i.R1, 0.05, 90));
});

test('AC needs ω > 0 and only linear parts', () => {
  const loop = [V('V1', 'a', 'gnd', 5), R('R1', 'a', 'gnd', 100)];
  for (const omega of [0, -5, NaN]) assert.throws(() => solveAC({ omega, elements: loop }), /omega/);
  assert.throws(() => solveAC({ omega: 100, elements: [V('V1', 'a', 'gnd', 5), R('R1', 'a', 'b', 100),
    { id: 'D1', type: 'D', n1: 'b', n2: 'gnd', vf: 0.7 }] }), /D1: no AC model/);
});

test('solveCircuit picks AC when the circuit names omega, DC otherwise', () => {
  const parts = [V('V1', 'a', 'gnd', 9), R('R1', 'a', 'b', 1000), { id: 'C1', type: 'C', n1: 'b', n2: 'gnd', value: 1e-6 }];
  const dc = solveCircuit({ elements: parts });
  assert.equal(dc.i.C1, 0);
  const ac = solveCircuit({ omega: 1000, elements: parts });
  assert.ok(ac.i.C1 instanceof Complex);
  assert.ok(at(ac.i.C1, 9 / Math.hypot(1000, 1000), 45));
});
