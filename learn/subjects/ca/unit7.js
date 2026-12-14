// Circuit Analysis, Unit 7: phasors. Sinusoids (amplitude, frequency, phase), the rotating arrow
// whose frozen picture is the phasor, adding same-frequency waves as phasors, and complex numbers
// in polar and rectangular form. Phase is measured as Kuphaldt does: from a sine wave that starts
// at zero going up, so v(t) = Vm sin(2πft + φ).
import { formatSI as fmt, formatValue as num, near, minus, paren, article } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';
import { Complex } from '../../js/complex.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const LIEC2 = 'Kuphaldt, Lessons In Electric Circuits, Vol. II (AC)';
const AC = 'https://www.ibiblio.org/kuphaldt/electricCircuits/AC/';
const FIORE = 'Fiore, AC Electrical Circuit Analysis: A Practical Approach';
const fiore = (page) => `https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/AC_Electrical_Circuit_Analysis%3A_A_Practical_Approach_(Fiore)/01%3A_Fundamentals/${page}`;

const NB = ' '; // a no-break space, so "5 ms" never wraps at phone width
const RAD = Math.PI / 180;
const cosd = (d) => Math.cos(d * RAD), sind = (d) => Math.sin(d * RAD);
const clean = (x) => (Math.abs(x) < 1e-9 ? 0 : x);

// ---- helpers (pinned by tests/phasors.test.js) ----
export const wave = (Vm, f, deg, t) => Vm * Math.sin(2 * Math.PI * f * t + deg * RAD);
export const omega = (f) => 2 * Math.PI * f;
export const shiftDeg = (f, dt) => 360 * f * dt;
export const polar = (re, im) => ({ mag: Math.hypot(re, im), deg: Math.atan2(im, re) / RAD });
// Angles that differ by a whole number of turns are the same angle.
const angleDiff = (a, b) => ((((a - b + 180) % 360) + 360) % 360) - 180;
export const sameAngle = (a, b) => Math.abs(angleDiff(a, b)) < 1e-9;
// |a∠0 + b∠deg|, by the law of cosines.
export const sumMag = (a, b, deg) => Math.sqrt(a * a + b * b + 2 * a * b * cosd(deg));

// ---- text ----
const deg = (d) => `${minus(d)}°`;
const rect = (z) => {
  const re = clean(z.re), im = clean(z.im);
  return `${num(re)} ${im < 0 ? '−' : '+'} j${num(Math.abs(im))}`;
};
const polarText = (m, d, unit = '') => `${m}${unit ? NB + unit : ''}∠${deg(d)}`;
const phasorAnswer = (z, unit = '') => `${fmt(z.abs(), unit)}∠${minus(z.argDeg().toFixed(1))}°`;
const circlePts = (cx, cy, r) => Array.from({ length: 73 }, (_, k) => [cx + r * cosd(k * 5), cy + r * sind(k * 5)]);

// ---- Lesson 1: sinusoids ----
const F = 50; // Hz: one cycle is 20 ms
const T_SHOW = 40; // ms
// When a wave with phase φ first peaks (ms): where 2π·50t + φ reaches 90°.
const firstPeak = (phi) => ((((90 - phi) % 360) + 360) % 360) / 360 * 20;
const sinSim = {
  kind: 'scene',
  controls: [
    { id: 'Vm', label: 'Amplitude Vm', min: 1, max: 10, step: 0.5, value: 4, unit: 'V' },
    { id: 'phi', label: 'Phase φ', min: -180, max: 180, step: 15, value: 0, unit: '°' },
  ],
  compute: (c) => ({ v0: wave(c.Vm, F, c.phi, 0), peak: firstPeak(c.phi) }),
  draw: (c, v) => ({
    x: [0, T_SHOW],
    y: [-11, 11],
    axes: { x: 't (ms)', y: 'v (V)' },
    shapes: [
      plot((t) => wave(5, F, 0, t / 1000), 0, T_SHOW, { tone: 'muted', width: 2, n: 200 }),
      ...(v && v.Vm ? [plot((t) => wave(v.Vm, F, v.phi, t / 1000), 0, T_SHOW, { tone: 'amber', width: 2, dash: true, n: 200 })] : []),
      plot((t) => wave(c.Vm, F, c.phi, t / 1000), 0, T_SHOW, { tone: 'accent', width: 3, n: 200 }),
      { type: 'circle', at: [firstPeak(c.phi), c.Vm], tone: 'accent' },
      { type: 'text', at: [T_SHOW, -10.2], text: 'grey: 5 sin(2π·50t)', anchor: 'end', tone: 'muted' },
    ],
  }),
  readouts: [
    { label: 'v at t = 0', unit: 'V', get: (s) => s.v0 },
    { label: 'first peak at', unit: 's', get: (s) => s.peak / 1000 },
  ],
};

