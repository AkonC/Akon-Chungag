// Electronics, Unit 1: parts and symbols; LEDs and the current-limiting resistor; series
// and parallel bulbs.
import { ledLoop } from '../../js/layouts.js';
import { formatSI as fmt } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const LIEC1 = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC3 = 'Kuphaldt, Lessons In Electric Circuits, Vol. III (Semiconductors)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/';

const VF = 2; // this red LED drops 2 V when it conducts

// Battery V1 (+ at node a), switch S1, resistor R1, LED D1 back to the battery's − (gnd).
const ledCircuit = ({ V = 9, R = 330, closed = true, flipped = false } = {}) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: V },
    { id: 'S1', type: 'S', n1: 'a', n2: 'b', closed },
    { id: 'R1', type: 'R', n1: 'b', n2: 'c', value: R },
    flipped ? { id: 'D1', type: 'D', n1: 'gnd', n2: 'c', vf: VF } : { id: 'D1', type: 'D', n1: 'c', n2: 'gnd', vf: VF },
  ],
});
const readLED = { label: 'LED current', unit: 'A', get: (s) => s.i.D1 };

// The same loop drawn with the LED turned around (anode on the left).
const flippedLayout = () => {
  const L = ledLoop();
  return { ...L, parts: L.parts.map((p) => (p.el === 'D1' ? { ...p, a: p.b, b: p.a, label: -p.label } : p)) };
};

// Two switches in series along the top wire.
const twoSwitchLayout = () => {
  const L = 85, R = 215, T = 40, B = 160;
  const flow = [{ el: 'D1', sign: 1 }];
  return {
    w: 300,
    h: 195,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, T + 15], b: [L, B - 15], label: 1 },
      { el: 'SA', draw: 'switch', a: [92, T], b: [146, T], label: 1, text: 'A' },
      { el: 'SB', draw: 'switch', a: [154, T], b: [208, T], label: 1, text: 'B' },
      { el: 'R1', draw: 'resistor', a: [R, T + 15], b: [R, B - 15], label: -1 },
      { el: 'D1', draw: 'led', a: [190, B], b: [110, B], label: 1, text: 'LED' },
    ],
    wires: [
      { pts: [[L, T + 15], [L, T], [92, T]], flow },
      { pts: [[146, T], [154, T]], flow },
      { pts: [[208, T], [R, T], [R, T + 15]], flow },
      { pts: [[R, B - 15], [R, B], [190, B]], flow },
      { pts: [[110, B], [L, B], [L, B - 15]], flow },
    ],
  };
};

