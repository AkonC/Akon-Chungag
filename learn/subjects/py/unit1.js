// Python Unit 1: first programs. Code steps run real Python where it can load (Pyodide);
// where it can't (offline, or the claude.ai preview), each becomes its fallback question.
// Every program shown here is run with CPython by the content tests, and each trace is
// checked line by line against sys.settrace.
import { pick } from '../../js/random.js';
import { traceSim } from '../../js/program.js';

const TP = 'Downey, Think Python (2nd edition)';
const tp = (n) => `https://greenteapress.com/thinkpython2/html/thinkpython2${n}.html`;
const py = (src) => ({ lang: 'python', src });
const EXACT = { relTol: 0, absTol: 1e-9 }; // a printed number is exact

// How Python prints a float of everyday size: 20.0, not 20.
const pyFloat = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
// Python's round(x, 1) for x ≥ 0, as printed. Only exact quarters (1.25, 3.75) can tie, and
// Python sends a tie to the even tenth (1.25 → 1.2); everything else is the nearest tenth.
function round1(x) {
  if (Number.isInteger(x * 4) && !Number.isInteger(x * 2)) {
    const k = Math.floor(x * 10);
    return ((k % 2 === 0 ? k : k + 1) / 10).toFixed(1);
  }
  return x.toFixed(1);
}

// ---------- Lesson 1: print and variables ----------

const reassignSrc = 'volts = 9\nbackup = volts\nvolts = 12\nprint(volts, backup)';
// Recorded from CPython (the content test re-derives it with sys.settrace).
const reassignFrames = [
  { line: 1, vars: {}, out: '' },
  { line: 2, vars: { volts: '9' }, out: '' },
  { line: 3, vars: { volts: '9', backup: '9' }, out: '' },
  { line: 4, vars: { volts: '12', backup: '9' }, out: '' },
  { line: null, vars: { volts: '12', backup: '9' }, out: '12 9\n' },
];

const l1 = {
  id: 'py-u1-l1',
  title: 'print and variables',
  sources: [
    { title: TP, where: 'ch. 1, §1.1 “What is a program?” and §1.3 “The first program”', url: tp('002') },
    { title: TP, where: 'ch. 2, §2.1 “Assignment statements” and §2.2 “Variable names”', url: tp('003') },
    { title: TP, where: 'ch. 7, §7.1 “Reassignment”', url: tp('008') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A program is a list of instructions that Python carries out from top to bottom. <code>print</code> shows a value on the screen. Text goes between quotation marks: they mark where the text starts and ends, and they are not printed themselves.',
      listing: py("print('Hello, World!')"),
    },
    {
      type: 'code',
      text: 'Your turn. Change the program so it prints exactly <b>Circuit Path</b>, then press Check.',
      starter: 'print()',
      expect: 'Circuit Path',
      solution: "print('Circuit Path')",
      hint: "Put the text, in quotes, inside the brackets: print('…').",
      fallback: {
        type: 'text',
        text: 'Fill in the blank so the program prints exactly <b>Circuit Path</b>.',
        listing: py('print(___)'),
        accept: ["'Circuit Path'", '"Circuit Path"'],
        caseSensitive: true,
        expect: 'Circuit Path',
        hint: 'Text needs quotation marks around it.',
        why: 'Single or double quotes both work, as long as they match.',
      },
    },
    {
      type: 'explain',
      text: 'A <b>variable</b> is a name that refers to a value. <code>volts = 9</code> is an <b>assignment</b>: Python works out the right-hand side, then makes the name on the left refer to it. The <code>=</code> means “assign”, not “equals”: you can assign the same name again later, and it then refers to the new value.',
    },
    {
      type: 'sim',
      text: 'Step through this program one line at a time. The highlighted line is the one about to run. Watch the <b>Variables</b> table: does <code>backup</code> change when <code>volts</code> does?',
      sim: traceSim({ lang: 'python', src: reassignSrc, frames: reassignFrames }),
      goal: { check: (s) => s.done, done: '<code>backup</code> still holds 9. Line 2 copied the value 9 into it; giving <code>volts</code> a new value later doesn’t reach back and change <code>backup</code>.' },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: py('x = 4\ny = x * 2\nx = 10\nprint(x, y)'),
      options: ['10 8', '10 20', '4 8', '8 10'],
      answer: 0,
      hint: 'Work out y on line 2, using the value x has at that moment.',
      why: 'On line 2, x is 4, so y gets 8. Changing x to 10 afterwards leaves y at 8. <code>print</code> shows the values separated by a space.',
    },
    {
      type: 'code',
      text: 'Make a variable <code>r</code> that holds 220 and a variable <code>v</code> that holds 5. Then print both on one line, <code>r</code> first, so the output is <b>220 5</b>.',
      starter: '# make r and v here\n\nprint()',
      expect: '220 5',
      solution: 'r = 220\nv = 5\nprint(r, v)',
      hint: 'Two assignments, then print(r, v): a comma between values prints them with a space between.',
      fallback: {
        type: 'text',
        text: 'Fill in the blank so the program prints <b>220 5</b>.',
        listing: py('r = 220\nv = 5\nprint(___)'),
        accept: ['r, v', '220, 5'],
        caseSensitive: true,
        expect: '220 5',
        hint: 'print shows each value you give it, separated by commas.',
        why: '<code>print(r, v)</code> prints the value of r, a space, then the value of v.',
      },
    },
    {
      type: 'choice',
      text: 'Which of these can be used as a variable name in Python?',
      options: ['2nd_resistor', 'resistor 2', 'resistor_2', 'class'],
      answer: 2,
      hint: 'Names can hold letters, digits and underscores, but can’t start with a digit or be one of Python’s keywords.',
      why: '<code>resistor_2</code> is fine. <code>2nd_resistor</code> starts with a digit, <code>resistor 2</code> has a space in it, and <code>class</code> is a keyword Python keeps for itself.',
    },
  ],
};

