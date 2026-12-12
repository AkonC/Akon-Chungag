// Robotics, Unit 2: the DC motor (torque, current and back-emf), its speed–torque curve, and
// matching a gearhead to a load.
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The textbook this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Lynch & Park, Modern Robotics (Cambridge University Press, 2017)';
const URL = 'https://hades.mech.northwestern.edu/images/2/25/MR-v2.pdf';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;

// A DC motor at steady current: V = I·R + kt·ω and τ = kt·I, so ω = V/kt − R·τ/kt².
// A load past the stall torque holds the shaft still: the speed is 0, never negative.
export const motorSpeed = (V, tau, kt, R) => Math.max(0, V / kt - (R * tau) / (kt * kt));
export const stallTorque = (V, kt, R) => (kt * V) / R;
// Through a G:1 gearhead an output load τ asks τ/G of the motor; the output turns at ω/G.
export const gearedSpeed = (G, tauLoad, w0, tauStall) => Math.max(0, (w0 - (w0 * (tauLoad / G)) / tauStall) / G);

// The motor every sim uses: kt = 0.02 N·m/A, R = 1 Ω, on 12 V, so ω0 = 600 rad/s and τstall = 0.24 N·m.
const KT = 0.02, R = 1, V = 12;
const W0 = V / KT, TSTALL = stallTorque(V, KT, R);

// ---- Lesson 1: torque, current and back-emf ----
function voltageScene(w) {
  const emf = KT * w, ir = V - emf;
  return {
    x: [0, 10], y: [-1.2, 13.4], aspect: 1.7, axes: null, grid: false,
    shapes: [
      ...(emf > 0 ? [{ type: 'rect', from: [1, 0], to: [3, emf], tone: 'amber' }] : []),
      ...(ir > 0 ? [{ type: 'rect', from: [1, emf], to: [3, V], tone: 'accent' }] : []),
      { type: 'line', from: [1, V], to: [3, V], tone: 'ink', width: 2 },
      { type: 'line', from: [1, 0], to: [3, 0], tone: 'ink', width: 2 },
      { type: 'text', at: [2, 0], text: '12 V supply', anchor: 'middle', dy: 18 },
      { type: 'text', at: [3.4, V - ir / 2], text: `I·R = ${num(ir)} V`, tone: 'accent', dy: 5 },
      { type: 'text', at: [3.4, emf / 2], text: `back-emf = ${num(emf)} V`, tone: 'amber', dy: emf < 1.5 ? -8 : 5 },
      { type: 'text', at: [3.4, 12.9], text: `ω = ${num(w)} rad/s`, tone: 'muted', dy: -2 },
    ],
  };
}

const emfSim = {
  kind: 'scene',
  controls: [{ id: 'w', label: 'speed ω', min: 0, max: 600, step: 25, value: 0, unit: 'rad/s' }],
  compute: (c) => {
    const I = (V - KT * c.w) / R;
    return { I, tau: KT * I };
  },
  draw: (c) => voltageScene(c.w),
  readouts: [{ label: 'current I', unit: 'A', get: (s) => s.I }, { label: 'torque τ', unit: 'N·m', get: (s) => s.tau }],
};

const CURRENTS = [6, 9, 12].flatMap((v) => [100, 200].map((w) => ({ v, w })));
const TORQUES = [0.02, 0.05].flatMap((k) => [2, 5].map((i) => ({ k, i })));

