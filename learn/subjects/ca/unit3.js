// Circuit Analysis, Unit 3: node-voltage analysis, mesh-current analysis and superposition,
// all on one two-source circuit (the kind ECE 2342 solves by hand).
import { formatSI as fmt, near, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC10 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_10.html';

// V1 (+ at a) feeds R1 into node n; R2 runs from n to V2 (+ at b); R3 runs from n to ground.
// A source that is off is 0 V: a plain wire, which is how superposition turns one off.
export const tCircuit = ({ V1 = 12, V2, R3 = 2000, on1 = true, on2 = true }) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: on1 ? V1 : 0 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'n', value: 2000 },
    { id: 'R2', type: 'R', n1: 'n', n2: 'b', value: 1000 },
    { id: 'V2', type: 'V', n1: 'b', n2: 'gnd', value: on2 ? V2 : 0 },
    { id: 'R3', type: 'R', n1: 'n', n2: 'gnd', value: R3 },
  ],
});

// V1 down the left, R1 and R2 along the top meeting at node n, R3 down the middle, V2 down
// the right, ground along the bottom. Each wire's dots follow the branch current it carries.
const tLayout = () => {
  const L = 78, M = 168, R = 274, T = 45, B = 165;
  const r1 = [{ el: 'R1', sign: 1 }], r2 = [{ el: 'R2', sign: 1 }], r3 = [{ el: 'R3', sign: 1 }];
  return {
    w: 344,
    h: 200,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, T + 20], b: [L, B - 20], label: 1 },
      { el: 'R1', draw: 'resistor', a: [96, T], b: [150, T], label: -1 },
      { el: 'R2', draw: 'resistor', a: [190, T], b: [250, T], label: -1 },
      { el: 'R3', draw: 'resistor', a: [M, T + 20], b: [M, B - 20], label: -1 },
      { el: 'V2', draw: 'battery', a: [R, T + 20], b: [R, B - 20], label: -1 },
    ],
    wires: [
      { pts: [[L, T + 20], [L, T], [96, T]], flow: r1 },
      { pts: [[150, T], [M, T]], flow: r1 },
      { pts: [[M, T], [190, T]], flow: r2 },
      { pts: [[M, T], [M, T + 20]], flow: r3 },
      { pts: [[250, T], [R, T], [R, T + 20]], flow: r2 },
      { pts: [[M, B - 20], [M, B]], flow: r3 },
      { pts: [[M, B], [L, B], [L, B - 20]], flow: r1 },
      { pts: [[R, B - 20], [R, B], [M, B]], flow: r2 },
    ],
    junctions: [[M, T], [M, B]],
    terminals: [{ at: [M, T], text: 'n' }],
    grounds: [[M, B]],
  };
};

const vn = { label: 'v at node n', unit: 'V', get: (s) => s.v.n };
const cur = (id, arrow) => ({ label: `I(${id}) ${arrow}`, unit: 'A', get: (s) => s.i[id] });
const branchReadouts = [vn, cur('R1', '→'), cur('R2', '→'), cur('R3', '↓')];
const v2Slider = (value) => ({ id: 'V2', label: 'V2', min: 0, max: 12, step: 0.5, value, unit: 'V' });
const nodeSim = { layout: tLayout(), controls: [v2Slider(0)], build: (c) => tCircuit({ V2: c.V2 }), readouts: branchReadouts };

// The one-node formula, from KCL at n with every current written by Ohm's law
const nodeV = (V1, V2, R1, R2, R3) => (V1 / R1 + V2 / R2) / (1 / R1 + 1 / R2 + 1 / R3);

