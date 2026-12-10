# Code Steps, Python and C++ Starters Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build stage 5 of the all-subjects spec:
- a `text` answer (fill in a blank);
- code listings in steps;
- a live program view;
- a Python `code` step that runs real Python via Pyodide, with a fallback question for when Python can't start;
- starter units for Python and C++.

**Architecture:**
- Python runs in a Web Worker that loads Pyodide v0.29.5 from `cdn.jsdelivr.net/pyodide/`. The main thread can stop a run that loops forever by terminating the worker.
- If the worker can't start Python, every code step swaps itself for its own `fallback` question and the lesson goes on with XP. This happens in the claude.ai viewer (checked on 2026-12-10: its `connect-src` blocks Pyodide's downloads) and when the student is offline.
- A new sim kind `program` shows a code listing, with:
  - the current line highlighted;
  - a table of variables;
  - an output console.
  It is computed from the controls: a step counter walks through a trace, or sliders change values in the program.
- The content test runs every program the lessons show and every reference answer: real CPython (`python3`) and real `g++`. It also re-derives each Python trace with `sys.settrace`.

**Tech Stack:** vanilla ES modules, a classic Web Worker, Pyodide 0.29.5 (CDN only, never vendored), node:test, `python3` and `g++` in tests, and the Playwright smoke test.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`. The relevant parts are:
- Constraints (the Pyodide exception);
- "Engines" item 4 (Code);
- the Python and C++ rows of the Starter courses table;
- the Data model (`text` step, Practice);
- Quality checks (python3 / g++);
- Build order item 5 (the viewer check and its fallback).

## Global Constraints

- Copy Ohmie's format and subject list only. Never copy its name, logo, art or wording. All lesson text is our own words, with no problems copied from the books.
- Spec, Pyodide: "Python lessons may load the Pyodide runtime from `cdn.jsdelivr.net/pyodide/` … It loads only when a Python code step opens, never on the home screen or other subjects. If it can't load (offline), the step says so and lets the student continue."
  - Pin `https://cdn.jsdelivr.net/pyodide/v0.29.5/full/`: Python 3.13, the same as the `python3` the tests use, released 2026-09-16.
- Spec, Code: "an editor box (a plain monospace textarea with tab-to-indent), Run, output pane; graded by comparing stdout (trailing whitespace ignored) with the expected output". C++: "no execution; … multiple choice ("what does this print?"), numeric answers, and a new `text` answer (fill in a blank, compared with a list of accepted answers after trimming)".
- Spec, Topics:
  - Python: "print and variables [code] | Maths in Python: Ohm's law [code] | if and for [code]".
  - C++: "Anatomy of a program [text/choice] | Types: int vs double [text/choice] | Loops and functions [text/choice]".
- Spec, Quality: "the test runs each step's reference solution with `python3` and requires its stdout to equal the step's expected output; the student's starter code must not already pass". "the test compiles each program shown in a question with `g++` and checks that the answer key matches the real output". If `python3` or `g++` is missing, those checks are skipped with a printed notice.
- Spec, Practice: "Code steps are left out of Practice".
- Every lesson has 5–9 steps, at least one `sim` or `sim-task` (the anti-goal "each lesson needs a live, interactive step" holds in the viewer too, where code steps fall back), and `sources`.
- Sources, read from this environment:
  - Downey, *Think Python* 2e, `https://greenteapress.com/thinkpython2/html/thinkpython2NNN.html` (ch. 1 = 002, ch. 2 = 003, ch. 5 = 006, ch. 7 = 008);
  - Downey, *How to Think Like a Computer Scientist, C++ Version* (Think C++), `https://greenteapress.com/thinkcpp/thinkCScpp.pdf` (ch. 1.5, 2, 3.1–3.2, 6).
  - The licences are confirmed on the books in the fact-check task.
- Ids: `py-u1`, `py-u1-l1..l3`, `cpp-u1`, `cpp-u1-l1..l3`. Unit titles stay "Python basics" / "C++ basics".

## Review Focus

