// Python Unit 5: scaling data to a chart; binning into a histogram; smoothing with a moving
// average. As before, every program shown is run with CPython by the content tests, and each
// trace is checked line by line against sys.settrace. The slider programs' output is worked
// out here with the same arithmetic Python uses (IEEE doubles, round half to even), and the
// tests run every setting through CPython to confirm it.
import { pick } from '../../js/random.js';
import { traceSim } from '../../js/program.js';

const TP = 'Downey, Think Python (2nd edition)';
const tp = (n) => `https://greenteapress.com/thinkpython2/html/thinkpython2${n}.html`;
const ECK = 'Eck, Introduction to Computer Graphics (Engineering LibreTexts)';
const ECK_URL = 'https://eng.libretexts.org/Bookshelves/Computer_Science/Applied_Programming/Introduction_to_Computer_Graphics_(Eck)/02%3A_Two-Dimensional_Graphics/2.01%3A_Pixels_Coordinates_and_Colors';
const EE445L = 'Valvano, Embedded Systems: Real-Time Interfacing (EE445L e-book)';
const CH2 = 'https://users.ece.utexas.edu/~valvano/EE445L/ebook/Chapter2_DigitalSampling.htm';
const py = (src) => ({ lang: 'python', src });
const fr = (line, vars, out = '') => ({ line, vars, out });
const EXACT = { relTol: 0 }; // whole-number answers

// ---- Helpers: the arithmetic the programs do ----
export const toPx = (x, lo, hi, width) => ((x - lo) / (hi - lo)) * width;
export const binOf = (x, lo, w) => Math.trunc((x - lo) / w);
export function histogram(xs, lo, w, n) {
  const counts = new Array(n).fill(0);
  for (const x of xs) counts[binOf(x, lo, w)] += 1;
  return counts;
}
export function movingAverage(xs, k) {
  const out = [];
  for (let i = k - 1; i < xs.length; i++) out.push(xs.slice(i - k + 1, i + 1).reduce((a, b) => a + b, 0) / k);
  return out;
}
// Python's round(x): to the nearest whole number, a tie to the even one.
export function pyRound(x) {
  const f = Math.floor(x), d = x - f;
  if (d !== 0.5) return d < 0.5 ? f : f + 1;
  return f % 2 === 0 ? f : f + 1;
}
// How Python prints a float: always with a decimal point.
export const pyFloat = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));

// ---------- Lesson 1: scaling to a chart ----------

const pxSrc = "def to_px(x, lo, hi, width):\n    return (x - lo) / (hi - lo) * width\n\nfor r in [1.5, 2.0, 3.25]:\n    print(round(to_px(r, 1.0, 3.5, 200)))";
// Recorded from CPython (the content test re-derives it with sys.settrace).
const pxFrames = [
  fr(1, {}),
  fr(4, {}),
  fr(5, { r: '1.5' }),
  fr(2, { r: '1.5', 'x (in to_px)': '1.5', 'lo (in to_px)': '1.0', 'hi (in to_px)': '3.5', 'width (in to_px)': '200' }),
  fr(4, { r: '1.5' }, '40\n'),
  fr(5, { r: '2.0' }, '40\n'),
  fr(2, { r: '2.0', 'x (in to_px)': '2.0', 'lo (in to_px)': '1.0', 'hi (in to_px)': '3.5', 'width (in to_px)': '200' }, '40\n'),
  fr(4, { r: '2.0' }, '40\n80\n'),
  fr(5, { r: '3.25' }, '40\n80\n'),
  fr(2, { r: '3.25', 'x (in to_px)': '3.25', 'lo (in to_px)': '1.0', 'hi (in to_px)': '3.5', 'width (in to_px)': '200' }, '40\n80\n'),
  fr(4, { r: '3.25' }, '40\n80\n180\n'),
  fr(null, { r: '3.25' }, '40\n80\n180\n'),
];

