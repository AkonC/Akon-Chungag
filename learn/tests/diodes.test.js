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
