# Fourth Units, Stage 17 (Digital Logic, Architecture, Embedded, Python, C++) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 4 playable in the five digital and code subjects, matched to Temple's ECE 2612, 3612 and 1111. The units are Logic "Counters & state machines", Arch "Instruction sets", Embedded "Serial buses", Python "Dictionaries & files" and C++ "Arrays & vectors", 15 lessons in all.

**Architecture:**
- **One engine addition (Task 1):** a lesson program may carry data files, `files: { name: text }`. The test runner and the browser's Python both write them before the program runs, and the program view shows them under the listing. A traced C++ `std::vector` shows as its elements, `{4, 5, 6}`.
- **Content:** everything else uses the existing engines. Logic uses sequential logic sims (D flip-flops on one clock input). Arch and Embedded use scene sims. Python and C++ use `traceSim`, slider programs and code/text steps.
- **Wiring:** each unit is `learn/subjects/<id>/unit4.js`, imported by `learn/subjects/<id>.js` in place of the `<id>-u4` placeholder. The subject file's top comment lists unit 4.

**Tech Stack:** vanilla ES modules, SVG, node:test, CPython, g++ and gdb in the content tests, Playwright smoke. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 4: fourth units, matched to Temple ECE" (stage 17), plus Quality checks and Sources.

## Global Constraints

- **Copy and numbers:** copy Ohmie's format and subject list only, never its name, logo, art or wording. Lesson text is in our own words. No book problems; our examples differ from the books':
  - LIEC Vol. IV ch. 11's state machine is a one-pulse-per-press button circuit (ours is a "held for two clocks" detector);
  - DIS Table 1 (ARM64 operands) uses x0 = 0x804, memory 0xCA… (ours uses base 0x2000 and our own values);
  - Think C++ ch. 10 fills `count` with 7, 14, 1, −60 (ours are ADC samples);
  - Think Python ch. 11 counts the letters of "brontosaurus" (ours counts resistor values).
- **Lesson shape:** every lesson has 5–9 steps, at least one sim or sim-task, and `sources` citing the sections it uses. A teaching simplification is said out loud: the 16-bit instruction format is ours (real ARM instructions are 32 bits), and the I2C bus addresses are made up.
- **No re-teaching:** a fourth unit doesn't re-teach units 1–3 (D flip-flops and dividing by 2, hex and two's complement, registers and the stack, GPIO and pull-ups, timers and PWM, lists and loops, functions, by-reference parameters).
- **Sources,** all readable here (never OpenStax; greenteapress.com resets here, so Think Python/Think C++ are read from the cached copies):
  - **Kuphaldt, LIEC Vol. IV ch. 11** `https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/DIGI_11.html`: "Binary count sequence" (each bit halves the frequency), "Synchronous counters" (one shared clock; a bit toggles when all lower bits are 1), "Finite State Machines" (state diagram; Moore: output from the state only).
  - **Kuphaldt, ModEL** `https://www.ibiblio.org/kuphaldt/socratic/model/`: `mod_counter.pdf`, `mod_fsm.pdf`, `mod_assembly.pdf` (opcodes in hex, a loop that counts), `mod_spi.pdf`, `mod_serialcomm.pdf` §3.8 (channel arbitration). Section names are confirmed at fact-check.
  - **Valvano, EE445L e-book ch. 3** `https://users.ece.utexas.edu/~valvano/EE445L/ebook/Chapter3_HumanInterfaces.htm`: §3.1.2 UART, §3.1.3 SPI, §3.1.4 I2C (open drain, wired-AND; START, 7-bit address + direction bit, ACK on the 9th clock by the matching slave, NACK = SDA left high; 100/400 kbps; pull-ups).
  - **Valvano & Yerraballi, Volume 1** `https://users.ece.utexas.edu/~valvano/Volume1/E-Book/`: `C11_SerialInterface.htm` (UART frame, baud, bandwidth), `C10_FiniteStateMachines.htm` (Moore FSM).
  - **Dive into Systems** `https://diveintosystems.org/book/`: §5.6 `C5-Arch/instrexec.html` (opcode in the high bits, two source registers and a destination), §9.1 `C9-ARM64/basics.html` (constant, register and memory operand forms, Table 1), §9.4 `C9-ARM64/conditional_control_loops.html` and `C9-ARM64/loops.html` (cmp, conditional branch, loops), §1.5 C arrays (no bounds checking; confirm page name).
  - **Downey, Think Python 2e** (cached `book.tex`): ch. 11 §11.1 "A dictionary is a mapping", §11.2 "Dictionary as a collection of counters", §11.3 "Looping and dictionaries"; ch. 9 §9.1 "Reading word lists" (`open`, `for line in fin`, `strip`); ch. 14 §14.3 "Reading and writing".
  - **Downey, Think C++ 1.1.2** (cached text): ch. 10 "Vectors" (§10.1 accessing elements, §10.3 for loops, §10.4 size(), §10.5 push_back, §10.7 statistics).
