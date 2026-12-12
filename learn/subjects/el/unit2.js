// Electronics, Unit 2: the diode as a one-way valve; LED colours and resistor power;
// several LEDs in series or parallel.
import { ledLoop } from '../../js/layouts.js';
import { formatSI as fmt, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const LIEC3 = 'Kuphaldt, Lessons In Electric Circuits, Vol. III (Semiconductors)';
const SEMI3_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI_3.html';

const VSI = 0.7; // a silicon diode's forward voltage
const RED = 1.8, GREEN = 2.2, BLUE = 3.2; // our LEDs' forward voltages, inside LIEC's ranges

// ---- Lesson 1: the diode ----
// Battery V1 (+ at a), R1 = 100 Ω, then silicon diode D1 (anode b, cathode gnd).
export const diodeLoop = (V) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: V },
    { id: 'R1', type: 'R', n1: 'a', n2: 'b', value: 100 },
    { id: 'D1', type: 'D', n1: 'b', n2: 'gnd', vf: VSI },
  ],
});
// The LED loop with a plain diode in the LED's place.
const diodeLayout = () => {
  const L = ledLoop({ withSwitch: false });
  return { ...L, parts: L.parts.map((p) => (p.el === 'D1' ? { ...p, draw: 'diode', text: 'diode' } : p)) };
};
const battery = (value) => [{ id: 'V', label: 'Battery', min: -6, max: 6, step: 0.5, value, unit: 'V' }];
const diodeSim = {
  layout: diodeLayout(),
  controls: battery(-3),
  build: (c) => diodeLoop(c.V),
  readouts: [
    { label: 'Current', unit: 'A', get: (s) => s.i.D1 },
    { label: 'Voltage across diode', unit: 'V', get: (s) => s.vd.D1 },
  ],
};

