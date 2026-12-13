// C++ Unit 4: arrays; std::vector; looping over samples. As before, every program shown is
// compiled with g++ (-Wall -Wextra, no warnings) and run by the content tests, and each trace
// was recorded with gdb and is compared with gdb again, frame by frame. An array or a vector
// shows in the Variables table as its elements, {512, 700, 300}.
import { pick } from '../../js/random.js';
import { traceSim } from '../../js/program.js';

const TC = 'Downey, Think C++ (version 1.1.2)';
const URL = 'https://greenteapress.com/thinkcpp/thinkCScpp.pdf';
const DIS = 'Matthews, Newhall & Webb, Dive into Systems';
const DIS_ARRAYS = 'https://diveintosystems.org/book/C1-C_intro/arrays_strings.html';
const cpp = (src) => ({ lang: 'cpp', src });
const EXACT = { relTol: 0, absTol: 1e-9 }; // a printed number is exact
// A whole program: the includes (iostream, plus `inc`), then main with the given body (indented 2).
const program = (body, inc = '') => `#include <iostream>\n${inc}using namespace std;\n\nint main() {\n${body.replace(/^/gm, '  ')}\n  return 0;\n}\n`;
const VECTOR = '#include <vector>\n';
const fr = (line, vars, out = '') => ({ line, vars, out });

// ---------- Lesson 1: arrays ----------

const sumSrc = program('int codes[4] = {512, 700, 300, 900};\nint total = 0;\nfor (int i = 0; i < 4; i++) {\n  total += codes[i];\n}\ncout << total << endl;');
const CODES = { codes: '{512, 700, 300, 900}' };
// Recorded with gdb. Lines: 5 the array, 6 total, 7 the for, 8 the body, 10 cout, 11 return 0.
const sumFrames = [
  fr(5, {}),
  fr(6, CODES),
  fr(7, { ...CODES, total: '0' }),
  fr(8, { ...CODES, total: '0', i: '0' }),
  fr(7, { ...CODES, total: '512', i: '0' }),
  fr(8, { ...CODES, total: '512', i: '1' }),
  fr(7, { ...CODES, total: '1212', i: '1' }),
  fr(8, { ...CODES, total: '1212', i: '2' }),
  fr(7, { ...CODES, total: '1512', i: '2' }),
  fr(8, { ...CODES, total: '1512', i: '3' }),
  fr(7, { ...CODES, total: '2412', i: '3' }),
  fr(10, { ...CODES, total: '2412' }),
  fr(11, { ...CODES, total: '2412' }, '2412\n'),
  fr(null, { ...CODES, total: '2412' }, '2412\n'),
];

// Arrays of ADC codes for "which element is it", none of them a book's example.
const PICK_ARRAYS = [
  [130, 455, 870, 220, 615],
  [990, 340, 75, 560, 410],
  [205, 760, 380, 845, 150],
];

