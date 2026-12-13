# Fourth Units, Stage 16 (Circuit Analysis, Electronics, Semiconductors, Analog, Power) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 4 playable in five circuit subjects, matched to Temple's ECE 2342/3312/3732 courses. The units are Circuit Analysis "Thevenin & Norton", Electronics "Capacitors in practice", Semiconductors "MOSFETs", Analog "MOSFET amplifiers" and Power "Motor drives", 15 lessons in all.

**Architecture:**
- **One engine addition:** a draw-only `nmos` schematic symbol and a square-law helper `js/mosfet.js`. A MOSFET in a circuit sim is a current source (`type: 'I'`, drain to source) whose value the lesson computes from the square law before solving. No new solver device (spec, round 4).
- **Content:** everything else is content on the circuit and scene engines. A scene's `compute(ctrl, vals)` and `draw(ctrl, vals, state)` get the step's values, so a sim-task can vary its sim by seed.
- **Wiring:** each unit is `learn/subjects/<id>/unit4.js`, imported by `learn/subjects/<id>.js` in place of the `<id>-u4` placeholder. Each subject file's top comment becomes "…Units 1 (…), 2 (…), 3 (…) and 4 (…) playable".

**Tech Stack:** vanilla ES modules, SVG, node:test, Playwright smoke. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 4: fourth units, matched to Temple ECE" (stage 16), plus Quality checks and Sources.

## Global Constraints

- **Copy and numbers:** copy Ohmie's format and subject list only, never its name, logo, art or wording. Lesson text is in our own words. No problems are copied from the books; our numbers differ from their worked examples:
  - LIEC I ch. 10 uses 28 V and 7 V with 4, 2 and 1 Ω (V_th 11.2 V, R_th 0.8 Ω);
  - LIEC I ch. 16 uses 15 V, 10 kΩ and 100 µF;
  - Fiore §12.6 uses k = 6 mA/V², V_GS(th) = 2 V, 25 V, 10 MΩ/1.5 MΩ and 1.8 kΩ;
  - Fiore §13.2 uses 20 V, 1.8 kΩ/12 kΩ, 20 Ω/400 Ω and 40 mA.
- **Lesson shape:** every lesson has 5–9 steps, at least one sim or sim-task, and `sources` citing the sections it uses. Simplifications are said out loud: the square law in the ohmic region, a symmetric RC debounce filter, the assumed parasitic inductances, a steady 2 A average motor current, and a frictionless brake apart from the stated b.
- **No re-teaching:** a fourth unit doesn't re-teach units 1–3 (Ohm's law, dividers, nodal and mesh analysis, τ = L/R and the flyback diode, BJT switching, the motor's back-emf and speed–torque curve).
- **Sources,** all readable here (never OpenStax):
  - **Kuphaldt, *Lessons In Electric Circuits* (LIEC),** `https://www.ibiblio.org/kuphaldt/electricCircuits/`:
    - Vol. I ch. 10 `DC/DC_10.html`: "Thevenin's Theorem", "Norton's Theorem", "Thevenin-Norton equivalencies", "Maximum Power Transfer Theorem" (maximum power is not maximum efficiency);
    - Vol. I ch. 16 `DC/DC_16.html`: "Capacitor transient response", "Voltage and current calculations" (63 percent per time constant, the universal formula);
    - Vol. I ch. 13 `DC/DC_13.html` and ch. 15 `DC/DC_15.html`: i = C·dv/dt and v = L·di/dt (confirm the section names at fact-check);
    - Vol. IV ch. 4 `Digital/DIGI_4.html`: "Contact 'bounce'" (a counter counts several times; a low-pass filter on the switch output reduces it).
  - **Valvano & Yerraballi, *Embedded Systems* e-book,** `https://users.ece.utexas.edu/~valvano/Volume1/E-Book/`:
    - §12.4 Edge-triggered Interrupts (`C12_Interrupts.htm`): switches bounce for up to a few milliseconds; ignore changes within 10 ms;
    - §12.6 DC Motor Interface with PWM.
  - **Kuphaldt, *Modular Electronics Learning Project*:**
    - *PCB* `https://www.ibiblio.org/kuphaldt/socratic/model/mod_pcb.pdf`: §3.6 (decoupling capacitors close to the IC power pins; trace length ∝ inductance) and §3.5 (copper planes give natural decoupling capacitance);
    - *DC-DC Converters* `…/mod_dc2dc.pdf`: §3.4 Simple step-down converter (PWM motor speed, ripple falls with frequency, audible whine).
  - **Fiore, *Semiconductor Devices: Theory and Application*** (LibreTexts, CC BY-NC-SA 4.0), base `https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/`:
    - §12.1 Introduction (insulated gate, very high input resistance, ESD);
    - §12.4 The E-MOSFET (normally off, inversion layer, V_GS(th), three regions, I_D = k(V_GS − V_GS(th))², g_m = 2k(V_GS − V_GS(th)));
    - §12.5 Data Sheet Interpretation (r_DS(on) of milliohms, rises with temperature, V_GS(th) spread);
    - §12.6 E-MOSFET Biasing (k from an "on" point; voltage-divider bias, V_GS = V_G);
    - §13.2 Common Source Amplifiers (A_v = −g_m·r_D/(g_m·r_S + 1), unswamped −g_m·r_D, swamping);
    - §14.4 Output Configurations (full/H bridge driven as diagonal pairs, shoot-through, dead time).
  - **Lynch & Park, *Modern Robotics*** §8.9.1 (eq. 8.103 V = k_t·w + I·R + L·dI/dt; a motor run as a generator), `https://hades.mech.northwestern.edu/images/2/25/MR-v2.pdf`.