- **Checks:** answers are computed by code. Numeric questions run 25 seeds with finite, non-zero answers. Goals are reachable and not met at the start. Sliders have at most 40 steps. Every program shown runs under CPython or g++ (with gdb for traces) in the content tests. Negative numbers use "−" (U+2212).
- **Phone width:** at 320 px nothing overflows, and labels don't collide.

## Review Focus

1. **A program whose file is missing or empty:** the runner reports `FileNotFoundError` as a normal program error (no crash), and an empty file gives the program's own result. Pinned in `tests/programs.test.js` (Task 1).
2. **A counter powered up in a state it never counts through** (the mod-3 counter at 11, the Moore machine at 11): the next clock edge lands in a counted state. Pinned in `tests/counters.test.js` (Task 2).
3. **The loop interpreter at the slider's ends:** it halts for every loop count on the slider, the step slider never runs past the end, and every readout is finite. Pinned in `tests/isa.test.js` (Task 3).
4. **UART bytes 0x00 and 0x7F at the top baud:** exactly 10 bit cells, start low, stop high, finite readouts. Pinned in `tests/serial.test.js` (Task 4).
5. **An I2C address no device answers** (0x00 and 0x7F, read and write): NACK, and the first byte still equals 2·address + R/W. Pinned in `tests/serial.test.js` (Task 4).

---

### Task 1: Data files for programs, vectors in C++ traces