// "What does it print": a reading, an axis and a chart width, none on a rounding tie.
const PX_CASES = [
  { x: 3.1, lo: 2, hi: 6, w: 300 },
  { x: 7.2, lo: 5, hi: 10, w: 400 },
  { x: 1.3, lo: 0, hi: 4, w: 250 },
  { x: 4.4, lo: 1, hi: 9, w: 120 },
];

const BAR_DATA = [1.5, 2.0, 3.25, 4.0];
function barProgram(c) {
  const src = `readings = [1.5, 2.0, 3.25, 4.0]\nlo = ${pyFloat(c.lo)}\nhi = ${pyFloat(c.hi)}\nfor r in readings:\n    n = round((r - lo) / (hi - lo) * 20)\n    print('#' * n)`;
  const out = BAR_DATA.map((r) => '#'.repeat(Math.max(0, pyRound(toPx(r, c.lo, c.hi, 20))))).join('\n') + '\n';
  return { lang: 'python', src, out };
}
const barSim = {
  kind: 'program',
  controls: [
    { id: 'lo', label: 'lo, the axis start', min: 0, max: 3, step: 0.5, value: 0 },
    { id: 'hi', label: 'hi, the axis end', min: 3.5, max: 6, step: 0.5, value: 6 },
  ],
  compute: (c) => barProgram(c),
};

const scaling = {
  id: 'py-u5-l1',
  title: 'Scaling data to a chart',
  sources: [
    { title: ECK, where: '§2.1 “Pixels, Coordinates, and Colors” (mapping one coordinate range onto another; rows numbered from the top; rounding to whole pixels)', url: ECK_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A chart is a picture made of pixels, so each reading has to become a position. If the axis runs from <code>lo</code> to <code>hi</code> and the chart is <code>width</code> pixels wide, a reading x lands at (x − lo) / (hi − lo) × width. lo goes to pixel 0, hi to the last pixel, and everything else in proportion. A screen position is a whole pixel, so the result is rounded.',
      listing: py('def to_px(x, lo, hi, width):\n    return (x - lo) / (hi - lo) * width\n\nprint(to_px(4.0, 1.0, 5.0, 100))'),
    },
    {
      type: 'sim',
      text: 'The axis runs from 1.0 to 3.5 across 200 pixels. Step through until the program has printed the pixel positions of the <b>first two</b> readings.',
      sim: traceSim({ lang: 'python', src: pxSrc, frames: pxFrames }),
      goal: {
        check: (s) => s.out === '40\n80\n',
        done: '1.5 is 0.5 along an axis 2.5 long, a fifth of the way: 40 of 200 pixels. 2.0 is two fifths: 80. Each call gets its own x, lo, hi and width, shown as “(in to_px)”, and they vanish when it returns.',
      },
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => pick(rng, PX_CASES),
      text: 'What does this program print?',
      listing: (v) => py(`def to_px(x, lo, hi, width):\n    return (x - lo) / (hi - lo) * width\n\nprint(round(to_px(${v.x}, ${v.lo}, ${v.hi}, ${v.w})))`),
      unit: '',
      tol: EXACT,
      answer: (v) => pyRound(toPx(v.x, v.lo, v.hi, v.w)),
      hint: 'How far along the axis is x, as a fraction? Multiply by the width.',
      solution: (v) => [`(${v.x} − ${v.lo}) / (${v.hi} − ${v.lo}) = ${Number(((v.x - v.lo) / (v.hi - v.lo)).toFixed(4))} of the way along.`, `× ${v.w} = ${Number(toPx(v.x, v.lo, v.hi, v.w).toFixed(2))}, which rounds to <b>${pyRound(toPx(v.x, v.lo, v.hi, v.w))}</b>.`],
    },
    {
      type: 'explain',
      text: 'Most graphics systems number pixel rows from the <b>top</b> down, so row 0 is the top edge. A chart wants bigger values <b>higher</b>, so the vertical position is flipped: height − (y − lo) / (hi − lo) × height. Then lo lands on the bottom row and hi on row 0.',
    },
    {
      type: 'sim',
      text: 'This program draws each reading as a bar of up to 20 <code>#</code>. Set <b>lo</b> and <b>hi</b> so the axis just fits the data: the smallest reading gets an <b>empty</b> bar and the largest a <b>full 20</b>.',
      sim: barSim,
      goal: {
        check: (s, c) => c.lo === 1.5 && c.hi === 4,
        done: 'lo = 1.5 and hi = 4.0, the smallest and largest readings, use the whole width: bars of 0, 4, 14 and 20. A wider axis squeezes the bars together; a narrower one pushes them past the ends (a negative count gives an empty bar, and some bars run past 20).',
      },
    },
    {
      type: 'code',
      text: 'Finish <code>to_row</code> so it flips the axis: the program should print <b>150</b> and then <b>0</b>.',
      starter: 'def to_row(y, lo, hi, height):\n    # rows count down from the top\n    return 0\n\nprint(round(to_row(5, 0, 10, 300)))\nprint(round(to_row(10, 0, 10, 300)))',
      expect: '150\n0',
      solution: 'def to_row(y, lo, hi, height):\n    # rows count down from the top\n    return height - (y - lo) / (hi - lo) * height\n\nprint(round(to_row(5, 0, 10, 300)))\nprint(round(to_row(10, 0, 10, 300)))',
      hint: 'Work out the height from the bottom as usual, then subtract it from height.',
      fallback: {
        type: 'text',
        text: 'Fill in the blank so <code>to_row</code> flips the axis and the program prints <b>150</b> and then <b>0</b>.',
        listing: py('def to_row(y, lo, hi, height):\n    return ___ - (y - lo) / (hi - lo) * height\n\nprint(round(to_row(5, 0, 10, 300)))\nprint(round(to_row(10, 0, 10, 300)))'),
        accept: ['height'],
        caseSensitive: true,
        expect: '150\n0',
        hint: 'The bottom row is number height.',
        why: 'y = 10 is the top of the axis, so it must land on row 0: 300 − 300. y = 5 is halfway: 300 − 150 = 150.',
      },
    },
    {
      type: 'choice',
      text: 'Why does a chart on a screen subtract the scaled value from the height?',
      options: [
        'Screen rows are numbered from the top, so without it bigger values would be drawn lower',
        'To keep the value from going past the edge of the screen',
        'Because pixels can’t be negative',
        'To round the value to a whole pixel',
      ],
      answer: 0,
      hint: 'Where is row 0 on most screens?',
      why: 'Row 0 is the top edge and the row numbers grow downwards. Subtracting from the height turns “distance up from the bottom” into a row number.',
    },
  ],
};

