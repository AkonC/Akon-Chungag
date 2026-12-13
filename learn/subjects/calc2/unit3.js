// Calculus II, Unit 3: using integrals: charge as the area under a current, the average
// value of a waveform, and its RMS value (the DC that heats a resistor the same).
import { plot } from '../../js/scene.js';
import { formatValue as num, article } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Boelkins, Active Calculus (2nd ed.)';
const sec = (s) => `https://activecalculus.org/single2e/${s}.html`;
const LIEC2 = 'Kuphaldt, Lessons In Electric Circuits, Vol. II (AC)';
const LIEC_AC1 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC_1.html';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const NB = ' '; // a no-break space, so "10 V" never wraps at phone width

// The midpoint rule with n strips: plenty for the smooth and piecewise waveforms here.
export function integrate(f, a, b, n = 2000) {
  const h = (b - a) / n;
  let sum = 0;
  for (let k = 0; k < n; k++) sum += f(a + (k + 0.5) * h);
  return sum * h;
}
export const average = (f, a, b) => integrate(f, a, b) / (b - a);
export const rms = (f, a, b) => Math.sqrt(average((t) => f(t) ** 2, a, b));

// Waveforms with a period of 1 and a peak of 1.
const frac = (t) => t - Math.floor(t);
export const sine = (t) => Math.sin(2 * Math.PI * t);
export const halfWave = (t) => Math.max(0, sine(t));
export const fullWave = (t) => Math.abs(sine(t));
export const ramp = (t) => frac(t);
export const triangle = (t) => 1 - 4 * Math.abs(frac(t + 0.25) - 0.5);
export const pulse = (D) => (t) => (frac(t) < D ? 1 : 0);

// Every scene shows one 10 ms period of a 10 V peak waveform.
const PERIOD = 10, VP = 10;
const curve = (f, n = 200) => Array.from({ length: n + 1 }, (_, k) => [(PERIOD * k) / n, VP * f(k / n)]);

// ---- Lesson 1: charge from current ----
// The sim's current (mA against ms): ramps up, holds, swings negative, holds. mA × ms = µC.
const SHAPE = [[0, 0], [2, 3], [5, 3], [6, -3], [8, -3]];
const current = (t) => {
  for (let k = 1; k < SHAPE.length; k++) {
    const [t0, i0] = SHAPE[k - 1], [t1, i1] = SHAPE[k];
    if (t <= t1) return i0 + ((i1 - i0) * (t - t0)) / (t1 - t0);
  }
  return SHAPE[SHAPE.length - 1][1];
};
// The exact area under the current from 0 to T (each piece is a trapezoid).
export function chargeUpTo(T) {
  let q = 0;
  for (let k = 1; k < SHAPE.length; k++) {
    const t0 = SHAPE[k - 1][0], t1 = Math.min(SHAPE[k][0], T);
    if (t1 <= t0) break;
    q += ((current(t0) + current(t1)) / 2) * (t1 - t0);
  }
  return q;
}
const ZERO = 5.5; // where the current crosses 0

function chargeScene(T) {
  const region = (a, b) => [[a, 0], [a, current(a)], ...SHAPE.filter(([t]) => t > a && t < b), [b, current(b)], [b, 0]];
  return {
    x: [0, 8], y: [-4, 4], axes: { x: 't (ms)', y: 'i (mA)' },
    shapes: [
      ...(T > 0 ? [{ type: 'area', points: region(0, Math.min(T, ZERO)), tone: 'right' }] : []),
      ...(T > ZERO ? [{ type: 'area', points: region(ZERO, T), tone: 'wrong' }] : []),
      { type: 'polyline', points: SHAPE },
      { type: 'line', from: [T, -4], to: [T, 4], tone: 'amber', dash: true, width: 1.5 },
      { type: 'text', at: [0.3, -2.6], text: 'green: in · red: back', tone: 'muted' },
    ],
  };
}

const chargeSim = {
  kind: 'scene',
  controls: [{ id: 'T', label: 'up to time T', min: 0, max: 8, step: 0.25, value: 0, unit: 'ms' }],
  compute: (c) => ({ q: chargeUpTo(c.T) }),
  draw: (c) => chargeScene(c.T),
  readouts: [{ label: 'current at T', unit: 'mA', get: (s, c) => current(c.T) }, { label: 'charge q so far', unit: 'µC', get: (s) => s.q }],
};

