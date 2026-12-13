// Circuit Analysis, Unit 5: op-amp building blocks with the two ideal rules: the
// non-inverting amplifier and the follower, the summing amplifier, and the difference amplifier.
import { formatSI as fmt, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { opampPins } from '../../js/schematic.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const LIEC3 = 'Kuphaldt, Lessons In Electric Circuits, Vol. III (Semiconductors)';
const SEMI8 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI_8.html';
const LIEC4 = 'Kuphaldt, Lessons In Electric Circuits, Vol. IV (Digital)';
const DIGI13 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/DIGI_13.html';
const FOP = 'Fiore, Operational Amplifiers and Linear Integrated Circuits: Theory and Application';
const FOP42 = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Operational_Amplifiers_and_Linear_Integrated_Circuits_-_Theory_and_Application_(Fiore)/04%3A_Basic_Op_Amp_Circuits/4.02%3A_Inverting_and_Noninverting_Amplifiers';

// Every op amp here is ideal and runs from ±12 V rails.
const RAIL = 12;
const opamp = (plus, minusNode, out) => ({ id: 'U1', type: 'OA', plus, minus: minusNode, out, lo: -RAIL, hi: RAIL });
const r2 = (x) => Math.round(x * 100) / 100;
const linear = (s) => s.mode.U1 === 'linear';

// ---- circuits ----
export const nonInv = ({ vin, rf, ri = 2000 }) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'in', n2: 'gnd', value: vin },
    { id: 'Ri', type: 'R', n1: 'n', n2: 'gnd', value: ri },
    { id: 'Rf', type: 'R', n1: 'n', n2: 'out', value: rf },
    opamp('in', 'n', 'out'),
  ],
});

// A 10 kΩ / 10 kΩ divider from vs, its midpoint d feeding the load straight (S1) or through a
// follower (S2).
export const follower = ({ vs = 5, rl, buffered }) => ({
  elements: [
    { id: 'VS', type: 'V', n1: 'top', n2: 'gnd', value: vs },
    { id: 'R1', type: 'R', n1: 'top', n2: 'd', value: 10000 },
    { id: 'R2', type: 'R', n1: 'd', n2: 'gnd', value: 10000 },
    opamp('d', 'o', 'o'),
    { id: 'S1', type: 'S', n1: 'd', n2: 'load', closed: !buffered },
    { id: 'S2', type: 'S', n1: 'o', n2: 'load', closed: buffered },
    { id: 'RL', type: 'R', n1: 'load', n2: 'gnd', value: rl },
  ],
});

export const summer = ({ v1, v2, r1, r2: rTwo, rf }) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: v1 },
    { id: 'V2', type: 'V', n1: 'b', n2: 'gnd', value: v2 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'n', value: r1 },
    { id: 'R2', type: 'R', n1: 'b', n2: 'n', value: rTwo },
    { id: 'Rf', type: 'R', n1: 'n', n2: 'out', value: rf },
    opamp('gnd', 'n', 'out'),
  ],
});

// V1 → R1 → −, R2 from − to out; V2 → R3 (= R1) → +, R4 (= R2) from + to ground.
export const diffAmp = ({ v1, v2, r1 = 10000, r2: rTwo }) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: v1 },
    { id: 'V2', type: 'V', n1: 'b', n2: 'gnd', value: v2 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'n', value: r1 },
    { id: 'R2', type: 'R', n1: 'n', n2: 'out', value: rTwo },
    { id: 'R3', type: 'R', n1: 'b', n2: 'p', value: r1 },
    { id: 'R4', type: 'R', n1: 'p', n2: 'gnd', value: rTwo },
    opamp('p', 'n', 'out'),
  ],
});

