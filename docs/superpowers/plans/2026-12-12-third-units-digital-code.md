# Third Units, Stage 12 (Digital Logic, Architecture, Embedded, Python, C++) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 3 playable in Digital Logic ("Latches & flip-flops", ECE 2612), Computer Architecture ("Registers & memory", ECE 3612), Embedded Systems ("Analog input", ECE 3612), Python ("Functions", ECE 1111/3822) and C++ ("Functions", ECE 1111). 15 lessons.

**Architecture:**
- One engine change: **sequential logic**. A logic circuit marked `sequential: true` may have feedback loops and a `dff` (rising-edge D flip-flop) part. `evaluate(circuit, ctrl, prev)` settles from the previous state, the player passes its last state in, and a wire whose source is to the right of its pin is routed as a loop. Combinational circuits behave exactly as before.
- Everything else is content on the existing engines (logic, scene, program, code steps).
- Each unit is `learn/subjects/<id>/unit3.js`, imported by `learn/subjects/<id>.js` in place of the `<id>-u3` placeholder; each subject file's top comment becomes "Units 1 (…), 2 (…) and 3 (…) are playable; later units are "Coming soon"."

**Tech Stack:** vanilla ES modules, SVG, node:test, Playwright smoke, python3 for the code-step checks. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 3: third units, matched to Temple ECE" (stage 12), plus Quality checks and Sources.

## Global Constraints

