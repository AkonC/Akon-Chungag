# Second Units, Stage 7 (Circuit Analysis, Electronics, Semiconductors, Analog, Power) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 2 playable in five circuit subjects: Circuit Analysis "KVL & KCL", Electronics "Diodes & LEDs", Semiconductors "The p–n junction", Analog "Diode circuits" and Power "Boost & buck-boost". 15 lessons, grounded in their books.

**Architecture:**
- Content on the existing circuit and scene engines.
- One engine change: the schematic gains a plain `diode` symbol and a `zener` symbol. `layoutProblems` also reports a layout part whose symbol name the schematic doesn't know, so a typo can't draw nothing.
- No solver change: Fiore models a Zener as open below V_Z and as a V_Z source above it. That is a `D` element with `vf = V_Z`, wired cathode-first.
- Each unit is `learn/subjects/<id>/unit2.js` and is imported by `learn/subjects/<id>.js` in place of the `<id>-u2` placeholder.

**Tech Stack:** vanilla ES modules, SVG, node:test, Playwright smoke. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 2: second units" (stage 7), plus Quality checks and Sources.

## Global Constraints

- Copy Ohmie's format and subject list only. Never copy its name, logo, art or wording. Lesson text is our own words. No problems are copied from the books; our numbers differ from their worked examples.
- Every lesson has 5–9 steps, at least one sim or sim-task, and `sources` citing the sections it uses. Simplifications are said out loud.
- A second unit doesn't re-teach unit 1. For example, el-u1 already sizes an LED resistor and semi-u1 already has the diode I–V curve.
- Sources, all readable from this environment:
  - Kuphaldt, *Lessons In Electric Circuits* (LIEC), `www.ibiblio.org/kuphaldt/electricCircuits/`:
    - Vol. I ch. 5 (`DC/DC_5.html`), ch. 6 (`DC/DC_6.html`: voltage dividers, KVL, current dividers, KCL) and ch. 7 (`DC/DC_7.html`: series-parallel analysis).
    - Vol. III ch. 3 (`Semi/SEMI_3.html`): Introduction, Zener diodes, Light-emitting diodes (forward voltage 1.6 V to over 3 V by colour, typical 20 mA, dropping-resistor power, parallel LEDs each with their own resistor, series strings).
  - Fiore, *Semiconductor Devices: Theory and Application* (LibreTexts, CC BY-NC-SA 4.0), base `eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/`:
    - §2.2 The PN Junction (depletion region, barrier potential about 0.7 V for Si and 0.3 V for Ge, LEDs 1.5–3 V; reverse bias widens the depletion region; breakdown by the Zener effect below about 5–6 V, avalanche above);
    - §2.4 Diode Circuit Models (first, second and third approximations);
    - §2.5.1 Zener Diode (open below V_Z, a V_Z source above);
    - §3.3 Clippers (shunt diode clips at 0.7 V; biased clipper at V_bias + 0.7; dual clipper);
    - §3.4 Clampers (positive clamper puts the negative peak at about −0.7 V; biased clamper; RC much longer than the period).
  - Kuphaldt, ModEL `mod_dc2dc.pdf` (CC BY 4.0), `www.ibiblio.org/kuphaldt/socratic/model/mod_dc2dc.pdf`: §3.6 Boost converter (V_load = V_source/(1 − D), unloaded; limiting cases), §3.7 Inverting converter (V_load = D·V_source/(1 − D), inverted polarity), and the tutorial's opening on power conservation in converters.
- Answers are computed by code. Every numeric question runs 25 seeds with finite, non-zero answers. Every goal is reachable on its controls' grid and not met at the start. Sliders have at most 40 steps. All of this is in the existing content test.
- Phone width 320 px: nothing overflows, and side labels don't collide.

## Review Focus