// ---- Lesson 1: node-voltage analysis ----
const nodal = {
  id: 'ca-u3-l1',
  title: 'Node-voltage analysis',
  sources: [{ title: LIEC, where: 'ch. 10, “Node voltage method”', url: LIEC10 }],
  steps: [
    {
      type: 'explain',
      text: 'With two sources, series-parallel shortcuts run out. <b>Node-voltage analysis</b> always works: call one node the <b>reference</b> (0 V, the ground symbol), give every other node an unknown voltage, and write <b>KCL</b> at each one, with every current written from the node voltages by Ohm’s law. Here only node <b>n</b> is unknown.',
      figure: { layout: tLayout(), build: () => tCircuit({ V2: 4 }) },
    },
    {
      type: 'sim',
      text: 'V1 = 12 V and R1 = 2 kΩ on the left, V2 and R2 = 1 kΩ on the right, R3 = 2 kΩ down the middle. Change <b>V2</b> until node n sits at <b>5 V</b>. The arrows on the readouts are the directions we assumed.',
      sim: nodeSim,
      goal: {
        check: (s) => near(s.v.n, 5),
        done: 'V2 = 4 V. Check KCL at n: 3.5 mA arrives through R1, and 2.5 mA leaves through R3 and 1 mA through R2.',
      },
    },
    {
      type: 'explain',
      text: 'Written out, KCL at n says the currents leaving n add to zero: (v<sub>n</sub> − V1)/R1 + v<sub>n</sub>/R3 + (v<sub>n</sub> − V2)/R2 = 0. Solving for the one unknown gives v<sub>n</sub> = (V1/R1 + V2/R2) / (1/R1 + 1/R2 + 1/R3). Kuphaldt writes the same equation with conductances, G = 1/R.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V1: pick(rng, [9, 12, 15]), V2: pick(rng, [3, 6]), R1: pick(rng, [1000, 2000]), R3: pick(rng, [1000, 3000]) }),
      text: (v) => `In the same circuit shape, V1 = ${fmt(v.V1, 'V')}, R1 = ${fmt(v.R1, 'Ω')}, V2 = ${fmt(v.V2, 'V')}, R2 = 1 kΩ and R3 = ${fmt(v.R3, 'Ω')}. What is the voltage at node n?`,
      answer: (v) => nodeV(v.V1, v.V2, v.R1, 1000, v.R3),
      unit: 'V',
      hint: 'v<sub>n</sub> = (V1/R1 + V2/R2) / (1/R1 + 1/R2 + 1/R3). Working in mA and kΩ keeps the numbers small.',
      solution: (v) => {
        const k = (r) => r / 1000;
        return [
          `Top: ${v.V1}/${k(v.R1)} + ${v.V2}/1 = ${fmt(v.V1 / k(v.R1) + v.V2, '')} mA`,
          `Bottom: 1/${k(v.R1)} + 1/1 + 1/${k(v.R3)} = ${fmt(1 / k(v.R1) + 1 + 1 / k(v.R3), '')} mS`,
          `v<sub>n</sub> = <b>${fmt(nodeV(v.V1, v.V2, v.R1, 1000, v.R3), 'V')}</b>`,
        ];
      },
    },
    {
      type: 'choice',
      text: 'Set V2 high enough (say 10 V) and the readout for I(R2) turns <b>negative</b>. What does that mean?',
      options: [
        'R2’s current flows the other way from the arrow we assumed: from V2 into node n',
        'The analysis went wrong and has to be redone',
        'R2 is giving out power',
        'No current flows through R2',
      ],
      answer: 0,
      hint: 'We picked the arrow directions before solving.',
      why: 'An assumed direction is a guess. A negative answer just means the current runs the opposite way; the size is still right.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ target: pick(rng, [4.5, 7, 8]) }),
      text: (v) => `Set V2 so node n sits at <b>${fmt(v.target, 'V')}</b>, then press Check.`,
      sim: nodeSim,
      goal: { check: (s, c, v) => near(s.v.n, v.target) },
      hint: 'In this circuit v<sub>n</sub> = (6 mA + V2/1 kΩ) / 2 mS = 3 V + V2/2.',
      solution: (v) => [`v<sub>n</sub> = 3 + V2/2, so V2 = 2 × (${v.target} − 3) = <b>${fmt(2 * (v.target - 3), 'V')}</b>`],
    },
  ],
};

// ---- Lesson 2: mesh-current analysis ----
const meshReadouts = [
  { label: 'Mesh I1 ↻', unit: 'A', get: (s) => s.i.R1 },
  { label: 'Mesh I2 ↻', unit: 'A', get: (s) => s.i.R2 },
  { label: 'I(R3) = I1 − I2', unit: 'A', get: (s) => s.i.R3 },
];
const meshSim = {
  layout: tLayout(),
  controls: [{ id: 'R3', label: 'R3', min: 500, max: 10000, step: 500, value: 2000, unit: 'Ω' }],
  build: (c) => tCircuit({ V2: 9, R3: c.R3 }),
  readouts: meshReadouts,
};
// Mesh I1 from the two KVL equations, by Cramer's rule
const meshI1 = (V1, V2, R1, R2, R3) => (-V1 * (R2 + R3) + R3 * V2) / (R3 * R3 - (R1 + R3) * (R2 + R3));

