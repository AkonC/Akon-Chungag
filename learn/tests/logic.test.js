import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GATES, evaluate, validateLogic, logicControls, truthTable, truthTableHTML, tableRow, wireRoutes, junctions } from '../js/logic.js';
import { simControls, simState } from '../js/sim-state.js';

const oneGate = (type) => ({
  inputs: type === 'not' ? [{ id: 'A', at: [0, 0] }] : [{ id: 'A', at: [0, 0] }, { id: 'B', at: [0, 1] }],
  gates: [{ id: 'g', type, in: type === 'not' ? ['A'] : ['A', 'B'], at: [1, 0.5] }],
  outputs: [{ id: 'Y', from: 'g', at: [2, 0.5] }],
});

const halfAdder = () => ({
  inputs: [{ id: 'A', at: [0, 0] }, { id: 'B', at: [0, 1] }],
  gates: [{ id: 'x', type: 'xor', in: ['A', 'B'], at: [1, 0] }, { id: 'c', type: 'and', in: ['A', 'B'], at: [1, 1] }],
  outputs: [{ id: 'S', from: 'x', at: [2, 0] }, { id: 'C', from: 'c', at: [2, 1] }],
});

test('each gate type follows its truth table', () => {
  const want = { and: '0001', or: '0111', nand: '1110', nor: '1000', xor: '0110', not: '10' };
  assert.deepEqual([...GATES].sort(), Object.keys(want).sort());
  for (const [type, outs] of Object.entries(want)) {
    const rows = type === 'not' ? [[false], [true]] : [[false, false], [false, true], [true, false], [true, true]];
    const got = rows.map(([a, b]) => evaluate(oneGate(type), { A: a, B: b }).Y).join('');
    assert.equal(got, outs, type);
  }
});

test('evaluate gives every signal; ctrl overrides start values', () => {
  assert.deepEqual(evaluate(halfAdder(), { A: true, B: true }), { A: 1, B: 1, x: 0, c: 1, S: 0, C: 1 });
  const c = halfAdder();
  c.inputs[0].value = true;
  assert.equal(evaluate(c, {}).A, 1);
  assert.equal(evaluate(c, { A: false }).A, 0);
});

test('evaluate throws on a loop and on an unknown signal', () => {
  const loop = oneGate('and');
  loop.gates = [{ id: 'g', type: 'and', in: ['A', 'h'], at: [1, 0] }, { id: 'h', type: 'or', in: ['g', 'B'], at: [2, 0] }];
  assert.throws(() => evaluate(loop, {}), /loop/);
  const missing = oneGate('and');
  missing.gates[0].in = ['A', 'Q'];
  assert.throws(() => evaluate(missing, {}), /Q/);
});

test('validateLogic reports each problem', () => {
  assert.deepEqual(validateLogic(halfAdder()), []);
  const bent = halfAdder();
  bent.gates[0].bend = [0.4, null];
  bent.outputs[1].bend = 1.6;
  assert.deepEqual(validateLogic(bent), [], 'a bend per pin (null = default) is fine');
  const cases = [
    ['dup', (c) => { c.gates[1].id = 'x'; }, 'x'],
    ['type', (c) => { c.gates[0].type = 'xnor'; }, 'xnor'],
    ['not with 2', (c) => { c.gates[0].type = 'not'; }, 'x'],
    ['xor with 3', (c) => { c.gates[0].in = ['A', 'B', 'A']; }, 'x'],
    ['and with 1', (c) => { c.gates[1].in = ['A']; }, 'c'],
    ['unknown ref', (c) => { c.gates[1].in = ['A', 'Q']; }, 'Q'],
    ['loop', (c) => { c.gates[0].in = ['A', 'c']; c.gates[1].in = ['x', 'B']; }, 'loop'],
    ['output from unknown', (c) => { c.outputs[0].from = 'zz'; }, 'zz'],
    ['bad at', (c) => { c.inputs[0].at = [0]; }, 'A'],
    ['no gates list', (c) => { delete c.gates; }, 'gates'],
    ['bend count', (c) => { c.gates[0].bend = [0.5]; }, 'x'],
    ['bend value', (c) => { c.gates[0].bend = [0.5, 'far']; }, 'x'],
    ['output bend', (c) => { c.outputs[0].bend = NaN; }, 'S'],
  ];
  for (const [name, spoil, mention] of cases) {
    const c = halfAdder();
    spoil(c);
    const bad = validateLogic(c);
    assert.ok(bad.length > 0, `${name}: no problem found`);
    assert.ok(bad.some((b) => b.includes(mention)), `${name}: ${bad.join('; ')}`);
  }
});

