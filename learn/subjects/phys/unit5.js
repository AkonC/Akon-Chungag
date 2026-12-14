// Physics, Unit 5: waves. A travelling sinusoid (wavelength, frequency and v = λf), two waves
// adding into a standing wave on a string, and electromagnetic waves: their speed in a
// material and the power they carry.
import { plot } from '../../js/scene.js';
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The free textbooks this unit is checked against (cited, never copied). Lesson text is our own wording.
const ELL1 = 'Ellingson, Electromagnetics, Vol. 1';
const LT = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electro-Optics/Book%3A_Electromagnetics_I_(Ellingson)';
const ELL_13 = `${LT}/01%3A_Preliminary_Concepts/1.03%3A_Fundamentals_of_Waves`;
const ELL_95 = `${LT}/09%3A_Plane_Waves_in_Loseless_Media/9.05%3A_Uniform_Plane_Waves_-_Characteristics`;
const ELL_97 = `${LT}/09%3A_Plane_Waves_in_Loseless_Media/9.07%3A_Wave_Power_in_a_Lossless_Medium`;
const CROWELL = 'Crowell, Conceptual Physics (LibreTexts)';
const CROWELL_72 = 'https://phys.libretexts.org/Bookshelves/Conceptual_Physics/Conceptual_Physics_(Crowell)/07%3A_Waves/7.02%3A_Bounded_Waves';

const NB = ' '; // a no-break space, so "1.2 m" never wraps at phone width
const TAU = 2 * Math.PI;
const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;

// ---- The models ----
// A sinusoid travelling toward +x (dir = 1) or −x (dir = −1): A·cos(2πf·t ∓ 2πx/λ).
export const wave = (x, t, { A = 1, lam, f, dir = 1 }) => A * Math.cos(TAU * f * t - dir * (TAU * x) / lam);
// A wave and its reflection, the same size, travelling opposite ways.
export const standing = (x, t, w) => wave(x, t, { ...w, dir: 1 }) + wave(x, t, { ...w, dir: -1 });
// Where the crest that starts at x = 0 has got to after t seconds: it moves at v = λf.
export const crestAt = (lam, f, t) => lam * f * t;
// A string fixed at both ends, L long, waves at speed v: n half-wavelengths fit at f = n·v/(2L),
// and at frequency f it holds 2Lf/v of them.
export const harmonicF = (n, L, v) => (n * v) / (2 * L);
export const humps = (f, L, v) => (2 * L * f) / v;
// Light and radio: c in free space, c/√εr in a material of relative permittivity εr.
export const C = 3e8;
export const vIn = (er) => C / Math.sqrt(er);
// Time-average power density of a plane wave of amplitude E₀ in free space, η ≈ 377 Ω.
export const ETA = 377;
export const sAve = (E0) => (E0 * E0) / (2 * ETA);

// ---- Lesson 1: a travelling wave ----
const LAM = 1.2, POST = 3;
const travelSim = {
  kind: 'scene',
  controls: [
    { id: 'f', label: 'frequency f', min: 1, max: 8, step: 1, value: 2, unit: 'Hz' },
    { id: 't', label: 'time t', min: 0, max: 1, step: 0.05, value: 0, unit: 's' },
  ],
  compute: (c) => ({ v: LAM * c.f, x: crestAt(LAM, c.f, c.t) }),
  draw: (c, v, s) => {
    const post = (v && v.X) || POST;
    return {
      x: [0, 6], y: [-1.6, 1.6], axes: { x: 'x (m)', y: 'y' },
      shapes: [
        plot((x) => wave(x, c.t, { lam: LAM, f: c.f }), 0, 6, { n: 300, tone: 'accent', width: 2.5 }),
        { type: 'line', from: [post, -1.6], to: [post, 1.6], tone: 'wrong', dash: true },
        { type: 'text', at: [post, -1.6], text: 'post', anchor: 'middle', dy: -6, tone: 'wrong' },
        ...(s.x <= 6 ? [{ type: 'circle', at: [s.x, 1], r: 6, tone: near(s.x, post) ? 'right' : 'amber' }] : []),
      ],
    };
  },
  readouts: [
    { label: 'speed v = λf', unit: 'm/s', get: (s) => s.v },
    { label: 'marked crest at', unit: 'm', get: (s) => s.x },
  ],
};

