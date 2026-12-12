// Python Unit 2: lists; looping over a list; building lists with append, while and break.
// As in Unit 1, every program shown is run with CPython by the content tests, and each
// trace is checked line by line against sys.settrace.
import { traceSim } from '../../js/program.js';

const TP = 'Downey, Think Python (2nd edition)';
const tp = (n) => `https://greenteapress.com/thinkpython2/html/thinkpython2${n}.html`;
const py = (src) => ({ lang: 'python', src });
const fr = (line, vars, out = '') => ({ line, vars, out });
// How Python prints a list of numbers: [1, 4, 9].
const pyList = (xs) => `[${xs.join(', ')}]`;

// ---------- Lesson 1: lists ----------

const VOLTS = [1.5, 3.3, 5, 12];
function indexProgram(c) {
  return {
    lang: 'python',
    src: `volts = ${pyList(VOLTS)}\ni = ${c.i}\nprint(volts[i])`,
    vars: { volts: pyList(VOLTS), i: String(c.i) },
    out: `${VOLTS.at(c.i)}\n`,
  };
}

const mutateSrc = 't = [5, 10, 15]\nt[1] = 99\nprint(t)';
// Recorded from CPython (the content test re-derives it with sys.settrace).
const mutateFrames = [
  fr(1, {}),
  fr(2, { t: '[5, 10, 15]' }),
  fr(3, { t: '[5, 99, 15]' }),
  fr(null, { t: '[5, 99, 15]' }, '[5, 99, 15]\n'),
];

const l1 = {
  id: 'py-u2-l1',
  title: 'Lists',
  sources: [
    { title: TP, where: 'ch. 10, §10.1 “A list is a sequence”', url: tp('011') },
    { title: TP, where: 'ch. 10, §10.2 “Lists are mutable”', url: tp('011') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>list</b> holds several values in order, written between square brackets. Each value is an <b>element</b>, and you pick one out with its <b>index</b> in brackets. Indexes start at <b>0</b>, so the first element is <code>volts[0]</code>. A negative index counts back from the end: <code>volts[-1]</code> is the last element. <code>len</code> gives how many elements there are.',
      listing: py('volts = [1.5, 3.3, 5, 12]\nprint(volts[0])\nprint(volts[-1])\nprint(len(volts))'),
    },
    {
      type: 'sim',
      text: 'Move the slider to change the index <code>i</code>. Make the program print <b>12</b>. Is there more than one way?',
      sim: {
        kind: 'program',
        controls: [{ id: 'i', label: 'the index i', min: -4, max: 3, step: 1, value: 0 }],
        compute: (c) => indexProgram(c),
      },
      goal: { check: (s) => s.out === '12\n', done: 'Both <code>volts[3]</code> and <code>volts[-1]</code> are the last element. With 4 elements, the indexes run 0 to 3, or −4 to −1 counting from the end.' },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: py("parts = ['R', 'C', 'L']\nprint(parts[1], len(parts))"),
      options: ['C 3', 'R 3', 'C 2', 'L 3'],
      answer: 0,
      hint: 'Index 1 is the second element, because counting starts at 0.',
      why: '<code>parts[1]</code> is the second element, <code>C</code>, and the list has 3 elements.',
    },
    {
      type: 'explain',
      text: 'Lists are <b>mutable</b>: you can change an element in place. With an index on the <i>left</i> of <code>=</code>, as in <code>t[1] = 99</code>, Python replaces that element. (A string can’t be changed this way; a list can.)',
    },
    {
      type: 'sim',
      text: 'Step through the program. Watch the list in the <b>Variables</b> table as line 2 runs.',
      sim: traceSim({ lang: 'python', src: mutateSrc, frames: mutateFrames }),
      goal: { check: (s) => s.done, done: 'Line 2 replaced the element at index 1. The list is still the same list, with one element changed.' },
    },
    {
      type: 'code',
      text: 'The list <code>r</code> holds three resistor values. Print its <b>last</b> element, so the output is <b>470</b>.',
      starter: 'r = [100, 220, 470]\n# print the last element of r\nprint()',
      expect: '470',
      solution: 'r = [100, 220, 470]\nprint(r[-1])',
      hint: 'The last element of a 3-element list has index 2, or −1 counting from the end.',
      fallback: {
        type: 'text',
        text: 'Fill in the blank so the program prints the last element, <b>470</b>.',
        listing: py('r = [100, 220, 470]\nprint(r[___])'),
        accept: ['-1', '2'],
        caseSensitive: true,
        expect: '470',
        hint: 'Indexes start at 0, or count back from −1 at the end.',
        why: 'Either <code>r[2]</code> (third element, counting from 0) or <code>r[-1]</code> (the last one).',
      },
    },
    {
      type: 'choice',
      text: 'What happens when this program runs?',
      listing: { lang: 'python', src: 't = [5, 10, 15]\nprint(t[3])', raises: 'IndexError' },
      options: ['It stops with an IndexError', 'It prints 15', 'It prints 5', 'It prints None'],
      answer: 0,
      hint: 'A list of 3 elements has the indexes 0, 1 and 2.',
      why: 'There is no element at index 3, so Python stops with an <code>IndexError</code>. The last element is <code>t[2]</code>.',
    },
  ],
};