**Files:** `learn/tests/py_runner.py`, `learn/tests/programs.js`, `learn/tests/cpp_trace.py`, `learn/tests/content.test.js` (pass a step's files on), `learn/js/python.js`, `learn/js/program.js`, `learn/js/player.js` or wherever code steps call `run` (pass `step.files`), `learn/styles.css`. Tests: `learn/tests/programs.test.js`, `learn/tests/program.test.js`, `learn/tests/python.test.js`.

**Interfaces:**
- Produces `runPython(src, files?)`, `tracePython(src, files?)` (and the `…Many` forms taking `[{ src, files }]` or strings). Results are cached by `JSON.stringify([src, files ?? null])`. `py_runner.py` accepts each item as a string or `{ "src", "files" }` and runs it in a fresh temporary directory holding those files.
- Produces `createPython().run(src, { files })`: the worker writes each file with `pyodide.FS.writeFile(name, text)` into its working directory before running.
- Produces program state `files?: { [name]: text }` (traceSim passes `files` through to every state). `validateProgram` requires `files`, when present, to map names to strings. The program view shows each file as a caption `name` and a `<pre class="prog-file">`.
- Produces in `cpp_trace.py`: a value whose text starts `std::vector of length N, capacity M = ` shows as the rest (`{4, 5, 6}`); an empty vector shows `{}`.

- [ ] **Step 1: Write the failing tests**
  - `programs.test.js` 'a Python program reads the files it is given': `runPython("print(open('v.txt').read().split())", { 'v.txt': '1.5\n2\n' }).out === "['1.5', '2']\n"`.
  - 'a missing file is an ordinary program error': `runPython("open('nope.txt')").error` matches `/^Line 1: FileNotFoundError/`.
  - 'a traced program sees its files': the last frame of `tracePython("n = len(open('v.txt').readlines())", { 'v.txt': 'a\nb\n' })` has `vars.n === '2'`.
  - 'a C++ vector is traced as its elements': some frame of `traceCpp(<push_back 4, 5, 6 program>)` has `vars.v === '{4, 5, 6}'`, and one has `'{}'` before the first push.
  - `program.test.js` 'validateProgram checks files': `{…, files: { 'a.txt': 3 }}` gives a problem; `{ 'a.txt': 'x' }` gives none.
  - `python.test.js` 'run sends the files to the worker': with a fake worker, `run('print(1)', { files: { 'a.txt': 'x' } })` posts a message whose `files` equals `{ 'a.txt': 'x' }`.
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the six new tests FAIL (files ignored; vector text has the `std::vector of length` prefix).
- [ ] **Step 3: Implement** the Interfaces above. In `content.test.js`, every place that runs or traces a lesson program passes the program's or step's `files`.
- [ ] **Step 4: Run** `npm --prefix learn test`. Expected: all pass.
- [ ] **Step 5: Commit** `feat: data files for lesson programs; vectors in C++ traces`.

### Task 2: Digital Logic unit 4, "Counters & state machines" (`learn/subjects/logic/unit4.js`)

**Interfaces:**
- Produces `counter2(q1 = 0, q0 = 0)`: sequential; input `CLK`; gates `N = not(F0)`, `X = xor(F1, F0)`, `F0 = dff(N, CLK)`, `F1 = dff(X, CLK)`; outputs Q1, Q0.
- Produces `mod3(q1 = 0, q0 = 0)`: `Z = nor(F1, F0)`, `F0 = dff(Z, CLK)`, `F1 = dff(F0, CLK)`; counts 00 → 01 → 10 → 00; from 11 it goes to 10.
- Produces `heldMachine(q1 = 0, q0 = 0)`: inputs `X`, `CLK`; `O = or(F1, F0)`, `Z = nor(F1, F0)`, `A1 = and(X, O)`, `A0 = and(X, Z)`, `F1 = dff(A1, CLK)`, `F0 = dff(A0, CLK)`; outputs Q1, Q0 and `held` from F1. States IDLE 00, ONE 01, HELD 10; X = 0 sends any state to IDLE; from 11 with X = 1 it goes to HELD.
- Produces `flipFlopsFor(n)` = ⌈log₂ n⌉ and `modOut(fClk, n)` = fClk / n.

- [ ] **Step 1: Write the failing tests** in `learn/tests/counters.test.js`:
  - 'the 2-bit counter counts 0 1 2 3 0': clock `counter2()` with `evaluate` (CLK 0 → 1 → 0 per pulse); the counts are `[1, 2, 3, 0]`.
  - 'the mod-3 counter counts 0 1 2 0, and 3 goes to 2'.
  - 'the Moore machine needs two clocks of X = 1': X sequences 1,1 → HELD; 1,0 → IDLE; 1,1,1 stays HELD; from 11 with X = 1 → HELD, with X = 0 → IDLE. `held` is 1 only in HELD.
  - 'flip-flops for mod-N': `flipFlopsFor` gives 1, 2, 2, 3, 4, 4 for 2, 3, 4, 5, 10, 16.
  - All three circuits pass `validateLogic`.
- [ ] **Step 2: Run** `node --test learn/tests/counters.test.js`. Expected: FAIL, module not found.
- [ ] **Step 3: Write the unit.** Lessons (ids `logic-u4-l1..l3`):
  - **l1 "Binary counters":** the count table; a waveform scene of Q0, Q1, Q2 under a clock (each bit half the frequency of the one before); `counter2` sim, goal count 3 (Q1 = Q0 = 1); why every flip-flop shares one clock (no ripple); numeric: highest count of an n-bit counter, 2ⁿ − 1 (n 3–8); numeric: frequency of bit k from f_clk.
  - **l2 "Mod-N counters":** `mod3` sim, goal count 2 then back to 0 (a sim-task: reach a given count); why 11 never shows; a scene sim with N 2–16 and a 48 kHz clock, readouts flip-flops and output frequency, goal 4 kHz (N = 12); numeric ⌈log₂ N⌉.
  - **l3 "A Moore state machine":** the state diagram as a scene (three circles, output under each name, arrows labelled X); `heldMachine` sim, goal `held` on; choice: a Moore output depends only on the state; sim-task: reach a given state; numeric: flip-flops for k states.
  - Wire it in `learn/subjects/logic.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`. Expected: all pass (content, wording, 25 seeds).
- [ ] **Step 5:** Screenshot every sim at 320 px (`shots.mjs`); fix overlaps. **Commit** `feat: Digital Logic unit 4 (Counters & state machines)`.

### Task 3: Architecture unit 4, "Instruction sets" (`learn/subjects/arch/unit4.js`)

**Interfaces:**
- Produces `encode({ op, rd, rs, rt })` = op·2¹² + rd·2⁸ + rs·2⁴ + rt (each field 0–15) and `decode(word)` → `{ op, rd, rs, rt }`. Opcode table `OPS = { 1: 'ADD', 2: 'SUB', 3: 'AND', 4: 'OR' }` (our teaching format, after DIS §5.6).
- Produces `operand(mode, { x0, x1, imm, mem })` → `{ ea, value }` for modes `'#imm'`, `'reg'`, `'[x0]'`, `'[x0, #imm]'`, `'[x0, x1, lsl #2]'` (`ea` is null for the first two). Base `x0 = 0x2000`, words 4 bytes apart.
- Produces `runLoop(n)` → array of states `{ pc, w0, w1, line }`, one per instruction run, for the listing `mov w0, #0` / `mov w1, #n` / `loop: add w0, w0, w1` / `sub w1, w1, #1` / `cmp w1, #0` / `b.gt loop` / `ret` at addresses 0x400, 0x404, …; it ends at `ret`.

- [ ] **Step 1: Write the failing tests** in `learn/tests/isa.test.js`:
  - 'encode and decode are inverse' for 50 seeded field sets; `encode({op:1, rd:3, rs:1, rt:2})` = 0x1312.
  - 'each addressing mode finds its operand': with x0 = 0x2000, x1 = 3 and our memory, `[x0, x1, lsl #2]` has ea 0x200C; `[x0, #8]` ea 0x2008.
  - 'the loop runs its body n times and halts': for n = 1..12, the last state is at `ret`, w0 = n(n+1)/2, w1 = 0, the body line runs n times, and every state is finite.
- [ ] **Step 2: Run** `node --test learn/tests/isa.test.js`. Expected: FAIL, module not found.
- [ ] **Step 3: Write the unit.** Lessons:
  - **l1 "Opcodes and encoding":** the 16-bit format (ours, like DIS's example; real ARM words are 32 bits); a scene sim with sliders op, rd, rs, rt (0–15) showing the bits coloured by field and the word in hex; goal ADD R3, R1, R2 = 0x1312; numeric: opcodes with k bits (2ᵏ); sim-task: encode a seeded instruction; numeric: decode a field from a seeded hex word.
  - **l2 "Addressing modes":** constant, register, and memory forms (DIS §9.1); a scene with registers and a memory table, a mode slider 0–4 and an offset slider; readouts effective address and value; goal: load the value at 0x2008 with `[x0, #8]`; numeric: effective address of `[x0, x1, lsl #2]` (seeded x1).
  - **l3 "Branches and loops":** cmp and b.gt (DIS §9.4); a scene with the listing, a PC arrow and a step slider over `runLoop(5)` (readouts w0, w1, PC); goal: the step where the loop exits; numeric: final w0 for a seeded n; choice: what b.gt tests; numeric: body runs.
  - Wire it in `learn/subjects/arch.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`. Expected: all pass.
- [ ] **Step 5:** Screenshots at 320 px; **commit** `feat: Architecture unit 4 (Instruction sets)`.

### Task 4: Embedded unit 4, "Serial buses" (`learn/subjects/emb/unit4.js`)

**Interfaces:**
- Produces `uartFrame(byte)` → 10 bits `[0, b0, …, b7, 1]` (LSB first) and `frameTime(baud, bytes = 1)` = 10·bytes/baud.
- Produces `spiShift(m, s, clocks, selected = true)` → `{ m, s }` after `clocks` pulses (0–8), MSB first: each pulse, the master's MSB goes into the slave's LSB and the slave's MSB into the master's LSB; unselected, nothing moves.
- Produces `i2cAddress(addr, read)` → `{ first: 2·addr + read, bits: 9-element SDA list (7 address bits MSB first, R/W, ACK slot), ack }` for a bus with devices at 0x3C, 0x48 and 0x68 (made up for the lesson); `ack` is true only for those.
- Produces `wiredAnd(pulls)` → 1 when no device pulls low, else 0.

- [ ] **Step 1: Write the failing tests** in `learn/tests/serial.test.js`:
  - 'a UART frame is start, 8 bits LSB first, stop' for 0x00, 0x4B, 0x7F; `frameTime(9600)` ≈ 1.0417 ms.
  - 'SPI swaps the two bytes in 8 clocks' for 30 seeded pairs; after 4 clocks of 0xA5/0x3C the master holds 0x53; unselected, nothing changes.
  - 'I2C: the first byte is 2·address + R/W, and only real devices ACK' (0x00, 0x3C, 0x48, 0x68, 0x7F, read and write).
  - 'the bus is low if any device pulls it low' for all 8 combinations of 3 devices.
- [ ] **Step 2: Run** `node --test learn/tests/serial.test.js`. Expected: FAIL, module not found.
- [ ] **Step 3: Write the unit.** Lessons:
  - **l1 "UART framing and baud":** the idle-high line, start bit, 8 data bits LSB first, stop bit (Valvano C11, §3.1.2); a scene sim with two hex-digit sliders (high 0–7, low 0–15) and a baud slider 2400–96000 in 2400 steps, drawing the frame; readouts bit time, frame time, bytes per second; goal 'K' (0x4B) at 9600; numeric: time for a seeded message; numeric: bytes per second = baud/10.
  - **l2 "SPI":** SCLK, MOSI, MISO and an active-low chip select (§3.1.3, `mod_spi`); a scene sim of the two shift registers with a 'chip select low' toggle and a clocks slider 0–8; goal: the bytes swapped; numeric: wires for N slaves (3 + N); numeric: transfer time at a seeded clock.
  - **l3 "I2C addresses and acknowledge":** open drain and pull-ups (a wired-AND scene with three device toggles); the address frame scene with hex-digit sliders and a read toggle, SDA drawn over nine clocks with the ACK slot; goal: read from the sensor at 0x48 (first byte 0x91); sim-task: address a seeded device; numeric: the first byte; choice: what a NACK means.
  - Wire it in `learn/subjects/emb.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`. Expected: all pass.
- [ ] **Step 5:** Screenshots at 320 px; **commit** `feat: Embedded unit 4 (Serial buses)`.

### Task 5: Python unit 4, "Dictionaries & files" (`learn/subjects/py/unit4.js`)

**Interfaces:** consumes Task 1's `files` on traceSim programs and code steps.

- [ ] **Step 1: Write the failing test:** add `'py-u4-l3'` to the content test's list of lessons that must show a program with `files` (a one-line check that the lesson's sims include a state with `files`). Run `npm --prefix learn test`. Expected: FAIL (lesson missing).
- [ ] **Step 2: Write the unit.** Every program is our own; traces are recorded from CPython (the content test re-derives them):
  - **l1 "Dictionaries":** a parts dictionary `{'R1': 220, 'R2': 1000}`; look up, add, `in`, `len`; a trace sim; choice: what a missing key raises (`KeyError`); a code step adding a key (with a text fallback); numeric from a seeded dictionary.
  - **l2 "Counting with a dictionary":** count resistor values in a list with `counts[r] = counts.get(r, 0) + 1`; a trace sim; looping over keys; a code step; a sim-task (a slider program: which value appears most for a seeded list).
  - **l3 "Reading a data file":** `volts.txt` (one reading per line); `fin = open('volts.txt')`, `for line in fin`, `float(line)`, a running total and count; a trace sim with the file shown; then a CSV line `time,volts` split with `split(',')`; a code step: print the largest reading (its `files` holds the data); numeric: the mean of a seeded file.
  - Wire it in `learn/subjects/py.js`.
- [ ] **Step 3: Run** `npm --prefix learn test`. Expected: all pass, including the CPython runs and traces.
- [ ] **Step 4:** Screenshots at 320 px; **commit** `feat: Python unit 4 (Dictionaries & files)`.

### Task 6: C++ unit 4, "Arrays & vectors" (`learn/subjects/cpp/unit4.js`)

**Interfaces:** consumes Task 1's vector trace text.

- [ ] **Step 1: Write the failing test:** add `'cpp-u4-l2'` to a content-test check that some traced frame shows a vector as `{…}`. Run. Expected: FAIL (lesson missing).
- [ ] **Step 2: Write the unit.** Every program compiles with `-Wall -Wextra` without warnings and is traced by gdb:
  - **l1 "Arrays":** `double samples[4] = {…}`; indices from 0; a loop summing them; a trace sim; choice: C and C++ don't check an index against the array's length (DIS §1.5); numeric: the element at a seeded index.
  - **l2 "std::vector":** `std::vector<int> counts(4, 0)`; `push_back`, `size()`; a trace sim (vectors shown as `{…}`); choice: why a vector over an array (it grows); text step: fill in `push_back`.
  - **l3 "Looping over samples":** an ADC sample vector; mean, maximum, and a count above a threshold; a slider program (threshold slider, the printed count updates); goal: a threshold that counts exactly 3 samples; numeric: the mean of seeded samples; sim-task.
  - Wire it in `learn/subjects/cpp.js`.
- [ ] **Step 3: Run** `npm --prefix learn test`. Expected: all pass.
- [ ] **Step 4:** Screenshots at 320 px; **commit** `feat: C++ unit 4 (Arrays & vectors)`.

### Task 7: Smoke, docs, fact-check, review, push, preview

- [ ] **Step 1:** `learn/tests/e2e/smoke.mjs`: add the five subjects to `FOUR_UNITS`; a stage-17 section that plays every new lesson's sims to their goals; unit-4 cards hold 3 lessons; `#practice-<id>-u4` works; 320 px checks for counter, encoding, uart, py file program (`.prog-file` visible), and the C++ vector trace.
- [ ] **Step 2:** README fourth-unit sentence and the `index.html` claude:search meta gain the stage 17 topics.
- [ ] **Step 3:** Fact-check every lesson against its sources into `docs/superpowers/factchecks/2026-12-13-stage17.md`; quote each claim's source line.
- [ ] **Step 4:** Run the smoke in the background on a copy of the tree. Expected: "smoke: all checks passed".
- [ ] **Step 5:** Self-review the whole stage (no subagent tool), update the ledger, commit, push, and republish the preview.
