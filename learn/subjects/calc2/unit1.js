// Calculus II, Unit 1: Riemann sums, the fundamental theorem, geometric series.
import { plot } from '../../js/scene.js';
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const BOOK = 'OpenStax, Calculus Vol. 2';
const URL = 'https://openstax.org/books/calculus-volume-2/pages/';

const near = (a, b) => Math.abs(a - b) < 1e-6;
const sq = (x) => x * x;

// ---- Lesson 1: Riemann sums of x² on [0, 2] ----
const EXACT = 8 / 3;

function riemann(n, right) {
  const dx = 2 / n;
  let sum = 0;
  const rects = [];
  for (let k = 0; k < n; k++) {
    const x0 = k * dx, height = sq(right ? x0 + dx : x0);
    sum += height * dx;
    rects.push({ type: 'rect', from: [x0, 0], to: [x0 + dx, height], tone: 'amber' });
  }
  return { sum, rects };
}

const riemannScene = (rects) => ({
  x: [-0.2, 2.2], y: [-0.4, 4.4], axes: { x: 'x', y: 'y = x²' },
  shapes: [...rects, plot(sq, -0.2, 2.2)],
});

const riemannSums = {
  id: 'calc2-u1-l1',
  title: 'Riemann sums',
  sources: [
    { title: BOOK, where: '§1.1 Approximating Areas', url: `${URL}1-1-approximating-areas` },
    { title: BOOK, where: '§1.2 The Definite Integral', url: `${URL}1-2-the-definite-integral` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'To estimate the area under y = f(x) from a to b, split [a, b] into <b>n</b> strips of width <b>Δx = (b − a)/n</b> and stand a rectangle on each. Its height is f at the strip\'s <b>left</b> or <b>right</b> endpoint. Adding up height × Δx gives a <b>Riemann sum</b>. Here: x² on [0, 2] with n = 4, left endpoints.',
      figure: { kind: 'scene', draw: () => riemannScene(riemann(4, false).rects) },
    },
    {
      type: 'sim',
      text: 'Add rectangles until the sum is <b>within 0.2</b> of the exact area 8/3. Try both endpoint rules.',
      sim: {
        kind: 'scene',
        controls: [
          { id: 'n', label: 'Rectangles n', min: 1, max: 40, step: 1, value: 4, unit: '' },
          { type: 'toggle', id: 'right', label: 'Right endpoints', value: false },
        ],
        compute: (c) => riemann(c.n, c.right),
        draw: (c, v, s) => riemannScene(s.rects),
        readouts: [{ label: 'sum', unit: '', get: (s) => s.sum }, { label: 'exact', unit: '', get: () => EXACT }],
      },
      goal: { check: (s) => Math.abs(s.sum - EXACT) < 0.2, done: 'More, thinner rectangles hug the curve more closely, so the error shrinks.' },
    },
    {
      type: 'choice',
      text: 'f is increasing on [a, b]. The left Riemann sum is…',
      options: ['an underestimate', 'exact', 'an overestimate'],
      answer: 0,
      hint: 'On an increasing function, where is each strip\'s lowest point?',
      why: 'Each left endpoint is the lowest point of its strip, so every rectangle sits under the curve. The left sum is too small.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ b: pick(rng, [2, 4, 6]) }),
      text: (v) => `Find the left Riemann sum of f(x) = x² on [0, ${v.b}] with n = 2.`,
      answer: (v) => v.b ** 3 / 8,
      unit: '',
      hint: 'Δx = (b − a)/n. With left endpoints the heights are f(0) and f(Δx).',
      solution: (v) => [
        `Δx = ${v.b}/2 = ${v.b / 2}`,
        `Sum = Δx·[f(0) + f(${v.b / 2})] = ${v.b / 2} × (0 + ${sq(v.b / 2)}) = <b>${num(v.b ** 3 / 8)}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ c: pick(rng, [1, 2, 3]) }),
      text: (v) => `Find the right Riemann sum of f(x) = ${v.c === 1 ? '' : v.c}x on [0, 4] with n = 4.`,
      answer: (v) => 10 * v.c,
      unit: '',
      hint: 'Δx = 1, and the right endpoints are 1, 2, 3 and 4.',
      solution: (v) => [
        'Δx = (4 − 0)/4 = 1',
        `Sum = 1 × [f(1) + f(2) + f(3) + f(4)] = ${v.c} × (1 + 2 + 3 + 4) = <b>${10 * v.c}</b>`,
      ],
    },
    {
      type: 'explain',
      text: 'For a continuous f, the left and right sums approach the same number as n → ∞. That number is the <b>definite integral</b> ∫<sub>a</sub><sup>b</sup> f(x) dx: the net signed area between the curve and the x-axis.',
    },
  ],
};

// ---- Lesson 2: the fundamental theorem, with f(t) = t ----
const areaScene = (x, max) => ({
  x: [-0.2, max], y: [-0.2, max], axes: { x: 't', y: 'f(t) = t' },
  shapes: [
    { type: 'area', points: [[0, 0], [x, x], [x, 0]], tone: 'amber' },
    plot((t) => t, -0.2, max),
    { type: 'circle', at: [x, x] },
    { type: 'line', from: [x, 0], to: [x, x], tone: 'amber', width: 2 },
  ],
});

const ftc = {
  id: 'calc2-u1-l2',
  title: 'The fundamental theorem',
  sources: [
    { title: BOOK, where: '§1.3 The Fundamental Theorem of Calculus', url: `${URL}1-3-the-fundamental-theorem-of-calculus` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Fix the left end at 0 and let the right end move. The <b>area function</b> A(x) = ∫<sub>0</sub><sup>x</sup> f(t) dt is the area under f from 0 to x. Here f(t) = t, shaded from 0 to 2.',
      figure: { kind: 'scene', draw: () => areaScene(2, 3.3) },
    },
    {
      type: 'sim',
      text: 'Move x until the shaded area is exactly <b>2</b>.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'x', label: 'x', min: 0, max: 3, step: 0.1, value: 1, unit: '' }],
        compute: (c) => ({ A: sq(c.x) / 2 }),
        draw: (c) => areaScene(c.x, 3.3),
        readouts: [{ label: 'A(x)', unit: '', get: (s) => s.A }, { label: 'f(x)', unit: '', get: (s, c) => c.x }],
      },
      goal: { check: (s) => near(s.A, 2), done: 'A(x) = x²/2 here. Notice that each time x grows a little, A grows at the rate f(x).' },
    },
    {
      type: 'choice',
      text: 'A(x) = ∫<sub>0</sub><sup>x</sup> f(t) dt, with f continuous. What is A′(x)?',
      options: ['f(x)', 'f′(x)', 'A(x)/x', '0'],
      answer: 0,
      hint: 'In the sim, A(x) = x²/2 and f(x) = x. Differentiate A.',
      why: 'The fundamental theorem, part 1: the area function\'s rate of change is the height of the curve at x, so A′(x) = f(x).',
    },
    {
      type: 'explain',
      text: '<b>Fundamental theorem, part 2:</b> if F is any antiderivative of a continuous f (F′ = f), then ∫<sub>a</sub><sup>b</sup> f(x) dx = F(b) − F(a). For example, F(x) = x³/3 gives ∫<sub>0</sub><sup>2</sup> x² dx = 8/3, the number the Riemann sums were closing in on.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ b: pick(rng, [1, 2, 3, 4]) }),
      text: (v) => `Evaluate ∫<sub>0</sub><sup>${v.b}</sup> x² dx.`,
      answer: (v) => v.b ** 3 / 3,
      unit: '',
      hint: 'An antiderivative of x² is x³/3.',
      solution: (v) => [`F(x) = x³/3`, `F(${v.b}) − F(0) = ${v.b ** 3}/3 − 0 = <b>${num(v.b ** 3 / 3)}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [0, 1]), b: pick(rng, [2, 3, 4]), c: pick(rng, [1, 2, 3]) }),
      text: (v) => `Evaluate ∫<sub>${v.a}</sub><sup>${v.b}</sup> (2x + ${v.c}) dx.`,
      answer: (v) => sq(v.b) - sq(v.a) + v.c * (v.b - v.a),
      unit: '',
      hint: (v) => `An antiderivative of 2x + ${v.c} is x² + ${v.c}x.`,
      solution: (v) => {
        const F = (x) => sq(x) + v.c * x;
        return [`F(x) = x² + ${v.c}x`, `F(${v.b}) − F(${v.a}) = ${F(v.b)} − ${F(v.a)} = <b>${F(v.b) - F(v.a)}</b>`];
      },
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ T: pick(rng, [2, 4.5, 8]) }),
      text: (v) => `f(t) = t. Set x so that ∫<sub>0</sub><sup>x</sup> t dt = <b>${num(v.T)}</b>, then press Check.`,
      sim: {
        kind: 'scene',
        controls: [{ id: 'x', label: 'x', min: 0, max: 5, step: 0.5, value: 1, unit: '' }],
        compute: (c) => ({ A: sq(c.x) / 2 }),
        draw: (c) => areaScene(c.x, 5.5),
        readouts: [{ label: 'x', unit: '', get: (s, c) => c.x }],
      },
      goal: { check: (s, c, v) => near(s.A, v.T) },
      hint: 'The area is x²/2. Solve x²/2 = target.',
      solution: (v) => [`x²/2 = ${num(v.T)}`, `x² = ${num(2 * v.T)}, so x = <b>${num(Math.sqrt(2 * v.T))}</b>`],
    },
  ],
};