1. A student's program that never ends (`while True: pass`). Expected: the run stops after 5 s with a message; the next Run works.
2. Python can't load: CSP, offline, or a CDN error. Expected: the code step becomes its fallback question within a moment, and the lesson can still be finished with XP. Nothing hangs on "Starting Python…".
3. Output that differs only by trailing spaces or a final newline. Expected: graded correct. A program that raises an error is graded wrong, showing the error's line and message.
4. Text answers typed with different spacing (`i+=1` vs `i += 1`) or case. Expected: accepted when the code means the same; case matters only when the step says so.
5. HTML special characters in code (`#include <iostream>`, `cout << x`, `a < b`). Expected: shown literally everywhere: listings, options, banners, the answer shown on a wrong try.

Pins: 1 → Task 3, the fake-worker timeout test; 2 → Task 3, the fallback test, and Task 7, the smoke test with the CDN blocked; 3 → Task 3, the `outputMatches` tests; 4 → Task 1, the `checkText` tests; 5 → Task 1, the `highlight` escape test and player text rendering, and Task 7, the smoke check that a C++ listing shows `<iostream>`.

---

### Task 1: Text answers and code listings

**Files:** Create `learn/js/code.js`. Modify `learn/js/answer.js`, `learn/js/lesson-run.js`, `learn/js/player.js`, `learn/css/app.css`. Modify the tests `learn/tests/answer.test.js`, `learn/tests/lesson-run.test.js`, `learn/tests/content.test.js` (STEP_TYPES and text-step checks).

**Interfaces:**
- Produces:
  - `checkText(input: string, accept: string[], { caseSensitive = false }) → 'correct'|'wrong'|'unparseable'`. Empty input → 'unparseable'. Normalisation of both sides:
    1. trim;
    2. collapse whitespace runs to one space;
    3. drop spaces next to any character that is not a letter, digit or underscore;
    4. lower-case unless `caseSensitive`.
  - `escapeHtml(s)` and `highlight(src, lang: 'python'|'cpp') → HTML` (escaped, with keywords, strings, numbers and comments in `<span class="tok-…">`), both in `code.js`.
  - Step fields:
    - `listing: { lang, src }` (or a function of vals), shown as a highlighted `<pre class="listing">` under the step text;
    - choice `asks: 'output'`, whose options are drawn as literal monospace text (textContent);
    - text step `{ type: 'text', text, accept, caseSensitive?, expect?, hint, why?, solution? }`.
  - On a wrong text answer, `correctAnswer = escapeHtml(accept[0])`.

- [ ] Write the tests:
  - `checkText('i+=1', ['i += 1'])` is correct;
  - `checkText('INT', ['int'], { caseSensitive: true })` is wrong;
  - `checkText('  ', ['x'])` is unparseable;
  - `checkText('return0', ['return 0'])` is wrong;
  - `highlight('#include <iostream>', 'cpp')` contains `&lt;iostream&gt;` and no `<iostream>`;
  - a lesson-run text step gives correct / wrong + `correctAnswer`.
  Run `npm test` → FAIL (missing exports).
- [ ] Implement, then `npm test` → PASS. Commit `feat: text answers and code listings`.

### Task 2: Running the lessons' programs in the content test

**Files:** Create `learn/tests/programs.js`, `learn/tests/py_runner.py` and `learn/tests/programs.test.js`. Modify `learn/tests/content.test.js`.

**Interfaces:**
- Produces (test-only):
  - `HAVE_PY`, `HAVE_CXX` (booleans; `skipNotice(what)` prints once).
  - `runPython(src) → { out, error }`. Cached by source; the batch helper `runPythonMany(srcs)` makes one python3 process for many sources.
  - `tracePython(src) → [{ line, vars: {name: repr}, out }]`. A frame per `line` event of the program's own code, then a final `{ line: null, … }`. Vars are the program's globals not starting with `_`, as `repr`.
  - `runCpp(src) → { out, compiled: boolean, diagnostics }`. Built with `g++ -std=c++17 -Wall -Wextra`. Any diagnostic text counts as a failure unless the listing says `compiles: false`. Cached by source.
  - `outputMatches` comes from `learn/js/python.js` (Task 3) — until then, a local copy in `programs.js` that Task 3 replaces with the import.
- Content checks added for every step and every fallback (one helper `checkPrograms(step, vals)`):
  - a listing without `___` runs cleanly (or, with `compiles: false`, fails to compile);
  - `asks: 'output'` choice → `options[answer]` matches the real output;
  - a numeric step with a `listing` and `asks: 'output'` → `Number(out.trim()) === answer`;
  - a text step whose listing has exactly one `___` → each accepted answer substituted in gives output matching `expect`.

