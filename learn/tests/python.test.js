// The Python runner's main-thread side, with a fake worker in place of Pyodide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { outputMatches, createPython } from '../js/python.js';

test('outputMatches ignores trailing spaces and blank lines at the end, nothing else', () => {
  assert.equal(outputMatches('7 5  \n\n', '7 5'), true);
  assert.equal(outputMatches('a\nb\n', 'a  \nb'), true);
  assert.equal(outputMatches('7 5', '75'), false);
  assert.equal(outputMatches('  7', '7'), false); // leading spaces count
  assert.equal(outputMatches('a\n\nb', 'a\nb'), false); // a blank line in the middle counts
});

class FakeWorker {
  static made = [];
  constructor() { this.sent = []; this.terminated = false; FakeWorker.made.push(this); }
  postMessage(m) { this.sent.push(m); }
  terminate() { this.terminated = true; }
  reply(data) { this.onmessage({ data }); }
  crash(message) { this.onerror({ message }); }
}
const fresh = (opts = {}) => { FakeWorker.made = []; return createPython({ makeWorker: () => new FakeWorker(), ...opts }); };
const tick = () => new Promise((r) => setTimeout(r, 0));

test('start resolves once the worker says Python is ready', async () => {
  const py = fresh();
  let done = false;
  const p = py.start().then(() => { done = true; });
  await tick();
  assert.equal(done, false);
  FakeWorker.made[0].reply({ ready: true });
  await p;
  assert.equal(done, true);
  await py.start(); // already started: same worker
  assert.equal(FakeWorker.made.length, 1);
});

test('start rejects when Python cannot load, and the next start tries a new worker', async () => {
  const py = fresh();
  const p = py.start();
  FakeWorker.made[0].reply({ failed: 'NetworkError' });
  await assert.rejects(p, /NetworkError/);
  assert.equal(FakeWorker.made[0].terminated, true);
  const q = py.start();
  assert.equal(FakeWorker.made.length, 2);
  FakeWorker.made[1].crash('importScripts failed');
  await assert.rejects(q, /importScripts failed/);
});

test('start rejects when the worker cannot even be made', async () => {
  const py = createPython({ makeWorker: () => { throw new Error('workers blocked'); } });
  await assert.rejects(py.start(), /workers blocked/);
});

test('run sends the source and resolves with what Python printed', async () => {
  const py = fresh();
  const p = py.run('print(6*7)');
  const w = FakeWorker.made[0];
  w.reply({ ready: true });
  await tick();
  assert.deepEqual(w.sent, [{ id: 1, src: 'print(6*7)' }]);
  w.reply({ id: 1, out: '42\n' });
  assert.deepEqual(await p, { out: '42\n' });
  const q = py.run('print(x)');
  await tick();
  w.reply({ id: 2, out: '', error: "Line 1: NameError: name 'x' is not defined" });
  assert.deepEqual(await q, { out: '', error: "Line 1: NameError: name 'x' is not defined" });
});

test('run sends a program\'s data files with its source', async () => {
  const py = fresh();
  const p = py.run("print(open('a.txt').read())", { files: { 'a.txt': 'x' } });
  const w = FakeWorker.made[0];
  w.reply({ ready: true });
  await tick();
  assert.deepEqual(w.sent, [{ id: 1, src: "print(open('a.txt').read())", files: { 'a.txt': 'x' } }]);
  w.reply({ id: 1, out: 'x\n' });
  assert.deepEqual(await p, { out: 'x\n' });
});

test('a run that goes on too long is stopped, and the next run gets a new worker', async () => {
  const py = fresh({ runLimitMs: 30 });
  const p = py.run('while True: pass');
  FakeWorker.made[0].reply({ ready: true });
  assert.deepEqual(await p, { out: '', timedOut: true });
  assert.equal(FakeWorker.made[0].terminated, true);
  const q = py.run('print(1)');
  assert.equal(FakeWorker.made.length, 2);
  FakeWorker.made[1].reply({ ready: true });
  await tick();
  FakeWorker.made[1].reply({ id: FakeWorker.made[1].sent[0].id, out: '1\n' });
  assert.deepEqual(await q, { out: '1\n' });
});

test('a run whose Python cannot restart resolves as failed instead of rejecting', async () => {
  // after an endless loop the worker is ended; if the network is gone by then, the new
  // worker can't load Python, and the step must still be able to move on
  const py = fresh({ runLimitMs: 30 });
  const p = py.run('while True: pass');
  FakeWorker.made[0].reply({ ready: true });
  assert.deepEqual(await p, { out: '', timedOut: true });
  const q = py.run('print(1)');
  FakeWorker.made[1].reply({ failed: 'NetworkError' });
  const r = await q;
  assert.equal(r.failed, true);
  assert.equal(r.out, '');
  assert.match(r.error, /NetworkError/);
});

test('a worker that dies mid-run ends that run with an error', async () => {
  const py = fresh();
  const p = py.run('import os');
  FakeWorker.made[0].reply({ ready: true });
  await tick();
  FakeWorker.made[0].crash('out of memory');
  const r = await p;
  assert.equal(r.out, '');
  assert.match(r.error, /out of memory/);
});
