import test from 'node:test';
import assert from 'node:assert/strict';
import { boostOut, invertOut } from '../subjects/power/unit2.js';
import { formatValue } from '../js/answer.js';

test('a boost converter at D = 0.75 turns 12 V into 48 V', () => {
  assert.ok(Math.abs(boostOut(12, 0.75) - 48) < 1e-9);
});

test('an inverting buck-boost at D = 0.6 turns 12 V into −18 V', () => {
  assert.ok(Math.abs(invertOut(12, 0.6) + 18) < 1e-9);
});

test('an inverting buck-boost at D = 0 gives +0, which reads "0 V" with no minus sign', () => {
  assert.ok(Object.is(invertOut(12, 0), 0));
  assert.ok(!formatValue(invertOut(12, 0), 'V').includes('-'));
  assert.ok(!formatValue(invertOut(12, 0), 'V').includes('−'));
});
