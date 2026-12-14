// The helpers that run lesson programs for real: python3 for Python, g++ for C++.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HAVE_PY, HAVE_CXX, HAVE_GDB, runPython, runPythonMany, tracePython, runCpp, traceCpp } from './programs.js';

test('runPython prints what CPython prints', { skip: !HAVE_PY && 'python3 not found' }, () => {
  assert.deepEqual(runPython('print(6*7)'), { out: '42\n' });
  assert.deepEqual(runPythonMany(['print(7 / 2)', 'print(7 // 2)']).map((r) => r.out), ['3.5\n', '3\n']);
});

test('runPython reports an error with its line', { skip: !HAVE_PY && 'python3 not found' }, () => {
  const r = runPython('x = 1\nprint(y)');
  assert.equal(r.out, '');
  assert.equal(r.error, "Line 2: NameError: name 'y' is not defined");
  assert.match(runPython('print("hi"').error, /^Line 1: SyntaxError/);
  assert.match(runPython('input()').error, /EOFError/); // no keyboard in a lesson
});

test('tracePython: one frame per line run, then the end', { skip: !HAVE_PY && 'python3 not found' }, () => {
  const frames = tracePython('x = 1\ny = x + 1\nprint(y)');
  assert.deepEqual(frames.map((f) => f.line), [1, 2, 3, null]);
  assert.deepEqual(frames[0], { line: 1, vars: {}, out: '' });
  assert.deepEqual(frames[2], { line: 3, vars: { x: '1', y: '2' }, out: '' });
  assert.deepEqual(frames[3], { line: null, vars: { x: '1', y: '2' }, out: '2\n' });
});

test('tracePython steps into the program\'s own functions and shows their locals', { skip: !HAVE_PY && 'python3 not found' }, () => {
  const frames = tracePython('def sq(x):\n    y = x * x\n    return y\n\na = sq(3)\nprint(a)');
  // the call on line 5 runs lines 2 and 3; back in the caller, line 5 finishes without a new frame
  assert.deepEqual(frames.map((f) => f.line), [1, 5, 2, 3, 6, null]);
  assert.deepEqual(frames[2].vars, { 'x (in sq)': '3' });
  assert.deepEqual(frames[3].vars, { 'x (in sq)': '3', 'y (in sq)': '9' });
  assert.deepEqual(frames[4], { line: 6, vars: { a: '9' }, out: '' });
  // a global and a local of the same name are both shown, told apart by where they live
  const scope = tracePython('n = 1\ndef f():\n    n = 5\n    return n\n\nf()');
  assert.deepEqual(scope.find((f) => f.line === 4).vars, { n: '1', 'n (in f)': '5' });
  // lambdas and generator expressions are not functions the program defined: no frames of their own
  const anon = tracePython('sq = lambda k: k * k\ns = sum(sq(k) for k in range(3))\nprint(s)');
  assert.deepEqual(anon.map((f) => f.line), [1, 2, 3, null]);
  assert.ok(anon.every((f) => Object.keys(f.vars).every((k) => !k.includes('(in'))));
});

const CPP_HEAD = '#include <iostream>\nusing namespace std;\n';
test('traceCpp steps through main and into the program\'s own functions, like tracePython', { skip: !HAVE_GDB && 'gdb not found' }, () => {
  const frames = traceCpp(`${CPP_HEAD}\nint sq(int x) {\n  int y = x * x;\n  return y;\n}\n\nint main() {\n  int a = sq(3);\n  cout << a << endl;\n  return 0;\n}\n`);
  // main's first line, into sq (its header and closing brace aren't stops), back to the next line of main
  assert.deepEqual(frames.map((f) => f.line), [10, 5, 6, 11, 12, null]);
  assert.deepEqual(frames[2].vars, { 'x (in sq)': '3', 'y (in sq)': '9' });
  assert.deepEqual(frames[3], { line: 11, vars: { a: '9' }, out: '' });
  assert.deepEqual(frames.at(-1), { line: null, vars: { a: '9' }, out: '9\n' });
  // a reference parameter shows its value and what it refers to
  const ref = traceCpp(`${CPP_HEAD}\nvoid bump(int &x) {\n  x = x + 1;\n}\n\nint main() {\n  int n = 5;\n  bump(n);\n  cout << n << endl;\n  return 0;\n}\n`);
  assert.deepEqual(ref.map((f) => f.line), [9, 10, 5, 11, 12, null]);
  assert.deepEqual(ref[2].vars, { n: '5', 'x (in bump)': '5 (refers to n)' });
  // a global is a plain name; a local of the same name is labelled with its function
  const glob = traceCpp(`${CPP_HEAD}\nint level = 3;\n\nvoid f() {\n  int level = 8;\n  cout << level << endl;\n}\n\nint main() {\n  f();\n  return 0;\n}\n`);
  assert.deepEqual(glob.find((f) => f.line === 8).vars, { level: '3', 'level (in f)': '8' });
});