// ---------- Lesson 2: Maths in Python: Ohm's law ----------

// v / r in amps, then printed in milliamps rounded to one decimal place.
function ohmProgram(c) {
  const i = c.v / c.r;
  const ma = i * 1000;
  return {
    lang: 'python',
    src: `v = ${c.v}\nr = ${c.r}\ni = v / r\nprint(round(i * 1000, 1), 'mA')`,
    vars: { v: String(c.v), r: String(c.r), i: pyFloat(i) },
    out: `${round1(ma)} mA\n`,
  };
}

const l2 = {
  id: 'py-u1-l2',
  title: 'Maths in Python: Ohm’s law',
  sources: [
    { title: TP, where: 'ch. 1, §1.4 “Arithmetic operators” and §1.5 “Values and types”', url: tp('002') },
    { title: TP, where: 'ch. 2, §2.4 “Script mode”', url: tp('003') },
    { title: TP, where: 'ch. 5, §5.1 “Floor division and modulus”', url: tp('006') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Python does arithmetic with operators: <code>+</code> <code>-</code> <code>*</code> for add, subtract and multiply, <code>/</code> to divide, and <code>**</code> to raise to a power. In a program, a calculation on its own line shows nothing: you need <code>print</code> to see the result.',
      listing: py('print(12 + 3)\nprint(12 * 3)\nprint(2 ** 3)'),
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this print?',
      listing: py('print(12 / 4)'),
      options: ['3', '3.0', '3.00', '0.333'],
      answer: 1,
      hint: 'Think about what type of number / gives back.',
      why: '<code>/</code> always gives a floating-point number (a float), even when the division comes out even, so Python prints <code>3.0</code>.',
    },
    {
      type: 'sim',
      text: 'Ohm’s law in Python: the program divides <code>v</code> by <code>r</code> to get the current in amps, then prints it in milliamps. Move the sliders to change the values in the program. Make it print <b>20.0 mA</b>.',
      sim: {
        kind: 'program',
        controls: [
          { id: 'v', label: 'v, in volts', min: 1, max: 12, step: 1, value: 6 },
          { id: 'r', label: 'r, in ohms', min: 100, max: 1000, step: 50, value: 600 },
        ],
        compute: (c) => ohmProgram(c),
      },
      goal: { check: (s) => s.out === '20.0 mA\n', done: '20 mA: any pair where r is 50 times v does it, like 9 V and 450 Ω.' },
    },
    {
      type: 'code',
      text: 'A 12 V supply drives a 2000 Ω resistor. Finish the program: work out the current <code>i = v / r</code> in amps and print it.',
      starter: 'v = 12\nr = 2000\n# work out i here\n\nprint()',
      expect: '0.006',
      solution: 'v = 12\nr = 2000\ni = v / r\nprint(i)',
      hint: 'Add the line i = v / r, then print(i).',
      fallback: {
        type: 'numeric',
        asks: 'output',
        text: 'What number does this program print?',
        listing: py('v = 12\nr = 2000\ni = v / r\nprint(i)'),
        answer: 0.006,
        unit: '',
        tol: EXACT,
        hint: 'Divide 12 by 2000.',
        solution: ['i = 12 / 2000 = 0.006 (amps)', 'Python prints 0.006'],
      },
    },
    {
      type: 'numeric',
      asks: 'output',
      text: '<code>//</code> is <b>floor division</b>: it divides, then rounds down to a whole number. What does this program print?',
      listing: py('samples = 1000\nper_page = 64\npages = samples // per_page\nprint(pages)'),
      answer: 15,
      unit: '',
      tol: EXACT,
      hint: 'How many whole times does 64 go into 1000?',
      solution: ['1000 / 64 = 15.625', 'floor division rounds down: 15'],
    },
    {
      type: 'code',
      text: 'Power is voltage times current: <code>p = v * i</code>. With <code>v = 5</code> and <code>i = 0.25</code>, print the power in watts.',
      starter: 'v = 5\ni = 0.25\n# p = ...\nprint()',
      expect: '1.25',
      solution: 'v = 5\ni = 0.25\np = v * i\nprint(p)',
      hint: 'Add p = v * i, then print(p).',
      fallback: {
        type: 'text',
        text: 'Fill in the operator so the program prints the power, <b>1.25</b>.',
        listing: py('v = 5\ni = 0.25\np = v ___ i\nprint(p)'),
        accept: ['*'],
        expect: '1.25',
        hint: 'Power is voltage times current.',
        why: '<code>*</code> multiplies: 5 × 0.25 = 1.25.',
      },
    },
    {
      type: 'text',
      text: 'Fill in the operator that raises a number to a power, so this prints <b>8</b>.',
      listing: py('print(2 ___ 3)'),
      accept: ['**'],
      expect: '8',
      hint: 'It is two of the multiplication sign.',
      why: '<code>2 ** 3</code> is 2³ = 8. Careful: <code>^</code> is a different operator in Python (bitwise XOR), so <code>2 ^ 3</code> gives 1.',
    },
  ],
};

