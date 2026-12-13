// RF & Wireless, Unit 1: frequency and wavelength, decibels, AM and FM.
import { plot } from '../../js/scene.js';
import { formatValue as num, minus } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const STEER = 'Steer, Microwave and RF Design I: Radio Systems (LibreTexts)';
const STEER_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Microwave_and_RF_Design_I_-_Radio_Systems_(Steer)/';
const RFINTRO = 'Kuphaldt, Introduction to RF';
const RFINTRO_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_rfintro.pdf';

const C = 3e8; // m/s, the speed of light rounded from 2.998 × 10⁸
const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const TAU = 2 * Math.PI;

// ---- Lesson 1: frequency and wavelength ----
const VIEW = 3; // metres of wave shown

// The wave at fMHz across the 3 m view, with 24 points for every cycle shown.
export function waveShape(fMHz) {
  const lambda = C / (fMHz * 1e6);
  return plot((x) => Math.sin((TAU * x) / lambda), 0, VIEW, { n: 24 * Math.ceil(VIEW / lambda), tone: 'accent' });
}

function waveScene(fMHz) {
  const lambda = C / (fMHz * 1e6);
  return {
    x: [0, VIEW], y: [-1.5, 1.9], axes: { x: 'distance (m)', y: 'field' },
    shapes: [
      waveShape(fMHz),
      { type: 'line', from: [0, 1.35], to: [lambda, 1.35], tone: 'amber', width: 2 },
      { type: 'line', from: [lambda, 1.2], to: [lambda, 1.5], tone: 'amber', width: 2 },
      lambda <= 1.8 // a short bar gets its label beside it, a long one above its middle
        ? { type: 'text', at: [lambda, 1.35], text: `λ = ${num(lambda, 'm')}`, dx: 6, dy: 4 }
        : { type: 'text', at: [lambda / 2, 1.35], text: `λ = ${num(lambda, 'm')}`, anchor: 'middle', dy: -6 },
    ],
  };
}

const waveSim = {
  kind: 'scene',
  controls: [{ id: 'f', label: 'frequency f', min: 100, max: 1000, step: 25, value: 200, unit: 'MHz' }],
  compute: (c) => ({ lambda: C / (c.f * 1e6) }),
  draw: (c) => waveScene(c.f),
  readouts: [{ label: 'wavelength λ', unit: 'm', get: (s) => s.lambda }],
};

const F_CASES = [{ f: 100e6, s: '100 MHz' }, { f: 900e6, s: '900 MHz' }, { f: 2.4e9, s: '2.4 GHz' }, { f: 5e9, s: '5 GHz' }];

