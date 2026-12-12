# Third Units, Stage 11 (Circuit Analysis, Electronics, Semiconductors, Analog, Power) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 3 playable in five circuit subjects, matched to Temple's ECE 2342/2352 sequence: Circuit Analysis "Nodal & mesh", Electronics "Transistors as switches", Semiconductors "BJTs", Analog "BJT amplifiers" and Power "Rectifiers". 15 lessons.

**Architecture:**
- One engine change: the solver gets an npn BJT element `Q` (cutoff, forward-active, saturation), the schematic an `npn` symbol (a three-pin part like the op amp), and `layoutProblems` learns a BJT's base-current id.
- Everything else is content on the circuit and scene engines.
- Each unit is `learn/subjects/<id>/unit3.js`, imported by `learn/subjects/<id>.js` in place of the `<id>-u3` placeholder. Each subject file's top comment becomes "Units 1 (…), 2 (…) and 3 (…) are playable; later units are "Coming soon"."

**Tech Stack:** vanilla ES modules, SVG, node:test, Playwright smoke. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 3: third units, matched to Temple ECE" (stage 11), plus Quality checks and Sources.

## Global Constraints

- Copy Ohmie's format and subject list only; never its name, logo, art or wording. Lesson text is our own words. No problems are copied from the books: our numbers differ from their worked examples (Fiore §4.7 uses 5 V logic with 4.7 kΩ/330 Ω and 270 Ω with 10 V; §5.4 uses 15 V with 3.9 k/3.3 k and β = 200; §7.3 uses R_C = 22 k; §3.2 designs a 30 V, 300 mA supply with 100 Ω and 1000 µF; LIEC ch. 10 uses 28 V and 7 V with 4, 2 and 1 Ω).
- Every lesson has 5–9 steps, at least one sim or sim-task, and `sources` citing the sections it uses. Simplifications are said out loud (V_BE = 0.7 V, V_CE(sat) = 0.2 V, constant β, a steady load current, the 1 µs switch-off).
- A third unit doesn't re-teach units 1–2 (diode drops, LED resistors, clippers and the diode curve are already taught).
- Sources, all readable here:
  - Kuphaldt, *Lessons In Electric Circuits* (LIEC), `https://www.ibiblio.org/kuphaldt/electricCircuits/`: Vol. I ch. 10 `DC/DC_10.html` (Mesh current method, Node voltage method, Superposition Theorem); Vol. I ch. 16 `DC/DC_16.html` (L/R time constants; confirm the section name at fact-check); Vol. III ch. 3 `Semi/SEMI_3.html` (Rectifier circuits: a bridge loses two drops, 1.4 V; Inductor commutating circuits: the coil is clamped to about 0.7 V and discharges more slowly); Vol. III ch. 4 `Semi/SEMI_4.html` (Introduction, The transistor as a switch, Active mode operation, Voltage divider bias).
  - Fiore, *Semiconductor Devices: Theory and Application* (LibreTexts, CC BY-NC-SA 4.0), base `https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/`: §3.2 Rectification (half-wave, bridge with two forward drops, RC much longer than the gap, large charging-current spikes); §4.2 The BJT (I_E = I_C + I_B, α > 0.95, β 100–200 small-signal, thin lightly doped base, 95 % to over 99 % of electrons reach the collector); §4.3 Collector curves (saturation at a few tenths of a volt, constant-current region, breakdown, Early effect); §4.7 Switching and driver applications (saturating switch, I_C(sat)/I_B of about 10 for hard saturation, snubbing diode across a motor winding); §5.4 Voltage divider bias (lightly loaded divider approximation); §7.2 Simplified AC model (I_C = I_S·e^(V_BE/V_T), r′e = 26 mV/I_C); §7.3 Common emitter amplifier (A_v = −r_C/(r′e + r_E), swamping resistor).
- Answers are computed by code. Numeric questions run 25 seeds with finite, non-zero answers; goals are reachable on their controls' grid and not met at the start; sliders have at most 40 steps; readouts return finite numbers. All of this is in the existing content test.
- Phone width 320 px: nothing overflows, and side labels don't collide.

## Review Focus