const partsAndSymbols = {
  id: 'el-u1-l1',
  title: 'Parts & symbols',
  sources: [
    { title: LIEC1, where: 'ch. 1, “Electric circuits”', url: `${LIEC_URL}DC/DC_1.html` },
    { title: LIEC3, where: 'ch. 3, “Introduction”, “Light-emitting diodes”', url: `${LIEC_URL}Semi/SEMI_3.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A circuit diagram uses a symbol for each part. Here: a <b>battery</b> (its long plate is the + side), a <b>switch</b>, a <b>resistor</b> (the zigzag) and an <b>LED</b>, a light-emitting diode (the triangle and bar, with little arrows for its light). Current can only flow around an unbroken loop.',
      figure: { layout: ledLoop(), build: () => ledCircuit(), ledFull: 0.021 },
    },
    {
      type: 'sim',
      text: 'The switch is open, so the loop has a gap. <b>Close the switch</b> to light the LED.',
      sim: {
        layout: ledLoop(),
        controls: [{ type: 'toggle', id: 'closed', label: 'Switch closed', value: false }],
        build: (c) => ledCircuit({ closed: c.closed }),
        readouts: [readLED],
        ledFull: 0.021,
      },
      goal: { check: (s) => s.i.D1 > 0.01, done: 'A closed switch completes the loop, so current flows and the LED lights.' },
    },
    {
      type: 'choice',
      text: 'With the switch <b>open</b>, where in the loop does current flow?',
      options: ['Nowhere: one gap stops the current everywhere', 'Only between the battery and the switch', 'Only through the LED', 'Everywhere, but less of it'],
      answer: 0,
      hint: 'Current needs a complete path, all the way around.',
      why: 'An open switch breaks the loop. With a single break anywhere, no current flows in any part of the circuit.',
    },
    {
      type: 'explain',
      text: 'An LED is a <b>diode</b>: it lets current through in one direction only. Conventional current flows into its <b>anode</b> and out of its <b>cathode</b>, the end marked by the bar. Here the LED is turned around, so it blocks the current even with the switch closed.',
      figure: { layout: flippedLayout(), build: () => ledCircuit({ flipped: true }), ledFull: 0.021 },
    },
    {
      type: 'choice',
      text: 'In the LED symbol, which end is the <b>cathode</b>?',
      options: ['The end with the bar', 'The wide end of the triangle', 'Either end: an LED has no direction', 'The end with the little arrows'],
      answer: 0,
      hint: 'The triangle points toward one end.',
      why: 'The bar marks the cathode. Current flows from the anode, through the triangle, to the bar.',
    },
    {
      type: 'sim-task',
      text: 'This loop has two switches, <b>A</b> and <b>B</b>, one after the other. Light the LED, then press Check.',
      sim: {
        layout: twoSwitchLayout(),
        controls: [
          { type: 'toggle', id: 'A', label: 'Switch A closed', value: false },
          { type: 'toggle', id: 'B', label: 'Switch B closed', value: false },
        ],
        build: (c) => ({
          elements: [
            { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 9 },
            { id: 'SA', type: 'S', n1: 'a', n2: 'm', closed: c.A },
            { id: 'SB', type: 'S', n1: 'm', n2: 'b', closed: c.B },
            { id: 'R1', type: 'R', n1: 'b', n2: 'c', value: 330 },
            { id: 'D1', type: 'D', n1: 'c', n2: 'gnd', vf: VF },
          ],
        }),
        ledFull: 0.021,
      },
      goal: { check: (s) => s.i.D1 > 0.01 },
      hint: 'Every gap in the loop has to be closed.',
      solution: ['The switches are in series: current must pass through both.', 'Close <b>A and B</b>.'],
    },
  ],
};

// ---- Lesson 2: the current-limiting resistor ----
const rSlider = (value) => [{ id: 'R', label: 'Resistor', min: 100, max: 1000, step: 25, value, unit: 'Ω' }];
const readVR = { label: 'Voltage across R', unit: 'V', get: (s) => s.vd.R1 };

const ledResistor = {
  id: 'el-u1-l2',
  title: 'LEDs and the current-limiting resistor',
  sources: [
    { title: LIEC3, where: 'ch. 3, “Introduction” (forward voltage), “Light-emitting diodes”', url: `${LIEC_URL}Semi/SEMI_3.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: `A lit LED keeps an almost fixed voltage across it, its <b>forward voltage</b>. It depends on the colour: from about 1.6 V to over 3 V. This red one drops ${VF} V. In a loop with a resistor, the resistor takes the rest of the battery’s voltage, and that sets the current: <b>I = (V<sub>s</sub> − V<sub>f</sub>) / R</b>. Here: (9 − 2) / 330 Ω ≈ 21 mA.`,
      figure: { layout: ledLoop({ withSwitch: false }), build: () => ledCircuit(), ledFull: 0.021 },
    },
    {
      type: 'sim',
      text: 'A standard small LED runs at about <b>20 mA</b>. Choose the resistor that gives it 20 mA (between 19 and 21 mA).',
      sim: {
        layout: ledLoop({ withSwitch: false }),
        controls: rSlider(1000),
        build: (c) => ledCircuit({ R: c.R }),
        readouts: [readLED, readVR],
        ledFull: 0.021,
      },
      goal: { check: (s) => s.i.D1 >= 0.019 && s.i.D1 <= 0.021, done: '350 Ω: the resistor drops 9 − 2 = 7 V, and 7 V / 350 Ω = 20 mA.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vs: pick(rng, [5, 6, 9, 12]), r: pick(rng, [150, 220, 330, 470]) }),
      text: (v) => `A ${v.vs} V battery drives a red LED (V<sub>f</sub> = ${VF} V) through a ${v.r} Ω resistor. What current flows?`,
      unit: 'A',
      answer: (v) => (v.vs - VF) / v.r,
      hint: 'The resistor has the battery voltage minus the LED’s forward voltage across it.',
      solution: (v) => [`The resistor drops ${v.vs} − ${VF} = ${v.vs - VF} V.`, `I = ${v.vs - VF} V / ${v.r} Ω = <b>${fmt((v.vs - VF) / v.r, 'A')}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vs: pick(rng, [5, 9, 12]), ma: pick(rng, [10, 15, 20]) }),
      text: (v) => `You want ${v.ma} mA through a red LED (V<sub>f</sub> = ${VF} V) from a ${v.vs} V supply. What resistor do you need?`,
      unit: 'Ω',
      answer: (v) => (v.vs - VF) / (v.ma / 1000),
      hint: 'R = (supply − forward voltage) / current.',
      solution: (v) => [`The resistor must drop ${v.vs} − ${VF} = ${v.vs - VF} V at ${v.ma} mA.`, `R = ${v.vs - VF} V / ${v.ma / 1000} A = <b>${fmt((v.vs - VF) / (v.ma / 1000), 'Ω')}</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ ma: pick(rng, [10, 12, 15, 18, 20, 25]) }),
      text: (v) => `The current readout is hidden. Set the resistor so the LED gets <b>${v.ma} mA</b> (within 1 mA), then press Check.`,
      sim: {
        layout: ledLoop({ withSwitch: false }),
        controls: rSlider(1000),
        build: (c) => ledCircuit({ R: c.R }),
        readouts: [readVR],
        ledFull: 0.021,
      },
      goal: { check: (s, c, v) => Math.abs(s.i.D1 - v.ma / 1000) <= 0.001 },
      hint: 'The resistor always has 7 V across it. Which R makes 7 V / R come out at your target?',
      solution: (v) => [`R = 7 V / ${v.ma / 1000} A = ${fmt(7 / (v.ma / 1000), 'Ω')}.`, 'Pick the nearest slider value; it lands within 1 mA.'],
    },
    {
      type: 'choice',
      text: 'What happens if you connect an LED straight across a 9 V battery, with <b>no resistor</b>?',
      options: ['Far too much current flows and the LED is damaged', 'It glows normally', 'It doesn’t light at all', 'It drops the full 9 V and stays safe'],
      answer: 0,
      hint: 'Something has to take the voltage the LED doesn’t.',
      why: 'The LED only drops its forward voltage. With nothing to take the rest, the current isn’t limited and the LED is damaged. That is why a series “dropping” resistor is always used.',
    },
  ],
};