// ---------- Lesson 2: looping over a list ----------

const totalSrc = 'rs = [100, 220, 330]\ntotal = 0\nfor r in rs:\n    total = total + r\nprint(total)';
const RS = '[100, 220, 330]';
const totalFrames = [
  fr(1, {}),
  fr(2, { rs: RS }),
  fr(3, { rs: RS, total: '0' }),
  fr(4, { rs: RS, total: '0', r: '100' }),
  fr(3, { rs: RS, total: '100', r: '100' }),
  fr(4, { rs: RS, total: '100', r: '220' }),
  fr(3, { rs: RS, total: '320', r: '220' }),
  fr(4, { rs: RS, total: '320', r: '330' }),
  fr(3, { rs: RS, total: '650', r: '330' }),
  fr(5, { rs: RS, total: '650', r: '330' }),
  fr(null, { rs: RS, total: '650', r: '330' }, '650\n'),
];

function seriesProgram(c) {
  const rs = [100, c.x, 400];
  const total = rs.reduce((a, b) => a + b, 0);
  return {
    lang: 'python',
    src: `x = ${c.x}\nrs = [100, x, 400]\ntotal = 0\nfor r in rs:\n    total = total + r\nprint(total)`,
    vars: { x: String(c.x), rs: pyList(rs), total: String(total), r: '400' },
    out: `${total}\n`,
  };
}

