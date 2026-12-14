import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Complex } from '../js/complex.js';
import { simState, controlGrid, startCtrl } from '../js/sim-state.js';
import { avgPower, complexPower, pf, qCap, capFor, waveSim, triangleSim, pfSim, POWER_TASKS, PF_TASKS, powerHit, pfHit, sourcePower } from '../subjects/ca/unit9.js';

const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

// Every setting of a sim's controls (all combinations), with its state.
function settings(sim) {
  let rows = [startCtrl(sim.controls)];
  for (const c of sim.controls) rows = rows.flatMap((r) => controlGrid(c).map((x) => ({ ...r, [c.id]: x })));
  return rows.map((ctrl) => ({ ctrl, s: simState(sim, ctrl, {}) }));
}
const start = (sim) => simState(sim, startCtrl(sim.controls), {});

test('average power is ½·Vm·Im·cos θ', () => {
  assert.ok(close(avgPower(10, 2, 60), 5));
  assert.ok(close(avgPower(10, 2, 0), 10));
  assert.ok(Math.abs(avgPower(10, 2, 90)) < 1e-12);
});

test('complex power is V times the conjugate of I (rms phasors)', () => {
  const S = complexPower(Complex.fromPolar(120, 0), Complex.fromPolar(5, -30));
  assert.ok(close(S.re, 600 * Math.cos(Math.PI / 6)) && close(S.im, 300));
  assert.ok(close(pf(40, 30), 0.8));
  assert.ok(close(capFor(qCap(230, 100 * Math.PI, 50e-6), 230, 100 * Math.PI), 50e-6));
});

test('the power wave: P = 5 W only at θ = ±60°, and each task on the grid, none at the start', () => {
  assert.deepEqual(settings(waveSim).filter(({ s }) => close(s.P, 5, 1e-9)).map(({ ctrl }) => ctrl.th).sort((a, b) => a - b), [-60, 60]);
  for (const task of POWER_TASKS) {
    assert.ok(settings(waveSim).some(({ s }) => powerHit(s, task)), `θ ${task}`);
    assert.equal(powerHit(start(waveSim), task), false);
  }
});

test('the power triangle: 200 VA at 0.8 lagging only at R = 40 Ω, X = 30 Ω', () => {
  const met = settings(triangleSim).filter(({ s }) => close(s.S, 200, 1e-9) && close(s.pf, 0.8, 1e-9) && s.Q > 0).map(({ ctrl }) => [ctrl.R, ctrl.X]);
  assert.deepEqual(met, [[40, 30]]);
  const s0 = start(triangleSim);
  assert.ok(close(s0.S, 200) && close(s0.pf, 1));
});

test('power-factor correction: the motor alone is about 0.6 lagging; enough C brings it near 1', () => {
  const at = (C) => sourcePower(simState(pfSim, { C }, {}));
  const low = at(2e-6), best = at(50e-6), over = at(80e-6);
  assert.ok(low.pf < 0.62 && low.Q > 0, `start ${low.pf}`);
  assert.ok(best.pf > 0.99);
  assert.ok(over.Q < 0, 'too much C turns it leading');
  assert.ok(close(low.P, best.P, 1e-9), 'the capacitor takes no average power');
  assert.ok(best.I < low.I);
  for (const task of PF_TASKS) {
    assert.ok(settings(pfSim).some(({ s }) => pfHit(s, task)), JSON.stringify(task));
    assert.equal(pfHit(start(pfSim), task), false);
  }
});