// ---- Lesson 3: series vs parallel bulbs ----
const BULB_R = 100, BATT = 6;
const bulbFlow = (...ids) => ids.map((el) => ({ el, sign: 1 }));

// Series: bulb 1 along the top, bulb 2 down the right side.
const seriesLayout = () => {
  const L = 85, R = 215, T = 40, B = 160;
  return {
    w: 300,
    h: 190,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, T + 15], b: [L, B - 15], label: 1 },
      { el: 'B1', draw: 'bulb', a: [110, T], b: [190, T], label: false },
      { el: 'B2', draw: 'bulb', a: [R, T + 20], b: [R, B - 20], label: false },
    ],
    wires: [
      { pts: [[L, T + 15], [L, T], [110, T]], flow: bulbFlow('B1') },
      { pts: [[190, T], [R, T], [R, T + 20]], flow: bulbFlow('B1') },
      { pts: [[R, B - 20], [R, B], [L, B], [L, B - 15]], flow: bulbFlow('B1') },
    ],
    terminals: [],
  };
};

// Parallel: two bulbs side by side, each straight across the battery.
const parallelLayout = () => {
  const L = 70, X1 = 160, X2 = 245, T = 40, B = 160;
  return {
    w: 300,
    h: 190,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, T + 15], b: [L, B - 15], label: 1 },
      { el: 'B1', draw: 'bulb', a: [X1, T + 20], b: [X1, B - 20], label: false },
      { el: 'B2', draw: 'bulb', a: [X2, T + 20], b: [X2, B - 20], label: false },
    ],
    wires: [
      { pts: [[L, T + 15], [L, T], [X1, T]], flow: bulbFlow('B1', 'B2') },
      { pts: [[X1, T], [X1, T + 20]], flow: bulbFlow('B1') },
      { pts: [[X1, T], [X2, T], [X2, T + 20]], flow: bulbFlow('B2') },
      { pts: [[X2, B - 20], [X2, B], [X1, B]], flow: bulbFlow('B2') },
      { pts: [[X1, B - 20], [X1, B]], flow: bulbFlow('B1') },
      { pts: [[X1, B], [L, B], [L, B - 15]], flow: bulbFlow('B1', 'B2') },
    ],
    junctions: [[X1, T], [X1, B]],
  };
};

// A burnt-out filament is a gap in that bulb: modelled as an open switch in series with it.
const seriesBulbs = (broken) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: BATT },
    { id: 'B1', type: 'R', n1: 'a', n2: 'm', value: BULB_R },
    { id: 'F2', type: 'S', n1: 'm', n2: 'f', closed: !broken },
    { id: 'B2', type: 'R', n1: 'f', n2: 'gnd', value: BULB_R },
  ],
});
const parallelBulbs = (broken) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: BATT },
    { id: 'B1', type: 'R', n1: 'a', n2: 'gnd', value: BULB_R },
    { id: 'F2', type: 'S', n1: 'a', n2: 'f', closed: !broken },
    { id: 'B2', type: 'R', n1: 'f', n2: 'gnd', value: BULB_R },
  ],
});
const brokenToggle = [{ type: 'toggle', id: 'broken', label: 'Bulb 2 burnt out', value: false }];
const readBulbs = [
  { label: 'Bulb 1 current', unit: 'A', get: (s) => s.i.B1 },
  { label: 'Bulb 2 current', unit: 'A', get: (s) => s.i.B2 },
];
const MAX_W = (BATT * BATT) / BULB_R; // a bulb with the full 6 V across it glows fully

