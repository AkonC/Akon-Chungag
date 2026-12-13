// Robotics, Unit 1: sensors and actuators, a two-link arm's forward kinematics, P control.
import { formatValue as num, minus } from '../../js/answer.js';

// An angle in a worked line: 45°, or (−45°) with brackets when negative.
const deg = (a) => (a < 0 ? `(${minus(a)}°)` : `${a}°`);
import { pick } from '../../js/random.js';

// The textbook this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Lynch & Park, Modern Robotics (Cambridge University Press, 2017)';
const URL = 'https://hades.mech.northwestern.edu/images/2/25/MR-v2.pdf';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const rad = (deg) => (deg * Math.PI) / 180;

// ---- Lesson 1: sensors, actuators and gearing ----
const MOTOR_RPM = 6000, MOTOR_TORQUE = 0.02; // the sim's motor: 6000 rpm, 0.02 N·m

function motorScene() {
  return {
    x: [0, 10], y: [1.3, 5.2], aspect: 2.6, axes: null, grid: false,
    shapes: [
      { type: 'rect', from: [0.7, 1.9], to: [0.95, 3.7], tone: 'right' }, // encoder disc, seen edge-on
      { type: 'line', from: [0.95, 2.8], to: [1.2, 2.8], tone: 'ink', width: 2 },
      { type: 'rect', from: [1.2, 2.1], to: [3.6, 3.5], tone: 'accent' },
      { type: 'rect', from: [3.6, 2.3], to: [4.8, 3.3], tone: 'muted' },
      { type: 'line', from: [4.8, 2.8], to: [5.4, 2.8], tone: 'ink', width: 2 },
      { type: 'line', from: [5.4, 2.8], to: [8.9, 4.7], tone: 'ink', width: 6 },
      { type: 'circle', at: [5.4, 2.8], r: 7, tone: 'amber' },
      { type: 'text', at: [0.82, 3.7], text: 'encoder', anchor: 'middle', dy: -8 },
      { type: 'text', at: [2.4, 2.1], text: 'motor', anchor: 'middle', dy: 16 },
      { type: 'text', at: [4.2, 3.3], text: 'gearhead', anchor: 'middle', dy: -8 },
      { type: 'text', at: [5.4, 2.8], text: 'joint', dx: 4, dy: 22 },
      { type: 'text', at: [7.2, 3.8], text: 'link', dx: 6, dy: 14 },
    ],
  };
}

const gearSim = {
  kind: 'scene',
  controls: [{ id: 'G', label: 'gear ratio G', min: 5, max: 200, step: 5, value: 10, unit: ':1' }],
  compute: (c) => ({ speed: MOTOR_RPM / c.G, torque: c.G * MOTOR_TORQUE }),
  draw: (c, v, s) => ({
    x: [0, 10], y: [0, 4.2], aspect: 2.4, axes: null, grid: false,
    shapes: [
      { type: 'text', at: [0, 3.9], text: `motor: ${MOTOR_RPM} rpm, ${MOTOR_TORQUE} N·m  →  gearhead ${c.G}:1` },
      { type: 'text', at: [0, 3.0], text: `joint speed ${num(s.speed, 'rpm')}` },
      { type: 'rect', from: [0, 2.0], to: [Math.max(0.05, (10 * s.speed) / 1200), 2.6], tone: 'accent' },
      { type: 'text', at: [0, 1.4], text: `joint torque ${num(s.torque, 'N·m')}` },
      { type: 'rect', from: [0, 0.4], to: [(10 * s.torque) / 4, 1.0], tone: 'amber' },
    ],
  }),
  readouts: [
    { label: 'joint speed', unit: 'rpm', get: (s) => s.speed },
    { label: 'joint torque', unit: 'N·m', get: (s) => s.torque },
  ],
};

