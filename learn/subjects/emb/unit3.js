// Embedded Systems, Unit 3: ADC resolution; reading a sensor; sampling rate and aliasing.
// The ADC follows the book's converter: a 12-bit, 0 to 3.3 V ADC gives Vin × 4095 / 3.3.
import { formatSI as fmt, article } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const BOOK = 'Valvano & Yerraballi, Embedded Systems: Introduction to Arm Cortex-M Microcontrollers';
const CH14 = 'https://users.ece.utexas.edu/~valvano/Volume1/E-Book/C14_ADCdataAcquisition.htm';
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. IV (Digital)';
const DIGI13 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/DIGI_13.html';

const EXACT = { relTol: 0 }; // codes are whole numbers

// ---- The converter ----
// An n-bit ADC over 0 … vref: the nearest of the 2ⁿ codes, pinned at 0 and 2ⁿ − 1.
export function adcCode(vin, n, vref) {
  const top = 2 ** n - 1;
  return Math.min(top, Math.max(0, Math.round((vin * top) / vref)));
}
// The input change worth one code.
export const resolution = (n, vref) => vref / (2 ** n - 1);
// The frequency a sine of frequency f seems to have when sampled at fs.
export const alias = (f, fs) => Math.abs(f - fs * Math.round(f / fs));

// ---- Lesson 1: ADC resolution ----
// A 3-bit ADC, so each of its 8 codes is wide enough to see.
const VREF = 3.3, BITS3 = 3, TOP3 = 2 ** BITS3 - 1;
const STEP3 = resolution(BITS3, VREF);

function staircase(vin) {
  const pts = [[0, 0]];
  for (let k = 1; k <= TOP3; k++) {
    const x = (k - 0.5) * STEP3; // the code goes up halfway between two code voltages
    pts.push([x, k - 1], [x, k]);
  }
  pts.push([VREF, TOP3]);
  const code = adcCode(vin, BITS3, VREF);
  return {
    x: [0, 3.45], y: [0, 7.7], axes: { x: 'Vin (V)', y: 'code' },
    shapes: [
      { type: 'line', from: [0, 0], to: [VREF, TOP3], tone: 'muted', dash: true },
      { type: 'polyline', points: pts, tone: 'accent', width: 2.5 },
      { type: 'line', from: [vin, 0], to: [vin, code], tone: 'amber', dash: true },
      { type: 'circle', at: [vin, code], tone: 'amber' },
    ],
  };
}

const vinSlider = [{ id: 'v', label: 'Input voltage', min: 0, max: 3.3, step: 0.1, value: 1, unit: 'V' }];
const staircaseSim = {
  kind: 'scene',
  controls: vinSlider,
  compute: (c) => {
    const code = adcCode(c.v, BITS3, VREF);
    return { code, stands: code * STEP3 };
  },
  draw: (c) => staircase(c.v),
  readouts: [
    { label: 'Code', unit: '', get: (s) => s.code },
    { label: 'Code × resolution', unit: 'V', get: (s) => s.stands },
  ],
};

// Resolution questions, leaving out the book's own 12-bit, 3.3 V example.
const RES_CASES = [{ n: 8, vref: 3.3 }, { n: 10, vref: 3.3 }, { n: 8, vref: 5 }, { n: 10, vref: 5 }, { n: 12, vref: 5 }];

