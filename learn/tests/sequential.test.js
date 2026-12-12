import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, validateLogic, wireRoutes } from '../js/logic.js';
import { simKind, simState, simControls, startCtrl } from '../js/sim-state.js';
import { resolve } from '../js/lesson-run.js';
import { subjects } from '../subjects/index.js';

// Two cross-coupled NOR gates: Q = NOR(R, Q̄), Q̄ = NOR(S, Q), starting reset.
const norLatch = () => ({
  sequential: true,
  inputs: [{ id: 'S', at: [0, 0] }, { id: 'R', at: [0, 2] }],
  gates: [
    { id: 'Q', type: 'nor', in: ['R', 'Qn'], at: [2, 0], init: 0 },
    { id: 'Qn', type: 'nor', in: ['S', 'Q'], at: [2, 2], init: 1 },
  ],
  outputs: [{ id: 'q', from: 'Q', at: [3, 0] }, { id: 'qn', from: 'Qn', at: [3, 2] }],
});
const dff = (init = 0) => ({
  sequential: true,
  inputs: [{ id: 'D', at: [0, 0] }, { id: 'CLK', at: [0, 1] }],
  gates: [{ id: 'F', type: 'dff', in: ['D', 'CLK'], at: [1, 0.5], init }],
  outputs: [{ id: 'q', from: 'F', at: [2, 0.5] }],
});
const toggle = () => ({
  sequential: true,
  inputs: [{ id: 'CLK', at: [0, 1] }],
  gates: [
    { id: 'F', type: 'dff', in: ['N', 'CLK'], at: [1, 0.5], init: 0, loop: [1.6, null] },
    { id: 'N', type: 'not', in: ['F'], at: [2, 0.5] },
  ],
  outputs: [{ id: 'q', from: 'F', at: [3, 0.5] }],
});

// Applies input changes one at a time, each from the state before it.
function run(c, moves) {
  let ctrl = {}, s = evaluate(c, ctrl);
  const seen = [s];
  for (const m of moves) {
    ctrl = { ...ctrl, ...m };
    s = evaluate(c, ctrl, s);
    seen.push(s);
  }
  return seen;
}

test('the NOR latch sets, holds, resets and survives S = R = 1', () => {
  const qs = run(norLatch(), [{ S: true }, { S: false }, { R: true }, { R: false }, { S: true }, { R: true }, { R: false }])
    .map((s) => `${s.Q}${s.Qn}`);
  // start reset; set; hold; reset; hold; set; invalid (both 0); R released → set
  assert.deepEqual(qs, ['01', '10', '10', '01', '01', '10', '00', '10']);
});

test('a D flip-flop copies D only on a rising clock edge', () => {
  const qs = run(dff(), [{ D: true }, { CLK: true }, { D: false }, { CLK: false }, { CLK: true }]).map((s) => s.F);
  // D up: no edge; rising edge: Q = 1; D down while CLK high: holds; falling: holds; rising: Q = 0
  assert.deepEqual(qs, [0, 0, 1, 1, 1, 0]);
  assert.equal(evaluate(dff(1), {}).F, 1, 'starts at its init');
});

test('D = NOT Q toggles on every rising edge (divide by 2)', () => {
  const moves = [];
  for (let k = 0; k < 4; k++) moves.push({ CLK: true }, { CLK: false });
  const qs = run(toggle(), moves).map((s) => s.F);
  assert.deepEqual(qs, [0, 1, 1, 0, 0, 1, 1, 0, 0]);
});

test('loops and flip-flops need sequential: true', () => {
  const plain = (c) => { const { sequential, ...rest } = c; return rest; };
  assert.ok(validateLogic(plain(norLatch())).some((m) => /loop/.test(m)));
  assert.ok(validateLogic(plain(dff())).some((m) => /dff/.test(m)));
  assert.deepEqual(validateLogic(norLatch()), []);
  assert.deepEqual(validateLogic(dff()), []);
  assert.deepEqual(validateLogic(toggle()), []);
  const badClock = dff();
  badClock.gates[0].in = ['D', 'D'];
  badClock.inputs.pop();
  badClock.inputs.push({ id: 'C2', at: [0, 1] });
  badClock.gates.unshift({ id: 'g', type: 'not', in: ['C2'], at: [0.5, 1] });
  badClock.gates[1].in = ['D', 'g'];
  assert.ok(validateLogic(badClock).some((m) => /clock/.test(m)), 'a flip-flop clock must be an input');
});

test('feedback wires loop round through a channel clear of the gates', () => {
  for (const c of [norLatch(), toggle()]) {
    const rows = c.gates.map((g) => 34 + 52 * g.at[1]);
    const loops = wireRoutes(c).filter((r) => r.points.length === 6);
    assert.ok(loops.length >= 1);
    for (const r of loops) {
      const cy = r.points[2][1];
      assert.equal(r.points[3][1], cy, 'the channel is horizontal');
      for (const y of rows) assert.ok(Math.abs(cy - y) >= 10, `channel at ${cy} runs through a gate row ${y}`);
    }
  }
});

test('combinational sims evaluate the same with a previous state', () => {
  let n = 0;
  for (const subject of subjects) {
    for (const unit of subject.units) {
      for (const lesson of unit.lessons) {
        for (const step of lesson.steps) {
          if (!step.sim || simKind(step.sim) !== 'logic') continue;
          const vals = step.gen ? step.gen(() => 0.5) : {};
          if (resolve(step.sim.circuit, vals).sequential) continue;
          const start = startCtrl(simControls(step.sim, vals));
          const s0 = simState(step.sim, start, vals);
          assert.deepEqual(simState(step.sim, start, vals, s0), s0, lesson.id);
          n++;
        }
      }
    }
  }
  assert.ok(n > 10, `checked ${n} logic sims`);
});

test('feedback that never settles (a NOT feeding itself) is reported, not hung on', () => {
  const ring = {
    sequential: true,
    inputs: [{ id: 'A', at: [0, 0] }],
    gates: [{ id: 'n', type: 'not', in: ['n'], at: [1, 0], loop: [0.6] }],
    outputs: [{ id: 'Y', from: 'n', at: [2, 0] }],
  };
  assert.ok(validateLogic(ring).some((m) => /no stable state/.test(m)));
});

test('the divide-by-2 chain question always has a chain (two flip-flops or more)', async () => {
  const { makeRng } = await import('../js/random.js');
  const l3 = subjects.find((s) => s.id === 'logic').units[2].lessons.find((l) => l.id === 'logic-u3-l3');
  const step = l3.steps.find((s) => s.type === 'numeric' && /divide-by-2/.test(resolve(s.text, s.gen(makeRng(1)))));
  for (let seed = 1; seed <= 25; seed++) {
    const v = step.gen(makeRng(seed));
    assert.ok(v.n >= 2, `seed ${seed}: a chain of ${v.n}`);
  }
});