const sensorsActuators = {
  id: 'robo-u1-l1',
  title: 'Sensors and actuators',
  sources: [
    { title: BOOK, where: 'ch. 1 Preview (actuators, transmissions and sensors)', url: URL },
    { title: BOOK, where: '§8.9 Actuation, Gearing, and Friction (Fig. 8.10); §8.9.1 DC Motors and Gearing', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A robot arm is a chain of rigid <b>links</b> joined by <b>joints</b>. <b>Actuators</b>, most often electric motors, drive the joints, and <b>sensors</b> report what the robot did: an <b>encoder</b>, potentiometer or resolver measures a joint\'s position (its angle), a <b>tachometer</b> its speed, a <b>force–torque sensor</b> the forces on it, and <b>cameras</b> find things around the robot. Here is one joint: the motor turns it through a gearhead, and an encoder disc on the motor\'s back shaft counts how far it has turned.',
      figure: { kind: 'scene', draw: motorScene },
    },
    {
      type: 'choice',
      text: 'Which sensor would you use to read a joint\'s angle?',
      options: ['an encoder', 'a tachometer', 'a force–torque sensor', 'a microphone'],
      answer: 0,
      hint: 'You want the joint\'s position, not its speed or the forces on it.',
      why: 'An encoder (or a potentiometer or resolver) measures a joint\'s displacement: its angle. A tachometer measures how fast it turns.',
    },
    {
      type: 'choice',
      text: 'What does a tachometer on a joint measure?',
      options: ['how fast the joint turns', 'the joint\'s angle', 'the force on the joint', 'the motor\'s temperature'],
      answer: 0,
      hint: 'Think of a car\'s rev counter.',
      why: 'A tachometer measures velocity: how fast the joint is turning.',
    },
    {
      type: 'explain',
      text: 'Electric motors spin fast but give little torque, so a joint usually has a <b>gearhead</b> between the motor and the link. With gear ratio <b>G</b>, the output turns G times slower, ω<sub>out</sub> = ω<sub>motor</sub>/G, and with ideal gears (no power lost) its torque is G times larger, τ<sub>out</sub> = G·τ<sub>motor</sub>. Robot joints often use ratios of 100 or more.',
    },
    {
      type: 'sim',
      text: 'This motor spins at 6000 rpm with 0.02 N·m of torque. Choose the gear ratio that turns the joint at <b>60 rpm</b>.',
      sim: gearSim,
      goal: { check: (s) => near(s.speed, 60), done: '6000 rpm ÷ 100 = 60 rpm, and the torque is 100 × 0.02 = 2 N·m: G times slower and G times stronger. With ideal gears the power, speed × torque, is the same on both sides.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ G: pick(rng, [50, 100, 150]), t: pick(rng, [0.01, 0.02, 0.05]) }),
      text: (v) => `A motor gives ${num(v.t, 'N·m')} of torque into a ${v.G}:1 gearhead. With ideal gears, what torque comes out?`,
      answer: (v) => v.G * v.t,
      unit: 'N·m',
      hint: 'Ideal gears: τ<sub>out</sub> = G·τ<sub>motor</sub>.',
      solution: (v) => [`τ<sub>out</sub> = G·τ<sub>motor</sub> = ${v.G} × ${num(v.t, 'N·m')} = <b>${num(v.G * v.t, 'N·m')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ rpm: pick(rng, [40, 50, 120]) }),
      text: (v) => `Same motor: 6000 rpm, 0.02 N·m. Choose the gear ratio that turns the joint at <b>${v.rpm} rpm</b>, then press Check.`,
      sim: gearSim,
      goal: { check: (s, c, v) => near(s.speed, v.rpm) },
      hint: 'ω<sub>out</sub> = ω<sub>motor</sub>/G, so G = ω<sub>motor</sub>/ω<sub>out</sub>.',
      solution: (v) => [`G = ω<sub>motor</sub>/ω<sub>out</sub> = 6000 rpm / ${v.rpm} rpm = <b>${6000 / v.rpm}</b>`, `The joint torque is then ${6000 / v.rpm} × 0.02 = ${num((6000 / v.rpm) * 0.02, 'N·m')}.`],
    },
    {
      type: 'numeric',
      gen: () => ({}),
      text: 'Real gears lose some power to friction, so τ<sub>out</sub> = η·G·τ<sub>motor</sub>, where η ≤ 1 is the gearhead\'s efficiency. A motor gives 0.02 N·m into a 100:1 gearhead with η = 0.8. What torque comes out?',
      answer: () => 0.8 * 100 * 0.02,
      unit: 'N·m',
      hint: 'Work out the ideal torque G·τ first, then take 80% of it.',
      solution: () => ['τ<sub>out</sub> = η·G·τ<sub>motor</sub> = 0.8 × 100 × 0.02 N·m = <b>1.6 N·m</b>', 'The ideal gearhead would give 2 N·m; friction costs the other 0.4 N·m.'],
    },
  ],
};

// ---- Lesson 2: forward kinematics of a two-link arm ----
const fk = (L1, L2, t1, t2) => ({
  ex: L1 * Math.cos(rad(t1)), ey: L1 * Math.sin(rad(t1)),
  x: L1 * Math.cos(rad(t1)) + L2 * Math.cos(rad(t1 + t2)),
  y: L1 * Math.sin(rad(t1)) + L2 * Math.sin(rad(t1 + t2)),
});
const XY = { x: 'x (m)', y: 'y (m)' };
const REACH = { type: 'polyline', points: Array.from({ length: 73 }, (_, k) => [2 * Math.cos(rad(5 * k)), 2 * Math.sin(rad(5 * k))]), tone: 'muted', dash: true };

// L1 = L2 = 1 m. A square plot: with axes on, the plot area is 314 px wide and 314 px tall at this aspect.
function armScene(t1, t2, { target, labels = false } = {}) {
  const p = fk(1, 1, t1, t2);
  const shapes = [REACH];
  if (target) shapes.push({ type: 'circle', at: target, r: 9, hollow: true, tone: 'right' });
  if (labels) {
    shapes.push({ type: 'line', from: [p.ex, p.ey], to: [1.6 * p.ex, 1.6 * p.ey], tone: 'muted', dash: true });
    shapes.push({ type: 'text', at: [0.6 * Math.cos(rad(t1 / 2)), 0.6 * Math.sin(rad(t1 / 2))], text: 'θ₁', dx: 4, dy: 6 });
    shapes.push({ type: 'text', at: [p.ex + 0.45 * Math.cos(rad(t1 + t2 / 2)), p.ey + 0.45 * Math.sin(rad(t1 + t2 / 2))], text: 'θ₂', dx: 2 });
    shapes.push({ type: 'text', at: [p.ex / 2, p.ey / 2], text: 'L₁', dx: -14, dy: -6 });
    shapes.push({ type: 'text', at: [(p.ex + p.x) / 2, (p.ey + p.y) / 2], text: 'L₂', dx: -18, dy: -4 });
  }
  shapes.push(
    { type: 'line', from: [0, 0], to: [p.ex, p.ey], tone: 'ink', width: 5 },
    { type: 'line', from: [p.ex, p.ey], to: [p.x, p.y], tone: 'accent', width: 5 },
    { type: 'circle', at: [0, 0], r: 6, tone: 'ink' },
    { type: 'circle', at: [p.ex, p.ey], r: 5, tone: 'ink' },
    { type: 'circle', at: [p.x, p.y], r: 6, tone: 'amber' },
  );
  return { x: [-2.2, 2.2], y: [-2.2, 2.2], aspect: 360 / 346, axes: XY, shapes };
}

const armControls = [
  { id: 't1', label: 'joint 1 θ₁', min: -180, max: 180, step: 15, value: 30, unit: '°' },
  { id: 't2', label: 'joint 2 θ₂', min: -150, max: 150, step: 15, value: 30, unit: '°' },
];
const armReadouts = [{ label: 'tip x', unit: 'm', get: (s) => s.x }, { label: 'tip y', unit: 'm', get: (s) => s.y }];
const TARGETS = [[60, -60], [120, -90], [-45, 90]];

const forwardKinematics = {
  id: 'robo-u1-l2',
  title: 'A two-link arm',
  sources: [
    { title: BOOK, where: 'ch. 4 Forward Kinematics, opening example (eqs. 4.1–4.3, a planar arm)', url: URL },
    { title: BOOK, where: 'ch. 1 Preview (its outline of ch. 6, Inverse Kinematics)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Forward kinematics</b> finds where the tip of an arm is from its joint angles. For a flat arm with links L<sub>1</sub> and L<sub>2</sub>, joint 1 at the origin, θ<sub>1</sub> measured from the x-axis and θ<sub>2</sub> measured from link 1 (dashed): <br>x = L<sub>1</sub> cos θ<sub>1</sub> + L<sub>2</sub> cos(θ<sub>1</sub> + θ<sub>2</sub>)<br>y = L<sub>1</sub> sin θ<sub>1</sub> + L<sub>2</sub> sin(θ<sub>1</sub> + θ<sub>2</sub>)<br>Each link adds its own step, and link 2 points at θ<sub>1</sub> + θ<sub>2</sub>, because joint 1 turns everything after it. Here θ<sub>1</sub> = 30°, θ<sub>2</sub> = 45°, and the dashed circle is as far as the tip can reach.',
      figure: { kind: 'scene', draw: () => armScene(30, 45, { labels: true }) },
    },
    {
      type: 'sim',
      text: 'Both links are 1 m long. Turn the joints to put the tip at <b>(1, 1)</b>, the green ring.',
      sim: {
        kind: 'scene',
        controls: armControls,
        compute: (c) => fk(1, 1, c.t1, c.t2),
        draw: (c) => armScene(c.t1, c.t2, { target: [1, 1] }),
        readouts: armReadouts,
      },
      goal: { check: (s) => near(s.x, 1, 0.01) && near(s.y, 1, 0.01), done: 'θ₁ = 0°, θ₂ = 90° works, and so does θ₁ = 90°, θ₂ = −90°: two different poses reach the same point. Going backwards from a tip position to joint angles (inverse kinematics) often has more than one answer.' },
    },
    {
      type: 'numeric',
      gen: (rng) => {
        const t1 = pick(rng, [0, 30, 60, 90]);
        return { t1, t2: pick(rng, t1 === 90 ? [30, 60, 90] : [0, 30, 60, 90]) }; // (90°, 0°) would put the tip on x = 0
      },
      text: (v) => `An arm has L<sub>1</sub> = 1 m and L<sub>2</sub> = 0.5 m. With θ<sub>1</sub> = ${minus(v.t1)}° and θ<sub>2</sub> = ${minus(v.t2)}°, what is the tip's x coordinate?`,
      answer: (v) => fk(1, 0.5, v.t1, v.t2).x,
      unit: 'm',
      tol: { relTol: 0.01, absTol: 0.005 },
      hint: 'x = L<sub>1</sub> cos θ<sub>1</sub> + L<sub>2</sub> cos(θ<sub>1</sub> + θ<sub>2</sub>). Link 2 points at θ<sub>1</sub> + θ<sub>2</sub>.',
      solution: (v) => [`θ<sub>1</sub> + θ<sub>2</sub> = ${minus(v.t1 + v.t2)}°`, `x = 1 × cos ${deg(v.t1)} + 0.5 × cos ${deg(v.t1 + v.t2)} = <b>${num(fk(1, 0.5, v.t1, v.t2).x, 'm')}</b>`],
    },
    {
      type: 'choice',
      text: 'An arm has L<sub>1</sub> = 1 m and L<sub>2</sub> = 1 m. What is the farthest the tip can get from joint 1?',
      options: ['2 m, with the arm straight (θ₂ = 0)', '1 m', '√2 m, with the elbow at 90°', 'there is no limit'],
      answer: 0,
      hint: 'When does link 2 carry on in the same direction as link 1?',
      why: 'With θ₂ = 0 the two links line up and the tip is L₁ + L₂ = 2 m away. Any bend brings it closer. The dashed circle in the sim is this limit.',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const [a, b] = pick(rng, TARGETS);
        const p = fk(1, 1, a, b);
        return { a, b, tx: p.x, ty: p.y };
      },
      text: (v) => `Put the tip on the green ring at <b>(${num(v.tx)}, ${num(v.ty)})</b> m, then press Check.`,
      sim: {
        kind: 'scene',
        controls: armControls,
        compute: (c) => fk(1, 1, c.t1, c.t2),
        draw: (c, v) => armScene(c.t1, c.t2, { target: [v.tx, v.ty] }),
        readouts: armReadouts,
      },
      goal: { check: (s, c, v) => near(s.x, v.tx, 0.01) && near(s.y, v.ty, 0.01) },
      hint: 'The tip\'s distance from joint 1 depends only on θ₂ (the bend). Set the bend first, then swing the whole arm with θ₁.',
      solution: (v) => [`One answer: θ<sub>1</sub> = <b>${minus(v.a)}°</b>, θ<sub>2</sub> = <b>${minus(v.b)}°</b>`, `x = cos ${deg(v.a)} + cos ${deg(v.a + v.b)} = ${num(v.tx)}, y = sin ${deg(v.a)} + sin ${deg(v.a + v.b)} = ${num(v.ty)}`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ t1: pick(rng, [20, 45, 60, 110]), t2: pick(rng, [-30, 25, 40, 70]) }),
      text: (v) => `The tip's <b>orientation</b> φ is the direction link 2 points, measured from the x-axis. With θ<sub>1</sub> = ${minus(v.t1)}° and θ<sub>2</sub> = ${minus(v.t2)}°, what is φ?`,
      answer: (v) => v.t1 + v.t2,
      unit: '°',
      hint: 'Joint 1 turns everything after it, so link 2 points at θ₁ plus its own turn θ₂.',
      solution: (v) => [`φ = θ<sub>1</sub> + θ<sub>2</sub> = ${minus(v.t1)}° + ${deg(v.t2)} = <b>${minus(v.t1 + v.t2)}°</b>`],
    },
  ],
};

