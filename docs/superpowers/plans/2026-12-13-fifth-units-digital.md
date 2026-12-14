# Fifth Units, Stage 21 (Architecture, Embedded, Python, C++) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 5 playable in Architecture ("Pipelines & caches", ECE 3612, 5622), Embedded ("Interrupts", ECE 3612), Python ("Plotting data", ECE 3822, 1111) and C++ ("Pointers & references", ECE 1111). 12 lessons.

**Architecture:**
- **One engine addition (Task 4):** the gdb trace shows a C++ pointer by what it points at, `→ volts`, `→ codes[2]`, `nullptr`, or `→ past the end of codes`, because real addresses change from run to run. Nothing else changes in the engines.
- **Content:** Arch and Embedded use `kind: 'scene'` sims (pipeline charts, cache rows, timelines). Python and C++ use `traceSim`, `kind: 'program'` slider programs and code/text steps, every program run by CPython or g++ (gdb for traces) in the content tests.
- **Pure helpers:** each unit exports its models, and one test file per unit pins them, written first (RED).
- **Wiring:** each unit is `learn/subjects/<id>/unit5.js`, imported by `learn/subjects/<id>.js` in place of the `<id>-u5` placeholder; the subject file's top comment lists unit 5.

**Tech Stack:** vanilla ES modules, SVG, node:test, CPython, g++ and gdb, Playwright smoke. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 5: fifth units, Calculus last" (stage 21), plus Quality checks and Sources.

## Global Constraints

- **Copy and numbers:** copy Ohmie's format and subject list only, never its name, logo, art or wording. Lesson text is in our own words. No book problems; our numbers differ from these examples:
  - DIS §5.7: four stages, three instructions, 12 cycles, CPI 4. DIS §11.3–11.4: a 16-byte block holding four ints; 16-bit addresses, 128 lines, 32-byte blocks; 1,024 lines and 10 index bits; 17 tag bits.
  - Severance §2.1: L1 10 ns, L2 30 ns, memory 300 ns at 75/20/5 %; 32-bit words in a 256-bit line; a 4-KB direct-mapped cache.
  - Valvano: `FallingEdges`, `Counts`, `num = num + 1`; the 16-sample averaging filter at 1000 Hz. Eck §2.1: the 800 × 600 window. Think Python: the 'brontosaurus' histogram. cppreference: the `"Ex"` string alias.
- **No re-teaching:** Arch 1–4 have hex, adders, fetch–decode–execute, registers, memory addresses, the stack, encoding, branches; Embedded 1–4 have GPIO, pull-ups, SysTick, PWM, the ADC, UART/SPI/I2C; Python 1–4 have print, if/for, lists, functions, dictionaries, counting with `get`, files; C++ 1–4 have types, loops, functions, **reference parameters**, arrays, vectors. Build on those.
- **Never OpenStax.** Sources, all read here (scratchpad `src-r5b/`, `src-r5c/`):
  - **DIS:** Matthews, Newhall & Webb, *Dive into Systems* (`https://diveintosystems.org/book/`): §5.7 `C5-Arch/pipelining.html` (stages overlap; one instruction completes per cycle once full; latency unchanged, throughput up), §5.8 `C5-Arch/pipelining_advanced.html` (data hazards, bubbles, operand forwarding; control hazards, stalls, flushes, branch prediction), §11.3 `C11-MemHierarchy/locality.html` (temporal and spatial locality), §11.4 `C11-MemHierarchy/caching.html` (hit, miss, direct-mapped lines, offset/index/tag, conflict misses), §2.2 `C2-C_depth/pointers.html` (&, *, NULL is an invalid address, dereferencing it crashes), §2.5 `C2-C_depth/arrays.html` (the array name is the base address), §2.9.4 `C2-C_depth/advanced_pointer_arithmetic.html` (int* + 1 is four bytes on).
  - **Severance,** *High Performance Computing* (engineering LibreTexts) §2.1 "Memory": hit rate, the weighted average access time, unit stride, direct mapping by the cache size, thrashing.
  - **Valvano & Yerraballi,** *Embedded Systems Volume 1* ch. 12 `https://users.ece.utexas.edu/~valvano/Volume1/E-Book/C12_Interrupts.htm` (§12.1: trigger flags, busy-wait vs interrupt synchronization, interface latency, "the ISR should execute as fast as possible", atomic sections by saving PRIMASK, disabling, restoring; postponed, not dismissed) and ch. 6 (`volatile` forces a fresh read); **Valvano, EE445L** ch. 2 `…/EE445L/ebook/Chapter2_DigitalSampling.htm` §2.6.2 (the average of the last k samples is a low-pass filter, cut-off about f_s/2k), §2.8 (read-modify-write on a shared global is a critical section).
  - **Eck,** *Introduction to Computer Graphics* §2.1 (engineering LibreTexts): newX = newLeft + ((oldX − oldLeft)/(oldRight − oldLeft))·(newRight − newLeft); rows numbered top to bottom; round or truncate to integers. **Downey,** *Think Python 2e* (cached `book.tex`) §11.2 (a histogram is a collection of counters), §10 slices.
  - **Busbee,** *Programming Fundamentals – A Modular Structured Approach using C++* ch. 23 (23.1 address operator, 23.3 pointer data type, 23.4 indirection operator). **cppreference** (`https://en.cppreference.com/w/cpp/language/`, read from the Ubuntu `cppreference-doc-en-html` offline copy of 2017-04-09): `reference` (an alias to an existing object, must be initialized), `pointer` §Null pointers (nullptr; dereferencing a null pointer is undefined behaviour; check before use), `nullptr`.
