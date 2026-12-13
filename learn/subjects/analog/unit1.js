// Analog Electronics, Unit 1: voltage dividers and loading; the inverting op-amp amplifier;
// the RC low-pass filter.
import { formatSI as fmt, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { opampPins } from '../../js/schematic.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const LIEC1 = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC2 = 'Kuphaldt, Lessons In Electric Circuits, Vol. II (AC)';
const LIEC3 = 'Kuphaldt, Lessons In Electric Circuits, Vol. III (Semiconductors)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/';

const r2 = (x) => Math.round(x * 100) / 100;
const par = (a, b) => (a * b) / (a + b);

// ---- Lesson 1: voltage dividers and loading ----
const VS = 12, R1 = 10000, R2 = 10000;
const dividerLayout = () => {
  const L = 85, M = 190, X = 240, T = 40, B = 165; // side labels need ~70 units clear
  return {
    w: 330,
    h: 195,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, T + 25], b: [L, B - 25], label: 1 },
      { el: 'R1', draw: 'resistor', a: [L + 25, T], b: [M - 30, T], label: -1 },
      { el: 'R2', draw: 'resistor', a: [M, T + 30], b: [M, B - 30], label: 1 },
      { el: 'S1', draw: 'switch', a: [X, T + 10], b: [X, T + 50], label: -1, text: 'connect' },
      { el: 'RL', draw: 'resistor', a: [X, T + 65], b: [X, B - 15], label: -1 },
    ],
    wires: [
      { pts: [[L, T + 25], [L, T], [L + 25, T]], flow: [{ el: 'R1', sign: 1 }] },
      { pts: [[M - 30, T], [M, T]], flow: [{ el: 'R1', sign: 1 }] },
      { pts: [[M, T], [M, T + 30]], flow: [{ el: 'R2', sign: 1 }] },
      { pts: [[M, T], [X, T], [X, T + 10]], flow: [{ el: 'RL', sign: 1 }] },
      { pts: [[X, T + 50], [X, T + 65]], flow: [{ el: 'RL', sign: 1 }] },
      { pts: [[X, B - 15], [X, B], [M, B]], flow: [{ el: 'RL', sign: 1 }] },
      { pts: [[M, B - 30], [M, B]], flow: [{ el: 'R2', sign: 1 }] },
      { pts: [[M, B], [L, B], [L, B - 25]], flow: [{ el: 'R1', sign: 1 }] },
    ],
    junctions: [[M, T], [M, B]],
    terminals: [{ at: [M, T], text: 'Vout' }],
  };
};
const dividerCircuit = ({ load = false, RL = 10000 } = {}) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: VS },
    { id: 'R1', type: 'R', n1: 'a', n2: 'out', value: R1 },
    { id: 'R2', type: 'R', n1: 'out', n2: 'gnd', value: R2 },
    { id: 'S1', type: 'S', n1: 'out', n2: 'l', closed: load },
    { id: 'RL', type: 'R', n1: 'l', n2: 'gnd', value: RL },
  ],
});
const voutReadout = { label: 'Vout', unit: 'V', get: (s) => s.v.out };
const loadedVout = (rl) => (VS * par(R2, rl)) / (R1 + par(R2, rl));

