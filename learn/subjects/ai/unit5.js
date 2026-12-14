// AI & Machine Learning, Unit 5: clustering. Distance and the nearest centre, the steps of
// k-means and why its starting points matter, and choosing the number of clusters k.
import { formatValue as num } from '../../js/answer.js';
import { makeRng, pick } from '../../js/random.js';

// The free textbook this unit is checked against. Lesson text is our own wording.
const BOOK = 'Austin, Understanding Linear Algebra (LibreTexts)';
const URL = 'https://math.libretexts.org/Bookshelves/Linear_Algebra/Understanding_Linear_Algebra_(Austin)/06%3A_Orthogonality_and_Least_Squares/6.01%3A_The_dot_product';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;

// ---- The data and the algorithm ----
// Our 15 points: five lower left, five lower right, five at the top.
export const POINTS = [
  [1, 2], [2, 1], [2, 3], [3, 2], [1.5, 1.5],
  [7, 2], [8, 1.5], [8, 3], [9, 2], [7.5, 2.5],
  [4, 7], [5, 8], [6, 7], [5, 6.5], [4.5, 8.5],
];

const sq = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const dist = (a, b) => Math.sqrt(sq(a, b));
// The index of the closest centre; of two equally close, the first.
export function nearest(p, centres) {
  let best = 0;
  for (let i = 1; i < centres.length; i++) if (sq(p, centres[i]) < sq(p, centres[best]) - 1e-12) best = i;
  return best;
}
export const assign = (points, centres) => points.map((p) => nearest(p, centres));
// Each cluster's centroid (the average of its points). A centre that won no points stays put.
export function centroids(points, labels, old) {
  return old.map((c, j) => {
    const mine = points.filter((_, i) => labels[i] === j);
    if (!mine.length) return [...c];
    return [mine.reduce((s, p) => s + p[0], 0) / mine.length, mine.reduce((s, p) => s + p[1], 0) / mine.length];
  });
}
// k-means from the given starting centres: assign, then (move each centre to its cluster's
// centroid, reassign) until no point changes cluster. Step 0 is the first assignment, where
// every point counts as changed.
export function kmeansSteps(points, init) {
  let centres = init.map((c) => [...c]), labels = assign(points, centres);
  const run = [{ centres, labels, changed: points.length }];
  for (let k = 0; k < 50; k++) {
    centres = centroids(points, labels, centres);
    const next = assign(points, centres);
    const changed = next.filter((l, i) => l !== labels[i]).length;
    labels = next;
    run.push({ centres, labels, changed });
    if (!changed) break;
  }
  return run;
}
// The average squared distance from each point to the centre of its own cluster.
export const objective = (points, centres, labels) => points.reduce((s, p, i) => s + sq(p, centres[labels[i]]), 0) / points.length;
const endOf = (init) => { const last = kmeansSteps(POINTS, init).at(-1); return { ...last, obj: objective(POINTS, last.centres, last.labels) }; };
// The smallest objective from 30 runs, each starting from k different data points picked at random.
export function bestObjective(points, k) {
  const rng = makeRng(7);
  let best = Infinity;
  for (let t = 0; t < 30; t++) {
    const idx = [];
    while (idx.length < k) { const i = Math.floor(rng() * points.length); if (!idx.includes(i)) idx.push(i); }
    const last = kmeansSteps(points, idx.map((i) => points[i])).at(-1);
    best = Math.min(best, objective(points, last.centres, last.labels));
  }
  return best;
}

// ---- Drawing ----
const TONES = ['accent', 'amber', 'right', 'wrong', 'muted', 'ink', 'accent', 'amber'];
function clusterScene(centres, labels, { starts = [], trails = [] } = {}) {
  const shapes = [];
  for (const t of trails) shapes.push({ type: 'polyline', points: t.points, tone: t.tone, width: 1.5, dash: true });
  POINTS.forEach((p, i) => shapes.push({ type: 'line', from: p, to: centres[labels[i]], tone: TONES[labels[i]], width: 1 }));
  POINTS.forEach((p, i) => shapes.push({ type: 'circle', at: p, r: 4, tone: TONES[labels[i]] }));
  for (const s of starts) shapes.push({ type: 'circle', at: s, r: 6, tone: 'muted', hollow: true });
  centres.forEach((c, j) => shapes.push({ type: 'circle', at: c, r: 8, tone: TONES[j], hollow: true }, { type: 'text', at: c, text: String(j + 1), anchor: 'middle', dy: -12, tone: TONES[j] }));
  return { x: [0, 10], y: [0, 10], aspect: 1.15, axes: { x: 'x', y: 'y' }, shapes };
}