const seriesParallel = {
  id: 'el-u1-l3',
  title: 'Series vs parallel bulbs',
  sources: [
    { title: LIEC1, where: 'ch. 5, “Simple series circuits”, “Simple parallel circuits”', url: `${LIEC_URL}DC/DC_5.html` },
    { title: LIEC1, where: 'ch. 1, “Electric circuits” (open circuits)', url: `${LIEC_URL}DC/DC_1.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: `Two bulbs can share one battery in two ways. In <b>series</b> they sit one after the other in a single loop, so the <b>same current</b> flows through both and they share the battery’s ${BATT} V. Their resistances add. (We treat each bulb as a fixed ${BULB_R} Ω resistor.)`,
      figure: { layout: seriesLayout(), build: () => seriesBulbs(false), maxBulbW: MAX_W },
    },
    {
      type: 'sim',
      text: 'One bulb’s thin filament can burn out and leave a gap. <b>Burn out bulb 2</b> and watch bulb 1.',
      sim: { layout: seriesLayout(), controls: brokenToggle, build: (c) => seriesBulbs(c.broken), readouts: readBulbs, maxBulbW: MAX_W },
      goal: { check: (s, c) => c.broken, done: 'Bulb 1 went dark too: in series, one gap breaks the only loop.' },
    },
    {
      type: 'explain',
      text: `In <b>parallel</b> each bulb has its own path straight across the battery, so each gets the <b>full ${BATT} V</b> and its own current. The battery’s current is the sum of the branch currents.`,
      figure: { layout: parallelLayout(), build: () => parallelBulbs(false), maxBulbW: MAX_W },
    },
    {
      type: 'sim',
      text: 'Now <b>burn out bulb 2</b> in the parallel circuit.',
      sim: { layout: parallelLayout(), controls: brokenToggle, build: (c) => parallelBulbs(c.broken), readouts: readBulbs, maxBulbW: MAX_W },
      goal: { check: (s, c) => c.broken && s.i.B1 > 0, done: 'Bulb 1 stays lit at full brightness: its own path to the battery is still complete.' },
    },
    {
      type: 'choice',
      text: 'Which is true of two bulbs in <b>series</b>?',
      options: ['The same current flows through both', 'Each gets the full battery voltage', 'If one burns out, the other stays lit', 'Their total resistance is less than either one'],
      answer: 0,
      hint: 'In series there is only one path.',
      why: 'With one path, the same current passes through every part. The voltage is shared and the resistances add.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ kind: pick(rng, ['series', 'parallel']), r1: pick(rng, [100, 220, 330, 470]), r2: pick(rng, [100, 220, 330, 470]) }),
      text: (v) => `What is the total resistance of ${v.r1} Ω and ${v.r2} Ω in <b>${v.kind}</b>?`,
      unit: 'Ω',
      answer: (v) => (v.kind === 'series' ? v.r1 + v.r2 : 1 / (1 / v.r1 + 1 / v.r2)),
      hint: (v) => (v.kind === 'series' ? 'In series, resistances add.' : 'In parallel, R = 1 / (1/R₁ + 1/R₂).'),
      solution: (v) => (v.kind === 'series'
        ? [`${v.r1} + ${v.r2} = <b>${v.r1 + v.r2} Ω</b>.`]
        : [`1 / (1/${v.r1} + 1/${v.r2}) = <b>${fmt(1 / (1 / v.r1 + 1 / v.r2), 'Ω')}</b>.`, 'Less than either resistor alone.']),
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vs: pick(rng, [6, 9, 12]), r: pick(rng, [100, 150, 220]) }),
      text: (v) => `Two ${v.r} Ω bulbs are in parallel across a ${v.vs} V battery. How much current does the <b>battery</b> supply?`,
      unit: 'A',
      answer: (v) => (2 * v.vs) / v.r,
      hint: 'Each bulb has the full battery voltage across it. Add the two branch currents.',
      solution: (v) => [`Each bulb: ${v.vs} V / ${v.r} Ω = ${fmt(v.vs / v.r, 'A')}.`, `Battery: 2 × ${fmt(v.vs / v.r, 'A')} = <b>${fmt((2 * v.vs) / v.r, 'A')}</b>.`],
    },
    {
      type: 'choice',
      text: 'With the same battery, which bulbs glow brighter?',
      options: ['Two bulbs in parallel', 'Two bulbs in series', 'Both the same'],
      answer: 0,
      hint: 'Compare the voltage across each bulb.',
      why: `In parallel each bulb gets the full ${BATT} V; in series they share it, ${BATT / 2} V each. With half the voltage a bulb draws half the current, so it gets a quarter of the power.`,
    },
  ],
};

export default {
  id: 'el-u1',
  title: 'First circuits',
  lessons: [partsAndSymbols, ledResistor, seriesParallel],
};
