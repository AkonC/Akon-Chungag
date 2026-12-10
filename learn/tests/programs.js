// Runs the programs lessons show, for the content tests: CPython for Python, g++ for C++.
// Results are cached by source, so 25 seeds that show the same program run it once.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const works = (cmd) => { try { return spawnSync(cmd, ['--version']).status === 0; } catch { return false; } };
export const HAVE_PY = works('python3');
export const HAVE_CXX = works('g++');

const told = new Set();
export function skipNotice(what) {
  if (told.has(what)) return;
  told.add(what);
  console.log(`# NOTICE: ${what} not found, so the checks that run lesson programs with it are skipped`);
}

const RUNNER = join(dirname(fileURLToPath(import.meta.url)), 'py_runner.py');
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
export function tracePython(src) {
  if (!traces.has(src)) traces.set(src, pyBatch('trace', [src])[0]);
  return traces.get(src);
}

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

// Same rule as the player's grading: trailing spaces and trailing blank lines don't count.
// (A copy until learn/js/python.js exists; then this is imported from there.)
export function outputMatches(actual, expected) {
  const norm = (s) => String(s).split('\n').map((l) => l.trimEnd()).join('\n').replace(/\n+$/, '');
  return norm(actual) === norm(expected);
}