const oneWay = {
  id: 'el-u2-l1',
  title: 'The diode: a one-way valve',
  sources: [{ title: LIEC3, where: 'ch. 3, “Introduction”', url: SEMI3_URL }],
  steps: [
    {
      type: 'explain',
      text: 'A <b>diode</b> lets current through one way only. <b>Forward-biased</b> (anode more positive than cathode) it conducts, keeping about <b>0.7 V</b> across itself if it’s silicon. <b>Reverse-biased</b> it blocks, like an open switch. In the sim, a <b>negative</b> battery setting means the battery is turned around.',
      figure: { layout: diodeLayout(), build: () => diodeLoop(6) },
    },
    {
      type: 'sim',
      text: 'The battery starts turned around. Change it until at least <b>20 mA</b> flows, and watch the voltage across the diode.',
      sim: diodeSim,
      goal: { check: (s) => s.i.D1 >= 0.02, done: 'Forward-biased, the diode conducts and keeps about 0.7 V; the 100 Ω resistor takes the rest.' },
    },
    {
      type: 'choice',
      text: 'With the battery turned around, the current was zero and the diode had the <b>whole</b> battery voltage across it. Why?',
      options: ['Reverse-biased, the diode acts like an open switch', 'The resistor blocked the current', 'The diode was damaged', 'The battery was flat'],
      answer: 0,
      hint: 'Where in a loop does an open switch’s voltage appear?',
      why: 'A reverse-biased diode blocks like an open switch. With no current, the resistor drops nothing, so the whole battery voltage appears across the diode.',
    },
    {
      type: 'choice',
      text: 'About how much voltage does a <b>silicon</b> diode keep for itself when it conducts?',
      options: ['0.7 V', '0.3 V', '7 V', '0 V'],
      answer: 0,
      hint: 'Look at the diode’s voltage in the sim while current flows.',
      why: 'A conducting silicon diode drops about 0.7 V. (Germanium diodes drop about 0.3 V.)',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [5, 9, 12]), R: pick(rng, [220, 470, 1000]) }),
      text: (v) => `A ${fmt(v.V, 'V')} battery drives a ${fmt(v.R, 'Ω')} resistor and a forward-biased silicon diode in series. What current flows?`,
      answer: (v) => (v.V - VSI) / v.R,
      unit: 'A',
      hint: 'The diode keeps 0.7 V; the resistor gets the rest.',
      solution: (v) => [`V<sub>R</sub> = ${fmt(v.V, 'V')} − 0.7 V = ${fmt(v.V - VSI, 'V')}`, `I = ${fmt(v.V - VSI, 'V')} / ${fmt(v.R, 'Ω')} = <b>${fmt((v.V - VSI) / v.R, 'A')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const V = pick(rng, [2, 4, 6]);
        return { V, target: (V - VSI) / 100 };
      },
      text: (v) => `Set the battery so that <b>${fmt(v.target, 'A')}</b> flows, then press Check.`,
      sim: diodeSim,
      goal: { check: (s, c, v) => near(s.i.D1, v.target) },
      hint: 'The resistor needs I × 100 Ω; the diode adds its 0.7 V.',
      solution: (v) => [`V = 0.7 V + ${fmt(v.target, 'A')} × 100 Ω = <b>${fmt(v.V, 'V')}</b>`],
    },
  ],
};

// ---- Lesson 2: LED colours and resistor power ----
const ledCircuit = (V, R, vf) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: V },
    { id: 'R1', type: 'R', n1: 'a', n2: 'b', value: R },
    { id: 'D1', type: 'D', n1: 'b', n2: 'gnd', vf },
  ],
});
const powerSim = {
  layout: ledLoop({ withSwitch: false }),
  controls: [{ id: 'R', label: 'Resistor', min: 300, max: 1600, step: 50, value: 300, unit: 'Ω' }],
  build: (c) => ledCircuit(18, c.R, 2),
  readouts: [
    { label: 'LED current', unit: 'A', get: (s) => s.i.D1 },
    { label: 'Resistor power', unit: 'W', get: (s) => s.vd.R1 * s.i.R1 },
  ],
  ledFull: 0.02,
};
const COLOURS = [['red', 2], ['green', GREEN], ['blue', BLUE]];

const colours = {
  id: 'el-u2-l2',
  title: 'LED colours and resistor power',
  sources: [{ title: LIEC3, where: 'ch. 3, “Light-emitting diodes”', url: SEMI3_URL }],
  steps: [
    {
      type: 'explain',
      text: 'Different LED colours have different forward voltages: from about <b>1.6 V</b> for red to <b>over 3 V</b> for blue and white. A typical LED runs at about <b>20 mA</b>. The resistor takes whatever the LED doesn’t, V<sub>R</sub> = V<sub>s</sub> − V<sub>f</sub>, and turns <b>P = V<sub>R</sub> · I</b> into heat. A higher supply means a bigger resistor that runs hotter.',
      figure: { layout: ledLoop({ withSwitch: false }), build: () => ledCircuit(18, 800, 2), ledFull: 0.02 },
    },
    {
      type: 'sim',
      text: 'An 18 V supply drives a red LED (2 V) through a resistor. Set the resistor for <b>20 mA</b>, and watch how much power it burns.',
      sim: powerSim,
      goal: { check: (s) => near(s.i.D1, 0.02, 0.02), done: '800 Ω gives 20 mA. The resistor drops 16 V and turns 0.32 W into heat, far more than the LED’s 40 mW.' },
    },
    {
      type: 'choice',
      text: 'Your resistor burns <b>0.32 W</b>. Which is the smallest standard rating that can take it?',
      options: ['½ W (0.5 W)', '¼ W (0.25 W)', '⅛ W (0.125 W)', 'Any: resistors don’t heat up'],
      answer: 0,
      hint: 'The rating has to be at least the power it burns.',
      why: '0.32 W is more than ¼ W, so a ¼ W resistor would overheat. ½ W is the smallest that copes.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [5, 9, 12]), vf: pick(rng, [2, BLUE]) }),
      text: (v) => `A ${fmt(v.V, 'V')} supply runs an LED with V<sub>f</sub> = ${fmt(v.vf, 'V')} at 20 mA. How much power does its resistor turn into heat?`,
      answer: (v) => (v.V - v.vf) * 0.02,
      unit: 'W',
      hint: 'P = V<sub>R</sub> · I, with V<sub>R</sub> = V<sub>s</sub> − V<sub>f</sub>.',
      solution: (v) => [`V<sub>R</sub> = ${fmt(v.V, 'V')} − ${fmt(v.vf, 'V')} = ${fmt(v.V - v.vf, 'V')}`, `P = ${fmt(v.V - v.vf, 'V')} × 20 mA = <b>${fmt((v.V - v.vf) * 0.02, 'W')}</b>`],
    },
    {
      type: 'choice',
      text: 'A blue LED needs about 3.2 V and a red one about 2 V. Running each at 20 mA from the <b>same 5 V</b> supply, which needs the <b>smaller</b> resistor?',
      options: ['The blue one', 'The red one', 'They need the same', 'Neither needs a resistor at 5 V'],
      answer: 0,
      hint: 'How much voltage is left over for each resistor?',
      why: 'Blue leaves 1.8 V for its resistor (90 Ω); red leaves 3 V (150 Ω). Less voltage at the same current means less resistance.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [5, 9]), c: pick(rng, COLOURS), I: pick(rng, [10, 20]) / 1000 }),
      text: (v) => `What resistor runs a ${v.c[0]} LED (V<sub>f</sub> = ${fmt(v.c[1], 'V')}) at ${fmt(v.I, 'A')} from ${fmt(v.V, 'V')}?`,
      answer: (v) => (v.V - v.c[1]) / v.I,
      unit: 'Ω',
      hint: 'R = (V<sub>s</sub> − V<sub>f</sub>) / I.',
      solution: (v) => [`R = (${fmt(v.V, 'V')} − ${fmt(v.c[1], 'V')}) / ${fmt(v.I, 'A')} = <b>${fmt((v.V - v.c[1]) / v.I, 'Ω')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const R = pick(rng, [1600, 1000, 1250]);
        return { R, target: 16 / R };
      },
      text: (v) => `Same 18 V and red LED. Set the resistor for <b>${fmt(v.target, 'A')}</b>, then press Check.`,
      sim: powerSim,
      goal: { check: (s, c, v) => near(s.i.D1, v.target) },
      hint: 'The resistor always has 18 − 2 = 16 V across it.',
      solution: (v) => [`R = 16 V / ${fmt(v.target, 'A')} = <b>${fmt(v.R, 'Ω')}</b>`],
    },
  ],
};

