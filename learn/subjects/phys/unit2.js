// Physics, Unit 2: kinetic energy, potential energy and its conservation, work and power.
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const BOOK = 'Gea-Banacloche, University Physics I – Classical Mechanics (LibreTexts)';
const URL = 'https://phys.libretexts.org/Bookshelves/University_Physics/University_Physics_I_-_Classical_Mechanics_(Gea-Banacloche)/';

export const G = 9.8; // m/s², as in unit 1
const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const clean = (x) => (Math.abs(x) < 1e-9 ? 0 : x);
const rad = (deg) => (deg * Math.PI) / 180;

export const kinetic = (m, v) => 0.5 * m * v * v;
export const dropSpeed = (h) => Math.sqrt(2 * G * h);
export const work = (F, d, deg) => clean(F * d * Math.cos(rad(deg)));

const label = (at, text, extra = {}) => ({ type: 'text', at, text, anchor: 'middle', ...extra });

// ---- Lesson 1: kinetic energy ----
const cartScene = (m, v) => {
  const K = kinetic(m, v);
  const top = 0.3 + Math.min(5.4, K / 50);
  return {
    x: [0, 12], y: [-0.5, 6.4], axes: null,
    shapes: [
      { type: 'line', from: [0, 0.3], to: [9.4, 0.3], tone: 'muted' },
      { type: 'rect', from: [0.5, 0.8], to: [0.5 + 1.6 + m * 0.14, 2.2], tone: 'accent' },
      { type: 'circle', at: [1, 0.55], tone: 'ink' },
      { type: 'circle', at: [1.6 + m * 0.14, 0.55], tone: 'ink' },
      label([1.3 + m * 0.07, 2.6], `${num(m)} kg`, { tone: 'muted' }),
      ...(v > 0 ? [{ type: 'arrow', from: [2.4 + m * 0.14, 1.5], to: [2.4 + m * 0.14 + v * 0.3, 1.5], tone: 'amber' }] : []),
      label([5.2, 3.4], `v = ${num(v, 'm/s')}`, { tone: 'amber' }),
      { type: 'rect', from: [10.2, 0.3], to: [11.6, Math.max(top, 0.32)], tone: 'right' },
      { type: 'line', from: [9.9, 2.3], to: [11.9, 2.3], tone: 'muted', dash: true, width: 1 },
      { type: 'text', at: [9.8, 2.3], text: '100 J', anchor: 'end', dy: 4, tone: 'muted' },
      label([10.9, -0.2], 'K'),
      ...(K / 50 > 5.4 ? [label([10.9, 6.05], '↑ off scale', { tone: 'right' })] : []),
    ],
  };
};

const cartSim = {
  kind: 'scene',
  controls: [
    { id: 'm', label: 'mass m', min: 1, max: 10, step: 0.5, value: 2, unit: 'kg' },
    { id: 'v', label: 'speed v', min: 0, max: 20, step: 1, value: 2, unit: 'm/s' },
  ],
  compute: (c) => ({ K: kinetic(c.m, c.v) }),
  draw: (c) => cartScene(c.m, c.v),
  readouts: [{ label: 'K = ½mv²', unit: 'J', get: (s) => s.K }],
};

const KE_SETS = [[0.5, 4], [3, 6], [1200, 15]];
const SPEED_SETS = [[50, 4], [90, 5], [200, 1]];