1. **Two diodes in parallel with different forward voltages** (red 1.8 V and green 2.2 V LEDs on one resistor), and **a Zener right at breakdown** (V_in = 13 V with a 12 V Zener). Expected: the red LED takes all the current and the green stays dark. At 13 V the Zener carries about 0 A and V_out is 12 V. Pinned by `tests/diodes.test.js` (Tasks 3, 4).
2. **A negative battery setting** (−6 V) drawn with the battery's + at the top. Expected: current 0, diode voltage −6 V, and the lesson says that a negative setting means the battery is turned around. Pinned by `tests/diodes.test.js` (Task 3).
3. **A clip level above the signal's peak, or a clamper switched out.** Expected: the output is the input unchanged. Pinned by `tests/analog.test.js` (Task 5).
4. **The inverting converter at D = 0.** Expected: V_out reads "0 V", never "−0 V". At D = 0.8 every readout is finite. Pinned by `tests/power.test.js` (Task 6).
5. **The KVL and KCL readouts** (sum of drops; battery current vs branch currents). Expected: they match the battery voltage and the branch-current sum at every slider setting. Pinned by `tests/ca.test.js` (Task 2).

---

### Task 1: Diode and Zener symbols; unknown symbols reported (`learn/js/schematic.js`, `learn/js/sim-state.js`)

**Interfaces:** Produces `SYMBOLS` (exported from `js/schematic.js`), the Set of draw names the schematic can draw: resistor, battery, isource, bulb, switch, led, diode, zener, opamp. Produces `layoutProblems(sim, vals)`, which now also returns `'<el>: unknown symbol <draw>'` for each such part. Tasks 3–5 draw `diode` and `zener`.

- [ ] Test (`tests/schematic.test.js`): layoutProblems returns `['R1: unknown symbol resistr']` for the seriesLoop sim with R1's draw changed to `'resistr'`. With draw `'diode'` and with `'zener'` it returns `[]`.
- [ ] Run `cd learn && node --test tests/schematic.test.js`. Expected: the unknown-symbol case fails.
- [ ] Add `SYMBOLS` and the check, plus `drawSymbol` branches. `diode` is the LED triangle and bar without the arrows. `zener` is the same, with the bar's ends bent: short ticks, one at each end, pointing opposite ways. The triangle points from `a` to `b` (anode to cathode).
- [ ] Run `cd learn && npm test`. Expected: all pass, because no existing layout uses an unknown symbol.
- [ ] Render a small gallery (diode and Zener, horizontal and vertical) at 375 px and look at it.
- [ ] Commit `feat: diode and Zener symbols; report unknown symbols`.

### Task 2: Circuit Analysis unit 2 (`learn/subjects/ca/unit2.js`, `ca-u2`, "KVL & KCL")

**Interfaces:**
- Consumes `formatSI`, `near` and `pick` (as ca/unit1 does).
- Exports `kvlCircuit(R2)`, `kclCircuit(R3)` and `spCircuit(R3)`, the circuit builders, for `tests/ca.test.js`.
- The default export replaces the placeholder in `subjects/ca.js`.

Layouts are drawn in the unit file. Side labels must not collide at 320 px.

- **ca-u2-l1 "Kirchhoff’s voltage law"** (LIEC I ch. 6 "Voltage divider circuits", "Kirchhoff's Voltage Law (KVL)"; ch. 5 "Simple series circuits"). The loop is V1 = 12 V with R1 = 1 kΩ, R2 (slider) and R3 = 2 kΩ in series. Readouts: drops across R1, R2 and R3, and their sum.
  1. Explain + figure: in series, one current flows through every part, and the drops add up to the source. KVL says that around any loop the voltages add to zero, with rises counted + and drops counted −.
  2. Sim: R2 from 0.5 to 10 kΩ in steps of 0.5 kΩ, start 1 kΩ (3 V). Goal: V_R2 = 6 V within 1% (R2 = 3 kΩ).
  3. Choice: as R2 grew, the sum of the drops stayed at 12 V.
  4. Numeric: the missing drop 9 − a − b, with a ∈ {2, 2.5, 3} and b ∈ {1.5, 3.5, 4} (V).
  5. Explain: the voltage divider, V_R2 = V_s·R2/(R1 + R2).
  6. Numeric: divider output, with V_s ∈ {10, 12, 15}, R1 ∈ {1k, 2.2k, 4.7k} and R2 ∈ {1k, 3.3k, 10k}.
  7. Sim-task: V_R2 ∈ {4, 8, 9} V within 1% (R2 = 1.5k, 6k, 9k).
