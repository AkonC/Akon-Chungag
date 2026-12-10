# Logic Engine, Digital Logic and Computer Architecture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build stage 3 of the all-subjects spec. That means a live logic-gate engine (`kind: 'logic'`) plus playable starter units for Digital Logic and Computer Architecture, each with 3 lessons grounded in their textbooks. It also folds in the stage-2 review minors worth fixing.

**Architecture:**
- A new pure module, `learn/js/logic.js`, holds the logic engine. It evaluates gates into a `state` of 0/1 signals and validates circuits. It also builds truth tables, both as data and as an HTML string, and draws circuits as SVG with tappable input pads.
- `sim-state.js` learns `simControls`, so the player and the content test both derive a logic sim's toggles from its inputs.
- The Architecture lessons use the scene engine (bits, a CPU picture) and the new logic engine (adders).

**Tech Stack:** vanilla ES modules, SVG, node:test, Playwright smoke (no build step, no new dependencies).

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`. The relevant parts are "Engines" item 3, the Starter courses table, Data model, Quality checks, Sources, and Build order item 3.

## Global Constraints

- Copy Ohmie's format and subject list only. Never copy its name, logo, art or wording. All lesson text is our own words.
- Logic engine, from the spec: "Combinational gates (AND, OR, NOT, NAND, NOR, XOR) drawn as standard symbols; inputs are tappable toggles, outputs are lamps; wires colour by value. `state` = every signal's value. Truth-table display helper. No flip-flops in the starter courses."
- `Sim.kind: 'circuit' | 'scene' | 'logic'` (default `'circuit'`).
- Starter topics:
  - Digital Logic: "AND, OR, NOT [logic] | NAND, XOR and truth tables [logic] | De Morgan's laws [logic]".
  - Computer Architecture: "Bits, bytes and hex [scene] | Adding binary: the half and full adder [logic] | Fetch–decode–execute [scene, step button]".
- Every lesson has 5–9 steps, at least one sim or sim-task, and `sources` citing the section it is based on.
- Sources:
  - Digital Logic: Kuphaldt, *Lessons In Electric Circuits* Vol IV, `https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/DIGI_<n>.html`, CC BY.
  - Computer Architecture: *Dive into Systems*, `https://diveintosystems.org/book/...`, CC BY-NC-ND 4.0 (read on the book's front page). ND means we cite facts in our own words only, with no adapted figures or text.
- Scene and logic goals must be reachable and not met at the start. The content test proves this by sweeping all toggle combinations.
- Phone width 320 px: nothing overflows, and tap targets are at least about 28 px.

## Review Focus

1. **Keyboard use of a logic pad.** Tab to a pad and press Space or Enter: it flips, and focus stays on it after the redraw. The smoke test presses Space on a focused pad.
2. **A logic circuit wider than 4 columns** (the full adder) on a 320 px phone. It scales down and the page does not scroll sideways. The smoke test checks `scrollWidth` at 320 px on the full adder step.
3. **A truth table must not give away the answer.** A sim-task whose goal is an output value must not show that output's column. Content test: a logic sim-task with `table: true` fails.
4. **Students type answers in many forms:** "−3" with a Unicode minus, "9.8 m/s^2", "9.8 m/s2", "8/3 m". Answer tests in Task 1.
5. **A circuit that loops or names a missing signal** must fail the content test, not hang the page. `validateLogic` tests in Task 2, and the content test runs `validateLogic` on every logic sim.

---

### Task 1: Stage-2 polish (answers, ticks, content checks)

**Files:**
- Modify: `learn/js/answer.js` (`parseNumber`), `learn/js/scene.js` (`niceTicks`)
- Modify: `learn/subjects/calc1/unit1.js:50` (done message), `learn/subjects/calc3/unit1.js:145` (ring labels)
- Test: `learn/tests/answer.test.js`, `learn/tests/scene.test.js`, `learn/tests/content.test.js`