- Copy Ohmie's format and subject list only; never its name, logo, art or wording. Lesson text is our own words. No problems copied from the books: numbers differ from their worked examples (checked at fact-check, ledgered if moved).
- Every lesson has 5–9 steps, at least one sim or sim-task, and `sources` citing the sections it uses. Simplifications are said out loud.
- A third unit doesn't re-teach units 1–2.
- Sources, all readable here (downloaded to the scratchpad, `src-stage12/`, and earlier stages):
  - Kuphaldt, *Lessons In Electric Circuits*, Vol. IV (Digital), `https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/`: ch. 10 `DIGI_10.html` (Digital logic with feedback, The S-R latch, The gated S-R latch, The D latch, Edge-triggered latches: Flip-Flops); ch. 11 `DIGI_11.html` (Binary count sequence, Asynchronous counters: toggling as frequency division); ch. 13 `DIGI_13.html` (Practical considerations of ADC circuits); ch. 15 `DIGI_15.html` (Digital memory terms and concepts).
  - Matthews, Newhall & Webb, *Dive into Systems*, `https://diveintosystems.org/book/`: §5.4 storage circuits `C5-Arch/storagecircs.html` (RS latch, gated D latch, CPU register, register file); §7.5 functions `C7-x86_64/functions.html` (the stack, push/pop, call/ret); §2.1 scope and memory `C2-C_depth/scope_memory.html`; §1.3 functions `C1-C_intro/functions.html` (pass by value).
  - Valvano & Yerraballi, *Embedded Systems: Introduction to Arm Cortex-M Microcontrollers*, ch. 14 `https://users.ece.utexas.edu/~valvano/Volume1/E-Book/C14_ADCdataAcquisition.htm` (14.1 data acquisition, 14.2 the ADC: precision, range, resolution, "Range = Precision × Resolution"; 14.4 Nyquist Theorem, f_s > 2f).
  - Downey, *Think Python* (2nd ed.), ch. 3 Functions and ch. 6 Fruitful functions (from the book's LaTeX source in `src-stage8/tp2src`).
  - Downey, *Think C++* (1.1.2), `https://greenteapress.com/thinkcpp/thinkCScpp.pdf`: ch. 3 Function, ch. 5 Fruitful functions, and its call-by-reference section (find the section at fact-check).
- Answers are computed by code. Numeric questions run 25 seeds with finite, non-zero answers; goals are reachable and not met at the start; sliders have at most 40 steps; readouts return finite numbers. For a sequential logic sim, "reachable" means by single input flips from the start (Task 1).
- Phone width 320 px: nothing overflows.
- Code steps: the reference solution's output matches `expect`, the starter's doesn't, and the fallback is a sound question (existing `checkCode`).

## Review Focus

1. **A latch at its invalid input** (S = R = 1 on the NOR latch, then one input released): settles to a valid state, never throws, never flickers. Pinned in `tests/logic.test.js` (Task 1).
2. **A flip-flop's clock held high while D changes:** Q must not follow D (it is edge-triggered, not a latch). Pinned in `tests/logic.test.js` (Task 1).
3. **Feedback wires at 320 px:** the loop route never runs through a gate body (its channel row is clear of every gate in its columns). Pinned in `tests/logic.test.js` (Task 1).
4. **A combinational circuit is unchanged:** every existing logic lesson evaluates identically with and without a `prev` state. Pinned in `tests/logic.test.js` (Task 1).
5. **The ADC at full scale:** V_in = V_ref gives 2ⁿ − 1, not 2ⁿ. Pinned in `tests/adc.test.js` (Task 4).

---

### Task 1: Sequential logic

**Files:** Modify `learn/js/logic.js`, `learn/js/sim-state.js`, `learn/js/player.js`, `learn/tests/content.test.js`, `learn/tests/e2e/smoke.mjs`; Test `learn/tests/logic.test.js`.

**Interfaces:**
- Produces: circuit flag `sequential: true`; gate field `init: 0 | 1` (start value); gate type `'dff'` with `in: [D, CLK]` (CLK must be an input), output Q; gate field `loop: [row | null per input]` (the channel row for a feedback wire); `evaluate(circuit, ctrl = {}, prev = null)`; `simState(sim, ctrl, vals, prev)`; `sequentialReach(sim, vals, check)` in `tests/content.test.js`; smoke target `{ pad: '<input id>' }`.

- [ ] Tests first (RED), in `tests/logic.test.js`:
  - NOR latch `{ sequential: true }` with `Q = nor(R, Qn)` (init 0), `Qn = nor(S, Q)` (init 1): from the start Q = 0; S → 1 gives Q = 1; S → 0 keeps Q = 1 (memory); R → 1 gives Q = 0; S = R = 1 gives Q = Qn = 0; releasing R first gives Q = 1, and no call throws.
  - `dff`: Q starts at its init; a 0→1 CLK edge copies D; D changing while CLK stays 1 leaves Q alone; a 1→0 edge leaves Q alone.
  - Toggle: `dff(D = not(Q), CLK)`: four rising edges give Q = 1, 0, 1, 0.
  - `validateLogic` rejects a `dff` or a loop in a circuit without `sequential: true` and accepts both with it.
  - Every existing logic sim in the catalog evaluates the same with `prev` = its own start state as with none.
  - `wireRoutes` for the NOR latch: every feedback route has 6 points and its channel y differs from both gates' rows by at least 10.
- [ ] Implement:
  - `evaluate`: non-sequential unchanged. Sequential: inputs from ctrl; each gate starts at `prev?.[id] ?? init ?? 0`; each `dff` first takes `prev[D]` if `prev[CLK] === 0` and CLK is now 1, else keeps its start value; then repeat in-order passes over the other gates until a pass changes nothing (at most 2·gates + 2 passes, else throw `no stable state`).
  - `validateLogic`: `dff` and `init`/`loop` checks as above; loops only when sequential; a sequential circuit may not have a truth `table` (checked in content.test).
  - Drawing: `dff` is a box with "D", a clock triangle and "Q"; a feedback route goes right 8 from the source, vertical to the channel (the `loop` row, else midway ±5), left to 10 + 8k before the pin, vertical to the pin, right into it.
  - `simState` passes `prev` to `evaluate`; the player passes its last logic state.
  - `content.test.js`: for a sequential sim, breadth-first search over single input flips from the start state decides "reachable"; a sequential sim with `table` fails.
  - smoke `playStep`: in the switch branch, click `{ pad }` targets in order (checking the goal after each) before the Gray-code walk.
- [ ] `npm test` green. Commit `feat: sequential logic (latches, D flip-flops, feedback wires)`.

### Task 2: Digital Logic unit 3 (`logic-u3`, "Latches & flip-flops")

Sources: LIEC IV ch. 10 (all five sections named above), ch. 11 "Asynchronous counters"; DIS §5.4 (RS latch, gated D latch).

- **logic-u3-l1 "The SR latch":** explain + figure (two cross-coupled NORs: feedback is what remembers); sim (NOR latch, pads S and R; goal Q = 1 with S = R = 0); choice (S = R = 0 holds the last value); choice (S = R = 1 is invalid: Q and Q̄ both 0); explain (a NAND latch has active-low inputs S̄, R̄, resting at 1); sim-task (NAND latch, start S̄ = R̄ = 1, Q = 0: store a 1, so Q = 1 with both inputs back at 1).
- **logic-u3-l2 "The D latch":** explain + figure (gate the SR latch with an enable E and feed it D and NOT D, so S = R = 1 can't happen); sim (pads D, E; goal Q = 1 with E = 0 and D = 0: a stored 1); choice (E = 1: Q follows D, "transparent"); choice (why the D latch has no invalid state); numeric (an n-bit register of D latches holds 2ⁿ values, n ∈ {4, 8, 16}); sim-task (start Q = 1: store a 0 and leave D at 1).
- **logic-u3-l3 "Flip-flops and dividing by 2":** explain (edge-triggered: samples D only as CLK rises); sim (dff, pads D and CLK; goal Q = 1 with D = 0); choice (D changing while CLK is high does nothing); explain + figure (toggle: D = NOT Q, each rising edge flips Q, so Q runs at half the clock frequency); sim (toggle, pad CLK; goal Q = 1 with CLK = 0); numeric (n toggling stages divide f by 2ⁿ: f ∈ {1 MHz, 16 MHz, 32.768 kHz}, n ∈ {1, 2, 3, 4}); choice (Verilog: `always @(posedge clk) q <= d;` describes a D flip-flop); sim-task (dff starting Q = 1: store a 0 and leave D at 1).
- [ ] Build, wire `logic.js`, `npm test`, 320 px look at each sim. Commit `feat: Digital Logic unit 3 (Latches & flip-flops)`.

### Task 3: Computer Architecture unit 3 (`arch-u3`, "Registers & memory")

Sources: DIS §5.4 (CPU register, register file), §7.5 (stack, push/pop, call/ret); LIEC IV ch. 15 "Digital memory terms and concepts".

- **arch-u3-l1 "Registers":** explain (a register is flip-flops sharing one clock); sim (sequential logic: two dffs, pads D1, D0, CLK, outputs Q1, Q0; goal Q1 Q0 = 1 0 with D1 D0 = 0 1); choice (a register loads only on the clock edge); numeric (bits to name one of N registers: N ∈ {8, 16, 32} → log₂N); numeric (values an n-bit register holds, n ∈ {8, 16, 32}); sim-task (load 0 1 and leave D1 D0 at 1 0).
- **arch-u3-l2 "Memory addresses":** scene: 16 cells with fixed contents, an address slider 0–15, the 4 address bits lit, the selected cell highlighted; readouts address (hex shown in text), data. Explain (memory is numbered cells; n address lines pick one of 2ⁿ); sim (goal: read the cell holding a given value); numeric (address lines for N bytes, N ∈ {1 KiB, 2 KiB, 64 KiB}); numeric (highest address with n lines, as a decimal number, n ∈ {8, 10, 12}); choice (why addresses are written in hex); sim-task (set the address to a given hex value).
- **arch-u3-l3 "The stack":** scene: a fixed program of pushes and pops stepped with a step button; the stack drawn growing toward lower addresses with SP marked; readouts SP (as a decimal address), top value, depth. Explain (LIFO; SP points at the top; push moves SP down, pop moves it up, as x86-64 does by 8 bytes); sim (goal: step to where the stack is 3 deep for the first time); choice (LIFO); numeric (SP after k pushes of 8-byte values from a start address, k ∈ {2, 3, 5}); choice (`call` pushes the return address, `ret` pops it); sim-task (step until the top value is a given value).
- [ ] Build, wire `arch.js`, `npm test`, 320 px look. Commit `feat: Computer Architecture unit 3 (Registers & memory)`.

### Task 4: Embedded Systems unit 3 (`emb-u3`, "Analog input")

**Interfaces:** Exports `adcCode(vin, n, vref)` = min(2ⁿ − 1, floor(vin·2ⁿ/vref)) and `alias(f, fs)` = |f − fs·round(f/fs)| for `tests/adc.test.js` (Review Focus 5: `adcCode(3.3, 10, 3.3)` = 1023).

Sources: Valvano ch. 14 (14.1, 14.2, 14.4); LIEC IV ch. 13 "Practical considerations of ADC circuits".

- **emb-u3-l1 "ADC resolution":** scene: the staircase of a 3-bit ADC over 0–3.3 V with the input as a dot, input slider 0–3.3 V in 0.1 V steps; readouts code, resolution. Explain (an n-bit ADC has 2ⁿ codes; resolution = range/2ⁿ, Valvano's "Range = Precision × Resolution"); sim (goal: code 5); numeric (resolution, n ∈ {8, 10, 12}, V_ref ∈ {3.3, 5} V); numeric (code for V_in on a 10-bit, 5 V ADC, V_in ∈ {1.2, 2.5, 4.1} V); choice (more bits = finer steps, not a bigger range); sim-task (code 3 or 6).
- **emb-u3-l2 "Reading a sensor":** a slide-pot position sensor, 0–2 cm mapped to 0–3.3 V, into a 12-bit ADC (Valvano's data-acquisition example, our numbers); scene: the slider position → voltage → code chain; readouts voltage, code, position back from the code. Explain; sim (goal: code within 1 % of 2048); numeric (code → position, code ∈ {1024, 2867, 3500}); numeric (position resolution = 2 cm/4096); choice (noise usually limits resolution before the bits do, Valvano); sim-task (position to a given code).
- **emb-u3-l3 "Sampling rate":** scene: a sine of frequency f (slider 100–1900 Hz, step 100) sampled at f_s = 2 kHz, dots at the samples, and the slowest sine through the dots dashed; readouts f, apparent frequency. Explain (Nyquist: f_s > 2f, Valvano 14.4); sim (goal: apparent ≠ f, i.e. aliasing, at f = 1500 Hz shows 500 Hz); numeric (minimum f_s for f ∈ {440 Hz, 1 kHz, 3.4 kHz}); numeric (alias of f at f_s, a few cases); choice (an anti-alias low-pass filter goes before the ADC, LIEC IV ch. 13); sim-task (find the f that aliases to a given apparent frequency).
- [ ] Test `tests/adc.test.js` first (RED): `adcCode` at 0, mid, full scale (1023 at 3.3 V for 10 bits, not 1024); `alias(1500, 2000)` = 500, `alias(900, 2000)` = 900. Build, wire `emb.js`, `npm test`, 320 px. Commit `feat: Embedded Systems unit 3 (Analog input)`.

### Task 5: Python unit 3 (`py-u3`, "Functions")

Sources: Think Python ch. 3 (3.1 function calls, 3.5 adding new functions, 3.9 variables and parameters are local), ch. 6 (6.1 return values).

- **py-u3-l1 "def and return":** explain (`def`, parameters, `return`); program sim (stepping a call of `current(v, r)` with v and r sliders; goal: return value 2 mA); code step (write `def power(v, i): return v * i`, print `power(5, 0.2)` → `1.0`); choice (`return` vs `print`: a function that only prints gives back `None`); code step (call a given function twice and add the results); text fallback for each code step.
- **py-u3-l2 "Parameters and defaults":** explain (positional, keyword, default values); program sim (`divider(vin, r1, r2=1000)` with toggles for passing r2; goal: output 6 V); code step (give `blink(n, delay=0.5)` a default and call it two ways); choice (defaults must come after the others); text step (keyword call fill-in); sim-task on the program sim.
- **py-u3-l3 "Scope":** explain (a variable made inside a function is local; parameters are local); program sim (a global `count` and a function that assigns a local `count`; step through; goal: reach the line where the two differ); choice (what prints: local vs global); choice (`UnboundLocalError` when reading then assigning); code step (return a value instead of changing a global); sim-task.
- [ ] Build (program sims as in `py/unit2.js`), wire `py.js`, `npm test` (with python3 checks), 320 px. Commit `feat: Python unit 3 (Functions)`.

### Task 6: C++ unit 3 (`cpp-u3`, "Functions")

Sources: Think C++ ch. 3 (functions, parameters and arguments, parameters and variables are local), ch. 5 (return values), and its pass-by-reference section; DIS §1.3 (C passes arguments by value).

- **cpp-u3-l1 "Declaring and calling":** explain (return type, name, parameters; a prototype before `main`); program sim (trace `int square(int x)` called from `main` with an x slider; goal: output 49); choice (a `void` function returns nothing); numeric (what a given call returns); choice (the prototype must come before the call); sim-task.
- **cpp-u3-l2 "By value and by reference":** explain (a copy vs `int &`); program sim (toggle between `void bump(int x)` and `void bump(int &x)`, trace; goal: main's variable changes); choice (why a by-value change is lost); numeric (value after calling a by-reference function k times); choice (`const &` for big objects you don't change); sim-task.
- **cpp-u3-l3 "Scope":** explain (block scope; locals vanish when the function returns; a local hides a global of the same name); program sim (trace with a shadowing local; goal: reach the line where they differ); choice; numeric; choice; sim-task.
- [ ] Build (program sims as in `cpp/unit2.js`), wire `cpp.js`, `npm test`, 320 px. Commit `feat: C++ unit 3 (Functions)`.

### Task 7: Smoke, docs, fact-check, review, push, preview

- [ ] `tests/e2e/smoke.mjs`: `THREE_UNITS` gains logic, arch, emb, py, cpp; section 3i8 plays every stage 12 lesson to the end (pad targets for the latches, e.g. logic-u3-l1 `[{ pad: 'S' }, { pad: 'S' }]`); unit 3 playable and Practice opens for each; 320 px checks for the D latch, the register, the ADC staircase and the alias plot.
- [ ] Run the smoke in the background. Expected: "smoke: all checks passed".
- [ ] README and `learn/index.html` meta.
- [ ] Fact-check `docs/superpowers/factchecks/2026-12-12-stage12.md`.
- [ ] Self-review, ledger, push, republish the preview.
