// Calculus I, Unit 4: integrals as undoing derivatives: antiderivatives (the power rule run
// backwards, and the constant they leave open), a capacitor's voltage from its current (the
// starting voltage fixes that constant), and energy as the area under a power curve.
import { plot } from '../../js/scene.js';
import { formatValue as num, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Boelkins, Active Calculus (2nd ed.)';
const sec = (s) => `https://activecalculus.org/single2e/${s}.html`;
const LIEC1 = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC13 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_13.html';
const ELL = 'Ellingson, Electromagnetics, Vol. 1';
const ELL_525 = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electro-Optics/Book%3A_Electromagnetics_I_(Ellingson)/05%3A_Electrostatics/5.25%3A_Electrostatic_Energy';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const NB = ' '; // a no-break space, so "4 V" never wraps at phone width

// Polynomials as coefficient lists [c0, c1, c2, …] for c0 + c1·t + c2·t² + …
export const polyAt = (c, t) => c.reduce((sum, ck, k) => sum + ck * t ** k, 0);
// The antiderivative with F(0) = 0: each cₖtᵏ becomes cₖtᵏ⁺¹/(k + 1).
export const antiPoly = (c) => [0, ...c.map((ck, k) => ck / (k + 1))];
// A 1 µF capacitor fed a ramp current i = k·t (k in mA/ms, t in ms): v = v0 + k·t²/2 volts.
export const capVolts = (v0, k, t) => v0 + (k * t * t) / 2;
// A steady I (mA) for T (ms) into C (µF): charge Q in µC, voltage V, energy Q²/(2C) in µJ.
export function chargeEnergy(I, T, C) {
  const Q = I * T;
  return { Q, V: Q / C, E: (Q * Q) / (2 * C) };
}

const SUP = { 1: '', 2: '²', 3: '³', 4: '⁴', 5: '⁵' };
// "3t² − 4t" from [0, −4, 3]: zero terms dropped, a coefficient of 1 left unwritten.
function polyText(c, x = 't') {
  const terms = [];
  for (let k = c.length - 1; k >= 0; k--) {
    if (c[k] === 0) continue;
    const mag = Math.abs(c[k]), body = k === 0 ? num(mag) : `${mag === 1 ? '' : num(mag)}${x}${SUP[k]}`;
    terms.push(terms.length ? `${c[k] < 0 ? '−' : '+'} ${body}` : `${c[k] < 0 ? '−' : ''}${body}`);
  }
  return terms.length ? terms.join(' ') : '0';
}

// ---- Lesson 1: antiderivatives ----
// f(t) = 3a·t² + 2b·t is the slope of F(t) = a·t³ + b·t². The free sim's f has a = 1, b = −2.
const fOf = ({ a, b }) => [0, 2 * b, 3 * a];
const SLOPE_Y = [-6, 16];

function slopeScene(c, target) {
  const F = [0, 0, c.b, c.a], dF = fOf(c), f = fOf(target);
  return {
    x: [0, 2], y: SLOPE_Y, axes: { x: 't', y: '' },
    shapes: [
      { type: 'line', from: [0, 0], to: [2, 0], tone: 'muted', width: 1 },
      plot((t) => polyAt(F, t), 0, 2, { tone: 'muted', width: 1.5, dash: true }),
      plot((t) => polyAt(f, t), 0, 2, { tone: 'amber', width: 5 }),
      plot((t) => polyAt(dF, t), 0, 2, { tone: 'accent', width: 2.5 }),
      { type: 'text', at: [0.05, 14.4], text: 'orange: f', tone: 'amber' },
      { type: 'text', at: [0.05, 12.2], text: 'blue: the slope of your F', tone: 'accent' },
      { type: 'text', at: [0.05, 10], text: 'dashed: your F', tone: 'muted' },
    ],
  };
}

const gap = (c, target, t) => polyAt(fOf(c), t) - polyAt(fOf(target), t);
const slopeSim = (target) => ({
  kind: 'scene',
  controls: [
    { id: 'a', label: 'a (the t³ term)', min: 0, max: 2, step: 0.25, value: 0, unit: '' },
    { id: 'b', label: 'b (the t² term)', min: -3, max: 1, step: 0.25, value: 0, unit: '' },
  ],
  compute: (c, v) => {
    const t = v.a !== undefined ? v : target;
    return { g1: gap(c, t, 1), g2: gap(c, t, 2) };
  },
  draw: (c, v) => slopeScene(c, v.a !== undefined ? v : target),
  readouts: [
    { label: 'slope − f at t = 1', unit: '', get: (s) => s.g1 },
    { label: 'slope − f at t = 2', unit: '', get: (s) => s.g2 },
  ],
});
const FREE_F = { a: 1, b: -2 };
export const SLOPE_TASKS = [{ a: 0.5, b: 1 }, { a: 1.5, b: -1 }, { a: 2, b: -3 }, { a: 0.75, b: -0.5 }];

function familyScene() {
  const shapes = [{ type: 'line', from: [0, 0], to: [2.5, 0], tone: 'muted', width: 1 }];
  for (const C of [-2, 0, 2]) {
    shapes.push(plot((t) => t ** 3 - 2 * t * t + C, 0, 2.5, { tone: C === 0 ? 'accent' : 'muted', width: 2 }));
    shapes.push({ type: 'text', at: [0.06, C + 0.45], text: `C = ${minus(C)}`, tone: C === 0 ? 'accent' : 'muted' });
  }
  return { x: [0, 2.5], y: [-4, 6], axes: { x: 't', y: 'F' }, shapes };
}

const POWERS = [4, 6, 15].flatMap((a) => [1, 2, 4].flatMap((n) => [2, 3].map((T) => ({ a, n, T }))));
const EXPS = [2, 5].flatMap((a) => [0.5, 1, 2].map((T) => ({ a, T })));
const frac = (p, q) => (Number.isInteger(p / q) ? num(p / q) : `(${p}/${q})`);

const antiderivatives = {
  id: 'calc1-u4-l1',
  title: 'Antiderivatives',
  sources: [
    { title: BOOK, where: '§4.4 The Fundamental Theorem of Calculus (§4.4.3 basic antiderivatives: the power rule in reverse, eᵗ)', url: sec('sec-4-4-FTC') },
    { title: BOOK, where: '§5.1 Constructing accurate graphs of antiderivatives (§5.1.3 antiderivatives of one function differ by a constant)', url: sec('sec-5-1-antid-graphs') },
  ],
  steps: [
    {
      type: 'explain',
      text: `A derivative turns a function into its slope. An <b>antiderivative</b> runs that backwards: F is an antiderivative of f when F′ = f. For powers, undo the power rule: tⁿ comes from <b>tⁿ⁺¹/(n + 1)</b>, so 3t² comes from t³. But t³ + 5 and t³ − 2 have that slope too, because a constant's slope is 0. So f has a whole family of antiderivatives, <b>F + C</b>, all the same shape, shifted up and down.`,
      figure: { kind: 'scene', draw: familyScene },
    },
    {
      type: 'sim',
      text: `Here f(t) = 3t² − 4t (orange). Build F(t) = a·t³ + b·t² and set a and b so that <b>the slope of your F matches f</b> everywhere (blue on orange).`,
      sim: slopeSim(FREE_F),
      goal: {
        check: (s, c) => near(c.a, 1) && near(c.b, -2),
        done: 'F(t) = t³ − 2t²: its slope is 3t² − 4t, which is f. Each power went up by one and was divided by its new power: 3t² → t³, and −4t → −4t²/2 = −2t².',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, POWERS),
      text: (v) => `F is the antiderivative of f(t) = ${v.a}t${SUP[v.n]} with F(0) = 0. What is F(${v.T})?`,
      answer: (v) => (v.a * v.T ** (v.n + 1)) / (v.n + 1),
      unit: '',
      hint: 'Raise the power by one and divide by the new power. F(0) = 0 leaves no constant to add.',
      solution: (v) => [
        `F(t) = ${frac(v.a, v.n + 1)}t${SUP[v.n + 1]}`,
        `F(${v.T}) = ${v.a} × ${v.T}${SUP[v.n + 1]} / ${v.n + 1} = <b>${num((v.a * v.T ** (v.n + 1)) / (v.n + 1))}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'F and G are both antiderivatives of the same f. What can be different about them?',
      options: ['Only a constant: G = F + C', 'Their slopes at some points', 'Nothing: they must be equal', 'Their shapes, as long as the areas match'],
      answer: 0,
      hint: 'If F′ = f and G′ = f, what is the slope of G − F?',
      why: 'G − F has slope f − f = 0 everywhere, so it is a constant. The graphs are copies of each other, shifted up or down. One known value, such as F(0), picks out which copy you mean.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, EXPS),
      text: (v) => `F is the antiderivative of f(t) = ${v.a}eᵗ with F(0) = 0. What is F(${v.T})?`,
      answer: (v) => v.a * (Math.exp(v.T) - 1),
      unit: '',
      hint: 'eᵗ is its own derivative, so every antiderivative is aeᵗ + C. Use F(0) = 0 to find C.',
      solution: (v) => [
        `F(t) = ${v.a}eᵗ + C, and F(0) = ${v.a} + C = 0, so C = −${v.a}`,
        `F(${v.T}) = ${v.a}(e<sup>${v.T}</sup> − 1) = <b>${num(v.a * (Math.exp(v.T) - 1))}</b>`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, SLOPE_TASKS),
      text: (v) => `Now f(t) = <b>${polyText(fOf(v))}</b>. Set a and b so the slope of F(t) = a·t³ + b·t² matches it, then press Check.`,
      sim: slopeSim(FREE_F),
      goal: { check: (s, c, v) => near(c.a, v.a) && near(c.b, v.b) },
      hint: 'The t² term of f comes from the t³ term of F (divide by 3); the t term comes from the t² term (divide by 2).',
      solution: (v) => [`a = ${num(3 * v.a)}/3 = <b>${num(v.a)}</b> and b = ${paren(num(2 * v.b))}/2 = <b>${num(v.b)}</b>`, `F(t) = ${polyText([0, 0, v.b, v.a])}`],
    },
  ],
};

// ---- Lesson 2: a capacitor's voltage ----
// C = 1 µF and i = k·t mA for t in ms: v = v0 + k·t²/2, over 0–4 ms.
function capScene(c, target) {
  return {
    x: [0, 4], y: [-5, 13], axes: { x: 't (ms)', y: 'v (V)' },
    shapes: [
      { type: 'line', from: [0, 0], to: [4, 0], tone: 'muted', width: 1 },
      plot((t) => capVolts(c.v0, c.k, t), 0, 4, { tone: 'accent', width: 3 }),
      { type: 'circle', at: [0, target.v0], r: 7, tone: 'amber' },
      { type: 'circle', at: [4, target.end], r: 7, tone: 'amber' },
      { type: 'text', at: [3.95, 11.6], text: 'orange: start and end targets', anchor: 'end', tone: 'amber' },
    ],
  };
}

const capSim = {
  kind: 'scene',
  controls: [
    { id: 'v0', label: 'starting voltage v(0)', min: -4, max: 4, step: 0.5, value: 0, unit: 'V' },
    { id: 'k', label: 'current ramp k', min: 0, max: 1, step: 0.05, value: 0, unit: 'mA/ms' },
  ],
  compute: (c) => ({ end: capVolts(c.v0, c.k, 4), i: c.k * 4 }),
  draw: (c, v) => capScene(c, v.end !== undefined ? v : { v0: -2, end: 4 }),
  readouts: [
    { label: 'v at 4 ms', unit: 'V', get: (s) => s.end },
    { label: 'i at 4 ms', unit: 'A', get: (s) => s.i / 1000 },
  ],
};
export const CAP_TASKS = [{ v0: -4, end: 2 }, { v0: 0, end: 6.8 }, { v0: 2.5, end: 4.5 }, { v0: -1, end: 7 }];

function startsScene() {
  const shapes = [{ type: 'line', from: [0, 0], to: [4, 0], tone: 'muted', width: 1 }];
  for (const v0 of [-2, 0, 2]) {
    shapes.push(plot((t) => capVolts(v0, 0.5, t), 0, 4, { tone: v0 === 0 ? 'accent' : 'muted', width: 2 }));
    shapes.push({ type: 'circle', at: [0, v0], r: 5, tone: v0 === 0 ? 'accent' : 'muted' });
  }
  return { x: [0, 4], y: [-3, 7], axes: { x: 't (ms)', y: 'v (V)' }, shapes };
}

const STEADY = [0.5, 2, 5].flatMap((I) => [10, 47, 100].flatMap((C) => [10, 20].flatMap((T) => [-3, 1.5].map((v0) => ({ I, C, T, v0 })))));
const RAMPS = [0.2, 0.5].flatMap((k) => [2, 3, 5].flatMap((T) => [1, 2.2, 4.7].flatMap((C) => [0, -1.5].map((v0) => ({ k, T, C, v0 })))));
const BACK = [1, 3].flatMap((I) => [22, 47].flatMap((C) => [5, 15].flatMap((T) => [2.5, 9].map((vT) => ({ I, C, T, vT })))));

const capacitor = {
  id: 'calc1-u4-l2',
  title: 'A capacitor\'s voltage',
  sources: [
    { title: LIEC1, where: 'Ch. 13 Capacitors, "Capacitors and calculus" (i = C dv/dt)', url: LIEC13 },
    { title: BOOK, where: '§5.1 Constructing accurate graphs of antiderivatives (f and the value F(a) determine F)', url: sec('sec-5-1-antid-graphs') },
  ],
  steps: [
    {
      type: 'explain',
      text: `A capacitor's current is set by how fast its voltage changes: <b>i = C${NB}dv/dt</b>. So dv/dt = i/C, and the voltage is an antiderivative of i/C. Which one? The current only says how the voltage <i>changes</i>; the starting voltage pins down the constant: <b>v(t) = v(0) + (1/C)∫₀ᵗ i${NB}dτ</b>. Below, the same current charges three capacitors that start at −2, 0 and 2${NB}V: the same curve, three heights.`,
      figure: { kind: 'scene', draw: startsScene },
    },
    {
      type: 'sim',
      text: `A 1${NB}µF capacitor gets a current that rises steadily, i = k·t (mA, with t in ms), so v = v(0) + k·t²/2. Make it <b>start at −2${NB}V and end at 4${NB}V</b> after 4${NB}ms.`,
      sim: capSim,
      goal: {
        check: (s, c) => near(c.v0, -2) && near(s.end, 4, 1e-9),
        done: 'The integral of i/C over 4 ms is k·4²/2 = 8k volts, and you needed a 6 V rise: k = 0.75 mA/ms. The starting voltage was a separate choice: the current can\'t tell you where the capacitor began.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, STEADY),
      text: (v) => `A ${v.C}${NB}µF capacitor starts at ${minus(v.v0)}${NB}V. A steady ${v.I}${NB}mA flows into it for ${v.T}${NB}ms. What is its voltage then?`,
      answer: (v) => v.v0 + (v.I * v.T) / v.C,
      unit: 'V',
      hint: 'With i constant, (1/C)∫i dt is just I·T/C. Milliamps times milliseconds over microfarads comes out in volts.',
      solution: (v) => [
        `the change: I·T/C = ${v.I} mA × ${v.T} ms / ${v.C} µF = ${num((v.I * v.T) / v.C, 'V')}`,
        `v = ${minus(v.v0)} V + ${num((v.I * v.T) / v.C, 'V')} = <b>${num(v.v0 + (v.I * v.T) / v.C, 'V')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RAMPS),
      text: (v) => `The current into a ${v.C}${NB}µF capacitor rises steadily from zero: i = ${v.k}t${NB}mA, with t in ms. The capacitor starts at ${minus(v.v0)}${NB}V. What is its voltage at t = ${v.T}${NB}ms?`,
      answer: (v) => v.v0 + (v.k * v.T * v.T) / (2 * v.C),
      unit: 'V',
      hint: 'The antiderivative of k·t is k·t²/2. Divide by C and add the starting voltage.',
      solution: (v) => [
        'v(T) = v(0) + (1/C)∫₀ᵀ k·t dt = v(0) + k·T²/(2C)',
        `= ${minus(v.v0)} + ${v.k} × ${v.T}² / (2 × ${v.C}) = <b>${num(v.v0 + (v.k * v.T * v.T) / (2 * v.C), 'V')}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'Two identical capacitors get the same current for the same time. One starts at 0 V, the other at 3 V. Afterwards, how do they compare?',
      options: ['The second is still 3 V higher', 'They read the same', 'The second is 3 V lower', 'The gap between them has doubled'],
      answer: 0,
      hint: 'What does the integral of i/C give you: a voltage, or a change in voltage?',
      why: 'The same current for the same time gives both the same change, (1/C)∫i dt. Only the starting values differ, so the 3 V gap stays: the two voltage curves are the same antiderivative plus different constants.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, BACK),
      text: (v) => `A ${v.C}${NB}µF capacitor reads ${v.vT}${NB}V after a steady ${v.I}${NB}mA has flowed into it for ${v.T}${NB}ms. What did it read at the start?`,
      answer: (v) => v.vT - (v.I * v.T) / v.C,
      unit: 'V',
      hint: 'v(T) = v(0) + I·T/C. Solve for v(0).',
      solution: (v) => [
        `the change: ${v.I} mA × ${v.T} ms / ${v.C} µF = ${num((v.I * v.T) / v.C, 'V')}`,
        `v(0) = ${v.vT} V − ${num((v.I * v.T) / v.C, 'V')} = <b>${num(v.vT - (v.I * v.T) / v.C, 'V')}</b>`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, CAP_TASKS),
      text: (v) => `Make the capacitor start at <b>${minus(v.v0)}${NB}V</b> and end at <b>${v.end}${NB}V</b> after 4${NB}ms, then press Check.`,
      sim: capSim,
      goal: { check: (s, c, v) => near(c.v0, v.v0) && near(s.end, v.end, 1e-9) },
      hint: 'Set v(0) first. Then the rise over 4 ms is 8k volts.',
      solution: (v) => [`v(0) = <b>${minus(v.v0)} V</b>`, `8k = ${v.end} − ${paren(minus(v.v0))} = ${num(v.end - v.v0)}, so k = <b>${num((v.end - v.v0) / 8)} mA/ms</b>`],
    },
  ],
};

// ---- Lesson 3: energy from power ----
// C = 100 µF charged by a steady I (mA) for T (ms): p = I²t/C in mW, energy in µJ.
const CAP = 100;
function powerScene(c, targetE) {
  const top = (c.I * c.I * c.T) / CAP;
  const shapes = [];
  if (c.T > 0 && c.I > 0) shapes.push({ type: 'area', points: [[0, 0], [c.T, top], [c.T, 0]], tone: 'accent' });
  shapes.push(
    { type: 'polyline', points: [[0, 0], [c.T, top], [c.T, 0], [40, 0]], tone: 'accent', width: 3 },
    { type: 'text', at: [39, 158], text: `shaded: ${num(chargeEnergy(c.I, c.T, CAP).E)}${NB}µJ`, anchor: 'end', tone: 'accent' },
    { type: 'text', at: [39, 140], text: `target: ${targetE}${NB}µJ`, anchor: 'end', tone: 'amber' },
  );
  return { x: [0, 40], y: [0, 170], axes: { x: 't (ms)', y: 'p (mW)' }, shapes };
}

const powerSim = {
  kind: 'scene',
  controls: [
    { id: 'I', label: 'current I', min: 0, max: 20, step: 1, value: 5, unit: 'mA' },
    { id: 'T', label: 'charging time T', min: 0, max: 40, step: 2, value: 10, unit: 'ms' },
  ],
  compute: (c) => chargeEnergy(c.I, c.T, CAP),
  draw: (c, v) => powerScene(c, v.E !== undefined ? v.E : 450),
  readouts: [
    { label: 'voltage reached', unit: 'V', get: (s) => s.V },
    { label: 'energy stored', unit: 'µJ', get: (s) => s.E },
  ],
};
export const ENERGY_TASKS = [50, 200, 800, 1800];
// A slider setting that stores E µJ exactly (I·T = √(2CE) µC), for a worked answer.
export function energySetting(E) {
  const Q = Math.sqrt(2 * CAP * E);
  for (let I = 20; I >= 1; I--) {
    const T = Q / I;
    if (T <= 40 && near(T / 2, Math.round(T / 2))) return { I, T };
  }
  return null;
}

function rampScene() {
  return {
    x: [0, 10], y: [0, 1.25], axes: { x: 't', y: 'p' },
    shapes: [
      { type: 'area', points: [[0, 0], [8, 1], [8, 0]], tone: 'right' },
      { type: 'line', from: [0, 0], to: [8, 1], tone: 'right', width: 3 },
      { type: 'text', at: [5.2, 0.2], text: 'E = ½PT', tone: 'ink' },
      { type: 'text', at: [8.1, 1.05], text: 'P' },
      { type: 'text', at: [8, 0.08], text: 'T', anchor: 'middle' },
    ],
  };
}

const RAMP_P = [40, 60, 150].flatMap((P) => [2, 5, 8].map((T) => ({ P, T })));
const SQUARE_P = [3, 12].flatMap((k) => [2, 4, 5].map((T) => ({ k, T })));
const STORE = [47, 220, 1000].flatMap((C) => [5, 12, 24].map((V) => ({ C, V })));

const energy = {
  id: 'calc1-u4-l3',
  title: 'Energy from power',
  sources: [
    { title: BOOK, where: '§4.1 Determining distance traveled from velocity (the area under a rate is the total change)', url: sec('sec-4-1-velocity-distance') },
    { title: BOOK, where: '§4.4 The Fundamental Theorem of Calculus (∫ₐᵇ f = F(b) − F(a))', url: sec('sec-4-4-FTC') },
    { title: ELL, where: '§5.25 Electrostatic Energy (W = ½CV²)', url: ELL_525 },
  ],
  steps: [
    {
      type: 'explain',
      text: `Power is the rate energy arrives: <b>p = dE/dt</b>. So energy is the integral of power, <b>E = ∫p${NB}dt</b>: the area under the power curve, just as distance is the area under a speed curve. With constant power that area is a rectangle, P·T. When the power changes, take the antiderivative. A power that ramps steadily from 0 to P over T gives a triangle: E = ½PT.`,
      figure: { kind: 'scene', draw: rampScene },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RAMP_P),
      text: (v) => `A soft-start circuit lets a heater's power rise steadily from 0 to ${v.P}${NB}W over ${v.T}${NB}s. How much energy does the heater take in during that time?`,
      answer: (v) => (v.P * v.T) / 2,
      unit: 'J',
      hint: 'p(t) = (P/T)·t. Its antiderivative is (P/T)·t²/2; or just find the triangle\'s area.',
      solution: (v) => [`E = ∫₀ᵀ (P/T)t dt = ½PT`, `= ½ × ${v.P} W × ${v.T} s = <b>${num((v.P * v.T) / 2, 'J')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SQUARE_P),
      text: (v) => `A load's power grows as p = ${v.k}t²${NB}W (t in seconds). How much energy does it use from t = 0 to t = ${v.T}${NB}s?`,
      answer: (v) => (v.k * v.T ** 3) / 3,
      unit: 'J',
      hint: 'Antiderivative of t² is t³/3.',
      solution: (v) => [`E = ∫₀ᵀ ${v.k}t² dt = ${v.k}T³/3`, `= ${v.k} × ${v.T}³ / 3 = <b>${num((v.k * v.T ** 3) / 3, 'J')}</b>`],
    },
    {
      type: 'explain',
      text: `Charge a capacitor C with a steady current I. Its voltage climbs as v = It/C, so the power going in, <b>p = v·i = I²t/C</b>, is a ramp. The energy delivered by time T is the triangle under it: ½·T·(I²T/C) = (IT)²/(2C). Since the voltage reached is V = IT/C, that is <b>½CV²</b>: the energy a charged capacitor stores, which textbooks get by adding up V${NB}dq instead.`,
    },
    {
      type: 'sim',
      text: `A 100${NB}µF capacitor is charged by a steady current for a time T. The shaded triangle is the energy that went in. Store <b>exactly 450${NB}µJ</b>.`,
      sim: powerSim,
      goal: {
        check: (s) => near(s.E, 450),
        done: '450 µJ needs (IT)²/(2C) = 450, so IT = 300 µC: 10 mA for 30 ms or 15 mA for 20 ms. Either way the capacitor reaches V = 3 V, and ½ × 100 µF × 3² = 450 µJ.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, STORE),
      text: (v) => `How much energy is stored in a ${v.C}${NB}µF capacitor charged to ${v.V}${NB}V? Give it in mJ.`,
      answer: (v) => (0.5 * v.C * v.V * v.V) / 1000,
      unit: 'mJ',
      hint: '½CV² with C in µF gives µJ; divide by 1000 for mJ.',
      solution: (v) => [`½CV² = ½ × ${v.C} µF × ${v.V}² = ${num(0.5 * v.C * v.V * v.V)} µJ`, `= <b>${num((0.5 * v.C * v.V * v.V) / 1000, 'mJ')}</b>`],
    },
    {
      type: 'choice',
      text: 'You charge the same capacitor to twice the voltage. Its stored energy becomes…',
      options: ['4 times as much', '2 times as much', 'the same', '½ as much'],
      answer: 0,
      hint: 'Look at the V in ½CV².',
      why: 'Energy goes as V²: 2² = 4. In the power picture, reaching twice the voltage with the same current takes twice as long, and the power ramp climbs twice as high, so the triangle is 2 × 2 = 4 times bigger.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ E: pick(rng, ENERGY_TASKS) }),
      text: (v) => `Store exactly <b>${v.E}${NB}µJ</b> in the 100${NB}µF capacitor, then press Check.`,
      sim: powerSim,
      goal: { check: (s, c, v) => near(s.E, v.E) },
      hint: 'E = (IT)²/(2C), so IT = √(2CE) in µC (with C = 100 µF).',
      solution: (v) => {
        const s = energySetting(v.E);
        return [`IT = √(2 × 100 × ${v.E}) = ${num(Math.sqrt(200 * v.E))} µC`, `for example <b>I = ${s.I} mA for T = ${s.T} ms</b>`];
      },
    },
  ],
};

export default {
  id: 'calc1-u4',
  title: 'Integrals',
  lessons: [antiderivatives, capacitor, energy],
};