const dividers = {
  id: 'analog-u1-l1',
  title: 'Voltage dividers and loading',
  sources: [
    { title: LIEC1, where: 'ch. 6, “Voltage divider circuits”', url: `${LIEC_URL}DC/DC_6.html` },
    { title: LIEC1, where: 'ch. 8, “Voltmeter impact on measured circuit”', url: `${LIEC_URL}DC/DC_8.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Two resistors in series across a source split its voltage in proportion to their resistances: a <b>voltage divider</b>. The output is taken across the lower one: <b>V<sub>out</sub> = V<sub>S</sub> · R2 / (R1 + R2)</b>. With two equal 10 kΩ resistors across 12 V, V<sub>out</sub> is 6 V.',
      figure: { layout: dividerLayout(), build: () => dividerCircuit() },
    },
    {
      type: 'sim',
      text: 'Anything you connect to the output draws current too. <b>Connect</b> the 10 kΩ load and watch V<sub>out</sub>.',
      sim: {
        layout: dividerLayout(),
        controls: [{ type: 'toggle', id: 'load', label: 'Load connected', value: false }],
        build: (c) => dividerCircuit({ load: c.load }),
        readouts: [voutReadout],
      },
      goal: { check: (s, c) => c.load, done: 'The load sits in parallel with R2: 10 kΩ ∥ 10 kΩ = 5 kΩ, so V<sub>out</sub> = 12 · 5 / (10 + 5) = 4 V, not 6 V.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vs: pick(rng, [5, 9, 12, 15]), r1: pick(rng, [1000, 2200, 4700]), r2: pick(rng, [1000, 3300, 10000]) }),
      text: (v) => `A divider has R1 = ${fmt(v.r1, 'Ω')} on top and R2 = ${fmt(v.r2, 'Ω')} below, across ${v.vs} V. What is the unloaded V<sub>out</sub> across R2?`,
      unit: 'V',
      answer: (v) => (v.vs * v.r2) / (v.r1 + v.r2),
      hint: 'V<sub>out</sub> = V<sub>S</sub> · R2 / (R1 + R2).',
      solution: (v) => [`V<sub>out</sub> = ${v.vs} · ${fmt(v.r2, 'Ω')} / ${fmt(v.r1 + v.r2, 'Ω')} = <b>${fmt((v.vs * v.r2) / (v.r1 + v.r2), 'V')}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ rl: pick(rng, [5000, 20000, 40000, 100000]) }),
      text: (v) => `The same 12 V, 10 kΩ / 10 kΩ divider now feeds a ${fmt(v.rl, 'Ω')} load. What is V<sub>out</sub>?`,
      unit: 'V',
      answer: (v) => loadedVout(v.rl),
      hint: 'Replace R2 with R2 in parallel with the load, then use the divider formula.',
      solution: (v) => [
        `R2 ∥ R<sub>L</sub> = ${fmt(par(R2, v.rl), 'Ω')}.`,
        `V<sub>out</sub> = 12 · ${fmt(par(R2, v.rl), 'Ω')} / (10 kΩ + ${fmt(par(R2, v.rl), 'Ω')}) = <b>${fmt(loadedVout(v.rl), 'V')}</b>.`,
      ],
    },
    {
      type: 'choice',
      text: 'You check this divider with a voltmeter whose own resistance is about 10 kΩ. What does it read?',
      options: ['Less than 6 V: the meter itself loads the divider', 'Exactly 6 V', 'More than 6 V', '0 V'],
      answer: 0,
      hint: 'The meter is just another resistor across R2.',
      why: 'A voltmeter draws a little current, so it acts as a load. A meter with low resistance next to the divider’s resistors pulls the reading down. The higher its resistance, the less it disturbs what it measures.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ pct: pick(rng, [2, 5, 10]) }),
      text: (v) => `The readout is hidden. Pick a load that keeps V<sub>out</sub> within <b>${v.pct} %</b> of its unloaded 6 V, then press Check.`,
      sim: {
        layout: dividerLayout(),
        controls: [{ id: 'RL', label: 'Load', min: 10000, max: 400000, step: 10000, value: 10000, unit: 'Ω' }],
        build: (c) => dividerCircuit({ load: true, RL: c.RL }),
      },
      goal: { check: (s, c, v) => s.v.out >= 6 * (1 - v.pct / 100) },
      hint: 'R2 ∥ R<sub>L</sub> must stay close to R2’s 10 kΩ. Try a few loads with the formula.',
      solution: (v) => {
        const vmin = 6 * (1 - v.pct / 100);
        const rp = (vmin * R1) / (VS - vmin); // the parallel resistance that gives vmin
        const rl = 1 / (1 / rp - 1 / R2);
        return [`V<sub>out</sub> ≥ ${r2(vmin)} V needs R2 ∥ R<sub>L</sub> ≥ ${fmt(rp, 'Ω')}.`, `That means R<sub>L</sub> ≥ about ${fmt(rl, 'Ω')}; pick the next step up or anything above.`];
      },
    },
  ],
};