// The first slider time that gives a target charge, for a sim-task's worked answer.
const timeFor = (q) => {
  for (let k = 0; k <= 32; k++) if (Math.abs(chargeUpTo(k / 4) - q) <= 0.01 * q) return k / 4;
  return null;
};

const RAMPS = [2, 5, 8].flatMap((I) => [1, 4].flatMap((t1) => [3, 6].map((t2) => ({ I, t1, t2 }))));
const DECAYS = [10, 40].flatMap((I0) => [2, 5].flatMap((tau) => [1, 3].map((k) => ({ I0, tau, T: k * tau }))));
export const CHARGE_TARGETS = [0.75, 6, 10.5, 7.5];

const charge = {
  id: 'calc2-u3-l1',
  title: 'Charge from current',
  sources: [
    { title: BOOK, where: '§4.1 Determining distance traveled from velocity (the area under a rate is the total change)', url: sec('sec-4-1-velocity-distance') },
    { title: BOOK, where: '§4.3 The definite integral', url: sec('sec-4-3-definite-integral') },
  ],
  steps: [
    {
      type: 'explain',
      text: `If you know how fast something changes at every moment, the area under that rate's graph is how much it changed in total. For a car, the area under velocity is distance. In a circuit, current is the rate charge flows, i = dq/dt, so the charge that passes from time 0 to T is the area under the current: <b>q = ∫₀ᵀ i dt</b>. Area below the axis counts as negative: charge flowing back. With i in mA and t in ms, the area comes out in µC.`,
      figure: { kind: 'scene', draw: () => chargeScene(4) },
    },
    {
      type: 'sim',
      text: `This current ramps up, holds at 3${NB}mA, then reverses. Slide T and watch the charge that has flowed so far. Stop where exactly <b>9${NB}µC</b> has passed.`,
      sim: chargeSim,
      goal: {
        check: (s) => near(s.q, 9),
        done: `The ramp is a triangle, ½ × 2${NB}ms × 3${NB}mA = 3${NB}µC, and then each ms at 3${NB}mA adds 3${NB}µC: 9${NB}µC at T = 4${NB}ms. (It passes 9${NB}µC again at 7${NB}ms, on the way back down, as the reversed current takes charge away.)`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RAMPS),
      text: (v) => `A current rises steadily from 0 to <b>${v.I}${NB}mA</b> over ${v.t1}${NB}ms, then holds at ${v.I}${NB}mA for another ${v.t2}${NB}ms. How much charge flows in all?`,
      answer: (v) => (v.I * v.t1) / 2 + v.I * v.t2,
      unit: 'µC',
      hint: 'Split the area into a triangle (the ramp) and a rectangle (the hold). mA × ms = µC.',
      solution: (v) => [`triangle: ½ × ${v.t1} ms × ${v.I} mA = ${num((v.I * v.t1) / 2)} µC`, `rectangle: ${v.t2} ms × ${v.I} mA = ${v.I * v.t2} µC`, `q = <b>${num((v.I * v.t1) / 2 + v.I * v.t2, 'µC')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, DECAYS),
      text: (v) => `A capacitor discharging through a resistor sends a current i(t) = ${v.I0}e<sup>−t/${v.tau}</sup>${NB}mA (t in ms). How much charge flows in the first <b>${v.T}${NB}ms</b>?`,
      answer: (v) => v.I0 * v.tau * (1 - Math.exp(-v.T / v.tau)),
      unit: 'µC',
      hint: `An antiderivative of e<sup>−t/τ</sup> is −τe<sup>−t/τ</sup>.`,
      solution: (v) => [
        `q = ∫₀<sup>${v.T}</sup> ${v.I0}e<sup>−t/${v.tau}</sup> dt = [−${v.I0 * v.tau}e<sup>−t/${v.tau}</sup>]₀<sup>${v.T}</sup>`,
        `= ${v.I0 * v.tau}(1 − e<sup>−${v.T / v.tau}</sup>) = <b>${num(v.I0 * v.tau * (1 - Math.exp(-v.T / v.tau)), 'µC')}</b>`,
      ],
    },
    {
      type: 'choice',
      text: `In the sim, 12${NB}µC flows in by 5.5${NB}ms and 6${NB}µC flows back by 8${NB}ms. What does ∫₀⁸ i dt give?`,
      options: ['6 µC: the net charge moved', '18 µC: all the charge that moved either way', '12 µC: the charge that flowed in', '−6 µC'],
      answer: 0,
      hint: 'The integral counts area below the axis as negative.',
      why: 'The integral adds the green area and subtracts the red: 12 − 6 = 6 µC is the net charge, what a capacitor on this wire would be left holding. To count all the charge that moved, integrate |i| instead: 18 µC.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ q: pick(rng, CHARGE_TARGETS) }),
      text: (v) => `Find a time T at which <b>${num(v.q)}${NB}µC</b> of charge has flowed (within 1${NB}%), then press Check.`,
      sim: chargeSim,
      goal: { check: (s, c, v) => Math.abs(s.q - v.q) <= 0.01 * v.q + 1e-9 },
      hint: 'Count areas: the ramp gives 3 µC by 2 ms, each ms of the hold adds 3 µC, and each ms of the reversed current takes 3 µC away.',
      solution: (v) => [`q(T) is the area from 0 to T`, `At T = <b>${timeFor(v.q)} ms</b> the area is ${num(chargeUpTo(timeFor(v.q)))} µC`],
    },
  ],
};

// ---- Lesson 2: average value ----
export const AVG_STEP = 0.25;
export const WAVES = {
  full: { name: 'full-wave rectified sine', f: fullWave },
  half: { name: 'half-wave rectified sine', f: halfWave },
  ramp: { name: 'sawtooth', f: ramp },
  pulse: { name: 'pulse train (on 30 % of the time)', f: pulse(0.3) },
};
const waveAvg = (key) => VP * average(WAVES[key].f, 0, 1);

function avgScene(key, h) {
  const f = WAVES[key].f;
  return {
    x: [0, PERIOD], y: [0, 11.5], axes: { x: 't (ms)', y: 'v (V)' },
    shapes: [
      { type: 'area', points: [[0, 0], ...curve(f), [PERIOD, 0]], tone: 'accent' },
      ...(h > 0 ? [{ type: 'rect', from: [0, 0], to: [PERIOD, h], tone: 'amber' }] : []),
      plot((t) => VP * f(t / PERIOD), 0, PERIOD, { n: 400 }),
      { type: 'line', from: [0, h], to: [PERIOD, h], tone: 'amber', width: 2 },
    ],
  };
}

const avgSim = (key) => ({
  kind: 'scene',
  controls: [{ id: 'h', label: 'rectangle height', min: 0, max: 10, step: AVG_STEP, value: 0, unit: 'V' }],
  compute: (c, v) => ({ curve: PERIOD * waveAvg(v?.w ?? key), rect: PERIOD * c.h }),
  draw: (c, v) => avgScene(v?.w ?? key, c.h),
  readouts: [{ label: 'area under the curve', unit: 'V·ms', get: (s) => s.curve }, { label: 'rectangle area', unit: 'V·ms', get: (s) => s.rect }],
});
const balanced = (c, key) => Math.abs(c.h - waveAvg(key)) <= AVG_STEP / 2 + 1e-9;

const minus = (n) => String(n).replace('-', '−'); // −2, not the hyphen in -2
const STEPS = [5, 12].flatMap((V1) => [3, 7].flatMap((t1) => [1, -2].flatMap((V2) => [2, 5].map((t2) => ({ V1, t1, V2, t2 })))));
const RECTIFIED = ['full', 'half'].flatMap((kind) => [6, 15, 24, 170].map((Vp) => ({ kind, Vp })));
export const AVG_TASKS = ['half', 'ramp', 'pulse'];

const averageValue = {
  id: 'calc2-u3-l2',
  title: 'Average value',
  sources: [
    { title: BOOK, where: '§4.3.4 How the definite integral is connected to a function’s average value (the height of the rectangle with the same area)', url: sec('sec-4-3-definite-integral') },
    { title: LIEC2, where: 'ch. 1, “Measurements of AC magnitude” (a sine averages to zero; the “practical” average)', url: LIEC_AC1 },
  ],
  steps: [
    {
      type: 'explain',
      text: `A function takes infinitely many values on an interval, but it still has an average: <b>f<sub>avg</sub> = (1/(b − a))∫<sub>a</sub><sup>b</sup> f(x)${NB}dx</b>. Picture a rectangle on [a, b] with the same area as the region under the curve: its height is the average. For a waveform, the average over one period is its <b>DC value</b>, what a DC meter reads and what a filter capacitor smooths it towards. A rectifier in a power supply turns AC into exactly these humps.`,
      figure: { kind: 'scene', draw: () => avgScene('full', 4) },
    },
    {
      type: 'sim',
      text: `One period of a full-wave rectified sine, 10${NB}V peak. Raise the orange rectangle until its area matches the area under the curve: its height is then the average voltage.`,
      sim: avgSim('full'),
      goal: {
        check: (s, c) => balanced(c, 'full'),
        done: `The exact average is (1/10)∫₀¹⁰ |10 sin(2πt/10)|${NB}dt = 2V<sub>p</sub>/π ≈ 6.37${NB}V, about 0.637 of the peak: the slider's nearest step is 6.25${NB}V.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, STEPS),
      text: (v) => `A voltage sits at <b>${v.V1}${NB}V</b> for ${v.t1}${NB}ms, then at <b>${minus(v.V2)}${NB}V</b> for ${v.t2}${NB}ms, over and over. What is its average value?`,
      answer: (v) => (v.V1 * v.t1 + v.V2 * v.t2) / (v.t1 + v.t2),
      unit: 'V',
      hint: 'Add the two rectangles\' areas (negative below 0) and divide by the length of one period.',
      solution: (v) => [`area over one period = ${v.V1} × ${v.t1} + ${v.V2 < 0 ? `(${minus(v.V2)})` : v.V2} × ${v.t2} = ${v.V1 * v.t1 + v.V2 * v.t2} V·ms`, `average = ${v.V1 * v.t1 + v.V2 * v.t2} / ${v.t1 + v.t2} = <b>${num((v.V1 * v.t1 + v.V2 * v.t2) / (v.t1 + v.t2), 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RECTIFIED),
      text: (v) => `A sine of <b>${v.Vp}${NB}V</b> peak goes through a <b>${v.kind}-wave</b> rectifier. What is the average (DC) value of its output? (Ignore the diodes' drop.)`,
      answer: (v) => (v.kind === 'full' ? 2 : 1) * v.Vp / Math.PI,
      unit: 'V',
      hint: (v) => (v.kind === 'full' ? 'Average one hump: (2/T)∫ V<sub>p</sub> sin(2πt/T) dt over half a period T/2.' : 'Half of each period is a hump and the other half is 0, so it is half the full-wave average.'),
      solution: (v) => [v.kind === 'full' ? 'full-wave: V<sub>avg</sub> = 2V<sub>p</sub>/π' : 'half-wave: the humps are half as often, V<sub>avg</sub> = V<sub>p</sub>/π', `= ${v.kind === 'full' ? `2 × ${v.Vp}` : v.Vp} / π = <b>${num(((v.kind === 'full' ? 2 : 1) * v.Vp) / Math.PI, 'V')}</b>`],
    },
    {
      type: 'choice',
      text: `What is the average value of v(t) = 10 sin(2πt/T)${NB}V over one whole period?`,
      options: ['0 V', '6.37 V', '3.18 V', '7.07 V'],
      answer: 0,
      hint: 'Compare the area of the positive half with the negative half.',
      why: 'The positive and negative halves have equal areas, so the integral over a period is 0 and so is the average. That is why AC meters that report an "average" rectify first and give the average of |v|, 6.37 V here.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ w: pick(rng, AVG_TASKS) }),
      text: (v) => `Now it's a <b>${WAVES[v.w].name}</b>, 10${NB}V peak. Set the rectangle to its average value (the nearest step), then press Check.`,
      sim: avgSim('half'),
      goal: { check: (s, c, v) => balanced(c, v.w) },
      hint: 'Match the two areas. The sawtooth is a triangle; the pulse is a rectangle 30 % of the period wide.',
      solution: (v) => [`average = (1/10) × area under the curve = ${num(waveAvg(v.w), 'V')}`, `The nearest step is <b>${num(Math.round(waveAvg(v.w) / AVG_STEP) * AVG_STEP)} V</b>`],
    },
  ],
};

// ---- Lesson 3: RMS ----
const LOAD = 10; // Ω
export const RMS_WAVES = {
  sine: { name: 'sine', f: sine },
  tri: { name: 'triangle wave', f: triangle },
  p25: { name: 'pulse train on 25 % of the time', f: pulse(0.25) },
  p64: { name: 'pulse train on 64 % of the time', f: pulse(0.64) },
};
const waveRms = (key) => VP * rms(RMS_WAVES[key].f, 0, 1);
const acPower = (key) => waveRms(key) ** 2 / LOAD;

function rmsScene(key, dc) {
  const f = RMS_WAVES[key].f;
  return {
    x: [0, PERIOD], y: [-11.5, 11.5], axes: { x: 't (ms)', y: 'v (V)' },
    shapes: [
      plot((t) => VP * f(t / PERIOD), 0, PERIOD, { n: 400 }),
      { type: 'line', from: [0, dc], to: [PERIOD, dc], tone: 'amber', width: 2 },
      { type: 'text', at: [0.2, -10.5], text: `orange: a steady ${num(dc)} V`, tone: 'amber' },
    ],
  };
}

const rmsSim = (key) => ({
  kind: 'scene',
  controls: [{ id: 'dc', label: 'DC voltage', min: 0, max: 10, step: 0.25, value: 0, unit: 'V' }],
  compute: (c, v) => ({ ac: acPower(v?.w ?? key), dc: (c.dc * c.dc) / LOAD }),
  draw: (c, v) => rmsScene(v?.w ?? key, c.dc),
  readouts: [{ label: 'heat from the wave', unit: 'W', get: (s) => s.ac }, { label: 'heat from the DC', unit: 'W', get: (s) => s.dc }],
});
const heatsSame = (c, key) => Math.abs(c.dc - waveRms(key)) <= 0.125 + 1e-9;

const PEAKS = [['rms', 5], ['rms', 24], ['rms', 325], ['peak', 6.3], ['peak', 12], ['peak', 120]].map(([ask, V]) => ({ ask, V }));
const PULSES = [5, 12].flatMap((Vp) => [0.25, 0.4, 0.81].map((D) => ({ Vp, D })));
const SPEAKERS = [[20, 8], [14, 4], [30, 8], [9, 4]].map(([Vp, R]) => ({ Vp, R }));
export const RMS_TASKS = ['tri', 'p25', 'p64'];

const rmsLesson = {
  id: 'calc2-u3-l3',
  title: 'RMS',
  sources: [
    { title: LIEC2, where: 'ch. 1, “Measurements of AC magnitude” (RMS: the DC that heats a resistor the same; peak, average and RMS)', url: LIEC_AC1 },
    { title: BOOK, where: '§4.3.4 How the definite integral is connected to a function’s average value', url: sec('sec-4-3-definite-integral') },
  ],
  steps: [
    {
      type: 'explain',
      text: `An AC voltage changes all the time, so which single number says how strong it is? For heating a resistor, the <b>RMS</b> value: the steady DC voltage that would heat the same resistor just as much. At each instant the power is v²/R, so the average power is (average of v²)/R. A DC voltage V gives V²/R, so the matching DC is <b>V<sub>rms</sub> = √(average of v²)</b>: the root of the mean of the square. For a sine, the average of sin² over a period is ½, so V<sub>rms</sub> = V<sub>p</sub>/√2 ≈ 0.707${NB}V<sub>p</sub>.`,
      figure: { kind: 'scene', draw: () => rmsScene('sine', 5) },
    },
    {
      type: 'sim',
      text: `A 10${NB}V peak sine and a steady DC voltage each drive a 10${NB}Ω resistor. Set the DC so the resistor heats <b>the same</b> (to the nearest step).`,
      sim: rmsSim('sine'),
      goal: {
        check: (s, c) => heatsSame(c, 'sine'),
        done: `The sine's average power is (½ × 10²)/10 = 5${NB}W, and a steady 10/√2 ≈ 7.07${NB}V gives the same: 7.07²/10 = 5${NB}W. The slider's nearest step is 7${NB}V. Not the peak (10${NB}V would give 10${NB}W) and not the average of |v| (6.37${NB}V).`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PEAKS),
      text: (v) => (v.ask === 'rms' ? `A sine has a peak of <b>${v.V}${NB}V</b>. What is its RMS value?` : `A sine measures <b>${v.V}${NB}V RMS</b> on a meter. What is its peak?`),
      answer: (v) => (v.ask === 'rms' ? v.V / Math.SQRT2 : v.V * Math.SQRT2),
      unit: 'V',
      hint: 'For a sine, V<sub>rms</sub> = V<sub>p</sub>/√2.',
      solution: (v) => (v.ask === 'rms' ? [`V<sub>rms</sub> = V<sub>p</sub>/√2 = ${v.V} / 1.414 = <b>${num(v.V / Math.SQRT2, 'V')}</b>`] : [`V<sub>p</sub> = √2 × V<sub>rms</sub> = 1.414 × ${v.V} = <b>${num(v.V * Math.SQRT2, 'V')}</b>`]),
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PULSES),
      text: (v) => `A pulse train is <b>${v.Vp}${NB}V</b> for ${num(100 * v.D)}${NB}% of each period and 0 the rest. What is its RMS value?`,
      answer: (v) => v.Vp * Math.sqrt(v.D),
      unit: 'V',
      hint: 'Square it first: v² is V<sub>p</sub>² for that share of the period and 0 otherwise. Average, then take the root.',
      solution: (v) => [`average of v² = ${v.Vp}² × ${v.D} = ${num(v.Vp * v.Vp * v.D)} V²`, `V<sub>rms</sub> = √${num(v.Vp * v.Vp * v.D)} = <b>${num(v.Vp * Math.sqrt(v.D), 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SPEAKERS),
      text: (v) => `An amplifier puts a <b>${v.Vp}${NB}V</b> peak sine across ${article(v.R)} <b>${v.R}${NB}Ω</b> speaker. What average power does the speaker take?`,
      answer: (v) => (v.Vp * v.Vp) / (2 * v.R), // Vrms² / R, written so the rounding matches the solution
      unit: 'W',
      hint: 'Use the RMS voltage in P = V²/R.',
      solution: (v) => [`V<sub>rms</sub> = ${v.Vp}/√2 = ${num(v.Vp / Math.SQRT2, 'V')}`, `P = V<sub>rms</sub>²/R = ${num(v.Vp * v.Vp / 2)} / ${v.R} = <b>${num((v.Vp * v.Vp) / 2 / v.R, 'W')}</b>`],
    },
    {
      type: 'choice',
      text: 'A full-wave rectified sine has an average of 0.637 V<sub>p</sub> and an RMS of 0.707 V<sub>p</sub>. Which one gives the power it delivers to a resistor?',
      options: ['The RMS: power goes with v², and the RMS is built from v²', 'The average: it is the DC value', 'Either: they are the same thing', 'Neither: only the peak sets the power'],
      answer: 0,
      hint: 'Power is v²/R at each instant. Is the average of v² the same as the square of the average of v?',
      why: 'The average of v² is not the square of the average of v. Power depends on v², so it is the RMS that matches a DC voltage for heating. The average tells you the DC part of the wave, not its power.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ w: pick(rng, RMS_TASKS) }),
      text: (v) => `Now the wave is a <b>${RMS_WAVES[v.w].name}</b>, 10${NB}V peak. Set the DC voltage that heats the 10${NB}Ω resistor the same (the nearest step), then press Check.`,
      sim: rmsSim('tri'),
      goal: { check: (s, c, v) => heatsSame(c, v.w) },
      hint: 'Make the two heat readouts match. For a triangle, V_rms = V_p/√3; for a pulse train, V_p·√(share of time on).',
      solution: (v) => [`V<sub>rms</sub> = ${num(waveRms(v.w), 'V')} (heat ${num(acPower(v.w), 'W')})`, `The nearest step is <b>${num(Math.round(waveRms(v.w) / 0.25) * 0.25)} V</b>`],
    },
  ],
};

export default {
  id: 'calc2-u3',
  title: 'Using integrals',
  lessons: [charge, averageValue, rmsLesson],
};
