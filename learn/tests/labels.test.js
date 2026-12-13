// Slider and readout labels are plain text; "R_L" in one is drawn as R with a subscript L.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { subscriptParts, spokenLabel } from '../js/dom.js';

test('an underscore marks a subscript in a label', () => {
  assert.deepEqual(subscriptParts('load R_L'), ['load R', 'L', '']);
  assert.deepEqual(subscriptParts('V_max / V⁺'), ['V', 'max', ' / V⁺']);
  assert.deepEqual(subscriptParts('left wheel u_L'), ['left wheel u', 'L', '']);
  assert.deepEqual(subscriptParts('slope dP/dR_L'), ['slope dP/dR', 'L', '']);
  assert.deepEqual(subscriptParts('E_x'), ['E', 'x', '']);
});

test('a label with no underscore is one plain part', () => {
  assert.deepEqual(subscriptParts('DC voltage'), ['DC voltage']);
  assert.deepEqual(subscriptParts('weight w₁'), ['weight w₁']);
});

test('a screen reader hears the label without the underscore', () => {
  assert.equal(spokenLabel('load R_L'), 'load R L');
  assert.equal(spokenLabel('DC voltage'), 'DC voltage');
});
