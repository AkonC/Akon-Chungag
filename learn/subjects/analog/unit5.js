// Analog Electronics, Unit 5: frequency response. Gains in decibels, the low cut-off a coupling
// capacitor sets (a lead network on a Bode plot), and the op amp's gain-bandwidth trade.
import { formatValue } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const FOP = 'Fiore, Operational Amplifiers and Linear Integrated Circuits: Theory and Application';
const FOP_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Operational_Amplifiers_and_Linear_Integrated_Circuits_-_Theory_and_Application_(Fiore)/';
const FOP12 = `${FOP_URL}01%3A_Introductory_Concepts_and_Fundamentals/1.02%3A_The_Decibel`;
const FOP13 = `${FOP_URL}01%3A_Introductory_Concepts_and_Fundamentals/1.03%3A_Bode_Plots`;
const FOP53 = `${FOP_URL}05%3A_Practical_Limitations_of_Op_Amp_Circuits/5.03%3A_Gain-Bandwidth_Product`;
const FSD = 'Fiore, Semiconductor Devices: Theory and Application';
const FSD64 = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/06%3A_Amplifier_Concepts/6.4%3A_Frequency_Response_and_Noise';

// ---- the formulas ----
export const db = (a) => 20 * Math.log10(a);
export const cutoff = (R, C) => 1 / (2 * Math.PI * R * C);
export const highPass = (f, fc) => (f / fc) / Math.sqrt(1 + (f / fc) ** 2);
export const noiseGain = (rf, ri) => 1 + rf / ri;
export const closedBW = (gbw, ng) => gbw / ng;
// Bode charts stop at −60 dB; anything lower sits on the floor.
export const DB_MIN = -60;
export const onChart = (d) => Math.max(DB_MIN, d);
const dB = (x) => formatValue(x, 'dB');

// ---- Lesson 1: decibels ----
function stageScene(a1, a2) {
  const d1 = db(a1), d2 = db(a2), tot = d1 + d2;
  const label = (x, y, text, tone) => ({ type: 'text', at: [x, y + 2.5], text, anchor: 'middle', tone });
  return {
    x: [0, 10],
    y: [-10, 72],
    axes: null,
    shapes: [
      { type: 'line', from: [0.2, 0], to: [9.8, 0], tone: 'muted', width: 1.5 },
      ...(d1 > 0 ? [{ type: 'rect', from: [0.6, 0], to: [2.6, d1], tone: 'accent' }] : []),
      ...(d2 > 0 ? [{ type: 'rect', from: [3.6, 0], to: [5.6, d2], tone: 'amber' }] : []),
      ...(d1 > 0 ? [{ type: 'rect', from: [7, 0], to: [9.2, d1], tone: 'accent' }] : []),
      ...(d2 > 0 ? [{ type: 'rect', from: [7, d1], to: [9.2, tot], tone: 'amber' }] : []),
      label(1.6, d1, dB(d1), 'accent'),
      label(4.6, d2, dB(d2), 'amber'),
      label(8.1, tot, dB(tot), 'ink'),
      { type: 'text', at: [1.6, -6], text: `stage 1 ×${a1}`, anchor: 'middle', tone: 'muted' },
      { type: 'text', at: [4.6, -6], text: `stage 2 ×${a2}`, anchor: 'middle', tone: 'muted' },
      { type: 'text', at: [8.1, -6], text: `total ×${a1 * a2}`, anchor: 'middle', tone: 'muted' },
    ],
  };
}
const aCtl = (id, label) => ({ id, label, min: 1, max: 40, step: 1, value: 1, unit: '' });
const stageSim = (readouts) => ({
  kind: 'scene',
  controls: [aCtl('a1', 'Stage 1 gain A₁'), aCtl('a2', 'Stage 2 gain A₂')],
  compute: (c) => ({ d1: db(c.a1), d2: db(c.a2), total: db(c.a1 * c.a2), ratio: c.a1 * c.a2 }),
  draw: (c) => stageScene(c.a1, c.a2),
  ...(readouts ? {
    readouts: [
      { label: 'Stage 1', unit: 'dB', get: (s) => s.d1 },
      { label: 'Stage 2', unit: 'dB', get: (s) => s.d2 },
      { label: 'Total', unit: 'dB', get: (s) => s.total },
      { label: 'Total A₁ × A₂', unit: '', get: (s) => s.ratio },
    ],
  } : {}),
});
// For each sim-task target, a pair of whole gains whose product lands within 0.1 dB.
const DB_TASKS = [{ t: 20, a1: 2, a2: 5 }, { t: 34, a1: 5, a2: 10 }, { t: 46, a1: 8, a2: 25 }, { t: 52, a1: 16, a2: 25 }];

