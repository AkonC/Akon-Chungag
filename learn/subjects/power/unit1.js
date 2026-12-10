// Power Electronics, Unit 1: power and efficiency; linear vs switching regulators; the
// buck converter's duty cycle.
import { formatSI as fmt } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const MODEL = 'Kuphaldt, Modular Electronics Learning Project: DC-DC Converters';
const MODEL_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_dc2dc.pdf';
const FIORE = 'Fiore, Operational Amplifiers & Linear Integrated Circuits: Theory and Application';
const FIORE_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Operational_Amplifiers_and_Linear_Integrated_Circuits_-_Theory_and_Application_(Fiore)/08%3A_Voltage_Regulation/';

const r1 = (x) => Math.round(x * 10) / 10;
const r3 = (x) => Math.round(x * 1000) / 1000;

// ---- Lesson 1: power and efficiency ----
// A 12 V source feeds a load through 1 Ω of wiring; the wiring's heat is the loss.
const VS = 12, RLOSS = 1;
const lossLayout = () => {
  const L = 85, R = 215, T = 40, B = 160;
  return {
    w: 300,
    h: 190,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, T + 15], b: [L, B - 15], label: 1 },
      { el: 'RW', draw: 'resistor', a: [L + 30, T], b: [R - 30, T], label: -1 },
      { el: 'RL', draw: 'resistor', a: [R, T + 20], b: [R, B - 20], label: -1 },
    ],
    wires: [
      { pts: [[L, T + 15], [L, T], [L + 30, T]], flow: [{ el: 'RL', sign: 1 }] },
      { pts: [[R - 30, T], [R, T], [R, T + 20]], flow: [{ el: 'RL', sign: 1 }] },
      { pts: [[R, B - 20], [R, B], [L, B], [L, B - 15]], flow: [{ el: 'RL', sign: 1 }] },
    ],
  };
};
const lossCircuit = (rl) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: VS },
    { id: 'RW', type: 'R', n1: 'a', n2: 'b', value: RLOSS },
    { id: 'RL', type: 'R', n1: 'b', n2: 'gnd', value: rl },
  ],
});
const pin = (s) => VS * s.i.RL;
const pout = (s) => s.p.RL;
const powerReadouts = [
  { label: 'Pin', unit: 'W', get: pin },
  { label: 'Pout', unit: 'W', get: pout },
  { label: 'Efficiency', unit: '%', get: (s) => (100 * pout(s)) / pin(s) },
];
const loadSlider = (value) => [{ id: 'rl', label: 'Load', min: 1, max: 40, step: 1, value, unit: 'Ω' }];
const BANDS = [[25, 30], [10, 13], [5, 7]]; // load-power targets, W

