// AI & Machine Learning, Unit 1: fitting a line, gradient descent, a linear classifier.
import { plot } from '../../js/scene.js';
import { formatValue as num, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const BOOK = 'Zhang, Lipton, Li & Smola, Dive into Deep Learning (d2l.ai)';
const URL = 'https://d2l.ai/';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;

// ---- Lesson 1: a model and its loss ----
// y = 2x + 1 at x = 0…5, with the points at x = 1 and x = 4 moved up and down by 0.5.
export const FIT_POINTS = [[0, 1], [1, 3.5], [2, 5], [3, 7], [4, 8.5], [5, 11]];
// Mean squared-error loss L = (1/n) Σ ½(ŷ − y)² of the line ŷ = w·x + b.
export const lineLoss = (w, b, pts) => pts.reduce((sum, [x, y]) => sum + 0.5 * (w * x + b - y) ** 2, 0) / pts.length;
// L(2, 1) ≈ 0.042; the next best setting on the sliders' grid has L ≈ 0.073.
export const FIT_GOAL = 0.05;

const linePts = (w, b) => [0, 1, 2, 3, 4, 5].map((x) => [x, w * x + b]);

function fitScene(w, b, pts) {
  return {
    x: [-0.5, 5.5], y: [-3, 15], axes: { x: 'x', y: 'y' },
    shapes: [
      plot((x) => w * x + b, -0.5, 5.5, { n: 2, tone: 'accent' }),
      ...pts.map(([x, y]) => ({ type: 'line', from: [x, y], to: [x, w * x + b], tone: 'wrong', dash: true })),
      ...pts.map(([x, y]) => ({ type: 'circle', at: [x, y], tone: 'amber' })),
    ],
  };
}

const fitSim = (pts) => ({
  kind: 'scene',
  controls: [
    { id: 'w', label: 'weight w', min: -1, max: 4, step: 0.25, value: 0.5, unit: '' },
    { id: 'b', label: 'bias b', min: -2, max: 4, step: 0.25, value: 0, unit: '' },
  ],
  compute: (c, v) => ({ L: lineLoss(c.w, c.b, pts(v)) }),
  draw: (c, v) => fitScene(c.w, c.b, pts(v)),
  readouts: [{ label: 'loss L', unit: '', get: (s) => s.L }],
});

const LINES = [[1, 2], [-0.5, 3], [3, -1]];
const PAIRS = [[5, 4], [2.5, 4.5], [7, 3], [5, 4.5], [2.5, 3], [7, 4]];

const fitLine = {
  id: 'ai-u1-l1',
  title: 'Fitting a line',
  sources: [
    { title: BOOK, where: '§2.1 Linear Regression (the model and the loss)', url: `${URL}chapter_linear-regression/linear-regression.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A machine-learning <b>model</b> maps an input x to a prediction ŷ. The simplest is a straight line, ŷ = w·x + b, where w is a <b>weight</b> and b a <b>bias</b>. <b>Learning</b> means choosing w and b so that the model fits examples (x, y). To score a choice we use a <b>loss</b>: for one example the squared error l = ½(ŷ − y)², and over the whole data set its average, L. Smaller is better, and L = 0 means every prediction is exact.',
    },
    {
      type: 'sim',
      text: 'Six examples (dots). The dashed lines are the errors ŷ − y. Move the weight and bias until the loss is <b>below 0.05</b>.',
      sim: fitSim(() => FIT_POINTS),
      goal: { check: (s) => s.L < FIT_GOAL, done: 'w = 2, b = 1: the line y = 2x + 1. Two dots sit 0.5 off it, so L can\'t reach 0: L = ½(0.5² + 0.5²)/6 ≈ 0.042. Training a model is this search, done automatically for millions of weights.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ w: pick(rng, [2, 3, -1]), b: pick(rng, [1, 0.5]), x: pick(rng, [2, 4]) }),
      text: (v) => `A model ŷ = w·x + b has w = ${minus(v.w)} and b = ${minus(v.b)}. What does it predict for x = ${minus(v.x)}?`,
      answer: (v) => v.w * v.x + v.b,
      unit: '',
      hint: 'Multiply x by the weight, then add the bias.',
      solution: (v) => [`ŷ = ${minus(v.w)} × ${paren(v.x)} + ${paren(v.b)} = <b>${num(v.w * v.x + v.b)}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => {
        const [yhat, y] = pick(rng, PAIRS);
        return { yhat, y };
      },
      text: (v) => `A model predicts ŷ = ${v.yhat} where the true value is y = ${v.y}. What is the squared-error loss l = ½(ŷ − y)²?`,
      answer: (v) => 0.5 * (v.yhat - v.y) ** 2,
      unit: '',
      hint: 'Find the error ŷ − y, square it, then halve it.',
      solution: (v) => [`ŷ − y = ${minus(v.yhat)} − ${paren(v.y)} = ${num(v.yhat - v.y)}`, `l = ½ × (${num(v.yhat - v.y)})² = <b>${num(0.5 * (v.yhat - v.y) ** 2)}</b>`],
    },
    {
      type: 'choice',
      text: 'With squared-error loss, how does a prediction that is off by 3 compare with one that is off by 1?',
      options: ['it costs 9 times as much', 'it costs 3 times as much', 'it costs the same', 'it costs a third as much'],
      answer: 0,
      hint: 'The error is squared.',
      why: '½·3² = 4.5 against ½·1² = 0.5: nine times as much. Squared loss punishes big misses far more than small ones.',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const [w, b] = pick(rng, LINES);
        return { w, b };
      },
      text: 'New data, this time lying exactly on a line. Fit it so the loss is <b>0</b>, then press Check.',
      sim: fitSim((v) => linePts(v.w, v.b)),
      goal: { check: (s) => near(s.L, 0) },
      hint: 'Read the slope from two dots (rise over run) for w, and where the line crosses x = 0 for b.',
      solution: (v) => [`The dots rise ${minus(v.w)} for each step of 1 in x, and at x = 0 they are at ${minus(v.b)}.`, `w = <b>${minus(v.w)}</b>, b = <b>${minus(v.b)}</b>`],
    },
  ],
};

