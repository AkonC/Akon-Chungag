// Circuit Analysis, Unit 8: impedance and AC analysis. Impedance of R, L and C against frequency,
// impedances in series and parallel and the AC divider, then nodal analysis and the Thévenin
// equivalent with phasors. Phasors here carry peak values, as in unit 7, and the circuits are
// solved live in AC (the dots swing at each branch's own phase).
import { formatSI as fmt, formatValue as num, near, minus, article } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';
import { Complex } from '../../js/complex.js';
import { seriesLoop } from '../../js/layouts.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const LIEC2 = 'Kuphaldt, Lessons In Electric Circuits, Vol. II (AC)';
const AC = 'https://www.ibiblio.org/kuphaldt/electricCircuits/AC/';
const FIORE = 'Fiore, AC Electrical Circuit Analysis: A Practical Approach';
const fiore = (ch, page) => `https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/AC_Electrical_Circuit_Analysis%3A_A_Practical_Approach_(Fiore)/${ch}/${page}`;

const NB = ' '; // a no-break space, so "40 Ω" never wraps at phone width
const RAD = Math.PI / 180;
const cap = (w) => w[0].toUpperCase() + w.slice(1);
const clean = (x) => (Math.abs(x) < 1e-9 ? 0 : x);
const ZERO = new Complex(0, 0), ONE = new Complex(1, 0);
const W = 1000; // rad/s, for the live circuits

// ---- helpers (pinned by tests/impedance.test.js) ----
export const xL = (w, L) => w * L;
export const xC = (w, C) => 1 / (w * C);
export const zSeries = (...zs) => zs.reduce((a, z) => a.add(z), ZERO);
export const zParallel = (...zs) => ONE.div(zs.reduce((a, z) => a.add(ONE.div(z)), ZERO));
// The voltage across z2 when vs drives z1 and z2 in series.
export const divider = (vs, z1, z2) => Complex.from(vs).mul(z2).div(Complex.from(z1).add(z2));
// How far a phasor lags the source (degrees, positive = lags).
const lagOf = (z) => -z.argDeg();

// ---- text ----
const rect = (z) => {
  const re = clean(z.re), im = clean(z.im);
  if (re === 0) return `${im < 0 ? '−' : ''}j${num(Math.abs(im))}`;
  return `${num(re)} ${im < 0 ? '−' : '+'} j${num(Math.abs(im))}`;
};
const phasor = (z, unit) => `${fmt(z.abs(), unit)}∠${minus(z.argDeg().toFixed(1))}°`;
const TYPE_IT = 'Type it like 3 − j4 or 5∠−53.1.';

// ---- circuits ----
const toAC = (p) => (p.el === 'V1' ? { ...p, draw: 'acsource' } : p);
const coilLayout = () => {
  const L = seriesLoop({ load: 'L1', loadDraw: 'inductor' });
  return { ...L, parts: L.parts.map(toAC) };
};
const coil = () => ({ omega: W, elements: [
  { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 5 },
  { id: 'L1', type: 'L', n1: 'a', n2: 'gnd', value: 0.05 }] });

// Source on the left, R along the top, L down the right.
const rlLayout = () => {
  const L = 85, R = 215, T = 40, B = 160;
  const flow = [{ el: 'R1', sign: 1 }];
  return {
    w: 300,
    h: 190,
    parts: [
      { el: 'V1', draw: 'acsource', a: [L, T + 15], b: [L, B - 15], label: 1 },
      { el: 'R1', draw: 'resistor', a: [115, T], b: [185, T], label: -1 },
      { el: 'L1', draw: 'inductor', a: [R, T + 15], b: [R, B - 15], label: -1 },
    ],
    wires: [
      { pts: [[L, T + 15], [L, T], [115, T]], flow },
      { pts: [[185, T], [R, T], [R, T + 15]], flow },
      { pts: [[R, B - 15], [R, B], [L, B], [L, B - 15]], flow },
    ],
  };
};
const rl = (R) => ({ omega: W, elements: [
  { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 10 },
  { id: 'R1', type: 'R', n1: 'a', n2: 'b', value: R },
  { id: 'L1', type: 'L', n1: 'b', n2: 'gnd', value: 0.3 }] });

