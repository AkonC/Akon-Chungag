// RF & Wireless, Unit 4: modulation and bandwidth. AM's sidebands, FM's many side tones and
// Carson's rule, and the three basic digital schemes (ASK, FSK and PSK).
import { plot } from '../../js/scene.js';
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The free textbook this unit is checked against. Lesson text is our own wording.
const STEER = 'Steer, Microwave and RF Design I: Radio Systems (LibreTexts)';
const STEER_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Microwave_and_RF_Design_I_-_Radio_Systems_(Steer)/02%3A_Modulation/';

const NB = ' '; // a no-break space, so "8 kHz" never wraps at phone width
const TAU = 2 * Math.PI;
const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;

// AM by one tone: the carrier (height 1) and a side tone either side at fc ± fm, m/2 high.
export const amLines = (fc, fm, m) => [{ f: fc - fm, a: m / 2 }, { f: fc, a: 1 }, { f: fc + fm, a: m / 2 }];
// A message reaching up to fmax gives two sidebands each fmax wide.
export const amBandwidth = (fmax) => 2 * fmax;

// The Bessel function Jn(x) from its integral (1/π)∫₀^π cos(nτ − x·sin τ) dτ. The trapezoid
// rule on this smooth periodic integrand converges very fast once the step resolves its
// wiggles, so 2(|n| + |x|) + 64 points are plenty.
export function besselJ(n, x) {
  if (n < 0) return (n % 2 ? -1 : 1) * besselJ(-n, x);
  const N = Math.ceil(2 * (n + Math.abs(x))) + 64;
  let s = 0;
  for (let k = 0; k <= N; k++) {
    const t = (Math.PI * k) / N;
    s += (k === 0 || k === N ? 0.5 : 1) * Math.cos(n * t - x * Math.sin(t));
  }
  return s / N;
}

// FM by one tone: side tones fm apart, the nth one |Jn(β)| high, β = Δf/fm. The lines run out
// to n = ±(⌈β⌉ + 4), past which they are too small to draw.
export function fmLines(fc, df, fm) {
  const beta = df / fm, top = Math.ceil(beta) + 4;
  return Array.from({ length: 2 * top + 1 }, (_, k) => k - top).map((n) => ({ f: fc + n * fm, a: Math.abs(besselJ(n, beta)) }));
}
export const carson = (df, fm) => 2 * (df + fm);
// The share of the power in the lines inside Carson's band, |n| ≤ β + 1.
export function carsonShare(beta) {
  let s = 0;
  for (let n = -Math.floor(beta) - 1; n <= Math.floor(beta) + 1; n++) s += besselJ(n, beta) ** 2;
  return s;
}

// Four bits (most significant first, one per unit of time) on a carrier of 3 cycles a bit.
// scheme 0 ASK: on for a 1, off for a 0. 1 FSK: 4 cycles a bit for a 1, 2 for a 0.
// 2 BPSK: the carrier for a 1, the carrier upside down (180°) for a 0.
export const SCHEMES = ['ASK', 'FSK', 'BPSK'];
const bitAt = (bits, t) => (bits >> (3 - Math.min(3, Math.floor(t)))) & 1;
export function keyed(bits, scheme, t) {
  const b = bitAt(bits, t);
  if (scheme === 0) return b ? Math.sin(TAU * 3 * t) : 0;
  if (scheme === 1) return Math.sin(TAU * (b ? 4 : 2) * t);
  return (b ? 1 : -1) * Math.sin(TAU * 3 * t);
}
const bitString = (bits) => bits.toString(2).padStart(4, '0');

// ---- Lesson 1: AM sidebands and bandwidth ----
const FC = 1000; // kHz: the carrier of a medium-wave station
const stem = (f, a, tone) => ({ type: 'line', from: [f, 0], to: [f, a], tone, width: 3 });

