// Calculus III, Unit 1: vectors in the plane, level curves, partial derivatives.
import { plot } from '../../js/scene.js';
import { formatValue as num, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const BOOK = 'OpenStax, Calculus Vol. 3';
const URL = 'https://openstax.org/books/calculus-volume-3/pages/';

const near = (a, b) => Math.abs(a - b) < 1e-6;
const AXES = { x: 'x', y: 'y' };
const vec = (x, y) => `⟨${num(x)}, ${num(y)}⟩`;
// A view centred on the origin with equal scales on both axes (the scene is 3 : 2).
const square = (half) => ({ x: [-1.5 * half, 1.5 * half], y: [-half, half], axes: AXES });

// ---- Lesson 1: vectors ----
const components = (x, y) => [
  { type: 'line', from: [0, 0], to: [x, 0], tone: 'muted', dash: true, width: 1.5 },
  { type: 'line', from: [x, 0], to: [x, y], tone: 'muted', dash: true, width: 1.5 },
];

const vectors = {
  id: 'calc3-u1-l1',
  title: 'Vectors',
  sources: [
    { title: BOOK, where: '§2.1 Vectors in the Plane', url: `${URL}2-1-vectors-in-the-plane` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>vector</b> has a length and a direction. In component form <b>v = ⟨x, y⟩</b>: x units across and y units up. Its length, the <b>magnitude</b>, comes from Pythagoras: <b>‖v‖ = √(x² + y²)</b>. Here v = ⟨3, 4⟩ and ‖v‖ = 5.',
      figure: {
        kind: 'scene',
        draw: () => ({
          x: [-1.5, 6.75], y: [-1, 4.5], axes: AXES,
          shapes: [...components(3, 4), { type: 'arrow', from: [0, 0], to: [3, 4] }, { type: 'text', at: [1.5, 2], text: '‖v‖ = 5', dx: 12, dy: 10 }],
        }),
      },
    },
    {
      type: 'sim',
      text: 'Drag the components until the vector has length exactly <b>5</b>.',
      sim: {
        kind: 'scene',
        controls: [
          { id: 'x', label: 'x component', min: -4, max: 4, step: 0.5, value: 1, unit: '' },
          { id: 'y', label: 'y component', min: -4, max: 4, step: 0.5, value: 4, unit: '' },
        ],
        compute: (c) => ({ len: Math.hypot(c.x, c.y) }),
        draw: (c) => ({ ...square(4.5), shapes: [...components(c.x, c.y), { type: 'arrow', from: [0, 0], to: [c.x, c.y] }] }),
        readouts: [{ label: '‖v‖', unit: '', get: (s) => s.len }],
      },
      goal: { check: (s) => near(s.len, 5), done: 'Many vectors have length 5: ⟨3, 4⟩, ⟨4, −3⟩, ⟨−4, 3⟩… They point in different directions.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ x: pick(rng, [1, 2, 3, 5, 6]), y: pick(rng, [2, 4, 7, 8]) }),
      text: (v) => `What is the magnitude of v = ${vec(v.x, v.y)}?`,
      answer: (v) => Math.hypot(v.x, v.y),
      unit: '',
      hint: '‖v‖ = √(x² + y²).',
      solution: (v) => [`‖v‖ = √(${v.x}² + ${v.y}²) = √${v.x * v.x + v.y * v.y}`, `= <b>${num(Math.hypot(v.x, v.y))}</b>`],
    },
    {
      type: 'explain',
      text: 'To <b>add</b> vectors, add their components: ⟨a, b⟩ + ⟨c, d⟩ = ⟨a + c, b + d⟩. In the picture, put the tail of v on the tip of u; u + v runs from the start of u to the tip of v. Multiplying by a number k gives k·v, which is |k| times as long (and reversed if k &lt; 0).',
      figure: {
        kind: 'scene',
        draw: () => ({
          x: [-1.5, 6.75], y: [-1, 4.5], axes: AXES,
          shapes: [
            { type: 'arrow', from: [0, 0], to: [4, 3], tone: 'right', dash: true },
            { type: 'arrow', from: [0, 0], to: [3, 1] },
            { type: 'arrow', from: [3, 1], to: [4, 3], tone: 'amber' },
            { type: 'text', at: [1.5, 0.5], text: 'u', dy: 18 },
            { type: 'text', at: [3.5, 2], text: 'v', dx: 8 },
            { type: 'text', at: [2, 1.5], text: 'u + v', anchor: 'end', dx: -6, dy: -6 },
          ],
        }),
      },
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const u = pick(rng, [[1, 2], [-2, 1], [3, -1]]);
        const targets = [];
        for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a || b) targets.push([a, b]);
        const t = pick(rng, targets);
        return { ux: u[0], uy: u[1], tx: t[0], ty: t[1] };
      },
      text: (v) => `u = ${vec(v.ux, v.uy)}. Choose v so that <b>u + v = ${vec(v.ux + v.tx, v.uy + v.ty)}</b> (the green ring), then press Check.`,
      sim: {
        kind: 'scene',
        controls: [
          { id: 'vx', label: 'v, x component', min: -4, max: 4, step: 1, value: 0, unit: '' },
          { id: 'vy', label: 'v, y component', min: -4, max: 4, step: 1, value: 0, unit: '' },
        ],
        draw: (c, v) => ({
          ...square(5.5),
          shapes: [
            { type: 'circle', at: [v.ux + v.tx, v.uy + v.ty], r: 8, hollow: true, tone: 'right' },
            { type: 'arrow', from: [0, 0], to: [v.ux + c.vx, v.uy + c.vy], tone: 'muted', dash: true },
            { type: 'arrow', from: [0, 0], to: [v.ux, v.uy] },
            { type: 'arrow', from: [v.ux, v.uy], to: [v.ux + c.vx, v.uy + c.vy], tone: 'amber' },
          ],
        }),
      },
      goal: { check: (s, c, v) => c.vx === v.tx && c.vy === v.ty },
      hint: 'Components add: the x of u plus the x of v must equal the target x, and the same for y.',
      solution: (v) => [
        `v = (u + v) − u = ${vec(v.ux + v.tx, v.uy + v.ty)} − ${vec(v.ux, v.uy)}`,
        `v = <b>${vec(v.tx, v.ty)}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [2, 3]), v: pick(rng, [[3, 4], [6, 8], [5, 12]]) }),
      text: (v) => `v = ${vec(...v.v)}. What is the magnitude of ${v.k}v?`,
      answer: (v) => v.k * Math.hypot(...v.v),
      unit: '',
      hint: 'Find ‖v‖ first. Multiplying by k multiplies the length by |k|.',
      solution: (v) => [`‖v‖ = √(${v.v[0]}² + ${v.v[1]}²) = ${Math.hypot(...v.v)}`, `‖${v.k}v‖ = ${v.k} × ${Math.hypot(...v.v)} = <b>${v.k * Math.hypot(...v.v)}</b>`],
    },
  ],
};

// ---- Lesson 2: level curves ----
const circle = (r, n = 96) => Array.from({ length: n + 1 }, (_, k) => [r * Math.cos((2 * Math.PI * k) / n), r * Math.sin((2 * Math.PI * k) / n)]);
const ring = (r, style) => ({ type: 'polyline', points: circle(r), ...style });

const levelCurves = {
  id: 'calc3-u1-l2',
  title: 'Level curves',
  sources: [
    { title: BOOK, where: '§4.1 Functions of Several Variables', url: `${URL}4-1-functions-of-several-variables` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A function of two variables, z = f(x, y), gives a height for every point (x, y). A <b>level curve</b> is the set of points where f(x, y) = c for one fixed c. Drawing several of them gives a <b>contour map</b>, like the contour lines on a hiking map. Here: f(x, y) = x² + y² with c = 1, 4 and 9.',
      figure: {
        kind: 'scene',
        draw: () => ({
          ...square(3.5),
          shapes: [1, 2, 3].flatMap((r) => [ring(r), { type: 'text', at: [0.71 * r, -0.71 * r], text: `c = ${r * r}`, dx: 4, dy: 14 }]),
        }),
      },
    },
    {
      type: 'sim',
      text: 'f(x, y) = x² + y². Change c until the level curve f = c passes through the <b>point (2, 0)</b>.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'c', label: 'level c', min: 0.5, max: 9, step: 0.5, value: 1, unit: '' }],
        compute: (c) => ({ r: Math.sqrt(c.c) }),
        draw: (c, v, s) => ({
          ...square(3.5),
          shapes: [
            ...[1, 2, 3].map((r) => ring(r, { tone: 'muted', width: 1 })),
            ring(s.r, { width: 3 }),
            { type: 'circle', at: [2, 0], tone: 'amber' },
          ],
        }),
        readouts: [{ label: 'radius √c', unit: '', get: (s) => s.r }],
      },
      goal: { check: (s, c) => near(c.c, 4), done: 'f(2, 0) = 4, so (2, 0) lies on the level curve x² + y² = 4: a circle of radius 2.' },
    },
    {
      type: 'choice',
      text: 'What shape are the level curves of f(x, y) = x² + y² for c &gt; 0?',
      options: ['Circles centred at the origin', 'Straight lines', 'Parabolas', 'Single points'],
      answer: 0,
      hint: 'x² + y² = c is the equation of which shape?',
      why: 'x² + y² = c is a circle of radius √c centred at (0, 0).',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const [px, py] = pick(rng, [[1, 2], [2, -3], [-4, 1], [3, 2]]);
        return { px, py };
      },
      text: (v) => `f(x, y) = x + 2y. Its level curves are straight lines. Pick the level c whose line passes through <b>(${num(v.px)}, ${num(v.py)})</b>, then press Check.`,
      sim: {
        kind: 'scene',
        controls: [{ id: 'c', label: 'level c', min: -8, max: 8, step: 1, value: 0, unit: '' }],
        draw: (c, v) => ({
          ...square(4.5),
          shapes: [
            { type: 'line', from: [-6.75, (c.c + 6.75) / 2], to: [6.75, (c.c - 6.75) / 2] },
            { type: 'circle', at: [v.px, v.py], tone: 'amber' },
          ],
        }),
        readouts: [{ label: 'c', unit: '', get: (s, c) => c.c }],
      },
      goal: { check: (s, c, v) => c.c === v.px + 2 * v.py },
      hint: 'The point is on the level curve f = c exactly when f(point) = c. Put the point into f.',
      solution: (v) => [`c = f(${num(v.px)}, ${num(v.py)}) = ${num(v.px)} + 2 × ${paren(num(v.py))} = <b>${num(v.px + 2 * v.py)}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [1, 2, 3]), b: pick(rng, [-2, -1, 5]) }),
      text: (v) => `f(x, y) = x² − y. Which level c does the level curve through (${minus(v.a)}, ${minus(v.b)}) have?`,
      answer: (v) => v.a * v.a - v.b,
      unit: '',
      hint: 'The level through a point is the value of f at that point.',
      solution: (v) => [`c = f(${minus(v.a)}, ${minus(v.b)}) = ${paren(v.a)}² − ${paren(v.b)}`, `c = <b>${minus(v.a * v.a - v.b)}</b>`],
    },
    {
      type: 'choice',
      text: 'On a contour map the level curves are drawn at equal steps of c. Where they bunch close together, the surface…',
      options: ['is steep', 'is flat', 'is below zero'],
      answer: 0,
      hint: 'Think of a hiking map: what does it mean when contour lines crowd together?',
      why: 'Close curves mean the height changes by the same step over a short distance: the surface is steep there.',
    },
  ],
};

