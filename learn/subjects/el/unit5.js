// Electronics, Unit 5: sensors that change resistance. A thermistor in a divider, a photocell
// and a comparator that switch a lamp at dusk, and a strain-gauge bridge that pulls a tiny
// change out from under a big steady voltage.
import { formatSI as fmt, formatValue, minus } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';
import { opampPins } from '../../js/schematic.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const MODEL = 'Kuphaldt, Modular Electronics Learning Project';
const SENSORS = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_sensors.pdf';
const COMPARATOR = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_comparator.pdf';
const LIEC1 = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const DC8 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_8.html';
const DC9 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_9.html';

const VS = 5;
const snap = (x) => (Math.abs(x) < 1e-12 ? 0 : x); // float dust at a balance point reads as 0

// ---- the made-up parts ----
// Our example thermistor: 10 kΩ at 25 °C with a B value of 3950 K, falling as it warms.
export const ntcOhms = (T) => 10000 * Math.exp(3950 * (1 / (T + 273.15) - 1 / 298.15));
// Our example photocell: 100 kΩ in the dark down to 1 kΩ in full light (p in %), evenly on a log scale.
export const cellOhms = (p) => 100000 * 10 ** ((-2 * p) / 100);

// ---- circuits ----
// Thermistor on top, fixed r below, the output across r.
export const thermDivider = ({ T, r }) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'top', n2: 'gnd', value: VS },
    { id: 'RT', type: 'R', n1: 'top', n2: 'out', value: ntcOhms(T) },
    { id: 'R1', type: 'R', n1: 'out', n2: 'gnd', value: r },
  ],
});

// The photocell over 10 kΩ gives v_s; the comparator's output goes high (5 V) and lights the LED
// when v_s drops below the reference.
const RLOW = 10000, RLED = 330, VF_RED = 1.8;
export const nightLight = ({ p, vref }) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'top', n2: 'gnd', value: VS },
    { id: 'RC', type: 'R', n1: 'top', n2: 's', value: cellOhms(p) },
    { id: 'R1', type: 'R', n1: 's', n2: 'gnd', value: RLOW },
    { id: 'VR', type: 'V', n1: 'ref', n2: 'gnd', value: vref },
    { id: 'U1', type: 'OA', plus: 'ref', minus: 's', out: 'o', lo: 0, hi: VS, comparator: true },
    { id: 'R2', type: 'R', n1: 'o', n2: 'k', value: RLED },
    { id: 'D1', type: 'D', n1: 'k', n2: 'gnd', vf: VF_RED },
  ],
});
// The light level (%) where v_s equals v_ref: below it the lamp is on.
export const switchPoint = (vref) => -50 * Math.log10((RLOW * (VS / vref - 1)) / 100000);

// The bridge: fixed 350 Ω over the adjustable r3 on the left (node A); on the right a dummy gauge
// over the active gauge rg (node B). Both gauges warm by the same fraction, 0.4 % per °C here;
// with dummy off the top right is a plain 350 Ω resistor that ignores temperature.
const RB = 350, TC = 0.004;
export const bridge = ({ rg, r3 = RB, temp = 0, dummy = true }) => {
  const k = 1 + TC * temp;
  return {
    elements: [
      { id: 'V1', type: 'V', n1: 'top', n2: 'gnd', value: VS },
      { id: 'R1', type: 'R', n1: 'top', n2: 'A', value: RB },
      { id: 'R3', type: 'R', n1: 'A', n2: 'gnd', value: r3 },
      { id: 'RD', type: 'R', n1: 'top', n2: 'B', value: dummy ? RB * k : RB },
      { id: 'RG', type: 'R', n1: 'B', n2: 'gnd', value: rg * k },
    ],
  };
};
export const bridgeOut = (s) => snap(s.v.B - s.v.A);
const bridgeExact = (V, R, dR) => (V * (R + dR)) / (2 * R + dR) - V / 2;

