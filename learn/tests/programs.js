// Runs the programs lessons show, for the content tests: CPython for Python, g++ for C++
// (and gdb, to trace a C++ program line by line).
// Results are cached by source, so 25 seeds that show the same program run it once.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const works = (cmd) => { try { return spawnSync(cmd, ['--version']).status === 0; } catch { return false; } };
export const HAVE_PY = works('python3');
export const HAVE_CXX = works('g++');
export const HAVE_GDB = HAVE_CXX && works('gdb');

const told = new Set();
export function skipNotice(what) {
  if (told.has(what)) return;
  told.add(what);
  console.log(`# NOTICE: ${what} not found, so the checks that run lesson programs with it are skipped`);
}

const HERE = dirname(fileURLToPath(import.meta.url));
const RUNNER = join(HERE, 'py_runner.py');
function pyBatch(mode, srcs) {
  const r = spawnSync('python3', ['-I', RUNNER], { input: JSON.stringify({ mode, srcs }), encoding: 'utf8', timeout: 120000 });
  if (r.status !== 0) throw new Error(`py_runner failed: ${r.stderr || r.error}`);
  return JSON.parse(r.stdout);
}

const runs = new Map(), traces = new Map();
export function runPythonMany(srcs) {
  const todo = [...new Set(srcs)].filter((s) => !runs.has(s));
  if (todo.length) pyBatch('run', todo).forEach((res, k) => runs.set(todo[k], res));
  return srcs.map((s) => runs.get(s));
}
export const runPython = (src) => runPythonMany([src])[0];
export function tracePythonMany(srcs) {
  const todo = [...new Set(srcs)].filter((s) => !traces.has(s));
  if (todo.length) pyBatch('trace', todo).forEach((res, k) => traces.set(todo[k], res));
  return srcs.map((s) => traces.get(s));
}
export const tracePython = (src) => tracePythonMany([src])[0];

const builds = new Map();
export function runCpp(src) {
  if (builds.has(src)) return builds.get(src);
  const dir = mkdtempSync(join(tmpdir(), 'lesson-cpp-'));
  try {
    writeFileSync(join(dir, 'p.cpp'), src);
    const exe = join(dir, 'p');
    const c = spawnSync('g++', ['-std=c++17', '-Wall', '-Wextra', '-o', exe, join(dir, 'p.cpp')], { encoding: 'utf8' });
    const diagnostics = (c.stderr ?? '').trim();
    let res = { compiled: false, diagnostics, out: '' };
    if (c.status === 0) {
      const r = spawnSync(exe, [], { encoding: 'utf8', input: '', timeout: 5000 });
      res = { compiled: true, diagnostics, out: r.stdout, exit: r.status };
    }
    builds.set(src, res);
    return res;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The frames of a C++ program run under gdb, in tracePython's shape (see cpp_trace.py).
const cppTraces = new Map();
export function traceCpp(src) {
  if (cppTraces.has(src)) return cppTraces.get(src);
  const dir = mkdtempSync(join(tmpdir(), 'lesson-gdb-'));
  try {
    const file = join(dir, 'p.cpp'), exe = join(dir, 'p');
    writeFileSync(file, src);
    const c = spawnSync('g++', ['-std=c++17', '-g', '-O0', '-o', exe, file], { encoding: 'utf8' });
    if (c.status !== 0) throw new Error(`the traced program does not compile:\n${c.stderr}`);
    const env = { ...process.env, SRC: file, EXE: exe, OUT: join(dir, 'out.txt') };
    const r = spawnSync('gdb', ['-nx', '-q', '-batch', '-x', join(HERE, 'cpp_trace.py')], { encoding: 'utf8', env, timeout: 60000 });
    const line = (r.stdout ?? '').split('\n').find((l) => l.startsWith('JSON'));
    if (!line) throw new Error(`gdb gave no trace:\n${r.stdout}\n${r.stderr}`);
    const frames = JSON.parse(line.slice(4));
    cppTraces.set(src, frames);
    return frames;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export { outputMatches } from '../js/python.js';
