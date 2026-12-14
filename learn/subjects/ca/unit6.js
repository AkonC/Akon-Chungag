// Circuit Analysis, Unit 6: capacitors and inductors. The capacitor (i = C dv/dt, ½Cv², open at
// DC, series and parallel), the inductor (v = L di/dt, ½Li², short at DC), and first-order
// transients from any start to any end, with τ from the resistance the part sees.
import { formatSI as fmt, formatValue as num, near, minus, paren, article } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const LIEC1 = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const DC = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/';
const ELL = 'Ellingson, Electromagnetics, Vol. 1';
const ell = (page) => `https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electro-Optics/Book%3A_Electromagnetics_I_(Ellingson)/${page}`;

const NB = ' '; // a no-break space, so "6 mA" never wraps at phone width
const tidy = (x) => Number(x.toPrecision(6));

// ---- helpers (pinned by tests/capind.test.js) ----
// µF × V/ms = mA, and F × V/s = A: the units carry through.
export const capCurrent = (C, slope) => C * slope;
// mH × A/ms = V, and H × A/s = V.
export const indVoltage = (L, slope) => L * slope;
// ½Cv² or ½Li².
export const energy = (k, x) => 0.5 * k * x * x;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const recip = (xs) => 1 / sum(xs.map((x) => 1 / x));
export const parallelC = (...cs) => sum(cs);
export const seriesC = (...cs) => recip(cs);
export const seriesL = (...ls) => sum(ls);
export const parallelL = (...ls) => recip(ls);
// Any first-order transient: from x0 toward xf with time constant tau (t in the same unit).
export const firstOrder = (x0, xf, tau, t) => xf + (x0 - xf) * Math.exp(-t / tau);
// 12 V through R1 into R2, with 1 µF across R2 (R in kΩ): where it settles and τ in ms.
export const dividerRC = (r1, r2) => ({ vf: (12 * r2) / (r1 + r2), tau: (r1 * r2) / (r1 + r2) });

// ---- circuits (figures, solved at DC: C open, L short) ----
const storeLoop = (V, R, store) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: V },
    { id: 'R1', type: 'R', n1: 'a', n2: 'b', value: R },
    { ...store, n1: 'b', n2: 'gnd' },
  ],
});
// Battery on the left, R1 along the top, the capacitor or inductor down the right side.
const storeLayout = (el, draw) => {
  const L = 85, R = 215, T = 40, B = 160, S0 = 115, S1 = 185;
  const flow = [{ el: 'R1', sign: 1 }];
  return {
    w: 300,
    h: 190,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, T + 15], b: [L, B - 15], label: 1 },
      { el: 'R1', draw: 'resistor', a: [S0, T], b: [S1, T], label: -1 },
      { el, draw, a: [R, T + 15], b: [R, B - 15], label: -1 },
    ],
    wires: [
      { pts: [[L, T + 15], [L, T], [S0, T]], flow },
      { pts: [[S1, T], [R, T], [R, T + 15]], flow },
      { pts: [[R, B - 15], [R, B], [L, B], [L, B - 15]], flow },
    ],
  };
};
const divider = (r1, r2) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 12 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'm', value: r1 },
    { id: 'R2', type: 'R', n1: 'm', n2: 'gnd', value: r2 },
    { id: 'C1', type: 'C', n1: 'm', n2: 'gnd', value: 1e-6 },
  ],
});
// Battery on the left, R1 along the top, R2 down the middle and C1 down the right.
const dividerLayout = () => {
  const T = 40, B = 160, L = 80, M = 205, C = 285;
  const r1 = [{ el: 'R1', sign: 1 }], r2 = [{ el: 'R2', sign: 1 }], c1 = [{ el: 'C1', sign: 1 }];
  return {
    w: 365,
    h: 190,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, T + 15], b: [L, B - 15], label: 1 },
      { el: 'R1', draw: 'resistor', a: [105, T], b: [175, T], label: -1 },
      { el: 'R2', draw: 'resistor', a: [M, T + 15], b: [M, B - 15], label: 1 },
      { el: 'C1', draw: 'capacitor', a: [C, T + 15], b: [C, B - 15], label: -1 },
    ],
    wires: [
      { pts: [[L, T + 15], [L, T], [105, T]], flow: r1 },
      { pts: [[175, T], [M, T]], flow: r1 },
      { pts: [[M, T], [M, T + 15]], flow: r2 },
      { pts: [[M, T], [C, T], [C, T + 15]], flow: c1 },
      { pts: [[C, B - 15], [C, B], [M, B]], flow: c1 },
      { pts: [[M, B - 15], [M, B]], flow: r2 },
      { pts: [[M, B], [L, B], [L, B - 15]], flow: r1 },
    ],
    junctions: [[M, T], [M, B]],
  };
};

