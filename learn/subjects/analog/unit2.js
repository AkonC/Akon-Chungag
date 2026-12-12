// Analog Electronics, Unit 2: diode models; biased clippers; clampers.
import { formatSI as fmt, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { ledLoop } from '../../js/layouts.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const FIORE = 'Fiore, Semiconductor Devices: Theory and Application';
const FIORE_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/';
const FIORE_24 = `${FIORE_URL}02%3A_PN_Junctions_and_Diodes/2.4%3A_Diode_Circuit_Models`;
const FIORE_33 = `${FIORE_URL}03%3A_Diode_Applications/3.3%3A_Clippers`;
const FIORE_34 = `${FIORE_URL}03%3A_Diode_Applications/3.4%3A_Clampers`;

const KNEE = 0.7; // a silicon diode's forward voltage (the second approximation)

// ---- Lesson 1: diode models ----
const diodeCircuit = (V, R) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: V },
    { id: 'R1', type: 'R', n1: 'a', n2: 'b', value: R },
    { id: 'D1', type: 'D', n1: 'b', n2: 'gnd', vf: KNEE },
  ],
});
// The LED loop with a silicon diode in the LED's place.
const diodeLayout = () => {
  const L = ledLoop({ withSwitch: false });
  return { ...L, parts: L.parts.map((p) => (p.el === 'D1' ? { ...p, draw: 'diode', text: 'silicon' } : p)) };
};
const currentReadout = { label: 'Current (0.7 V model)', unit: 'A', get: (s) => s.i.D1 };
const modelSim = {
  layout: diodeLayout(),
  controls: [{ id: 'V', label: 'Supply', min: 1, max: 20, step: 0.5, value: 1, unit: 'V' }],
  build: (c) => diodeCircuit(c.V, 1000),
  readouts: [
    currentReadout,
    { label: 'Ideal-model current', unit: 'A', get: (s, c) => c.V / 1000 },
    { label: 'Ideal model’s error', unit: '%', get: (s, c) => (100 * KNEE) / (c.V - KNEE) },
  ],
};
const TASK_V = 9;
const resistorSim = {
  layout: diodeLayout(),
  controls: [{ id: 'R', label: 'Resistor', min: 500, max: 10000, step: 250, value: 10000, unit: 'Ω' }],
  build: (c) => diodeCircuit(TASK_V, c.R),
  readouts: [currentReadout],
};

