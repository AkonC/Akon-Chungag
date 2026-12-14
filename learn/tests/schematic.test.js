import { test } from 'node:test';
import assert from 'node:assert/strict';
import { polylineLength, pointAt, dotSpeed, swingOffset, opampPins, npnPins, nmosPins, SYMBOLS } from '../js/schematic.js';
import { Complex } from '../js/complex.js';
import { seriesLoop, ledLoop } from '../js/layouts.js';
import { layoutProblems } from '../js/sim-state.js';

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

test('ledLoop layout references its elements, wires in loop order', () => {
  const L = ledLoop();
  assert.deepEqual(L.parts.map((p) => p.el).sort(), ['D1', 'R1', 'S1', 'V1']);
  const draw = Object.fromEntries(L.parts.map((p) => [p.el, p.draw]));
  assert.deepEqual(draw, { V1: 'battery', S1: 'switch', R1: 'resistor', D1: 'led' });
  // the loop closes: each wire ends where the next part starts, in the order + → S1 → R1 → D1 → −
  const part = (id) => L.parts.find((p) => p.el === id);
  const key = (pt) => pt.join(',');
  const order = [['V1', 'a', 'S1', 'a'], ['S1', 'b', 'R1', 'a'], ['R1', 'b', 'D1', 'a'], ['D1', 'b', 'V1', 'b']];
  for (const [from, fe, to, te] of order) {
    assert.ok(L.wires.some((w) => key(w.pts[0]) === key(part(from)[fe]) && key(w.pts.at(-1)) === key(part(to)[te])), `${from} → ${to}`);
  }
  const plain = ledLoop({ withSwitch: false });
  assert.deepEqual(plain.parts.map((p) => p.el).sort(), ['D1', 'R1', 'V1']);
});

test('opampPins: minus on top unless flipped, output on the right', () => {
  assert.deepEqual(opampPins({ at: [100, 80] }), { minus: [64, 66], plus: [64, 94], out: [136, 80] });
  assert.deepEqual(opampPins({ at: [100, 80], flip: true }), { minus: [64, 94], plus: [64, 66], out: [136, 80] });
});

test('layoutProblems names layout parts and flows the circuit does not have', () => {
  const sim = {
    layout: seriesLoop(),
    controls: [{ id: 'V', label: 'V', min: 1, max: 2, step: 1, value: 1, unit: 'V' }],
    build: (c) => ({ elements: [
      { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: c.V },
      { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 100 }] }),
  };
  assert.deepEqual(layoutProblems(sim, {}), []);
  const typo = { ...sim, build: (c) => ({ elements: [sim.build(c).elements[0], { ...sim.build(c).elements[1], id: 'R2' }] }) };
  assert.deepEqual(layoutProblems(typo, {}), ['R1']);
});

test('layoutProblems reports a part whose symbol the schematic cannot draw', () => {
  const withDraw = (draw) => {
    const L = seriesLoop();
    return {
      layout: { ...L, parts: L.parts.map((p) => (p.el === 'R1' ? { ...p, draw } : p)) },
      controls: [{ id: 'V', label: 'V', min: 1, max: 2, step: 1, value: 1, unit: 'V' }],
      build: (c) => ({ elements: [
        { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: c.V },
        { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 100 }] }),
    };
  };
  assert.deepEqual(layoutProblems(withDraw('resistr'), {}), ['R1: unknown symbol resistr']);
  assert.deepEqual(layoutProblems(withDraw('diode'), {}), []);
  assert.deepEqual(layoutProblems(withDraw('zener'), {}), []);
});

test('npnPins: base on the left, collector up, emitter down', () => {
  assert.deepEqual(npnPins({ at: [100, 100] }), { b: [70, 100], c: [112, 68], e: [112, 132] });
});

