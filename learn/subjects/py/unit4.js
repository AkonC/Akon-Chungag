// Python Unit 4: dictionaries; counting with a dictionary; reading a data file. As before,
// every program shown is run with CPython by the content tests, and each trace is checked line
// by line against sys.settrace. Lesson 3's programs read data files, written beside the
// program before it runs (a file object shows in the Variables table as <file 'name'>).
import { pick } from '../../js/random.js';
import { traceSim } from '../../js/program.js';

const TP = 'Downey, Think Python (2nd edition)';
const tp = (n) => `https://greenteapress.com/thinkpython2/html/thinkpython2${n}.html`;
const py = (src, files) => (files ? { lang: 'python', src, files } : { lang: 'python', src });
const fr = (line, vars, out = '') => ({ line, vars, out });
const EXACT = { relTol: 0 }; // whole-number answers

// ---------- Lesson 1: dictionaries ----------

const partsSrc = "parts = {'R1': 220, 'R2': 1000}\nparts['R2'] = 1500\nparts['R3'] = 4700\ntotal = parts['R1'] + parts['R2']\nprint(total, len(parts))";
const P3 = "{'R1': 220, 'R2': 1500, 'R3': 4700}";
// Recorded from CPython (the content test re-derives it with sys.settrace).
const partsFrames = [
  fr(1, {}),
  fr(2, { parts: "{'R1': 220, 'R2': 1000}" }),
  fr(3, { parts: "{'R1': 220, 'R2': 1500}" }),
  fr(4, { parts: P3 }),
  fr(5, { parts: P3, total: '1720' }),
  fr(null, { parts: P3, total: '1720' }, '1720 3\n'),
];