- **ca-u2-l2 "Kirchhoff’s current law"** (LIEC I ch. 6 "Current divider circuits", "Kirchhoff's Current Law (KCL)"; ch. 5 "Simple parallel circuits"). The circuit is V1 = 6 V with R1 = 1 kΩ, R2 = 2 kΩ and R3 (slider) in parallel. Readouts: I1, I2, I3, and the battery current |i(V1)|.
  1. Explain + figure: every branch has the full battery voltage. KCL says the currents into a node equal the currents out.
  2. Sim: R3 from 0.5 to 6 kΩ in steps of 0.5 kΩ, start 6 kΩ (total 10 mA). Goal: battery current 15 mA (R3 = 1 kΩ).
  3. Choice: lowering R3 left I1 and I2 unchanged.
  4. Numeric: a + b − c mA out of the fourth wire, with a ∈ {10, 12, 20}, b ∈ {3, 5, 8} and c ∈ {4, 6, 9}. The answer is in A.
  5. Explain: the two-resistor current divider, I1 = I·R2/(R1 + R2): the smaller resistor takes more.
  6. Numeric: the divider, with I ∈ {10, 20, 30} mA, R1 ∈ {1k, 2k} and R2 ∈ {3k, 4k}.
  7. Sim-task: battery current ∈ {12, 13, 21} mA within 1% (R3 = 2k, 1.5k, 0.5k).
- **ca-u2-l3 "Series-parallel circuits"** (LIEC I ch. 7 "What is a series-parallel circuit?", "Analysis technique"). The circuit is V1 = 12 V with R1 = 1 kΩ in series with R2 = 2 kΩ ∥ R3 (slider). Readouts: V across the pair, I(R1), I2 and I3.
  1. Explain + figure: reduce the parallel pair, add R1, find the total current, then work back out with Ohm's law, KVL and KCL.
  2. Sim: R3 from 0.5 to 10 kΩ in steps of 0.5 kΩ, start 10 kΩ (7.5 V). Goal: V_pair = 6 V (R3 = 2 kΩ).
  3. Numeric: R2∥R3, with R2 ∈ {1k, 2k, 6k} and R3 ∈ {3k, 6k, 12k} (Ω).
  4. Numeric: R1 + R/2 for two equal resistors R in parallel, with R1 ∈ {1k, 2.2k} and R ∈ {2k, 4.7k}.
  5. Choice: removing R3 lowers the battery current, because the total resistance rises.
  6. Numeric: I2 with R2 = R3 = R ∈ {2k, 4k, 6k}: I = 12/(1k + R/2) and I2 = I/2. This gives 3, 2 and 1.5 mA.
  7. Sim-task: I3 ∈ {4.8, 3, 1.2} mA within 1% (R3 = 1k, 2k, 6k).
- [ ] Test (`tests/ca.test.js`, written first; RED because the module is missing):
  - for every R2 on the l1 grid, the three drops sum to 12 V within 1e-9;
  - for every R3 on the l2 grid, |i(V1)| equals I1 + I2 + I3 within 1e-12;
  - spCircuit(2000) gives V_pair = 6 V.
- [ ] Build the unit and wire `ca.js`. Run `cd learn && npm test`. Expected: all pass.
- [ ] Commit `feat: Circuit Analysis unit 2 (KVL & KCL)`.

### Task 3: Electronics unit 2 (`learn/subjects/el/unit2.js`, `el-u2`, "Diodes & LEDs")

**Interfaces:**
- Consumes the `diode` symbol from Task 1 and `ledLoop` from `js/layouts.js`.
- Exports `diodeLoop(V)`, `sharedLeds(V)` and `ownLeds(Rg)` for `tests/diodes.test.js`.

- **el-u2-l1 "The diode: a one-way valve"** (LIEC III ch. 3 "Introduction"). The loop is the battery (slider), R1 = 100 Ω and a silicon diode D1 (vf 0.7), drawn as `diode`. Readouts: current and the diode's voltage.
  1. Explain + figure: forward bias conducts and keeps about 0.7 V; reverse bias blocks like an open switch. A negative battery setting means the battery is turned around.
  2. Sim: battery from −6 to 6 V in steps of 0.5 V, start −3 V. Goal: I ≥ 20 mA (3 V).
  3. Choice: why reversed gives zero current and the whole battery voltage across the diode (it acts as an open switch).
  4. Choice: a silicon diode's forward voltage is about 0.7 V. The distractors are 0.3 V (germanium), 7 V and 0 V.
  5. Numeric: I = (V − 0.7)/R, with V ∈ {5, 9, 12} and R ∈ {220, 470, 1000}.
  6. Sim-task: I ∈ {13, 33, 53} mA within 1% (2, 4 and 6 V).