const mesh = {
  id: 'ca-u3-l2',
  title: 'Mesh-current analysis',
  sources: [{ title: LIEC, where: 'ch. 10, “Mesh current method”, “Mesh Current, conventional method”', url: LIEC10 }],
  steps: [
    {
      type: 'explain',
      text: '<b>Mesh-current analysis</b> works with loops instead of nodes. Imagine a current circling each window of the circuit, both clockwise: <b>I1</b> on the left, <b>I2</b> on the right. A part in only one window carries that window’s current. R3, shared by both, carries the <b>difference</b>, I1 − I2. Write KVL around each window and solve.',
      figure: { layout: tLayout(), build: () => tCircuit({ V2: 9 }) },
    },
    {
      type: 'sim',
      text: 'V2 is now fixed at 9 V. Change <b>R3</b> until mesh current <b>I2</b> is zero, so V2 carries no current at all.',
      sim: meshSim,
      goal: {
        check: (s) => Math.abs(s.i.R2) < 1e-6,
        done: 'R3 = 6 kΩ. Then all of I1 (1.5 mA) goes down R3, node n sits at exactly 9 V, and V2 neither gives nor takes current.',
      },
    },
    {
      type: 'choice',
      text: 'Back at R3 = 2 kΩ, I2 reads <b>−1.5 mA</b>. What is that current really doing?',
      options: [
        'Circling the right window counterclockwise: out of V2’s + terminal into node n',
        'Flowing clockwise, but only 1.5 mA of it',
        'Nothing: a negative mesh current is not physical',
        'Charging V2',
      ],
      answer: 0,
      hint: 'We assumed clockwise. What does a minus sign say about an assumed direction?',
      why: 'The minus sign flips the assumed direction. So V2 pushes 1.5 mA up out of its + terminal and into node n, adding to what comes through R1.',
    },
    {
      type: 'explain',
      text: 'Going clockwise round each window and adding the drops gives two equations:<br>left: (R1 + R3)·I1 − R3·I2 = V1<br>right: R3·I1 − (R2 + R3)·I2 = V2<br>Two equations, two unknowns. Solve them by substitution, or by Cramer’s rule as Kuphaldt does.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ R3: pick(rng, [1000, 2000, 3000]), V2: pick(rng, [3, 6]) }),
      text: (v) => `With V1 = 12 V, R1 = 2 kΩ, R2 = 1 kΩ, R3 = ${fmt(v.R3, 'Ω')} and V2 = ${fmt(v.V2, 'V')}, what is mesh current <b>I1</b>?`,
      answer: (v) => meshI1(12, v.V2, 2000, 1000, v.R3),
      unit: 'A',
      hint: 'Left: (R1 + R3)·I1 − R3·I2 = 12. Right: R3·I1 − (R2 + R3)·I2 = V2. Solve the right one for I2 and put it into the left one.',
      solution: (v) => {
        const a = 2 + v.R3 / 1000, r = v.R3 / 1000, d = 1 + v.R3 / 1000; // kΩ
        return [
          `In kΩ and mA: ${a}·I1 − ${r}·I2 = 12 and ${r}·I1 − ${d}·I2 = ${minus(v.V2)}`,
          `From the second: I2 = (${r}·I1 − ${paren(v.V2)}) / ${d}`,
          `Substituting: I1 = <b>${fmt(meshI1(12, v.V2, 2000, 1000, v.R3), 'A')}</b>`,
        ];
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ I1: pick(rng, [4, 5, 6]), I2: pick(rng, [1, -1.5, 2.5]) }),
      text: (v) => `Two clockwise mesh currents share a resistor: I1 = ${minus(v.I1)} mA and I2 = ${minus(v.I2)} mA. What current does the shared resistor carry, in I1’s direction?`,
      answer: (v) => (v.I1 - v.I2) / 1000,
      unit: 'A',
      hint: 'Inside the shared resistor the two clockwise currents run in opposite directions.',
      solution: (v) => [`I1 − I2 = ${minus(v.I1)} − ${paren(v.I2)} = <b>${fmt((v.I1 - v.I2) / 1000, 'A')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, [{ target: 6e-3, R3: 1000 }, { target: 1.5e-3, R3: 6000 }, { target: 0.9375e-3, R3: 10000 }]),
      text: (v) => `Set R3 so that it carries <b>${fmt(v.target, 'A')}</b>, then press Check.`,
      sim: meshSim,
      goal: { check: (s, c, v) => near(s.i.R3, v.target) },
      hint: 'A smaller R3 pulls node n down and takes more current. Watch I(R3) as you move the slider.',
      solution: (v) => [`R3 = <b>${fmt(v.R3, 'Ω')}</b> gives I(R3) = I1 − I2 = ${fmt(v.target, 'A')}.`],
    },
  ],
};

// ---- Lesson 3: superposition ----
const superSim = {
  layout: tLayout(),
  controls: [
    { type: 'toggle', id: 'on1', label: 'V1 on', value: false },
    { type: 'toggle', id: 'on2', label: 'V2 on', value: false },
    v2Slider(6),
  ],
  build: (c) => tCircuit({ V2: c.V2, on1: c.on1, on2: c.on2 }),
  readouts: [vn, cur('R3', '↓')],
};

const superposition = {
  id: 'ca-u3-l3',
  title: 'Superposition',
  sources: [{ title: LIEC, where: 'ch. 10, “Superposition Theorem”', url: LIEC10 }],
  steps: [
    {
      type: 'explain',
      text: '<b>Superposition</b>: in a circuit of linear parts (resistors and sources), you can find what each source does <b>on its own</b> and add the results. To leave a voltage source out, replace it with a plain wire (0 V); to leave a current source out, replace it with a gap.',
      figure: { layout: tLayout(), build: () => tCircuit({ V2: 6 }) },
    },
    {
      type: 'sim',
      text: 'Both sources start switched off (each one a plain wire). Turn on <b>V1</b> alone and note v<sub>n</sub>; then try <b>V2</b> alone; then turn on both.',
      sim: superSim,
      goal: {
        check: (s, c) => c.on1 && c.on2,
        done: 'V1 alone gives 3 V at n and V2 alone (at 6 V) gives 3 V; together, 3 + 3 = 6 V. Each source’s share simply adds.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V1: pick(rng, [6, 12, 18]) }),
      text: (v) => `With V2 switched off (a wire), R2 = 1 kΩ and R3 = 2 kΩ are in parallel. If V1 = ${fmt(v.V1, 'V')} and R1 = 2 kΩ, what is v<sub>n</sub>?`,
      answer: (v) => v.V1 / 4,
      unit: 'V',
      hint: 'R2 ∥ R3 = 667 Ω, which forms a voltage divider with R1.',
      solution: (v) => [
        'R2 ∥ R3 = (1 × 2)/(1 + 2) kΩ = 667 Ω',
        `v<sub>n</sub> = ${v.V1} × 0.667 / (2 + 0.667) = ${v.V1} × 0.25 = <b>${fmt(v.V1 / 4, 'V')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V2: pick(rng, [4, 8, 10]) }),
      text: (v) => `Now V1 is the wire. R1 = 2 kΩ and R3 = 2 kΩ are in parallel (1 kΩ), in series with R2 = 1 kΩ. What does V2 = ${fmt(v.V2, 'V')} alone put at node n?`,
      answer: (v) => v.V2 / 2,
      unit: 'V',
      hint: 'A divider of two equal 1 kΩ halves.',
      solution: (v) => [`v<sub>n</sub> = ${v.V2} × 1 / (1 + 1) = <b>${fmt(v.V2 / 2, 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'Where does superposition <b>fail</b>?',
      options: [
        'In a circuit with a diode or LED, whose current is not proportional to its voltage',
        'In any circuit with more than two sources',
        'Whenever the two sources have different voltages',
        'With current sources',
      ],
      answer: 0,
      hint: 'The method relies on every part being linear.',
      why: 'Adding effects only works when every part is linear, like a resistor. A diode is either blocking or dropping about 0.7 V, so its response to two sources is not the sum of its responses to each.',
    },
    {
      type: 'choice',
      text: 'With V2 at 6 V, each source alone puts 3 V across R3, so R3 dissipates 4.5 mW either way. With <b>both</b> on, how much power does R3 dissipate?',
      options: [
        '18 mW: the voltages add to 6 V, and power goes as V²/R',
        '9 mW: the two powers add',
        '4.5 mW: the same as either alone',
        '0 mW: the sources cancel',
      ],
      answer: 0,
      hint: 'Find v<sub>n</sub> with both on first, then P = v²/R.',
      why: 'Voltages and currents superpose; power does not, because it goes as the square: (3 V + 3 V)² / 2 kΩ = 18 mW, not 4.5 + 4.5 = 9 mW. Use superposition to find v and i, then work out the power.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ target: pick(rng, [4, 7, 9]) }),
      text: (v) => `With <b>both</b> sources on, set V2 so node n sits at <b>${fmt(v.target, 'V')}</b>, then press Check.`,
      sim: superSim,
      goal: { check: (s, c, v) => c.on1 && c.on2 && near(s.v.n, v.target) },
      hint: 'V1 alone always gives 3 V. V2 alone gives V2/2. Add them.',
      solution: (v) => [`3 + V2/2 = ${v.target}, so V2 = <b>${fmt(2 * (v.target - 3), 'V')}</b>, with both sources on.`],
    },
  ],
};

export default { id: 'ca-u3', title: 'Nodal & mesh', lessons: [nodal, mesh, superposition] };