// ---- Lesson 1: distance and the nearest centre ----
const C1 = [2, 2], C2 = [8, 2.5];
const TOP = [10, 11, 12, 13, 14];
function nearestState(c) {
  const centres = [C1, C2, [c.x, c.y]];
  const labels = assign(POINTS, centres);
  return { centres, labels, won: labels.filter((l) => l === 2).length, top: TOP.every((i) => labels[i] === 2) };
}
const nearestSim = {
  kind: 'scene',
  controls: [
    { id: 'x', label: 'centre 3: x', min: 0, max: 10, step: 0.5, value: 5 },
    { id: 'y', label: 'centre 3: y', min: 0, max: 10, step: 0.5, value: 1 },
  ],
  compute: (c) => nearestState(c),
  draw: (c, v, s) => clusterScene(s.centres, s.labels),
  readouts: [{ label: 'points won by centre 3', get: (s) => s.won }],
};

const pt = ([x, y]) => `(${num(x)}, ${num(y)})`;
const DISTS = [[[2, 1], [7, 4]], [[3, 8], [6, 2]], [[1, 6], [9, 0]], [[0.5, 2], [4, 7.5]]].map(([a, b]) => ({ a, b }));
const WHICH = [[[4, 3], [1, 1], [6, 7]], [[5, 5], [2, 1], [8, 8]], [[3, 4], [0, 0], [6, 8]], [[7, 2], [4, 6], [9, 6]]].map(([p, a, b]) => ({ p, a, b }));
const SQS = [[[1, 3], [4, 7]], [[6, 2], [3, 1]], [[2, 9], [7, 8]], [[5, 5], [5, 1]]].map(([a, b]) => ({ a, b }));
const WINS = [2, 3, 4].map((n) => ({ n }));