// ---- layouts ----
// A divider down the middle with the output to the right.
const dividerLayout = () => {
  const f = [{ el: 'RT', sign: 1 }];
  return {
    w: 280,
    h: 205,
    parts: [
      { el: 'V1', draw: 'battery', a: [40, 70], b: [40, 185], label: -1 },
      { el: 'RT', draw: 'resistor', a: [150, 42], b: [150, 98], label: -1 },
      { el: 'R1', draw: 'resistor', a: [150, 122], b: [150, 185], label: -1 },
    ],
    wires: [
      { pts: [[40, 70], [40, 30], [150, 30], [150, 42]], flow: f },
      { pts: [[150, 98], [150, 110], [150, 122]], flow: [{ el: 'R1', sign: 1 }] },
      { pts: [[150, 110], [240, 110]], flow: [] },
    ],
    junctions: [[150, 110]],
    grounds: [[40, 185], [150, 185]],
    terminals: [{ at: [240, 110], text: 'Vout' }],
  };
};

// The photocell divider on the left feeds the comparator's − input; V_ref feeds the + input;
// the output lights the LED through 330 Ω.
const CMP = { el: 'U1', draw: 'opamp', at: [240, 100], label: false };
const PC = opampPins(CMP);
const DXN = 115, RX = 190, KX = 342; // divider, V_ref, lamp
const nightLayout = () => ({
  w: 360,
  h: 210,
  parts: [
    { el: 'V1', draw: 'battery', a: [30, 60], b: [30, 120], label: -1 },
    { el: 'RC', draw: 'resistor', a: [DXN, 42], b: [DXN, 96], label: -1 },
    { el: 'R1', draw: 'resistor', a: [DXN, 122], b: [DXN, 185], label: 1 },
    { el: 'VR', draw: 'battery', a: [RX, 134], b: [RX, 185], label: -1 },
    CMP,
    { el: 'R2', draw: 'resistor', a: [282, PC.out[1]], b: [322, PC.out[1]], label: -1 },
    { el: 'D1', draw: 'led', a: [KX, 124], b: [KX, 176], label: 1, text: 'lamp' },
  ],
  wires: [
    { pts: [[30, 60], [30, 30], [DXN, 30], [DXN, 42]], flow: [{ el: 'RC', sign: 1 }] },
    { pts: [[30, 120], [30, 185]], flow: [{ el: 'RC', sign: -1 }] },
    { pts: [[DXN, 96], [DXN, 109], [DXN, 122]], flow: [{ el: 'R1', sign: 1 }] },
    { pts: [[DXN, 109], [165, 109], [165, PC.minus[1]], PC.minus], flow: [] },
    { pts: [PC.plus, [RX, PC.plus[1]], [RX, 134]], flow: [] },
    { pts: [PC.out, [282, PC.out[1]]], flow: [{ el: 'R2', sign: 1 }] },
    { pts: [[322, PC.out[1]], [KX, PC.out[1]], [KX, 124]], flow: [{ el: 'R2', sign: 1 }] },
    { pts: [[KX, 176], [KX, 185]], flow: [{ el: 'D1', sign: 1 }] },
  ],
  junctions: [[DXN, 109]],
  grounds: [[30, 185], [DXN, 185], [RX, 185], [KX, 185]],
  terminals: [],
});