// ---- layouts ----
// The non-inverting amp: V1 below the + input, Ri from the − input out to the left and down to
// ground, Rf over the top to the output.
const AMP1 = { el: 'U1', draw: 'opamp', at: [190, 100], label: false };
const P1 = opampPins(AMP1);
const nonInvLayout = () => {
  const ri = [{ el: 'Ri', sign: 1 }], rf = [{ el: 'Rf', sign: 1 }];
  return {
    w: 320,
    h: 200,
    parts: [
      { el: 'V1', draw: 'battery', a: [120, 128], b: [120, 172], label: -1 },
      { el: 'Ri', draw: 'resistor', a: [118, 86], b: [66, 86], label: 1 },
      { el: 'Rf', draw: 'resistor', a: [150, 40], b: [230, 40], label: -1 },
      AMP1,
    ],
    wires: [
      { pts: [P1.plus, [120, P1.plus[1]], [120, 128]], flow: [] },
      { pts: [P1.minus, [130, 86]], flow: [] },
      { pts: [[130, 86], [118, 86]], flow: ri },
      { pts: [[66, 86], [46, 86], [46, 172]], flow: ri },
      { pts: [[130, 86], [130, 40], [150, 40]], flow: rf },
      { pts: [[230, 40], [252, 40], [252, P1.out[1]]], flow: rf },
      { pts: [P1.out, [252, P1.out[1]]], flow: [{ el: 'Rf', sign: -1 }] },
      { pts: [[252, P1.out[1]], [290, P1.out[1]]], flow: [] },
    ],
    junctions: [[130, 86], [252, P1.out[1]]],
    grounds: [[46, 172], [120, 172]],
    terminals: [{ at: [290, P1.out[1]], text: 'Vout' }],
  };
};

// The follower: the divider down the left, its midpoint d into the + input; S1 joins d straight
// to the load, S2 joins the op amp's output to it instead. The load's value shows on its slider.
const AMP2 = { el: 'U1', draw: 'opamp', at: [250, 94], text: 'follower' };
const P2 = opampPins(AMP2);
const DX = 110, JX = 196, KX = 296, FX = 206, LX = 346, LY = 128; // divider, branch, output node, load
const followerLayout = () => {
  const r1 = [{ el: 'R1', sign: 1 }], r2f = [{ el: 'R2', sign: 1 }], s1 = [{ el: 'S1', sign: 1 }], s2 = [{ el: 'S2', sign: 1 }];
  return {
    w: 360,
    h: 205,
    parts: [
      { el: 'VS', draw: 'battery', a: [30, 70], b: [30, 180], label: -1 },
      { el: 'R1', draw: 'resistor', a: [DX, 42], b: [DX, 96], label: -1 },
      { el: 'R2', draw: 'resistor', a: [DX, 120], b: [DX, 180], label: -1 },
      AMP2,
      { el: 'S1', draw: 'switch', a: [JX + 16, 160], b: [JX + 60, 160], label: false },
      { el: 'S2', draw: 'switch', a: [KX + 4, P2.out[1]], b: [KX + 36, P2.out[1]], label: false },
      { el: 'RL', draw: 'resistor', a: [LX, LY + 10], b: [LX, 180], label: false },
    ],
    wires: [
      { pts: [[30, 70], [30, 30], [DX, 30], [DX, 42]], flow: r1 },
      { pts: [[DX, 96], [DX, 108]], flow: r1 },
      { pts: [[DX, 108], [DX, 120]], flow: r2f },
      { pts: [[DX, 108], [JX, 108]], flow: s1 },
      { pts: [[JX, 108], P2.plus], flow: [] },
      { pts: [[JX, 108], [JX, 160], [JX + 16, 160]], flow: s1 },
      { pts: [[JX + 60, 160], [322, 160], [322, LY], [LX, LY]], flow: s1 },
      { pts: [P2.out, [KX, P2.out[1]]], flow: s2 },
      { pts: [[KX, P2.out[1]], [KX, 56], [FX, 56], [FX, P2.minus[1]], P2.minus], flow: [] },
      { pts: [[KX, P2.out[1]], [KX + 4, P2.out[1]]], flow: s2 },
      { pts: [[KX + 36, P2.out[1]], [LX, P2.out[1]], [LX, LY]], flow: s2 },
      { pts: [[LX, LY], [LX, LY + 10]], flow: [{ el: 'RL', sign: 1 }] },
    ],
    junctions: [[DX, 108], [JX, 108], [KX, P2.out[1]], [LX, LY]],
    grounds: [[30, 180], [DX, 180], [LX, 180]],
    terminals: [],
  };
};