const efficiency = {
  id: 'power-u1-l1',
  title: 'Power and efficiency',
  sources: [{ title: MODEL, where: '§3.1 Matching source and load voltages (efficiency)', url: MODEL_URL }],
  steps: [
    {
      type: 'explain',
      text: 'Every converter, cable and regulator turns some of the power it handles into heat. <b>Efficiency</b> is the share that reaches the load: <b>η = P<sub>out</sub> / P<sub>in</sub></b>. Here a 12 V source feeds a load through wiring with 1 Ω of resistance; the wiring’s heat is the loss.',
      figure: { layout: lossLayout(), build: () => lossCircuit(2) },
    },
    {
      type: 'sim',
      text: 'Change the load until the efficiency is <b>over 90 %</b>.',
      sim: { layout: lossLayout(), controls: loadSlider(2), build: (c) => lossCircuit(c.rl), readouts: powerReadouts },
      goal: { check: (s) => pout(s) / pin(s) > 0.9, done: 'Above 9 Ω, the wiring’s 1 Ω takes under a tenth of the voltage, so under a tenth of the power. But notice P<sub>out</sub> also fell: high efficiency and high power aren’t the same goal.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ pin: pick(rng, [40, 80, 120, 250]), eta: pick(rng, [0.6, 0.75, 0.85, 0.92]) }),
      text: (v) => `A power supply draws ${v.pin} W and delivers ${r1(v.pin * v.eta)} W to its load. What is its efficiency, in percent?`,
      unit: '%',
      answer: (v) => 100 * v.eta,
      hint: 'η = P<sub>out</sub> / P<sub>in</sub>, times 100 for percent.',
      solution: (v) => [`η = ${r1(v.pin * v.eta)} / ${v.pin} = ${r3(v.eta)} = <b>${r1(100 * v.eta)} %</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ pout: pick(rng, [10, 24, 60, 100]), eta: pick(rng, [0.8, 0.9, 0.95]) }),
      text: (v) => `A converter delivers ${v.pout} W at ${Math.round(v.eta * 100)} % efficiency. How much power does it turn into heat?`,
      unit: 'W',
      answer: (v) => v.pout / v.eta - v.pout,
      hint: 'First find P<sub>in</sub> = P<sub>out</sub> / η; the loss is the difference.',
      solution: (v) => [`P<sub>in</sub> = ${v.pout} / ${v.eta} = ${fmt(v.pout / v.eta, 'W')}.`, `Loss = ${fmt(v.pout / v.eta, 'W')} − ${v.pout} W = <b>${fmt(v.pout / v.eta - v.pout, 'W')}</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ b: pick(rng, [0, 1, 2]) }),
      text: (v) => `The readouts are hidden. Set the load so it receives between <b>${BANDS[v.b][0]} and ${BANDS[v.b][1]} W</b>, then press Check.`,
      sim: { layout: lossLayout(), controls: loadSlider(1), build: (c) => lossCircuit(c.rl) },
      goal: { check: (s, c, v) => pout(s) >= BANDS[v.b][0] && pout(s) <= BANDS[v.b][1] },
      hint: 'I = 12 V / (1 Ω + R<sub>L</sub>), and P<sub>out</sub> = I² R<sub>L</sub>. Try a few loads.',
      solution: (v) => [`For example R<sub>L</sub> = ${[3, 10, 20][v.b]} Ω: I = ${fmt(12 / (1 + [3, 10, 20][v.b]), 'A')}, P<sub>out</sub> = ${fmt((144 * [3, 10, 20][v.b]) / (1 + [3, 10, 20][v.b]) ** 2, 'W')}.`],
    },
  ],
};

// ---- Lesson 2: linear vs switching regulators ----
// Both deliver 5 V at 1 A. The linear one passes the full load current, so Pin = Vin × 1 A.
// The switching one is given a fixed 90 % efficiency, a typical modern figure.
const VOUT = 5, IOUT = 1, ETA_SW = 0.9;
const lin = (vin) => ({ pin: vin * IOUT, pout: VOUT * IOUT, loss: (vin - VOUT) * IOUT });
const sw = () => ({ pin: (VOUT * IOUT) / ETA_SW, pout: VOUT * IOUT, loss: (VOUT * IOUT) / ETA_SW - VOUT * IOUT });
function barsScene(vin) {
  const shapes = [];
  const group = (x0, name, b) => {
    const bar = (dx, h, tone, text) => {
      shapes.push({ type: 'rect', from: [x0 + dx, 0], to: [x0 + dx + 0.8, h], tone });
      shapes.push({ type: 'text', at: [x0 + dx + 0.4, h + 0.6], text: `${r1(h)} W`, anchor: 'middle', tone });
      shapes.push({ type: 'text', at: [x0 + dx + 0.4, -2.6], text, anchor: 'middle', tone: 'muted' });
    };
    bar(0, b.pin, 'accent', 'in');
    bar(1, b.pout, 'right', 'out');
    bar(2, b.loss, 'wrong', 'heat');
    shapes.push({ type: 'text', at: [x0 + 1.4, 28], text: name, anchor: 'middle' });
  };
  group(0.5, 'Linear', lin(vin));
  group(4.6, 'Switching', sw());
  return { x: [0, 8.5], y: [-3.6, 30], aspect: 1.25, axes: null, grid: false, shapes };
}
const vinSlider = (value) => [{ id: 'vin', label: 'Input voltage', min: 6, max: 24, step: 0.5, value, unit: 'V' }];
const regSim = { kind: 'scene', compute: (c) => ({ ...lin(c.vin), eta: VOUT / c.vin }), draw: (c) => barsScene(c.vin) };
const ETAS = [50, 40, 25];

