// Calculus I, Unit 3: using derivatives: the most power a source can give a load (a maximum),
// a charging capacitor (related rates), and the tangent line as an estimate (linear
// approximation, the "small signal" idea of electronics).
import { plot } from '../../js/scene.js';
import { formatValue as num, article, minus } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Boelkins, Active Calculus (2nd ed.)';
const sec = (s) => `https://activecalculus.org/single2e/${s}.html`;
const LIEC1 = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC10 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_10.html';
const FIORE = 'Fiore, Semiconductor Devices: Theory and Application';
const FIORE_72 = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/07%3A_BJT_Small_Signal_Amplifiers/7.2%3A_Simplified_AC_Model_of_the_BJT';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const NB = ' '; // a no-break space, so "20 Ω" never wraps at phone width

// A source of V volts with Rs ohms inside, driving a load RL: the load's power and its slope.
export const loadPower = (RL, V, Rs) => (V * V * RL) / (Rs + RL) ** 2;
export const dPdR = (RL, V, Rs) => (V * V * (Rs - RL)) / (Rs + RL) ** 3;
// The tangent line to f at a, as a function: L(x) = f(a) + f′(a)(x − a).
export const tangentLine = (f, df, a) => (x) => f(a) + df(a) * (x - a);

// A diode's current near its working point grows like e^(v/V_T); the tangent there is
// I_Q(1 + v/V_T). Its relative error depends on v alone, and the tangent is always below.
const VT = 0.026;
export const diodeError = (v) => 1 - Math.exp(-v / VT) * (1 + v / VT);

// ---- Lesson 1: maximum power ----
const V = 12, RS = 20;
export const SIM_RS = [10, 15, 40, 50]; // the sources the sim-task picks from

function powerScene(RL, Rs) {
  const top = (V * V) / (4 * Rs), P = loadPower(RL, V, Rs), m = dPdR(RL, V, Rs);
  return {
    x: [0, 100], y: [0, 1.35 * top], axes: { x: 'load (Ω)', y: 'P (W)' },
    shapes: [
      plot((r) => loadPower(r, V, Rs), 0, 100),
      { type: 'line', from: [RL - 14, P - 14 * m], to: [RL + 14, P + 14 * m], tone: 'amber' },
      { type: 'circle', at: [RL, P], tone: 'amber' },
    ],
  };
}

const powerSim = {
  kind: 'scene',
  controls: [{ id: 'RL', label: 'load R_L', min: 0, max: 100, step: 2.5, value: 80, unit: 'Ω' }],
  compute: (c, v) => ({ P: loadPower(c.RL, V, v?.Rs ?? RS), m: dPdR(c.RL, V, v?.Rs ?? RS) }),
  draw: (c, v) => powerScene(c.RL, v?.Rs ?? RS),
  readouts: [{ label: 'load power P', unit: 'W', get: (s) => s.P }, { label: 'slope dP/dR_L', unit: 'W/Ω', get: (s) => s.m }],
};

const MATCHES = [5, 9, 15, 24].flatMap((v) => [8, 50, 75, 600].map((rs) => ({ v, rs })));
const CURRENTS = [6, 10, 18].flatMap((v) => [2, 4, 5].map((rs) => ({ v, rs })));