const torqueEmf = {
  id: 'robo-u2-l1',
  title: 'Torque, current and back-emf',
  sources: [
    { title: BOOK, where: '§8.9 Actuation, Gearing, and Friction (opening: amplifiers and current control)', url: URL },
    { title: BOOK, where: '§8.9.1 DC Motors and Gearing (eq. 8.103, back-emf)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A DC motor\'s torque is proportional to its current: <b>τ = k<sub>t</sub>·I</b>, where k<sub>t</sub> is the motor\'s torque constant. But a spinning motor is also a generator: it makes a voltage k<sub>t</sub>·ω that pushes back against the supply, the <b>back-emf</b>. At a steady current the supply voltage splits into the two parts, <b>V = I·R + k<sub>t</sub>·ω</b>, where R is the winding resistance. The faster it spins, the less voltage is left to drive current. Because torque follows current, a robot\'s motor <b>driver</b> (an amplifier) turns a torque command into a current command, measures the current, and keeps adjusting the voltage to get it.',
    },
    {
      type: 'sim',
      text: 'This motor (k<sub>t</sub> = 0.02 N·m/A, R = 1 Ω) runs on 12 V. Raise its speed and watch the supply split between back-emf and I·R. Find the speed at which it draws <b>no current</b>.',
      sim: emfSim,
      goal: { check: (s) => near(s.I, 0), done: 'At 600 rad/s the back-emf is 0.02 × 600 = 12 V, the whole supply. No voltage is left for I·R, so I = 0 and τ = 0: the motor can\'t go faster on 12 V. That is its no-load speed.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CURRENTS),
      text: (v) => `The same motor (k<sub>t</sub> = 0.02 N·m/A, R = 1 Ω) runs on <b>${v.v} V</b> at <b>${v.w} rad/s</b>. What current does it draw?`,
      answer: (v) => (v.v - KT * v.w) / R,
      unit: 'A',
      hint: 'Subtract the back-emf k<sub>t</sub>·ω from V. What is left drives the current through R.',
      solution: (v) => [`back-emf = 0.02 × ${v.w} = ${num(KT * v.w)} V`, `I = (V − k<sub>t</sub>ω)/R = (${v.v} − ${num(KT * v.w)}) V / 1 Ω = <b>${num((v.v - KT * v.w) / R, 'A')}</b>`],
    },
    {
      type: 'choice',
      text: 'A motor\'s wires are left unconnected, and you spin its shaft by hand. What can you measure across the wires?',
      options: ['A voltage that grows with the speed', 'Nothing: no current flows, so there is no voltage', 'A voltage only while the shaft speeds up', 'The supply voltage it was last run on'],
      answer: 0,
      hint: 'The back-emf k<sub>t</sub>·ω doesn\'t need a supply. It only needs the shaft to turn.',
      why: 'A turning motor makes a back-emf k<sub>t</sub>·ω whether or not it is powered: it works as a generator. With the wires open no current flows, so the whole k<sub>t</sub>·ω appears across them.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, TORQUES),
      text: (v) => `A motor has k<sub>t</sub> = ${v.k} N·m/A and carries <b>${v.i} A</b>. What torque does it make?`,
      answer: (v) => v.k * v.i,
      unit: 'N·m',
      hint: 'τ = k<sub>t</sub>·I.',
      solution: (v) => [`τ = k<sub>t</sub>·I = ${v.k} × ${v.i} = <b>${num(v.k * v.i, 'N·m')}</b>`],
    },
    {
      type: 'choice',
      text: 'A robot joint jams, and its motor is held still while powered. Why does it draw its <b>largest</b> current then?',
      options: ['With ω = 0 there is no back-emf, so all of V drives current through R', 'The driver raises the voltage when the shaft stops', 'A stalled motor\'s resistance drops to zero', 'It doesn\'t: a stalled motor draws no current'],
      answer: 0,
      hint: 'Use V = I·R + k<sub>t</sub>·ω with ω = 0.',
      why: 'At ω = 0 the back-emf is 0, so I = V/R, the most current the motor can draw from that supply. It also makes the most torque then, and heats up fastest.',
    },
  ],
};

// ---- Lesson 2: the speed–torque curve ----
function curveScene({ volts = V, tau, w, target = null }) {
  const w0 = volts / KT, ts = stallTorque(volts, KT, R);
  const ymax = target === null ? 680 : 850; // the voltage task reaches 16 V, so ω0 up to 800 rad/s
  const tEnd = Math.min(ts, 0.27);
  return {
    x: [0, 0.27], y: [0, ymax], aspect: 1.25, axes: { x: 'torque τ (N·m)', y: 'speed ω (rad/s)' },
    shapes: [
      ...(volts !== V ? [{ type: 'line', from: [0, W0], to: [TSTALL, 0], tone: 'muted' }, { type: 'text', at: [0.06, W0 * (1 - 0.06 / TSTALL)], text: 'at 12 V', tone: 'muted', dx: 8, dy: -6 }] : []),
      ...(volts > 0 ? [{ type: 'line', from: [0, w0], to: [tEnd, w0 * (1 - tEnd / ts)], tone: 'accent', width: 2 }] : []),
      ...(target !== null ? [{ type: 'line', from: [0, target], to: [0.27, target], tone: 'right' }] : []),
      { type: 'line', from: [tau, 0], to: [tau, ymax], tone: 'amber' },
      { type: 'circle', at: [tau, w], r: 6, tone: 'amber' },
    ],
  };
}

const curveSim = {
  kind: 'scene',
  controls: [{ id: 'tau', label: 'load torque', min: 0, max: 0.24, step: 0.01, value: 0.02, unit: 'N·m' }],
  compute: (c) => {
    const w = motorSpeed(V, c.tau, KT, R);
    return { w, P: c.tau * w };
  },
  draw: (c, v, s) => curveScene({ tau: c.tau, w: s.w }),
  readouts: [{ label: 'speed ω', unit: 'rad/s', get: (s) => s.w }, { label: 'power τ·ω', unit: 'W', get: (s) => s.P }],
};

const voltSim = {
  kind: 'scene',
  controls: [{ id: 'v', label: 'supply V', min: 4, max: 16, step: 0.5, value: 4, unit: 'V' }],
  compute: (c, v) => ({ w: motorSpeed(c.v, v.tau, KT, R) }),
  draw: (c, v, s) => curveScene({ volts: c.v, tau: v.tau, w: s.w, target: v.w }),
  readouts: [{ label: 'speed ω', unit: 'rad/s', get: (s) => s.w }],
};

const NOLOAD = [6, 9, 24].flatMap((v) => [0.03, 0.05].map((k) => ({ v, k })));
const STALLS = [0.03, 0.05].flatMap((k) => [6, 12].flatMap((v) => [0.5, 2].map((r) => ({ k, v, r }))));
const SPEED_TASKS = [{ tau: 0.05, w: 300 }, { tau: 0.05, w: 400 }, { tau: 0.1, w: 300 }];
const voltsFor = (t) => KT * t.w + (R * t.tau) / KT;

const speedTorque = {
  id: 'robo-u2-l2',
  title: 'The speed–torque curve',
  sources: [
    { title: BOOK, where: '§8.9.1 DC Motors and Gearing (the speed–torque curve, Fig. 8.12)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Put τ = k<sub>t</sub>·I into V = I·R + k<sub>t</sub>·ω and solve for the speed: <b>ω = V/k<sub>t</sub> − (R/k<sub>t</sub>²)·τ</b>. On a graph of speed against torque that is a straight line, the <b>speed–torque curve</b>. It meets the speed axis at the <b>no-load speed</b> ω<sub>0</sub> = V/k<sub>t</sub> (no torque, all back-emf) and the torque axis at the <b>stall torque</b> τ<sub>stall</sub> = k<sub>t</sub>·V/R (no speed, no back-emf). The load\'s torque picks the point on the line where the motor runs. Its mechanical power is τ·ω, which is 0 at both ends.',
    },
    {
      type: 'sim',
      text: 'The 12 V motor again (ω<sub>0</sub> = 600 rad/s, τ<sub>stall</sub> = 0.24 N·m). Change the load torque and watch the operating point slide down the line. Find the load that gets the <b>most power</b> out of the motor.',
      sim: curveSim,
      goal: { check: (s, c) => near(c.tau, TSTALL / 2), done: 'At 0.12 N·m, half the stall torque, the motor runs at 300 rad/s, half its no-load speed: P = 0.12 × 300 = 36 W. Any other load gives less, because τ·ω on a straight line is largest in the middle.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, NOLOAD),
      text: (v) => `A motor with k<sub>t</sub> = ${v.k} N·m/A runs on <b>${v.v} V</b>. What is its no-load speed?`,
      answer: (v) => v.v / v.k,
      unit: 'rad/s',
      hint: 'At no load the back-emf k<sub>t</sub>·ω equals the whole supply V.',
      solution: (v) => [`ω<sub>0</sub> = V/k<sub>t</sub> = ${v.v} / ${v.k} = <b>${num(v.v / v.k, 'rad/s')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, STALLS),
      text: (v) => `A motor has k<sub>t</sub> = ${v.k} N·m/A and winding resistance ${num(v.r, 'Ω')}. On <b>${v.v} V</b>, what is its stall torque?`,
      answer: (v) => stallTorque(v.v, v.k, v.r),
      unit: 'N·m',
      hint: 'Stalled, ω = 0, so I = V/R. Then τ = k<sub>t</sub>·I.',
      solution: (v) => [`I = V/R = ${v.v} / ${v.r} = ${num(v.v / v.r, 'A')}`, `τ<sub>stall</sub> = k<sub>t</sub>·I = ${v.k} × ${num(v.v / v.r)} = <b>${num(stallTorque(v.v, v.k, v.r), 'N·m')}</b>`],
    },
    {
      type: 'choice',
      text: 'A motor can make torques up to its stall torque, but its data sheet gives a much smaller <b>continuous</b> torque. What sets that limit?',
      options: ['Heat: high torque means high current, and I²R heating that can overheat the windings', 'The gearhead, which can\'t pass more torque', 'The back-emf, which grows with torque', 'The encoder, which can\'t count fast enough'],
      answer: 0,
      hint: 'Torque needs current. What does current do in the winding resistance?',
      why: 'Torque is proportional to current, and current heats the windings as I²R. The motor can run above its continuous torque for short bursts, but staying there would overheat it.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, SPEED_TASKS),
      text: (v) => `Now the load is fixed at <b>${num(v.tau, 'N·m')}</b>. Set the supply voltage so the motor runs at exactly <b>${v.w} rad/s</b> (the green line), then press Check.`,
      sim: voltSim,
      goal: { check: (s, c, v) => near(s.w, v.w) },
      hint: 'V = I·R + k<sub>t</sub>·ω, with I = τ/k<sub>t</sub>.',
      solution: (v) => [`I = τ/k<sub>t</sub> = ${num(v.tau)} / 0.02 = ${num(v.tau / KT, 'A')}`, `V = I·R + k<sub>t</sub>·ω = ${num(v.tau / KT)} + 0.02 × ${v.w} = <b>${num(voltsFor(v), 'V')}</b>`],
    },
  ],
};

// ---- Lesson 3: matching a gearhead to a load ----
const TMAX = 8, WMAX = 130;
function gearScene(G, load, need) {
  const w0 = W0 / G, ts = TSTALL * G;
  const tEnd = Math.min(ts, TMAX);
  const w = gearedSpeed(G, load, W0, TSTALL);
  return {
    x: [0, TMAX + 0.3], y: [0, WMAX], aspect: 1.25, axes: { x: 'output torque (N·m)', y: 'output speed (rad/s)' },
    shapes: [
      { type: 'line', from: [0, w0], to: [tEnd, w0 * (1 - tEnd / ts)], tone: 'accent', width: 2 },
      { type: 'line', from: [0, need], to: [TMAX + 0.3, need], tone: 'right' },
      { type: 'line', from: [load, 0], to: [load, WMAX], tone: 'amber' },
      { type: 'circle', at: [load, w], r: 6, tone: w >= need - 1e-9 ? 'right' : 'wrong' },
      { type: 'text', at: [load, WMAX * 0.62], text: 'load', tone: 'amber', dx: 6 },
    ],
  };
}

const gearSim = (fixed) => ({
  kind: 'scene',
  controls: [{ id: 'G', label: 'gear ratio G', min: 5, max: 60, step: 5, value: 5, unit: ':1' }],
  compute: (c, v) => {
    const { load, need } = fixed ?? v;
    return { w: gearedSpeed(c.G, load, W0, TSTALL), stall: TSTALL * c.G, load, need };
  },
  draw: (c, v, s) => gearScene(c.G, s.load, s.need),
  readouts: [{ label: 'output speed', unit: 'rad/s', get: (s) => s.w }, { label: 'output stall torque', unit: 'N·m', get: (s) => s.stall }],
});

const GEAR_TASKS = [{ load: 2, need: 15 }, { load: 4, need: 6 }];
const goodRatios = (t) => [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60].filter((G) => gearedSpeed(G, t.load, W0, TSTALL) >= t.need - 1e-9);
const INERTIAS = [2, 5].flatMap((i) => [20, 50].map((G) => ({ i, G })));

const matchGear = {
  id: 'robo-u2-l3',
  title: 'Matching a gearhead to a load',
  sources: [
    { title: BOOK, where: '§8.9.1 DC Motors and Gearing (gearing the speed–torque curve)', url: URL },
    { title: BOOK, where: '§8.9.2 Apparent Inertia', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Unit 1 showed that a G:1 gearhead divides speed by G and multiplies torque by G. Apply that to the whole speed–torque line: at the output the no-load speed is <b>ω<sub>0</sub>/G</b> and the stall torque is <b>G·τ<sub>stall</sub></b>. So the ratio is a trade. Too small a G and the load needs more torque than the output can give, so the joint stalls. Too large and it lifts the load easily but slowly. And the gearing works on inertia too: the motor\'s spinning rotor feels <b>G²</b> times heavier at the joint.',
    },
    {
      type: 'sim',
      text: 'The 12 V motor drives an arm that needs <b>3 N·m</b> (amber). The joint must turn at <b>at least 10 rad/s</b> (green). Choose a gear ratio that does it.',
      sim: gearSim({ load: 3, need: 10 }),
      goal: { check: (s) => s.w >= 10 - 1e-9, done: 'Any ratio from 20 to 40 works. At 15 the motor has to give 0.2 N·m, close to its 0.24 N·m stall, so it crawls. At 45 and above, the output\'s no-load speed (600/G) is too low. The best here is G = 25: 12 rad/s.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ G: pick(rng, [20, 50, 64]) }),
      text: (v) => `The 12 V motor (stall torque 0.24 N·m) drives a ${v.G}:1 gearhead with ideal gears. What is the stall torque at the output?`,
      answer: (v) => v.G * TSTALL,
      unit: 'N·m',
      hint: 'Every torque on the line, the stall torque included, is multiplied by G.',
      solution: (v) => [`G·τ<sub>stall</sub> = ${v.G} × 0.24 = <b>${num(v.G * TSTALL, 'N·m')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, INERTIAS),
      text: (v) => `A motor's rotor has inertia ${v.i} × 10⁻⁶ kg·m². Through a ${v.G}:1 gearhead, how big an inertia does the joint feel from it?`,
      answer: (v) => v.G * v.G * v.i * 1e-6,
      unit: 'kg·m²',
      hint: 'The rotor\'s inertia is multiplied by G², not G.',
      solution: (v) => [`G² = ${v.G}² = ${v.G * v.G}`, `${v.G * v.G} × ${v.i} × 10⁻⁶ = <b>${num(v.G * v.G * v.i * 1e-6, 'kg·m²')}</b>`],
    },
    {
      type: 'choice',
      text: 'A designer picks a 500:1 gearhead "to be safe" for a joint that must move quickly. What goes wrong?',
      options: ['The joint is strong but slow, and the rotor feels 250,000 times heavier', 'Nothing: a bigger ratio is always better', 'The motor stalls, because the torque is too small', 'The motor runs faster to make up for it'],
      answer: 0,
      hint: 'What does G do to the output\'s no-load speed, and to the rotor\'s inertia?',
      why: 'The output\'s top speed is ω<sub>0</sub>/G, so it is 500 times slower than the motor, and the rotor\'s inertia is multiplied by 500² = 250,000. Plenty of torque, but the joint can\'t move or change speed quickly.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, GEAR_TASKS),
      text: (v) => `A different arm needs <b>${v.load} N·m</b> and must turn at <b>at least ${v.need} rad/s</b>. Choose a gear ratio that does it, then press Check.`,
      sim: gearSim(null),
      goal: { check: (s, c, v) => gearedSpeed(c.G, v.load, W0, TSTALL) >= v.need - 1e-9 },
      hint: 'Too small a G stalls; too big a G is too slow. Try the middle, and watch the point.',
      solution: (v) => [`Ratios from ${goodRatios(v)[0]} to ${goodRatios(v).at(-1)} work.`, `For example G = ${goodRatios(v)[Math.floor(goodRatios(v).length / 2)]} gives ${num(gearedSpeed(goodRatios(v)[Math.floor(goodRatios(v).length / 2)], v.load, W0, TSTALL), 'rad/s')}.`],
    },
  ],
};

export default { id: 'robo-u2', title: 'Motors & drivers', lessons: [torqueEmf, speedTorque, matchGear] };
