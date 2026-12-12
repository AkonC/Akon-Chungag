// C++ Unit 2: if and else; else if and logical operators; while loops and tables.
// As in Unit 1, every program shown is compiled with g++ (-Wall -Wextra, no warnings) and run
// by the content tests, and every answer about its output is checked against what it prints.
// A program view that highlights a line highlights the cout that runs (tests/branches.test.js).
import { pick } from '../../js/random.js';
import { traceSim } from '../../js/program.js';

const TC = 'Downey, Think C++ (version 1.1.2)';
const URL = 'https://greenteapress.com/thinkcpp/thinkCScpp.pdf';
const cpp = (src) => ({ lang: 'cpp', src });
const EXACT = { relTol: 0, absTol: 1e-9 }; // a printed number is exact
// A whole program: the two standard lines, then main with the given body (indented 2).
// The body's first line is line 5 of the program.
const program = (body, before = '') =>
  `#include <iostream>\nusing namespace std;\n${before}\nint main() {\n${body.replace(/^/gm, '  ')}\n  return 0;\n}\n`;
// The line of the program that holds `text` (1-based).
const lineOf = (src, text) => src.split('\n').findIndex((l) => l.includes(text)) + 1;

// ---------- Lesson 1: if and else ----------

// An LED that is on every 4th tick.
function blinkProgram(c) {
  const on = c.tick % 4 === 0;
  const src = program(`int tick = ${c.tick};\nif (tick % 4 == 0) {\n  cout << "LED on" << endl;\n} else {\n  cout << "LED off" << endl;\n}`);
  return { lang: 'cpp', src, line: lineOf(src, on ? '"LED on"' : '"LED off"'), out: on ? 'LED on\n' : 'LED off\n' };
}

function multipleProgram(c, k) {
  const yes = c.x % k === 0;
  const src = program(`int x = ${c.x};\nif (x % ${k} == 0) {\n  cout << x << " is a multiple of ${k}" << endl;\n} else {\n  cout << x << " is not a multiple of ${k}" << endl;\n}`);
  return {
    lang: 'cpp', src,
    line: lineOf(src, yes ? `" is a multiple` : `" is not a multiple`),
    out: `${c.x} is ${yes ? '' : 'not '}a multiple of ${k}\n`,
  };
}

// a % b with a non-zero remainder (a numeric answer can't be 0)
const MODS = [17, 23, 40].flatMap((a) => [3, 5, 6].map((b) => ({ a, b }))).filter(({ a, b }) => a % b !== 0);