**Interfaces:**
- Produces: `parseNumber(str, unit)` with the same signature but accepting more input forms. `niceTicks(lo, hi, maxTicks)` returns `[]` for a non-finite range.

- [ ] **Step 1: Write the failing tests** in `answer.test.js`, test `parseNumber reads Unicode minus, ^2/2 unit spellings and a fraction with a unit`:
  - `parseNumber('−3')` → -3.
  - `parseNumber('−2.5 m', 'm')` → -2.5.
  - `parseNumber('9.8 m/s^2', 'm/s²')`, `parseNumber('9.8 m/s2', 'm/s²')` and `parseNumber('9.8 m/s²', 'm/s²')` → 9.8.
  - `parseNumber('8/3 m', 'm')` → 8/3.
  - `parseNumber('8/3 km', 'm')` → null (no prefix on a fraction).
  - `parseNumber('12 m2', 'm²')` → 12.
  - `parseNumber('3 m^3', 'm³')` → 3.

  In `scene.test.js`, test `niceTicks gives no ticks for a non-finite range`: `niceTicks(0, Infinity)`, `niceTicks(NaN, 1)` and `niceTicks(-Infinity, 0)` all deep-equal `[]`. Give it a `{ timeout: 2000 }` so a hang fails.

  In `content.test.js`, inside the per-sim loop: every range control's `value` lies on its grid. Assert `Math.abs((c.value - c.min) / c.step - Math.round((c.value - c.min) / c.step)) < 1e-6`, and `c.min <= c.value <= c.max`, with message `slider ${c.id} starts off its grid`.
- [ ] **Step 2: Run** `cd learn && npm test`. Expected: the new answer and niceTicks tests FAIL. The niceTicks one fails by timeout. The grid check passes or fails; record which. If it fails, fix that lesson's start value in this task.
- [ ] **Step 3: Implement.**
  - At the top of `parseNumber`, normalise: replace `−` with `-`.
  - Compare units after a `unitKey(s)` helper, which lower-cases, maps `^2`→`²` and `^3`→`³`, and maps a final `2` or `3` that follows a letter to `²` or `³`.
  - `FRACTION` may take a trailing unit: `^(num)\s*/\s*(num)\s*(.*)$`. The rest must be empty or equal the step's unit by `unitKey`, with no prefix.
  - In `niceTicks`, add `!Number.isFinite(span)` to the early `return []`.
- [ ] **Step 4: Content wording.**
  - `calc1-u1-l1` done message becomes: "As x closes in on 1, f(x) closes in on 2, even though f(1) is undefined."
  - In `calc3-u1-l2`, move each "c = r²" label onto the x axis (`at: [r, 0]`, `dx: 4`, `dy: 16`) so "c = 9" no longer touches the y-axis label. Check with the gallery tool.
- [ ] **Step 5: Run** `cd learn && npm test`. Expected: all pass.
- [ ] **Step 6: Commit** `fix(learn): read Unicode minus, unit spellings and fractions with units; tick guard`.

### Task 2: Logic engine

**Files:**
- Create: `learn/js/logic.js`, `learn/tests/logic.test.js`
- Modify: `learn/js/sim-state.js`, `learn/js/player.js` (`mountSim`), `learn/css/app.css`, `learn/tests/content.test.js`

