// C++ Unit 1: first programs. C++ isn't run in the browser: lessons step through traces
// and programs whose values sliders change, and ask what programs print. Every program
// shown is compiled with g++ (-Wall -Wextra, no warnings allowed) and run by the content
// tests, and every answer about its output is checked against what it really prints.
import { pick } from '../../js/random.js';
import { traceSim } from '../../js/program.js';

const TC = 'Downey, Think C++ (version 1.1.2)';
const URL = 'https://greenteapress.com/thinkcpp/thinkCScpp.pdf';
const cpp = (src) => ({ lang: 'cpp', src });
const EXACT = { relTol: 0, absTol: 1e-9 }; // a printed number is exact
// A whole program: the two standard lines, then main with the given body (indented 2).
const program = (body, before = '') =>
  `#include <iostream>\nusing namespace std;\n${before}\nint main() {\n${body.replace(/^/gm, '  ')}\n  return 0;\n}\n`;

// How cout prints a double by default: 6 significant digits, trailing zeros dropped
// (3.5, 7, 0.333333). Good for the values used here (no exponents, no exact ties).
const cppDouble = (x) => String(Number(x.toPrecision(6)));

// ---------- Lesson 1: Anatomy of a program ----------

const hello = program('cout << "Hello, world." << endl;', '\n// the program starts in main');

const voltsSrc = program('cout << "Volts: ";\ncout << 9 << endl;\ncout << "Done" << endl;');
// Lines: 5 = "Volts: ", 6 = 9 and endl, 7 = "Done", 8 = return 0.
const voltsFrames = [
  { line: 5, out: '' },
  { line: 6, out: 'Volts: ' },
  { line: 7, out: 'Volts: 9\n' },
  { line: 8, out: 'Volts: 9\nDone\n' },
  { line: null, out: 'Volts: 9\nDone\n' },
];

const l1 = {
  id: 'cpp-u1-l1',
  title: 'Anatomy of a program',
  sources: [
    { title: TC, where: 'ch. 1, §1.1 “What is a programming language?” and §1.5 “The first program”', url: URL },
    { title: TC, where: 'ch. 2, §2.1 “More output”', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A C++ program is compiled (translated into machine code) before it runs. When it runs, it starts at the first statement inside <code>main</code> and works down in order. <code>cout &lt;&lt;</code> sends a value to the screen, and <code>endl</code> ends the line. Every statement ends with a semicolon, braces <code>{ }</code> group the statements that belong to <code>main</code>, and a line starting with <code>//</code> is a comment, which the compiler ignores. For now, take the first two lines as given: they make <code>cout</code> available.',
      listing: cpp(hello),
    },
    {
      type: 'text',
      text: 'The first line names the library that provides <code>cout</code>. Fill in its name.',
      listing: cpp(hello.replace('#include <iostream>', '#include <___>')),
      accept: ['iostream'],
      caseSensitive: true,
      expect: 'Hello, world.',
      hint: 'Input/output stream, written as one word.',
      why: '<code>#include &lt;iostream&gt;</code> brings in the input/output stream library, which defines <code>cout</code> and <code>endl</code>.',
    },
    {
      type: 'choice',
      text: 'When this kind of program runs, where does it start?',
      options: ['At the first line of the file', 'At the first statement inside main', 'At the comment', 'At return 0'],
      answer: 1,
      hint: 'One function name is special.',
      why: '<code>main</code> marks where execution begins: its first statement runs first, then the rest in order.',
    },
    {
      type: 'sim',
      text: 'Step through the program. The highlighted line is the one about to run. Watch the output: where does the 9 appear?',
      sim: traceSim({ lang: 'cpp', src: voltsSrc, frames: voltsFrames }),
      goal: { check: (s) => s.done, done: 'There’s no <code>endl</code> after <code>"Volts: "</code>, so the 9 lands on the same line. Only <code>endl</code> moves the output to a new line.' },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: cpp(program('cout << "A" << endl;\ncout << "B";\ncout << "C" << endl;')),
      options: ['A\nBC', 'A\nB\nC', 'ABC', 'A B C'],
      answer: 0,
      hint: 'A new line starts only after endl.',
      why: 'After A comes <code>endl</code>, so B starts a new line. There’s no <code>endl</code> after B, so C follows straight on.',
    },
    {
      type: 'text',
      text: 'Fill in the operator that sends a value to <code>cout</code>.',
      listing: cpp(program('cout ___ "Hi" << endl;')),
      accept: ['<<'],
      expect: 'Hi',
      hint: 'It points towards cout: two less-than signs.',
      why: '<code>&lt;&lt;</code> sends what’s on its right to the output stream on its left.',
    },
    {
      type: 'choice',
      text: 'This program won’t compile. What’s wrong with it?',
      listing: { ...cpp(program('cout << "Hi" << endl')), compiles: false },
      options: ['A semicolon is missing after endl', 'main must be written Main', 'endl needs quotation marks', 'return 0 must come first'],
      answer: 0,
      hint: 'Look at how each statement ends.',
      why: 'Every statement ends with a semicolon. Without one after <code>endl</code>, the compiler reports an error and nothing runs.',
    },
  ],
};