// ---- Lesson 3: partial derivatives of f(x, y) = x²y ----
const SLICE = { x: [-1, 2.5], y: [-1, 8], axes: { x: 'x', y: 'z' } };

const partials = {
  id: 'calc3-u1-l3',
  title: 'Partial derivatives',
  sources: [
    { title: BOOK, where: '§4.3 Partial Derivatives', url: `${URL}4-3-partial-derivatives` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'For f(x, y), the <b>partial derivative ∂f/∂x</b> is found by differentiating with respect to x while treating y as a <b>constant</b>. ∂f/∂y works the same way with x held fixed. Geometrically, ∂f/∂x at (a, b) is the slope of the curve you get by slicing the surface along the line y = b.',
    },
    {
      type: 'sim',
      text: 'f(x, y) = x²y. Fixing y = b leaves the slice z = b·x². Change b until the slope at x = 1, ∂f/∂x(1, b), is <b>4</b>.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'b', label: 'slice y = b', min: 0.5, max: 3, step: 0.5, value: 1, unit: '' }],
        compute: (c) => ({ m: 2 * c.b }),
        draw: (c, v, s) => ({
          ...SLICE,
          shapes: [
            plot((x) => c.b * x * x, -1, 2.5),
            { type: 'line', from: [-1, c.b + s.m * -2], to: [2.5, c.b + s.m * 1.5], tone: 'amber' },
            { type: 'circle', at: [1, c.b], tone: 'amber' },
          ],
        }),
        readouts: [{ label: '∂f/∂x at (1, b)', unit: '', get: (s) => s.m }],
      },
      goal: { check: (s) => near(s.m, 4), done: '∂f/∂x = 2xy, so at (1, b) it is 2b. b = 2 gives 4.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [1, 2, 3]), b: pick(rng, [1, 2, 4, -1]) }),
      text: (v) => `f(x, y) = x²y. What is ∂f/∂x at (${minus(v.a)}, ${minus(v.b)})?`,
      answer: (v) => 2 * v.a * v.b,
      unit: '',
      hint: 'Treat y as a constant: the derivative of x²·(constant) is 2x·(constant).',
      solution: (v) => [`∂f/∂x = 2xy`, `At (${minus(v.a)}, ${minus(v.b)}): 2 × ${paren(v.a)} × ${paren(v.b)} = <b>${minus(2 * v.a * v.b)}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [1, 2, 3]), b: pick(rng, [1, 2, -2]) }),
      text: (v) => `f(x, y) = x²y + 3y². What is ∂f/∂y at (${minus(v.a)}, ${minus(v.b)})?`,
      answer: (v) => v.a * v.a + 6 * v.b,
      unit: '',
      hint: 'Now treat x as the constant. d/dy (x²y) = x² and d/dy (3y²) = 6y.',
      solution: (v) => [`∂f/∂y = x² + 6y`, `At (${minus(v.a)}, ${minus(v.b)}): ${v.a * v.a} + 6 × ${paren(v.b)} = <b>${minus(v.a * v.a + 6 * v.b)}</b>`],
    },
    {
      type: 'choice',
      text: 'What is ∂/∂y (x³ + 5y)?',
      options: ['5', '3x²', '3x² + 5', '0'],
      answer: 0,
      hint: 'x³ doesn\'t contain y, so it acts like a constant.',
      why: 'x³ is constant in y, so its partial is 0; ∂/∂y (5y) = 5.',
    },
    {
      type: 'choice',
      text: 'What is ∂/∂x (4xy)?',
      options: ['4y', '4x', '4', '4xy'],
      answer: 0,
      hint: 'Hold y fixed: 4xy is (4y)·x.',
      why: 'With y held constant, 4xy = (4y)·x, whose derivative in x is 4y.',
    },
  ],
};

export default { id: 'calc3-u1', title: 'Vectors & surfaces', lessons: [vectors, levelCurves, partials] };