- **Ohmic-region equation:** I_D = k[2(V_GS − V_th)V_DS − V_DS²] is not in a free source here. It is the standard form that meets Fiore's square law at V_DS = V_GS − V_th. The lesson says so, and the ledger records it as derived.
- **Checks:** answers are computed by code. Numeric questions run 25 seeds with finite, non-zero answers. Goals are reachable on their controls' grid and not met at the start. Sliders have at most 40 steps. Readouts return finite numbers. Negative numbers use "−" (U+2212).
- **Phone width:** at 320 px nothing overflows, and side labels don't collide.

## Review Focus

1. **A MOSFET exactly at a region edge:** V_GS = V_th, and V_DS = V_GS − V_th. Expected: no NaN, a continuous I_D, and KVL holding at every gate voltage on a slider's grid. Pinned in `tests/mosfet.test.js` (Task 1).
2. **Thevenin, Norton and the original network** give the same load voltage for every R_L on the grid. Pinned in `tests/thevenin.test.js` (Task 2).
3. **Debounce at the threshold capacitor:**
   - the exact count matches a fine time-stepped count at C_min − 10 nF and at C_min for every pattern;
   - the delay is finite;
   - the count is never 0.

   Pinned in `tests/capacitors.test.js` (Task 3).
4. **All 16 H-bridge switch combinations,** including both legs shorted: every readout is finite and the state names the short. Pinned in `tests/motordrive.test.js` (Task 6).
5. **The PWM and braking sims at their slider extremes:**
   - the motor current never goes negative (f = 1 kHz, D = 50 %);
   - the brake readouts stay finite at R_b = 0;
   - the decoupling dip is finite at the smallest C.

   Pinned in Tasks 3 and 6.

---

### Task 1: nMOS symbol and square-law helper (`learn/js/mosfet.js`, `learn/js/schematic.js`)

**Interfaces:**
- Produces `drainCurrent(vgs, vds, { k, vth })`:
  - 0 when V_GS ≤ V_th;
  - k[2·ov·V_DS − V_DS²] when V_DS < ov (ov = V_GS − V_th);
  - k·ov² otherwise.
- Produces `lowSide({ vg, vdd, rd, k, vth })` → `{ id, vds, region: 'off' | 'saturation' | 'ohmic' }`, for a grounded-source MOSFET with R_D to V_DD:
  - saturation if vdd − rd·k·ov² ≥ ov;
  - otherwise the smaller root of k·v² − (2k·ov + 1/rd)·v + vdd/rd = 0.
- Produces `nmosPins(part)`: gate `[x − 30, y]`, drain `[x + 12, y − 32]`, source `[x + 12, y + 32]`, for `{ el, draw: 'nmos', at: [x, y] }`.
- The symbol:
  - a gate plate at x − 10;
  - three channel segments at x − 4;
  - drain and source leads;
  - a body arrow pointing in;
  - the label to the right (`text` overrides the id);
  - no dots on the symbol itself, the same as npn.
- `SYMBOLS` gains `'nmos'`. In a circuit the MOSFET's element is `{ id, type: 'I', n1: drain, n2: source, value: I_D }`.

- [ ] Tests (`tests/mosfet.test.js`, written first; RED, the module is missing):
  - `drainCurrent(3.5, 2, { k: 1e-3, vth: 1.5 })` = 4e-3, and at V_DS = 2 ± 1e-9 both sides agree within 1e-9;
  - `drainCurrent(1.5, 5, …)` = 0.
  - Device B (k 5, vth 2.5, 12 V, 4 Ω):
    - `lowSide` at vg 3 → saturation, I_D 1.25, V_DS 7;
    - at vg 3.5 → ohmic, V_DS 0.3537 within 1e-4;
    - at vg 10 → V_DS 0.03997 within 1e-5.
  - Property: for vg 0..10 in 0.25 steps (device B) and 0..7 in 0.05 steps (device A, k 1e-3, vth 1.5, 12 V, 1.5 kΩ), vdd − id·rd = vds within 1e-9, and id = drainCurrent(vg, vds) within 1e-9·max(1, id).