const l1 = {
  id: 'cpp-u4-l1',
  title: 'Arrays',
  sources: [
    { title: DIS, where: '§1.5 “Arrays and Strings”: 1.5.1 Introduction to arrays, 1.5.2 Array access methods (no bounds checking)', url: DIS_ARRAYS },
    { title: TC, where: 'ch. 10, §10.1 “Accessing elements” (indices start at zero)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An <b>array</b> holds a fixed number of values of one type, side by side in memory. <code>double samples[4]</code> makes room for four doubles, and the braces give their first values. The elements are numbered from <b>0</b>, so the last one is <code>samples[3]</code>. An array’s size is set when it is made and can’t change.',
      listing: cpp(program('double samples[4] = {1.2, 0.8, 1.5, 0.9};\ncout << samples[0] << endl;\nsamples[3] = 1.1;\ncout << samples[3] << endl;')),
    },
    {
      type: 'sim',
      text: 'A loop with an index is the usual way through an array. Step through until <code>total</code> holds the sum of the first <b>three</b> codes.',
      sim: traceSim({ lang: 'cpp', src: sumSrc, frames: sumFrames }),
      goal: {
        check: (s) => s.vars.total === '1512',
        done: 'i went 0, 1, 2, and each pass added <code>codes[i]</code>: 512 + 700 + 300 = 1512. One more pass adds <code>codes[3]</code>; then i becomes 4, the test <code>i &lt; 4</code> fails, and the loop ends before it can reach a fifth element.',
      },
    },
    {
      type: 'choice',
      text: '<code>codes</code> has 4 elements. What does C++ do when the program runs <code>codes[4] = 0;</code>?',
      options: [
        'Nothing stops it: it writes past the end of the array, into memory that belongs to something else',
        'It stops with an “index out of range” error',
        'It adds a fifth element to the array',
        'It writes to codes[0] instead',
      ],
      answer: 0,
      hint: 'Does C++ compare an index with the array’s size?',
      why: 'C and C++ don’t check array indices, not when compiling and not while running. The write lands on whatever is stored after the array, so the program may crash later or quietly give wrong answers. Valid indices run from 0 to size − 1, and keeping to them is up to you.',
    },
    {
      type: 'text',
      text: 'Fill in the loop’s bound so the program adds up all four codes and prints <b>2412</b>.',
      listing: cpp(program('int codes[4] = {512, 700, 300, 900};\nint total = 0;\nfor (int i = 0; i < ___; i++) {\n  total += codes[i];\n}\ncout << total << endl;')),
      accept: ['4'],
      caseSensitive: true,
      expect: '2412',
      hint: 'The indices are 0, 1, 2 and 3. The loop runs while i is less than what?',
      why: 'With <code>i &lt; 4</code> the loop visits 0 to 3, every element and no more. <code>i &lt;= 4</code> would also read <code>codes[4]</code>, which isn’t part of the array.',
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => ({ a: pick(rng, PICK_ARRAYS), k: pick(rng, [1, 2, 3, 4]) }),
      text: 'What does this program print?',
      listing: (v) => cpp(program(`int codes[5] = {${v.a.join(', ')}};\ncout << codes[${v.k}] << endl;`)),
      unit: '',
      tol: EXACT,
      answer: (v) => v.a[v.k],
      hint: 'Count from 0: codes[0] is the first element.',
      solution: (v) => [`codes[0] is ${v.a[0]}, so codes[${v.k}] is element number ${v.k + 1} in the list.`, `It prints <b>${v.a[v.k]}</b>.`],
    },
  ],
};

// ---------- Lesson 2: std::vector ----------

const pushSrc = program('vector<int> v;\nv.push_back(512);\nv.push_back(700);\nv.push_back(300);\nint n = v.size();\ncout << n << endl;', VECTOR);
const V3 = '{512, 700, 300}';
// Recorded with gdb. Lines: 6 the empty vector, 7 to 9 push_back, 10 size, 11 cout, 12 return 0.
const pushFrames = [
  fr(6, {}),
  fr(7, { v: '{}' }),
  fr(8, { v: '{512}' }),
  fr(9, { v: '{512, 700}' }),
  fr(10, { v: V3 }),
  fr(11, { v: V3, n: '3' }),
  fr(12, { v: V3, n: '3' }, '3\n'),
  fr(null, { v: V3, n: '3' }, '3\n'),
];

const pushes = (k) => [610, 380, 905].slice(0, k).map((x) => `counts.push_back(${x});`).join('\n');