- **Our models are said out loud:** the 5-stage pipeline's bubble rule (a result is ready 3 instructions later without forwarding), the branch penalty and branch share, the toy cache (8 lines of 64 bytes), the cost of one poll, and the interrupt start-up time.
- **Checks:** answers are computed by code. Numeric questions run 25 seeds with finite, non-zero answers. Goals are reachable and not met at the start. Sliders have at most 40 steps. Every program shown runs under CPython or g++ (-Wall -Wextra, no warnings), traces match sys.settrace or gdb. Negative numbers use "−" (U+2212).
- **Phone width:** at 320 px nothing overflows and labels don't collide.
- Commits end with the two attribution lines. Push only to `ccr-97035f9d-cl4k53`.

## Review Focus

1. **Float edges in grading:** CPI 1.03 and load 10 % are computed in integer steps (accuracy in %, time in µs × kHz), so a goal at the boundary is met exactly. Pinned in `tests/pipeline.test.js` and `tests/interrupts.test.js`.
2. **A histogram reading on the top edge:** `binOf(hi)` is the bin one past the end; the lesson's data never sits on an edge for any slider setting. Pinned in `tests/plotting.test.js`.
3. **A moving average shorter than its window:** `movingAverage(xs, k)` with k > len(xs) is empty, k = 1 returns the samples. Pinned in `tests/plotting.test.js`.
4. **Pointers the trace can't name:** a pointer one past an array shows "→ past the end of codes"; a null pointer "nullptr"; nothing shows a raw address. Pinned in `tests/programs.test.js`.
5. **A cache run longer than the cache:** the thrash case (B a whole cache size from A) gives exactly 0 % hits, and every other placement 93.75 %. Pinned in `tests/pipeline.test.js`.

---

### Task 1: Architecture unit 5, "Pipelines & caches" (`learn/subjects/arch/unit5.js`)

**Interfaces:** `cycles(n, k, piped)` = piped ? k + n − 1 : n·k; `bubbles(gap, fwd)` = fwd ? 0 : max(0, 2 − gap); `branchCPI(f, accPct, p)` = 1 + f·(100 − accPct)·p/100; `cacheRun(addrs, lines, lineBytes)` → `{ hits, misses, rate, owner }` for a direct-mapped cache; `amat(p, hit, mem)` = p·hit + (1 − p)·mem.