// The bridge as two dividers side by side, A and B their midpoints. The adjustable arm and the
// active gauge show no value: one is read off its dial, the other is the unknown.
const bridgeLayout = () => ({
  w: 330,
  h: 215,
  parts: [
    { el: 'V1', draw: 'battery', a: [30, 70], b: [30, 190], label: -1 },
    { el: 'R1', draw: 'resistor', a: [110, 42], b: [110, 102], label: -1 },
    { el: 'R3', draw: 'resistor', a: [110, 128], b: [110, 190], label: false },
    { el: 'RD', draw: 'resistor', a: [230, 42], b: [230, 102], label: -1 },
    { el: 'RG', draw: 'resistor', a: [230, 128], b: [230, 190], label: false },
  ],
  wires: [
    { pts: [[30, 70], [30, 30], [110, 30]], flow: [] },
    { pts: [[110, 30], [230, 30], [230, 42]], flow: [{ el: 'RD', sign: 1 }] },
    { pts: [[110, 30], [110, 42]], flow: [{ el: 'R1', sign: 1 }] },
    { pts: [[110, 102], [110, 115], [110, 128]], flow: [{ el: 'R3', sign: 1 }] },
    { pts: [[230, 102], [230, 115], [230, 128]], flow: [{ el: 'RG', sign: 1 }] },
    { pts: [[110, 115], [150, 115]], flow: [] },
    { pts: [[230, 115], [190, 115]], flow: [] },
  ],
  junctions: [[110, 30], [110, 115], [230, 115]],
  grounds: [[30, 190], [110, 190], [230, 190]],
  terminals: [{ at: [150, 115], text: 'A' }, { at: [190, 115], text: 'B' }],
});

// ---- Lesson 1: a thermistor in a divider ----
const thermCurve = () => ({
  x: [0, 60],
  y: [0, 36],
  axes: { x: 'T (°C)', y: 'R (kΩ)' },
  shapes: [
    plot((T) => ntcOhms(T) / 1000, 0, 60, { tone: 'accent', width: 3 }),
    { type: 'circle', at: [25, 10], tone: 'amber' },
    { type: 'text', at: [27, 12.5], text: '10 kΩ at 25 °C', anchor: 'start', tone: 'amber' },
  ],
});
const tCtl = { id: 'T', label: 'Temperature', min: 0, max: 60, step: 5, value: 25, unit: '°C' };
const rCtl = { id: 'r', label: 'R', min: 1000, max: 20000, step: 1000, value: 2000, unit: 'Ω' };
const thermSim = (readouts) => ({
  layout: dividerLayout(),
  controls: [tCtl, rCtl],
  build: (c) => thermDivider({ T: c.T, r: c.r }),
  ...(readouts ? { readouts: [{ label: 'Thermistor', unit: 'Ω', get: (s) => s.v.top / s.i.RT - s.v.out / s.i.RT }, { label: 'Vout', unit: 'V', get: (s) => s.v.out }] } : {}),
});
const THERM_TASKS = [{ T: 5, t: 2 }, { T: 35, t: 3 }, { T: 50, t: 4 }];
const vOutAt = (T, r) => (VS * r) / (r + ntcOhms(T));
const bestR = (T, t) => {
  let best = 1000;
  for (let r = 1000; r <= 20000; r += 1000) if (Math.abs(vOutAt(T, r) - t) < Math.abs(vOutAt(T, best) - t)) best = r;
  return best;
};

