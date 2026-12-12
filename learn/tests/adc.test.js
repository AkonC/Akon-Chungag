import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adcCode, resolution, alias } from '../subjects/emb/unit3.js';

test('an n-bit ADC codes 0 … 2ⁿ − 1, Valvano style (Vin × (2ⁿ − 1) / Vref, rounded)', () => {
  assert.equal(adcCode(0, 10, 3.3), 0);
  assert.equal(adcCode(3.3, 10, 3.3), 1023, 'full scale is 2ⁿ − 1, not 2ⁿ');
  assert.equal(adcCode(3.3, 12, 3.3), 4095);
  assert.equal(adcCode(1.0, 12, 3.3), 1241); // 1240.9
  assert.equal(adcCode(1.2, 10, 5), 246); // 245.5…
  assert.equal(adcCode(4.0, 10, 3.3), 1023, 'above the range it pins at the top code');
  assert.equal(adcCode(-0.2, 10, 3.3), 0, 'below 0 it pins at 0');
});

test('resolution: the input change worth one code (3.3 V / 4095 ≈ 0.81 mV)', () => {
  assert.ok(Math.abs(resolution(12, 3.3) - 0.000806) < 1e-6);
  assert.ok(Math.abs(resolution(3, 3.3) - 3.3 / 7) < 1e-12);
});

test('alias: the frequency the samples seem to have', () => {
  assert.equal(alias(900, 2000), 900, 'below fs/2 nothing changes');
  assert.equal(alias(1500, 2000), 500);
  assert.equal(alias(1900, 2000), 100);
  assert.equal(alias(2100, 2000), 100);
});