test('runCpp compiles with warnings on and runs the program', { skip: !HAVE_CXX && 'g++ not found' }, () => {
  const r = runCpp('#include <iostream>\nint main() {\n  std::cout << "Hi" << std::endl;\n  return 0;\n}\n');
  assert.equal(r.compiled, true);
  assert.equal(r.diagnostics, '');
  assert.equal(r.out, 'Hi\n');
  const bad = runCpp('int main() { return x; }');
  assert.equal(bad.compiled, false);
  assert.match(bad.diagnostics, /x/);
  const warn = runCpp('int main() { int unused = 3; return 0; }');
  assert.equal(warn.compiled, true);
  assert.match(warn.diagnostics, /unused/);
});

import { checkPrograms } from './program-checks.js';

const hello = '#include <iostream>\nusing namespace std;\n\nint main() {\n  cout << 7 / 2 << endl;\n  return 0;\n}\n';
const cppChoice = (answer) => ({ type: 'choice', asks: 'output', listing: { lang: 'cpp', src: hello }, options: ['3.5', '3'], answer });

test('checkPrograms: an output question must have the real output as its answer', { skip: !HAVE_CXX && 'g++ not found' }, () => {
  assert.doesNotThrow(() => checkPrograms(cppChoice(1), {}));
  assert.throws(() => checkPrograms(cppChoice(0), {}), /prints/);
  const numeric = { type: 'numeric', asks: 'output', listing: { lang: 'cpp', src: hello }, answer: 3 };
  assert.doesNotThrow(() => checkPrograms(numeric, {}));
  assert.throws(() => checkPrograms({ ...numeric, answer: 3.5 }, {}));
});

test('checkPrograms: a listing must build cleanly unless it is meant not to', { skip: !HAVE_CXX && 'g++ not found' }, () => {
  const broken = 'int main() { return 0 }';
  assert.throws(() => checkPrograms({ type: 'explain', listing: { lang: 'cpp', src: broken } }, {}), /compile/);
  assert.doesNotThrow(() => checkPrograms({ type: 'choice', listing: { lang: 'cpp', src: broken, compiles: false } }, {}));
  assert.throws(() => checkPrograms({ type: 'choice', listing: { lang: 'cpp', src: hello, compiles: false } }, {}), /meant not to compile/);
  assert.throws(() => checkPrograms({ type: 'explain', listing: { lang: 'cpp', src: 'int main() { int u = 1; return 0; }' } }, {}), /warning|unused/);
});

test('checkPrograms: every accepted answer in the blank gives the expected output', { skip: !HAVE_PY && 'python3 not found' }, () => {
  const step = { type: 'text', listing: { lang: 'python', src: 'total = 2 ___ 3\nprint(total)' }, accept: ['+'], expect: '5' };
  assert.doesNotThrow(() => checkPrograms(step, {}));
  assert.throws(() => checkPrograms({ ...step, accept: ['+', '*'] }, {}), /"\*"/);
  assert.throws(() => checkPrograms({ ...step, type: 'choice' }, {}), /blank/);
  assert.throws(() => checkPrograms({ type: 'explain', listing: { lang: 'python', src: 'print(x)' } }, {}), /NameError/);
  assert.doesNotThrow(() => checkPrograms({ type: 'choice', listing: { lang: 'python', src: 'print(x)', raises: 'NameError' } }, {}));
});

import { checkProgramSim } from './program-checks.js';
import { traceSim } from '../js/program.js';