const thermLesson = {
  id: 'el-u5-l1',
  title: 'Thermistor in a divider',
  sources: [
    { title: `${MODEL}: Sensors`, where: '§2.4 Resistive sensors, §2.4.4 Temperature sensors (thermistors; negative temperature coefficient)', url: SENSORS },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>sensor</b> turns something physical into something electrical. A <b>thermistor</b> is a resistor whose resistance tracks temperature, and most kinds fall as they warm: a <b>negative temperature coefficient</b> (NTC). The chart shows the example thermistor this lesson uses: 10 kΩ at 25 °C, about 33.6 kΩ at 0 °C and 2.49 kΩ at 60 °C.',
      figure: { kind: 'scene', draw: thermCurve },
    },
    {
      type: 'sim',
      text: 'A microcontroller can’t read resistance, but it can read a voltage. Put the thermistor on top of a fixed resistor R across 5 V; V<sub>out</sub> is the voltage across R. At <b>25 °C</b>, set R so V<sub>out</sub> sits at mid-scale, <b>2.5 V</b>.',
      sim: thermSim(true),
      goal: {
        check: (s, c) => c.T === 25 && Math.abs(s.v.out - 2.5) < 0.01,
        done: 'R = 10 kΩ, equal to the thermistor at 25 °C, splits the 5 V evenly. Now move the temperature: warmer pushes V<sub>out</sub> up, colder pulls it down.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ T: pick(rng, [0, 40, 60]), r: pick(rng, [4700, 10000, 22000]) }),
      text: (v) => `At ${v.T} °C the example thermistor measures ${fmt(ntcOhms(v.T), 'Ω')}. It sits on top of a ${fmt(v.r, 'Ω')} resistor across 5 V. What is V<sub>out</sub> across the fixed resistor?`,
      unit: 'V',
      answer: (v) => vOutAt(v.T, v.r),
      hint: 'A divider: V<sub>out</sub> = 5 V × R / (R + R<sub>thermistor</sub>).',
      solution: (v) => [`V<sub>out</sub> = 5 V × ${fmt(v.r, 'Ω')} / (${fmt(v.r, 'Ω')} + ${fmt(ntcOhms(v.T), 'Ω')}) = <b>${fmt(vOutAt(v.T, v.r), 'V')}</b>.`],
    },
    {
      type: 'choice',
      text: 'In this divider, why does V<sub>out</sub> rise as the thermistor warms?',
      options: ['Its resistance falls, so it takes a smaller share of the 5 V', 'Its resistance rises, so more current flows', 'The fixed resistor heats up too', 'The supply voltage rises'],
      answer: 0,
      hint: 'NTC: negative temperature coefficient.',
      why: 'Warmer means less resistance on top. The two resistors share the 5 V in proportion to their resistance, so the fixed resistor’s share, V<sub>out</sub>, grows.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ r: pick(rng, [4700, 10000]), vo: pick(rng, [1.2, 2, 3.1, 3.8]) }),
      text: (v) => `The divider uses R = ${fmt(v.r, 'Ω')} and reads V<sub>out</sub> = ${v.vo} V. What is the thermistor’s resistance?`,
      unit: 'Ω',
      answer: (v) => (v.r * (VS - v.vo)) / v.vo,
      hint: 'The same current flows through both: the thermistor drops 5 V − V<sub>out</sub> while R drops V<sub>out</sub>.',
      solution: (v) => [
        `Current = ${v.vo} V / ${fmt(v.r, 'Ω')} = ${fmt(v.vo / v.r, 'A')}.`,
        `R<sub>thermistor</sub> = (5 V − ${v.vo} V) / ${fmt(v.vo / v.r, 'A')} = <b>${fmt((v.r * (VS - v.vo)) / v.vo, 'Ω')}</b>.`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, THERM_TASKS),
      text: (v) => `The readouts are hidden. Set the temperature to <b>${v.T} °C</b>, then pick R so V<sub>out</sub> = <b>${v.t} V</b> (within 0.1 V), and press Check.`,
      sim: thermSim(false),
      goal: { check: (s, c, v) => c.T === v.T && Math.abs(s.v.out - v.t) <= 0.1 },
      hint: 'Read the thermistor’s resistance at that temperature off the chart, then solve the divider for R.',
      solution: (v) => [
        `At ${v.T} °C the thermistor is ${fmt(ntcOhms(v.T), 'Ω')}. V<sub>out</sub> = ${v.t} V needs R = ${fmt(ntcOhms(v.T), 'Ω')} × ${v.t} / (5 − ${v.t}) = ${fmt((ntcOhms(v.T) * v.t) / (VS - v.t), 'Ω')}.`,
        `The nearest step, ${fmt(bestR(v.T, v.t), 'Ω')}, gives ${fmt(vOutAt(v.T, bestR(v.T, v.t)), 'V')}.`,
      ],
    },
  ],
};