// The summer and the difference amp share a frame: input 1 along the − input's line, input 2
// on a lower line, the feedback resistor over the top.
const AMP3 = { el: 'U1', draw: 'opamp', at: [215, 100], text: 'op amp' };
const P3 = opampPins(AMP3);
const NX = 150; // the − input's node
const twoInputLayout = (diff) => {
  const ra = [{ el: 'R1', sign: 1 }], rb = [{ el: 'R2', sign: 1 }];
  const fb = diff ? 'R2' : 'Rf', lower = diff ? 'R3' : 'R2';
  const lowerFlow = diff ? [{ el: 'R3', sign: 1 }] : rb, fbFlow = [{ el: fb, sign: 1 }];
  const parts = [
    { el: 'V1', draw: 'battery', a: [30, 100], b: [30, 150], label: -1 },
    { el: 'V2', draw: 'battery', a: [80, 152], b: [80, 195], label: -1 },
    { el: 'R1', draw: 'resistor', a: [55, 86], b: [115, 86], label: -1 },
    { el: lower, draw: 'resistor', a: [95, 140], b: [140, 140], label: false }, // its value is in the text
    { el: fb, draw: 'resistor', a: [170, 40], b: [255, 40], label: -1 },
    AMP3,
  ];
  const wires = [
    { pts: [[30, 100], [30, 86], [55, 86]], flow: ra },
    { pts: [[30, 150], [30, 195]], flow: ra },
    { pts: [[115, 86], [NX, 86]], flow: ra },
    { pts: [[NX, 86], P3.minus], flow: [] },
    { pts: [[80, 152], [80, 140], [95, 140]], flow: lowerFlow },
    { pts: [[NX, 86], [NX, 40], [170, 40]], flow: fbFlow },
    { pts: [[255, 40], [275, 40], [275, P3.out[1]]], flow: fbFlow },
    { pts: [P3.out, [275, P3.out[1]]], flow: [{ el: fb, sign: -1 }] },
    { pts: [[275, P3.out[1]], [315, P3.out[1]]], flow: [] },
  ];
  const junctions = [[NX, 86], [275, P3.out[1]]];
  if (diff) {
    // R3 into node p, which feeds the + input and drops through R4 to ground
    parts.push({ el: 'R4', draw: 'resistor', a: [165, 150], b: [165, 195], label: -1 });
    wires.push(
      { pts: [[140, 140], [165, 140]], flow: lowerFlow },
      { pts: [[165, 140], [165, P3.plus[1]], P3.plus], flow: [] },
      { pts: [[165, 140], [165, 150]], flow: [{ el: 'R4', sign: 1 }] },
    );
    junctions.push([165, 140]);
  } else {
    wires.push(
      { pts: [[140, 140], [NX, 140], [NX, 86]], flow: rb },
      { pts: [P3.plus, [165, P3.plus[1]], [165, 195]], flow: [] },
    );
  }
  return { w: 330, h: 210, parts, wires, junctions, grounds: [[30, 195], [80, 195], [165, 195]], terminals: [{ at: [315, P3.out[1]], text: 'Vout' }] };
};

// ---- Lesson 1: the non-inverting amplifier and the follower ----
const RI = 2000;
const vinCtl = { id: 'vin', label: 'Vin', min: -2, max: 2, step: 0.1, value: 0.5, unit: 'V' };
const rfCtl = { id: 'rf', label: 'Rf', min: 1000, max: 20000, step: 1000, value: 1000, unit: 'Ω' };
const gainOf = (s) => (Math.abs(s.v.in) < 1e-9 ? NaN : s.v.out / s.v.in);
const nonInvSim = (readouts) => ({
  layout: nonInvLayout(), controls: [vinCtl, rfCtl], build: (c) => nonInv({ vin: c.vin, rf: c.rf }),
  ...(readouts ? { readouts: [{ label: 'Vout', unit: 'V', get: (s) => s.v.out }, { label: 'Gain Vout/Vin', unit: '', get: gainOf }] } : {}),
});
// The first grid setting (V_in, R_f) that lands within 0.05 V of a target, for a worked answer.
function nonInvPair(t) {
  for (let k = 1; k <= 20; k += 1) {
    const g = 1 + (k * 1000) / RI, vin = Math.round((t / g) * 10) / 10;
    if (Math.abs(vin) <= 2 && vin !== 0 && Math.abs(vin * g - t) <= 0.05) return { vin, rf: k * 1000 };
  }
  return null;
}

