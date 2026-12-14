// What a sim computes from its controls, without any drawing. Shared by the player and
// the content tests so both judge goals on exactly the same state.
import { solveCircuit } from './solver.js';
import { evaluate, logicControls } from './logic.js';
import { resolve } from './lesson-run.js';
import { SYMBOLS } from './schematic.js';

export const simKind = (sim) => sim.kind ?? 'circuit';

// Circuit: the solver's solution (AC phasors when the circuit names omega). Logic: every signal's 0/1 value (a sequential circuit
// settles from prev, the state before this change). Scene: whatever the lesson's compute()
// returns ({} if none).
export function simState(sim, ctrl, vals, prev = null) {
  const kind = simKind(sim);
  if (kind === 'circuit') return solveCircuit(sim.build(ctrl, vals));
  if (kind === 'logic') return evaluate(resolve(sim.circuit, vals), ctrl, prev);
  return sim.compute ? sim.compute(ctrl, vals) : {};
}

// A sim's controls. A logic sim's are its inputs, as toggles (drawn as tappable pads).
export function simControls(sim, vals) {
  if (simKind(sim) === 'logic') return logicControls(resolve(sim.circuit, vals));
  return resolve(sim.controls, vals) ?? [];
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

// Layout parts and wire flows that name an element the circuit (at its start controls)
// does not have: such a part would never update and its dots would never move.
export function layoutProblems(sim, vals) {
  if (simKind(sim) !== 'circuit' || !sim.layout) return [];
  const layout = resolve(sim.layout, vals);
  // a BJT's base current has its own id, '<id>.b'
  const have = new Set(sim.build(startCtrl(simControls(sim, vals)), vals).elements.flatMap((e) => (e.type === 'Q' ? [e.id, `${e.id}.b`] : [e.id])));
  const named = [...layout.parts.map((p) => p.el), ...layout.wires.flatMap((w) => (w.flow ?? []).map((f) => f.el))];
  const unknown = layout.parts.filter((p) => !SYMBOLS.has(p.draw)).map((p) => `${p.el}: unknown symbol ${p.draw}`);
  return [...new Set(named.filter((id) => !have.has(id))), ...unknown];
}
