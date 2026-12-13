// Robotics, Unit 3: the kinematics of a wheeled robot: wheel speed, the differential drive,
// and odometry (dead reckoning from wheel encoders).
import { formatValue as num, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The textbook this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Lynch & Park, Modern Robotics (Cambridge University Press, 2017)';
const URL = 'https://hades.mech.northwestern.edu/images/2/25/MR-v2.pdf';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const NB = ' '; // a no-break space, so "30 mm" never wraps at phone width

// A wheel rolling without slipping moves r metres per radian it turns: v = r·ω, ω = 2π·rpm/60.
export const wheelSpeed = (rpm, r) => (r * 2 * Math.PI * rpm) / 60;

// A differential drive (wheels of radius r, 2d apart; Modern Robotics eq. 13.15): forward
// speed v and turning rate ω (positive = to the left) from the wheel speeds uL, uR in rad/s.
export const diffDrive = (uL, uR, r, d) => ({ v: (r * (uL + uR)) / 2, w: (r * (uR - uL)) / (2 * d) });

// One odometry update (Modern Robotics eqs. 13.34–13.36): the wheels turned dL and dR radians
// since the last reading. The robot is taken to move along an arc (a straight line if it didn't
// turn), first in its own frame, then rotated by its heading phi into the world frame.
export function odometryStep(pose, dL, dR, r, d) {
  const w = (r * (dR - dL)) / (2 * d), vx = (r * (dL + dR)) / 2;
  const straight = Math.abs(w) < 1e-9;
  const bx = straight ? vx : (vx * Math.sin(w)) / w;
  const by = straight ? 0 : (vx * (1 - Math.cos(w))) / w;
  const c = Math.cos(pose.phi), s = Math.sin(pose.phi);
  return { x: pose.x + c * bx - s * by, y: pose.y + s * bx + c * by, phi: pose.phi + w };
}

// The robot in every lesson: 30 mm wheels, 120 mm apart (so d = 60 mm), 360 encoder counts a turn.
const R = 0.03, D = 0.06, COUNTS = 360;
const rad = (counts) => (2 * Math.PI * counts) / COUNTS;
const deg = (a) => (a * 180) / Math.PI;

// A scene whose x and y units are drawn the same size (no padding for axes: 8 px each side).
const fit = (x, y) => ({ x, y, aspect: 360 / (16 + (344 * (y[1] - y[0])) / (x[1] - x[0])), axes: null, grid: false });
const ring = (cx, cy, r, n = 36) => Array.from({ length: n + 1 }, (_, k) => [cx + r * Math.cos((2 * Math.PI * k) / n), cy + r * Math.sin((2 * Math.PI * k) / n)]);

// ---- Lesson 1: wheel speed ----
function wheelScene(rpm, rmm) {
  const r = rmm / 1000, v = wheelSpeed(rpm, r), turned = (2 * Math.PI * rpm) / 60, turns = rpm / 60;
  const big = 3 * r; // wheels drawn 3× their size so a 20 mm wheel is still visible; distances are true
  const spoke = (cx, a) => ({ type: 'line', from: [cx, big], to: [cx + big * Math.sin(a), big + big * Math.cos(a)], tone: a ? 'accent' : 'muted', width: 2 });
  return {
    ...fit([-0.2, 1.45], [-0.24, 0.46]),
    shapes: [
      { type: 'line', from: [-0.2, 0], to: [1.45, 0], tone: 'ink', width: 1.5 },
      { type: 'polyline', points: ring(0, big, big), tone: 'muted', width: 2 },
      spoke(0, 0),
      { type: 'polyline', points: ring(v, big, big), tone: 'accent', width: 2.5 },
      spoke(v, turned || 1e-9),
      { type: 'arrow', from: [0, -0.07], to: [v, -0.07], tone: 'right' },
      { type: 'text', at: [0, -0.07], text: `${num(v, 'm')} in 1${NB}s`, dy: 16 },
      { type: 'text', at: [-0.18, 0.41], text: `${num(turns)} turn${turns === 1 ? '' : 's'} in 1${NB}s · wheels drawn 3× size`, tone: 'muted' },
    ],
  };
}

const wheelSim = {
  kind: 'scene',
  controls: [
    { id: 'rpm', label: 'motor speed', min: 0, max: 200, step: 10, value: 60, unit: 'rpm' },
    { id: 'r', label: 'wheel radius', min: 20, max: 60, step: 5, value: 30, unit: 'mm' },
  ],
  compute: (c) => ({ v: wheelSpeed(c.rpm, c.r / 1000), turn: (2 * Math.PI * c.r) / 1000 }),
  draw: (c) => wheelScene(c.rpm, c.r),
  readouts: [{ label: 'speed v', unit: 'm/s', get: (s) => s.v }, { label: 'distance a turn', unit: 'm', get: (s) => s.turn }],
};

// The slider setting closest to a target speed, for a sim-task's worked answer.
function bestWheel(target) {
  let best = null;
  for (let rpm = 0; rpm <= 200; rpm += 10) {
    for (let r = 20; r <= 60; r += 5) {
      const err = Math.abs(wheelSpeed(rpm, r / 1000) - target);
      if (!best || err < best.err - 1e-12) best = { rpm, r, err };
    }
  }
  return best;
}

const SPEEDS = [90, 120, 200, 240].flatMap((rpm) => [25, 35, 40].map((r) => ({ rpm, r })));
const ROLLS = [450, 720, 1080, 1500].map((c) => ({ c }));
const SPEED_TARGETS = [0.3, 0.6, 0.9].map((v) => ({ v }));

const wheelLesson = {
  id: 'robo-u3-l1',
  title: 'Wheel speed',
  sources: [
    { title: BOOK, where: '§13.3.1.1 The Unicycle (eq. 13.12: a rolling wheel moves forward at r times its turning rate)', url: URL },
    { title: BOOK, where: '§13.4 Odometry (wheel encoders measure how far each wheel has turned)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `A wheel that rolls without slipping carries its axle forward one circumference, 2πr, every turn. So a wheeled robot moves at <b>v = r·ω</b>, where r is the wheel radius and ω the wheel's turning rate in rad/s. Motor speeds are usually given in rpm (turns a minute), and one turn is 2π radians, so <b>ω = 2π·rpm/60</b>. This is the first equation of a mobile robot's kinematics: it links what the motors do to how the robot moves.`,
    },
    {
      type: 'sim',
      text: 'The pale wheel is where the robot starts; the bright one is where it is 1 second later. Change the motor speed and the wheel size, and get the robot moving at <b>between 0.45 and 0.55 m/s</b>.',
      sim: wheelSim,
      goal: { check: (s) => s.v >= 0.45 - 1e-9 && s.v <= 0.55 + 1e-9, done: 'Speed is radius times turning rate, so a small wheel has to spin fast and a big wheel can spin slowly. For example 30 mm at 150 rpm gives 0.03 × 2π × 150/60 ≈ 0.47 m/s.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SPEEDS),
      text: (v) => `A robot's wheels have a radius of <b>${v.r}${NB}mm</b> and turn at <b>${v.rpm}${NB}rpm</b>. How fast does it drive?`,
      answer: (v) => wheelSpeed(v.rpm, v.r / 1000),
      unit: 'm/s',
      hint: 'First turn rpm into rad/s (× 2π / 60), then multiply by the radius in metres.',
      solution: (v) => [`ω = 2π × ${v.rpm} / 60 = ${num((2 * Math.PI * v.rpm) / 60, 'rad/s')}`, `v = r·ω = ${v.r / 1000} m × ${num((2 * Math.PI * v.rpm) / 60)} rad/s = <b>${num(wheelSpeed(v.rpm, v.r / 1000), 'm/s')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ROLLS),
      text: (v) => `A wheel's encoder gives 360 counts a turn, and the wheel's radius is 30${NB}mm. Since the last reading it has counted <b>${minus(v.c)}</b>. How far has the wheel rolled?`,
      answer: (v) => R * rad(v.c),
      unit: 'm',
      hint: 'Counts ÷ 360 is the number of turns; each turn rolls one circumference, 2πr.',
      solution: (v) => [`turns = ${v.c} / 360 = ${num(v.c / COUNTS)}`, `distance = turns × 2πr = ${num(v.c / COUNTS)} × 2π × 0.03 m = <b>${num(R * rad(v.c), 'm')}</b>`],
    },
    {
      type: 'choice',
      text: 'A robot\'s 30 mm wheels are swapped for 60 mm ones. The motors still turn at the same rpm with the same torque. What changes?',
      options: ['It drives twice as fast, but each wheel pushes on the floor with half the force', 'It drives twice as fast and pushes twice as hard', 'Nothing: the speed is set by the motor rpm', 'It drives at half the speed'],
      answer: 0,
      hint: 'v = r·ω. And a torque is a force times a lever arm: the wheel radius is the arm.',
      why: 'v = r·ω doubles with r. But the push at the floor is the motor torque divided by the radius, F = τ/r, so it halves. It is the same trade as a gearhead in unit 2: more speed costs force. A heavy robot or a ramp may need the smaller wheels.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, SPEED_TARGETS),
      text: (v) => `Set the motor speed and wheel size so the robot drives at <b>${v.v} m/s</b> (within 3 %), then press Check.`,
      sim: wheelSim,
      goal: { check: (s, c, v) => Math.abs(s.v - v.v) <= 0.03 * v.v + 1e-9 },
      hint: 'rpm = v × 60 / (2πr). Pick a radius, work out the rpm, and round to the nearest 10.',
      solution: (v) => {
        const b = bestWheel(v.v);
        return [`rpm = v·60/(2πr); with r = ${b.r} mm that is ${num((v.v * 60) / (2 * Math.PI * (b.r / 1000)))} rpm`, `So ${b.r} mm at <b>${b.rpm} rpm</b> gives ${num(wheelSpeed(b.rpm, b.r / 1000), 'm/s')}.`];
      },
    },
  ],
};

// ---- Lesson 2: the differential drive ----
// The path over the next 2 s from the origin, heading up the page, in 40 odometry slices.
function drivePath(uL, uR, T = 2, n = 40) {
  let p = { x: 0, y: 0, phi: Math.PI / 2 };
  const pts = [[0, 0]];
  for (let k = 0; k < n; k++) {
    p = odometryStep(p, (uL * T) / n, (uR * T) / n, R, D);
    pts.push([p.x, p.y]);
  }
  return { pts, end: p };
}

function driveScene(uL, uR) {
  const { pts, end } = drivePath(uL, uR);
  const head = [end.x + 0.08 * Math.cos(end.phi), end.y + 0.08 * Math.sin(end.phi)];
  const k = 0.025; // metres of arrow per rad/s of wheel speed
  return {
    ...fit([-0.5, 0.5], [-0.25, 0.66]),
    shapes: [
      { type: 'rect', from: [-D, -0.05], to: [D, 0.05], tone: 'muted' },
      { type: 'line', from: [-D, -0.03], to: [-D, 0.03], tone: 'ink', width: 5 },
      { type: 'line', from: [D, -0.03], to: [D, 0.03], tone: 'ink', width: 5 },
      { type: 'arrow', from: [-D - 0.02, 0], to: [-D - 0.02, uL * k], tone: 'amber' },
      { type: 'arrow', from: [D + 0.02, 0], to: [D + 0.02, uR * k], tone: 'amber' },
      { type: 'polyline', points: pts, tone: 'accent', width: 2.5 },
      { type: 'arrow', from: [end.x, end.y], to: head, tone: 'right' },
      { type: 'circle', at: [end.x, end.y], r: 4, tone: 'right' },
      { type: 'text', at: [-D - 0.04, -0.1], text: 'left', anchor: 'end', tone: 'amber' },
      { type: 'text', at: [D + 0.04, -0.1], text: 'right', tone: 'amber' },
      { type: 'text', at: [-0.48, 0.6], text: 'path over the next 2 s', tone: 'muted' },
    ],
  };
}

const driveSim = (start = { uL: 4, uR: 6 }) => ({
  kind: 'scene',
  controls: [
    { id: 'uL', label: 'left wheel u_L', min: -10, max: 10, step: 1, value: start.uL, unit: 'rad/s' },
    { id: 'uR', label: 'right wheel u_R', min: -10, max: 10, step: 1, value: start.uR, unit: 'rad/s' },
  ],
  compute: (c) => diffDrive(c.uL, c.uR, R, D),
  draw: (c) => driveScene(c.uL, c.uR),
  readouts: [{ label: 'forward speed v', unit: 'm/s', get: (s) => s.v }, { label: 'turn rate ω', unit: 'rad/s', get: (s) => s.w }],
});

const TURNS = [[3, 7], [8, 2], [-2, 6], [5, 9], [6, -4]].map(([uL, uR]) => ({ uL, uR }));
const RADII = [[4, 6], [2, 8], [3, 9], [5, 7]].map(([uL, uR]) => ({ uL, uR }));
const DRIVE_TARGETS = [[0.15, 0.5], [0.15, -1], [0.06, 1.5], [0.12, -0.5]].map(([v, w]) => ({ v, w }));
const wheelsFor = (t) => ({ uL: t.v / R - (t.w * D) / R, uR: t.v / R + (t.w * D) / R });

const driveLesson = {
  id: 'robo-u3-l2',
  title: 'Differential drive',
  sources: [
    { title: BOOK, where: '§13.3.1.2 The Differential-Drive Robot (eq. 13.15; spinning in place)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `A <b>differential drive</b> has two driven wheels on one axle and a caster or skid to keep it level. Most small robot cars are built this way. With wheels of radius r set 2d apart, turning at u<sub>L</sub> and u<sub>R</sub> rad/s, the middle of the axle moves forward at <b>v = r(u<sub>L</sub> + u<sub>R</sub>)/2</b> and the robot turns at <b>ω = r(u<sub>R</sub> − u<sub>L</sub>)/(2d)</b>, counted positive to the left. The robot can't slide sideways: every motion is some mix of driving forward and turning. This robot has r = 30${NB}mm and 2d = 120${NB}mm.`,
    },
    {
      type: 'sim',
      text: 'The amber arrows are the wheel speeds; the blue line is where the robot goes in the next 2 seconds. Make the robot <b>spin on the spot</b>: no forward speed, but still turning.',
      sim: driveSim(),
      goal: { check: (s) => near(s.v, 0) && Math.abs(s.w) > 1e-9, done: 'Equal and opposite wheel speeds cancel in v = r(u<sub>L</sub> + u<sub>R</sub>)/2 but add in ω. The robot turns about the middle of its axle, which is why a differential drive can turn in a tight corridor.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, TURNS),
      text: (v) => `The same robot (r = 30${NB}mm, wheels 120${NB}mm apart) has u<sub>L</sub> = <b>${minus(v.uL)} rad/s</b> and u<sub>R</sub> = <b>${minus(v.uR)} rad/s</b>. What is its turning rate ω? (Left turns are positive.)`,
      answer: (v) => diffDrive(v.uL, v.uR, R, D).w,
      unit: 'rad/s',
      hint: 'ω = r(u<sub>R</sub> − u<sub>L</sub>)/(2d), with 2d = 0.12 m.',
      solution: (v) => [`ω = 0.03 × (${minus(v.uR)} − ${paren(v.uL)}) / 0.12 = <b>${num(diffDrive(v.uL, v.uR, R, D).w, 'rad/s')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RADII),
      text: (v) => `With u<sub>L</sub> = <b>${minus(v.uL)} rad/s</b> and u<sub>R</sub> = <b>${minus(v.uR)} rad/s</b>, the robot drives round a circle. How far is the circle's centre from the middle of the axle? (Turning radius = v/ω.)`,
      answer: (v) => { const m = diffDrive(v.uL, v.uR, R, D); return m.v / m.w; },
      unit: 'm',
      hint: 'Work out v and ω first, then divide.',
      solution: (v) => { const m = diffDrive(v.uL, v.uR, R, D); return [`v = 0.03 × (${minus(v.uL)} + ${paren(v.uR)}) / 2 = ${num(m.v, 'm/s')}`, `ω = 0.03 × (${minus(v.uR)} − ${paren(v.uL)}) / 0.12 = ${num(m.w, 'rad/s')}`, `radius = v/ω = <b>${num(m.v / m.w, 'm')}</b>`]; },
    },
    {
      type: 'choice',
      text: 'Both motors are told to turn at 6 rad/s, but the right one was wired backwards, so it turns at −6 rad/s. What does the robot do?',
      options: ['Spins clockwise on the spot', 'Drives straight at 0.18 m/s', 'Drives straight backwards', 'Drives round a wide circle to the left'],
      answer: 0,
      hint: 'Put u<sub>L</sub> = 6 and u<sub>R</sub> = −6 into both formulas.',
      why: 'v = 0.03 × (6 − 6)/2 = 0 and ω = 0.03 × (−6 − 6)/0.12 = −3 rad/s: no forward motion, turning to the right (clockwise). A robot that spins when told to go straight usually has one motor\'s wires swapped.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, DRIVE_TARGETS),
      text: (v) => `Set the wheels so the robot drives at <b>v = ${v.v} m/s</b> while turning at <b>ω = ${minus(v.w)} rad/s</b>, then press Check.`,
      sim: driveSim({ uL: 0, uR: 0 }),
      goal: { check: (s, c, v) => near(s.v, v.v) && near(s.w, v.w) },
      hint: 'u<sub>L</sub> + u<sub>R</sub> = 2v/r and u<sub>R</sub> − u<sub>L</sub> = 2dω/r. Solve the pair.',
      solution: (v) => { const u = wheelsFor(v); return [`u<sub>L</sub> + u<sub>R</sub> = 2 × ${v.v} / 0.03 = ${num(u.uL + u.uR)}`, `u<sub>R</sub> − u<sub>L</sub> = 0.12 × ${paren(v.w)} / 0.03 = ${num(u.uR - u.uL)}`, `So <b>u<sub>L</sub> = ${num(u.uL)}</b> and <b>u<sub>R</sub> = ${num(u.uR)}</b> rad/s.`]; },
    },
  ],
};

// ---- Lesson 3: odometry ----
// (a) One update from two encoder readings, the robot starting at the origin facing right.
function stepScene(cL, cR) {
  const n = 24, pts = [[0, 0]];
  let p = { x: 0, y: 0, phi: 0 };
  for (let k = 0; k < n; k++) { p = odometryStep(p, rad(cL) / n, rad(cR) / n, R, D); pts.push([p.x, p.y]); }
  const tip = (q, len, tone) => ({ type: 'arrow', from: [q.x, q.y], to: [q.x + len * Math.cos(q.phi), q.y + len * Math.sin(q.phi)], tone });
  return {
    ...fit([-0.26, 0.3], [-0.22, 0.22]),
    shapes: [
      { type: 'line', from: [-0.26, 0], to: [0.3, 0], tone: 'muted', width: 1, dash: true },
      { type: 'polyline', points: pts, tone: 'accent', width: 2.5 },
      tip({ x: 0, y: 0, phi: 0 }, 0.07, 'muted'),
      tip(p, 0.07, 'right'),
      { type: 'circle', at: [p.x, p.y], r: 4, tone: 'right' },
      { type: 'text', at: [-0.25, 0.19], text: 'start facing right; end in green', tone: 'muted' },
    ],
  };
}

const stepSim = (start = { cL: 90, cR: 180 }) => ({
  kind: 'scene',
  controls: [
    { id: 'cL', label: 'left encoder', min: -360, max: 360, step: 30, value: start.cL, unit: 'counts' },
    { id: 'cR', label: 'right encoder', min: -360, max: 360, step: 30, value: start.cR, unit: 'counts' },
  ],
  compute: (c) => {
    const p = odometryStep({ x: 0, y: 0, phi: 0 }, rad(c.cL), rad(c.cR), R, D);
    return { x: p.x, y: p.y, turn: deg(p.phi) };
  },
  draw: (c) => stepScene(c.cL, c.cR),
  readouts: [{ label: 'x', unit: 'm', get: (s) => s.x }, { label: 'y', unit: 'm', get: (s) => s.y }, { label: 'heading change', unit: '°', get: (s) => s.turn }],
});

// (b) A square drive (four 0.3 m sides, four 90° left turns on the spot) planned from the
// encoders, against the path the robot really takes when its left wheel slips: the left
// encoder still counts every turn of the motor, but the wheel only rolls (1 − slip) of it.
const SIDE = 0.3 / R, QUARTER = (Math.PI / 2) * (D / R); // wheel radians for a side and for a 90° spin
const SQUARE = Array.from({ length: 4 }, () => [[SIDE, SIDE], [-QUARTER, QUARTER]]).flat();
function squarePaths(slip) {
  const run = (f) => {
    let p = { x: 0, y: 0, phi: 0 };
    const pts = [[0, 0]];
    for (const [dL, dR] of SQUARE) {
      for (let k = 0; k < 10; k++) { p = odometryStep(p, (f * dL) / 10, dR / 10, R, D); pts.push([p.x, p.y]); }
    }
    return { pts, end: p };
  };
  const est = run(1), real = run(1 - slip / 100);
  return { est, real, err: Math.hypot(real.end.x - est.end.x, real.end.y - est.end.y) };
}

const driftSim = {
  kind: 'scene',
  controls: [{ id: 'slip', label: 'left wheel slip', min: 0, max: 20, step: 1, value: 0, unit: '%' }],
  compute: (c) => ({ err: squarePaths(c.slip).err }),
  draw: (c) => {
    const { est, real } = squarePaths(c.slip);
    return {
      ...fit([-0.25, 0.5], [-0.12, 0.42]),
      shapes: [
        { type: 'polyline', points: est.pts, tone: 'muted', width: 2, dash: true },
        { type: 'polyline', points: real.pts, tone: 'accent', width: 2.5 },
        { type: 'circle', at: [0, 0], r: 4, tone: 'muted' },
        { type: 'circle', at: [real.end.x, real.end.y], r: 4, tone: 'wrong' },
        { type: 'text', at: [-0.24, 0.39], text: 'dashed: what odometry thinks', tone: 'muted' },
        { type: 'text', at: [-0.24, -0.1], text: 'blue: where the robot really goes', tone: 'accent' },
      ],
    };
  },
  readouts: [{ label: 'end error', unit: 'm', get: (s) => s.err }],
};

const ARCS = [[200, 400], [300, 150], [120, 480], [450, 270]].map(([cL, cR]) => ({ cL, cR }));
const SPINS = [[100, 300], [-90, 270], [400, 160], [30, 250]].map(([cL, cR]) => ({ cL, cR }));
const POSES = [
  { text: 'turn 45° to the left on the spot', cL: -90, cR: 90 },
  { text: 'turn 90° to the right on the spot', cL: 180, cR: -180 },
  { text: 'drive half a wheel turn straight ahead', cL: 180, cR: 180 },
  { text: 'turn 30° to the left with the left wheel held still', cL: 0, cR: 120 },
];
const poseOf = (t) => odometryStep({ x: 0, y: 0, phi: 0 }, rad(t.cL), rad(t.cR), R, D);

const odometryLesson = {
  id: 'robo-u3-l3',
  title: 'Odometry',
  sources: [
    { title: BOOK, where: '§13.4 Odometry (eqs. 13.34–13.36; why errors build up and how other sensors correct them)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `<b>Odometry</b> is how a robot keeps track of where it is from its own wheels. Every few milliseconds it reads both wheel encoders and turns the change in counts into wheel angles, Δθ = 2π·counts/360. From those, the middle of the axle moved <b>r(Δθ<sub>L</sub> + Δθ<sub>R</sub>)/2</b> and the heading changed by <b>Δφ = r(Δθ<sub>R</sub> − Δθ<sub>L</sub>)/(2d)</b>. Assuming the wheels turned steadily between readings, the robot moved along an arc; adding up all the small arcs gives its pose (x, y and heading). Every wheeled robot has encoders, so odometry is cheap.`,
    },
    {
      type: 'sim',
      text: 'Each slider is how many counts that wheel\'s encoder reported since the last reading (360 = one turn). The robot starts at the origin facing right. Make it <b>turn 90° to the left on the spot</b>.',
      sim: stepSim(),
      goal: { check: (s) => near(s.turn, 90) && near(s.x, 0) && near(s.y, 0), done: 'Half a turn backwards on the left and half a turn forwards on the right: Δφ = 0.03 × (π − (−π)) / 0.12 = π/2, which is 90°, and the forward distance r(Δθ<sub>L</sub> + Δθ<sub>R</sub>)/2 is 0.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ARCS),
      text: (v) => `Since the last reading the left encoder counted <b>${minus(v.cL)}</b> and the right <b>${minus(v.cR)}</b> (360 a turn, r = 30${NB}mm). How far did the middle of the axle travel along its arc?`,
      answer: (v) => (R * (rad(v.cL) + rad(v.cR))) / 2,
      unit: 'm',
      hint: 'Turn each count into radians (× 2π/360), then use r(Δθ<sub>L</sub> + Δθ<sub>R</sub>)/2.',
      solution: (v) => [`Δθ<sub>L</sub> = ${num(rad(v.cL))} rad, Δθ<sub>R</sub> = ${num(rad(v.cR))} rad`, `distance = 0.03 × (${num(rad(v.cL))} + ${paren(num(rad(v.cR)))}) / 2 = <b>${num((R * (rad(v.cL) + rad(v.cR))) / 2, 'm')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SPINS),
      text: (v) => `The left encoder counted <b>${minus(v.cL)}</b> and the right <b>${minus(v.cR)}</b>. By how many degrees did the robot's heading change? (Left is positive.)`,
      answer: (v) => deg((R * (rad(v.cR) - rad(v.cL))) / (2 * D)),
      unit: '°',
      hint: 'Δφ = r(Δθ<sub>R</sub> − Δθ<sub>L</sub>)/(2d) in radians; × 180/π for degrees. Here r/(2d) = 0.25.',
      solution: (v) => [`Δθ<sub>R</sub> − Δθ<sub>L</sub> = 2π × (${minus(v.cR)} − ${paren(v.cL)}) / 360 = ${num(rad(v.cR - v.cL))} rad`, `Δφ = 0.25 × ${paren(num(rad(v.cR - v.cL)))} = ${num(0.25 * rad(v.cR - v.cL))} rad = <b>${num(deg(0.25 * rad(v.cR - v.cL)), '°')}</b>`],
    },
    {
      type: 'sim',
      text: 'The robot drives a 0.3 m square, planned and tracked from its encoders. But its left wheel slips: the encoder counts every motor turn, while the wheel rolls a little less. Raise the slip until the robot really ends up <b>at least 10 cm</b> from where odometry says it is.',
      sim: driftSim,
      goal: { check: (s) => s.err >= 0.1 - 1e-9, done: 'A few percent of slip on one wheel bends every side and spoils every turn, and the errors add up: odometry has no way to notice. That is why its estimate gets worse the longer the robot drives.' },
    },
    {
      type: 'choice',
      text: 'Why do most mobile robots not rely on odometry alone?',
      options: ['Its errors keep adding up, so it needs correcting from sensors like GPS, landmarks or range finders', 'Encoders are too expensive to fit to every wheel', 'It only works when the robot drives in a straight line', 'It gives the robot\'s speed but never its position'],
      answer: 0,
      hint: 'Think about what happens to a small error at every step of a long drive.',
      why: 'Wheel slip and the steady-speed assumption add a little error at every update, and nothing in odometry removes it. Sensors that see the world, such as GPS, landmarks, or laser and ultrasonic ranging, have their own errors, but those don\'t build up. So robots use odometry for the short term and correct it with those sensors, often in a Kalman or particle filter.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, POSES),
      text: (v) => `Set the two encoder readings that would make the robot <b>${v.text}</b>, then press Check.`,
      sim: stepSim({ cL: 0, cR: 0 }),
      goal: { check: (s, c, v) => { const p = poseOf(v); return near(s.x, p.x) && near(s.y, p.y) && near(s.turn, deg(p.phi)); } },
      hint: 'Heading change in degrees is (counts<sub>R</sub> − counts<sub>L</sub>)/4 for this robot; forward distance needs counts<sub>L</sub> + counts<sub>R</sub>.',
      solution: (v) => [`Left encoder <b>${minus(v.cL)}</b>, right encoder <b>${minus(v.cR)}</b>.`, `Heading change = (${minus(v.cR)} − ${paren(v.cL)})/4 = ${num((v.cR - v.cL) / 4, '°')}.`],
    },
  ],
};

export default { id: 'robo-u3', title: 'Kinematics', lessons: [wheelLesson, driveLesson, odometryLesson] };