function amScene(c, W) {
  const lines = amLines(FC, c.fm, c.m);
  return {
    x: [FC - 12.5, FC + 12.5], y: [0, 1.3], axes: { x: 'f (kHz)', y: 'amplitude' },
    shapes: [
      { type: 'rect', from: [FC - W / 2, 0], to: [FC + W / 2, 1.18], tone: 'right' },
      { type: 'text', at: [FC, 1.18], text: `${num(W)}${NB}kHz channel`, anchor: 'middle', dy: -4, tone: 'right' },
      ...lines.map((l, k) => stem(l.f, l.a, k === 1 ? 'accent' : 'amber')),
      { type: 'line', from: [FC - c.fm, 0.82], to: [FC + c.fm, 0.82], tone: 'amber', dash: true },
      { type: 'text', at: [FC + c.fm, 0.82], text: 'BW', dx: 4, tone: 'amber' },
    ],
  };
}

const amSim = {
  kind: 'scene',
  controls: [
    { id: 'fm', label: 'tone f_m', min: 1, max: 10, step: 0.5, value: 2, unit: 'kHz' },
    { id: 'm', label: 'modulation index m', min: 0, max: 1, step: 0.05, value: 0.5, unit: '' },
  ],
  compute: (c) => ({ lsb: (FC - c.fm) * 1e3, usb: (FC + c.fm) * 1e3, bw: amBandwidth(c.fm) * 1e3 }),
  draw: (c, v) => amScene(c, v?.W ?? 8),
  readouts: [
    { label: 'lower sideband', unit: 'Hz', get: (s) => s.lsb },
    { label: 'upper sideband', unit: 'Hz', get: (s) => s.usb },
    { label: 'bandwidth', unit: 'Hz', get: (s) => s.bw },
  ],
};

const FMAX = [3.4, 4.5, 5, 7.5].map((f) => ({ f }));
const UPPER = [560, 880, 1240].flatMap((fc) => [2, 3.5, 5].map((fm) => ({ fc, fm })));
const CHANNELS = [6, 10, 15].map((W) => ({ W }));

