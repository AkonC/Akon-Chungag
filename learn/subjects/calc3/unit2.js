// Calculus III, Unit 2: directional derivatives, the gradient, and tangent planes.
// Every lesson uses f(x, y) = x² + 2y², a bowl with oval level curves.
import { formatValue as num, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against (read from the authors' PreTeXt source).
// Lesson text is our own wording.
const BOOK = 'Schlicker, Austin & Boelkins, Active Calculus – Multivariable';
const URL = 'https://activecalculus.org/multi/';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const clean = (x) => (Math.abs(x) < 1e-9 ? 0 : x);
const rad = (deg) => (deg * Math.PI) / 180;
const vec = (x, y) => `(${num(x)}, ${num(y)})`;

export const f = (x, y) => x * x + 2 * y * y;
export const grad = (x, y) => [2 * x, 4 * y];
export const dirDeriv = (x, y, deg) => {
  const [gx, gy] = grad(x, y);
  return clean(gx * Math.cos(rad(deg)) + gy * Math.sin(rad(deg)));
};
// The tangent plane at P = (2, 1), in steps from P: f(P) = 6, fx = 4, fy = 4.
export const linear = (dx, dy) => 6 + 4 * dx + 4 * dy;

// The level curve f = c: an oval with half-widths √c and √(c/2).
const level = (c, style = {}) => ({
  type: 'polyline',
  points: Array.from({ length: 121 }, (_, k) => {
    const t = (2 * Math.PI * k) / 120;
    return [Math.sqrt(c) * Math.cos(t), Math.sqrt(c / 2) * Math.sin(t)];
  }),
  tone: 'muted', width: 1.5, ...style,
});
const ring = (at, r) => ({
  type: 'polyline',
  points: Array.from({ length: 61 }, (_, k) => [at[0] + r * Math.cos((2 * Math.PI * k) / 60), at[1] + r * Math.sin((2 * Math.PI * k) / 60)]),
  tone: 'muted', dash: true, width: 1,
});

// ---- Lesson 1: directional derivatives ----
const P = [2, 1];

const dirScene = (deg) => {
  const u = [Math.cos(rad(deg)), Math.sin(rad(deg))];
  const tip = [P[0] + 1.2 * u[0], P[1] + 1.2 * u[1]];
  return {
    x: [-1, 5], y: [-1, 3], axes: { x: 'x', y: 'y' },
    shapes: [
      ...[2, 4, 8, 12].map((c) => level(c)),
      level(6, { tone: 'accent', width: 2 }),
      { type: 'arrow', from: P, to: [P[0] + 1, P[1] + 1], tone: 'right' },
      { type: 'arrow', from: P, to: tip, tone: 'amber' },
      { type: 'circle', at: P, tone: 'ink' },
      { type: 'text', at: [P[0] + 1, P[1] + 1], text: '∇f (¼ size)', dx: 6, tone: 'right' },
      { type: 'text', at: tip, text: 'u', dx: 6, dy: -4, tone: 'amber' },
    ],
  };
};

const dirSim = {
  kind: 'scene',
  controls: [{ id: 'deg', label: 'direction θ', min: 0, max: 345, step: 15, value: 0, unit: '°' }],
  draw: (c) => dirScene(c.deg),
  readouts: [
    { label: 'u₁ = cos θ', unit: '', get: (s, c) => clean(Math.cos(rad(c.deg))) },
    { label: 'u₂ = sin θ', unit: '', get: (s, c) => clean(Math.sin(rad(c.deg))) },
    { label: 'Du f', unit: '', get: (s, c) => dirDeriv(P[0], P[1], c.deg) },
  ],
};

const UNITS = [[0.8, 0.6], [-0.6, 0.8], [0.28, 0.96]];
const LONG = [[1, 3], [2, -3]];
const DIR_TASKS = [
  { kind: 'max', text: 'the <b>largest</b> D<sub>u</sub>f you can get' },
  { kind: 'min', text: 'the <b>most negative</b> D<sub>u</sub>f you can get' },
  { kind: 'value', target: -4, text: 'D<sub>u</sub>f = <b>−4</b>' },
];

const directional = {
  id: 'calc3-u2-l1',
  title: 'Directional derivatives',
  sources: [{ title: BOOK, where: '§11.8 Directional Derivatives and the Gradient', url: URL }],
  steps: [
    {
      type: 'explain',
      text: 'In unit 1, f<sub>x</sub> and f<sub>y</sub> gave the slope of a surface walking in the x or the y direction. For any other direction, take a <b>unit</b> vector u = (cos θ, sin θ). The <b>directional derivative</b> is D<sub>u</sub>f = f<sub>x</sub> cos θ + f<sub>y</sub> sin θ = ∇f · u, where <b>∇f = (f<sub>x</sub>, f<sub>y</sub>)</b> is the gradient. For f = x² + 2y² at P = (2, 1), ∇f = (2x, 4y) = (4, 4).',
      figure: { kind: 'scene', draw: () => dirScene(30) },
    },
    {
      type: 'sim',
      text: 'Turn the direction u around P. The blue oval is the level curve f = 6 through P. Find a direction where <b>D<sub>u</sub>f = 0</b>: walking that way, f doesn\'t change at first.',
      sim: dirSim,
      goal: {
        check: (s, c) => dirDeriv(P[0], P[1], c.deg) === 0,
        done: 'At 135° (or 315°) u is at right angles to ∇f, so ∇f · u = 0. That direction runs along the level curve.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ u: pick(rng, UNITS) }),
      text: (v) => `For f = x² + 2y² at P = (2, 1), what is D<sub>u</sub>f for the unit vector u = ${vec(...v.u)}?`,
      answer: (v) => 4 * v.u[0] + 4 * v.u[1],
      unit: '',
      hint: 'D_u f = ∇f · u, with ∇f(2, 1) = (4, 4).',
      solution: (v) => [`∇f(2, 1) = (4, 4)`, `(4, 4) · ${vec(...v.u)} = 4 × ${paren(num(v.u[0]))} + 4 × ${paren(num(v.u[1]))} = <b>${num(4 * v.u[0] + 4 * v.u[1])}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ w: pick(rng, LONG) }),
      text: (v) => `Same f and P. What is the rate of change of f in the direction of ${vec(...v.w)}? Give a decimal.`,
      answer: (v) => (4 * v.w[0] + 4 * v.w[1]) / Math.hypot(...v.w),
      unit: '',
      hint: 'That vector is not a unit vector: divide it by its length first.',
      solution: (v) => {
        const L = Math.hypot(...v.w);
        return [`|${vec(...v.w)}| = √${v.w[0] ** 2 + v.w[1] ** 2} ≈ ${num(L)}, so u = ${vec(...v.w)}/${num(L)}`, `D<sub>u</sub>f = (4 × ${paren(v.w[0])} + 4 × ${paren(v.w[1])})/${num(L)} = <b>${num((4 * v.w[0] + 4 * v.w[1]) / L)}</b>`];
      },
    },
    {
      type: 'choice',
      text: 'Why must u be a <b>unit</b> vector in D<sub>u</sub>f = ∇f · u?',
      options: ['So the answer is a rate of change per unit of distance walked', 'Because ∇f is always a unit vector', 'So that D<sub>u</sub>f is never negative', 'It doesn\'t have to be'],
      answer: 0,
      hint: 'What happens to ∇f · u if you double u?',
      why: 'Doubling u doubles ∇f · u, though the direction is the same. Using length 1 makes the answer the slope per unit distance, so every direction is measured the same way.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, DIR_TASKS),
      text: (v) => `Turn u to get ${v.text}, then press Check.`,
      sim: dirSim,
      goal: {
        check: (s, c, v) => {
          const d = dirDeriv(P[0], P[1], c.deg);
          if (v.kind === 'max') return near(d, 4 * Math.SQRT2);
          if (v.kind === 'min') return near(d, -4 * Math.SQRT2);
          return near(d, v.target);
        },
      },
      hint: 'D_u f = 4 cos θ + 4 sin θ.',
      solution: (v) => (v.kind === 'value'
        ? ['4 cos θ + 4 sin θ = −4 when θ = 180° (−4 + 0) or θ = 270° (0 − 4)', 'Set θ to <b>180°</b> or <b>270°</b>']
        : [`The ${v.kind === 'max' ? 'largest' : 'most negative'} value comes when u points ${v.kind === 'max' ? 'along' : 'against'} ∇f = (4, 4)`, `θ = <b>${v.kind === 'max' ? 45 : 225}°</b>, giving ${v.kind === 'max' ? '' : '−'}|∇f| = ${v.kind === 'max' ? '' : '−'}${num(4 * Math.SQRT2)}`]),
    },
  ],
};

// ---- Lesson 2: the gradient ----
const gradScene = (x, y) => {
  const [gx, gy] = grad(x, y);
  const m = Math.hypot(gx, gy);
  const len = Math.min(1, 0.2 * m);
  const shapes = [...[1, 2, 4, 6, 8].map((c) => level(c)), { type: 'circle', at: [x, y], tone: 'amber' }];
  if (m > 0) shapes.push({ type: 'arrow', from: [x, y], to: [x + (len * gx) / m, y + (len * gy) / m], tone: 'right' });
  return { x: [-4.5, 4.5], y: [-3, 3], axes: { x: 'x', y: 'y' }, shapes };
};

const gradSim = {
  kind: 'scene',
  controls: [
    { id: 'x', label: 'x', min: -2, max: 2, step: 0.5, value: 1.5, unit: '' },
    { id: 'y', label: 'y', min: -2, max: 2, step: 0.5, value: 1, unit: '' },
  ],
  draw: (c) => gradScene(c.x, c.y),
  readouts: [
    { label: 'fx = 2x', unit: '', get: (s, c) => grad(c.x, c.y)[0] },
    { label: 'fy = 4y', unit: '', get: (s, c) => grad(c.x, c.y)[1] },
    { label: '|∇f|', unit: '', get: (s, c) => Math.hypot(...grad(c.x, c.y)) },
  ],
};

const SPOTS = [[1, 2], [2, 1], [3, 1]];
const GRAD_TASKS = [[2, 8], [-4, 4], [2, -4]];

const gradient = {
  id: 'calc3-u2-l2',
  title: 'The gradient',
  sources: [
    { title: BOOK, where: '§11.8 Directional Derivatives and the Gradient', url: URL },
    { title: BOOK, where: '§11.10 Optimization (critical points)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Since D<sub>u</sub>f = ∇f · u = |∇f| cos φ, where φ is the angle between ∇f and u, the gradient tells you three things. It points the way f <b>increases fastest</b>; that fastest rate is <b>|∇f|</b>; and it is at <b>right angles to the level curve</b> through the point. −∇f is the way down. Where f has a smooth minimum or maximum, ∇f = 0.',
      figure: { kind: 'scene', draw: () => gradScene(1.5, 1) },
    },
    {
      type: 'sim',
      text: 'Move the point around the map of f = x² + 2y². The green arrow is the direction of ∇f (its length is capped so it fits). Find the point where <b>∇f = (0, 0)</b>.',
      sim: gradSim,
      goal: {
        check: (s, c) => c.x === 0 && c.y === 0,
        done: 'At the bottom of the bowl, (0, 0), there is no uphill direction, so ∇f = 0. Everywhere else the arrow crosses the ovals at right angles.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ p: pick(rng, SPOTS) }),
      text: (v) => `For g(x, y) = x² + xy, how fast does g increase in the steepest direction at ${vec(...v.p)}? Give a decimal.`,
      answer: (v) => Math.hypot(2 * v.p[0] + v.p[1], v.p[0]),
      unit: '',
      hint: 'The steepest rate is |∇g|, with ∇g = (2x + y, x).',
      solution: (v) => {
        const [gx, gy] = [2 * v.p[0] + v.p[1], v.p[0]];
        return [`∇g = (2x + y, x) = ${vec(gx, gy)}`, `|∇g| = √(${gx}² + ${gy}²) = √${gx * gx + gy * gy} = <b>${num(Math.hypot(gx, gy))}</b>`];
      },
    },
    {
      type: 'choice',
      text: 'How does ∇f sit relative to the level curve through the same point?',
      options: ['Along it', 'At right angles to it', 'At 45° to it', 'It depends on f'],
      answer: 1,
      hint: 'Along the level curve f doesn\'t change, so D_u f = 0 there.',
      why: 'Along the level curve D_u f = ∇f · u = 0, and a zero dot product means ∇f and u are at right angles.',
    },
    {
      type: 'choice',
      text: 'You stand on a hillside with height f(x, y). Which way should you step to go <b>down</b> fastest?',
      options: ['Along ∇f', 'Along −∇f', 'Along the level curve', 'Straight towards the origin'],
      answer: 1,
      hint: 'D_u f = |∇f| cos φ is most negative when cos φ = −1.',
      why: 'The steepest descent is opposite the gradient, where D_u f = −|∇f|. This is the idea behind gradient descent, which trains machine-learning models.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ g: pick(rng, GRAD_TASKS) }),
      text: (v) => `Move the point to where <b>∇f = ${vec(...v.g)}</b>, then press Check.`,
      sim: gradSim,
      goal: { check: (s, c, v) => near(2 * c.x, v.g[0]) && near(4 * c.y, v.g[1]) },
      hint: '∇f = (2x, 4y), so x = f_x/2 and y = f_y/4.',
      solution: (v) => ['∇f = (2x, 4y)', `x = ${minus(v.g[0])}/2 = ${num(v.g[0] / 2)}, y = ${minus(v.g[1])}/4 = ${num(v.g[1] / 4)}: move to <b>${vec(v.g[0] / 2, v.g[1] / 4)}</b>`],
    },
  ],
};

// ---- Lesson 3: tangent planes ----
const planeScene = (dx, dy) => {
  const Q = [P[0] + dx, P[1] + dy];
  const lline = (c) => {
    // L = c is the straight line 4dx + 4dy = c − 6 through the view.
    const k = (c - 6) / 4;
    return { type: 'line', from: [P[0] - 2, P[1] + k + 2], to: [P[0] + 2, P[1] + k - 2], tone: 'amber', dash: true, width: 1.5 };
  };
  return {
    x: [0.4, 3.6], y: [-0.2, 2.2], axes: { x: 'x', y: 'y' },
    shapes: [
      level(4), level(8), level(6, { tone: 'accent', width: 2 }),
      lline(4), lline(6), lline(8),
      ring(P, 0.2),
      { type: 'circle', at: P, tone: 'accent' },
      { type: 'circle', at: Q, tone: 'amber' },
      { type: 'text', at: P, text: 'P', dx: -12, dy: -6, tone: 'accent' },
      { type: 'text', at: Q, text: 'Q', dx: 6, dy: -6, tone: 'amber' },
    ],
  };
};

const planeSim = {
  kind: 'scene',
  controls: [
    { id: 'dx', label: 'Δx from P', min: -1, max: 1, step: 0.05, value: 0.5, unit: '' },
    { id: 'dy', label: 'Δy from P', min: -1, max: 1, step: 0.05, value: 0.5, unit: '' },
  ],
  compute: (c) => {
    const fq = f(P[0] + c.dx, P[1] + c.dy);
    const lq = linear(c.dx, c.dy);
    return { fq, lq, err: clean(fq - lq) };
  },
  draw: (c) => planeScene(c.dx, c.dy),
  readouts: [
    { label: 'f(Q)', unit: '', get: (s) => s.fq },
    { label: 'L(Q)', unit: '', get: (s) => s.lq },
    { label: 'error f − L', unit: '', get: (s) => s.err },
  ],
};

const STEPS = [[0.1, 0.1], [-0.1, 0.2], [0.2, 0.3]];
const XY2 = [[1.1, 2.1], [0.9, 2.2], [1.05, 1.9]];

const planes = {
  id: 'calc3-u2-l3',
  title: 'Tangent planes',
  sources: [{ title: BOOK, where: '§11.6 Linearization: Tangent Planes and Differentials', url: URL }],
  steps: [
    {
      type: 'explain',
      text: 'Zoom in close enough on a smooth surface and it looks flat. That flat piece is the <b>tangent plane</b>, z = L(x, y), where <b>L(x, y) = f(a, b) + f<sub>x</sub>(a, b)(x − a) + f<sub>y</sub>(a, b)(y − b)</b> is the linearization of f at (a, b). For f = x² + 2y² at P = (2, 1): f = 6 and f<sub>x</sub> = f<sub>y</sub> = 4, so L = 6 + 4(x − 2) + 4(y − 1). The ovals are level curves of f; the dashed lines are level curves of L, which are straight.',
      figure: { kind: 'scene', draw: () => planeScene(0.3, 0.2) },
    },
    {
      type: 'sim',
      text: 'Move Q and compare f(Q) with the plane\'s estimate L(Q). Get Q <b>at least 0.2 from P</b> (on or outside the dashed circle) with an <b>error of 0.05 or less</b>.',
      sim: planeSim,
      goal: {
        check: (s, c) => Math.hypot(c.dx, c.dy) >= 0.2 - 1e-9 && s.err <= 0.05 + 1e-9,
        done: 'Here the error is exactly Δx² + 2Δy², so it grows twice as fast in y as in x, and like the square of the distance. Stepping 0.2 along x costs only 0.04.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ d: pick(rng, STEPS) }),
      text: (v) => `Use the tangent plane at P = (2, 1) to estimate f(${num(2 + v.d[0])}, ${num(1 + v.d[1])}) for f = x² + 2y².`,
      answer: (v) => linear(...v.d),
      unit: '',
      hint: 'L = 6 + 4(x − 2) + 4(y − 1).',
      solution: (v) => [`Δx = ${num(v.d[0])}, Δy = ${num(v.d[1])}`, `L = 6 + 4 × ${paren(num(v.d[0]))} + 4 × ${paren(num(v.d[1]))} = <b>${num(linear(...v.d))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ q: pick(rng, XY2) }),
      text: (v) => `For h(x, y) = xy², use the linearization at (1, 2) to estimate h(${num(v.q[0])}, ${num(v.q[1])}).`,
      answer: (v) => 4 + 4 * (v.q[0] - 1) + 4 * (v.q[1] - 2),
      unit: '',
      hint: 'h(1, 2) = 4, h_x = y² and h_y = 2xy.',
      solution: (v) => [
        'h(1, 2) = 4, h<sub>x</sub>(1, 2) = 2² = 4, h<sub>y</sub>(1, 2) = 2 × 1 × 2 = 4',
        `L = 4 + 4 × (${num(v.q[0] - 1)}) + 4 × (${num(v.q[1] - 2)}) = <b>${num(4 + 4 * (v.q[0] - 1) + 4 * (v.q[1] - 2))}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'For f = x² + 2y² at P = (2, 1), the error f − L is exactly Δx² + 2Δy². If Q goes <b>twice as far</b> from P in the same direction, the error…',
      options: ['stays the same', 'doubles', 'grows four times', 'halves'],
      answer: 2,
      hint: 'Double both Δx and Δy in Δx² + 2Δy².',
      why: '(2Δx)² + 2(2Δy)² = 4(Δx² + 2Δy²). Close to P the plane is very good; the error grows with the square of the distance.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [7, 5, 8]) }),
      text: (v) => `Move Q to any point where the tangent plane gives <b>L(Q) = ${v.t}</b>, then press Check.`,
      sim: planeSim,
      goal: { check: (s, c, v) => near(linear(c.dx, c.dy), v.t) },
      hint: 'L = 6 + 4Δx + 4Δy, so you need Δx + Δy = (L − 6)/4.',
      solution: (v) => [`4Δx + 4Δy = ${v.t} − 6 = ${minus(v.t - 6)}`, `Any point with Δx + Δy = <b>${num((v.t - 6) / 4)}</b>, for example Δx = ${num((v.t - 6) / 4)}, Δy = 0`],
    },
  ],
};

export default {
  id: 'calc3-u2',
  title: 'Gradients',
  lessons: [directional, gradient, planes],
};
