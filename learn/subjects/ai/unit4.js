// AI & Machine Learning, Unit 4: training and overfitting. Training error against test error,
// how model size and the amount of data change the gap, and weight decay.
import { plot } from '../../js/scene.js';
import { formatValue as num, minus, paren } from '../../js/answer.js';
import { makeRng, pick } from '../../js/random.js';

// The free textbook this unit is checked against. Lesson text is our own wording.
const BOOK = 'Zhang, Lipton, Li & Smola, Dive into Deep Learning (d2l.ai)';
const GEN_URL = 'https://d2l.ai/chapter_linear-regression/generalization.html';
const WD_URL = 'https://d2l.ai/chapter_linear-regression/weight-decay.html';

const TAU = 2 * Math.PI;

// ---- The data ----
// y = sin(πx) plus noise (σ = 0.2) on [−1, 1]: 10 training points and 30 test points, drawn
// once from fixed seeds so every student sees the same data.
const SIGMA = 0.2;
const gauss = (rng) => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(TAU * rng()); // Box–Muller
function noisy(seed, xs) {
  const rng = makeRng(seed);
  return xs.map((x) => [x, Math.sin(Math.PI * x) + SIGMA * gauss(rng)]);
}
export const TRAIN = noisy(3, Array.from({ length: 10 }, (_, i) => -0.95 + (1.9 * i) / 9));
export const TEST = noisy(103, Array.from({ length: 30 }, (_, i) => -0.98 + (1.96 * (i + 0.5)) / 30));

// ---- Fitting a polynomial ----
// Least squares by Householder QR: overwrites nothing, returns x minimizing ‖Ax − b‖.
function lstsq(A, b) {
  const m = A.length, n = A[0].length;
  A = A.map((r) => r.slice()); b = b.slice();
  for (let k = 0; k < n; k++) {
    let norm = 0;
    for (let i = k; i < m; i++) norm += A[i][k] ** 2;
    norm = Math.sqrt(norm);
    if (norm === 0) continue;
    const v = A.map((r, i) => (i < k ? 0 : r[k]));
    v[k] -= A[k][k] > 0 ? -norm : norm;
    let vv = 0;
    for (let i = k; i < m; i++) vv += v[i] ** 2;
    if (vv === 0) continue;
    for (let j = k; j < n; j++) {
      let s = 0;
      for (let i = k; i < m; i++) s += v[i] * A[i][j];
      s = (2 * s) / vv;
      for (let i = k; i < m; i++) A[i][j] -= s * v[i];
    }
    let s = 0;
    for (let i = k; i < m; i++) s += v[i] * b[i];
    s = (2 * s) / vv;
    for (let i = k; i < m; i++) b[i] -= s * v[i];
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
    x[i] = s / A[i][i];
  }
  return x;
}

// The degree-k polynomial w₀ + w₁x + … + w_k·x^k minimizing (1/n)Σ½(ŷ − y)² + (λ/2)Σ_{j≥1} w_j²
// (d2l §2.7: weight decay; the bias w₀ is not penalized). The penalty is solved as extra rows
// √(nλ) under the data, never through the badly conditioned normal equations. With fewer points
// than weights (and no λ), a tiny λ picks one of the many exact fits.
export function polyFit(xs, ys, k, lambda = 0) {
  const n = xs.length;
  const lam = lambda === 0 && n < k + 1 ? 1e-12 : lambda;
  const A = xs.map((x) => Array.from({ length: k + 1 }, (_, j) => x ** j)), b = ys.slice();
  if (lam > 0) for (let j = 1; j <= k; j++) { A.push(Array.from({ length: k + 1 }, (_, i) => (i === j ? Math.sqrt(n * lam) : 0))); b.push(0); }
  return lstsq(A, b);
}
export const polyEval = (w, x) => w.reduceRight((s, c) => s * x + c, 0);
// Mean squared error over points [x, y].
export const mse = (w, pts) => pts.reduce((s, [x, y]) => s + (polyEval(w, x) - y) ** 2, 0) / pts.length;
// The weight decay sweep: 0, then 10⁻⁶ to 1 in half-decades.
export const LAMBDAS = [0, ...Array.from({ length: 13 }, (_, i) => 10 ** (-6 + i / 2))];

