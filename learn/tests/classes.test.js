// C++ unit 6 (Classes): the helpers that compute what its programs print.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cppDouble, batteryLevel, ledMillivolts, dividerOut, CAL_TASKS, BATTERY_TASKS, LED_TASKS } from '../subjects/cpp/unit6.js';

const range = (lo, hi, step) => Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, k) => lo + k * step);

test('batteryLevel keeps the charge within 0 to 100 percent', () => {
  assert.equal(batteryLevel([['charge', 45]]), 45);
  assert.equal(batteryLevel([['charge', 70], ['charge', 50]]), 100);
  assert.equal(batteryLevel([['charge', 60], ['charge', 20], ['use', 100]]), 0);
  assert.equal(batteryLevel([['charge', 60], ['use', 25]]), 35);
});

test('ledMillivolts: 3300 mV times the duty, capped at 100 %', () => {
  assert.equal(ledMillivolts(120), 3300);
  assert.equal(ledMillivolts(100), 3300);
  assert.equal(ledMillivolts(50), 1650);
  assert.equal(ledMillivolts(70), 2310);
  assert.equal(ledMillivolts(0), 0);
});

test('dividerOut is vin times the bottom resistor over the total', () => {
  assert.equal(dividerOut(12, 2000, 1000), 4);
  assert.equal(dividerOut(10, 1500, 500), 2.5);
});

test('cppDouble prints a double the way cout does by default', () => {
  assert.equal(cppDouble(2.5), '2.5');
  assert.equal(cppDouble(4), '4');
  assert.equal(cppDouble(1 / 3), '0.333333');
});

test('every sim-task target can be reached on its sliders', () => {
  const offsets = range(-300, 300, 50);
  for (const t of CAL_TASKS) assert.ok(offsets.some((o) => 1200 + o === t), `calibrate to ${t}`);
  const amounts = range(0, 100, 10);
  for (const t of BATTERY_TASKS) {
    assert.ok(amounts.some((c) => amounts.some((u) => batteryLevel([['charge', 60], ['charge', c], ['use', u]]) === t)), `battery at ${t}`);
  }
  const duties = range(0, 150, 10);
  for (const t of LED_TASKS) assert.ok(t === 0 || duties.some((d) => ledMillivolts(d) === t), `LED at ${t} mV`);
});