- **arch-u5-l1 "Pipelining":** explain (four stages F, D, E, W; without overlap n instructions take n·k cycles; DIS §5.7); sim: chart of each instruction's stages against cycles, toggle "pipelined", n 1–12 (start 2), k 3–6 (start 4), readouts total cycles, cycles per instruction; goal: pipelined, k = 5, the fewest n with CPI < 1.5 (n = 9); explain (latency stays k cycles; throughput rises to one per cycle once full); numeric (k + n − 1; k ∈ {4, 5, 6}, n ∈ {20, 50, 100}); numeric (speed-up n·k/(k + n − 1)); choice (pipelining doesn't shorten one instruction); sim-task (hidden: n for T cycles, (k, T) ∈ {(4, 14), (5, 12), (6, 15), (3, 9)}).
- **arch-u5-l2 "Hazards & stalls":** explain (a data hazard: an instruction needs a result still in the pipeline; it waits with bubbles; DIS §5.8.1); sim: I1 writes R1, gap independent instructions, then I2 reads R1; gap 0–3 (start 0), toggle forwarding, readouts bubbles, total cycles; goal: without forwarding, the fewest instructions in between that need no bubble (gap 2); explain (forwarding hands the result on from Execute, DIS); numeric (cycles with h back-to-back hazards and no forwarding: 5 + n − 1 + 2h); explain (branches: stall, or predict and flush when wrong, DIS §5.8.2; our model: 20 % branches, 3-cycle penalty); sim: CPI against accuracy 50–100 % (5, start 60); goal: the least accuracy with CPI ≤ 1.03 (95 %); numeric (1 + f(1 − a)p); choice (forwarding); sim-task (hidden: accuracy for target CPI, (f, p, CPI) ∈ {(0.25, 2, 1.1), (0.2, 3, 1.06), (0.15, 4, 1.09), (0.1, 5, 1.075)}).
- **arch-u5-l3 "Caches & hit rate":** explain (hit, miss, a miss loads a whole line, locality; DIS §11.3–11.4, Severance §2.1); sim: 64 ints in four 64-byte lines, stride 1–16 (start 1), each access a hit or miss, readout hit rate; goal: the largest stride with a hit rate ≥ 75 % (4); numeric (hit rate 1 − s·b/L, b ∈ {1, 4} bytes, L ∈ {64, 128}, s ∈ {1, 2, 4}); explain (direct-mapped: line = block mod lines; two arrays a cache size apart fight for the same lines, thrashing, Severance); sim: toy cache 8 × 64 B, A at 0, B's start 256–2048 (128, start 1024), loop alternates A[i], B[i], readout hit rate; goal: move B higher and stop the thrashing (> 90 %); numeric (average access time p·h + (1 − p)·m, p ∈ {0.9, 0.95, 0.98}, h ∈ {1, 2} ns, m ∈ {60, 80, 100} ns); choice (why a loop over an array mostly hits); sim-task (hidden: stride for hit rates {87.5, 50, 25} %).
- [ ] **Step 1: Write the failing tests** in `learn/tests/pipeline.test.js`: 'pipelined cycles' (cycles(9, 5, true) = 13, cycles(3, 4, false) = 12, cycles(1, k, true) = k); 'bubbles' (bubbles(0, false) = 2, (1, false) = 1, (2, false) = 0, (0, true) = 0); 'branch CPI is exact at 95 %' (branchCPI(0.2, 95, 3) === 1 + 0.2·5·3/100, ≤ 1.03 + 1e-12, and 90 % is above); 'unit stride hits 15 of 16' (stride 1 → 0.9375, stride 4 → 0.75, stride 16 → 0); Review Focus 5 (B at 1024 → 0, at 1152 → 0.9375); 'amat' (0.95, 1, 80 → 4.95).
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL (module missing).
- [ ] **Step 3: Build** the unit and wire `arch.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check the scenes at 320 px. Expected: all pass, nothing overflows.
- [ ] **Step 5: Commit** `feat: Architecture unit 5 (Pipelines & caches)`.

### Task 2: Embedded unit 5, "Interrupts" (`learn/subjects/emb/unit5.js`)

**Interfaces:** `pollStats(T, irq)` → `{ latency (ms), overhead (%) }` with our poll cost 0.1 ms and interrupt start-up 0.001 ms; `loadPct(tUs, fKHz)` = tUs·fKHz/10; `race(k, guarded, start)` → `{ final, expected }` for main's load/add/store with the ISR's +1 after step k.

- **emb-u5-l1 "Polling vs interrupts":** explain (busy-wait: the main loop checks a flag; an interrupt: hardware sets a trigger flag and the CPU runs the handler at once; Valvano §12.1); sim: timeline 0–20 ms with three button presses, poll period 0.5–10 ms (0.5, start 5), toggle interrupts, readouts worst-case latency, CPU spent polling; goal: latency ≤ 1 ms and polling cost < 5 % (only interrupts do both); numeric (worst-case latency = one pass of the loop, tasks we list); numeric (polling cost = 0.1 ms / T); choice (when busy-wait is the right call, Valvano); sim-task (hidden: the longest poll period for a spec of {2, 3.5, 6} ms).
- **emb-u5-l2 "Short handlers":** explain (the ISR should do its job and return; time in ISRs must be small next to the time between triggers, Valvano); sim: 1 ms timeline of ISR runs, ISR time 1–40 µs, rate 1–40 kHz (start 30 µs, 20 kHz), readout CPU load; goal: at 20 kHz the longest ISR with load ≤ 10 % (5 µs); numeric (load = t·f); explain (a request that arrives during another same-level ISR waits for it, Valvano: postponed); numeric (worst wait = the longest same-level ISR); choice (what belongs in an ISR); sim-task (hidden: longest ISR for (f, budget) ∈ {(10, 5), (25, 10), (8, 20), (40, 12)}).
- **emb-u5-l3 "Shared data":** explain (main and the ISR share `presses`; `volatile` makes the compiler read memory every time, Valvano ch. 6, ch. 12); explain (`presses = presses + 1` is load, add, store; EE445L §2.8); sim: the three steps with the ISR's +1 after step 0–3 (start 0), toggle "interrupts off during the update", readouts final count and the right count; goal: ISR in the middle (step 1 or 2) and the count still right; numeric (the lost update: c + 1); explain (save PRIMASK, disable, update, restore; a request is postponed, not lost); numeric (the worst extra delay is the longest critical section); choice (why `volatile`).
- [ ] **Step 1: Write the failing tests** in `learn/tests/interrupts.test.js`: 'polling latency is the period' (pollStats(2, false) → 2 ms, 5 %); 'interrupts' (pollStats(T, true).latency ≤ 0.01, overhead 0); 'load at the boundary' (loadPct(5, 20) === 10 exactly, loadPct(6, 20) > 10); 'a lost update' (race(1, false, 7).final = 8, expected 9; race(2, false, 7).final = 8; race(0, false, 7).final = 9; race(3, false, 7).final = 9); 'the guard' (race(1, true, 7).final = 9, race(2, true, 7).final = 9).
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL (module missing).
- [ ] **Step 3: Build** the unit and wire `emb.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check at 320 px. Expected: all pass, nothing overflows.
- [ ] **Step 5: Commit** `feat: Embedded unit 5 (Interrupts)`.

