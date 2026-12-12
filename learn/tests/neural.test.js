import test from 'node:test';
import assert from 'node:assert/strict';
import unit3, { relu, sigmoid, xorNet, neuronGrad } from '../subjects/ai/unit3.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);

test('relu is max(z, 0)', () => {
  assert.equal(relu(-2), 0);
  assert.equal(relu(1.5), 1.5);
});

test('sigmoid(0) is 1/2 and it stays inside (0, 1)', () => {
  close(sigmoid(0), 0.5);
  assert.ok(sigmoid(40) <= 1 && sigmoid(-40) >= 0);
});

test('xorNet(−1, 1, 0) gets all four XOR corners right', () => {
  const out = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([x1, x2]) => xorNet(-1, 1, 0, x1, x2));
  assert.deepEqual(out, [0, 1, 1, 0]);
});

test('neuronGrad is (a − t)·a(1 − a)·x for a sigmoid neuron with squared loss', () => {
  const { a, loss, grad } = neuronGrad(0.5, 0, 2, 0.2);
  close(a, sigmoid(1));
  close(loss, 0.5 * (sigmoid(1) - 0.2) ** 2);
  close(grad, (sigmoid(1) - 0.2) * sigmoid(1) * (1 - sigmoid(1)) * 2);
});

test('the backprop sim shows a gradient that matches a finite difference at every w', () => {
  const sim = unit3.lessons[2].steps.find((s) => s.type === 'sim').sim;
  const wc = sim.controls.find((c) => c.id === 'w');
  const h = 1e-5;
  for (let w = wc.min; w <= wc.max + 1e-9; w += wc.step) {
    const s = sim.compute({ w });
    const fd = (sim.compute({ w: w + h }).loss - sim.compute({ w: w - h }).loss) / (2 * h);
    close(s.grad, fd, 1e-8);
  }
});

test("no AI question reuses d2l's worked input X = [1, 2]", async () => {
  const { makeRng } = await import('../js/random.js');
  for (const lesson of unit3.lessons) {
    for (const step of lesson.steps.filter((s) => s.type === 'numeric')) {
      for (let seed = 1; seed <= 50; seed++) {
        const v = step.gen(makeRng(seed));
        assert.ok(!(Array.isArray(v.x) && v.x[0] === 1 && v.x[1] === 2), `${lesson.id}: input (1, 2)`);
      }
    }
  }
});