// ---------- Lesson 3: if and for ----------

function fanProgram(c) {
  const on = c.temp > 25;
  return {
    lang: 'python',
    src: `temp = ${c.temp}\nif temp > 25:\n    print('fan on')\nelse:\n    print('fan off')`,
    line: on ? 3 : 5,
    vars: { temp: String(c.temp) },
    out: on ? 'fan on\n' : 'fan off\n',
  };
}

const loopSrc = 'total = 0\nfor i in range(4):\n    total = total + i\nprint(total)';
// Recorded from CPython (the content test re-derives it with sys.settrace).
const loopFrames = [
  { line: 1, vars: {}, out: '' },
  { line: 2, vars: { total: '0' }, out: '' },
  { line: 3, vars: { total: '0', i: '0' }, out: '' },
  { line: 2, vars: { total: '0', i: '0' }, out: '' },
  { line: 3, vars: { total: '0', i: '1' }, out: '' },
  { line: 2, vars: { total: '1', i: '1' }, out: '' },
  { line: 3, vars: { total: '1', i: '2' }, out: '' },
  { line: 2, vars: { total: '3', i: '2' }, out: '' },
  { line: 3, vars: { total: '3', i: '3' }, out: '' },
  { line: 2, vars: { total: '6', i: '3' }, out: '' },
  { line: 4, vars: { total: '6', i: '3' }, out: '' },
  { line: null, vars: { total: '6', i: '3' }, out: '6\n' },
];