const kineticLesson = {
  id: 'phys-u2-l1',
  title: 'Kinetic energy',
  sources: [
    { title: BOOK, where: '§4.1 Kinetic Energy', url: `${URL}04%3A_Kinetic_Energy/4.01%3A_Kinetic_Energy` },
    { title: BOOK, where: '§4.3 In Summary', url: `${URL}04%3A_Kinetic_Energy/4.03%3A_In_Summary` },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Kinetic energy</b> is the energy an object has because it moves: <b>K = ½mv²</b>. With m in kilograms and v in metres per second, K comes out in joules (J). It is a scalar, with no direction, and it is never negative. Because the speed is squared, speed counts for more than mass.',
      figure: { kind: 'scene', draw: () => cartScene(2, 10) },
    },
    {
      type: 'sim',
      text: 'Set the cart\'s mass and speed so it carries exactly <b>100 J</b> of kinetic energy.',
      sim: cartSim,
      goal: {
        check: (s) => near(s.K, 100),
        done: 'Several pairs work: 2 kg at 10 m/s, or 8 kg at 5 m/s. Halve the speed and you need four times the mass for the same energy.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ mv: pick(rng, KE_SETS) }),
      text: (v) => `What is the kinetic energy of a ${num(v.mv[0], 'kg')} object moving at ${num(v.mv[1], 'm/s')}?`,
      answer: (v) => kinetic(...v.mv),
      unit: 'J',
      hint: 'K = ½mv². Square the speed first.',
      solution: (v) => [`K = ½ × ${v.mv[0]} × ${v.mv[1]}²`, `= ½ × ${v.mv[0]} × ${v.mv[1] ** 2} = <b>${num(kinetic(...v.mv), 'J')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ km: pick(rng, SPEED_SETS) }),
      text: (v) => `A ${num(v.km[1], 'kg')} object has ${num(v.km[0], 'J')} of kinetic energy. How fast is it moving?`,
      answer: (v) => Math.sqrt((2 * v.km[0]) / v.km[1]),
      unit: 'm/s',
      hint: 'Solve K = ½mv² for v: v = √(2K/m).',
      solution: (v) => [`v = √(2K/m) = √(2 × ${v.km[0]}/${v.km[1]})`, `= √${(2 * v.km[0]) / v.km[1]} = <b>${num(Math.sqrt((2 * v.km[0]) / v.km[1]), 'm/s')}</b>`],
    },
    {
      type: 'choice',
      text: 'A car doubles its speed. What happens to its kinetic energy?',
      options: ['It doubles', 'It goes up four times', 'It goes up eight times', 'It stays the same'],
      answer: 1,
      hint: 'K depends on v².',
      why: 'K = ½mv², so 2v gives ½m(2v)² = 4 × ½mv². This is why braking distances grow so fast with speed.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ K: pick(rng, [36, 75, 400]) }),
      text: (v) => `Set the mass and speed so the cart has <b>${v.K} J</b> of kinetic energy, then press Check.`,
      sim: cartSim,
      goal: { check: (s, c, v) => near(s.K, v.K) },
      hint: 'Pick a speed, then find the mass from m = 2K/v² (it must be a slider value).',
      solution: (v) => {
        const [m, s] = { 36: [2, 6], 75: [6, 5], 400: [8, 10] }[v.K];
        return [`m = 2K/v²: with v = ${s} m/s, m = 2 × ${v.K}/${s * s} = ${m} kg`, `For example <b>${m} kg at ${s} m/s</b>`];
      },
    },
  ],
};

// ---- Lesson 2: potential energy and conservation ----
const H = 10, MASS = 2;
const E = MASS * G * H; // 196 J
const dropState = (y) => ({ U: MASS * G * y, K: MASS * G * (H - y), v: dropSpeed(H - y) });

const dropScene = (y) => {
  const s = dropState(y);
  const bar = (x0, val, tone) => ({ type: 'rect', from: [x0, 0], to: [x0 + 1.4, Math.max((val / E) * H, 0.02)], tone });
  return {
    x: [-0.5, 11], y: [-1, 11.6], axes: null,
    shapes: [
      { type: 'line', from: [-0.5, 0], to: [4, 0], tone: 'muted' },
      { type: 'line', from: [0.4, H], to: [3.2, H], tone: 'muted', dash: true, width: 1 },
      { type: 'text', at: [-0.4, H], text: '10 m', dy: -6, tone: 'muted' },
      { type: 'circle', at: [1.8, y + 0.3], tone: 'amber' },
      bar(5.6, s.U, 'accent'),
      bar(8, s.K, 'right'),
      { type: 'line', from: [5.2, H], to: [9.8, H], tone: 'ink', dash: true, width: 1 },
      { type: 'text', at: [10.9, H], text: 'E = 196 J', anchor: 'end', dy: -6, tone: 'ink' },
      label([6.3, -0.7], 'U', { tone: 'accent' }),
      label([8.7, -0.7], 'K', { tone: 'right' }),
    ],
  };
};

const dropSim = {
  kind: 'scene',
  controls: [{ id: 'y', label: 'height y', min: 0, max: 10, step: 0.5, value: 10, unit: 'm' }],
  compute: (c) => dropState(c.y),
  draw: (c) => dropScene(c.y),
  readouts: [
    { label: 'U = mgy', unit: 'J', get: (s) => s.U },
    { label: 'K', unit: 'J', get: (s) => s.K },
    { label: 'speed', unit: 'm/s', get: (s) => s.v },
  ],
};

const U_SETS = [[2, 3], [0.5, 8], [70, 4]];
const DROP_TASKS = [
  { y: 2.5, text: 'K is <b>three times</b> U' },
  { y: 7.5, text: 'U is <b>three times</b> K' },
  { y: 8, text: 'K = <b>39.2 J</b>' },
];

const conservation = {
  id: 'phys-u2-l2',
  title: 'Potential energy and conservation',
  sources: [
    { title: BOOK, where: '§5.1 Conservative Interactions', url: `${URL}05%3A_Interactions_I_-_Energy/5.01%3A_Conservative_Interactions` },
    { title: BOOK, where: '§5.2 Dissipation of Energy and Thermal Energy', url: `${URL}05%3A_Interactions_I_-_Energy/5.02%3A_Dissipation_of_Energy_and_Thermal_Energy` },
    { title: BOOK, where: '§5.5 In Summary', url: `${URL}05%3A_Interactions_I_-_Energy/5.05%3A_In_Summary` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Near the ground, an object of mass m at height y has <b>gravitational potential energy U = mgy</b>, with g ≈ 9.8 m/s². It is energy stored in the position of the object relative to the Earth. When only conservative interactions like gravity act, the <b>total mechanical energy E = K + U stays constant</b>: whatever U loses, K gains.',
      figure: { kind: 'scene', draw: () => dropScene(7) },
    },
    {
      type: 'sim',
      text: 'A 2 kg ball is dropped from 10 m; ignore air resistance. Move it down its fall and watch the two bars. Find the height where <b>K = U</b>.',
      sim: dropSim,
      goal: {
        check: (s) => near(s.K, s.U),
        done: 'Halfway down, at 5 m, each bar holds 98 J. The total stays at 196 J the whole way.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ h: pick(rng, [5, 20, 45]) }),
      text: (v) => `A stone is dropped from ${v.h} m. Ignoring air resistance, how fast is it moving when it reaches the ground?`,
      answer: (v) => dropSpeed(v.h),
      unit: 'm/s',
      hint: 'All of mgh becomes ½mv². The mass cancels.',
      solution: (v) => ['mgh = ½mv², so v = √(2gh)', `v = √(2 × 9.8 × ${v.h}) = <b>${num(dropSpeed(v.h), 'm/s')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ mh: pick(rng, U_SETS) }),
      text: (v) => `How much gravitational potential energy does a ${num(v.mh[0], 'kg')} object gain when lifted ${num(v.mh[1], 'm')}?`,
      answer: (v) => v.mh[0] * G * v.mh[1],
      unit: 'J',
      hint: 'ΔU = mg × (change in height).',
      solution: (v) => [`ΔU = mgΔy = ${v.mh[0]} × 9.8 × ${v.mh[1]}`, `= <b>${num(v.mh[0] * G * v.mh[1], 'J')}</b>`],
    },
    {
      type: 'choice',
      text: 'One block slides down a smooth, frictionless curved ramp from 5 m up; another is dropped from 5 m. Which is faster at the bottom?',
      options: ['The dropped block', 'The block on the ramp', 'They have the same speed', 'It depends on the ramp\'s shape'],
      answer: 2,
      hint: 'U = mgy depends only on height.',
      why: 'With no friction, both lose the same U = mg × 5 m and turn it into the same K, so they arrive at the same speed, though in different directions and at different times.',
    },
    {
      type: 'choice',
      text: 'A box slides down a rough ramp and arrives slower than it would without friction. Where did the missing mechanical energy go?',
      options: ['It was destroyed', 'Into thermal energy in the box and the ramp', 'Into extra potential energy', 'Into the box\'s mass'],
      answer: 1,
      hint: 'Rub your hands together.',
      why: 'Friction dissipates mechanical energy: it spreads out among the atoms of both surfaces as thermal energy. The total energy is still conserved, but it can\'t all be turned back into motion.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, DROP_TASKS),
      text: (v) => `Move the falling ball to the height where ${v.text}, then press Check.`,
      sim: dropSim,
      goal: { check: (s, c, v) => near(c.y, v.y) },
      hint: 'U = mgy = 19.6y J and K = 196 J − U.',
      solution: (v) => [`U = 19.6y J and K = 196 − 19.6y J`, `That happens at <b>y = ${num(v.y)} m</b> (U = ${num(MASS * G * v.y, 'J')}, K = ${num(MASS * G * (H - v.y), 'J')})`],
    },
  ],
};

