// Robotics, Unit 4: PID control of one joint. PI removes the lag of a P controller that
// tracks a moving target, PD damps the swing of a joint that has inertia, and the full PID
// holds a joint on target against a load.
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The textbook this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Lynch & Park, Modern Robotics (Cambridge University Press, 2017)';
const URL = 'https://hades.mech.northwestern.edu/images/2/25/MR-v2.pdf';

const NB = ' '; // a no-break space, so "0.2 kg·m²" never wraps at phone width

// Our joint (not the book's): inertia M in kg·m², viscous friction b in N·m·s/rad.
export const M = 0.2, B = 0.05;

// Fourth-order Runge–Kutta from t = 0 to T, keeping 201 evenly spaced samples (every
// T/200 s, a whole number of steps), so every plot and every test reads the same points.
function integrate(f, y0, T, dt) {
  const per = Math.max(1, Math.round(T / 200 / dt));
  const h = T / 200 / per, steps = 200 * per;
  const t = [0], ys = [y0.slice()];
  let y = y0.slice();
  const add = (a, k, s) => a.map((v, i) => v + s * k[i]);
  for (let n = 1; n <= steps; n++) {
    const tn = (n - 1) * h;
    const k1 = f(tn, y), k2 = f(tn + h / 2, add(y, k1, h / 2)), k3 = f(tn + h / 2, add(y, k2, h / 2)), k4 = f(tn + h, add(y, k3, h));
    y = y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    if (n % per === 0) { t.push(n * h); ys.push(y); }
  }
  return { t, ys };
}

// A joint driven by speed commands (Modern Robotics §11.3.1.2) tracking θd = c·t from θ = 0
// under PI control: θ̇ = Kp·θe + Ki·∫θe. Ki = 0 is plain P control. Returns the error θe(t).
export function piTrack(Kp, Ki, c, T, dt = 0.001) {
  const f = (t, [th, I]) => { const e = c * t - th; return [Kp * e + Ki * I, e]; };
  const { t, ys } = integrate(f, [0, 0], T, dt);
  return { t, e: ys.map(([th], k) => c * t[k] - th) };
}

// A joint driven by torque (§11.4.1.1): M·θ̈ + b·θ̇ = τ − tau, with the PID torque
// τ = Kp·θe + Ki·∫θe + Kd·θ̇e, moving from rest at θ = 0 to the setpoint θd = 1 rad.
// tau is a steady load torque (a weight the joint holds up).
export function pidStep({ Kp, Ki = 0, Kd = 0, tau = 0 }, T, dt = 0.0005) {
  const f = (t, [th, w, I]) => {
    const e = 1 - th;
    return [w, (Kp * e + Ki * I - Kd * w - tau - B * w) / M, e];
  };
  const { t, ys } = integrate(f, [0, 0, 0], T, dt);
  return { t, theta: ys.map(([th]) => th) };
}

// Second-order error dynamics θ̈e + 2ζωn·θ̇e + ωn²·θe = 0 (§11.2.2.2).
export const zetaPI = (Kp, Ki) => Kp / (2 * Math.sqrt(Ki)); // PI: ωn = √Ki
export const zetaPD = (Kp, Kd) => (B + Kd) / (2 * Math.sqrt(Kp * M)); // PD: ωn = √(Kp/M)
// The overshoot of a step, as a fraction: e^(−πζ/√(1−ζ²)) when underdamped, none otherwise.
export const overshoot = (z) => (z < 1 ? Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) : 0);
// PID is stable only while Ki < (b + Kd)·Kp/M (§11.4.1.1).
export const kiMax = (Kp, Kd) => ((B + Kd) * Kp) / M;

const last = (a) => a[a.length - 1];
const memo = (fn) => { const seen = new Map(); return (key, ...args) => { if (!seen.has(key)) seen.set(key, fn(...args)); return seen.get(key); }; };
const clampY = (y, lo, hi) => Math.min(hi + 1, Math.max(lo - 1, y)); // off the plot, but never an absurd SVG coordinate
const plot = (t, y, lo, hi) => t.map((tk, k) => [tk, clampY(y[k], lo, hi)]);