const l1 = {
  id: 'cpp-u2-l1',
  title: 'if and else',
  sources: [
    { title: TC, where: 'ch. 4, §4.1 “The modulus operator”', url: URL },
    { title: TC, where: 'ch. 4, §4.2 “Conditional execution” and §4.3 “Alternative execution”', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: '<code>%</code> is the <b>modulus</b> operator: <code>a % b</code> is the remainder when a is divided by b, so <code>14 % 4</code> is 2. An <code>if</code> statement runs its braces only when its <b>condition</b> is true. Conditions use comparisons: <code>==</code> (equal), <code>!=</code> (not equal), <code>&lt;</code>, <code>&gt;</code>, <code>&lt;=</code>, <code>&gt;=</code>. Watch out: <code>==</code> compares, while a single <code>=</code> assigns. An <code>else</code> part runs when the condition is false, so exactly one of the two branches runs.',
      listing: cpp(program('int n = 14;\ncout << n % 4 << endl;\nif (n > 10) {\n  cout << "more than 10" << endl;\n} else {\n  cout << "10 or less" << endl;\n}')),
    },
    {
      type: 'sim',
      text: 'A blinking LED: it is on whenever the tick count is a multiple of 4. Move the slider and watch which branch is highlighted. Make the <b>else</b> branch run.',
      sim: {
        kind: 'program',
        controls: [{ id: 'tick', label: 'tick', min: 0, max: 20, step: 1, value: 4 }],
        compute: (c) => blinkProgram(c),
      },
      goal: { check: (s) => s.out === 'LED off\n', done: 'Any tick that 4 doesn’t divide leaves a remainder, so <code>tick % 4 == 0</code> is false and the else branch runs instead.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, MODS),
      text: (v) => `What is <b>${v.a} % ${v.b}</b> in C++?`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.a % v.b,
      hint: (v) => `How many whole times does ${v.b} go into ${v.a}, and what is left over?`,
      solution: (v) => [`${v.a} = ${Math.floor(v.a / v.b)} × ${v.b} + ${v.a % v.b}.`, `So ${v.a} % ${v.b} = <b>${v.a % v.b}</b>.`],
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: cpp(program('int x = 7;\nif (x > 10) {\n  cout << "big" << endl;\n} else {\n  cout << "small" << endl;\n}')),
      options: ['small', 'big', 'big\nsmall', '(nothing)'],
      answer: 0,
      hint: 'Is 7 > 10 true or false? Exactly one branch runs.',
      why: '7 > 10 is false, so the else branch runs and prints “small”. The other branch is skipped.',
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'This <code>if</code> has no <code>else</code>. What does the program print?',
      listing: cpp(program('int x = 3;\nif (x > 10) {\n  cout << "too high" << endl;\n}\ncout << "done" << endl;')),
      options: ['done', 'too high\ndone', 'too high', '(nothing)'],
      answer: 0,
      hint: 'When the condition is false and there’s no else, nothing in the braces runs; the program carries on after them.',
      why: '3 > 10 is false, so the braces are skipped. The last line is outside the if, so it always runs: just “done”.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ k: pick(rng, [3, 4, 5]) }),
      text: (v) => `Set <code>x</code> to a number <b>greater than 10</b> that is a <b>multiple of ${v.k}</b>, so the first branch runs. Then press Check.`,
      sim: {
        kind: 'program',
        controls: [{ id: 'x', label: 'x', min: 0, max: 20, step: 1, value: 4 }],
        compute: (c, v) => multipleProgram(c, v.k),
      },
      goal: { check: (s, c, v) => c.x > 10 && c.x % v.k === 0 },
      hint: (v) => `x % ${v.k} == 0 means ${v.k} divides x exactly. Count up in ${v.k}s past 10.`,
      solution: (v) => [`Multiples of ${v.k} above 10, up to 20: ${[11, 12, 13, 14, 15, 16, 17, 18, 19, 20].filter((n) => n % v.k === 0).join(', ')}.`, 'Any of those makes the first branch run.'],
    },
  ],
};

// ---------- Lesson 2: else if and logical operators ----------

// A voltage read on a pin: LOW at 800 mV or less, HIGH at 2000 mV or more, unclear between.
function levelProgram(c) {
  const out = c.mv <= 800 ? 'LOW' : c.mv < 2000 ? 'unclear' : 'HIGH';
  const src = program(`int mv = ${c.mv};\nif (mv <= 800) {\n  cout << "LOW" << endl;\n} else if (mv < 2000) {\n  cout << "unclear" << endl;\n} else {\n  cout << "HIGH" << endl;\n}`);
  return { lang: 'cpp', src, line: lineOf(src, `"${out}"`), out: `${out}\n` };
}

function alarmProgram(c) {
  const on = c.a > 5 || c.b > 5;
  const src = program(`int a = ${c.a};\nint b = ${c.b};\nif (a > 5 || b > 5) {\n  cout << "alarm" << endl;\n} else {\n  cout << "ok" << endl;\n}`);
  return { lang: 'cpp', src, line: lineOf(src, on ? '"alarm"' : '"ok"'), out: on ? 'alarm\n' : 'ok\n' };
}

const RANGES = [2, 3].flatMap((lo) => [7, 9].map((hi) => ({ lo, hi })));

const l2 = {
  id: 'cpp-u2-l2',
  title: 'else if and logical operators',
  sources: [
    { title: TC, where: 'ch. 4, §4.4 “Chained conditionals” and §4.5 “Nested conditionals”', url: URL },
    { title: TC, where: 'ch. 5, §5.5 “Boolean values”, §5.6 “Boolean variables” and §5.7 “Logical operators”', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An <code>else if</code> chain tests its conditions in order and runs the <b>first</b> branch whose condition is true; the final <code>else</code> catches everything left. An if can also sit inside another (<b>nesting</b>). To combine conditions, use the <b>logical operators</b>: <code>&amp;&amp;</code> (and: both true), <code>||</code> (or: at least one true) and <code>!</code> (not). A condition’s value is a <code>bool</code>, either <code>true</code> or <code>false</code>, and you can store one in a <code>bool</code> variable.',
    },
    {
      type: 'sim',
      text: 'A program decides what a pin voltage means: 800 mV or less is LOW, 2000 mV or more is HIGH. Move the slider and watch which branch runs. Make the <b>middle</b> branch run.',
      sim: {
        kind: 'program',
        controls: [{ id: 'mv', label: 'mv, in millivolts', min: 0, max: 3300, step: 100, value: 500 }],
        compute: (c) => levelProgram(c),
      },
      goal: { check: (s) => s.out === 'unclear\n', done: 'The first test failed (more than 800) and the second passed (under 2000). Only the first true branch runs, so the HIGH test is never even checked.' },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: cpp(program('int a = 5;\nint b = 12;\nif (a > 3 && b < 10) {\n  cout << "yes" << endl;\n} else {\n  cout << "no" << endl;\n}')),
      options: ['no', 'yes', 'yes\nno', '(nothing)'],
      answer: 0,
      hint: '&& needs both sides to be true. Check each one.',
      why: 'a > 3 is true, but b < 10 is false (b is 12). With &&, one false side makes the whole condition false, so the else branch prints “no”.',
    },
    {
      type: 'choice',
      text: 'Which condition means the same as <code>!(x &gt; 5)</code>?',
      options: ['x <= 5', 'x < 5', 'x >= 5', 'x > -5'],
      answer: 0,
      hint: 'Not greater than 5: what is left?',
      why: 'If x is not greater than 5, it is 5 or less: <code>x &lt;= 5</code>. (<code>x &lt; 5</code> would leave out x = 5.)',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RANGES),
      text: (v) => `For how many whole numbers x from 1 to 10 is <code>x &gt; ${v.lo} &amp;&amp; x &lt; ${v.hi}</code> true?`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.hi - v.lo - 1,
      hint: 'Both parts must hold: x is above the first number and below the second, but equal to neither.',
      solution: (v) => [`The numbers are ${Array.from({ length: v.hi - v.lo - 1 }, (_, k) => v.lo + 1 + k).join(', ')}.`, `That is <b>${v.hi - v.lo - 1}</b> numbers.`],
    },
    {
      type: 'sim-task',
      text: 'Two sensor readings, <code>a</code> and <code>b</code>, raise an alarm if either is above 5. Make the program print <b>alarm</b> while keeping <b>a at 5 or less</b>. Then press Check.',
      sim: {
        kind: 'program',
        controls: [
          { id: 'a', label: 'a', min: 0, max: 10, step: 1, value: 2 },
          { id: 'b', label: 'b', min: 0, max: 10, step: 1, value: 3 },
        ],
        compute: (c) => alarmProgram(c),
      },
      goal: { check: (s, c) => c.a <= 5 && s.out === 'alarm\n' },
      hint: 'With ||, one true side is enough. If a can’t be the one, which can?',
      solution: ['a > 5 is false while a ≤ 5, so b > 5 must be true.', 'Set <b>b to 6 or more</b>.'],
    },
  ],
};

