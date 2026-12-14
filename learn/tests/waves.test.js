import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wave, standing, crestAt, harmonicF, humps, vIn, sAve, C } from '../subjects/phys/unit5.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;

test('a travelling wave: a crest at x = 0 when t = 0, one wavelength along is the same', () => {
  const w = { A: 1, lam: 1.2, f: 5, dir: 1 };
  assert.ok(near(wave(0, 0, w), 1));
  assert.ok(near(wave(1.2, 0, w), 1));
  assert.ok(near(wave(0.6, 0, w), -1), 'half a wavelength along: a trough');
});

test('the marked crest moves at v = λf, and +βx travels the other way', () => {
  assert.ok(near(crestAt(1.2, 5, 0.5), 3));
  const fwd = { A: 1, lam: 2, f: 1, dir: 1 }, back = { ...fwd, dir: -1 };
  assert.ok(near(wave(0.5, 0.25, fwd), 1), 'forward: the crest is at +0.5 m after a quarter period');
  assert.ok(near(wave(-0.5, 0.25, back), 1), 'backward: the crest is at −0.5 m');
});

test('a wave plus its reflection is flat everywhere at a quarter period', () => {
  for (let x = 0; x <= 4; x += 0.1) assert.ok(Math.abs(standing(x, 0.25, { A: 1, lam: 2, f: 1 })) < 1e-9);
  assert.ok(near(standing(0, 0, { A: 1, lam: 2, f: 1 }), 2), 'and twice as tall at t = 0 at x = 0');
  assert.ok(Math.abs(standing(0.5, 0.1, { A: 1, lam: 2, f: 1 })) < 1e-9, 'a node never moves');
});

test('harmonics on a 1.5 m string at 60 m/s: 20, 40, 60 Hz', () => {
  assert.deepEqual([1, 2, 3].map((n) => harmonicF(n, 1.5, 60)), [20, 40, 60]);
  assert.ok(near(humps(60, 1.5, 60), 3));
  assert.ok(near(humps(55, 1.5, 60), 2.75));
});

test('light slows by √εr, and power density is E₀²/(2η)', () => {
  assert.equal(C, 3e8);
  assert.ok(near(vIn(4), 1.5e8, 1e-3));
  assert.ok(near(vIn(1), C));
  assert.ok(near(sAve(10), 100 / 754));
});