// ---- Lesson 1: PI control ----
const C = 1; // the target moves at 1 rad/s
const trackRun = memo((Kp, Ki) => piTrack(Kp, Ki, C, 2));
function trackState(c) {
  const r = trackRun(`${c.Kp},${c.Ki}`, c.Kp, c.Ki);
  return { ...r, end: last(r.e), wn: Math.sqrt(c.Ki) };
}

const piSim = {
  kind: 'scene',
  controls: [
    { id: 'Kp', label: 'gain Kₚ', min: 1, max: 20, step: 1, value: 4, unit: '1/s' },
    { id: 'Ki', label: 'gain Kᵢ', min: 0, max: 100, step: 4, value: 0, unit: '1/s²' },
  ],
  compute: (c) => trackState(c),
  draw: (c, v, s) => ({
    x: [0, 2.05], y: [-0.3, 1.05], axes: { x: 't (s)', y: 'error θe (rad)' },
    shapes: [
      { type: 'line', from: [0, 0], to: [2.05, 0], tone: 'right', dash: true },
      { type: 'polyline', points: plot(s.t, s.e, -0.3, 1.05), tone: 'accent', width: 2.5 },
      { type: 'circle', at: [2, clampY(s.end, -0.3, 1.05)], r: 4, tone: 'amber' },
      { type: 'text', at: [2.0, 0.95], text: c.Ki === 0 ? 'P control (Kᵢ = 0)' : 'PI control', anchor: 'end', tone: 'muted' },
    ],
  }),
  readouts: [
    { label: 'error at 2 s', unit: 'rad', get: (s) => s.end },
    { label: 'ωn = √Kᵢ', unit: 'rad/s', get: (s) => s.wn },
  ],
};

const LAGS = [0.5, 1.5, 3].flatMap((c) => [5, 8, 25].map((Kp) => ({ c, Kp })));
const PI_PAIRS = [[6, 16], [10, 16], [12, 64], [7, 49], [14, 25]].map(([Kp, Ki]) => ({ Kp, Ki }));
const CRITICAL_PI = [8, 12, 16].map((Kp) => ({ Kp }));

