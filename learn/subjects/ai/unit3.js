// AI & Machine Learning, Unit 3: neural networks: a single neuron and its activation, a hidden
// layer that solves XOR, and backpropagation through one neuron.
import { plot } from '../../js/scene.js';
import { formatValue as num, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const BOOK = 'Zhang, Lipton, Li & Smola, Dive into Deep Learning (d2l.ai)';
const MLP_URL = 'https://d2l.ai/chapter_multilayer-perceptrons/mlp.html';
const BP_URL = 'https://d2l.ai/chapter_multilayer-perceptrons/backprop.html';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;

export const relu = (z) => Math.max(z, 0);
export const sigmoid = (z) => 1 / (1 + Math.exp(-z));

// Our XOR network (not the book's): hidden unit 1 is fixed at ReLU(x1 − x2), hidden unit 2 is
// ReLU(a·x1 + b·x2 + c), and the output adds them. Class 1 when the output is above 0.5.
export const hidden = (a, b, c, x1, x2) => [relu(x1 - x2), relu(a * x1 + b * x2 + c)];
export const xorNet = (a, b, c, x1, x2) => hidden(a, b, c, x1, x2).reduce((s, h) => s + h, 0);

// One sigmoid neuron a = σ(w·x + b) on one example with target t and loss ½(a − t)². The
// backward pass multiplies the three local slopes: dL/da = a − t, da/dz = a(1 − a), dz/dw = x.
export function neuronGrad(w, b, x, t) {
  const a = sigmoid(w * x + b);
  return { a, loss: 0.5 * (a - t) ** 2, grad: (a - t) * a * (1 - a) * x };
}

// ---- Lesson 1: a neuron ----
const X1 = 1.5, X2 = -1; // the neuron's fixed input
const neuronZ = (c) => c.w1 * X1 + c.w2 * X2 + c.b;
const act = (c, z) => (c.sig ? sigmoid(z) : relu(z));

function neuronScene(c) {
  const z = neuronZ(c), out = act(c, z);
  const top = c.sig ? 1.15 : 7.5;
  return {
    x: [-7, 7], y: [c.sig ? -0.1 : -0.6, top], axes: { x: 'z', y: c.sig ? 'σ(z)' : 'ReLU(z)' },
    shapes: [
      plot((t) => act(c, t), -7, 7, { n: c.sig ? 140 : 2, tone: 'muted' }),
      { type: 'line', from: [z, 0], to: [z, out], tone: 'amber', dash: true, width: 1.5 },
      { type: 'circle', at: [z, out], r: 6, tone: 'accent' },
      { type: 'text', at: [-6.8, top * 0.6], text: `z = 1.5·w₁ − w₂ + b = ${num(z)}`, tone: 'accent' },
    ],
  };
}

const neuronSim = (start = { w1: 1, w2: 0.5, b: 0.5, sig: false }) => ({
  kind: 'scene',
  controls: [
    { id: 'w1', label: 'weight w₁', min: -2, max: 2, step: 0.5, value: start.w1 },
    { id: 'w2', label: 'weight w₂', min: -2, max: 2, step: 0.5, value: start.w2 },
    { id: 'b', label: 'bias b', min: -2, max: 2, step: 0.5, value: start.b },
    { type: 'toggle', id: 'sig', label: 'Sigmoid (off: ReLU)', value: start.sig },
  ],
  compute: (c) => { const z = neuronZ(c); return { z, out: act(c, z) }; },
  draw: (c) => neuronScene(c),
  readouts: [{ label: 'z', get: (s) => s.z }, { label: 'output', get: (s) => s.out }],
});

const RELU_CASES = [
  { x: [2, 3], w: [0.5, -0.25], b: 1 },
  { x: [4, 1], w: [0.25, 0.5], b: -1 },
  { x: [-1, 2], w: [-0.5, 1.5], b: 0.5 },
  { x: [3, -2], w: [1, 0.75], b: 0 },
];
const SIG_CASES = [
  { x: [1, 3], w: [0.5, 0.25], b: -0.5 },
  { x: [2, 1], w: [-0.5, 0.25], b: 0 },
  { x: [3, 1], w: [0.5, -1], b: 1 },
  { x: [1, 1], w: [1, 1], b: -3 },
];
const zOf = (v) => v.x[0] * v.w[0] + v.x[1] * v.w[1] + v.b;
const zLine = (v) => `z = ${minus(v.w[0])} × ${paren(v.x[0])} + ${paren(v.w[1])} × ${paren(v.x[1])} + ${paren(v.b)} = ${num(zOf(v))}`;
const OUT_TASKS = [
  { sig: false, out: 2, text: 'a ReLU output of 2' },
  { sig: false, out: 3.5, text: 'a ReLU output of 3.5' },
  { sig: true, out: 0.5, text: 'a sigmoid output of 0.5' },
];

const neuronLesson = {
  id: 'ai-u3-l1',
  title: 'A neuron',
  sources: [
    { title: BOOK, where: '§4.1.2 Hidden Layers (pre-activations, the activation function, ReLU, and why the nonlinearity is essential)', url: MLP_URL },
    { title: BOOK, where: '§4.1.4 Activation Functions (ReLU and sigmoid; a ReLU with z < 0 passes no gradient)', url: MLP_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>neuron</b> in a neural network does two things. First it takes a weighted sum of its inputs plus a bias, <b>z = w₁x₁ + w₂x₂ + b</b>, exactly like the linear classifier in unit 1. Then it passes z through an <b>activation function</b> φ. The most common is the <b>ReLU</b>, max(z, 0): it lets positive z through and outputs 0 for anything negative. Another is the <b>sigmoid</b>, σ(z) = 1/(1 + e<sup>−z</sup>), which squashes any z into the range 0 to 1. That bend is the whole point: it is what lets a network of neurons do more than a straight line can.',
    },
    {
      type: 'sim',
      text: 'This neuron\'s input is fixed at x\u00a0=\u00a0(1.5,\u00a0−1). Change its weights and bias, and watch where z lands on the ReLU. Make the neuron output <b>0</b>.',
      sim: neuronSim(),
      goal: { check: (s, c) => !c.sig && s.out === 0, done: 'Any z at or below 0 gives a ReLU output of 0, however negative. A neuron stuck there for every input passes no gradient back during training, so it stops learning: a "dead" ReLU.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RELU_CASES),
      text: (v) => `A ReLU neuron has weights w = (${v.w.map(minus).join(', ')}) and bias b = ${minus(v.b)}. What does it output for the input x = (${v.x.map(minus).join(', ')})?`,
      answer: (v) => relu(zOf(v)),
      unit: '',
      hint: 'Work out z = w₁x₁ + w₂x₂ + b, then apply max(z, 0).',
      solution: (v) => [zLine(v), `ReLU(${num(zOf(v))}) = <b>${num(relu(zOf(v)))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SIG_CASES),
      text: (v) => `A sigmoid neuron has weights w = (${v.w.map(minus).join(', ')}) and bias b = ${minus(v.b)}. What does it output for x = (${v.x.map(minus).join(', ')})?`,
      answer: (v) => sigmoid(zOf(v)),
      unit: '',
      hint: 'z first, then σ(z) = 1/(1 + e<sup>−z</sup>).',
      solution: (v) => [zLine(v), `σ(${num(zOf(v))}) = 1/(1 + e<sup>${num(-zOf(v))}</sup>) = <b>${num(sigmoid(zOf(v)))}</b>`],
    },
    {
      type: 'choice',
      text: 'Someone builds a network of two layers of neurons but leaves out the activation functions. What can it compute?',
      options: ['Only what a single linear layer can: a weighted sum of the inputs plus a constant', 'Anything a network with ReLUs can, just more slowly', 'Nothing: without activations the outputs are always 0', 'Only XOR-like patterns'],
      answer: 0,
      hint: 'A weighted sum of weighted sums is…',
      why: 'Without φ the second layer takes a weighted sum of weighted sums of the inputs, which is just another weighted sum: the two layers collapse into one linear layer. Stacking more of them never helps. The activation\'s bend is what breaks that collapse.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, OUT_TASKS),
      text: (v) => `Same input, x\u00a0=\u00a0(1.5,\u00a0−1). Set the activation and the weights to get <b>${v.text}</b>, then press Check.`,
      sim: neuronSim({ w1: 0, w2: 0, b: -2, sig: false }),
      goal: { check: (s, c, v) => Boolean(c.sig) === v.sig && near(s.out, v.out) },
      hint: (v) => (v.sig ? 'σ(z) = 0.5 exactly when z = 0.' : 'For a ReLU the output is z itself when z > 0, so you need z = 1.5·w₁ − w₂ + b at that value.'),
      solution: (v) => (v.sig ? ['Turn on Sigmoid and make z = 0, for example w₁ = 0, w₂ = 0, b = 0: σ(0) = <b>0.5</b>.'] : [`You need z = ${v.out}. For example w₁ = ${v.out === 2 ? '1, w₂ = 0, b = 0.5' : '2, w₂ = −0.5, b = 0'}: z = ${v.out === 2 ? '1.5 − 0 + 0.5' : '3 + 0.5 + 0'} = <b>${v.out}</b>.`]),
    },
  ],
};

// ---- Lesson 2: a hidden layer solves XOR ----
const CORNERS = [[0, 0, 0], [1, 0, 1], [0, 1, 1], [1, 1, 0]]; // x1, x2, XOR
const classOf = (o) => (o > 0.5 ? 1 : 0);
const rightCount = (c) => CORNERS.filter(([x1, x2, y]) => classOf(xorNet(c.a, c.b, c.c, x1, x2)) === y).length;
const HX = 1.75, HMAX = 2.3; // where the hidden-space panel starts; its top

function xorScene(c) {
  const shapes = [
    // the input square and the hidden-space axes
    { type: 'polyline', points: [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], tone: 'muted', width: 1 },
    { type: 'line', from: [HX, 0], to: [HX + 1.35, 0], tone: 'muted', width: 1 },
    { type: 'line', from: [HX, 0], to: [HX, HMAX], tone: 'muted', width: 1 },
    { type: 'line', from: [HX, 0.5], to: [HX + 0.5, 0], tone: 'amber', dash: true, width: 1.5 },
    { type: 'text', at: [0.5, -0.12], text: 'inputs x₁, x₂', anchor: 'middle', dy: 10, tone: 'muted' },
    { type: 'text', at: [HX + 0.65, -0.12], text: 'hidden h₁, h₂', anchor: 'middle', dy: 10, tone: 'muted' },
    { type: 'text', at: [HX + 0.55, 0.3], text: 'o = 0.5', tone: 'amber' },
  ];
  CORNERS.forEach(([x1, x2, y], k) => {
    const o = xorNet(c.a, c.b, c.c, x1, x2), ok = classOf(o) === y;
    const [h1, h2] = hidden(c.a, c.b, c.c, x1, x2), off = h2 > HMAX;
    shapes.push(
      { type: 'circle', at: [x1, x2], r: 7, tone: ok ? 'right' : 'wrong' },
      { type: 'text', at: [x1, x2], text: `o=${num(o)}`, anchor: x1 ? 'end' : 'start', dx: x1 ? -10 : 10, dy: x2 ? 16 : -8, tone: ok ? 'right' : 'wrong' },
      { type: 'circle', at: [HX + h1, Math.min(h2, HMAX)], r: 7 - k, tone: ok ? 'right' : 'wrong', hollow: off },
    );
  });
  return { x: [-0.35, 3.25], y: [-0.45, 2.45], aspect: 360 / (16 + (344 * 2.9) / 3.6), axes: null, grid: false, shapes };
}

const xorSim = (start = { a: 1, b: 1, c: 0 }) => ({
  kind: 'scene',
  controls: [
    { id: 'a', label: 'hidden unit 2: a (×x₁)', min: -2, max: 2, step: 0.5, value: start.a },
    { id: 'b', label: 'hidden unit 2: b (×x₂)', min: -2, max: 2, step: 0.5, value: start.b },
    { id: 'c', label: 'hidden unit 2: bias c', min: -2, max: 2, step: 0.5, value: start.c },
  ],
  compute: (c) => ({ right: rightCount(c) }),
  draw: (c) => xorScene(c),
  readouts: [{ label: 'corners right', get: (s) => s.right }],
});

const FORWARD = [
  { a: 1, b: 1, c: -1, x: [1, 1] },
  { a: -1, b: 2, c: 0, x: [0, 1] },
  { a: 2, b: -1, c: 0.5, x: [1, 0] },
  { a: 0.5, b: 0.5, c: 1, x: [1, 1] },
];
const PARAMS = [[3, 4, 2], [5, 8, 3], [10, 16, 4], [6, 5, 1]].map(([d, h, q]) => ({ d, h, q }));
const C_TASKS = [0, -0.5, -1].map((c) => ({ c }));

const xorLesson = {
  id: 'ai-u3-l2',
  title: 'A hidden layer (XOR)',
  sources: [
    { title: BOOK, where: '§4.1.1 Limits of Linear Models: The XOR Problem', url: MLP_URL },
    { title: BOOK, where: '§4.1.2 Hidden Layers (the model, the parameter count (d + 1)h + (h + 1)q, and solving XOR with two ReLU hidden units)', url: MLP_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'In unit 1 no straight line could split XOR: (0, 1) and (1, 0) are class 1, (0, 0) and (1, 1) class 0. A <b>hidden layer</b> fixes that. Its neurons read the inputs, and the output neuron reads them instead of the raw inputs. With a ReLU in each hidden neuron, the hidden layer moves the four points to new places where one straight line <i>can</i> separate them. Our small network has two hidden neurons: <b>h₁ = ReLU(x₁ − x₂)</b> (fixed) and <b>h₂ = ReLU(a·x₁ + b·x₂ + c)</b> (yours to set), and an output <b>o = h₁ + h₂</b>, read as class 1 when o > 0.5.',
    },
    {
      type: 'sim',
      text: 'Left: the four inputs, green when the network gets them right. Right: where the hidden layer puts them; the amber line is o = 0.5. Set hidden neuron 2 so <b>all four corners</b> are right.',
      sim: xorSim(),
      goal: { check: (s) => s.right === 4, done: 'h₁ already lights up for (1, 0) only. Your h₂ has to light up for (0, 1) but stay off for (0, 0) and (1, 1), for example a = −1, b = 1, c = 0, which is ReLU(x₂ − x₁). Together they compute |x₁ − x₂|, which is XOR on these corners: no single straight line could do that.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, FORWARD),
      text: (v) => `Hidden neuron 2 has a = ${minus(v.a)}, b = ${minus(v.b)}, c = ${minus(v.c)}. What does the network output, o = h₁ + h₂, for the input (${v.x.join(', ')})?`,
      answer: (v) => xorNet(v.a, v.b, v.c, ...v.x),
      unit: '',
      hint: 'h₁ = ReLU(x₁ − x₂), h₂ = ReLU(a·x₁ + b·x₂ + c), then add.',
      solution: (v) => { const [h1, h2] = hidden(v.a, v.b, v.c, ...v.x); return [`h₁ = ReLU(${v.x[0]} − ${v.x[1]}) = ${num(h1)}`, `h₂ = ReLU(${minus(v.a)} × ${v.x[0]} + ${paren(v.b)} × ${v.x[1]} + ${paren(v.c)}) = ${num(h2)}`, `o = ${num(h1)} + ${num(h2)} = <b>${num(h1 + h2)}</b>`]; },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PARAMS),
      text: (v) => `A network has <b>${v.d}</b> inputs, one hidden layer of <b>${v.h}</b> neurons and <b>${v.q}</b> output${v.q === 1 ? '' : 's'}, every layer fully connected with a bias on each neuron. How many weights and biases does it have to learn?`,
      answer: (v) => (v.d + 1) * v.h + (v.h + 1) * v.q,
      unit: '',
      hint: 'Each hidden neuron has one weight per input plus a bias: (d + 1)·h. Each output has one weight per hidden neuron plus a bias: (h + 1)·q.',
      solution: (v) => [`hidden layer: (${v.d} + 1) × ${v.h} = ${(v.d + 1) * v.h}`, `output layer: (${v.h} + 1) × ${v.q} = ${(v.h + 1) * v.q}`, `total = <b>${(v.d + 1) * v.h + (v.h + 1) * v.q}</b>`],
    },
    {
      type: 'choice',
      text: 'If the hidden neurons had no activation function (h = a·x₁ + b·x₂ + c, no ReLU), could some choice of weights still solve XOR?',
      options: ['No: the whole network would be one linear function, and no line splits XOR', 'Yes, with large enough weights', 'Yes, but only with more hidden neurons', 'Only if the output used a sigmoid'],
      answer: 0,
      hint: 'Lesson 1: what do stacked layers without an activation collapse into?',
      why: 'Without the ReLU, o is a weighted sum of weighted sums of x₁ and x₂, so it is itself a linear function of them, the same kind of model unit 1 proved cannot do XOR. Adding neurons doesn\'t change that; the nonlinearity does.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, C_TASKS),
      text: (v) => `Another solution: set the bias c = <b>${minus(v.c)}</b>, then find a and b that get all four corners right, and press Check.`,
      sim: xorSim({ a: 0, b: 0, c: 0.5 }),
      goal: { check: (s, c, v) => near(c.c, v.c) && s.right === 4 },
      hint: 'h₂ must be above 0.5 at (0, 1), so b + c > 0.5, but at most 0.5 at (1, 1), so a + b + c ≤ 0.5. A negative a helps.',
      solution: (v) => [`For example b = ${num(1 - v.c)} (so b + c = 1) and a = −1 (so a + b + c = 0).`],
    },
  ],
};

// ---- Lesson 3: backpropagation ----
const T0 = sigmoid(1.5); // the target in the lesson's sim: the slope is zero at w = 1.5 exactly
const tOf = (v) => (v && v.t !== undefined ? sigmoid(v.t) : T0);

function lossScene(w, t) {
  const g = neuronGrad(w, 0, 1, t), span = 0.9;
  return {
    x: [-3.2, 3.2], y: [-0.03, 0.42], axes: { x: 'w', y: 'loss L' },
    shapes: [
      plot((u) => neuronGrad(u, 0, 1, t).loss, -3.2, 3.2, { n: 160, tone: 'muted' }),
      { type: 'line', from: [w - span, g.loss - span * g.grad], to: [w + span, g.loss + span * g.grad], tone: 'amber', width: 2 },
      { type: 'circle', at: [w, g.loss], r: 6, tone: 'accent' },
      { type: 'text', at: [-3.1, 0.42], text: `target t = ${num(t)}`, dy: 14, tone: 'muted' },
    ],
  };
}

const backpropSim = (start = -1) => ({
  kind: 'scene',
  controls: [{ id: 'w', label: 'weight w', min: -3, max: 3, step: 0.25, value: start }],
  compute: (c, v) => neuronGrad(c.w, 0, 1, tOf(v)),
  draw: (c, v) => lossScene(c.w, tOf(v)),
  readouts: [{ label: 'output a', get: (s) => s.a }, { label: 'loss L', get: (s) => s.loss }, { label: 'slope dL/dw', get: (s) => s.grad }],
});

const GRADS = [
  { w: 0.5, x: 2, t: 0.1 },
  { w: -1, x: 1.5, t: 0.9 },
  { w: 1, x: -1, t: 0.6 },
  { w: 0.25, x: 3, t: 0.2 },
];
const STEPS = [
  { w: 0.8, eta: 0.5, g: 0.12 },
  { w: -0.4, eta: 0.1, g: -0.3 },
  { w: 1.2, eta: 2, g: 0.05 },
  { w: 0.3, eta: 0.25, g: 0.4 },
];
const T_TASKS = [-1, 0.5, 2].map((t) => ({ t }));

const backpropLesson = {
  id: 'ai-u3-l3',
  title: 'Backpropagation',
  sources: [
    { title: BOOK, where: '§4.3.1 Computational Graphs (the forward pass, then local derivatives multiplied backwards; addition and multiplication nodes)', url: BP_URL },
    { title: BOOK, where: '§4.3.2 Backpropagation through an MLP (the backward pass, layer by layer)', url: BP_URL },
    { title: BOOK, where: '§4.1.4 Activation Functions (σ′(z) = σ(z)(1 − σ(z)))', url: MLP_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Gradient descent (unit 1) needs the slope of the loss for every weight. <b>Backpropagation</b> gets them all in one sweep. The forward pass computes the output and keeps every value on the way. The backward pass then starts at the loss and walks back, multiplying the local slope at each step (the chain rule). For one sigmoid neuron with z = w·x + b, a = σ(z) and loss L = ½(a − t)², the three local slopes are dL/da = a − t, da/dz = a(1 − a) and dz/dw = x, so <b>dL/dw = (a − t)·a(1 − a)·x</b>. A big network repeats the same few rules layer by layer.',
    },
    {
      type: 'sim',
      text: 'One neuron (x = 1, b = 0) is learning to output t = 0.818. The curve is its loss for each weight w; the amber line is the slope backprop computes at your w. Move w to where the slope is <b>zero</b>.',
      sim: backpropSim(),
      goal: { check: (s) => near(s.grad, 0), done: 'At w = 1.5 the output σ(1.5) equals the target, so a − t = 0 and the whole product is 0: the bottom of the loss. Everywhere else the slope\'s sign says which way gradient descent should move w.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, GRADS),
      text: (v) => `A sigmoid neuron with b = 0 and weight w = ${minus(v.w)} sees the input x = ${minus(v.x)} with target t = ${v.t}. Using L = ½(a − t)², what is dL/dw?`,
      answer: (v) => neuronGrad(v.w, 0, v.x, v.t).grad,
      unit: '',
      hint: 'Forward: z = w·x, a = σ(z). Backward: multiply (a − t), a(1 − a) and x.',
      solution: (v) => { const g = neuronGrad(v.w, 0, v.x, v.t); return [`z = ${minus(v.w)} × ${paren(v.x)} = ${num(v.w * v.x)}, a = σ(z) = ${num(g.a)}`, `a − t = ${num(g.a - v.t)}, a(1 − a) = ${num(g.a * (1 - g.a))}`, `dL/dw = ${num(g.a - v.t)} × ${num(g.a * (1 - g.a))} × ${paren(v.x)} = <b>${num(g.grad)}</b>`]; },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, STEPS),
      text: (v) => `Backprop gives dL/dw = ${minus(v.g)} at w = ${minus(v.w)}. With a learning rate η = ${v.eta}, what is w after one gradient-descent step?`,
      answer: (v) => v.w - v.eta * v.g,
      unit: '',
      hint: 'w ← w − η·dL/dw.',
      solution: (v) => [`w − η·dL/dw = ${minus(v.w)} − ${v.eta} × ${paren(v.g)} = <b>${num(v.w - v.eta * v.g)}</b>`],
    },
    {
      type: 'choice',
      text: 'In the graph e = p·q + r, with p = 3, q = −2 and r = 4, what is ∂e/∂p?',
      options: ['−2', '3', '1', '−6'],
      answer: 0,
      hint: 'Write u = p·q, so e = u + r. Walk back: what does the + pass to u, and what does the × pass to p?',
      why: 'An addition node passes the gradient back unchanged, so ∂e/∂u = 1. A multiplication node multiplies it by the other factor, so ∂e/∂p = 1 × q = −2. (The same walk gives ∂e/∂q = p = 3 and ∂e/∂r = 1.)',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, T_TASKS),
      text: (v) => `The target is now t = σ(${minus(v.t)}) = <b>${num(sigmoid(v.t))}</b>. Find the w where backprop's slope is zero, then press Check.`,
      sim: backpropSim(0),
      goal: { check: (s) => near(s.grad, 0) },
      hint: 'The slope is zero where a = t. Here a = σ(w), so…',
      solution: (v) => [`a = σ(w) equals t = σ(${minus(v.t)}) when <b>w = ${minus(v.t)}</b>.`],
    },
  ],
};

export default { id: 'ai-u3', title: 'Neural networks', lessons: [neuronLesson, xorLesson, backpropLesson] };
