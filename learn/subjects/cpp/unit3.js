// C++ Unit 3: functions. Declaring and calling; by value and by reference; scope.
// As before, every program shown is compiled with g++ (-Wall -Wextra, no warnings) and run
// by the content tests. Each trace was recorded with gdb, and the content test steps the
// program under gdb again and compares it frame by frame (tests/cpp_trace.py): main's
// variables are plain names, another function's are "name (in f)".
import { pick } from '../../js/random.js';
import { traceSim } from '../../js/program.js';

const TC = 'Downey, Think C++ (version 1.1.2)';
const URL = 'https://greenteapress.com/thinkcpp/thinkCScpp.pdf';
const DIS = 'Matthews, Newhall & Webb, Dive into Systems';
const dis = (p) => `https://diveintosystems.org/book/${p}`;
const cpp = (src) => ({ lang: 'cpp', src });
const EXACT = { relTol: 0, absTol: 1e-9 }; // a printed number is exact
// A whole program: the two standard lines, then `before` (functions, globals), then main
// with the given body (indented 2).
const program = (body, before = '') =>
  `#include <iostream>\nusing namespace std;\n${before}\nint main() {\n${body.replace(/^/gm, '  ')}\n  return 0;\n}\n`;
const fr = (line, vars, out = '') => ({ line, vars, out });

// ---------- Lesson 1: declaring and calling ----------

const SQUARE = '\nint square(int x) {\n  return x * x;\n}\n';
const callSrc = program('int a = square(3);\ncout << a << endl;', '\nint square(int x) {\n  int y = x * x;\n  return y;\n}\n');
// Lines: 4 the header, 5 y = x * x, 6 return y, 10 the call in main, 11 cout, 12 return 0.
const callFrames = [
  fr(10, {}),
  fr(5, { 'x (in square)': '3' }),
  fr(6, { 'x (in square)': '3', 'y (in square)': '9' }),
  fr(11, { a: '9' }),
  fr(12, { a: '9' }, '9\n'),
  fr(null, { a: '9' }, '9\n'),
];

function squareProgram(c) {
  return { lang: 'cpp', src: program(`int x = ${c.x};\ncout << square(x) << endl;`, SQUARE), line: null, out: `${c.x * c.x}\n` };
}

const POWER = '\nint power_mw(int volts, int milliamps) {\n  return volts * milliamps;\n}\n';
function powerProgram(c) {
  return { lang: 'cpp', src: program(`cout << power_mw(${c.v}, ${c.ma}) << " mW" << endl;`, POWER), line: null, out: `${c.v * c.ma} mW\n` };
}
// One setting that gives each sim-task target, for the worked solution.
const POWER_WAYS = { 240: '12 V and 20 mA', 360: '12 V and 30 mA', 600: '12 V and 50 mA' };

// Pairs with an odd sum, so the int division drops a half.
const AVERAGES = [[7, 4], [10, 5], [3, 8], [9, 12], [6, 11]].map(([a, b]) => ({ a, b }));
const averageSrc = (a, b) => program(`cout << average(${a}, ${b}) << endl;`, '\nint average(int a, int b) {\n  return (a + b) / 2;\n}\n');

