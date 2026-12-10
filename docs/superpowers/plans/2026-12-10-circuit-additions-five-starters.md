# Circuit Additions and Five Starters Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build stage 4 of the all-subjects spec. The circuit engine gains a switch, an LED/diode, an ideal op amp and a scaled singular-matrix threshold. Starter units, each with 3 lessons grounded in their textbooks, go live for Electronics, Embedded Systems, Semiconductors, Analog Electronics and Power Electronics.

**Architecture:**
- `solver.js` gains three element types and a mode search. Diodes switch on or off and op amps go linear or clip at a rail, until every part agrees with its own current and voltages.
- Parts cut off by an open switch or a blocking diode are tied to ground through a path that carries no current, so they solve instead of throwing.
- `schematic.js` draws the new parts, an op amp with three pins, and ground symbols.
- Lessons use the circuit engine for wired circuits and the scene engine for band diagrams, curves and waveforms.

**Tech Stack:** vanilla ES modules, SVG, node:test, Playwright smoke (no build step, no new dependencies).

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`. The relevant parts are "Engines" item 1, the Starter courses table, Quality checks, Sources, and Build order item 4.

## Global Constraints

- Copy Ohmie's format and subject list only. Never copy its name, logo, art or wording. All lesson text is our own words.
- Engine, from the spec: "a **switch** (open/closed), an **LED/diode** with a fixed forward voltage (on/off solved by trying "on" and dropping it if its current would be negative), and an **ideal op amp** (with output clamped to its supply rails). Scale the solver's singular-matrix threshold to the matrix (a review recommendation) before adding these."
- Starter topics (spec table):
  - Electronics: "Parts & symbols: battery, resistor, switch, LED [circuit] | LEDs and the current-limiting resistor [circuit] | Series vs parallel bulbs [circuit]".
  - Embedded: "Digital signals: HIGH, LOW and logic thresholds [scene] | A GPIO pin driving an LED [circuit] | Reading a button: pull-up resistors [circuit]".
  - Semiconductors: "Conductors, insulators, semiconductors (band gap) [scene] | Doping: n-type and p-type [scene] | The diode I–V curve [scene]".
  - Analog: "Voltage dividers and loading [circuit] | The inverting op-amp amplifier [circuit] | The RC low-pass filter [scene]".
  - Power: "Power and efficiency [circuit] | Linear vs switching regulators [scene] | The buck converter: Vout = D·Vin [scene]".
- Every lesson has 5–9 steps, at least one sim or sim-task, and `sources` citing the section it is based on. Simplifications are said out loud in the lesson.
- Sources, all already fetched and readable from this environment:
  - LIEC Vol I/II/III: `https://www.ibiblio.org/kuphaldt/electricCircuits/{DC,AC,Semi}/…`, CC BY.
  - Valvano & Yerraballi, *Embedded Systems: Introduction to Arm Cortex-M Microcontrollers*: `https://users.ece.utexas.edu/~valvano/Volume1/E-Book/C<n>_….htm`, CC BY-NC-ND 4.0 (read on the e-book's index page).
  - Fiore, *Semiconductor Devices* and *Operational Amplifiers & Linear ICs*, on LibreTexts.
  - Kuphaldt ModEL `mod_dc2dc.pdf`, CC BY 4.0 (read in the PDF).
- Existing circuits and their tests keep working unchanged. A resistor island with no source still throws "cannot be solved".
- Phone width 320 px: nothing overflows, and tap targets are at least about 28 px.

## Review Focus

1. **A switch opened in series with an LED** leaves part of the loop cut off. It must solve (current 0, LED dark), not show "cannot be solved". Solver test with `S` open in an LED loop.
2. **An LED wired backwards, or a supply below its forward voltage**, must read 0 A and stay dark, never negative current. Solver tests for reverse polarity and V < vf.
3. **An op-amp gain pushing the output past a rail** clips at the rail; the readout never shows 30 V from a ±12 V part. Solver test: inverting amp, gain 10, 2 V in → −12 V (low rail is −12, output clamps).
4. **Very large resistances** (a 10 MΩ input or a 1 TΩ leak) must solve. Solver test: 1e13 Ω divider gives half the supply.
5. **A layout that names an element the circuit doesn't have** draws a dead part and dots that never move. Content test: every circuit sim's layout parts and flows name elements of its `build()` output.

---

### Task 1: Solver additions (`learn/js/solver.js`)

**Files:** Modify `learn/js/solver.js`; Test `learn/tests/solver.test.js`.

**Interfaces:**
- Produces element types, in addition to R, V, I:
  - `{ id, type: 'S', n1, n2, closed: boolean }`: closed is a 0 V source and carries current n1→n2; open stamps nothing and `i = 0`.
  - `{ id, type: 'D', n1 /* anode */, n2 /* cathode */, vf }`: conducting is a `vf` source (+ at n1); blocking is open with `i = 0`.
  - `{ id, type: 'OA', plus, minus, out, lo, hi }`: ideal op amp, output to ground. Linear means v(plus) = v(minus) and no input current; clipped means v(out) = lo or hi. For OA, `vd = v(out)`, and `i` is the current flowing *into* the output pin from the circuit (absorbed sign, like every other part).
- `solve`/`solveDC` results gain `mode: { [id]: 'on'|'off' }` for diodes and `'linear'|'high'|'low'` for op amps; switches report `'closed'|'open'`.
- Error text unchanged: `Circuit cannot be solved (floating node or short circuit)`. New: `Circuit has no stable state` when the mode search does not settle.

- [ ] **Step 1: Failing tests** in `solver.test.js`:
  - `huge resistances solve`: V 10 V, two 1e13 Ω in series, so the midpoint is 5 V.
  - `switch closed carries current, open carries none`: 9 V, S, 1 kΩ. Closed: i.S1 ≈ 9 mA. Open: i.S1 = 0, i.R1 = 0, no throw.
  - `LED lights forward with vf drop`: 5 V, 150 Ω, D vf 2. Gives i.D1 = 0.02, vd.D1 = 2, mode.D1 = 'on'.
  - `LED reversed or under vf stays dark`: the same loop with the battery reversed, then with V = 1.5. Both give i.D1 = 0 and mode 'off'.
  - `open switch in an LED loop solves`: 9 V, S open, D, 330 Ω. Gives i = 0 everywhere and mode.D1 'off'.
  - `inverting op amp`: Rin 1k, Rf 2k, Vin 1 V, rails ±12. Gives v.out = −2, mode 'linear', v.minus ≈ 0.
  - `op amp clips at the rail`: Rf 10k, Vin 2 V, giving v.out = −12 and mode 'low'. With Vin −2 V: +12 and 'high'.
  - `two LEDs in parallel paths`: 5 V, 100 Ω → node, then red vf 1.8 and green vf 2.2 to ground. The lower-vf LED takes the current and the other is off (i = 0).
  - Existing `errors` test still throws for the floating resistor.
- [ ] **Step 2:** Run `cd learn && node --test tests/solver.test.js`. Expected: the new tests FAIL (unknown element type S/D/OA; the 1e13 divider throws).
- [ ] **Step 3: Implement.**
  - Pivot test: `|A[best][col]| < 1e-12 · colMax[col]`, where colMax is taken from the matrix before elimination; a column of zeros is singular.
  - `nodesOf(el)`: OA gives [plus, minus, out].
  - Mode search: start diodes 'on' and op amps 'linear'. Solve the linear system. Flip the first violator in element order, then repeat, up to 4·(#D + #OA) + 4 rounds. Violators:
    - on-diode with i ≤ 1e-12;
    - off-diode with vd > vf + 1e-9;
    - linear op amp with out > hi + 1e-9 (goes high) or < lo − 1e-9 (goes low);
    - high op amp with v+ − v− < −1e-9, or low op amp with v+ − v− > 1e-9 (back to linear).
  - Islands: nodes that reach ground in the wiring graph (switches closed, diodes on, OA out–gnd) but not in the present mode get one node per island tied to ground by a 1 S conductance. That tie carries no current, because nothing else connects the island.
- [ ] **Step 4:** Run `cd learn && npm test`. Expected: all pass.
- [ ] **Step 5:** Commit `feat: switch, LED and op amp in the circuit solver`.

### Task 2: Drawing the new parts (`learn/js/schematic.js`, `learn/js/layouts.js`)

**Files:** Modify `schematic.js`, `layouts.js`, `css/app.css`; Test `tests/schematic.test.js`, `tests/content.test.js`.

**Interfaces:**
- Consumes the Task 1 element types.
- Part `draw` values: `'switch'` (lever drawn open or closed from the element's `closed` on each update), `'led'` (triangle a→b with a bar at b, two emission arrows, and a red glow with opacity = i / `ledFull`; option `ledFull`, default 0.02 A) and `'opamp'`.
- Op-amp part: `{ el, draw: 'opamp', at: [x, y], flip?: boolean }`. Export `opampPins(part) → { minus, plus, out }`: minus at (x−36, y−14), plus at (x−36, y+14), out at (x+36, y). With `flip`, plus and minus swap. Its label is `+` and `−` at the inputs.
- `layout.grounds: [[x, y], …]` draws a ground symbol hanging below each point.
- A part label for S/D/OA shows `p.text` (default: the element id). For R/V/I it shows the value as now.
- `layouts.js`: `ledLoop({ withSwitch = true })` draws battery left, switch top, resistor right and LED bottom, with ids V1, S1, R1, D1.
- Content test: every circuit sim's layout `parts[].el` and `wires[].flow[].el` name elements in `build(startCtrl)`.

- [ ] **Step 1: Failing tests.**
  - `ledLoop layout references its elements`, plus wire flows in loop order.
  - `opampPins` positions, with and without flip.
  - The content-test layout check, run over CA first: it passes today, so mutate a copy in the test to prove it fails (`assert.throws` on a helper `layoutProblems(sim)` that returns names missing from the build).
- [ ] **Step 2:** Run `node --test tests/schematic.test.js tests/content.test.js`. Expected: FAIL (no ledLoop, opampPins, layoutProblems).
- [ ] **Step 3: Implement.** Use the same stroke styles as the existing symbols. The glow gradient is red for LEDs (`#f87171`) and stays yellow for bulbs.
- [ ] **Step 4:** Run `cd learn && npm test`. Expected: all pass.
- [ ] **Step 5:** Commit `feat: draw switches, LEDs, op amps and grounds`.

### Task 3: Electronics starter (`learn/subjects/el/unit1.js`, unit id `el-u1`, "First circuits")

Sources: LIEC Vol I ch. 1 ("Electric circuits", open/closed and switch), ch. 5 (series and parallel); LIEC Vol III ch. 3 (diode as one-way, LEDs: forward voltage, series resistor).

- **el-u1-l1 Parts & symbols:**
  - Explain the symbols: battery (long plate +), resistor, switch, LED, all in `ledLoop`.
  - Sim: close the switch to light the LED.
  - Choice: what an open switch does.
  - Choice: the LED symbol's direction (anode to cathode).
  - Sim-task: the battery is reversed (a toggle flips it) and the LED is dark. Make it light.
  - Choice: an open circuit means no current anywhere in the loop.
- **el-u1-l2 LEDs and the current-limiting resistor:**
  - Explain the forward voltage drop, so the resistor takes the rest: I = (Vs − Vf)/R.
  - Sim with an R slider: set the LED current to about 20 mA.
  - Numeric: I from Vs, Vf, R (generated).
  - Numeric: the R needed for a target current.
  - Sim-task: hit a generated current target within ±1 mA.
  - Choice: what happens with no resistor.
- **el-u1-l3 Series vs parallel bulbs:**
  - Two 100 Ω bulbs (fixed-R simplification said out loud) with a series/parallel toggle.
  - Sim: compare the glow.
  - Choice: same current in series.
  - Numeric: total R for series and parallel.
  - Numeric: current in each parallel bulb.
  - Sim-task: one bulb's switch opened. Which arrangement keeps the other lit?
  - Choice: household outlets are wired in parallel. *Only if the source supports it; otherwise cut.*

### Task 4: Embedded starter (`learn/subjects/emb/unit1.js`, `emb-u1`, "Pins & signals")

Sources: Valvano C4 (VIL 1.3 V, VIH 2.0 V, VOL 0.4 V, VOH 2.4 V for the TM4C123), C8 (LED resistor R = (VOH − Vd)/Id; pull-up/pull-down 10 kΩ; input current < 2 µA), C6 (LaunchPad switches use internal pull-ups, negative logic).

- **emb-u1-l1 Digital signals:**
  - Scene: a 0–3.3 V bar with LOW (< 1.3), the gap, and HIGH (> 2.0), and a marker at the slider voltage.
  - Sim: put the voltage in the gap (the input's value isn't defined there).
  - Choices on VIL/VIH.
  - Numeric: noise margin VOH − VIH = 0.4 V (and VIL − VOL = 0.9 V).
  - Sim-task: a generated voltage band.
- **emb-u1-l2 A GPIO pin driving an LED:**
  - Circuit: the pin as a source with a HIGH/LOW toggle (3.3 V / 0 V), R slider, LED vf from the source's example.
  - Sim: turn it on (output HIGH).
  - Numeric: R for a target current from VOH.
  - Choice: positive vs negative logic wiring.
  - Sim-task: hit a target current.
- **emb-u1-l3 Reading a button: pull-up resistors:**
  - Circuit: 3.3 V, 10 kΩ pull-up, pin node, button to ground.
  - Readout: pin voltage and the logic level read (1/0 via the VIL/VIH thresholds as a number).
  - Sim: press the button and read 0.
  - Choice: negative logic.
  - Numeric: current through the pull-up while pressed (0.33 mA).
  - Choice: why not leave the pin floating (text only, not simulated).
  - Sim-task: pick the pull-up value so the pressed current stays under a generated limit.

### Task 5: Semiconductors starter (`learn/subjects/semi/unit1.js`, `semi-u1`, "Inside a semiconductor")

Sources: Fiore *Semiconductor Devices* §1.2–1.4, §2.2, §2.4; LIEC Vol III ch. 2–3.

- **semi-u1-l1 Band gap:**
  - Scene: valence and conduction bands with a gap slider (eV).
  - Classify a material as conductor (overlap), semiconductor (small gap, Si's value from the source) or insulator (large gap).
  - Sim plus choices.
  - Sim-task: set a gap that makes a semiconductor.
- **semi-u1-l2 Doping:**
  - Scene: a lattice of Si atoms, with toggles for a phosphorus or boron dopant. Shows the extra free electron or the hole.
  - Choices: n-type and p-type, majority carriers, valence electrons 5 vs 3.
  - Sim-task: make n-type.
- **semi-u1-l3 The diode I–V curve:**
  - Scene: plot of the Shockley curve (Is and n chosen so the knee sits near 0.6–0.7 V, said out loud), with a V slider, the operating point and a readout of I.
  - Sim: find the knee.
  - Choice: reverse bias gives a tiny current.
  - Numeric: the constant-drop model, I = (Vs − 0.7)/R.
  - Sim-task: reach a current target.

### Task 6: Analog starter (`learn/subjects/analog/unit1.js`, `analog-u1`, "Dividers, op amps & filters")

Sources: LIEC Vol I ch. 6 (voltage divider), ch. 8 (meter loading); Fiore *Op Amps* §3.4 (inverting amplifier, Av = −Rf/Ri); LIEC Vol II ch. 8 (RC low-pass: fc = 1/(2πRC), 70.7 %).

- **analog-u1-l1 Voltage dividers and loading:**
  - Circuit: 12 V, R1, R2, and a load RL with a connect toggle.
  - Sim: unloaded Vout = 6 V; connect a 10 kΩ load and watch it drop.
  - Numeric: the divider formula.
  - Numeric: the loaded output.
  - Sim-task: pick an RL that keeps Vout within 5 % of 6 V.
- **analog-u1-l2 The inverting op-amp amplifier:**
  - Circuit with the op-amp part, ±12 V rails (ideal rails said out loud).
  - Sliders: Vin and Rf.
  - Readouts: Vout and gain.
  - Sim: get a gain of −4.
  - Numeric: Vout = −(Rf/Ri)·Vin.
  - Sim: drive it into clipping.
  - Choice: virtual ground.
  - Sim-task: a target Vout.
- **analog-u1-l3 The RC low-pass filter:**
  - Scene: input and output sine waves over two periods at frequency f, with output amplitude 1/√(1 + (f/fc)²).
  - Sim: find the frequency where the output is 70.7 %.
  - Numeric: fc from R and C.
  - Choice: what happens well above fc.
  - Sim-task: a generated attenuation target.

### Task 7: Power starter (`learn/subjects/power/unit1.js`, `power-u1`, "Power & converters")

Sources: ModEL `mod_dc2dc` (efficiency = Pout/Pin, linear regulator efficiency ≈ Vload/Vsrc, buck Vload = D·Vsource); Fiore *Op Amps* §8.3–8.4 (linear and switching regulators).

- **power-u1-l1 Power and efficiency:**
  - Circuit: source, a series loss resistor, and a load slider.
  - Readouts: Pin, Pout, η.
  - Sim: η over 90 %.
  - Numeric: η from Pin and Pout.
  - Numeric: the power lost as heat.
  - Sim-task: a target load power.
- **power-u1-l2 Linear vs switching regulators:**
  - Scene: bars of Pin, Pout and loss for a linear regulator (η ≈ Vout/Vin) and a switching one (a fixed typical efficiency from the source).
  - Vin slider, with 5 V at 1 A out.
  - Numeric: linear loss (Vin − Vout)·I.
  - Choices.
  - Sim-task.
- **power-u1-l3 The buck converter:**
  - Scene: the switch-node PWM waveform between 0 and Vin, with a D slider and a dashed average at D·Vin.
  - Sim: make 3 V from 12 V.
  - Numeric: Vout from D and Vin.
  - Numeric: D for a target.
  - Choice: why a switch wastes little power (on: no voltage across it; off: no current).
  - Sim-task.

### Task 8: Smoke test, catalog, docs

**Files:** `learn/subjects/{el,emb,semi,analog,power}.js` (import `unit1` in place of the first placeholder), `learn/tests/e2e/smoke.mjs`, `README.md`, `learn/index.html` meta.

- [ ] Smoke:
  - 6 'soon' tiles.
  - The five tiles show 0/3.
  - Every new lesson plays to the end.
  - The LED lesson: closing the switch lights the LED (`.glow` opacity > 0.5) and opening it darkens it.
  - At 320 px the op-amp step has no sideways scroll.
- [ ] README: twelve playable subjects. Meta mentions the new parts.
- [ ] Run `cd learn && npm test` and `node tests/e2e/smoke.mjs`. Expected: all pass.
- [ ] Commit `test: smoke covers the five new starters; docs`.

### Task 9: Fact-check (`docs/superpowers/factchecks/2026-12-10-stage4.md`)

- [ ] Read each cited section from the fetched pages. List every factual claim with its supporting quote, fix mismatches in the unit files, and cut unsupported claims. Confirm each book's license on the book itself.
- [ ] Run `cd learn && npm test`. Expected: all pass.
- [ ] Commit `docs: stage 4 fact-check`.