const l1 = {
  id: 'py-u4-l1',
  title: 'Dictionaries',
  sources: [
    { title: TP, where: 'ch. 11, §11.1 “A dictionary is a mapping” (keys, values, len, in, KeyError)', url: tp('012') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A list finds an item by its position. A <b>dictionary</b> finds it by a <b>key</b>, such as a part’s name on a schematic. It is written in curly braces as <code>key: value</code> pairs. <code>parts[\'R1\']</code> looks up R1’s value, and assigning to a key that isn’t there yet adds a new pair. <code>len</code> counts the pairs, and <code>in</code> asks whether a key is there.',
      listing: py("parts = {'R1': 220, 'R2': 1000}\nprint(parts['R1'])\nparts['R3'] = 4700\nprint(len(parts))\nprint('R2' in parts, 'R9' in parts)"),
    },
    {
      type: 'sim',
      text: 'Lines 2 and 3 both assign to a key. Step through until the dictionary holds <b>three</b> resistors. Which line changed a value, and which one added a pair?',
      sim: traceSim({ lang: 'python', src: partsSrc, frames: partsFrames }),
      goal: {
        check: (s) => s.vars.parts?.includes("'R3'") === true,
        done: 'Line 2 replaced R2’s value, because R2 was already a key. Line 3 added R3, because it wasn’t. A dictionary holds each key once, so assigning to a key either changes its value or adds it.',
      },
    },
    {
      type: 'choice',
      text: 'What happens when this program runs?',
      listing: { lang: 'python', src: "parts = {'R1': 220, 'R2': 1000}\nprint(parts['R5'])", raises: 'KeyError' },
      options: ['It stops with a KeyError', 'It prints None', 'It prints 0', 'It adds R5 with no value'],
      answer: 0,
      hint: 'Is R5 one of the keys?',
      why: 'Looking up a key that isn’t in the dictionary is an error: Python stops with a <code>KeyError</code>. Check with <code>in</code> first, or use <code>get</code>, which the next lesson shows.',
    },
    {
      type: 'code',
      text: 'The board gains a 10 kΩ resistor, R4. Add it to the dictionary so the program prints <b>3</b> and then <b>10000</b>.',
      starter: "parts = {'R1': 220, 'R2': 1000}\n# add R4 here\nprint(len(parts))\nprint(parts['R4'])",
      expect: '3\n10000',
      solution: "parts = {'R1': 220, 'R2': 1000}\nparts['R4'] = 10000\nprint(len(parts))\nprint(parts['R4'])",
      hint: "Assign to the new key: parts['R4'] = 10000.",
      fallback: {
        type: 'text',
        text: 'Fill in the blank so R4 is added, and the program prints <b>3</b> and then <b>10000</b>.',
        listing: py("parts = {'R1': 220, 'R2': 1000}\nparts[___] = 10000\nprint(len(parts))\nprint(parts['R4'])"),
        accept: ["'R4'", '"R4"'],
        caseSensitive: true,
        expect: '3\n10000',
        hint: 'The key is a string, so it needs quotes.',
        why: "<code>parts['R4'] = 10000</code> adds a third pair, so <code>len</code> gives 3 and the lookup finds 10000.",
      },
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => ({ a: pick(rng, [330, 470, 680]), b: pick(rng, [1000, 1500, 2200]), nb: pick(rng, [1200, 3300, 3900]) }),
      text: 'What does this program print?',
      listing: (v) => py(`parts = {'R1': ${v.a}, 'R2': ${v.b}}\nparts['R2'] = ${v.nb}\nparts['R3'] = ${v.a}\nprint(parts['R2'] + parts['R3'])`),
      unit: '',
      tol: EXACT,
      answer: (v) => v.nb + v.a,
      hint: 'Line 2 changes R2’s value; line 3 adds R3.',
      solution: (v) => [`After line 2, R2 is ${v.nb}, not ${v.b}. Line 3 makes R3 = ${v.a}.`, `${v.nb} + ${v.a} = <b>${v.nb + v.a}</b>.`],
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: py("parts = {'R1': 220, 'R2': 1000}\nprint('R1' in parts, 220 in parts)"),
      options: ['True False', 'True True', 'False True', 'False False'],
      answer: 0,
      hint: 'Does <code>in</code> look at the keys, the values, or both?',
      why: '<code>in</code> looks only at the keys. R1 is a key, but 220 is a value, so the second test is False. To search the values, write <code>220 in parts.values()</code>.',
    },
  ],
};

// ---------- Lesson 2: counting with a dictionary ----------

const countSrc = 'values = [220, 1000, 220]\ncounts = {}\nfor r in values:\n    counts[r] = counts.get(r, 0) + 1\nprint(counts)';
const V = { values: '[220, 1000, 220]' };
const countFrames = [
  fr(1, {}),
  fr(2, V),
  fr(3, { ...V, counts: '{}' }),
  fr(4, { ...V, counts: '{}', r: '220' }),
  fr(3, { ...V, counts: '{220: 1}', r: '220' }),
  fr(4, { ...V, counts: '{220: 1}', r: '1000' }),
  fr(3, { ...V, counts: '{220: 1, 1000: 1}', r: '1000' }),
  fr(4, { ...V, counts: '{220: 1, 1000: 1}', r: '220' }),
  fr(3, { ...V, counts: '{220: 2, 1000: 1}', r: '220' }),
  fr(5, { ...V, counts: '{220: 2, 1000: 1}', r: '220' }),
  fr(null, { ...V, counts: '{220: 2, 1000: 1}', r: '220' }, '{220: 2, 1000: 1}\n'),
];

// Reels of resistors for the threshold task: one value appears most, the next most a few times less.
const REELS = [
  [220, 470, 220, 1000, 220, 470],
  [1000, 100, 1000, 4700, 1000, 100, 1000],
  [470, 470, 4700, 220, 470, 4700, 4700, 470],
  [4700, 1000, 4700, 220, 4700, 1000, 220],
];
// Counts in first-seen order, as a Python dictionary keeps them.
function tally(list) {
  const m = new Map();
  for (const x of list) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
}

function thresholdProgram(c, v) {
  const shown = [...tally(v.reel)].filter(([, k]) => k >= c.n).map(([r, k]) => `${r} ${k}\n`);
  return {
    lang: 'python',
    src: `reel = [${v.reel.join(', ')}]\ncounts = {}\nfor r in reel:\n    counts[r] = counts.get(r, 0) + 1\nfor r in counts:\n    if counts[r] >= ${c.n}:\n        print(r, counts[r])`,
    out: shown.join(''),
  };
}
const thresholdSim = {
  kind: 'program',
  controls: [{ id: 'n', label: 'n, the fewest times to print', min: 1, max: 6, step: 1, value: 1 }],
  compute: (c, v) => thresholdProgram(c, v),
};
const mostCommon = (reel) => {
  const counts = [...tally(reel)].sort((p, q) => q[1] - p[1]);
  return { value: counts[0][0], times: counts[0][1], next: counts[1][1] };
};

// Reels for "how many different values": 3, 4, 2 and 5 of them.
const DISTINCT_REELS = [
  [100, 220, 100, 470, 220],
  [1000, 4700, 1000, 1000, 330, 680, 330],
  [220, 220, 470, 220],
  [330, 470, 680, 1000, 470, 100],
];

const l2 = {
  id: 'py-u4-l2',
  title: 'Counting with a dictionary',
  sources: [
    { title: TP, where: 'ch. 11, §11.2 “Dictionary as a collection of counters” (the get method)', url: tp('012') },
    { title: TP, where: 'ch. 11, §11.3 “Looping and dictionaries”', url: tp('012') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'To count how often each value turns up in a list, use the values as keys and their counts as the values. <code>counts.get(r, 0)</code> gives r’s count so far, or 0 if r isn’t a key yet, so one line both starts a new counter and adds to an old one. Here a reel of resistors is counted by value.',
      listing: py('values = [220, 1000, 220, 4700, 1000, 220]\ncounts = {}\nfor r in values:\n    counts[r] = counts.get(r, 0) + 1\nprint(counts)'),
    },
    {
      type: 'sim',
      text: 'Step through until the dictionary shows <b>220 counted twice</b>.',
      sim: traceSim({ lang: 'python', src: countSrc, frames: countFrames }),
      goal: {
        check: (s) => s.vars.counts === '{220: 2, 1000: 1}',
        done: 'The first 220 wasn’t a key yet, so <code>get</code> gave 0 and its count became 1. The second time, <code>get</code> found 1 and the count became 2. The same line handles both cases.',
      },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'A <code>for</code> loop over a dictionary goes through its <b>keys</b>, in the order they were added. What does this program print?',
      listing: py("bins = {'red': 12, 'green': 5, 'blue': 8}\nfor k in bins:\n    print(k, bins[k])"),
      options: ['red 12\ngreen 5\nblue 8', '12\n5\n8', 'red\ngreen\nblue', 'blue 8\ngreen 5\nred 12'],
      answer: 0,
      hint: 'k takes each key in turn, and bins[k] looks up its value.',
      why: 'The loop gives the keys, red, green and blue, in the order they were put in. Printing <code>bins[k]</code> beside each key shows its value too.',
    },
    {
      type: 'code',
      text: 'Count the tolerance bands on a batch of resistors. Use <code>get</code> inside the loop so the program prints <b>{\'gold\': 3, \'silver\': 1}</b>.',
      starter: "bands = ['gold', 'silver', 'gold', 'gold']\ncounts = {}\nfor b in bands:\n    pass  # count b here\nprint(counts)",
      expect: "{'gold': 3, 'silver': 1}",
      solution: "bands = ['gold', 'silver', 'gold', 'gold']\ncounts = {}\nfor b in bands:\n    counts[b] = counts.get(b, 0) + 1\nprint(counts)",
      hint: 'counts[b] = counts.get(b, 0) + 1',
      fallback: {
        type: 'text',
        text: "Fill in the blank so the program counts the bands and prints <b>{'gold': 3, 'silver': 1}</b>.",
        listing: py("bands = ['gold', 'silver', 'gold', 'gold']\ncounts = {}\nfor b in bands:\n    counts[b] = ___ + 1\nprint(counts)"),
        accept: ['counts.get(b, 0)', 'counts.get(b,0)'],
        caseSensitive: true,
        expect: "{'gold': 3, 'silver': 1}",
        hint: 'You need b’s count so far, or 0 the first time.',
        why: '<code>counts.get(b, 0)</code> is 0 for a band not seen yet, so the first gold and the silver start at 1, and the later golds add to it.',
      },
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => ({ reel: pick(rng, DISTINCT_REELS) }),
      text: 'What does this program print?',
      listing: (v) => py(`reel = [${v.reel.join(', ')}]\ncounts = {}\nfor r in reel:\n    counts[r] = counts.get(r, 0) + 1\nprint(len(counts))`),
      unit: '',
      tol: EXACT,
      answer: (v) => tally(v.reel).size,
      hint: 'Each different value becomes one key, however often it appears.',
      solution: (v) => [`The different values are ${[...tally(v.reel).keys()].join(', ')}.`, `So the dictionary has <b>${tally(v.reel).size}</b> keys.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ reel: pick(rng, REELS) }),
      text: 'This program counts a reel of resistors, then prints every value it found at least <b>n</b> times. Set n so it prints <b>only the most common value</b>, then press Check.',
      sim: thresholdSim,
      goal: { check: (s, c, v) => s.out === `${mostCommon(v.reel).value} ${mostCommon(v.reel).times}\n` },
      hint: 'Raise n past the count of the second most common value, but not past the most common one’s.',
      solution: (v) => {
        const m = mostCommon(v.reel);
        return [`${m.value} appears ${m.times} times; the next most common value appears ${m.next} times.`, `Any n from ${m.next + 1} to ${m.times} prints only <b>${m.value} ${m.times}</b>.`];
      },
    },
  ],
};

// ---------- Lesson 3: reading a data file ----------

const VOLTS = { 'volts.txt': '2.5\n3.25\n3.0\n3.25\n' };
const meanSrc = "fin = open('volts.txt')\ntotal = 0\nn = 0\nfor line in fin:\n    total = total + float(line)\n    n = n + 1\nprint(total / n)";
const F = { fin: "<file 'volts.txt'>" };
const meanFrames = [
  fr(1, {}),
  fr(2, F),
  fr(3, { ...F, total: '0' }),
  fr(4, { ...F, total: '0', n: '0' }),
  fr(5, { ...F, total: '0', n: '0', line: "'2.5\\n'" }),
  fr(6, { ...F, total: '2.5', n: '0', line: "'2.5\\n'" }),
  fr(4, { ...F, total: '2.5', n: '1', line: "'2.5\\n'" }),
  fr(5, { ...F, total: '2.5', n: '1', line: "'3.25\\n'" }),
  fr(6, { ...F, total: '5.75', n: '1', line: "'3.25\\n'" }),
  fr(4, { ...F, total: '5.75', n: '2', line: "'3.25\\n'" }),
  fr(5, { ...F, total: '5.75', n: '2', line: "'3.0\\n'" }),
  fr(6, { ...F, total: '8.75', n: '2', line: "'3.0\\n'" }),
  fr(4, { ...F, total: '8.75', n: '3', line: "'3.0\\n'" }),
  fr(5, { ...F, total: '8.75', n: '3', line: "'3.25\\n'" }),
  fr(6, { ...F, total: '12.0', n: '3', line: "'3.25\\n'" }),
  fr(4, { ...F, total: '12.0', n: '4', line: "'3.25\\n'" }),
  fr(7, { ...F, total: '12.0', n: '4', line: "'3.25\\n'" }),
  fr(null, { ...F, total: '12.0', n: '4', line: "'3.25\\n'" }, '3.0\n'),
];

// Files for "what is the mean": each sum is exact in binary, so Python prints a short number.
const MEAN_FILES = [
  { text: '3.5\n2.5\n3.0\n', mean: 3 },
  { text: '1.25\n1.75\n2.0\n1.0\n', mean: 1.5 },
  { text: '4.5\n5.5\n5.0\n6.0\n', mean: 5.25 },
  { text: '0.5\n1.5\n1.0\n', mean: 1 },
];

const LOG = { 'log.csv': 'time,volts\n0,3.3\n1,3.1\n2,2.8\n' };
const PEAKS = { 'volts.txt': '3.1\n3.4\n2.9\n3.3\n' };

const l3 = {
  id: 'py-u4-l3',
  title: 'Reading a data file',
  sources: [
    { title: TP, where: 'ch. 9, §9.1 “Reading word lists” (open, readline, for line in fin)', url: tp('010') },
    { title: TP, where: 'ch. 14, §14.3 “Reading and writing” (text files and file objects)', url: tp('015') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Readings from a meter or a logger usually arrive as a <b>text file</b>. <code>open(\'volts.txt\')</code> returns a <b>file object</b>, often named <code>fin</code> (file in), and <code>for line in fin</code> reads the file one line at a time. Each line is a string that still ends in a newline, <code>\'3.0\\n\'</code>; <code>float(line)</code> turns it into a number and ignores the newline. The file this program reads is shown under it.',
      listing: py("fin = open('volts.txt')\nfor line in fin:\n    v = float(line)\n    print(v, 'V')", VOLTS),
    },
    {
      type: 'sim',
      text: 'This program works out the mean of the readings in the file. Step through until it has added up <b>three</b> readings.',
      sim: traceSim({ lang: 'python', src: meanSrc, frames: meanFrames, files: VOLTS }),
      goal: {
        check: (s) => s.vars.n === '3',
        done: 'Each pass of the loop read the next line, a string like <code>\'3.0\\n\'</code>, and <code>float</code> made it a number to add. When the file runs out of lines the loop stops, and the program prints the mean: 12.0 ÷ 4 = 3.0.',
      },
    },
    {
      type: 'choice',
      text: 'Someone leaves out <code>float</code>. What happens when this program reads the same file?',
      listing: { lang: 'python', src: "fin = open('volts.txt')\ntotal = 0\nfor line in fin:\n    total = total + line\nprint(total)", files: VOLTS, raises: 'TypeError' },
      options: ['It stops with a TypeError', 'It prints 12.0', 'It prints the lines joined together', 'It prints 0'],
      answer: 0,
      hint: 'What type is <code>line</code>, and what type is <code>total</code>?',
      why: 'A line read from a file is always a string, even if it looks like a number. Python won’t add a string to the number 0, so it stops with a <code>TypeError</code>. Convert first: <code>float(line)</code>.',
    },
    {
      type: 'text',
      text: 'Loggers often write several columns on each line, separated by commas: a <b>CSV</b> file. <code>line.split(\',\')</code> cuts a line into a list of strings. The first line only names the columns, so <code>fin.readline()</code> reads it and the loop starts on the next one. Fill in the blank so the program prints the <b>volts</b> column.',
      listing: py("fin = open('log.csv')\nfin.readline()\nfor line in fin:\n    parts = line.split(',')\n    print(float(parts[___]))", LOG),
      accept: ['1'],
      caseSensitive: true,
      expect: '3.3\n3.1\n2.8',
      hint: "A line like '0,3.3\\n' splits into ['0', '3.3\\n']. Which index is the voltage?",
      why: "<code>split(',')</code> gives ['0', '3.3\\n']: the time at index 0 and the voltage at index 1. <code>float</code> ignores the newline on the end.",
    },
    {
      type: 'code',
      text: 'Finish the loop so the program prints the <b>largest</b> reading in the file, <b>3.4</b>.',
      files: PEAKS,
      starter: "fin = open('volts.txt')\nbiggest = 0\nfor line in fin:\n    v = float(line)\n    # keep the largest v in biggest\nprint(biggest)",
      expect: '3.4',
      solution: "fin = open('volts.txt')\nbiggest = 0\nfor line in fin:\n    v = float(line)\n    if v > biggest:\n        biggest = v\nprint(biggest)",
      hint: 'If this reading is bigger than the biggest so far, it becomes the new biggest.',
      fallback: {
        type: 'text',
        text: 'Fill in the blank so the program prints the largest reading, <b>3.4</b>.',
        listing: py("fin = open('volts.txt')\nbiggest = 0\nfor line in fin:\n    v = float(line)\n    if v > ___:\n        biggest = v\nprint(biggest)", PEAKS),
        accept: ['biggest'],
        caseSensitive: true,
        expect: '3.4',
        hint: 'Compare each reading with the largest one seen so far.',
        why: '<code>biggest</code> only changes when a reading beats it: 3.1, then 3.4. Neither 2.9 nor 3.3 beats 3.4, so it prints 3.4.',
      },
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => pick(rng, MEAN_FILES),
      text: 'The same program reads a different <code>volts.txt</code>, shown under it. What does it print?',
      listing: (v) => py(meanSrc, { 'volts.txt': v.text }),
      unit: '',
      answer: (v) => v.mean,
      hint: 'Add the readings, then divide by how many there are.',
      solution: (v) => {
        const xs = v.text.trim().split('\n');
        return [`${xs.join(' + ')} = ${v.mean * xs.length}.`, `${v.mean * xs.length} ÷ ${xs.length} = <b>${v.mean}</b>.`];
      },
    },
  ],
};

export default { id: 'py-u4', title: 'Dictionaries & files', lessons: [l1, l2, l3] };
