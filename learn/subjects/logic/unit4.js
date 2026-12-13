// Digital Logic, Unit 4: binary counters; mod-N counters; a Moore state machine.
// Every flip-flop here is clocked by the same CLK input (a synchronous design), and the gates
// beside it work out what each flip-flop loads at the next rising edge.
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. IV (Digital)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/DIGI_11.html';
const MODEL = 'Kuphaldt, Modular Electronics Learning Project: Digital Counters';
const MODEL_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_counter.pdf';
const VAL = 'Valvano & Yerraballi, Embedded Systems: Introduction to ARM Cortex-M Microcontrollers';
const VAL_URL = 'https://users.ece.utexas.edu/~valvano/Volume1/E-Book/C10_FiniteStateMachines.htm';

const EXACT = { relTol: 0 }; // counts and flip-flop numbers are whole numbers
const row = (y) => (y - 34) / 52; // logic-drawing rows from y, so wires run straight
const LOOP_TOP = row(8); // a feedback channel above the top gate

export const flipFlopsFor = (n) => Math.ceil(Math.log2(n));
export const modOut = (fClk, n) => fClk / n;
const count = (s) => 2 * s.F1 + s.F0;

// ---- The circuits ----

// A 2-bit synchronous up counter. Bit 0 loads NOT Q0 (it flips every pulse); bit 1 loads
// Q1 XOR Q0 (it flips when bit 0 is 1). q1 q0 is the count at power-up.
export const counter2 = (q1 = 0, q0 = 0) => ({
  sequential: true,
  inputs: [{ id: 'CLK', at: [0.25, row(151)] }],
  gates: [
    { id: 'N', type: 'not', in: ['F0'], at: [2.6, row(34)] },
    { id: 'F0', type: 'dff', in: ['N', 'CLK'], at: [1.4, row(86)], init: q0, loop: [LOOP_TOP, null] },
    { id: 'X', type: 'xor', in: ['F0', 'F1'], at: [2.6, row(151)] },
    { id: 'F1', type: 'dff', in: ['X', 'CLK'], at: [1.4, row(216)], init: q1 },
  ],
  outputs: [{ id: 'q0', from: 'F0', label: 'Q0', at: [3.4, row(86)] }, { id: 'q1', from: 'F1', label: 'Q1', at: [3.4, row(216)] }],
});

// A mod-3 counter: 0, 1, 2, 0, … Bit 0 loads NOR(Q0, Q1), which is 1 only at count 0;
// bit 1 loads Q0. From 3 (11), which it never counts to, the next pulse gives 2.
export const mod3 = (q1 = 0, q0 = 0) => ({
  sequential: true,
  inputs: [{ id: 'CLK', at: [0.25, row(151)] }],
  gates: [
    { id: 'F0', type: 'dff', in: ['Z', 'CLK'], at: [1.4, row(86)], init: q0, loop: [LOOP_TOP, null] },
    { id: 'Z', type: 'nor', in: ['F0', 'F1'], at: [2.6, row(151)] },
    { id: 'F1', type: 'dff', in: ['F0', 'CLK'], at: [1.4, row(216)], init: q1 },
  ],
  outputs: [{ id: 'q0', from: 'F0', label: 'Q0', at: [3.4, row(86)] }, { id: 'q1', from: 'F1', label: 'Q1', at: [3.4, row(216)] }],
});

// The Moore machine: IDLE 00, ONE 01, HELD 11 (Q1 Q0). With those codes bit 0 loads X and
// bit 1 loads X AND Q0. The output "held" is Q1: 1 in HELD only. The code 10 is unused.
export const heldMachine = (q1 = 0, q0 = 0) => ({
  sequential: true,
  inputs: [{ id: 'X', at: [0.25, row(34)] }, { id: 'CLK', at: [0.25, row(164)] }],
  gates: [
    { id: 'F0', type: 'dff', in: ['X', 'CLK'], at: [1.4, row(86)], init: q0 },
    { id: 'A', type: 'and', in: ['X', 'F0'], at: [2.6, row(77)] },
    { id: 'F1', type: 'dff', in: ['A', 'CLK'], at: [3.8, row(86)], init: q1 },
  ],
  outputs: [
    { id: 'q0', from: 'F0', label: 'Q0', at: [2.6, row(138)], bend: 2.1 },
    { id: 'held', from: 'F1', label: 'held', at: [4.6, row(86)] },
  ],
});
const STATE = { '00': 'IDLE', '01': 'ONE', '11': 'HELD', '10': 'the unused code 10' };