- **el-u2-l2 "LED colours and resistor power"** (LIEC III ch. 3 "Light-emitting diodes"). The loop is ledLoop without a switch: 18 V, red LED vf 2 V, R slider. Readouts: LED current and the resistor's power V_R·I.
  1. Explain + figure: Vf runs from about 1.6 V (red) to over 3 V (blue, white), and 20 mA is typical. The resistor takes V_s − V_f and turns V_R·I into heat.
  2. Sim: R from 300 to 1600 Ω in steps of 50 Ω, start 300 Ω. Goal: I = 20 mA within 2% (800 Ω, 0.32 W).
  3. Choice: 0.32 W needs a ½ W resistor. The other options are ⅛ W, ¼ W, and "resistors don't heat up".
  4. Numeric: P = (V_s − V_f)·0.02, with V_s ∈ {5, 9, 12} and V_f ∈ {2, 3.2} (W).
  5. Choice: from the same 5 V at 20 mA, the blue LED needs the smaller resistor.
  6. Numeric: R = (V_s − V_f)/I, with V_s ∈ {5, 9}, colour ∈ {red 2.0, green 2.2, blue 3.2} and I ∈ {10, 20} mA.
  7. Sim-task: I ∈ {10, 16, 12.8} mA within 1% (1600, 1000, 1250 Ω).
- **el-u2-l3 "Several LEDs: series or parallel"** (LIEC III ch. 3 "Light-emitting diodes").
  1. Explain + figure (shared-resistor circuit): in series, the Vf values add, so the supply must exceed the sum. In parallel, the LEDs share one voltage.
  2. Sim, `sharedLeds(V)`: supply from 3 to 12 V in steps of 0.5 V, start 3 V. One 330 Ω resistor feeds red (1.8 V) ∥ green (2.2 V). Readouts: both currents. Goal: red ≥ 20 mA (8.5 V). The done text says green stays dark because red holds the voltage at 1.8 V. The lesson says aloud that our LEDs are fixed drops, and real ones share a little, but very unevenly.
  3. Choice: why green is dark.
  4. Explain: the fixes are a resistor per LED, or a series string with one resistor, which is more efficient (LIEC).
  5. Choice: three red LEDs (about 2 V each) in series on 5 V stay dark, because they need about 6 V.
  6. Numeric: R = (V_s − N·2)/0.02, with V_s ∈ {9, 12} and N ∈ {2, 3}.
  7. Sim-task, `ownLeds(Rg)`: 9 V; red with its own 360 Ω (20 mA); green's resistor from 200 to 980 Ω in steps of 20 Ω, start 200 Ω. Goal: green's current within 2% of red's (340 Ω).
- [ ] Test (`tests/diodes.test.js`, first; RED because the module is missing):
  - `diodeLoop(-6)` gives i(D1) = 0 and vd(D1) = −6;
  - `diodeLoop(3)` gives 23 mA;
  - `sharedLeds(9)` gives red (9 − 1.8)/330 and green 0;
  - `ownLeds(340)` gives both at 20 mA within 1e-9.
- [ ] Build, wire `el.js`, run `npm test`. Commit `feat: Electronics unit 2 (Diodes & LEDs)`.

### Task 4: Semiconductors unit 2 (`learn/subjects/semi/unit2.js`, `semi-u2`, "The p–n junction")

**Interfaces:**
- Consumes the `zener` symbol (Task 1), and `IS = 1e-14` A and `VT = 0.026` V as semi/unit1 uses them (import them if exported; otherwise export them from unit1).
- Exports `junctionI(V)` (current with breakdown) and `zenerReg(Vin)` (the regulator circuit) for tests.

- **semi-u2-l1 "The depletion region"** (Fiore §2.2). Scene: a P block (holes as hollow circles) beside an N block (electrons as dots). A step control "▶ Let carriers cross", with n from 0 to 4, grows the shaded depletion region and the barrier: readout barrier = 0.7·n/4 V. The lesson says aloud that this happens almost at once in a real junction.
  1. Explain + figure (n = 4).
  2. Sim: goal n = 4.
  3. Choice: the depletion region has no free carriers.
  4. Choice: the biggest barrier is an LED's (1.5–3 V), against Si 0.7 V and Ge 0.3 V.
  5. Explain: the barrier is why a diode needs about 0.7 V before it conducts.
  6. Numeric: N conducting diodes in series drop N·vf, with N ∈ {2, 3, 4} and material Si 0.7 or Ge 0.3.