const piLesson = {
  id: 'robo-u4-l1',
  title: 'PI control',
  sources: [
    { title: BOOK, where: '§11.3.1.2 Feedback Control (P control lags a moving target by c/Kₚ; PI Control and Second-Order Error Dynamics)', url: URL },
    { title: BOOK, where: '§11.2.2.2 Second-Order Error Dynamics (natural frequency, damping ratio, critical damping)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `In unit 1 a P controller held a joint at a fixed target. Now let the target move at a steady speed c, θ<sub>d</sub> = c·t, as when a robot follows a planned path. The P law θ̇ = K<sub>p</sub>θ<sub>e</sub> only commands speed when there is an error, so to keep up at speed c the joint must stay behind by <b>θ<sub>e</sub> = c/K<sub>p</sub></b>, for ever. A bigger K<sub>p</sub> shrinks the lag, but the speed limits and the digital-instability limit from unit 1 stop you raising it far.`,
    },
    {
      type: 'sim',
      text: `The target moves at 1${NB}rad/s from t = 0, and the plot shows the error θ<sub>e</sub> = θ<sub>d</sub> − θ. With K<sub>i</sub> = 0 this is plain P control: watch the error level off at 1/K<sub>p</sub>. The <b>PI controller</b> adds a term K<sub>i</sub>·∫θ<sub>e</sub>dt. Find gains that bring the error at 2${NB}s to <b>under 0.01${NB}rad</b>.`,
      sim: piSim,
      goal: { check: (s) => Math.abs(s.end) < 0.01, done: 'Any K<sub>i</sub> > 0 takes the lag away in the end; enough K<sub>i</sub> (and K<sub>p</sub>) does it within 2 s. Too much K<sub>i</sub> for the K<sub>p</sub> makes the error swing to and fro before it settles.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, LAGS),
      text: (v) => `A P controller with K<sub>p</sub> = ${v.Kp}${NB}s⁻¹ makes a joint track a target turning at ${num(v.c)}${NB}rad/s. Once it has settled, how far behind is the joint?`,
      answer: (v) => v.c / v.Kp,
      unit: 'rad',
      hint: 'To move at speed c, the joint needs θ̇ = K<sub>p</sub>θ<sub>e</sub> = c.',
      solution: (v) => [`K<sub>p</sub>θ<sub>e</sub> = c, so θ<sub>e</sub> = c/K<sub>p</sub> = ${num(v.c)} / ${v.Kp} = <b>${num(v.c / v.Kp, 'rad')}</b>`],
    },
    {
      type: 'choice',
      text: 'Why does adding K<sub>i</sub>·∫θ<sub>e</sub>dt remove the lag?',
      options: [
        'The integral keeps growing while any error is left, so it can supply the whole speed command with no error at all',
        'The integral makes K<sub>p</sub> bigger',
        'The integral measures the joint\'s speed directly',
        'It doesn\'t: the lag only gets smaller',
      ],
      answer: 0,
      hint: 'What does ∫θ<sub>e</sub>dt do while θ<sub>e</sub> stays positive?',
      why: 'While the joint lags, the integral of the error keeps rising, and so does the speed it commands. It stops changing only when θ<sub>e</sub> = 0, and by then K<sub>i</sub>·∫θ<sub>e</sub>dt alone is commanding speed c.',
    },
    {
      type: 'explain',
      text: `Differentiating the PI error equation gives <b>θ̈<sub>e</sub> + K<sub>p</sub>θ̇<sub>e</sub> + K<sub>i</sub>θ<sub>e</sub> = 0</b>, the standard second-order form θ̈<sub>e</sub> + 2ζω<sub>n</sub>θ̇<sub>e</sub> + ω<sub>n</sub>²θ<sub>e</sub> = 0 with natural frequency <b>ω<sub>n</sub> = √K<sub>i</sub></b> and damping ratio <b>ζ = K<sub>p</sub>/(2√K<sub>i</sub>)</b>. ζ > 1 (overdamped) is sluggish, ζ < 1 (underdamped) swings past zero, and <b>ζ = 1, critical damping</b>, is the fastest response with no swing. Like a mass on a spring with a damper, K<sub>i</sub> plays the spring and K<sub>p</sub> the damper.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PI_PAIRS),
      text: (v) => `A PI controller has K<sub>p</sub> = ${v.Kp}${NB}s⁻¹ and K<sub>i</sub> = ${v.Ki}${NB}s⁻². What is the damping ratio ζ of its error?`,
      answer: (v) => zetaPI(v.Kp, v.Ki),
      hint: 'ζ = K<sub>p</sub>/(2√K<sub>i</sub>).',
      solution: (v) => [`√K<sub>i</sub> = √${v.Ki} = ${Math.sqrt(v.Ki)}`, `ζ = ${v.Kp} / (2 × ${Math.sqrt(v.Ki)}) = <b>${num(zetaPI(v.Kp, v.Ki))}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, CRITICAL_PI),
      text: (v) => `Set K<sub>p</sub> = ${v.Kp}${NB}s⁻¹ and choose K<sub>i</sub> for <b>critical damping</b> (ζ = 1), then press Check.`,
      sim: piSim,
      goal: { check: (s, c, v) => c.Kp === v.Kp && Math.abs(zetaPI(c.Kp, c.Ki) - 1) < 1e-9 },
      hint: 'ζ = K<sub>p</sub>/(2√K<sub>i</sub>) = 1 means √K<sub>i</sub> = K<sub>p</sub>/2.',
      solution: (v) => [`ζ = 1 when K<sub>i</sub> = K<sub>p</sub>²/4 = ${v.Kp}² / 4 = ${(v.Kp * v.Kp) / 4}`, `Set K<sub>p</sub> = ${v.Kp} and K<sub>i</sub> = <b>${(v.Kp * v.Kp) / 4}</b>: the error dies away fast and never crosses zero.`],
    },
  ],
};