// ---- Lesson 2: gradient descent on f(x) = x² ----
const X0 = 4;
// x after each step of x ← x − η·2x, from x = 4: each step multiplies x by (1 − 2η).
const descend = (eta, n) => Array.from({ length: n + 1 }, (_, k) => X0 * (1 - 2 * eta) ** k);

const gdSim = {
  kind: 'scene',
  controls: [
    { id: 'eta', label: 'learning rate η', min: 0.05, max: 1.2, step: 0.05, value: 0.1, unit: '' },
    { type: 'step', id: 'n', label: 'Steps', value: 0, max: 20, button: '▶ Take a step' },
  ],
  compute: (c) => {
    const xs = descend(c.eta, c.n);
    return { xs, x: xs[c.n] };
  },
  draw: (c, v, s) => ({
    x: [-6, 6], y: [-3, 37], axes: { x: 'x', y: 'f(x) = x²' },
    shapes: [
      plot((x) => x * x, -6, 6, { tone: 'muted' }),
      ...(c.n > 0 ? [{ type: 'polyline', points: s.xs.map((x) => [x, x * x]), tone: 'accent' }] : []),
      ...s.xs.map((x, k) => ({ type: 'circle', at: [x, x * x], r: k === c.n ? 6 : 3, tone: k === c.n ? 'amber' : 'accent' })),
    ],
  }),
  readouts: [{ label: 'x', unit: '', get: (s) => s.x }, { label: 'f(x)', unit: '', get: (s) => s.x * s.x }],
};