const regulators = {
  id: 'power-u1-l2',
  title: 'Linear vs switching regulators',
  sources: [
    { title: FIORE, where: '§8.3 Linear Regulators', url: `${FIORE_URL}8.03%3A_Linear_Regulators` },
    { title: FIORE, where: '§8.4 Switching Regulators', url: `${FIORE_URL}8.04%3A_Switching_Regulators` },
    { title: MODEL, where: '§3.1 Matching source and load voltages (linear vs switching regulators)', url: MODEL_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `A <b>regulator</b> holds its output steady, here at ${VOUT} V for a ${IOUT} A load. A <b>linear</b> regulator does it with a transistor that drops the extra voltage while carrying the full load current, so it draws the same ${IOUT} A from the input. Its efficiency is about <b>V<sub>out</sub> / V<sub>in</sub></b>. A <b>switching</b> regulator chops the input instead; we assume it runs at ${ETA_SW * 100} %, typical for a modern one.`,
      figure: { kind: 'scene', draw: () => barsScene(12) },
    },
    {
      type: 'sim',
      text: 'Raise the input voltage until the linear regulator turns <b>more power into heat than it delivers</b>.',
      sim: { ...regSim, controls: vinSlider(6), readouts: [{ label: 'Linear efficiency', unit: '%', get: (s) => 100 * s.eta }, { label: 'Linear heat', unit: 'W', get: (s) => s.loss }] },
      goal: { check: (s) => s.loss > s.pout, done: `Past 10 V the linear regulator burns more than it delivers. The switcher’s heat stays at ${r1(sw().loss)} W whatever the input.` },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vin: pick(rng, [9, 12, 15]), vout: pick(rng, [3.3, 5]), i: pick(rng, [0.5, 1, 2]) }),
      text: (v) => `A linear regulator makes ${v.vout} V from ${v.vin} V for a ${v.i} A load. How much power does it turn into heat?`,
      unit: 'W',
      answer: (v) => (v.vin - v.vout) * v.i,
      hint: 'It drops V<sub>in</sub> − V<sub>out</sub> while carrying the load current.',
      solution: (v) => [`(${v.vin} − ${v.vout}) V × ${v.i} A = <b>${fmt((v.vin - v.vout) * v.i, 'W')}</b>.`],
    },
    {
      type: 'choice',
      text: 'Where does a linear regulator’s lost power go?',
      options: ['Heat in its pass transistor', 'Back into the source', 'Into the load as extra voltage', 'Nowhere: a regulator loses nothing'],
      answer: 0,
      hint: 'The transistor has a large voltage across it and the full current through it.',
      why: 'The pass transistor works in its linear region, with both a sizable voltage and the full load current at once. Their product is dissipated as heat, which is why linear regulators often need heat sinks.',
    },
    {
      type: 'choice',
      text: 'When is a linear regulator a sensible choice?',
      options: ['When the input is only a little above the output', 'When the input is far above the output', 'When the load draws a lot of current', 'Never: switching is always better'],
      answer: 0,
      hint: 'Its efficiency is about V<sub>out</sub> / V<sub>in</sub>.',
      why: 'With a small input-output difference, little voltage is dropped, so little power is lost. Linear regulators are also simpler and quieter than switching ones, which is why low-dropout (LDO) types exist.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ eta: pick(rng, ETAS) }),
      text: (v) => `The readouts are hidden. Set the input so the linear regulator runs at <b>${v.eta} %</b> efficiency, then press Check.`,
      sim: { ...regSim, controls: vinSlider(6) },
      goal: { check: (s, c, v) => Math.abs(100 * s.eta - v.eta) <= 1 },
      hint: `η ≈ ${VOUT} V / V<sub>in</sub>.`,
      solution: (v) => [`V<sub>in</sub> = ${VOUT} V / ${v.eta / 100} = <b>${r1(VOUT / (v.eta / 100))} V</b>.`],
    },
  ],
};

// ---- Lesson 3: the buck converter ----
function pwmScene(d, vin) {
  const pts = [];
  for (let k = 0; k < 3; k += 1) {
    if (d > 0) pts.push([k, 0], [k, vin], [k + d, vin], [k + d, 0]);
    else pts.push([k, 0]);
    pts.push([k + 1, 0]);
  }
  const avg = d * vin;
  return {
    x: [0, 3],
    y: [-1, 26],
    aspect: 1.6,
    axes: { x: 'periods', y: 'V' },
    shapes: [
      { type: 'polyline', points: pts, tone: 'accent' },
      { type: 'line', from: [0, avg], to: [3, avg], tone: 'amber', width: 2.5, dash: true },
      { type: 'text', at: [2.95, avg + 0.8], text: `average ${r1(avg)} V`, anchor: 'end', tone: 'amber' },
    ],
  };
}
const dSlider = (value) => [{ id: 'd', label: 'Duty cycle D', min: 0, max: 1, step: 0.05, value, unit: '' }];
const buckSim = (vin) => ({ kind: 'scene', compute: (c) => ({ d: c.d, vout: c.d * vin }), draw: (c) => pwmScene(c.d, vin) });
// The task's input voltage comes from the generated values.
const buckTaskSim = {
  kind: 'scene',
  compute: (c, v) => ({ d: c.d, vout: c.d * v.t.vin }),
  draw: (c, v) => pwmScene(c.d, v.t.vin),
  controls: dSlider(0.5),
};
const TASKS = [{ vin: 24, vout: 6 }, { vin: 24, vout: 18 }, { vin: 12, vout: 9 }, { vin: 20, vout: 5 }];