- [ ] Tests (`tests/schematic.test.js`):
  - `nmosPins({ at: [100, 100] })` gives the three pins above;
  - a sim drawing `nmos` for an `I` element has no `layoutProblems`.
- [ ] Implement. Run `cd learn && npm test`. Expected: all pass.
- [ ] Render a low-side switch (12 V, load resistor, nmos, gate source) at 375 px and look at it.
- [ ] Commit `feat: nMOS symbol and square-law helper`.

### Task 2: Circuit Analysis unit 4 (`learn/subjects/ca/unit4.js`, `ca-u4`, "Thevenin & Norton")

**Interfaces:**
- Exports `network({ RL, load = true, short = false })`:
  - V_S 16 V at node a, R1 2 kΩ a→m, R2 2 kΩ m→gnd, R3 1 kΩ m→A;
  - S_load (closed when `load`) A→x, R_L x→gnd;
  - S_short (closed when `short`) A→gnd.
  - So V_th = 8 V, R_th = 2 kΩ and I_N = 4 mA.
- Also exports `thevenin(RL)` (8 V, 2 kΩ, R_L) and `norton(RL)` (4 mA ∥ 2 kΩ ∥ R_L).
- One `network` layout, 344 wide, labelled terminals A and B; the equivalents use small layouts of their own.

- **ca-u4-l1 "The Thevenin equivalent"** (LIEC I ch. 10 "Thevenin's Theorem").
  1. Explain + figure: seen from the load, any linear network acts like one source V_th in series with one resistor R_th.
  2. Sim (network): R_L 0.5–20 kΩ in 0.5 kΩ steps, start 20 k; toggle "Load connected" (start on). Readouts V_AB, I_L. Goal: V_AB = 6 V (R_L = 6 k). Done text: 8 V·6k/(2k + 6k).
  3. Choice: with the load disconnected, V_AB = 8 V is V_th (open-circuit voltage).
  4. Explain: R_th is the resistance seen from A–B with the sources off (a voltage source becomes a wire): R1∥R2 + R3.
  5. Numeric: V_th = V_S·R2/(R1 + R2), V_S ∈ {10, 12, 20}, R1 ∈ {1k, 3k}, R2 ∈ {2k, 6k}.
  6. Numeric: R_th = R1∥R2 + R3, R1 ∈ {1k, 3k}, R2 ∈ {2k, 6k}, R3 ∈ {470, 1k}.
  7. Sim-task: V_AB ∈ {4.8, 6, 7} V (R_L = 3k, 6k, 14k).
- **ca-u4-l2 "Norton and source transformation"** (LIEC I ch. 10 "Norton's Theorem", "Thevenin-Norton equivalencies").
  1. Explain + figure (Norton form): a current source I_N in parallel with R_N. I_N is the short-circuit current; R_N = R_th.
  2. Sim (network): toggle "Short A–B" (start off), R_L as in l1. Readouts V_AB, I(short). Goal: short on, I = 4 mA.
  3. Numeric: I_N = V_th/R_th, V_th ∈ {5, 9, 12}, R_th ∈ {1.5k, 3k, 4.7k}.
  4. Explain: source transformation. V in series with R ⇄ V/R in parallel with R, the same at the terminals for every load.
  5. Sim (Norton form, `isource`): R_L 0.5–20 kΩ, start 20 k. Readouts V_L, I_L. Goal: V_L = 6 V (6 k), the same R_L as in l1.
  6. Numeric: the transformed current V/R, V ∈ {3.3, 9, 24}, R ∈ {330, 1k, 2.2k}.
  7. Choice: an ideal current source switched off is an open circuit.
  8. Sim-task (Norton form): I_L ∈ {3.2, 2, 1} mA (R_L = 0.5k, 2k, 6k).
- **ca-u4-l3 "Loading a real source"** (LIEC I ch. 10 "Thevenin's Theorem", "Maximum Power Transfer Theorem").
  1. Explain: every real source (battery, sensor, signal output) is a Thevenin equivalent; drawing current drops its terminal voltage by I·R_th.
  2. Sim (network): R_L as in l1, start 20 k. Readouts V_AB, I_L, P_L. Goal: P_L = 8 mW (R_L = 2 k). Done text: the most power is reached at R_L = R_th; Calculus I unit 3 shows why.
  3. Numeric (lab method): R_th = R_L·(V_oc/V − 1).
     - V_oc ∈ {5, 9, 12}, R_L ∈ {1k, 4.7k}, hidden R_th ∈ {100, 330, 680}.
     - V is shown to 3 decimals and the answer is computed from the shown V.
  4. Numeric: P_max = V_th²/(4·R_th), V_th ∈ {5, 8, 12}, R_th ∈ {50, 600, 2k}.
  5. Choice: at maximum power transfer the efficiency is only 50 % (LIEC: it is not maximum efficiency).
  6. Choice: a 10 MΩ voltmeter on this 2 kΩ source reads almost exactly V_th, because it barely loads it.
  7. Sim-task: I_L ∈ {3.2, 2, 1} mA (0.5k, 2k, 6k).
