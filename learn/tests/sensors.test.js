import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solveDC } from '../js/solver.js';
import { ntcOhms, thermDivider, cellOhms, nightLight, switchPoint, bridge, bridgeOut } from '../subjects/el/unit5.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

test('the thermistor is 10 kΩ at 25 °C and falls when hot', () => {
  assert.ok(near(ntcOhms(25), 10000, 1e-6));
  assert.ok(ntcOhms(40) < ntcOhms(20));
});

test('the divider is mid-scale when the fixed resistor matches the thermistor', () => {
  assert.ok(near(solveDC(thermDivider({ T: 25, r: 10000 })).v.out, 2.5, 1e-9));
  // warmer: the thermistor (on top) drops, so the output across the fixed resistor rises
  assert.ok(solveDC(thermDivider({ T: 40, r: 10000 })).v.out > 2.5);
});

test('the photocell runs from 100 kΩ dark to 1 kΩ in full light', () => {
  assert.ok(near(cellOhms(0), 100000, 1e-6));
  assert.ok(near(cellOhms(100), 1000, 1e-6));
  assert.ok(cellOhms(60) < cellOhms(20));
});

test('the comparator lights the LED only below the switch point', () => {
  assert.ok(near(switchPoint(1.5), 31.6, 0.1));
  assert.ok(solveDC(nightLight({ p: 20, vref: 1.5 })).i.D1 > 1e-3);
  assert.ok(solveDC(nightLight({ p: 40, vref: 1.5 })).i.D1 < 1e-6);
});

test('the bridge reads exactly zero at balance', () => {
  assert.equal(bridgeOut(solveDC(bridge({ rg: 351.5, r3: 351.5 }))), 0);
  assert.equal(bridgeOut(solveDC(bridge({ rg: 350, r3: 350, temp: 40 }))), 0);
});

test('the dummy gauge cancels a temperature change', () => {
  const cold = bridgeOut(solveDC(bridge({ rg: 350.7, temp: 0 })));
  const hot = bridgeOut(solveDC(bridge({ rg: 350.7, temp: 40 })));
  assert.ok(near(cold, 0.0025, 5e-5), `got ${cold}`);
  assert.ok(near(cold, hot, 1e-6));
});

test('the sensor models stay finite and in range at the slider ends', () => {
  for (const T of [0, 60]) assert.ok(ntcOhms(T) > 2000 && ntcOhms(T) < 40000, `T = ${T}`);
  for (const p of [0, 100]) assert.ok(Number.isFinite(solveDC(nightLight({ p, vref: 0.5 })).v.s));
});