const xsOf = (pts) => pts.map((p) => p[0]), ysOf = (pts) => pts.map((p) => p[1]);
const memo = (fn) => { const seen = new Map(); return (key) => { if (!seen.has(key)) seen.set(key, fn(key)); return seen.get(key); }; };
const fitOn = memo((key) => { const [n, k, li] = key.split(',').map(Number); const pts = subset(n); return polyFit(xsOf(pts), ysOf(pts), k, LAMBDAS[li]); });
// n of the training points, spread across the range (all 10 when n = 10).
const subset = (n) => Array.from({ length: n }, (_, k) => TRAIN[Math.round((k * 9) / (n - 1))]);
// A training error this small is rounding noise: show it as 0.
const tidy = (e) => (e < 1e-12 ? 0 : e);

function fitState(n, k, li) {
  const w = fitOn(`${n},${k},${li}`);
  return { w, train: tidy(mse(w, subset(n))), test: mse(w, TEST), norm: w.slice(1).reduce((s, c) => s + c * c, 0), lambda: LAMBDAS[li] };
}

function fitScene(s, n, ghost) {
  return {
    x: [-1.05, 1.05], y: [-2, 2], axes: { x: 'x', y: 'y' },
    shapes: [
      ...(ghost ? [plot((x) => polyEval(ghost, x), -1, 1, { tone: 'muted', dash: true })] : []),
      ...TEST.map(([x, y]) => ({ type: 'circle', at: [x, y], r: 3, hollow: true, tone: 'muted' })),
      plot((x) => polyEval(s.w, x), -1, 1, { tone: 'accent', width: 2.5 }),
      ...subset(n).map(([x, y]) => ({ type: 'circle', at: [x, y], r: 4.5, tone: 'amber' })),
    ],
  };
}

const errorReadouts = [
  { label: 'training MSE', get: (s) => s.train },
  { label: 'test MSE', get: (s) => s.test },
];

// ---- Lesson 1: training and test error ----
const degreeSim = {
  kind: 'scene',
  controls: [{ id: 'k', label: 'polynomial degree', min: 0, max: 9, step: 1, value: 0, unit: '' }],
  compute: (c) => fitState(10, c.k, 0),
  draw: (c, v, s) => fitScene(s, 10),
  readouts: errorReadouts,
};
const testErrs = Array.from({ length: 10 }, (_, k) => fitState(10, k, 0).test);
const BEST = testErrs.indexOf(Math.min(...testErrs));
// The simplest model (lowest degree) whose test error is under T.
const simplestUnder = (T) => testErrs.findIndex((e) => e < T);

const MSE_SETS = [
  [[1.2, 0.9, 2.0], [1.0, 1.1, 2.4]],
  [[0.5, -0.3, 0.8], [0.2, -0.1, 0.5]],
  [[3.0, 2.5, 4.0], [3.4, 2.5, 3.0]],
  [[-1.0, 0.0, 1.5], [-0.5, 0.4, 1.5]],
].map(([yhat, y]) => ({ yhat, y }));
const mseOf = (v) => v.yhat.reduce((s, p, i) => s + (p - v.y[i]) ** 2, 0) / v.yhat.length;
const THRESHOLDS = [0.3, 0.1, 0.05].map((T) => ({ T }));
const list = (a) => a.map((x) => minus(x)).join(', ');

