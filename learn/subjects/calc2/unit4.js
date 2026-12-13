// Calculus II, Unit 4: sequences and series: a sequence and its limit (a capacitor sampled as
// it charges), partial sums building a square wave from sines, and two convergence tests (the
// Ratio Test and the Alternating Series Test with its error bound).
import { plot } from '../../js/scene.js';
import { formatValue as num, minus } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Boelkins, Active Calculus (2nd ed.)';
const sec = (s) => `https://activecalculus.org/single2e/${s}.html`;
const LIEC1 = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC2 = 'Kuphaldt, Lessons In Electric Circuits, Vol. II (AC)';
const LIEC_DC16 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_16.html';
const LIEC_AC7 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC_7.html';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const NB = ' '; // a no-break space, so "5 V" never wraps at phone width
const SUB = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
const SUP = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);

// ---- Lesson 1: sequences ----
// r⁰, r¹, …, rᴺ.
export const rTerms = (r, N) => Array.from({ length: N + 1 }, (_, n) => r ** n);
// A capacitor charging towards V, read every Δt: each reading closes the fraction k of the gap.
export const sampled = (V, k, n) => V * (1 - (1 - k) ** n);
// The first sample n at which the gap (1 − k)ⁿ is down to p (k > 0, so this ends).
export function samplesWithin(k, p) {
  let n = 0;
  while ((1 - k) ** n > p + 1e-12) n++;
  return n;
}
const K_GRID = Array.from({ length: 20 }, (_, i) => Number(((i + 1) * 0.05).toFixed(2)));
// The smallest k on the slider's grid that is within p by sample n.
export const smallestK = (n, p) => K_GRID.find((k) => samplesWithin(k, p) <= n);

const R_Y = 2.5;
function powersScene(r) {
  const dots = rTerms(r, 15);
  return {
    x: [-0.5, 15.5], y: [-R_Y - 0.3, R_Y + 0.3], axes: { x: 'n', y: '' },
    shapes: [
      { type: 'line', from: [-0.5, 0], to: [15.5, 0], tone: 'muted', width: 1 },
      ...dots.map((y, n) => ({ type: 'circle', at: [n, Math.max(-R_Y, Math.min(R_Y, y))], r: 4.5, tone: Math.abs(y) > R_Y ? 'wrong' : 'accent' })),
    ],
  };
}

const powersSim = {
  kind: 'scene',
  controls: [{ id: 'r', label: 'ratio r', min: -1.5, max: 1.5, step: 0.1, value: 0.5, unit: '' }],
  compute: (c) => ({ last: c.r ** 15 }),
  draw: (c) => powersScene(c.r),
  readouts: [{ label: 'r¹⁵', unit: '', get: (s) => s.last }],
};

const V_CAP = 5;
function samplesScene(k, by) {
  const shapes = [
    { type: 'rect', from: [-0.5, V_CAP * 0.99], to: [20.5, V_CAP], tone: 'right' },
    { type: 'line', from: [-0.5, V_CAP], to: [20.5, V_CAP], tone: 'right', width: 1.5, dash: true },
    { type: 'line', from: [by, 0], to: [by, 5.6], tone: 'amber', width: 1.5, dash: true },
  ];
  for (let n = 0; n <= 20; n++) {
    const v = sampled(V_CAP, k, n);
    shapes.push({ type: 'circle', at: [n, v], r: 4, tone: V_CAP - v <= 0.01 * V_CAP + 1e-12 ? 'right' : 'accent' });
  }
  shapes.push(
    { type: 'text', at: [20.3, 5.22], text: 'green: within 1 %', anchor: 'end', tone: 'right' },
    { type: 'text', at: [by + 0.3, 1], text: `sample ${by}`, tone: 'amber' },
  );
  return { x: [-0.5, 20.5], y: [0, 5.6], axes: { x: 'sample n', y: 'vₙ (V)' }, shapes };
}

const samplesSim = {
  kind: 'scene',
  controls: [{ id: 'k', label: 'fraction closed per sample k', min: 0.05, max: 1, step: 0.05, value: 0.1, unit: '' }],
  compute: (c) => ({ v10: sampled(V_CAP, c.k, 10), first: samplesWithin(c.k, 0.01) }),
  draw: (c, v) => samplesScene(c.k, v.n !== undefined ? v.n : 10),
  readouts: [
    { label: 'v₁₀', unit: 'V', get: (s) => s.v10 },
    { label: 'first sample within 1 %', unit: '', get: (s) => s.first },
  ],
};
export const SAMPLE_TASKS = [5, 7, 14, 20];