// ---- Lesson 3: geometric series ----
const partial = (r, N) => (r === 1 ? N : (1 - r ** N) / (1 - r)); // 1 + r + … + r^(N−1)

function numberLine(N) {
  const shapes = [{ type: 'line', from: [0, 0], to: [2.2, 0], tone: 'muted', width: 1.5 }];
  for (const t of [0, 1, 2]) {
    shapes.push({ type: 'line', from: [t, -0.12], to: [t, 0.12], tone: 'muted', width: 1.5 });
    shapes.push({ type: 'text', at: [t, -0.85], text: String(t), anchor: 'middle', tone: 'muted' });
  }
  for (let k = 0; k < N; k++) {
    shapes.push({ type: 'rect', from: [partial(0.5, k), -0.3], to: [partial(0.5, k + 1), 0.3], tone: k % 2 ? 'amber' : 'accent' });
  }
  shapes.push({ type: 'line', from: [2, -0.5], to: [2, 0.6], tone: 'right', dash: true, width: 2 });
  shapes.push({ type: 'text', at: [0, 0.55], text: `S = ${Number(partial(0.5, N).toFixed(4))}` }); // 4 decimals: 1.9995, not a rounded 2
  return { x: [-0.15, 2.3], y: [-1.1, 0.9], aspect: 2.2, axes: null, shapes };
}

