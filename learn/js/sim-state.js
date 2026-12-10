// What a sim computes from its controls, without any drawing. Shared by the player and
// the content tests so both judge goals on exactly the same state.
import { solveDC } from './solver.js';

export const simKind = (sim) => sim.kind ?? 'circuit';

// Circuit: the solver's solution. Scene: whatever the lesson's compute() returns ({} if none).
export function simState(sim, ctrl, vals) {
  if (simKind(sim) === 'circuit') return solveDC(sim.build(ctrl, vals));
  return sim.compute ? sim.compute(ctrl, vals) : {};
}

// Every value a control can take: a slider's grid, a toggle's two states, a step counter's counts.
export function controlGrid(c) {
  if (c.type === 'toggle') return [false, true];
  if (c.type === 'step') {
    const out = [];
    for (let n = c.value; n <= c.max; n++) out.push(n);
    return out;
  }
  const n = Math.round((c.max - c.min) / c.step);
  return Array.from({ length: n + 1 }, (_, k) => Number((c.min + k * c.step).toFixed(10)));
}

export const startCtrl = (controls) => Object.fromEntries(controls.map((c) => [c.id, c.value]));