const wavelength = {
  id: 'rf-u1-l1',
  title: 'Frequency & wavelength',
  sources: [
    { title: RFINTRO, where: '§3.1 Characteristics of RF (λ = c/f; the table of bands)', url: RFINTRO_URL },
    { title: STEER, where: '§1.2 RF and Microwave Engineering', url: `${STEER_URL}01%3A_Introduction_to_RF_and_Microwave_Systems/1.02%3A_RF_and_Microwave_Engineering` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A radio signal is an <b>electromagnetic wave</b>: electric and magnetic fields that oscillate as they travel through space at the speed of light, c ≈ 3.00 × 10⁸ m/s (2.998 × 10⁸, rounded). During one cycle of the signal the wave moves on by one <b>wavelength</b> λ, so <b>λ = c/f</b>. Higher frequency means shorter waves. Wavelength matters because antennas are sized in wavelengths, typically from a quarter of one up to a few.',
    },
    {
      type: 'sim',
      text: 'This is a radio wave frozen in time over 3 m. Tune the frequency until the wavelength is <b>0.5 m</b>.',
      sim: waveSim,
      goal: { check: (s) => near(s.lambda, 0.5), done: 'λ = c/f = 3 × 10⁸ / 600 × 10⁶ = 0.5 m. Six waves fit in 3 m. Triple the frequency and three times as many fit.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ ...pick(rng, F_CASES) }),
      text: (v) => `What is the wavelength of a ${v.s} signal? (c = 3 × 10⁸ m/s)`,
      answer: (v) => C / v.f,
      unit: 'm',
      hint: 'λ = c/f, with f in hertz.',
      solution: (v) => [`λ = c/f = 3 × 10⁸ / ${num(v.f, 'Hz')} = <b>${num(C / v.f, 'm')}</b>`],
    },
    {
      type: 'choice',
      text: 'You double a radio signal\'s frequency. Its wavelength…',
      options: ['halves', 'doubles', 'stays the same', 'is four times smaller'],
      answer: 0,
      hint: 'λ = c/f, and c doesn\'t change.',
      why: 'λ = c/f: with f twice as big, λ is half as long.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ lambda: pick(rng, [0.1, 1, 2, 3]) }),
      text: (v) => `A radio wave has a wavelength of ${num(v.lambda, 'm')}. What is its frequency?`,
      answer: (v) => C / v.lambda,
      unit: 'Hz',
      hint: 'Rearrange λ = c/f to f = c/λ.',
      solution: (v) => [`f = c/λ = 3 × 10⁸ / ${num(v.lambda, 'm')} = <b>${num(C / v.lambda, 'Hz')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ lambda: pick(rng, [1, 0.75, 0.5, 0.4]) }),
      text: (v) => `Tune the wave to a wavelength of <b>${num(v.lambda, 'm')}</b>, then press Check.`,
      sim: waveSim,
      goal: { check: (s, c, v) => near(s.lambda, v.lambda) },
      hint: 'f = c/λ.',
      solution: (v) => [`f = c/λ = 3 × 10⁸ / ${num(v.lambda, 'm')} = <b>${num(C / v.lambda, 'Hz')}</b>`],
    },
    {
      type: 'choice',
      text: 'Radio bands are named by frequency: VHF is 30–300 MHz, UHF 300 MHz–3 GHz, SHF 3–30 GHz. Which band is Wi-Fi at 2.4 GHz in?',
      options: ['UHF', 'VHF', 'SHF', 'HF'],
      answer: 0,
      hint: '2.4 GHz is 2400 MHz.',
      why: '2.4 GHz lies between 300 MHz and 3 GHz: Ultra High Frequency. Its wavelength is 12.5 cm, inside UHF\'s 1 m to 10 cm.',
    },
  ],
};

// ---- Lesson 2: decibels ----
const dbm = (mW) => 10 * Math.log10(mW);
const fromDbm = (d) => 10 ** (d / 10); // mW

function gainScene(G) {
  const P = fromDbm(G);
  const shapes = [{ type: 'text', at: [-1, 3.2], text: `1 mW in  →  +${G} dB  →  ${num(P / 1000, 'W')} out = ${G} dBm` }];
  for (const [d, label] of [[0, '1 mW'], [10, '10 mW'], [20, '100 mW'], [30, '1 W']]) {
    shapes.push({ type: 'line', from: [d, 0.9], to: [d, 2.3], tone: 'muted' });
    shapes.push({ type: 'text', at: [d, 0.9], text: label, anchor: 'middle', dy: 14 });
  }
  shapes.push({ type: 'rect', from: [0, 1.2], to: [Math.max(G, 0.3), 2.0], tone: 'accent' });
  return { x: [-2, 32], y: [0, 3.6], aspect: 2.6, axes: null, grid: false, shapes };
}

const gainSim = {
  kind: 'scene',
  controls: [{ id: 'G', label: 'amplifier gain', min: 0, max: 30, step: 1, value: 5, unit: 'dB' }],
  compute: (c) => ({ mW: fromDbm(c.G) }),
  draw: (c) => gainScene(c.G),
  readouts: [{ label: 'output', unit: 'mW', get: (s) => s.mW }, { label: 'output', unit: 'dBm', get: (s, c) => c.G }],
};

const P_CASES = [{ mW: 0.1, s: '0.1 mW' }, { mW: 0.5, s: '0.5 mW' }, { mW: 10, s: '10 mW' }, { mW: 50, s: '50 mW' }, { mW: 1000, s: '1 W' }];

const decibels = {
  id: 'rf-u1-l2',
  title: 'Decibels: dB and dBm',
  sources: [
    { title: STEER, where: '§1.6 RF Power Calculations', url: `${STEER_URL}01%3A_Introduction_to_RF_and_Microwave_Systems/1.06%3A_RF_Power_Calculations` },
    { title: RFINTRO, where: '§4.1 Decibels', url: RFINTRO_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Radio powers span a huge range, from watts leaving a transmitter to around 10⁻¹⁴ W reaching a receiver, so engineers use a log scale. A power ratio in <b>decibels</b> is 10 log₁₀(P/P<sub>ref</sub>). With P<sub>ref</sub> = 1 mW the unit is <b>dBm</b>: 1 mW = 0 dBm, 10 mW = 10 dBm, 1 W = 30 dBm. With P<sub>ref</sub> = 1 W it is <b>dBW</b>. On this scale, gains and losses in dB simply <b>add</b> to a power in dBm.',
    },
    {
      type: 'sim',
      text: 'A 1 mW (0 dBm) signal goes into an amplifier. Set the gain so that <b>100 mW</b> comes out. The bar is on a log scale: each mark is ten times the last.',
      sim: gainSim,
      goal: { check: (s) => near(s.mW, 100, 1e-6), done: '20 dB is ×10 twice: 1 mW × 100 = 100 mW = 20 dBm. Each extra 10 dB is another ×10, so the bar moves as far for 1 → 10 mW as for 100 mW → 1 W.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ ...pick(rng, P_CASES) }),
      text: (v) => `What is ${v.s} in dBm?`,
      answer: (v) => dbm(v.mW),
      unit: 'dBm',
      tol: { absTol: 0.05 },
      hint: 'P<sub>dBm</sub> = 10 log₁₀(P / 1 mW).',
      solution: (v) => [`P<sub>dBm</sub> = 10 log₁₀(${v.s} / 1 mW) = 10 log₁₀(${v.mW}) = <b>${num(dbm(v.mW), 'dBm')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ d: pick(rng, [-10, 20, 30]) }),
      text: (v) => `A signal is ${minus(v.d)} dBm. What is its power?`,
      answer: (v) => fromDbm(v.d) / 1000,
      unit: 'W',
      hint: 'Undo the log: P = 1 mW × 10<sup>dBm/10</sup>.',
      solution: (v) => [`P = 1 mW × 10<sup>${v.d}/10</sup> = ${num(fromDbm(v.d))} mW = <b>${num(fromDbm(v.d) / 1000, 'W')}</b>`],
    },
    {
      type: 'choice',
      text: 'Adding 3 dB of gain multiplies a signal\'s power by about…',
      options: ['2', '3', '10', '30'],
      answer: 0,
      hint: '10 log₁₀(2) = ?',
      why: '10 log₁₀(2) ≈ 3.01, so +3 dB is about ×2 and −3 dB about half. +10 dB is exactly ×10.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ p: pick(rng, [-10, -15, -5]), g: pick(rng, [23, 26, 30]), l: pick(rng, [2, 3, 6]) }),
      text: (v) => `A ${minus(v.p)} dBm signal goes through a ${v.g} dB amplifier, then a cable that loses ${v.l} dB. What power comes out, in dBm?`,
      answer: (v) => v.p + v.g - v.l,
      unit: 'dBm',
      hint: 'In dB, gains add and losses subtract.',
      solution: (v) => [`${minus(v.p)} dBm + ${v.g} dB − ${v.l} dB = <b>${minus(v.p + v.g - v.l)} dBm</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ mW: pick(rng, [10, 1000, 2]) }),
      text: (v) => `Same 1 mW input. Set the gain so that <b>${num(v.mW / 1000, 'W')}</b> comes out (within 1%), then press Check.`,
      sim: gainSim,
      goal: { check: (s, c, v) => Math.abs(s.mW - v.mW) <= 0.01 * v.mW },
      hint: 'Gain in dB = 10 log₁₀(P<sub>out</sub>/P<sub>in</sub>).',
      solution: (v) => [`G = 10 log₁₀(${num(v.mW / 1000, 'W')} / 1 mW) = 10 log₁₀(${v.mW}) ≈ <b>${Math.round(dbm(v.mW))} dB</b>`],
    },
  ],
};

// ---- Lesson 3: AM and FM ----
const FC = 20, FMSG = 2; // carrier and message cycles across the view
const msg = (t) => Math.cos(TAU * FMSG * t);

function amScene(m) {
  return {
    x: [0, 1], y: [-2.3, 2.3], axes: { x: 't', y: 'x(t)' },
    shapes: [
      plot((t) => (1 + m * msg(t)) * Math.cos(TAU * FC * t), 0, 1, { n: 24 * FC, tone: 'accent' }),
      plot((t) => 1 + m * msg(t), 0, 1, { tone: 'amber', dash: true }),
      plot((t) => -(1 + m * msg(t)), 0, 1, { tone: 'amber', dash: true }),
    ],
  };
}

const amSim = {
  kind: 'scene',
  controls: [{ id: 'm', label: 'modulation index m', min: 0, max: 1, step: 0.1, value: 0, unit: '' }],
  draw: (c) => amScene(c.m),
  readouts: [
    { label: 'peak', unit: '× A', get: (s, c) => 1 + c.m },
    { label: 'trough', unit: '× A', get: (s, c) => 1 - c.m },
  ],
};

// FM: the frequency swings 6 cycles either side of 12 as the message goes from −1 to 1.
function fmScene() {
  const fc = 12, dev = 6;
  return {
    x: [0, 1], y: [-1.3, 3.5], aspect: 1.6, axes: null, grid: false,
    shapes: [
      plot((t) => 2.4 + 0.8 * msg(t), 0, 1, { tone: 'amber' }),
      { type: 'text', at: [0, 3.35], text: 'message' },
      plot((t) => Math.cos(TAU * fc * t + (dev / FMSG) * Math.sin(TAU * FMSG * t)), 0, 1, { n: 24 * (fc + dev), tone: 'accent' }),
      { type: 'text', at: [0, 1.25], text: 'FM wave' },
    ],
  };
}

const modulation = {
  id: 'rf-u1-l3',
  title: 'AM and FM',
  sources: [
    { title: STEER, where: '§2.4 Analog Modulation (§2.4.1 AM, §2.4.3 FM)', url: `${STEER_URL}02%3A_Modulation/2.04%3A_Analog_Modulation` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'To send a message, such as a voice, by radio, we use it to vary a high-frequency <b>carrier</b> wave: that is <b>modulation</b>. In <b>amplitude modulation</b> (AM), x(t) = A[1 + m·y(t)] cos(2πf<sub>c</sub>t). Here A is the carrier\'s amplitude, f<sub>c</sub> its frequency, y(t) the message scaled so its biggest size is 1, and m the <b>modulation index</b>. The message changes far more slowly than the carrier, so x(t) looks like a carrier whose height slowly rises and falls. Its outline is the <b>envelope</b>, and in AM the envelope has the shape of the message.',
    },
    {
      type: 'sim',
      text: 'A carrier (20 cycles here) is modulated by a slow message (2 cycles). The dashed lines are the envelope. Set the wave to <b>50% modulation</b>.',
      sim: amSim,
      goal: { check: (s, c) => near(c.m, 0.5), done: 'm = 0.5 is 50% modulation: the amplitude swings between 0.5A and 1.5A, so there is always some signal. The envelope follows the message, which is what a simple AM receiver recovers.' },
    },
    {
      type: 'choice',
      text: 'In AM, which property of the carrier carries the message?',
      options: ['its amplitude', 'its frequency', 'its wavelength', 'its speed'],
      answer: 0,
      hint: 'What does the A in AM stand for?',
      why: 'AM varies the carrier\'s amplitude: its envelope traces the message while the frequency stays fixed.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ m: pick(rng, [0.25, 0.5, 0.8]) }),
      text: (v) => `A carrier of amplitude A = 1 V is amplitude modulated with m = ${v.m} by a message whose peak is 1. What is the peak amplitude of the modulated wave?`,
      answer: (v) => 1 + v.m,
      unit: 'V',
      hint: 'The amplitude is A[1 + m·y(t)], and y(t) is at most 1.',
      solution: (v) => [`peak = A(1 + m) = 1 V × (1 + ${v.m}) = <b>${num(1 + v.m, 'V')}</b>`],
    },
    {
      type: 'explain',
      text: 'In <b>frequency modulation</b> (FM), the message varies the carrier\'s <b>frequency</b> instead, and the amplitude stays the same: an FM wave has a constant envelope. Below, the waves bunch up where the message is high and spread out where it is low (some hardware does it the other way round).',
      figure: { kind: 'scene', draw: fmScene },
    },
    {
      type: 'sim-task',
      text: 'Make the AM wave <b>100% modulated</b>: the envelope just touches zero. Then press Check.',
      sim: amSim,
      goal: { check: (s, c) => near(c.m, 1) },
      hint: 'The envelope\'s lowest point is A(1 − m).',
      solution: ['A(1 − m) = 0 when m = 1.', 'Set m = <b>1</b>: 100% modulation. At the envelope\'s low points there is no signal at all.'],
    },
    {
      type: 'choice',
      text: 'In FM, what does the message change?',
      options: ['the carrier\'s frequency', 'the carrier\'s amplitude', 'the speed of the wave', 'nothing: FM sends the message separately'],
      answer: 0,
      hint: 'F is for…',
      why: 'FM moves the carrier\'s frequency up and down with the message; its amplitude, and so its envelope, stays constant.',
    },
  ],
};

export default { id: 'rf-u1', title: 'Waves & decibels', lessons: [wavelength, decibels, modulation] };