// ---------- Lesson 3: while loops and tables ----------

const squaresTable = program('int i = 1;\nwhile (i <= 3) {\n  cout << i << "\\t" << i * i << endl;\n  i = i + 1;\n}');
// Lines: 5 int i = 1; 6 the while test; 7 the cout; 8 i = i + 1; 10 return 0.
// Written by hand and checked by stepping through it in gdb; the content test checks the
// output of every frame against the real run.
const T1 = '1\t1\n', T2 = `${T1}2\t4\n`, T3 = `${T2}3\t9\n`;
const squaresFrames = [
  { line: 5, vars: {}, out: '' },
  { line: 6, vars: { i: '1' }, out: '' },
  { line: 7, vars: { i: '1' }, out: '' },
  { line: 8, vars: { i: '1' }, out: T1 },
  { line: 6, vars: { i: '2' }, out: T1 },
  { line: 7, vars: { i: '2' }, out: T1 },
  { line: 8, vars: { i: '2' }, out: T2 },
  { line: 6, vars: { i: '3' }, out: T2 },
  { line: 7, vars: { i: '3' }, out: T2 },
  { line: 8, vars: { i: '3' }, out: T3 },
  { line: 6, vars: { i: '4' }, out: T3 },
  { line: 10, vars: { i: '4' }, out: T3 },
  { line: null, vars: { i: '4' }, out: T3 },
];

// A row of squares, 1 to n.
function squaresRow(c) {
  const row = Array.from({ length: c.n }, (_, k) => (k + 1) ** 2);
  return {
    lang: 'cpp',
    src: program(`int n = ${c.n};\nint x = 1;\nwhile (x <= n) {\n  cout << x * x << " ";\n  x = x + 1;\n}\ncout << endl;`),
    line: null,
    out: `${row.join(' ')} \n`,
  };
}

const NESTED = [3, 4].flatMap((a) => [2, 5].map((b) => ({ a, b })));
const nestedSrc = (a, b) => program(`int count = 0;\nint i = 1;\nwhile (i <= ${a}) {\n  int j = 1;\n  while (j <= ${b}) {\n    count = count + 1;\n    j = j + 1;\n  }\n  i = i + 1;\n}\ncout << count << endl;`);