// ---- Lesson 2: PD control ----
const pdRun = memo((Kp, Kd) => pidStep({ Kp, Kd }, 3));
function pdState(c) {
  const r = pdRun(`${c.Kp},${c.Kd}`, c.Kp, c.Kd);
  return { ...r, os: Math.max(0, Math.max(...r.theta) - 1) * 100, zeta: zetaPD(c.Kp, c.Kd) };
}
const stepPlot = (s, T, lo, hi, extra = []) => ({
  x: [0, T * 1.02], y: [lo, hi], axes: { x: 't (s)', y: 'θ (rad)' },
  shapes: [
    { type: 'line', from: [0, 1], to: [T * 1.02, 1], tone: 'right', dash: true },
    { type: 'text', at: [T * 1.02, 1], text: 'θd', anchor: 'end', dy: -5 },
    { type: 'polyline', points: plot(s.t, s.theta, lo, hi), tone: 'accent', width: 2.5 },
    ...extra,
  ],
});

const KD = { min: 0, max: 3.8, step: 0.2, unit: 'N·m·s/rad' };
const pdSim = {
  kind: 'scene',
  controls: [
    { id: 'Kp', label: 'gain Kₚ', min: 1, max: 20, step: 1, value: 5, unit: 'N·m/rad' },
    { id: 'Kd', label: 'gain K_d', ...KD, value: 0 },
  ],
  compute: (c) => pdState(c),
  draw: (c, v, s) => stepPlot(s, 3, 0, 2),
  readouts: [
    { label: 'overshoot', unit: '%', get: (s) => s.os },
    { label: 'damping ratio ζ', get: (s) => s.zeta },
  ],
};

const PD_PAIRS = [[5, 0.75], [10, 1.2], [20, 0.95], [8, 0.35]].map(([Kp, Kd]) => ({ Kp, Kd }));
const ZETAS = [0.2, 0.3, 0.6, 0.7].map((z) => ({ z }));
const CRITICAL_PD = [1.25, 5, 20, 45].map((Kp) => ({ Kp }));
const BANDS = [[10, 20], [25, 40]];
const OS_TASKS = [5, 10, 20].flatMap((Kp) => BANDS.map(([lo, hi]) => ({ Kp, lo, hi })));
// The K_d settings on the slider that put the overshoot in the band, for the worked answer.
const kdGrid = Array.from({ length: 20 }, (_, k) => Math.round(k * 2) / 10);
const kdsFor = (v) => kdGrid.filter((Kd) => { const s = pdState({ Kp: v.Kp, Kd }); return s.os >= v.lo && s.os <= v.hi; });