// ---- Lesson 3: feedback with a proportional controller ----
const DT = 0.1; // servo period, s
const THETA_D = 1; // target angle, rad
// θ after k ticks of θ ← θ + Kp·Δt·(θd − θ), from θ = 0: each tick multiplies the error by (1 − Kp·Δt).
const servo = (Kp, n) => {
  const f = 1 - Kp / 10;
  const theta = Array.from({ length: n + 1 }, (_, k) => THETA_D - THETA_D * f ** k);
  return { theta, now: theta[n], err: THETA_D - theta[n], t: n * DT };
};

const servoSim = {
  kind: 'scene',
  controls: [
    { id: 'Kp', label: 'gain Kₚ', min: 1, max: 25, step: 1, value: 2, unit: '1/s' },
    { type: 'step', id: 'n', label: 'Servo ticks', value: 0, max: 30, button: '▶ Next tick' },
  ],
  compute: (c) => servo(c.Kp, c.n),
  draw: (c, v, s) => ({
    x: [0, 3.1], y: [-1.2, 3.2], axes: { x: 't (s)', y: 'θ (rad)' },
    shapes: [
      { type: 'line', from: [0, THETA_D], to: [3.1, THETA_D], tone: 'right', dash: true },
      { type: 'text', at: [3.1, THETA_D], text: 'θd', anchor: 'end', dy: -5 },
      ...(c.n > 0 ? [{ type: 'polyline', points: s.theta.map((th, k) => [k * DT, th]), tone: 'accent' }] : []),
      ...s.theta.map((th, k) => ({ type: 'circle', at: [k * DT, th], r: k === c.n ? 5 : 3, tone: k === c.n ? 'amber' : 'accent' })),
    ],
  }),
  readouts: [
    { label: 'time', unit: 's', get: (s) => s.t },
    { label: 'θ', unit: 'rad', get: (s) => s.now },
    { label: 'error', unit: 'rad', get: (s) => s.err },
  ],
};

