// C++ Unit 5: addresses and pointers; pointers over arrays; references and nullptr. As before,
// every program shown is compiled with g++ (-Wall -Wextra, no warnings) and run by the content
// tests, and each trace was recorded with gdb and is compared with gdb again, frame by frame.
// A pointer shows in the Variables table by what it points at (→ volts, → codes[2], nullptr),
// since its real address changes from run to run.
import { pick } from '../../js/random.js';
import { traceSim } from '../../js/program.js';

const DIS = 'Matthews, Newhall & Webb, Dive into Systems';
const DIS_C2 = 'https://diveintosystems.org/book/C2-C_depth/';
const BUSBEE = 'Busbee, Programming Fundamentals: A Modular Structured Approach using C++';
const BUSBEE_23 = 'https://eng.libretexts.org/Bookshelves/Computer_Science/Programming_and_Computation_Fundamentals/Programming_Fundamentals_-_A_Modular_Structured_Approach_using_C_(Busbee)/23%3A_Pointers/';
const CPPREF = 'cppreference.com, C++ language reference';
const CPPREF_URL = 'https://en.cppreference.com/w/cpp/language/';
const cpp = (src) => ({ lang: 'cpp', src });
const EXACT = { relTol: 0, absTol: 1e-9 }; // a printed number is exact
// A whole program: the includes (iostream, plus `inc`), then main with the given body (indented 2).
const program = (body, inc = '') => `#include <iostream>\n${inc}using namespace std;\n\nint main() {\n${body.replace(/^/gm, '  ')}\n  return 0;\n}\n`;
const fr = (line, vars, out = '') => ({ line, vars, out });
const minus = (n) => String(n).replace('-', '−'); // a negative number in lesson text

// ---------- Lesson 1: addresses and pointers ----------

const ptrSrc = program('int volts = 5;\nint* p = &volts;\n*p = 9;\ncout << volts << endl;');
// Recorded with gdb. Lines: 5 volts, 6 the pointer, 7 *p = 9, 8 cout, 9 return 0.
const ptrFrames = [
  fr(5, {}),
  fr(6, { volts: '5' }),
  fr(7, { volts: '5', p: '→ volts' }),
  fr(8, { volts: '9', p: '→ volts' }),
  fr(9, { volts: '9', p: '→ volts' }, '9\n'),
  fr(null, { volts: '9', p: '→ volts' }, '9\n'),
];