const l3 = {
  id: 'py-u1-l3',
  title: 'if and for',
  sources: [
    { title: TP, where: 'ch. 5, §5.4 “Conditional execution” and §5.5 “Alternative execution”', url: tp('006') },
    { title: TP, where: 'ch. 4, §4.2 “Simple repetition”', url: tp('005') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An <code>if</code> statement runs its indented lines only when its condition is true. With an <code>else</code>, exactly one of the two branches runs. The line with the condition ends in a colon, and the lines that belong to each branch are indented.',
      listing: py("temp = 30\nif temp > 25:\n    print('fan on')\nelse:\n    print('fan off')"),
    },
    {
      type: 'sim',
      text: 'Move the slider to change <code>temp</code>. The highlighted line is the branch that runs. Make the <code>else</code> branch run.',
      sim: {
        kind: 'program',
        controls: [{ id: 'temp', label: 'temp', min: 0, max: 50, step: 2, value: 30 }],
        compute: (c) => fanProgram(c),
      },
      goal: { check: (s) => s.out === 'fan off\n', done: 'At 25 or below, <code>temp > 25</code> is false, so the <code>else</code> branch runs instead.' },
    },
    {
      type: 'code',
      text: 'This program should print <b>too high</b> when <code>v</code> is more than 5, and <b>ok</b> otherwise. With <code>v = 7</code> it wrongly prints <b>ok</b>. Fix the condition.',
      starter: "v = 7\nif v < 5:\n    print('too high')\nelse:\n    print('ok')",
      expect: 'too high',
      solution: "v = 7\nif v > 5:\n    print('too high')\nelse:\n    print('ok')",
      hint: 'The condition should be true when v is bigger than 5.',
      fallback: {
        type: 'text',
        text: 'Fill in the comparison so this prints <b>too high</b> when <code>v</code> is more than 5.',
        listing: py("v = 7\nif v ___ 5:\n    print('too high')\nelse:\n    print('ok')"),
        accept: ['>', '>='],
        expect: 'too high',
        hint: 'Which sign means “greater than”?',
        why: '<code>v > 5</code> is true for 7, so the first branch runs.',
      },
    },
    {
      type: 'explain',
      text: 'A <code>for</code> loop repeats its indented lines. <code>for i in range(3):</code> runs the body three times, and each time round <code>i</code> takes the next number, counting from 0: first 0, then 1, then 2.',
      listing: py("for i in range(3):\n    print('step', i)"),
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [1, 3, 6]) }),
      text: (v) => `This loop adds up 0, 1, 2 and 3. Run it one line at a time and stop when <code>total</code> holds <b>${v.t}</b>. Then press Check.`,
      sim: traceSim({ lang: 'python', src: loopSrc, frames: loopFrames }),
      goal: { check: (s, c, v) => s.vars.total === String(v.t) },
      hint: 'Line 3 adds the current i to total. Watch the Variables table after each step.',
      solution: (v) => ['total goes 0 → 0 → 1 → 3 → 6 as i goes 0, 1, 2, 3', `stop at the first step where total shows ${v.t}`],
    },
    {
      type: 'code',
      text: 'Change the program so it prints 0, 1, 2, 3 and 4, one number per line.',
      starter: 'for i in range(1):\n    print(i)',
      expect: '0\n1\n2\n3\n4',
      solution: 'for i in range(5):\n    print(i)',
      hint: 'range(n) counts from 0 up to n − 1.',
      fallback: {
        type: 'text',
        text: 'Fill in the blank so the program prints 0, 1, 2, 3 and 4, one per line.',
        listing: py('for i in range(___):\n    print(i)'),
        accept: ['5', '0, 5'],
        expect: '0\n1\n2\n3\n4',
        hint: 'range(n) counts from 0 up to n − 1.',
        why: '<code>range(5)</code> gives 0, 1, 2, 3, 4: five numbers, stopping before 5.',
      },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: py('for i in range(3):\n    print(i * 10)'),
      options: ['0\n10\n20', '10\n20\n30', '0\n10\n20\n30', '30'],
      answer: 0,
      hint: 'i takes 0, 1 and 2.',
      why: 'The body runs for i = 0, 1, 2, printing 0, 10 and 20 on separate lines.',
    },
  ],
};

export default { id: 'py-u1', title: 'Python basics', lessons: [l1, l2, l3] };