// ---- Lesson 2: a light-sensing switch ----
const pCtl = { id: 'p', label: 'Light', min: 0, max: 100, step: 5, value: 60, unit: '%' };
const refCtl = { id: 'vref', label: 'V_ref', min: 0.5, max: 4.5, step: 0.25, value: 0.5, unit: 'V' };
const nightSim = (readouts) => ({
  layout: nightLayout(),
  controls: [pCtl, refCtl],
  build: (c) => nightLight({ p: c.p, vref: c.vref }),
  ...(readouts ? {
    readouts: [
      { label: 'Sensor voltage v_s', unit: 'V', get: (s) => s.v.s },
      { label: 'Lamp current', unit: 'A', get: (s) => s.i.D1 },
      { label: 'Switches at light', unit: '%', get: (s) => switchPoint(s.v.ref) },
    ],
  } : {}),
});
const SWITCH_TASKS = [{ t: 20, vref: 1 }, { t: 32, vref: 1.5 }, { t: 41, vref: 2 }];

const lightLesson = {
  id: 'el-u5-l2',
  title: 'A light-sensing switch',
  sources: [
    { title: `${MODEL}: Sensors`, where: '§2.4.3 Light sensors (a photocell’s resistance falls as more light strikes it)', url: SENSORS },
    { title: `${MODEL}: Comparators`, where: '§3.1 Differential amplification, §3.3 Practical applications (an open-loop amplifier saturates at a rail)', url: COMPARATOR },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>photocell</b> becomes less resistive as more light falls on it; this lesson’s example runs from 100 kΩ in the dark to 1 kΩ in full light. Over a 10 kΩ resistor it makes a voltage v<sub>s</sub> that rises with light. To turn that into on/off, use an op amp with <b>no feedback</b>: a <b>comparator</b>. Its gain is so large that the slightest difference between its inputs drives the output to a rail. Here the output goes to 5 V, lighting the lamp, when V<sub>ref</sub> on the + input is above v<sub>s</sub> on the − input: when it’s darker than the set point.',
      figure: { layout: nightLayout(), build: () => nightLight({ p: 10, vref: 1.5 }) },
    },
    {
      type: 'sim',
      text: 'Set V<sub>ref</sub> so the lamp turns on when the light drops below about <b>30 %</b> (between 25 and 35 %). Slide the light up and down to test it.',
      sim: nightSim(true),
      goal: {
        check: (s) => { const p = switchPoint(s.v.ref); return p >= 25 && p <= 35; },
        done: 'Below the switch point v<sub>s</sub> falls under V<sub>ref</sub>, the comparator’s output jumps to 5 V and the lamp lights. Above it the output sits at 0 V. There is no in-between.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ p: pick(rng, [0, 25, 50, 75, 100]), r: pick(rng, [10000, 22000]) }),
      text: (v) => `At ${v.p} % light the photocell measures ${fmt(cellOhms(v.p), 'Ω')}. It sits on top of ${fmt(v.r, 'Ω')} across 5 V. What is v<sub>s</sub>, the voltage across the ${fmt(v.r, 'Ω')} resistor?`,
      unit: 'V',
      answer: (v) => (VS * v.r) / (v.r + cellOhms(v.p)),
      hint: 'A divider: v<sub>s</sub> = 5 V × R / (R + R<sub>photocell</sub>).',
      solution: (v) => [`v<sub>s</sub> = 5 V × ${fmt(v.r, 'Ω')} / (${fmt(v.r, 'Ω')} + ${fmt(cellOhms(v.p), 'Ω')}) = <b>${fmt((VS * v.r) / (v.r + cellOhms(v.p)), 'V')}</b>.`],
    },
    {
      type: 'choice',
      text: 'You want the lamp to wait for <b>deeper</b> darkness before it switches on. Which way do you move V<sub>ref</sub>?',
      options: ['Lower', 'Higher', 'It doesn’t matter', 'Remove it and ground the + input'],
      answer: 0,
      hint: 'Darker means a lower v<sub>s</sub>. The lamp lights once v<sub>s</sub> falls below V<sub>ref</sub>.',
      why: 'With a lower V<sub>ref</sub>, v<sub>s</sub> has to fall further, so the room has to get darker, before the comparator flips.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vref: pick(rng, [1, 2, 2.5, 3.5]) }),
      text: (v) => `With the photocell over 10 kΩ across 5 V and V<sub>ref</sub> = ${v.vref} V, at what photocell resistance does the lamp switch?`,
      unit: 'Ω',
      answer: (v) => RLOW * (VS / v.vref - 1),
      hint: 'It switches when v<sub>s</sub> = V<sub>ref</sub>. The 10 kΩ then drops V<sub>ref</sub> and the photocell drops the rest.',
      solution: (v) => [
        `At the switch point the current is ${v.vref} V / 10 kΩ = ${fmt(v.vref / RLOW, 'A')}.`,
        `R<sub>photocell</sub> = (5 V − ${v.vref} V) / ${fmt(v.vref / RLOW, 'A')} = <b>${fmt(RLOW * (VS / v.vref - 1), 'Ω')}</b>.`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, SWITCH_TASKS),
      text: (v) => `The readouts are hidden. Set V<sub>ref</sub> so the lamp switches at about <b>${v.t} % light</b> (within 2 %), then press Check.`,
      sim: nightSim(false),
      goal: { check: (s, c, v) => Math.abs(switchPoint(s.v.ref) - v.t) <= 2 },
      hint: 'Find the photocell resistance at that light level from the explain step’s range, then the v<sub>s</sub> it gives: that is V<sub>ref</sub>.',
      solution: (v) => [
        `At ${v.t} % light the photocell is about ${fmt(cellOhms(v.t), 'Ω')}, so v<sub>s</sub> = 5 V × 10 kΩ / (10 kΩ + ${fmt(cellOhms(v.t), 'Ω')}) = ${fmt((VS * RLOW) / (RLOW + cellOhms(v.t)), 'V')}.`,
        `V<sub>ref</sub> = ${v.vref} V is the nearest step: it switches at ${formatValue(switchPoint(v.vref), '%')}.`,
      ],
    },
  ],
};