test('truthTable lists rows in counting order', () => {
  const t = truthTable(halfAdder());
  assert.deepEqual(t.cols.map((c) => c.label), ['A', 'B', 'S', 'C']);
  assert.deepEqual(t.cols.map((c) => c.kind), ['in', 'in', 'out', 'out']);
  assert.deepEqual(t.rows, [[0, 0, 0, 0], [0, 1, 1, 0], [1, 0, 1, 0], [1, 1, 0, 1]]);
});

test('tableRow finds the row of the current inputs', () => {
  const c = halfAdder();
  assert.equal(tableRow(c, evaluate(c, { A: false, B: false })), 0);
  assert.equal(tableRow(c, evaluate(c, { A: true, B: false })), 2);
  assert.equal(tableRow(c, evaluate(c, { A: true, B: true })), 3);
});

test('truthTableHTML marks the current row, hides columns and escapes labels', () => {
  const t = truthTable(halfAdder());
  const html = truthTableHTML(t, 2);
  assert.match(html, /^<table class="truth">/);
  assert.equal(html.match(/class="now"/g).length, 1);
  assert.match(html, /<tr class="now"><td>1<\/td><td>0<\/td><td class="out">1<\/td><td class="out">0<\/td><\/tr>/);
  const hidden = truthTableHTML(t, -1, { hide: ['S'] });
  assert.equal(hidden.match(/class="now"/g), null);
  assert.equal(hidden.match(/<td class="out">\?<\/td>/g).length, 4);
  const odd = halfAdder();
  odd.inputs[0].label = '<b>';
  assert.match(truthTableHTML(truthTable(odd)), /&lt;b&gt;/);
});

test('logicControls makes one toggle per input', () => {
  const c = halfAdder();
  c.inputs[1].value = true;
  c.inputs[1].label = 'Bee';
  assert.deepEqual(logicControls(c), [
    { type: 'toggle', id: 'A', label: 'A', value: false },
    { type: 'toggle', id: 'B', label: 'Bee', value: true },
  ]);
});

test('simControls and simState read a logic sim', () => {
  const sim = { kind: 'logic', circuit: (v) => oneGate(v.type) };
  assert.deepEqual(simControls(sim, { type: 'or' }).map((c) => c.id), ['A', 'B']);
  assert.equal(simState(sim, { A: false, B: true }, { type: 'or' }).Y, 1);
  assert.equal(simState(sim, { A: false, B: true }, { type: 'and' }).Y, 0);
  const scene = { kind: 'scene', controls: [{ id: 'k', min: 0, max: 1, step: 1, value: 0 }], draw: () => ({}) };
  assert.deepEqual(simControls(scene, {}).map((c) => c.id), ['k']);
  assert.deepEqual(simControls({ kind: 'scene', draw: () => ({}) }, {}), []);
});

test('wireRoutes: one wire per gate input and output, straight when the rows line up', () => {
  const routes = wireRoutes(halfAdder());
  assert.equal(routes.length, 6); // 2 pins on each gate + 2 outputs
  const c = oneGate('not');
  c.gates[0].at = [1.5, 0];
  assert.equal(wireRoutes(c).find((w) => w.sig === 'A').points.length, 2, 'A feeds the NOT on its own row');
  // a pin a hair off the source's row is still drawn straight
  c.gates[0].at = [1.5, 0.0001];
  assert.equal(wireRoutes(c).find((w) => w.sig === 'A').points.length, 2);
});

test('junctions: a dot wherever one signal splits, never where two signals cross', () => {
  assert.deepEqual(junctions(wireRoutes(oneGate('and'))), []);
  // the half adder splits A and B in two (each turns up and down from the same point)
  assert.deepEqual(junctions(wireRoutes(halfAdder())).map((j) => j.sig).sort(), ['A', 'B']);
  // A runs straight into a NOT and branches down to an AND
  const c = {
    inputs: [{ id: 'A', at: [0, 0] }, { id: 'B', at: [0, 1] }],
    gates: [{ id: 'n', type: 'not', in: ['A'], at: [1, 0] }, { id: 'g', type: 'and', in: ['A', 'B'], at: [2, 1.2], bend: [0.5, null] }],
    outputs: [{ id: 'Y', from: 'g', at: [3, 1.2] }, { id: 'Z', from: 'n', at: [3, 0] }],
  };
  const dots = junctions(wireRoutes(c));
  assert.deepEqual(dots.map((j) => j.sig), ['A']);
});