const amLesson = {
  id: 'rf-u4-l1',
  title: 'AM sidebands and bandwidth',
  sources: [
    { title: STEER, where: '§2.4 Analog Modulation (AM: a carrier and lower and upper sidebands; one tone gives lines at fc − fm and fc + fm; both sidebands carry the same information)', url: `${STEER_URL}2.04%3A_Analog_Modulation` },
  ],
  steps: [
    {
      type: 'explain',
      text: `Unit 1 showed AM in time: the carrier's envelope follows the message. Look at the same wave as a <b>spectrum</b>, its frequencies, and a message tone f<sub>m</sub> turns into three lines: the carrier at f<sub>c</sub>, and two <b>side tones</b> at f<sub>c</sub> − f<sub>m</sub> and f<sub>c</sub> + f<sub>m</sub>, each m/2 as tall as the carrier. (Multiply out [1 + m·cos(2πf<sub>m</sub>t)]·cos(2πf<sub>c</sub>t) and the product of cosines splits into the two.) A real message, a band of tones up to f<sub>max</sub>, gives a <b>lower and an upper sideband</b>, each as wide as the message.`,
    },
    {
      type: 'sim',
      text: `A station's carrier is at 1000${NB}kHz, and its licence gives it the green 8${NB}kHz channel. Change the tone and see where the side tones go. Set the tone so the signal <b>exactly fills the channel</b>.`,
      sim: amSim,
      goal: { check: (s, c) => near(c.fm, 4), done: 'The side tones sit 4 kHz either side of the carrier, so the signal is 2 × 4 = 8 kHz wide. Notice m changes the side tones\' height, not where they are: the bandwidth depends only on the message\'s frequencies.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, FMAX),
      text: (v) => `A voice message holds frequencies up to ${num(v.f)}${NB}kHz. How much bandwidth does it take as ordinary AM (carrier and both sidebands)?`,
      answer: (v) => amBandwidth(v.f) * 1e3,
      unit: 'Hz',
      hint: 'Each sideband is as wide as the message, and there are two.',
      solution: (v) => [`BW = 2 × f<sub>max</sub> = 2 × ${num(v.f)} kHz = <b>${num(amBandwidth(v.f) * 1e3, 'Hz')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, UPPER),
      text: (v) => `A carrier at ${v.fc}${NB}kHz is amplitude modulated by a ${num(v.fm)}${NB}kHz tone. At what frequency is the upper side tone?`,
      answer: (v) => (v.fc + v.fm) * 1e3,
      unit: 'Hz',
      hint: 'The side tones are at f<sub>c</sub> ± f<sub>m</sub>.',
      solution: (v) => [`f<sub>c</sub> + f<sub>m</sub> = ${v.fc} kHz + ${num(v.fm)} kHz = <b>${num((v.fc + v.fm) * 1e3, 'Hz')}</b>`],
    },
    {
      type: 'choice',
      text: 'Single-sideband (SSB) radio sends only one of the two sidebands, and no carrier. Why does that still work?',
      options: [
        'Both sidebands carry the same message, so one is enough; SSB needs half the bandwidth',
        'The carrier holds most of the message',
        'SSB sends each sideband at twice the power, so nothing is lost',
        'It doesn\'t: SSB can only send tones, not speech',
      ],
      answer: 0,
      hint: 'Compare what is in the lower sideband with what is in the upper one.',
      why: 'The lower sideband is a mirror image of the upper one: the same message. The carrier carries none of it. Sending one sideband halves the bandwidth and saves the carrier\'s power, at the cost of a more complex receiver.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, CHANNELS),
      text: (v) => `A different channel: the station now gets <b>${v.W}${NB}kHz</b>. Set the highest tone it can send so the signal exactly fills the channel, then press Check.`,
      sim: amSim,
      goal: { check: (s, c, v) => near(amBandwidth(c.fm), v.W) },
      hint: 'Bandwidth = 2 f<sub>m</sub>.',
      solution: (v) => [`2f<sub>m</sub> = ${v.W} kHz, so f<sub>m</sub> = <b>${num(v.W / 2)} kHz</b>.`],
    },
  ],
};

// ---- Lesson 2: FM and Carson's rule ----
const SPAN = 100; // kHz either side of the carrier

function fmScene(c, target) {
  const lines = fmLines(0, c.df, c.fm), bw = carson(c.df, c.fm);
  const shapes = [
    { type: 'rect', from: [-bw / 2, 0], to: [bw / 2, 1.08], tone: 'right' },
    { type: 'text', at: [0, 1.08], text: 'Carson band', anchor: 'middle', dy: -4, tone: 'right' },
    ...lines.filter((l) => Math.abs(l.f) <= SPAN).map((l) => stem(l.f, l.a, l.f === 0 ? 'accent' : 'amber')),
  ];
  if (target) shapes.push(
    { type: 'line', from: [-target / 2, 0], to: [-target / 2, 1.2], tone: 'muted', dash: true },
    { type: 'line', from: [target / 2, 0], to: [target / 2, 1.2], tone: 'muted', dash: true },
  );
  // The vertical axis sits at the carrier, mid-plot, so the axis titles would land on the
  // lines; a short note in the corner says what the numbers are instead.
  shapes.push({ type: 'text', at: [-SPAN + 2, 1.17], text: 'kHz from fc', tone: 'muted' });
  return { x: [-SPAN, SPAN], y: [0, 1.25], axes: { x: null, y: null }, shapes };
}

const fmState = (c) => {
  const beta = c.df / c.fm;
  return { beta, bw: carson(c.df, c.fm) * 1e3, share: carsonShare(beta) * 100 };
};

const fmSim = {
  kind: 'scene',
  controls: [
    { id: 'df', label: 'peak deviation Δf', min: 5, max: 75, step: 5, value: 15, unit: 'kHz' },
    { id: 'fm', label: 'tone f_m', min: 5, max: 15, step: 1, value: 5, unit: 'kHz' },
  ],
  compute: (c) => fmState(c),
  draw: (c, v) => fmScene(c, v?.bw),
  readouts: [
    { label: 'β = Δf/f_m', get: (s) => s.beta },
    { label: 'Carson bandwidth', unit: 'Hz', get: (s) => s.bw },
    { label: 'power inside it', unit: '%', get: (s) => s.share },
  ],
};

const CARSON_CASES = [[25, 5], [40, 8], [3, 3], [60, 12], [10, 4]].map(([df, fm]) => ({ df, fm }));
const BETAS = [[30, 6], [12, 4], [45, 9], [5, 10]].map(([df, fm]) => ({ df, fm }));
const CARSON_TARGETS = [60, 100, 150].map((bw) => ({ bw }));
// Every slider pair that gives a Carson bandwidth, for the worked answer.
const pairsFor = (bw) => {
  const out = [];
  for (let fm = 5; fm <= 15; fm++) { const df = bw / 2 - fm; if (df >= 5 && df <= 75 && df % 5 === 0) out.push({ df, fm }); }
  return out;
};

const fmLesson = {
  id: 'rf-u4-l2',
  title: "FM and Carson's rule",
  sources: [
    { title: STEER, where: "§2.4 Analog Modulation (FM sidebands spaced fm with Bessel-function amplitudes Jn; Carson's rule, bandwidth 2(fm + Δf), holds about 98% of the energy; wideband and narrowband FM)", url: `${STEER_URL}2.04%3A_Analog_Modulation` },
  ],
  steps: [
    {
      type: 'explain',
      text: `In FM the message swings the carrier's frequency up and down by up to the <b>peak deviation Δf</b>. You might guess the signal is then 2Δf wide, but a tone f<sub>m</sub> makes FM's spectrum a whole row of side tones, <b>f<sub>m</sub> apart</b>, out to both sides. The nth side tone's height is |J<sub>n</sub>(β)|, a Bessel function of the <b>modulation index β = Δf/f<sub>m</sub></b>. In principle the row never ends, but the lines fade quickly past n ≈ β + 1.`,
    },
    {
      type: 'sim',
      text: `The spectrum is drawn around the carrier (0 = f<sub>c</sub>). The green band is <b>Carson's rule</b>, BW ≈ 2(Δf + f<sub>m</sub>). Watch the lines as you change Δf and f<sub>m</sub>, then set a signal with <b>β = 5</b> and a Carson bandwidth of <b>120${NB}kHz</b>.`,
      sim: fmSim,
      goal: { check: (s, c) => c.df === 50 && c.fm === 10, done: 'Δf = 50 kHz and f<sub>m</sub> = 10 kHz: β = 5 and 2(50 + 10) = 120 kHz. Nearly all the power is inside the band; the few lines outside it are small.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CARSON_CASES),
      text: (v) => `An FM transmitter has a peak deviation of ${v.df}${NB}kHz, and its message reaches ${v.fm}${NB}kHz. Using Carson's rule, what bandwidth does it need?`,
      answer: (v) => carson(v.df, v.fm) * 1e3,
      unit: 'Hz',
      hint: "Carson's rule: BW = 2(Δf + f<sub>m</sub>).",
      solution: (v) => [`BW = 2(${v.df} + ${v.fm}) kHz = <b>${num(carson(v.df, v.fm) * 1e3, 'Hz')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, BETAS),
      text: (v) => `An FM signal swings ${v.df}${NB}kHz either side of its carrier, carrying a ${v.fm}${NB}kHz tone. What is its modulation index β?`,
      answer: (v) => v.df / v.fm,
      hint: 'β = Δf/f<sub>m</sub>.',
      solution: (v) => [`β = ${v.df} kHz / ${v.fm} kHz = <b>${num(v.df / v.fm)}</b>`],
    },
    {
      type: 'choice',
      text: 'FM broadcast radio is called <b>wideband</b> FM. What does that mean?',
      options: [
        'The peak deviation is much bigger than the highest message frequency (β ≫ 1)',
        'The carrier is at a high frequency',
        'The message holds many frequencies',
        'It uses both sidebands',
      ],
      answer: 0,
      hint: 'Wide compared with what?',
      why: 'Wideband FM has Δf ≫ f<sub>m</sub>, so Carson\'s bandwidth is mostly 2Δf. It spends bandwidth to gain resistance to noise. Narrowband FM keeps Δf close to f<sub>m</sub> and uses less bandwidth.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, CARSON_TARGETS),
      text: (v) => `Fit a channel <b>${v.bw}${NB}kHz</b> wide (dashed): set Δf and f<sub>m</sub> so Carson's bandwidth is exactly ${v.bw}${NB}kHz, then press Check.`,
      sim: fmSim,
      goal: { check: (s, c, v) => near(carson(c.df, c.fm), v.bw) },
      hint: 'You need Δf + f<sub>m</sub> = half the channel.',
      solution: (v) => [`Δf + f<sub>m</sub> = ${v.bw} / 2 = ${v.bw / 2} kHz.`, `For example ${pairsFor(v.bw).map((p) => `<b>Δf = ${p.df}, f<sub>m</sub> = ${p.fm}</b>`).join(', or ')} (kHz).`],
    },
  ],
};

// ---- Lesson 3: ASK, FSK and PSK ----
function keyedScene(c, target) {
  const shapes = [];
  for (let k = 1; k < 4; k++) shapes.push({ type: 'line', from: [k, -1.3], to: [k, 1.3], tone: 'muted', dash: true });
  if (target) shapes.push(plot((t) => keyed(target.bits, target.scheme, t), 0, 4, { n: 4 * 4 * 24, tone: 'muted', width: 6 }));
  shapes.push(plot((t) => keyed(c.bits, c.scheme, t), 0, 4, { n: 4 * 4 * 24, tone: 'accent', width: 2 }));
  bitString(c.bits).split('').forEach((b, k) => shapes.push({ type: 'text', at: [k + 0.5, 1.55], text: b, anchor: 'middle', tone: 'amber' }));
  shapes.push({ type: 'text', at: [0.02, -1.6], text: SCHEMES[c.scheme], tone: 'ink' });
  if (target) shapes.push({ type: 'text', at: [3.98, -1.6], text: 'match the thick grey wave', anchor: 'end', tone: 'muted' });
  return { x: [0, 4], y: [-1.85, 1.85], aspect: 1.9, axes: null, grid: false, shapes };
}

const keyedSim = {
  kind: 'scene',
  controls: [
    { id: 'bits', label: 'bits (as a number)', min: 0, max: 15, step: 1, value: 0, unit: '' },
    { id: 'scheme', label: 'scheme (0 ASK, 1 FSK, 2 BPSK)', min: 0, max: 2, step: 1, value: 0, unit: '' },
  ],
  compute: (c) => ({ bits: c.bits }),
  draw: (c, v) => keyedScene(c, v?.target),
  readouts: [],
};

const STATES = [4, 8, 16, 64].map((M) => ({ M }));
const RATES = [[2, 4], [0.5, 16], [1.25, 8], [3, 2]].map(([sym, M]) => ({ sym, M }));
const EFFICIENCIES = [[6, 2], [10, 4], [4.5, 1.5], [7, 2]].map(([rate, bw]) => ({ rate, bw }));
const TARGETS = [[0b0110, 0], [0b1001, 1], [0b0101, 2], [0b1110, 1], [0b0011, 2]].map(([bits, scheme]) => ({ target: { bits, scheme } }));

const keyingLesson = {
  id: 'rf-u4-l3',
  title: 'ASK, FSK and PSK',
  sources: [
    { title: STEER, where: '§2.5 Digital Modulation (amplitude, frequency and phase shift keying; modulation efficiency = bit rate / bandwidth)', url: `${STEER_URL}2.05%3A_Digital_Modulation` },
    { title: STEER, where: '§2.6 Frequency Shift Keying, FSK', url: `${STEER_URL}2.06%3A_Frequency_Shift_Keying_FSK` },
    { title: STEER, where: '§2.13 Phase Shift Keying Modulation (BPSK has two phase states; with 2ⁿ states each symbol carries n bits)', url: `${STEER_URL}2.13%3A_Phase_Shift_Keying_Modulation` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Digital radio sends bits, and at each tick of its clock it puts the carrier in one of a few <b>states</b>, one per symbol. The three basic ways to tell a 1 from a 0 change one property of the carrier: <b>ASK</b> (amplitude shift keying) switches it on or off, <b>FSK</b> (frequency shift keying) moves it between two frequencies, and <b>PSK</b> (phase shift keying) flips its phase. Binary PSK, <b>BPSK</b>, uses two phases 180° apart: a 0 is the carrier upside down.',
    },
    {
      type: 'sim',
      text: 'Four bits go out, one per dashed slot, read left to right; the bits slider sets them as a number from 0 (0000) to 15 (1111). Try each scheme, then send <b>1011</b> using <b>BPSK</b>.',
      sim: keyedSim,
      goal: { check: (s, c) => c.bits === 0b1011 && c.scheme === 2, done: '1011 is 11 in binary. In BPSK the 0 shows as the same carrier flipped upside down: at each change of bit the wave jumps.' },
    },
    {
      type: 'choice',
      text: 'As the sim draws them, which schemes keep the carrier\'s amplitude (its envelope) the same all the time?',
      options: ['FSK and PSK', 'ASK only', 'all three', 'none of them'],
      answer: 0,
      hint: 'Which one turns the carrier off?',
      why: 'FSK changes only the frequency and PSK only the phase, so their envelopes stay constant; ASK carries its bits in the amplitude itself. FSK keeps that in practice, so it can use an efficient saturating amplifier. A real PSK transmitter smooths its data first to narrow the spectrum, and that brings back some change in amplitude.',
    },
    {
      type: 'explain',
      text: 'One symbol can carry more than one bit if the carrier has more states to choose from. With <b>M = 2ⁿ states, each symbol carries n bits</b>: QPSK uses 4 phases (2 bits a symbol), 8-PSK 8 phases (3 bits). The bit rate is then the <b>symbol rate × bits per symbol</b>. How many bits a second fit in each hertz of bandwidth is the <b>modulation efficiency</b>, bit rate ÷ bandwidth, in bit/s/Hz.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, STATES),
      text: (v) => `A modulation scheme has ${v.M} different states. How many bits does each symbol carry?`,
      answer: (v) => Math.log2(v.M),
      unit: 'bits',
      hint: 'M = 2ⁿ: what power of 2 is M?',
      solution: (v) => [`${v.M} = 2<sup>${Math.log2(v.M)}</sup>, so each symbol carries <b>${Math.log2(v.M)} bits</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RATES),
      text: (v) => `A link sends ${num(v.sym)} million symbols a second using a scheme with ${v.M} states. What is its bit rate?`,
      answer: (v) => v.sym * Math.log2(v.M),
      unit: 'Mbit/s',
      hint: 'Bit rate = symbol rate × log₂M.',
      solution: (v) => [`bits a symbol = log₂${v.M} = ${Math.log2(v.M)}`, `bit rate = ${num(v.sym)} M/s × ${Math.log2(v.M)} = <b>${num(v.sym * Math.log2(v.M))} Mbit/s</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, EFFICIENCIES),
      text: (v) => `A radio sends ${num(v.rate)}${NB}Mbit/s in a ${num(v.bw)}${NB}MHz-wide channel. What is its modulation efficiency?`,
      answer: (v) => v.rate / v.bw,
      unit: 'bit/s/Hz',
      hint: 'Efficiency = bit rate ÷ bandwidth.',
      solution: (v) => [`${num(v.rate)} Mbit/s ÷ ${num(v.bw)} MHz = <b>${num(v.rate / v.bw)} bit/s/Hz</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, TARGETS),
      text: 'Read a signal off the air: the thick grey wave is a received burst of four bits. Find the scheme and the bits that make your wave match it, then press Check.',
      sim: keyedSim,
      goal: { check: (s, c, v) => c.bits === v.target.bits && c.scheme === v.target.scheme },
      hint: 'Does the wave ever stop (ASK)? Does it change how tightly it wiggles (FSK)? Does it jump upside down at a slot edge (BPSK)?',
      solution: (v) => [`It is <b>${SCHEMES[v.target.scheme]}</b> carrying <b>${bitString(v.target.bits)}</b> (bits slider ${v.target.bits}, scheme ${v.target.scheme}).`],
    },
  ],
};

export default { id: 'rf-u4', title: 'Modulation', lessons: [amLesson, fmLesson, keyingLesson] };