- [ ] Test (`tests/thevenin.test.js`, written first; RED):
  - `network({ RL: 6000 })` gives V_AB = 6;
  - with `load: false` it gives 8;
  - with `short: true` the short carries 4 mA;
  - for every R_L on the grid, network, `thevenin` and `norton` agree on V_L within 1e-9.
- [ ] Build, wire `ca.js`, and run `npm test`. Render the three layouts at 320 px. Commit `feat: Circuit Analysis unit 4 (Thevenin & Norton)`.

### Task 3: Electronics unit 4 (`learn/subjects/el/unit4.js`, `el-u4`, "Capacitors in practice")

**Interfaces:** Exports, for `tests/capacitors.test.js`:
- `rcCharge(t, R, C, vs)`;
- `BOUNCES`: three closed/open edge lists in ms, each starting open at 3.3 V:
  - A `[1.0, 1.6, 2.0, 2.5, 2.8, 3.4, 3.6]`;
  - B `[1.0, 1.3, 1.5, 2.2, 2.6, 2.9, 3.0]`;
  - C `[1.0, 1.8, 2.1, 2.4, 2.9, 3.5, 3.9]`.
- `debounce(edges, tau)` → `{ count, delay, v(t) }`:
  - exact piecewise exponentials;
  - a press counts when the pin goes from reading HIGH (above 2.0 V) to reading LOW (below 1.3 V), emb unit 1's V_IH and V_IL;
  - delay = the first LOW reading minus the first contact.
- `railDip({ C, near, I = 0.2, dt = 20e-9, tr = 4e-9 })` = I·dt/C + L·I/tr, with L = 1 nH when `near` and 15 nH when not (both assumed).

All three lessons use scene sims.