const addresses = {
  id: 'cpp-u5-l1',
  title: 'Addresses & pointers',
  sources: [
    { title: BUSBEE, where: 'ch. 23, §23.1 “Address Operator”, §23.3 “Pointer Data Type” and §23.4 “Indirection Operator”', url: `${BUSBEE_23}23.03%3A_Pointer_Data_Type` },
    { title: DIS, where: '§2.2 “Variables and Memory”: pointer variables, & and *', url: `${DIS_C2}pointers.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Every variable lives somewhere in memory, and that place has a number, its <b>address</b>. <code>&amp;volts</code> gives the address of volts. A <b>pointer</b> is a variable that holds an address: <code>int* p = &amp;volts;</code> makes p point to volts. Put <code>*</code> in front of a pointer and you get the variable it points to, so <code>*p</code> reads, or changes, volts itself. Real addresses are long hex numbers that change every time the program runs, so the Variables table shows a pointer by what it points to: <b>→ volts</b>.',
      listing: cpp(program('int volts = 5;\nint* p = &volts;  // p holds the address of volts\ncout << *p << endl;  // 5: the int that p points to')),
    },
    {
      type: 'sim',
      text: 'Step through until <code>volts</code> has changed, without any line that names volts on the left of an =.',
      sim: traceSim({ lang: 'cpp', src: ptrSrc, frames: ptrFrames }),
      goal: {
        check: (s) => s.vars.volts === '9',
        done: 'Line 7, <code>*p = 9</code>, never mentions volts, but p points to volts, so <code>*p</code> <i>is</i> volts and the 9 lands there. p itself didn’t change: it still points to volts.',
      },
    },
    {
      type: 'choice',
      text: 'p points to volts. What does <code>*p = 9;</code> do?',
      options: [
        'Stores 9 in volts, the variable p points to',
        'Makes p point to the address 9',
        'Stores 9 in p and leaves volts alone',
        'Multiplies p by 9',
      ],
      answer: 0,
      hint: 'With a * in front, are you talking about the pointer or the variable it points to?',
      why: '<code>*p</code> follows the pointer to the variable it points to, so the assignment changes volts. Writing <code>p = …</code> without the star would change the pointer itself, and C++ won’t let you store a plain number like 9 in an int*.',
    },
    {
      type: 'explain',
      text: 'Copying a pointer copies the <b>address</b>, not the variable. After <code>int* q = p;</code> both pointers point to volts, so a change through either one shows through the other, and in volts itself. <code>p == q</code> compares the addresses, and here it’s true.',
      listing: cpp(program('int volts = 5;\nint* p = &volts;\nint* q = p;  // the same address\n*q = 12;\ncout << volts << " " << *p << endl;  // 12 12')),
    },
    {
      type: 'text',
      text: 'Fill in the blank so p points to volts and the program prints <b>7</b>.',
      listing: cpp(program('int volts = 5;\nint* p = ___volts;\n*p = 7;\ncout << volts << endl;')),
      accept: ['&'],
      caseSensitive: true,
      expect: '7',
      hint: 'Which operator gives a variable’s address?',
      why: '<code>&amp;volts</code> is the address of volts, and an int* holds the address of an int. Then <code>*p = 7</code> stores 7 in volts.',
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => ({ a: pick(rng, [12, 20, 35, 46]), k: pick(rng, [3, 6, 7]) }),
      text: 'What does this program print?',
      listing: (v) => cpp(program(`int level = ${v.a};\nint* p = &level;\n*p += ${v.k};\nlevel = level * 2;\ncout << *p << endl;`)),
      unit: '',
      tol: EXACT,
      answer: (v) => (v.a + v.k) * 2,
      hint: '*p and level are the same variable. Follow its value line by line.',
      solution: (v) => [`<code>*p += ${v.k}</code> adds ${v.k} to level: ${v.a} + ${v.k} = ${v.a + v.k}.`, `Then level doubles to ${(v.a + v.k) * 2}, and <code>*p</code> reads that same variable: <b>${(v.a + v.k) * 2}</b>.`],
    },
  ],
};

// ---------- Lesson 2: pointers over arrays ----------

const CODES = [310, 545, 120, 860];
const CODES_TEXT = `{${CODES.join(', ')}}`;
const walkSrc = program(`int codes[4] = ${CODES_TEXT};\nint* p = codes;\nwhile (*p > 200) {\n  p++;\n}\ncout << *p << endl;`);
const C = { codes: CODES_TEXT };
// Recorded with gdb. Lines: 5 the array, 6 the pointer, 7 the while, 8 p++, 10 cout, 11 return 0.
const walkFrames = [
  fr(5, {}),
  fr(6, C),
  fr(7, { ...C, p: '→ codes[0]' }),
  fr(8, { ...C, p: '→ codes[0]' }),
  fr(7, { ...C, p: '→ codes[1]' }),
  fr(8, { ...C, p: '→ codes[1]' }),
  fr(7, { ...C, p: '→ codes[2]' }),
  fr(10, { ...C, p: '→ codes[2]' }),
  fr(11, { ...C, p: '→ codes[2]' }, '120\n'),
  fr(null, { ...C, p: '→ codes[2]' }, '120\n'),
];

// Arrays of ADC codes for "which element does it read", none of them a book's example.
const PICK_ARRAYS = [
  [415, 260, 930, 75, 640],
  [880, 125, 505, 370, 290],
  [190, 735, 450, 610, 830],
];
const SIZES = { int: 4, char: 1, double: 8 };

const arrays = {
  id: 'cpp-u5-l2',
  title: 'Pointers over arrays',
  sources: [
    { title: DIS, where: '§2.5 “Arrays in C”: the elements sit side by side from the array’s base address', url: `${DIS_C2}arrays.html` },
    { title: DIS, where: '§2.9.4 “Pointer Arithmetic”: ptr++ moves to the next element, four bytes on for an int', url: `${DIS_C2}advanced_pointer_arithmetic.html` },
    { title: BUSBEE, where: 'ch. 23, §23.4 “Indirection Operator” (an array’s name as a pointer to its first element)', url: `${BUSBEE_23}23.04%3A_Indirection_Operator` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An array’s elements sit side by side in memory, and the array’s name, used as a value, is the address of element 0. So <code>int* p = codes;</code> points p at <code>codes[0]</code>. Adding to a pointer moves it by whole <b>elements</b>: <code>p + 1</code> points to the next int, which is <b>4 bytes</b> further on, because an int takes 4 bytes here. <code>*(p + 2)</code> is the same element as <code>codes[2]</code>, and <code>p++</code> moves p one element along.',
      listing: cpp(program(`int codes[4] = ${CODES_TEXT};\nint* p = codes;  // the same as &codes[0]\ncout << *p << endl;  // 310\ncout << *(p + 2) << endl;  // 120, codes[2]`)),
    },
    {
      type: 'sim',
      text: 'This loop moves p along the array until it reaches a code of 200 or less. Step through until p points to that code.',
      sim: traceSim({ lang: 'cpp', src: walkSrc, frames: walkFrames }),
      goal: {
        check: (s) => s.vars.p === '→ codes[2]',
        done: 'p started at codes[0], and each <code>p++</code> moved it one int along: 310 and 545 are above 200, but 120 isn’t, so the loop stops with p at codes[2] and prints <code>*p</code>, 120. If no code were 200 or less, p would run off the end of the array, and C++ wouldn’t stop it.',
      },
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => ({ a: pick(rng, PICK_ARRAYS), j: pick(rng, [1, 2]), k: pick(rng, [1, 2]) }),
      text: 'What does this program print?',
      listing: (v) => cpp(program(`int codes[5] = {${v.a.join(', ')}};\nint* p = codes + ${v.j};\ncout << *(p + ${v.k}) << endl;`)),
      unit: '',
      tol: EXACT,
      answer: (v) => v.a[v.j + v.k],
      hint: 'codes + j points to codes[j]. Then move k more elements.',
      solution: (v) => [`p points to codes[${v.j}], so p + ${v.k} points to codes[${v.j + v.k}].`, `Counting from 0, codes[${v.j + v.k}] is <b>${v.a[v.j + v.k]}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ t: pick(rng, ['int', 'char', 'double']), k: pick(rng, [2, 5, 6, 7]) }),
      text: (v) => `p points to element 0 of an array of eight ${v.t}s. How many bytes past element 0 is the address <code>p + ${v.k}</code>? Here an int takes 4 bytes, a char 1 and a double 8.`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.k * SIZES[v.t],
      hint: 'p + k is k elements on, not k bytes on.',
      solution: (v) => [`p + ${v.k} points to element ${v.k}, ${v.k} ${v.t}s along.`, `Each ${v.t} takes ${SIZES[v.t]} byte${SIZES[v.t] > 1 ? 's' : ''}: ${v.k} × ${SIZES[v.t]} = <b>${v.k * SIZES[v.t]} bytes</b>.`],
    },
    {
      type: 'choice',
      text: '<code>codes</code> has 4 elements. What is <code>codes + 4</code>?',
      options: [
        'The address just past the last element: fine to compare with, but reading *(codes + 4) reads memory outside the array',
        'The address of codes[3], the last element',
        'nullptr, because the array has run out',
        'A compile error, since the array has no element 4',
      ],
      answer: 0,
      hint: 'codes + 0 is codes[0]. Count up from there.',
      why: 'codes + 3 is the last element, codes[3], so codes + 4 is the address one past it. A loop can use it as its stopping point, <code>p &lt; codes + 4</code>, but nothing there belongs to the array, and C++ doesn’t check if you read it.',
    },
    {
      type: 'text',
      text: 'Fill in the loop’s bound so p visits all four codes and the program prints their sum, <b>1835</b>.',
      listing: cpp(program(`int codes[4] = ${CODES_TEXT};\nint total = 0;\nfor (int* p = codes; p < codes + ___; p++) {\n  total += *p;\n}\ncout << total << endl;`)),
      accept: ['4'],
      caseSensitive: true,
      expect: '1835',
      hint: 'p starts at codes + 0. Where should it stop?',
      why: 'p visits codes + 0 to codes + 3, every element, and stops when it reaches codes + 4, one past the end: 310 + 545 + 120 + 860 = 1835.',
    },
  ],
};

// ---------- Lesson 3: references and nullptr ----------

const refSrc = program('int a = 5;\nint b = 8;\nint& r = a;\nr = b;\nb = 1;\ncout << a << " " << r << endl;');
// Recorded with gdb. Lines: 5 a, 6 b, 7 the reference, 8 r = b, 9 b = 1, 10 cout, 11 return 0.
const refFrames = [
  fr(5, {}),
  fr(6, { a: '5' }),
  fr(7, { a: '5', b: '8' }),
  fr(8, { a: '5', b: '8', r: '5 (refers to a)' }),
  fr(9, { a: '8', b: '8', r: '8 (refers to a)' }),
  fr(10, { a: '8', b: '1', r: '8 (refers to a)' }),
  fr(11, { a: '8', b: '1', r: '8 (refers to a)' }, '8 8\n'),
  fr(null, { a: '8', b: '1', r: '8 (refers to a)' }, '8 8\n'),
];

// The sensor program: a pointer that is null unless a sensor is wired in.
const TEMPS = [23, 31, 26];
const READ_OR = 'int readOr(const int* p, int fallback) {\n  if (p == nullptr) {\n    return fallback;\n  }\n  return *p;\n}\n';
function sensorProgram(c) {
  const src = `#include <iostream>\nusing namespace std;\n\n${READ_OR}\nint main() {\n  int temps[3] = {${TEMPS.join(', ')}};\n  bool wired = ${c.wired};\n  int i = ${c.i};\n  const int* p = nullptr;\n  if (wired) {\n    p = temps + i;\n  }\n  cout << readOr(p, -1) << endl;\n  return 0;\n}\n`;
  return { lang: 'cpp', src, line: null, out: `${c.wired ? TEMPS[c.i] : -1}\n` };
}
const sensorSim = {
  kind: 'program',
  controls: [
    { type: 'toggle', id: 'wired', label: 'sensor wired', value: true },
    { id: 'i', label: 'i, the sensor', min: 0, max: 2, step: 1, value: 0 },
  ],
  compute: (c) => sensorProgram(c),
};

const REF_CASES = [
  { a: 4, b: 15, k: 6, last: 'r' },
  { a: 9, b: 22, k: 5, last: 'r' },
  { a: 7, b: 13, k: 4, last: 'b' },
  { a: 3, b: 19, k: 8, last: 'b' },
];
// "r += k" then print a, or "b += k" then print r: either way the answer follows a.
const refAnswer = (v) => (v.last === 'r' ? v.b + v.k : v.b);

const references = {
  id: 'cpp-u5-l3',
  title: 'References & nullptr',
  sources: [
    { title: CPPREF, where: '“Reference declaration”: a reference is an alias to an existing object and must be initialized', url: `${CPPREF_URL}reference` },
    { title: CPPREF, where: '“Pointer declaration”, Null pointers (nullptr; dereferencing a null pointer is undefined behavior), and “nullptr”', url: `${CPPREF_URL}pointer` },
    { title: DIS, where: '§2.2 “Variables and Memory”: a null pointer must never be dereferenced; doing so crashes the program', url: `${DIS_C2}pointers.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>reference</b> is another name for a variable that already exists. <code>int&amp; r = a;</code> makes r refer to a, and from then on using r is using a. You met references as function parameters in Unit 3; a reference variable works the same way. It must be given its variable when it’s made, and it refers to that same variable for the rest of its life. Note the two jobs of <code>&amp;</code>: in a declaration it makes a reference; in front of a variable in an expression it gives an address.',
      listing: cpp(program('int a = 5;\nint& r = a;  // r is another name for a\nr = 7;  // a is now 7\ncout << a << endl;')),
    },
    {
      type: 'sim',
      text: 'r refers to a. Step through until <code>b</code> changes on line 9, and watch r.',
      sim: traceSim({ lang: 'cpp', src: refSrc, frames: refFrames }),
      goal: {
        check: (s) => s.vars.b === '1',
        done: '<code>r = b</code> didn’t make r refer to b. It copied b’s value, 8, into a, the variable r refers to. So when b became 1, a and r stayed 8, and the program prints 8 8. A reference can’t be moved to another variable.',
      },
    },
    {
      type: 'choice',
      text: 'In that program r refers to a. What does <code>r = b;</code> do?',
      options: [
        'Copies b’s value into a, the variable r refers to',
        'Makes r refer to b from then on',
        'Copies a’s value into b',
        'Nothing: a reference can’t be assigned to',
      ],
      answer: 0,
      hint: 'Anything you do to r, you do to a.',
      why: 'A reference is tied to its variable when it’s made, and assigning to it assigns to that variable. Here that is <code>a = b</code>. To aim at a different variable later, you need a pointer.',
    },
    {
      type: 'explain',
      text: 'A pointer, unlike a reference, can point to <b>nothing</b>: <code>nullptr</code> is the null pointer value. Using <code>*p</code> on a null pointer is undefined behaviour, and in practice the program usually crashes, so a pointer that might be null, say to a sensor that may not be wired in, has to be <b>checked</b> before it’s used. <code>const int*</code> means the function can read through the pointer but not change what it points to.',
      listing: cpp(`#include <iostream>\nusing namespace std;\n\n${READ_OR}\nint main() {\n  int t = 23;\n  cout << readOr(&t, -1) << " " << readOr(nullptr, -1) << endl;\n  return 0;\n}\n`),
    },
    {
      type: 'sim',
      text: 'p points to one of three temperature sensors, or is left null when no sensor is wired. Make the program fall back to <b>−1</b>.',
      sim: sensorSim,
      goal: {
        check: (s) => s.out === '-1\n',
        done: 'With no sensor wired, p stays <code>nullptr</code>, so readOr never touches <code>*p</code> and returns the fallback, −1. Without that check, the program would read through a null pointer.',
      },
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => pick(rng, REF_CASES),
      text: 'What does this program print?',
      listing: (v) => cpp(program(v.last === 'r'
        ? `int a = ${v.a};\nint b = ${v.b};\nint& r = a;\nr = b;\nr += ${v.k};\ncout << a << endl;`
        : `int a = ${v.a};\nint b = ${v.b};\nint& r = a;\nr = b;\nb += ${v.k};\ncout << r << endl;`)),
      unit: '',
      tol: EXACT,
      answer: refAnswer,
      hint: 'r and a are the same variable all the way through. b is a different one.',
      solution: (v) => (v.last === 'r'
        ? [`<code>r = b</code> copies ${v.b} into a.`, `<code>r += ${v.k}</code> adds to a too: ${v.b} + ${v.k} = <b>${v.b + v.k}</b>.`]
        : [`<code>r = b</code> copies ${v.b} into a.`, `<code>b += ${v.k}</code> changes only b, so r, which is a, is still <b>${v.b}</b>.`]),
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [31, 26, -1]) }),
      text: (v) => `Set the controls so the program prints <b>${minus(v.t)}</b>, then press Check.`,
      sim: sensorSim,
      goal: { check: (s, c, v) => s.out === `${v.t}\n` },
      hint: 'temps + i points to temps[i], counting from 0. With no sensor wired, p stays nullptr.',
      solution: (v) => (v.t < 0
        ? ['−1 is the fallback, which readOr returns only for a null pointer.', 'Turn <b>sensor wired</b> off, so p stays nullptr.']
        : [`${v.t} is temps[${TEMPS.indexOf(v.t)}].`, `Leave the sensor wired and set <b>i = ${TEMPS.indexOf(v.t)}</b>, so p = temps + ${TEMPS.indexOf(v.t)}.`]),
    },
  ],
};

export default { id: 'cpp-u5', title: 'Pointers & references', lessons: [addresses, arrays, references] };