// ---- Lesson 2: the inverting op-amp amplifier ----
// An ideal op amp whose output can swing exactly to its ±12 V supply rails.
const RAIL = 12, RI = 1000;
const amp = { el: 'U1', draw: 'opamp', at: [190, 100], text: 'op amp' };
const P = opampPins(amp);
const ampLayout = () => ({
  w: 320,
  h: 200,
  parts: [
    { el: 'V1', draw: 'battery', a: [40, 100], b: [40, 170], label: -1 },
    { el: 'Ri', draw: 'resistor', a: [60, P.minus[1]], b: [125, P.minus[1]], label: 1 },
    { el: 'Rf', draw: 'resistor', a: [135, 30], b: [250, 30], label: 1 },
    amp,
  ],
  wires: [
    { pts: [[40, 100], [40, P.minus[1]], [60, P.minus[1]]], flow: [{ el: 'Ri', sign: 1 }] },
    { pts: [[125, P.minus[1]], [135, P.minus[1]]], flow: [{ el: 'Ri', sign: 1 }] },
    { pts: [[135, P.minus[1]], P.minus], flow: [] },
    { pts: [[135, P.minus[1]], [135, 30]], flow: [{ el: 'Rf', sign: 1 }] },
    { pts: [[250, 30], [250, P.out[1]]], flow: [{ el: 'Rf', sign: 1 }] },
    { pts: [P.out, [250, P.out[1]]], flow: [{ el: 'Rf', sign: -1 }] },
    { pts: [[250, P.out[1]], [290, P.out[1]]], flow: [] },
    { pts: [P.plus, [140, P.plus[1]], [140, 170]], flow: [] },
  ],
  junctions: [[135, P.minus[1]], [250, P.out[1]]],
  grounds: [[40, 170], [140, 170]],
  terminals: [{ at: [290, P.out[1]], text: 'Vout' }],
});
const ampCircuit = ({ vin = 0.5, rf = 4000 } = {}) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'in', n2: 'gnd', value: vin },
    { id: 'Ri', type: 'R', n1: 'in', n2: 'n', value: RI },
    { id: 'Rf', type: 'R', n1: 'n', n2: 'out', value: rf },
    { id: 'U1', type: 'OA', plus: 'gnd', minus: 'n', out: 'out', lo: -RAIL, hi: RAIL },
  ],
});
const ampControls = (vin, rf) => [
  { id: 'vin', label: 'Vin', min: -2, max: 2, step: 0.1, value: vin, unit: 'V' },
  { id: 'rf', label: 'Rf', min: 1000, max: 20000, step: 1000, value: rf, unit: 'Ω' },
];
const ampReadouts = [
  { label: 'Vout', unit: 'V', get: (s) => s.v.out },
  { label: 'Gain Vout/Vin', unit: '', get: (s) => (Math.abs(s.v.in) < 1e-9 ? NaN : s.v.out / s.v.in) },
];
const TARGETS = [-8, -6, -3, 4, 7];

