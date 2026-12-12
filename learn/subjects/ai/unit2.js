// AI & Machine Learning, Unit 2: softmax (scores to probabilities), the cross-entropy loss, and
// measuring a classifier (accuracy, the confusion matrix, precision and recall).
import { plot } from '../../js/scene.js';
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The textbook this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Zhang, Lipton, Li & Smola, Dive into Deep Learning (d2l.ai)';
const URL = 'https://d2l.ai/';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;

// Softmax, with the largest score subtracted first so exp never overflows (the result is the same).
export function softmax(os) {
  const m = Math.max(...os);
  const e = os.map((o) => Math.exp(o - m));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / sum);
}
// ln(1/p) rather than −ln p, so a sure-and-right p = 1 gives 0, not −0.
export const crossEntropy = (p) => Math.log(1 / p);
// Points {s: score, y: 1 for the positive class}; a score at or above t is predicted positive.
export function confusion(points, t) {
  const c = { tp: 0, fp: 0, fn: 0, tn: 0 };
  for (const { s, y } of points) {
    const pos = s >= t - 1e-9;
    if (pos && y) c.tp++; else if (pos) c.fp++; else if (y) c.fn++; else c.tn++;
  }
  return c;
}
const ratio = (a, b) => (b === 0 ? 0 : a / b);
export const metrics = ({ tp, fp, fn, tn }) => ({
  accuracy: ratio(tp + tn, tp + fp + fn + tn),
  precision: ratio(tp, tp + fp),
  recall: ratio(tp, tp + fn),
});

// ---- Lesson 1: scores to probabilities ----
const CLASSES = ['resistor', 'capacitor', 'LED'];

function barsScene(ps) {
  return {
    x: [0, 3], y: [-0.16, 1.12], aspect: 1.5, axes: null, grid: false,
    shapes: [
      { type: 'line', from: [0, 0], to: [3, 0], tone: 'muted' },
      ...ps.flatMap((p, k) => [
        { type: 'rect', from: [k + 0.18, 0], to: [k + 0.82, Math.max(p, 0.004)], tone: k === 2 ? 'amber' : 'accent' },
        { type: 'text', at: [k + 0.5, p], text: num(p), anchor: 'middle', dy: -6 },
        { type: 'text', at: [k + 0.5, 0], text: CLASSES[k], tone: 'muted', anchor: 'middle', dy: 17 },
      ]),
    ],
  };
}

const softmaxSim = (start) => ({
  kind: 'scene',
  controls: CLASSES.map((name, k) => ({ id: `o${k + 1}`, label: `${name} score`, min: -2, max: 2, step: 0.5, value: start[k], unit: '' })),
  compute: (c) => {
    const p = softmax([c.o1, c.o2, c.o3]);
    return { p, sum: p[0] + p[1] + p[2] };
  },
  draw: (c, v, s) => barsScene(s.p),
  readouts: [{ label: 'sum of the probabilities', unit: '', get: (s) => s.sum }],
});

const TWO_CLASS = [[2, 1], [3, 0], [0.5, 1.5]];
const p1Of = ([a, b]) => 1 / (1 + Math.exp(-(a - b)));
const SOFTMAX_TASKS = [
  { text: 'make all three classes <b>equally likely</b>', check: (p) => near(p[0], p[1]) && near(p[1], p[2]), hint: 'Softmax only cares about the differences between scores.', solution: ['Give all three the same score, any value.', 'Then each probability is 1/3.'] },
  { text: 'make the model at least <b>70% sure it is a capacitor</b>', check: (p) => p[1] >= 0.7 - 1e-9, hint: 'Raise the capacitor score and lower the others.', solution: ['For example scores −2, 2, −2.', 'Then p(capacitor) = e² / (e² + 2e⁻²) ≈ 0.96.'] },
  { text: 'make <b>resistor and capacitor equally likely</b>, with <b>LED under 10%</b>', check: (p) => near(p[0], p[1]) && p[2] < 0.1, hint: 'Equal scores give equal probabilities. Then push the LED score well below them.', solution: ['For example scores 1, 1, −2.', 'p(LED) = e⁻² / (2e + e⁻²) ≈ 0.02.'] },
];