const nearestLesson = {
  id: 'ai-u5-l1',
  title: 'Distance & the nearest centre',
  sources: [
    { title: BOOK, where: '§6.1.2 k-means clustering (data points as vectors; the distance |v − w|; a cluster is the points closest to its centre)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `So far every model learned from labelled examples. <b>Clustering</b> finds groups in data that has no labels at all: readings from sensors, customers, pixels. Treat each data point as a vector, here (x, y). The distance between two points is the length of their difference, <b>|v − w| = √((x₁ − x₂)² + (y₁ − y₂)²)</b>. Pick some <b>centres</b>, then put every point in the cluster of the centre <b>closest</b> to it.`,
    },
    {
      type: 'sim',
      text: `Each dot joins its nearest centre, and its line and colour show which. Centres 1 and 2 are fixed; move centre 3. Place it so that it wins <b>exactly the five points at the top</b>, and nothing else.`,
      sim: nearestSim,
      goal: { check: (s) => s.won === 5 && s.top, done: 'Each point simply compares its distance to the three centres. Near the middle of the top group, centre 3 is closer to all five top points than 1 or 2 are, and further from every other point.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, DISTS),
      text: (v) => `How far apart are the points ${pt(v.a)} and ${pt(v.b)}?`,
      answer: (v) => dist(v.a, v.b),
      hint: 'Square the difference in x and the difference in y, add, then take the square root.',
      solution: (v) => [`√((${num(v.b[0])} − ${num(v.a[0])})² + (${num(v.b[1])} − ${num(v.a[1])})²) = √${num(sq(v.a, v.b))} = <b>${num(dist(v.a, v.b))}</b>`],
    },
    {
      type: 'choice',
      gen: (rng) => pick(rng, WHICH),
      text: (v) => `Centre A is at ${pt(v.a)} and centre B at ${pt(v.b)}. Which cluster does the point ${pt(v.p)} join?`,
      options: ['Centre A\'s', 'Centre B\'s', 'Neither: it is equally far from both'],
      answer: (v) => (near(sq(v.p, v.a), sq(v.p, v.b)) ? 2 : sq(v.p, v.a) < sq(v.p, v.b) ? 0 : 1),
      hint: 'Compare the two squared distances: the square roots don\'t change which is smaller.',
      why: (v) => `Squared distances: ${num(sq(v.p, v.a))} to A and ${num(sq(v.p, v.b))} to B. ${near(sq(v.p, v.a), sq(v.p, v.b)) ? 'They are equal, so a program needs a rule for ties, such as "the first centre wins".' : `The point joins the closer one, ${sq(v.p, v.a) < sq(v.p, v.b) ? 'A' : 'B'}.`}`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SQS),
      text: (v) => `Clustering often works with squared distances, which skip the square root. What is the squared distance between ${pt(v.a)} and ${pt(v.b)}?`,
      answer: (v) => sq(v.a, v.b),
      hint: '(x₁ − x₂)² + (y₁ − y₂)²',
      solution: (v) => [`(${num(v.b[0])} − ${num(v.a[0])})² + (${num(v.b[1])} − ${num(v.a[1])})² = <b>${num(sq(v.a, v.b))}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, WINS),
      text: (v) => `Move centre 3 so that it wins <b>exactly ${v.n} points</b>, then press Check.`,
      sim: nearestSim,
      goal: { check: (s, c, v) => s.won === v.n },
      hint: 'Start near one group and edge centre 3 away until the count drops to the number you want.',
      solution: (v) => [`Any place where exactly ${v.n} points are closer to centre 3 than to 1 or 2 works.`, 'For example, put it just outside the top group, so it takes only the top points nearest to it.'],
    },
  ],
};

// ---- Lesson 2: the k-means steps ----
const CORNER = [[0, 0], [1, 0], [0, 1]];
const CORNER_RUN = kmeansSteps(POINTS, CORNER);
const SETTLED = CORNER_RUN.length - 1; // the first step at which no point changes
const stepState = (c) => {
  const s = CORNER_RUN[Math.min(c.step, SETTLED)];
  return { ...s, changed: c.step > SETTLED ? 0 : s.changed, obj: objective(POINTS, s.centres, s.labels) };
};
const stepSim = {
  kind: 'scene',
  controls: [{ id: 'step', label: 'step', min: 0, max: SETTLED + 2, step: 1, value: 0 }],
  compute: (c) => stepState(c),
  draw: (c, v, s) => clusterScene(s.centres, s.labels, {
    starts: CORNER,
    trails: c.step === 0 ? [] : [0, 1, 2].map((j) => ({ points: CORNER_RUN.slice(0, Math.min(c.step, SETTLED) + 1).map((r) => r.centres[j]), tone: TONES[j] })),
  }),
  readouts: [
    { label: 'objective', get: (s) => s.obj },
    { label: 'points that moved', get: (s) => s.changed },
  ],
};

// Six starting picks: three data points each (by index into POINTS).
export const STARTS = [[0, 1, 5], [3, 4, 8], [6, 11, 12], [0, 5, 10], [11, 12, 14], [1, 9, 13]];
const startRun = STARTS.map((idx) => endOf(idx.map((i) => POINTS[i])));
const BEST_START = Math.min(...startRun.map((r) => r.obj));
const startSim = {
  kind: 'scene',
  controls: [{ id: 'start', label: 'starting pick', min: 1, max: STARTS.length, step: 1, value: 1 }],
  compute: (c) => startRun[c.start - 1],
  draw: (c, v, s) => clusterScene(s.centres, s.labels, { starts: STARTS[c.start - 1].map((i) => POINTS[i]) }),
  readouts: [{ label: 'objective at the end', get: (s) => s.obj }],
};

const CENTROIDS = [[[1, 4], [3, 8], [8, 3]], [[2, 5], [6, 1], [7, 9]], [[0.5, 2], [2.5, 6], [3, 1]], [[4, 4], [9, 2], [5, 6]]].map((ps) => ({ ps }));
const SMALL = [
  [[[1, 1], [3, 1]], [[6, 5]]],
  [[[0, 2], [4, 2]], [[7, 7], [9, 7]]],
  [[[2, 2], [2, 6]], [[8, 1]]],
  [[[1, 5], [3, 5], [5, 5]], [[9, 0]]],
].map((cl) => ({ cl }));
const smallObj = (cl) => {
  const pts = cl.flat(), labels = cl.flatMap((ps, j) => ps.map(() => j));
  return objective(pts, centroids(pts, labels, cl.map(() => [0, 0])), labels);
};
const avg = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;

const stepsLesson = {
  id: 'ai-u5-l2',
  title: 'The k-means steps',
  sources: [
    { title: BOOK, where: '§6.1.2 k-means clustering (the algorithm; centroids; the objective; different starting points can give different clusterings)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `Where should the centres go? <b>k-means</b> finds them for k clusters:<br>1. Choose k starting centres, often k data points picked at random.<br>2. Put each point in the cluster of its nearest centre.<br>3. Move each centre to its cluster's <b>centroid</b>, the average of its points.<br>4. Repeat steps 2 and 3 until no point changes cluster.<br>To compare clusterings we use the <b>objective</b>: the average squared distance from each point to its own cluster's centroid. Smaller means tighter clusters.`,
    },
    {
      type: 'sim',
      text: `Three centres start badly placed, bunched in the bottom-left corner (grey rings). Each step moves every centre to its cluster's centroid and then reassigns the points; the dashed trails show where the centres went. Step on until <b>a step changes no point's cluster</b>.`,
      sim: stepSim,
      goal: { check: (s, c) => c.step === SETTLED, done: `It settled at step ${SETTLED}: after that, moving the centres to their centroids leaves every point where it is, so nothing would ever change again. The objective fell from ${num(objective(POINTS, CORNER_RUN[0].centres, CORNER_RUN[0].labels))} to ${num(objective(POINTS, CORNER_RUN.at(-1).centres, CORNER_RUN.at(-1).labels))} along the way.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CENTROIDS),
      text: (v) => `A cluster holds the points ${v.ps.map(pt).join(', ')}. What is the x-coordinate of its centroid?`,
      answer: (v) => avg(v.ps.map((p) => p[0])),
      hint: 'The centroid is the average of the points: average the x-coordinates.',
      solution: (v) => [`(${v.ps.map((p) => num(p[0])).join(' + ')}) / ${v.ps.length} = <b>${num(avg(v.ps.map((p) => p[0])))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SMALL),
      text: (v) => `${v.cl.map((ps, j) => `Cluster ${j + 1} holds ${ps.map(pt).join(' and ')}`).join('; ')}. What is the objective (the average squared distance from each point to its own cluster's centroid)?`,
      answer: (v) => smallObj(v.cl),
      hint: 'Find each centroid first, then each point\'s squared distance to it, then average over all the points.',
      solution: (v) => {
        const pts = v.cl.flat(), labels = v.cl.flatMap((ps, j) => ps.map(() => j));
        const cs = centroids(pts, labels, v.cl.map(() => [0, 0]));
        return [`Centroids: ${cs.map(pt).join(' and ')}`, `Squared distances: ${pts.map((p, i) => num(sq(p, cs[labels[i]]))).join(', ')}`, `Average over ${pts.length} points: <b>${num(smallObj(v.cl))}</b>`];
      },
    },
    {
      type: 'explain',
      text: `k-means always stops, but not always at the best answer. Where it ends depends on where it starts: two starts can settle into different clusterings with different objectives. The usual remedy is to run it several times from different random starts and keep the clustering with the <b>smallest objective</b>.`,
    },
    {
      type: 'sim',
      text: `Each starting pick uses three of the data points (grey rings) as the first centres and runs k-means to the end. Pick 1 settles with two groups sharing a centre. Try the picks and find one that ends with the <b>lowest objective</b>.`,
      sim: startSim,
      goal: { check: (s) => near(s.obj, BEST_START), done: `Picks 2, 4 and 6 all end at ${num(BEST_START)}, with one centre in each group. Picks 1, 3 and 5 end above 6: one centre is stuck between two groups while the other two split the third group between them. Nothing in the steps can undo that, which is why we run several starts.` },
    },
    {
      type: 'choice',
      text: 'When does k-means stop?',
      options: [
        'When an update changes no point\'s cluster',
        'When the objective reaches zero',
        'After exactly k steps',
        'When every cluster has the same number of points',
      ],
      answer: 0,
      hint: 'Look at step 4 of the algorithm.',
      why: 'Once no point changes cluster, the centroids don\'t move either, so every later step would repeat the same clustering. The objective is rarely zero, and clusters can be any size.',
    },
  ],
};

// ---- Lesson 3: choosing k ----
const KS = [1, 2, 3, 4, 5, 6, 7, 8];
const ELBOW = KS.map((k) => bestObjective(POINTS, k));
const kState = (c) => ({ obj: ELBOW[c.k - 1], drop: ELBOW[c.k - 2] - ELBOW[c.k - 1] });
const elbowSim = {
  kind: 'scene',
  controls: [{ id: 'k', label: 'clusters k', min: 2, max: 8, step: 1, value: 2 }],
  compute: (c) => kState(c),
  draw: (c) => ({
    x: [0.5, 8.5], y: [0, 14.5], axes: { x: 'k', y: 'objective' },
    shapes: [
      { type: 'polyline', points: KS.map((k) => [k, ELBOW[k - 1]]), tone: 'accent', width: 2.5 },
      ...KS.map((k) => ({ type: 'circle', at: [k, ELBOW[k - 1]], r: k === c.k ? 6 : 3.5, tone: k === c.k ? 'right' : 'accent' })),
    ],
  }),
  readouts: [
    { label: 'objective', get: (s) => s.obj },
    { label: 'drop from k − 1', get: (s) => s.drop },
  ],
};
const leastK = (cap) => KS.find((k) => ELBOW[k - 1] < cap);

const ONE_D = [[2, 4, 9], [10, 12, 14, 16], [3, 7, 8], [1, 1, 4]].map((xs) => ({ xs }));
const CENTROID_Y = [[[1, 2], [5, 4], [3, 9], [7, 1]], [[2, 6], [4, 2], [8, 7], [6, 1]], [[0, 3], [9, 5], [4, 8], [3, 0]]].map((ps) => ({ ps }));
const CAPS = [1, 0.6, 0.35].map((cap) => ({ cap }));
const obj1 = (xs) => { const m = avg(xs); return avg(xs.map((x) => (x - m) ** 2)); };

const chooseLesson = {
  id: 'ai-u5-l3',
  title: 'Choosing k',
  sources: [
    { title: BOOK, where: '§6.1.2 k-means clustering (run several times and keep the smallest objective; the elbow plot; one cluster per point defeats the point)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `k-means needs k before it starts. More clusters always let the points sit closer to a centre, so the best objective keeps falling as k grows. Taken to the end, with one cluster per point, the objective is 0, and the grouping tells you nothing. So plot the best objective for each k (the best of several runs). The plot drops steeply at first, then flattens. The bend, called the <b>elbow</b>, is a good choice: beyond it, extra clusters buy little.`,
    },
    {
      type: 'sim',
      text: `The plot shows the best objective from 30 runs for each k on our 15 points. Move k and read how much the objective dropped from k − 1. Find the <b>elbow</b>: the k after which adding another cluster stops paying off.`,
      sim: elbowSim,
      goal: { check: (s, c) => c.k === 3, done: `Going from 2 to 3 clusters cuts the objective by ${num(ELBOW[1] - ELBOW[2])}; going from 3 to 4 only by ${num(ELBOW[2] - ELBOW[3])}. The data really has three groups, and k = 3 finds them.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ONE_D),
      text: (v) => `Clustering works in one dimension too. The readings ${v.xs.join(', ')} form one cluster. What is its objective (the average squared distance to the centroid)?`,
      answer: (v) => obj1(v.xs),
      hint: 'The centroid is the mean of the readings.',
      solution: (v) => [`centroid = ${num(avg(v.xs))}`, `squared distances: ${v.xs.map((x) => num((x - avg(v.xs)) ** 2)).join(', ')}`, `average: <b>${num(obj1(v.xs))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CENTROID_Y),
      text: (v) => `A cluster holds ${v.ps.map(pt).join(', ')}. What is the y-coordinate of its centroid?`,
      answer: (v) => avg(v.ps.map((p) => p[1])),
      hint: 'Average the y-coordinates.',
      solution: (v) => [`(${v.ps.map((p) => num(p[1])).join(' + ')}) / ${v.ps.length} = <b>${num(avg(v.ps.map((p) => p[1])))}</b>`],
    },
    {
      type: 'choice',
      text: 'Why not just pick the k with the smallest objective?',
      options: [
        'The objective always falls as k grows: with one cluster per point it is 0, and the grouping means nothing',
        'Large k makes k-means fail to stop',
        'The objective rises again after the elbow',
        'k must always equal 3',
      ],
      answer: 0,
      hint: 'What happens to the objective if every point is its own cluster?',
      why: 'With k equal to the number of points, every point is its own centroid and the objective is 0. That "perfect" score just restates the data. The elbow balances a low objective against a small k.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, CAPS),
      text: (v) => `Find the <b>smallest k</b> whose best objective is below <b>${num(v.cap)}</b>, then press Check.`,
      sim: elbowSim,
      goal: { check: (s, c, v) => c.k === leastK(v.cap) },
      hint: 'Raise k one at a time and watch the objective readout.',
      solution: (v) => [`Best objectives: ${KS.slice(1).map((k) => `k = ${k}: ${num(ELBOW[k - 1])}`).join(', ')}.`, `The first below ${num(v.cap)} is k = <b>${leastK(v.cap)}</b>.`],
    },
  ],
};

export default {
  id: 'ai-u5',
  title: 'Clustering',
  lessons: [nearestLesson, stepsLesson, chooseLesson],
};