// ---- the two-panel ramp scene (lessons 1 and 2) ----
// The top quantity ramps for 2 ms, then holds until 4 ms; the bottom one is the part's response,
// a pulse that lasts only while the top one is changing.
const RAMP = 2, SPAN = 4;
const TOP = 7.2, BOT = 2.3, H_TOP = 2.2, H_BOT = 1.8;
function rampScene(top, bottom) {
  const yt = (x) => TOP + (x / top.max) * H_TOP;
  // past its full scale the pulse stops at the panel's edge; its label still gives the value
  const yb = (x) => BOT + Math.max(-1, Math.min(1, x / bottom.max)) * H_BOT;
  const end = top.slope * RAMP;
  return {
    x: [-0.15, SPAN + 0.15],
    y: [0, 10.4],
    aspect: 1,
    axes: null,
    grid: false,
    shapes: [
      { type: 'line', from: [0, TOP], to: [SPAN, TOP], tone: 'muted', width: 1 },
      { type: 'line', from: [0, BOT], to: [SPAN, BOT], tone: 'muted', width: 1 },
      { type: 'line', from: [RAMP, 0.3], to: [RAMP, 9.6], tone: 'muted', dash: true, width: 1 },
      { type: 'polyline', points: [[0, TOP], [RAMP, yt(end)], [SPAN, yt(end)]], tone: 'accent', width: 3 },
      { type: 'polyline', points: [[0, BOT], [0, yb(bottom.value)], [RAMP, yb(bottom.value)], [RAMP, BOT], [SPAN, BOT]], tone: 'amber', width: 3 },
      { type: 'text', at: [0, 9.9], text: top.title, tone: 'accent' },
      { type: 'text', at: [SPAN, 4.75], text: bottom.title, anchor: 'end', tone: 'amber' },
      { type: 'text', at: [SPAN, yt(end)], text: top.say(end), anchor: 'end', dy: end >= 0 ? -8 : 20, tone: 'accent' },
      { type: 'text', at: [RAMP / 2, yb(bottom.value)], text: bottom.say(bottom.value), anchor: 'middle', dy: bottom.value >= 0 ? -8 : 20, tone: 'amber' },
      { type: 'text', at: [RAMP, 0.3], text: '2 ms', dx: 5, tone: 'muted' },
      { type: 'text', at: [SPAN, BOT], text: '0', anchor: 'end', dy: -6, tone: 'muted' },
    ],
  };
}

// ---- Lesson 1: the capacitor ----
// C in µF and the ramp in V/ms, so C × slope is in mA.
const capSim = {
  kind: 'scene',
  controls: [
    { id: 'C', label: 'Capacitance C', min: 1, max: 10, step: 1, value: 3, unit: 'µF' },
    { id: 'k', label: 'Voltage slope', min: -3, max: 3, step: 0.5, value: 1, unit: 'V/ms' },
  ],
  compute: (c) => ({ i: capCurrent(c.C, c.k) / 1000, w: energy(c.C, c.k * RAMP) }),
  draw: (c) => rampScene(
    { title: 'voltage across C', max: 6, slope: c.k, say: (v) => `v = ${num(v, 'V')}` },
    { title: 'current into C', max: 15, value: capCurrent(c.C, c.k), say: (i) => `i = ${num(i / 1000, 'A')}` },
  ),
  readouts: [
    { label: 'i during the ramp', unit: 'A', get: (s) => s.i },
    { label: 'energy at 2 ms', unit: 'µJ', get: (s) => s.w },
  ],
};