const scoresToProbs = {
  id: 'ai-u2-l1',
  title: 'Scores to probabilities',
  sources: [
    { title: BOOK, where: '§3.1 Softmax Regression (classification, one-hot labels, the softmax)', url: `${URL}chapter_linear-classification/softmax-regression.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>classifier</b> picks one of several classes, say whether a photo shows a resistor, a capacitor or an LED. Labels are written as <b>one-hot</b> vectors: a 1 for the true class and 0 for the rest, so "LED" is (0, 0, 1). The model gives each class a <b>score</b> (a logit), and the <b>softmax</b> turns the scores into probabilities: raise e to each score, then divide by their total. The results are all positive and add up to 1. The class with the biggest score still gets the biggest probability, so that is the prediction.',
    },
    {
      type: 'sim',
      text: 'Each slider sets one class\'s score. The bars are the softmax probabilities. Make the model at least <b>80% sure</b> the photo is an <b>LED</b>.',
      sim: softmaxSim([0, 0, 0]),
      goal: { check: (s) => s.p[2] >= 0.8 - 1e-9, done: 'The LED\'s score has to beat the others by enough: with scores 0, 0 and 2 it gets only e²/(e² + 2) ≈ 0.79, so the gap has to be a bit bigger. However you set the sliders, the three bars still add up to 1.' },
    },
    {
      type: 'choice',
      text: 'The classes are (resistor, capacitor, LED). What is the one-hot label for a photo of a <b>capacitor</b>?',
      options: ['(0, 1, 0)', '(1, 0, 0)', '(0, 0, 1)', '(1, 1, 0)'],
      answer: 0,
      hint: 'A single 1, in the true class\'s place.',
      why: 'The capacitor is the second class, so the vector has its 1 in the second place: (0, 1, 0).',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ o: pick(rng, TWO_CLASS) }),
      text: (v) => `A two-class model scores class A at <b>${v.o[0]}</b> and class B at <b>${v.o[1]}</b>. What probability does softmax give class A?`,
      answer: (v) => p1Of(v.o),
      unit: '',
      hint: 'p(A) = e<sup>a</sup> / (e<sup>a</sup> + e<sup>b</sup>). Dividing through by e<sup>a</sup> gives 1 / (1 + e<sup>−(a − b)</sup>).',
      solution: (v) => [`a − b = ${num(v.o[0] - v.o[1])}`, `p(A) = 1 / (1 + e<sup>${num(-(v.o[0] - v.o[1]))}</sup>) = <b>${num(p1Of(v.o))}</b>`],
    },
    {
      type: 'choice',
      text: 'What happens to the softmax probabilities if you add 5 to <b>every</b> score?',
      options: ['Nothing: they stay the same', 'They all get bigger', 'The biggest one becomes 1', 'They no longer add up to 1'],
      answer: 0,
      hint: 'Adding 5 multiplies every e<sup>score</sup> by the same e⁵.',
      why: 'Every term, and so the total, is multiplied by e⁵, which cancels in the division. Only the differences between scores matter.',
    },
    {
      type: 'choice',
      text: 'A model gives the scores resistor 1.2, capacitor 3.1, LED 0.4. Which class does it predict?',
      options: ['capacitor', 'resistor', 'LED', 'It can\'t say without the softmax'],
      answer: 0,
      hint: 'Softmax keeps the order of the scores.',
      why: 'The largest score gets the largest probability, so the prediction is the capacitor. You don\'t even need to work out the softmax to pick it.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, SOFTMAX_TASKS),
      text: (v) => `Set the scores to ${v.text}, then press Check.`,
      sim: softmaxSim([1, 0, -1]),
      goal: { check: (s, c, v) => v.check(s.p) },
      hint: (v) => v.hint,
      solution: (v) => v.solution,
    },
  ],
};

// ---- Lesson 2: cross-entropy loss ----
function lossScene(p) {
  return {
    // x runs past 1 so the axis labels sit clear of the curve.
    x: [0, 1.14], y: [0, 3.6], aspect: 1.3, axes: { x: 'p', y: 'loss' },
    shapes: [
      plot((x) => -Math.log(x), 0.05, 1, { tone: 'accent' }),
      { type: 'circle', at: [p, -Math.log(p)], r: 6, tone: 'amber' },
    ],
  };
}

const lossSim = {
  kind: 'scene',
  controls: [{ id: 'p', label: 'probability of the true class', min: 0.05, max: 1, step: 0.05, value: 0.3, unit: '' }],
  compute: (c) => ({ loss: crossEntropy(c.p) }),
  draw: (c) => lossScene(c.p),
  readouts: [{ label: 'loss', unit: '', get: (s) => s.loss }],
};

const LOSS_PS = [0.5, 0.25, 0.8];
const LOSS_SCORES = [[2, 0, 0], [1, 1, 0], [0, 2, 0]];
// not p = 0.1: −ln 0.1 ≈ 2.30 is d2l's own worked example
const LOSS_TASKS = [{ p: 0.5 }, { p: 0.2 }, { p: 0.8 }];

const crossEntropyLesson = {
  id: 'ai-u2-l2',
  title: 'Cross-entropy loss',
  sources: [
    { title: BOOK, where: '§3.1 Softmax Regression (the loss function: log-likelihood and cross-entropy)', url: `${URL}chapter_linear-classification/softmax-regression.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'To train a classifier we need a loss. The standard one is the <b>cross-entropy</b>: for each example, <b>loss = −ln p</b>, where p is the probability the model gave the <b>true</b> class. (The one-hot label picks that one probability out.) If the model is sure and right, p = 1 and the loss is 0. As p drops the loss grows, and it has no upper limit: a model that is sure and <b>wrong</b> pays the most. Over a data set we average the losses.',
    },
    {
      type: 'sim',
      text: 'Move the probability the model gives the true class. Get the loss <b>below 0.1</b>.',
      sim: lossSim,
      goal: { check: (s) => s.loss < 0.1, done: 'At p = 0.95 the loss is −ln 0.95 ≈ 0.05. At 0.9 it is 0.105, just above. Near p = 1 the curve is flat, so the last few percent of confidence earn little; near p = 0 it climbs steeply.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ p: pick(rng, LOSS_PS) }),
      text: (v) => `A model gives the true class a probability of <b>${v.p}</b>. What is the cross-entropy loss for this example (natural log)?`,
      answer: (v) => crossEntropy(v.p),
      unit: '',
      hint: 'loss = −ln p.',
      solution: (v) => [`−ln ${v.p} = <b>${num(crossEntropy(v.p))}</b>`],
    },
    {
      type: 'choice',
      text: 'The true class is LED. Model A says p(LED) = 0.6; model B says p(LED) = 0.9. Which has the lower loss on this example?',
      options: ['B: −ln 0.9 ≈ 0.11 is less than −ln 0.6 ≈ 0.51', 'A, because it is less sure', 'They are equal, because both pick LED', 'You can\'t tell without the other classes\' probabilities'],
      answer: 0,
      hint: 'Only the probability of the true class enters the loss.',
      why: 'Both models predict LED, so their accuracy is the same here, but the loss rewards B for being more confident: 0.11 against 0.51.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ o: pick(rng, LOSS_SCORES) }),
      text: (v) => `The true class is resistor. The model's scores are resistor <b>${v.o[0]}</b>, capacitor <b>${v.o[1]}</b>, LED <b>${v.o[2]}</b>. What is the loss?`,
      answer: (v) => crossEntropy(softmax(v.o)[0]),
      unit: '',
      hint: 'Softmax first, to get p(resistor). Then take −ln.',
      solution: (v) => [`p(resistor) = e<sup>${v.o[0]}</sup> / (e<sup>${v.o[0]}</sup> + e<sup>${v.o[1]}</sup> + e<sup>${v.o[2]}</sup>) = ${num(softmax(v.o)[0])}`, `loss = −ln ${num(softmax(v.o)[0])} = <b>${num(crossEntropy(softmax(v.o)[0]))}</b>`],
    },
    {
      type: 'choice',
      text: 'We judge a classifier by its accuracy. Why don\'t we train it by making the accuracy go up directly?',
      options: ['Accuracy only jumps when a prediction flips, so it has no slope for gradient descent to follow', 'Accuracy is too slow to compute', 'Accuracy can go above 100%', 'Gradient descent can only make things smaller'],
      answer: 0,
      hint: 'Think about unit 1\'s gradient descent. What does it need from the function it walks down?',
      why: 'Nudging a weight a little rarely changes any prediction, so accuracy stays flat and then steps. Its slope is zero almost everywhere. Cross-entropy changes smoothly with every weight, so it always gives a direction to improve.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, LOSS_TASKS),
      text: (v) => `Set the probability so the loss is <b>${num(crossEntropy(v.p))}</b>, then press Check.`,
      sim: lossSim,
      goal: { check: (s, c, v) => near(c.p, v.p) },
      hint: 'Undo the log: p = e<sup>−loss</sup>.',
      solution: (v) => [`p = e<sup>−${num(crossEntropy(v.p))}</sup> = <b>${v.p}</b>`],
    },
  ],
};

// ---- Lesson 3: measuring a classifier ----
const FAULTY = [0.35, 0.5, 0.6, 0.7, 0.8, 0.9];
const GOOD = [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.45, 0.55, 0.65, 0.75];
const JOINTS = [...FAULTY.map((s) => ({ s, y: 1 })), ...GOOD.map((s) => ({ s, y: 0 }))];
const T_GRID = Array.from({ length: 21 }, (_, k) => k / 20);
const BEST_ACC = Math.max(...T_GRID.map((t) => metrics(confusion(JOINTS, t)).accuracy));

function thresholdScene(t) {
  return {
    // No y axis: the rows only separate faulty from good. The score ticks are drawn here.
    x: [-0.03, 1.03], y: [-0.2, 1], aspect: 1.6, axes: null, grid: false,
    shapes: [
      { type: 'rect', from: [t, 0.05], to: [1, 0.95], tone: 'amber' },
      { type: 'line', from: [0, 0], to: [1, 0], tone: 'muted' },
      ...[0, 0.25, 0.5, 0.75, 1].map((x) => ({ type: 'text', at: [x, -0.04], text: String(x), tone: 'muted', anchor: x === 0 ? 'start' : x === 1 ? 'end' : 'middle', dy: 12 })),
      { type: 'text', at: [0.5, -0.04], text: 'score', tone: 'muted', anchor: 'middle', dy: 30 },
      { type: 'line', from: [t, 0.02], to: [t, 0.98], tone: 'ink', width: 2 },
      { type: 'text', at: [0.01, 0.72], text: 'faulty', tone: 'wrong', dy: -14 },
      { type: 'text', at: [0.01, 0.3], text: 'good', tone: 'right', dy: -14 },
      ...(t <= 0.75 ? [{ type: 'text', at: [1, 0.95], text: 'flagged', anchor: 'end', dx: -4, dy: 14 }] : []),
      ...FAULTY.map((s) => ({ type: 'circle', at: [s, 0.72], r: 6, tone: 'wrong' })),
      ...GOOD.map((s) => ({ type: 'circle', at: [s, 0.3], r: 6, tone: 'right' })),
    ],
  };
}

const thresholdSim = {
  kind: 'scene',
  controls: [{ id: 't', label: 'threshold', min: 0, max: 1, step: 0.05, value: 0.95, unit: '' }],
  compute: (c) => {
    const cm = confusion(JOINTS, c.t);
    return { ...cm, ...metrics(cm) };
  },
  draw: (c) => thresholdScene(c.t),
  readouts: [
    { label: 'faulty caught (of 6)', unit: '', get: (s) => s.tp },
    { label: 'false alarms', unit: '', get: (s) => s.fp },
    { label: 'accuracy', unit: '', get: (s) => s.accuracy },
  ],
};

const COUNTS = [{ tp: 40, fp: 10, fn: 5, tn: 45 }, { tp: 8, fp: 2, fn: 12, tn: 78 }];
const WHICH = [
  { k: 'accuracy', how: (c) => `(TP + TN) / total = (${c.tp} + ${c.tn}) / ${c.tp + c.fp + c.fn + c.tn}` },
  { k: 'recall', how: (c) => `TP / (TP + FN) = ${c.tp} / (${c.tp} + ${c.fn})` },
  { k: 'precision', how: (c) => `TP / (TP + FP) = ${c.tp} / (${c.tp} + ${c.fp})` },
];
const THRESH_TASKS = [
  { text: 'raise <b>no false alarms</b> while catching as many faulty joints as you can', check: (s) => s.fp === 0 && s.tp === 2, hint: 'Every good joint must fall below the threshold. Then catch whatever faulty ones are left above it.', solution: ['The highest-scoring good joint is at 0.75, so the threshold must be above it.', 'At t = 0.8 you catch the 2 faulty joints at 0.8 and 0.9, with no false alarms.'] },
  { text: 'get the <b>highest accuracy</b> you can', check: (s) => near(s.accuracy, BEST_ACC), hint: 'Count the right answers: faulty joints flagged plus good joints passed.', solution: [`The best accuracy is ${num(BEST_ACC)}: 12 of the 16 joints right.`, 'Thresholds 0.5, 0.6, 0.7 and 0.8 all reach it.'] },
];

const measuring = {
  id: 'ai-u2-l3',
  title: 'Measuring a classifier',
  sources: [
    { title: BOOK, where: '§3.4 Measuring Classifiers (accuracy, the confusion matrix, precision and recall, decision thresholds)', url: `${URL}chapter_linear-classification/classification.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Accuracy</b> is the fraction of examples a classifier gets right. For a yes/no question (is this solder joint faulty?) the results fill a 2 × 2 <b>confusion matrix</b>: true positives TP (faulty, flagged), false positives FP (good, flagged: false alarms), false negatives FN (faulty, missed) and true negatives TN. <b>Recall</b> = TP/(TP + FN) is the share of faulty joints caught. <b>Precision</b> = TP/(TP + FP) is the share of flags that are really faulty. A model that outputs a score flags everything at or above a <b>threshold</b>, and moving the threshold trades one against the other.',
    },
    {
      type: 'sim',
      text: 'A checker has scored 16 solder joints: red ones are really faulty, green ones are good. Everything at or right of the threshold is flagged. Catch <b>every faulty joint</b> with as <b>few false alarms</b> as possible.',
      sim: thresholdSim,
      goal: { check: (s) => s.tp === 6 && s.fp === 5, done: 'The lowest faulty joint scores 0.35, so the threshold can be no higher than that. At 0.35 recall is 1, but 5 good joints are flagged too: precision 6/11 ≈ 0.55. Catching everything costs false alarms.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ c: pick(rng, COUNTS), w: pick(rng, WHICH) }),
      text: (v) => `A classifier's confusion matrix has TP = ${v.c.tp}, FP = ${v.c.fp}, FN = ${v.c.fn} and TN = ${v.c.tn}. What is its <b>${v.w.k}</b>, as a decimal (like 0.5)?`,
      answer: (v) => metrics(v.c)[v.w.k],
      unit: '',
      hint: 'Accuracy = (TP + TN)/total, recall = TP/(TP + FN), precision = TP/(TP + FP).',
      solution: (v) => [`${v.w.k} = ${v.w.how(v.c)}`, `= <b>${num(metrics(v.c)[v.w.k])}</b>`],
    },
    {
      type: 'choice',
      text: 'On a production line, 1 board in 50 is faulty. A "checker" that always answers "good" is 98% accurate. What is wrong with it?',
      options: ['It catches no faulty boards at all: its recall is 0', 'Nothing; 98% is excellent', 'Its accuracy is really 50%', 'It raises too many false alarms'],
      answer: 0,
      hint: 'How many faulty boards does it flag?',
      why: 'Accuracy is high only because faulty boards are rare. The checker never flags one, so TP = 0 and recall = 0. When one class is rare, look at recall and precision, not just accuracy.',
    },
    {
      type: 'choice',
      text: 'You raise the threshold. What usually happens?',
      options: ['Fewer false alarms, but more faulty joints missed', 'More false alarms and fewer misses', 'Both false alarms and misses go down', 'Nothing changes; the threshold only affects speed'],
      answer: 0,
      hint: 'A higher threshold flags fewer joints.',
      why: 'Flagging fewer joints drops some false alarms, which raises precision, but it also lets more faulty joints through, which lowers recall.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, THRESH_TASKS),
      text: (v) => `Same 16 joints. Set the threshold to ${v.text}, then press Check.`,
      sim: thresholdSim,
      goal: { check: (s, c, v) => v.check(s) },
      hint: (v) => v.hint,
      solution: (v) => v.solution,
    },
  ],
};

export default { id: 'ai-u2', title: 'Classification', lessons: [scoresToProbs, crossEntropyLesson, measuring] };
