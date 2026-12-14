import { test } from 'node:test';
import assert from 'node:assert/strict';
import { traceSim, validateProgram, scopeParts } from '../js/program.js';
import { simKind, simState, simControls, startCtrl, controlGrid } from '../js/sim-state.js';

const src = 'x = 1\ny = x + 1\nprint(y)';
const frames = [
  { line: 1, vars: {}, out: '' },
  { line: 2, vars: { x: '1' }, out: '' },
  { line: 3, vars: { x: '1', y: '2' }, out: '' },
  { line: null, vars: { x: '1', y: '2' }, out: '2\n' },
];

test('traceSim walks the frames with a step counter', () => {
  const sim = traceSim({ lang: 'python', src, frames });
  assert.equal(simKind(sim), 'program');
  const controls = simControls(sim, {});
  assert.deepEqual(controlGrid(controls[0]), [0, 1, 2, 3]);
  const start = simState(sim, startCtrl(controls), {});
  assert.deepEqual(start, { src, lang: 'python', line: 1, vars: {}, out: '', n: 0, done: false });
  assert.equal(simState(sim, { n: 2 }, {}).done, false);
  const end = simState(sim, { n: 3 }, {});
  assert.equal(end.done, true);
  assert.equal(end.line, null);
  assert.equal(end.out, '2\n');
});

test('validateProgram flags a highlighted line outside the program and bad fields', () => {
  assert.deepEqual(validateProgram({ src, lang: 'python', line: 3, vars: { x: '1' }, out: '' }), []);
  assert.deepEqual(validateProgram({ src, lang: 'python', line: null, out: '2\n' }), []);
  assert.match(validateProgram({ src, lang: 'python', line: 4, out: '' }).join(), /line 4/);
  assert.match(validateProgram({ src, lang: 'ruby', line: 1, out: '' }).join(), /lang/);
  assert.match(validateProgram({ src, lang: 'python', line: 1, out: 2 }).join(), /out/);
  assert.match(validateProgram({ src, lang: 'python', line: 1, out: '', vars: { x: 1 } }).join(), /vars/);
});

test('validateProgram checks the data files a program carries', () => {
  assert.deepEqual(validateProgram({ src, lang: 'python', line: 1, out: '', files: { 'a.txt': 'x\n' } }), []);
  assert.match(validateProgram({ src, lang: 'python', line: 1, out: '', files: { 'a.txt': 3 } }).join(), /files/);
  assert.match(validateProgram({ src, lang: 'python', line: 1, out: '', files: 'a.txt' }).join(), /files/);
});

test('traceSim passes its data files to every state', () => {
  const files = { 'v.txt': '1\n2\n' };
  const sim = traceSim({ lang: 'python', src, frames, files });
  assert.deepEqual(simState(sim, { n: 0 }, {}).files, files);
  assert.deepEqual(simState(sim, { n: 3 }, {}).files, files);
  assert.equal('files' in simState(traceSim({ lang: 'python', src, frames }), { n: 0 }, {}), false);
});

test('traceSim keeps its data files on the sim, so the trace check runs the program with them', () => {
  const files = { 'v.txt': '1\n2\n' };
  assert.deepEqual(traceSim({ lang: 'python', src, frames, files }).files, files);
  assert.equal('files' in traceSim({ lang: 'python', src, frames }), false);
});

test('scopeParts splits a variable name after each ::, where a narrow table may wrap it', () => {
  assert.deepEqual(scopeParts('this (in Battery::charge)'), ['this (in Battery::', 'charge)']);
  assert.deepEqual(scopeParts('x (in a::b::c)'), ['x (in a::', 'b::', 'c)']);
  assert.deepEqual(scopeParts('volts'), ['volts']);
});
