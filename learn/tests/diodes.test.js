import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solveDC } from '../js/solver.js';
import { diodeLoop, sharedLeds, ownLeds } from '../subjects/el/unit2.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('a reversed battery (negative setting) leaves the diode blocking with the whole voltage across it', () => {
  const s = solveDC(diodeLoop(-6));
  close(s.i.D1, 0);
  close(s.vd.D1, -6);
});

test('forward-biased, the diode keeps 0.7 V and the resistor takes the rest', () => {
  close(solveDC(diodeLoop(3)).i.D1, 0.023);
});

test('parallel LEDs on one resistor: red (1.8 V) takes all the current, green (2.2 V) stays dark', () => {
  const s = solveDC(sharedLeds(9));
  close(s.i.DR, (9 - 1.8) / 330);
  close(s.i.DG, 0);
});

test('each LED with its own resistor: 340 Ω gives green the same 20 mA as red', () => {
  const s = solveDC(ownLeds(340));
  close(s.i.DR, 0.02);
  close(s.i.DG, 0.02);
});

import { zenerReg, junctionI } from '../subjects/semi/unit2.js';

test('Zener regulator: right at breakdown (13 V) the Zener carries ~0 A and the load sees 12 V', () => {
  const s = solveDC(zenerReg(13));
  close(s.vd.RL, 12, 1e-6);
  assert.ok(Math.abs(s.i.Z1) < 1e-6);
});

test('Zener regulator: at 18 V the Zener takes 50 mA; at 6 V it is off and R_s, R_L just divide', () => {
  close(solveDC(zenerReg(18)).i.Z1, 0.05);
  const off = solveDC(zenerReg(6));
  close(off.i.Z1, 0);
  close(off.vd.RL, (6 * 1200) / 1300);
});

test('junction current: 40 mA in breakdown at −7.2 V; more than 1 mA forward at 0.8 V', () => {
  close(junctionI(-7.2), -0.04, 1e-6);
  assert.ok(junctionI(0.8) > 1e-3);
});