1. **A BJT in each mode at its boundary:** base drive just below 0.7 V (cutoff, every current 0), exactly at the saturation edge (I_C = β·I_B with V_CE = 0.2 V), and a floating collector node in cutoff. Expected: no solver error, currents 0 in cutoff, V_CE never below 0.2 V, I_C never above β·I_B. Pinned in `tests/solver.test.js` (Task 1).
2. **Base and emitter wires' dots:** a layout wire whose flow names `Q1.b` is accepted by `layoutProblems`, and a misspelt `Q1.x` is reported. Pinned in `tests/schematic.test.js` (Task 1).
3. **Superposition with a source turned off:** a V source of 0 V is a wire, so V1 alone and V2 alone add to both on, for every V2 on the grid. Pinned in `tests/nodal.test.js` (Task 2).
4. **The flyback sim with the diode off at t > 0:** readouts stay finite (current 0, the spike shown as a peak, not Infinity). Pinned in `tests/transistor.test.js` (Task 3).
5. **The CE amplifier at the clipping edge** and the ripple sim at the smallest C: the drawn output stays between its limits and every readout is finite and non-negative. Pinned in `tests/bjtamp.test.js` (Task 5) and `tests/rectifier.test.js` (Task 6).

---

### Task 1: npn BJT in the solver and schematic (`learn/js/solver.js`, `learn/js/schematic.js`, `learn/js/sim-state.js`)

**Interfaces:**
- Produces element `{ id, type: 'Q', c, b, e, beta, vbe = 0.7, vsat = 0.2 }` (npn only). Modes `'cutoff' | 'active' | 'saturation'`, starting in cutoff.
  - cutoff: no current anywhere. active: B–E is a `vbe` source (its current is I_B) and I_C = β·I_B flows c→e. saturation: B–E a `vbe` source and C–E a `vsat` source.
  - Misfits: cutoff with v(b) − v(e) > vbe → active. Active with I_B ≤ 0 → cutoff (first, like a backwards diode); active with V_CE < vsat → saturation. Saturation with I_B ≤ 0 → cutoff; saturation with I_C > β·I_B → active.
- Solution keys: `i[id]` = I_C (c→e), `vd[id]` = V_CE, `i[id + '.b']` = I_B, `vd[id + '.b']` = V_BE, so `p[id] + p[id + '.b']` is the transistor's power. The emitter current is `i[id] + i[id + '.b']` (a wire's flow can list both). `solveDC` rounds `.b` like any branch current.
- `npnPins(part)` exported from `js/schematic.js`: base `[x − 30, y]`, collector `[x + 12, y − 32]`, emitter `[x + 12, y + 32]` for a part `{ el, draw: 'npn', at: [x, y] }`. The symbol: a bar at x − 6, a collector diagonal and an emitter diagonal with an outward arrow, in a circle; the label sits right of the circle (`text` overrides the id). No dots on the symbol itself.
- `SYMBOLS` gains `'npn'`; `layoutProblems` treats `<id>.b` as a known flow id for each `Q` element.

- [ ] Tests (`tests/solver.test.js`, written first; RED because `Q` is an unknown element type):
  - Switch: V_CC 9 V → R_C 470 Ω → Q1 (β 100); V_in through R_B 10 kΩ to the base. V_in = 0.5 → mode cutoff, i(Q1) = 0, i(Q1.b) = 0. V_in = 1.5 → active, I_B = 0.08 mA, I_C = 8 mA within 1e-9. V_in = 4 → saturation, V_CE = 0.2, I_C = 8.8/470.
  - Divider bias (12 V, R1 17 k, R2 4.7 k, R_C 2.2 k, R_E 1 k, β 150) → active, V_CE = 6.095 within 1e-3.
  - Cutoff with the collector only through an LED (a blocking diode): solves, all currents 0.
  - V_CE ≥ vsat − 1e-9 and I_C ≤ β·I_B + 1e-12 for V_in on 0..4 in 0.1 steps (the switch circuit).
- [ ] Tests (`tests/schematic.test.js`): `npnPins({ at: [100, 100] })` gives the three pins above; `layoutProblems` on a sim whose wire flows name `Q1.b` returns `[]`, and `Q1.x` returns `['Q1.x']`; draw `'npn'` is not an unknown symbol.
- [ ] Implement. Run `cd learn && npm test`. Expected: all pass.
- [ ] Render the switch circuit (npn in a small loop) at 375 px and look at it.
- [ ] Commit `feat: npn BJT in the solver and schematic`.