// ---- Drawings ----

// Clock and the three bits of a 3-bit counter over eight pulses (each bit flips when all the
// bits below it are 1).
function countWaves() {
  const wave = (f, y, tone) => {
    const pts = [];
    for (let k = 0; k < 8; k++) {
      const v = f(k);
      pts.push([k, y + v], [k + 1, y + v]);
    }
    return { type: 'polyline', points: pts, tone, width: 2 };
  };
  const clk = [];
  for (let k = 0; k < 8; k++) clk.push([k, 7.6], [k, 8.4], [k + 0.5, 8.4], [k + 0.5, 7.6], [k + 1, 7.6]);
  return {
    x: [-1.3, 8.2], y: [-0.4, 8.8], axes: null, grid: false, aspect: 1.25,
    shapes: [
      { type: 'polyline', points: clk, tone: 'muted', width: 1.5 },
      wave((k) => k & 1, 5.4, 'accent'),
      wave((k) => (k >> 1) & 1, 3.3, 'accent'),
      wave((k) => (k >> 2) & 1, 1.2, 'accent'),
      ...[['CLK', 8], ['Q0', 5.9], ['Q1', 3.8], ['Q2', 1.7]].map(([text, y]) => ({ type: 'text', at: [-0.7, y], text, anchor: 'middle', tone: 'ink' })),
      ...Array.from({ length: 8 }, (_, k) => ({ type: 'text', at: [k + 0.5, 0.1], text: String(k), anchor: 'middle', tone: 'amber' })),
    ],
  };
}

// The count sequence of a mod-N counter: N boxes and the jump back to 0.
function modScene(n) {
  const shapes = [];
  for (let k = 0; k < n; k++) {
    shapes.push({ type: 'rect', from: [k + 0.1, 1.6], to: [k + 0.9, 2.6], tone: 'accent' });
    shapes.push({ type: 'text', at: [k + 0.5, 1.95], text: String(k), anchor: 'middle', tone: 'ink' });
  }
  shapes.push({ type: 'polyline', points: [[n - 0.5, 1.6], [n - 0.5, 0.9], [0.5, 0.9]], tone: 'amber', width: 2 });
  shapes.push({ type: 'arrow', from: [0.5, 0.9], to: [0.5, 1.55], tone: 'amber' });
  shapes.push({ type: 'text', at: [8, 3.2], text: `counts 0 to ${n - 1}, then back to 0`, anchor: 'middle', tone: 'muted' });
  return { x: [0, 16], y: [0.4, 3.6], axes: null, grid: false, aspect: 3.2, shapes };
}