**Interfaces:**
- Produces, in `logic.js`:
  - `GATES = ['and','or','not','nand','nor','xor']`.
  - `LogicCircuit = { inputs: [{id, label?, value?:boolean, at:[col,row]}], gates: [{id, type, in: string[], at:[col,row]}], outputs: [{id, from, label?, at:[col,row]}], names?: boolean }`. Signal ids are input ids, gate ids and output ids, all distinct.
  - `evaluate(circuit, ctrl) → state`. `state` maps every signal id to 0 or 1. An input's value is `ctrl[id]` when that is a boolean, else `value`. It throws on a loop or an unknown signal.
  - `validateLogic(circuit) → string[]`, where `[]` means the circuit is drawable. Pin counts: `not` takes 1, `xor` takes 2, and the rest take 2–3. It reports duplicate ids, unknown types, unknown references, loops, a bad `at`, and a missing input/gate/output list.
  - `logicControls(circuit) → [{type:'toggle', id, label, value}]`.
  - `truthTable(circuit) → { cols: [{id, label, kind:'in'|'out'}], rows: number[][] }`. Rows are in counting order with the first input as the most significant bit, and each row is the input values followed by the output values.
  - `truthTableHTML(table, nowRow = -1, { hide = [] } = {}) → string`. It returns `<table class="truth">`. The row `nowRow` gets `class="now"`. Output columns get `class="out"`. A column whose id is in `hide` shows `?`. Labels are HTML-escaped.
  - `createLogic(parent, { onFlip }) → { update(circuit, state), destroy() }`. Update rebuilds the SVG only when `circuit` is a different object; otherwise it only updates values, so focus survives.
- Produces, in `sim-state.js`:
  - `simControls(sim, vals) → Control[]`. For logic it returns `logicControls(resolve(sim.circuit, vals))`; otherwise `resolve(sim.controls, vals) ?? []`.
  - `simState` for logic returns `evaluate(resolve(sim.circuit, vals), ctrl)`.
- Logic sim shape: `{ kind:'logic', circuit: LogicCircuit | (vals) => LogicCircuit, table?: boolean | { hide: string[] }, readouts? }`.

Drawing decisions:

| What | Rule |
|---|---|
| Columns and rows | `x(col) = 52 + 84·col`, `y(row) = 34 + 52·row` |
| viewBox size | `W = max(360, x(maxCol) + 52)`, `H = y(maxRow) + 34` |
| Gate body | 40×30 |
| Input pins | at `x − 28`; 2 pins at ±9, 3 pins at −12, 0, +12 |
| Output pin | `x + 24`, or `x + 30` for a gate with a bubble |
| Wire route | source → right to `mx = pin.x − 10 − 8·pinIndex` → vertical → into the pin; a junction dot where one signal fans out |
| Input pad | a 36×32 rounded rect, `<g class="lg-pad" role="button" tabindex="0" data-input=id aria-pressed aria-label="A = 0">`, with the value in it and the label to its left. Click or Space/Enter calls `onFlip(id)`. |
| Output lamp | `<g class="lg-lamp" data-output=id>`, circle r 13, class `on` when 1, with "1"/"0" in it and the label to its right |
| Wire colour | class `on` when 1 (accent, 3 px), muted otherwise |
| Signal values | each gate's output value printed beside its output pin, so value is never shown by colour alone |
| Gate names | small muted text under each gate unless `names: false` |

- [ ] **Step 1: Write the failing tests** in `logic.test.js`:
  - `each gate type follows its truth table`: for every type, every 2-input combination (1 for `not`), via `evaluate` on a one-gate circuit. Expected outputs: AND 0001, OR 0111, NAND 1110, NOR 1000, XOR 0110, NOT 10.
  - `evaluate gives every signal; ctrl overrides start values`: the half adder (`x = xor(A,B)`, `c = and(A,B)`, outputs `S←x`, `C←c`). With `{A:true, B:true}` → `{A:1,B:1,x:0,c:1,S:0,C:1}`. With `{}` and `A.value = true` → `A = 1`.
  - `evaluate throws on a loop and on an unknown signal`.
  - `validateLogic reports each problem`. One circuit per problem: duplicate id, type `'xnor'`, `not` with 2 pins, `xor` with 3, `and` with 1, a reference to `'Q'`, a loop g1↔g2, an output from `'zz'`, `at: [0]`. Each returns a non-empty list mentioning the id. The half adder returns `[]`.
  - `truthTable lists rows in counting order`: half adder cols `A,B,S,C` and rows `[[0,0,0,0],[0,1,1,0],[1,0,1,0],[1,1,0,1]]`.
  - `truthTableHTML marks the current row, hides columns and escapes labels`: exactly one `class="now"` for row 2; `hide:['S']` puts `?` in every S cell; label `'<b>'` comes out as `&lt;b&gt;`.
  - `logicControls makes one toggle per input`.

  In `content.test.js`:
  - Accept `'logic'` among the kinds.
  - For a logic sim, assert `validateLogic(resolve(sim.circuit, vals))` deep-equals `[]`.
  - Use `simControls(sim, vals)` in place of `resolve(sim.controls, vals) ?? []`, both in the per-sim loop and for goals.
  - A logic `sim-task` must not have `table` set to `true`. It may set `{ hide: [...] }` covering every output the goal reads; it is enough to require `hide` to list every output id.