const nonInvLesson = {
  id: 'ca-u5-l1',
  title: 'Non-inverting amp & follower',
  sources: [
    { title: LIEC3, where: 'ch. 8, “Divided feedback” (feeding back part of the output makes the output a multiple of the input)', url: SEMI8 },
    { title: FOP, where: '§4.2 Inverting and Noninverting Amplifiers (gain 1 + R_f/R_i; the voltage follower)', url: FOP42 },
  ],
  steps: [
    {
      type: 'explain',
      text: `With negative feedback, an ideal op amp follows two rules: its inputs draw <b>no current</b>, and it drives its output until the <b>−</b> input matches the <b>+</b> input. Here V<sub>in</sub> goes straight to the + input, and R<sub>f</sub> and R<sub>i</sub> divide the output back down to the − input. The output must rise until that divided-down share equals V<sub>in</sub>, so the gain is <b>1 + R<sub>f</sub> / R<sub>i</sub></b>, and the output keeps the input’s sign. R<sub>i</sub> = 2 kΩ and the op amp runs from ±${RAIL} V.`,
      figure: { layout: nonInvLayout(), build: () => nonInv({ vin: 0.5, rf: 4000 }) },
    },
    {
      type: 'sim',
      text: 'Set R<sub>f</sub> for a gain of <b>7</b>.',
      sim: nonInvSim(true),
      goal: {
        check: (s) => linear(s) && Math.abs(gainOf(s) - 7) < 0.01,
        done: 'R<sub>f</sub> = 12 kΩ over R<sub>i</sub> = 2 kΩ: 1 + 6 = 7. Unlike the inverting amp, a positive input gives a positive output.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ ri: pick(rng, [1500, 3300, 4700]), rf: pick(rng, [10000, 22000, 47000]), vin: pick(rng, [0.1, 0.2, -0.15]) }),
      text: (v) => `A non-inverting amplifier has R<sub>i</sub> = ${fmt(v.ri, 'Ω')} and R<sub>f</sub> = ${fmt(v.rf, 'Ω')}. The input is ${minus(v.vin)} V. What is V<sub>out</sub>?`,
      unit: 'V',
      answer: (v) => v.vin * (1 + v.rf / v.ri),
      hint: 'V<sub>out</sub> = (1 + R<sub>f</sub> / R<sub>i</sub>) · V<sub>in</sub>.',
      solution: (v) => [
        `Gain = 1 + ${fmt(v.rf, 'Ω')} / ${fmt(v.ri, 'Ω')} = ${r2(1 + v.rf / v.ri)}.`,
        `V<sub>out</sub> = ${r2(1 + v.rf / v.ri)} × ${paren(v.vin)} V = <b>${fmt(v.vin * (1 + v.rf / v.ri), 'V')}</b>.`,
      ],
    },
    {
      type: 'sim',
      text: 'Shrink R<sub>f</sub> to a plain wire and leave R<sub>i</sub> out: all of the output goes back to the − input, the gain is 1 + 0 = <b>1</b>, and the output copies the input. This <b>voltage follower</b> draws no current from what feeds it and powers the load itself. Below, a 10 kΩ / 10 kΩ divider makes 2.5 V from 5 V. Get the full <b>2.5 V</b> across the load.',
      sim: {
        layout: followerLayout(),
        controls: [
          { id: 'rl', label: 'Load', min: 1000, max: 10000, step: 1000, value: 1000, unit: 'Ω' },
          { type: 'toggle', id: 'buf', label: 'Through the follower', value: false },
        ],
        build: (c) => follower({ rl: c.rl, buffered: c.buf }),
        readouts: [
          { label: 'V across the load', unit: 'V', get: (s) => s.v.load },
          { label: 'Current taken from the divider', unit: 'A', get: (s) => s.i.S1 },
        ],
      },
      goal: {
        check: (s, c) => c.buf && Math.abs(s.v.load - 2.5) < 1e-3,
        done: 'Through the follower the load gets the full 2.5 V whatever its size: the divider only sets the + input, which takes no current, so nothing pulls it down.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ rl: pick(rng, [1000, 2200, 4700]), vs: pick(rng, [5, 9]) }),
      text: (v) => `A 10 kΩ / 10 kΩ divider runs from ${v.vs} V. A ${fmt(v.rl, 'Ω')} load is connected straight across its lower resistor, with no follower. What voltage does the load get?`,
      unit: 'V',
      answer: (v) => { const p = (10000 * v.rl) / (10000 + v.rl); return (v.vs * p) / (10000 + p); },
      hint: 'The load sits in parallel with the lower 10 kΩ. Find that parallel pair, then divide.',
      solution: (v) => {
        const p = (10000 * v.rl) / (10000 + v.rl);
        return [`10 kΩ ∥ ${fmt(v.rl, 'Ω')} = ${fmt(p, 'Ω')}.`, `V = ${v.vs} V × ${fmt(p, 'Ω')} / (10 kΩ + ${fmt(p, 'Ω')}) = <b>${fmt((v.vs * p) / (10000 + p), 'V')}</b>, well short of the unloaded ${v.vs / 2} V.`];
      },
    },
    {
      type: 'choice',
      text: 'With the follower in place, where does the load’s current come from?',
      options: ['The op amp’s output, powered by its own supply', 'The divider, through the op amp’s + input', 'The two 10 kΩ resistors, shared equally', 'Nowhere: the load takes no current'],
      answer: 0,
      hint: 'An ideal op amp’s inputs draw no current.',
      why: 'The + input takes no current, so the divider stays unloaded at 2.5 V. The op amp’s output, running from its own supply, pushes whatever current the load needs.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [2.4, 4.5, -3.3, 7.2]) }),
      text: (v) => `The readouts are hidden. Set V<sub>in</sub> and R<sub>f</sub> so V<sub>out</sub> = <b>${minus(v.t)} V</b> (within 0.05 V), then press Check.`,
      sim: nonInvSim(false),
      goal: { check: (s, c, v) => linear(s) && Math.abs(s.v.out - v.t) <= 0.05 },
      hint: 'Pick an input with the same sign as the target, then a gain of 1 + R<sub>f</sub> / 2 kΩ that scales it up.',
      solution: (v) => {
        const p = nonInvPair(v.t);
        return [`For example V<sub>in</sub> = ${minus(p.vin)} V with R<sub>f</sub> = ${fmt(p.rf, 'Ω')}: a gain of ${r2(1 + p.rf / RI)} gives ${minus(r2(p.vin * (1 + p.rf / RI)))} V.`];
      },
    },
  ],
};

// ---- Lesson 2: the summing amplifier ----
const vCtl = (id, label, value) => ({ id, label, min: 0, max: 5, step: 0.25, value, unit: 'V' });
const sumSim = (readouts) => ({
  layout: twoInputLayout(false),
  controls: [vCtl('v1', 'V1', 1), vCtl('v2', 'V2', 2), { id: 'rf', label: 'Rf', min: 1000, max: 20000, step: 1000, value: 5000, unit: 'Ω' }],
  build: (c) => summer({ v1: c.v1, v2: c.v2, r1: 10000, r2: 10000, rf: c.rf }),
  ...(readouts ? { readouts: [{ label: 'Vout', unit: 'V', get: (s) => s.v.out }] } : {}),
});
// A grid setting of the summer that makes a target, for reach and the worked answer.
function sumSetting(t) {
  for (let k = 1; k <= 20; k += 1) {
    const sum = (-t * 10) / k; // V1 + V2 needed with R_f = k kΩ
    const q = Math.round(sum * 4) / 4;
    if (Math.abs(q - sum) < 1e-9 && q <= 10) { const v1 = Math.min(5, q); return { v1, v2: q - v1, rf: k * 1000 }; }
  }
  return null;
}
const weighted = (b1, b0, rf) => summer({ v1: b1 ? 5 : 0, v2: b0 ? 5 : 0, r1: 10000, r2: 20000, rf });

const summerLesson = {
  id: 'ca-u5-l2',
  title: 'Summing amplifier',
  sources: [
    { title: LIEC3, where: 'ch. 8, “Averager and summer circuits” (the inverting summer)', url: SEMI8 },
    { title: LIEC4, where: 'ch. 13, “The R/2ⁿR DAC” (binary-weighted input resistors)', url: DIGI13 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An inverting amp holds its − input at a <b>virtual ground</b>, 0 V. Feed that point through <b>two</b> input resistors and each input pushes its own current into it: V<sub>1</sub>/R<sub>1</sub> and V<sub>2</sub>/R<sub>2</sub>. None enters the op amp, so the total flows on through R<sub>f</sub>, and V<sub>out</sub> = −R<sub>f</sub>(V<sub>1</sub>/R<sub>1</sub> + V<sub>2</sub>/R<sub>2</sub>). This is a <b>summing amplifier</b>.',
      figure: { layout: twoInputLayout(false), build: () => summer({ v1: 1, v2: 2, r1: 10000, r2: 10000, rf: 10000 }) },
    },
    {
      type: 'sim',
      text: 'R<sub>1</sub> = R<sub>2</sub> = 10 kΩ. Set R<sub>f</sub> so V<sub>out</sub> is exactly <b>−(V<sub>1</sub> + V<sub>2</sub>)</b>, then try other inputs.',
      sim: sumSim(true),
      goal: {
        check: (s, c) => linear(s) && c.v1 + c.v2 >= 1 && Math.abs(s.v.out + c.v1 + c.v2) < 1e-3,
        reach: () => ({ v1: 1, v2: 2, rf: 10000 }), // 8820 settings: too many to search
        done: 'R<sub>f</sub> = 10 kΩ matches the input resistors, so each volt in gives a volt out, inverted: V<sub>out</sub> = −(V<sub>1</sub> + V<sub>2</sub>).',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ r: pick(rng, [4700, 10000, 22000]), rf: pick(rng, [10000, 33000, 47000]), v1: pick(rng, [0.2, 0.5]), v2: pick(rng, [0.3, -0.4, 0.6]) }),
      text: (v) => `A summing amplifier has R<sub>1</sub> = R<sub>2</sub> = ${fmt(v.r, 'Ω')} and R<sub>f</sub> = ${fmt(v.rf, 'Ω')}. The inputs are V<sub>1</sub> = ${minus(v.v1)} V and V<sub>2</sub> = ${minus(v.v2)} V. What is V<sub>out</sub>?`,
      unit: 'V',
      answer: (v) => (-v.rf * (v.v1 + v.v2)) / v.r,
      hint: 'Add the two input currents, then V<sub>out</sub> = −R<sub>f</sub> × (their total).',
      solution: (v) => {
        const i = (v.v1 + v.v2) / v.r;
        return [
          `Input current = (${minus(v.v1)} + ${paren(v.v2)}) V / ${fmt(v.r, 'Ω')} = ${fmt(i, 'A')}.`,
          `V<sub>out</sub> = −${fmt(v.rf, 'Ω')} × ${paren(fmt(i, 'A'))} = <b>${fmt(-v.rf * i, 'V')}</b>.`,
        ];
      },
    },
    {
      type: 'sim',
      text: 'Unequal input resistors <b>weight</b> the inputs. Here R<sub>2</sub> = 20 kΩ is twice R<sub>1</sub> = 10 kΩ, so V<sub>2</sub> counts half as much, and R<sub>f</sub> = 4 kΩ. Each input is a bit: 5 V when on, 0 V when off. Try the four codes, then set the output to <b>−2 V</b>.',
      sim: {
        layout: twoInputLayout(false),
        controls: [
          { type: 'toggle', id: 'b1', label: 'Bit 1 (into 10 kΩ)', value: false },
          { type: 'toggle', id: 'b0', label: 'Bit 0 (into 20 kΩ)', value: false },
        ],
        build: (c) => weighted(c.b1, c.b0, 4000),
        readouts: [{ label: 'Vout', unit: 'V', get: (s) => s.v.out }],
      },
      goal: {
        check: (s) => Math.abs(s.v.out + 2) < 1e-3,
        done: 'Bit 1 alone: 5 V / 10 kΩ = 0.5 mA through 4 kΩ is −2 V. Bit 0 alone gives −1 V and both give −3 V: four evenly spaced levels, a 2-bit <b>digital-to-analog converter</b>. More bits take resistors of R, 2R, 4R, 8R….',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ rf: pick(rng, [5000, 8000]), code: pick(rng, [1, 2, 3]) }),
      text: (v) => `In the 2-bit converter (R<sub>1</sub> = 10 kΩ for bit 1, R<sub>2</sub> = 20 kΩ for bit 0, each input 5 V or 0 V), R<sub>f</sub> is now ${fmt(v.rf, 'Ω')}. What is V<sub>out</sub> for the code <b>${v.code >> 1}${v.code & 1}</b>?`,
      unit: 'V',
      answer: (v) => -v.rf * ((v.code >> 1) * 5 / 10000 + (v.code & 1) * 5 / 20000),
      hint: 'Only the inputs that are on push current: 0.5 mA for bit 1 and 0.25 mA for bit 0.',
      solution: (v) => {
        const i = (v.code >> 1) * 5 / 10000 + (v.code & 1) * 5 / 20000;
        return [`Input current = ${fmt(i, 'A')}.`, `V<sub>out</sub> = −${fmt(v.rf, 'Ω')} × ${fmt(i, 'A')} = <b>${fmt(-v.rf * i, 'V')}</b>.`];
      },
    },
    {
      type: 'choice',
      text: 'What does doubling R<sub>f</sub> do to a summing amplifier?',
      options: ['Doubles every input’s weight, keeping their ratios', 'Doubles only the larger input’s weight', 'Halves the output', 'Nothing: the inputs alone set the output'],
      answer: 0,
      hint: 'Every input’s current goes through the same R<sub>f</sub>.',
      why: 'All the input currents pass through the one R<sub>f</sub>, so all the weights scale together. The input resistors set the ratios between them.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [-2.5, -4.5, -6, -7.5]) }),
      text: (v) => `The readout is hidden. With R<sub>1</sub> = R<sub>2</sub> = 10 kΩ, set V<sub>1</sub>, V<sub>2</sub> and R<sub>f</sub> so V<sub>out</sub> = <b>${minus(v.t)} V</b> (within 0.05 V), then press Check.`,
      sim: sumSim(false),
      goal: {
        check: (s, c, v) => linear(s) && Math.abs(s.v.out - v.t) <= 0.05,
        reach: (v) => sumSetting(v.t),
      },
      hint: 'V<sub>out</sub> = −(R<sub>f</sub> / 10 kΩ)(V<sub>1</sub> + V<sub>2</sub>). Pick a sum, then the R<sub>f</sub> that scales it.',
      solution: (v) => {
        const p = sumSetting(v.t);
        return [`For example V<sub>1</sub> = ${p.v1} V and V<sub>2</sub> = ${p.v2} V with R<sub>f</sub> = ${fmt(p.rf, 'Ω')}: −(${fmt(p.rf, 'Ω')} / 10 kΩ) × ${p.v1 + p.v2} V = ${minus(v.t)} V.`];
      },
    },
  ],
};