// ---------- Lesson 2: binning into a histogram ----------

const R5 = '[2.1, 3.7, 2.8, 4.4, 3.2]';
const binSrc = `readings = ${R5}\ncounts = [0, 0, 0]\nfor r in readings:\n    b = int((r - 2.0) / 1.0)\n    counts[b] = counts[b] + 1\nprint(counts)`;
// Recorded from CPython.
const binFrames = [
  fr(1, {}),
  fr(2, { readings: R5 }),
  fr(3, { readings: R5, counts: '[0, 0, 0]' }),
  fr(4, { readings: R5, counts: '[0, 0, 0]', r: '2.1' }),
  fr(5, { readings: R5, counts: '[0, 0, 0]', r: '2.1', b: '0' }),
  fr(3, { readings: R5, counts: '[1, 0, 0]', r: '2.1', b: '0' }),
  fr(4, { readings: R5, counts: '[1, 0, 0]', r: '3.7', b: '0' }),
  fr(5, { readings: R5, counts: '[1, 0, 0]', r: '3.7', b: '1' }),
  fr(3, { readings: R5, counts: '[1, 1, 0]', r: '3.7', b: '1' }),
  fr(4, { readings: R5, counts: '[1, 1, 0]', r: '2.8', b: '1' }),
  fr(5, { readings: R5, counts: '[1, 1, 0]', r: '2.8', b: '0' }),
  fr(3, { readings: R5, counts: '[2, 1, 0]', r: '2.8', b: '0' }),
  fr(4, { readings: R5, counts: '[2, 1, 0]', r: '4.4', b: '0' }),
  fr(5, { readings: R5, counts: '[2, 1, 0]', r: '4.4', b: '2' }),
  fr(3, { readings: R5, counts: '[2, 1, 1]', r: '4.4', b: '2' }),
  fr(4, { readings: R5, counts: '[2, 1, 1]', r: '3.2', b: '2' }),
  fr(5, { readings: R5, counts: '[2, 1, 1]', r: '3.2', b: '1' }),
  fr(3, { readings: R5, counts: '[2, 2, 1]', r: '3.2', b: '1' }),
  fr(6, { readings: R5, counts: '[2, 2, 1]', r: '3.2', b: '1' }),
  fr(null, { readings: R5, counts: '[2, 2, 1]', r: '3.2', b: '1' }, '[2, 2, 1]\n'),
];

