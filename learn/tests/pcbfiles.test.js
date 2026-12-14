import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerberCount, protelExt, DRILLS, holeAt, padsAt, placed } from '../subjects/pcb/unit5.js';

test('Gerber files: copper, mask, paste and silk on each outer side, plus each inner copper layer', () => {
  assert.equal(gerberCount(2), 8);
  assert.equal(gerberCount(4), 10);
  assert.equal(gerberCount(6), 12);
});

test('Protel extensions: t or b for the side, then l, s, p or o for the layer', () => {
  assert.equal(protelExt('t', 'l'), '.gtl');
  assert.equal(protelExt('b', 'o'), '.gbo');
  assert.equal(protelExt('t', 's'), '.gts');
  assert.equal(protelExt('b', 'p'), '.gbp');
});

test('the drill listing: a hole is found only exactly under the bit', () => {
  const [first] = DRILLS[0].hits;
  assert.deepEqual(holeAt(...first), { tool: DRILLS[0].tool, d: DRILLS[0].d });
  assert.equal(holeAt(20, 14), null);
  const sizes = DRILLS.map((t) => t.d);
  assert.deepEqual([...sizes].sort((a, b) => a - b), sizes, 'tools listed smallest first');
  const all = DRILLS.flatMap((t) => t.hits.map(String));
  assert.equal(new Set(all).size, all.length, 'no two holes in one place');
});

test('placement: all eight pads land only at the right place and rotation; pin 1 needs the rotation', () => {
  const row = { x: 22, y: 14, rot: 90 };
  assert.deepEqual(placed({ x: 22, y: 14, rot: 90 }, row), { onPads: 8, pin1: true });
  const flipped = placed({ x: 22, y: 14, rot: 270 }, row);
  assert.equal(flipped.onPads, 8, 'the outline is symmetric: turned round it still covers the pads');
  assert.equal(flipped.pin1, false, 'but pin 1 is on the wrong corner');
  assert.equal(placed({ x: 22, y: 14, rot: 0 }, row).onPads, 0);
  assert.ok(placed({ x: 24, y: 14, rot: 90 }, row).onPads < 8, 'one slider step off: some pads miss');
  assert.equal(padsAt(22, 14, 90).length, 8);
});