const seriesScene = (r, target) => {
  const shapes = [
    { type: 'line', from: [0, target], to: [16, target], tone: 'amber', width: 1.5 },
    { type: 'line', from: [0, 1 / (1 - r)], to: [16, 1 / (1 - r)], tone: 'right', dash: true, width: 2 },
  ];
  for (let n = 1; n <= 15; n++) shapes.push({ type: 'circle', at: [n, partial(r, n)], r: 4 });
  // Scale to the target so that one step of r away from the answer shows as a clear gap.
  return { x: [0, 16], y: [0, Math.max(2.5, 2.1 * target)], axes: { x: 'n', y: 'Sₙ' }, shapes };
};

const geometric = {
  id: 'calc2-u1-l3',
  title: 'Geometric series',
  sources: [
    { title: BOOK, where: '§5.2 Infinite Series', url: `${URL}5-2-infinite-series` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>geometric series</b> a + ar + ar² + ar³ + … multiplies by the same ratio r each time. Its <b>partial sum</b> S<sub>N</sub> adds the first N terms. If |r| &lt; 1 the partial sums approach <b>a/(1 − r)</b> and the series converges to that sum. If |r| ≥ 1 it diverges.',
    },
    {
      type: 'sim',
      text: '1 + ½ + ¼ + ⅛ + … Add terms one at a time, laid end to end, until the total is <b>within 0.05 of 2</b>.',
      sim: {
        kind: 'scene',
        controls: [{ type: 'step', id: 'N', label: 'Terms', button: '＋ Add a term', value: 1, max: 12 }],
        compute: (c) => ({ S: partial(0.5, c.N) }),
        draw: (c) => numberLine(c.N),
        readouts: [{ label: 'gap to 2', unit: '', get: (s) => 2 - s.S }], // S itself is on the picture to 4 decimals
      },
      goal: { check: (s) => 2 - s.S < 0.05, done: 'Each term covers half of the gap that is left, so the total never passes 2 but gets as close as you like: 1/(1 − ½) = 2.' },
    },
    {
      type: 'choice',
      text: 'What is 1 + ⅓ + ⅑ + 1/27 + …?',
      options: ['3/2', '3', '2', 'It diverges'],
      answer: 0,
      hint: 'a = 1 and r = 1/3. Use a/(1 − r).',
      why: '1/(1 − ⅓) = 1/(⅔) = 3/2.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ T: pick(rng, [2, 5, 1.25, 2.5]) }),
      text: (v) => `The dots are the partial sums of 1 + r + r² + …, and the dashed green line is the sum they close in on. Choose r so that the series adds up to <b>${num(v.T)}</b> (the solid orange line), then press Check.`,
      sim: {
        kind: 'scene',
        controls: [{ id: 'r', label: 'ratio r', min: -0.9, max: 0.9, step: 0.1, value: 0, unit: '' }],
        draw: (c, v) => seriesScene(c.r, v.T),
        readouts: [{ label: 'r', unit: '', get: (s, c) => c.r }],
      },
      goal: { check: (s, c, v) => near(1 / (1 - c.r), v.T) },
      hint: 'The sum is 1/(1 − r). Solve 1/(1 − r) = target.',
      solution: (v) => [`1/(1 − r) = ${num(v.T)}`, `1 − r = ${num(1 / v.T)}, so r = <b>${num(1 - 1 / v.T)}</b>`],
    },
    {
      type: 'choice',
      text: 'Does 1 + 2 + 4 + 8 + … converge?',
      options: ['No, it diverges', 'Yes, to 15', 'Yes, to −1'],
      answer: 0,
      hint: 'What is r? Does a/(1 − r) apply?',
      why: 'r = 2, so |r| ≥ 1 and the partial sums grow without bound. Plugging into a/(1 − r) would give −1, but that formula only holds for |r| &lt; 1.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [2, 3, 4, 6]), d: pick(rng, [2, 3, 4]) }),
      text: (v) => `Find the sum of ${v.a} + ${v.a}·(1/${v.d}) + ${v.a}·(1/${v.d})² + ${v.a}·(1/${v.d})³ + …`,
      answer: (v) => v.a / (1 - 1 / v.d),
      unit: '',
      hint: 'a is the first term and r is the ratio. Use a/(1 − r).',
      solution: (v) => [
        `a = ${v.a}, r = 1/${v.d}`,
        `${v.a}/(1 − 1/${v.d}) = ${v.a}/(${v.d - 1}/${v.d}) = <b>${num(v.a / (1 - 1 / v.d))}</b>`,
      ],
    },
  ],
};

export default { id: 'calc2-u1', title: 'Integrals & series', lessons: [riemannSums, ftc, geometric] };