// "Which bin": a reading and a bin width, none on a bin edge.
const BIN_CASES = [
  { x: 1.3, w: 0.5 }, { x: 2.2, w: 0.5 }, { x: 3.9, w: 0.5 },
  { x: 3.1, w: 2 }, { x: 7.5, w: 2 }, { x: 12.9, w: 2 },
  { x: 12, w: 5 }, { x: 23, w: 5 }, { x: 41, w: 5 },
];

// Ten readings in [2, 6), none on a bin edge for any number of bins from 1 to 8.
const HIST = [2.3, 2.9, 3.1, 3.4, 3.65, 4.1, 4.2, 4.7, 5.3, 3.8];
function histProgram(c) {
  const src = `readings = [${HIST.join(', ')}]\nn = ${c.n}\nw = 4.0 / n\ncounts = [0] * n\nfor r in readings:\n    counts[int((r - 2.0) / w)] += 1\nfor c in counts:\n    print('#' * c)`;
  const out = histogram(HIST, 2, 4 / c.n, c.n).map((k) => '#'.repeat(k)).join('\n') + '\n';
  return { lang: 'python', src, out };
}
const histSim = {
  kind: 'program',
  controls: [{ id: 'n', label: 'n, the number of bins', min: 1, max: 8, step: 1, value: 1 }],
  compute: (c) => histProgram(c),
};