- **el-u4-l1 "RC charging and the time constant"** (LIEC I ch. 16 "Capacitor transient response", "Voltage and current calculations").
  1. Explain + figure: a resistor charging a capacitor from a 5 V supply. v_C rises fast, then slows. After one τ = RC it has gone 63 % of the way, and after 5τ more than 99 %.
  2. Sim: C 10 µF.
     - Controls: R 10–100 kΩ in 5 kΩ steps (start 10 k); t 0–2 s in 0.05 s steps (start 0).
     - Plot v_C(t) with a dot at t.
     - Readouts τ, v_C, i.
     - Goal: v_C within 0.01 V of 5·(1 − 1/e) (t = τ).
  3. Explain: v_C = V_S(1 − e^(−t/τ)), and the current starts at V_S/R and dies away (LIEC's universal formula).
  4. Numeric: τ = RC, R ∈ {4.7k, 10k, 33k}, C ∈ {1, 4.7, 22} µF (s).
  5. Numeric: v_C = V_S(1 − e^(−t/τ)), V_S ∈ {3.3, 5, 12}, τ ∈ {0.1, 0.2, 0.5} s, t ∈ {0.1, 0.3, 0.5} s.
  6. Choice: after about 5τ the capacitor counts as charged.
  7. Sim-task: t = 0.5 s and v_C ∈ {1.967, 3.161, 4.323} V (R = 100k, 50k, 25k).
- **el-u4-l2 "Debouncing a button"** (LIEC IV ch. 4 "Contact 'bounce'"; Valvano §12.4).
  1. Explain: contacts bounce for a few milliseconds, and a fast input sees several presses. This builds on emb unit 1's pull-up button.
  2. Sim: pattern A, R 10 kΩ.
     - C 10–400 nF in 10 nF steps, start 10.
     - Plot 0–6 ms: the raw switch voltage (thin), the filtered pin voltage (thick), and the 1.3 V and 2.0 V lines.
     - Readouts τ, presses counted, delay.
     - Goal: count = 1 (C ≥ 70 nF).
  3. Choice: a counter fed straight from the button counts several presses.
  4. Explain: the RC filter can't follow the quick bounces. We treat it as one R and C with τ = RC both ways (a simplification).
  5. Numeric: τ = RC, R ∈ {4.7k, 10k, 22k}, C ∈ {47, 100, 220} nF (s).
  6. Choice: software can debounce too, by ignoring changes within 10 ms (Valvano).
  7. Choice: a bigger C than needed only adds delay.
  8. Sim-task: the pattern varies by seed (A, B, C). Goal: the smallest C that counts one press (70, 60, 90 nF): count 1 at C and more than 1 at C − 10 nF.
- **el-u4-l3 "Decoupling capacitors"** (ModEL PCB §3.6, §3.5; LIEC I ch. 13 i = C·dv/dt; ch. 15 v = L·di/dt).
  1. Explain: a chip's supply current comes in short pulses. A capacitor right at its power pins supplies each pulse, so the rail barely dips.
  2. Sim: the pulse is 0.2 A for 20 ns with 4 ns edges.
     - Controls: C 10–400 nF in 10 nF steps (start 10); toggle "Capacitor at the pins" (start off: 15 nH away; on: 1 nH).
     - Plot the rail over 0–60 ns.
     - Readouts: charge drawn, sag Q/C, inductive spike L·I/t_r, total dip.
     - Goal: total dip ≤ 0.165 V (5 % of 3.3 V; needs near and C ≥ 40 nF).
  3. Numeric: Q = I·Δt, I ∈ {0.1, 0.25, 0.5} A, Δt ∈ {10, 40} ns (C).
  4. Numeric: ΔV = Q/C, Q ∈ {2, 5, 8} nC, C ∈ {47, 100, 220} nF.
  5. Numeric: V_L = L·ΔI/t_r, L ∈ {2, 10, 20} nH, ΔI ∈ {0.1, 0.3} A, t_r ∈ {2, 5} ns.
  6. Choice: put it close because a longer trace has more inductance (ModEL §3.6).
  7. Choice: a power plane next to a ground plane adds decoupling capacitance of its own (§3.5).
  8. Sim-task: capacitor at the pins and dip ∈ {0.15, 0.09, 0.0633} V (C = 40n, 100n, 300n).
- [ ] Test (`tests/capacitors.test.js`, written first; RED):
  - `rcCharge(0.1, 10e3, 10e-6, 5)` = 5(1 − 1/e);
  - for each pattern, `debounce` counts at C_min − 10 nF and at C_min match a 1 µs time-stepped count, with 1 at C_min;
  - the count is ≥ 1 and the delay finite at every C on the grid;
  - `railDip({ C: 40e-9, near: true })` = 0.15;
  - the readouts are finite at C = 10 nF far.
- [ ] Build, wire `el.js`, and run `npm test`. Render at 320 px. Commit `feat: Electronics unit 4 (Capacitors in practice)`.

### Task 4: Semiconductors unit 4 (`learn/subjects/semi/unit4.js`, `semi-u4`, "MOSFETs")

**Interfaces:**
- Consumes `drainCurrent`, `lowSide`, `nmos` and `nmosPins` (Task 1).
- Exports `SMALL = { k: 1e-3, vth: 1.5 }` (device A) and `POWER = { k: 5, vth: 2.5 }` (device B: 12 V, 4 Ω load) for Task 5 and the tests.

- **semi-u4-l1 "Inside an nMOS"** (Fiore §12.1, §12.4).
  1. Explain + figure (scene cross-section):
     - P body with N+ source and drain;
     - the gate sits on a thin oxide, insulated, so no gate current flows;
     - at V_GS = 0 nothing conducts (normally off).
  2. Sim (scene):
     - V_GS 0–5 V in 0.25 V steps, start 0;
     - an inversion channel appears above V_th, drawn thicker as V_GS rises;
     - V_DS is held at 6 V (saturation);
     - readouts V_GS − V_th and I_D;
     - goal: I_D = 4 mA (3.5 V).
  3. Choice: the positive gate draws electrons up to form an N-type inversion layer.
  4. Numeric: I_D = k(V_GS − V_th)², k ∈ {0.5, 2, 4} mA/V², V_th ∈ {1, 2} V, V_GS ∈ {3, 4.5} V.
  5. Numeric: k = I_D(on)/(V_GS(on) − V_th)², I_D(on) ∈ {10, 30, 75} mA, V_GS(on) ∈ {4.5, 10} V, V_th ∈ {1.5, 2.5} V.
  6. Choice: the insulated gate makes a MOSFET easy to damage with static (ESD).
  7. Sim-task: I_D ∈ {1, 2.25, 6.25} mA (V_GS = 2.5, 3, 4).
- **semi-u4-l2 "Drain curves"** (Fiore §12.4; the ohmic-region equation as derived).
  1. Explain + figure: I_D against V_DS, one curve per V_GS. The ohmic region on the left rises steeply; the saturation region is flat. The edge is the parabola V_DS = V_GS − V_th.
  2. Sim (scene, device A):
     - controls: V_GS 2–5 V in 0.5 V steps (start 2); V_DS 0–6 V in 0.25 V steps (start 6);
     - curves for 2.5, 3, 3.5 and 4 V, the current V_GS highlighted, a dot at the point;
     - readouts I_D and V_DS(sat);
     - goal: the dot at the edge on the 3.5 V curve (V_DS = 2).
  3. Explain: in the ohmic region I_D = k[2(V_GS − V_th)V_DS − V_DS²]. It meets k(V_GS − V_th)² at the edge; this form is the standard one, not Fiore's.
  4. Numeric: V_DS(sat) = V_GS − V_th, V_GS ∈ {3, 4.2, 6}, V_th ∈ {1.2, 2}.
  5. Numeric: ohmic I_D, k = 1 mA/V², V_th = 1.5, V_GS ∈ {3, 4, 5}, V_DS ∈ {0.5, 1}.
  6. Numeric: r_DS ≈ 1/(2k(V_GS − V_th)) near V_DS = 0, k ∈ {1, 4} mA/V², V_GS ∈ {3.5, 5.5}, V_th = 1.5 (Ω).
  7. Sim-task: the edge on the V_GS ∈ {2.5, 3, 4.5} curve (V_DS = 1, 1.5, 3).
- **semi-u4-l3 "The MOSFET switch"** (Fiore §12.4 power E-MOSFET, §12.5).
  1. Explain + circuit figure (nmos, 12 V, 4 Ω load, gate source V_G): driven hard, a power MOSFET sits deep in the ohmic region with only milliohms of r_DS(on).
  2. Sim (circuit, device B, `lowSide`):
     - V_G 0–10 V in 0.25 V steps, start 0;
     - readouts I_D, V_DS, r_DS = V_DS/I_D (shown only when I_D > 0, else 0) and P = V_DS·I_D;
     - goal: P < 0.25 W (V_G ≥ 6.25).
  3. Choice: at V_G = 3 V the MOSFET is in saturation, half on, dropping 7 V at 1.25 A and wasting 8.75 W.
  4. Numeric: P = I²·r_DS(on), I ∈ {2, 5, 10} A, r_DS(on) ∈ {8, 25, 60} mΩ.
  5. Numeric: hot r_DS(on) = r_DS(on)·factor, factor ∈ {1.4, 1.7}, r_DS(on) ∈ {10, 22, 47} mΩ (Fiore: it rises with temperature).
  6. Choice: a gate drive well above the datasheet's V_GS(th) spread is needed to switch fully on (Fiore §12.5: 2.0 to 4.0 V).
  7. Sim-task: P ∈ {1.03, 0.3615, 0.1195} W (V_G = 3.5, 5, 10) within 2 %.
- [ ] Test (`tests/mosfet.test.js`, added to): the l3 sim's readouts are finite on the whole grid, and r_DS is 0 when off.
- [ ] Build, wire `semi.js`, and run `npm test`. Render at 320 px. Commit `feat: Semiconductors unit 4 (MOSFETs)`.

### Task 5: Analog unit 4 (`learn/subjects/analog/unit4.js`, `analog-u4`, "MOSFET amplifiers")

**Interfaces:**
- Consumes `SMALL` (Task 4) and `lowSide`, `nmos` (Task 1).
- Exports `dividerBias(R2)`, which is `lowSide` with V_G = 12·R2/(300k + R2), rd 1.5 kΩ, 12 V. Plus `gm(vgs)` = 2k(V_GS − V_th) and `csGain(rs, load)` = −g_m·r_D/(g_m·r_S + 1), with g_m 4 mS and r_D = 1.5 kΩ, or 1 kΩ with a 3 kΩ load. These are for `tests/mosamp.test.js`.

- **analog-u4-l1 "Gate bias"** (Fiore §12.6.1).
  1. Explain + circuit figure:
     - R1 300 kΩ and R2 set V_G, and since the source is grounded, V_GS = V_G;
     - almost no gate current flows, so the divider is not loaded (unlike the BJT divider in unit 3).
  2. Sim (circuit, nmos as a computed current source):
     - R2 20–400 kΩ in 10 kΩ steps, start 20 k;
     - readouts V_G, I_D, V_DS;
     - goal: 5 V ≤ V_DS ≤ 7 V (R2 = 120 k or 130 k).
  3. Numeric: V_G = V_DD·R2/(R1 + R2), V_DD ∈ {9, 12, 15}, R1 ∈ {220k, 470k}, R2 ∈ {100k, 150k}.
  4. Numeric: I_D = k(V_G − V_th)², k = 1 mA/V², V_th = 1.5, V_G ∈ {2.8, 3.2, 3.7}.
  5. Numeric: V_DS = V_DD − I_D·R_D, I_D ∈ {2, 3.5, 5} mA, R_D ∈ {1k, 1.5k}, V_DD = 12.
  6. Choice: past R2 ≈ 150 k the MOSFET leaves saturation and V_DS falls to about 1 V, like a switch turning on.
  7. Sim-task: V_DS at R2 ∈ {100k, 110k, 140k} (8.63, 7.56, 3.94 V).
- **analog-u4-l2 "Transconductance"** (Fiore §12.4 eq. 12.6).
  1. Explain: g_m is the slope of the I_D–V_GS curve at the Q-point: g_m = 2k(V_GS − V_th) = 2√(k·I_D).
  2. Sim (scene):
     - Q-point V_GS 2–5 V in 0.125 V steps, start 2;
     - the curve with its tangent and a ±0.1 V input wiggle;
     - readouts I_D, g_m and i_d peak;
     - goal: g_m = 4 mS (3.5 V).
  3. Numeric: g_m = 2k(V_GS − V_th), k ∈ {0.5, 2} mA/V², V_GS − V_th ∈ {0.5, 1.2, 2} V (S).
  4. Numeric: g_m = 2√(k·I_D), k ∈ {1, 4} mA/V², I_D ∈ {1, 4, 9} mA.
  5. Choice: at 2 mA a BJT's g_m (I_C/26 mV ≈ 77 mS) is far above this MOSFET's (2.8 mS). Fiore: the MOSFET curve rises less steeply.
  6. Sim-task: g_m ∈ {2, 3, 5} mS (V_GS = 2.5, 3, 4).
- **analog-u4-l3 "The common-source amplifier"** (Fiore §13.2).
  1. Explain: input at the gate, output at the drain, inverted. A_v = −g_m·r_D/(g_m·r_S + 1), where r_D is R_D in parallel with any load and r_S the swamping resistance.
  2. Sim (scene):
     - controls: r_S 0–500 Ω in 25 Ω steps (start 0); toggle "3 kΩ load" (start off);
     - a 50 mV input and the drain voltage around 6 V;
     - readouts A_v and output peak;
     - goal: A_v = −3 (250 Ω, no load).
  3. Numeric: unswamped A_v = −g_m·r_D, g_m ∈ {2, 4, 6} mS, r_D ∈ {1k, 2.2k, 3.3k}.
  4. Numeric: swamped A_v, g_m ∈ {3, 5} mS, r_D ∈ {1.5k, 2.7k}, r_S ∈ {100, 220, 330}.
  5. Choice: swamping makes the gain steadier at the cost of size.
  6. Choice: the load lowers the gain because r_D = R_D∥R_L.
  7. Sim-task: A_v ∈ {−4, −2.4, −2}.
- [ ] Test (`tests/mosamp.test.js`, written first; RED):
  - `dividerBias(120e3)` gives V_DS 6.42 within 0.01;
  - `dividerBias(400e3).region` = 'ohmic';
  - `gm(3.5)` = 4e-3;
  - `csGain(250, false)` = −3;
  - `csGain(250, true)` = −2.
- [ ] Build, wire `analog.js`, and run `npm test`. Render at 320 px. Commit `feat: Analog unit 4 (MOSFET amplifiers)`.

### Task 6: Power unit 4 (`learn/subjects/power/unit4.js`, `power-u4`, "Motor drives")

**Interfaces:** Exports, for `tests/motordrive.test.js`:
- `bridge({ s1, s2, s3, s4 })` → `{ state, iMotor, iSupply }`:
  - 12 V, 0.1 Ω supply resistance, 0.02 Ω per switch, and a running motor drawing 2 A;
  - s1 is upper left, s2 lower left, s3 upper right, s4 lower right;
  - `state` is 'forward' | 'reverse' | 'brake' | 'coast' | 'short';
  - with one leg shorted the supply current is V/(0.1 + 0.04), and with both legs V/(0.1 + 0.02).
- `ripple(D, f)` = 12·D(1 − D)/(1 mH·f).
- `brake(Rb)` → `{ i0, tau }`, using Robotics unit 2's motor:
  - k 0.02 V·s/rad, R 1 Ω, 600 rad/s;
  - J 1e-5 kg·m², b 5e-6 N·m·s/rad;
  - i0 = k·ω/(R + R_b) and τ = J/(b + k²/(R + R_b)).

All three lessons use scene sims.

- **power-u4-l1 "The H-bridge"** (Fiore §14.4).
  1. Explain + figure: four switches around the motor. Turning on a diagonal pair drives it one way; the other pair reverses it.
  2. Sim: toggles S1–S4 (start off). Shows the conducting path and the state, with readouts motor current and supply current. Goal: forward (S1 + S4 only).
  3. Choice: S2 + S3 reverses the motor.
  4. Choice: S1 + S2 together short the supply (shoot-through), and only tiny resistances limit the current.
  5. Numeric: shoot-through current V/(R_s + 2·r_on), V ∈ {12, 24, 48}, R_s ∈ {0.05, 0.1, 0.2} Ω, r_on = 20 mΩ.
  6. Explain: dead time. Each switch waits until the other in its leg is fully off (Fiore).
  7. Numeric: the share of each period lost to dead time, 2·t_dead·f, t_dead ∈ {100, 250, 500} ns, f ∈ {20, 50, 100} kHz (%).
  8. Sim-task: reverse, brake through the low switches (S2 + S4), or brake through the high switches (S1 + S3).
- **power-u4-l2 "PWM speed and current ripple"** (ModEL DC-DC §3.4; Valvano §12.6; MR eq. 8.103).
  1. Explain: PWM switches the bridge on and off fast. The motor's average voltage is D·V_s, and its winding inductance smooths the current into a ripple.
  2. Sim:
     - controls: f 1–40 kHz in 1 kHz steps (start 1); D 0–100 % in 5 % steps (start 50);
     - plot the motor current over two periods, a triangle around 2 A;
     - readouts average voltage and ripple ΔI;
     - goal: D = 50 % and ΔI ≤ 0.2 A (f ≥ 15 kHz).
  3. Explain: during the on-time the winding sees about V_s − D·V_s, so ΔI ≈ V_s·D(1 − D)/(L·f). This follows from v = L·di/dt and MR's motor equation (derived).
  4. Numeric: V_avg = D·V_s, D ∈ {0.25, 0.6, 0.85}, V_s ∈ {12, 24}.
  5. Numeric: ΔI, V_s ∈ {12, 24}, D ∈ {0.3, 0.5}, L ∈ {0.5, 2} mH, f ∈ {5, 20} kHz.
  6. Choice: the ripple is largest at D = 50 %.
  7. Choice: a PWM frequency in the audible range can make the motor whine (ModEL §3.4).
  8. Sim-task: ΔI ∈ {0.3, 0.192, 0.12} A within 2 %.
- **power-u4-l3 "Braking"** (MR §8.9.1, a motor run as a generator; Fiore §14.4 for the low-switch path).
  1. Explain: with the drive off, the spinning motor's back-emf k·ω remains. Coasting leaves it open; braking shorts the winding through the two low switches, so a current flows that opposes the motion.
  2. Sim:
     - controls: toggle "Brake" (start off = coast); braking resistor R_b 0–5 Ω in 0.25 Ω steps (start 0);
     - plot ω(t) over 0–0.5 s;
     - readouts braking current at the start, time constant, braking torque at the start;
     - goal: brake on and the starting current ≤ 3 A (R_b ≥ 3).
  3. Numeric: I = k·ω/(R + R_b), k ∈ {0.02, 0.05}, ω ∈ {300, 500} rad/s, R + R_b ∈ {1, 2.5, 4} Ω.
  4. Numeric: torque = k_t·I, k_t ∈ {0.02, 0.05} N·m/A, I ∈ {3, 8, 12} A.
  5. Choice: the motor's kinetic energy ends up as heat in the winding and the resistor.
  6. Choice: a bigger R_b means a gentler current but a slower stop.
  7. Sim-task: brake on and τ ∈ {48.8, 72.3, 117.6} ms (R_b = 1, 2, 4) within 1 %.
- [ ] Test (`tests/motordrive.test.js`, written first; RED):
  - all 16 `bridge` combinations give finite currents;
  - s1 + s4 is forward with iMotor 2;
  - s1 + s2 is a short with iSupply 12/0.14;
  - `ripple(0.5, 15e3)` = 0.2;
  - the ripple never exceeds 4 A (the current stays positive) on the grid;
  - `brake(0)` gives i0 12 and a finite τ of 24.69 ms within 0.01 ms.
- [ ] Build, wire `power.js`, and run `npm test`. Render at 320 px. Commit `feat: Power unit 4 (Motor drives)`.

### Task 7: Smoke, docs, fact-check, review, push, preview

- [ ] **Smoke** (`tests/e2e/smoke.mjs`):
  - a `FOUR_UNITS` set (`ca, el, semi, analog, power`) and `total(id)` = 12 for them;
  - section 3i11 plays every stage 16 lesson to the end, with targets chosen from the goals above;
  - unit 4 of each subject is playable on its subject page, and `#practice-<id>-u4` opens;
  - 320 px checks for the Thevenin network, the debounce plot, the drain curves, the gate-bias circuit and the H-bridge;
  - the "unit with no lessons yet" check moves from `#practice-robo-u4` to `#practice-robo-u5`.
- [ ] Run the smoke in the background. Expected: "smoke: all checks passed".
- [ ] Update the README ("…a playable fourth unit…") and the `learn/index.html` meta.
- [ ] Fact-check every lesson against its cited sections in `docs/superpowers/factchecks/2026-12-13-stage16.md`, including that no numbers match a book example.
- [ ] Self-review the whole stage, update the ledger, push, and republish the preview.
