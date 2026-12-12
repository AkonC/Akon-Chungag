// Electronics, Unit 3: the BJT as a switch for an LED, sizing its base resistor, and the
// flyback diode that protects it when it switches a coil (a relay or a robot car's motor).
import { formatSI as fmt, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const FIORE = 'Fiore, Semiconductor Devices: Theory and Application';
const FIORE_CH4 = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/04%3A_Bipolar_Junction_Transistors_(BJTs)/';
const FIORE_42 = `${FIORE_CH4}4.2%3A_The_Bipolar_Junction_Transistor`;
const FIORE_47 = `${FIORE_CH4}4.7%3A_BJT_Switching_and_Driver_Applications`;
const LIEC1 = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC3 = 'Kuphaldt, Lessons In Electric Circuits, Vol. III (Semiconductors)';
const SEMI3_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI_3.html';
const SEMI4_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI_4.html';
const DC16_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_16.html';

const VCC = 9, RC = 470, RED = 1.8; // red LED as in unit 2
const VSAT = 0.2; // V_CE when saturated, the solver's default

// ---- Lessons 1 and 2: an npn switch for an LED ----
// V_CC → R_C → red LED → collector; V_in → R_B → base; emitter to ground.
export const ledSwitch = ({ vin = 3.3, rb = 10000, beta = 100 }) => ({
  elements: [
    { id: 'VCC', type: 'V', n1: 'vcc', n2: 'gnd', value: VCC },
    { id: 'RC', type: 'R', n1: 'vcc', n2: 'k', value: RC },
    { id: 'D1', type: 'D', n1: 'k', n2: 'c', vf: RED },
    { id: 'VIN', type: 'V', n1: 'in', n2: 'gnd', value: vin },
    { id: 'RB', type: 'R', n1: 'in', n2: 'b', value: rb },
    { id: 'Q1', type: 'Q', c: 'c', b: 'b', e: 'gnd', beta },
  ],
});

// Input on the left into R_B and the base; R_C and the LED stacked above the collector;
// V_CC on the right; the emitter's current splits along the ground rail back to each source.
const switchLayout = () => {
  const X = 182, G = 225; // collector/emitter column, ground rail
  const rc = [{ el: 'RC', sign: 1 }], rb = [{ el: 'RB', sign: 1 }];
  return {
    w: 300,
    h: 250,
    parts: [
      { el: 'VIN', draw: 'battery', a: [70, 160], b: [70, 210], label: 1 },
      { el: 'RB', draw: 'resistor', a: [85, 160], b: [135, 160], label: -1 },
      { el: 'Q1', draw: 'npn', at: [170, 160] },
      { el: 'RC', draw: 'resistor', a: [X, 22], b: [X, 70], label: -1 },
      { el: 'D1', draw: 'led', a: [X, 76], b: [X, 124], label: -1, text: 'red' },
      { el: 'VCC', draw: 'battery', a: [270, 60], b: [270, 200], label: 1 },
    ],
    wires: [
      { pts: [[70, 160], [85, 160]], flow: rb },
      { pts: [[135, 160], [140, 160]], flow: rb },
      { pts: [[270, 60], [270, 16], [X, 16], [X, 22]], flow: rc },
      { pts: [[X, 70], [X, 76]], flow: rc },
      { pts: [[X, 124], [X, 128]], flow: rc },
      { pts: [[X, 192], [X, G]], flow: [{ el: 'Q1', sign: 1 }, { el: 'Q1.b', sign: 1 }] },
      { pts: [[X, G], [70, G], [70, 210]], flow: [{ el: 'Q1.b', sign: 1 }] },
      { pts: [[X, G], [270, G], [270, 200]], flow: [{ el: 'Q1', sign: 1 }] },
    ],
    junctions: [[X, G]],
    grounds: [[X, G]],
  };
};

const switchReadouts = [
  { label: 'Base current', unit: 'A', get: (s) => s.i['Q1.b'] },
  { label: 'LED (collector) current', unit: 'A', get: (s) => s.i.Q1 },
  { label: 'Collector to emitter', unit: 'V', get: (s) => s.vd.Q1 },
];
const icSat = (vcc, vled, rc) => (vcc - vled - VSAT) / rc;
const vinSim = {
  layout: switchLayout(),
  controls: [{ id: 'vin', label: 'Input voltage', min: 0, max: 4, step: 0.1, value: 0, unit: 'V' }],
  build: (c) => ledSwitch({ vin: c.vin }),
  readouts: switchReadouts,
};

const theSwitch = {
  id: 'el-u3-l1',
  title: 'The transistor switch',
  sources: [
    { title: FIORE, where: '§4.7 BJT Switching and Driver Applications', url: FIORE_47 },
    { title: LIEC3, where: 'ch. 4, “Introduction”, “The transistor as a switch”', url: SEMI4_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A microcontroller pin can only supply a few milliamps, so it drives an LED or motor through a <b>transistor</b>. In this npn BJT a small <b>base</b> current lets a much bigger <b>collector</b> current flow down to the <b>emitter</b>. With no base current it is <b>cut off</b>: an open switch. With plenty, it is <b>saturated</b>: a closed switch with only about 0.2 V across it, and the load sets the current.',
      figure: { layout: switchLayout(), build: () => ledSwitch({ vin: 3.3 }) },
    },
    {
      type: 'sim',
      text: 'Our transistor has a current gain β = 100. Raise the input <b>V<sub>in</sub></b> until the LED is fully on: the collector current stops growing and V<sub>CE</sub> drops to 0.2 V.',
      sim: vinSim,
      goal: {
        check: (s) => s.mode.Q1 === 'saturation',
        done: 'Saturated from about 2.2 V up. The LED current is now set by the supply, the LED and R<sub>C</sub>: (9 − 1.8 − 0.2) V / 470 Ω = 14.9 mA. More base current changes nothing.',
      },
    },
    {
      type: 'choice',
      text: 'At V<sub>in</sub> = 1.5 V the LED glows dimly with 8 mA, and V<sub>CE</sub> is 3.4 V. What state is the transistor in?',
      options: [
        'Active: half on, with I<sub>C</sub> = β·I<sub>B</sub>, which a switch should avoid',
        'Saturated',
        'Cut off',
        'Broken down',
      ],
      answer: 0,
      hint: 'Check whether I<sub>C</sub> still follows the base current.',
      why: 'Between off and fully on, I<sub>C</sub> = β·I<sub>B</sub> = 100 × 0.08 mA = 8 mA, and the transistor drops several volts while carrying it, so it wastes power as heat. A switch should be either cut off or saturated.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vin: pick(rng, [3.3, 5]), rb: pick(rng, [1500, 2200, 6800]) }),
      text: (v) => `A ${v.vin} V logic output drives a transistor’s base through R<sub>B</sub> = ${fmt(v.rb, 'Ω')}. Taking V<sub>BE</sub> = 0.7 V, what base current flows?`,
      answer: (v) => (v.vin - 0.7) / v.rb,
      unit: 'A',
      hint: 'R<sub>B</sub> takes whatever the base–emitter junction doesn’t: V<sub>in</sub> − 0.7 V.',
      solution: (v) => [`I<sub>B</sub> = (${v.vin} − 0.7) V / ${fmt(v.rb, 'Ω')} = <b>${fmt((v.vin - 0.7) / v.rb, 'A')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vcc: pick(rng, [5, 9, 12]), led: pick(rng, [{ name: 'red', vf: 1.8 }, { name: 'blue', vf: 3.2 }]), rc: pick(rng, [220, 470, 680]) }),
      text: (v) => `A saturated switch lights a ${v.led.name} LED (${fmt(v.led.vf, 'V')}) from ${fmt(v.vcc, 'V')} through R<sub>C</sub> = ${fmt(v.rc, 'Ω')}. With V<sub>CE(sat)</sub> = 0.2 V, what is the LED current?`,
      answer: (v) => icSat(v.vcc, v.led.vf, v.rc),
      unit: 'A',
      hint: 'KVL down the collector side: V<sub>CC</sub> = I·R<sub>C</sub> + V<sub>LED</sub> + V<sub>CE(sat)</sub>.',
      solution: (v) => [`I<sub>C(sat)</sub> = (${v.vcc} − ${v.led.vf} − 0.2) V / ${fmt(v.rc, 'Ω')} = <b>${fmt(icSat(v.vcc, v.led.vf, v.rc), 'A')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ target: pick(rng, [5e-3, 8e-3, 12e-3]) }),
      text: (v) => `Set V<sub>in</sub> so the transistor is half on and the LED carries <b>${fmt(v.target, 'A')}</b>, then press Check.`,
      sim: vinSim,
      goal: { check: (s, c, v) => near(s.i.Q1, v.target) },
      hint: 'In the active region I<sub>C</sub> = 100 × (V<sub>in</sub> − 0.7) / 10 kΩ, which is 10 mA for every volt above 0.7 V.',
      solution: (v) => [`V<sub>in</sub> − 0.7 = ${fmt(v.target, 'A')} / 10 mA per V, so V<sub>in</sub> = <b>${fmt(0.7 + v.target / 0.01, 'V')}</b>`],
    },
  ],
};

// ---- Lesson 2: sizing R_B ----
const rbSim = {
  layout: switchLayout(),
  controls: [
    { id: 'rb', label: 'Base resistor', min: 500, max: 20000, step: 500, value: 20000, unit: 'Ω' },
    { type: 'toggle', id: 'low', label: 'Low-β part (β = 50)', value: false },
  ],
  build: (c) => ledSwitch({ vin: 3.3, rb: c.rb, beta: c.low ? 50 : 100 }),
  readouts: [
    ...switchReadouts,
    { label: 'Collector ÷ base current', unit: '', get: (s) => s.i.Q1 / s.i['Q1.b'] },
  ],
};

const baseResistor = {
  id: 'el-u3-l2',
  title: 'Sizing the base resistor',
  sources: [
    { title: FIORE, where: '§4.7.1 The Saturating Switch', url: FIORE_47 },
    { title: FIORE, where: '§4.2 The Bipolar Junction Transistor (β)', url: FIORE_42 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'β is not a fixed number: two transistors of the same type can differ a lot. A switch has to <b>saturate even with the lowest β</b> the part might have. A common rule is to give it a base current of about <b>a tenth of the collector current</b>, I<sub>C(sat)</sub> / I<sub>B</sub> ≈ 10, far below any real β, so it is driven <b>hard</b> into saturation.',
    },
    {
      type: 'sim',
      text: 'A 3.3 V microcontroller pin drives the LED switch from before. Turn on <b>Low-β part</b>, then lower <b>R<sub>B</sub></b> until even that part saturates (V<sub>CE</sub> = 0.2 V).',
      sim: rbSim,
      goal: {
        check: (s, c) => c.low && s.mode.Q1 === 'saturation',
        done: 'With β = 50, R<sub>B</sub> has to come down to 8.5 kΩ. A design that only works with β = 100 would leave some LEDs dim.',
      },
    },
    {
      type: 'choice',
      text: 'Why does a saturated transistor stay cool even while it passes 15 mA?',
      options: [
        'Only 0.2 V is across it, so V<sub>CE</sub>·I<sub>C</sub> is tiny',
        'No current flows through it',
        'Its β is low when saturated',
        'The LED takes all the power',
      ],
      answer: 0,
      hint: 'A part’s power is the voltage across it times the current through it.',
      why: '0.2 V × 15 mA = 3 mW. Half on, with 3 V across it, the same current would heat it fifteen times as much.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vce: pick(rng, [0.2, 2.5, 4]), ic: pick(rng, [0.01, 0.02, 0.05]) }),
      text: (v) => `A transistor carries I<sub>C</sub> = ${fmt(v.ic, 'A')} with V<sub>CE</sub> = ${fmt(v.vce, 'V')}. How much power does it turn into heat (ignore the base)?`,
      answer: (v) => v.vce * v.ic,
      unit: 'W',
      hint: 'P = V<sub>CE</sub> × I<sub>C</sub>.',
      solution: (v) => [`P = ${fmt(v.vce, 'V')} × ${fmt(v.ic, 'A')} = <b>${fmt(v.vce * v.ic, 'W')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vin: pick(rng, [3.3, 5]), ic: pick(rng, [0.02, 0.05, 0.1]) }),
      text: (v) => `A ${v.vin} V output must switch a ${fmt(v.ic, 'A')} load, with I<sub>C</sub> / I<sub>B</sub> = 10. What base resistor does that call for?`,
      answer: (v) => (v.vin - 0.7) / (v.ic / 10),
      unit: 'Ω',
      hint: 'First I<sub>B</sub> = I<sub>C</sub> / 10, then R<sub>B</sub> = (V<sub>in</sub> − 0.7) / I<sub>B</sub>.',
      solution: (v) => [
        `I<sub>B</sub> = ${fmt(v.ic, 'A')} / 10 = ${fmt(v.ic / 10, 'A')}`,
        `R<sub>B</sub> = (${v.vin} − 0.7) V / ${fmt(v.ic / 10, 'A')} = <b>${fmt((v.vin - 0.7) / (v.ic / 10), 'Ω')}</b>`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, [{ target: 0.52e-3, rb: 5000 }, { target: 1.3e-3, rb: 2000 }, { target: 2.6e-3, rb: 1000 }]),
      text: (v) => `Set R<sub>B</sub> so the pin supplies a base current of <b>${fmt(v.target, 'A')}</b>, then press Check.`,
      sim: rbSim,
      goal: { check: (s, c, v) => near(s.i['Q1.b'], v.target) },
      hint: 'R<sub>B</sub> carries the base current and drops 3.3 − 0.7 = 2.6 V.',
      solution: (v) => [`R<sub>B</sub> = 2.6 V / ${fmt(v.target, 'A')} = <b>${fmt(v.rb, 'Ω')}</b>`],
    },
  ],
};

// ---- Lesson 3: the flyback diode ----
// The coil: 60 mH and 60 Ω on 12 V, so 0.2 A flows and τ = L/R = 1 ms.
const L_COIL = 0.06, R_COIL = 60, V_COIL = 12, I0 = V_COIL / R_COIL, TAU_MS = 1000 * L_COIL / R_COIL;
const T_OFF = 1e-6; // without a diode, assume the transistor cuts the current off in 1 µs

// The coil current t ms after switch-off and the peak collector voltage. With the diode the
// current circles through it and dies away with τ = L/R (we ignore the diode's 0.7 V in the
// decay); without it the current has to stop almost at once, and v = L·di/dt spikes.
export const flyback = (t, diode) => ({
  i: diode ? I0 * Math.exp(-t / TAU_MS) : t > 0 ? 0 : I0,
  vPeak: diode ? V_COIL + 0.7 : V_COIL + (L_COIL * I0) / T_OFF,
});

// 12 V, the coil (drawn as its 60 Ω) above the collector with the diode beside it, Q1
// switched on from 5 V through 1 kΩ.
export const relayCircuit = () => ({
  elements: [
    { id: 'VCC', type: 'V', n1: 'vcc', n2: 'gnd', value: V_COIL },
    { id: 'RL', type: 'R', n1: 'vcc', n2: 'c', value: R_COIL },
    { id: 'DF', type: 'D', n1: 'c', n2: 'vcc', vf: 0.7 },
    { id: 'VIN', type: 'V', n1: 'in', n2: 'gnd', value: 5 },
    { id: 'RB', type: 'R', n1: 'in', n2: 'b', value: 1000 },
    { id: 'Q1', type: 'Q', c: 'c', b: 'b', e: 'gnd', beta: 100 },
  ],
});
const relayLayout = () => {
  const X = 182, D = 125, G = 225;
  const rl = [{ el: 'RL', sign: 1 }], rb = [{ el: 'RB', sign: 1 }], df = [{ el: 'DF', sign: 1 }];
  return {
    w: 300,
    h: 250,
    parts: [
      { el: 'VIN', draw: 'battery', a: [70, 160], b: [70, 210], label: 1 },
      { el: 'RB', draw: 'resistor', a: [85, 160], b: [135, 160], label: -1 },
      { el: 'Q1', draw: 'npn', at: [170, 160] },
      { el: 'RL', draw: 'resistor', a: [X, 40], b: [X, 110], label: -1 },
      { el: 'DF', draw: 'diode', a: [D, 110], b: [D, 40], label: -1, text: 'diode' },
      { el: 'VCC', draw: 'battery', a: [270, 60], b: [270, 200], label: 1 },
    ],
    wires: [
      { pts: [[70, 160], [85, 160]], flow: rb },
      { pts: [[135, 160], [140, 160]], flow: rb },
      { pts: [[270, 60], [270, 24], [X, 24], [X, 40]], flow: rl },
      { pts: [[D, 40], [D, 24], [X, 24]], flow: df },
      { pts: [[X, 110], [X, 128]], flow: rl },
      { pts: [[X, 120], [D, 120], [D, 110]], flow: [{ el: 'DF', sign: -1 }] },
      { pts: [[X, 192], [X, G]], flow: [{ el: 'Q1', sign: 1 }, { el: 'Q1.b', sign: 1 }] },
      { pts: [[X, G], [70, G], [70, 210]], flow: [{ el: 'Q1.b', sign: 1 }] },
      { pts: [[X, G], [270, G], [270, 200]], flow: [{ el: 'Q1', sign: 1 }] },
    ],
    junctions: [[X, 24], [X, 120], [X, G]],
    grounds: [[X, G]],
  };
};

const T_MAX = 5;
const flybackScene = (t, diode) => {
  const now = flyback(t, diode);
  const curve = diode
    ? plot((x) => I0 * Math.exp(-x / TAU_MS), 0, T_MAX, { tone: 'accent', width: 3 })
    : { type: 'polyline', points: [[0, I0], [0, 0], [T_MAX, 0]], tone: 'wrong', width: 3 };
  return {
    x: [-0.4, T_MAX],
    y: [-0.03, 0.24],
    axes: { x: 't after switch-off (ms)', y: 'coil current (A)' },
    shapes: [
      curve,
      { type: 'line', from: [t, -0.03], to: [t, 0.24], tone: 'muted', dash: true },
      { type: 'circle', at: [t, now.i], tone: diode ? 'accent' : 'wrong' },
      {
        type: 'text', at: [T_MAX, 0.215], anchor: 'end', tone: diode ? 'right' : 'wrong',
        text: diode ? 'diode: current dies away' : 'no diode: cut off at once',
      },
    ],
  };
};
const flybackSim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 'diode', label: 'Flyback diode', value: false },
    { id: 't', label: 'Time after switch-off', min: 0, max: T_MAX, step: 0.125, value: 0, unit: 'ms' },
  ],
  compute: (c) => flyback(c.t, c.diode),
  draw: (c) => flybackScene(c.t, c.diode),
  readouts: [
    { label: 'Coil current', unit: 'A', get: (s) => s.i },
    { label: 'Peak collector voltage (ideal)', unit: 'V', get: (s) => s.vPeak },
  ],
};

const flybackLesson = {
  id: 'el-u3-l3',
  title: 'Motors and the flyback diode',
  sources: [
    { title: FIORE, where: '§4.7.1 The Saturating Switch (the snubbing diode)', url: FIORE_47 },
    { title: LIEC3, where: 'ch. 3, “Inductor commutating circuits”', url: SEMI3_URL },
    { title: LIEC1, where: 'ch. 16, “Voltage and current calculations”', url: DC16_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A relay coil or a motor winding is a coil of wire: an <b>inductor</b>. Here a saturated transistor runs 0.2 A through a 60 Ω, 60 mH coil. Across the coil sits a <b>flyback diode</b>, pointing up to the +12 V side. While the transistor is on, that diode is reverse-biased and does nothing.',
      figure: { layout: relayLayout(), build: relayCircuit },
    },
    {
      type: 'sim',
      text: 'The transistor has just switched off. An inductor’s current can’t stop instantly. Turn the <b>flyback diode</b> on and see where the current goes, then move the time to where it has fallen to about <b>37 %</b> of 0.2 A.',
      sim: flybackSim,
      goal: {
        check: (s, c) => c.diode && near(c.t, 1, 1e-6),
        done: 'At t = 1 ms = L/R the current is 0.2 A × 0.37 = 74 mA. It circles through the coil and diode, and the collector only rises to 12.7 V.',
      },
    },
    {
      type: 'choice',
      text: 'Without the diode, why does the collector voltage shoot far above 12 V at switch-off?',
      options: [
        'An inductor’s voltage is L·di/dt, and the current is being forced to zero almost instantly',
        'The 12 V supply surges when the load is removed',
        'The transistor’s β jumps when it turns off',
        'The coil’s resistance falls to zero',
      ],
      answer: 0,
      hint: 'What does an inductor do when you try to change its current quickly?',
      why: 'The coil fights the change with v = L·di/dt. Stopping 0.2 A in about a microsecond means a huge di/dt, so a huge voltage, and it appears across the transistor. On paper that is about 12 kV for this coil; a real transistor breaks down long before that, and the breakdown is what destroys it.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ L: pick(rng, [0.02, 0.05, 0.1]), R: pick(rng, [25, 50, 100]) }),
      text: (v) => `A relay coil has L = ${fmt(v.L, 'H')} and R = ${fmt(v.R, 'Ω')}. With a flyback diode, what is the time constant of its current dying away?`,
      answer: (v) => v.L / v.R,
      unit: 's',
      hint: 'For a coil and resistance, τ = L / R.',
      solution: (v) => [`τ = ${fmt(v.L, 'H')} / ${fmt(v.R, 'Ω')} = <b>${fmt(v.L / v.R, 's')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ L: pick(rng, [0.01, 0.05]), I: pick(rng, [0.1, 0.25, 0.5]), dt: pick(rng, [1e-6, 1e-5]) }),
      text: (v) => `A ${fmt(v.L, 'H')} coil carries ${fmt(v.I, 'A')}, and with no diode the current is cut off in ${fmt(v.dt, 's')}. Roughly how big is the voltage spike, L·ΔI/Δt?`,
      answer: (v) => (v.L * v.I) / v.dt,
      unit: 'V',
      hint: 'v = L × ΔI / Δt.',
      solution: (v) => [`v = ${fmt(v.L, 'H')} × ${fmt(v.I, 'A')} / ${fmt(v.dt, 's')} = <b>${fmt((v.L * v.I) / v.dt, 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'What does the flyback diode cost?',
      options: [
        'The coil releases more slowly, because its current has to die away through the diode',
        'It wastes power all the time the transistor is on',
        'It makes the coil pull in more weakly',
        'Nothing at all',
      ],
      answer: 0,
      hint: 'Compare how fast the current disappears with and without it.',
      why: 'With the voltage clamped low, the current takes several time constants to die away, so a relay drops out a little later. Kuphaldt notes this delay; it is usually a fair price for a transistor that survives.',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const t = pick(rng, [0.5, 2, 3]);
        return { t, target: flyback(t, true).i };
      },
      text: (v) => `With the diode in place, find the moment the coil current has fallen to <b>${fmt(v.target, 'A')}</b>, then press Check.`,
      sim: flybackSim,
      goal: { check: (s, c, v) => c.diode && near(s.i, v.target) },
      hint: 'The current is 0.2 A × e<sup>−t / 1 ms</sup>.',
      solution: (v) => [`0.2 × e<sup>−t/1 ms</sup> = ${fmt(v.target, 'A')}, so t = <b>${v.t} ms</b>, diode on.`],
    },
  ],
};

export default { id: 'el-u3', title: 'Transistors as switches', lessons: [theSwitch, baseResistor, flybackLesson] };