// The state diagram: three states, the output under each name, arrows labelled with X.
function stateDiagram() {
  const S = { IDLE: [1.5, 3], ONE: [5, 3], HELD: [8.5, 3] };
  const shapes = [];
  for (const [name, [x, y]] of Object.entries(S)) {
    shapes.push({ type: 'circle', at: [x, y], r: 30, hollow: true, tone: name === 'HELD' ? 'right' : 'accent' });
    shapes.push({ type: 'text', at: [x, y + 0.2], text: name, anchor: 'middle', tone: 'ink' });
    shapes.push({ type: 'text', at: [x, y - 0.55], text: `out ${name === 'HELD' ? 1 : 0}`, anchor: 'middle', tone: 'muted' });
  }
  shapes.push(
    { type: 'arrow', from: [2.5, 3.35], to: [4, 3.35], tone: 'ink' },
    { type: 'text', at: [3.25, 3.65], text: 'X=1', anchor: 'middle', tone: 'ink' },
    { type: 'arrow', from: [6, 3.35], to: [7.5, 3.35], tone: 'ink' },
    { type: 'text', at: [6.75, 3.65], text: 'X=1', anchor: 'middle', tone: 'ink' },
    { type: 'arrow', from: [4, 2.65], to: [2.5, 2.65], tone: 'muted' },
    { type: 'text', at: [3.25, 2.15], text: 'X=0', anchor: 'middle', tone: 'muted' },
    { type: 'polyline', points: [[8.5, 2.05], [8.5, 1], [1.5, 1]], tone: 'muted' },
    { type: 'arrow', from: [1.5, 1], to: [1.5, 2], tone: 'muted' },
    { type: 'text', at: [5, 0.55], text: 'X=0', anchor: 'middle', tone: 'muted' },
    { type: 'polyline', points: [[8.2, 3.95], [8.2, 4.9], [8.8, 4.9]], tone: 'ink' },
    { type: 'arrow', from: [8.8, 4.9], to: [8.8, 4], tone: 'ink' },
    { type: 'text', at: [8.5, 5.25], text: 'X=1', anchor: 'middle', tone: 'ink' },
    { type: 'polyline', points: [[1.2, 3.95], [1.2, 4.9], [1.8, 4.9]], tone: 'muted' },
    { type: 'arrow', from: [1.8, 4.9], to: [1.8, 4], tone: 'muted' },
    { type: 'text', at: [1.5, 5.25], text: 'X=0', anchor: 'middle', tone: 'muted' },
  );
  return { x: [0, 10], y: [0.2, 5.7], axes: null, grid: false, aspect: 1.75, shapes };
}