### Task 2: Circuit Analysis unit 3 (`learn/subjects/ca/unit3.js`, `ca-u3`, "Nodal & mesh")

**Interfaces:** Exports `tCircuit({ V1 = 12, V2, R3 = 2000, on1 = true, on2 = true })` (V1 at node a, R1 2 kΩ a→n, R2 1 kΩ n→b, V2 at node b with + up, R3 n→gnd; a source that is off has value 0) for `tests/nodal.test.js`.

One layout for all three lessons, 360 wide: V1 down the left, R1 and R2 along the top meeting at node n (a terminal labelled "n"), R3 down the middle, V2 down the right, ground along the bottom. Flows: top-left and bottom-left wires carry R1, top-right and bottom-right carry R2, the middle carries R3.

- **ca-u3-l1 "Node-voltage analysis"** (LIEC I ch. 10 "Node voltage method").
  1. Explain + figure: pick a reference node; write KCL at every other node, with each current written from the node voltages by Ohm's law. One unknown node here.
  2. Sim: V2 from 0 to 12 V in 0.5 V steps, start 0 (v_n = 3 V). Readouts v_n, I(R1), I(R2), I(R3). Goal: v_n = 5 V (V2 = 4). Done text: (12 − 5)/2k = 5/2k + (5 − 4)/1k.
  3. Explain: the node equation (v_n − V1)/R1 + v_n/R3 + (v_n − V2)/R2 = 0, so v_n = (V1/R1 + V2/R2)/(1/R1 + 1/R2 + 1/R3). LIEC writes the same thing with conductances.
  4. Numeric: v_n from that formula, V1 ∈ {9, 12, 15}, V2 ∈ {3, 6}, R1 ∈ {1k, 2k}, R2 = 1k, R3 ∈ {1k, 3k}.
  5. Choice: a branch current came out negative, which means it flows the other way from the arrow you assumed.
  6. Sim-task: v_n ∈ {4.5, 7, 8} V (V2 = 3, 8, 10).
- **ca-u3-l2 "Mesh-current analysis"** (LIEC I ch. 10 "Mesh current method", "Mesh Current, conventional method"). V2 fixed at 9 V.
  1. Explain + figure: a mesh current circles each window; a resistor shared by two meshes carries their difference.
  2. Sim: R3 from 0.5 to 10 kΩ in 0.5 kΩ steps, start 2 kΩ. Readouts: mesh I1 (= i(R1)), mesh I2 (= i(R2)), I(R3) = I1 − I2. Goal: |I2| < 1 µA (R3 = 6 kΩ). Done text: V2 then carries no current; v_n = 9 V.
  3. Choice: at R3 = 2 kΩ, I2 reads −1.5 mA: it flows counterclockwise, out of V2's + terminal.
  4. Explain: the two KVL equations (R1 + R3)·I1 − R3·I2 = V1 and R3·I1 − (R2 + R3)·I2 = V2.
  5. Numeric: solve for I1 with R1 = 2k, R2 = 1k, R3 ∈ {1k, 2k, 3k}, V1 = 12, V2 ∈ {3, 6} (A).
  6. Numeric: I(R3) = I1 − I2 from given mesh currents, I1 ∈ {4, 5, 6} mA, I2 ∈ {1, −1.5, 2.5} mA.
  7. Sim-task: I(R3) ∈ {6, 1.5, 0.9375} mA (R3 = 1k, 6k, 10k).
- **ca-u3-l3 "Superposition"** (LIEC I ch. 10 "Superposition Theorem").
  1. Explain + figure: in a linear circuit each source's effect can be found alone and the effects added. A voltage source turned off becomes a wire (0 V); a current source turned off becomes an open.
  2. Sim: toggles "V1 on" and "V2 on" (start off), V2 from 0 to 12 V in 0.5 V steps, start 6. Readouts v_n, I(R3). Goal: both on (v_n = 3 + 3 = 6 V). Done text gives each source's share.
  3. Numeric: v_n from V1 alone = V1·(R2∥R3)/(R1 + R2∥R3), V1 ∈ {6, 12, 18}, with this circuit's resistors (1.5, 3, 4.5 V).
  4. Numeric: v_n from V2 alone (V2/2 here), V2 ∈ {4, 8, 10}.
  5. Choice: superposition needs linear parts: it fails for a circuit with a diode.
  6. Sim-task: both on and v_n ∈ {4, 7, 9} V (V2 = 2, 8, 12).