- [ ] **Step 2: Run** `cd learn && npm test`. Expected: FAIL, with `logic.js` not found.
- [ ] **Step 3: Implement `logic.js`** to the interfaces above. Loops are found with a DFS marking visiting/done.
- [ ] **Step 4: Wire it in.**
  - Add `simControls` to `sim-state.js`.
  - In `mountSim`, `kind === 'logic'` does the following:
    - It resolves the circuit once.
    - It calls `createLogic(fig, { onFlip: (id) => { ctrl[id] = !ctrl[id]; recompute(); } })`.
    - It renders no controls box; the pads are the controls.
    - On recompute it calls `view.update(circuit, state)`.
    - When `sim.table` is set, it adds `<div class="truth-wrap">` after the figure. Each recompute fills it with `truthTableHTML(truthTable(circuit), rowOf(ctrl), { hide })`.
  - A controls box whose controls are all toggles gets class `controls-wrap` (flex, wrap), so 8 bit toggles fit on a phone.
  - CSS:
    - `.logic` SVG, `.lg-wire`, `.lg-wire.on`, `.lg-gate`, `.lg-pad` (focus ring), `.lg-lamp.on` (amber fill), `.lg-val`, `.lg-name`.
    - `table.truth`: centred, tabular-nums, `tr.now` highlighted, `.out` columns with a left border.
    - The logic figure may use `max-height: 300px`.
- [ ] **Step 5: Run** `cd learn && npm test`. Expected: all pass.
- [ ] **Step 6: Commit** `feat(learn): logic engine with gates, lamps, tappable inputs and truth tables`.

### Task 3: Digital Logic starter (`learn/subjects/logic/unit1.js`)

**Files:**
- Create: `learn/subjects/logic/unit1.js`
- Modify: `learn/subjects/logic.js` (import `unit1` in place of the placeholder `logic-u1`, keeping its title "Gates")
- Test: `learn/tests/content.test.js` (already generic)

**Interfaces:**
- Consumes: the logic sim shape from Task 2, and `near`/`formatValue` if needed.

Lessons, 7 steps each, with sources from LIEC Vol IV:
- Ch 3: "Digital signals and gates", "The NOT gate", "The 'buffer' gate", "Multiple-input gates", "Gate universality".
- Ch 7: "DeMorgan's Theorems".

Lesson outlines:

1. **`logic-u1-l1` AND, OR, NOT.**
   - explain (1 is a high voltage, 0 is low; a gate turns input bits into an output bit; NOT figure).
   - sim AND with `table: true` (goal Y = 1).
   - sim OR (goal: Y = 1 with exactly one input on).
   - choice NOT output (gen input 0/1).
   - choice: name a symbol shown with `names: false` (gen AND/OR/NOT).
   - sim-task Y = A AND (NOT B) (goal Y = 1; `table: { hide: ['Y'] }` or no table).
   - numeric: how many of the 4 rows give 1 (gen AND→1 or OR→3).