const l2 = {
  id: 'cpp-u4-l2',
  title: 'std::vector',
  sources: [
    { title: TC, where: 'ch. 10, “Vectors” (vector<int> count (4, 0)) and §10.1 “Accessing elements”', url: URL },
    { title: TC, where: 'ch. 10, §10.4 “Vector size” and §10.5 “Vector functions” (push_back)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>vector</b> is C++’s array that can grow, from the <code>&lt;vector&gt;</code> library. <code>vector&lt;int&gt; counts(3, 0)</code> makes 3 ints, all 0. Elements are read and written with <code>[]</code>, as in an array. <code>push_back</code> adds an element at the end, and <code>size()</code> says how many there are now.',
      listing: cpp(program('vector<int> counts(3, 0);  // 3 elements, all 0\ncounts[1] = 5;\ncounts.push_back(8);       // now 4 elements\ncout << counts.size() << " " << counts[3] << endl;', VECTOR)),
    },
    {
      type: 'sim',
      text: 'This vector starts empty. Step through until it holds <b>three</b> ADC codes.',
      sim: traceSim({ lang: 'cpp', src: pushSrc, frames: pushFrames }),
      goal: {
        check: (s) => s.vars.v === V3,
        done: 'Each <code>push_back</code> added one element at the end: {} became {512}, then {512, 700}, then {512, 700, 300}. Line 10 stores the size, 3, in an int.',
      },
    },
    {
      type: 'choice',
      text: 'Why would you use a vector rather than an array for readings coming in from a sensor?',
      options: [
        'It can grow: push_back adds readings while the program runs',
        'Its [] checks every index and stops on a bad one',
        'It takes less memory than an array',
        'Arrays can’t hold doubles',
      ],
      answer: 0,
      hint: 'How many readings will there be? Does the program know when it starts?',
      why: 'An array’s size is fixed when it is made, so you must guess the most readings there could be. A vector grows with <code>push_back</code>. Its <code>[]</code> doesn’t check the index either, though: <code>counts.at(i)</code> does, and stops the program with an error if i is out of range.',
    },
    {
      type: 'text',
      text: 'Fill in the blank so the first code goes onto the end of the empty vector, and the program prints <b>2 640</b>.',
      listing: cpp(program('vector<int> codes;\ncodes.___(640);\ncodes.push_back(410);\ncout << codes.size() << " " << codes[0] << endl;', VECTOR)),
      accept: ['push_back'],
      caseSensitive: true,
      expect: '2 640',
      hint: 'The same function as on the next line.',
      why: '<code>push_back(640)</code> makes 640 element 0, and <code>push_back(410)</code> makes 410 element 1, so the size is 2.',
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => ({ n: pick(rng, [2, 3, 5]), fill: pick(rng, [0, 1]), k: pick(rng, [1, 2, 3]) }),
      text: 'What does this program print?',
      listing: (v) => cpp(program(`vector<int> counts(${v.n}, ${v.fill});\n${pushes(v.k)}\ncout << counts.size() << endl;`, VECTOR)),
      unit: '',
      tol: EXACT,
      answer: (v) => v.n + v.k,
      hint: 'In vector<int> counts(a, b), a is how many elements to make and b is the value each one starts with.',
      solution: (v) => [`counts(${v.n}, ${v.fill}) makes ${v.n} elements, each ${v.fill}.`, `${v.k} push_back${v.k > 1 ? 's add' : ' adds'} ${v.k} more: <b>${v.n + v.k}</b>.`],
    },
  ],
};

// ---------- Lesson 3: looping over samples ----------

const SAMPLES = [310, 820, 545, 960, 120, 700, 455];
// The samples four to a line, so they fit a phone-width code box.
const SAMPLE_LIST = `{\n  ${SAMPLES.slice(0, 4).join(', ')},\n  ${SAMPLES.slice(4).join(', ')}}`;
const aboveCount = (t) => SAMPLES.filter((x) => x > t).length;
function thresholdProgram(c) {
  const src = program(`vector<int> codes = ${SAMPLE_LIST};\nint n = codes.size();\nint above = 0;\nfor (int i = 0; i < n; i++) {\n  if (codes[i] > ${c.t}) {\n    above++;\n  }\n}\ncout << above << " samples above " << ${c.t} << endl;`, VECTOR);
  return { lang: 'cpp', src, line: null, out: `${aboveCount(c.t)} samples above ${c.t}\n` };
}
const thresholdSim = {
  kind: 'program',
  controls: [{ id: 't', label: 'threshold', min: 0, max: 1000, step: 50, value: 0 }],
  compute: (c) => thresholdProgram(c),
};
// The sorted samples, for the worked solutions.
const SORTED = [...SAMPLES].sort((a, b) => a - b);
// Thresholds (on the slider) that leave exactly k samples above: from the (k+1)th largest up to the kth.
const thresholdsFor = (k) => {
  const lo = SORTED[SAMPLES.length - k - 1], hi = SORTED[SAMPLES.length - k];
  return { lo, hi };
};

// Samples whose mean is a whole number, so cout prints it without a fraction.
const MEAN_SETS = [
  [200, 400, 600],
  [150, 250, 350, 650],
  [520, 480, 610, 390],
  [90, 210, 330, 450, 570],
];
const meanOf = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