// ---- Lesson 1: binary counters ----
const binaryCounters = {
  id: 'logic-u4-l1',
  title: 'Binary counters',
  sources: [
    { title: LIEC, where: 'ch. 11, “Binary count sequence” and “Synchronous counters”', url: LIEC_URL },
    { title: MODEL, where: '§3.1 Binary count sequences and §4.4 Synchronous counters', url: MODEL_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>counter</b> is a register that adds 1 on every clock pulse. Look at the count in binary: bit 0 flips every pulse, and each higher bit flips only when <b>all the bits below it are 1</b>. In the waves, Q1 flips at the pulses after counts 1, 3, 5 and 7, and Q2 after 3 and 7.',
      figure: { kind: 'scene', draw: () => countWaves() },
    },
    {
      type: 'explain',
      text: 'In unit 3, each divide-by-2 stage was clocked by the stage before it, so the bits change one after another (a <b>ripple</b> counter). Here both flip-flops share <b>one clock</b>, a <b>synchronous</b> counter, and gates decide what each loads. Bit 0 loads NOT Q0. Bit 1 loads Q1 XOR Q0: it flips exactly when Q0 is 1.',
      figure: { kind: 'logic', circuit: counter2() },
    },
    {
      type: 'sim',
      text: 'Clock the counter (tap CLK up and down) until it reads <b>3</b>: Q1 = 1 and Q0 = 1, with CLK back at 0.',
      sim: { kind: 'logic', circuit: counter2() },
      goal: {
        check: (s) => s.F1 === 1 && s.F0 === 1 && s.CLK === 0,
        done: 'Three pulses: 01, 10, 11. One more pulse and both bits flip together, back to 00.',
      },
    },
    {
      type: 'choice',
      text: 'Why does bit 1 load <b>Q1 XOR Q0</b>?',
      options: ['XOR with Q0 = 1 gives NOT Q1 (a flip); with Q0 = 0 it gives Q1 (a hold)', 'XOR adds the two bits, so Q1 becomes the count', 'XOR is 1 only when both bits are 1', 'It stops the counter at 3'],
      answer: 0,
      hint: 'Work out Q1 XOR 1 and Q1 XOR 0.',
      why: 'X XOR 1 = NOT X and X XOR 0 = X. So bit 1 flips on the pulses when bit 0 is 1, which is the counting rule.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [3, 4, 5, 6, 8]) }),
      text: (v) => `An <b>${v.n}-bit</b> counter starts at 0. What is the highest count it reaches before it wraps back to 0?`,
      answer: (v) => 2 ** v.n - 1,
      tolerance: EXACT,
      hint: 'n bits hold 2ⁿ values, starting from 0.',
      solution: (v) => [`${v.n} bits hold 2<sup>${v.n}</sup> = ${2 ** v.n} values: 0 to ${2 ** v.n - 1}.`, `Highest count: <b>${2 ** v.n - 1}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ p: pick(rng, [19, 21, 25, 27, 35, 38, 41, 45]) }),
      text: (v) => `A <b>4-bit</b> counter starts at 0 and receives <b>${v.p}</b> clock pulses. What does it read?`,
      answer: (v) => v.p % 16,
      tolerance: EXACT,
      hint: 'It wraps to 0 every 16 pulses.',
      solution: (v) => [`Every 16 pulses it is back at 0. ${v.p} = ${Math.floor(v.p / 16)} × 16 + ${v.p % 16}.`, `It reads <b>${v.p % 16}</b>.`],
    },
    {
      type: 'choice',
      text: 'What does sharing one clock buy over a ripple counter?',
      options: ['All the bits change together on the clock edge', 'It needs fewer flip-flops', 'It can count higher with the same bits', 'It needs no gates'],
      answer: 0,
      hint: 'In a ripple counter, when does the last bit change?',
      why: 'In a ripple counter each stage waits for the one before, so the bits settle one after another. A synchronous counter clocks every flip-flop at the same edge, so the new count appears all at once.',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const start = pick(rng, [0, 1, 2, 3]);
        return { start, target: (start + pick(rng, [2, 3])) % 4 };
      },
      text: (v) => `The counter starts at <b>${v.start}</b>. Clock it to <b>${v.target}</b>, with CLK back at 0, and press Check.`,
      sim: { kind: 'logic', circuit: (v) => counter2(v.start >> 1, v.start & 1) },
      goal: { check: (s, c, v) => count(s) === v.target && s.CLK === 0 },
      hint: 'Each full pulse (CLK up, then down) adds 1; after 3 comes 0.',
      solution: (v) => {
        const n = (v.target - v.start + 4) % 4;
        return [`From ${v.start} to ${v.target} is ${n} pulse${n === 1 ? '' : 's'} (after 3 the count wraps to 0).`, `Tap CLK up and down ${n} times.`];
      },
    },
  ],
};

// ---- Lesson 2: mod-N counters ----
const F_CLK = 48000;
const modNSim = {
  kind: 'scene',
  controls: [{ id: 'n', label: 'modulus N', min: 2, max: 16, step: 1, value: 2 }],
  compute: (c) => ({ ffs: flipFlopsFor(c.n), fout: modOut(F_CLK, c.n) }),
  draw: (c) => modScene(c.n),
  readouts: [
    { label: 'flip-flops needed', unit: '', get: (s) => s.ffs },
    { label: 'output frequency', unit: 'Hz', get: (s) => s.fout },
  ],
};
const MOD_TASKS = [3, 4, 6, 8, 16];

const modN = {
  id: 'logic-u4-l2',
  title: 'Mod-N counters',
  sources: [
    { title: MODEL, where: '§3.4 Limiting count range, §4.5 Modulus and §4.6 Frequency division', url: MODEL_URL },
    { title: LIEC, where: 'ch. 11, “Synchronous counters”', url: LIEC_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A counter that goes 0, 1, …, N − 1 and then back to 0 is a <b>mod-N</b> counter (N is its <b>modulus</b>). Two flip-flops can hold four counts, but this one counts only 0, 1, 2: bit 0 loads NOR(Q0, Q1), which is 1 only at count 0, and bit 1 loads Q0.',
      figure: { kind: 'logic', circuit: mod3() },
    },
    {
      type: 'sim',
      text: 'Clock it to <b>2</b> (Q1 = 1, Q0 = 0) with CLK back at 0. Then guess the next count before you try it.',
      sim: { kind: 'logic', circuit: mod3() },
      goal: {
        check: (s) => s.F1 === 1 && s.F0 === 0 && s.CLK === 0,
        done: 'At 2, NOR(0, 1) = 0 and Q0 = 0, so both flip-flops load 0: the next pulse gives 0, not 3.',
      },
    },
    {
      type: 'choice',
      text: 'Suppose the counter powers up at <b>3</b> (Q1 = 1, Q0 = 1), a count it never reaches. What comes after the next pulse?',
      options: ['2', '0', '3 again, for ever', '1'],
      answer: 0,
      hint: 'Work out each D: bit 0 loads NOR(1, 1), bit 1 loads Q0.',
      why: 'NOR(1, 1) = 0 and Q0 = 1, so the flip-flops load Q1 = 1, Q0 = 0: count 2. From there it counts normally, so it can’t get stuck outside 0 to 2.',
    },
    {
      type: 'sim',
      text: `A mod-N counter’s top bit makes one cycle for every N clock pulses, so it divides the clock by N. With a <b>48 kHz</b> clock, set N for a <b>4 kHz</b> output.`,
      sim: modNSim,
      goal: {
        check: (s, c) => c.n === 12,
        done: '48 kHz ÷ 12 = 4 kHz. A count of 0 to 11 needs 4 flip-flops: 3 hold only 8 counts.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [5, 6, 9, 10, 12, 20, 25, 60, 100]) }),
      text: (v) => `How many flip-flops does a <b>mod-${v.n}</b> counter need?`,
      answer: (v) => flipFlopsFor(v.n),
      tolerance: EXACT,
      hint: 'k flip-flops hold 2ᵏ counts. Find the smallest k with 2ᵏ ≥ N.',
      solution: (v) => {
        const k = flipFlopsFor(v.n);
        return [`2<sup>${k - 1}</sup> = ${2 ** (k - 1)} is too few for ${v.n} counts; 2<sup>${k}</sup> = ${2 ** k} is enough.`, `<b>${k}</b> flip-flops.`];
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ f: pick(rng, [1e6, 2e6, 10e6]), n: pick(rng, [5, 10, 25, 50]) }),
      text: (v) => `A <b>${v.f / 1e6} MHz</b> clock drives a <b>mod-${v.n}</b> counter. What is the frequency of its top bit?`,
      unit: 'Hz',
      answer: (v) => modOut(v.f, v.n),
      hint: 'One output cycle per N clock pulses.',
      solution: (v) => [`f = ${v.f / 1e6} MHz ÷ ${v.n}.`, `f = <b>${modOut(v.f, v.n) / 1000} kHz</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ n: pick(rng, MOD_TASKS) }),
      text: (v) => `The clock is 48 kHz. Set N so the output is <b>${modOut(F_CLK, v.n) / 1000} kHz</b>, and press Check.`,
      sim: modNSim,
      goal: { check: (s, c, v) => c.n === v.n },
      hint: 'N = clock frequency ÷ output frequency.',
      solution: (v) => [`N = 48 kHz ÷ ${modOut(F_CLK, v.n) / 1000} kHz = ${v.n}.`, `Set N to <b>${v.n}</b>.`],
    },
  ],
};