const l2 = {
  id: 'py-u2-l2',
  title: 'Looping over a list',
  sources: [
    { title: TP, where: 'ch. 10, §10.3 “Traversing a list”', url: tp('011') },
    { title: TP, where: 'ch. 10, §10.7 “Map, filter and reduce”', url: tp('011') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <code>for</code> loop runs its body once for each element: in <code>for r in rs:</code>, the name <code>r</code> takes each element of <code>rs</code> in turn. To add a list up, start a variable at 0 and add each element to it as the loop goes. A variable used like this is an <b>accumulator</b>. Python also has a built-in that does the whole job: <code>sum(rs)</code>.',
    },
    {
      type: 'sim',
      text: 'Step through the loop and watch <code>r</code> and <code>total</code> in the Variables table. Three resistors in series add up: what is the total?',
      sim: traceSim({ lang: 'python', src: totalSrc, frames: totalFrames }),
      goal: { check: (s) => s.done, done: 'Lines 3 and 4 ran three times, once per element, and <code>total</code> collected 100 + 220 + 330 = 650.' },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: py('for n in [2, 5, 7]:\n    print(n * 2)'),
      options: ['4\n10\n14', '14', '4 10 14', '2\n5\n7'],
      answer: 0,
      hint: 'The print is inside the loop, so it runs once per element.',
      why: 'The body runs for n = 2, 5 and 7, printing each one doubled on its own line.',
    },
    {
      type: 'sim',
      text: 'The middle resistor’s value is <code>x</code>. Slide it until the series total printed is <b>1000</b>.',
      sim: {
        kind: 'program',
        controls: [{ id: 'x', label: 'x, the middle resistor (Ω)', min: 0, max: 1000, step: 50, value: 250 }],
        compute: (c) => seriesProgram(c),
      },
      goal: { check: (s) => s.out === '1000\n', done: '100 + 500 + 400 = 1000. The loop adds whatever the list holds; change an element and the total follows.' },
    },
    {
      type: 'code',
      text: 'Use a <code>for</code> loop to add up the list <code>t</code> into <code>total</code>, so the program prints <b>12</b>.',
      starter: 't = [3, 4, 5]\ntotal = 0\n# add up t with a for loop\n\nprint(total)',
      expect: '12',
      solution: 't = [3, 4, 5]\ntotal = 0\nfor x in t:\n    total = total + x\nprint(total)',
      hint: 'for x in t: then, indented underneath, total = total + x.',
      fallback: {
        type: 'text',
        text: 'Fill in the blank so the loop adds up the list and the program prints <b>12</b>.',
        listing: py('t = [3, 4, 5]\ntotal = 0\nfor x in t:\n    total = total + ___\nprint(total)'),
        accept: ['x'],
        caseSensitive: true,
        expect: '12',
        hint: 'Each time round, add the current element to the total.',
        why: 'The loop variable <code>x</code> holds the current element, so <code>total = total + x</code> adds each one in turn.',
      },
    },
    {
      type: 'explain',
      text: 'A for loop is fine for reading a list, but assigning to the loop variable doesn’t change the list: it only gives that name a new value. To change the elements themselves, loop over their <b>indexes</b> with <code>range(len(t))</code>: for a 3-element list that gives 0, 1, 2. Then <code>t[i] = …</code> writes back into the list.',
      listing: py('t = [10, 20, 30]\nfor i in range(len(t)):\n    t[i] = t[i] + 1\nprint(t)'),
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: py('t = [1, 2, 3]\nfor i in range(len(t)):\n    t[i] = t[i] * 3\nprint(t)'),
      options: ['[3, 6, 9]', '[1, 2, 3]', '3 6 9', '[1, 2, 3, 3, 6, 9]'],
      answer: 0,
      hint: 'Each pass replaces t[i] with three times its old value.',
      why: 'i runs 0, 1, 2, and each element is replaced by three times itself, so the list becomes [3, 6, 9]. The print is after the loop, so it runs once.',
    },
  ],
};

// ---------- Lesson 3: building lists ----------

function squaresProgram(c) {
  const sq = Array.from({ length: c.n }, (_, i) => i * i);
  return {
    lang: 'python',
    src: `n = ${c.n}\nsq = []\nfor i in range(n):\n    sq.append(i * i)\nprint(sq)`,
    vars: { n: String(c.n), sq: pyList(sq), i: String(c.n - 1) },
    out: `${pyList(sq)}\n`,
  };
}

const breakSrc = 'readings = [4, 9, 12, 7]\nfor x in readings:\n    if x > 10:\n        break\nprint(x)';
const READ = '[4, 9, 12, 7]';
const breakFrames = [
  fr(1, {}),
  fr(2, { readings: READ }),
  fr(3, { readings: READ, x: '4' }),
  fr(2, { readings: READ, x: '4' }),
  fr(3, { readings: READ, x: '9' }),
  fr(2, { readings: READ, x: '9' }),
  fr(3, { readings: READ, x: '12' }),
  fr(4, { readings: READ, x: '12' }),
  fr(5, { readings: READ, x: '12' }),
  fr(null, { readings: READ, x: '12' }, '12\n'),
];