const l3 = {
  id: 'cpp-u4-l3',
  title: 'Looping over samples',
  sources: [
    { title: TC, where: 'ch. 10, §10.3 “for loops” and §10.4 “Vector size” (the size as the loop’s bound)', url: URL },
    { title: TC, where: 'ch. 10, §10.9 “Counting” (counting the elements that pass a test)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'One loop over a vector of samples can work out several things at once. Here one pass adds the readings up, for the <b>mean</b>, and keeps the <b>biggest</b> so far. The size goes into an <code>int n</code> first: <code>size()</code> gives an unsigned number, and comparing it with the int <code>i</code> draws a compiler warning.',
      listing: cpp(program('vector<double> volts = {\n  1.2, 2.6, 0.9, 3.1, 2.2};\nint n = volts.size();\ndouble total = 0;\ndouble biggest = volts[0];\nfor (int i = 0; i < n; i++) {\n  total += volts[i];\n  if (volts[i] > biggest) {\n    biggest = volts[i];\n  }\n}\ncout << "mean " << total / n << ", max " << biggest << endl;', VECTOR)),
    },
    {
      type: 'sim',
      text: 'This loop counts the ADC samples above a threshold. Set the threshold so that exactly <b>3</b> samples are above it.',
      sim: thresholdSim,
      goal: {
        check: (s) => s.out.startsWith('3 '),
        done: 'Sorted, the samples are 120, 310, 455, 545, 700, 820 and 960. Any threshold from 545 up to just under 700 leaves 700, 820 and 960 above it: 550, 600 or 650 on this slider. At 700 the count drops to 2, because 700 isn’t <i>above</i> 700.',
      },
    },
    {
      type: 'choice',
      text: 'In the mean-and-max program, why does <code>biggest</code> start at <code>volts[0]</code> instead of 0?',
      options: [
        'If every sample were negative, starting at 0 would report 0 as the maximum',
        'C++ won’t compile a double that starts at 0',
        'volts[0] is always the biggest sample',
        'It makes the loop run faster',
      ],
      answer: 0,
      hint: 'Picture a list of readings that are all below zero.',
      why: 'The biggest-so-far has to start as one of the real samples. Starting at 0 only works when some sample is at least 0; with readings like −0.4 and −1.2 the program would print a maximum of 0 that was never measured.',
    },
    {
      type: 'text',
      text: 'Fill in the comparison so the loop counts the samples <b>below</b> 400 and the program prints <b>2</b>.',
      listing: cpp(program(`vector<int> codes = ${SAMPLE_LIST};\nint n = codes.size();\nint below = 0;\nfor (int i = 0; i < n; i++) {\n  if (codes[i] ___ 400) {\n    below++;\n  }\n}\ncout << below << endl;`, VECTOR)),
      accept: ['<', '<='],
      caseSensitive: true,
      expect: '2',
      hint: 'Which samples are less than 400?',
      why: 'Only 120 and 310 are under 400, so <code>codes[i] &lt; 400</code> is true twice. No sample is exactly 400, so <code>&lt;=</code> counts the same two.',
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => ({ xs: pick(rng, MEAN_SETS) }),
      text: 'What does this program print?',
      listing: (v) => cpp(program(`vector<int> codes = {${v.xs.join(', ')}};\nint n = codes.size();\ndouble total = 0;\nfor (int i = 0; i < n; i++) {\n  total += codes[i];\n}\ncout << total / n << endl;`, VECTOR)),
      unit: '',
      tol: EXACT,
      answer: (v) => meanOf(v.xs),
      hint: 'Add the samples, then divide by how many there are.',
      solution: (v) => [`${v.xs.join(' + ')} = ${v.xs.reduce((a, b) => a + b, 0)}.`, `${v.xs.reduce((a, b) => a + b, 0)} ÷ ${v.xs.length} = <b>${meanOf(v.xs)}</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ k: pick(rng, [1, 2, 4, 5]) }),
      text: (v) => `Set the threshold so that exactly <b>${v.k}</b> sample${v.k > 1 ? 's are' : ' is'} above it, then press Check.`,
      sim: thresholdSim,
      goal: { check: (s, c, v) => s.out.startsWith(`${v.k} `) },
      hint: 'Sort the samples in your head: 120, 310, 455, 545, 700, 820, 960. Then count down from the top.',
      solution: (v) => {
        const { lo, hi } = thresholdsFor(v.k);
        const top = v.k > 1 ? `The ${v.k} biggest samples are ${SORTED.slice(-v.k).join(', ')}` : `The biggest sample is ${hi}`;
        return [`${top}; the next one down is ${lo}.`, `A threshold from ${lo} up to just under ${hi} works, on this slider <b>${Math.ceil(lo / 50) * 50}</b>.`];
      },
    },
  ],
};

export default { id: 'cpp-u4', title: 'Arrays & vectors', lessons: [l1, l2, l3] };