test('layoutProblems knows a BJT, its npn symbol and its base-current id', () => {
  const sim = (flowId) => ({
    layout: {
      w: 200, h: 200,
      parts: [{ el: 'Q1', draw: 'npn', at: [100, 100] }, { el: 'RB', draw: 'resistor', a: [20, 100], b: [70, 100] }],
      wires: [{ pts: [[112, 132], [112, 180]], flow: [{ el: 'Q1', sign: 1 }, { el: flowId, sign: 1 }] }],
    },
    controls: [{ id: 'V', label: 'V', min: 1, max: 2, step: 1, value: 1, unit: 'V' }],
    build: (c) => ({ elements: [
      { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: c.V },
      { id: 'RB', type: 'R', n1: 'a', n2: 'b', value: 1000 },
      { id: 'Q1', type: 'Q', c: 'a', b: 'b', e: 'gnd', beta: 100 }] }),
  });
  assert.deepEqual(layoutProblems(sim('Q1.b'), {}), []);
  assert.deepEqual(layoutProblems(sim('Q1.x'), {}), ['Q1.x']);
});

test('nmosPins: gate on the left, drain up, source down', () => {
  assert.deepEqual(nmosPins({ at: [100, 100] }), { g: [70, 100], d: [112, 68], s: [112, 132] });
});

test('layoutProblems accepts an nmos symbol drawn for a current-source element', () => {
  const sim = {
    layout: {
      w: 200, h: 200,
      parts: [{ el: 'M1', draw: 'nmos', at: [100, 100] }, { el: 'RD', draw: 'resistor', a: [112, 20], b: [112, 68] }],
      wires: [{ pts: [[112, 132], [112, 180]], flow: [{ el: 'M1', sign: 1 }] }],
    },
    controls: [{ id: 'V', label: 'V', min: 1, max: 2, step: 1, value: 1, unit: 'V' }],
    build: (c) => ({ elements: [
      { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 12 },
      { id: 'RD', type: 'R', n1: 'a', n2: 'd', value: 1000 },
      { id: 'M1', type: 'I', n1: 'd', n2: 'gnd', value: c.V * 1e-3 }] }),
  };
  assert.deepEqual(layoutProblems(sim, {}), []);
});

test('the schematic draws capacitors and inductors', () => {
  assert.ok(SYMBOLS.has('capacitor') && SYMBOLS.has('inductor'));
  const L = seriesLoop({ load: 'C1', loadDraw: 'capacitor' });
  const sim = {
    layout: L,
    controls: [{ id: 'V', label: 'V', min: 1, max: 2, step: 1, value: 1, unit: 'V' }],
    build: (c) => ({ elements: [
      { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: c.V },
      { id: 'C1', type: 'C', n1: 'a', n2: 'gnd', value: 1e-6 }] }),
  };
  assert.deepEqual(layoutProblems(sim, {}), []);
  const coil = { ...sim, layout: seriesLoop({ load: 'C1', loadDraw: 'inductor' }) };
  assert.deepEqual(layoutProblems(coil, {}), []);
});

test('AC dots swing: still with no current, at the current phase, with the DC peak speed', () => {
  assert.equal(swingOffset(new Complex(0, 0), 8000, 1), 0);
  const amp = 16 / Math.PI; // dotSpeed(2 mA) = 16 px/s, over 2π·0.5 Hz
  assert.ok(Math.abs(swingOffset(Complex.fromPolar(0.002, 90), 8000, 0) - amp) < 1e-9);
  assert.ok(Math.abs(swingOffset(Complex.fromPolar(0.002, 0), 8000, 0)) < 1e-9);
  assert.ok(Math.abs(swingOffset(Complex.fromPolar(0.002, 0), 8000, 0.5) - amp) < 1e-9); // a quarter cycle on
});

test('the schematic draws an AC source', () => {
  assert.ok(SYMBOLS.has('acsource'));
  const sim = {
    layout: { ...seriesLoop({ load: 'R1' }), parts: seriesLoop({ load: 'R1' }).parts.map((p) => (p.el === 'V1' ? { ...p, draw: 'acsource' } : p)) },
    controls: [{ id: 'V', label: 'V', min: 1, max: 2, step: 1, value: 1, unit: 'V' }],
    build: (c) => ({ omega: 1000, elements: [
      { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: c.V },
      { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 100 }] }),
  };
  assert.deepEqual(layoutProblems(sim, {}), []);
});