const errorLesson = {
  id: 'ai-u4-l1',
  title: 'Training and test error',
  sources: [
    { title: BOOK, where: '§2.6.1 Training Error and Generalization Error; §2.6.2 Underfitting and Overfitting (§2.6.2.1 Polynomial Curve Fitting)', url: GEN_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A model learns from its <b>training set</b>, and its <b>training error</b> says how well it fits those examples. But what we want is a model that predicts <b>new</b> examples well: its <b>generalization error</b>. We estimate that on a <b>test set</b> the model never trained on. A model flexible enough can fit the random noise in its training data as well as the pattern, so a low training error on its own proves little.',
    },
    {
      type: 'sim',
      text: 'The data are noisy samples of a smooth curve: 10 training points (filled) and 30 test points (hollow). The blue curve is the polynomial of the chosen degree with the least training error. Find the degree with the <b>lowest test error</b>.',
      sim: degreeSim,
      goal: { check: (s, c) => c.k === BEST, done: `Degree ${BEST} does best on new data. Lower degrees are too stiff to follow the curve; higher ones start bending toward the noise in the 10 training points, and at degree 9 the curve passes through every one of them.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, MSE_SETS),
      text: (v) => `A model predicts ${list(v.yhat)} for three test examples whose true values are ${list(v.y)}. What is its mean squared error?`,
      answer: (v) => mseOf(v),
      hint: 'Square each prediction\'s error, then average the three squares.',
      solution: (v) => [`errors: ${list(v.yhat.map((p, i) => Math.round((p - v.y[i]) * 100) / 100))}`, `MSE = (${v.yhat.map((p, i) => num((p - v.y[i]) ** 2)).join(' + ')}) / 3 = <b>${num(mseOf(v))}</b>`],
    },
    {
      type: 'choice',
      text: 'A model scores a training MSE of 0.001 and a test MSE of 0.9. What is most likely going on?',
      options: ['overfitting: it has learned the training set\'s noise', 'underfitting: it is too simple', 'it is a good model', 'the test set is too large'],
      answer: 0,
      hint: 'Compare the two errors.',
      why: 'A tiny training error with a much bigger test error, a large <b>generalization gap</b>, is the sign of overfitting: the model fits quirks of its own examples that new data don\'t share.',
    },
    {
      type: 'choice',
      text: 'Another model scores a training MSE of 0.5 and a test MSE of 0.55, while the noise in the data accounts for only about 0.04. What is going on?',
      options: ['underfitting: too rigid to follow the pattern', 'overfitting', 'it is a good model', 'the data are wrong'],
      answer: 0,
      hint: 'Both errors are close, but are they small?',
      why: 'When training and test error are both high and close together, the model is <b>underfitting</b>: it can\'t even fit the examples it saw. Like the degree-0 line in the sim, it needs more flexibility.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, THRESHOLDS),
      text: (v) => `Simpler models are cheaper and easier to trust. Find the <b>lowest degree</b> whose test MSE is under ${v.T}, then press Check.`,
      sim: degreeSim,
      goal: { check: (s, c, v) => c.k === simplestUnder(v.T) },
      hint: 'Step up from degree 0 and watch the test MSE.',
      solution: (v) => [`Test MSE by degree: ${testErrs.map((e, k) => `${k}: ${num(e)}`).join(', ')}.`, `The first under ${v.T} is degree <b>${simplestUnder(v.T)}</b>.`],
    },
  ],
};

// ---- Lesson 2: model complexity and the amount of data ----
const sizeSim = {
  kind: 'scene',
  controls: [
    { id: 'k', label: 'polynomial degree', min: 1, max: 9, step: 1, value: 1, unit: '' },
    { id: 'n', label: 'training points used', min: 4, max: 10, step: 1, value: 10, unit: '' },
  ],
  compute: (c) => fitState(c.n, c.k, 0),
  draw: (c, v, s) => fitScene(s, c.n),
  readouts: errorReadouts,
};
const isExact = (s) => s.train < 1e-6;

const PARAMS = [4, 7, 12, 15].map((k) => ({ k }));
const FOLDS = [[50, 5], [120, 4], [200, 10], [90, 3]].map(([n, K]) => ({ n, K }));
const EXACT_TASKS = [2, 3, 4, 6].map((k) => ({ k }));

const sizeLesson = {
  id: 'ai-u4-l2',
  title: 'Model complexity',
  sources: [
    { title: BOOK, where: '§2.6.2.3 Model Complexity; §2.6.2.4 Dataset Size', url: GEN_URL },
    { title: BOOK, where: '§2.6.3 Model Selection (§2.6.3.1 Validation Sets; §2.6.3.2 Cross-Validation)', url: GEN_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A degree-k polynomial has <b>k + 1 parameters</b> (w₀ to w<sub>k</sub>). More parameters make a more <b>complex</b> model, one that can bend into more shapes. With enough of them it can pass through every training point exactly, noise and all. Two things decide whether that happens: how complex the model is, and <b>how much data</b> it learns from.',
    },
    {
      type: 'sim',
      text: 'Now you can also train on fewer of the 10 points (spread across the range). Set the degree to <b>5</b>, then find the <b>fewest points</b> at which the curve can no longer pass through all of them (training MSE above 0).',
      sim: sizeSim,
      goal: { check: (s, c) => c.k === 5 && c.n === 7, done: 'A degree-5 curve has 6 parameters, so it can pass exactly through any 6 points: its training error is 0 however wrong it is between them. With 7 or more points it has to compromise, and the training error starts to mean something.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PARAMS),
      text: (v) => `How many parameters does a polynomial model of degree ${v.k} have?`,
      answer: (v) => v.k + 1,
      hint: 'Count w₀, w₁, …, w<sub>k</sub>.',
      solution: (v) => [`w₀ to w<sub>${v.k}</sub> is <b>${v.k + 1}</b> parameters.`],
    },
    {
      type: 'explain',
      text: 'To <b>choose</b> a model (its degree, say) we can\'t use the test set: picking whatever scores best on it makes its score optimistic. Instead we hold out a separate <b>validation set</b>. With little data, <b>K-fold cross-validation</b> splits the training data into K parts, trains K times, each time holding out a different part to validate on, and averages the K scores.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, FOLDS),
      text: (v) => `${v.n} examples are used for ${v.K}-fold cross-validation. How many examples does each of the ${v.K} training runs learn from?`,
      answer: (v) => (v.n * (v.K - 1)) / v.K,
      hint: 'Each run holds out one fold of n/K examples.',
      solution: (v) => [`each fold has ${v.n} / ${v.K} = ${v.n / v.K} examples`, `each run trains on ${v.n} − ${v.n / v.K} = <b>${(v.n * (v.K - 1)) / v.K}</b>`],
    },
    {
      type: 'choice',
      text: 'You try degrees 1 to 9 and pick the one with the lowest error. Which data should that error come from?',
      options: ['a validation set, kept apart from training', 'the training set', 'the test set', 'any of them: they give the same answer'],
      answer: 0,
      hint: 'Training error always favours the biggest model, and the test set must stay untouched until the end.',
      why: 'Training error falls as the degree rises, so it would always pick degree 9. Choosing on the test set uses it up: its score would no longer be an honest estimate of the error on new data. A validation set (or cross-validation) is for choosing.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, EXACT_TASKS),
      text: (v) => `Set the degree to <b>${v.k}</b> and find the fewest training points that the curve can't pass through exactly (training MSE above 0), then press Check.`,
      sim: sizeSim,
      goal: { check: (s, c, v) => c.k === v.k && c.n === v.k + 2 && !isExact(s) },
      hint: 'A degree-k curve has k + 1 parameters: how many points can it always hit exactly?',
      solution: (v) => [`Degree ${v.k} has ${v.k + 1} parameters, so it passes exactly through any ${v.k + 1} points.`, `With <b>${v.k + 2}</b> points it can't.`],
    },
  ],
};

// ---- Lesson 3: weight decay ----
const ZERO_FIT = fitState(10, 9, 0);
const decaySim = {
  kind: 'scene',
  controls: [{ id: 'i', label: 'weight decay setting', min: 0, max: LAMBDAS.length - 1, step: 1, value: 0, unit: '' }],
  compute: (c) => fitState(10, 9, c.i),
  draw: (c, v, s) => fitScene(s, 10, c.i ? ZERO_FIT.w : null),
  readouts: [
    { label: 'λ', get: (s) => s.lambda },
    ...errorReadouts,
    { label: '‖w‖²', get: (s) => s.norm },
  ],
};
const decayErrs = LAMBDAS.map((_, i) => fitState(10, 9, i).test);
const DECAY_BEST = decayErrs.indexOf(Math.min(...decayErrs));
// Past the best setting: the first λ at which too much decay lifts the test error above T.
const firstAbove = (T) => decayErrs.findIndex((e, i) => i > DECAY_BEST && e > T);

const STEPS = [[2, 0.1, 0.5], [-1.5, 0.05, 2], [4, 0.2, 0.25], [0.8, 0.1, 1]].map(([w, eta, lam]) => ({ w, eta, lam }));
const PENALTIES = [[0.8, 0.1, [2, -1]], [0.35, 0.02, [3, 4]], [1.2, 0.5, [1, 1, -2]]].map(([L, lam, w]) => ({ L, lam, w }));
const penalized = (v) => v.L + (v.lam / 2) * v.w.reduce((s, c) => s + c * c, 0);
const OVER = [0.1, 0.15, 0.25].map((T) => ({ T }));

const decayLesson = {
  id: 'ai-u4-l3',
  title: 'Weight decay',
  sources: [
    { title: BOOK, where: '§2.7.1 Norm Penalties (§2.7.1.1 The Penalized Loss; §2.7.1.2 Weight Decay in the Gradient Step)', url: WD_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Using fewer parameters isn\'t the only way to tame a model. <b>Weight decay</b> keeps all the parameters but makes large weights cost something: it adds a penalty to the loss, <b>L(w) + (λ/2)‖w‖²</b>, where ‖w‖² is the sum of the squared weights and λ sets how much they cost. Training then trades fitting the data against keeping the weights small, and small weights make a smoother curve. The bias w₀ is usually left out of the penalty.',
    },
    {
      type: 'sim',
      text: 'This is the degree-9 fit from before, which threads all 10 training points (dashed: with no decay). The slider steps λ from 0 up through 10⁻⁶, 3 × 10⁻⁶, … to 1. Find a λ that brings the test MSE down to <b>under half</b> its value with no decay.',
      sim: decaySim,
      goal: { check: (s) => s.test < ZERO_FIT.test / 2, done: 'Even a little weight decay stops the curve from swinging wildly between the points. Watch ‖w‖²: the fit with no decay needs huge weights to thread every point.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, STEPS),
      text: (v) => `Training with weight decay, learning rate η = ${v.eta} and λ = ${v.lam}, a weight is w = ${minus(v.w)}. If the data's gradient for this weight happens to be 0 on this step, what is w after the step?`,
      answer: (v) => v.w * (1 - v.eta * v.lam),
      hint: 'Each step first shrinks w by the factor (1 − ηλ), then takes the usual gradient step.',
      solution: (v) => [`1 − ηλ = 1 − ${v.eta} × ${v.lam} = ${num(1 - v.eta * v.lam)}`, `w = ${minus(v.w)} × ${num(1 - v.eta * v.lam)} = <b>${minus(num(v.w * (1 - v.eta * v.lam)))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PENALTIES),
      text: (v) => `A model's data loss is L = ${v.L}, its penalized weights are (${list(v.w)}), and λ = ${v.lam}. What is the penalized loss L + (λ/2)‖w‖²?`,
      answer: (v) => penalized(v),
      hint: '‖w‖² is the sum of the squares of the weights.',
      solution: (v) => [`‖w‖² = ${v.w.map((c) => paren(c)).join(' + ')} = ${v.w.reduce((s, c) => s + c * c, 0)}`, `${v.L} + ${v.lam}/2 × ${v.w.reduce((s, c) => s + c * c, 0)} = <b>${num(penalized(v))}</b>`],
    },
    {
      type: 'choice',
      text: 'What happens as λ grows very large?',
      options: ['The weights shrink toward 0 and the model underfits, predicting little more than the mean', 'The model overfits more', 'The training error drops to 0', 'Nothing changes once λ > 1'],
      answer: 0,
      hint: 'What does the penalty push the weights toward?',
      why: 'A huge λ makes any weight too expensive, so the fit flattens toward the unpenalized bias, the average of the labels. Like a degree-0 model, it underfits. λ is chosen on validation data, between the two extremes.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, OVER),
      text: (v) => `Too much decay hurts too. Starting from a good λ, find the <b>smallest λ</b> past it at which the test MSE climbs back above ${v.T}, then press Check.`,
      sim: decaySim,
      goal: { check: (s, c, v) => c.i === firstAbove(v.T) },
      hint: 'Find the λ with the lowest test MSE first, then step λ up one notch at a time.',
      solution: (v) => [`Test MSE is lowest at λ = ${num(LAMBDAS[DECAY_BEST])}.`, `Stepping up, it first passes ${v.T} at <b>λ = ${num(LAMBDAS[firstAbove(v.T)])}</b> (slider setting ${firstAbove(v.T)}).`],
    },
  ],
};

export default { id: 'ai-u4', title: 'Training & overfitting', lessons: [errorLesson, sizeLesson, decayLesson] };