const pControl = {
  id: 'robo-u1-l3',
  title: 'Feedback: P control',
  sources: [
    { title: BOOK, where: '§11.3.1 Motion Control of a Single Joint; §11.3.1.2 Feedback Control', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Feedforward</b> control sends a joint the motion it ought to need and never checks, so small errors pile up. <b>Feedback</b> control keeps measuring the joint (with its encoder) and corrects. The simplest feedback law is the <b>P controller</b> (proportional): command the joint speed θ̇ = K<sub>p</sub>(θ<sub>d</sub> − θ), in proportion to the error θ<sub>e</sub> = θ<sub>d</sub> − θ between the desired and the actual angle. The gain K<sub>p</sub> works like a <b>virtual spring</b> pulling the joint toward θ<sub>d</sub>: far away, it moves fast; close in, it slows down.',
    },
    {
      type: 'sim',
      text: 'A digital controller updates the joint once every servo period Δt = 0.1 s: θ ← θ + K<sub>p</sub>·Δt·(θ<sub>d</sub> − θ). The joint starts at θ = 0 and the target is θ<sub>d</sub> = 1 rad (dashed). Choose K<sub>p</sub>, then press ▶ Next tick until the joint is <b>within 2%</b> of the target.',
      sim: servoSim,
      goal: { check: (s) => Math.abs(s.err) <= 0.02 * THETA_D, done: 'Each tick multiplies the error by (1 − K<sub>p</sub>·Δt), so a bigger gain needs fewer ticks. For the smooth (continuous-time) P controller the error dies away exponentially, never overshoots, and is within 2% after about 4/K<sub>p</sub> seconds.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ Kp: pick(rng, [2, 4, 5]), e: pick(rng, [0.25, 0.5, 1.2]) }),
      text: (v) => `A P controller has K<sub>p</sub> = ${v.Kp} s⁻¹. The joint is ${num(v.e)} rad short of its target. What speed does the controller command?`,
      answer: (v) => v.Kp * v.e,
      unit: 'rad/s',
      hint: 'θ̇ = K<sub>p</sub>·θ<sub>e</sub>.',
      solution: (v) => [`θ̇ = K<sub>p</sub>·θ<sub>e</sub> = ${v.Kp} s⁻¹ × ${num(v.e)} rad = <b>${num(v.Kp * v.e, 'rad/s')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ Kp: pick(rng, [2, 4, 8]) }),
      text: (v) => `A P controller with K<sub>p</sub> = ${v.Kp} s⁻¹ holds a fixed target. How long until the error is within 2%?`,
      answer: (v) => 4 / v.Kp,
      unit: 's',
      hint: 'For setpoint P control, the 2% settling time is 4/K<sub>p</sub>.',
      solution: (v) => [`t<sub>s</sub> = 4/K<sub>p</sub> = 4 / ${v.Kp} = <b>${num(4 / v.Kp, 's')}</b>`],
    },
    {
      type: 'choice',
      text: 'Raising K<sub>p</sub> in a P controller makes the joint reach its target…',
      options: ['faster', 'slower', 'no differently'],
      answer: 0,
      hint: 'Settling time is 4/K<sub>p</sub>.',
      why: 'A larger K<sub>p</sub> commands more speed for the same error, so the response is faster: the settling time 4/K<sub>p</sub> shrinks.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ mode: pick(rng, ['overshoot', 'runaway']) }),
      text: (v) => (v.mode === 'overshoot'
        ? 'Same digital controller. Choose a gain that makes the joint <b>overshoot</b>: go past the target, then tick until it does and press Check.'
        : 'Same digital controller. Choose a gain that makes it <b>unstable</b>: tick until the error is bigger than it was at the start, then press Check.'),
      sim: servoSim,
      goal: {
        check: (s, c, v) => (v.mode === 'overshoot'
          ? s.theta.some((th) => th > THETA_D + 1e-9)
          : Math.abs(s.err) > THETA_D + 1e-9),
      },
      hint: 'Each tick multiplies the error by (1 − K<sub>p</sub>·Δt). When is that factor negative? When is it bigger than 1 in size?',
      solution: (v) => (v.mode === 'overshoot'
        ? ['The error flips sign when 1 − K<sub>p</sub>·0.1 < 0, that is K<sub>p</sub> > 10.', 'Choose K<sub>p</sub> = <b>11 or more</b> and tick once: the joint jumps past θ<sub>d</sub>.']
        : ['The error grows when |1 − K<sub>p</sub>·0.1| > 1, that is K<sub>p</sub> > 20.', 'Choose K<sub>p</sub> = <b>21 or more</b> and tick: each tick swings the joint further past the target.']),
    },
    {
      type: 'choice',
      text: 'Why not just make K<sub>p</sub> enormous?',
      options: [
        'Real joints have speed limits, and a digital controller that changes the joint a lot in one servo tick can go unstable',
        'A larger K<sub>p</sub> always makes the joint slower',
        'K<sub>p</sub> must be less than 1 by definition',
        'The encoder stops counting at high gain',
      ],
      answer: 0,
      hint: 'Think about what you saw at K<sub>p</sub> = 25, and what the motor can actually do.',
      why: 'A huge gain asks for speeds the joint can\'t reach, and a digital controller acts on a measurement that is up to one tick old: with a large gain it can overcorrect, as in the sim.',
    },
  ],
};

export default { id: 'robo-u1', title: 'Moving & sensing', lessons: [sensorsActuators, forwardKinematics, pControl] };