// ---- Lesson 3: work and power ----
const D = 10;
const crateScene = (F, deg) => {
  const o = [3, 0.9];
  const tip = [o[0] + (F / 10) * Math.cos(rad(deg)), o[1] + (F / 10) * Math.sin(rad(deg))];
  return {
    x: [0, 14], y: [-1.2, 6.2], axes: null,
    shapes: [
      { type: 'line', from: [0, 0], to: [14, 0], tone: 'muted' },
      { type: 'rect', from: [1, 0], to: [3, 1.8], tone: 'accent' },
      { type: 'arrow', from: [1, -0.6], to: [1 + D, -0.6], tone: 'muted', dash: true },
      label([6, -1.05], 'd = 10 m', { tone: 'muted' }),
      ...(F > 0 ? [
        { type: 'arrow', from: o, to: tip, tone: 'amber', width: 3 },
        { type: 'line', from: o, to: [tip[0], o[1]], tone: 'right', dash: true, width: 2 },
        { type: 'text', at: tip, text: 'F', dx: 6, tone: 'amber' },
      ] : []),
    ],
  };
};

const crateSim = {
  kind: 'scene',
  controls: [
    { id: 'F', label: 'pull F', min: 0, max: 50, step: 5, value: 10, unit: 'N' },
    { id: 'deg', label: 'angle θ', min: 0, max: 90, step: 15, value: 60, unit: '°' },
  ],
  compute: (c) => ({ W: work(c.F, D, c.deg), along: clean(c.F * Math.cos(rad(c.deg))) }),
  draw: (c) => crateScene(c.F, c.deg),
  readouts: [
    { label: 'F cos θ (along the motion)', unit: 'N', get: (s) => s.along },
    { label: 'W = F d cos θ', unit: 'J', get: (s) => s.W },
  ],
};