// ---- Lesson 3: bridges for small changes ----
const dialCtl = (value) => ({ id: 'dial', label: 'Dial (R_A − 350 Ω)', min: -5, max: 5, step: 0.25, value, unit: 'Ω' });
const outReadout = { label: 'Output B − A', unit: 'V', get: bridgeOut };
const GAUGE = 351.5;
const NULL_TASKS = [347.5, 352, 353.75];

const bridgeLesson = {
  id: 'el-u5-l3',
  title: 'Bridges for small changes',
  sources: [
    { title: LIEC1, where: 'ch. 9, “Strain gauges” (stretching raises resistance; the quarter-bridge; a dummy gauge cancels temperature)', url: DC9 },
    { title: LIEC1, where: 'ch. 8, “Bridge circuits” (the Wheatstone bridge balances when its ratios match, whatever the supply)', url: DC8 },
    { title: `${MODEL}: Sensors`, where: '§2.4.2 Strain sensors', url: SENSORS },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>strain gauge</b> is a thin conductor glued to a part: stretch the part and the gauge gets longer and thinner, so its resistance rises, but only by a tiny amount. In a divider that gives 2.5 V, the change is a few millivolts riding on 2.5 V. A <b>Wheatstone bridge</b> sets a second divider beside the first and measures between their midpoints, A and B. When the two dividers’ ratios match, it is <b>balanced</b>: A and B sit at the same voltage, and the output is 0 V whatever the supply.',
      figure: { layout: bridgeLayout(), build: () => bridge({ rg: 350, r3: 350 }) },
    },
    {
      type: 'sim',
      text: 'The active gauge (bottom right) has an unknown resistance. The adjustable arm R<sub>A</sub> (bottom left) has a dial reading how far it is above 350 Ω. Turn the dial until the bridge <b>balances</b> (output under 0.05 mV).',
      sim: { layout: bridgeLayout(), controls: [dialCtl(-5)], build: (c) => bridge({ rg: GAUGE, r3: RB + c.dial }), readouts: [outReadout] },
      goal: {
        check: (s) => Math.abs(bridgeOut(s)) < 5e-5,
        done: 'Balanced at +1.5 Ω: R<sub>A</sub> / 350 Ω now equals R<sub>gauge</sub> / 350 Ω, so the gauge is 351.5 Ω. You read it off the dial; the meter only had to find zero.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ R: pick(rng, [120, 350, 1000]), dR: pick(rng, [0.24, 0.7, 2]), V: pick(rng, [5, 10]) }),
      text: (v) => `A bridge of four ${v.R} Ω arms runs from ${v.V} V. The active gauge (bottom right) is stretched by ${v.dR} Ω. What is the output B − A?`,
      unit: 'V',
      answer: (v) => bridgeExact(v.V, v.R, v.dR),
      hint: 'B is a divider with the gauge at the bottom; A is exactly half the supply. Subtract.',
      solution: (v) => [
        `B = ${v.V} V × ${v.R + v.dR} Ω / ${2 * v.R + v.dR} Ω = ${formatValue((v.V * (v.R + v.dR)) / (2 * v.R + v.dR), 'V')}; A = ${v.V / 2} V.`,
        `B − A = <b>${fmt(bridgeExact(v.V, v.R, v.dR), 'V')}</b>, close to V × ΔR / (4R) = ${fmt((v.V * v.dR) / (4 * v.R), 'V')} for small changes.`,
      ],
    },
    {
      type: 'sim',
      text: 'Temperature changes a gauge’s resistance too, and that would read as strain. So the top-right arm is a <b>dummy gauge</b>: the same kind of gauge, on the same part, but mounted where it isn’t stretched. Here both gauges change 0.4 % per °C. Strain the gauge to show <b>2.5 mV</b> while the part is at least 20 °C warmer, then switch the dummy off and see why it’s there.',
      sim: {
        layout: bridgeLayout(),
        controls: [
          { id: 'dR', label: 'Strain ΔR', min: 0, max: 2, step: 0.1, value: 0, unit: 'Ω' },
          { id: 'temp', label: 'Warmer by', min: 0, max: 40, step: 5, value: 0, unit: '°C' },
          { type: 'toggle', id: 'dummy', label: 'Dummy gauge', value: true },
        ],
        build: (c) => bridge({ rg: RB + c.dR, temp: c.temp, dummy: c.dummy }),
        readouts: [{ label: 'V at B (one divider)', unit: 'V', get: (s) => s.v.B }, outReadout],
      },
      goal: {
        check: (s, c) => c.dummy && c.temp >= 20 && Math.abs(bridgeOut(s) - 0.0025) < 5e-5,
        done: 'ΔR = 0.7 Ω reads 2.50 mV however warm the part is: heat changes both gauges by the same fraction, so their ratio, and B, stay put. Without the dummy, 20 °C alone shifts the output by about 96 mV, far more than the strain.',
      },
    },
    {
      type: 'choice',
      text: 'Why is the dummy gauge mounted on the same part, but where it isn’t stretched?',
      options: ['So it changes with temperature exactly as the active gauge does, but not with strain', 'So it doubles the strain signal', 'So the bridge draws less current', 'So the bridge balances at a higher voltage'],
      answer: 0,
      hint: 'What changes both gauges equally, and what changes only one?',
      why: 'Sharing the part means sharing its temperature, so both gauges drift together and their ratio holds. Only the active gauge is stretched, so only strain unbalances the bridge.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ g: pick(rng, NULL_TASKS) }),
      text: () => 'The readout is hidden and a new gauge is fitted. Balance the bridge with the dial, then press Check.',
      sim: { layout: bridgeLayout(), controls: [dialCtl(0)], build: (c, v) => bridge({ rg: v?.g ?? RB, r3: RB + c.dial }) },
      goal: { check: (s) => Math.abs(bridgeOut(s)) < 5e-5 },
      hint: 'Balance means R<sub>A</sub> equals the gauge. If B is above A, the gauge is the larger: raise the dial.',
      solution: (v) => [`The gauge is ${v.g} Ω, so the dial must read ${minus(v.g - RB)} Ω.`],
    },
  ],
};

export default { id: 'el-u5', title: 'Sensors', lessons: [thermLesson, lightLesson, bridgeLesson] };