// ---------- Lesson 2: Types: int vs double ----------

// a / b as cout prints it twice: integer division, then with a converted to double.
function divProgram(c) {
  return {
    lang: 'cpp',
    src: program(`int a = ${c.a};\nint b = ${c.b};\ncout << a / b << endl;\ncout << double(a) / b << endl;`),
    line: null,
    vars: { a: String(c.a), b: String(c.b) },
    out: `${Math.trunc(c.a / c.b)}\n${cppDouble(c.a / c.b)}\n`,
  };
}
const divControls = (a, b) => [
  { id: 'a', label: 'a', min: 1, max: 20, step: 1, value: a },
  { id: 'b', label: 'b', min: 1, max: 10, step: 1, value: b },
];

const l2 = {
  id: 'cpp-u1-l2',
  title: 'Types: int vs double',
  sources: [
    { title: TC, where: 'ch. 2, §2.2 “Values”, §2.3 “Variables” and §2.7 “Operators”', url: URL },
    { title: TC, where: 'ch. 3, §3.1 “Floating-point” and §3.2 “Converting from double to int”', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'In C++ every variable has a <b>type</b>, given when it’s made. An <code>int</code> holds whole numbers. A <code>double</code> holds numbers with a fractional part, like 3.3. The type decides what arithmetic does, as you’ll see next.',
      listing: cpp(program('int count = 7;\ndouble volts = 3.3;\ncout << count << " " << volts << endl;')),
    },
    {
      type: 'sim',
      text: 'When both sides of <code>/</code> are ints, C++ does <b>integer division</b> and drops the fractional part. Converting one side with <code>double(a)</code> keeps it. Move the sliders, then make the first line print <b>0</b>.',
      sim: { kind: 'program', controls: divControls(7, 2), compute: (c) => divProgram(c) },
      goal: { check: (s) => s.out.startsWith('0\n'), done: 'When a is smaller than b, the true answer is less than 1, and integer division drops all of it, leaving 0.' },
    },
    {
      type: 'numeric',
      asks: 'output',
      text: 'What does this program print?',
      listing: cpp(program('int a = 29;\nint b = 4;\ncout << a / b << endl;')),
      answer: 7,
      unit: '',
      tol: EXACT,
      hint: 'Both are ints: divide, then drop the fraction.',
      solution: ['29 / 4 = 7.25', 'integer division drops the .25: 7'],
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'Converting a double to an int keeps only the whole-number part. What does this print?',
      listing: cpp(program('double v = 7.9;\nint n = int(v);\ncout << n << endl;')),
      options: ['7.9', '8', '7', '0'],
      answer: 2,
      hint: 'It doesn’t round to the nearest whole number.',
      why: '<code>int(v)</code> throws the .9 away, giving 7. It does not round up to 8.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [1.5, 2.5, 3.5]) }),
      text: (v) => `Set a and b so the first line prints <b>${Math.trunc(v.t)}</b> and the second prints <b>${v.t}</b>. Then press Check.`,
      sim: { kind: 'program', controls: divControls(10, 10), compute: (c) => divProgram(c) },
      goal: { check: (s, c, v) => s.out === `${Math.trunc(v.t)}\n${v.t}\n` },
      hint: (v) => `You need a / b = ${v.t} exactly. Try b = 2.`,
      solution: (v) => [`a / b must equal ${v.t}, for example a = ${v.t * 2}, b = 2`, `integer division then gives ${Math.trunc(v.t)}`],
    },
    {
      type: 'text',
      text: 'Fill in a type that can hold 3.3, so this prints <b>3.3</b>.',
      listing: cpp(program('___ v = 3.3;\ncout << v << endl;')),
      accept: ['double', 'float'],
      caseSensitive: true,
      expect: '3.3',
      hint: 'An int would lose the .3.',
      why: 'A <code>double</code> keeps the fractional part. (An <code>int</code> would hold 3.)',
    },
    {
      type: 'choice',
      asks: 'output',
      text: '<code>ratio</code> is a double, so it can hold 0.4. What does this print?',
      listing: cpp(program('double ratio = 2 / 5;\ncout << ratio << endl;')),
      options: ['0.4', '0', '0.5', '2.5'],
      answer: 1,
      hint: 'Look at the types of 2 and 5, not of ratio.',
      why: '2 and 5 are both ints, so <code>2 / 5</code> is integer division and gives 0, before anything is stored. Then 0 goes into <code>ratio</code>. Writing <code>2.0 / 5</code> would give 0.4.',
    },
  ],
};

// ---------- Lesson 3: Loops and functions ----------

