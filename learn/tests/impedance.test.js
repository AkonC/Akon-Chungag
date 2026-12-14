import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Complex } from '../js/complex.js';
import { simState, controlGrid, startCtrl } from '../js/sim-state.js';
import { xL, xC, zSeries, zParallel, divider, reactSim, seriesSim, nodeSim, REACT_TASKS, LAG_TASKS, NODE_TASKS, reactHit, lagHit, nodeHit } from '../subjects/ca/unit8.js';

const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const j = (x) => new Complex(0, x);

// Every control setting of a one-slider sim, with its state.
const settings = (sim) => controlGrid(sim.controls[0]).map((x) => {
  const ctrl = { ...startCtrl(sim.controls), [sim.controls[0].id]: x };
  return { ctrl, s: simState(sim, ctrl, {}) };
});
const start = (sim) => { const ctrl = startCtrl(sim.controls); return { ctrl, s: simState(sim, ctrl, {}) }; };

test('reactance: X_L = ωL grows with ω, X_C = 1/(ωC) shrinks', () => {
  assert.ok(close(xL(1000, 0.04), 40));
  assert.ok(close(xC(1000, 25e-6), 40));
  assert.ok(close(xL(2000, 0.04), 2 * xL(1000, 0.04)));
  assert.ok(close(xC(2000, 25e-6), xC(1000, 25e-6) / 2));
});

test('impedances combine like resistors, with complex arithmetic', () => {
  const z = zSeries(150, j(200), j(-100));
  assert.ok(close(z.re, 150) && close(z.im, 100));
  assert.ok(close(zParallel(300, j(400)).abs(), 240));
  assert.ok(close(zParallel(300, j(400)).argDeg(), 36.86989764584402));
  const v = divider(10, 400, j(300));
  assert.ok(close(v.abs(), 6) && close(v.argDeg(), 53.13010235415598));
});

test('the reactance sim: X_L = X_C only at ω = 1000 rad/s, and every task target sits on its grid', () => {
  const met = settings(reactSim).filter(({ s }) => close(s.XL, s.XC, 1e-6)).map(({ ctrl }) => ctrl.w);
  assert.deepEqual(met, [1000]);
  for (const task of REACT_TASKS) {
    assert.equal(settings(reactSim).filter(({ s }) => reactHit(s, task)).length, 1, JSON.stringify(task));
    assert.equal(reactHit(start(reactSim).s, task), false);
  }
});

test('the series R–L sim: 8 V across R only at R = 400 Ω, and each lag target on its grid', () => {
  const met = settings(seriesSim).filter(({ s }) => close(s.i.R1.abs() * 400, 8, 1e-6) && close(s.vd.R1.abs(), 8, 1e-6)).map(({ ctrl }) => ctrl.R);
  assert.deepEqual(met, [400]);
  for (const R of LAG_TASKS) {
    assert.deepEqual(settings(seriesSim).filter(({ s }) => lagHit(s, R)).map(({ ctrl }) => ctrl.R), [R]);
    assert.equal(lagHit(start(seriesSim).s, R), false);
  }
});

test('the node sim: |v_n| = 4.8 V at C = 1.5 µF, and each lag target on its grid', () => {
  const at = settings(nodeSim).find(({ ctrl }) => ctrl.C === 1.5e-6).s.v.n;
  assert.ok(close(at.abs(), 4.8, 1e-9) && close(at.argDeg(), -36.86989764584402));
  for (const C of NODE_TASKS) {
    assert.deepEqual(settings(nodeSim).filter(({ s }) => nodeHit(s, C)).map(({ ctrl }) => ctrl.C), [C]);
    assert.equal(nodeHit(start(nodeSim).s, C), false);
  }
});