const OMEGAS = [400, 1500, 25, 800];
const SHIFTS = [
  { f: 50, dt: 4e-3 },
  { f: 1000, dt: 0.125e-3 },
  { f: 400, dt: 0.25e-3 },
  { f: 250, dt: 1e-3 },
];
const SAMPLES = [
  { Vm: 10, f: 50, phi: 30, t: 2 },
  { Vm: 5, f: 100, phi: -45, t: 1.5 },
  { Vm: 12, f: 200, phi: 0, t: 1 },
  { Vm: 8, f: 25, phi: 90, t: 5 },
];
export const SIN_TASKS = [
  { Vm: 6, phi: -90 },
  { Vm: 2.5, phi: 120 },
  { Vm: 9, phi: -30 },
  { Vm: 4, phi: 180 },
];
const withPhase = (phi) => (phi === 0 ? '' : phi > 0 ? ` + ${phi}°` : ` − ${-phi}°`);
const sampleAngle = (v) => 360 * v.f * (v.t / 1000) + v.phi;

const sinusoids = {
  id: 'ca-u7-l1',
  title: 'Sinusoids',
  sources: [
    { title: LIEC2, where: 'ch. 1, “What is alternating current (AC)?”, “Measurements of AC magnitude”, “AC phase”; ch. 3, “AC inductor circuits” (ω = 2πf)', url: `${AC}AC_1.html` },
    { title: FIORE, where: '§1.2 Sinusoidal Waveforms', url: fiore('1.2%3A_Sinusoidal_Waveforms') },
  ],
  steps: [
    {
      type: 'explain',
      text: `An AC voltage is a sine wave: <b>v(t) = V<sub>m</sub> sin(2πft + φ)</b>. V<sub>m</sub> is the <b>amplitude</b>, the peak. f is the <b>frequency</b> in hertz, cycles per second; one cycle lasts the <b>period</b> T = 1/f. 2πf comes up so often it has its own name, the <b>angular frequency ω</b>, in rad/s. φ is the <b>phase</b>: how far the wave is shifted along. We measure it from a sine that starts at zero going up; a positive φ moves the wave earlier, so it <b>leads</b>, and a negative one makes it <b>lag</b>. (A meter shows the RMS value, V<sub>m</sub>/√2 for a sine, which Calculus II worked out.)`,
    },
    {
      type: 'sim',
      text: `The grey wave is the reference, 5${NB}V at 50${NB}Hz with φ = 0. Shift the blue wave so it <b>leads</b> the reference by <b>5${NB}ms</b>: each of its peaks comes 5${NB}ms before the grey one's.`,
      sim: sinSim,
      goal: {
        check: (s, c) => sameAngle(c.phi, 90),
        done: `One cycle is 20${NB}ms = 360°, so 5${NB}ms is a quarter cycle: φ = 90°. A positive φ moves the wave earlier, so it leads. A sine shifted 90° earlier is a cosine.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ f: pick(rng, OMEGAS) }),
      text: (v) => `What is the angular frequency ω of ${article(fmt(v.f, 'Hz'))} ${fmt(v.f, 'Hz')} sine wave?`,
      answer: (v) => omega(v.f),
      unit: 'rad/s',
      hint: 'ω = 2πf, in radians per second.',
      solution: (v) => [`ω = 2π × ${fmt(v.f, 'Hz')} = <b>${num(omega(v.f), 'rad/s')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SHIFTS),
      text: (v) => `Two ${fmt(v.f, 'Hz')} waves match except that one reaches each peak ${fmt(v.dt, 's')} before the other. By how many degrees does it lead?`,
      answer: (v) => shiftDeg(v.f, v.dt),
      unit: '°',
      hint: 'A whole period is 360°. What fraction of a period is the shift?',
      solution: (v) => [
        `T = 1/f = ${fmt(1 / v.f, 's')}`,
        `φ = 360° × ${fmt(v.dt, 's')} / ${fmt(1 / v.f, 's')} = <b>${num(shiftDeg(v.f, v.dt), '°')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SAMPLES),
      text: (v) => `v(t) = ${v.Vm} sin(2π·${v.f}t${withPhase(v.phi)})${NB}V. What is v at t = ${v.t}${NB}ms?`,
      answer: (v) => wave(v.Vm, v.f, v.phi, v.t / 1000),
      unit: 'V',
      hint: 'Work the angle out in degrees: 2πft is 360° × f × t, then add φ.',
      solution: (v) => [
        `360° × ${v.f} × ${v.t / 1000} = ${num(360 * v.f * (v.t / 1000), '°')}${v.phi ? `, and with φ: ${num(sampleAngle(v), '°')}` : ''}`,
        `v = ${v.Vm} sin ${num(sampleAngle(v), '°')} = <b>${fmt(wave(v.Vm, v.f, v.phi, v.t / 1000), 'V')}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'Compare v<sub>1</sub> = 5 sin(ωt + 20°) and v<sub>2</sub> = 5 sin(ωt − 40°).',
      options: ['v₁ leads v₂ by 60°', 'v₂ leads v₁ by 60°', 'v₁ leads v₂ by 20°', 'They are in phase: the amplitudes match'],
      answer: 0,
      hint: 'The bigger phase is further ahead. How far apart are 20° and −40°?',
      why: 'v₁ is 20° ahead of a plain sine and v₂ is 40° behind one, so v₁ is 20° − (−40°) = 60° ahead of v₂. Matching amplitudes say nothing about phase.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, SIN_TASKS),
      text: () => 'Match the dashed orange wave: set its amplitude, and its phase against the grey reference, then press Check.',
      sim: sinSim,
      goal: { check: (s, c, v) => near(c.Vm, v.Vm) && sameAngle(c.phi, v.phi) },
      hint: 'Read its peak for V<sub>m</sub>. Then see how many ms before (lead, +) or after (lag, −) the grey peak it peaks: φ = 360° × shift / 20 ms.',
      solution: (v) => [`<b>V<sub>m</sub> = ${v.Vm}${NB}V, φ = ${deg(v.phi)}</b>${Math.abs(v.phi) === 180 ? ' (or the same angle written the other way round)' : v.phi > 0 ? ': it leads' : ': it lags'}`],
    },
  ],
};

// ---- Lesson 2: the rotating phasor ----
// A 3 V arrow turning through ωt; its height traces the wave to its right.
const R3 = 3, X0 = 4.4, XW = 7;
const spinSim = {
  kind: 'scene',
  controls: [
    { id: 'phi', label: 'Phase φ', min: -180, max: 180, step: 15, value: 0, unit: '°' },
    { id: 'wt', label: 'ωt', min: 0, max: 360, step: 15, value: 0, unit: '°' },
  ],
  compute: (c) => ({ v: R3 * sind(c.wt + c.phi) }),
  draw: (c) => {
    const th = c.wt + c.phi, tip = [R3 * cosd(th), R3 * sind(th)], xs = X0 + (c.wt / 360) * XW;
    const trace = Array.from({ length: 73 }, (_, k) => [X0 + (k / 72) * XW, R3 * sind(k * 5 + c.phi)]);
    return {
      x: [-3.6, 11.8],
      y: [-4.2, 4.2],
      aspect: 15.4 / 8.4,
      axes: null,
      grid: false,
      shapes: [
        { type: 'polyline', points: circlePts(0, 0, R3), tone: 'muted', width: 1 },
        { type: 'line', from: [-3.4, 0], to: [X0 + XW + 0.2, 0], tone: 'muted', width: 1 },
        { type: 'line', from: [0, -3.4], to: [0, 3.4], tone: 'muted', width: 1 },
        { type: 'arrow', from: [0, 0], to: [R3 * cosd(c.phi), R3 * sind(c.phi)], tone: 'muted', width: 2 },
        { type: 'polyline', points: trace, tone: 'accent', width: 2.5 },
        { type: 'line', from: tip, to: [xs, tip[1]], tone: 'amber', dash: true, width: 1.5 },
        { type: 'arrow', from: [0, 0], to: tip, tone: 'accent', width: 3 },
        { type: 'circle', at: [xs, tip[1]], tone: 'amber' },
        { type: 'text', at: [-3.4, 3.6], text: `phasor 3${NB}V∠${deg(c.phi)}`, tone: 'muted' },
        { type: 'text', at: [X0 + XW, 3.6], text: 'ωt: 0 → 360°', anchor: 'end', tone: 'muted' },
      ],
    };
  },
  readouts: [{ label: 'v', unit: 'V', get: (s) => s.v }],
};

// 6 V∠0° plus 2.5 V∠φ, tip to tail.
const sumSim = {
  kind: 'scene',
  controls: [{ id: 'phi', label: 'Phase of the 2.5 V wave', min: -180, max: 180, step: 15, value: 0, unit: '°' }],
  compute: (c) => {
    const z = new Complex(6, 0).add(Complex.fromPolar(2.5, c.phi));
    return { mag: z.abs(), deg: clean(z.im) === 0 && z.re > 0 ? 0 : z.argDeg() };
  },
  draw: (c) => {
    const tip = [6 + 2.5 * cosd(c.phi), 2.5 * sind(c.phi)];
    return {
      x: [-0.8, 9.3],
      y: [-3.4, 3.4],
      aspect: 10.1 / 6.8,
      axes: null,
      grid: false,
      shapes: [
        { type: 'line', from: [-0.6, 0], to: [9.1, 0], tone: 'muted', width: 1 },
        { type: 'polyline', points: circlePts(6, 0, 2.5), tone: 'muted', dash: true, width: 1 },
        { type: 'arrow', from: [0, 0], to: [6, 0], tone: 'accent', width: 3 },
        { type: 'arrow', from: [6, 0], to: tip, tone: 'amber', width: 3 },
        { type: 'arrow', from: [0, 0], to: tip, tone: 'right', width: 3 },
        { type: 'text', at: [-0.6, 2.9], text: '6 V∠0°', tone: 'accent' },
        { type: 'text', at: [1.9, 2.9], text: '+ 2.5 V∠φ', tone: 'amber' },
        { type: 'text', at: [5.3, 2.9], text: '= sum', tone: 'right' },
      ],
    };
  },
  readouts: [
    { label: '|sum|', unit: 'V', get: (s) => s.mag },
    { label: 'its angle', unit: '°', get: (s) => s.deg },
  ],
};

const PAIRS = [
  { m1: 5, d1: 30, m2: 8, d2: -60 },
  { m1: 10, d1: 0, m2: 10, d2: 90 },
  { m1: 7, d1: 45, m2: 2, d2: -135 },
  { m1: 3, d1: 120, m2: 6, d2: 0 },
];
const pairSum = (v) => Complex.fromPolar(v.m1, v.d1).add(Complex.fromPolar(v.m2, v.d2));
export const SUM_TASKS = [180, 60, 120, 150];

const rotating = {
  id: 'ca-u7-l2',
  title: 'The rotating phasor',
  sources: [
    { title: LIEC2, where: 'ch. 2, “Vectors and AC waveforms”, “Simple vector addition”, “Complex vector addition”', url: `${AC}AC_2.html` },
    { title: FIORE, where: '§1.2 Sinusoidal Waveforms (the rotating vector); §1.6 Phasor Diagrams', url: fiore('1.6%3A_Phasor_Diagrams') },
  ],
  steps: [
    {
      type: 'explain',
      text: `Picture an arrow of length V<sub>m</sub> spinning anticlockwise, one turn per cycle, so its angle is ωt + φ. Its <b>height</b> at each moment is V<sub>m</sub> sin(ωt + φ): exactly the sine wave. Freeze it at t = 0 and you have the <b>phasor</b> V<sub>m</sub>∠φ, an arrow whose length is the amplitude and whose angle is the phase. Every wave in a circuit turns at the same ω, so the spinning adds nothing new; the phasor carries the rest.`,
    },
    {
      type: 'sim',
      text: `Turn the arrow by sliding ωt, and set its starting angle φ. Make the wave's value <b>−3${NB}V</b>.`,
      sim: spinSim,
      goal: {
        check: (s) => near(s.v, -3),
        done: `The arrow points straight down, at ωt + φ = 270° (the same as −90°). Many pairs get there: φ = 0 with ωt = 270°, or φ = −90° with ωt = 0. The phasor itself is the grey arrow, frozen at t = 0.`,
      },
    },
    {
      type: 'explain',
      text: `Two sine waves at the same frequency add up to another sine wave at that frequency. Its phasor is the sum of their phasors, placed <b>tip to tail</b> like vectors. The peaks only add straight up when the waves are in phase; otherwise the sum is shorter.`,
    },
    {
      type: 'sim',
      text: `A 6${NB}V∠0° wave plus a 2.5${NB}V wave at angle φ. Find a φ that makes the sum <b>6.5${NB}V</b>.`,
      sim: sumSim,
      goal: {
        check: (s) => near(s.mag, 6.5),
        done: `At φ = ±90° the two arrows are at right angles, so the sum is √(6² + 2.5²) = 6.5${NB}V. In phase they give 8.5${NB}V; opposite, 3.5${NB}V.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PAIRS),
      text: (v) => `As phasors in volts, v<sub>1</sub> = ${polarText(v.m1, v.d1)} and v<sub>2</sub> = ${polarText(v.m2, v.d2)}, at the same frequency. What is v<sub>1</sub> + v<sub>2</sub>? Type it in polar form, like 7.5∠30 (or 7.5<30).`,
      answer: pairSum,
      unit: 'V',
      hint: 'Turn each into rectangular form (M cos θ, M sin θ), add the parts, then turn the result back.',
      solution: (v) => [
        `v<sub>1</sub> = ${rect(Complex.fromPolar(v.m1, v.d1))}, v<sub>2</sub> = ${rect(Complex.fromPolar(v.m2, v.d2))}`,
        `sum = ${rect(pairSum(v))} = <b>${phasorAnswer(pairSum(v), 'V')}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'Two sine waves of the same amplitude and frequency are 180° apart. What is their sum?',
      options: ['0, at every instant', 'Twice either one', 'The same as either one', 'A wave at twice the frequency'],
      answer: 0,
      hint: 'Draw the two phasors tip to tail.',
      why: 'V∠φ and V∠(φ + 180°) point opposite ways, so tip to tail they end where they began: the sum is 0. Each is the negative of the other at every instant.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ phi: pick(rng, SUM_TASKS) }),
      text: (v) => `Make the sum <b>${fmt(sumMag(6, 2.5, v.phi), 'V')}</b>, then press Check.`,
      sim: sumSim,
      goal: { check: (s, c, v) => near(s.mag, sumMag(6, 2.5, v.phi)) },
      hint: '|sum|² = 6² + 2.5² + 2 × 6 × 2.5 × cos φ. The bigger the angle between them, the shorter the sum.',
      solution: (v) => [
        `cos φ = (|sum|² − 6² − 2.5²) / (2 × 6 × 2.5) = ${num(clean(cosd(v.phi)))}`,
        `<b>φ = ${v.phi === 180 ? '180°' : `±${v.phi}°`}</b>`,
      ],
    },
  ],
};

// ---- Lesson 3: complex numbers, polar and rectangular ----
const planeSim = {
  kind: 'scene',
  controls: [
    { id: 'a', label: 'Real part a', min: -6, max: 6, step: 0.5, value: 2, unit: '' },
    { id: 'b', label: 'Imaginary part b', min: -6, max: 6, step: 0.5, value: 1, unit: '' },
  ],
  compute: (c) => polar(c.a, c.b),
  draw: (c) => {
    const { mag, deg: d } = polar(c.a, c.b);
    const arc = Array.from({ length: 31 }, (_, k) => [1.3 * cosd((d * k) / 30), 1.3 * sind((d * k) / 30)]);
    return {
      x: [-7, 7],
      y: [-7, 7],
      aspect: 1,
      axes: { x: 'Re', y: 'Im' },
      shapes: [
        { type: 'line', from: [c.a, 0], to: [c.a, c.b], tone: 'muted', dash: true, width: 1.5 },
        { type: 'line', from: [0, c.b], to: [c.a, c.b], tone: 'muted', dash: true, width: 1.5 },
        ...(mag > 0 ? [{ type: 'polyline', points: arc, tone: 'amber', width: 2 }] : []),
        { type: 'arrow', from: [0, 0], to: [c.a, c.b], tone: 'accent', width: 3 },
        { type: 'circle', at: [c.a, c.b], tone: 'accent' },
        { type: 'text', at: [-6.8, 6.2], text: `z = ${rect({ re: c.a, im: c.b })}`, tone: 'accent' },
      ],
    };
  },
  readouts: [
    { label: 'M', unit: '', get: (s) => s.mag },
    { label: 'θ', unit: '°', get: (s) => s.deg },
  ],
};

const ANGLES = [
  { a: -3, b: 5 },
  { a: 7, b: -2 },
  { a: -4, b: -4 },
  { a: 1.5, b: 6 },
];
// θ written the way you work it out: the angle from the real axis, then the quadrant.
const angleSteps = ({ a, b }) => {
  const ref = Math.atan(Math.abs(b) / Math.abs(a)) / RAD, r = num(ref, '°');
  if (a > 0) return b >= 0 ? ['right and up, so θ is that angle'] : ['right and down, so θ is minus that angle'];
  return b >= 0 ? ['left and up', `180° − ${r}`] : ['left and down', `−(180° − ${r})`];
};
const REALS = [
  { m: 10, d: -30 },
  { m: 25, d: 110 },
  { m: 4.5, d: 200 },
  { m: 60, d: 72 },
];
const PRODUCTS = [
  { m1: 8, d1: 50, op: '×', m2: 2.5, d2: -20 },
  { m1: 12, d1: 15, op: '÷', m2: 4, d2: -45 },
  { m1: 5, d1: 90, op: '×', m2: 0.4, d2: -135 },
  { m1: 9, d1: -10, op: '÷', m2: 1.5, d2: 80 },
];
const product = (v) => (v.op === '×'
  ? { m: v.m1 * v.m2, d: v.d1 + v.d2 }
  : { m: v.m1 / v.m2, d: v.d1 - v.d2 });
// targets on the slider grid, given in polar form
export const PLANE_TASKS = [
  { a: 4.5, b: -6 },
  { a: 6, b: 2.5 },
  { a: 0, b: -2.5 },
  { a: -4, b: 4 },
];

const complexNumbers = {
  id: 'ca-u7-l3',
  title: 'Complex numbers: polar & rectangular',
  sources: [
    { title: LIEC2, where: 'ch. 2, “Polar and rectangular notation”, “Complex number arithmetic”', url: `${AC}AC_2.html` },
    { title: FIORE, where: '§1.4 Complex Numbers', url: fiore('1.4%3A_Complex_Numbers') },
  ],
  steps: [
    {
      type: 'explain',
      text: `Engineers write <b>j</b> for √−1, because i already means current. In <b>rectangular form</b> a complex number is <b>a + jb</b>: a along the real axis, b up the imaginary one. In <b>polar form</b> it is <b>M∠θ</b>, a length and an angle from the positive real axis. Across: M = √(a² + b²), and θ = atan2(b, a), the arctangent of b/a moved into the right quadrant. Back: a = M${NB}cos${NB}θ and b = M${NB}sin${NB}θ. A phasor is just a complex number in polar form.`,
    },
    {
      type: 'sim',
      text: `Drag a and b to move the point. Put it at a distance <b>M = 6.5</b> from the origin, <b>below</b> the real axis.`,
      sim: planeSim,
      goal: {
        check: (s, c) => near(s.mag, 6.5) && c.b < 0,
        done: `6.5 = √(2.5² + 6²), so ±2.5 − j6 and ±6 − j2.5 all work. Each has a negative angle: below the axis means θ between −180° and 0°.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ANGLES),
      text: (v) => `What is the angle θ of ${rect({ re: v.a, im: v.b })}, between −180° and 180°?`,
      answer: (v) => polar(v.a, v.b).deg,
      unit: '°',
      hint: 'Sketch it first. tan⁻¹(|b|/|a|) gives the angle from the real axis; the quadrant says what to do with it.',
      solution: (v) => {
        const [where, how] = angleSteps(v);
        return [
          `tan⁻¹(${num(Math.abs(v.b))}/${num(Math.abs(v.a))}) = ${num(Math.atan(Math.abs(v.b) / Math.abs(v.a)) / RAD, '°')} from the real axis`,
          `the point is ${where}${how ? `, so θ = ${how} =` : ':'} <b>${num(polar(v.a, v.b).deg, '°')}</b>`,
        ];
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, REALS),
      text: (v) => `What is the real part a of ${polarText(v.m, v.d)}?`,
      answer: (v) => v.m * cosd(v.d),
      unit: '',
      hint: 'a = M cos θ. A point left of the imaginary axis has a negative real part.',
      solution: (v) => [`a = ${v.m} × cos(${deg(v.d)}) = <b>${num(v.m * cosd(v.d))}</b>`],
    },
    {
      type: 'explain',
      text: `Each form makes some arithmetic easy. To <b>add or subtract</b>, use rectangular: add the real parts, and add the imaginary parts. To <b>multiply</b>, use polar: multiply the lengths and add the angles. To <b>divide</b>, divide the lengths and subtract the angles. AC work keeps switching between the two.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PRODUCTS),
      text: (v) => `Work out ${polarText(v.m1, v.d1)} ${v.op} ${polarText(v.m2, v.d2)}. Type the result in polar form, like 3∠45 (or 3<45).`,
      answer: (v) => Complex.fromPolar(product(v).m, product(v).d),
      unit: '',
      hint: 'In polar form: multiply the lengths and add the angles, or divide the lengths and subtract the angles.',
      solution: (v) => [
        `length: ${v.m1} ${v.op} ${v.m2} = ${num(product(v).m)}`,
        `angle: ${deg(v.d1)} ${v.op === '×' ? '+' : '−'} ${paren(deg(v.d2))} = ${deg(product(v).d)}`,
        `<b>${num(product(v).m)}∠${deg(product(v).d)}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'Which form makes multiplying two complex numbers easiest?',
      options: ['Polar: multiply the lengths, add the angles', 'Rectangular: multiply the real parts, then the imaginary parts', 'Either: the work is the same', 'Neither: complex numbers can\'t be multiplied'],
      answer: 0,
      hint: 'Look back at the rules: which one is a single step for each part?',
      why: 'In polar form a product is one multiplication and one addition. In rectangular form you have to expand (a + jb)(c + jd) and use j² = −1; just multiplying the real parts and the imaginary parts gives the wrong answer.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, PLANE_TASKS),
      text: (v) => `Place the point at <b>${num(polar(v.a, v.b).mag)}∠${num(polar(v.a, v.b).deg, '°')}</b>, then press Check.`,
      sim: planeSim,
      goal: { check: (s, c, v) => near(s.mag, polar(v.a, v.b).mag) && Math.abs(angleDiff(s.deg, polar(v.a, v.b).deg)) <= 0.5 },
      hint: 'a = M cos θ and b = M sin θ.',
      solution: (v) => [
        `a = ${num(polar(v.a, v.b).mag)} × cos(${num(polar(v.a, v.b).deg, '°')}) = ${num(v.a)}, b = ${num(polar(v.a, v.b).mag)} × sin(${num(polar(v.a, v.b).deg, '°')}) = ${num(v.b)}`,
        `<b>${rect({ re: v.a, im: v.b })}</b>`,
      ],
    },
  ],
};

export default { id: 'ca-u7', title: 'Phasors', lessons: [sinusoids, rotating, complexNumbers] };