// ---- Lesson 3: several LEDs ----
// One 330 Ω resistor from the battery to a node b; red and green LEDs both from b to gnd.
export const sharedLeds = (V) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: V },
    { id: 'R1', type: 'R', n1: 'a', n2: 'b', value: 330 },
    { id: 'DR', type: 'D', n1: 'b', n2: 'gnd', vf: RED },
    { id: 'DG', type: 'D', n1: 'b', n2: 'gnd', vf: GREEN },
  ],
});
// Battery on the left, R1 along the top, then the two LEDs as rungs between two rails.
const sharedLayout = () => {
  const L = 75, T = 35, A = 200, Z = 280, Y1 = 75, Y2 = 135, B = 175;
  const f = (...ids) => ids.map((el) => ({ el, sign: 1 }));
  return {
    w: 300,
    h: 190,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, 60], b: [L, 140], label: 1 },
      { el: 'R1', draw: 'resistor', a: [105, T], b: [175, T], label: -1 },
      { el: 'DR', draw: 'led', a: [A + 15, Y1], b: [Z - 15, Y1], label: 1, text: 'red' },
      { el: 'DG', draw: 'led', a: [A + 15, Y2], b: [Z - 15, Y2], label: 1, text: 'green', glow: '#4ade80' },
    ],
    wires: [
      { pts: [[L, 60], [L, T], [105, T]], flow: f('R1') },
      { pts: [[175, T], [A, T], [A, Y1]], flow: f('R1') },
      { pts: [[A, Y1], [A + 15, Y1]], flow: f('DR') },
      { pts: [[A, Y1], [A, Y2], [A + 15, Y2]], flow: f('DG') },
      { pts: [[Z - 15, Y1], [Z, Y1], [Z, Y2]], flow: f('DR') },
      { pts: [[Z - 15, Y2], [Z, Y2]], flow: f('DG') },
      { pts: [[Z, Y2], [Z, B], [L, B], [L, 140]], flow: f('R1') },
    ],
    junctions: [[A, Y1], [Z, Y2]],
  };
};
// Each LED with its own resistor: red with 360 Ω, green with RG.
export const ownLeds = (RG) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 9 },
    { id: 'RR', type: 'R', n1: 'a', n2: 'r', value: 360 },
    { id: 'DR', type: 'D', n1: 'r', n2: 'gnd', vf: RED },
    { id: 'RG', type: 'R', n1: 'a', n2: 'g', value: RG },
    { id: 'DG', type: 'D', n1: 'g', n2: 'gnd', vf: GREEN },
  ],
});
// Battery on the left; two rungs, each a resistor then an LED, between two rails.
const ownLayout = () => {
  const L = 75, A = 125, Z = 285, Y1 = 50, Y2 = 125, B = 165;
  const f = (...ids) => ids.map((el) => ({ el, sign: 1 }));
  return {
    w: 300,
    h: 180,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, 65], b: [L, 125], label: 1 },
      { el: 'RR', draw: 'resistor', a: [A + 10, Y1], b: [A + 75, Y1], label: -1 },
      { el: 'DR', draw: 'led', a: [A + 90, Y1], b: [Z - 10, Y1], label: 1, text: 'red' },
      { el: 'RG', draw: 'resistor', a: [A + 10, Y2], b: [A + 75, Y2], label: -1 },
      { el: 'DG', draw: 'led', a: [A + 90, Y2], b: [Z - 10, Y2], label: 1, text: 'green', glow: '#4ade80' },
    ],
    wires: [
      { pts: [[L, 65], [L, Y1], [A, Y1]], flow: f('DR', 'DG') },
      { pts: [[A, Y1], [A + 10, Y1]], flow: f('DR') },
      { pts: [[A, Y1], [A, Y2], [A + 10, Y2]], flow: f('DG') },
      { pts: [[A + 75, Y1], [A + 90, Y1]], flow: f('DR') },
      { pts: [[A + 75, Y2], [A + 90, Y2]], flow: f('DG') },
      { pts: [[Z - 10, Y1], [Z, Y1], [Z, Y2]], flow: f('DR') },
      { pts: [[Z - 10, Y2], [Z, Y2]], flow: f('DG') },
      { pts: [[Z, Y2], [Z, B], [L, B], [L, 125]], flow: f('DR', 'DG') },
    ],
    junctions: [[A, Y1], [Z, Y2]],
  };
};
const ledReadouts = [
  { label: 'Red LED current', unit: 'A', get: (s) => s.i.DR },
  { label: 'Green LED current', unit: 'A', get: (s) => s.i.DG },
];