const buck = {
  id: 'power-u1-l3',
  title: 'The buck converter',
  sources: [
    { title: MODEL, where: '§3.4 Simple step-down converter, §3.5 Buck converter (PWM duty cycle, V_load = D · V_source)', url: MODEL_URL },
    { title: FIORE, where: '§8.4 Switching Regulators (why switching wastes little power)', url: `${FIORE_URL}8.04%3A_Switching_Regulators` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>buck converter</b> lowers a DC voltage by switching a transistor fully on and fully off, often tens of thousands of times a second. The switched voltage jumps between V<sub>in</sub> and 0; an inductor and capacitor smooth it to its <b>average</b>. The fraction of each period the switch is on is the <b>duty cycle D</b>, and ideally <b>V<sub>out</sub> = D · V<sub>in</sub></b>.',
      figure: { kind: 'scene', draw: () => pwmScene(0.5, 12) },
    },
    {
      type: 'sim',
      text: 'Make <b>3 V</b> from a 12 V input.',
      sim: { ...buckSim(12), controls: dSlider(0.5), readouts: [{ label: 'Vout', unit: 'V', get: (s) => s.vout }] },
      goal: { check: (s) => Math.abs(s.vout - 3) < 0.01, done: 'D = 0.25: on a quarter of the time, so the average is a quarter of 12 V.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vin: pick(rng, [12, 24, 48]), d: pick(rng, [0.25, 0.4, 0.5, 0.6]) }),
      text: (v) => `An ideal buck converter runs from ${v.vin} V at a duty cycle of ${v.d}. What is V<sub>out</sub>?`,
      unit: 'V',
      answer: (v) => v.vin * v.d,
      hint: 'V<sub>out</sub> = D · V<sub>in</sub>.',
      solution: (v) => [`${v.d} × ${v.vin} V = <b>${fmt(v.vin * v.d, 'V')}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vin: pick(rng, [12, 24]), vout: pick(rng, [3.3, 5, 9]) }),
      text: (v) => `What duty cycle makes ${v.vout} V from ${v.vin} V? Give D as a fraction between 0 and 1.`,
      unit: '',
      answer: (v) => v.vout / v.vin,
      hint: 'D = V<sub>out</sub> / V<sub>in</sub>.',
      solution: (v) => [`D = ${v.vout} / ${v.vin} = <b>${r3(v.vout / v.vin)}</b>.`],
    },
    {
      type: 'choice',
      text: 'Why does the switching transistor waste so little power compared with a linear regulator’s?',
      options: [
        'Off, no current flows through it; on, almost no voltage is across it',
        'It runs at a lower current than the load',
        'Its heat goes back into the input',
        'It only switches when the load needs power',
      ],
      answer: 0,
      hint: 'Power is voltage times current.',
      why: 'A switch’s loss is its voltage times its current. Off, the current is zero; on, the voltage across it is tiny. Only during the brief moment of switching are both large.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, TASKS) }),
      text: (v) => `The readout is hidden. This converter runs from <b>${v.t.vin} V</b>. Set D to make <b>${v.t.vout} V</b>, then press Check.`,
      sim: buckTaskSim,
      goal: { check: (s, c, v) => Math.abs(s.vout - v.t.vout) < 0.01 },
      hint: 'D = V<sub>out</sub> / V<sub>in</sub>.',
      solution: (v) => [`D = ${v.t.vout} / ${v.t.vin} = <b>${v.t.vout / v.t.vin}</b>.`],
    },
  ],
};

export default {
  id: 'power-u1',
  title: 'Power & converters',
  lessons: [efficiency, regulators, buck],
};