const W_SETS = [[30, 5, 60], [40, 12, 30], [25, 8, 0]];
const WE_SETS = [[64, 2], [225, 2], [36, 0.5]];
const P_SETS = [[50, 4, 10], [20, 3, 6], [30, 5, 10]];

const workLesson = {
  id: 'phys-u2-l3',
  title: 'Work and power',
  sources: [
    { title: BOOK, where: '§7.2 Work on a Single Particle', url: `${URL}07%3A_Impulse_Work_and_Power/7.02%3A_Work_on_a_Single_Particle` },
    { title: BOOK, where: '§7.5 Power', url: `${URL}07%3A_Impulse_Work_and_Power/7.05%3A_Power` },
    { title: BOOK, where: '§7.6 In Summary', url: `${URL}07%3A_Impulse_Work_and_Power/7.06%3A_In_Summary` },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Work</b> is how a force changes an object\'s energy. A constant force F acting while the object moves a displacement d does work <b>W = F·d = F d cos θ</b>, where θ is the angle between them. Only the part of the force along the motion counts; a force at right angles to the motion does no work. For a single particle, the work done by all the forces on it equals its change in kinetic energy: the <b>work–energy theorem</b>.',
      figure: { kind: 'scene', draw: () => crateScene(30, 30) },
    },
    {
      type: 'sim',
      text: 'A rope pulls a crate 10 m along the floor. The green dashed line is the part of the pull along the motion. Choose the pull and its angle so the rope does <b>200 J</b> of work.',
      sim: crateSim,
      goal: {
        check: (s) => near(s.W, 200),
        done: '20 N straight along the floor does it, and so does 40 N at 60°, since cos 60° = 0.5: only F cos θ counts.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ w: pick(rng, W_SETS) }),
      text: (v) => `A ${num(v.w[0], 'N')} force pulls an object ${num(v.w[1], 'm')} along the floor, at ${v.w[2]}° above the direction of motion. How much work does it do?`,
      answer: (v) => work(...v.w),
      unit: 'J',
      hint: 'W = F d cos θ.',
      solution: (v) => [`W = ${v.w[0]} × ${v.w[1]} × cos ${v.w[2]}°`, `= ${v.w[0] * v.w[1]} × ${num(Math.cos(rad(v.w[2])))} = <b>${num(work(...v.w), 'J')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ wm: pick(rng, WE_SETS) }),
      text: (v) => `The forces on a ${num(v.wm[1], 'kg')} cart that starts at rest do a net work of ${num(v.wm[0], 'J')}. How fast is it moving afterwards?`,
      answer: (v) => Math.sqrt((2 * v.wm[0]) / v.wm[1]),
      unit: 'm/s',
      hint: 'Net work = change in K, and K started at 0.',
      solution: (v) => [`W = ½mv² − 0, so v = √(2W/m)`, `v = √(2 × ${v.wm[0]}/${v.wm[1]}) = <b>${num(Math.sqrt((2 * v.wm[0]) / v.wm[1]), 'm/s')}</b>`],
    },
    {
      type: 'explain',
      text: '<b>Power</b> is the rate of doing work, or of handing over energy: <b>P = W/Δt</b>. Its unit is the watt, 1 W = 1 J/s. For a force F pushing something along at speed v, <b>P = F v</b>.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ p: pick(rng, P_SETS) }),
      text: (v) => `A hoist lifts a ${num(v.p[0], 'kg')} load ${num(v.p[1], 'm')} at a steady speed in ${v.p[2]} s. What average power does it deliver to the load?`,
      answer: (v) => (v.p[0] * G * v.p[1]) / v.p[2],
      unit: 'W',
      hint: 'The work goes into U = mgh. Then divide by the time.',
      solution: (v) => [`W = mgh = ${v.p[0]} × 9.8 × ${v.p[1]} = ${num(v.p[0] * G * v.p[1], 'J')}`, `P = W/t = ${num(v.p[0] * G * v.p[1])}/${v.p[2]} = <b>${num((v.p[0] * G * v.p[1]) / v.p[2], 'W')}</b>`],
    },
    {
      type: 'choice',
      text: 'You carry a heavy bag across a level floor at constant speed. How much work does your upward holding force do on the bag?',
      options: ['None: the force is at right angles to the motion', 'mg times the distance walked', 'It depends on how fast you walk', 'A negative amount'],
      answer: 0,
      hint: 'cos 90° = 0.',
      why: 'W = F d cos 90° = 0: the bag\'s energy doesn\'t change. Your arms still tire because muscles use energy internally to hold a load.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ W: pick(rng, [300, 125, 250]) }),
      text: (v) => `Set the pull and angle so the rope does <b>${v.W} J</b> of work over the 10 m, then press Check.`,
      sim: crateSim,
      goal: { check: (s, c, v) => near(s.W, v.W) },
      hint: 'You need F cos θ = W/10.',
      solution: (v) => {
        const opts = { 300: '30 N at 0°', 125: '25 N at 60°', 250: '25 N at 0° or 50 N at 60°' }[v.W];
        return [`F cos θ = ${v.W}/10 = ${num(v.W / 10, 'N')}`, `For example <b>${opts}</b>`];
      },
    },
  ],
};

export default {
  id: 'phys-u2',
  title: 'Energy & work',
  lessons: [kineticLesson, conservation, workLesson],
};