const CAP_SLOPES = [
  { C: 4.7e-6, v0: 2, v1: 7, t: 10 },
  { C: 22e-6, v0: 9, v1: 6, t: 20 },
  { C: 0.47e-6, v0: 1, v1: 5, t: 2 },
  { C: 100e-6, v0: 12, v1: 7, t: 200 },
];
const CAP_ENERGY = [
  { C: 220e-6, V: 12 },
  { C: 1000e-6, V: 25 },
  { C: 47e-6, V: 50 },
  { C: 10e-6, V: 400 },
];
const CAP_NETS = [
  { a: 10, b: 22, c: 16 },
  { a: 4.7, b: 10, c: 22 },
  { a: 33, b: 15, c: 12 },
  { a: 6.8, b: 3.3, c: 5 },
];
// targets in mA, each with one setting that makes it
export const CAP_TASKS = [
  { i: 4.5, C: 3, k: 1.5 },
  { i: -6, C: 3, k: -2 },
  { i: 12, C: 4, k: 3 },
  { i: 7.5, C: 5, k: 1.5 },
];

const capacitor = {
  id: 'ca-u6-l1',
  title: 'The capacitor',
  sources: [
    { title: LIEC1, where: 'ch. 13, “Capacitors and calculus”, “Series and parallel capacitors”', url: `${DC}DC_13.html` },
    { title: ELL, where: '§5.22 Capacitance (C = Q/V); §5.25 Electrostatic Energy (½CV²)', url: ell('05%3A_Electrostatics/5.25%3A_Electrostatic_Energy') },
  ],
  steps: [
    {
      type: 'explain',
      text: `A <b>capacitor</b> is two conducting plates with an insulator between them. A voltage v across it parks charge +q on one plate and −q on the other, with <b>q = Cv</b>; C is the capacitance in <b>farads (F)</b>, and real parts run from picofarads to millifarads. Calculus I differentiated that into <b>i = C${NB}dv/dt</b>. For a circuit, read it this way: the current follows the <i>slope</i> of the voltage, not its size. A rising voltage pulls current in, a falling one pushes it out, and a steady one, however large, takes none. The charge holds energy in the electric field between the plates, <b>W = ½Cv²</b>.`,
    },
    {
      type: 'sim',
      text: `The voltage across a capacitor ramps for 2${NB}ms and then holds. Set C and the slope so that <b>6${NB}mA</b> flows while it ramps.`,
      sim: capSim,
      goal: {
        check: (s) => near(s.i, 6e-3),
        done: `6${NB}mA = C × slope, and µF × V/ms comes out in mA: 3${NB}µF at 2${NB}V/ms and 6${NB}µF at 1${NB}V/ms both work. Once the voltage holds, the current drops to 0 at once, whatever the voltage.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CAP_SLOPES),
      text: (v) => `The voltage across ${article(fmt(v.C, 'F'))} ${fmt(v.C, 'F')} capacitor goes steadily from ${v.v0}${NB}V to ${v.v1}${NB}V in ${v.t}${NB}ms. How much current flows into it? (Negative means it flows out.)`,
      answer: (v) => capCurrent(v.C, ((v.v1 - v.v0) / v.t) * 1000),
      unit: 'A',
      hint: `i = C${NB}dv/dt. The slope is the change in voltage over the time, in V/s.`,
      solution: (v) => [
        `dv/dt = (${v.v1} − ${v.v0})${NB}V / ${v.t}${NB}ms = ${minus(tidy(((v.v1 - v.v0) / v.t) * 1000))}${NB}V/s`,
        `i = ${fmt(v.C, 'F')} × ${paren(tidy(((v.v1 - v.v0) / v.t) * 1000))}${NB}V/s = <b>${fmt(capCurrent(v.C, ((v.v1 - v.v0) / v.t) * 1000), 'A')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CAP_ENERGY),
      text: (v) => `${article(fmt(v.C, 'F')) === 'an' ? 'An' : 'A'} ${fmt(v.C, 'F')} capacitor is charged to ${v.V}${NB}V. How much energy does it hold, in millijoules?`,
      answer: (v) => energy(v.C, v.V) * 1000,
      unit: 'mJ',
      hint: 'W = ½Cv², with C in farads and v in volts, gives joules. 1 J = 1000 mJ.',
      solution: (v) => [`W = ½ × ${fmt(v.C, 'F')} × (${v.V}${NB}V)² = <b>${num(energy(v.C, v.V) * 1000, 'mJ')}</b>`],
    },
    {
      type: 'choice',
      text: 'This battery has been connected to the resistor and the 10 µF capacitor for a long time. How much current flows now?',
      figure: { layout: storeLayout('C1', 'capacitor'), build: () => storeLoop(9, 1000, { id: 'C1', type: 'C', value: 10e-6 }) },
      options: ['None: the charged capacitor blocks a steady current', '9 mA, as if the capacitor were a wire', '0.9 mA, shared by the two parts', 'More and more, as charge keeps piling up'],
      answer: 0,
      hint: 'Once v stops changing, what does i = C dv/dt give?',
      why: 'The capacitor has charged to the full 9 V, so dv/dt = 0 and i = 0. Settled at DC, a capacitor is an <b>open circuit</b>, which is why the dots stand still.',
    },
    {
      type: 'explain',
      text: `Capacitors <b>in parallel</b> share one voltage, so their charges add: <b>C = C1 + C2 + …</b>, like more plate area. <b>In series</b> they carry the same charge and their voltages add, which works like a wider gap: <b>1/C = 1/C1 + 1/C2 + …</b>. That is the reverse of resistors: series capacitors combine the way parallel resistors do, and parallel ones simply add.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CAP_NETS),
      text: (v) => `C1 = ${v.a}${NB}µF and C2 = ${v.b}${NB}µF are in parallel, and that pair is in series with C3 = ${v.c}${NB}µF. What is the total capacitance?`,
      answer: (v) => seriesC(parallelC(v.a, v.b), v.c) * 1e-6,
      unit: 'F',
      hint: 'Add the parallel pair first. Then combine it with C3 the way you would two parallel resistors.',
      solution: (v) => [
        `C1 ∥ C2 = ${v.a} + ${v.b} = ${tidy(v.a + v.b)}${NB}µF`,
        `in series with C3: ${tidy(v.a + v.b)} × ${v.c} / (${tidy(v.a + v.b)} + ${v.c}) = <b>${fmt(seriesC(parallelC(v.a, v.b), v.c) * 1e-6, 'F')}</b>`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, CAP_TASKS),
      text: (v) => `Make the current during the ramp <b>${minus(v.i)}${NB}mA</b>, then press Check.`,
      sim: capSim,
      goal: { check: (s, c, v) => near(s.i, v.i / 1000) },
      hint: 'i = C × slope, in µF × V/ms = mA. A negative current needs a falling ramp.',
      solution: (v) => [`For example C = ${v.C}${NB}µF and a slope of ${minus(v.k)}${NB}V/ms: ${v.C} × ${paren(v.k)} = <b>${minus(v.i)}${NB}mA</b>`],
    },
  ],
};

// ---- Lesson 2: the inductor ----
// L in mH and the ramp in A/ms, so L × slope is in volts.
const indSim = {
  kind: 'scene',
  controls: [
    { id: 'L', label: 'Inductance L', min: 10, max: 100, step: 10, value: 20, unit: 'mH' },
    { id: 'k', label: 'Current slope', min: -1, max: 1, step: 0.1, value: 0.2, unit: 'A/ms' },
  ],
  compute: (c) => ({ v: indVoltage(c.L, c.k), w: energy(c.L, c.k * RAMP) }),
  draw: (c) => rampScene(
    { title: 'current through L', max: 2, slope: c.k, say: (i) => `i = ${num(i, 'A')}` },
    { title: 'voltage across L', max: 20, value: indVoltage(c.L, c.k), say: (v) => `v = ${num(v, 'V')}` },
  ),
  readouts: [
    { label: 'v during the ramp', unit: 'V', get: (s) => s.v },
    { label: 'energy at 2 ms', unit: 'mJ', get: (s) => s.w },
  ],
};

const IND_SLOPES = [
  { L: 15e-3, r: 400 },
  { L: 2.2e-3, r: 3000 },
  { L: 100e-3, r: 45 },
  { L: 47e-3, r: 200 },
];
const IND_ENERGY = [
  { L: 50e-3, I: 2 },
  { L: 8e-3, I: 3 },
  { L: 120e-3, I: 0.5 },
  { L: 3.3e-3, I: 6 },
];
const IND_NETS = [
  { a: 12, b: 30, c: 20 },
  { a: 5, b: 47, c: 47 },
  { a: 22, b: 10, c: 15 },
  { a: 3.3, b: 8.2, c: 6.8 },
];
const pairL = (v) => tidy(parallelL(v.b, v.c)).toFixed(2).replace(/\.?0+$/, '');
export const IND_TASKS = [
  { v: 9, L: 30, k: 0.3 },
  { v: -16, L: 40, k: -0.4 },
  { v: 24, L: 40, k: 0.6 },
  { v: 5, L: 50, k: 0.1 },
];

const inductor = {
  id: 'ca-u6-l2',
  title: 'The inductor',
  sources: [
    { title: LIEC1, where: 'ch. 15, “Inductors and calculus”, “Series and parallel inductors”', url: `${DC}DC_15.html` },
    { title: ELL, where: '§7.15 Magnetic Energy (½LI²)', url: ell('07%3A_Magnetostatics/7.15%3A_Magnetic_Energy') },
  ],
  steps: [
    {
      type: 'explain',
      text: `An <b>inductor</b> is a coil of wire. Current through it builds a magnetic field, and changing that current takes a voltage: <b>v = L${NB}di/dt</b>, with L in <b>henrys (H)</b>. It is the capacitor's rule with v and i swapped: now the voltage follows the slope of the current. So an inductor's current can't jump. Stopping it at once would need an infinite voltage, which is the spike the flyback diode in Electronics catches. The field holds energy <b>W = ½Li²</b>.`,
    },
    {
      type: 'sim',
      text: `The current through an inductor ramps for 2${NB}ms and then holds. Set L and the slope so the inductor drops <b>12${NB}V</b> while it ramps.`,
      sim: indSim,
      goal: {
        check: (s) => near(s.v, 12),
        done: `12${NB}V = L × slope, and mH × A/ms comes out in volts: 20${NB}mH at 0.6${NB}A/ms and 40${NB}mH at 0.3${NB}A/ms both work. When the current holds, the voltage falls to 0, however much current flows.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, IND_SLOPES),
      text: (v) => `The current through ${article(fmt(v.L, 'H'))} ${fmt(v.L, 'H')} inductor rises at a steady ${v.r}${NB}A/s. What voltage appears across it?`,
      answer: (v) => indVoltage(v.L, v.r),
      unit: 'V',
      hint: 'v = L × di/dt, with L in henrys and the slope in A/s.',
      solution: (v) => [`v = ${fmt(v.L, 'H')} × ${v.r}${NB}A/s = <b>${fmt(indVoltage(v.L, v.r), 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, IND_ENERGY),
      text: (v) => `${article(fmt(v.L, 'H')) === 'an' ? 'An' : 'A'} ${fmt(v.L, 'H')} inductor carries ${v.I}${NB}A. How much energy is in its field, in millijoules?`,
      answer: (v) => energy(v.L, v.I) * 1000,
      unit: 'mJ',
      hint: 'W = ½Li², with L in henrys and i in amps, gives joules. 1 J = 1000 mJ.',
      solution: (v) => [`W = ½ × ${fmt(v.L, 'H')} × (${v.I}${NB}A)² = <b>${num(energy(v.L, v.I) * 1000, 'mJ')}</b>`],
    },
    {
      type: 'choice',
      text: 'This battery has been driving the 200 Ω resistor and the 5 mH inductor for a long time. What are the current and the inductor\'s voltage now?',
      figure: { layout: storeLayout('L1', 'inductor'), build: () => storeLoop(6, 200, { id: 'L1', type: 'L', value: 5e-3 }) },
      options: ['30 mA, with 0 V across the inductor', '0 A, with all 6 V across the inductor', '30 mA, with 6 V across the inductor', '15 mA, with 3 V across each part'],
      answer: 0,
      hint: 'Once i stops changing, what does v = L di/dt give?',
      why: 'The current has stopped changing, so v = L di/dt = 0: settled at DC, an inductor is a <b>short</b>. The resistor takes all 6 V and sets the current, 6 V / 200 Ω = 30 mA.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, IND_NETS),
      text: (v) => `Inductors combine like resistors: in series they add, and in parallel 1/L = 1/L1 + 1/L2. L1 = ${v.a}${NB}mH is in series with L2 = ${v.b}${NB}mH and L3 = ${v.c}${NB}mH in parallel. What is the total inductance?`,
      answer: (v) => seriesL(v.a, parallelL(v.b, v.c)) * 1e-3,
      unit: 'H',
      hint: 'Combine the parallel pair first, then add L1.',
      solution: (v) => [
        `L2 ∥ L3 = ${v.b} × ${v.c} / (${v.b} + ${v.c}) = ${pairL(v)}${NB}mH`,
        `L = L1 + (L2 ∥ L3) = ${v.a} + ${pairL(v)} = <b>${fmt(seriesL(v.a, parallelL(v.b, v.c)) * 1e-3, 'H')}</b>`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, IND_TASKS),
      text: (v) => `Make the inductor drop <b>${minus(v.v)}${NB}V</b> during the ramp, then press Check.`,
      sim: indSim,
      goal: { check: (s, c, v) => near(s.v, v.v) },
      hint: 'v = L × slope, in mH × A/ms = V. A negative voltage needs a falling current.',
      solution: (v) => [`For example L = ${v.L}${NB}mH and a slope of ${minus(v.k)}${NB}A/ms: ${v.L} × ${paren(v.k)} = <b>${minus(v.v)}${NB}V</b>`],
    },
  ],
};

// ---- Lesson 3: RC and RL transients ----
// R1 and R2 in ohms on the sliders; dividerRC takes kΩ and, with 1 µF, gives τ in ms.
const T_SHOW = 10; // ms
const rcSim = {
  kind: 'scene',
  controls: [
    { id: 'R1', label: 'R1', min: 1000, max: 10000, step: 1000, value: 1000, unit: 'Ω' },
    { id: 'R2', label: 'R2', min: 1000, max: 10000, step: 1000, value: 1000, unit: 'Ω' },
  ],
  compute: (c) => dividerRC(c.R1 / 1000, c.R2 / 1000),
  draw: (c) => {
    const { vf, tau } = dividerRC(c.R1 / 1000, c.R2 / 1000);
    return {
      x: [0, T_SHOW],
      y: [0, 12.5],
      axes: { x: 't (ms)', y: 'v_C (V)' },
      shapes: [
        { type: 'line', from: [0, vf], to: [T_SHOW, vf], tone: 'muted', dash: true },
        { type: 'text', at: [T_SHOW, vf], text: 'final value', anchor: 'end', dy: vf > 10.5 ? 18 : -6, tone: 'muted' },
        { type: 'line', from: [tau, 0], to: [tau, 12.5], tone: 'amber', dash: true, width: 1.5 },
        { type: 'text', at: [tau, 0.5], text: 'τ', dx: 5, tone: 'amber' },
        plot((t) => firstOrder(0, vf, tau, t), 0, T_SHOW, { tone: 'accent', width: 3 }),
        { type: 'circle', at: [tau, firstOrder(0, vf, tau, tau)], tone: 'amber' },
      ],
    };
  },
  readouts: [
    { label: 'v_C(∞)', unit: 'V', get: (s) => s.vf },
    { label: 'τ', unit: 's', get: (s) => s.tau / 1000 },
  ],
};

const DISCHARGE = [
  { V: 9, R: 4700, C: 10e-6, t: 30 },
  { V: 24, R: 10000, C: 2.2e-6, t: 15 },
  { V: 5, R: 1000, C: 47e-6, t: 100 },
  { V: 12, R: 33000, C: 1e-6, t: 50 },
];
const RL_RISE = [
  { V: 12, R: 100, L: 50e-3, t: 0.5 },
  { V: 5, R: 22, L: 10e-3, t: 1 },
  { V: 24, R: 470, L: 220e-3, t: 0.2 },
  { V: 9, R: 47, L: 33e-3, t: 2 },
];
const TAU_NETS = [
  { a: 12, b: 6, C: 10 },
  { a: 2.2, b: 3.3, C: 47 },
  { a: 10, b: 15, C: 2.2 },
  { a: 8.2, b: 8.2, C: 100 },
];
export const RC_TASKS = [
  { vf: 6, tau: 2.5, r1: 5, r2: 5 },
  { vf: 8, tau: 2, r1: 3, r2: 6 },
  { vf: 3, tau: 1.5, r1: 6, r2: 2 },
  { vf: 9, tau: 1.5, r1: 2, r2: 6 },
];
const dischargeAt = (v) => firstOrder(v.V, 0, v.R * v.C * 1000, v.t);
const rlAt = (v) => firstOrder(0, v.V / v.R, (v.L / v.R) * 1000, v.t);

const transients = {
  id: 'ca-u6-l3',
  title: 'RC and RL transients',
  sources: [{ title: LIEC1, where: 'ch. 16, “Voltage and current calculations”, “Complex circuits”', url: `${DC}DC_16.html` }],
  steps: [
    {
      type: 'explain',
      text: `Any circuit with one capacitor or one inductor moves the same way after a switch: from where it starts toward where it will settle, along an exponential. <b>x(t) = x<sub>final</sub> + (x<sub>start</sub> − x<sub>final</sub>)e<sup>−t/τ</sup></b>. Electronics used it to charge from 0; it fits any start and end, discharging too. For τ, turn the sources off and find the resistance R the capacitor or inductor sees, its Thevenin resistance: <b>τ = RC</b> or <b>τ = L/R</b>. Here the 1${NB}µF capacitor sees R1 and R2 in parallel and settles at the divider's 10${NB}V. The figure shows it settled, with no current into C.`,
      figure: { layout: dividerLayout(), build: () => divider(2000, 10000) },
    },
    {
      type: 'sim',
      text: `The 1${NB}µF capacitor in that circuit starts empty. Choose R1 and R2 so it settles at <b>4${NB}V</b> with <b>τ = 2${NB}ms</b>.`,
      sim: rcSim,
      goal: {
        check: (s) => near(s.vf, 4) && near(s.tau, 2),
        done: `R1 = 6${NB}kΩ and R2 = 3${NB}kΩ: the divider gives 12 × 3/9 = 4${NB}V, and R1 ∥ R2 = 2${NB}kΩ, so τ = 2${NB}kΩ × 1${NB}µF = 2${NB}ms. The same two resistors set both: as a divider, where it ends; in parallel, how fast it gets there.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, DISCHARGE),
      text: (v) => `${article(fmt(v.C, 'F')) === 'an' ? 'An' : 'A'} ${fmt(v.C, 'F')} capacitor charged to ${v.V}${NB}V starts to discharge through ${fmt(v.R, 'Ω')}. What is its voltage ${v.t}${NB}ms later?`,
      answer: dischargeAt,
      unit: 'V',
      hint: 'It heads for 0 V: v = V₀e<sup>−t/τ</sup> with τ = RC.',
      solution: (v) => [
        `τ = RC = ${fmt(v.R, 'Ω')} × ${fmt(v.C, 'F')} = ${fmt(v.R * v.C, 's')}`,
        `v = ${v.V} × e<sup>−${v.t}/${tidy(v.R * v.C * 1000)}</sup> = <b>${fmt(dischargeAt(v), 'V')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RL_RISE),
      text: (v) => `A ${v.V}${NB}V source is switched onto ${v.R}${NB}Ω in series with ${article(fmt(v.L, 'H'))} ${fmt(v.L, 'H')} inductor, which starts with no current. How much current flows ${v.t}${NB}ms later?`,
      answer: rlAt,
      unit: 'A',
      hint: 'It starts at 0 and heads for V/R, with τ = L/R.',
      solution: (v) => [
        `final current V/R = ${fmt(v.V / v.R, 'A')}, and τ = L/R = ${fmt(v.L / v.R, 's')}`,
        `i = ${fmt(v.V / v.R, 'A')} × (1 − e<sup>−${num(v.t / ((v.L / v.R) * 1000))}</sup>) = <b>${fmt(rlAt(v), 'A')}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'A switch flips at t = 0. Which two quantities carry on from exactly where they were just before?',
      options: ['A capacitor\'s voltage and an inductor\'s current', 'A capacitor\'s current and an inductor\'s voltage', 'A capacitor\'s voltage and an inductor\'s voltage', 'None: each jumps straight to its new final value'],
      answer: 0,
      hint: 'Which jump would need an infinite current, and which an infinite voltage?',
      why: 'A sudden jump in v<sub>C</sub> would need infinite current (i = C dv/dt), and a jump in i<sub>L</sub> an infinite voltage (v = L di/dt). Those two carry on and are the x<sub>start</sub> of the next transient. A capacitor\'s current and an inductor\'s voltage can jump.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, TAU_NETS),
      text: (v) => `A circuit shaped like the figure's has R1 = ${v.a}${NB}kΩ, R2 = ${v.b}${NB}kΩ and C = ${v.C}${NB}µF. What is its time constant?`,
      answer: (v) => (v.a * v.b) / (v.a + v.b) * v.C * 1e-3,
      unit: 's',
      hint: 'With the source turned off (a wire), the capacitor sees R1 and R2 in parallel.',
      solution: (v) => [
        `R<sub>th</sub> = R1 ∥ R2 = ${v.a} × ${v.b} / (${v.a} + ${v.b}) = ${tidy((v.a * v.b) / (v.a + v.b)).toFixed(3).replace(/\.?0+$/, '')}${NB}kΩ`,
        `τ = R<sub>th</sub>C = <b>${fmt((v.a * v.b) / (v.a + v.b) * v.C * 1e-3, 's')}</b>`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, RC_TASKS),
      text: (v) => `Make the capacitor settle at <b>${v.vf}${NB}V</b> with <b>τ = ${v.tau}${NB}ms</b>, then press Check.`,
      sim: rcSim,
      goal: { check: (s, c, v) => near(s.vf, v.vf) && near(s.tau, v.tau) },
      hint: 'The final value 12·R2/(R1 + R2) fixes the ratio of R1 to R2. Then τ = (R1 ∥ R2) × 1 µF fixes their size.',
      solution: (v) => [
        `R2/(R1 + R2) = ${v.vf}/12 and R1 ∥ R2 = ${v.tau}${NB}kΩ`,
        `<b>R1 = ${v.r1}${NB}kΩ, R2 = ${v.r2}${NB}kΩ</b>`,
      ],
    },
  ],
};

export default { id: 'ca-u6', title: 'Capacitors & inductors', lessons: [capacitor, inductor, transients] };