const gradientDescent = {
  id: 'ai-u1-l2',
  title: 'Gradient descent',
  sources: [
    { title: BOOK, where: '§9.1 Landscapes and Gradient Descent', url: `${URL}chapter_optimization/gd.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Training means finding the weights that make the loss smallest. <b>Gradient descent</b> gets there step by step. The gradient (for one variable, the derivative f′) points uphill, so step the other way: <b>x ← x − η·f′(x)</b>. The step size η is the <b>learning rate</b>. For f(x) = x², f′(x) = 2x, so every step multiplies x by (1 − 2η).',
    },
    {
      type: 'sim',
      text: 'Start at x = 4 on f(x) = x². Choose a learning rate and take steps until <b>|x| < 0.01</b>.',
      sim: gdSim,
      goal: { check: (s) => Math.abs(s.x) < 0.01, done: 'Each step multiplies x by (1 − 2η). A small η creeps down the slope; η = 0.5 lands on the minimum in one step; above 0.5 the steps overshoot to the other side.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ x: pick(rng, [3, -2, 5]), eta: pick(rng, [0.1, 0.25]) }),
      text: (v) => `f(x) = x², so f′(x) = 2x. From x = ${minus(v.x)} with learning rate η = ${v.eta}, where does one step of gradient descent land?`,
      answer: (v) => v.x - v.eta * 2 * v.x,
      unit: '',
      hint: 'x − η·f′(x), with f′(x) = 2x.',
      solution: (v) => [`f′(${minus(v.x)}) = ${minus(2 * v.x)}`, `x ← ${minus(v.x)} − ${v.eta} × ${paren(2 * v.x)} = <b>${num(v.x - v.eta * 2 * v.x)}</b>`],
    },
    {
      type: 'choice',
      text: 'What happens if the learning rate η is too large?',
      options: [
        'Steps overshoot the minimum, and past a limit x grows instead of shrinking',
        'Descent simply goes more slowly',
        'Nothing: any η > 0 reaches the minimum',
        'The minimum moves',
      ],
      answer: 0,
      hint: 'Try η = 0.9 and η = 1.1 in the sim.',
      why: 'A big step jumps past the minimum to the other side. While |1 − 2η| < 1 it still closes in, zig-zagging; past that it lands farther out each time and diverges.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ lam: pick(rng, [0.5, 4, 10]) }),
      text: (v) => `Near a minimum, a loss often curves like f(x) = ½λx², so f′(x) = λx and each step multiplies x by (1 − ηλ). Descent converges only while |1 − ηλ| < 1. For curvature λ = ${v.lam}, below what learning rate must η stay?`,
      answer: (v) => 2 / v.lam,
      unit: '',
      hint: '|1 − ηλ| < 1 means 0 < ηλ < 2. (For f = x², λ = 2, so η < 1.)',
      solution: (v) => ['|1 − ηλ| < 1 ⇔ 0 < η < 2/λ', `η < 2 / ${v.lam} = <b>${num(2 / v.lam)}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ mode: pick(rng, ['zigzag', 'runaway']) }),
      text: (v) => (v.mode === 'zigzag'
        ? 'Choose a learning rate that makes x <b>zig-zag</b> in to the minimum: jumping to the other side on every step, yet getting closer. Take at least two steps, then press Check.'
        : 'Choose a learning rate that makes descent <b>blow up</b>: take steps until x is farther from 0 than where it started, then press Check.'),
      sim: gdSim,
      goal: {
        check: (s, c, v) => {
          const xs = s.xs, n = xs.length - 1;
          if (v.mode === 'runaway') return n >= 1 && Math.abs(xs[n]) > X0 + 1e-9;
          return n >= 2 && xs.every((x, k) => k === 0 || x * xs[k - 1] < 0) && Math.abs(xs[n]) < Math.abs(xs[n - 1]);
        },
      },
      hint: 'Each step multiplies x by (1 − 2η). A zig-zag that closes in needs that factor between −1 and 0; blowing up needs it below −1.',
      solution: (v) => (v.mode === 'zigzag'
        ? ['−1 < 1 − 2η < 0 means 0.5 < η < 1.', 'Choose η = <b>0.75</b>, say, and take two steps: 4 → −2 → 1.']
        : ['1 − 2η < −1 means η > 1.', 'Choose η = <b>1.1</b> or more and take a step: 4 → −4.8, and farther each time.']),
    },
  ],
};

