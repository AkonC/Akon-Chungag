import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, randInt, pick, shuffle, E12, pickResistor } from '../js/random.js';

test('same seed, same sequence', () => {
  const a = makeRng(42), b = makeRng(42);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});

test('rng output in [0, 1)', () => {
  const r = makeRng(7);
  for (let i = 0; i < 1000; i++) { const x = r(); assert.ok(x >= 0 && x < 1); }
});

test('randInt inclusive range', () => {
  const r = makeRng(1);
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const n = randInt(r, 2, 4);
    assert.ok(n >= 2 && n <= 4 && Number.isInteger(n));
    seen.add(n);
  }
  assert.deepEqual([...seen].sort(), [2, 3, 4]);
});

test('pick returns an element', () => {
  const r = makeRng(5), arr = ['a', 'b', 'c'];
  for (let i = 0; i < 50; i++) assert.ok(arr.includes(pick(r, arr)));
});

test('shuffle keeps elements, new array', () => {
  const src = [1, 2, 3, 4, 5];
  const s = shuffle(makeRng(3), src);
  assert.notEqual(s, src);
  assert.deepEqual([...s].sort(), src);
  assert.deepEqual(src, [1, 2, 3, 4, 5]);
});

test('pickResistor stays in range and on E12', () => {
  const r = makeRng(9);
  for (let i = 0; i < 200; i++) {
    const v = pickResistor(r, 1000, 10000);
    assert.ok(v >= 1000 && v <= 10000, String(v));
    const m = v / 10 ** Math.floor(Math.log10(v) + 1e-9);
    assert.ok(E12.some(e => Math.abs(e - m) < 1e-9), String(v));
  }
});