const binning = {
  id: 'py-u5-l2',
  title: 'Binning into a histogram',
  sources: [
    { title: TP, where: 'ch. 11, §11.2 “Dictionary as a collection of counters” (a histogram is a set of counters)', url: tp('012') },
    { title: TP, where: 'ch. 10, §10.4 “List operations” (* repeats a list, as in [0] * 4)', url: tp('011') },
    { title: ECK, where: '§2.1 “Pixels, Coordinates, and Colors” (a real coordinate truncated to a whole number)', url: ECK_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>histogram</b> shows how many readings fall in each range, or <b>bin</b>. With bins of width w starting at lo, a reading x belongs in bin number <code>int((x - lo) / w)</code>: the division says how many widths along it is, and <code>int</code> cuts off the fraction. Keep one counter per bin in a list and add 1 to the right one for each reading.',
    },
    {
      type: 'sim',
      text: 'Three bins of width 1.0, starting at 2.0: [2, 3), [3, 4) and [4, 5). Step through until the first <b>three</b> readings have been counted.',
      sim: traceSim({ lang: 'python', src: binSrc, frames: binFrames }),
      goal: {
        check: (s) => s.vars.counts === '[2, 1, 0]',
        done: '2.1 and 2.8 are less than one width past 2.0, so both go in bin 0; 3.7 is 1.7 widths along, bin 1. The list index is the bin number, so counts[b] = counts[b] + 1 adds to the right counter.',
      },
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => pick(rng, BIN_CASES),
      text: 'Bins start at 0 and are <b>w</b> wide. What does this program print?',
      listing: (v) => py(`x = ${v.x}\nw = ${v.w}\nprint(int(x / w))`),
      unit: '',
      tol: EXACT,
      answer: (v) => binOf(v.x, 0, v.w),
      hint: 'Divide, then drop everything after the decimal point.',
      solution: (v) => [`${v.x} / ${v.w} = ${Number((v.x / v.w).toFixed(4))}.`, `int keeps the whole part: bin <b>${binOf(v.x, 0, v.w)}</b>.`],
    },
    {
      type: 'explain',
      text: 'To draw the histogram, print each counter as a bar: <code>\'#\' * c</code> repeats the character c times. <code>[0] * n</code> makes a list of n zeros, one counter per bin. Spreading the same readings over a range from 2.0 to 6.0, the number of bins n sets the width: w = 4.0 / n.',
    },
    {
      type: 'sim',
      text: 'Ten readings, n bins between 2.0 and 6.0, one row per bin. Find the <b>most bins</b> you can use before a bin comes up <b>empty</b>.',
      sim: histSim,
      goal: {
        check: (s, c) => c.n === 5,
        done: 'With 5 bins every bin has readings, and the peak in the middle shows. With 6 or more, the bins get so narrow that one is empty and the shape turns ragged; with 1 or 2 the shape is hidden. Choosing the bin width is part of reading data honestly.',
      },
    },
    {
      type: 'choice',
      text: 'Four bins of width 1.0 run from 2.0 to 6.0. What happens when the program counts a reading of exactly <b>6.0</b>?',
      options: [
        'int((6.0 - 2.0) / 1.0) is 4, one past the last bin, so counts[4] raises an IndexError',
        'It goes in bin 3, the last one',
        'It is skipped',
        'It goes in bin 0',
      ],
      answer: 0,
      hint: 'Work out the bin number. Which indexes does a list of 4 have?',
      why: 'The bins are [2, 3), [3, 4), [4, 5) and [5, 6): the top edge belongs to no bin. A reading on it needs handling, for example by putting it in the last bin with <code>min(b, n - 1)</code>.',
    },
    {
      type: 'code',
      text: 'Finish the loop so it counts the readings into three bins of width 1.0 from 2.0, and the program prints <b>[1, 2, 1]</b>.',
      starter: 'readings = [3.3, 2.6, 4.1, 3.9]\ncounts = [0, 0, 0]\nfor r in readings:\n    b = int((r - 2.0) / 1.0)\n    # add 1 to the right counter\nprint(counts)',
      expect: '[1, 2, 1]',
      solution: 'readings = [3.3, 2.6, 4.1, 3.9]\ncounts = [0, 0, 0]\nfor r in readings:\n    b = int((r - 2.0) / 1.0)\n    counts[b] = counts[b] + 1\nprint(counts)',
      hint: 'b is the bin number, and also the index of its counter.',
      fallback: {
        type: 'text',
        text: 'Fill in the blank so the program counts the readings and prints <b>[1, 2, 1]</b>.',
        listing: py('readings = [3.3, 2.6, 4.1, 3.9]\ncounts = [0, 0, 0]\nfor r in readings:\n    b = int((r - 2.0) / 1.0)\n    counts[___] = counts[b] + 1\nprint(counts)'),
        accept: ['b'],
        caseSensitive: true,
        expect: '[1, 2, 1]',
        hint: 'Which counter should grow?',
        why: '2.6 goes in bin 0, 3.3 and 3.9 in bin 1, and 4.1 in bin 2, so the counters end at 1, 2 and 1.',
      },
    },
  ],
};

// ---------- Lesson 3: smoothing with a moving average ----------