const sumSrc = program('int total = 0;\nfor (int i = 1; i <= 3; i++) {\n  total = total + i;\n}\ncout << total << endl;');
// Lines: 5 = total = 0, 6 = the for line (start, then i++ and the test), 7 = the body,
// 9 = cout, 10 = return 0. i only exists inside the loop.
const sumFrames = [
  { line: 5, vars: {}, out: '' },
  { line: 6, vars: { total: '0' }, out: '' },
  { line: 7, vars: { total: '0', i: '1' }, out: '' },
  { line: 6, vars: { total: '1', i: '1' }, out: '' },
  { line: 7, vars: { total: '1', i: '2' }, out: '' },
  { line: 6, vars: { total: '3', i: '2' }, out: '' },
  { line: 7, vars: { total: '3', i: '3' }, out: '' },
  { line: 6, vars: { total: '6', i: '3' }, out: '' },
  { line: 9, vars: { total: '6' }, out: '' },
  { line: 10, vars: { total: '6' }, out: '6\n' },
  { line: null, vars: { total: '6' }, out: '6\n' },
];

const powerSrc = program('cout << power(5, 0.25) << endl;', '\ndouble power(double v, double i) {\n  return v * i;\n}\n');

function sumProgram(c) {
  return {
    lang: 'cpp',
    src: program(`cout << sum(${c.n}) << endl;`, '\nint sum(int n) {\n  int total = 0;\n  for (int i = 1; i <= n; i++) {\n    total = total + i;\n  }\n  return total;\n}\n'),
    line: null,
    out: `${(c.n * (c.n + 1)) / 2}\n`,
  };
}

const l3 = {
  id: 'cpp-u1-l3',
  title: 'Loops and functions',
  sources: [
    { title: TC, where: 'ch. 6, §6.3 “The while statement”', url: URL },
    { title: TC, where: 'ch. 10, §10.3 “for loops”, and ch. 7, §7.10 “Increment and decrement operators”', url: URL },
    { title: TC, where: 'ch. 5, §5.1 “Return values”', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <code>while</code> loop checks its condition; if it’s true, it runs the body in braces and goes back to check again. When the condition is false, the program carries on after the loop. The body must change something, or the loop never ends.',
      listing: cpp(program('int n = 3;\nwhile (n > 0) {\n  cout << n << endl;\n  n = n - 1;\n}\ncout << "Go!" << endl;')),
    },
    {
      type: 'sim',
      text: 'A <code>for</code> loop puts the start, the test and the step on one line: <code>for (int i = 1; i &lt;= 3; i++)</code> starts i at 1, runs the body while i ≤ 3, and adds 1 to i (<code>i++</code>) after each pass. Step through it and watch <code>total</code>.',
      sim: traceSim({ lang: 'cpp', src: sumSrc, frames: sumFrames }),
      goal: { check: (s) => s.done, done: 'total went 0 → 1 → 3 → 6. When i reached 4, the test i ≤ 3 failed and the loop ended.' },
    },
    {
      type: 'numeric',
      asks: 'output',
      text: 'What does this program print?',
      listing: cpp(program('int x = 1;\nwhile (x < 50) {\n  x = x * 3;\n}\ncout << x << endl;')),
      answer: 81,
      unit: '',
      tol: EXACT,
      hint: 'Keep tripling x while it is below 50.',
      solution: ['x: 1 → 3 → 9 → 27 → 81', '81 is not below 50, so the loop stops and prints 81'],
    },
    {
      type: 'explain',
      text: 'A <b>function</b> gives a calculation a name. The type before its name (<code>double</code> here) is the type of value it hands back, and <code>return</code> hands that value back to where the function was called. <code>power(5, 0.25)</code> runs the body with <code>v</code> = 5 and <code>i</code> = 0.25, so it prints 1.25.',
      listing: cpp(powerSrc),
    },
    {
      type: 'text',
      text: 'Fill in the keyword that hands the result back to the caller.',
      listing: cpp(powerSrc.replace('  return v * i;', '  ___ v * i;')),
      accept: ['return'],
      caseSensitive: true,
      expect: '1.25',
      hint: 'It is the same word that ends main.',
      why: '<code>return v * i;</code> ends the function and gives back v × i.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [15, 28, 45]) }),
      text: (v) => `<code>sum(n)</code> adds up 1 + 2 + … + n with a loop. Pick n so the program prints <b>${v.t}</b>. Then press Check.`,
      sim: {
        kind: 'program',
        controls: [{ id: 'n', label: 'n', min: 1, max: 10, step: 1, value: 1 }],
        compute: (c) => sumProgram(c),
      },
      goal: { check: (s, c, v) => s.out === `${v.t}\n` },
      hint: 'Add 1 + 2 + 3 + … until you reach the target.',
      solution: (v) => [`1 + 2 + … + n = ${v.t}`, `n = ${{ 15: 5, 28: 7, 45: 9 }[v.t]}`],
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: cpp(program('for (int i = 0; i < 3; i++) {\n  cout << i * 2 << " ";\n}\ncout << endl;')),
      options: ['0 2 4', '2 4 6', '0 2 4 6', '0 1 2'],
      answer: 0,
      hint: 'i takes 0, 1 and 2; the loop stops when i reaches 3.',
      why: 'The body runs for i = 0, 1, 2 and prints double each: 0 2 4.',
    },
  ],
};

export default { id: 'cpp-u1', title: 'C++ basics', lessons: [l1, l2, l3] };
