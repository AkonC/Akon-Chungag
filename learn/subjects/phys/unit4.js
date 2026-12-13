// Physics, Unit 4: magnetism: the force on a moving charge (F = qv × B), the field that
// circles a long straight current, and the force on a current-carrying wire (two parallel
// wires attract or repel).
import { formatValue as num, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The free textbooks this unit is checked against (cited, never copied). Lesson text is our own wording.
const ELL1 = 'Ellingson, Electromagnetics, Vol. 1';
const ELL2 = 'Ellingson, Electromagnetics, Vol. 2';
const LT = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electro-Optics/';
const ELL1_25 = `${LT}Book%3A_Electromagnetics_I_(Ellingson)/02%3A_Electric_and_Magnetic_Fields/2.05%3A_Magnetic_Flux_Density`;
const ELL1_74 = `${LT}Book%3A_Electromagnetics_I_(Ellingson)/07%3A_Magnetostatics/7.04%3A_Amperes_Circuital_Law_(Magnetostatics)_-_Integral_Form`;
const ELL1_75 = `${LT}Book%3A_Electromagnetics_I_(Ellingson)/07%3A_Magnetostatics/7.05%3A_Magnetic_Field_of_an_Infinitely-Long_Straight_Current-Bearing_Wire`;
const ELL2_21 = `${LT}Book%3A_Electromagnetics_II_(Ellingson)/02%3A_Magnetostatics_Redux/2.01%3A_Lorentz_Force`;
const ELL2_22 = `${LT}Book%3A_Electromagnetics_II_(Ellingson)/02%3A_Magnetostatics_Redux/2.02%3A_Magnetic_Force_on_a_Current-Carrying_Wire`;

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const NB = ' '; // a no-break space, so "2 µC" never wraps at phone width
const tidy = (x) => Math.round(x * 1e9) / 1e9 || 0; // drops rounding dust such as 6e-17
const rad = (deg) => (deg * Math.PI) / 180;

// The permeability of free space, in H/m.
export const MU0 = 4 * Math.PI * 1e-7;
// F = q v × B with B = Bz out of the page (SI): v × ẑ = (vy, −vx).
export const magForce = (q, [vx, vy], Bz) => [q * Bz * vy, -q * Bz * vx];
// B at distance rho (m) from a long straight wire carrying I (A), in T.
export const wireB = (I, rho) => (MU0 * I) / (2 * Math.PI * rho);
// The force per metre between two long parallel wires d metres apart, in N/m: positive pulls them together.
export const wirePull = (I1, I2, d) => (MU0 * I1 * I2) / (2 * Math.PI * d);
// The force on a straight piece of wire L metres long at deg degrees to a uniform B, in N.
export const segmentForce = (I, L, B, deg) => I * L * B * Math.sin(rad(deg));

// ---- B drawn across a top view: dots where it points out of the page, crosses where it points in ----
function bMarks(B, xs, ys, skip = () => false) {
  const out = [];
  if (B === 0) return out;
  for (const x of xs) {
    for (const y of ys) {
      if (skip(x, y)) continue;
      out.push({ type: 'circle', at: [x, y], r: 6, hollow: true, tone: 'muted' });
      if (B > 0) out.push({ type: 'circle', at: [x, y], r: 1.8, tone: 'muted' });
      else {
        const h = 0.1;
        out.push({ type: 'line', from: [x - h, y - h], to: [x + h, y + h], tone: 'muted' });
        out.push({ type: 'line', from: [x - h, y + h], to: [x + h, y - h], tone: 'muted' });
      }
    }
  }
  return out;
}
const axisName = ([x, y]) => (near(y, 0) ? (x > 0 ? '+x' : '−x') : near(x, 0) ? (y > 0 ? '+y' : '−y') : null);

// ---- Lesson 1: the force on a moving charge ----
const Q = 2e-6; // +2 µC
// Force components in mN for a speed (m/s), field (T) and direction (degrees).
function chargeForce(v, B, dir) {
  const [Fx, Fy] = magForce(Q, [v * Math.cos(rad(dir)), v * Math.sin(rad(dir))], B);
  const fx = tidy(Fx * 1e3), fy = tidy(Fy * 1e3);
  return { fx, fy, F: tidy(Math.hypot(fx, fy)) };
}
const GRID = [-3, -2, -1, 0, 1, 2, 3];

function chargeScene(v, B, dir) {
  const { fx, fy, F } = chargeForce(v, B, dir);
  const ux = Math.cos(rad(dir)), uy = Math.sin(rad(dir));
  const shapes = [
    ...bMarks(B, GRID, GRID, (x, y) => x === 0 && y === 0),
    { type: 'text', at: [0, 3.6], text: B > 0 ? 'B out of the page (dots)' : B < 0 ? 'B into the page (crosses)' : 'B = 0', anchor: 'middle', tone: 'muted' },
    { type: 'circle', at: [0, 0], r: 10, tone: 'wrong' },
    { type: 'text', at: [0, -0.12], text: '+', anchor: 'middle', tone: 'ink' },
  ];
  if (v > 0) {
    const L = 0.5 + (1.9 * v) / 1000;
    shapes.push({ type: 'arrow', from: [0.3 * ux, 0.3 * uy], to: [L * ux, L * uy], tone: 'accent', width: 3 });
  }
  if (F > 0) {
    const L = 0.5 + (1.9 * F) / 1, fxu = fx / F, fyu = fy / F; // 1 mN is the largest force here
    shapes.push({ type: 'arrow', from: [0.3 * fxu, 0.3 * fyu], to: [L * fxu, L * fyu], tone: 'amber', width: 3 });
    // a legend below the marks: letters at the arrow tips would land on the B marks
    shapes.push({ type: 'text', at: [0, -3.75], text: 'blue: velocity v · orange: force F', anchor: 'middle', tone: 'muted' });
  } else {
    shapes.push({ type: 'text', at: [0, -3.75], text: v === 0 ? 'no force: the charge is not moving' : 'no force: B = 0', anchor: 'middle', tone: 'ink' });
  }
  return { x: [-3.5, 3.5], y: [-4.1, 3.9], aspect: 0.875, axes: null, grid: false, shapes };
}

const chargeSim = {
  kind: 'scene',
  controls: [
    { id: 'v', label: 'speed v', min: 0, max: 1000, step: 50, value: 200, unit: 'm/s' },
    { id: 'B', label: 'B (+ out of the page)', min: -0.5, max: 0.5, step: 0.05, value: 0.2, unit: 'T' },
    { id: 'dir', label: 'direction of v', min: 0, max: 315, step: 45, value: 0, unit: '°' },
  ],
  compute: (c) => chargeForce(c.v, c.B, c.dir),
  draw: (c) => chargeScene(c.v, c.B, c.dir),
  readouts: [
    { label: '|F|', unit: 'mN', get: (s) => s.F },
    { label: 'F_x', unit: 'mN', get: (s) => s.fx },
    { label: 'F_y', unit: 'mN', get: (s) => s.fy },
  ],
};
// Each target with one setting that makes it (the solution's example).
export const CHARGE_TASKS = [
  { to: [1, 0], F: 0.6, set: { v: 600, B: 0.5, dir: 90 } },
  { to: [-1, 0], F: 0.2, set: { v: 200, B: 0.5, dir: 270 } },
  { to: [0, 1], F: 0.45, set: { v: 450, B: 0.5, dir: 180 } },
  { to: [0, -1], F: 1, set: { v: 1000, B: 0.5, dir: 0 } },
];

const LORENTZ = [1.5, 3].flatMap((q) => [400, 2500].flatMap((v) => [0.2, 0.8].flatMap((B) => [30, 90, 150].map((deg) => ({ q, v, B, deg })))));
const SELECTOR = [6, 15, 40].flatMap((E) => [0.02, 0.05, 0.12].map((B) => ({ E, B })));

const movingCharge = {
  id: 'phys-u4-l1',
  title: 'Force on a moving charge',
  sources: [
    { title: ELL1, where: '§2.5 Magnetic Flux Density (no force until the charge moves; F = qv × B, at right angles to v and B)', url: ELL1_25 },
    { title: ELL2, where: '§2.1 Lorentz Force (F = q(E + v × B))', url: ELL2_21 },
  ],
  steps: [
    {
      type: 'explain',
      text: `A magnetic field <b>B</b> (measured in tesla, T) pushes only on charge that <b>moves</b>: a charge at rest feels nothing from it. The push is <b>F = q v × B</b>. Being a cross product, it is at right angles to both v and B, and its size is <b>|q| v B sin θ</b>, with θ the angle between v and B. Here B points straight out of the page (dots) or into it (crosses), so it is at right angles to any v in the page, sin θ = 1, and the force stays in the page, sideways to the motion. The charge is +2${NB}µC.`,
      figure: { kind: 'scene', draw: () => chargeScene(600, 0.3, 45) },
    },
    {
      type: 'sim',
      text: 'Set the speed, the field and the direction of motion so the force points <b>straight up (+y)</b> with size <b>0.3 mN</b>.',
      sim: chargeSim,
      goal: {
        check: (s) => near(s.fx, 0) && near(s.fy, 0.3),
        done: 'For example v = 300 m/s towards −x with B = 0.5 T out of the page: F = 2 µC × 300 m/s × 0.5 T = 0.3 mN, and −x × (out of the page) points up. Turn B into the page, or move towards +x instead, and the force flips to −y.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, LORENTZ),
      text: (v) => `A ${v.q}${NB}µC charge moves at ${v.v}${NB}m/s at ${v.deg}° to a ${v.B}${NB}T magnetic field. How big is the magnetic force on it?`,
      answer: (v) => v.q * v.v * v.B * Math.sin(rad(v.deg)) * 1e-3,
      unit: 'mN',
      hint: '|F| = |q| v B sin θ. Work in coulombs, m/s and tesla, then turn newtons into mN.',
      solution: (v) => [`|F| = ${v.q} × 10⁻⁶ C × ${v.v} m/s × ${v.B} T × sin ${v.deg}°`, `= <b>${num(v.q * v.v * v.B * Math.sin(rad(v.deg)) * 1e-3, 'mN')}</b>`],
    },
    {
      type: 'choice',
      text: 'An electron moves along the same path as the +2 µC charge, through the same field. Which way is the force on it?',
      options: ['The opposite way', 'The same way', 'Along its motion', 'There is none: electrons don\'t feel B'],
      answer: 0,
      hint: 'F = q v × B. What changes when q is negative?',
      why: 'v × B is the same, but q is negative, so F = q v × B points the other way. (Its size changes too, since an electron\'s charge is much smaller than 2 µC.)',
    },
    {
      type: 'choice',
      text: 'When does a charge in a magnetic field feel no magnetic force at all?',
      options: ['When it is at rest, or moves straight along B', 'Only when it moves at right angles to B', 'When it moves fast', 'Never: B always pushes'],
      answer: 0,
      hint: 'Look at |q| v B sin θ. Which factor can be 0?',
      why: 'At rest, v = 0. Moving along B (or straight against it), θ = 0° or 180°, so sin θ = 0. Either way v × B = 0.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SELECTOR),
      text: (v) => `In a velocity selector an electric field of ${v.E}${NB}kV/m pushes one way and a ${v.B}${NB}T magnetic field pushes the other. At what speed do the two forces cancel, so the charge flies straight through?`,
      answer: (v) => v.E / v.B,
      unit: 'km/s',
      hint: 'The electric force is qE and the magnetic one qvB. Set them equal: q cancels.',
      solution: (v) => [`qE = qvB, so v = E/B`, `v = ${v.E * 1000} V/m ÷ ${v.B} T = <b>${num(v.E / v.B, 'km/s')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, CHARGE_TASKS),
      text: (v) => `Make the force point towards <b>${axisName(v.to)}</b> with size <b>${num(v.F, 'mN')}</b>, then press Check.`,
      sim: chargeSim,
      goal: { check: (s, c, v) => near(s.fx, v.to[0] * v.F) && near(s.fy, v.to[1] * v.F) },
      hint: 'The size fixes v × B: 2 µC × v × B = the force. Then choose the direction of v (and the sign of B) so v × B points the right way.',
      solution: (v) => [`2 µC × v × B = ${num(v.F, 'mN')}, so v × |B| = ${num((v.F * 1e-3) / Q, 'm/s')}·T`, `for example <b>v = ${v.set.v} m/s in direction ${v.set.dir}°, B = ${v.set.B} T out of the page</b>`],
    },
  ],
};

// ---- Lesson 2: the field of a long straight wire ----
// B in µT, signed: + counter-clockwise (current out of the page), at rho cm from I amperes.
const fieldMicro = (I, rhoCm) => tidy(wireB(I, rhoCm / 100) * 1e6);
const RINGS = [2, 4, 6, 8, 10];

function wireScene(I, rho) {
  const B = fieldMicro(I, rho), shapes = [];
  if (I !== 0) {
    const ccw = I > 0 ? 1 : -1;
    for (const R of RINGS) {
      const pts = Array.from({ length: 49 }, (_, k) => [R * Math.cos((k * Math.PI) / 24), R * Math.sin((k * Math.PI) / 24)]);
      shapes.push({ type: 'polyline', points: pts, tone: 'muted', width: 1 });
      // a small arrowhead at the top and bottom of each ring, along the field
      shapes.push({ type: 'arrow', from: [0.4 * ccw, R], to: [-0.4 * ccw, R], tone: 'muted', width: 1.5 });
      shapes.push({ type: 'arrow', from: [-0.4 * ccw, -R], to: [0.4 * ccw, -R], tone: 'muted', width: 1.5 });
    }
  }
  shapes.push({ type: 'circle', at: [0, 0], r: 9, hollow: true, tone: 'ink' });
  if (I > 0) shapes.push({ type: 'circle', at: [0, 0], r: 2.5, tone: 'ink' });
  if (I < 0) {
    shapes.push({ type: 'line', from: [-0.45, -0.45], to: [0.45, 0.45], tone: 'ink', width: 2 });
    shapes.push({ type: 'line', from: [-0.45, 0.45], to: [0.45, -0.45], tone: 'ink', width: 2 });
  }
  shapes.push({ type: 'text', at: [0, 11.6], text: I > 0 ? 'current out of the page' : I < 0 ? 'current into the page' : 'no current, no field', anchor: 'middle', tone: 'muted' });
  shapes.push({ type: 'line', from: [0, 0], to: [rho, 0], tone: 'muted', width: 1, dash: true });
  shapes.push({ type: 'circle', at: [rho, 0], r: 5, tone: 'amber' });
  if (B !== 0) {
    const L = Math.sign(B) * (1 + (4 * Math.abs(B)) / 400); // 400 µT is the strongest field here
    shapes.push({ type: 'arrow', from: [rho, 0], to: [rho, L], tone: 'amber', width: 3 });
  }
  shapes.push({ type: 'text', at: [rho / 2, -1.4], text: 'ρ', anchor: 'middle', tone: 'muted' });
  return { x: [-12, 12], y: [-12, 13], aspect: 0.96, axes: null, grid: false, shapes };
}

const wireSim = {
  kind: 'scene',
  controls: [
    { id: 'I', label: 'current I (+ out of the page)', min: -20, max: 20, step: 2, value: 4, unit: 'A' },
    { id: 'rho', label: 'distance ρ', min: 1, max: 10, step: 0.5, value: 5, unit: 'cm' },
  ],
  compute: (c) => ({ B: fieldMicro(c.I, c.rho) }),
  draw: (c) => wireScene(c.I, c.rho),
  readouts: [{ label: 'B (+ counter-clockwise)', unit: 'µT', get: (s) => s.B }],
};
export const WIRE_TASKS = [
  { B: -40, set: { I: -4, rho: 2 } },
  { B: 160, set: { I: 8, rho: 1 } },
  { B: 60, set: { I: 6, rho: 2 } },
  { B: -24, set: { I: -6, rho: 5 } },
];
const sense = (B) => (B > 0 ? 'counter-clockwise' : 'clockwise');

const FIELD_AT = [3, 25, 120].flatMap((I) => [2, 5, 30].map((rho) => ({ I, rho })));
const FALLS_TO = [10, 40].flatMap((I) => [20, 50, 80].map((B) => ({ I, B })));

const wireField = {
  id: 'phys-u4-l2',
  title: 'Field of a wire',
  sources: [
    { title: ELL1, where: '§7.4 Ampere\'s Circuital Law, integral form (∮H·dl = I enclosed)', url: ELL1_74 },
    { title: ELL1, where: '§7.5 Magnetic Field of an Infinitely-Long Straight Current-Bearing Wire (H = I/(2πρ) around the wire; right-hand rule)', url: ELL1_75 },
  ],
  steps: [
    {
      type: 'explain',
      text: `A current makes a magnetic field. Round a long straight wire the field runs in <b>circles</b> centred on the wire. Point your right thumb along the current and your fingers curl the way the field goes. Its size at distance ρ is <b>B = µ₀I / (2πρ)</b>, with µ₀ = 4π × 10⁻⁷${NB}H/m: double the distance and the field halves. (It follows from Ampère's law: going once round a circle, the field times 2πρ equals the current inside.) The wire here is long and straight; we look down its length.`,
      figure: { kind: 'scene', draw: () => wireScene(12, 6) },
    },
    {
      type: 'sim',
      text: 'Set the current and the distance so the field at the probe is <b>100 µT counter-clockwise</b>.',
      sim: wireSim,
      goal: {
        check: (s) => near(s.B, 100),
        done: 'For example 10 A out of the page at 2 cm: 2 × 10⁻⁷ × 10 ÷ 0.02 = 100 µT. 20 A at 4 cm gives the same: doubling the current and the distance together leaves B alone. Reverse the current and the field goes clockwise.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, FIELD_AT),
      text: (v) => `A long straight wire carries ${v.I}${NB}A. How strong is its magnetic field ${v.rho}${NB}cm from it?`,
      answer: (v) => (20 * v.I) / v.rho,
      unit: 'µT',
      hint: 'B = µ₀I/(2πρ), and µ₀/(2π) = 2 × 10⁻⁷ T·m/A. Put ρ in metres.',
      solution: (v) => [`B = 2 × 10⁻⁷ × ${v.I} ÷ ${num(v.rho / 100)} m`, `= <b>${num((20 * v.I) / v.rho, 'µT')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, FALLS_TO),
      text: (v) => `A long wire carries ${v.I}${NB}A. How far from it has its field fallen to ${v.B}${NB}µT?`,
      answer: (v) => (20 * v.I) / v.B,
      unit: 'cm',
      hint: 'Solve B = µ₀I/(2πρ) for ρ: ρ = µ₀I/(2πB).',
      solution: (v) => [`ρ = 2 × 10⁻⁷ × ${v.I} ÷ (${v.B} × 10⁻⁶) m = ${num((0.2 * v.I) / v.B)} m`, `= <b>${num((20 * v.I) / v.B, 'cm')}</b>`],
    },
    {
      type: 'choice',
      text: 'A wire lies flat on your desk carrying current north. Which way does its magnetic field point at a spot on the desk just east of the wire (you look down from above)?',
      options: ['Down, into the desk', 'Up, out of the desk', 'North, along the current', 'East, away from the wire'],
      answer: 0,
      hint: 'Thumb north; which way do your fingers go as they pass the east side?',
      why: 'With your thumb pointing north, your fingers come up out of the desk on the west side, curl over the wire and go down into the desk on the east side.',
    },
    {
      type: 'choice',
      text: 'You move from 3 cm to 6 cm away from a long straight wire. What happens to its magnetic field?',
      options: ['It halves', 'It falls to a quarter', 'It stays the same', 'It doubles'],
      answer: 0,
      hint: 'B is proportional to 1/ρ.',
      why: 'B = µ₀I/(2πρ): twice the distance, half the field. (A point charge\'s E falls faster, as 1/r².)',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, WIRE_TASKS),
      text: (v) => `Make the field at the probe <b>${num(Math.abs(v.B), 'µT')} ${sense(v.B)}</b>, then press Check.`,
      sim: wireSim,
      goal: { check: (s, c, v) => near(s.B, v.B) },
      hint: 'In µT, B = 20 × I ÷ ρ (ρ in cm). The sign of I sets the way round: + is counter-clockwise.',
      solution: (v) => [`20 × I ÷ ρ = ${minus(v.B)} with I in A and ρ in cm`, `for example <b>I = ${minus(v.set.I)} A, ρ = ${v.set.rho} cm</b>`],
    },
  ],
};

// ---- Lesson 3: the force on a wire ----
// Force per metre in mN/m, + attract, between wires d mm apart.
const pullMilli = (I1, I2, dMm) => tidy(wirePull(I1, I2, dMm / 1000) * 1e3);

function wiresScene(I1, I2, d) {
  const F = pullMilli(I1, I2, d), x1 = -d / 2, x2 = d / 2, shapes = [];
  for (const [x, I] of [[x1, I1], [x2, I2]]) {
    shapes.push({ type: 'line', from: [x, -4], to: [x, 4.2], tone: 'ink', width: 3 });
    if (I !== 0) shapes.push({ type: 'arrow', from: [x, I > 0 ? 1.6 : 3.6], to: [x, I > 0 ? 3.6 : 1.6], tone: 'accent', width: 3 });
  }
  // the labels sit at the two edges, below the wires' ends, so a narrow gap can't make them collide
  shapes.push({ type: 'text', at: [-16.5, -4.75], text: `I₁ = ${num(I1, 'A')}`, tone: 'accent' });
  shapes.push({ type: 'text', at: [16.5, -4.75], text: `I₂ = ${minus(num(I2, 'A'))}`, anchor: 'end', tone: 'accent' });
  if (F !== 0) {
    // Arrows sit outside the gap: pointing in at the wire when they pull together, out from it when they push apart.
    const L = 1.2 + 1.6 * Math.log10(1 + Math.abs(F) / 0.1);
    if (F > 0) {
      shapes.push({ type: 'arrow', from: [x1 - L, 0], to: [x1 - 0.3, 0], tone: 'amber', width: 3 });
      shapes.push({ type: 'arrow', from: [x2 + L, 0], to: [x2 + 0.3, 0], tone: 'amber', width: 3 });
    } else {
      shapes.push({ type: 'arrow', from: [x1 - 0.3, 0], to: [x1 - L, 0], tone: 'amber', width: 3 });
      shapes.push({ type: 'arrow', from: [x2 + 0.3, 0], to: [x2 + L, 0], tone: 'amber', width: 3 });
    }
    shapes.push({ type: 'text', at: [0, 4.85], text: F > 0 ? 'attract' : 'repel', anchor: 'middle', tone: 'amber' });
  } else {
    shapes.push({ type: 'text', at: [0, 4.85], text: 'no force: a wire carries no current', anchor: 'middle', tone: 'ink' });
  }
  return { x: [-17, 17], y: [-5.2, 5.5], aspect: 1.5, axes: null, grid: false, shapes };
}

const wiresSim = {
  kind: 'scene',
  controls: [
    { id: 'I1', label: 'I_1 (+ up)', min: 0, max: 20, step: 2, value: 10, unit: 'A' },
    { id: 'I2', label: 'I_2 (+ up)', min: -20, max: 20, step: 2, value: 10, unit: 'A' },
    { id: 'd', label: 'gap d', min: 2, max: 20, step: 2, value: 10, unit: 'mm' },
  ],
  compute: (c) => ({ F: pullMilli(c.I1, c.I2, c.d) }),
  draw: (c) => wiresScene(c.I1, c.I2, c.d),
  readouts: [{ label: 'force per metre (+ attract, − repel)', unit: 'mN/m', get: (s) => s.F }],
};
export const PULL_TASKS = [
  { F: -0.8, set: { I1: 2, I2: -4, d: 2 } },
  { F: 3.2, set: { I1: 4, I2: 8, d: 2 } },
  { F: -6, set: { I1: 6, I2: -10, d: 2 } },
  { F: 0.5, set: { I1: 2, I2: 10, d: 8 } },
];

const SEGMENT = [2, 7.5].flatMap((I) => [5, 30].flatMap((L) => [50, 400].flatMap((B) => [30, 90].map((deg) => ({ I, L, B, deg })))));
const PARALLEL = [15, 60].flatMap((I1) => [25, 40].flatMap((I2) => [4, 8, 25].map((d) => ({ I1, I2, d }))));

const wireForce = {
  id: 'phys-u4-l3',
  title: 'Force on a wire',
  sources: [
    { title: ELL2, where: '§2.2 Magnetic Force on a Current-Carrying Wire (F = I l × B; parallel wires µ₀I₁I₂/(2πd), attracting for currents the same way; no net force on a closed loop in a uniform field, though it can turn)', url: ELL2_22 },
    { title: ELL1, where: '§7.5 Magnetic Field of an Infinitely-Long Straight Current-Bearing Wire', url: ELL1_75 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A current is moving charge, so a wire in a magnetic field feels a force: <b>F = I l × B</b> on a straight piece of length l, size <b>I L B sin θ</b>. Two long parallel wires each sit in the other\'s field, so they push or pull on each other with <b>µ₀I₁I₂ / (2πd)</b> per metre of length. Currents the same way <b>attract</b>; opposite ways <b>repel</b>. The wires here are long, straight and parallel.',
      figure: { kind: 'scene', draw: () => wiresScene(10, -6, 12) },
    },
    {
      type: 'sim',
      text: 'Set the currents and the gap so the wires <b>repel</b> with <b>2 mN</b> per metre.',
      sim: wiresSim,
      goal: {
        check: (s) => near(s.F, -2),
        done: 'Turning I₂ round to −10 A does it: 2 × 10⁻⁷ × 10 × 10 ÷ 0.01 m = 2 mN/m, now pushing apart. The size depends on I₁ × I₂ ÷ d; the sign of I₁ × I₂ decides attract or repel.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SEGMENT),
      text: (v) => `A straight ${v.L}${NB}cm piece of wire carries ${v.I}${NB}A at ${v.deg}° to a uniform ${v.B}${NB}mT field. How big is the force on it?`,
      answer: (v) => segmentForce(v.I, v.L / 100, v.B / 1000, v.deg) * 1e3,
      unit: 'mN',
      hint: 'F = I L B sin θ, in amperes, metres and tesla.',
      solution: (v) => [`F = ${v.I} A × ${num(v.L / 100)} m × ${num(v.B / 1000)} T × sin ${v.deg}°`, `= <b>${num(segmentForce(v.I, v.L / 100, v.B / 1000, v.deg) * 1e3, 'mN')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PARALLEL),
      text: (v) => `Two long parallel wires ${v.d}${NB}mm apart carry ${v.I1}${NB}A and ${v.I2}${NB}A. What force does each feel per metre of length?`,
      answer: (v) => pullMilli(v.I1, v.I2, v.d),
      unit: 'mN/m',
      hint: 'F/L = µ₀I₁I₂/(2πd), and µ₀/(2π) = 2 × 10⁻⁷. Put d in metres.',
      solution: (v) => [`F/L = 2 × 10⁻⁷ × ${v.I1} × ${v.I2} ÷ ${num(v.d / 1000)} m`, `= <b>${num(pullMilli(v.I1, v.I2, v.d), 'mN/m')}</b>`],
    },
    {
      type: 'choice',
      text: 'Two parallel wires carry current the same way. What do they do?',
      options: ['Pull towards each other', 'Push apart', 'Nothing: their fields cancel', 'Twist round each other'],
      answer: 0,
      hint: 'Use the sim: make both currents positive.',
      why: 'Each wire sits in the other\'s field, and I l × B points towards the other wire when the currents run the same way. Opposite currents push apart.',
    },
    {
      type: 'choice',
      text: 'A closed rectangular loop of wire carries a current in a uniform magnetic field. What is the net force on the loop?',
      options: ['Zero, though the loop can still turn', 'I × B times the loop\'s area', 'Along B', 'Twice the force on one side'],
      answer: 0,
      hint: 'Add up I l × B round the loop. What do the pieces l add to?',
      why: 'Going once round a closed loop, the pieces l add to zero, so I (Σl) × B = 0. But opposite sides can feel equal, opposite forces along different lines, which twist the loop: the starting idea of an electric motor.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, PULL_TASKS),
      text: (v) => `Make the wires <b>${v.F > 0 ? 'attract' : 'repel'}</b> with <b>${num(Math.abs(v.F), 'mN/m')}</b>, then press Check.`,
      sim: wiresSim,
      goal: { check: (s, c, v) => near(s.F, v.F) },
      hint: 'In mN/m, F = 0.2 × I₁ × I₂ ÷ d (d in mm). Opposite signs repel.',
      solution: (v) => [`0.2 × I₁ × I₂ ÷ d = ${minus(v.F)} with d in mm`, `for example <b>I₁ = ${v.set.I1} A, I₂ = ${minus(v.set.I2)} A, d = ${v.set.d} mm</b>`],
    },
  ],
};

export default {
  id: 'phys-u4',
  title: 'Magnetism',
  lessons: [movingCharge, wireField, wireForce],
};
