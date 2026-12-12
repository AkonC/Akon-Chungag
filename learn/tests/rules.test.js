import test from 'node:test';
import assert from 'node:assert/strict';
import unit2, { numDeriv, clean } from '../subjects/calc1/unit2.js';
import { controlGrid } from '../js/sim-state.js';

test('numDeriv gives the slope of sin at 0 and of x³ at 2', () => {
  assert.ok(Math.abs(numDeriv(Math.sin, 0) - 1) < 1e-6);
  assert.ok(Math.abs(numDeriv((x) => x ** 3, 2) - 12) < 1e-6);
});

test('clean turns float dust like cos(π/2) into 0', () => {
  assert.equal(clean(Math.cos(Math.PI / 2)), 0);
  assert.equal(clean(-0.5), -0.5);
});

test('the sine sim is met at a = π on its π/12 grid, and not at its start', () => {
  const step = unit2.lessons[0].steps.find((s) => s.type === 'sim');
  const ctrl = step.sim.controls[0];
  const grid = controlGrid(ctrl);
  const state = (a) => step.sim.compute?.({ a }) ?? {};
  assert.equal(grid.length, 25);
  assert.ok(step.goal.check(state(grid[12]), { a: grid[12] }));
  assert.ok(!step.goal.check(state(ctrl.value), { a: ctrl.value }));
});

test('the sine sim reads a slope of 0, not 6e-17, at a = π/2', () => {
  const step = unit2.lessons[0].steps.find((s) => s.type === 'sim');
  const a = controlGrid(step.sim.controls[0])[6];
  const slope = step.sim.readouts.find((r) => r.label.startsWith('slope'));
  assert.equal(slope.get(step.sim.compute?.({ a }) ?? {}, { a }), 0);
});