- **semi-u2-l2 "Bias and breakdown"** (Fiore §2.2). Scene: the I–V curve from −10 to 1 V, with I from −0.35 to 0.35 A and a dot at the bias. Above the curve, a junction bar whose depletion width ∝ √(0.7 − V), collapsing at V ≥ 0.7. The lesson says the width is drawn to show the trend, not to scale. junctionI(V) = IS(e^{V/VT} − 1) for V > −6.8, and −IS − (−V − 6.8)/10 at or below −6.8. The bias slider runs from −10 to 0.8 V in steps of 0.4 V, start 0. Grid values are computed as integers × 0.4 to keep −6.8 exact.
  1. Explain + figure: forward bias narrows the region and conducts past about 0.7 V. Reverse bias widens it and blocks, until breakdown.
  2. Sim: goal I ≥ 1 mA (0.8 V).
  3. Choice: reverse bias widens the region, with almost no current.
  4. Sim-task: reverse current ≥ 20 mA (−7.2 V).
  5. Choice: breakdown below about 5–6 V in heavily doped junctions is the Zener effect.
  6. Choice: ordinary diodes shouldn't run in breakdown; Zeners are made for it.
- **semi-u2-l3 "The Zener regulator"** (Fiore §2.5.1; LIEC III ch. 3 "Zener diodes"). The circuit is V_in (slider), R_s = 100 Ω, a 12 V Zener (D with vf 12, n1 = out, n2 = gnd, drawn `zener` with the cathode up) and R_L = 1.2 kΩ. Readouts: V_out, Zener current and load current. The lesson says aloud that we use Fiore's model: open below 12 V, a 12 V source above.
  1. Explain + figure (18 V).
  2. Sim: V_in from 0 to 24 V in steps of 1 V, start 6 V (5.54 V out). Goal: Zener current ≥ 2 mA (14 V).
  3. Choice: from 15 to 24 V, V_out stays at 12 V and the Zener takes the extra current.
  4. Numeric: I_s = (V_in − V_Z)/R_s, with V_in ∈ {15, 18, 24}, V_Z ∈ {5.1, 12} and R_s ∈ {100, 220, 470}.
  5. Numeric: I_Z = (V_in − 12)/R_s − 12/R_L, with V_in ∈ {18, 24}, R_s ∈ {100, 150} and R_L ∈ {1.2k, 2.4k}.
  6. Numeric: P_Z = V_Z·I_Z, with V_Z ∈ {5.1, 12} and I_Z ∈ {10, 20, 50} mA.
  7. Sim-task: I_Z ∈ {10, 20, 50} mA within 1% (14, 15, 18 V).
- [ ] Tests (added to `tests/diodes.test.js` first; RED):
  - zenerReg(13) gives V_out = 12 within 1e-6 and |I_Z| < 1e-6;
  - zenerReg(18) gives I_Z = 0.05;
  - zenerReg(6) gives I_Z = 0 and V_out = 6·1200/1300;
  - junctionI(−7.2) = −0.04 within 1e-6;
  - junctionI(0.8) > 1e-3.
- [ ] Build, wire `semi.js`, run `npm test`. Commit `feat: Semiconductors unit 2 (The p–n junction)`.

### Task 5: Analog unit 2 (`learn/subjects/analog/unit2.js`, `analog-u2`, "Diode circuits")

**Interfaces:** Exports `clipOut(vin, bias)` = min(vin, bias + 0.7) and `clampOut(vin, vp, bias, on)` = on ? vin + vp + bias − 0.7 : vin, for `tests/analog.test.js`.