2. **`logic-u1-l2` NAND, XOR and truth tables.**
   - explain (a truth table lists all 2ⁿ input rows; AND figure with table).
   - sim NAND with table (goal Y = 0).
   - sim XOR with table (goal Y = 1 with A = 1).
   - numeric: rows for n inputs (gen n ∈ {2,3,4} → 2ⁿ).
   - choice: which gate has this table (gen among AND/OR/NAND/NOR/XOR; the table HTML is in the text via `truthTableHTML`).
   - sim-task NOR, starting A = 1 (goal Y = 1).
   - choice: why NAND and NOR are called universal.
3. **`logic-u1-l3` De Morgan's laws.**
   - explain (NOT(A AND B) = (NOT A) OR (NOT B); "break the bar, change the operation").
   - sim with two lamps: Y1 = NAND(A,B) and Y2 = OR(NOT A, NOT B), with table, no goal.
   - sim with the second law: NOR vs AND of NOTs, with table (goal: both lamps on).
   - choice: which expression equals NOT(A AND B) or NOT(A OR B) (gen which law).
   - choice: NAND value for gen A, B.
   - sim-task Y = NOT((NOT A) OR B) (goal Y = 1, so A = 1 and B = 0; text: use De Morgan to see it is A AND (NOT B)).
   - choice: a NAND can be drawn as an OR with bubbles on its inputs (LIEC "Negative-OR gate").

- [ ] **Step 1: Write the unit**, then run `cd learn && npm test`. Expected: the new lesson tests run. Fix anything they flag (unreachable goal, goal met at start, duplicate options, invalid circuit).
- [ ] **Step 2: Look at it.** Render every logic step at 320 px and 1280 px (extend the gallery tool to logic, or use smoke screenshots). Check that nothing overlaps or overflows and that the wires read clearly.
- [ ] **Step 3: Commit** `feat(learn): Digital Logic starter: AND/OR/NOT, NAND/XOR and truth tables, De Morgan`.

### Task 4: Computer Architecture starter (`learn/subjects/arch/unit1.js`)

**Files:**
- Create: `learn/subjects/arch/unit1.js`
- Modify: `learn/subjects/arch.js` (import `unit1` in place of `arch-u1`, keeping its title "Bits to adders")

**Interfaces:**
- Consumes: the scene engine (`plot` not needed), the toggle/step controls, the logic sim from Task 2, and the `controls-wrap` class from Task 2.

Sources:
- *Dive into Systems*: 4.1 "Number Bases and Unsigned Integers" (`C4-Binary/bases.html`), 4.2 "Converting Between Bases" (`C4-Binary/conversion.html`), 5.1 "The Origin of Modern Computing Architectures" or von Neumann (`C5-Arch/von.html`), 5.4 arithmetic circuits (`C5-Arch/arithlogiccircs.html`), 5.6 "The Processor's Execution of Program Instructions" (`C5-Arch/instrexec.html`).
- LIEC Vol IV ch 1 "Numeration systems", ch 2 "Binary addition", ch 9 "A Half-Adder" and "A Full-Adder".
- Take section numbers and titles from the pages themselves.

Lesson outlines:

1. **`arch-u1-l1` Bits, bytes and hex.**
   - explain (a bit is 0/1; 8 bits make a byte; place values; scene figure of 8 boxes).
   - sim with 8 toggles `b7..b0` labelled 128…1 (goal: value 13; readout Value).
   - numeric: a byte to decimal (gen a random byte).
   - sim-task: set the byte to T (gen T ∈ 1..255, not 0).
   - explain: hex digit = 4 bits (A–F = 10–15), with the scene showing the two nibbles and `0x` notation.
   - choice: a 4-bit pattern to a hex digit (gen).
   - numeric: how many values n bits hold (gen n ∈ {4, 8, 10, 16} → 2ⁿ).