const READINGS = [5, 12].flatMap((V) => [0.2, 0.3, 0.5].flatMap((k) => [3, 4, 6].map((n) => ({ V, k, n }))));
const WITHIN = [0.1, 0.25, 0.4].flatMap((k) => [5, 2].map((p) => ({ k, p })));

const sequences = {
  id: 'calc2-u4-l1',
  title: 'Sequences',
  sources: [
    { title: BOOK, where: '§8.3 Geometric series (the partial sums form a sequence; rⁿ → 0 when |r| < 1)', url: sec('sec-8-3-geometric') },
    { title: LIEC1, where: 'Ch. 16 RC and L/R time constants, "Voltage and current calculations" (each time constant, values move about 63 % closer to their final values)', url: LIEC_DC16 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>sequence</b> is a list of numbers made by a rule: a₁, a₂, a₃, … It <b>converges</b> to a limit L when its terms get, and stay, as close to L as you like. The powers rⁿ are the sequence behind every geometric series: when |r| &lt; 1 they shrink to 0, when r = 1 they sit at 1, and otherwise they never settle.',
    },
    {
      type: 'sim',
      text: `The dots are r⁰, r¹, … r¹⁵ (red ones are off the chart). Find a ratio whose terms <b>flip sign every step</b> and are <b>smaller than 0.01</b> by n${NB}=${NB}15.`,
      sim: powersSim,
      goal: {
        check: (s, c) => c.r < 0 && Math.abs(s.last) < 0.01,
        done: 'Any r from −0.7 to −0.1 works. A negative ratio flips the sign each step; |r| < 1 still shrinks the size, so rⁿ → 0. At r = −1 the terms flip between 1 and −1 forever, and past −1 they flip and grow: no limit.',
      },
    },
    {
      type: 'choice',
      text: 'Which ratio makes the sequence rⁿ converge?',
      options: ['r = −0.95', 'r = −1', 'r = −1.05', 'r = 1.02'],
      answer: 0,
      hint: 'Only the size |r| decides whether the terms shrink.',
      why: '|−0.95| < 1, so (−0.95)ⁿ → 0, flipping sign as it goes. r = −1 bounces between 1 and −1 without settling; |r| > 1 grows without limit.',
    },
    {
      type: 'explain',
      text: `A capacitor charging through a resistor towards V gets the same <i>fraction</i> closer in every equal stretch of time (each time constant, about 63${NB}%). Read it every Δt and each reading closes the same fraction k of the gap that's left. The gap after n readings is V(1${NB}−${NB}k)ⁿ, so the readings form the sequence <b>vₙ = V(1 − (1 − k)ⁿ)</b>, which converges to V because (1${NB}−${NB}k)ⁿ${NB}→${NB}0.`,
    },
    {
      type: 'sim',
      text: `The dots are a 5${NB}V capacitor's readings, one per sample. Find the <b>smallest k</b> that gets the reading within 1${NB}% of 5${NB}V by sample 10.`,
      sim: samplesSim,
      goal: {
        check: (s, c) => near(c.k, smallestK(10, 0.01)),
        done: 'k = 0.4: the gap shrinks by 0.6 each sample, and 0.6¹⁰ ≈ 0.006 < 1 %. At k = 0.35 the gap is still 0.65¹⁰ ≈ 1.3 % after 10 samples.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, READINGS),
      text: (v) => `A capacitor charges towards ${v.V}${NB}V from 0${NB}V, and each sample closes k${NB}=${NB}${v.k} of the gap. What does it read at sample ${v.n}?`,
      answer: (v) => sampled(v.V, v.k, v.n),
      unit: 'V',
      hint: 'The gap shrinks by a factor 1 − k each sample: it is V(1 − k)ⁿ after n samples.',
      solution: (v) => [
        `gap: ${v.V} × ${num(1 - v.k)}${SUP(v.n)} = ${num(v.V * (1 - v.k) ** v.n, 'V')}`,
        `v${SUB(v.n)} = ${v.V} V − ${num(v.V * (1 - v.k) ** v.n, 'V')} = <b>${num(sampled(v.V, v.k, v.n), 'V')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, WITHIN),
      text: (v) => `Each sample closes k${NB}=${NB}${v.k} of the gap. At which sample is the reading first within ${v.p}${NB}% of its final value?`,
      answer: (v) => samplesWithin(v.k, v.p / 100),
      unit: '',
      hint: 'You need (1 − k)ⁿ ≤ p/100. Take logs, then round up to a whole sample.',
      solution: (v) => [
        `(${num(1 - v.k)})ⁿ ≤ ${v.p / 100} when n ≥ ln ${v.p / 100} / ln ${num(1 - v.k)} = ${num(Math.log(v.p / 100) / Math.log(1 - v.k))}`,
        `round up to a whole sample: <b>${samplesWithin(v.k, v.p / 100)}</b>`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ n: pick(rng, SAMPLE_TASKS) }),
      text: (v) => `Find the <b>smallest k</b> that gets the reading within 1${NB}% of 5${NB}V by sample <b>${v.n}</b>, then press Check.`,
      sim: samplesSim,
      goal: { check: (s, c, v) => near(c.k, smallestK(v.n, 0.01)) },
      hint: 'The gap after n samples is (1 − k)ⁿ of the start: it must be 0.01 or less.',
      solution: (v) => {
        const k = smallestK(v.n, 0.01);
        return [`k = <b>${num(k)}</b>: (${num(1 - k)})${SUP(v.n)} = ${num((1 - k) ** v.n)} ≤ 0.01`, `k = ${num(k - 0.05)} leaves (${num(1.05 - k)})${SUP(v.n)} = ${num((1.05 - k) ** v.n)}, too much`];
      },
    },
  ],
};

// ---- Lesson 2: a square wave from sines ----
// (4/π)(sin x + sin 3x/3 + … + sin((2N − 1)x)/(2N − 1)): a square wave of height ±1.
export function squareSum(N, x) {
  let sum = 0;
  for (let j = 1; j <= N; j++) sum += Math.sin((2 * j - 1) * x) / (2 * j - 1);
  return (4 / Math.PI) * sum;
}
// Each harmonic carries 8/(π²k²) of the square wave's mean square (which is 1): Parseval.
export function squareRms(N) {
  let s = 0;
  for (let j = 1; j <= N; j++) s += 1 / (2 * j - 1) ** 2;
  return Math.sqrt(Math.max(0, 1 - (8 / Math.PI ** 2) * s));
}
// The top of the first ripple next to the jump at 0, which lies in (0, π/N].
export function squarePeak(N) {
  let best = -Infinity;
  for (let i = 1; i <= 2000; i++) best = Math.max(best, squareSum(N, (i * Math.PI) / (2000 * N)));
  return best;
}
const fewestHarmonics = (p) => {
  let N = 1;
  while (squareRms(N) >= p) N++;
  return N;
};

const TWO_PI = 2 * Math.PI;
const squareWave = { type: 'polyline', points: [[0, 0], [0, 1], [Math.PI, 1], [Math.PI, -1], [TWO_PI, -1], [TWO_PI, 0]], tone: 'muted', width: 1.5, dash: true };
function squareScene(N) {
  return {
    x: [0, TWO_PI], y: [-1.5, 1.85], axes: { x: 'x', y: '' },
    shapes: [
      { type: 'line', from: [0, 0], to: [TWO_PI, 0], tone: 'muted', width: 1 },
      squareWave,
      plot((x) => squareSum(N, x), 0, TWO_PI, { n: 480, tone: 'accent', width: 2.5 }),
      { type: 'text', at: [TWO_PI - 0.1, 1.6], text: N === 1 ? '1 term: harmonic 1' : `${N} terms: harmonics 1 to ${2 * N - 1}`, anchor: 'end', tone: 'accent' },
    ],
  };
}

const squareSim = {
  kind: 'scene',
  controls: [{ id: 'N', label: 'terms N', min: 1, max: 25, step: 1, value: 1, unit: '' }],
  compute: (c) => ({ top: 2 * c.N - 1, rms: squareRms(c.N), peak: squarePeak(c.N) }),
  draw: (c) => squareScene(c.N),
  readouts: [
    { label: 'rms error', unit: '', get: (s) => s.rms },
    { label: 'peak', unit: '', get: (s) => s.peak },
  ],
};
export const RMS_TASKS = [0.3, 0.25, 0.15, 0.12];

function buildScene() {
  return {
    x: [0, TWO_PI], y: [-1.5, 1.85], axes: { x: 'x', y: '' },
    shapes: [
      { type: 'line', from: [0, 0], to: [TWO_PI, 0], tone: 'muted', width: 1 },
      squareWave,
      plot((x) => squareSum(1, x), 0, TWO_PI, { tone: 'amber', width: 1.5 }),
      plot((x) => squareSum(3, x), 0, TWO_PI, { n: 300, tone: 'accent', width: 2.5 }),
      { type: 'text', at: [TWO_PI - 0.1, 1.6], text: 'orange: 1 term; blue: 3 terms', anchor: 'end' },
    ],
  };
}

const HARMONIC_AMPS = [1, 5, 12].flatMap((A) => [3, 5, 7, 9].map((k) => ({ A, k })));
const HARMONIC_FREQS = [60, 400, 1000].flatMap((f) => [3, 4, 6].map((N) => ({ f, N })));
const MIDDLES = [2, 3, 4];
const middleSum = (N) => (4 / Math.PI) * Array.from({ length: N }, (_, j) => (j % 2 ? -1 : 1) / (2 * j + 1)).reduce((a, b) => a + b, 0);

const square = {
  id: 'calc2-u4-l2',
  title: 'A square wave from sines',
  sources: [
    { title: LIEC2, where: 'Ch. 7 Mixed-frequency AC signals, "Square wave signals" (a square wave is a sum of odd harmonics)', url: LIEC_AC7 },
    { title: BOOK, where: '§8.3 Geometric series (a series\' value is the limit of its partial sums)', url: sec('sec-8-3-geometric') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A square wave that switches between +1 and −1 is an infinite sum of sines, its <b>odd harmonics</b>: (4/π)(sin x + sin 3x/3 + sin 5x/5 + …). A real circuit can only pass so many of them, so it sees a <b>partial sum</b> S<sub>N</sub>, the first N terms. Each extra term squares the wave up a little more.',
      figure: { kind: 'scene', draw: buildScene },
    },
    {
      type: 'sim',
      text: 'Add terms until the <b>rms error</b> (the typical distance between S<sub>N</sub> and the square wave) is <b>below 0.2</b>.',
      sim: squareSim,
      goal: {
        check: (s) => s.rms < 0.2,
        done: 'Six terms (harmonics up to the 11th) bring the rms error to 0.18. But look at the peak readout: the spike next to each jump stays near 1.18 however many terms you add. It only gets thinner.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, HARMONIC_AMPS),
      text: (v) => `A square wave switches between +${v.A}${NB}V and −${v.A}${NB}V. What is the peak voltage of its harmonic number ${v.k}?`,
      answer: (v) => (4 * v.A) / (Math.PI * v.k),
      unit: 'V',
      hint: 'Harmonic k (odd) has height (4/π)/k for a ±1 wave. Scale by the wave\'s height.',
      solution: (v) => [`harmonic ${v.k}: (4/π) × ${v.A} V / ${v.k}`, `= <b>${num((4 * v.A) / (Math.PI * v.k), 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, HARMONIC_FREQS),
      text: (v) => `A ${v.f}${NB}Hz square wave is built from its first ${v.N} terms. What is the frequency of the highest sine in that partial sum?`,
      answer: (v) => (2 * v.N - 1) * v.f,
      unit: 'Hz',
      hint: 'Term N is harmonic 2N − 1: odd harmonics only.',
      solution: (v) => [`term ${v.N} is harmonic ${2 * v.N - 1}`, `${2 * v.N - 1} × ${v.f} Hz = <b>${num((2 * v.N - 1) * v.f, 'Hz')}</b>`],
    },
    {
      type: 'choice',
      text: 'As you add more and more terms, what happens to the spike next to each jump?',
      options: ['It gets thinner but stays about 18 % above the top', 'It shrinks away to nothing', 'It grows without limit', 'It moves to the middle of each half'],
      answer: 0,
      hint: 'Watch the peak readout as N grows.',
      why: 'The peak settles near 1.18 instead of 1. The spike crowds closer to the jump as N grows, so it covers less and less of the wave (the rms error keeps falling), but its height doesn\'t go away.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ N: pick(rng, MIDDLES) }),
      text: (v) => `At x = π/2, the sines in the series are sin(π/2) = 1, sin(3π/2) = −1, sin(5π/2) = 1, … What is S<sub>${v.N}</sub>(π/2), the sum of the first ${v.N} terms there?`,
      answer: (v) => middleSum(v.N),
      unit: '',
      hint: 'S_N(π/2) = (4/π)(1 − ⅓ + ⅕ − …), stopping after N terms.',
      solution: (v) => [`(4/π)(${Array.from({ length: v.N }, (_, j) => `${j ? (j % 2 ? '− ' : '+ ') : ''}${j ? `1/${2 * j + 1}` : '1'}`).join(' ')})`, `= <b>${num(middleSum(v.N))}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ p: pick(rng, RMS_TASKS) }),
      text: (v) => `Use the <b>fewest terms</b> that bring the rms error below <b>${v.p}</b>, then press Check.`,
      sim: squareSim,
      goal: { check: (s, c, v) => s.rms < v.p && squareRms(c.N - 1) >= v.p },
      hint: 'Step N up one at a time and stop as soon as the rms error drops under the target.',
      solution: (v) => {
        const N = fewestHarmonics(v.p);
        return [`<b>N = ${N}</b>: rms error ${num(squareRms(N))}`, `N = ${N - 1} gives ${num(squareRms(N - 1))}, not yet below ${v.p}`];
      },
    },
  ],
};

// ---- Lesson 3: convergence tests ----
const altSign = (n) => (n % 2 ? 1 : -1);
export const SERIES = [
  { name: 'Σ n/2ⁿ', term: (n) => n / 2 ** n, sum: 2, top: 2.3 },
  { name: 'Σ (−1)ⁿ⁺¹/n', term: (n) => altSign(n) / n, sum: Math.LN2, top: 1.1 },
  { name: 'Σ (−1)ⁿ⁺¹/n²', term: (n) => altSign(n) / (n * n), sum: Math.PI ** 2 / 12, top: 1.1 },
  { name: 'Σ 1.2ⁿ/n', term: (n) => 1.2 ** n / n, sum: null, top: 70 },
];
export function partial(s, N) {
  let sum = 0;
  for (let n = 1; n <= N; n++) sum += SERIES[s].term(n);
  return sum;
}
export const nextTerm = (s, N) => Math.abs(SERIES[s].term(N + 1));
export const ratioAt = (s, N) => Math.abs(SERIES[s].term(N + 1) / SERIES[s].term(N));
// The fewest terms whose alternating-series error bound (the next term) is below tol.
export function fewestTerms(s, tol) {
  for (let N = 1; N <= 5000; N++) if (nextTerm(s, N) < tol) return N;
  return null;
}

function seriesScene(s, N) {
  const { name, sum, top } = SERIES[s];
  const shapes = [];
  if (sum !== null) shapes.push({ type: 'line', from: [0, sum], to: [30.5, sum], tone: 'right', width: 1.5, dash: true });
  for (let n = 1; n <= N; n++) shapes.push({ type: 'circle', at: [n, Math.min(partial(s, n), top)], r: 3.5, tone: 'accent' });
  shapes.push({ type: 'text', at: [15, top * 0.95], text: name, anchor: 'middle', tone: 'accent' });
  if (sum !== null) shapes.push({ type: 'text', at: [30, sum - top * 0.14], text: 'sum', anchor: 'end', tone: 'right' });
  return { x: [0, 30.5], y: [0, top], axes: { x: 'N', y: 'S' }, shapes };
}

const seriesSim = {
  kind: 'scene',
  controls: [
    { id: 's', label: 'series (0–3)', min: 0, max: 3, step: 1, value: 0, unit: '' },
    { id: 'N', label: 'terms N', min: 1, max: 30, step: 1, value: 5, unit: '' },
  ],
  compute: (c) => ({ S: partial(c.s, c.N), ratio: ratioAt(c.s, c.N), next: nextTerm(c.s, c.N) }),
  draw: (c) => seriesScene(c.s, c.N),
  readouts: [
    { label: 'partial sum', unit: '', get: (s) => s.S },
    { label: '|aₙ₊₁ / aₙ| at N', unit: '', get: (s) => s.ratio },
    { label: 'next term |aₙ₊₁|', unit: '', get: (s) => s.next },
  ],
};
export const TERM_TASKS = [{ s: 1, tol: 0.06 }, { s: 1, tol: 0.035 }, { s: 2, tol: 0.005 }, { s: 2, tol: 0.0015 }];

const FACT_RATIOS = [3, 5].flatMap((c) => [4, 9].map((n) => ({ c, n })));
const BOUNDS = [2, 3].flatMap((p) => [4, 6, 9].map((N) => ({ p, N })));

const tests = {
  id: 'calc2-u4-l3',
  title: 'Convergence tests',
  sources: [
    { title: BOOK, where: '§8.4 Taylor series (§8.4.2 the Ratio Test: |r| < 1 converges, > 1 does not, = 1 can\'t tell)', url: sec('sec-8-4-taylor-series') },
    { title: BOOK, where: '§8.6 (§8.6.2 Alternating series: the Alternating Series Test and the Estimation Theorem)', url: sec('sec-8-6-accuracy-of-approx') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A series converges when its partial sums S<sub>N</sub> settle on a number. Two tests tell you without adding forever. <b>Ratio Test:</b> if |a<sub>n+1</sub>/a<sub>n</sub>| tends to r &lt; 1, the tail behaves like a geometric series and the series converges; r &gt; 1, it doesn\'t; r = 1, the test can\'t tell. <b>Alternating Series Test:</b> if the signs alternate and the sizes shrink to 0, it converges, and stopping after N terms leaves an error <b>smaller than the next term</b>.',
    },
    {
      type: 'sim',
      text: 'Series 1 is 1 − ½ + ⅓ − ¼ + … Choose it, then find the <b>fewest terms</b> N for which the next term guarantees an error <b>below 0.05</b>.',
      sim: seriesSim,
      goal: {
        check: (s, c) => c.s === 1 && c.N === fewestTerms(1, 0.05),
        done: 'N = 20: the next term is 1/21 ≈ 0.048 < 0.05, so S₂₀ is within 0.05 of the sum (ln 2 ≈ 0.693). At N = 19 the bound is 1/20 = 0.05 exactly, not below it. The ratio readout creeps towards 1, so the Ratio Test couldn\'t have told you this series converges.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, FACT_RATIOS),
      text: (v) => `For the series Σ ${v.c}ⁿ/n!, what is the ratio a<sub>n+1</sub>/a<sub>n</sub> at n = ${v.n}?`,
      answer: (v) => v.c / (v.n + 1),
      unit: '',
      hint: 'cⁿ⁺¹/(n + 1)! divided by cⁿ/n! leaves c/(n + 1).',
      solution: (v) => [`a<sub>n+1</sub>/a<sub>n</sub> = c/(n + 1), which tends to 0: this series converges for every c`, `${v.c}/${v.n + 1} = <b>${num(v.c / (v.n + 1))}</b>`],
    },
    {
      type: 'choice',
      text: 'The Ratio Test gives |aₙ₊₁/aₙ| → 1 for a series. What can you conclude?',
      options: ['Nothing yet: it may or may not converge', 'It converges', 'It diverges', 'Its sum is 1'],
      answer: 0,
      hint: 'Compare the two alternating series in the sim: what do their ratios do?',
      why: 'At r = 1 the series is too close to call by this test. 1 − ½ + ⅓ − … converges and has ratio → 1, while 1 + 1 + 1 + … diverges with ratio exactly 1. Another test, like the alternating series test, has to decide.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, BOUNDS),
      text: (v) => `You stop the alternating series 1 − 1/2${SUP(v.p)} + 1/3${SUP(v.p)} − … after ${v.N} terms. What bound does the next term put on the error?`,
      answer: (v) => 1 / (v.N + 1) ** v.p,
      unit: '',
      hint: 'The error is less than the size of the first term you left out.',
      solution: (v) => [`the next term is term ${v.N + 1}: 1/${v.N + 1}${SUP(v.p)}`, `= <b>${num(1 / (v.N + 1) ** v.p)}</b>`],
    },
    {
      type: 'choice',
      text: 'Series 3 is Σ 1.2ⁿ/n. What does the Ratio Test say?',
      options: ['It diverges: the ratio tends to 1.2 > 1', 'It converges: the ratio is below 2', 'Nothing: the ratio tends to 1', 'It converges because of the 1/n'],
      answer: 0,
      hint: 'Divide term n + 1 by term n and let n grow.',
      why: '1.2ⁿ⁺¹/(n + 1) ÷ 1.2ⁿ/n = 1.2 · n/(n + 1) → 1.2. Each term ends up about 20 % bigger than the last, so the partial sums run away.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, TERM_TASKS),
      text: (v) => `Choose series ${v.s} and find the <b>fewest terms</b> for which the next term guarantees an error below <b>${v.tol}</b>, then press Check.`,
      sim: seriesSim,
      goal: { check: (s, c, v) => c.s === v.s && c.N === fewestTerms(v.s, v.tol) },
      hint: 'Raise N until the next-term readout drops below the target.',
      solution: (v) => {
        const N = fewestTerms(v.s, v.tol);
        return [`<b>N = ${N}</b>: the next term is ${num(nextTerm(v.s, N))} &lt; ${v.tol}`, `at N = ${N - 1} it is ${num(nextTerm(v.s, N - 1))}, not below ${v.tol}`];
      },
    },
  ],
};

export default {
  id: 'calc2-u4',
  title: 'Sequences & series',
  lessons: [sequences, square, tests],
};