const maxPower = {
  id: 'calc1-u3-l1',
  title: 'Maximum power',
  sources: [
    { title: BOOK, where: '§3.5 Global optimization (the largest value on an interval is at a critical number or an endpoint)', url: sec('sec-3-5-optimization') },
    { title: BOOK, where: '§3.6 Applied optimization', url: sec('sec-3-6-applied-opt') },
    { title: LIEC1, where: 'ch. 10, “Maximum Power Transfer Theorem”', url: LIEC10 },
  ],
  steps: [
    {
      type: 'explain',
      text: `No source is perfect. A battery, a sensor or an amplifier's output acts like an ideal voltage V with a resistance R<sub>s</sub> in series inside it. Connect a load R<sub>L</sub> and the current is V/(R<sub>s</sub> + R<sub>L</sub>), so the load takes <b>P = V²R<sub>L</sub>/(R<sub>s</sub> + R<sub>L</sub>)²</b>. A tiny load gets plenty of current but almost no voltage; a huge one gets the voltage but almost no current. Somewhere between, P is largest. Calculus finds where: on an interval, a smooth function is largest either at a <b>critical number</b>, where its derivative is 0, or at an end of the interval.`,
      figure: { kind: 'scene', draw: () => powerScene(60, RS) },
    },
    {
      type: 'sim',
      text: `Here V = 12${NB}V and R<sub>s</sub> = 20${NB}Ω. The orange line is the tangent to the power curve at your load; its slope is dP/dR<sub>L</sub>. Find the load that takes the <b>most power</b>.`,
      sim: powerSim,
      goal: {
        check: (s, c) => near(c.RL, RS),
        done: `By the quotient rule dP/dR<sub>L</sub> = V²(R<sub>s</sub> − R<sub>L</sub>)/(R<sub>s</sub> + R<sub>L</sub>)³: positive below 20${NB}Ω, negative above, 0 only at R<sub>L</sub> = R<sub>s</sub>. There P = 12²/(4 × 20) = 1.8${NB}W. Engineers call it the maximum power transfer theorem: match the load to the source.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, MATCHES),
      text: (v) => `A source of <b>${v.v}${NB}V</b> with <b>${v.rs}${NB}Ω</b> inside it drives a load you can choose. What is the most power the load can take?`,
      answer: (v) => (v.v * v.v) / (4 * v.rs),
      unit: 'W',
      hint: 'The best load equals R<sub>s</sub>. Then the voltage splits evenly: half of it is across the load.',
      solution: (v) => [
        `Best load: R<sub>L</sub> = R<sub>s</sub> = ${v.rs} Ω, which gets V/2 = ${num(v.v / 2, 'V')}`,
        `P = (V/2)²/R<sub>L</sub> = V²/(4R<sub>s</sub>) = ${v.v}² / (4 × ${v.rs}) = <b>${num((v.v * v.v) / (4 * v.rs), 'W')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CURRENTS),
      text: (v) => `The same idea in terms of current: ${article(v.v)} <b>${v.v}${NB}V</b> source with <b>${v.rs}${NB}Ω</b> inside makes V·I watts, and its inner resistance burns R<sub>s</sub>I² of them, so the load gets P(I) = ${v.v}I − ${v.rs}I². At what current is P largest?`,
      answer: (v) => v.v / (2 * v.rs),
      unit: 'A',
      hint: 'Set P′(I) = 0 and solve for I.',
      solution: (v) => [
        `P′(I) = ${v.v} − ${2 * v.rs}I`,
        `P′(I) = 0 at I = ${v.v} / ${2 * v.rs} = <b>${num(v.v / (2 * v.rs), 'A')}</b>`,
        `P′ is positive below that current and negative above it, so it is the maximum. It's the current V/(R<sub>s</sub> + R<sub>s</sub>) of a matched load.`,
      ],
    },
    {
      type: 'choice',
      text: `A 12${NB}V source with 20${NB}Ω inside, but the load can only be set between <b>0 and 10${NB}Ω</b>. Where on that interval does the load take the most power?`,
      options: ['At 10 Ω, the right end of the interval', 'At 20 Ω, where dP/dR_L = 0', 'At 0 Ω, where the current is largest', 'At 5 Ω, the middle of the interval'],
      answer: 0,
      hint: 'Is the critical number inside the interval? If not, which way is P heading across the whole interval?',
      why: 'The critical number, 20 Ω, is outside [0, 10]. On the whole interval dP/dR_L > 0, so P keeps rising and is largest at the right end. Always check the endpoints as well as the critical numbers.',
    },
    {
      type: 'choice',
      text: 'With the load matched (R<sub>L</sub> = R<sub>s</sub>), what share of the power the source makes reaches the load?',
      options: ['Half: R_s takes the other half', 'All of it', 'A quarter', 'It depends on V'],
      answer: 0,
      hint: 'The same current flows through R<sub>s</sub> and R<sub>L</sub>, and they are equal.',
      why: 'Equal resistances in series with the same current take equal power, so the efficiency is 50 %. Maximum power is not maximum efficiency: a power grid or an audio amplifier keeps its source resistance far below the load\'s, while a radio antenna is matched for the most power.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ Rs: pick(rng, SIM_RS) }),
      text: (v) => `Another 12${NB}V source, but with <b>${v.Rs}${NB}Ω</b> inside it. Find the load that takes the most power from it (where the slope reads 0), then press Check.`,
      sim: powerSim,
      goal: { check: (s, c, v) => near(c.RL, v.Rs) },
      hint: 'Slide until the tangent is flat: the slope changes sign there.',
      solution: (v) => [`dP/dR<sub>L</sub> = 0 where R<sub>L</sub> = R<sub>s</sub>: set the load to <b>${v.Rs} Ω</b>`, `There P = 12² / (4 × ${v.Rs}) = ${num((V * V) / (4 * v.Rs), 'W')}`],
    },
  ],
};

// ---- Lesson 2: related rates ----
// I in mA and C in µF give dv/dt in V/ms (mA/µF = 1000 V/s).
function chargeScene(rate) {
  return {
    x: [0, 5], y: [0, 26], axes: { x: 't (ms)', y: 'v (V)' },
    shapes: [
      { type: 'line', from: [0, 0], to: [5, 5 * rate] },
      { type: 'line', from: [1, rate], to: [2, rate], tone: 'amber', width: 1.5 },
      { type: 'line', from: [2, rate], to: [2, 2 * rate], tone: 'amber', width: 1.5 },
      { type: 'text', at: [1.1, 23], text: `orange step: +${num(rate)} V in 1 ms`, tone: 'amber' },
    ],
  };
}

const chargeSim = {
  kind: 'scene',
  controls: [
    { id: 'I', label: 'current I', min: 0.5, max: 5, step: 0.5, value: 1, unit: 'mA' },
    { id: 'C', label: 'capacitance C', min: 1, max: 10, step: 1, value: 1, unit: 'µF' },
  ],
  compute: (c) => ({ rate: c.I / c.C }),
  draw: (c) => chargeScene(c.I / c.C),
  readouts: [{ label: 'dv/dt', unit: 'V/ms', get: (s) => s.rate }, { label: 'v after 5 ms', unit: 'V', get: (s) => 5 * s.rate }],
};

// A slider setting that gives a rate exactly, for a sim-task's worked answer.
function chargeSetting(rate) {
  for (let C = 1; C <= 10; C++) {
    const I = rate * C;
    if (I >= 0.5 && I <= 5 && near(I * 2, Math.round(I * 2))) return { I, C };
  }
  return null;
}

const CAP_RATES = [2.2, 4.7, 10, 22].flatMap((C) => [0.5, 3, 5].map((r) => ({ C, r })));
const POWER_RATES = [50, 200].flatMap((R) => [5, 8, 12].flatMap((V0) => [0.5, 2].map((r) => ({ R, V0, r }))));
export const RATE_TARGETS = [0.25, 0.8, 1.5, 2.5];

const rates = {
  id: 'calc1-u3-l2',
  title: 'Related rates',
  sources: [
    { title: BOOK, where: '§3.1 Related rates (differentiate the equation that links the quantities with respect to time)', url: sec('sec-3-1-rel-rates') },
  ],
  steps: [
    {
      type: 'explain',
      text: `When two quantities are linked by an equation and both change with time, their rates are linked too. Differentiate both sides of the equation with respect to time t, using the chain rule on anything that depends on t. A capacitor holds charge q = Cv. Differentiate: dq/dt = C·dv/dt. The rate charge flows in is the current, i = dq/dt, so <b>dv/dt = i/C</b>: the current sets how fast the capacitor's voltage climbs.`,
      figure: { kind: 'scene', draw: () => chargeScene(2) },
    },
    {
      type: 'sim',
      text: `A steady current I flows into an empty capacitor C, so its voltage climbs in a straight line. Set the current and capacitance so the voltage rises at exactly <b>0.5${NB}V/ms</b>.`,
      sim: chargeSim,
      goal: {
        check: (s) => near(s.rate, 0.5),
        done: `dv/dt = I/C, and mA ÷ µF = V/ms. 1${NB}mA into 2${NB}µF, 2.5${NB}mA into 5${NB}µF and 5${NB}mA into 10${NB}µF all give 0.5${NB}V/ms: a bigger capacitor needs more current to charge at the same rate.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CAP_RATES),
      text: (v) => `A <b>${v.C}${NB}µF</b> capacitor's voltage is rising at <b>${v.r}${NB}V/ms</b>. How much current is flowing into it?`,
      answer: (v) => v.C * 1e-6 * v.r * 1000,
      unit: 'A',
      hint: 'i = C·dv/dt. Put C in farads and the rate in V/s (1 V/ms = 1000 V/s).',
      solution: (v) => [`i = C·dv/dt = ${v.C} µF × ${v.r} V/ms`, `= ${v.C}×10⁻⁶ F × ${v.r * 1000} V/s = <b>${num(v.C * 1e-6 * v.r * 1000, 'A')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, POWER_RATES),
      text: (v) => `The voltage across a <b>${v.R}${NB}Ω</b> resistor is rising at <b>${v.r}${NB}V/s</b>. At the moment it reaches <b>${v.V0}${NB}V</b>, how fast is the power P = V²/R it takes rising?`,
      answer: (v) => (2 * v.V0 * v.r) / v.R,
      unit: 'W/s',
      hint: 'Differentiate P = V²/R with respect to t. R is fixed; V depends on t, so use the chain rule.',
      solution: (v) => [`dP/dt = (2V/R)·dV/dt`, `= 2 × ${v.V0} × ${v.r} / ${v.R} = <b>${num((2 * v.V0 * v.r) / v.R, 'W/s')}</b>`],
    },
    {
      type: 'choice',
      text: 'The voltage across a resistor rises at a steady rate. Does the power it takes also rise at a steady rate?',
      options: ['No: dP/dt = 2V·(dV/dt)/R grows as V grows', 'Yes: a steady dV/dt gives a steady dP/dt', 'No: P falls as V rises', 'Yes, at dV/dt divided by R'],
      answer: 0,
      hint: 'Look at dP/dt = (2V/R)·dV/dt. What else in it is changing?',
      why: 'dP/dt has V in it, and V is rising, so the power climbs faster and faster even though the voltage climbs steadily. Linked quantities need not change at linked-but-constant rates.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ r: pick(rng, RATE_TARGETS) }),
      text: (v) => `Set the current and capacitance so the voltage rises at <b>${v.r}${NB}V/ms</b>, then press Check.`,
      sim: chargeSim,
      goal: { check: (s, c, v) => Math.abs(s.rate - v.r) <= 0.01 * v.r + 1e-9 },
      hint: 'With I in mA and C in µF, dv/dt = I/C in V/ms. Pick C, then I = rate × C.',
      solution: (v) => {
        const k = chargeSetting(v.r);
        return [`I = dv/dt × C`, `For example C = ${k.C} µF and I = ${v.r} × ${k.C} = <b>${num(k.I)} mA</b>`];
      },
    },
  ],
};

// ---- Lesson 3: linear approximation ----
// The diode carries I_Q = 1 mA at its working point; v is the small change in its voltage.
const IQ = 1e-3;
const pct = (v) => num(100 * diodeError(v));

function diodeScene(vmv) {
  const exact = Math.exp(vmv / 26), est = 1 + vmv / 26;
  return {
    x: [-20, 20], y: [0, 2.3], axes: { x: 'v (mV)', y: 'I (mA)' },
    shapes: [
      plot((x) => Math.exp(x / 26), -20, 20),
      { type: 'line', from: [-20, 1 - 20 / 26], to: [20, 1 + 20 / 26], tone: 'amber', dash: true },
      { type: 'line', from: [vmv, est], to: [vmv, exact], tone: 'wrong', width: 3.5 },
      { type: 'circle', at: [0, 1], tone: 'right' },
      { type: 'circle', at: [vmv, exact] },
      { type: 'circle', at: [vmv, est], tone: 'amber' },
      { type: 'text', at: [-19, 1.95], text: 'dashed: tangent', tone: 'muted' },
    ],
  };
}

const diodeSim = {
  kind: 'scene',
  controls: [{ id: 'v', label: 'change v', min: -20, max: 20, step: 1, value: 0, unit: 'mV' }],
  compute: (c) => ({ exact: IQ * Math.exp(c.v / 26), est: IQ * (1 + c.v / 26), err: 100 * diodeError(c.v / 1000) }),
  draw: (c) => diodeScene(c.v),
  readouts: [
    { label: 'true current', unit: 'A', get: (s) => s.exact },
    { label: 'tangent estimate', unit: 'A', get: (s) => s.est },
    { label: 'error', unit: '%', get: (s) => s.err },
  ],
};

// The largest whole number of millivolts whose tangent estimate is within `bound` percent.
export function largestSmallSignal(bound) {
  let v = 0;
  while (100 * diodeError((v + 1) / 1000) <= bound) v++;
  return v;
}

// Perfect squares small enough that √a alone is more than 1 % off: the slope has to be used.
const sensorOut = (v) => v.f0 + v.m * (v.T - 25);
const ROOTS = [9, 16, 25].flatMap((a) => [0.6, 1.5, -2].map((d) => ({ a, d })));
const at = (v) => Number((v.a + v.d).toFixed(1)); // the number under the root, as written
const SENSORS = [0.75, 1.2].flatMap((f0) => [0.01, 0.02].flatMap((m) => [31, 40, 18].map((T) => ({ f0, m, T }))));
export const ERROR_BOUNDS = [0.5, 2, 5];

const linear = {
  id: 'calc1-u3-l3',
  title: 'Linear approximation',
  sources: [
    { title: BOOK, where: '§1.8 The tangent line approximation (L(x) = f(a) + f′(a)(x − a); concave up means the tangent lies below)', url: sec('sec-1-8-tan-line-approx') },
    { title: FIORE, where: '§7.2 Simplified AC Model of the BJT (the 26 mV small-signal slope)', url: FIORE_72 },
  ],
  steps: [
    {
      type: 'explain',
      text: `Zoom in close to a point on a smooth curve and it looks straight: near x = a, f(x) is close to its tangent line, <b>L(x) = f(a) + f′(a)(x − a)</b>. Electronics leans on this all the time. A diode's current near its working point grows like I = I<sub>Q</sub>·e<sup>v/V<sub>T</sub></sup>, where v is a small change in its voltage and V<sub>T</sub> ≈ 26${NB}mV. Its tangent at v = 0 is I ≈ I<sub>Q</sub>(1 + v/V<sub>T</sub>): a straight line, so the diode acts like a resistor to a <b>small signal</b>. How small is small?`,
      figure: { kind: 'scene', draw: () => diodeScene(12) },
    },
    {
      type: 'sim',
      text: `The diode carries 1${NB}mA at its working point (green). The red gap is the tangent's error. Make the change v <b>as large as you can</b> (positive) while the tangent stays within <b>1${NB}%</b> of the true current.`,
      sim: diodeSim,
      goal: {
        check: (s, c) => near(c.v, largestSmallSignal(1)),
        done: `Up to 3${NB}mV the tangent is within 1${NB}%; at 4${NB}mV it is off by 1.1${NB}%. "Small signal" means small next to V<sub>T</sub> = 26${NB}mV: a few millivolts. Bigger swings bend away from the line, and an amplifier built on that line distorts.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ROOTS),
      text: (v) => `Use the tangent line to √x at x = ${v.a} to estimate <b>√${at(v)}</b>.`,
      answer: (v) => Math.sqrt(v.a) + v.d / (2 * Math.sqrt(v.a)),
      unit: '',
      hint: 'f(x) = √x has f′(x) = 1/(2√x). Find f and f′ at the perfect square, then step along the tangent.',
      solution: (v) => [
        `f(${v.a}) = ${Math.sqrt(v.a)}, f′(${v.a}) = 1/(2 × ${Math.sqrt(v.a)}) = ${num(1 / (2 * Math.sqrt(v.a)))}`,
        `L(${at(v)}) = ${Math.sqrt(v.a)} + ${num(1 / (2 * Math.sqrt(v.a)))} × (${minus(v.d)}) = <b>${num(Math.sqrt(v.a) + v.d / (2 * Math.sqrt(v.a)))}</b>`,
        `(A calculator gives √${at(v)} = ${Math.sqrt(at(v)).toFixed(4)}: the tangent is close.)`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SENSORS),
      text: (v) => `A temperature sensor's output is <b>${v.f0}${NB}V</b> at 25${NB}°C, and its slope there is <b>${v.m}${NB}V/°C</b>. Estimate its output at <b>${v.T}${NB}°C</b>.`,
      answer: (v) => v.f0 + v.m * (v.T - 25),
      unit: 'V',
      hint: 'L(T) = f(25) + f′(25)·(T − 25).',
      solution: (v) => [`L(${v.T}) = ${v.f0} + ${v.m} × (${v.T} − 25)`, `= ${v.f0} ${v.T < 25 ? '−' : '+'} ${num(Math.abs(v.m * (v.T - 25)))} = ${sensorOut(v) < 1 ? `${Number(sensorOut(v).toFixed(3))} V = ` : ''}<b>${num(sensorOut(v), 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'A diode\'s current curve bends upward everywhere (it is concave up). Is the tangent-line estimate of the current too high or too low?',
      options: ['Too low, for a change either way', 'Too high for a positive change, too low for a negative one', 'Too high, either way', 'Exactly right: the tangent touches the curve'],
      answer: 0,
      hint: 'Picture a curve bending up away from its tangent on both sides.',
      why: 'When f″(a) > 0 the curve is concave up and its tangent lies below it on both sides, so L(x) underestimates. You can see it in the sim: the orange estimate sits under the blue curve for v above and below 0.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ b: pick(rng, ERROR_BOUNDS) }),
      text: (v) => `Find the largest positive change v (in whole millivolts) whose tangent estimate is within <b>${v.b}${NB}%</b> of the true current, then press Check.`,
      sim: diodeSim,
      goal: { check: (s, c, v) => near(c.v, largestSmallSignal(v.b)) },
      hint: 'Step v up one millivolt at a time and watch the error readout.',
      solution: (v) => {
        const k = largestSmallSignal(v.b);
        return [`At ${k} mV the error is ${pct(k / 1000)} %; at ${k + 1} mV it is ${pct((k + 1) / 1000)} %`, `So v = <b>${k} mV</b>`];
      },
    },
  ],
};

export default {
  id: 'calc1-u3',
  title: 'Using derivatives',
  lessons: [maxPower, rates, linear],
};
