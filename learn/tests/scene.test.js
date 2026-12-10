import { test } from 'node:test';
import assert from 'node:assert/strict';
import { niceTicks, plot, validateScene } from '../js/scene.js';
import { controlGrid, simState, startCtrl } from '../js/sim-state.js';

test('niceTicks picks 1-2-5 steps inside the range', () => {
  assert.deepEqual(niceTicks(0, 10, 6), [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(niceTicks(-4, 4, 9), [-4, -3, -2, -1, 0, 1, 2, 3, 4]);
  assert.deepEqual(niceTicks(0, 2.5, 6), [0, 0.5, 1, 1.5, 2, 2.5]);
  assert.deepEqual(niceTicks(-0.5, 3.5, 5), [0, 1, 2, 3]);
});

test('niceTicks uses the finest step that fits, counting only ticks inside the range', () => {
  assert.deepEqual(niceTicks(-4.5, 4.5, 5), [-4, -2, 0, 2, 4]);
  assert.deepEqual(niceTicks(-6.75, 6.75, 7), [-6, -4, -2, 0, 2, 4, 6]);
});
test('plot breaks the curve where f is undefined', () => {
  const p = plot((x) => (x * x - 1) / (x - 1), 0, 2, { n: 4 }); // x = 0, .5, 1, 1.5, 2
  assert.equal(p.type, 'polyline');
  assert.equal(p.points.length, 5);
  assert.equal(p.points[2], null);
  assert.deepEqual(p.points[0], [0, 1]);
  assert.equal(plot((x) => 1 / x, -1, 1, { n: 2 }).points[1], null);
  assert.equal(plot((x) => 1e9 * x, 1, 2, { n: 1 }).points[0], null); // off the chart
});

test('validateScene reports bad scenes', () => {
  const ok = { x: [0, 1], y: [0, 1], shapes: [{ type: 'line', from: [0, 0], to: [1, 1] }] };
  assert.deepEqual(validateScene(ok), []);
  assert.deepEqual(validateScene({ ...ok, shapes: [plot((x) => (x * x - 1) / (x - 1), 0, 2, { n: 4 })] }), []);
  assert.ok(validateScene({ ...ok, x: [1, 0] }).length);
  assert.ok(validateScene({ ...ok, shapes: [{ type: 'blob' }] }).length);
  assert.ok(validateScene({ ...ok, shapes: [{ type: 'circle', at: [NaN, 0] }] }).length);
  assert.ok(validateScene({ ...ok, shapes: [{ type: 'text', at: [0, 0], text: '' }] }).length);
  assert.ok(validateScene({ ...ok, shapes: [{ type: 'line', from: [0, 0], to: [1, 1], tone: 'pink' }] }).length);
});

test('controlGrid, startCtrl and simState', () => {
  assert.deepEqual(controlGrid({ id: 'x', min: 0, max: 1, step: 0.25, value: 0 }), [0, 0.25, 0.5, 0.75, 1]);
  assert.deepEqual(controlGrid({ id: 'x', min: 0, max: 0.3, step: 0.1, value: 0 }), [0, 0.1, 0.2, 0.3]);
  assert.deepEqual(controlGrid({ type: 'toggle', id: 't', value: false }), [false, true]);
  assert.deepEqual(controlGrid({ type: 'step', id: 'n', value: 1, max: 4 }), [1, 2, 3, 4]);
  assert.deepEqual(startCtrl([{ id: 'x', min: 0, max: 1, step: 0.5, value: 0.5 }, { type: 'toggle', id: 't', value: false }]), { x: 0.5, t: false });
  assert.deepEqual(simState({ kind: 'scene', compute: (c) => ({ y: c.x * 2 }) }, { x: 3 }, {}), { y: 6 });
  assert.deepEqual(simState({ kind: 'scene', draw: () => ({}) }, {}, {}), {});
  const loop = { build: () => ({ elements: [{ id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 10 }, { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 5000 }] }) };
  assert.ok(Math.abs(simState(loop, {}, {}).i.R1 - 0.002) < 1e-12); // circuits are the default kind
});

test('niceTicks gives no ticks for a non-finite range', { timeout: 2000 }, () => {
  assert.deepEqual(niceTicks(0, Infinity), []);
  assert.deepEqual(niceTicks(NaN, 1), []);
  assert.deepEqual(niceTicks(-Infinity, 0), []);
});