### Task 3: Python unit 5, "Plotting data" (`learn/subjects/py/unit5.js`)

**Interfaces:** `toPx(x, lo, hi, width)` = (x − lo)/(hi − lo)·width; `binOf(x, lo, w)` = Math.trunc((x − lo)/w); `histogram(xs, lo, w, n)` → counts; `movingAverage(xs, k)` → the averages of each full window (k > len → []). Program sims compute their output with these, and the content tests check it against CPython at every setting.

- **py-u5-l1 "Scaling to a chart":** explain (a reading becomes a position: (x − lo)/(hi − lo)·width, Eck §2.1); trace sim: `to_px` over three readings into 200 px, goal: two lines printed; numeric (output of `round(to_px(...))`); explain (screen rows run top to bottom, so flip y: height − …, Eck); program sim: bars of `#` scaled into 20 columns, lo 0–3 and hi 3.5–6 (0.5), goal: the axis fits the data (shortest bar empty, longest 20); code step (write the flipped `to_row`, with a fill-in fallback); choice (why flip).
- **py-u5-l2 "Binning into a histogram":** explain (count readings per range: bin = int((x − lo) / w), counts list, Think Python §11.2); trace sim of binning five readings, goal: three counted; numeric (which bin); explain (print each bin as a bar); program sim: number of bins 1–8 over readings in [2, 6), goal: we pick a shape (the busiest bin holds exactly half the readings, the fewest bins that show it); choice (a reading equal to hi lands one past the last bin: IndexError); code step (fill the counting line).
- **py-u5-l3 "Smoothing with a moving average":** explain (average the last k samples; slicing a window; EE445L §2.6.2); trace sim of k = 3 over five samples, goal: two averages printed; numeric (one window's average); explain (bigger k smooths more but lags a real change; it's a low-pass filter, cut-off about f_s/2k); program sim: k 1–6 over a noisy step, goal from the data; numeric (cut-off f_s/(2k), f_s ∈ {200, 500, 2000} Hz, k ∈ {4, 5, 8}); choice (the trade-off); sim-task (hidden: k for a given output).
- [ ] **Step 1: Write the failing tests** in `learn/tests/plotting.test.js`: 'toPx maps the ends' (toPx(lo) = 0, toPx(hi) = width, toPx(1.5, 1, 3.5, 200) = 40); 'binOf and the top edge' (binOf(2.1, 2, 1) = 0, binOf(6, 2, 1) = 4 = n, one past the end); 'histogram' (counts sum to the readings); 'movingAverage' ([4, 8, 6, 10, 2], 3 → [6, 8, 6]; k = 1 → the samples; k = 6 → []).
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL (module missing).
- [ ] **Step 3: Build** the unit (frames recorded from CPython), wire `py.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`. Expected: all pass, every program and trace checked.
- [ ] **Step 5: Commit** `feat: Python unit 5 (Plotting data)`.