// Source, R1 along the top to node n, then R2 and C down to ground side by side.
const nodeLayout = () => {
  const T = 40, B = 160, L = 80, M = 205, C = 285;
  const r1 = [{ el: 'R1', sign: 1 }], r2 = [{ el: 'R2', sign: 1 }], c1 = [{ el: 'C1', sign: 1 }];
  return {
    w: 365,
    h: 190,
    parts: [
      { el: 'V1', draw: 'acsource', a: [L, T + 15], b: [L, B - 15], label: 1 },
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
    terminals: [{ at: [M, T], text: 'n' }],
  };
};
const node = (C) => ({ omega: W, elements: [
  { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 12 },
  { id: 'R1', type: 'R', n1: 'a', n2: 'n', value: 1000 },
  { id: 'R2', type: 'R', n1: 'n', n2: 'gnd', value: 1000 },
  { id: 'C1', type: 'C', n1: 'n', n2: 'gnd', value: C }] });

// ---- Lesson 1: impedance against frequency ----
const LH = 0.04, CF = 25e-6; // the plotted inductor and capacitor
const W_MAX = 4000, X_MAX = 200;
export const reactSim = {
  kind: 'scene',
  controls: [{ id: 'w', label: 'ω', min: 100, max: W_MAX, step: 100, value: 300, unit: 'rad/s' }],
  compute: (c) => ({ XL: xL(c.w, LH), XC: xC(c.w, CF) }),
  draw: (c, v, s) => ({
    x: [0, W_MAX],
    y: [0, X_MAX],
    axes: { x: 'ω (rad/s)', y: 'X (Ω)' },
    shapes: [
      plot((w) => xL(w, LH), 0, W_MAX, { tone: 'accent', width: 3, n: 2 }),
      plot((w) => xC(w, CF), 1 / (X_MAX * CF), W_MAX, { tone: 'amber', width: 3, n: 160 }),
      { type: 'line', from: [c.w, 0], to: [c.w, X_MAX], tone: 'muted', width: 1.5, dash: true },
      { type: 'circle', at: [c.w, s.XL], tone: 'accent' },
      ...(s.XC <= X_MAX ? [{ type: 'circle', at: [c.w, s.XC], tone: 'amber' }] : []),
      { type: 'text', at: [600, 162], text: 'coil: X = ωL, 40 mH', tone: 'accent' },
      { type: 'text', at: [600, 184], text: 'capacitor: X = 1/(ωC), 25 µF', tone: 'amber' },
    ],
  }),
  readouts: [
    { label: 'X_L', unit: 'Ω', get: (s) => s.XL },
    { label: 'X_C', unit: 'Ω', get: (s) => s.XC },
  ],
};
export const REACT_TASKS = [
  { part: 'L', X: 60 },
  { part: 'C', X: 80 },
  { part: 'L', X: 140 },
  { part: 'C', X: 20 },
];
export const reactHit = (s, task) => near(task.part === 'L' ? s.XL : s.XC, task.X);
const reactW = (task) => (task.part === 'L' ? task.X / LH : 1 / (task.X * CF));

const COILS = [0.012, 0.022, 0.033, 0.056];
const FREQS_L = [400, 750, 1500, 3000];
const CAPS = [0.22e-6, 0.47e-6, 1e-6, 2.2e-6];
const FREQS_C = [250, 600, 1000, 5000];
const ZC_CASES = [
  { C: 2e-6, w: 2000 },
  { C: 5e-6, w: 400 },
  { C: 10e-6, w: 5000 },
  { C: 0.5e-6, w: 1000 },
];

const reactance = {
  id: 'ca-u8-l1',
  title: 'Impedance against frequency',
  sources: [
    { title: LIEC2, where: 'ch. 3, “AC inductor circuits”; ch. 4, “AC capacitor circuits”; ch. 5, “Review of R, X, and Z”', url: `${AC}AC_3.html` },
    { title: FIORE, where: '§1.5 Reactance and Impedance', url: fiore('01%3A_Fundamentals', '1.5%3A_Reactance_and_Impedance') },
  ],
  steps: [
    {
      type: 'explain',
      text: `Drive a linear circuit with a sine wave and every voltage and current in it becomes a sine at the same frequency: a phasor. A part's <b>impedance</b> is its voltage phasor divided by its current phasor, <b>Z = V/I</b>, in ohms. For a resistor Z = R, and its voltage and current peak together. Here a 5${NB}V peak source at ω = 1000${NB}rad/s drives a 50${NB}mH coil. The dots swing back and forth, slowed right down: the current reverses every half cycle.`,
      figure: { layout: coilLayout(), build: coil, dotScale: 600 },
    },
    {
      type: 'explain',
      text: `An inductor's voltage follows the <b>slope</b> of its current (unit 6). A sine is steepest as it crosses zero, so the voltage peaks a quarter cycle before the current: it <b>leads by 90°</b>, and the faster the swing the bigger it is. In one phasor, <b>Z<sub>L</sub> = jωL</b>. A capacitor is the mirror image: its current follows the slope of its voltage, so the current leads and <b>Z<sub>C</sub> = 1/(jωC) = −j/(ωC)</b>. The size, ωL or 1/(ωC), is the <b>reactance</b> X, also in ohms.`,
    },
    {
      type: 'sim',
      text: `The two reactances on one plot: a 40${NB}mH inductor (blue) and a 25${NB}µF capacitor (orange). Slide <b>ω</b> until they are equal.`,
      sim: reactSim,
      goal: {
        check: (s) => near(s.XL, s.XC),
        done: `ω = 1000${NB}rad/s: both are 40${NB}Ω. Below it the capacitor's reactance is the bigger one; above it the inductor's.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ L: pick(rng, COILS), f: pick(rng, FREQS_L) }),
      text: (v) => `What is the reactance of a ${fmt(v.L, 'H')} inductor at ${fmt(v.f, 'Hz')}?`,
      answer: (v) => xL(2 * Math.PI * v.f, v.L),
      unit: 'Ω',
      hint: 'Turn the frequency into ω = 2πf first, then X<sub>L</sub> = ωL.',
      solution: (v) => [
        `ω = 2π × ${fmt(v.f, 'Hz')} = ${num(2 * Math.PI * v.f, 'rad/s')}`,
        `X<sub>L</sub> = ωL = ${num(2 * Math.PI * v.f, 'rad/s')} × ${fmt(v.L, 'H')} = <b>${fmt(xL(2 * Math.PI * v.f, v.L), 'Ω')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ C: pick(rng, CAPS), f: pick(rng, FREQS_C) }),
      text: (v) => `What is the reactance of a ${fmt(v.C, 'F')} capacitor at ${fmt(v.f, 'Hz')}?`,
      answer: (v) => xC(2 * Math.PI * v.f, v.C),
      unit: 'Ω',
      hint: 'X<sub>C</sub> = 1/(2πfC). Keep C in farads.',
      solution: (v) => [`X<sub>C</sub> = 1 / (2π × ${fmt(v.f, 'Hz')} × ${fmt(v.C, 'F')}) = <b>${fmt(xC(2 * Math.PI * v.f, v.C), 'Ω')}</b>`],
    },
    {
      type: 'choice',
      text: 'Turn a circuit\'s frequency all the way down toward DC. What do its capacitor and its inductor become?',
      options: ['The capacitor an open circuit, the inductor a wire', 'The capacitor a wire, the inductor an open circuit', 'Both open circuits', 'Both wires'],
      answer: 0,
      hint: 'Put ω → 0 into 1/(ωC) and into ωL.',
      why: 'As ω → 0, X<sub>C</sub> = 1/(ωC) grows without limit (open) and X<sub>L</sub> = ωL falls to 0 (a wire). Unit 6\'s DC rules are the ω = 0 end of these same curves.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ZC_CASES),
      text: (v) => `Write the impedance of a ${fmt(v.C, 'F')} capacitor at ω = ${num(v.w, 'rad/s')} as a complex number. ${TYPE_IT}`,
      answer: (v) => new Complex(0, -xC(v.w, v.C)),
      unit: 'Ω',
      hint: 'Z<sub>C</sub> = −j/(ωC): no real part, and a negative imaginary part the size of the reactance.',
      solution: (v) => [
        `X<sub>C</sub> = 1 / (${num(v.w)} × ${fmt(v.C, 'F')}) = ${fmt(xC(v.w, v.C), 'Ω')}`,
        `<b>Z<sub>C</sub> = −j${num(xC(v.w, v.C))}${NB}Ω</b> (that is ${num(xC(v.w, v.C))}∠−90°)`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, REACT_TASKS),
      text: (v) => `Set ω so the ${v.part === 'L' ? 'inductor' : 'capacitor'}'s reactance is <b>${v.X}${NB}Ω</b>, then press Check.`,
      sim: reactSim,
      goal: { check: (s, c, v) => reactHit(s, v) },
      hint: (v) => (v.part === 'L' ? 'X<sub>L</sub> = ωL, so ω = X/L.' : 'X<sub>C</sub> = 1/(ωC), so ω = 1/(XC).'),
      solution: (v) => [`ω = ${v.part === 'L' ? `${v.X} / 0.04` : `1 / (${v.X} × 25${NB}µF)`} = <b>${num(reactW(v), 'rad/s')}</b>`],
    },
  ],
};

// ---- Lesson 2: series, parallel and the AC divider ----
const XL_RL = xL(W, 0.3); // 300 Ω
export const seriesSim = {
  controls: [{ id: 'R', label: 'R', min: 100, max: 1000, step: 100, value: 100, unit: 'Ω' }],
  layout: rlLayout(),
  build: (c) => rl(c.R),
  dotScale: 3000,
  readouts: [
    { label: '|I|', unit: 'A', get: (s) => s.i.R1.abs() },
    { label: '|V_R|', unit: 'V', get: (s) => s.vd.R1.abs() },
    { label: '|V_L|', unit: 'V', get: (s) => s.vd.L1.abs() },
    { label: 'I lags by', unit: '°', get: (s) => lagOf(s.i.R1) },
  ],
};
export const LAG_TASKS = [200, 600, 900, 1000];
const lagRL = (R) => Math.atan(XL_RL / R) / RAD;
export const lagHit = (s, R) => Math.abs(lagOf(s.i.R1) - lagRL(R)) < 0.05;

const SERIES_CASES = [
  { R: 150, L: 0.05, C: 2e-6 },
  { R: 220, L: 0.1, C: 1e-6 },
  { R: 330, L: 0.02, C: 4.7e-6 },
  { R: 470, L: 0.05, C: 1e-6 },
];
const W_SER = 5000;
const seriesZ = (v) => new Complex(v.R, xL(W_SER, v.L) - xC(W_SER, v.C));
const PAR_PAIRS = [
  { R: 300, X: 400 },
  { R: 600, X: 800 },
  { R: 120, X: 160 },
  { R: 500, X: 1200 },
];
const parMag = (v) => (v.R * v.X) / Math.hypot(v.R, v.X);
const RC_PAIRS = [
  { R: 100, X: 100 },
  { R: 300, X: 400 },
  { R: 1000, X: 500 },
  { R: 200, X: 800 },
];
const rcOut = (v) => divider(10, v.R, new Complex(0, -v.X));

const combine = {
  id: 'ca-u8-l2',
  title: 'Series, parallel and the AC divider',
  sources: [
    { title: LIEC2, where: 'ch. 3 and 4, “Series” and “Parallel resistor-inductor / resistor-capacitor circuits”; ch. 5, “Series R, L, and C”, “Parallel R, L, and C”', url: `${AC}AC_5.html` },
    { title: FIORE, where: '§2.3 Series Impedance, §2.4 Series Circuit Analysis, §3.3 Parallel Impedance', url: fiore('02%3A_Series_RLC_Circuits', '2.3%3A_Series_Impedance') },
  ],
  steps: [
    {
      type: 'explain',
      text: `Impedances combine by the resistor rules, only with complex arithmetic. In <b>series</b> they add: Z = Z<sub>1</sub> + Z<sub>2</sub> + …. In <b>parallel</b> their reciprocals add, and for two, Z = Z<sub>1</sub>Z<sub>2</sub> / (Z<sub>1</sub> + Z<sub>2</sub>). A resistor in series with a coil gives <b>Z = R + jωL</b>: resistance on the real axis, reactance on the imaginary one. Its size |Z| = √(R² + X²) sets how much current flows.`,
      figure: { layout: rlLayout(), build: () => rl(400), dotScale: 3000 },
    },
    {
      type: 'sim',
      text: `A 10${NB}V peak source at ω = 1000${NB}rad/s drives R in series with a 300${NB}mH coil (X<sub>L</sub> = 300${NB}Ω). Set <b>R</b> so the resistor's voltage is <b>8${NB}V</b> peak.`,
      sim: seriesSim,
      goal: {
        check: (s) => near(s.vd.R1.abs(), 8),
        done: `R = 400${NB}Ω: |Z| = √(400² + 300²) = 500${NB}Ω, so 20${NB}mA flows. The resistor drops 8${NB}V and the coil 6${NB}V, yet the source is only 10${NB}V.`,
      },
    },
    {
      type: 'choice',
      text: `In that circuit 8${NB}V and 6${NB}V make 14${NB}V, but the source is 10${NB}V. Why does KVL still hold?`,
      options: [
        'The two peak at different moments: as phasors they are 90° apart, and their sum is 10 V long',
        'KVL only applies to DC circuits',
        'The coil stores the missing 4 V',
        'The readouts are rms values, not peaks',
      ],
      answer: 0,
      hint: 'The resistor\'s voltage is in step with the current. What is the coil\'s?',
      why: `The resistor's voltage is in phase with the current and the coil's leads it by 90°. Phasors at right angles add like the sides of a right triangle: √(8² + 6²) = 10. KVL holds for the phasors, and at every instant, but not for the peak sizes.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SERIES_CASES),
      text: (v) => `At ω = 5000${NB}rad/s, R = ${fmt(v.R, 'Ω')}, L = ${fmt(v.L, 'H')} and C = ${fmt(v.C, 'F')} are in series. What is their impedance? ${TYPE_IT}`,
      answer: seriesZ,
      unit: 'Ω',
      hint: 'Z = R + j(X<sub>L</sub> − X<sub>C</sub>): add the resistance as the real part, and the reactances with their signs as the imaginary part.',
      solution: (v) => [
        `X<sub>L</sub> = ωL = ${num(xL(W_SER, v.L))}${NB}Ω, X<sub>C</sub> = 1/(ωC) = ${num(xC(W_SER, v.C))}${NB}Ω`,
        `<b>Z = ${rect(seriesZ(v))}${NB}Ω</b> = ${phasor(seriesZ(v), 'Ω')}`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PAR_PAIRS),
      text: (v) => `${cap(article(fmt(v.R, 'Ω')))} ${fmt(v.R, 'Ω')} resistor is in parallel with a coil whose reactance is ${fmt(v.X, 'Ω')}. How big is their combined impedance, |Z|?`,
      answer: parMag,
      unit: 'Ω',
      hint: 'Z = (R × jX) / (R + jX). The top\'s size is R·X; the bottom\'s is √(R² + X²).',
      solution: (v) => [
        `|R × jX| = ${v.R} × ${v.X} = ${num(v.R * v.X)}`,
        `|R + jX| = √(${v.R}² + ${v.X}²) = ${num(Math.hypot(v.R, v.X))}`,
        `|Z| = <b>${fmt(parMag(v), 'Ω')}</b>, smaller than either part, as in parallel it must be`,
      ],
    },
    {
      type: 'explain',
      text: `The <b>divider</b> rule carries over too. Across Z<sub>2</sub> of a series pair, V<sub>2</sub> = V<sub>s</sub> × Z<sub>2</sub>/(Z<sub>1</sub> + Z<sub>2</sub>), and the complex ratio changes the angle as well as the size. Take the output across the capacitor of a series R–C and you have Analog's low-pass filter: as ω rises, the capacitor's impedance shrinks and keeps less of the voltage.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RC_PAIRS),
      text: (v) => `A 10${NB}V peak source at 0° drives R = ${fmt(v.R, 'Ω')} in series with a capacitor whose reactance is ${fmt(v.X, 'Ω')}. What is the capacitor's voltage phasor? ${TYPE_IT}`,
      answer: rcOut,
      unit: 'V',
      hint: 'V<sub>C</sub> = 10 × (−jX) / (R − jX). Divide in polar form: sizes divide, angles subtract.',
      solution: (v) => {
        const zt = new Complex(v.R, -v.X);
        return [
          `Z<sub>C</sub> = −j${v.X}${NB}Ω, total Z = ${rect(zt)}${NB}Ω = ${phasor(zt, 'Ω')}`,
          `V<sub>C</sub> = 10 × ${v.X}∠−90° / ${phasor(zt, 'Ω')}`,
          `<b>V<sub>C</sub> = ${phasor(rcOut(v), 'V')}</b>`,
        ];
      },
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ R: pick(rng, LAG_TASKS) }),
      text: (v) => `Back to the 10${NB}V source, R and the 300${NB}mH coil. Set R so the current lags the source by <b>${num(lagRL(v.R))}°</b>, then press Check.`,
      sim: seriesSim,
      goal: { check: (s, c, v) => lagHit(s, v.R) },
      hint: 'The current lags by the angle of Z = R + j300: tan θ = 300/R.',
      solution: (v) => [`R = 300 / tan ${num(lagRL(v.R))}° = <b>${fmt(v.R, 'Ω')}</b>`],
    },
  ],
};