const models = {
  id: 'analog-u2-l1',
  title: 'Diode models',
  sources: [{ title: FIORE, where: '§2.4 Diode Circuit Models', url: FIORE_24 }],
  steps: [
    {
      type: 'explain',
      text: 'To work out a diode circuit by hand, swap the diode for a simple model. The <b>first approximation</b> (ideal) is a switch: closed when forward-biased, open when reversed. The <b>second</b> adds the 0.7 V a silicon diode keeps across itself. The <b>third</b> also adds a small <b>bulk resistance</b>. The second is usually enough.',
      figure: { layout: diodeLayout(), build: () => diodeCircuit(5, 1000) },
    },
    {
      type: 'sim',
      text: 'This loop uses the second approximation; the ideal model would ignore the 0.7 V. Raise the supply until the ideal model is within <b>10 %</b>.',
      sim: modelSim,
      goal: { check: (s, c) => (100 * KNEE) / (c.V - KNEE) <= 10, done: 'With a supply much bigger than 0.7 V, forgetting the diode’s drop hardly matters. With a small supply, it matters a lot.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ E: pick(rng, [5, 9, 15]), R: pick(rng, [1000, 2200, 4700]) }),
      text: (v) => `A ${fmt(v.E, 'V')} source drives a silicon diode through ${fmt(v.R, 'Ω')}, forward-biased. Using the second approximation, what current flows?`,
      answer: (v) => (v.E - KNEE) / v.R,
      unit: 'A',
      hint: 'The resistor gets the source minus 0.7 V.',
      solution: (v) => [`I = (${fmt(v.E, 'V')} − 0.7 V) / ${fmt(v.R, 'Ω')} = <b>${fmt((v.E - KNEE) / v.R, 'A')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ E: pick(rng, [3, 5]), R: pick(rng, [100, 220]), rb: pick(rng, [5, 10]) }),
      text: (v) => `A ${fmt(v.E, 'V')} source, a ${fmt(v.R, 'Ω')} resistor and a silicon diode with ${fmt(v.rb, 'Ω')} of bulk resistance are in series, forward-biased. Using the <b>third</b> approximation, what current flows?`,
      answer: (v) => (v.E - KNEE) / (v.R + v.rb),
      unit: 'A',
      hint: 'The bulk resistance adds to the series resistance.',
      solution: (v) => [`I = (${fmt(v.E, 'V')} − 0.7 V) / (${fmt(v.R, 'Ω')} + ${fmt(v.rb, 'Ω')}) = <b>${fmt((v.E - KNEE) / (v.R + v.rb), 'A')}</b>`],
    },
    {
      type: 'choice',
      text: 'When is the <b>ideal</b> model good enough?',
      options: ['When the supply is much bigger than 0.7 V', 'When the supply is about 1 V', 'When the resistor is very small', 'Never'],
      answer: 0,
      hint: 'Compare the 0.7 V it ignores with the rest of the voltage.',
      why: 'The ideal model ignores 0.7 V. Out of a 20 V supply that is a small error; out of a 1.5 V supply it is huge.',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const R = pick(rng, [1000, 2000, 4000]);
        return { R, target: (TASK_V - KNEE) / R };
      },
      text: (v) => `The supply is now ${TASK_V} V. Choose the resistor so <b>${fmt(v.target, 'A')}</b> flows, then press Check.`,
      sim: resistorSim,
      goal: { check: (s, c, v) => near(s.i.D1, v.target) },
      hint: 'The resistor has 9 V − 0.7 V = 8.3 V across it.',
      solution: (v) => [`R = 8.3 V / ${fmt(v.target, 'A')} = <b>${fmt(v.R, 'Ω')}</b>`],
    },
  ],
};

// ---- Lessons 2 and 3: waveforms ----
// Ideal-switch-plus-0.7 V pictures: the slight rounding near the clip level is ignored.
export const clipOut = (vin, bias) => Math.min(vin, bias + KNEE);
export const clampOut = (vin, vp, bias, on) => (on ? vin + vp + bias - KNEE : vin);
const PERIODS = 3;
const sine = (A, f = (x) => x) => {
  const pts = [];
  for (let k = 0; k <= 240; k += 1) {
    const t = (PERIODS * k) / 240;
    pts.push([t, f(A * Math.sin(2 * Math.PI * t))]);
  }
  return pts;
};
const level = (y, text, tone = 'amber') => [
  { type: 'line', from: [0, y], to: [PERIODS, y], tone, width: 1.5, dash: true },
  { type: 'text', at: [PERIODS - 0.05, y], text, anchor: 'end', dy: -6, tone },
];
const waves = (A, out, y, extra = []) => ({
  x: [0, PERIODS],
  y,
  aspect: 1.5,
  axes: { x: 'periods', y: 'V' },
  shapes: [
    { type: 'polyline', points: sine(A), tone: 'muted', width: 2, dash: true },
    { type: 'polyline', points: sine(A, out), tone: 'accent' },
    ...extra,
  ],
});

// Clippers: a biased diode limits the top at V_bias + 0.7; a second, reversed one limits the bottom.
const clipScene = (A, top, bottom = null) => {
  const out = (x) => Math.max(clipOut(x, top), bottom === null ? -Infinity : -(bottom + KNEE));
  const extra = level(top + KNEE, `clip ${fmt(top + KNEE, 'V')}`);
  if (bottom !== null) extra.push(...level(-(bottom + KNEE), `clip −${fmt(bottom + KNEE, 'V')}`));
  return waves(A, out, [-11, 11], extra);
};
const peakReadout = { label: 'Output’s highest point', unit: 'V', get: (s) => s.peak };
const clipSim = (A) => ({
  kind: 'scene',
  controls: [{ id: 'bias', label: 'Bias voltage', min: 0, max: 9.5, step: 0.5, value: 9.5, unit: 'V' }],
  compute: (c) => ({ peak: clipOut(A, c.bias) }),
  draw: (c) => clipScene(A, c.bias),
  readouts: [peakReadout],
});

const clippers = {
  id: 'analog-u2-l2',
  title: 'Clippers',
  sources: [{ title: FIORE, where: '§3.3 Clippers', url: FIORE_33 }],
  steps: [
    {
      type: 'explain',
      text: 'A <b>clipper</b> cuts off the part of a signal past a set level. Put a diode, with a DC <b>bias</b> source in series, across the output (fed through a resistor). While the input stays below V<sub>bias</sub> + 0.7 V the diode is off and the signal passes. Above that, the diode turns on and the output can’t rise any further. Here a 10 V sine (dashed) is clipped at 5 V. (The picture ignores the slight rounding near the clip level.)',
      figure: { kind: 'scene', draw: () => clipScene(10, 4.3) },
    },
    {
      type: 'sim',
      text: 'An 8 V peak sine comes in. Lower the bias until the output’s top is flattened at <b>3.7 V</b>.',
      sim: clipSim(8),
      goal: { check: (s) => near(s.peak, 3.7), done: 'A 3 V bias clips at 3 V + 0.7 V = 3.7 V.' },
    },
    {
      type: 'choice',
      text: 'With a 3 V bias, why is the output clipped at 3.7 V and not at 3 V?',
      options: ['The diode needs 0.7 V across it before it turns on', 'The resistor drops 0.7 V', 'The bias source is really 3.7 V', 'The input is too big'],
      answer: 0,
      hint: 'The diode sits in series with the bias source.',
      why: 'The output has to reach the bias plus the diode’s 0.7 V before the diode conducts.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ b: pick(rng, [2, 4.3, 9.3]) }),
      text: (v) => `A positive clipper uses a silicon diode and a ${fmt(v.b, 'V')} bias. At what voltage does it clip?`,
      answer: (v) => v.b + KNEE,
      unit: 'V',
      hint: 'Add the diode’s drop to the bias.',
      solution: (v) => [`${fmt(v.b, 'V')} + 0.7 V = <b>${fmt(v.b + KNEE, 'V')}</b>`],
    },
    {
      type: 'explain',
      text: 'Flip the diode and the bias and you get a <b>negative clipper</b>: it limits the bottom at −(V<sub>bias</sub> + 0.7 V). Use one of each and you have a <b>dual clipper</b>, which limits both sides. Here the top is held at 3.7 V and the bottom at −2.7 V.',
      figure: { kind: 'scene', draw: () => clipScene(10, 3, 2) },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [3, 5]), b: pick(rng, [2, 4]) }),
      text: (v) => `A dual clipper uses silicon diodes with a ${fmt(v.a, 'V')} bias on the positive side and ${fmt(v.b, 'V')} on the negative side. A 12 V peak sine goes in. What is the output’s <b>peak-to-peak</b> voltage?`,
      answer: (v) => v.a + KNEE + v.b + KNEE,
      unit: 'V',
      hint: 'Find each clip level, then the distance from the bottom one to the top one.',
      solution: (v) => [`Top: ${fmt(v.a, 'V')} + 0.7 V = ${fmt(v.a + KNEE, 'V')}; bottom: −(${fmt(v.b, 'V')} + 0.7 V) = −${fmt(v.b + KNEE, 'V')}`, `Peak-to-peak = <b>${fmt(v.a + v.b + 2 * KNEE, 'V')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const b = pick(rng, [1.5, 4, 4.5]);
        return { b, target: b + KNEE };
      },
      text: (v) => `A 6 V peak sine comes in. Set the bias so the output’s top is at <b>${fmt(v.target, 'V')}</b>, then press Check.`,
      sim: clipSim(6),
      goal: { check: (s, c, v) => near(s.peak, v.target) },
      hint: 'The bias is the clip level minus 0.7 V.',
      solution: (v) => [`V<sub>bias</sub> = ${fmt(v.target, 'V')} − 0.7 V = <b>${fmt(v.b, 'V')}</b>`],
    },
  ],
};

// Clampers: the capacitor charges to the negative peak and then shifts the whole wave up.
const clampScene = (A, bias, on) => {
  const extra = [{ type: 'line', from: [0, 0], to: [PERIODS, 0], tone: 'muted', width: 1.5, dash: true }];
  if (on) {
    // the level's label sits top right, clear of the waves and the axis label
    extra.push({ type: 'line', from: [0, bias - KNEE], to: [PERIODS, bias - KNEE], tone: 'amber', width: 1.5, dash: true });
    extra.push({ type: 'text', at: [PERIODS - 0.05, 21], text: `lowest point ${fmt(bias - KNEE, 'V')}`, anchor: 'end', tone: 'amber' });
  }
  return waves(A, (x) => clampOut(x, A, bias, on), [-11, 23], extra);
};
const clampHigh = (A, bias, on) => clampOut(A, A, bias, on);
const clampLow = (A, bias, on) => clampOut(-A, A, bias, on);
const clampSim = {
  kind: 'scene',
  controls: [
    { id: 'A', label: 'Input peak', min: 1, max: 10, step: 1, value: 2, unit: 'V' },
    { type: 'toggle', id: 'on', label: 'Clamper connected', value: false },
  ],
  compute: (c) => ({ high: clampHigh(c.A, 0, c.on), low: clampLow(c.A, 0, c.on) }),
  draw: (c) => clampScene(c.A, 0, c.on),
  readouts: [
    { label: 'Output’s highest point', unit: 'V', get: (s) => s.high },
    { label: 'Output’s lowest point', unit: 'V', get: (s) => s.low },
  ],
};
const TASK_VP = 5;
const biasedSim = {
  kind: 'scene',
  controls: [{ id: 'bias', label: 'Bias voltage', min: 0, max: 8, step: 0.5, value: 0, unit: 'V' }],
  compute: (c) => ({ high: clampHigh(TASK_VP, c.bias, true), low: clampLow(TASK_VP, c.bias, true) }),
  draw: (c) => clampScene(TASK_VP, c.bias, true),
  readouts: [
    { label: 'Output’s lowest point', unit: 'V', get: (s) => s.low },
    { label: 'Output’s highest point', unit: 'V', get: (s) => s.high },
  ],
};

const clampers = {
  id: 'analog-u2-l3',
  title: 'Clampers',
  sources: [{ title: FIORE, where: '§3.4 Clampers', url: FIORE_34 }],
  steps: [
    {
      type: 'explain',
      text: 'A <b>clamper</b> shifts a whole signal up or down without changing its shape. In a <b>positive clamper</b>, a series capacitor charges through a diode to the input’s negative peak, then holds that voltage like a battery and lifts the wave. The bottom ends up near <b>−0.7 V</b> (the diode’s drop). For the capacitor to hold steady, its RC time constant must be much longer than the input’s period.',
      figure: { kind: 'scene', draw: () => clampScene(6, 0, true) },
    },
    {
      type: 'sim',
      text: 'Connect the clamper and set the input so the output’s highest point reaches at least <b>15 V</b>.',
      sim: clampSim,
      goal: { check: (s) => s.high >= 15, done: 'An 8 V peak sine swings 16 V from bottom to top. Clamped with its bottom at −0.7 V, it reaches 15.3 V.' },
    },
    {
      type: 'choice',
      text: 'In a positive clamper with a silicon diode, where does the output’s <b>lowest</b> point sit?',
      options: ['About −0.7 V', 'Exactly 0 V', 'At minus the input’s peak', 'At the input’s peak'],
      answer: 0,
      hint: 'Look at the lowest-point readout with the clamper connected.',
      why: 'The capacitor charges until only the diode’s drop is left, so the bottom sits about 0.7 V below zero.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vp: pick(rng, [3, 5, 12]) }),
      text: (v) => `A ${fmt(v.vp, 'V')} peak sine goes into a positive clamper with a silicon diode. What is the output’s highest point?`,
      answer: (v) => 2 * v.vp - KNEE,
      unit: 'V',
      hint: 'The bottom sits at −0.7 V, and the wave is 2V<sub>p</sub> tall.',
      solution: (v) => [`−0.7 V + 2 × ${fmt(v.vp, 'V')} = <b>${fmt(2 * v.vp - KNEE, 'V')}</b>`],
    },
    {
      type: 'explain',
      text: 'Add a DC source in series with the diode and you get a <b>biased clamper</b>: the bottom now sits at V<sub>bias</sub> − 0.7 V instead of −0.7 V. Turn the diode around and you get a <b>negative clamper</b>, which shifts the wave down so its top sits near +0.7 V.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vp: pick(rng, [4, 6, 9]), b: pick(rng, [2.7, 4.7]) }),
      text: (v) => `A ${fmt(v.vp, 'V')} peak sine goes into a positive clamper biased at ${fmt(v.b, 'V')}. What is the output’s highest point?`,
      answer: (v) => 2 * v.vp + v.b - KNEE,
      unit: 'V',
      hint: 'Find the bottom first, then add the wave’s full height.',
      solution: (v) => [`Bottom: ${fmt(v.b, 'V')} − 0.7 V = ${fmt(v.b - KNEE, 'V')}`, `Top: ${fmt(v.b - KNEE, 'V')} + 2 × ${fmt(v.vp, 'V')} = <b>${fmt(2 * v.vp + v.b - KNEE, 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'What must be true of the clamper’s RC time constant?',
      options: ['It must be much longer than the input’s period', 'It must equal the period', 'It must be much shorter than the period', 'It doesn’t matter'],
      answer: 0,
      hint: 'The capacitor has to hold its charge through each cycle.',
      why: 'If RC is short, the capacitor discharges during each cycle and the shift sags. Much longer than the period, it holds nearly steady.',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const b = pick(rng, [2, 4.5, 7]);
        return { b, target: b - KNEE };
      },
      text: (v) => `A 5 V peak sine goes into a biased positive clamper. Set the bias so the output’s lowest point is <b>${fmt(v.target, 'V')}</b>, then press Check.`,
      sim: biasedSim,
      goal: { check: (s, c, v) => near(s.low, v.target) },
      hint: 'The lowest point is the bias minus 0.7 V.',
      solution: (v) => [`V<sub>bias</sub> = ${fmt(v.target, 'V')} + 0.7 V = <b>${fmt(v.b, 'V')}</b>`],
    },
  ],
};

export default { id: 'analog-u2', title: 'Diode circuits', lessons: [models, clippers, clampers] };