const several = {
  id: 'el-u2-l3',
  title: 'Several LEDs: series or parallel',
  sources: [{ title: LIEC3, where: 'ch. 3, “Light-emitting diodes”', url: SEMI3_URL }],
  steps: [
    {
      type: 'explain',
      text: 'To run several LEDs you can chain them in <b>series</b> or set them side by side in <b>parallel</b>. In series they share one current and one resistor, and their forward voltages add, so the supply must be bigger than the sum. In parallel they share one voltage. Here a red LED (1.8 V) and a green one (2.2 V) share a single 330 Ω resistor.',
      figure: { layout: sharedLayout(), build: () => sharedLeds(9), ledFull: 0.02 },
    },
    {
      type: 'sim',
      text: 'Raise the supply until the <b>red</b> LED gets <b>20 mA</b>, and keep an eye on the green one. (Our LEDs are ideal: each is a fixed voltage drop.)',
      sim: { layout: sharedLayout(), controls: [{ id: 'V', label: 'Supply', min: 3, max: 12, step: 0.5, value: 3, unit: 'V' }], build: (c) => sharedLeds(c.V), readouts: ledReadouts, ledFull: 0.02 },
      goal: { check: (s) => s.i.DR >= 0.02, done: 'Red takes everything. It holds the shared voltage at 1.8 V, below the 2.2 V green needs, so green never lights. Real LEDs share a little, but very unevenly.' },
    },
    {
      type: 'choice',
      text: 'Why did the green LED stay dark, however high you set the supply?',
      options: ['The red LED holds the shared voltage at about 1.8 V, below green’s 2.2 V', 'The resistor was too large', 'Green LEDs need more current than red ones', 'The green LED was connected backwards'],
      answer: 0,
      hint: 'In parallel, both LEDs have the same voltage across them.',
      why: 'Parallel parts share one voltage. Once the red LED conducts, that voltage is pinned near 1.8 V, so the green LED never reaches its 2.2 V.',
    },
    {
      type: 'explain',
      text: 'There are two fixes. Give <b>each parallel LED its own resistor</b>, so each sets its own current. Or put the LEDs in <b>series</b> with one resistor, which wastes less power, as long as the supply is bigger than the forward voltages added together.',
      figure: { layout: ownLayout(), build: () => ownLeds(340), ledFull: 0.02 },
    },
    {
      type: 'choice',
      text: 'You put three red LEDs (about 2 V each) in series with a resistor across a <b>5 V</b> supply. What happens?',
      options: ['They stay dark: the string needs about 6 V', 'They light, each a bit dimmer', 'Only the first one lights', 'They light, but the resistor overheats'],
      answer: 0,
      hint: 'Add up the forward voltages.',
      why: 'In series the forward voltages add: 3 × 2 V = 6 V, more than the 5 V supply, so no current flows.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [9, 12]), N: pick(rng, [2, 3]) }),
      text: (v) => `${v.N} red LEDs (2 V each) in series run at 20 mA from ${fmt(v.V, 'V')}. What series resistor do they need?`,
      answer: (v) => (v.V - v.N * 2) / 0.02,
      unit: 'Ω',
      hint: 'Subtract all the forward voltages first.',
      solution: (v) => [`V<sub>R</sub> = ${fmt(v.V, 'V')} − ${v.N} × 2 V = ${fmt(v.V - v.N * 2, 'V')}`, `R = ${fmt(v.V - v.N * 2, 'V')} / 20 mA = <b>${fmt((v.V - v.N * 2) / 0.02, 'Ω')}</b>`],
    },
    {
      type: 'sim-task',
      text: 'Now each LED has its own resistor, on 9 V. Red runs at 20 mA through 360 Ω. Set <b>green’s resistor</b> so it gets the same current, then press Check.',
      sim: {
        layout: ownLayout(),
        controls: [{ id: 'RG', label: 'Green’s resistor', min: 200, max: 980, step: 20, value: 200, unit: 'Ω' }],
        build: (c) => ownLeds(c.RG),
        readouts: ledReadouts,
        ledFull: 0.02,
      },
      goal: { check: (s) => near(s.i.DG, s.i.DR, 0.02) },
      hint: 'Green’s resistor has 9 − 2.2 = 6.8 V across it.',
      solution: ['R = 6.8 V / 20 mA = <b>340 Ω</b>'],
    },
  ],
};

export default { id: 'el-u2', title: 'Diodes & LEDs', lessons: [oneWay, colours, several] };