- **analog-u2-l1 "Diode models"** (Fiore §2.4). The loop is V (slider), R = 1 kΩ and a silicon diode (`diode` symbol). Readouts: the current (second approximation, from the solver), the ideal-model current V/R, and the ideal model's error 0.7/(V − 0.7)·100 %.
  1. Explain + figure: the first, second and third approximations; the second is usually enough.
  2. Sim: V from 1 to 20 V in steps of 0.5 V, start 1 V. Goal: error ≤ 10% (8 V).
  3. Numeric: (E − 0.7)/R, with E ∈ {5, 9, 15} and R ∈ {1k, 2.2k, 4.7k}.
  4. Numeric: the third approximation (E − 0.7)/(R + R_bulk), with E ∈ {3, 5}, R ∈ {100, 220} and R_bulk ∈ {5, 10}.
  5. Choice: the ideal model is fine when the supply is much bigger than 0.7 V.
  6. Sim-task: 12 V, R from 0.5 to 10 kΩ in steps of 0.25 kΩ, start 10 kΩ. I ∈ {11.3, 5.65, 2.825} mA within 1% (1k, 2k, 4k).
- **analog-u2-l2 "Clippers"** (Fiore §3.3). Scene: three cycles of the input sine (muted, dashed) and of the output clipOut (accent), with a dashed line at the clip level. Readout: the output's highest point. The lesson says aloud that the picture ignores the slight rounding near the clip level.
  1. Explain + figure (amplitude 10, bias 4.3, clip at 5).
  2. Sim: amplitude 8 V; bias from 0 to 9.5 V in steps of 0.5 V, start 9.5 V. Goal: peak 3.7 V (bias 3).
  3. Choice: why 3.7 V and not 3 V (the diode's 0.7 V).
  4. Numeric: clip level V_bias + 0.7, with V_bias ∈ {2, 4.3, 9.3}.
  5. Explain + figure: the negative and dual clippers.
  6. Numeric: a dual clipper's peak-to-peak output with a 12 V peak input: (V1 + 0.7) + (V2 + 0.7), with V1 ∈ {3, 5} and V2 ∈ {2, 4}.
  7. Sim-task: amplitude 6 V; top at {2.2, 4.7, 5.2} V (bias 1.5, 4, 4.5).
- **analog-u2-l3 "Clampers"** (Fiore §3.4). Scene: input and output sines, with a dashed zero line.
  1. Explain + figure: the capacitor charges to the peak through the diode, then acts like a battery. A positive clamper puts the negative peak at about −0.7 V. RC must be much longer than the period.
  2. Sim: amplitude from 1 to 10 V in steps of 1 V, start 2 V, plus a toggle "Clamper connected", start off. Readout: the output's highest point. Goal: ≥ 15 V (clamper on, 8 V).
  3. Choice: the output's lowest point is about −0.7 V.
  4. Numeric: the top of a positive clamper's output, 2V_p − 0.7, with V_p ∈ {3, 5, 12}.
  5. Explain: the biased clamper (lowest point at V_bias − 0.7) and the negative clamper.
  6. Numeric: 2V_p + V_bias − 0.7, with V_p ∈ {4, 6, 10} and V_bias ∈ {2.7, 5.7}.
  7. Choice: RC must be much longer than the input's period.
  8. Sim-task: V_p = 5; bias from 0 to 10 V in steps of 0.5 V, start 0. Lowest point ∈ {1.3, 3.8, 6.3} V (bias 2, 4.5, 7).
- [ ] Test (`tests/analog.test.js`, first; RED):
  - clipOut(5, 9.5) = 5 (no clipping) and clipOut(8, 3) = 3.7;
  - clampOut(−5, 5, 0, false) = −5 and clampOut(−5, 5, 0, true) = −0.7;
  - clampOut(5, 5, 2, true) = 11.3.
- [ ] Build, wire `analog.js`, run `npm test`. Commit `feat: Analog unit 2 (Diode circuits)`.

### Task 6: Power unit 2 (`learn/subjects/power/unit2.js`, `power-u2`, "Boost & buck-boost")

**Interfaces:** Exports `boostOut(vin, d)` = vin/(1 − d) and `invertOut(vin, d)` = −d·vin/(1 − d), written so d = 0 gives +0, for `tests/power.test.js`.

Scenes: three periods of the switch signal (on/off at duty D) above two bars, V_in and V_out. The inverting converter's bar goes below zero.

- **power-u2-l1 "The boost converter"** (ModEL §3.6). V_in = 12 V; D from 0 to 0.8 in steps of 0.05, start 0.
  1. Explain + figure (D = 0.5): a boost does for DC what a step-up transformer does for AC; V_out = V_in/(1 − D) at light load.
  2. Sim: goal 48 V (D = 0.75).
  3. Choice: at D = 0, V_out = V_in.
  4. Numeric: V_out, with V_in ∈ {5, 12, 24} and D ∈ {0.2, 0.5, 0.6}.
  5. Numeric: D = 1 − V_in/V_out, for pairs {(5, 12), (9, 15), (12, 20), (6, 24)}.
  6. Choice: a real load makes V_out sag below the formula.
  7. Sim-task: V_out ∈ {16, 24, 30} V (D = 0.25, 0.5, 0.6).
- **power-u2-l2 "Power in, power out"** (ModEL tutorial opening, §3.6). V_in = 12 V; the load draws 0.4 A; same D slider. Readouts: V_out, I_in = 0.4/(1 − D), and P_out.
  1. Explain: a converter doesn't make energy. Ideally P_in = P_out, so a boost draws more current than it delivers. With efficiency η, P_in = P_out/η.
  2. Sim: goal I_in = 1 A (D = 0.6).
  3. Numeric: I_in = I_out·V_out/V_in, with V_in ∈ {5, 12}, V_out ∈ {15, 24} and I_out ∈ {0.2, 0.5, 1}.
  4. Numeric: I_in = V_out·I_out/(η·V_in), with V_in = 12, V_out ∈ {24, 36}, I_out ∈ {0.5, 1} and η ∈ {0.85, 0.9}.
  5. Choice: a boost that triples the voltage draws about three times its output current.
  6. Sim-task: I_in ∈ {0.8, 1.6, 0.5} A (D = 0.5, 0.75, 0.2).
- **power-u2-l3 "The inverting buck-boost"** (ModEL §3.7). V_in = 12 V; same D slider.
  1. Explain + figure: V_out = −D·V_in/(1 − D). It can be smaller or larger than V_in, and has the opposite polarity.
  2. Sim: goal V_out = −12 V (D = 0.5).
  3. Choice: below D = 0.5 the output is smaller than the input; above, larger.
  4. Numeric (signed): −D·V_in/(1 − D), with V_in ∈ {9, 12, 24} and D ∈ {0.25, 0.4, 0.6}.
  5. Choice: for −5 V from a 12 V supply, use the inverting buck-boost.
  6. Numeric: D = |V_out|/(|V_out| + V_in), for pairs {(12, 4), (12, 36), (9, 18), (24, 8)}.
  7. Sim-task: V_out ∈ {−4, −18, −28} V (D = 0.25, 0.6, 0.7).
- [ ] Test (`tests/power.test.js`, first; RED):
  - boostOut(12, 0.75) = 48 within 1e-9;
  - invertOut(12, 0.6) = −18;
  - Object.is(invertOut(12, 0), 0);
  - formatValue(invertOut(12, 0), 'V') has no minus sign.
- [ ] Build, wire `power.js`, run `npm test`. Commit `feat: Power unit 2 (Boost & buck-boost)`.

### Task 7: Smoke, docs

- [ ] `tests/e2e/smoke.mjs`: play all 15 lessons to the end (the existing per-lesson targets format). Targets for each lesson's first sim:
  - ca-u2-l1 [3000], ca-u2-l2 [1000], ca-u2-l3 [2000];
  - el-u2-l1 [3], el-u2-l2 [800], el-u2-l3 [8.5];
  - semi-u2-l1 (step button), semi-u2-l2 [0.8], semi-u2-l3 [14];
  - analog-u2-l1 [8], analog-u2-l2 [3], analog-u2-l3 (toggle on, amplitude 8);
  - power-u2-l1 [0.75], power-u2-l2 [0.6], power-u2-l3 [0.5].
  
  Check that the subject pages for these five show unit 2 unlocked. Add 320 px checks for ca-u2-l2 (three branches) and semi-u2-l3 (Zener).
- [ ] Practice: open Practice for each new unit; it starts a step with no page errors.
- [ ] README and `index.html` meta: list the second units.
- [ ] Run `npm test` and the smoke test. Expected: "smoke: all checks passed". Commit `test: smoke plays the stage 7 second units; docs`.

### Task 8: Fact-check (`docs/superpowers/factchecks/2026-12-12-stage7.md`)

- [ ] Read every cited section from the book. List each lesson's factual claims, each with its quote or a "Derived"/"Run" verdict. Fix mismatches (source it or cut it), and record the licences seen on the books. Commit `docs: stage 7 fact-check`.