// ---- Lesson 3: AC nodal analysis and Thévenin ----
export const nodeSim = {
  controls: [{ id: 'C', label: 'C', min: 0.1e-6, max: 4e-6, step: 0.1e-6, value: 0.1e-6, unit: 'F' }],
  layout: nodeLayout(),
  build: (c) => node(c.C),
  readouts: [
    { label: '|v_n|', unit: 'V', get: (s) => s.v.n.abs() },
    { label: 'v_n lags by', unit: '°', get: (s) => lagOf(s.v.n) },
  ],
};
export const NODE_TASKS = [0.5e-6, 1e-6, 3e-6, 4e-6];
// v_n = 12 / (2 + jωCR) with ωR = 10⁶: it lags by atan(ωCR/2).
const lagNode = (C) => Math.atan((W * C * 1000) / 2) / RAD;
export const nodeHit = (s, C) => Math.abs(lagOf(s.v.n) - lagNode(C)) < 0.05;

const NODE_CASES = [
  { Vs: 6, R: 500, C: 2e-6 },
  { Vs: 10, R: 2000, C: 0.5e-6 },
  { Vs: 15, R: 1000, C: 1e-6 },
  { Vs: 10, R: 500, C: 4e-6 },
];
const nodeV = (v) => new Complex(v.Vs, 0).div(new Complex(2, W * v.C * v.R));
const TH_CASES = [
  { Vs: 10, R: 1000, X: 1000 },
  { Vs: 12, R: 2000, X: 500 },
  { Vs: 20, R: 1000, X: 4000 },
  { Vs: 12, R: 300, X: 400 },
];
const thV = (v) => divider(v.Vs, v.R, new Complex(0, -v.X));
const thZ = (v) => zParallel(v.R, new Complex(0, -v.X));