- [ ] Write `programs.test.js`:
  - `runPython('print(6*7)').out === '42\n'`;
  - `tracePython('x = 1\ny = x + 1\nprint(y)')` gives lines [1,2,3,null] and its last frame has vars {x:'1', y:'2'} and out '2\n';
  - `runCpp` of a hello program prints `Hi\n`;
  - `runCpp('int main(){ return x; }').compiled === false`.
  Run → FAIL. Implement → PASS. Commit `test: run every program a lesson shows`.

### Task 3: Python code steps

**Files:** Create `learn/js/python.js` and `learn/js/py-worker.js`. Modify `learn/js/lesson-run.js`, `learn/js/player.js`, `learn/css/app.css`, `learn/tests/content.test.js`, `learn/tests/programs.js`. Create `learn/tests/python.test.js`.

**Interfaces:**
- Produces:
  - `outputMatches(actual, expected)`: compares after trimming each line's end and dropping trailing empty lines.
  - `createPython({ makeWorker = defaultWorker, runLimitMs = 5000 }) → { start(): Promise<void>, run(src): Promise<{ out, error? , timedOut? }>, stop() }`.
    - `start` resolves when the worker posts `{ ready: true }` and rejects on `{ failed }` or a worker `error` event.
    - A run that exceeds `runLimitMs` terminates the worker and resolves `{ out, timedOut: true }`; the next `start` / `run` makes a new worker.
    - `defaultWorker = () => new Worker(new URL('./py-worker.js', import.meta.url))`.
    - One shared instance per page (`sharedPython()`), made only when a code step opens.
  - Worker protocol:
    - in: `{ id, src }`;
    - out: `{ ready }`, `{ failed }`, or `{ id, out, error? }`. `error` is `"Line N: Type: message"` from the traceback's last `<exec>` line.
    - Each run gets fresh globals; stdout and stderr go to `out`; stdin raises `EOFError`.
  - Step `{ type: 'code', text, starter, expect, solution, hint, fallback }`, where `fallback` is a choice / text / numeric step.
  - lesson-run:
    - `GRADED` gains `code` and `text`;
    - submit for code takes `{ out, error }`;
    - a wrong result carries `expected` (the expected output) and `reference` (the solution code);
    - `useFallback()` swaps the current code step for its fallback (same vals, attempts reset) and returns true;
    - `buildPractice` leaves `code` steps out.
  - The player's code step:
    - a textarea (Tab inserts 4 spaces; Esc then Tab leaves);
    - **Run** (shows output, no grading) and **Check** (runs, then grades);
    - a status line "Starting Python… (about 10 MB the first time)";
    - a ghost button "Answer a question instead" while starting;
    - if `start` fails, the step text says Python couldn't start here, and the fallback renders in place.

- [ ] Write `python.test.js`:
  - `outputMatches('7 5  \n\n', '7 5')` is true; `outputMatches('7 5', '75')` is false;
  - with a fake worker: `start` resolves on ready and rejects on failed;
  - a run past the limit resolves `timedOut`, terminates the worker, and the next run uses a new worker.
  Write the lesson-run tests:
  - a code step's correct and wrong submits;
  - `useFallback` makes the step a choice that grades normally;
  - `buildPractice` excludes code steps.
  Run → FAIL. Implement → PASS.
- [ ] Content checks for code steps:
  - python3 output of `solution` matches `expect`;
  - the output of `starter` does not;
  - `fallback` exists and passes the same step checks.
  Commit `feat: Python code steps that fall back to a question when Python can't start`.

### Task 4: The program view (sim kind `program`)

**Files:** Create `learn/js/program.js`. Modify `learn/js/player.js`, `learn/js/sim-state.js` (kinds), `learn/css/app.css`, `learn/tests/content.test.js`. Create `learn/tests/program.test.js`.

**Interfaces:**
- Produces:
  - `traceSim({ lang, src, frames, label = 'Run one line' }) → sim` of kind `program`:
    - a step control `n` from 0 to `frames.length − 1`;
    - `compute(c) → { src, line, vars, out, n, done }`.
  - Program sims may also give their own `controls` and `compute(ctrl, vals) → { src, line?, vars?, out }` (sliders that change values in the code).
  - `createProgram(container) → { update({ src, lang, line, vars, out }), destroy() }`. It draws:
    - the highlighted listing, with the current line marked (`aria-current`);
    - a vars table (hidden when there are none);
    - an Output console ("(nothing yet)" when empty).
  - Content checks:
    - a Python `traceSim`'s frames equal `tracePython(src)`;
    - a C++ trace's final `out` equals `runCpp(src).out`, and each frame's out is a prefix of it;
    - a slider program's `out` equals the real run at every grid point for Python (batched), and at LOW, start, HIGH and up to 5 more grid points for C++.