- [ ] Test (`tests/nodal.test.js`, first; RED, module missing): `tCircuit({ V2: 4 })` gives v(n) = 5; for every V2 on the grid, v(n) with both on equals v(n) with V1 alone plus v(n) with V2 alone within 1e-9; `tCircuit({ V2: 9, R3: 6000 })` gives i(R2) = 0; the l2 mesh identity i(R3) = i(R1) − i(R2) for every R3 on the grid.
- [ ] Build, wire `ca.js`, run `npm test`. Render the three layouts at 320 px. Commit `feat: Circuit Analysis unit 3 (Nodal & mesh)`.

### Task 3: Electronics unit 3 (`learn/subjects/el/unit3.js`, `el-u3`, "Transistors as switches")

**Interfaces:** Consumes `Q`, `npn` and `npnPins` (Task 1). Exports `ledSwitch({ vin = 3.3, rb = 10000, beta = 100 })` (9 V; R_C 470 Ω and a red LED, vf 2.0, in the collector; V_in through R_B to the base) and `flyback(t, diode)` → `{ i, vPeak }` with L = 60 mH, R = 60 Ω, 12 V (I0 = 0.2 A, τ = 1 ms) for `tests/transistor.test.js`.

- **el-u3-l1 "The transistor switch"** (Fiore §4.7; LIEC III ch. 4 "Introduction", "The transistor as a switch").
  1. Explain + figure: a small base current controls a bigger collector current. Off (cutoff): no base current, no collector current. Fully on (saturation): V_CE ≈ 0.2 V and the load sets the current.
  2. Sim: V_in from 0 to 4 V in 0.1 V steps, start 0; R_B 10 kΩ. Readouts I_B, I_C, V_CE. Goal: mode saturation (V_in ≥ 2.2 V; I_C = 14.5 mA).
  3. Choice: at V_in = 1.5 V the LED is dim and I_C = β·I_B: the transistor is between off and on (active), which a switch should avoid.
  4. Numeric: I_B = (V_in − 0.7)/R_B, V_in ∈ {3.3, 5}, R_B ∈ {1.5k, 2.2k, 6.8k}.
  5. Numeric: I_C(sat) = (V_CC − V_LED − 0.2)/R_C, V_CC ∈ {5, 9, 12}, V_LED ∈ {2.0, 3.0}, R_C ∈ {220, 470, 680}.
  6. Sim-task: I_C ∈ {5, 8, 12} mA (V_in = 1.2, 1.5, 1.9).