test('checkProgramSim: a Python trace must be exactly what CPython does', { skip: !HAVE_PY && 'python3 not found' }, () => {
  const src = 'x = 1\ny = x + 1\nprint(y)';
  const good = [
    { line: 1, vars: {}, out: '' }, { line: 2, vars: { x: '1' }, out: '' },
    { line: 3, vars: { x: '1', y: '2' }, out: '' }, { line: null, vars: { x: '1', y: '2' }, out: '2\n' },
  ];
  assert.doesNotThrow(() => checkProgramSim(traceSim({ lang: 'python', src, frames: good }), {}, []));
  const bad = good.map((f, k) => (k === 2 ? { ...f, vars: { x: '1', y: '3' } } : f));
  assert.throws(() => checkProgramSim(traceSim({ lang: 'python', src, frames: bad }), {}, []), /trace/);
});

test('checkProgramSim: a C++ trace must end with what the program really prints', { skip: !HAVE_CXX && 'g++ not found' }, () => {
  const src = '#include <iostream>\nusing namespace std;\n\nint main() {\n  cout << "a" << endl;\n  cout << "b" << endl;\n  return 0;\n}\n';
  const frames = [{ line: 5, vars: {}, out: '' }, { line: 6, vars: {}, out: 'a\n' }, { line: 7, vars: {}, out: 'a\nb\n' }, { line: null, vars: {}, out: 'a\nb\n' }];
  assert.doesNotThrow(() => checkProgramSim(traceSim({ lang: 'cpp', src, frames }), {}, []));
  assert.throws(() => checkProgramSim(traceSim({ lang: 'cpp', src, frames: [frames[0], { line: null, vars: {}, out: 'b\na\n' }] }), {}, []));
  assert.throws(() => checkProgramSim(traceSim({ lang: 'cpp', src, frames: [frames[0], { line: 6, vars: {}, out: 'b\n' }, frames[2]] }), {}, []), /prefix|start/);
});

test('checkProgramSim: a C++ trace must be exactly what gdb shows, line by line', { skip: !HAVE_GDB && 'gdb not found' }, () => {
  const src = `${CPP_HEAD}\nint main() {\n  int k = 2;\n  k = k * 3;\n  cout << k << endl;\n  return 0;\n}\n`;
  const good = [
    { line: 5, vars: {}, out: '' }, { line: 6, vars: { k: '2' }, out: '' }, { line: 7, vars: { k: '6' }, out: '' },
    { line: 8, vars: { k: '6' }, out: '6\n' }, { line: null, vars: { k: '6' }, out: '6\n' },
  ];
  assert.doesNotThrow(() => checkProgramSim(traceSim({ lang: 'cpp', src, frames: good }), {}, []));
  // the right output all the way, but k is shown with the wrong value on line 7
  const bad = good.map((f) => (f.line === 7 ? { ...f, vars: { k: '2' } } : f));
  assert.throws(() => checkProgramSim(traceSim({ lang: 'cpp', src, frames: bad }), {}, []), /gdb/);
});

test('checkProgramSim: a slider program must print what it shows, at every setting', { skip: !HAVE_PY && 'python3 not found' }, () => {
  const sim = (fmt) => ({
    kind: 'program',
    controls: [{ id: 'n', label: 'n', min: 1, max: 4, step: 1, value: 1 }],
    compute: (c) => ({ lang: 'python', src: `n = ${c.n}\nprint(n / 2)`, out: `${fmt(c.n / 2)}\n` }),
  });
  const settings = [1, 2, 3, 4].map((n) => ({ n }));
  assert.doesNotThrow(() => checkProgramSim(sim((x) => (Number.isInteger(x) ? x.toFixed(1) : String(x))), {}, settings));
  assert.throws(() => checkProgramSim(sim((x) => String(x)), {}, settings), /n = 2/); // Python prints 1.0, not 1
});

test('checkProgramSim: a slider program\'s variables and highlighted line must match the real run', { skip: !HAVE_PY && 'python3 not found' }, () => {
  const sim = (shown) => ({
    kind: 'program',
    controls: [{ id: 't', label: 't', min: 20, max: 30, step: 10, value: 20 }],
    compute: (c) => ({ lang: 'python', src: `t = ${c.t}\nif t > 25:\n    print('hot')\nelse:\n    print('ok')`, out: c.t > 25 ? 'hot\n' : 'ok\n', ...shown(c) }),
  });
  const settings = [{ t: 20 }, { t: 30 }];
  assert.doesNotThrow(() => checkProgramSim(sim((c) => ({ vars: { t: String(c.t) }, line: c.t > 25 ? 3 : 5 })), {}, settings));
  assert.throws(() => checkProgramSim(sim((c) => ({ vars: { t: `${c.t}.0` } })), {}, settings), /variables/);
  assert.throws(() => checkProgramSim(sim((c) => ({ line: c.t > 25 ? 5 : 3 })), {}, settings), /line/);
});

