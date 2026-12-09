import { test } from 'node:test';
import assert from 'node:assert/strict';
import { polylineLength, pointAt, dotSpeed } from '../js/schematic.js';
import { seriesLoop } from '../js/layouts.js';

test('polyline helpers', () => {
  const pts = [[0, 0], [30, 0], [30, 40]];
  assert.equal(polylineLength(pts), 70);
  assert.deepEqual(pointAt(pts, 50), [30, 20]);
  assert.deepEqual(pointAt(pts, 15), [15, 0]);
  assert.deepEqual(pointAt(pts, 999), [30, 40]);
  assert.deepEqual(pointAt(pts, -5), [0, 0]);
});

test('dotSpeed proportional and capped', () => {
  assert.equal(dotSpeed(0.002, 8000), 16);
  assert.equal(dotSpeed(-0.002, 8000), 16);
  assert.equal(dotSpeed(1, 8000), 160);
  assert.equal(dotSpeed(1e-12, 8000), 0);
});

test('seriesLoop layout references its elements', () => {
  const L = seriesLoop({ load: 'B1', loadDraw: 'bulb' });
  assert.deepEqual(L.parts.map((p) => p.el).sort(), ['B1', 'V1']);
  assert.equal(L.parts.find((p) => p.el === 'B1').draw, 'bulb');
  assert.equal(L.parts.find((p) => p.el === 'V1').draw, 'battery');
  assert.ok(L.wires.length >= 2);
  assert.ok(L.wires.every((w) => w.flow.every((f) => f.el === 'B1' && f.sign === 1)));
});

test('seriesLoop: + terminal and load n1 at the top, wires ordered with the flow', () => {
  const L = seriesLoop();
  const src = L.parts.find((p) => p.el === 'V1'), load = L.parts.find((p) => p.el === 'R1');
  assert.ok(src.a[1] < src.b[1], 'source + (a) is above −');
  assert.ok(load.a[1] < load.b[1], 'load n1 (a) is at the top');
  const starts = L.wires.map((w) => w.pts[0].join(','));
  const ends = L.wires.map((w) => w.pts.at(-1).join(','));
  // current: source + → top wire → load a ... load b → bottom wire → source −
  assert.ok(starts.includes(src.a.join(',')) && ends.includes(load.a.join(',')));
  assert.ok(starts.includes(load.b.join(',')) && ends.includes(src.b.join(',')));
});