const l1 = {
  id: 'cpp-u3-l1',
  title: 'Declaring and calling',
  sources: [
    { title: TC, where: 'ch. 3, §3.5 “Adding new functions”, §3.6 “Definitions and uses” and §3.8 “Parameters and arguments”', url: URL },
    { title: TC, where: 'ch. 3, §3.10 “Functions with multiple parameters” and §3.11 “Functions with results”; ch. 5, §5.1 “Return values”', url: URL },
    { title: DIS, where: '§1.4 “Functions” (prototypes)', url: dis('C1-C_intro/functions.html') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A C++ function’s first line gives its <b>return type</b>, its name, and its <b>parameters</b>, each with a type: <code>int square(int x)</code> takes an int and gives back an int. The body is in braces, and <code>return</code> sends the value back. A function that gives nothing back has the return type <code>void</code>. The compiler reads from the top down, so a function must be declared before the first call: either define it above <code>main</code>, or put a <b>prototype</b> there (the first line with a semicolon) and the full definition later, as here.',
      listing: cpp('#include <iostream>\nusing namespace std;\n\nint square(int x);  // the prototype\n\nint main() {\n  cout << square(5) << endl;\n  return 0;\n}\n\nint square(int x) {\n  return x * x;\n}\n'),
    },
    {
      type: 'sim',
      text: 'Step through the program one line at a time. Watch where it goes after line 10, and what the Variables table shows while it is there.',
      sim: traceSim({ lang: 'cpp', src: callSrc, frames: callFrames }),
      goal: { check: (s) => s.done, done: 'The call on line 10 jumped into <code>square</code> with <code>x</code> = 3. Its local <code>y</code> got 9, <code>return y</code> sent 9 back, and line 10 stored it in <code>a</code>. Then square’s variables were gone.' },
    },
    {
      type: 'sim',
      text: 'Now choose the argument. Set <code>x</code> so the program prints <b>49</b>.',
      sim: {
        kind: 'program',
        controls: [{ id: 'x', label: 'x', min: 1, max: 12, step: 1, value: 2 }],
        compute: (c) => squareProgram(c),
      },
      goal: { check: (s) => s.out === '49\n', done: '<code>square(7)</code> returns 7 × 7 = 49. The value of <code>x</code> in main is copied into the parameter <code>x</code> of square: same name, but two different variables.' },
    },
    {
      type: 'choice',
      text: 'What happens when you compile this?',
      listing: { ...cpp(program('int x = beep(2);\ncout << x << endl;', '\nvoid beep(int n) {\n  cout << "beep " << n << endl;\n}\n')), compiles: false },
      options: [
        'It doesn’t compile: beep is void, so there is no value to store in x',
        'It prints beep 2, then 0',
        'It prints beep 2, then 2',
        'It prints beep 2 only',
      ],
      answer: 0,
      hint: 'Look at beep’s return type.',
      why: 'A <code>void</code> function returns nothing, so <code>int x = beep(2);</code> has no value to store. The compiler stops with an error before the program can run. (Python would hand back <code>None</code>; C++ catches it at compile time.)',
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => pick(rng, AVERAGES),
      text: 'What does this program print? Both parameters and the return type are <code>int</code>.',
      listing: (v) => cpp(averageSrc(v.a, v.b)),
      unit: '',
      tol: EXACT,
      answer: (v) => Math.floor((v.a + v.b) / 2),
      hint: 'Dividing one int by another gives an int: the fraction is dropped.',
      solution: (v) => [`a + b = ${v.a + v.b}, and ${v.a + v.b} / 2 in int division is ${Math.floor((v.a + v.b) / 2)} (the .5 is dropped).`, `It prints <b>${Math.floor((v.a + v.b) / 2)}</b>.`],
    },
    {
      type: 'choice',
      text: 'This program doesn’t compile: the compiler says <code>cube</code> was not declared. What is the smallest fix?',
      listing: { ...cpp('#include <iostream>\nusing namespace std;\n\nint main() {\n  cout << cube(3) << endl;\n  return 0;\n}\n\nint cube(int x) {\n  return x * x * x;\n}\n'), compiles: false },
      options: [
        'Add the prototype int cube(int x); above main',
        'Change int cube to void cube',
        'Add return 0; to cube',
        'Call it as cube(int 3)',
      ],
      answer: 0,
      hint: 'The compiler reads from the top. When it reaches line 5, what does it know about cube?',
      why: 'At line 5 the compiler hasn’t seen <code>cube</code> yet. A prototype above <code>main</code> tells it the name, parameter and return type, and the definition below fills in the body. (Moving the whole function above main works too.)',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [240, 360, 600]) }),
      text: (v) => `A function with two parameters: <code>power_mw</code> multiplies volts by milliamps. Set the arguments so it prints <b>${v.t} mW</b>. Then press Check.`,
      sim: {
        kind: 'program',
        controls: [
          { id: 'v', label: 'volts', min: 1, max: 12, step: 1, value: 5 },
          { id: 'ma', label: 'milliamps', min: 10, max: 100, step: 10, value: 10 },
        ],
        compute: (c) => powerProgram(c),
      },
      goal: { check: (s, c, v) => s.out === `${v.t} mW\n` },
      hint: 'The arguments go to the parameters in order: the first to volts, the second to milliamps. Their product is the power.',
      solution: (v) => [`volts × milliamps = ${v.t}`, `one way: ${POWER_WAYS[v.t]}`],
    },
  ],
};

// ---------- Lesson 2: by value and by reference ----------

const bumpSrc = (ref) => program('int n = 5;\nbump(n);\ncout << "in main: " << n << endl;', `\nvoid bump(int ${ref ? '&' : ''}x) {\n  x = x + 1;\n  cout << "in bump: " << x << endl;\n}\n`);
function bumpProgram(c) {
  return { lang: 'cpp', src: bumpSrc(c.ref), line: null, out: `in bump: 6\nin main: ${c.ref ? 6 : 5}\n` };
}