const adcResolution = {
  id: 'emb-u3-l1',
  title: 'ADC resolution',
  sources: [
    { title: BOOK, where: '§14.1 Data acquisition (range, precision, resolution)', url: CH14 },
    { title: BOOK, where: '§14.2 the ADC (“Range = Precision × Resolution”)', url: CH14 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An <b>ADC</b> (analog-to-digital converter) turns a voltage into a whole number, its <b>code</b>. An n-bit ADC has 2<sup>n</sup> codes, 0 to 2<sup>n</sup> − 1, spread over its <b>range</b>, here 0 to 3.3 V. The number of codes is its <b>precision</b>, and the voltage one code step is worth is its <b>resolution</b>: range ≈ precision × resolution. This 3-bit ADC has only 8 codes, so each step is 3.3 V ÷ 7 ≈ 0.47 V. The dashed line is the input it is trying to follow.',
      figure: { kind: 'scene', draw: () => staircase(1) },
    },
    {
      type: 'sim',
      text: 'Move the input until the ADC outputs code <b>5</b>. How wide is the band of voltages that gives 5?',
      sim: staircaseSim,
      goal: {
        check: (s) => s.code === 5,
        done: 'Every input from about 2.12 V to 2.59 V gives code 5. The ADC can’t tell those voltages apart: the difference is lost when the voltage becomes a number.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RES_CASES),
      text: (v) => `${article(v.n) === 'an' ? 'An' : 'A'} <b>${v.n}-bit</b> ADC measures 0 to <b>${v.vref} V</b>. What is its resolution, the voltage of one code step?`,
      unit: 'V',
      answer: (v) => resolution(v.n, v.vref),
      hint: 'Divide the range by the number of steps between the lowest and highest code, 2<sup>n</sup> − 1.',
      solution: (v) => [`${v.n} bits give codes 0 to ${2 ** v.n - 1}.`, `${v.vref} V ÷ ${2 ** v.n - 1} = <b>${fmt(resolution(v.n, v.vref), 'V')}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vin: pick(rng, [1.2, 2.2, 4.1]) }),
      text: (v) => `A <b>10-bit</b> ADC measures 0 to <b>5 V</b>. What code does it give for <b>${v.vin} V</b>, rounded to the nearest whole code?`,
      unit: '',
      tol: EXACT,
      answer: (v) => adcCode(v.vin, 10, 5),
      hint: 'Code = Vin × 1023 ÷ 5 V, rounded.',
      solution: (v) => [`${v.vin} × 1023 ÷ 5 = ${((v.vin * 1023) / 5).toFixed(2)}.`, `Rounded: <b>${adcCode(v.vin, 10, 5)}</b>.`],
    },
    {
      type: 'choice',
      text: 'You swap a 10-bit ADC for a 12-bit one with the same 0 to 3.3 V range. What do the two extra bits buy?',
      options: ['Steps about 4 times finer over the same range', 'A range 4 times bigger', 'Twice as many codes', 'Faster conversions'],
      answer: 0,
      hint: 'Count the codes: 2<sup>10</sup> against 2<sup>12</sup>.',
      why: '2<sup>12</sup> is 4 times 2<sup>10</sup>, so the same 3.3 V is cut into 4 times as many steps, each a quarter as wide. The range is set by the reference voltage, not by the bits.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [3, 4, 6]) }), // the slider starts on code 2
      text: (v) => `Set the input so the ADC outputs code <b>${v.t}</b>, then press Check.`,
      sim: staircaseSim,
      goal: { check: (s, c, v) => s.code === v.t },
      hint: 'Code k is centred on k × 0.47 V.',
      solution: (v) => [`Code ${v.t} stands for ${v.t} × 0.471 V = ${(v.t * STEP3).toFixed(2)} V.`, `Any input within about 0.24 V of that gives ${v.t}, for example <b>${(Math.round(v.t * STEP3 * 10) / 10).toFixed(1)} V</b>.`],
    },
  ],
};

// ---- Lesson 2: reading a sensor ----
// A 20 mm slide pot across 0 to 3.3 V, into a 12-bit ADC. Positions are in millimetres.
const LEN = 20, BITS12 = 12, TOP12 = 2 ** BITS12 - 1;
const potVolts = (x) => (x / LEN) * VREF;
const codeToX = (code) => (code * LEN) / TOP12;
const mm = (x) => `${x.toFixed(2)} mm`;

function sensorScene(x) {
  const v = potVolts(x), code = adcCode(v, BITS12, VREF), back = codeToX(code);
  const kx = 0.6 + (8.4 * x) / LEN;
  const box = (x0, label, value) => [
    { type: 'rect', from: [x0, 0.2], to: [x0 + 2.9, 2.4], tone: 'muted' },
    { type: 'text', at: [x0 + 1.45, 1.75], text: label, anchor: 'middle', dy: 5, tone: 'muted' },
    { type: 'text', at: [x0 + 1.45, 0.85], text: value, anchor: 'middle', dy: 5, tone: 'accent' },
  ];
  return {
    x: [0, 9.7], y: [0, 6], aspect: 1.9, axes: null, grid: false,
    shapes: [
      { type: 'text', at: [0.6, 5.4], text: 'slide pot, 0 to 20 mm', tone: 'muted' },
      { type: 'rect', from: [0.6, 4.1], to: [9.0, 4.5], tone: 'muted' },
      { type: 'rect', from: [kx - 0.25, 3.8], to: [kx + 0.25, 4.8], tone: 'amber' },
      { type: 'text', at: [0.6, 3.35], text: '0', anchor: 'middle', tone: 'muted' },
      { type: 'text', at: [9.0, 3.35], text: '20 mm', anchor: 'middle', tone: 'muted' },
      ...box(0.1, 'voltage', `${v.toFixed(3)} V`),
      { type: 'arrow', from: [3.0, 1.3], to: [3.4, 1.3], tone: 'muted' },
      ...box(3.4, 'ADC code', String(code)),
      { type: 'arrow', from: [6.3, 1.3], to: [6.7, 1.3], tone: 'muted' },
      ...box(6.7, 'position', mm(back)),
    ],
  };
}

const potSlider = [{ id: 'x', label: 'Pot position', min: 0, max: LEN, step: 0.5, value: 5, unit: 'mm' }];
const sensorSim = {
  kind: 'scene',
  controls: potSlider,
  compute: (c) => {
    const v = potVolts(c.x), code = adcCode(v, BITS12, VREF);
    return { v, code, back: codeToX(code) };
  },
  draw: (c) => sensorScene(c.x),
  readouts: [
    { label: 'Code', unit: '', get: (s) => s.code },
    { label: 'Position from the code', unit: 'mm', get: (s) => s.back },
  ],
};

const sensor = {
  id: 'emb-u3-l2',
  title: 'Reading a sensor',
  sources: [
    { title: BOOK, where: '§14.1 Data acquisition (the slide-pot position sensor)', url: CH14 },
    { title: BOOK, where: '§14.2 the ADC (the 12-bit, 0 to 3.3 V converter)', url: CH14 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A classic first sensor is a <b>slide pot</b> used to measure position. The pot turns position into a voltage, the ADC turns the voltage into a code, and software turns the code back into a position. Here a 20 mm pot spans 0 to 3.3 V into a <b>12-bit</b> ADC, codes 0 to 4095, so position = code × 20 mm ÷ 4095.',
      figure: { kind: 'scene', draw: () => sensorScene(5) },
    },
    {
      type: 'sim',
      text: 'Slide the pot until the ADC reads about <b>2048</b>, half of full scale.',
      sim: sensorSim,
      goal: {
        check: (s) => Math.abs(s.code - 2048) <= 20,
        done: 'Halfway along the pot gives half of 3.3 V, and half of 4095. Turning the code back into a position lands within a few micrometres of where the pot really is.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ code: pick(rng, [1024, 2867, 3500]) }),
      text: (v) => `The ADC reads <b>${v.code}</b>. Where is the pot, in millimetres?`,
      unit: 'mm',
      answer: (v) => codeToX(v.code),
      hint: 'Position = code × 20 mm ÷ 4095.',
      solution: (v) => [`${v.code} × 20 mm ÷ 4095`, `= <b>${mm(codeToX(v.code))}</b>.`],
    },
    {
      type: 'numeric',
      text: 'In theory, what is the smallest change in position this system can tell apart, in micrometres (µm)?',
      unit: 'µm',
      answer: () => (1000 * LEN) / TOP12,
      hint: 'One code step, turned into a position. 1 mm = 1000 µm.',
      solution: () => ['One code is worth 20 mm ÷ 4095 = 20 000 µm ÷ 4095.', `That is <b>${((1000 * LEN) / TOP12).toFixed(2)} µm</b>.`],
    },
    {
      type: 'choice',
      text: 'In a real build of this sensor, what usually sets how finely position can be measured?',
      options: ['Electrical noise, long before the last bit', 'The number of ADC bits, always', 'The sampling rate', 'The length of the pot'],
      answer: 0,
      hint: 'A real voltage wobbles a little from one reading to the next.',
      why: 'A few millivolts of noise moves the code by several steps, so the bottom bits jitter. In most systems the useful resolution is set by noise, not by the ADC’s bit count.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [819, 1638, 3276]) }),
      text: (v) => `Move the pot until the ADC reads <b>${v.t}</b>, then press Check.`,
      sim: sensorSim,
      goal: { check: (s, c, v) => Math.abs(s.code - v.t) <= 1 },
      hint: 'Position = code × 20 mm ÷ 4095.',
      solution: (v) => [`${v.t} × 20 mm ÷ 4095 = ${mm(codeToX(v.t))}.`, `Set the pot to <b>${codeToX(v.t).toFixed(1)} mm</b>.`],
    },
  ],
};

// ---- Lesson 3: sampling rate ----
const FS = 2000, PHASE = 0.6, WINDOW = 0.005; // 5 ms: 11 samples at 2 kHz
const signedAlias = (f) => f - FS * Math.round(f / FS); // the alias, with its direction

function samplingScene(f) {
  const ms = 1000;
  const wave = (g) => (tms) => Math.sin((2 * Math.PI * g * tms) / ms + PHASE);
  const dots = [];
  for (let k = 0; k * (ms / FS) <= WINDOW * ms + 1e-9; k++) {
    const t = (k * ms) / FS;
    dots.push({ type: 'circle', at: [t, wave(f)(t)], tone: 'amber' });
  }
  return {
    x: [0, 5], y: [-1.35, 1.35], axes: { x: 'time (ms)', y: 'V' },
    shapes: [
      plot(wave(f), 0, 5, { tone: 'muted', width: 1.5, n: 400 }),
      plot(wave(signedAlias(f)), 0, 5, { tone: 'accent', width: 2.5, dash: true, n: 200 }),
      ...dots,
    ],
  };
}

const fSlider = [{ id: 'f', label: 'Signal frequency', min: 100, max: 1900, step: 100, value: 300, unit: 'Hz' }];
const samplingSim = {
  kind: 'scene',
  controls: fSlider,
  compute: (c) => ({ perCycle: FS / c.f, apparent: alias(c.f, FS) }),
  draw: (c) => samplingScene(c.f),
  readouts: [
    { label: 'Samples per cycle', unit: '', get: (s) => s.perCycle },
    { label: 'Apparent frequency', unit: 'Hz', get: (s) => s.apparent },
  ],
};

const ALIAS_CASES = [{ f: 1700, fs: 2000 }, { f: 7000, fs: 8000 }, { f: 2600, fs: 2000 }, { f: 4500, fs: 4000 }];

const sampling = {
  id: 'emb-u3-l3',
  title: 'Sampling rate',
  sources: [
    { title: BOOK, where: '§14.4 Nyquist Theorem', url: CH14 },
    { title: LIEC, where: 'ch. 13, “Practical considerations of ADC circuits” (sample frequency, aliasing)', url: DIGI13 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A microcontroller reads its ADC at instants, <b>f<sub>s</sub></b> times a second (the <b>sampling rate</b>), usually from a timer interrupt. The <b>Nyquist theorem</b> says that to capture a signal of frequency f you must sample faster than twice it: <b>f<sub>s</sub> &gt; 2f</b>. Sample too slowly and the samples trace out a slower wave that was never there. This is called <b>aliasing</b>.',
      figure: { kind: 'scene', draw: () => samplingScene(300) },
    },
    {
      type: 'sim',
      text: 'The dots are samples taken at 2 kHz; the dashed wave is the slowest one that fits them. Raise the signal frequency until the samples start to lie: until the apparent frequency drops <b>below</b> the real one.',
      sim: samplingSim,
      goal: {
        check: (s, c) => s.apparent < c.f,
        done: 'Past f<sub>s</sub>/2 = 1000 Hz there are fewer than 2 samples per cycle, and the samples fit a slower wave (dashed) just as well. At 1500 Hz they are exactly what a 500 Hz wave would give: nothing in the numbers can tell the two apart.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ f: pick(rng, [440, 1000, 3400]) }),
      text: (v) => `A signal has frequencies up to <b>${v.f} Hz</b>. The Nyquist theorem says the sampling rate must be more than what?`,
      unit: 'Hz',
      answer: (v) => 2 * v.f,
      hint: 'f<sub>s</sub> &gt; 2f.',
      solution: (v) => [`f<sub>s</sub> &gt; 2 × ${v.f} Hz.`, `So more than <b>${2 * v.f} Hz</b>; in practice, quite a bit more.`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ALIAS_CASES),
      text: (v) => `A <b>${v.f} Hz</b> sine is sampled at <b>${v.fs} Hz</b>. What frequency do the samples appear to have?`,
      unit: 'Hz',
      answer: (v) => alias(v.f, v.fs),
      hint: 'Shift f by a whole number of f<sub>s</sub> until it lands between 0 and f<sub>s</sub>/2.',
      solution: (v) => {
        const k = Math.round(v.f / v.fs);
        return [`The nearest multiple of ${v.fs} Hz to ${v.f} Hz is ${k * v.fs} Hz.`, `|${v.f} − ${k * v.fs}| = <b>${alias(v.f, v.fs)} Hz</b>.`];
      },
    },
    {
      type: 'choice',
      text: 'How do designers stop frequencies above f<sub>s</sub>/2 from aliasing?',
      options: ['A low-pass filter in front of the ADC', 'A high-pass filter after the ADC', 'More ADC bits', 'Averaging the codes in software'],
      answer: 0,
      hint: 'Once a frequency has been sampled, its alias looks like a real signal.',
      why: 'An <b>anti-aliasing</b> low-pass filter removes the high frequencies before the ADC ever samples them. After sampling it is too late: the alias is already in the numbers.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [300, 600, 800]) }),
      text: (v) => `Find a signal <b>above 1000 Hz</b> that the 2 kHz samples make look like <b>${v.t} Hz</b>, then press Check.`,
      sim: samplingSim,
      goal: { check: (s, c, v) => c.f > 1000 && s.apparent === v.t },
      hint: 'Between 1000 Hz and 2000 Hz, the apparent frequency is 2000 Hz − f.',
      solution: (v) => [`2000 Hz − f = ${v.t} Hz.`, `So f = <b>${2000 - v.t} Hz</b>.`],
    },
  ],
};

export default { id: 'emb-u3', title: 'Analog input', lessons: [adcResolution, sensor, sampling] };