// ---- Lesson 3: the difference amplifier ----
const R1D = 10000;
const diffSim = (readouts) => ({
  layout: twoInputLayout(true),
  controls: [vCtl('v1', 'V1', 1), vCtl('v2', 'V2', 3), { id: 'r2', label: 'R2', min: 10000, max: 200000, step: 10000, value: 10000, unit: 'Ω' }],
  build: (c) => diffAmp({ v1: c.v1, v2: c.v2, r2: c.r2 }),
  ...(readouts ? { readouts: [{ label: 'Vout', unit: 'V', get: (s) => s.v.out }] } : {}),
});
function diffSetting(t) {
  for (let k = 1; k <= 20; k += 1) {
    const d = t / k; // V2 − V1 needed with R2 = k·10 kΩ
    const q = Math.round(d * 4) / 4;
    if (Math.abs(q - d) < 1e-9 && Math.abs(q) <= 5) return q >= 0 ? { v1: 0, v2: q, r2: k * R1D } : { v1: -q, v2: 0, r2: k * R1D };
  }
  return null;
}

const diffLesson = {
  id: 'ca-u5-l3',
  title: 'Difference amplifier',
  sources: [
    { title: LIEC3, where: 'ch. 8, “Building a differential amplifier” (V₂ through a divider to the + input; gain set by matched resistors)', url: SEMI8 },
    { title: LIEC3, where: 'ch. 8, “Practical considerations: common-mode gain”', url: SEMI8 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Give each input its own side. V<sub>1</sub> drives the − input through R<sub>1</sub>, with R<sub>2</sub> as feedback, like an inverting amp. V<sub>2</sub> reaches the + input through a matching divider, R<sub>1</sub> over R<sub>2</sub> to ground. Work it through with the two rules and V<sub>out</sub> = (R<sub>2</sub> / R<sub>1</sub>)(V<sub>2</sub> − V<sub>1</sub>): only the <b>difference</b> is amplified. Here every resistor starts at 10 kΩ, so V<sub>out</sub> = V<sub>2</sub> − V<sub>1</sub>.',
      figure: { layout: twoInputLayout(true), build: () => diffAmp({ v1: 1, v2: 3, r2: 10000 }) },
    },
    {
      type: 'sim',
      text: 'All four resistors are 10 kΩ. Make the output <b>0 V</b> with both inputs at 2 V or more.',
      sim: { ...diffSim(true), controls: [vCtl('v1', 'V1', 1), vCtl('v2', 'V2', 3)], build: (c) => diffAmp({ v1: c.v1, v2: c.v2, r2: R1D }) },
      goal: {
        check: (s, c) => linear(s) && c.v1 >= 2 && Math.abs(c.v1 - c.v2) < 1e-9 && Math.abs(s.v.out) < 1e-3,
        done: 'Equal inputs give 0 V however high they sit. The part both inputs share, the <b>common-mode</b> voltage, cancels; only the difference gets through.',
      },
    },
    {
      type: 'sim',
      text: 'Now V<sub>1</sub> = 1.2 V and V<sub>2</sub> = 1.5 V, and both R<sub>2</sub>s change together. Set R<sub>2</sub> so V<sub>out</sub> = <b>4.5 V</b>.',
      sim: { ...diffSim(true), controls: [diffSim(true).controls[2]], build: (c) => diffAmp({ v1: 1.2, v2: 1.5, r2: c.r2 }) },
      goal: {
        check: (s) => linear(s) && Math.abs(s.v.out - 4.5) < 1e-3,
        done: 'A 0.3 V difference times 150 kΩ / 10 kΩ = 15 gives 4.5 V. The 1.2 V the inputs share is ignored.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ r2: pick(rng, [22000, 47000, 100000]), pair: pick(rng, [[2, 2.1], [1.5, 1.8], [3.2, 3]]) }),
      text: (v) => `A difference amplifier has R<sub>1</sub> = 10 kΩ and R<sub>2</sub> = ${fmt(v.r2, 'Ω')} (both pairs matched). V<sub>1</sub> = ${v.pair[0]} V and V<sub>2</sub> = ${v.pair[1]} V. What is V<sub>out</sub>?`,
      unit: 'V',
      answer: (v) => (v.r2 / R1D) * (v.pair[1] - v.pair[0]),
      hint: 'V<sub>out</sub> = (R<sub>2</sub> / R<sub>1</sub>)(V<sub>2</sub> − V<sub>1</sub>).',
      solution: (v) => [
        `V<sub>2</sub> − V<sub>1</sub> = ${v.pair[1]} V − ${v.pair[0]} V = ${minus(r2(v.pair[1] - v.pair[0]))} V; the gain is ${fmt(v.r2, 'Ω')} / 10 kΩ = ${v.r2 / R1D}.`,
        `V<sub>out</sub> = ${v.r2 / R1D} × ${paren(r2(v.pair[1] - v.pair[0]))} V = <b>${fmt((v.r2 / R1D) * (v.pair[1] - v.pair[0]), 'V')}</b>.`,
      ],
    },
    {
      type: 'choice',
      text: 'One of the four resistors is 1 % off its value. Both inputs sit at 3 V. What does the output do?',
      options: ['Moves a little off 0 V: some of the shared 3 V leaks through', 'Stays at exactly 0 V: the difference is still zero', 'Jumps to a rail', 'Doubles the gain'],
      answer: 0,
      hint: 'The cancellation relies on the two dividers matching.',
      why: 'With the dividers mismatched, the + and − sides no longer scale the shared voltage equally, so a little of the common-mode voltage reaches the output. That’s why difference amps use closely matched resistors.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [-3, 1.5, 6, 9]) }),
      text: (v) => `The readout is hidden. Set V<sub>1</sub>, V<sub>2</sub> and R<sub>2</sub> so V<sub>out</sub> = <b>${minus(v.t)} V</b> (within 0.05 V), then press Check.`,
      sim: diffSim(false),
      goal: {
        check: (s, c, v) => linear(s) && Math.abs(s.v.out - v.t) <= 0.05,
        reach: (v) => diffSetting(v.t),
      },
      hint: 'Choose the difference V<sub>2</sub> − V<sub>1</sub> with the target’s sign, then the gain R<sub>2</sub> / 10 kΩ that scales it.',
      solution: (v) => {
        const p = diffSetting(v.t);
        return [`For example V<sub>1</sub> = ${p.v1} V, V<sub>2</sub> = ${p.v2} V and R<sub>2</sub> = ${fmt(p.r2, 'Ω')}: ${p.r2 / R1D} × ${paren(r2(p.v2 - p.v1))} V = ${minus(v.t)} V.`];
      },
    },
  ],
};

export default { id: 'ca-u5', title: 'Op amps', lessons: [nonInvLesson, summerLesson, diffLesson] };
