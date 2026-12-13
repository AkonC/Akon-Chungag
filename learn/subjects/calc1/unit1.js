// Calculus I, Unit 1: limits, the derivative as a slope, the power rule.
import { plot } from '../../js/scene.js';
import { formatValue as num, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const BOOK = 'OpenStax, Calculus Vol. 1';
const URL = 'https://openstax.org/books/calculus-volume-1/pages/';

const near = (a, b) => Math.abs(a - b) < 1e-6;
const sq = (x) => x * x;
const AXES = { x: 'x', y: 'y' };

// ---- Lesson 1: limits ----
const hole = (x) => (x * x - 1) / (x - 1); // equals x + 1 except at x = 1, where it is undefined
const sign = (x) => Math.abs(x) / x;

const holeScene = (extra = []) => ({
  x: [-1, 3], y: [-0.5, 4.5], axes: AXES,
  shapes: [plot(hole, -1, 3), { type: 'circle', at: [1, 2], hollow: true }, ...extra],
});

const limits = {
  id: 'calc1-u1-l1',
  title: 'Limits',
  sources: [
    { title: BOOK, where: '§2.2 The Limit of a Function', url: `${URL}2-2-the-limit-of-a-function` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'The <b>limit</b> of f(x) as x approaches a, written lim<sub>x→a</sub> f(x), is the value f(x) gets close to as x gets close to a from both sides. What happens <i>at</i> x = a doesn\'t matter: f(a) can be different, or not defined at all. Here f(x) = (x² − 1)/(x − 1) has a hole at x = 1.',
      figure: { kind: 'scene', draw: () => holeScene() },
    },
    {
      type: 'sim',
      text: 'Slide x towards 1 and watch f(x). Get <b>within 0.1 of x = 1</b> without landing on it.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'x', label: 'x', min: 0, max: 2, step: 0.05, value: 0, unit: '' }],
        compute: (c) => ({ y: hole(c.x) }),
        draw: (c, v, s) => holeScene([
          { type: 'line', from: [c.x, -0.5], to: [c.x, 4.5], dash: true, tone: 'muted', width: 1.5 },
          ...(Number.isFinite(s.y) ? [{ type: 'circle', at: [c.x, s.y], tone: 'amber' }] : []),
        ]),
        readouts: [{ label: 'x', unit: '', get: (s, c) => c.x }, { label: 'f(x)', unit: '', get: (s) => s.y }],
      },
      goal: {
        check: (s, c) => Math.abs(c.x - 1) > 1e-9 && Math.abs(c.x - 1) <= 0.1 + 1e-9,
        done: 'As x closes in on 1, f(x) closes in on 2, even though f(1) is undefined.',
      },
    },
    {
      type: 'choice',
      text: 'What is lim<sub>x→1</sub> (x² − 1)/(x − 1)?',
      options: ['0', '1', '2', 'It does not exist'],
      answer: 2,
      hint: 'Factor the top: x² − 1 = (x − 1)(x + 1).',
      why: 'For x ≠ 1 the fraction equals x + 1, which gets close to 2 as x gets close to 1. The hole at x = 1 doesn\'t change the limit.',
    },
    {
      type: 'explain',
      text: 'A limit exists only if the <b>one-sided limits</b> agree. For f(x) = |x|/x, f(x) = −1 for every x &lt; 0 and +1 for every x &gt; 0: the left-hand limit at 0 is −1 and the right-hand limit is 1.',
      figure: {
        kind: 'scene',
        draw: () => ({
          x: [-2, 2], y: [-1.75, 1.75], axes: AXES,
          shapes: [
            { type: 'line', from: [-2, -1], to: [0, -1] },
            { type: 'line', from: [0, 1], to: [2, 1] },
            { type: 'circle', at: [0, -1], hollow: true },
            { type: 'circle', at: [0, 1], hollow: true },
          ],
        }),
      },
    },
    {
      type: 'choice',
      text: 'What is lim<sub>x→0</sub> |x|/x?',
      options: ['−1', '0', '1', 'It does not exist'],
      answer: 3,
      hint: 'Compare what happens just left of 0 with just right of 0.',
      why: 'From the left f(x) stays at −1, from the right it stays at 1. The one-sided limits differ, so the limit does not exist.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [1, 2, 3, 4]) }),
      text: (v) => `Find lim<sub>x→${v.a}</sub> (x² − ${v.a * v.a})/(x − ${v.a}).`,
      answer: (v) => 2 * v.a,
      unit: '',
      hint: (v) => `Factor the top: x² − ${v.a * v.a} = (x − ${v.a})(x + ${v.a}).`,
      solution: (v) => [
        `For x ≠ ${v.a}: (x² − ${v.a * v.a})/(x − ${v.a}) = x + ${v.a}`,
        `As x → ${v.a}, x + ${v.a} → <b>${2 * v.a}</b>`,
      ],
    },
  ],
};