### Task 4: C++ unit 5, "Pointers & references" (`learn/subjects/cpp/unit5.js`), with the pointer display

**Interfaces:** `tests/cpp_trace.py` shows a pointer as `→ name` (a shown variable), `→ a[i]` (an element of a shown array), `→ past the end of a`, `nullptr`, or `→ (somewhere else)`; a `char*` is left as gdb prints it.

- **cpp-u5-l1 "Addresses & pointers":** explain (every variable has an address; `&` gives it; `int* p = &volts;` holds it; `*p` is the variable it points to; Busbee 23.1, 23.3, 23.4, DIS §2.2; the table shows → volts because real addresses change each run); trace sim (`*p = 9` changes volts), goal volts 9; choice (what `*p = 9` does); text (`int* p = ___volts;`); numeric (output after `*p += k`); explain (two pointers to one variable).
- **cpp-u5-l2 "Pointers over arrays":** explain (an array's name is the address of element 0, DIS §2.5; `p + 1` points to the next element, four bytes on for an int, DIS §2.9.4); trace sim (p walks the array), goal p → codes[2]; numeric (output of `*(p + k)`); numeric (bytes from codes[0] to p + k for int and char); choice (`codes + 4` is one past the end); text (the loop bound `p < codes + ___`).
- **cpp-u5-l3 "References & nullptr":** explain (`int& r = a;` another name for a, must be initialized, cppreference); trace sim (`r = b;` copies b into a, r still refers to a), goal b changed after; choice (what `r = b` does); explain (a pointer may point nowhere: nullptr; dereferencing it is undefined, often a crash, DIS §2.2, cppreference; check before use); program sim (a sensor pointer set or nullptr; `readOr` returns the fallback); numeric (output of the r = b program); sim-task (hidden: choose the pointer that prints the target).
- [ ] **Step 1: Write the failing test** in `learn/tests/programs.test.js`: 'a C++ pointer shows what it points at' (traced `int v = 5; int* p = &v; int a[3] = {..}; int* q = a; q = q + 3; int* z = nullptr;` → p '→ v', q '→ a[0]' then '→ past the end of a', z 'nullptr'; no value matches /0x/).
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new test FAILS (pointers show '').
- [ ] **Step 3: Implement** the pointer text in `tests/cpp_trace.py`.
- [ ] **Step 4: Run** the test. Expected: PASS, and every earlier C++ trace unchanged.
- [ ] **Step 5: Build** the unit (frames recorded with gdb), wire `cpp.js`; run `npm --prefix learn test`. Expected: all pass.
- [ ] **Step 6: Commit** `feat: C++ unit 5 (Pointers & references), pointer display in traces`.

### Task 5: Smoke, docs, fact-check, review

- [ ] **Step 1:** `learn/tests/e2e/smoke.mjs`: `FIVE_UNITS` adds arch, emb, py, cpp; play targets for the free sims (checked with a node script first); 320 px checks for arch-u5-l1, emb-u5-l1 and cpp-u5-l2.
- [ ] **Step 2:** README and the `claude:search` meta in `learn/index.html`.
- [ ] **Step 3:** `docs/superpowers/factchecks/2026-12-13-stage21.md`: a quote for every lesson claim; fix what fails.
- [ ] **Step 4:** run the smoke on a copy (`scratchpad/tree21/learn`). Expected: "smoke: all checks passed".
- [ ] **Step 5:** commit `test: stage 21 smoke, docs and fact-check`, push, self-review, republish the preview.