- [ ] Write `program.test.js`:
  - `traceSim` start state is frame 0 and `done` is true only at the last frame;
  - `validateProgram(state)` flags a line outside the source.
  Run → FAIL. Implement → PASS. Commit `feat: program view that steps through code`.

### Task 5: Python starter (`learn/subjects/py/unit1.js`)

Source: Think Python 2e: ch. 1 §1.3, ch. 2 §2.1–2.6, ch. 5 §5.1–5.6, ch. 7 §7.1–7.3, and §4.2 for `for` / `range`.
- **l1 "print and variables":**
  - explain `print`;
  - code (print a line);
  - explain assignment;
  - a sim trace of `x = 5 / y = x / x = 7 / print(x, y)` (goal: reach the end);
  - choice `asks: 'output'`;
  - code (two variables and a print);
  - text (fill the blank).
- **l2 "Maths in Python: Ohm's law":**
  - explain operators (`/` gives a float, `//`, `**`);
  - choice output of `7 / 2`;
  - a sim program with sliders V and R, printing `I = V / R` in mA rounded;
  - code (compute and print the current);
  - numeric output;
  - code (power);
  - text.
- **l3 "if and for":**
  - explain `if` / `else`;
  - a sim program with a temperature slider and an `if` / `else` (the branch that runs is highlighted; goal: make the else branch run);
  - code (if);
  - explain `for` and `range`;
  - a sim-task trace of a `for` loop (step until the total is a target);
  - code (for);
  - choice output of `range`.
- [ ] Write, run `npm test` → PASS, and visually check the program view at 375 px. Commit `feat: Python starter`.

### Task 6: C++ starter (`learn/subjects/cpp/unit1.js`)

Source: Think C++, §1.5, §2.1–2.8, §3.1–3.2, §3.5–3.11, §6.1–6.4.
- **l1 "Anatomy of a program":**
  - explain a listing of hello world;
  - text `#include <___>`;
  - choice: where does a program start;
  - sim trace (cout lines);
  - choice `asks: 'output'` (endl);
  - text `cout ___ "Hi"`;
  - choice: a `compiles: false` listing (the missing semicolon).
- **l2 "Types: int vs double":**
  - explain;
  - a sim program with sliders a and b, showing `a / b` and `a / (double) b`;
  - numeric output of int division;
  - choice: `int x = 7.9`;
  - a sim-task to make the int result 2 while the double result is 2.5;
  - text.
- **l3 "Loops and functions":**
  - explain `while` and `for`;
  - sim trace of a sum loop;
  - numeric output;
  - explain functions with a return value;
  - text `___ a * b;` (return);
  - a sim-task program with an n slider, calling `sum(n)` (pick n so it prints the target);
  - choice output.
- [ ] Write, `npm test` → PASS, visual check. Commit `feat: C++ starter`.

### Task 7: Smoke test, docs

- Smoke:
  - Python lesson l1 with real Pyodide from the CDN: type a correct program, Check → correct; then `while True: pass` → the stop message, and the next Run works.
  - A fresh context with `cdn.jsdelivr.net` blocked by `page.route` → the code step shows its fallback and the lesson finishes.
  - The C++ l1 listing shows `<iostream>` literally.
  - Play every new lesson by its default path.
  - Soon tiles 6 → 4.
- README: 14 playable subjects; Python runs in the browser where it can load and falls back to questions in the claude.ai preview. Update `index.html`'s claude:search meta.
- [ ] Run smoke twice → PASS. Commit `test: smoke covers Python and C++; docs`.

### Task 8: Fact-check

- Read each cited section and list every factual claim per lesson, with its quote and a verdict, in `docs/superpowers/factchecks/2026-12-10-stage5.md`.
- Confirm both books' licences on the books themselves.
- Fix any mismatches (each with a test if it changes an answer).
- Commit `docs: stage 5 fact-check`.