const S5 = '[4, 8, 6, 10, 2]';
const avgSrc = `samples = ${S5}\nk = 3\nfor i in range(k - 1, len(samples)):\n    window = samples[i - k + 1:i + 1]\n    print(sum(window) / k)`;
// Recorded from CPython.
const avgFrames = [
  fr(1, {}),
  fr(2, { samples: S5 }),
  fr(3, { samples: S5, k: '3' }),
  fr(4, { samples: S5, k: '3', i: '2' }),
  fr(5, { samples: S5, k: '3', i: '2', window: '[4, 8, 6]' }),
  fr(3, { samples: S5, k: '3', i: '2', window: '[4, 8, 6]' }, '6.0\n'),
  fr(4, { samples: S5, k: '3', i: '3', window: '[4, 8, 6]' }, '6.0\n'),
  fr(5, { samples: S5, k: '3', i: '3', window: '[8, 6, 10]' }, '6.0\n'),
  fr(3, { samples: S5, k: '3', i: '3', window: '[8, 6, 10]' }, '6.0\n8.0\n'),
  fr(4, { samples: S5, k: '3', i: '4', window: '[8, 6, 10]' }, '6.0\n8.0\n'),
  fr(5, { samples: S5, k: '3', i: '4', window: '[6, 10, 2]' }, '6.0\n8.0\n'),
  fr(3, { samples: S5, k: '3', i: '4', window: '[6, 10, 2]' }, '6.0\n8.0\n6.0\n'),
  fr(null, { samples: S5, k: '3', i: '4', window: '[6, 10, 2]' }, '6.0\n8.0\n6.0\n'),
];

// "What does it print": six samples and the index the window ends at.
const AVG_CASES = [
  { s: [5, 9, 7, 12, 3, 6], i: 3 },
  { s: [10, 4, 13, 7, 8, 9], i: 4 },
  { s: [2, 6, 11, 5, 14, 1], i: 2 },
  { s: [8, 3, 4, 15, 9, 6], i: 5 },
];

// A noisy level near 5 that steps up to near 9.
const NOISY = [5.2, 4.7, 5.4, 4.8, 5.1, 4.6, 5.3, 9.1, 8.8, 9.3, 8.9, 9.2];
const pyRound1 = (x) => Number(x.toFixed(1)); // round(x, 1) for these values; the tests confirm it with CPython
function smoothProgram(c) {
  const src = `samples = [5.2, 4.7, 5.4, 4.8, 5.1, 4.6,\n           5.3, 9.1, 8.8, 9.3, 8.9, 9.2]\nk = ${c.k}\nfor i in range(k - 1, len(samples)):\n    window = samples[i - k + 1:i + 1]\n    print(round(sum(window) / k, 1))`;
  // sum() adds left to right, as reduce does.
  const out = movingAverage(NOISY, c.k).map((a) => pyFloat(pyRound1(a))).join('\n') + '\n';
  return { lang: 'python', src, out };
}
const kCtl = (value) => ({ id: 'k', label: 'k, the window', min: 1, max: 6, step: 1, value });
const smoothSim = { kind: 'program', controls: [kCtl(1)], compute: (c) => smoothProgram(c) };