2. **`arch-u1-l2` Adding binary: the half and full adder.**
   - explain (0+1 = 1, 1+1 = 10: sum 0, carry 1; column-addition scene).
   - sim: half adder with table (goal C = 1).
   - choice: which gate makes the sum bit (XOR).
   - sim: full adder (A, B, Cin → S, Cout; built from 2 XOR, 2 AND and 1 OR) with table and readout "A + B + Cin" (goal S = 1 and Cout = 1).
   - choice: Cout for gen A, B, Cin.
   - sim-task: set the full adder's inputs so (S, Cout) = gen target ≠ (0,0) (`table: { hide: ['S','Cout'] }`).
   - choice: an N-bit ripple-carry adder chains N one-bit full adders, with the carry passed along.
3. **`arch-u1-l3` Fetch–decode–execute.**
   - explain (the program and its data sit in memory; the CPU runs one instruction at a time; scene figure).
   - sim with a step button "Tick the clock" (`n` 0..8; goal n ≥ 4; readout PC). The scene shows memory at addresses 0 and 4 holding `ADD R2, R0, R1` and `ADD R3, R2, R1`, with R0 = 3 and R1 = 4. The PC, IR, ALU and registers are drawn, and the active stage is highlighted.
   - choice: which register holds the next instruction's address (PC).
   - numeric: PC after fetch with 4-byte instructions (gen p a multiple of 4 → p + 4).
   - choice: what the decode stage does.
   - sim-task: stop at the stage gen-chosen from {Fetch, Decode, Execute, Write back} by its description.
   - choice: what starts each stage (the clock).

- [ ] **Step 1: Write the unit**, then run `cd learn && npm test`. Expected: pass; fix whatever it flags.
- [ ] **Step 2: Look at it** at 320 px and 1280 px (8 toggles wrap; the CPU picture is readable; the full adder fits).
- [ ] **Step 3: Commit** `feat(learn): Computer Architecture starter: bits and hex, adders, fetch-decode-execute`.

### Task 5: Smoke test, docs, preview files

**Files:**
- Modify: `learn/tests/e2e/smoke.mjs`, `README.md`, `learn/index.html` (meta), `docs/superpowers/specs/2026-12-09-all-subjects-design.md` (Sources table: Computer Architecture license "CC BY-NC-ND 4.0 ✔")

- [ ] **Step 1: Update the smoke test.**
  - Tiles: 11 show "soon"; `logic` and `arch` show `0/3`.
  - `playStep`, generic sim-task branch: if the step has a `.sim` and the primary reads "Check" with no `.options` or `.answer-input`, grade as-is and press Continue. This covers logic and step-button tasks.
  - `playStep`, logic sim branch: walk the pads in Gray-code order until Continue enables.
  - Play `logic-u1-l1` and `arch-u1-l2` to the end. Play `arch-u1-l3` to the end (step-button sim).
  - On `logic-u1-l1`'s AND step:
    - Click pad A, then pad B. Then `.lg-lamp[data-output="Y"]` has class `on`, the table's `tr.now` is the last row, and Continue is enabled.
    - Focus pad A and press Space. `aria-pressed` flips and `document.activeElement` is still pad A.
  - On the full adder step at 320 px: `scrollWidth <= clientWidth`.
- [ ] **Step 2: Run** `node learn/tests/e2e/smoke.mjs`. Expected: "all checks passed".
- [ ] **Step 3: Docs.**
  - README lists the 7 playable subjects and mentions logic gates.
  - The index.html description and `claude:search` meta mention logic gates.
  - Update the spec's Sources license row.
- [ ] **Step 4: Commit** `test(learn): smoke covers logic lessons; docs`.

### Task 6: Fact-check (`docs/superpowers/factchecks/2026-12-10-stage3.md`)

- [ ] **Step 1:** For each of the 6 lessons, list every factual claim with the quote from the cited section (LIEC Vol IV pages, Dive into Systems pages) that supports it. Fix any mismatch in the lesson and re-run `npm test`. Cut or source any unsupported claim.
- [ ] **Step 2: Commit** `docs: stage 3 fact-check`.