const refSrc = bumpSrc(true);
// Lines: 4 the header, 5 x = x + 1, 6 the cout in bump, 10 int n, 11 the call, 12 the cout in main.
const IN_BUMP = 'in bump: 6\n';
const refFrames = [
  fr(10, {}),
  fr(11, { n: '5' }),
  fr(5, { n: '5', 'x (in bump)': '5 (refers to n)' }),
  fr(6, { n: '6', 'x (in bump)': '6 (refers to n)' }),
  fr(12, { n: '6' }, IN_BUMP),
  fr(13, { n: '6' }, `${IN_BUMP}in main: 6\n`),
  fr(null, { n: '6' }, `${IN_BUMP}in main: 6\n`),
];

const STEPS_UP = [0, 10].flatMap((start) => [3, 5].flatMap((s) => [2, 3, 4].map((k) => ({ start, s, k }))));
const stepUpSrc = ({ start, s, k }) => program(`int level = ${start};\n${'step_up(level);\n'.repeat(k)}cout << level << endl;`, `\nvoid step_up(int &x) {\n  x = x + ${s};\n}\n`);

function sampleProgram(c) {
  const total = c.ref ? 3 * c.x : 0;
  return {
    lang: 'cpp',
    src: program(`int total = 0;\nadd_sample(total, ${c.x});\nadd_sample(total, ${c.x});\nadd_sample(total, ${c.x});\ncout << total << endl;`, `\nvoid add_sample(int ${c.ref ? '&' : ''}sum, int x) {\n  sum = sum + x;\n}\n`),
    line: null,
    out: `${total}\n`,
  };
}

const l2 = {
  id: 'cpp-u3-l2',
  title: 'By value and by reference',
  sources: [
    { title: TC, where: 'ch. 8, §8.6 “Call by value”, §8.7 “Call by reference” and §8.10 “Passing other types by reference”', url: URL },
    { title: TC, where: 'ch. 9, §9.5 “const parameters”', url: URL },
    { title: DIS, where: '§1.4 “Functions” (pass by value)', url: dis('C1-C_intro/functions.html') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'By default C++ passes arguments <b>by value</b>: the parameter is a new variable that starts as a <b>copy</b> of the argument, so changing it inside the function leaves the caller’s variable alone. Put <code>&amp;</code> after the type, as in <code>int &amp;x</code>, and the parameter is passed <b>by reference</b>: it is another name for the caller’s variable, so a change inside the function changes the caller’s variable too. A reference argument has to be a variable, not an expression like <code>n + 1</code>.',
    },
    {
      type: 'sim',
      text: 'Both versions add 1 to <code>x</code> inside <code>bump</code>. Switch between them and compare what main prints. Make main print <b>in main: 6</b>.',
      sim: {
        kind: 'program',
        controls: [{ type: 'toggle', id: 'ref', label: 'Pass by reference', value: false }],
        compute: (c) => bumpProgram(c),
      },
      goal: { check: (s) => s.out.includes('in main: 6'), done: 'With <code>int &amp;x</code>, <code>x</code> is another name for <code>n</code>, so adding 1 to x adds 1 to n. By value, bump changed its own copy, which was thrown away when bump returned.' },
    },
    {
      type: 'sim',
      text: 'Step through the by-reference version. Watch <code>n</code> while the program is inside <code>bump</code>.',
      sim: traceSim({ lang: 'cpp', src: refSrc, frames: refFrames }),
      goal: { check: (s) => s.done, done: 'Line 5 changed <code>x</code>, and <code>n</code> changed with it: they are the same variable under two names. The Variables table shows x “refers to n”.' },
    },
    {
      type: 'choice',
      text: 'With <code>void bump(int x)</code> (no <code>&amp;</code>), main’s <code>n</code> stays 5 even though bump adds 1 to <code>x</code>. Why?',
      options: [
        'x is a copy of n; changing the copy doesn’t touch n',
        'bump never runs',
        'The compiler throws away x + 1 because bump is void',
        'n can’t change because it was declared in main',
      ],
      answer: 0,
      hint: 'When bump is called, is x the same variable as n, or a new one?',
      why: 'By value, <code>x</code> is a new variable that starts with n’s value. bump changes x to 6 (and prints it), but n is a different variable, so it stays 5.',
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => pick(rng, STEPS_UP),
      text: '<code>step_up</code> takes its parameter by reference. What does this program print?',
      listing: (v) => cpp(stepUpSrc(v)),
      unit: '',
      tol: EXACT,
      answer: (v) => v.start + v.k * v.s,
      hint: 'Each call adds to main’s level itself, not to a copy.',
      solution: (v) => [`Each of the ${v.k} calls adds ${v.s} to level, which starts at ${v.start}.`, `${v.start} + ${v.k} × ${v.s} = <b>${v.start + v.k * v.s}</b>.`],
    },
    {
      type: 'choice',
      text: 'A function only <i>reads</i> a big block of sensor data, of a type called <code>Samples</code>, to find its largest value. Which parameter is the best choice?',
      options: ['const Samples &s', 'Samples s', 'Samples &s', 'const Samples s'],
      answer: 0,
      hint: 'Think about two things: copying a big block on every call, and changing the caller’s data by mistake.',
      why: 'By value (with or without const) copies the whole block on every call. A plain reference avoids the copy but would let the function change the caller’s data. A <code>const</code> reference avoids the copy, and the compiler refuses any change through it.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [12, 21, 27]) }),
      text: (v) => `<code>add_sample</code> is called three times to add up three readings of <code>x</code>. Make the program print <b>${v.t}</b>. You’ll need the switch as well as the slider. Then press Check.`,
      sim: {
        kind: 'program',
        controls: [
          { id: 'x', label: 'x, each reading', min: 1, max: 10, step: 1, value: 2 },
          { type: 'toggle', id: 'ref', label: 'Pass sum by reference', value: false },
        ],
        compute: (c) => sampleProgram(c),
      },
      goal: { check: (s, c, v) => s.out === `${v.t}\n` },
      hint: 'By value, each call adds to a copy and total stays 0. By reference, three calls add 3 × x.',
      solution: (v) => ['Pass sum by reference, so each call adds x to main’s total.', `3 × x = ${v.t}, so <b>x = ${v.t / 3}</b>.`],
    },
  ],
};

