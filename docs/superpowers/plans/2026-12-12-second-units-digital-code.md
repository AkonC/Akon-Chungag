# Second units, stage 8 (Digital Logic, Architecture, Embedded, Python, C++) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Digital Logic, Computer Architecture, Embedded Systems, Python and C++ a playable unit 2 of three lessons each.

**Architecture:** Each unit is one file, `learn/subjects/<id>/unit2.js`, wired into `learn/subjects/<id>.js` in place of its "Coming soon" placeholder. The units reuse the existing engines: logic circuits, scenes, program views and traces. They add no engine code. The few new helpers are small pure functions exported from the unit file and unit-tested.

**Tech Stack:** Vanilla ES modules, `node --test`, Playwright smoke, CPython and g++ for program checks.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md` (section "Round 2: second units").

## Global Constraints

- Lessons follow the starter rules. Each has 5–9 steps and at least one sim or sim-task. Every answer is computed from the shown values. Each lesson lists its sources. The text is our own words, and no book problem is copied.
- Each unit builds on its unit 1 and uses the unit title its subject already shows: logic-u2 "Boolean algebra & K-maps", arch-u2 "The ALU", emb-u2 "Timers & PWM", py-u2 "Lists & loops", cpp-u2 "Control flow".
- Books:
  - **LIEC IV**: Kuphaldt, *Lessons In Electric Circuits* Vol. IV, ch. 2, 7 and 8.
  - **DIS**: Matthews, Newhall & Webb, *Dive into Systems*, §4.3–4.5 and §5.5.1.
  - **Valvano**: Valvano & Yerraballi, *Embedded Systems: Introduction to Arm Cortex-M Microcontrollers*, §9.2, §10.2, §12.5 and §12.6.
  - **TP**: Downey, *Think Python* 2e, ch. 7 and ch. 10.
  - **TC**: Downey, *Think C++*, ch. 4, ch. 5 (§5.5–5.7) and ch. 6.
- Every Python listing and program view is run by CPython in the content tests, and every Python trace is re-derived with `sys.settrace`. Every C++ listing is built with `g++ -Wall -Wextra` and must compile with no warning. C++ trace frames are checked against real output; their line and variable columns are checked once with gdb, as in stage 5.
- Sliders have at most 40 steps. Goals are not met at the start. Grids of 5000 settings or fewer are checked in full.
- Commits end with the two attribution lines. Push only to `ccr-97035f9d-cl4k53`.

## Review Focus

1. **A K-map whose groups wrap around the edge** (cells 0, 2, 4 and 6 should give C′), **the constant maps** (all 0s gives "0", all 1s gives "1"), and **a map that cannot be simplified** (A′C + AC′). Expected: the minimal expression and groups are drawn correctly. Pinned by `tests/kmap.test.js` (Task 1).
2. **The ALU at its edges.** ADD 7 + 1 gives 8 (−8 signed) with V = 1. ADD 15 + 1 gives 0 with Z = 1 and C = 1. SUB 2 − 3 gives 15 (−1) with N = 1. Expected: the flags match two's-complement rules. Pinned by `tests/alu.test.js` (Task 2).
3. **SysTick's off-by-one.** RELOAD = n repeats every n + 1 counts, so 1 ms at 80 MHz needs RELOAD 79,999. Expected: the lessons and their answers use n + 1 throughout. Pinned by `tests/timers.test.js` (Task 3).
4. **A Python listing meant to fail** (IndexError on `t[3]`). Expected: the checks run it and confirm it raises; every other listing runs clean. Pinned by the `raises` field in the existing program checks (Task 4).
5. **The C++ middle branch and the empty while loop.** An else-if chain must highlight the branch that really runs. A loop whose condition starts false must print nothing. Pinned by the program-view checks (each highlighted line must run) and an output question (Task 5).

---

### Task 1: Digital Logic unit 2 (`learn/subjects/logic/unit2.js`, `logic-u2`)

**Interfaces:**
- **Produces:** `minimalSOP(ones: boolean[8]) → { text: string, groups: cube[] }`.
  - Variables: A is the MSB, then B, then C. Cell k = 4A + 2B + C.
  - A cube is a string of three characters from '0', '1' and '-', in the order A, B, C.
  - The cover has the fewest terms, then the fewest literals. Ties go to the first in cube order.
  - Text: literals in order A B C, with ′ for NOT. Terms are joined by " + ", sorted by literal count, then by cube.
  - Constant results are "0" and "1".
- **Map layout:** rows are A = 0 and 1. Columns are BC in the Gray order 00, 01, 11, 10.

- **logic-u2-l1 "Boolean rules"** (LIEC IV ch. 7 "Boolean arithmetic", "Boolean algebraic identities", "Boolean rules for simplification"):
  1. Explain: + is OR and · is AND, so 1 + 1 = 1. The identities: A + 0 = A, A + 1 = 1, A + A = A, A + A′ = 1, A·0 = 0, A·1 = A, A·A = A, A·A′ = 0 and A′′ = A.
  2. Sim (logic circuit Y = A + AB, with truth table): goal Y = 1 with B = 0.
  3. Choice: A + 1 equals 1.
  4. Choice (gen): one of A·0, A·1, A + A, A·A′ and A + A′. Options: 0, 1, A, A′.
  5. Explain: the rules A + AB = A and A + A′B = A + B.
  6. Sim-task (Y = A + A′B): light the lamp with A = 0.
  7. Numeric (gen): how many of the 4 rows give 1, for A + AB (2), A + A′B (3), A(A + B) (2) or A′ + AB (3).
- **logic-u2-l2 "Simplifying circuits"** (LIEC IV ch. 7 "Boolean algebraic properties", "Circuit simplification examples"):
  1. Explain: the commutative, associative and distributive properties. Factoring: AB + AB′ = A(B + B′) = A.
  2. Sim (Y = AB + AB′, with truth table): goal Y = 1 with B = 0.
  3. Choice: AB + AB′ = A.
  4. Choice: AB + AC = A(B + C).
  5. Choice: (A + B)(A + C) = A + BC.
  6. Numeric (gen): how many of the 8 rows give 1, for AB + AC (3), A + BC (5) or AB + AB′ (4).
  7. Sim-task (Y = AB + A′B, which is B): light the lamp with A = 0.
- **logic-u2-l3 "Karnaugh maps"** (LIEC IV ch. 8 "Karnaugh maps, truth tables, and Boolean expressions", "Logic simplification with Karnaugh maps"):
  - The scene shows a 2 × 4 map of 0s and 1s, amber groups (a wrapped group is drawn as two halves), and "Y = …" printed below.
  - Controls: 8 toggles, labelled 000 to 111.
  - Readout: the number of 1s.
  1. Explain + figure ({1, 2, 3, 6, 7}, which is B + A′C):
     - Gray order, so neighbouring cells differ by one variable;
     - groups of 1, 2 or 4, as big as possible;
     - one term per group;
     - groups may wrap from the left edge to the right.
  2. Sim: goal Y ≡ B.
  3. Choice: why the columns go 00, 01, 11, 10.
  4. Numeric (gen): literals in a term from a group of 1, 2 or 4 cells (3, 2 and 1).
  5. Choice: the left and right columns are neighbours.
  6. Choice (gen, a figure with no groups): the pattern is C′, A or AB + C. Options: C′, A, AB + C, A′B′.
  7. Sim-task (gen): fill the map for A′, B + C or A′C + AC′.
- [ ] Test (`tests/kmap.test.js`, written first and failing):
  - all false gives "0"; all true gives "1";
  - B-cells give "B"; 0–3 give "A′";
  - 3, 5, 6 and 7 give "AB + AC + BC";
  - 1, 3, 4 and 6 give "A′C + AC′";
  - 0, 2, 4 and 6 give "C′", with one group '--0'.
- [ ] Build it, wire `logic.js`, and run `npm test`. Render the K-map at 320 px. Commit `feat: Digital Logic unit 2 (Boolean algebra & K-maps)`.

### Task 2: Computer Architecture unit 2 (`learn/subjects/arch/unit2.js`, `arch-u2`)

**Interfaces:**
- **Produces:** `toSigned(u, n)` = u − 2ⁿ when u ≥ 2ⁿ⁻¹, otherwise u.
- **Produces:** `alu(op, a, b)` for 4-bit patterns 0–15, returning `{ r, n, z, c, v }`.
  - Opcodes: 0 AND, 1 OR, 2 ADD, 3 SUB.
  - SUB is computed as a + (¬b & 15) + 1.
  - C is the carry out of bit 3.
  - V: for ADD, the operands have the same sign and the result's sign differs. For SUB, the operands' signs differ and the result's sign differs from a's.
  - AND and OR give C = V = 0.

- **arch-u2-l1 "Negative numbers: two's complement"** (DIS §4.3; LIEC IV ch. 2 "Negative binary numbers"):
  - The scene shows 4 bit boxes with place values −8, 4, 2, 1.
  - Controls: 4 toggles. Readouts: unsigned and signed values.
  1. Explain + figure (1101): the top bit's place value is negative; 0111 = 7 is the largest, 1000 = −8 the smallest, and 1111 = −1.
  2. Sim: goal −3.
  3. Choice: the top bit gives the sign.
  4. Numeric (gen): the smallest n-bit value, for n ∈ {4, 8, 16}.
  5. Explain: to negate, flip every bit and add 1 (0101 → 1010 → 1011).
  6. Numeric (gen): the value of 1001, 1110, 1011 or 0110.
  7. Sim-task (gen): make −8, −1 or 6.
- **arch-u2-l2 "Subtraction and overflow"** (DIS §4.4, §4.5; LIEC IV ch. 2 "Subtraction", "Overflow"):
  - The scene shows column addition with carries, the result, and the C and V flags.
  - Controls: A and B (signed, −8 to 7) and a toggle "Subtract". Readouts: the signed result and V.
  1. Explain: A − B = A + B′ + 1, so the same adder subtracts.
  2. Sim: goal A = 3, B = 5 with Subtract on (the result is −2).
  3. Explain + figure (7 + 1 = −8): overflow is when two numbers of the same sign give a result of the other sign.
  4. Choice: which 4-bit sum overflows: 7 + 1 (not 3 + 4, −8 + 7 or −2 + −3).
  5. Numeric (gen): the 8-bit wrapped sum a + b − 256, for a ∈ {100, 120} and b ∈ {50, 60, 90}.
  6. Choice: a positive plus a negative never overflows.
  7. Sim-task: make V = 1 while subtracting.
- **arch-u2-l3 "Inside the ALU"** (DIS §5.5.1):
  - The scene shows an ALU block with A, B and the opcode in, the result out, and N, Z and C lamps.
  - Controls: opcode 0–3, A and B (0–15). Readouts: the result and N, Z and C.
  1. Explain + figure: the ALU takes operands and an opcode, and outputs the result plus one-bit condition codes (negative, zero, carry-out).
  2. Sim: goal Z = 1 using SUB with A ≠ 0.
  3. Choice: ADD 9 + 9 sets only the carry.
  4. Numeric (gen): a AND/OR b, for a ∈ {12, 10, 6} and b ∈ {5, 9, 3}.
  5. Choice: the opcode selects which operation's result comes out.
  6. Sim-task (gen): OR giving 15; ADD with A = 9 setting C; or AND giving 0 with A = 15.
- [ ] Test (`tests/alu.test.js`, written first and failing):
  - toSigned(13, 4) = −3 and toSigned(7, 4) = 7;
  - the three edge cases in Review Focus 2;
  - alu(3, 5, 5) gives Z = 1; alu(0, 12, 10) gives r = 8.
- [ ] Build it, wire `arch.js`, run `npm test`, render at 320 px. Commit `feat: Computer Architecture unit 2 (The ALU)`.

### Task 3: Embedded Systems unit 2 (`learn/subjects/emb/unit2.js`, `emb-u2`)

**Interfaces:**
- **Produces:** `sysTickSeconds(reload, fbus)` = (reload + 1)/fbus.
- **Produces:** `pwmDuty(h, l)` = h/(h + l).

- **emb-u2-l1 "The SysTick counter"** (Valvano §9.2):
  - The scene shows a demo RELOAD = 4, the sequence 4 3 2 1 0 4 3… with the current value highlighted, and a COUNT lamp.
  - Step control "▶ Clock tick", 0–6. Readout: CURRENT.
  1. Explain + figure: a 24-bit down counter at the bus clock; it reloads after 0; RELOAD = n repeats every n + 1 ticks; COUNT is set as it goes from 1 to 0.
  2. Sim: goal COUNT set (after 4 ticks).
  3. Choice: RELOAD 4 gives 5 ticks per cycle.
  4. Numeric (gen): one tick at 16, 50 or 80 MHz.
  5. Numeric (gen): (n + 1)/f, for n ∈ {15,999, 79,999, 159,999} at 16 or 80 MHz.
  6. Choice: the largest RELOAD is 2²⁴ − 1.
- **emb-u2-l2 "Accurate delays"** (Valvano §10.2):
  - The scene is a bar of the wait against a 0–20 ms scale.
  - Controls: counts from 40,000 to 1,600,000 in steps of 40,000, and a toggle "PLL on (80 MHz)" (off means 16 MHz). Readout: the delay.
  1. Explain: load RELOAD with counts − 1, clear CURRENT, wait for COUNT; 12.5 ns per count at 80 MHz; crystal accuracy.
  2. Sim: goal 10 ms with the PLL on.
  3. Numeric (gen): RELOAD = t·f − 1, for t ∈ {1, 5, 10} ms and f ∈ {16, 80} MHz.
  4. Numeric (gen): the longest single wait, 2²⁴/f.
  5. Choice: longer delays loop a 10 ms wait.
  6. Choice: why a crystal clock keeps good time.
  7. Sim-task (gen): 5 ms with the PLL on, 15 ms with it on, or 5 ms with it off.
- **emb-u2-l3 "Pulse-width modulation"** (Valvano §12.6):
  - The scene shows 3 periods of the wave with H + L = 8000 counts at 80 MHz (10 kHz) and an average line.
  - Control: H from 0 to 8000 in steps of 400. Readouts: duty and the average of a 3.3 V wave.
  1. Explain + figure: fixed frequency; duty = H/(H + L); the load follows the average, which is proportional to duty and independent of frequency; delivered power is proportional to duty.
  2. Sim: goal duty 0.25.
  3. Numeric (gen): duty from H and L.
  4. Numeric (gen): f = 80 MHz/(H + L), for H + L ∈ {8000, 80,000, 1600}.
  5. Choice: why the PWM frequency is high.
  6. Numeric (gen): P·D, for P ∈ {2, 5} W and D ∈ {0.25, 0.5, 0.8}.
  7. Sim-task (gen): duty 0.1, 0.6 or 0.85.
- [ ] Test (`tests/timers.test.js`, written first and failing):
  - sysTickSeconds(79999, 80e6) = 1e-3;
  - sysTickSeconds(799999, 80e6) = 0.01;
  - sysTickSeconds(0xFFFFFF, 80e6) ≈ 0.2097;
  - pwmDuty(2000, 6000) = 0.25.
- [ ] Build it, wire `emb.js`, run `npm test`. Commit `feat: Embedded Systems unit 2 (Timers & PWM)`.

### Task 4: Python unit 2 (`learn/subjects/py/unit2.js`, `py-u2`)

**Interfaces:** consumes `traceSim` and the program view (`kind: 'program'`) as in py-u1. Every code step has a `fallback` text step.

- **py-u2-l1 "Lists"** (TP §10.1–10.2):
  1. Explain: a list in square brackets; indexes from 0; negative indexes count from the end; `len`.
  2. Sim (program): `volts = [1.5, 3.3, 5, 12]`, slider i from −4 to 3, `print(volts[i])`. Goal: prints 12.
  3. Choice (output): `parts = ['R', 'C', 'L']`, `print(parts[1], len(parts))` gives "C 3".
  4. Explain: lists are mutable.
  5. Sim (trace): `t = [5, 10, 15]`, then `t[1] = 99`, then `print(t)`.
  6. Code: a list r of 100, 220 and 470; print its last element (470). Fallback blank `r[___]` accepts 2 or −1.
  7. Choice: `print(t[3])` on a 3-element list raises IndexError (listing `raises: 'IndexError'`).
- **py-u2-l2 "Looping over a list"** (TP §10.3, §10.7):
  1. Explain: `for x in t`; the accumulator pattern; `sum`.
  2. Sim (trace): add up `[100, 220, 330]` with a loop (650).
  3. Choice (output): a loop printing doubled values, one per line.
  4. Sim (program): `rs = [100, x, 400]`, slider x from 0 to 1000 in steps of 50, loop total. Goal: 1000.
  5. Code: total [3, 4, 5] with a for loop (12). Fallback blank `total = total + ___`.
  6. Explain: `range(len(t))` when changing elements.
  7. Choice (output): doubling with indexes, then `print(t)`, gives [2, 4, 6].
- **py-u2-l3 "Building lists: append, while and break"** (TP §10.6, §7.3–7.4):
  1. Explain: `append`; `while`; `break`.
  2. Sim (program): squares with `range(n)`, n from 1 to 6. Goal: `[0, 1, 4, 9, 16]`.
  3. Choice (output): a while countdown appended to a list gives [3, 2, 1].
  4. Sim (trace): the first reading over 10, then `break`.
  5. Code: build [2, 4, 6] with append. Fallback blank `t.___(i * 2)`.
  6. Choice: a while loop whose condition never becomes false never ends.
  7. Code: the first power of 2 above 1000, with while (1024). Fallback blank `while p ___ 1000:` accepts <= or <.
- [ ] Build it, wire `py.js`, and run `npm test` (the program checks run every listing). Commit `feat: Python unit 2 (Lists & loops)`.

### Task 5: C++ unit 2 (`learn/subjects/cpp/unit2.js`, `cpp-u2`)

**Interfaces:** consumes `program(body)` (the same wrapper as cpp-u1: copy the helper), `traceSim` and the program view.

- **cpp-u2-l1 "if and else"** (TC §4.1–4.3):
  1. Explain: `%`; `if`; comparison operators; `==` versus `=`; `else`.
  2. Sim (program): the even/odd check, x from 0 to 20, start 4. Goal: the else line runs.
  3. Numeric (gen): a % b, for a ∈ {17, 23, 40} and b ∈ {3, 5, 6}.
  4. Choice (output): x = 7 against 10 prints "small".
  5. Choice (output): `if (x > 10)` with x = 3 and no else prints only "done" (the condition is false).
  6. Sim-task (gen k ∈ {3, 4, 5}): make x > 10 a multiple of k.
- **cpp-u2-l2 "else if and logical operators"** (TC §4.4–4.5, §5.5–5.7):
  1. Explain: an else-if chain takes the first true branch; nesting; `&&`, `||`, `!`; bool.
  2. Sim (program): mV from 0 to 3300 in steps of 100: ≤ 800 is LOW, < 2000 is in between, else HIGH. Goal: the middle branch runs.
  3. Choice (output): `a > 3 && b < 10` with a = 5 and b = 12 prints "no".
  4. Choice: `!(x > 5)` is `x <= 5`.
  5. Numeric (gen): the count of x in 1–10 with x > lo && x < hi.
  6. Sim-task: with sliders a and b and `a > 5 || b > 5`, print "alarm" with a ≤ 5.
- **cpp-u2-l3 "while loops and tables"** (TC §6.2–6.5):
  1. Explain: while; a table with `\t`; nested loops for a 2-D table.
  2. Sim (trace): i from 1 to 3 with i·i, tab-separated (frames written by hand, checked with gdb).
  3. Choice (output): `i = 0; while (i < 5) i += 2` prints 0 2 4 (3 lines).
  4. Sim (program): row n of the times table, n from 1 to 9. Goal: "3 6 9 12 15 18".
  5. Choice: forgetting `i = i + 1` loops forever.
  6. Numeric (gen): nested loop runs a·b, for a ∈ {3, 4} and b ∈ {2, 5}.
  7. Sim-task (gen): a row ending in 24, 42 or 54.
- [ ] Build it, wire `cpp.js`, run `npm test`, and check the trace with gdb. Commit `feat: C++ unit 2 (Control flow)`.

### Task 6: Smoke, docs

- [ ] `tests/e2e/smoke.mjs`: add the five subjects to the "two units" set and play all 15 lessons to the end. First-sim targets:
  - logic-u2-l1 and l2: switches;
  - logic-u2-l3: toggles 010, 011, 110, 111 (`{ flip }` × 4);
  - arch-u2-l1: toggles for 1101;
  - arch-u2-l2: [{ i: 0, v: 3 }, { i: 1, v: 5 }, { flip: 0 }];
  - arch-u2-l3: [{ i: 0, v: 3 }];
  - emb-u2-l1: step button;
  - emb-u2-l2: [800000, { flip: 0 }];
  - emb-u2-l3: [2000];
  - py-u2-l1: [3], py-u2-l2: [] (trace), py-u2-l3: [5];
  - cpp-u2-l1: [7], cpp-u2-l2: [1500], cpp-u2-l3: [] (trace).

  Check Practice for each new unit. Add 320 px checks for the K-map and the ALU.
- [ ] README and `index.html` meta: list the new second units.
- [ ] `npm test` and the smoke test. Expected: "smoke: all checks passed". Commit `test: smoke plays the stage 8 second units; docs`.

### Task 7: Fact-check (`docs/superpowers/factchecks/2026-12-12-stage8.md`)

- [ ] Read every cited section. List each lesson's claims with a quote or a Derived/Run verdict. Fix any mismatch, record the licences, and check that no book problem is reused. Commit `docs: stage 8 fact-check`.