- **el-u3-l2 "Sizing the base resistor"** (Fiore §4.7 "The Saturating Switch"; §4.2 for β's spread).
  1. Explain: a switch must saturate even with the lowest β the part may have; design for I_C(sat)/I_B of about 10.
  2. Sim: V_in fixed at 3.3 V (a microcontroller pin). R_B from 0.5 to 20 kΩ in 0.5 kΩ steps, start 20 k; toggle "Low-β part (β = 50)" (else β = 100). Readouts I_B, I_C, I_C/I_B, V_CE. Goal: saturated with the low-β toggle on (R_B ≤ 8.5 k).
  3. Choice: a saturated switch stays cool because V_CE·I_C is tiny (0.2 V).
  4. Numeric: P = V_CE·I_C, V_CE ∈ {0.2, 2.5, 4}, I_C ∈ {10, 20, 50} mA.
  5. Numeric: R_B for a ratio of 10, R_B = (V_in − 0.7)/(I_C/10), V_in ∈ {3.3, 5}, I_C ∈ {20, 50, 100} mA.
  6. Sim-task: I_B ∈ {0.52, 1.3, 2.6} mA (R_B = 5k, 2k, 1k).
- **el-u3-l3 "Motors and the flyback diode"** (Fiore §4.7 snubbing diode; LIEC III ch. 3 "Inductor commutating circuits"; LIEC I ch. 16 for τ = L/R).
  1. Explain + circuit figure: 12 V, a 60 Ω coil (drawn as its resistance), Q1 saturated from 5 V through 1 kΩ, and a diode across the coil, cathode to +12 V: it is reverse-biased while the transistor is on.
  2. Sim (scene): toggle "Flyback diode" (start off), t after switch-off from 0 to 5 ms in 0.125 ms steps, start 0. Plot of coil current vs t. Readouts: coil current at t, peak collector voltage (12.7 V with the diode; 12 V + L·I0/1 µs = 12.0 kV without, assuming the current is forced to stop in 1 µs). Goal: diode on and t = 1 ms (current 37 % of 0.2 A).
  3. Choice: without the diode, the coil's voltage spikes because v = L·di/dt and the current is cut off almost instantly.
  4. Numeric: τ = L/R, L ∈ {20, 50, 100} mH, R ∈ {25, 50, 100} Ω.
  5. Numeric: spike L·I/Δt, L ∈ {10, 50} mH, I ∈ {0.1, 0.25, 0.5} A, Δt ∈ {1, 10} µs.
  6. Choice: the price of the diode is a slower release (LIEC).
  7. Sim-task: diode on and the current ∈ {121, 27.1, 9.96} mA (t = 0.5, 2, 3 ms).
- [ ] Test (`tests/transistor.test.js`, first; RED): `ledSwitch({ vin: 0 })` cutoff with all currents 0; `ledSwitch({ vin: 1.5 })` active, I_C = 8 mA; `ledSwitch({ vin: 3.3, rb: 8500, beta: 50 })` saturated and `rb: 9000` active; `flyback(1, true).i` = 0.2/e; `flyback(0.5, false)` has i = 0 and a finite vPeak of 12 012 V.
- [ ] Build, wire `el.js`, run `npm test`. Render at 320 px. Commit `feat: Electronics unit 3 (Transistors as switches)`.

### Task 4: Semiconductors unit 3 (`learn/subjects/semi/unit3.js`, `semi-u3`, "BJTs")

**Interfaces:** Consumes `IS`, `VT` from `semi/unit1.js`. Exports `BETA = 150`, `VA = 100`, `collector(ib, vce)` = β·I_B·(1 + V_CE/V_A)·(1 − e^(−V_CE/0.1)) and `icFromVbe(vbe)` = I_S·e^(V_BE/V_T) for `tests/bjt.test.js`. All three are scene sims.

- **semi-u3-l1 "Inside an npn transistor"** (Fiore §4.2; LIEC III ch. 4 "Introduction").
  1. Explain + figure: N emitter, thin lightly doped P base, N collector. With B–E forward- and C–B reverse-biased, most electrons from the emitter cross the base into the collector; a few recombine and make the base current.
  2. Sim: I_B from 0 to 80 µA in 5 µA steps, start 0 (β = 150). Arrows' widths follow the currents. Readouts I_B, I_C, I_E. Goal: I_C = 6 mA (40 µA).
  3. Choice: in normal operation the B–E junction is forward-biased and C–B reverse-biased.
  4. Numeric: I_E = (β + 1)·I_B, β ∈ {80, 120, 200}, I_B ∈ {20, 50, 80} µA.
  5. Numeric: α = β/(β + 1), β ∈ {49, 99, 199}.
  6. Sim-task: I_C ∈ {3, 7.5, 12} mA (20, 50, 80 µA).
- **semi-u3-l2 "Collector curves"** (Fiore §4.3).
  1. Explain + figure: I_C vs V_CE, one curve per base current, with the saturation and active (constant-current) regions shaded and named; breakdown is off the right of the chart.
  2. Sim: I_B from 10 to 50 µA in 10 µA steps, start 10; V_CE from 0 to 10 V in 0.25 V steps, start 5. A dot marks the operating point. Readouts I_C, V_CE. Goal: on the 30 µA curve with V_CE ≤ 0.25 V (saturation).
  3. Choice: in the active region I_C barely changes with V_CE: the transistor acts like a current source set by I_B.
  4. Numeric: β = I_C/I_B from a curve reading, I_C ∈ {2.4, 4.5, 6} mA, I_B ∈ {20, 30, 40} µA.
  5. Explain: the curves tilt up a little (Early effect): a bigger V_CB widens the C–B depletion region and narrows the base. Our curves use V_A = 100 V.
  6. Choice: switches live in cutoff and saturation; amplifiers in the active region.
  7. Sim-task: V_CE = 6 V and I_C = collector(I_B, 6) for I_B ∈ {20, 40, 50} µA (3.18, 6.36, 7.95 mA).
- **semi-u3-l3 "Collector current and V_BE"** (Fiore §7.2).
  1. Explain: I_C = I_S·e^(V_BE/V_T), V_T ≈ 26 mV at room temperature; "0.7 V" works because the curve is so steep.
  2. Sim: V_BE from 0.60 to 0.72 V in 5 mV steps, start 0.60. Plot I_C (mA) vs V_BE. Readout I_C. Goal: I_C within 3 % of 5 mA (0.700 V).
  3. Numeric: I_C2/I_C1 = e^(ΔV/26 mV), ΔV ∈ {18, 36, 60} mV.
  4. Choice: about 60 mV more V_BE multiplies I_C by 10 (26 mV × ln 10 = 59.9 mV).
  5. Numeric: ΔV = 26 mV·ln(k) for a k-fold current, k ∈ {2, 5, 100} (V).
  6. Sim-task: I_C at V_BE ∈ {0.64, 0.67, 0.69} V (0.489, 1.55, 3.35 mA).
- [ ] Test (`tests/bjt.test.js`, first; RED): `collector(30e-6, 6)` = 150·30e-6·1.06 within 1e-9; `collector(ib, 0)` = 0; `icFromVbe(0.7)` within 2 % of 4.92 mA; at I_B = 0 every l1 readout is finite.
- [ ] Build, wire `semi.js`, run `npm test`. Render at 320 px. Commit `feat: Semiconductors unit 3 (BJTs)`.

### Task 5: Analog unit 3 (`learn/subjects/analog/unit3.js`, `analog-u3`, "BJT amplifiers")

**Interfaces:** Consumes `Q`, `npn` (Task 1). Exports `biasCircuit(R1)` (12 V, R1 top, R2 4.7 kΩ, R_C 2.2 kΩ, R_E 1 kΩ, β 150), `re(ic)` = 0.026/ic, and `ceOut(rsw, vin)` → `{ gain, vppOut, lo, hi }` for the amplifier (I_C 2.6 mA so r′e = 10 Ω, R_C 2.2 kΩ, V_C = 6.28 V; output clipped to [2.8, 12] V) for `tests/bjtamp.test.js`.

- **analog-u3-l1 "Voltage-divider bias"** (Fiore §5.4; LIEC III ch. 4 "Voltage divider bias").
  1. Explain + circuit figure: R1 and R2 set the base voltage; R_E sets the emitter current; R_C turns it into a collector voltage. An amplifier wants V_CE near the middle of the supply.
  2. Sim (solver): R1 from 6 to 45 kΩ in 1 kΩ steps, start 45 k. Readouts V_B, I_C, V_CE. Goal: 5.5 V ≤ V_CE ≤ 6.5 V (R1 = 16–18 k).
  3. Numeric: V_B ≈ V_CC·R2/(R1 + R2), V_CC = 12, R1 ∈ {15k, 22k, 33k}, R2 ∈ {3.3k, 4.7k}.
  4. Numeric: I_C ≈ (V_B − 0.7)/R_E, V_B ∈ {1.7, 2.2, 3.2}, R_E ∈ {470, 1k}.
  5. Numeric: V_CE ≈ V_CC − I_C·(R_C + R_E), I_C ∈ {1, 1.5, 2} mA, R_C ∈ {2.2k, 3.3k}, R_E = 1k.
  6. Choice: the sim reads a few percent lower I_C than these shortcuts because it includes the base current the divider supplies; the shortcut holds when the divider current is much larger (a lightly loaded divider).
  7. Sim-task: V_CE as the solver gives it at R1 ∈ {12k, 22k, 30k} (3.66, 7.61, 9.13 V).
- **analog-u3-l2 "The small-signal model"** (Fiore §7.2).
  1. Explain: a small signal rides on the DC bias. Near the Q-point the I_C–V_BE curve is nearly straight; its slope is I_C/26 mV, and the reciprocal is r′e = 26 mV/I_C.
  2. Sim (scene): bias I_C from 0.5 to 5 mA in 0.25 mA steps, start 0.5. The curve over ±30 mV around the Q-point, its tangent, and a ±5 mV input wiggle with the resulting current wiggle. Readouts I_C, r′e, i_c peak. Goal: r′e = 13 Ω (2 mA).
  3. Numeric: r′e = 26 mV/I_C, I_C ∈ {0.4, 1.3, 2.6, 5.2} mA.
  4. Numeric: i_c = v_be/r′e, v_be ∈ {2, 5} mV, I_C ∈ {1, 2.6} mA.
  5. Choice: doubling I_C halves r′e.
  6. Choice: big input swings distort because the curve bends.
  7. Sim-task: r′e ∈ {26, 10.4, 6.5} Ω (1, 2.5, 4 mA).
- **analog-u3-l3 "The common-emitter amplifier"** (Fiore §7.3; LIEC III ch. 4 "The common-emitter amplifier").
  1. Explain: input at the base, output at the collector, inverted. A_v = −r_C/(r′e + r_E), where r_C is R_C in parallel with any load and r_E the unbypassed (swamping) emitter resistance.
  2. Sim (scene): swamping R_SW from 0 to 400 Ω in 10 Ω steps, start 0; input peak from 5 to 50 mV in 5 mV steps, start 10. Input trace (mV) above, collector voltage below, clipped at 2.8 V and 12 V. Readouts A_v, output peak-to-peak. Goal: A_v = −20 (R_SW = 100 Ω).
  3. Numeric: A_v, R_C ∈ {3.3k, 4.7k, 10k}, I_C ∈ {1, 2, 2.6} mA, r_E ∈ {100, 220, 470}.
  4. Choice: the swamping resistor makes the gain depend much less on r′e, which shifts with temperature and I_C.
  5. Numeric: output peak = |A_v|·v_in, A_v ∈ {−20, −35, −50}, v_in ∈ {10, 25, 40} mV.
  6. Choice: with no swamping and a 20 mV input, the output clips at the bottom.
  7. Sim-task: A_v ∈ {−55, −44, −11} (R_SW = 30, 40, 190 Ω).
- [ ] Test (`tests/bjtamp.test.js`, first; RED): `biasCircuit(17000)` active with V_CE = 6.095 within 1e-3; `re(0.002)` = 13; `ceOut(100, 0.01).gain` = −20; `ceOut(0, 0.02)` stays within [2.8, 12] with a finite vppOut.
- [ ] Build, wire `analog.js`, run `npm test`. Render at 320 px. Commit `feat: Analog unit 3 (BJT amplifiers)`.

### Task 6: Power unit 3 (`learn/subjects/power/unit3.js`, `power-u3`, "Rectifiers")

**Interfaces:** Exports `halfAvg(vp)` (exact average of a half-wave output with a 0.7 V drop), `rectOut(theta, vp, bridge)` (instantaneous output), `ripple(c, i = 0.24, f = 120)` = i/(f·c) for `tests/rectifier.test.js`. All scene sims, 60 Hz mains.

- **power-u3-l1 "The half-wave rectifier"** (Fiore §3.2.1; LIEC III ch. 3 "Rectifier circuits").
  1. Explain + figure: one diode passes the positive half-cycles; the load gets pulses, each 0.7 V lower than the input.
  2. Sim: input peak from 2 to 20 V in 0.5 V steps, start 2. Two cycles of input and output. Readouts input peak, output peak, average output. Goal: output peak 11.3 V (12 V in).
  3. Numeric: output peak V_p − 0.7, V_p ∈ {5, 9.5, 17}.
  4. Choice: the pulses come 60 times a second (one per cycle).
  5. Explain: the average (DC) value of a half-wave output with an ideal diode is V_p/π ≈ 0.318·V_p.
  6. Numeric: V_p/π, V_p ∈ {10, 17, 34}.
  7. Sim-task: output peak ∈ {4.3, 8.3, 16.3} V (V_p = 5, 9, 17).
- **power-u3-l2 "The full-wave bridge"** (Fiore §3.2 bridge; LIEC III ch. 3 "Rectifier circuits").
  1. Explain + figure: four diodes; on each half-cycle two conduct in series, so the load sees the same polarity both times, minus two drops (1.4 V).
  2. Sim: toggle "Bridge (full-wave)", start off; input peak as in l1, start 2. Readouts output peak, average, pulses per second (60 or 120). Goal: bridge on and output peak 15.6 V (17 V in).
  3. Choice: 120 pulses a second from 60 Hz mains.
  4. Numeric: bridge output peak √2·V_RMS − 1.4, V_RMS ∈ {6, 12, 24}.
  5. Numeric: ideal full-wave average 2·V_p/π, V_p ∈ {10, 17, 34}.
  6. Choice: full-wave is easier to smooth because the gaps between pulses are half as long.
  7. Sim-task: bridge on and output peak ∈ {3.6, 10.6, 13.6} V (V_p = 5, 12, 15).
- **power-u3-l3 "The filter capacitor and ripple"** (Fiore §3.2 capacitor filter; LIEC I ch. 13 for i = C·dv/dt — confirm the chapter at fact-check).
  1. Explain: the capacitor charges to the peak and feeds the load between peaks, sagging by ripple. With a steady load current I and peaks every 1/120 s, ΔV ≈ I/(120·C). We treat the load as a steady 0.24 A.
  2. Sim: C from 200 to 4000 µF in 100 µF steps, start 200. Full-wave output (15.6 V peak) with the capacitor sagging linearly at I/C until the next rising half-sine catches it. Readouts ripple estimate, lowest output. Goal: ripple ≤ 1 V (C ≥ 2000 µF).
  3. Numeric: ΔV = I/(120·C), I ∈ {0.1, 0.5, 1} A, C ∈ {1000, 2200, 4700} µF.
  4. Numeric: C = I/(120·ΔV), I ∈ {0.2, 0.5} A, ΔV ∈ {0.5, 1, 2} V (F).
  5. Choice: a half-wave rectifier needs twice the capacitance for the same ripple (peaks every 1/60 s).
  6. Choice: a bigger capacitor means shorter, taller charging-current spikes in the diodes (Fiore).
  7. Sim-task: ripple ∈ {4, 2.5, 1.25} V (C = 500, 800, 1600 µF).
- [ ] Test (`tests/rectifier.test.js`, first; RED): `halfAvg(12)` equals a 20 000-point numerical average within 1e-4; `rectOut` is never negative and equals |v| − 1.4 at the bridge's peak; `ripple(0.002)` = 1; at C = 200 µF every readout is finite and the drawn output never goes below 0.
- [ ] Build, wire `power.js`, run `npm test`. Render at 320 px. Commit `feat: Power unit 3 (Rectifiers)`.

### Task 7: Smoke, docs, fact-check, review, push, preview

- [ ] `tests/e2e/smoke.mjs`:
  - a `THREE_UNITS` set (`ca, el, semi, analog, power`) and `total(id)` = 9 for them;
  - section 3i7 plays every stage 11 lesson to the end with these targets: ca-u3-l1 [4], ca-u3-l2 [6000], ca-u3-l3 [{flip: 0}, {flip: 1}], el-u3-l1 [2.5], el-u3-l2 [{flip: 0}, 5000], el-u3-l3 [{flip: 0}, 1], semi-u3-l1 [40e-6], semi-u3-l2 [{i: 0, v: 30e-6}, {i: 1, v: 0}], semi-u3-l3 [0.7], analog-u3-l1 [17000], analog-u3-l2 [0.002], analog-u3-l3 [100], power-u3-l1 [12], power-u3-l2 [{flip: 0}, 17], power-u3-l3 [0.002];
  - unit 3 of each is playable on its subject page and `#practice-<id>-u3` opens;
  - 320 px checks for the npn switch layout, the T circuit, collector curves, the CE amplifier and the ripple plot;
  - the "unit with no lessons yet" check moves from `#practice-robo-u3` to `#practice-robo-u4`.
- [ ] Run the smoke in the background (it takes over 10 minutes). Expected: "smoke: all checks passed".
- [ ] README ("…a playable third unit…") and the `learn/index.html` meta.
- [ ] Fact-check every lesson against its cited sections (`docs/superpowers/factchecks/2026-12-12-stage11.md`), including that no numbers match a book example.
- [ ] Self-review of the whole stage, ledger, push, republish the preview.