// ---------- Lesson 3: scope ----------

const shadowSrc = program('boost();\ncout << "outside: " << level << endl;', '\nint level = 3;\n\nvoid boost() {\n  int level = 8;\n  cout << "inside: " << level << endl;\n}\n');
// Lines: 4 the global, 6 the header, 7 the local level, 8 its cout, 12 the call, 13 main's cout.
const shadowFrames = [
  fr(12, { level: '3' }),
  fr(7, { level: '3' }),
  fr(8, { level: '3', 'level (in boost)': '8' }),
  fr(13, { level: '3' }, 'inside: 8\n'),
  fr(14, { level: '3' }, 'inside: 8\noutside: 3\n'),
  fr(null, { level: '3' }, 'inside: 8\noutside: 3\n'),
];

const TICKS = [2, 3, 4].flatMap((k) => [2, 5].map((s) => ({ k, s })));
const tickSrc = ({ k, s }) => program(`cout << ${'tick() + '.repeat(k - 1)}tick() << endl;`, `\nint tick() {\n  int count = 0;\n  count = count + ${s};\n  return count;\n}\n`);

const stackSrc = program('cout << total_ma(9, 3000, 1000) << endl;', '\nint current_ma(int v, int r) {\n  int i = 1000 * v / r;\n  return i;\n}\n\nint total_ma(int v, int r1, int r2) {\n  int a = current_ma(v, r1);\n  int b = current_ma(v, r2);\n  return a + b;\n}\n');
const T = { 'v (in total_ma)': '9', 'r1 (in total_ma)': '3000', 'r2 (in total_ma)': '1000' };
const TA = { ...T, 'a (in total_ma)': '3' };
const stackFrames = [
  fr(16, {}),
  fr(10, T),
  fr(5, { ...T, 'v (in current_ma)': '9', 'r (in current_ma)': '3000' }),
  fr(6, { ...T, 'v (in current_ma)': '9', 'r (in current_ma)': '3000', 'i (in current_ma)': '3' }),
  fr(11, TA),
  fr(5, { ...TA, 'v (in current_ma)': '9', 'r (in current_ma)': '1000' }),
  fr(6, { ...TA, 'v (in current_ma)': '9', 'r (in current_ma)': '1000', 'i (in current_ma)': '9' }),
  fr(12, { ...TA, 'b (in total_ma)': '9' }),
  fr(17, {}, '12\n'),
  fr(null, {}, '12\n'),
];