// ---- Lesson 2: the derivative as a slope ----
const PARABOLA = { x: [-1, 3.5], y: [-1, 10], axes: AXES };

// The straight line through (x0, y0) with slope m, drawn across the whole view.
const lineThrough = (x0, y0, m, [xa, xb], style = {}) =>
  ({ type: 'line', from: [xa, y0 + m * (xa - x0)], to: [xb, y0 + m * (xb - x0)], ...style });

const secantScene = (a, h) => {
  const m = (sq(a + h) - sq(a)) / h;
  return {
    ...PARABOLA,
    shapes: [
      lineThrough(a, sq(a), 2 * a, PARABOLA.x, { tone: 'muted', dash: true, width: 1.5 }),
      plot(sq, -1, 3.5),
      lineThrough(a, sq(a), m, PARABOLA.x, { tone: 'amber' }),
      { type: 'circle', at: [a, sq(a)] },
      { type: 'circle', at: [a + h, sq(a + h)], tone: 'amber' },
    ],
  };
};

const derivative = {
  id: 'calc1-u1-l2',
  title: 'The derivative as a slope',
  sources: [
    { title: BOOK, where: '§3.1 Defining the Derivative', url: `${URL}3-1-defining-the-derivative` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>secant line</b> joins two points on a curve. Through (a, f(a)) and (a + h, f(a + h)) its slope is <b>[f(a + h) − f(a)] / h</b>. As h shrinks towards 0, the secant turns into the <b>tangent line</b> at a, and its slope becomes the <b>derivative</b> f′(a). Here f(x) = x², with the secant from x = 1 to x = 2.',
      figure: { kind: 'scene', draw: () => secantScene(1, 1) },
    },
    {
      type: 'sim',
      text: 'f(x) = x² and a = 1. Shrink h until the secant slope is <b>2.2 or less</b>. The dashed line is the tangent at x = 1.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'h', label: 'h', min: 0.1, max: 2, step: 0.1, value: 2, unit: '' }],
        compute: (c) => ({ m: (sq(1 + c.h) - 1) / c.h }),
        draw: (c) => secantScene(1, c.h),
        readouts: [{ label: 'h', unit: '', get: (s, c) => c.h }, { label: 'secant slope', unit: '', get: (s) => s.m }],
      },
      goal: { check: (s) => s.m <= 2.2 + 1e-9, done: 'The slope is 2 + h here, so as h → 0 it heads for 2: the slope of the tangent.' },
    },
    {
      type: 'choice',
      text: 'What is the slope of the tangent line to y = x² at x = 1?',
      options: ['1', '2', '3', '4'],
      answer: 1,
      hint: 'The secant slope was 2 + h. What does it approach as h → 0?',
      why: '[(1 + h)² − 1]/h = (2h + h²)/h = 2 + h, which approaches 2 as h → 0.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ a: pick(rng, [-1, 0.5, 1.5, 2]) }),
      text: (v) => `Turn the line through (${num(v.a)}, ${num(sq(v.a))}) until it is the <b>tangent</b> to y = x² there, then press Check.`,
      sim: {
        kind: 'scene',
        controls: [{ id: 'm', label: 'slope m', min: -4, max: 4, step: 0.25, value: 0, unit: '' }],
        draw: (c, v) => ({
          x: [-3, 3], y: [-3, 9], axes: AXES,
          shapes: [plot(sq, -3, 3), lineThrough(v.a, sq(v.a), c.m, [-3, 3], { tone: 'amber' }), { type: 'circle', at: [v.a, sq(v.a)], tone: 'amber' }],
        }),
        readouts: [{ label: 'm', unit: '', get: (s, c) => c.m }],
      },
      goal: { check: (s, c, v) => near(c.m, 2 * v.a) },
      hint: 'Line it up so it touches the curve at the point without cutting through it.',
      solution: (v) => [`For f(x) = x², f′(a) = 2a`, `f′(${num(v.a)}) = 2 × ${paren(num(v.a))} = <b>${num(2 * v.a)}</b>`],
    },
    {
      type: 'explain',
      text: 'That limit is the definition of the derivative: <b>f′(a) = lim<sub>h→0</sub> [f(a + h) − f(a)] / h</b>, when the limit exists. It is the slope of the tangent line at x = a, and the instantaneous rate of change of f there.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [1, 2, 3, 4]) }),
      text: (v) => `What is the slope of the secant line of f(x) = x² from x = ${v.a} to x = ${v.a + 1}?`,
      answer: (v) => 2 * v.a + 1,
      unit: '',
      hint: 'Slope = rise / run = [f(b) − f(a)] / (b − a).',
      solution: (v) => [
        `[f(${v.a + 1}) − f(${v.a})] / (${v.a + 1} − ${v.a})`,
        `= (${sq(v.a + 1)} − ${sq(v.a)}) / 1 = <b>${2 * v.a + 1}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [2, 3, 4, 5]) }),
      text: (v) => `f(x) = x² + 3x. Use the definition to find f′(${v.a}).`,
      answer: (v) => 2 * v.a + 3,
      unit: '',
      hint: (v) => `Expand f(${v.a} + h) − f(${v.a}), divide by h, then let h → 0.`,
      solution: (v) => [
        `f(${v.a} + h) − f(${v.a}) = (${v.a} + h)² + 3(${v.a} + h) − ${sq(v.a) + 3 * v.a} = ${2 * v.a + 3}h + h²`,
        `Divide by h: ${2 * v.a + 3} + h`,
        `As h → 0: f′(${v.a}) = <b>${2 * v.a + 3}</b>`,
      ],
    },
  ],
};

// ---- Lesson 3: the power rule ----
const cube = (x) => x * x * x;

const powerRule = {
  id: 'calc1-u1-l3',
  title: 'The power rule',
  sources: [
    { title: BOOK, where: '§3.3 Differentiation Rules', url: `${URL}3-3-differentiation-rules` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Working out limits every time is slow, so we use rules. <b>Power rule:</b> d/dx xⁿ = n·xⁿ⁻¹. <b>Constant multiple rule:</b> d/dx [c·f(x)] = c·f′(x). <b>Sum rule:</b> differentiate term by term. And the derivative of a constant is 0.',
    },
    {
      type: 'sim',
      text: 'f(x) = x³, so f′(x) = 3x². Move x until the tangent has <b>slope 3</b>.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'x', label: 'x', min: -2, max: 2, step: 0.1, value: 0, unit: '' }],
        compute: (c) => ({ m: 3 * sq(c.x) }),
        draw: (c, v, s) => ({
          x: [-2.2, 2.2], y: [-8.5, 8.5], axes: AXES,
          shapes: [plot(cube, -2.2, 2.2), lineThrough(c.x, cube(c.x), s.m, [-2.2, 2.2], { tone: 'amber' }), { type: 'circle', at: [c.x, cube(c.x)], tone: 'amber' }],
        }),
        readouts: [{ label: 'x', unit: '', get: (s, c) => c.x }, { label: 'slope', unit: '', get: (s) => s.m }],
      },
      goal: { check: (s) => near(s.m, 3), done: '3x² = 3 at x = 1 and at x = −1: two points with the same slope.' },
    },
    {
      type: 'choice',
      text: 'What is d/dx x⁵?',
      options: ['5x⁴', 'x⁴', '5x⁵', '4x⁵'],
      answer: 0,
      hint: 'Bring the power down in front, then lower the power by one.',
      why: 'Power rule with n = 5: 5·x⁵⁻¹ = 5x⁴.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [2, 3, 4, 5]), a: pick(rng, [1, 2, 3]) }),
      text: (v) => `f(x) = x<sup>${v.n}</sup>. What is f′(${v.a})?`,
      answer: (v) => v.n * v.a ** (v.n - 1),
      unit: '',
      hint: 'Power rule: f′(x) = n·xⁿ⁻¹. Then put in the value of x.',
      solution: (v) => [`f′(x) = ${v.n}x<sup>${v.n - 1}</sup>`, `f′(${v.a}) = ${v.n} × ${v.a}<sup>${v.n - 1}</sup> = <b>${v.n * v.a ** (v.n - 1)}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ c: pick(rng, [2, 3, 4, 5]), n: pick(rng, [2, 3, 4]), a: pick(rng, [1, 2]) }),
      text: (v) => `f(x) = ${v.c}x<sup>${v.n}</sup> + 5x. What is f′(${v.a})?`,
      answer: (v) => v.c * v.n * v.a ** (v.n - 1) + 5,
      unit: '',
      hint: 'Differentiate each term: the constant multiple rule for the first, and d/dx 5x = 5.',
      solution: (v) => [
        `f′(x) = ${v.c * v.n}x<sup>${v.n - 1}</sup> + 5`,
        `f′(${v.a}) = ${v.c * v.n} × ${v.a}<sup>${v.n - 1}</sup> + 5 = <b>${v.c * v.n * v.a ** (v.n - 1) + 5}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'What is d/dx 7?',
      options: ['7', '1', '0', '7x'],
      answer: 2,
      hint: 'y = 7 is a flat line. What is its slope?',
      why: 'A constant never changes, so its graph is a horizontal line with slope 0.',
    },
  ],
};

export default { id: 'calc1-u1', title: 'Limits & derivatives', lessons: [limits, derivative, powerRule] };