// ---- Lesson 3: a Moore state machine ----
const STATE_TASKS = [
  { from: [0, 0], to: [0, 1] },
  { from: [0, 0], to: [1, 1] },
  { from: [1, 1], to: [0, 0] },
  { from: [0, 1], to: [1, 1] },
];

const moore = {
  id: 'logic-u4-l3',
  title: 'A Moore state machine',
  sources: [
    { title: LIEC, where: 'ch. 11, “Finite State Machines” (state diagram; Moore and Mealy)', url: LIEC_URL },
    { title: VAL, where: 'ch. 10, Finite State Machines (Moore: the output depends only on the state)', url: VAL_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>state machine</b> is a few flip-flops that hold which <b>state</b> it is in, plus gates that pick the next state from the input at each clock edge. Ours turns its output on only once the input X has been 1 at <b>two clock edges in a row</b>, like a button that must be held. The circles are states; each arrow is the move at the next clock edge for that X.',
      figure: { kind: 'scene', draw: () => stateDiagram() },
    },
    {
      type: 'choice',
      text: 'Each state lists its own output (out 0 or out 1). In this kind of machine, a <b>Moore</b> machine, what does the output depend on?',
      options: ['Only the current state', 'The current state and the input X', 'Only the input X', 'The clock'],
      answer: 0,
      hint: 'Where is the output written in the diagram?',
      why: 'A Moore machine’s output is part of each state. (In a Mealy machine the output depends on the state and the input.)',
    },
    {
      type: 'explain',
      text: 'Give each state a code: IDLE = 00, ONE = 01, HELD = 11 (Q1 Q0). Then the gates are tiny: bit 0 loads X, and bit 1 loads X AND Q0. The output “held” is just Q1. Choosing the codes well is what keeps the logic this small.',
      figure: { kind: 'logic', circuit: heldMachine() },
    },
    {
      type: 'sim',
      text: 'Set X and clock the machine until the output <b>held</b> lights. Then set X to 0 and watch: the output waits for the next clock edge.',
      sim: { kind: 'logic', circuit: heldMachine() },
      goal: {
        check: (s) => s.F1 === 1,
        done: 'X = 1 at two rising edges: IDLE → ONE → HELD. A Moore output changes only with the state, so it holds until a clock edge sees X = 0.',
      },
    },
    {
      type: 'choice',
      text: 'The machine is in HELD and X drops to 0 between clock edges. What does the output do?',
      options: ['Stays 1 until the next clock edge, then goes to 0', 'Goes to 0 at once', 'Stays 1 for ever', 'Goes to 0 after two clock edges'],
      answer: 0,
      hint: 'The output comes from the state. When does the state change?',
      why: 'The state changes only on a clock edge. At the next edge X = 0 sends it to IDLE, and only then does the output fall.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [3, 5, 6, 9, 12, 17]) }),
      text: (v) => `A state machine has <b>${v.k}</b> states. How many flip-flops does it need to hold its state?`,
      answer: (v) => flipFlopsFor(v.k),
      tolerance: EXACT,
      hint: 'k flip-flops give 2ᵏ codes.',
      solution: (v) => [`${flipFlopsFor(v.k)} flip-flops give ${2 ** flipFlopsFor(v.k)} codes, enough for ${v.k} states; one fewer gives only ${2 ** (flipFlopsFor(v.k) - 1)}.`, `<b>${flipFlopsFor(v.k)}</b> flip-flops.`],
    },
    {
      type: 'choice',
      text: 'The code <b>10</b> is never used. If the machine powers up in 10 with X = 1, where is it after the next clock edge?',
      options: ['ONE (01)', 'HELD (11)', 'IDLE (00)', 'Still 10'],
      answer: 0,
      hint: 'Bit 0 loads X; bit 1 loads X AND Q0, and Q0 is 0.',
      why: 'Bit 0 loads X = 1 and bit 1 loads 1 AND 0 = 0, giving 01: ONE. A good design checks that unused codes lead back into the diagram.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [0, 1, 2, 3]) }),
      text: (v) => {
        const { from, to } = STATE_TASKS[v.t];
        return `The machine is in <b>${STATE[from.join('')]}</b>. Get it to <b>${STATE[to.join('')]}</b> with CLK back at 0, and press Check.`;
      },
      sim: { kind: 'logic', circuit: (v) => heldMachine(...STATE_TASKS[v.t].from) },
      goal: { check: (s, c, v) => s.F1 === STATE_TASKS[v.t].to[0] && s.F0 === STATE_TASKS[v.t].to[1] && s.CLK === 0 },
      hint: 'Set X first, then give one clock pulse (CLK up, then down) per move along an arrow.',
      solution: (v) => {
        const { from, to } = STATE_TASKS[v.t];
        const path = { '00>01': 'X = 1, one pulse', '00>11': 'X = 1, two pulses (IDLE → ONE → HELD)', '11>00': 'X = 0, one pulse', '01>11': 'X = 1, one pulse' }[`${from.join('')}>${to.join('')}`];
        return [`Follow the arrows from ${STATE[from.join('')]} to ${STATE[to.join('')]}: ${path}.`];
      },
    },
  ],
};

export default { id: 'logic-u4', title: 'Counters & state machines', lessons: [binaryCounters, modN, moore] };
