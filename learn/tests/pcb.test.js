import { test } from 'node:test';
import assert from 'node:assert/strict';
import { traceR } from '../subjects/pcb/unit1.js';

test('trace resistance is ρL/(w·t) for copper, with lengths in mm', () => {
  // 1.68e-8 Ω·m × 0.1 m / (1e-3 m × 0.035e-3 m) = 0.048 Ω
  assert.ok(Math.abs(traceR(100, 1, 0.035) - 0.048) < 1e-12);
  assert.ok(Math.abs(traceR(100, 1, 0.070) - 0.024) < 1e-12); // 2 oz copper: twice as thick, half the R
  assert.ok(Math.abs(traceR(200, 0.5) - 0.192) < 1e-12); // 1 oz is the default
});