test('a Python program reads the files it is given', { skip: !HAVE_PY && 'python3 not found' }, () => {
  assert.deepEqual(runPython("print(open('v.txt').read().split())", { 'v.txt': '1.5\n2\n' }), { out: "['1.5', '2']\n" });
  // the same source without the file is a different run, not a cached one
  assert.match(runPython("print(open('v.txt').read().split())").error, /FileNotFoundError/);
  assert.deepEqual(runPythonMany([{ src: "print(len(open('e.txt').read()))", files: { 'e.txt': '' } }]).map((r) => r.out), ['0\n']);
});

test('a missing data file is an ordinary program error', { skip: !HAVE_PY && 'python3 not found' }, () => {
  const r = runPython("open('nope.txt')");
  assert.equal(r.out, '');
  assert.match(r.error, /^Line 1: FileNotFoundError/);
});

test('a traced program sees its files', { skip: !HAVE_PY && 'python3 not found' }, () => {
  const frames = tracePython("n = len(open('v.txt').readlines())", { 'v.txt': 'a\nb\n' });
  assert.deepEqual(frames.at(-1), { line: null, vars: { n: '2' }, out: '' });
});

test('a C++ vector is traced as its elements', { skip: !HAVE_GDB && 'gdb not found' }, () => {
  const src = '#include <vector>\n\nint main() {\n  std::vector<int> v;\n  v.push_back(4);\n  v.push_back(5);\n  v.push_back(6);\n  return 0;\n}\n';
  const shown = traceCpp(src).map((f) => f.vars?.v);
  assert.ok(shown.includes('{}'), `an empty vector shows as {}: ${shown}`);
  assert.ok(shown.includes('{4, 5, 6}'), `a full vector shows its elements: ${shown}`);
  assert.ok(!shown.some((t) => /std::vector/.test(t ?? '')), 'no "std::vector of length" prefix');
});

test('a C++ class: objects as gdb prints them, this as the object', { skip: !HAVE_GDB && 'gdb not found' }, () => {
  const src = `${CPP_HEAD}\nclass Led {\n  int pin;\n  int duty;\n\npublic:\n  Led(int p, int d) : pin(p), duty(d) {\n    if (duty > 100) {\n      duty = 100;\n    }\n  }\n  int level() const {\n    return duty;\n  }\n};\n\nint main() {\n  Led status(13, 120);\n  int v = status.level();\n  cout << v << endl;\n  return 0;\n}\n`;
  const frames = traceCpp(src);
  // inside the constructor the object is still being built: its declaration line hasn't finished
  const ctor = frames.find((f) => f.line === 10);
  assert.equal(ctor.vars['this (in Led::Led)'], '→ status (being built)');
  assert.equal(ctor.vars['d (in Led::Led)'], '120');
  assert.equal(ctor.vars.status, undefined);
  // a member function's this is the object it was called on
  const method = frames.find((f) => f.line === 15);
  assert.equal(method.vars.status, '{pin = 13, duty = 100}');
  assert.equal(method.vars['this (in Led::level)'], '→ status');
  for (const f of frames) for (const t of Object.values(f.vars ?? {})) assert.doesNotMatch(t, /0x/, 'no raw addresses');
});

test('a C++ pointer shows what it points at',{ skip: !HAVE_GDB && 'gdb not found' }, () => {
  const src = 'int main() {\n  int v = 5;\n  int* p = &v;\n  int a[3] = {7, 8, 9};\n  int* q = a;\n  q = q + 3;\n  int* z = nullptr;\n  return 0;\n}\n';
  const frames = traceCpp(src);
  const seen = (name) => frames.map((f) => f.vars?.[name]).filter((t) => t !== undefined);
  assert.ok(seen('p').includes('→ v'), `p points at v: ${seen('p')}`);
  assert.ok(seen('q').includes('→ a[0]'), `q starts at a[0]: ${seen('q')}`);
  assert.ok(seen('q').includes('→ past the end of a'), `q + 3 is past the end of a: ${seen('q')}`);
  assert.ok(seen('z').includes('nullptr'), `z is null: ${seen('z')}`);
  for (const f of frames) for (const t of Object.values(f.vars ?? {})) assert.doesNotMatch(t, /0x/, 'no raw addresses');
});