const l3 = {
  id: 'cpp-u2-l3',
  title: 'while loops and tables',
  sources: [
    { title: TC, where: 'ch. 6, §6.2 “Iteration” and §6.3 “The while statement”', url: URL },
    { title: TC, where: 'ch. 6, §6.4 “Tables” and §6.5 “Two-dimensional tables”', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <code>while</code> loop checks its condition; if it is true it runs the body, then checks again, and so on until the condition is false. Something in the body must move it towards false, usually by changing a counter. Loops are good for printing <b>tables</b>: <code>"\\t"</code> is a tab character, which lines the columns up. A loop inside another loop makes a <b>two-dimensional</b> table: the inner loop runs all the way through for every pass of the outer one.',
    },
    {
      type: 'sim',
      text: 'Step through the loop. Watch <code>i</code> and the output, and see how many times line 6 tests the condition.',
      sim: traceSim({ lang: 'cpp', src: squaresTable, frames: squaresFrames }),
      goal: { check: (s) => s.done, done: 'Line 6 ran four times: three times true (i = 1, 2, 3), then false at i = 4, which ended the loop. The body ran three times, one table row each.' },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: cpp(program('int i = 0;\nwhile (i < 5) {\n  cout << i << endl;\n  i = i + 2;\n}')),
      options: ['0\n2\n4', '0\n2\n4\n6', '2\n4', '0\n1\n2\n3\n4'],
      answer: 0,
      hint: 'i goes up by 2 each time. Check the condition before each pass.',
      why: 'The body runs for i = 0, 2 and 4. Then i becomes 6, i < 5 is false, and the loop ends before printing it.',
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: cpp(program('int i = 3;\nwhile (i > 5) {\n  cout << i << endl;\n  i = i - 1;\n}\ncout << "done" << endl;')),
      options: ['done', '3\ndone', '3', '(nothing)'],
      answer: 0,
      hint: 'A while loop tests its condition before the first pass, too.',
      why: 'i starts at 3, so i > 5 is false the very first time it is tested. The body never runs, and only the line after the loop prints “done”.',
    },
    {
      type: 'sim',
      text: 'This loop prints the squares from 1 up to n². Move the slider to change <code>n</code>. Make it print <b>1 4 9 16 25 36</b>.',
      sim: {
        kind: 'program',
        controls: [{ id: 'n', label: 'n', min: 1, max: 9, step: 1, value: 4 }],
        compute: (c) => squaresRow(c),
      },
      goal: { check: (s) => s.out.trim() === '1 4 9 16 25 36', done: 'n = 6: the loop runs for x = 1 to 6. The condition <code>x &lt;= n</code> includes n itself.' },
    },
    {
      type: 'choice',
      text: 'A loop starts with <code>int i = 1;</code> and <code>while (i &lt;= 3)</code>, and its body prints <code>i</code> but leaves out <code>i = i + 1;</code>. What happens?',
      options: ['It prints 1 forever', 'It prints 1, 2, 3', 'It prints nothing', 'The compiler refuses it'],
      answer: 0,
      hint: 'Does anything change i?',
      why: 'i stays 1, so <code>i &lt;= 3</code> is always true: an infinite loop. The compiler accepts it; the mistake only shows when it runs.',
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => pick(rng, NESTED),
      text: 'One loop inside another. What does this program print?',
      listing: (v) => cpp(nestedSrc(v.a, v.b)),
      unit: '',
      tol: EXACT,
      answer: (v) => v.a * v.b,
      hint: 'The inner loop runs all its passes for every pass of the outer one.',
      solution: (v) => [`The outer loop runs ${v.a} times, and each pass runs the inner loop ${v.b} times, adding 1 each time.`, `${v.a} × ${v.b} = <b>${v.a * v.b}</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [25, 49, 81]) }),
      text: (v) => `Pick <code>n</code> so the last number the loop prints is <b>${v.t}</b>. Then press Check.`,
      sim: {
        kind: 'program',
        controls: [{ id: 'n', label: 'n', min: 1, max: 9, step: 1, value: 1 }],
        compute: (c) => squaresRow(c),
      },
      goal: { check: (s, c, v) => s.out.trim().split(' ').at(-1) === String(v.t) },
      hint: 'The last number printed is n × n.',
      solution: (v) => [`n × n = ${v.t}.`, `So <b>n = ${Math.sqrt(v.t)}</b>.`],
    },
  ],
};

export default { id: 'cpp-u2', title: 'Control flow', lessons: [l1, l2, l3] };