// ---- Lesson 3: a linear classifier ----
const CORNERS = [[0, 0], [0, 1], [1, 0], [1, 1]];
const GATES = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], NAND: [1, 1, 1, 0] };
const score = (c, [x1, x2]) => c.w1 * x1 + c.w2 * x2 + c.b;
const VIEW = [-0.6, 1.6];

// The part of the view the classifier calls class 1 (score > 0): the view's square cut by the boundary.
function classOneRegion(c) {
  const [lo, hi] = VIEW;
  const box = [[lo, lo], [hi, lo], [hi, hi], [lo, hi]];
  const out = [];
  box.forEach((p, k) => {
    const q = box[(k + 1) % 4];
    const sp = score(c, p), sq = score(c, q);
    if (sp > 0) out.push(p);
    if ((sp > 0) !== (sq > 0)) {
      const t = sp / (sp - sq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  });
  return out;
}

function classifierScene(c, labels) {
  const shapes = [];
  const region = classOneRegion(c);
  if (region.length >= 3) shapes.push({ type: 'area', points: region, tone: 'accent' });
  const [lo, hi] = VIEW;
  if (c.w2 !== 0) shapes.push({ type: 'line', from: [lo, -(c.w1 * lo + c.b) / c.w2], to: [hi, -(c.w1 * hi + c.b) / c.w2], tone: 'accent', width: 2 });
  else if (c.w1 !== 0) shapes.push({ type: 'line', from: [-c.b / c.w1, lo], to: [-c.b / c.w1, hi], tone: 'accent', width: 2 });
  CORNERS.forEach((p, k) => {
    const ok = (score(c, p) > 0 ? 1 : 0) === labels[k];
    shapes.push({ type: 'circle', at: p, r: 8, hollow: labels[k] === 0, tone: ok ? 'right' : 'wrong' });
    shapes.push({ type: 'text', at: p, text: String(labels[k]), dx: 11, dy: -9 });
  });
  return { x: VIEW, y: VIEW, aspect: 360 / 346, axes: { x: 'x₁', y: 'x₂' }, shapes };
}

const classifierSim = (labelsOf) => ({
  kind: 'scene',
  controls: [
    { id: 'w1', label: 'weight w₁', min: -2, max: 2, step: 0.5, value: 1, unit: '' },
    { id: 'w2', label: 'weight w₂', min: -2, max: 2, step: 0.5, value: -1, unit: '' },
    { id: 'b', label: 'bias b', min: -3, max: 1, step: 0.5, value: 0.5, unit: '' }, // no corner starts on the line
  ],
  compute: (c, v) => ({ right: CORNERS.filter((p, k) => (score(c, p) > 0 ? 1 : 0) === labelsOf(v)[k]).length }),
  draw: (c, v) => classifierScene(c, labelsOf(v)),
  readouts: [{ label: 'correct', unit: 'of 4', get: (s) => s.right }],
});

const linearClassifier = {
  id: 'ai-u1-l3',
  title: 'A linear classifier',
  sources: [
    { title: BOOK, where: '§4.1.1 Limits of Linear Models: The XOR Problem', url: `${URL}chapter_multilayer-perceptrons/mlp.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>classifier</b> sorts inputs into classes. A linear classifier with two inputs computes a <b>score</b> w₁x₁ + w₂x₂ + b and predicts <b>class 1</b> if the score is above 0, <b>class 0</b> otherwise. The points where the score is exactly 0, w₁x₁ + w₂x₂ + b = 0, form a straight line: the <b>decision boundary</b>. The weights tilt it and the bias slides it.',
    },
    {
      type: 'sim',
      text: 'The four corners are labelled like an AND gate: only (1, 1) is class 1 (filled dot); the others are class 0 (rings). The shaded side is where the classifier says class 1. Set the weights so <b>all four</b> are right (green).',
      sim: classifierSim(() => GATES.AND),
      goal: { check: (s) => s.right === 4, done: 'For example w₁ = w₂ = 1, b = −1.5: the score is −1.5, −0.5, −0.5 and +0.5, so only (1, 1) is class 1. The line x₁ + x₂ = 1.5 cuts that corner off.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ w1: pick(rng, [1, 2, -1]), w2: pick(rng, [0.5, -2, 3]), b: pick(rng, [-0.75, 0.25]), x1: pick(rng, [1, 3]), x2: pick(rng, [2, -1]) }),
      text: (v) => `A linear classifier has w₁ = ${minus(v.w1)}, w₂ = ${minus(v.w2)} and b = ${minus(v.b)}. What score does it give the point (x₁, x₂) = (${minus(v.x1)}, ${minus(v.x2)})?`,
      answer: (v) => v.w1 * v.x1 + v.w2 * v.x2 + v.b,
      unit: '',
      hint: 'Score = w₁x₁ + w₂x₂ + b.',
      solution: (v) => [`${minus(v.w1)} × ${paren(v.x1)} + ${paren(v.w2)} × ${paren(v.x2)} + ${paren(v.b)} = <b>${num(v.w1 * v.x1 + v.w2 * v.x2 + v.b)}</b>`],
    },
    {
      type: 'choice',
      text: 'A linear classifier gives a point the score −0.7. Which class does it predict?',
      options: ['class 0', 'class 1', 'it can\'t tell'],
      answer: 0,
      hint: 'Class 1 needs a score above 0.',
      why: 'The score is below 0, so the point is on the class-0 side of the boundary.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ gate: pick(rng, ['OR', 'NAND']) }),
      text: (v) => (v.gate === 'OR'
        ? 'New labels: <b>OR</b>, class 1 when either input is 1. Set the weights so all four are right, then press Check.'
        : 'New labels: <b>NAND</b>, class 0 only when both inputs are 1. Set the weights so all four are right, then press Check.'),
      sim: classifierSim((v) => GATES[v.gate]),
      goal: { check: (s) => s.right === 4 },
      hint: (v) => (v.gate === 'OR'
        ? 'The line has to cut off just (0, 0). Try w₁ = w₂ > 0, and a b that puts the line between (0, 0) and the next corners.'
        : 'The line has to cut off just (1, 1), with everything else on the class-1 side. Try w₁ = w₂ < 0 and a positive b.'),
      solution: (v) => (v.gate === 'OR'
        ? ['Score x₁ + x₂ − 0.5: (0, 0) gets −0.5, the others +0.5 or more.', 'w₁ = <b>1</b>, w₂ = <b>1</b>, b = <b>−0.5</b>']
        : ['Score −x₁ − x₂ + 1.5: (1, 1) gets −0.5, the others +0.5 or more.', 'w₁ = <b>−1</b>, w₂ = <b>−1</b>, b = <b>1.5</b>']),
    },
    {
      type: 'choice',
      text: 'XOR labels (0, 1) and (1, 0) class 1, and (0, 0) and (1, 1) class 0. Can a linear classifier get all four right?',
      options: ['No: no straight line separates them', 'Yes, with large enough weights', 'Yes, with b = 0', 'Only if the inputs are scaled first'],
      answer: 0,
      hint: 'Draw the four points. Where would the line have to go?',
      why: 'The class-1 points lie on one diagonal and the class-0 points on the other, and the diagonals cross at (½, ½), so any line leaves at least one point on the wrong side. Neural networks get past this with a hidden layer.',
    },
  ],
};

export default { id: 'ai-u1', title: 'Models & learning', lessons: [fitLine, gradientDescent, linearClassifier] };