const nodal = {
  id: 'ca-u8-l3',
  title: 'AC nodal analysis and Thévenin',
  sources: [
    { title: FIORE, where: '§6.2 Nodal Analysis', url: fiore('06%3A_Nodal_and_Mesh_Analysis', '6.2%3A_Nodal_Analysis') },
    { title: FIORE, where: '§5.4 Thévenin\'s and Norton\'s Theorems', url: fiore('05%3A_Analysis_Theorems_and_Techniques', '5.4%3A_Thevenin%27s_and_Norton%27s_Theorems') },
  ],
  steps: [
    {
      type: 'explain',
      text: `Nodal analysis from unit 3 works unchanged in AC. Pick the reference node, write KCL at every other node, and write each branch current as (v<sub>a</sub> − v<sub>b</sub>)/Z. The unknowns are now phasors. Here KCL at n reads (v<sub>n</sub> − V<sub>s</sub>)/R1 + v<sub>n</sub>/R2 + v<sub>n</sub>·jωC = 0, because a capacitor's current is v/Z<sub>C</sub> = v·jωC.`,
      figure: { layout: nodeLayout(), build: () => node(1.5e-6) },
    },
    {
      type: 'sim',
      text: `V<sub>s</sub> = 12${NB}V peak at ω = 1000${NB}rad/s, R1 = R2 = 1${NB}kΩ, and C from node n to ground. Set <b>C</b> so <b>|v<sub>n</sub>| = 4.8${NB}V</b>.`,
      sim: nodeSim,
      goal: {
        check: (s) => near(s.v.n.abs(), 4.8),
        done: `C = 1.5${NB}µF. Multiply the KCL equation by R = 1${NB}kΩ: v<sub>n</sub>(2 + j1.5) = 12, so v<sub>n</sub> = 4.8∠−36.9°${NB}V. The capacitor pulls the node down and makes it lag.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, NODE_CASES),
      text: (v) => `Same circuit shape at ω = 1000${NB}rad/s, now with V<sub>s</sub> = ${fmt(v.Vs, 'V')} peak at 0°, R1 = R2 = ${fmt(v.R, 'Ω')} and C = ${fmt(v.C, 'F')}. What is v<sub>n</sub>? ${TYPE_IT}`,
      answer: nodeV,
      unit: 'V',
      hint: 'Multiply KCL by R: (v<sub>n</sub> − V<sub>s</sub>) + v<sub>n</sub> + v<sub>n</sub>·jωCR = 0, so v<sub>n</sub> = V<sub>s</sub> / (2 + jωCR).',
      solution: (v) => [
        `ωCR = 1000 × ${fmt(v.C, 'F')} × ${fmt(v.R, 'Ω')} = ${num(W * v.C * v.R)}`,
        `v<sub>n</sub> = ${v.Vs} / (2 + j${num(W * v.C * v.R)})`,
        `<b>v<sub>n</sub> = ${phasor(nodeV(v), 'V')}</b>`,
      ],
    },
    {
      type: 'explain',
      text: `Thévenin's theorem (unit 4) holds with impedances. Lift R2 off and look into node n. <b>V<sub>th</sub></b> is the open-circuit voltage: here the divider V<sub>s</sub> × Z<sub>C</sub>/(R1 + Z<sub>C</sub>). <b>Z<sub>th</sub></b> is what you see with the source zeroed: R1 ∥ Z<sub>C</sub>. Both are complex now, and any load hung on n sees only those two.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, TH_CASES),
      text: (v) => `${cap(article(fmt(v.Vs, 'V')))} ${fmt(v.Vs, 'V')} peak source at 0° drives R1 = ${fmt(v.R, 'Ω')} into node n, with a capacitor of reactance ${fmt(v.X, 'Ω')} from n to ground. What is the Thévenin voltage at n? ${TYPE_IT}`,
      answer: thV,
      unit: 'V',
      hint: 'With nothing else on n, V<sub>th</sub> = V<sub>s</sub> × (−jX) / (R1 − jX).',
      solution: (v) => [
        `R1 − jX = ${rect(new Complex(v.R, -v.X))}${NB}Ω = ${phasor(new Complex(v.R, -v.X), 'Ω')}`,
        `<b>V<sub>th</sub> = ${phasor(thV(v), 'V')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, TH_CASES),
      text: (v) => `Same network: R1 = ${fmt(v.R, 'Ω')} from the source to n, a capacitor of reactance ${fmt(v.X, 'Ω')} from n to ground. What is Z<sub>th</sub> seen at n? ${TYPE_IT}`,
      answer: thZ,
      unit: 'Ω',
      hint: 'Zero the source (a wire), and R1 sits in parallel with Z<sub>C</sub> = −jX: Z<sub>th</sub> = R1(−jX)/(R1 − jX).',
      solution: (v) => [
        `R1 × (−jX) = ${num(v.R * v.X)}∠−90°, R1 − jX = ${phasor(new Complex(v.R, -v.X), 'Ω')}`,
        `<b>Z<sub>th</sub> = ${rect(thZ(v))}${NB}Ω</b> = ${phasor(thZ(v), 'Ω')}`,
      ],
    },
    {
      type: 'choice',
      text: 'To find Z<sub>th</sub> you zero every independent source. What does a zeroed voltage source become, and a zeroed current source?',
      options: ['A wire, and an open circuit', 'An open circuit, and a wire', 'Both wires', 'Both open circuits'],
      answer: 0,
      hint: 'A voltage source at 0 V holds its two ends at the same voltage. A current source at 0 A lets nothing through.',
      why: 'A 0 V source keeps its ends at one voltage, which is what a wire does; a 0 A source passes nothing, which is a gap. Same rule as at DC; only the parts left behind are impedances.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ C: pick(rng, NODE_TASKS) }),
      text: (v) => `Back to the 12${NB}V circuit. Set C so v<sub>n</sub> lags the source by <b>${num(lagNode(v.C))}°</b>, then press Check.`,
      sim: nodeSim,
      goal: { check: (s, c, v) => nodeHit(s, v.C) },
      hint: 'v<sub>n</sub> = 12 / (2 + jωCR), so it lags by the angle of 2 + jωCR: tan θ = ωCR/2, with ωR = 10⁶.',
      solution: (v) => [
        `ωCR = 2 tan ${num(lagNode(v.C))}° = ${num(2 * Math.tan(lagNode(v.C) * RAD))}`,
        `C = ${num(2 * Math.tan(lagNode(v.C) * RAD))} / 10⁶ = <b>${fmt(v.C, 'F')}</b>`,
      ],
    },
  ],
};

export default {
  id: 'ca-u8',
  title: 'Impedance & AC analysis',
  lessons: [reactance, combine, nodal],
};
