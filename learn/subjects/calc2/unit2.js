// Calculus II, Unit 2: substitution, integration by parts, and numerical integration.
import { plot } from '../../js/scene.js';
import { formatValue as num, minus } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against (read from the authors' PreTeXt source).
// Lesson text is our own wording.
const BOOK = 'Boelkins, Active Calculus (2nd ed.)';
const URL = 'https://activecalculus.org/single2e/';

const AXES = { x: 'x', y: 'y' };
const curve = (f, a, b, n = 120) => Array.from({ length: n + 1 }, (_, k) => {
  const x = a + ((b - a) * k) / n;
  return [x, f(x)];
});

// ---- Lesson 1: substitution ----
const g = (x) => 2 * x * Math.cos(x * x);

const substScene = (b) => ({
  x: [-0.15, 2.15], y: [-3, 2], axes: AXES,
  shapes: [
    ...(b > 0 ? [{ type: 'area', points: [[0, 0], ...curve(g, 0, b), [b, 0]], tone: 'accent' }] : []),
    plot(g, 0, 2.1),
    { type: 'line', from: [b, -3], to: [b, 2], tone: 'amber', dash: true, width: 1.5 },
    { type: 'text', at: [2.1, 1.6], text: 'y = 2x cos(x²)', anchor: 'end', tone: 'muted' },
  ],
});

const substitution = {
  id: 'calc2-u2-l1',
  title: 'Substitution',
  sources: [{ title: BOOK, where: '§5.3 Integration by substitution', url: URL }],
  steps: [
    {
      type: 'explain',
      text: 'Substitution runs the chain rule backwards. When an integrand looks like f(g(x))·g′(x), set <b>u = g(x)</b>, so du = g′(x) dx, and the integral becomes ∫f(u) du. In a definite integral, change the limits to u-values too. Here 2x cos(x²) is cos(u)·du with u = x².',
      figure: { kind: 'scene', draw: () => substScene(1) },
    },
    {
      type: 'sim',
      text: 'The shaded region is ∫₀ᵇ 2x cos(x²) dx (area below the axis counts as negative). With u = x², it equals ∫₀^(b²) cos u du = sin(b²). Move b to make the integral <b>as large as it gets</b>: at least 0.99.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'b', label: 'upper limit b', min: 0, max: 2, step: 0.1, value: 0.5, unit: '' }],
        compute: (c) => ({ area: Math.sin(c.b * c.b) }),
        draw: (c) => substScene(c.b),
        readouts: [
          { label: 'u runs from 0 to', unit: '', get: (s, c) => c.b * c.b },
          { label: 'integral sin(b²)', unit: '', get: (s) => s.area },
        ],
      },
      goal: {
        check: (s) => s.area >= 0.99,
        done: 'sin u peaks at u = π/2 ≈ 1.57, so b ≈ √1.57 ≈ 1.25. Past that the curve dips below the axis and the integral falls.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [1, 2, 3]) }),
      text: (v) => `Use u = x² + 1 to find ∫₀^${v.a} 2x(x² + 1)² dx. (A fraction is fine.)`,
      answer: (v) => ((v.a * v.a + 1) ** 3 - 1) / 3,
      unit: '',
      hint: 'du = 2x dx, so the integral is ∫u² du = u³/3. At x = 0, u = 1.',
      solution: (v) => [
        `u = x² + 1 runs from 1 to ${v.a * v.a + 1}`,
        `∫₁^${v.a * v.a + 1} u² du = (${v.a * v.a + 1}³ − 1)/3 = <b>${num(((v.a * v.a + 1) ** 3 - 1) / 3)}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [1, 2, 3]) }),
      text: (v) => `Find ∫₀^${v.a} 2x/(x² + 1) dx, as a decimal.`,
      answer: (v) => Math.log(v.a * v.a + 1),
      unit: '',
      hint: 'With u = x² + 1, du = 2x dx and the integral is ∫du/u = ln u.',
      solution: (v) => [`u = x² + 1 runs from 1 to ${v.a * v.a + 1}`, `ln ${v.a * v.a + 1} − ln 1 = <b>${num(Math.log(v.a * v.a + 1))}</b>`],
    },
    {
      type: 'choice',
      text: 'Which substitution turns ∫cos x · e<sup>sin x</sup> dx into a simple integral?',
      options: ['u = cos x', 'u = sin x', 'u = eˣ', 'u = x'],
      answer: 1,
      hint: 'Look for an inside function whose derivative is also in the integrand.',
      why: 'With u = sin x, du = cos x dx, so the integral is ∫eᵘ du = eᵘ + C = e<sup>sin x</sup> + C.',
    },
    {
      type: 'choice',
      text: 'With u = x² + 1, the integral ∫₀² 2x(x² + 1)² dx becomes ∫u² du from…',
      options: ['u = 0 to u = 2', 'u = 1 to u = 5', 'u = 1 to u = 3', 'u = 0 to u = 4'],
      answer: 1,
      hint: 'Put each x-limit into u = x² + 1.',
      why: 'x = 0 gives u = 1 and x = 2 gives u = 5. Keeping the old limits with the new variable is a common slip.',
    },
  ],
};

// ---- Lesson 2: integration by parts ----
// The curve (u, v) = (t, e^(t/2)) for t in [0, b].
const vOf = (t) => Math.exp(t / 2);
export const partsAreas = (b) => {
  const under = 2 * (vOf(b) - 1); // ∫v du
  const rect = b * vOf(b); // uv at b, minus uv at 0 (which is 0)
  return { under, left: rect - under, rect };
};

const partsScene = (b) => {
  const top = vOf(b);
  const pts = curve(vOf, 0, b, 60);
  const labels = b >= 2 ? [
    { type: 'text', at: [b / 2, 0.45], text: '∫v du', anchor: 'middle' },
    { type: 'text', at: [b * 0.25, 1 + 0.72 * (top - 1)], text: '∫u dv', anchor: 'middle', tone: 'amber' },
  ] : [];
  return {
    x: [-0.3, 4.4], y: [-0.5, 8], axes: { x: 'u', y: 'v' },
    shapes: [
      { type: 'area', points: [[0, 0], ...pts, [b, 0]], tone: 'accent' },
      { type: 'area', points: [[0, 1], ...pts, [0, top]], tone: 'amber' },
      plot(vOf, 0, 4.2, { tone: 'muted', width: 1.5 }),
      { type: 'line', from: [0, top], to: [b, top], tone: 'ink', dash: true, width: 1 },
      { type: 'line', from: [b, 0], to: [b, top], tone: 'ink', dash: true, width: 1 },
      ...labels,
    ],
  };
};

const parts = {
  id: 'calc2-u2-l2',
  title: 'Integration by parts',
  sources: [{ title: BOOK, where: '§5.4 Integration by parts', url: URL }],
  steps: [
    {
      type: 'explain',
      text: 'Integration by parts runs the product rule backwards. From (uv)′ = u·v′ + v·u′ we get <b>∫u dv = uv − ∫v du</b>. Pick u so that du is simpler than u, and dv so that v is easy to find. In the picture, the curve goes from (0, 1) to (b, e^(b/2)): the blue area is ∫v du, the orange one is ∫u dv, and together they fill the dashed rectangle uv.',
      figure: { kind: 'scene', draw: () => partsScene(2) },
    },
    {
      type: 'sim',
      text: 'Here u = t and v = e^(t/2), for t from 0 to b. Grow b until the orange area <b>∫u dv</b> is bigger than the blue area <b>∫v du</b>.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'b', label: 'end b', min: 0.2, max: 4, step: 0.2, value: 1, unit: '' }],
        compute: (c) => partsAreas(c.b),
        draw: (c) => partsScene(c.b),
        readouts: [
          { label: '∫v du (blue)', unit: '', get: (s) => s.under },
          { label: '∫u dv (orange)', unit: '', get: (s) => s.left },
          { label: 'uv', unit: '', get: (s) => s.rect },
        ],
      },
      goal: {
        check: (s) => s.left > s.under,
        done: 'Whatever b is, the two areas add up to uv: that is the parts formula, ∫u dv + ∫v du = uv.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [1, 2, 3]) }),
      text: (v) => `Find ∫₀^${v.a} x·e^(x/2) dx, as a decimal.`,
      answer: (v) => (2 * v.a - 4) * Math.exp(v.a / 2) + 4,
      unit: '',
      hint: 'Take u = x and dv = e^(x/2) dx, so du = dx and v = 2e^(x/2).',
      solution: (v) => [
        'u = x, dv = e^(x/2) dx, so du = dx and v = 2e^(x/2)',
        `∫ = [2x·e^(x/2)]₀^${v.a} − ∫₀^${v.a} 2e^(x/2) dx = [(2x − 4)e^(x/2)]₀^${v.a}`,
        `= ${minus(2 * v.a - 4)} × e^${num(v.a / 2)} + 4 = <b>${num((2 * v.a - 4) * Math.exp(v.a / 2) + 4)}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [2, 3]) }),
      text: (v) => `Find ∫₁^${v.a} x³ ln x dx, as a decimal.`,
      answer: (v) => (v.a ** 4 * Math.log(v.a)) / 4 - (v.a ** 4 - 1) / 16,
      unit: '',
      hint: 'Let u = ln x (its derivative 1/x is simpler) and dv = x³ dx, so v = x⁴/4.',
      solution: (v) => [
        'u = ln x, dv = x³ dx, so du = dx/x and v = x⁴/4',
        `∫ = [x⁴ ln x/4]₁^${v.a} − ∫₁^${v.a} x³/4 dx = ${v.a ** 4} ln ${v.a}/4 − (${v.a ** 4} − 1)/16`,
        `= <b>${num((v.a ** 4 * Math.log(v.a)) / 4 - (v.a ** 4 - 1) / 16)}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'For ∫x cos(5x) dx, which choice makes integration by parts work?',
      options: ['u = x, dv = cos(5x) dx', 'u = cos(5x), dv = x dx', 'u = x cos(5x), dv = dx', 'Parts cannot do this one'],
      answer: 0,
      hint: 'You want ∫v du to be easier than what you started with.',
      why: 'With u = x, du = dx and v = sin(5x)/5, leaving ∫sin(5x)/5 dx, which is easy. The other way round turns x into x²/2 and makes things worse.',
    },
    {
      type: 'choice',
      text: 'Integration by parts undoes which differentiation rule?',
      options: ['The chain rule', 'The product rule', 'The quotient rule', 'The power rule'],
      answer: 1,
      hint: 'Which rule has a u·v′ + v·u′ in it?',
      why: '(uv)′ = u·v′ + v·u′. Integrate both sides and rearrange to get ∫u dv = uv − ∫v du. Substitution is the one that undoes the chain rule.',
    },
  ],
};

// ---- Lesson 3: numerical integration ----
export function trapezoid(f, a, b, n) {
  const h = (b - a) / n;
  let s = (f(a) + f(b)) / 2;
  for (let k = 1; k < n; k++) s += f(a + k * h);
  return s * h;
}
export function midpoint(f, a, b, n) {
  const h = (b - a) / n;
  let s = 0;
  for (let k = 0; k < n; k++) s += f(a + (k + 0.5) * h);
  return s * h;
}
export const simpson = (T, M) => (2 * M + T) / 3;

const inv = (x) => 1 / x;
const EXACT = Math.LN2; // ∫₁² dx/x
const estimate = (mid, n) => (mid ? midpoint : trapezoid)(inv, 1, 2, n);
export const ruleError = (mid, n) => Math.abs(estimate(mid, n) - EXACT);
export const GOAL_ERR = 0.003;
export const NUMINT_TASKS = [
  { mid: false, err: 0.01 },
  { mid: true, err: 0.01 },
  { mid: false, err: 0.003 },
  { mid: true, err: 0.003 },
];
const fewest = (v) => {
  let n = 1;
  while (ruleError(v.mid, n) >= v.err) n++;
  return n;
};
const ruleName = (mid) => (mid ? 'midpoint rule' : 'trapezoid rule');

const numintScene = (mid, n) => {
  const h = 1 / n;
  const strips = Array.from({ length: n }, (_, k) => {
    const x0 = 1 + k * h, x1 = x0 + h;
    return mid
      ? { type: 'rect', from: [x0, 0], to: [x1, inv(x0 + h / 2)], tone: 'amber' }
      : { type: 'area', points: [[x0, 0], [x0, inv(x0)], [x1, inv(x1)], [x1, 0]], tone: 'amber' };
  });
  return {
    x: [0.8, 2.2], y: [-0.05, 1.15], axes: AXES,
    shapes: [...strips, plot(inv, 0.85, 2.2), { type: 'text', at: [2.15, 1.05], text: 'y = 1/x', anchor: 'end', tone: 'muted' }],
  };
};

const numintSim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 'mid', label: 'Midpoint rule', value: false },
    { id: 'n', label: 'subintervals n', min: 1, max: 12, step: 1, value: 1, unit: '' },
  ],
  compute: (c) => ({ est: estimate(c.mid, c.n), err: ruleError(c.mid, c.n) }),
  draw: (c) => numintScene(c.mid, c.n),
  readouts: [
    { label: 'estimate', unit: '', get: (s) => s.est },
    { label: 'exact ln 2', unit: '', get: () => EXACT },
    { label: 'error', unit: '', get: (s) => s.err },
  ],
};

const Q = (x) => x * x + 1;
const SIMPSON_SETS = [
  { n: 4, T: 0.6970, M: 0.6912 },
  { n: 2, T: 2.25, M: 1.875 },
  { n: 3, T: 10.5, M: 9.6 },
];

const numerical = {
  id: 'calc2-u2-l3',
  title: 'Numerical integration',
  sources: [{ title: BOOK, where: '§5.6 Numerical integration', url: URL }],
  steps: [
    {
      type: 'explain',
      text: 'Many integrals have no formula you can write down, so we estimate them. Split [a, b] into n strips of width Δx. The <b>trapezoid rule</b> T<sub>n</sub> tops each strip with the straight line between its ends. The <b>midpoint rule</b> M<sub>n</sub> uses a rectangle as tall as the curve at the strip\'s middle. More strips, smaller error.',
      figure: { kind: 'scene', draw: () => numintScene(false, 3) },
    },
    {
      type: 'sim',
      text: 'Estimate ∫₁² dx/x, whose exact value is ln 2. The switch picks the midpoint rule (off, it uses the trapezoid rule). Switch rules and add strips until the <b>error is under 0.003</b>.',
      sim: numintSim,
      goal: {
        check: (s) => s.err < GOAL_ERR,
        done: 'The midpoint rule gets there with 4 strips; the trapezoid rule needs 5. For the same n, the midpoint error is about half the trapezoid error.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ mid: pick(rng, [false, true]), n: pick(rng, [2, 4]) }),
      text: (v) => `Estimate ∫₀² (x² + 1) dx with the ${ruleName(v.mid)} and n = ${v.n}.`,
      answer: (v) => (v.mid ? midpoint : trapezoid)(Q, 0, 2, v.n),
      unit: '',
      hint: (v) => (v.mid ? 'Δx = 2/n. Add f at each strip\'s middle, then multiply by Δx.' : 'Δx = 2/n. Add the end values once and the inside values twice, then multiply by Δx/2.'),
      solution: (v) => {
        const h = 2 / v.n;
        const xs = v.mid ? Array.from({ length: v.n }, (_, k) => (k + 0.5) * h) : Array.from({ length: v.n + 1 }, (_, k) => k * h);
        const vals = xs.map((x) => `f(${num(x)}) = ${num(Q(x))}`).join(', ');
        const r = (v.mid ? midpoint : trapezoid)(Q, 0, 2, v.n);
        return [`Δx = ${num(h)}; ${vals}`, v.mid ? `M = Δx × (sum of the middles) = <b>${num(r)}</b>` : `T = Δx/2 × (ends + 2 × insides) = <b>${num(r)}</b>`];
      },
    },
    {
      type: 'explain',
      text: 'When f is <b>concave up</b>, each trapezoid\'s top lies above the curve, so T<sub>n</sub> overestimates, while M<sub>n</sub> underestimates. When f is concave down, the other way round. The midpoint error is about half the trapezoid error and of opposite sign, so the weighted average <b>S<sub>2n</sub> = (2M<sub>n</sub> + T<sub>n</sub>)/3</b>, which is Simpson\'s rule, cancels most of it. Simpson\'s rule is exact for quadratics and cubics.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SIMPSON_SETS),
      text: (v) => `For some integral, T<sub>${v.n}</sub> = ${v.T} and M<sub>${v.n}</sub> = ${v.M}. What is Simpson's estimate S<sub>${2 * v.n}</sub>?`,
      answer: (v) => simpson(v.T, v.M),
      unit: '',
      hint: 'S₂ₙ = (2Mₙ + Tₙ)/3.',
      solution: (v) => [`S = (2 × ${v.M} + ${v.T})/3`, `= <b>${num(simpson(v.T, v.M))}</b>`],
    },
    {
      type: 'choice',
      text: 'f is concave up on [a, b]. What do the trapezoid and midpoint rules do?',
      options: ['Both overestimate', 'T overestimates and M underestimates', 'T underestimates and M overestimates', 'Both are exact'],
      answer: 1,
      hint: 'Picture a chord across a bowl-shaped curve.',
      why: 'A chord across a concave-up curve sits above it, so T is too big. The midpoint rectangle has the same area as a tangent-line trapezoid, and tangent lines sit below a concave-up curve, so M is too small.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, NUMINT_TASKS),
      text: (v) => `Using the <b>${ruleName(v.mid)}</b>, find the <b>fewest</b> subintervals that bring the error under ${v.err}, then press Check.`,
      sim: numintSim,
      goal: { check: (s, c, v) => c.mid === v.mid && c.n === fewest(v) },
      hint: 'Set the rule first, then step n up one at a time and watch the error.',
      solution: (v) => {
        const n = fewest(v);
        return [`${ruleName(v.mid)}: n = ${n - 1} gives error ${num(ruleError(v.mid, n - 1))}`, `n = ${n} gives ${num(ruleError(v.mid, n))}, under ${v.err}: <b>n = ${n}</b>`];
      },
    },
  ],
};

export default {
  id: 'calc2-u2',
  title: 'Integration techniques',
  lessons: [substitution, parts, numerical],
};