const VLF = [[0.6, 15], [2.5, 4], [0.05, 6000], [0.8, 45]].map(([lam, f]) => ({ lam, f }));
const BETAS = [0.5, 1.2, 3, 0.25].map((lam) => ({ lam }));
const POSTS = [1.8, 2.4, 4.2, 4.8].map((X) => ({ X }));

const travelLesson = {
  id: 'phys-u5-l1',
  title: 'A travelling wave',
  sources: [
    { title: ELL1, where: '§1.3 Fundamentals of Waves (cos(ωt − βx); wavenumber β; wavelength λ = 2π/β; phase velocity v_p = λf; +βx travels the other way)', url: ELL_13 },
  ],
  steps: [
    {
      type: 'explain',
      text: `A <b>wave</b> is a disturbance that travels while each part of the medium only moves back and forth. A sinusoidal wave on a string has height <b>y = A·cos(ωt − βx)</b>. At a fixed place it repeats in time with frequency f (ω = 2πf). At a fixed time it repeats in space: the distance from one crest to the next is the <b>wavelength λ</b>, and <b>β = 2π/λ</b> is the <b>wavenumber</b>, in radians per metre. A crest moves forward one wavelength in each period 1/f, so the wave travels at <b>v = λf</b>.`,
    },
    {
      type: 'sim',
      text: `This wave has λ = 1.2${NB}m. The amber dot rides on the crest that was at x = 0 when t = 0. Choose a frequency and move time forward. Make the marked crest arrive <b>exactly at the post</b> at x = 3${NB}m.`,
      sim: travelSim,
      goal: { check: (s) => near(s.x, POST), done: 'At 5 Hz the wave travels at v = 1.2 × 5 = 6 m/s, so the crest covers 3 m in 0.5 s. At any one place the string only goes up and down: it is the pattern that moves.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, VLF),
      text: (v) => `A wave has a wavelength of ${num(v.lam)}${NB}m and a frequency of ${num(v.f)}${NB}Hz. How fast does it travel?`,
      answer: (v) => v.lam * v.f,
      unit: 'm/s',
      hint: 'v = λf',
      solution: (v) => [`v = ${num(v.lam)} × ${num(v.f)} = <b>${num(v.lam * v.f, 'm/s')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, BETAS),
      text: (v) => `What is the wavenumber β of a wave with a wavelength of ${num(v.lam)}${NB}m?`,
      answer: (v) => TAU / v.lam,
      unit: 'rad/m',
      hint: 'The phase grows by 2π over one wavelength.',
      solution: (v) => [`β = 2π/λ = 2π / ${num(v.lam)} = <b>${num(TAU / v.lam, 'rad/m')}</b>`],
    },
    {
      type: 'choice',
      text: 'Which way does the wave y = A·cos(ωt + βx) travel?',
      options: [
        'Toward −x',
        'Toward +x',
        'It doesn\'t travel: it stands still',
        'It depends on A',
      ],
      answer: 0,
      hint: 'Follow the crest where ωt + βx = 0: as t grows, what must x do?',
      why: 'A crest sits where ωt + βx stays 0, so x = −ωt/β, which decreases as time goes on. Flipping the sign of βx turns the wave round.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, POSTS),
      text: (v) => `The post has moved to <b>x = ${num(v.X)}${NB}m</b>. Choose a frequency and a time that bring the marked crest exactly to it, then press Check.`,
      sim: travelSim,
      goal: { check: (s, c, v) => near(s.x, v.X) },
      hint: 'The crest is at λ·f·t, so you need f·t = X / 1.2.',
      solution: (v) => [`f·t = ${num(v.X)} / 1.2 = ${num(v.X / LAM)}`, `For example f = ${num(v.X / LAM / 0.5)}${NB}Hz and t = 0.5${NB}s, or any other pair with that product.`],
    },
  ],
};

// ---- Lesson 2: superposition and standing waves ----
const W2 = { A: 1, lam: 2, f: 1 };
const superSum = (c, x) => wave(x, c.t, W2) + (c.refl ? wave(x, c.t, { ...W2, dir: -1 }) : 0);
const xs = Array.from({ length: 201 }, (_, k) => (4 * k) / 200);
const superSim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 'refl', label: 'Reflected wave', value: false },
    { id: 't', label: 'time t', min: 0, max: 1, step: 0.05, value: 0, unit: 's' },
  ],
  compute: (c) => ({ peak: Math.max(...xs.map((x) => Math.abs(superSum(c, x)))) }),
  draw: (c, v, s) => ({
    x: [0, 4], y: [-2.4, 2.4], axes: { x: 'x (m)', y: 'y' },
    shapes: [
      plot((x) => superSum(c, x), 0, 4, { tone: 'ink', width: 3 }),
      plot((x) => wave(x, c.t, W2), 0, 4, { tone: 'accent', width: 2, dash: true }),
      ...(c.refl ? [plot((x) => wave(x, c.t, { ...W2, dir: -1 }), 0, 4, { tone: 'amber', width: 2, dash: true })] : []),
    ],
  }),
  readouts: [{ label: 'peak of the total', get: (s) => Math.round(s.peak * 1e9) / 1e9 }],
};

const L_STR = 1.5, V_STR = 60;
const stringSim = {
  kind: 'scene',
  controls: [{ id: 'f', label: 'driving frequency', min: 10, max: 200, step: 5, value: 10, unit: 'Hz' }],
  compute: (c) => { const n = humps(c.f, L_STR, V_STR); return { n, lam: V_STR / c.f, fits: near(n, Math.round(n)) }; },
  draw: (c, v, s) => {
    const n = Math.round(s.n);
    const shape = (sign) => plot((x) => sign * Math.sin((n * Math.PI * x) / L_STR), 0, L_STR, { n: 300, tone: 'accent', width: 2.5 });
    return {
      x: [-0.1, 1.6], y: [-1.5, 1.5], axes: null,
      shapes: [
        { type: 'line', from: [0, -1.3], to: [0, 1.3], tone: 'ink', width: 4 },
        { type: 'line', from: [L_STR, -1.3], to: [L_STR, 1.3], tone: 'ink', width: 4 },
        ...(s.fits ? [shape(1), shape(-1), ...Array.from({ length: n + 1 }, (_, k) => ({ type: 'circle', at: [(k * L_STR) / n, 0], r: 4, tone: 'wrong' }))]
          : [{ type: 'line', from: [0, 0], to: [L_STR, 0], tone: 'muted', width: 2 }, { type: 'text', at: [L_STR / 2, 0], text: 'no steady pattern', anchor: 'middle', dy: -12, tone: 'muted' }]),
      ],
    };
  },
  readouts: [
    { label: 'humps that fit', get: (s) => s.n },
    { label: 'wavelength λ', unit: 'm', get: (s) => s.lam },
  ],
};

const HARMONICS = [[2, 0.65, 130], [3, 0.8, 96], [1, 0.33, 264], [4, 1.2, 48]].map(([n, L, v]) => ({ n, L, v }));
const NODES = [[90, 150], [120, 80], [48, 64], [210, 350]].map(([v, f]) => ({ v, f }));
const ordinal = (n) => ['first', 'second', 'third', 'fourth'][n - 1];

const standingLesson = {
  id: 'phys-u5-l2',
  title: 'Superposition & standing waves',
  sources: [
    { title: CROWELL, where: '§7.2 Bounded Waves (a standing wave is a wave superposed on its own reflection; half a wavelength on the string gives f₀; n humps give n·f₀)', url: CROWELL_72 },
    { title: ELL1, where: '§1.3 Fundamentals of Waves (v_p = λf)', url: ELL_13 },
  ],
  steps: [
    {
      type: 'explain',
      text: `When two waves pass through the same place, the medium's displacement is simply the <b>sum</b> of the two. This is <b>superposition</b>: each wave carries on as if the other weren't there. Send a wave down a string to a fixed end and it reflects back. The string then carries two waves of the same wavelength travelling opposite ways, and their sum is a pattern that vibrates in place without travelling: a <b>standing wave</b>.`,
    },
    {
      type: 'sim',
      text: `The blue dashed wave travels right (λ = 2${NB}m, f = 1${NB}Hz) and the thick line is the total. Switch on the reflected wave (amber), the same wave travelling left, and step through time. Find a moment when the total is <b>flat everywhere</b>.`,
      sim: superSim,
      goal: { check: (s, c) => c.refl && s.peak < 1e-9, done: 'At t = 0.25 s (and 0.75 s) the two waves are exactly opposite at every point, so they cancel along the whole string. Half a period later the string bulges again. Some points (the nodes, every 1 m here) never move at all.' },
    },
    {
      type: 'explain',
      text: `On a string fixed at both ends, the ends can't move, so only patterns with a node at each end can last. That means a whole number of <b>half-wavelengths</b> must fit: <b>L = n·λ/2</b>. With v = λf, the allowed frequencies are <b>f<sub>n</sub> = n·v/(2L)</b>. The lowest, one hump, is the <b>fundamental</b>; two humps vibrate at twice its frequency, three humps at three times, and so on.`,
    },
    {
      type: 'sim',
      text: `This string is 1.5${NB}m long and waves travel along it at 60${NB}m/s. Drive it at different frequencies: only some give a steady pattern. Find the frequency that makes <b>three humps</b>.`,
      sim: stringSim,
      goal: { check: (s) => near(s.n, 3), done: `The fundamental is 60 / (2 × 1.5) = 20 Hz, so three humps need 3 × 20 = 60 Hz. There λ = 60 / 60 = 1 m and 1.5 m holds exactly three half-wavelengths.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, HARMONICS),
      text: (v) => `A string ${num(v.L)}${NB}m long carries waves at ${v.v}${NB}m/s. What frequency gives a standing wave with ${v.n} hump${v.n > 1 ? 's' : ''}?`,
      answer: (v) => harmonicF(v.n, v.L, v.v),
      unit: 'Hz',
      hint: 'f<sub>n</sub> = n·v/(2L)',
      solution: (v) => [`f = ${v.n} × ${v.v} / (2 × ${num(v.L)}) = <b>${num(harmonicF(v.n, v.L, v.v), 'Hz')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, NODES),
      text: (v) => `A standing wave on a string vibrates at ${v.f}${NB}Hz, and waves travel at ${v.v}${NB}m/s on it. How far apart are neighbouring nodes?`,
      answer: (v) => v.v / v.f / 2,
      unit: 'm',
      hint: 'Nodes are half a wavelength apart.',
      solution: (v) => [`λ = v/f = ${v.v} / ${v.f} = ${num(v.v / v.f)}${NB}m`, `λ/2 = <b>${num(v.v / v.f / 2, 'm')}</b>`],
    },
    {
      type: 'choice',
      text: 'A standing wave is made of two travelling waves. Why doesn\'t the pattern travel?',
      options: [
        'The two waves move in opposite directions, so the places where they cancel stay put',
        'The string is too stiff for waves to move',
        'The waves have stopped moving',
        'Only one of the two waves is really there',
      ],
      answer: 0,
      hint: 'Look at the nodes in the first sim.',
      why: 'At a node the two waves are always equal and opposite, so the sum there is always zero. As one wave moves right and the other left, those meeting points don\'t move, and the pattern only grows and shrinks in place.',
    },
  ],
};

// ---- Lesson 3: electromagnetic waves ----
const emSim = {
  kind: 'scene',
  controls: [
    { id: 'f', label: 'frequency f', min: 100, max: 3000, step: 100, value: 600, unit: 'MHz' },
    { id: 'er', label: 'relative permittivity εr', min: 1, max: 9, step: 1, value: 1 },
  ],
  compute: (c) => { const v = vIn(c.er); return { v, lam: v / (c.f * 1e6) }; },
  draw: (c, v, s) => ({
    x: [0, 60], y: [-1.6, 1.6], axes: { x: 'z (cm)', y: 'E' },
    shapes: [
      plot((z) => Math.cos((TAU * z) / (s.lam * 100)), 0, 60, { n: 400, tone: 'accent', width: 2.5 }),
      { type: 'arrow', from: [44, 1.35], to: [58, 1.35], tone: 'ink', width: 2 },
      { type: 'text', at: [44, 1.35], text: 'travel', anchor: 'end', dx: -4, dy: 5, tone: 'ink' },
    ],
  }),
  readouts: [
    { label: 'speed v', unit: '× 10⁸ m/s', get: (s) => s.v / 1e8 },
    { label: 'wavelength λ', unit: 'cm', get: (s) => s.lam * 100 },
  ],
};

const FREE = [150e6, 433e6, 2.45e9, 5.8e9].map((f) => ({ f }));
const MATERIAL = [[1.2e9, 4], [600e6, 9], [2.4e9, 2.25], [300e6, 16]].map(([f, er]) => ({ f, er }));
const FIELDS = [2, 5, 12, 30].map((E0) => ({ E0 }));
const hz = (f) => num(f, 'Hz');

const emLesson = {
  id: 'phys-u5-l3',
  title: 'Electromagnetic waves',
  sources: [
    { title: ELL1, where: '§9.5 Uniform Plane Waves: Characteristics (E, H and the direction of travel mutually perpendicular, along E × H; c ≅ 3.00 × 10⁸ m/s at any frequency; v_p = c/√εr)', url: ELL_95 },
    { title: ELL1, where: '§9.7 Wave Power in a Lossless Medium (S_ave = |E₀|²/(2η); η ≅ 377 Ω in free space)', url: ELL_97 },
  ],
  steps: [
    {
      type: 'explain',
      text: `Radio, light and X-rays are all <b>electromagnetic waves</b>: an electric field E and a magnetic field H rising and falling together as they travel. Far from the source, in a plane wave, <b>E, H and the direction of travel are all perpendicular</b> to one another, and the wave moves the way E × H points. In free space every frequency travels at the same speed, <b>c ≈ 3.00 × 10⁸${NB}m/s</b>. In a material with relative permittivity ε<sub>r</sub> it is slower: <b>v = c/√ε<sub>r</sub></b>. Then λ = v/f, as for any wave.`,
    },
    {
      type: 'sim',
      text: `The curve is E along the wave's path at one instant (H points out of the page). Change the frequency and the material. At <b>1500${NB}MHz</b>, find the εr that makes the wavelength exactly <b>10${NB}cm</b>.`,
      sim: emSim,
      goal: { check: (s, c) => c.f === 1500 && near(s.lam, 0.1), done: 'In free space 1500 MHz has λ = 3 × 10⁸ / 1.5 × 10⁹ = 20 cm. With εr = 4 the wave slows to c/√4 = c/2, so the wavelength halves to 10 cm. Inside a circuit board, signals likewise travel slower than in air.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, FREE),
      text: (v) => `What is the free-space wavelength of a ${hz(v.f)} radio wave?`,
      answer: (v) => C / v.f,
      unit: 'm',
      hint: 'λ = c/f with c = 3 × 10⁸ m/s.',
      solution: (v) => [`λ = c/f = 3 × 10⁸ / ${hz(v.f)} = <b>${num(C / v.f, 'm')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, MATERIAL),
      text: (v) => `A ${hz(v.f)} wave travels through a material with ε<sub>r</sub> = ${num(v.er)}. What is its wavelength there?`,
      answer: (v) => vIn(v.er) / v.f,
      unit: 'm',
      hint: 'First the speed v = c/√εr, then λ = v/f.',
      solution: (v) => [`v = 3 × 10⁸ / √${num(v.er)} = ${num(vIn(v.er) / 1e8)} × 10⁸${NB}m/s`, `λ = v/f = <b>${num(vIn(v.er) / v.f, 'm')}</b>`],
    },
    {
      type: 'explain',
      text: `A wave carries power. For a plane wave the useful measure is <b>power density</b>, the power through each square metre (W/m²). Averaged over a cycle it is <b>S = E₀²/(2η)</b>, where E₀ is the peak electric field in V/m and η ≈ 377${NB}Ω is the free-space wave impedance. Compare P = V²/(2R) for a sine voltage across a resistor.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, FIELDS),
      text: (v) => `A plane wave in free space has a peak electric field of ${v.E0}${NB}V/m. What is its average power density?`,
      answer: (v) => sAve(v.E0),
      unit: 'W/m²',
      hint: 'S = E₀²/(2η) with η ≈ 377 Ω.',
      solution: (v) => [`S = ${v.E0}² / (2 × 377) = ${v.E0 * v.E0} / 754 = <b>${num(sAve(v.E0), 'W/m²')}</b>`],
    },
    {
      type: 'choice',
      text: 'A plane wave travels east with its electric field pointing straight up. Which way can its magnetic field point?',
      options: [
        'North or south: across both E and the direction of travel',
        'Up, along E',
        'East, along the direction of travel',
        'Any direction at all',
      ],
      answer: 0,
      hint: 'E, H and the direction of travel are all perpendicular.',
      why: 'H must be perpendicular to both up and east, which leaves north or south. Which one is fixed by E × H pointing east, the way the wave travels.',
    },
  ],
};

export default {
  id: 'phys-u5',
  title: 'Waves',
  lessons: [travelLesson, standingLesson, emLesson],
};
