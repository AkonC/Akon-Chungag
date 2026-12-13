// Digital Logic unit 4: the counters and the Moore machine are real sequential circuits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, validateLogic } from '../js/logic.js';
import { counter2, mod3, heldMachine, flipFlopsFor, modOut } from '../subjects/logic/unit4.js';

// One clock pulse (CLK down, then up) with the other inputs at `ins`; returns the new state.
const pulse = (c, s, ins = {}) => evaluate(c, { ...ins, CLK: true }, evaluate(c, { ...ins, CLK: false }, s));
const count = (s) => 2 * s.q1 + s.q0;

test('the 2-bit counter counts 1 2 3 0 on four clock pulses', () => {
  const c = counter2();
  let s = evaluate(c, {}, null);
  assert.equal(count(s), 0);
  const seen = [];
  for (let k = 0; k < 4; k++) { s = pulse(c, s); seen.push(count(s)); }
  assert.deepEqual(seen, [1, 2, 3, 0]);
});

test('the mod-3 counter counts 1 2 0, and a power-up at 3 goes to 2', () => {
  const c = mod3();
  let s = evaluate(c, {}, null);
  const seen = [];
  for (let k = 0; k < 3; k++) { s = pulse(c, s); seen.push(count(s)); }
  assert.deepEqual(seen, [1, 2, 0]);
  const three = evaluate(mod3(1, 1), {}, null);
  assert.equal(count(three), 3);
  assert.equal(count(pulse(mod3(1, 1), three)), 2);
});

test('the Moore machine turns on after two clocks of X = 1 and only then', () => {
  const run = (xs, q1 = 0, q0 = 0) => {
    const c = heldMachine(q1, q0);
    let s = evaluate(c, {}, null);
    const states = [];
    for (const x of xs) { s = pulse(c, s, { X: x === 1 }); states.push(`${s.F1}${s.F0}${s.held}`); }
    return states;
  };
  // states as q1 q0 held: IDLE 00, ONE 01, HELD 11
  assert.deepEqual(run([1, 1, 1]), ['010', '111', '111']); // IDLE → ONE → HELD → HELD
  assert.deepEqual(run([1, 0]), ['010', '000']); // a 0 sends it back to IDLE
  assert.deepEqual(run([1, 1, 0]), ['010', '111', '000']);
  assert.deepEqual(run([1], 1, 0), ['010']); // the unused code 10 leaves at the next clock
  assert.deepEqual(run([0], 1, 0), ['000']);
});

test('every circuit in the unit can be drawn and evaluated', () => {
  for (const c of [counter2(), mod3(), mod3(1, 1), heldMachine(), heldMachine(1, 0)]) assert.deepEqual(validateLogic(c), []);
});

test('flip-flops for a mod-N counter, and its output frequency', () => {
  assert.deepEqual([2, 3, 4, 5, 10, 12, 16].map(flipFlopsFor), [1, 2, 2, 3, 4, 4, 4]);
  assert.equal(modOut(48000, 12), 4000);
});