const inverting = {
  id: 'analog-u1-l2',
  title: 'The inverting op-amp amplifier',
  sources: [
    { title: LIEC3, where: 'ch. 8, “Divided feedback” (inverting amplifier, virtual ground)', url: `${LIEC_URL}Semi/SEMI_8.html` },
    { title: LIEC3, where: 'ch. 8, “Negative feedback” (positive and negative saturation voltages)', url: `${LIEC_URL}Semi/SEMI_8.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: `An <b>op amp</b> has a huge gain from the voltage between its two inputs. Feed part of the output back to the <b>−</b> input through R<sub>f</sub>, ground the <b>+</b> input, and drive the − input through R<sub>i</sub>: you get an <b>inverting amplifier</b> with gain <b>−R<sub>f</sub> / R<sub>i</sub></b>, set by the two resistors alone. Here R<sub>i</sub> = 1 kΩ and the op amp runs from ±${RAIL} V supplies.`,
      figure: { layout: ampLayout(), build: () => ampCircuit() },
    },
    {
      type: 'sim',
      text: 'Set R<sub>f</sub> for a gain of <b>−4</b>.',
      sim: { layout: ampLayout(), controls: ampControls(0.5, 1000), build: (c) => ampCircuit(c), readouts: ampReadouts },
      goal: { check: (s) => Math.abs(s.v.in) > 1e-9 && Math.abs(s.v.out / s.v.in + 4) < 0.01, done: 'R<sub>f</sub> = 4 kΩ over R<sub>i</sub> = 1 kΩ: gain −4. A positive input gives a negative output, four times bigger.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ ri: pick(rng, [1000, 2200, 4700]), rf: pick(rng, [4700, 10000, 22000]), vin: pick(rng, [0.1, 0.2, 0.3, -0.2]) }),
      text: (v) => `An inverting amplifier has R<sub>i</sub> = ${fmt(v.ri, 'Ω')} and R<sub>f</sub> = ${fmt(v.rf, 'Ω')}. The input is ${minus(v.vin)} V. What is V<sub>out</sub>?`,
      unit: 'V',
      answer: (v) => -(v.rf / v.ri) * v.vin,
      hint: 'V<sub>out</sub> = −(R<sub>f</sub> / R<sub>i</sub>) · V<sub>in</sub>. Mind the sign.',
      solution: (v) => [`Gain = −${fmt(v.rf, 'Ω')} / ${fmt(v.ri, 'Ω')} = ${minus(r2(-v.rf / v.ri))}.`, `V<sub>out</sub> = ${minus(r2(-v.rf / v.ri))} × ${paren(v.vin)} = <b>${fmt(-(v.rf / v.ri) * v.vin, 'V')}</b>.`],
    },
    {
      type: 'sim',
      text: `The output can’t go past the supplies. Turn up V<sub>in</sub> or R<sub>f</sub> until the output <b>clips</b> at a rail. (This ideal op amp reaches exactly ±${RAIL} V; real ones stop a volt or two short.)`,
      sim: { layout: ampLayout(), controls: ampControls(0.5, 4000), build: (c) => ampCircuit(c), readouts: ampReadouts },
      goal: { check: (s) => s.mode.U1 !== 'linear', done: `Clipped: the output is stuck at a rail, so V<sub>out</sub> no longer follows −(R<sub>f</sub> / R<sub>i</sub>) · V<sub>in</sub> and the gain readout drops.` },
    },
    {
      type: 'choice',
      text: 'While the amplifier is working normally (not clipped), what voltage sits at the op amp’s <b>−</b> input?',
      options: ['About 0 V: feedback holds it at the + input’s ground level', 'V<sub>in</sub>', 'V<sub>out</sub>', 'Half the supply'],
      answer: 0,
      hint: 'The op amp drives its output until its two inputs match.',
      why: 'With the + input grounded, negative feedback holds the − input at 0 V too. It’s called a <b>virtual ground</b>: held at ground potential, but not wired to ground.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, TARGETS) }),
      text: (v) => `The readouts are hidden. Set V<sub>in</sub> and R<sub>f</sub> so V<sub>out</sub> = <b>${minus(v.t)} V</b> (within 0.05 V), then press Check.`,
      sim: { layout: ampLayout(), controls: ampControls(0.5, 1000), build: (c) => ampCircuit(c) },
      goal: { check: (s, c, v) => Math.abs(s.v.out - v.t) <= 0.05 },
      hint: 'Pick an input with the opposite sign, then a gain that scales it to the target.',
      solution: (v) => [`For example V<sub>in</sub> = ${v.t < 0 ? 1 : '−1'} V with R<sub>f</sub> = ${fmt(Math.abs(v.t) * 1000, 'Ω')} gives ${minus(v.t)} V.`],
    },
  ],
};

// ---- Lesson 3: the RC low-pass filter ----
const RF = 1000, CF = 1e-6; // 1 kΩ and 1 µF
const FC = 1 / (2 * Math.PI * RF * CF); // ≈ 159 Hz
const gainAt = (f) => 1 / Math.sqrt(1 + (f / FC) ** 2);
function waveScene(f) {
  const a = gainAt(f), lag = Math.atan(f / FC);
  const wave = (amp, shift) => {
    const pts = [];
    for (let k = 0; k <= 160; k += 1) {
      const t = (2 * k) / 160; // two periods of the input
      pts.push([t, amp * Math.sin(2 * Math.PI * t - shift)]);
    }
    return pts;
  };
  return {
    x: [0, 2],
    y: [-1.25, 1.25],
    aspect: 1.6,
    axes: { x: 'periods', y: '' },
    shapes: [
      { type: 'polyline', points: wave(1, 0), tone: 'muted', width: 2, dash: true },
      { type: 'polyline', points: wave(a, lag), tone: 'accent' },
      { type: 'text', at: [0.05, 1.08], text: 'input', tone: 'muted' },
      { type: 'text', at: [1.55, 1.08], text: 'output', tone: 'accent' },
    ],
  };
}
const fSlider = (value) => [{ id: 'f', label: 'Frequency', min: 20, max: 800, step: 20, value, unit: 'Hz' }];
const filterSim = { kind: 'scene', compute: (c) => ({ f: c.f, a: gainAt(c.f) }), draw: (c) => waveScene(c.f) };
const ratioReadout = { label: 'Output / input', unit: '', get: (s) => s.a };
const KEEP = [0.9, 0.5, 0.3, 0.2];

const lowPass = {
  id: 'analog-u1-l3',
  title: 'The RC low-pass filter',
  sources: [{ title: LIEC2, where: 'ch. 8, “Low-pass filters”', url: `${LIEC_URL}AC/AC_8.html` }],
  steps: [
    {
      type: 'explain',
      text: `Put a resistor in series and a capacitor from the output to ground: an <b>RC low-pass filter</b>. Low frequencies pass almost untouched; high ones are cut down. With R = 1 kΩ and C = 1 µF, a slow sine (dashed) comes out (solid) almost the same size.`,
      figure: { kind: 'scene', draw: () => waveScene(20) },
    },
    {
      type: 'explain',
      text: `Its <b>cutoff frequency</b> is where the output falls to <b>70.7 %</b> of the input: <b>f<sub>c</sub> = 1 / (2πRC)</b>. It’s also where the capacitor’s reactance equals the resistance. This filter’s is ${fmt(FC, 'Hz')}. (That’s with nothing connected to the output; a load changes it.)`,
    },
    {
      type: 'sim',
      text: 'Raise the frequency until the output is <b>70.7 %</b> of the input (within 1 %).',
      sim: { ...filterSim, controls: fSlider(20), readouts: [ratioReadout] },
      goal: { check: (s) => Math.abs(s.a - 0.707) <= 0.01, done: `At 160 Hz, right by f<sub>c</sub> ≈ 159 Hz, the output is 0.706 of the input.` },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ r: pick(rng, [1000, 2200, 4700, 10000]), c: pick(rng, [1e-7, 4.7e-7, 1e-6]) }),
      text: (v) => `A low-pass filter has R = ${fmt(v.r, 'Ω')} and C = ${fmt(v.c, 'F')}. What is its cutoff frequency?`,
      unit: 'Hz',
      answer: (v) => 1 / (2 * Math.PI * v.r * v.c),
      hint: 'f<sub>c</sub> = 1 / (2πRC).',
      solution: (v) => [`RC = ${fmt(v.r * v.c, 's')}.`, `f<sub>c</sub> = 1 / (2π × ${fmt(v.r * v.c, 's')}) = <b>${fmt(1 / (2 * Math.PI * v.r * v.c), 'Hz')}</b>.`],
    },
    {
      type: 'choice',
      text: 'What happens to a signal at ten times the cutoff frequency?',
      options: ['It comes out much smaller: the filter blocks it', 'It passes at full size', 'It comes out bigger', 'Its frequency is halved'],
      answer: 0,
      hint: 'Slide the frequency to the far right and look at the output.',
      why: 'Above f<sub>c</sub> the capacitor’s reactance keeps shrinking, so it shunts more and more of the signal to ground. At 10 f<sub>c</sub> only about a tenth gets through.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ k: pick(rng, KEEP) }),
      text: (v) => `The readout is hidden. Set the frequency so the output is <b>${v.k * 100} %</b> of the input (within 2 %), then press Check.`,
      sim: { ...filterSim, controls: fSlider(20) },
      goal: { check: (s, c, v) => Math.abs(s.a - v.k) <= 0.02 },
      hint: `Output / input = 1 / √(1 + (f / f<sub>c</sub>)²), with f<sub>c</sub> ≈ 159 Hz. Solve for f.`,
      solution: (v) => [`f = f<sub>c</sub> · √(1/${v.k}² − 1) ≈ ${fmt(FC * Math.sqrt(1 / v.k ** 2 - 1), 'Hz')}.`, 'Pick the nearest step.'],
    },
  ],
};

export default {
  id: 'analog-u1',
  title: 'Dividers, op amps & filters',
  lessons: [dividers, inverting, lowPass],
};
