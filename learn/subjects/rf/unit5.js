// RF & Wireless, Unit 5: link budgets. Free-space path loss, adding every gain and loss from
// the transmitter to the receiver, and the noise that sets how weak a signal may get (the
// receiver's sensitivity) and how much margin a link keeps.
import { plot } from '../../js/scene.js';
import { formatValue as num, minus } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The free textbooks this unit is checked against. Lesson text is our own wording.
const MODEL = 'Kuphaldt, RF Link Budgets';
const MODEL_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_linkbudget.pdf';
const STEER = 'Steer, Microwave and RF Design I: Radio Systems (LibreTexts)';
const STEER_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Microwave_and_RF_Design_I_-_Radio_Systems_(Steer)/04%3A_Antennas_and_the_RF_Link/4.06%3A_The_RF_Link';

const NB = ' '; // a no-break space, so "120 dB" never wraps at phone width
const C = 3e8; // m/s, rounded as in units 1 and 2

// Free-space path loss in dB (a positive number we subtract): 20·log₁₀(4πd/λ), d in km and f
// in MHz. It holds only for a clear path with nothing in the way.
export const fspl = (dKm, fMHz) => 20 * Math.log10((4 * Math.PI * dKm * 1e3 * fMHz * 1e6) / C);
// Received power in dBm: the transmitter's power plus the antenna gains, less the cable losses
// at each end and the path loss (all in dB).
export const rxPower = ({ ptx, gt, gr, lt, lr, path }) => ptx + gt + gr - lt - lr - path;
// Thermal noise kTB: at 290 K, kT ≈ 4.00 × 10⁻²¹ W per hertz, which is −174 dBm in 1 Hz
// (our rounding). In a bandwidth of B hertz the floor rises by 10·log₁₀ B.
export const noiseFloor = (bHz) => -174 + 10 * Math.log10(bHz);
// The weakest signal the receiver can use: the noise floor, plus the receiver's own noise
// figure, plus the signal-to-noise ratio it needs, all in dB.
export const sensitivity = (bHz, nf, snr) => noiseFloor(bHz) + nf + snr;
export const margin = (prx, sens) => prx - sens;

const db = (x) => num(x, 'dB');
const dbm = (x) => num(x, 'dBm');

// ---- Lesson 1: free-space path loss ----
const lossSim = (task) => ({
  kind: 'scene',
  controls: [
    { id: 'f', label: 'frequency f', min: 100, max: 2500, step: 100, value: 900, unit: 'MHz' },
    { id: 'd', label: 'distance d', min: 1, max: 30, step: 1, value: 5, unit: 'km' },
  ],
  compute: (c) => ({ L: fspl(c.d, c.f), lam: C / (c.f * 1e6) }),
  draw: (c, v, s) => {
    const cap = (v && v.L) || 120;
    return {
      x: [0, 31], y: [70, 135], axes: { x: 'd (km)', y: 'loss (dB)' },
      shapes: [
        plot((d) => fspl(d, c.f), 1, 30, { tone: 'accent', width: 2.5 }),
        { type: 'line', from: [0, cap], to: [31, cap], tone: 'wrong', dash: true },
        { type: 'text', at: [1, cap], text: `${cap} dB`, dy: -6, tone: 'wrong' },
        { type: 'circle', at: [c.d, s.L], r: 5, tone: s.L <= cap ? 'right' : 'amber' },
      ],
    };
  },
  readouts: [
    { label: 'path loss', unit: 'dB', get: (s) => s.L },
    ...(task ? [] : [{ label: 'wavelength λ', unit: 'm', get: (s) => s.lam }]),
  ],
});
const longest = (f, cap) => { let d = 0; while (fspl(d + 1, f) <= cap) d++; return d; };

const LOSSES = [2, 5, 12].flatMap((d) => [433, 868, 2450].map((f) => ({ d, f })));
const TIMES = [4, 5, 8, 10].map((k) => ({ k }));
const REACH = [[900, 110], [400, 105], [1200, 115], [600, 100]].map(([f, L]) => ({ f, L }));

