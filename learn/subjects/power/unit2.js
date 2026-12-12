// Power Electronics, Unit 2: the boost converter; power in equals power out; the inverting
// buck-boost converter.
import { formatSI as fmt, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const MODEL = 'Kuphaldt, Modular Electronics Learning Project: DC-DC Converters';
const MODEL_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_dc2dc.pdf';

const VIN = 12;
const r3 = (x) => Math.round(x * 1000) / 1000;

// Ideal, lightly loaded converters.
export const boostOut = (vin, d) => vin / (1 - d);
// 0 − x rather than −x, so D = 0 gives +0 and the readout never shows "−0 V".
export const invertOut = (vin, d) => (0 - d * vin) / (1 - d);

// Three periods of the switch signal above two bars, V_in and V_out (the inverting
// converter's bar points down). lo and hi are the lesson's fixed voltage range.
function convScene(d, vin, vout, { lo, hi, iin = null, iout = null }) {
  const Y0 = 0.9, Y1 = 6.6; // where the bars live
  const y = (v) => Y0 + ((v - lo) / (hi - lo)) * (Y1 - Y0);
  const zero = y(0);
  const pts = [];
  for (let k = 0; k < 3; k += 1) {
    const x0 = 0.5 + 3 * k;
    if (d > 0) pts.push([x0, 7.9], [x0, 8.9], [x0 + 3 * d, 8.9], [x0 + 3 * d, 7.9]);
    else pts.push([x0, 7.9]);
    pts.push([x0 + 3, 7.9]);
  }
  const shapes = [
    { type: 'text', at: [0.5, 9.3], text: `switch: on for D = ${r3(d)} of each period`, tone: 'muted' },
    { type: 'polyline', points: pts, tone: 'amber' },
    { type: 'line', from: [1, zero], to: [9, zero], tone: 'muted', width: 1.5 },
  ];
  const bar = (x, v, tone, name, amps) => {
    if (Math.abs(v) > 1e-9) shapes.push({ type: 'rect', from: [x - 1, zero], to: [x + 1, y(v)], tone });
    const up = v >= 0;
    shapes.push({ type: 'text', at: [x, y(v)], text: fmt(v, 'V'), anchor: 'middle', dy: up ? -6 : 16, tone });
    const words = amps === null ? name : `${name}  ${fmt(amps, 'A')}`;
    shapes.push({ type: 'text', at: [x, zero], text: words, anchor: 'middle', dy: up ? 16 : -6, tone: 'muted' });
  };
  bar(3, vin, 'muted', 'V in', iin);
  bar(7, vout, 'accent', 'V out', iout);
  return { x: [0, 10], y: [0, 9.8], aspect: 1.25, axes: null, grid: false, shapes };
}
const dSlider = [{ id: 'd', label: 'Duty cycle D', min: 0, max: 0.8, step: 0.05, value: 0, unit: '' }];

// ---- Lesson 1: the boost converter ----
const BOOST_RANGE = { lo: 0, hi: boostOut(VIN, 0.8) };
const boostScene = (d) => convScene(d, VIN, boostOut(VIN, d), BOOST_RANGE);
const voutReadout = { label: 'Vout', unit: 'V', get: (s) => s.vout };
const boostSim = {
  kind: 'scene',
  controls: dSlider,
  compute: (c) => ({ vout: boostOut(VIN, c.d) }),
  draw: (c) => boostScene(c.d),
  readouts: [voutReadout],
};
const D_PAIRS = [[5, 12], [9, 15], [12, 20], [6, 24]];

const boost = {
  id: 'power-u2-l1',
  title: 'The boost converter',
  sources: [{ title: MODEL, where: '§3.6 Boost converter', url: MODEL_URL }],
  steps: [
    {
      type: 'explain',
      text: 'A <b>boost converter</b> raises a DC voltage, much as a step-up transformer does for AC. While the switch is on, the input stores energy in an inductor. When it turns off, the inductor gives that energy up at a higher voltage, through a diode into the output capacitor (the diode also stops the capacitor emptying back through the switch). With a light load, <b>V<sub>out</sub> = V<sub>in</sub> / (1 − D)</b>.',
      figure: { kind: 'scene', draw: () => boostScene(0.5) },
    },
    {
      type: 'sim',
      text: 'This boost runs from 12 V. Raise the duty cycle until V<sub>out</sub> reaches <b>48 V</b>.',
      sim: boostSim,
      goal: { check: (s) => near(s.vout, 48), done: 'At D = 0.75, 1 − D is a quarter, so the output is four times the input.' },
    },
    {
      type: 'choice',
      text: 'What does an ideal boost converter put out at D = 0?',
      options: ['V<sub>in</sub>: the input passes through the inductor and diode', '0 V', 'Twice V<sub>in</sub>', 'An endless voltage'],
      answer: 0,
      hint: 'Put D = 0 into V<sub>in</sub> / (1 − D), or try it in the sim.',
      why: 'With the switch never on, the input simply passes through the inductor and diode, so V<sub>out</sub> = V<sub>in</sub> (ignoring the diode’s drop).',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vin: pick(rng, [5, 12, 24]), d: pick(rng, [0.2, 0.5, 0.6]) }),
      text: (v) => `An ideal boost converter runs from ${v.vin} V at D = ${v.d}. What is V<sub>out</sub>?`,
      answer: (v) => boostOut(v.vin, v.d),
      unit: 'V',
      hint: 'V<sub>out</sub> = V<sub>in</sub> / (1 − D).',
      solution: (v) => [`V<sub>out</sub> = ${v.vin} V / (1 − ${v.d}) = <b>${fmt(boostOut(v.vin, v.d), 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ p: pick(rng, D_PAIRS) }),
      text: (v) => `What duty cycle makes an ideal boost converter turn ${v.p[0]} V into ${v.p[1]} V? Give D as a fraction between 0 and 1.`,
      answer: (v) => 1 - v.p[0] / v.p[1],
      unit: '',
      hint: 'Rearrange: 1 − D = V<sub>in</sub> / V<sub>out</sub>.',
      solution: (v) => [`1 − D = ${v.p[0]} / ${v.p[1]}`, `D = <b>${r3(1 - v.p[0] / v.p[1])}</b>`],
    },
    {
      type: 'choice',
      text: 'A real boost converter drives a heavy load. Compared with V<sub>in</sub> / (1 − D), its output is:',
      options: ['Lower: a real load makes it sag', 'Higher', 'Exactly the same', 'Negative'],
      answer: 0,
      hint: 'The formula assumes almost no load power.',
      why: 'The formula is for a very light load. A load that takes real power pulls the output down below it.',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const d = pick(rng, [0.25, 0.5, 0.6]);
        return { d, target: boostOut(VIN, d) };
      },
      text: (v) => `Set the duty cycle so the boost makes <b>${fmt(v.target, 'V')}</b> from 12 V, then press Check.`,
      sim: boostSim,
      goal: { check: (s, c, v) => near(s.vout, v.target) },
      hint: 'D = 1 − V<sub>in</sub> / V<sub>out</sub>.',
      solution: (v) => [`D = 1 − 12 / ${r3(v.target)} = <b>${v.d}</b>`],
    },
  ],
};

// ---- Lesson 2: power in, power out ----
const IOUT = 0.4;
const iinAt = (d) => (IOUT * boostOut(VIN, d)) / VIN;
const powerScene = (d) => convScene(d, VIN, boostOut(VIN, d), { ...BOOST_RANGE, iin: iinAt(d), iout: IOUT });
const powerSim = {
  kind: 'scene',
  controls: dSlider,
  compute: (c) => ({ vout: boostOut(VIN, c.d), iin: iinAt(c.d), pout: IOUT * boostOut(VIN, c.d) }),
  draw: (c) => powerScene(c.d),
  readouts: [
    voutReadout,
    { label: 'Input current', unit: 'A', get: (s) => s.iin },
    { label: 'Output power', unit: 'W', get: (s) => s.pout },
  ],
};

const power = {
  id: 'power-u2-l2',
  title: 'Power in, power out',
  sources: [{ title: MODEL, where: 'Tutorial, and §3.6 Boost converter', url: MODEL_URL }],
  steps: [
    {
      type: 'explain',
      text: 'A converter can’t make energy. An ideal one wastes none, so <b>P<sub>in</sub> = P<sub>out</sub></b>: V<sub>in</sub>·I<sub>in</sub> = V<sub>out</sub>·I<sub>out</sub>. When a boost raises the voltage, it has to draw <b>more</b> current from its input than it delivers. A real converter with efficiency η draws P<sub>in</sub> = P<sub>out</sub> / η.',
      figure: { kind: 'scene', draw: () => powerScene(0.5) },
    },
    {
      type: 'sim',
      text: 'This boost runs from 12 V and its load always draws 0.4 A. Raise D until the input draws <b>1 A</b>.',
      sim: powerSim,
      goal: { check: (s) => near(s.iin, 1), done: 'At D = 0.6 the output is 30 V × 0.4 A = 12 W, so the input must supply 12 W: 1 A from 12 V.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vin: pick(rng, [5, 12]), vout: pick(rng, [15, 24]), iout: pick(rng, [0.2, 0.5, 1]) }),
      text: (v) => `An ideal boost converter turns ${v.vin} V into ${v.vout} V and delivers ${fmt(v.iout, 'A')}. How much current does it draw from its input?`,
      answer: (v) => (v.iout * v.vout) / v.vin,
      unit: 'A',
      hint: 'P<sub>in</sub> = P<sub>out</sub>.',
      solution: (v) => [`P<sub>out</sub> = ${v.vout} V × ${fmt(v.iout, 'A')} = ${fmt(v.vout * v.iout, 'W')}`, `I<sub>in</sub> = ${fmt(v.vout * v.iout, 'W')} / ${v.vin} V = <b>${fmt((v.iout * v.vout) / v.vin, 'A')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vout: pick(rng, [24, 36]), iout: pick(rng, [0.5, 1]), eta: pick(rng, [0.85, 0.9]) }),
      text: (v) => `A boost converter turns 12 V into ${v.vout} V, delivers ${fmt(v.iout, 'A')} and is ${Math.round(v.eta * 100)} % efficient. How much current does it draw from its input?`,
      answer: (v) => (v.vout * v.iout) / (v.eta * VIN),
      unit: 'A',
      hint: 'P<sub>in</sub> = P<sub>out</sub> / η, then I<sub>in</sub> = P<sub>in</sub> / V<sub>in</sub>.',
      solution: (v) => [
        `P<sub>out</sub> = ${v.vout} V × ${fmt(v.iout, 'A')} = ${fmt(v.vout * v.iout, 'W')}`,
        `P<sub>in</sub> = ${fmt(v.vout * v.iout, 'W')} / ${v.eta} = ${fmt((v.vout * v.iout) / v.eta, 'W')}`,
        `I<sub>in</sub> = ${fmt((v.vout * v.iout) / v.eta, 'W')} / 12 V = <b>${fmt((v.vout * v.iout) / (v.eta * VIN), 'A')}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'An ideal boost converter triples its input voltage. Its input current is:',
      options: ['Three times its output current', 'The same as its output current', 'A third of its output current', 'Zero'],
      answer: 0,
      hint: 'Voltage up by three, power unchanged.',
      why: 'V<sub>in</sub>·I<sub>in</sub> = V<sub>out</sub>·I<sub>out</sub>, so if V<sub>out</sub> is three times V<sub>in</sub>, I<sub>in</sub> is three times I<sub>out</sub>.',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const d = pick(rng, [0.5, 0.75, 0.2]);
        return { d, target: iinAt(d) };
      },
      text: (v) => `Set the duty cycle so the input draws <b>${fmt(v.target, 'A')}</b>, then press Check.`,
      sim: powerSim,
      goal: { check: (s, c, v) => near(s.iin, v.target) },
      hint: 'I<sub>in</sub> = 0.4 A × V<sub>out</sub> / 12 V. Find the V<sub>out</sub> that needs, then D.',
      solution: (v) => [`V<sub>out</sub> = 12 V × ${fmt(v.target, 'A')} / 0.4 A = ${fmt(boostOut(VIN, v.d), 'V')}`, `D = 1 − 12 / ${r3(boostOut(VIN, v.d))} = <b>${v.d}</b>`],
    },
  ],
};

// ---- Lesson 3: the inverting buck-boost ----
const INVERT_RANGE = { lo: invertOut(VIN, 0.8), hi: VIN };
const invertScene = (d) => convScene(d, VIN, invertOut(VIN, d), INVERT_RANGE);
const invertSim = {
  kind: 'scene',
  controls: dSlider,
  compute: (c) => ({ vout: invertOut(VIN, c.d) }),
  draw: (c) => invertScene(c.d),
  readouts: [voutReadout],
};
const INV_PAIRS = [[12, 4], [12, 36], [9, 18], [24, 8]];

const inverting = {
  id: 'power-u2-l3',
  title: 'The inverting buck-boost',
  sources: [{ title: MODEL, where: '§3.7 Inverting converter', url: MODEL_URL }],
  steps: [
    {
      type: 'explain',
      text: 'Rearrange the switch, inductor and diode and you get an <b>inverting buck-boost</b> converter. Its output has the <b>opposite polarity</b> to its input and can be smaller or larger: <b>V<sub>out</sub> = −D · V<sub>in</sub> / (1 − D)</b> at light load.',
      figure: { kind: 'scene', draw: () => invertScene(0.25) },
    },
    {
      type: 'sim',
      text: 'This one runs from 12 V. Set D so V<sub>out</sub> is <b>−12 V</b>.',
      sim: invertSim,
      goal: { check: (s) => near(s.vout, -12), done: 'At D = 0.5, D / (1 − D) = 1: the output is as big as the input, but negative.' },
    },
    {
      type: 'choice',
      text: 'When is the output’s size <b>smaller</b> than the input’s?',
      options: ['When D is below 0.5', 'When D is above 0.5', 'Only at D = 0.5', 'Never: it always steps up'],
      answer: 0,
      hint: 'Compare D with 1 − D.',
      why: 'Below 0.5, D is smaller than 1 − D, so |V<sub>out</sub>| < V<sub>in</sub> (it bucks). Above 0.5 it boosts.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vin: pick(rng, [9, 12, 24]), d: pick(rng, [0.25, 0.4, 0.6]) }),
      text: (v) => `An ideal inverting buck-boost runs from ${v.vin} V at D = ${v.d}. What is V<sub>out</sub>? (Mind the sign.)`,
      answer: (v) => invertOut(v.vin, v.d),
      unit: 'V',
      hint: 'V<sub>out</sub> = −D · V<sub>in</sub> / (1 − D).',
      solution: (v) => [`V<sub>out</sub> = −${v.d} × ${v.vin} V / (1 − ${v.d}) = <b>${fmt(invertOut(v.vin, v.d), 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'A circuit needs −5 V and the only supply is +12 V. Which converter fits?',
      options: ['An inverting buck-boost', 'A buck', 'A boost', 'A linear regulator'],
      answer: 0,
      hint: 'Which one flips the polarity?',
      why: 'Buck and boost converters and linear regulators keep the input’s polarity. Of these four, only the inverting buck-boost makes a negative output from a positive supply. (The Ćuk converter, not covered here, inverts too.)',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ p: pick(rng, INV_PAIRS) }),
      text: (v) => `What duty cycle makes an ideal inverting buck-boost turn ${v.p[0]} V into −${v.p[1]} V? Give D as a fraction between 0 and 1.`,
      answer: (v) => v.p[1] / (v.p[1] + v.p[0]),
      unit: '',
      hint: 'Solve |V<sub>out</sub>| (1 − D) = D · V<sub>in</sub> for D.',
      solution: (v) => [`D = |V<sub>out</sub>| / (|V<sub>out</sub>| + V<sub>in</sub>) = ${v.p[1]} / (${v.p[1]} + ${v.p[0]}) = <b>${r3(v.p[1] / (v.p[1] + v.p[0]))}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const d = pick(rng, [0.25, 0.6, 0.7]);
        return { d, target: invertOut(VIN, d) };
      },
      text: (v) => `Set the duty cycle so V<sub>out</sub> is <b>${fmt(v.target, 'V')}</b>, then press Check.`,
      sim: invertSim,
      goal: { check: (s, c, v) => near(s.vout, v.target) },
      hint: 'D = |V<sub>out</sub>| / (|V<sub>out</sub>| + 12 V).',
      solution: (v) => [`D = ${r3(-v.target)} / (${r3(-v.target)} + 12) = <b>${v.d}</b>`],
    },
  ],
};

export default { id: 'power-u2', title: 'Boost & buck-boost', lessons: [boost, power, inverting] };
