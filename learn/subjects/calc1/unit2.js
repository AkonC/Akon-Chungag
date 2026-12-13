// Calculus I, Unit 2: the derivatives of sin, cos and eˣ, the product and quotient rules,
// and the chain rule.
import { plot } from '../../js/scene.js';
import { formatValue as num, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against (read from the authors' PreTeXt source).
// Lesson text is our own wording.
const BOOK = 'Boelkins, Active Calculus (2nd ed.)';
const URL = 'https://activecalculus.org/single2e/';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const AXES = { x: 'x', y: 'y' };
const PI = Math.PI;

// Float dust (cos(π/2) = 6e-17) reads as 0.
export const clean = (x) => (Math.abs(x) < 1e-9 ? 0 : x);
// The slope of f at x, measured with a small step either side.
export const numDeriv = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);

const lineThrough = (x0, y0, m, [xa, xb], style = {}) =>
  ({ type: 'line', from: [xa, y0 + m * (xa - x0)], to: [xb, y0 + m * (xb - x0)], ...style });

// ---- Lesson 1: sine, cosine and eˣ ----
const sineScene = (a) => {
  const m = numDeriv(Math.sin, a);
  return {
    x: [-0.4, 6.7], y: [-1.7, 1.7], axes: AXES,
    shapes: [
      plot(Math.cos, 0, 2 * PI, { tone: 'muted', dash: true, width: 1.5 }),
      plot(Math.sin, 0, 2 * PI),
      lineThrough(a, Math.sin(a), m, [a - 1.1, a + 1.1], { tone: 'amber' }),
      { type: 'line', from: [a, Math.sin(a)], to: [a, Math.cos(a)], tone: 'muted', dash: true, width: 1 },
      { type: 'circle', at: [a, Math.sin(a)], tone: 'amber' },
      { type: 'circle', at: [a, Math.cos(a)], tone: 'right' },
      { type: 'text', at: [6.5, -1.45], text: 'dashed: cos x', anchor: 'end', tone: 'muted' },
    ],
  };
};

const sineSim = {
  kind: 'scene',
  controls: [{ id: 'a', label: 'point a', min: 0, max: 2 * PI, step: PI / 12, value: 0, unit: '' }],
  draw: (c) => sineScene(c.a),
  readouts: [
    { label: 'a', unit: '', get: (s, c) => c.a },
    { label: 'slope at a', unit: '', get: (s, c) => clean(numDeriv(Math.sin, c.a)) },
    { label: 'cos a', unit: '', get: (s, c) => clean(Math.cos(c.a)) },
  ],
};

const expScene = (y, m) => {
  const a = Math.log(y);
  return {
    x: [-2.5, 2], y: [-0.5, 4.5], axes: AXES,
    shapes: [plot(Math.exp, -2.5, 1.55), lineThrough(a, y, m, [-2.5, 2], { tone: 'amber' }), { type: 'circle', at: [a, y], tone: 'amber' }],
  };
};

const trig = {
  id: 'calc1-u2-l1',
  title: 'Sine, cosine and eˣ',
  sources: [
    { title: BOOK, where: '§2.2 The sine and cosine functions', url: URL },
    { title: BOOK, where: '§2.1 Elementary derivative rules (eˣ and aˣ)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'The power rule handles xⁿ. Three more functions have derivatives worth knowing by heart, with x in radians: <b>d/dx sin x = cos x</b>, <b>d/dx cos x = −sin x</b> and <b>d/dx eˣ = eˣ</b>. The orange line is the tangent to sin x; the green dot sits on the dashed cos x curve at the same x.',
      figure: { kind: 'scene', draw: () => sineScene(PI / 4) },
    },
    {
      type: 'sim',
      text: 'Slide a along the curve. The slope of the tangent is measured at each point; compare it with cos a. Find where the slope is <b>−1</b>, as steep downhill as sin x gets.',
      sim: sineSim,
      goal: {
        check: (s, c) => near(numDeriv(Math.sin, c.a), -1),
        done: 'At a = π the slope is −1 = cos π. Everywhere along the curve the slope of sin x equals cos x.',
      },
    },
    {
      type: 'choice',
      text: 'What is the derivative of cos x?',
      options: ['sin x', '−sin x', 'cos x', '−cos x'],
      answer: 1,
      hint: 'cos x starts at its peak at x = 0 and then falls. Which option is 0 at x = 0 and negative just after?',
      why: 'cos x has a flat top at 0 and goes downhill after it, so its slope is 0 there and then negative: d/dx cos x = −sin x.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [2, 3, 5]), b: pick(rng, [1, 4]) }),
      text: (v) => `What is f′(0) for f(x) = ${v.a} sin x + ${v.b}eˣ?`,
      answer: (v) => v.a + v.b,
      unit: '',
      hint: 'Differentiate each term (constants come along), then put in x = 0. cos 0 = 1 and e⁰ = 1.',
      solution: (v) => [`f′(x) = ${v.a} cos x + ${v.b}eˣ`, `f′(0) = ${v.a} × 1 + ${v.b} × 1 = <b>${v.a + v.b}</b>`],
    },
    {
      type: 'choice',
      text: 'Which function has a slope equal to its own height at every point?',
      options: ['x²', 'sin x', 'eˣ', '2ˣ'],
      answer: 2,
      hint: 'One of these is its own derivative.',
      why: 'd/dx eˣ = eˣ. For 2ˣ the slope is 2ˣ·ln 2, about 0.69 times its height.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ y: pick(rng, [0.5, 1, 2, 3]) }),
      text: (v) => `Turn the line through the point where eˣ = ${num(v.y)} until it is the <b>tangent</b> to y = eˣ there, then press Check.`,
      sim: {
        kind: 'scene',
        controls: [{ id: 'm', label: 'slope m', min: 0, max: 4, step: 0.25, value: 0, unit: '' }],
        draw: (c, v) => expScene(v.y, c.m),
        readouts: [{ label: 'm', unit: '', get: (s, c) => c.m }],
      },
      goal: { check: (s, c, v) => near(c.m, v.y) },
      hint: 'For eˣ, the slope at a point is the height of that point.',
      solution: (v) => [`At that point eˣ = ${num(v.y)}`, `d/dx eˣ = eˣ, so the slope is <b>${num(v.y)}</b>`],
    },
  ],
};

// ---- Lesson 2: product and quotient rules ----
// f = 2 + t and g = 1 + 2t, so at t = 0: f = 2, g = 1, f′ = 1, g′ = 2.
const areaParts = (dt) => ({ change: 5 * dt + 2 * dt * dt, corner: 2 * dt * dt });

const areaScene = (dt) => {
  const F = 2, G = 1, df = dt, dg = 2 * dt;
  const box = (x0, y0, x1, y1, tone) => ({ type: 'rect', from: [x0, y0], to: [x1, y1], tone });
  return {
    x: [-0.5, 3.3], y: [-0.35, 2.25], axes: null,
    shapes: [
      box(0, 0, F, G, 'accent'),
      box(0, G, F, G + dg, 'amber'),
      box(F, 0, F + df, G, 'right'),
      box(F, G, F + df, G + dg, 'wrong'),
      { type: 'text', at: [F / 2, -0.2], text: 'f = 2', anchor: 'middle', tone: 'muted' },
      { type: 'text', at: [-0.1, G / 2], text: 'g = 1', anchor: 'end', tone: 'muted' },
      { type: 'text', at: [F / 2, G / 2], text: 'f·g', anchor: 'middle' },
      { type: 'text', at: [F / 2, G + dg + 0.12], text: 'f·Δg', anchor: 'middle', tone: 'amber' },
      { type: 'text', at: [F + df + 0.06, G / 2], text: 'g·Δf', anchor: 'start', tone: 'right' },
      { type: 'text', at: [F + df + 0.06, G + dg + 0.12], text: 'Δf·Δg', anchor: 'start', tone: 'wrong' },
    ],
  };
};

const h = (x) => x * x * (x - 2);
const hScene = (a, m) => ({
  x: [-0.6, 2.6], y: [-1.6, 4.2], axes: AXES,
  shapes: [plot(h, -0.6, 2.6), lineThrough(a, h(a), m, [-0.6, 2.6], { tone: 'amber' }), { type: 'circle', at: [a, h(a)], tone: 'amber' }],
});

const TABLES = [
  { f: 3, fp: -1, g: 4, gp: 5 },
  { f: 2, fp: 4, g: -1, gp: 3 },
  { f: -2, fp: 1, g: 5, gp: 2 },
];

const product = {
  id: 'calc1-u2-l2',
  title: 'Product and quotient rules',
  sources: [{ title: BOOK, where: '§2.3 The product and quotient rules', url: URL }],
  steps: [
    {
      type: 'explain',
      text: 'The derivative of a product is <i>not</i> the product of the derivatives. The <b>product rule</b>: (fg)′ = f·g′ + g·f′. The <b>quotient rule</b>: (f/g)′ = (g·f′ − f·g′)/g², wherever g ≠ 0. The picture shows why the product rule has two terms: when both sides of a rectangle grow, its area grows by two strips and a small corner.',
      figure: { kind: 'scene', draw: () => areaScene(0.3) },
    },
    {
      type: 'sim',
      text: 'Here f = 2 + t and g = 1 + 2t: a 2 × 1 rectangle at t = 0, with f growing at rate 1 and g at rate 2. Shrink the step Δt until the red corner is <b>under 5%</b> of the change in area.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'dt', label: 'step Δt', min: 0.05, max: 0.5, step: 0.05, value: 0.5, unit: '' }],
        compute: (c) => areaParts(c.dt),
        draw: (c) => areaScene(c.dt),
        readouts: [
          { label: 'change in area', unit: '', get: (s) => s.change },
          { label: 'strips f·Δg + g·Δf', unit: '', get: (s, c) => 5 * c.dt },
          { label: 'corner Δf·Δg', unit: '', get: (s) => s.corner },
        ],
      },
      goal: {
        check: (s) => s.corner < 0.05 * s.change,
        done: 'As Δt shrinks, the corner shrinks like Δt² and the strips like Δt. Divide by Δt and let it go to 0: (fg)′ = f·g′ + g·f′ = 2 × 2 + 1 × 1 = 5.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [1, 2, 3]) }),
      text: (v) => `What is the derivative of (x² + 1)(3x − 2) at x = ${minus(v.a)}?`,
      answer: (v) => 9 * v.a * v.a - 4 * v.a + 3,
      unit: '',
      hint: 'Use f = x² + 1 and g = 3x − 2: (fg)′ = f·g′ + g·f′.',
      solution: (v) => [
        '(fg)′ = (x² + 1) × 3 + (3x − 2) × 2x',
        `At x = ${minus(v.a)}: ${v.a * v.a + 1} × 3 + ${paren(3 * v.a - 2)} × ${paren(2 * v.a)} = <b>${minus(9 * v.a * v.a - 4 * v.a + 3)}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [0, 1, 3]) }),
      text: (v) => `What is the derivative of (3x + 1)/(x + 2) at x = ${minus(v.a)}? (A fraction like 5/4 is fine.)`,
      answer: (v) => 5 / (v.a + 2) ** 2,
      unit: '',
      hint: 'Top f = 3x + 1, bottom g = x + 2: (f/g)′ = (g·f′ − f·g′)/g².',
      solution: (v) => [
        '(f/g)′ = [(x + 2) × 3 − (3x + 1) × 1]/(x + 2)² = 5/(x + 2)²',
        `At x = ${minus(v.a)}: 5/${(v.a + 2) ** 2} = <b>${num(5 / (v.a + 2) ** 2)}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, TABLES),
      text: (v) => `f(2) = ${minus(v.f)}, f′(2) = ${minus(v.fp)}, g(2) = ${minus(v.g)} and g′(2) = ${minus(v.gp)}. What is (fg)′(2)?`,
      answer: (v) => v.f * v.gp + v.g * v.fp,
      unit: '',
      hint: 'The product rule only needs these four numbers: f·g′ + g·f′.',
      solution: (v) => [`(fg)′(2) = f(2)·g′(2) + g(2)·f′(2)`, `= ${minus(v.f)} × ${paren(v.gp)} + ${paren(v.g)} × ${paren(v.fp)} = <b>${minus(v.f * v.gp + v.g * v.fp)}</b>`],
    },
    {
      type: 'choice',
      text: 'Is the derivative of f·g always f′·g′?',
      options: ['Yes, always', 'No: with f = g = x, f′·g′ = 1, but (x · x)′ = (x²)′ = 2x', 'Only for polynomials', 'Only when f = g'],
      answer: 1,
      hint: 'Try the simplest product you can think of.',
      why: 'One counterexample is enough. x · x = x², whose derivative is 2x, not 1 · 1 = 1. The product rule gives x · 1 + x · 1 = 2x.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ a: pick(rng, [1, 1.5, 2]) }),
      text: (v) => `Turn the line until it is the <b>tangent</b> to h(x) = x²(x − 2) at x = ${num(v.a)}, then press Check.`,
      sim: {
        kind: 'scene',
        controls: [{ id: 'm', label: 'slope m', min: -2, max: 5, step: 0.25, value: 0, unit: '' }],
        draw: (c, v) => hScene(v.a, c.m),
        readouts: [{ label: 'm', unit: '', get: (s, c) => c.m }],
      },
      goal: { check: (s, c, v) => near(c.m, 3 * v.a * v.a - 4 * v.a) },
      hint: 'Find h′(x) with the product rule, then put in x.',
      solution: (v) => [
        'h′(x) = x² × 1 + (x − 2) × 2x = 3x² − 4x',
        `h′(${num(v.a)}) = ${num(3 * v.a * v.a)} − ${num(4 * v.a)} = <b>${num(3 * v.a * v.a - 4 * v.a)}</b>`,
      ],
    },
  ],
};

// ---- Lesson 3: the chain rule ----
const sinkScene = (k) => ({
  x: [-3.2, 3.2], y: [-1.7, 1.7], axes: AXES,
  shapes: [plot((x) => Math.sin(k * x), -3.2, 3.2, { n: 400 }), lineThrough(0, 0, k, [-3.2, 3.2], { tone: 'amber' }), { type: 'circle', at: [0, 0], tone: 'amber' }],
});

const kSim = {
  kind: 'scene',
  controls: [{ id: 'k', label: 'k in sin(kx)', min: 0.5, max: 4, step: 0.5, value: 1, unit: '' }],
  draw: (c) => sinkScene(c.k),
  readouts: [{ label: 'k', unit: '', get: (s, c) => c.k }, { label: 'slope at 0', unit: '', get: (s, c) => clean(numDeriv((x) => Math.sin(c.k * x), 0)) }],
};

const chain = {
  id: 'calc1-u2-l3',
  title: 'The chain rule',
  sources: [{ title: BOOK, where: '§2.5 The chain rule', url: URL }],
  steps: [
    {
      type: 'explain',
      text: 'A <b>composite</b> function puts one function inside another, like sin(kx): first multiply by k, then take the sine. The <b>chain rule</b>: d/dx f(g(x)) = f′(g(x))·g′(x). Take the outside function\'s derivative, evaluated at the inside, and multiply by the inside\'s derivative.',
      figure: { kind: 'scene', draw: () => sinkScene(2.5) },
    },
    {
      type: 'sim',
      text: 'Change k and watch the tangent at x = 0. Make its slope <b>3</b>.',
      sim: kSim,
      goal: {
        check: (s, c) => near(numDeriv((x) => Math.sin(c.k * x), 0), 3),
        done: 'd/dx sin(kx) = cos(kx) · k. At x = 0, cos 0 = 1, so the slope is k: squeezing the wave by k makes it k times steeper.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [1, 2, -1]) }),
      text: (v) => `What is the derivative of (x² + 1)³ at x = ${minus(v.a)}?`,
      answer: (v) => 6 * v.a * (v.a * v.a + 1) ** 2,
      unit: '',
      hint: 'Outside: u³, with derivative 3u². Inside: u = x² + 1, with derivative 2x.',
      solution: (v) => [
        'd/dx (x² + 1)³ = 3(x² + 1)² × 2x',
        `At x = ${minus(v.a)}: 3 × ${(v.a * v.a + 1) ** 2} × ${paren(2 * v.a)} = <b>${minus(6 * v.a * (v.a * v.a + 1) ** 2)}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [4, -4, 3]) }),
      text: (v) => `What is the derivative of √(x² + 9) at x = ${minus(v.a)}? Give a decimal.`,
      answer: (v) => v.a / Math.sqrt(v.a * v.a + 9),
      unit: '',
      hint: 'Outside: √u, with derivative 1/(2√u). Inside: x² + 9, with derivative 2x.',
      solution: (v) => [
        'd/dx √(x² + 9) = 2x/(2√(x² + 9)) = x/√(x² + 9)',
        `At x = ${minus(v.a)}: ${minus(v.a)}/√${v.a * v.a + 9} = <b>${num(v.a / Math.sqrt(v.a * v.a + 9))}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'What is the derivative of (3x + 1)⁵?',
      options: ['5(3x + 1)⁴', '15(3x + 1)⁴', '(3x + 1)⁴', '15x⁴'],
      answer: 1,
      hint: 'Power rule on the outside, then multiply by the inside\'s derivative.',
      why: 'Outside: 5u⁴. Inside: 3x + 1, with derivative 3. So 5(3x + 1)⁴ × 3 = 15(3x + 1)⁴. Forgetting the × 3 is the classic slip.',
    },
    {
      type: 'choice',
      text: 'What is the derivative of e⁵ˣ?',
      options: ['e⁵ˣ', '5e⁵ˣ', '5x·e⁵ˣ⁻¹', 'e⁵'],
      answer: 1,
      hint: 'eᵘ is its own derivative; then multiply by the inside\'s derivative.',
      why: 'Outside: eᵘ, with derivative eᵘ. Inside: 5x, with derivative 5. So d/dx e⁵ˣ = 5e⁵ˣ. The power rule does not apply: the x is in the exponent.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ m: pick(rng, [1.5, 2.5, 4]) }),
      text: (v) => `Set k so the tangent to sin(kx) at x = 0 has slope <b>${num(v.m)}</b>, then press Check.`,
      sim: kSim,
      goal: { check: (s, c, v) => near(c.k, v.m) },
      hint: 'By the chain rule the slope at 0 is k × cos 0.',
      solution: (v) => ['d/dx sin(kx) = k·cos(kx)', `At x = 0, cos 0 = 1, so the slope is k: set k = <b>${num(v.m)}</b>`],
    },
  ],
};

export default {
  id: 'calc1-u2',
  title: 'Derivative rules',
  lessons: [trig, product, chain],
};