const decibels = {
  id: 'analog-u5-l1',
  title: 'Decibels',
  sources: [{ title: FOP, where: '§1.2 The Decibel (power gain 10 log G, voltage gain 20 log A, negative dB is a loss)', url: FOP12 }],
  steps: [
    {
      type: 'explain',
      text: 'Amplifier gains span huge ranges, so engineers often give them in <b>decibels</b>. For a voltage gain A, the gain in dB is <b>20 log₁₀ A</b> (for a power gain G it is 10 log₁₀ G). So ×10 in voltage is +20 dB, ×100 is +40 dB, ×1 is 0 dB, and a loss below ×1 comes out negative. The payoff: logs turn multiplying into adding, so the dB gains of stages in a chain simply <b>add</b>.',
      figure: { kind: 'scene', draw: () => stageScene(10, 4) },
    },
    {
      type: 'sim',
      text: 'Two amplifier stages in a chain. Make the total gain <b>40 dB</b> without leaving either stage at ×1.',
      sim: stageSim(true),
      goal: {
        check: (s, c) => c.a1 > 1 && c.a2 > 1 && Math.abs(s.total - 40) < 1e-9,
        done: '40 dB is ×100. Any pair that multiplies to 100 works, and in dB the two stages add to 40: 4 × 25 is 12.0 dB + 28.0 dB.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [3, 15, 50, 250]) }),
      text: (v) => `An amplifier has a voltage gain of ${v.a}. What is its gain in dB?`,
      unit: 'dB',
      answer: (v) => db(v.a),
      hint: 'A′ = 20 log₁₀ A.',
      solution: (v) => [`A′ = 20 log₁₀(${v.a}) = <b>${dB(db(v.a))}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ d: pick(rng, [17, 34, 44]) }),
      text: (v) => `A stage is rated at ${v.d} dB of voltage gain. What is that as an ordinary gain (V/V)?`,
      unit: '',
      answer: (v) => 10 ** (v.d / 20),
      hint: 'Undo 20 log₁₀: A = 10^(A′/20).',
      solution: (v) => [`A = 10^(${v.d} / 20) = <b>${formatValue(10 ** (v.d / 20), '')}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, [{ pin: 0.002, pout: 0.05 }, { pin: 0.5, pout: 8 }, { pin: 0.004, pout: 1 }]),
      text: (v) => `A power amplifier turns ${formatValue(v.pin, 'W')} in into ${formatValue(v.pout, 'W')} out. What is its power gain in dB?`,
      unit: 'dB',
      answer: (v) => 10 * Math.log10(v.pout / v.pin),
      hint: 'For power, G′ = 10 log₁₀(P<sub>out</sub> / P<sub>in</sub>).',
      solution: (v) => [`G = ${formatValue(v.pout, 'W')} / ${formatValue(v.pin, 'W')} = ${v.pout / v.pin}.`, `G′ = 10 log₁₀(${v.pout / v.pin}) = <b>${dB(10 * Math.log10(v.pout / v.pin))}</b>.`],
    },
    {
      type: 'choice',
      text: 'A 10:1 voltage divider passes a tenth of its input. What is its gain in dB?',
      options: ['−20 dB', '−10 dB', '+20 dB', '0.1 dB'],
      answer: 0,
      hint: '20 log₁₀(0.1) = ?',
      why: 'log₁₀(0.1) = −1, so the gain is 20 × (−1) = −20 dB. A negative dB gain is a loss.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, DB_TASKS),
      text: (v) => `The readouts are hidden. Set the two stages for a total of <b>${v.t} dB</b> (within 0.1 dB), then press Check.`,
      sim: stageSim(false),
      goal: { check: (s, c, v) => Math.abs(s.total - v.t) <= 0.1 },
      hint: 'Turn the dB target into a ratio, 10^(dB/20), then split it into two whole gains.',
      solution: (v) => [`${v.t} dB is ×${formatValue(10 ** (v.t / 20), '')}. For example ${v.a1} × ${v.a2} = ${v.a1 * v.a2} gives ${dB(db(v.a1 * v.a2))}.`],
    },
  ],
};

// ---- Lesson 2: the low cut-off ----
const RIN = 10000;
const LOG_F0 = 0, LOG_F1 = 5; // 1 Hz to 100 kHz
function bodeScene(fc, probe) {
  const lfc = Math.log10(fc);
  const shapes = [
    { type: 'line', from: [LOG_F0, -3], to: [LOG_F1, -3], tone: 'muted', dash: true, width: 1.5 },
    // the two asymptotes: 0 dB above f_c, rising 20 dB per decade up to it
    { type: 'line', from: [Math.max(LOG_F0, lfc - 3), onChart(-20 * Math.min(3, lfc - LOG_F0))], to: [lfc, 0], tone: 'amber', dash: true },
    { type: 'line', from: [lfc, 0], to: [LOG_F1, 0], tone: 'amber', dash: true },
    plot((x) => onChart(db(highPass(10 ** x, fc))), LOG_F0, LOG_F1, { n: 300, tone: 'accent', width: 3 }),
    { type: 'line', from: [lfc, DB_MIN], to: [lfc, 4], tone: 'amber', dash: true, width: 1.5 },
    { type: 'text', at: [lfc + 0.08, -50], text: 'cut-off', anchor: 'start', tone: 'amber' },
  ];
  if (probe) {
    const g = onChart(db(highPass(probe, fc)));
    shapes.push({ type: 'circle', at: [Math.log10(probe), g], tone: g >= -3.02 ? 'right' : 'wrong' });
  }
  return { x: [LOG_F0, LOG_F1], y: [DB_MIN, 14], axes: { x: 'log₁₀ f', y: 'gain (dB)' }, shapes };
}
const cCtl = { id: 'C', label: 'C', min: 1e-7, max: 4e-6, step: 1e-7, value: 2e-7, unit: 'F' };
const fcOf = (C) => cutoff(RIN, C);
const cutoffSim = (readouts) => ({
  kind: 'scene',
  controls: [cCtl],
  compute: (c) => ({ fc: fcOf(c.C), g20: db(highPass(20, fcOf(c.C))) }),
  draw: (c) => bodeScene(fcOf(c.C), 20),
  ...(readouts ? { readouts: [{ label: 'f_c', unit: 'Hz', get: (s) => s.fc }, { label: 'Gain at 20 Hz', unit: 'dB', get: (s) => s.g20 }] } : {}),
});
// The smallest C on the slider's grid whose cut-off is at or below f.
const smallestC = (f) => Math.ceil(1 / (2 * Math.PI * RIN * f) / 1e-7 - 1e-9) * 1e-7;

const lowCut = {
  id: 'analog-u5-l2',
  title: 'The low cut-off',
  sources: [
    { title: FOP, where: '§1.3 Bode Plots (the lead network: f_c = 1/(2πRC), 3 dB down at the break, 20 dB per decade, asymptotes)', url: FOP13 },
    { title: FSD, where: '§6.4 Frequency Response and Noise (coupling capacitors set the lower limit f₁; half-power points)', url: FSD64 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Between stages, a <b>coupling capacitor</b> passes the signal but blocks DC. Together with the next stage’s input resistance R<sub>in</sub> it forms a <b>lead network</b>, a high-pass filter. At high frequencies the capacitor is almost a short and the whole signal gets through; at low frequencies its reactance grows and the signal shrinks. The break is at <b>f<sub>c</sub> = 1 / (2πR<sub>in</sub>C)</b>, where the gain is 3 dB down; below it the gain falls <b>20 dB per decade</b> (a decade is ×10 in frequency). On a <b>Bode plot</b>, dB against frequency on a log scale, two straight dashed lines (the asymptotes) trace it closely.',
      figure: { kind: 'scene', draw: () => bodeScene(fcOf(1e-6)) },
    },
    {
      type: 'sim',
      text: 'R<sub>in</sub> = 10 kΩ. An audio amplifier should pass <b>20 Hz</b> (the dot) within 3 dB. Find the <b>smallest</b> C that does.',
      sim: cutoffSim(true),
      goal: {
        check: (s, c) => s.g20 >= -3.02 && c.C <= 8e-7 + 1e-12,
        done: 'C = 0.8 µF puts f<sub>c</sub> at 19.9 Hz, just below 20 Hz, so 20 Hz is 2.99 dB down. 0.7 µF would put f<sub>c</sub> at 22.7 Hz and lose 3.6 dB there.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ R: pick(rng, [4700, 22000, 47000]), C: pick(rng, [2.2e-7, 1e-6, 4.7e-6]) }),
      text: (v) => `A ${formatValue(v.C, 'F')} coupling capacitor feeds a stage with ${formatValue(v.R, 'Ω')} input resistance. Where is the low cut-off f<sub>c</sub>?`,
      unit: 'Hz',
      answer: (v) => cutoff(v.R, v.C),
      hint: 'f<sub>c</sub> = 1 / (2πRC).',
      solution: (v) => [`f<sub>c</sub> = 1 / (2π × ${formatValue(v.R, 'Ω')} × ${formatValue(v.C, 'F')}) = <b>${formatValue(cutoff(v.R, v.C), 'Hz')}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ fc: pick(rng, [30, 80, 150]), k: pick(rng, [2, 5, 10]) }),
      text: (v) => `A coupling network has f<sub>c</sub> = ${v.fc} Hz. Using the exact gain A = (f/f<sub>c</sub>) / √(1 + (f/f<sub>c</sub>)²), what is the gain in dB at f = ${formatValue(v.fc / v.k, 'Hz')}?`,
      unit: 'dB',
      answer: (v) => db(highPass(v.fc / v.k, v.fc)),
      hint: `f/f<sub>c</sub> is 1/k here. Find A, then 20 log₁₀ A. The asymptote would say −20 log₁₀ k dB.`,
      solution: (v) => {
        const a = highPass(v.fc / v.k, v.fc);
        return [`f/f<sub>c</sub> = 1/${v.k}, so A = (1/${v.k}) / √(1 + 1/${v.k * v.k}) = ${formatValue(a, '')}.`, `20 log₁₀(${formatValue(a, '')}) = <b>${dB(db(a))}</b>, close to the asymptote’s ${dB(-db(v.k))}.`];
      },
    },
    {
      type: 'choice',
      text: 'At exactly f<sub>c</sub>, how big is the output compared with mid-band?',
      options: ['About 0.707 of it: 3 dB down, half the power', 'Half of it: 6 dB down', 'The same: the break is where the drop starts', 'Zero: f<sub>c</sub> is where the signal stops'],
      answer: 0,
      hint: 'Put f = f<sub>c</sub> into A = (f/f<sub>c</sub>) / √(1 + (f/f<sub>c</sub>)²).',
      why: 'A = 1/√2 ≈ 0.707, which is −3.01 dB. Power goes with voltage squared, so it is half: these are the half-power points.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ f: pick(rng, [10, 25, 50]) }),
      text: (v) => `The readouts are hidden. With R<sub>in</sub> = 10 kΩ, pick the <b>smallest</b> C that puts f<sub>c</sub> at or below <b>${v.f} Hz</b>, then press Check.`,
      sim: cutoffSim(false),
      goal: { check: (s, c, v) => Math.abs(c.C - smallestC(v.f)) < 1e-12 },
      hint: 'Solve f<sub>c</sub> = 1 / (2πR<sub>in</sub>C) for C, then round up to the next 0.1 µF.',
      solution: (v) => [`C ≥ 1 / (2π × 10 kΩ × ${v.f} Hz) = ${formatValue(1 / (2 * Math.PI * RIN * v.f), 'F')}, so the smallest step is <b>${formatValue(smallestC(v.f), 'F')}</b>.`],
    },
  ],
};

// ---- Lesson 3: gain-bandwidth ----
const A_OL = 1e5; // 100 dB open-loop gain at DC
const G0 = 0, G1 = 8; // 1 Hz to 100 MHz
function gbwScene(gbw, ng) {
  const fb = gbw / A_OL, f2 = closedBW(gbw, ng), lgb = Math.log10(gbw);
  const olDb = (x) => db(Math.min(A_OL, gbw / 10 ** x));
  return {
    x: [G0, G1],
    y: [-10, 110],
    axes: { x: 'log₁₀ f', y: 'gain (dB)' },
    shapes: [
      plot(olDb, G0, G1, { n: 320, tone: 'muted', width: 2 }),
      plot((x) => Math.min(db(ng), olDb(x)), G0, G1, { n: 320, tone: 'accent', width: 3 }),
      { type: 'line', from: [Math.log10(f2), -10], to: [Math.log10(f2), db(ng)], tone: 'amber', dash: true, width: 1.5 },
      { type: 'text', at: [Math.log10(f2) + 0.1, -4], text: 'f₂', anchor: 'start', tone: 'amber' },
      { type: 'text', at: [Math.max(1.8, Math.log10(fb) + 0.2), 104], text: 'open loop', anchor: 'start', tone: 'muted' },
      { type: 'circle', at: [lgb, 0], tone: 'muted' },
      { type: 'text', at: [lgb - 0.1, 8], text: 'GBW', anchor: 'end', tone: 'muted' },
    ],
  };
}
const gbwCtl = { id: 'gbw', label: 'GBW', min: 5e5, max: 1e7, step: 5e5, value: 1.5e6, unit: 'Hz' };
const ngCtl = { id: 'ng', label: 'Noise gain', min: 2, max: 80, step: 2, value: 10, unit: '' };
const gbwSim = (readouts) => ({
  kind: 'scene',
  controls: [gbwCtl, ngCtl],
  compute: (c) => ({ f2: closedBW(c.gbw, c.ng), gdb: db(c.ng) }),
  draw: (c) => gbwScene(c.gbw, c.ng),
  ...(readouts ? { readouts: [{ label: 'Bandwidth f₂', unit: 'Hz', get: (s) => s.f2 }, { label: 'Gain', unit: 'dB', get: (s) => s.gdb }] } : {}),
});
const GBW_TASKS = [{ g: 10, bw: 3e5 }, { g: 20, bw: 2e5 }, { g: 40, bw: 1e5 }, { g: 50, bw: 1.5e5 }];
const leastGbw = (v) => Math.ceil((v.g * v.bw) / 5e5 - 1e-9) * 5e5;

const gainBandwidth = {
  id: 'analog-u5-l3',
  title: 'Gain–bandwidth',
  sources: [{ title: FOP, where: '§5.3 Gain-Bandwidth Product (the 20 dB per decade roll-off; GBW = f_unity; f₂ = GBW / noise gain, the same for inverting and non-inverting amps)', url: FOP53 }],
  steps: [
    {
      type: 'explain',
      text: 'An op amp’s own <b>open-loop</b> gain is huge at DC but starts falling at a low break frequency, often 10 to 100 Hz, at 20 dB per decade. Along that slope gain × frequency stays constant: the <b>gain–bandwidth product</b> GBW, which is also the frequency where the open-loop gain falls to 1. Add feedback and the gain is flat at the <b>noise gain</b> until it meets the open-loop line; the closed-loop bandwidth ends there: <b>f₂ = GBW / noise gain</b>. For both the inverting and the non-inverting amp, the noise gain is 1 + R<sub>f</sub>/R<sub>i</sub>.',
      figure: { kind: 'scene', draw: () => gbwScene(3e6, 30) },
    },
    {
      type: 'sim',
      text: 'You need a gain of at least <b>20</b> that stays flat to at least <b>250 kHz</b>. Choose the noise gain and an op amp’s GBW.',
      sim: gbwSim(true),
      goal: {
        check: (s, c) => c.ng >= 20 && s.f2 >= 2.5e5,
        done: 'A gain of 20 to 250 kHz needs GBW ≥ 20 × 250 kHz = 5 MHz. Gain and bandwidth trade: at the same GBW, a gain of 40 stops at half the frequency.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ gbw: pick(rng, [2e6, 3e6, 8e6]), pair: pick(rng, [[12000, 1000], [47000, 2200], [100000, 4700]]) }),
      text: (v) => `A non-inverting amplifier uses R<sub>f</sub> = ${formatValue(v.pair[0], 'Ω')} and R<sub>i</sub> = ${formatValue(v.pair[1], 'Ω')} with an op amp of GBW ${formatValue(v.gbw, 'Hz')}. What is its bandwidth f₂?`,
      unit: 'Hz',
      answer: (v) => closedBW(v.gbw, noiseGain(v.pair[0], v.pair[1])),
      hint: 'Noise gain = 1 + R<sub>f</sub>/R<sub>i</sub>; f₂ = GBW / noise gain.',
      solution: (v) => {
        const ng = noiseGain(v.pair[0], v.pair[1]);
        return [`Noise gain = 1 + ${formatValue(v.pair[0], 'Ω')} / ${formatValue(v.pair[1], 'Ω')} = ${formatValue(ng, '')}.`, `f₂ = ${formatValue(v.gbw, 'Hz')} / ${formatValue(ng, '')} = <b>${formatValue(closedBW(v.gbw, ng), 'Hz')}</b>.`];
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ gbw: pick(rng, [2e6, 5e6]), pair: pick(rng, [[10000, 10000], [33000, 3300], [22000, 1000]]) }),
      text: (v) => `An <b>inverting</b> amplifier has R<sub>f</sub> = ${formatValue(v.pair[0], 'Ω')} and R<sub>i</sub> = ${formatValue(v.pair[1], 'Ω')}, a gain of −${formatValue(v.pair[0] / v.pair[1], '')}. Its op amp has GBW ${formatValue(v.gbw, 'Hz')}. What is its bandwidth f₂?`,
      unit: 'Hz',
      answer: (v) => closedBW(v.gbw, noiseGain(v.pair[0], v.pair[1])),
      hint: 'Use the noise gain, 1 + R<sub>f</sub>/R<sub>i</sub>, not the signal gain.',
      solution: (v) => {
        const ng = noiseGain(v.pair[0], v.pair[1]);
        return [`Noise gain = 1 + ${formatValue(v.pair[0] / v.pair[1], '')} = ${formatValue(ng, '')}.`, `f₂ = ${formatValue(v.gbw, 'Hz')} / ${formatValue(ng, '')} = <b>${formatValue(closedBW(v.gbw, ng), 'Hz')}</b>.`];
      },
    },
    {
      type: 'choice',
      text: 'An inverting amp with a gain of −1 and a voltage follower use the same op amp. Which has more bandwidth?',
      options: ['The follower: its noise gain is 1, the inverting amp’s is 2', 'The inverting amp: its gain is negative', 'Neither: both have a gain of size 1', 'Neither: bandwidth doesn’t depend on the circuit'],
      answer: 0,
      hint: 'Work out 1 + R<sub>f</sub>/R<sub>i</sub> for each.',
      why: 'The follower has R<sub>f</sub> = 0, so its noise gain is 1 and f₂ = GBW. The inverting amp with R<sub>f</sub> = R<sub>i</sub> has noise gain 2, so it gets half the bandwidth.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, GBW_TASKS),
      text: (v) => `The readouts are hidden. Set the noise gain to <b>${v.g}</b> and pick the <b>least</b> GBW that keeps it flat to <b>${formatValue(v.bw, 'Hz')}</b>, then press Check.`,
      sim: gbwSim(false),
      goal: { check: (s, c, v) => c.ng === v.g && Math.abs(c.gbw - leastGbw(v)) < 1 },
      hint: 'GBW ≥ gain × bandwidth. Round up to the next 0.5 MHz.',
      solution: (v) => [`GBW ≥ ${v.g} × ${formatValue(v.bw, 'Hz')} = ${formatValue(v.g * v.bw, 'Hz')}, so the least choice is <b>${formatValue(leastGbw(v), 'Hz')}</b>.`],
    },
  ],
};

export default { id: 'analog-u5', title: 'Frequency response', lessons: [decibels, lowCut, gainBandwidth] };