const l3 = {
  id: 'cpp-u3-l3',
  title: 'Scope',
  sources: [
    { title: TC, where: 'ch. 3, §3.9 “Parameters and variables are local”', url: URL },
    { title: DIS, where: '§2.1 “Parts of Program Memory and Scope”', url: dis('C2-C_depth/scope_memory.html') },
    { title: DIS, where: '§1.4.1 “The Stack”', url: dis('C1-C_intro/functions.html') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A variable’s <b>scope</b> is the part of the program where its name means something. A variable declared inside braces exists from its declaration to the closing brace of that <b>block</b>. A function’s parameters and locals exist only while a call runs, and they’re made fresh for every call, so two functions can use the same names without clashing. A <b>global</b>, declared outside every function, can be used anywhere; but inside a block that declares a local with the same name, the name means the local: it <b>hides</b> the global.',
    },
    {
      type: 'sim',
      text: 'There are two variables called <code>level</code> here. Step through until the table shows both of them, holding different values.',
      sim: traceSim({ lang: 'cpp', src: shadowSrc, frames: shadowFrames }),
      goal: {
        check: (s) => s.vars['level (in boost)'] !== undefined && s.vars['level (in boost)'] !== s.vars.level,
        done: 'Inside <code>boost</code>, <code>level</code> means the local one (8), which hides the global (3). The local is gone once boost returns, so main prints the global: <b>outside: 3</b>.',
      },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: cpp(program('int x = 1;\nif (x > 0) {\n  int x = 5;\n  cout << x << " ";\n}\ncout << x << endl;')),
      options: ['5 1', '5 5', '1 1', '1 5'],
      answer: 0,
      hint: 'The inner x lives only inside the braces of the if.',
      why: 'Inside the braces, <code>int x = 5;</code> declares a new x that hides the outer one, so the first print shows 5. At the closing brace it’s gone, and the last line prints the outer x, still 1.',
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => pick(rng, TICKS),
      text: 'What does this program print?',
      listing: (v) => cpp(tickSrc(v)),
      unit: '',
      tol: EXACT,
      answer: (v) => v.k * v.s,
      hint: 'count is a local: does it keep its value from one call to the next?',
      solution: (v) => [`Every call makes a fresh count, starts it at 0 and returns ${v.s}.`, `${v.k} calls: ${v.k} × ${v.s} = <b>${v.k * v.s}</b>.`],
    },
    {
      type: 'choice',
      text: 'Why doesn’t this compile?',
      listing: { ...cpp(program('int v = 3;\nif (v > 2) {\n  int doubled = v * 2;\n}\ncout << doubled << endl;')), compiles: false },
      options: [
        'doubled only exists inside the if’s braces, so the cout can’t see it',
        'v has to be declared inside the if',
        'A block can’t declare a variable',
        'cout can’t print an int',
      ],
      answer: 0,
      hint: 'Where does doubled’s block end?',
      why: '<code>doubled</code> is declared inside the braces of the if, so its scope ends at the closing brace. On the cout line the name means nothing, and the compiler says it was not declared. Declare it before the if to use it after.',
    },
    {
      type: 'explain',
      text: 'When one function calls another, both calls are under way at once: <code>total_ma</code> waits at its line while <code>current_ma</code> runs. Each call gets its own <b>stack frame</b>, a block of memory holding its parameters and locals, so the two <code>v</code>s below never clash. The newest frame is on top of the <b>stack</b>, and it is removed when its call returns.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ r: pick(rng, [3000, 1000]) }),
      text: (v) => `<code>total_ma</code> adds the currents of two resistors in parallel across 9 V. Step through until <code>current_ma</code> has just worked out <code>i</code> for the <b>${v.r} Ω</b> resistor. Then press Check.`,
      sim: traceSim({ lang: 'cpp', src: stackSrc, frames: stackFrames }),
      goal: { check: (s, c, v) => s.vars['r (in current_ma)'] === String(v.r) && s.vars['i (in current_ma)'] !== undefined },
      hint: 'current_ma runs twice, once per resistor. Watch r (in current_ma) to see which call is running.',
      solution: (v) => [
        `${v.r === 3000 ? 'the first' : 'the second'} call, current_ma(v, ${v.r === 3000 ? 'r1' : 'r2'}), has r = ${v.r}`,
        `stop after line 5 of that call, when i (in current_ma) shows ${v.r === 3000 ? '3' : '9'}`,
      ],
    },
  ],
};

export default { id: 'cpp-u3', title: 'Functions', lessons: [l1, l2, l3] };