const l3 = {
  id: 'py-u2-l3',
  title: 'Building lists: append, while and break',
  sources: [
    { title: TP, where: 'ch. 10, §10.6 “List methods”', url: tp('011') },
    { title: TP, where: 'ch. 7, §7.3 “The while statement” and §7.4 “break”', url: tp('008') },
  ],
  steps: [
    {
      type: 'explain',
      text: '<code>t.append(x)</code> adds <code>x</code> to the end of the list <code>t</code>, so a loop can build a list from nothing. A <code>while</code> loop repeats its body for as long as its condition is true; something in the body has to change, or it never stops. And <code>break</code> leaves a loop at once, even part way through.',
      listing: py('t = []\nt.append(5)\nt.append(7)\nprint(t)'),
    },
    {
      type: 'sim',
      text: 'This loop builds a list of squares. Move the slider to change <code>n</code>. Make it print <b>[0, 1, 4, 9, 16]</b>.',
      sim: {
        kind: 'program',
        controls: [{ id: 'n', label: 'n', min: 1, max: 6, step: 1, value: 2 }],
        compute: (c) => squaresProgram(c),
      },
      goal: { check: (s) => s.out === '[0, 1, 4, 9, 16]\n', done: '<code>range(5)</code> gives 0 to 4: five numbers, so five squares. It stops <i>before</i> n.' },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: py('t = []\nk = 3\nwhile k > 0:\n    t.append(k)\n    k = k - 1\nprint(t)'),
      options: ['[3, 2, 1]', '[3, 2, 1, 0]', '[2, 1, 0]', '[1, 2, 3]'],
      answer: 0,
      hint: 'Check the condition before each pass: is it still true when k reaches 0?',
      why: 'The body runs for k = 3, 2 and 1. When k becomes 0, <code>k > 0</code> is false and the loop ends, so 0 is never appended.',
    },
    {
      type: 'sim',
      text: 'This loop looks for the first reading above 10. Step through it and see where <code>break</code> sends Python.',
      sim: traceSim({ lang: 'python', src: breakSrc, frames: breakFrames }),
      goal: { check: (s) => s.done, done: 'At x = 12, <code>break</code> jumped straight past the loop to line 5, so 7 was never looked at, and x is still 12.' },
    },
    {
      type: 'code',
      text: 'Start with an empty list and use a loop with <code>append</code> to build <b>[2, 4, 6]</b>, then print it.',
      starter: 't = []\n# append 2, 4 and 6 with a loop\n\nprint(t)',
      expect: '[2, 4, 6]',
      solution: 't = []\nfor i in range(1, 4):\n    t.append(i * 2)\nprint(t)',
      hint: 'for i in range(1, 4): gives 1, 2, 3. Append i * 2 each time.',
      fallback: {
        type: 'text',
        text: 'Fill in the blank so the loop builds and prints <b>[2, 4, 6]</b>.',
        listing: py('t = []\nfor i in range(1, 4):\n    t.___(i * 2)\nprint(t)'),
        accept: ['append'],
        caseSensitive: true,
        expect: '[2, 4, 6]',
        hint: 'Which list method adds an element to the end?',
        why: '<code>t.append(i * 2)</code> adds 2, then 4, then 6 to the end of the list.',
      },
    },
    {
      type: 'choice',
      text: 'A program sets <code>k = 5</code>, then runs <code>while k &gt; 0:</code> with just <code>print(k)</code> in the body. What happens?',
      options: [
        'It prints 5 over and over and never stops',
        'It prints 5, 4, 3, 2, 1',
        'It prints nothing',
        'It prints 5 once',
      ],
      answer: 0,
      hint: 'Does anything in the body change k?',
      why: 'Nothing changes <code>k</code>, so <code>k > 0</code> stays true forever: an <b>infinite loop</b>. The body needs something like <code>k = k - 1</code>.',
    },
    {
      type: 'code',
      text: 'Use a <code>while</code> loop to keep doubling <code>p</code> until it is more than 1000, then print it. The output should be <b>1024</b>.',
      starter: 'p = 1\n# double p until it is more than 1000\n\nprint(p)',
      expect: '1024',
      solution: 'p = 1\nwhile p <= 1000:\n    p = p * 2\nprint(p)',
      hint: 'while p <= 1000: then, indented, p = p * 2.',
      fallback: {
        type: 'text',
        text: 'Fill in the blank so the loop stops at the first power of 2 above 1000, and the program prints <b>1024</b>.',
        listing: py('p = 1\nwhile p ___ 1000:\n    p = p * 2\nprint(p)'),
        accept: ['<=', '<'],
        caseSensitive: true,
        expect: '1024',
        hint: 'The loop should keep going while p is not yet more than 1000.',
        why: 'With <code>p &lt;= 1000</code> the loop doubles 1, 2, 4, … 512 and stops at 1024, the first value over 1000. (<code>p &lt; 1000</code> works too, since 1000 is not a power of 2.)',
      },
    },
  ],
};

export default { id: 'py-u2', title: 'Lists & loops', lessons: [l1, l2, l3] };