const lossLesson = {
  id: 'rf-u5-l1',
  title: 'Free-space path loss',
  sources: [
    { title: MODEL, where: '§3.2 Link budget fundamentals (path loss −20 log(4πD/λ) for clear free space; the inverse square law)', url: MODEL_URL },
    { title: STEER, where: '§4.6 The RF Link (LOS path loss 20 log(4πd/λ), used with the antenna gains)', url: STEER_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `A radio link has a budget, kept in decibels like a bank balance. The transmitter puts in power, antennas and amplifiers add gain, and everything else takes some away. The biggest loss is the trip itself. A wave spreads out as it travels, so the share of power that reaches a receiving antenna falls with the <b>square</b> of the distance, the inverse square law. For a clear path through empty space, the <b>free-space path loss</b> is <b>L = 20·log₁₀(4πd/λ)</b> dB, with d and λ in the same units. Anything in the way only adds more.`,
    },
    {
      type: 'sim',
      text: `The curve is the path loss against distance at the chosen frequency. Your link can afford at most 120${NB}dB of path loss. At <b>1800${NB}MHz</b>, find the <b>longest distance</b> (in whole km) that stays within it.`,
      sim: lossSim(false),
      goal: { check: (s, c) => c.f === 1800 && c.d === longest(1800, 120), done: `13${NB}km gives 119.8${NB}dB and 14${NB}km is over budget at 120.5${NB}dB. Notice how slowly the curve rises at the far end: each extra kilometre costs less than the one before, because loss grows with the logarithm of distance. Try a lower frequency and the same 120${NB}dB reaches much further.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, LOSSES),
      text: (v) => `What is the free-space path loss over ${v.d}${NB}km at ${v.f}${NB}MHz? (λ = c/f, with c = 3 × 10⁸${NB}m/s.)`,
      answer: (v) => fspl(v.d, v.f),
      unit: 'dB',
      hint: 'Find λ in metres, then 20·log₁₀(4πd/λ) with d in metres too.',
      solution: (v) => [`λ = 3 × 10⁸ / ${v.f} × 10⁶ = ${num(C / (v.f * 1e6), 'm')}`, `L = 20·log₁₀(4π × ${v.d * 1000} / ${num(C / (v.f * 1e6))}) = <b>${db(fspl(v.d, v.f))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, TIMES),
      text: (v) => `A receiver is moved ${v.k} times further from the transmitter, with nothing else changed. How much more path loss is there?`,
      answer: (v) => 20 * Math.log10(v.k),
      unit: 'dB',
      hint: 'Only d changes inside 20·log₁₀(4πd/λ).',
      solution: (v) => [`20·log₁₀(${v.k}d) − 20·log₁₀(d) = 20·log₁₀(${v.k}) = <b>${db(20 * Math.log10(v.k))}</b>`],
    },
    {
      type: 'choice',
      text: 'Why does doubling the distance add about 6 dB of path loss?',
      options: [
        'The power spreads over four times the area, and 10·log₁₀(4) ≈ 6',
        'The wave loses half its energy to the air every kilometre',
        'The wavelength doubles',
        'The antenna gain halves',
      ],
      answer: 0,
      hint: 'Think of the inverse square law.',
      why: 'At twice the distance the same power is spread over 2² = 4 times the area, so a receiving antenna of the same size catches a quarter of it: 10·log₁₀(4) ≈ 6.02 dB. In empty space nothing absorbs the energy: it just spreads out.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, REACH),
      text: (v) => `This link can afford at most ${v.L}${NB}dB of path loss. At <b>${v.f}${NB}MHz</b>, find the <b>longest whole number of km</b> within that, then press Check.`,
      sim: lossSim(true),
      goal: { check: (s, c, v) => c.f === v.f && c.d === longest(v.f, v.L) },
      hint: 'Set the frequency first, then move the distance up until the dot turns amber, and step back one.',
      solution: (v) => {
        const d = longest(v.f, v.L);
        return [`At ${v.f}${NB}MHz: ${d}${NB}km gives ${db(fspl(d, v.f))} and ${d + 1}${NB}km gives ${db(fspl(d + 1, v.f))}.`, `So the longest distance is <b>${d}${NB}km</b>.`];
      },
    },
  ],
};

// ---- Lesson 2: received power and sensitivity ----
const PATH10 = fspl(10, 900); // 10 km at 900 MHz
const SENS2 = -98, CABLE = 2;
const STAGES = ['Tx', 'cable', 'ant.', 'path', 'ant.', 'cable'];
function budgetState(c) {
  const lv = [c.p];
  for (const dl of [-CABLE, c.g, -PATH10, c.g, -CABLE]) lv.push(lv.at(-1) + dl);
  return { lv, prx: lv.at(-1) };
}
const budgetSim = {
  kind: 'scene',
  controls: [
    { id: 'p', label: 'transmitter power', min: 0, max: 30, step: 1, value: 10, unit: 'dBm' },
    { id: 'g', label: 'gain of each antenna', min: 0, max: 18, step: 3, value: 0, unit: 'dBi' },
  ],
  compute: (c) => budgetState(c),
  draw: (c, v, s) => {
    const pts = s.lv.flatMap((L, i) => [[i, L], [i + 1, L]]);
    return {
      x: [-0.3, 6.3], y: [-130, 60], axes: null,
      shapes: [
        { type: 'line', from: [-0.3, 0], to: [6.3, 0], tone: 'muted', dash: true },
        { type: 'text', at: [6.3, 0], text: '0 dBm', anchor: 'end', dy: -6, tone: 'muted' },
        { type: 'line', from: [-0.3, SENS2], to: [6.3, SENS2], tone: 'wrong', dash: true },
        { type: 'text', at: [0, SENS2], text: `sensitivity ${minus(SENS2)} dBm`, dy: 18, tone: 'wrong' },
        { type: 'polyline', points: pts, tone: 'accent', width: 3 },
        { type: 'circle', at: [6, s.prx], r: 5, tone: s.prx >= SENS2 ? 'right' : 'amber' },
        ...STAGES.map((t, i) => ({ type: 'text', at: [i + 0.5, 55], text: t, anchor: 'middle', tone: 'muted' })),
      ],
    };
  },
  readouts: [
    { label: 'received power', unit: 'dBm', get: (s) => s.prx },
    { label: 'above sensitivity', unit: 'dB', get: (s) => s.prx - SENS2 },
  ],
};

const RX_CASES = [
  { ptx: 27, gt: 9, gr: 6, lt: 1.5, lr: 2, path: 118 },
  { ptx: 20, gt: 12, gr: 12, lt: 3, lr: 3, path: 131 },
  { ptx: 14, gt: 3, gr: 3, lt: 0.5, lr: 0.5, path: 96 },
  { ptx: 30, gt: 15, gr: 8, lt: 2.5, lr: 1, path: 142 },
];
const PMIN_CASES = [
  { sens: -102, g: 18, l: 115 },
  { sens: -94, g: 24, l: 120 },
  { sens: -110, g: 10, l: 128 },
  { sens: -88, g: 30, l: 133 },
];

const budgetLesson = {
  id: 'rf-u5-l2',
  title: 'Received power & sensitivity',
  sources: [
    { title: MODEL, where: '§3.2 Link budget fundamentals (Prx = Ptx + Gtotal + Ltotal; receiver sensitivity; Ptx(min) = Prx(min) − (Gtotal + Ltotal))', url: MODEL_URL },
    { title: STEER, where: '§4.6 The RF Link (path loss used directly with the transmit and receive antenna gains)', url: STEER_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `Because every power is in dBm and every gain or loss in dB, a whole link adds up like a receipt. <b>Received power = transmitter power + antenna gains − cable losses − path loss.</b> A receiver needs some least power at its input to work reliably, called its <b>sensitivity</b>. The link works if the received power stays at or above it.`,
    },
    {
      type: 'sim',
      text: `The staircase follows the signal from the transmitter (left) through a 2${NB}dB cable, an antenna, 10${NB}km of path at 900${NB}MHz (${db(PATH10)}), another antenna and a 2${NB}dB cable. The receiver's sensitivity is ${minus(SENS2)}${NB}dBm. Licence rules cap your transmitter at <b>10${NB}dBm</b>. Get the received power <b>up to the sensitivity</b> without going over that cap.`,
      sim: budgetSim,
      goal: { check: (s, c) => c.p <= 10 && s.prx >= SENS2, done: 'More transmitter power would do it too, but the cap rules that out. Antenna gain counts twice, once at each end, so 6 dBi antennas add 12 dB to the link. Gain is often the cheaper fix.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RX_CASES),
      text: (v) => `A transmitter puts out ${v.ptx}${NB}dBm into a cable losing ${v.lt}${NB}dB, feeding a ${v.gt}${NB}dBi antenna. The path loses ${v.path}${NB}dB. The receiving antenna has ${v.gr}${NB}dBi of gain and its cable loses ${v.lr}${NB}dB. What power reaches the receiver?`,
      answer: (v) => rxPower(v),
      unit: 'dBm',
      hint: 'Add the gains to the transmitter power and subtract every loss.',
      solution: (v) => [`${v.ptx} − ${v.lt} + ${v.gt} − ${v.path} + ${v.gr} − ${v.lr} = <b>${dbm(rxPower(v))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PMIN_CASES),
      text: (v) => `A receiver's sensitivity is ${minus(v.sens)}${NB}dBm. The antennas add ${v.g}${NB}dB of gain in all, and the cables and path lose ${v.l}${NB}dB in all. What is the least transmitter power that still works?`,
      answer: (v) => v.sens - (v.g - v.l),
      unit: 'dBm',
      hint: 'Run the budget backwards: transmitter power = sensitivity − gains + losses.',
      solution: (v) => [`P<sub>tx</sub> = ${minus(v.sens)} − ${v.g} + ${v.l} = <b>${dbm(v.sens - (v.g - v.l))}</b>`],
    },
    {
      type: 'choice',
      text: 'What does a receiver\'s sensitivity tell you?',
      options: [
        'The least signal power at its input that it needs to work reliably despite noise',
        'The most power it can take before it is damaged',
        'How much gain its antenna has',
        'The frequency it is tuned to',
      ],
      answer: 0,
      hint: 'It is a power in dBm, and lower (more negative) is better.',
      why: 'Sensitivity is the weakest signal, usually given in dBm, that the receiver can use reliably with noise present. A receiver at −110 dBm can hear a weaker signal than one at −95 dBm.',
    },
  ],
};

// ---- Lesson 3: noise and link margin ----
const SNR = 10, TARGET = -100;
const noiseSim = {
  kind: 'scene',
  controls: [
    { id: 'b', label: 'bandwidth B', min: 100, max: 2000, step: 100, value: 1000, unit: 'kHz' },
    { id: 'nf', label: 'noise figure', min: 0, max: 12, step: 1, value: 3, unit: 'dB' },
  ],
  compute: (c) => ({ floor: noiseFloor(c.b * 1e3), sens: sensitivity(c.b * 1e3, c.nf, SNR) }),
  draw: (c, v, s) => ({
    // every value is negative, so the x axis would sit along the top: name it at the bottom instead
    x: [0, 2100], y: [-125, -85], axes: { x: '', y: 'dBm' },
    shapes: [
      plot((b) => noiseFloor(b * 1e3), 50, 2100, { tone: 'muted', width: 2 }),
      plot((b) => sensitivity(b * 1e3, c.nf, SNR), 50, 2100, { tone: 'accent', width: 2.5 }),
      { type: 'line', from: [0, TARGET], to: [2100, TARGET], tone: 'wrong', dash: true },
      { type: 'text', at: [80, TARGET], text: '−100 dBm', dy: -6, tone: 'wrong' },
      { type: 'text', at: [2100, -125], text: 'B (kHz)', anchor: 'end', dy: -6, tone: 'muted' },
      { type: 'text', at: [2100, s.floor], text: 'noise floor', anchor: 'end', dy: 16, tone: 'muted' },
      { type: 'circle', at: [c.b, s.sens], r: 5, tone: s.sens <= TARGET ? 'right' : 'amber' },
    ],
  }),
  readouts: [
    { label: 'noise floor', unit: 'dBm', get: (s) => s.floor },
    { label: 'sensitivity', unit: 'dBm', get: (s) => s.sens },
  ],
};
const widest = (nf) => { let b = 0; while (b < 2000 && sensitivity((b + 100) * 1e3, nf, SNR) <= TARGET) b += 100; return b; };

// The margin link: 20 dBm out, 2 dB cables, 900 MHz, a receiver of sensitivity −100 dBm.
const MARGIN_SENS = -100;
const marginAt = (g, d) => margin(rxPower({ ptx: 20, gt: g, gr: g, lt: CABLE, lr: CABLE, path: fspl(d, 900) }), MARGIN_SENS);
const FADE = 20;
const marginSim = {
  kind: 'scene',
  controls: [
    { id: 'g', label: 'gain of each antenna', min: 0, max: 24, step: 3, value: 0, unit: 'dBi' },
    { id: 'd', label: 'distance d', min: 1, max: 30, step: 1, value: 10, unit: 'km' },
  ],
  compute: (c) => ({ m: marginAt(c.g, c.d) }),
  draw: (c, v, s) => ({
    x: [0, 31], y: [-10, 75], axes: { x: 'd (km)', y: 'margin (dB)' },
    shapes: [
      plot((d) => marginAt(c.g, d), 1, 30, { tone: 'accent', width: 2.5 }),
      { type: 'line', from: [0, FADE], to: [31, FADE], tone: 'wrong', dash: true },
      { type: 'text', at: [31, FADE], text: 'fade margin 20 dB', anchor: 'end', dy: -6, tone: 'wrong' },
      { type: 'circle', at: [c.d, s.m], r: 5, tone: s.m >= FADE ? 'right' : 'amber' },
    ],
  }),
  readouts: [{ label: 'link margin', unit: 'dB', get: (s) => s.m }],
};
const leastGain = (d) => { for (let g = 0; g <= 24; g += 3) if (marginAt(g, d) >= FADE) return g; return NaN; };

const FLOORS = [25e3, 200e3, 5e6].map((b) => ({ b }));
const MARGINS = [[-84, -107], [-91, -112], [-76, -98], [-99, -121]].map(([prx, sens]) => ({ prx, sens }));
const hz = (b) => (b >= 1e6 ? `${b / 1e6}${NB}MHz` : `${b / 1e3}${NB}kHz`);

const noiseLesson = {
  id: 'rf-u5-l3',
  title: 'Noise & link margin',
  sources: [
    { title: MODEL, where: '§3.2 Link budget fundamentals (noise floor; Prx(min) = Nf + Nrx + S; noise power Pn = kTB; fade margin typically 20 dB to 30 dB)', url: MODEL_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `Why can't a receiver hear any signal however weak? Every warm object gives off a little random radio power. In a bandwidth B it is <b>kTB</b> (k is Boltzmann's constant, T the temperature in kelvin). At room temperature that is about <b>−174${NB}dBm in each hertz</b>, so a receiver listening over B hertz has a <b>noise floor</b> of −174 + 10·log₁₀(B) dBm. The receiver's own circuits add more, its <b>noise figure</b> NF. The signal must then stand a <b>signal-to-noise ratio</b> S above all of that: <b>sensitivity = noise floor + NF + S</b>.`,
    },
    {
      type: 'sim',
      text: `The grey curve is the noise floor and the blue one the sensitivity, for a receiver needing S = 10${NB}dB. A wider bandwidth lets in more noise. Your receiver's noise figure is <b>6${NB}dB</b>: set it, then find the <b>widest bandwidth</b> that still gives a sensitivity of <b>−100${NB}dBm or better</b>.`,
      sim: noiseSim,
      goal: { check: (s, c) => c.nf === 6 && c.b === widest(6), done: `At 600${NB}kHz the sensitivity is −100.2${NB}dBm; at 700${NB}kHz it is −99.5${NB}dBm. Halving the bandwidth lowers the noise floor by 3${NB}dB, so a link that carries less data can hear weaker signals.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, FLOORS),
      text: (v) => `What is the thermal noise floor in a bandwidth of ${hz(v.b)}, taking −174${NB}dBm per hertz?`,
      answer: (v) => noiseFloor(v.b),
      unit: 'dBm',
      hint: 'Add 10·log₁₀(B) to −174 dBm, with B in hertz.',
      solution: (v) => [`10·log₁₀(${v.b}) = ${db(10 * Math.log10(v.b))}`, `−174 + ${num(10 * Math.log10(v.b))} = <b>${dbm(noiseFloor(v.b))}</b>`],
    },
    {
      type: 'explain',
      text: `The <b>link margin</b> is how far the received power sits above the sensitivity: margin = P<sub>rx</sub> − sensitivity, in dB. A budget with no margin works only on paper. Fade is a loss that changes over time: reflections cancel the signal, and people or vehicles move through the path. Weather and obstacles add their own uncertainty. So designers keep extra power in hand, a <b>fade margin</b> typically of 20 to 30${NB}dB.`,
    },
    {
      type: 'sim',
      text: `This 900${NB}MHz link sends 20${NB}dBm through 2${NB}dB cables at each end to a receiver with a sensitivity of −100${NB}dBm. The curve is the link margin against distance. The link must reach <b>25${NB}km</b> and keep a <b>20${NB}dB</b> fade margin. Find the <b>least antenna gain</b> that does it.`,
      sim: marginSim,
      goal: { check: (s, c) => c.d === 25 && c.g === leastGain(25), done: `With 12${NB}dBi antennas the margin at 25${NB}km is ${db(marginAt(12, 25))}; 9${NB}dBi leaves only ${db(marginAt(9, 25))}. Each 3${NB}dB of gain at both ends adds 6${NB}dB to the margin.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, MARGINS),
      text: (v) => `A receiver with a sensitivity of ${minus(v.sens)}${NB}dBm gets ${minus(v.prx)}${NB}dBm. What is the link margin?`,
      answer: (v) => margin(v.prx, v.sens),
      unit: 'dB',
      hint: 'Margin = received power − sensitivity.',
      solution: (v) => [`${minus(v.prx)} − (${minus(v.sens)}) = <b>${db(margin(v.prx, v.sens))}</b>`],
    },
    {
      type: 'choice',
      text: 'Why does a link budget keep a fade margin of 20 dB or more?',
      options: [
        'Fade, weather and obstacles change the loss over time, so the link needs power in hand',
        'Receivers are damaged by signals right at their sensitivity',
        'Path loss doubles at night',
        'The noise floor rises 20 dB each year',
      ],
      answer: 0,
      hint: 'Which parts of the budget are certain, and which are not?',
      why: 'Cable losses and antenna gains are measured and steady. The path is not: reflections can cancel the signal, and people, vehicles and rain change the loss from moment to moment. The fade margin covers that.',
    },
  ],
};

export default {
  id: 'rf-u5',
  title: 'Link budgets',
  lessons: [lossLesson, budgetLesson, noiseLesson],
};