const smoothing = {
  id: 'py-u5-l3',
  title: 'Smoothing with a moving average',
  sources: [
    { title: EE445L, where: 'ch. 2, §2.6.2 “Averaging Digital Filter” (the average of the last k samples is a low-pass filter, cut-off about f<sub>s</sub>/2k)', url: CH2 },
    { title: TP, where: 'ch. 10, §10.5 “List slices” (t[a:b] runs from index a up to, not including, b)', url: tp('011') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Sensor readings are noisy: each one is a little off. A <b>moving average</b> replaces each sample with the average of the last k samples, so the random ups and downs partly cancel. A <b>slice</b> picks the window out of the list: <code>samples[a:b]</code> is the part from index a up to, but not including, b. The first output needs k samples, so it comes at index k − 1.',
      listing: py('samples = [4, 8, 6, 10, 2]\nprint(samples[1:4])\nprint(sum(samples[1:4]) / 3)'),
    },
    {
      type: 'sim',
      text: 'A 3-sample moving average. Step through until it has printed <b>two</b> averages.',
      sim: traceSim({ lang: 'python', src: avgSrc, frames: avgFrames }),
      goal: {
        check: (s) => s.out === '6.0\n8.0\n',
        done: 'The window slides one sample at a time: [4, 8, 6] averages 6.0, then [8, 6, 10] averages 8.0. Five samples give 5 − 3 + 1 = 3 averages. Dividing with / always gives a float, so Python prints 6.0, not 6.',
      },
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => pick(rng, AVG_CASES),
      text: 'What does this program print?',
      listing: (v) => py(`samples = [${v.s.join(', ')}]\ni = ${v.i}\nwindow = samples[i - 2:i + 1]\nprint(sum(window) / 3)`),
      unit: '',
      answer: (v) => movingAverage(v.s.slice(0, v.i + 1), 3).at(-1),
      hint: 'The window is the three samples ending at index i. Count indexes from 0.',
      solution: (v) => {
        const w = v.s.slice(v.i - 2, v.i + 1);
        return [`samples[${v.i - 2}:${v.i + 1}] is [${w.join(', ')}].`, `(${w.join(' + ')}) / 3 = <b>${Number((w.reduce((a, b) => a + b, 0) / 3).toFixed(3))}</b>.`];
      },
    },
    {
      type: 'explain',
      text: 'A bigger window smooths more, but it reacts more slowly: when the signal really changes, the average takes k samples to catch up. Averaging the last k samples is a <b>low-pass filter</b>: it keeps slow changes and removes fast ones. Sampling at f<sub>s</sub>, its cut-off is about f<sub>s</sub> / 2k.',
    },
    {
      type: 'sim',
      text: 'The samples sit near 5, then jump to near 9 at the 8th sample. Find the <b>smallest</b> window k that keeps every average from <b>before</b> the jump between 4.9 and 5.1.',
      sim: smoothSim,
      goal: {
        check: (s, c) => c.k === 4,
        done: 'With k = 4 the first four averages are 5.0, 5.0, 5.0 and 4.9. But look at the jump: it now climbs over four outputs (6.0, 7.0, 8.1, 9.0) instead of happening at once. Smoothing trades noise for delay.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ fs: pick(rng, [200, 500, 2000]), k: pick(rng, [4, 5, 8]) }),
      text: (v) => `A program samples at <b>${v.fs} Hz</b> and averages the last <b>${v.k}</b> samples. About what is the filter’s cut-off frequency?`,
      answer: (v) => v.fs / (2 * v.k),
      unit: 'Hz',
      hint: 'Cut-off ≈ f<sub>s</sub> / 2k.',
      solution: (v) => [`${v.fs} / (2 × ${v.k}).`, `≈ <b>${Number((v.fs / (2 * v.k)).toFixed(2))} Hz</b>.`],
    },
    {
      type: 'choice',
      text: 'You double the window of a moving average. What happens?',
      options: [
        'The output is smoother, but it follows a real change more slowly',
        'The output is noisier but follows changes faster',
        'Nothing changes except the number of outputs',
        'The average moves up',
      ],
      answer: 0,
      hint: 'How many samples does the window need before it reflects a change fully?',
      why: 'More samples in the window cancel more noise, and halve the cut-off frequency, but a step now takes twice as many samples to show fully.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ m: pick(rng, [11, 9, 7]) }),
      text: (v) => `The program has 12 samples. Set the window so it prints exactly <b>${v.m}</b> averages, then press Check.`,
      sim: { kind: 'program', controls: [kCtl(1)], compute: (c) => smoothProgram(c) },
      goal: { check: (s, c, v) => c.k === 12 - v.m + 1 },
      hint: 'The first average needs k samples; after that each sample gives one more.',
      solution: (v) => [`n samples give n − k + 1 averages, so 12 − k + 1 = ${v.m}.`, `k = <b>${12 - v.m + 1}</b>.`],
    },
  ],
};

export default {
  id: 'py-u5',
  title: 'Plotting data',
  lessons: [scaling, binning, smoothing],
};