const pdLesson = {
  id: 'robo-u4-l2',
  title: 'PD control',
  sources: [
    { title: BOOK, where: '§11.4.1.1 Feedback Control: PID Control (PD Control and Second-Order Error Dynamics; Kd as a virtual damper)', url: URL },
    { title: BOOK, where: '§11.2.2.2 Second-Order Error Dynamics (overshoot e^(−πζ/√(1−ζ²)); 2% settling time)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `So far the controller set the joint's <b>speed</b>. Robot controllers usually run the motor's amplifier in torque mode instead, setting the <b>torque</b>, and then the joint's inertia matters: M·θ̈ + b·θ̇ = τ, where M is the inertia and b the friction. Our joint has M = 0.2${NB}kg·m² and b = 0.05${NB}N·m·s/rad (a rigid link turning flat, so gravity doesn't act). A torque τ = K<sub>p</sub>θ<sub>e</sub> pulls it toward the target like a spring, but nothing slows it on arrival except friction, so it <b>swings past</b>.`,
    },
    {
      type: 'sim',
      text: `The joint starts at rest at θ = 0 and the target is 1${NB}rad. The <b>PD controller</b> adds a term K<sub>d</sub>·θ̇<sub>e</sub> that pushes against the joint's speed. Raise K<sub>d</sub> until the overshoot is <b>under 2${NB}%</b>.`,
      sim: pdSim,
      goal: { check: (s) => s.os < 2, done: 'K<sub>d</sub> acts as a <b>virtual damper</b>: the faster the joint moves, the harder it is held back. Near ζ = 1 (critical damping) it arrives fast and does not swing past.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PD_PAIRS),
      text: (v) => `A PD controller drives our joint (M = 0.2${NB}kg·m², b = 0.05${NB}N·m·s/rad) with K<sub>p</sub> = ${v.Kp}${NB}N·m/rad and K<sub>d</sub> = ${v.Kd}${NB}N·m·s/rad. What is the damping ratio ζ?`,
      answer: (v) => zetaPD(v.Kp, v.Kd),
      hint: 'For PD control, ζ = (b + K<sub>d</sub>)/(2√(K<sub>p</sub>M)).',
      solution: (v) => [`√(K<sub>p</sub>M) = √(${v.Kp} × 0.2) = ${num(Math.sqrt(v.Kp * M))}`, `ζ = (0.05 + ${v.Kd}) / (2 × ${num(Math.sqrt(v.Kp * M))}) = <b>${num(zetaPD(v.Kp, v.Kd))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ZETAS),
      text: (v) => `A joint's error dynamics has damping ratio ζ = ${v.z}. By what percentage does a step response overshoot?`,
      answer: (v) => overshoot(v.z) * 100,
      unit: '%',
      hint: 'For ζ < 1 the overshoot is e^(−πζ/√(1 − ζ²)).',
      solution: (v) => [`√(1 − ζ²) = √(1 − ${v.z}²) = ${num(Math.sqrt(1 - v.z * v.z))}`, `overshoot = e^(−π × ${v.z} / ${num(Math.sqrt(1 - v.z * v.z))}) = <b>${num(overshoot(v.z) * 100, '%')}</b>`],
    },
    {
      type: 'choice',
      text: 'In a PD controller, K<sub>p</sub> acts like a spring pulling the joint to its target. What does K<sub>d</sub> act like?',
      options: ['a damper: it resists speed', 'a second spring', 'a heavier link', 'a speed limit on the motor'],
      answer: 0,
      hint: 'K<sub>d</sub> multiplies θ̇<sub>e</sub>, the speed error.',
      why: 'The K<sub>d</sub> term is a torque in proportion to the speed error, like a shock absorber. It adds to the joint\'s own friction b, so the damping ratio becomes (b + K<sub>d</sub>)/(2√(K<sub>p</sub>M)).',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CRITICAL_PD),
      text: (v) => `Our joint (M = 0.2${NB}kg·m², b = 0.05${NB}N·m·s/rad) has K<sub>p</sub> = ${v.Kp}${NB}N·m/rad. What K<sub>d</sub> gives critical damping, ζ = 1?`,
      answer: (v) => 2 * Math.sqrt(v.Kp * M) - B,
      unit: 'N·m·s/rad',
      hint: 'Set (b + K<sub>d</sub>)/(2√(K<sub>p</sub>M)) = 1 and solve for K<sub>d</sub>.',
      solution: (v) => [`b + K<sub>d</sub> = 2√(K<sub>p</sub>M) = 2√(${v.Kp} × 0.2) = ${num(2 * Math.sqrt(v.Kp * M))}`, `K<sub>d</sub> = ${num(2 * Math.sqrt(v.Kp * M))} − 0.05 = <b>${num(2 * Math.sqrt(v.Kp * M) - B, 'N·m·s/rad')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, OS_TASKS),
      text: (v) => `Some overshoot can be fine if it buys speed. Set K<sub>p</sub> = ${v.Kp}${NB}N·m/rad and choose K<sub>d</sub> so the joint overshoots by <b>between ${v.lo}${NB}% and ${v.hi}${NB}%</b>, then press Check.`,
      sim: pdSim,
      goal: { check: (s, c, v) => c.Kp === v.Kp && s.os >= v.lo && s.os <= v.hi },
      hint: 'Less K<sub>d</sub> means more overshoot. The overshoot readout updates as you move the slider.',
      solution: (v) => {
        const ks = kdsFor(v);
        return [`Overshoot ${v.lo}–${v.hi}% needs ζ between ${num(zetaFor(v.hi / 100))} and ${num(zetaFor(v.lo / 100))}.`, `With K<sub>p</sub> = ${v.Kp}, K<sub>d</sub> = <b>${ks.map((k) => num(k)).join(' or ')}</b> N·m·s/rad does it.`];
      },
    },
  ],
};
// The damping ratio that gives a fractional overshoot p: ζ = −ln p / √(π² + ln² p).
const zetaFor = (p) => -Math.log(p) / Math.sqrt(Math.PI ** 2 + Math.log(p) ** 2);

// ---- Lesson 3: tuning a PID controller ----
const TAU = 0.5; // the load torque the joint holds up, N·m
const pidRun = memo((Kp, Kd, Ki) => pidStep({ Kp, Kd, Ki, tau: TAU }, 5));
function pidState(c) {
  const r = pidRun(`${c.Kp},${c.Kd},${c.Ki}`, c.Kp, c.Kd, c.Ki);
  return { ...r, err: 1 - last(r.theta), os: Math.max(0, Math.max(...r.theta) - 1) * 100 };
}

const pidSim = {
  kind: 'scene',
  controls: [
    { id: 'Kp', label: 'gain Kₚ', min: 1, max: 20, step: 1, value: 5, unit: 'N·m/rad' },
    { id: 'Kd', label: 'gain K_d', ...KD, value: 0 },
    { id: 'Ki', label: 'gain Kᵢ', min: 0, max: 20, step: 1, value: 0, unit: 'N·m/(rad·s)' },
  ],
  compute: (c) => pidState(c),
  draw: (c, v, s) => stepPlot(s, 5, -0.5, 2, [
    { type: 'text', at: [5.1, 1.85], text: `load ${TAU}${NB}N·m`, anchor: 'end', tone: 'muted' },
  ]),
  readouts: [
    { label: 'error at 5 s', unit: 'rad', get: (s) => s.err },
    { label: 'overshoot', unit: '%', get: (s) => s.os },
  ],
};

const LOADS = [[0.3, 4], [0.6, 8], [0.9, 12], [0.4, 16]].map(([tau, Kp]) => ({ tau, Kp }));
const LIMITS = [[8, 0.5], [12, 0.3], [6, 1], [15, 0.15]].map(([Kp, Kd]) => ({ Kp, Kd }));
const UNSTABLE = [[5, 0.2], [10, 0.2], [4, 0.4], [6, 0.4]].map(([Kp, Kd]) => ({ Kp, Kd }));

const pidLesson = {
  id: 'robo-u4-l3',
  title: 'Tuning a PID controller',
  sources: [
    { title: BOOK, where: '§11.4.1.1 Feedback Control: PID Control (PD leaves an error under a load; PID and its stability limit on Kᵢ; anti-windup)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `Now the joint holds up a load: a steady torque τ<sub>load</sub> pulls it back. A PD joint comes to rest where its spring torque balances the load, K<sub>p</sub>θ<sub>e</sub> = τ<sub>load</sub>, so it stops <b>short by τ<sub>load</sub>/K<sub>p</sub></b>. At rest the D term gives nothing, because the joint isn't moving. The full <b>PID</b> law, τ = K<sub>p</sub>θ<sub>e</sub> + K<sub>i</sub>∫θ<sub>e</sub>dt + K<sub>d</sub>θ̇<sub>e</sub>, fixes that: the integral builds up until it carries the load itself, with zero error.`,
    },
    {
      type: 'sim',
      text: `The joint holds a ${TAU}${NB}N·m load and must reach 1${NB}rad. Tune all three gains so that after 5${NB}s the error is <b>under 0.01${NB}rad</b> and the overshoot is <b>under 10${NB}%</b>.`,
      sim: pidSim,
      goal: {
        check: (s) => Math.abs(s.err) < 0.01 && s.os < 10,
        reach: () => ({ Kp: 3, Kd: 1.2, Ki: 1 }),
        done: 'A common order: K<sub>p</sub> for speed, K<sub>d</sub> until the swing is small, then just enough K<sub>i</sub> to remove the last error. Too much K<sub>i</sub> brings the swing back.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, LOADS),
      text: (v) => `A PD-controlled joint (K<sub>i</sub> = 0) with K<sub>p</sub> = ${v.Kp}${NB}N·m/rad holds a steady load of ${num(v.tau)}${NB}N·m. Once it stops moving, how far short of the target is it?`,
      answer: (v) => v.tau / v.Kp,
      unit: 'rad',
      hint: 'At rest the D term is zero, so the P term alone must balance the load: K<sub>p</sub>θ<sub>e</sub> = τ<sub>load</sub>.',
      solution: (v) => [`θ<sub>e</sub> = τ<sub>load</sub>/K<sub>p</sub> = ${num(v.tau)} / ${v.Kp} = <b>${num(v.tau / v.Kp, 'rad')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, LIMITS),
      text: (v) => `Our joint (M = 0.2${NB}kg·m², b = 0.05${NB}N·m·s/rad) has K<sub>p</sub> = ${v.Kp}${NB}N·m/rad and K<sub>d</sub> = ${v.Kd}${NB}N·m·s/rad. Above what K<sub>i</sub> does the PID controller become unstable?`,
      answer: (v) => kiMax(v.Kp, v.Kd),
      unit: 'N·m/(rad·s)',
      hint: 'PID is stable only while K<sub>i</sub> < (b + K<sub>d</sub>)K<sub>p</sub>/M.',
      solution: (v) => [`(b + K<sub>d</sub>)K<sub>p</sub>/M = (0.05 + ${v.Kd}) × ${v.Kp} / 0.2 = <b>${num(kiMax(v.Kp, v.Kd))}</b>`],
    },
    {
      type: 'choice',
      text: 'A joint reaches its target quickly but swings past it. Which gain should you change first?',
      options: ['raise K<sub>d</sub>', 'raise K<sub>i</sub>', 'raise K<sub>p</sub>', 'lower K<sub>d</sub>'],
      answer: 0,
      hint: 'Which term resists speed?',
      why: 'K<sub>d</sub> damps the swing. Raising K<sub>p</sub> makes the joint faster but swings more; K<sub>i</sub> removes steady error and tends to add swing; lowering K<sub>d</sub> makes it worse.',
    },
    {
      type: 'choice',
      text: 'Many robot controllers run with K<sub>i</sub> = 0 even though it leaves a small error under load. Why?',
      options: [
        'Stability comes first: integral action adds swing and, past a limit, instability, and its sum can grow huge while the joint is blocked',
        'An integral can\'t be computed on a microcontroller',
        'K<sub>i</sub> makes the joint slower to start moving',
        'The I term only works for joints that turn flat',
      ],
      answer: 0,
      hint: 'Think about what you saw as K<sub>i</sub> rose, and about a joint held against a stop.',
      why: 'The integral term reduces stability, and it keeps summing the error while the joint can\'t move (pushed against a stop, say), then overshoots wildly when released. Designers often leave it out, or cap the sum: that cap is called <b>anti-windup</b>.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, UNSTABLE),
      text: (v) => `See the limit for yourself. Set K<sub>p</sub> = ${v.Kp}${NB}N·m/rad and K<sub>d</sub> = ${v.Kd}${NB}N·m·s/rad, then find a K<sub>i</sub> that makes the joint <b>unstable</b>: an error of more than 1${NB}rad at 5${NB}s. Press Check.`,
      sim: pidSim,
      goal: { check: (s, c, v) => c.Kp === v.Kp && Math.abs(c.Kd - v.Kd) < 1e-9 && Math.abs(s.err) > 1, reach: (v) => ({ Kp: v.Kp, Kd: v.Kd, Ki: 20 }) },
      hint: 'The limit is K<sub>i</sub> = (b + K<sub>d</sub>)K<sub>p</sub>/M. Go well past it, since the swing grows slowly just above it.',
      solution: (v) => [`The limit is (0.05 + ${v.Kd}) × ${v.Kp} / 0.2 = ${num(kiMax(v.Kp, v.Kd))}.`, `Set K<sub>i</sub> = <b>20</b>: each swing is bigger than the last.`],
    },
  ],
};

export default { id: 'robo-u4', title: 'PID control', lessons: [piLesson, pdLesson, pidLesson] };
