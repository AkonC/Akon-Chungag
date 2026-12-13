// Content checks for the programs a step shows: the listing runs (or fails, when it is
// meant to), and every answer that depends on its output matches the real output.
import assert from 'node:assert/strict';
import { resolve } from '../js/lesson-run.js';
import { HAVE_PY, HAVE_CXX, HAVE_GDB, skipNotice, runPython, runPythonMany, tracePython, tracePythonMany, runCpp, traceCpp, outputMatches } from './programs.js';
import { simState } from '../js/sim-state.js';

// The real result of a listing, or null when its language's tool isn't installed.
export function runListing(listing) {
  if (listing.lang === 'python') {
    if (!HAVE_PY) { skipNotice('python3'); return null; }
    return runPython(listing.src, listing.files);
  }
  if (listing.lang === 'cpp') {
    if (!HAVE_CXX) { skipNotice('g++'); return null; }
    return runCpp(listing.src);
  }
  throw new Error(`unknown listing language ${listing.lang}`);
}

// Throws unless the program built and ran with no error, warning or failing exit code.
export function assertClean(listing, r, what = 'the listing') {
  if (listing.lang === 'python') {
    assert.equal(r.error, undefined, `${what} raises ${r.error}`);
  } else {
    assert.ok(r.compiled, `${what} does not compile:\n${r.diagnostics}`);
    assert.equal(r.diagnostics, '', `${what} compiles with a warning:\n${r.diagnostics}`);
    assert.equal(r.exit, 0, `${what} exits with ${r.exit}`);
  }
}

export function checkPrograms(step, vals) {
  const listing = resolve(step.listing, vals);
  if (!listing) return;
  const blanks = listing.src.split('___').length - 1;
  if (blanks > 0) {
    assert.equal(step.type, 'text', 'only a text step may show a listing with a blank');
    assert.equal(blanks, 1, 'one blank per listing');
    const expect = resolve(step.expect, vals);
    assert.equal(typeof expect, 'string', 'a blank needs the output it should give (expect)');
    for (const a of resolve(step.accept, vals)) {
      const r = runListing({ ...listing, src: listing.src.replace('___', a) });
      if (!r) return;
      assertClean(listing, r, `with "${a}" in the blank, the program`);
      assert.ok(outputMatches(r.out, expect), `with "${a}" in the blank it prints ${JSON.stringify(r.out)}, not ${JSON.stringify(expect)}`);
    }
    return;
  }
  const r = runListing(listing);
  if (!r) return;
  if (listing.compiles === false) {
    assert.equal(r.compiled, false, 'this listing is meant not to compile, but it does');
    return;
  }
  if (listing.raises) {
    assert.ok(r.error?.includes(listing.raises), `this listing is meant to raise ${listing.raises}; got ${r.error}`);
    return;
  }
  assertClean(listing, r);
  if (step.asks !== 'output') return;
  if (step.type === 'choice') {
    const key = resolve(step.options, vals)[resolve(step.answer, vals)];
    assert.ok(outputMatches(r.out, key), `the program prints ${JSON.stringify(r.out)}, but the key says ${JSON.stringify(key)}`);
  } else if (step.type === 'numeric') {
    assert.equal(Number(r.out.trim()), resolve(step.answer, vals), `the program prints ${JSON.stringify(r.out)}`);
  } else if (step.type === 'text') {
    const key = resolve(step.accept, vals)[0];
    assert.ok(outputMatches(r.out, key), `the program prints ${JSON.stringify(r.out)}, but the key says ${JSON.stringify(key)}`);
  }
}

// A program sim. A recorded trace must match the real run: for Python, frame for frame
// (re-derived with sys.settrace); for C++, the output so far in every frame must lead to
// what the program really prints, and, where gdb is installed, frame for frame too. A program the controls change must print what it shows
// at every setting given (all of them for Python; a spread of up to 8 for C++, which compiles).
export function checkProgramSim(sim, vals, settings) {
  if (sim.frames) {
    if (sim.lang === 'python') {
      if (!HAVE_PY) { skipNotice('python3'); return; }
      assert.deepEqual(sim.frames, tracePython(sim.src, sim.files), 'the trace differs from what CPython does');
      return;
    }
    if (!HAVE_CXX) { skipNotice('g++'); return; }
    const r = runCpp(sim.src);
    assertClean(sim, r, 'the traced program');
    sim.frames.forEach((f, k) => assert.ok(r.out.startsWith(f.out), `frame ${k}'s output is not the start of what the program prints`));
    assert.equal(sim.frames.at(-1).out, r.out, 'the last frame must show everything the program prints');
    if (!HAVE_GDB) { skipNotice('gdb'); return; }
    // a trace with no Variables table (no vars in its frames) is checked on lines and output
    const real = traceCpp(sim.src).map((f) => (sim.frames.some((g) => g.vars) ? f : { line: f.line, out: f.out }));
    assert.deepEqual(sim.frames, real, 'the trace differs from what gdb shows');
    return;
  }
  const states = settings.map((ctrl) => ({ ctrl, st: simState(sim, ctrl, vals) }));
  if (!states.length) return;
  const lang = states[0].st.lang;
  const where = ({ st }) => st.src.split('\n').slice(0, 3).join(' / ');
  if (lang === 'python') {
    if (!HAVE_PY) { skipNotice('python3'); return; }
    const programs = states.map(({ st }) => ({ src: st.src, files: st.files }));
    const real = runPythonMany(programs);
    const shows = states.some(({ st }) => st.vars !== undefined || st.line != null);
    const traced = shows ? tracePythonMany(programs) : [];
    states.forEach((s, k) => {
      assertClean(s.st, real[k], `the program at ${where(s)}`);
      assert.ok(outputMatches(real[k].out, s.st.out), `at ${where(s)} it prints ${JSON.stringify(real[k].out)}, but the view shows ${JSON.stringify(s.st.out)}`);
      if (!shows) return;
      const frames = traced[k];
      if (s.st.vars !== undefined) assert.deepEqual(s.st.vars, frames.at(-1).vars, `at ${where(s)} the variables shown differ from the real ones at the end`);
      if (s.st.line != null) assert.ok(frames.some((f) => f.line === s.st.line), `at ${where(s)} the highlighted line ${s.st.line} never runs`);
    });
    return;
  }
  if (!HAVE_CXX) { skipNotice('g++'); return; }
  const n = states.length;
  const picks = [...new Set([0, n - 1, ...Array.from({ length: 6 }, (_, k) => Math.round(((k + 1) * (n - 1)) / 7))])];
  for (const k of picks) {
    const s = states[k], r = runCpp(s.st.src);
    assertClean(s.st, r, `the program at ${where(s)}`);
    assert.ok(outputMatches(r.out, s.st.out), `at ${where(s)} it prints ${JSON.stringify(r.out)}, but the view shows ${JSON.stringify(s.st.out)}`);
  }
}
