import test from 'node:test';
import assert from 'node:assert/strict';
import unit, { MU0, magForce, wireB, wirePull, segmentForce } from '../subjects/phys/unit4.js';

const close = (a, b, tol) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b} (±${tol})`);
const freeSim = (l) => unit.lessons[l].steps.find((s) => s.type === 'sim').sim;
const texts = (scene) => scene.shapes.filter((s) => s.type === 'text').map((s) => s.text).join(' | ');
const arrowCount = (scene) => scene.shapes.filter((s) => s.type === 'arrow').length;

test('F = qv × B', () => {
  const [Fx, Fy] = magForce(2e-6, [300, 0], 0.5); // +x through B out of the page: pushed towards −y
  close(Fx, 0, 1e-12);
  close(Fy, -3e-4, 1e-12);
  const [, Gy] = magForce(2e-6, [-300, 0], 0.5);
  assert.ok(Gy > 0);
  close(MU0, 4 * Math.PI * 1e-7, 1e-15);
});

test('force is perpendicular to v', () => {
  for (let k = 0; k < 8; k++) {
    const v = [500 * Math.cos((k * Math.PI) / 4), 500 * Math.sin((k * Math.PI) / 4)];
    const [Fx, Fy] = magForce(-3e-6, v, -0.35);
    close(Fx * v[0] + Fy * v[1], 0, 1e-12);
  }
});

test('field of a wire', () => {
  close(wireB(10, 0.02), 1e-4, 1e-9);
  close(wireB(10, 0.04), wireB(10, 0.02) / 2, 1e-12);
});

test('parallel wires', () => {
  close(wirePull(10, -10, 0.01), -2e-3, 1e-12);
  assert.ok(wirePull(5, 8, 0.01) > 0);
  assert.ok(wirePull(-5, -8, 0.01) > 0);
});

test('segment force', () => {
  close(segmentForce(2, 0.5, 0.4, 30), 0.2, 1e-12);
  close(segmentForce(2, 0.5, 0.4, 90), 0.4, 1e-12);
});

test('no-force cases give exactly 0, a "no force" label and no force arrow', () => {
  assert.deepEqual(magForce(2e-6, [0, 0], 0.5).map((f) => f + 0), [0, 0]);
  assert.equal(segmentForce(3, 0.2, 0.4, 0), 0); // along B
  assert.equal(wirePull(0, 12, 0.01) + 0, 0);
  assert.equal(wirePull(12, 0, 0.01) + 0, 0);

  const charge = freeSim(0);
  for (const c of [{ v: 0, B: 0.2, dir: 0 }, { v: 300, B: 0, dir: 90 }]) {
    const s = charge.compute(c, {});
    for (const r of charge.readouts) assert.ok(Number.isFinite(r.get(s)) || typeof r.get(s) === 'string');
    assert.equal(s.F, 0);
    assert.match(texts(charge.draw(c, {})), /no force/);
    assert.equal(arrowCount(charge.draw(c, {})), c.v === 0 ? 0 : 1); // the velocity arrow alone, when there is one
  }

  const wires = freeSim(2);
  for (const c of [{ I1: 0, I2: 10, d: 10 }, { I1: 10, I2: 0, d: 10 }]) {
    const s = wires.compute(c, {});
    assert.equal(s.F, 0);
    assert.match(texts(wires.draw(c, {})), /no force/);
    for (const r of wires.readouts) assert.ok(Number.isFinite(r.get(s)) || typeof r.get(s) === 'string');
  }
});
