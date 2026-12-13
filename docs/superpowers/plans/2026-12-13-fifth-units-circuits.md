# Fifth Units, Stage 20 (Circuit Analysis, Electronics, Analog, Power) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 5 playable in Circuit Analysis ("Op amps", ECE 2342), Electronics ("Sensors", ECE 1012, 3432), Analog ("Frequency response", ECE 3312, 2352) and Power ("Thermal design", ECE 4722). 12 lessons.

**Architecture:**
- **No engine change.** Circuit sims use the solver (`R`, `V`, `D`, `OA` with `lo`/`hi` rails) and hand-placed layouts, as in analog unit 1's inverting amp; plots use `kind: 'scene'` sims. Toggles are `{ type: 'toggle' }` controls.
- **Pure helpers:** each unit exports its circuit builders and formulas, and one test file per unit pins them, written first (RED).
- **Wiring:** each unit is `learn/subjects/<id>/unit5.js`, imported by `learn/subjects/<id>.js` in place of the `<id>-u5` placeholder; the subject file's top comment lists unit 5.

**Tech Stack:** vanilla ES modules, SVG, node:test, Playwright smoke. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 5: fifth units, Calculus last" (stage 20), plus Quality checks and Sources.

## Global Constraints

- **Copy and numbers:** copy Ohmie's format and subject list only, never its name, logo, art or wording. Lesson text is in our own words. No book problems; our numbers differ from these examples:
  - LIEC Semi ch. 8: divided feedback with R1 = R2 and 6 V in → 12 V; the 2 kΩ / 1 kΩ three-input summer; the all-equal difference amp.
  - Fiore Op Amps §1.2: 200 mW / 10 mW, 26 dB with 10 mV in, the 2:1 divider at −6 dB; §5.3: the 1 MHz product figure; §4.2: 15 kΩ / 150 kΩ.
  - Fiore Semiconductor Devices §8.6 Example 1: 175 °C, θjc 1.5 °C/W, 15 W, 40 °C. ModEL thermal: 42 mΩ, 0.75 °C/W, 5 V × 0.73 A. ModEL sensors: the RTD formula R = 100(1 + 0.00392T).
- **No re-teaching:** CA 1–4 have Ohm, KVL/KCL, nodal/mesh, Thevenin; Electronics 1–4 have LEDs, diodes, transistor switches, RC; Analog 1–4 have dividers and loading, **the inverting amp and clipping**, **the RC low-pass and its f_c**, diodes, BJT and MOSFET amps; Power 1–4 have efficiency, converters, rectifiers, motor drives. Build on those; don't repeat their sims.
- **Never OpenStax.** Sources, all read here (scratchpad `src-r5/`):
  - **LIEC:** Kuphaldt, *Lessons In Electric Circuits* (`https://www.ibiblio.org/kuphaldt/electricCircuits/`): Semi ch. 8 "Divided feedback", "Averager and summer circuits", "Building a differential amplifier"; DC ch. 8 "Bridge circuits" (Wheatstone balance depends only on the ratios); DC ch. 9 "Strain gauges" (stretching raises resistance; quarter bridge; a dummy gauge cancels temperature).
  - **FOP:** Fiore, *Operational Amplifiers and Linear Integrated Circuits* (engineering LibreTexts, `…/Operational_Amplifiers_and_Linear_Integrated_Circuits_-_Theory_and_Application_(Fiore)/`): §1.2 The Decibel (G′ = 10 log G, A′ = 20 log A, negative dB is a loss), §1.3 Bode Plots (lead network f_c = 1/(2πRC), 20 dB per decade, 3 dB down at the break), §4.2 Inverting and Noninverting Amplifiers (A = 1 + R_f/R_i, the follower), §5.3 Gain-Bandwidth Product (f₂ = GBW / noise gain; noise gain is the same for the inverting and non-inverting amps).
  - **FSD:** Fiore, *Semiconductor Devices* (LibreTexts): §6.4 Frequency Response and Noise (coupling capacitors set the lower limit; half-power points), §8.6 Heat Sinks (θ in °C/W, P_D = ΔT/θ_total, T_j → T_c → T_s → T_a in series, θ_sa is the one we choose).
  - **ModEL:** Kuphaldt, *Modular Electronics Learning* (`https://www.ibiblio.org/kuphaldt/socratic/model/`): `mod_sensors.pdf` §2.4 (thermistors' negative temperature coefficient, photocells less resistive with more light), `mod_comparator.pdf` (a comparator's output saturates at a rail for the slightest input difference), `mod_qswitch.pdf` (an on MOSFET dissipates I²·R_DS(on)), `mod_thermal.pdf` §3.3, §3.6 (thermal resistance; a hotter ambient leaves less ΔT, so the allowed power falls).
- **Made-up parts are said out loud:** "our example thermistor" (10 kΩ at 25 °C, B = 3950 K), "our example photocell" (100 kΩ dark to 1 kΩ in full light), the heatsink catalogue, and a fixed R_DS(on) (real ones rise when hot).
- **Checks:** answers are computed by code. Numeric questions run 25 seeds with finite, non-zero answers. Goals are reachable (`goal.reach` past 5000 settings) and not met at the start. Sliders have at most 40 steps. Readouts are finite at every setting. Negative numbers use "−" (U+2212); units with a space use a no-break space (U+00A0, written with Python if the Write tool flattens it).
- **Phone width:** at 320 px nothing overflows and labels don't collide.
- Commits end with the two attribution lines. Push only to `ccr-97035f9d-cl4k53`.

## Review Focus

1. **A clipped op amp never meets a goal:** every op-amp goal also requires `s.mode.U1 === 'linear'`, and readouts stay finite with the output on a rail. Pinned in `tests/opamps.test.js` (Task 1).
2. **Float dust at balance:** the bridge output at exact balance is 0, not ±1e-16 (which would print in aV or e-notation); readouts snap |x| < 1e-12 to 0. Pinned in `tests/sensors.test.js` (Task 2).
3. **Sensor models at the slider ends:** the thermistor at 0 and 60 °C and the photocell at 0 and 100 % give finite, positive resistances in range. Pinned in `tests/sensors.test.js` (Task 2).
4. **Log plots at their ends:** gains far below the chart (−100 dB) clamp to the axis; f = f_c gives exactly −3.01 dB; noise gain 1 (follower) gives f₂ = GBW. Pinned in `tests/bode.test.js` (Task 3).
5. **Impossible thermal budgets:** P = 0 gives T_j = T_a; a negative "needed θ_sa" is reported as "no heatsink can" and never generated as a numeric question. Pinned in `tests/thermal.test.js` (Task 4).

---

### Task 1: Circuit Analysis unit 5, "Op amps" (`learn/subjects/ca/unit5.js`)

**Interfaces:** ideal op amp `U1`, rails ±12 V. Builders return `{ elements }` for `solveDC`:
- `nonInv({ vin, rf, ri = 2000 })`: V1 on +, Ri from − to ground, Rf from − to out. `follower({ vs = 5, rl, buffered })`: a 10 kΩ / 10 kΩ divider from `vs` feeding load `rl` directly or through a follower.
- `summer({ v1, v2, r1, r2, rf })`: inverting summer, V_out = −R_f(V₁/R₁ + V₂/R₂).
- `diffAmp({ v1, v2, r1 = 10000, r2 })`: V₁ through R₁ to −, R₂ feedback; V₂ through R₁ to +, R₂ to ground; V_out = (R₂/R₁)(V₂ − V₁).

- **ca-u5-l1 "Non-inverting amp & follower":** explain (with negative feedback the inputs draw no current and the output drives until − matches +; Ri and Rf divide V_out back to −, so A = 1 + R_f/R_i, LIEC "Divided feedback", FOP §4.2); sim: V_in −2–2 V (0.1, start 0.5), R_f 1–20 kΩ (1 kΩ, start 1 kΩ), R_i = 2 kΩ, readouts V_out, gain; goal gain 6 (R_f = 10 kΩ); numeric (V_out = V_in(1 + R_f/R_i); R_i ∈ {1, 3.3, 4.7} kΩ, R_f ∈ {10, 22, 47} kΩ, V_in ∈ {0.1, 0.25, −0.2} V); explain (R_f = 0 and no R_i: the follower, gain 1, and almost no input current, FOP §4.2); sim: the divider into a 1 kΩ load, toggle "follower", readout load voltage; goal: buffered (2.5 V instead of 0.417 V); numeric (unbuffered load voltage; R_L ∈ {1, 2.2, 4.7} kΩ, v_s ∈ {5, 9}); choice (why the follower helps: it draws no current from the divider and supplies the load itself); sim-task (hidden readouts; V_out targets {2.4, 4.5, −3.3, 7.2} V within 0.05 V).
- **ca-u5-l2 "Summing amplifier":** explain (each input pushes its own current into the virtual ground, Vₖ/Rₖ; they all flow through R_f, LIEC "Averager and summer circuits"); sim: V₁, V₂ 0–5 V (0.25, start 1 and 2), R₁ = R₂ = 10 kΩ, R_f 1–20 kΩ (1 kΩ, start 5 kΩ), readout V_out; goal V_out = −(V₁ + V₂) with V₁ + V₂ ≥ 1 V (R_f = 10 kΩ); numeric (equal R, V_out = −(R_f/R)(V₁ + V₂)); explain (unequal input resistors weight the inputs: R₂ = 2R₁ counts V₂ half as much, the start of a binary-weighted DAC); sim: two bit toggles, each 5 V or 0 V, R₁ = 10 kΩ, R₂ = 20 kΩ, R_f = 4 kΩ, readout V_out; goal −2 V (bit 1 only); numeric (weighted sum; R_f ∈ {5, 8} kΩ, inputs on/off); choice (doubling R_f doubles every weight); sim-task (hidden: V₁, V₂, R_f to targets {−2.5, −4.5, −6, −7.5} V).
- **ca-u5-l3 "Difference amplifier":** explain (V₂ sets the + input through its divider, V₁ drives the − input; equal resistors give V_out = V₂ − V₁, LIEC "Building a differential amplifier"); sim: V₁, V₂ 0–5 V (0.25, start 1 and 3), R₂ = R₁ = 10 kΩ, readout V_out; goal: V_out = 0 with V₁ = V₂ ≥ 2 V (the common part cancels); explain (R₂/R₁ sets the gain of the difference); sim: R₂ 10–200 kΩ (10 kΩ), V₁ = 1.2, V₂ = 1.5, readout V_out; goal 4.5 V (R₂ = 150 kΩ); numeric ((R₂/R₁)(V₂ − V₁); R₂ ∈ {22, 47, 100} kΩ, R₁ = 10 kΩ, pairs with V₂ − V₁ ∈ {0.1, 0.3, −0.2}); choice (one resistor 1 % off: some of the common voltage leaks through); sim-task (hidden: targets {−3, 1.5, 6, 9} V).
- [ ] **Step 1: Write the failing tests** in `learn/tests/opamps.test.js` (solve with `solveDC`): 'non-inverting gain is 1 + Rf/Ri' (vin 0.5, rf 10 kΩ → 3 V); 'the follower restores the divider' (rl 1 kΩ: 0.417 V within 1e-3 unbuffered, 2.5 V buffered); 'the summer adds' (1 V, 2 V, 10/10/10 kΩ → −3 V; weighted 5 V, 5 V, 10/20/4 kΩ → −3 V); 'the difference amp' (r2 = r1: v1 = v2 = 3 → 0; v1 1.2, v2 1.5, r2 150 kΩ → 4.5 V); Review Focus 1 ('a clipped amp is not linear': nonInv vin 2, rf 20 kΩ → `mode.U1 !== 'linear'`, V_out 12 V).
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL (module missing).
- [ ] **Step 3: Build** the unit with three layouts (non-inverting, summer, difference) and wire `ca.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check the three lessons at 320 px. Expected: all pass, nothing overflows.
- [ ] **Step 5: Commit** `feat: Circuit Analysis unit 5 (Op amps)`.

### Task 2: Electronics unit 5, "Sensors" (`learn/subjects/el/unit5.js`)

**Interfaces:**
- `ntcOhms(T)` = 10 000·exp(3950·(1/(T + 273.15) − 1/298.15)) (our example thermistor). `thermDivider({ T, r })`: 5 V, thermistor on top, fixed `r` below, node `out`.
- `cellOhms(p)` = 100 000·10^(−2p/100) for light p in % (our example photocell). `nightLight({ p, vref })`: photocell over 10 kΩ → node `s` into U1 −, `vref` into +, rails 0–5 V, output through 330 Ω and a red LED. `switchPoint(vref)`: the light % where v_s = v_ref.
- `bridge({ rg, r3 = 350, temp = 0 })`: 5 V; left arm 350 Ω over a dummy gauge, right arm `r3` over the active gauge `rg`; both gauges scaled by (1 + 0.004·temp). `bridgeOut(s)` = v_right − v_left, snapped to 0 when |x| < 1e-12.

- **el-u5-l1 "Thermistor in a divider":** explain (a sensor turns a physical quantity into resistance; a thermistor's resistance falls as it warms, a negative temperature coefficient, ModEL sensors §2.4; scene figure of our example thermistor's curve, 0–60 °C); sim: T 0–60 °C (5, start 25), R 1–20 kΩ (1 kΩ, start 2 kΩ), readouts R_thermistor, V_out; goal: V_out = 2.5 V at 25 °C (R = 10 kΩ); numeric (V_out from the divider; T ∈ {0, 40, 60} with the curve's R printed, R ∈ {4.7, 10, 22} kΩ); choice (warmer: thermistor R falls, V_out across the fixed R rises); numeric (back out R_thermistor from V_out: R(5 − V_out)/V_out); sim-task (hidden: R for V_out targets at a given T within 0.1 V).
- **el-u5-l2 "A light-sensing switch":** explain (a photocell's resistance falls with light, ModEL sensors §2.4; in a divider it gives a voltage that rises with light; an op amp with no feedback is a comparator, its output jumps to a rail for the slightest difference, ModEL comparator); sim: light 0–100 % (5, start 60), V_ref 0.5–4.5 V (0.25, start 0.5), readouts v_s, LED current, switch point; goal: lamp switches on below 25–35 % (V_ref 1.25 or 1.5 V); numeric (v_s for given light; p ∈ {0, 50, 100}); choice (to switch on in deeper darkness, lower V_ref); numeric (switch point for a V_ref); sim-task (hidden: V_ref for a switch point near {20, 30, 40} % within 5 %).
- **el-u5-l3 "Bridges for small changes":** explain (stretching a strain gauge raises its resistance a tiny amount, LIEC DC 9; one divider moves 2.5 V by millivolts, hard to see; a Wheatstone bridge subtracts two dividers, balanced at 0 V when the arms' ratios match, LIEC DC 8); sim: R₃ 345–360 Ω (0.5, start 345), gauge 351.5 Ω, readout bridge output; goal |out| < 0.05 mV (R₃ = 351.5 Ω, read the gauge off the dial); sim: ΔR 0–2 Ω (0.1, start 0) and temperature 0–40 °C rise (5, start 0), R₃ = 350 Ω, readout output; goal output 2.5 mV within 0.05 mV with temperature ≥ 20 (the dummy cancels it); numeric (output ≈ V·ΔR/(4R), computed exactly; R ∈ {120, 350, 1000} Ω, ΔR ∈ {0.24, 0.7, 2} Ω, V ∈ {5, 10}); choice (why the dummy gauge sits unstrained on the same part); sim-task (hidden: null the bridge for gauges {347.5, 352, 355.5} Ω).
- [ ] **Step 1: Write the failing tests** in `learn/tests/sensors.test.js`: 'the thermistor is 10 kΩ at 25 °C and falls when hot' (ntcOhms(25) = 10 000 within 1e-9, ntcOhms(40) < ntcOhms(20)); 'the divider is mid-scale at R = R_T' (thermDivider T 25, r 10 kΩ → 2.5 V); 'the photocell' (cellOhms(0) = 100 kΩ, cellOhms(100) = 1 kΩ); 'the comparator lights the LED below the switch point' (vref 1.5: p 20 on, p 40 off; switchPoint(1.5) within 0.1 of 31.6); 'the bridge balances' (rg 351.5, r3 351.5 → exactly 0); 'temperature cancels' (rg 350.7: output the same within 1e-6 V at temp 0 and 40); Review Focus 2–3.
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL (module missing).
- [ ] **Step 3: Build** the unit with three layouts (divider, comparator + LED, bridge) and wire `el.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check at 320 px. Expected: all pass, nothing overflows.
- [ ] **Step 5: Commit** `feat: Electronics unit 5 (Sensors)`.

### Task 3: Analog unit 5, "Frequency response" (`learn/subjects/analog/unit5.js`)

**Interfaces:** `db(a)` = 20·log₁₀ a; `cutoff(R, C)` = 1/(2πRC); `highPass(f, fc)` = (f/fc)/√(1 + (f/fc)²); `closedBW(gbw, noiseGain)` = gbw/noiseGain; `noiseGain(rf, ri)` = 1 + rf/ri. Bode scenes: x = log₁₀ f, y in dB, clamped to the axis.

- **analog-u5-l1 "Decibels":** explain (power gain in dB is 10 log G, voltage gain 20 log A; ×10 in voltage is +20 dB; a loss is negative; stages in a chain add in dB, FOP §1.2); sim: scene of two stage bars, A₁ and A₂ 1–40 V/V (1, start 1), readouts A₁ dB, A₂ dB, total dB, total V/V; goal total 40 dB with neither stage at 1; numeric (dB from A ∈ {3, 15, 50, 250}); numeric (A from dB ∈ {14, 32, 46}); numeric (power: 10 log(P_out/P_in), pairs we choose); choice (a 10:1 divider is −20 dB); sim-task (hidden: total {20, 32, 46, 52} dB within 0.1 dB).
- **analog-u5-l2 "The low cut-off":** explain (a coupling capacitor in series with the amplifier's input resistance is a lead network: it blocks DC and passes high frequencies; f_c = 1/(2πRC), 3 dB down there, falling 20 dB per decade below, FOP §1.3, FSD §6.4); sim: Bode scene 1 Hz–100 kHz, exact curve plus dashed asymptotes, R_in = 10 kΩ, C 0.1–4 µF (0.1, start 0.2), readouts f_c, gain at 20 Hz (dB); goal: the smallest C with 20 Hz within 3 dB (C = 0.8 µF); numeric (f_c; R ∈ {4.7, 22, 47} kΩ, C ∈ {0.22, 1, 4.7} µF); numeric (gain in dB at f = f_c/k, exact, k ∈ {2, 5, 10}); choice (at f_c the output is 0.707 of mid-band, −3 dB); sim-task (hidden: smallest C for f_c ≤ {10, 25, 50} Hz).
- **analog-u5-l3 "Gain–bandwidth":** explain (open-loop gain falls 20 dB per decade from a low break; gain × bandwidth stays constant, the GBW or f_unity; a closed-loop amp is flat until it meets that line, f₂ = GBW / noise gain, noise gain 1 + R_f/R_i for both amps, FOP §5.3); sim: scene of the open-loop line (100 dB flat) and the closed-loop line, GBW 0.5–10 MHz (0.5, start 1), noise gain 2–80 (2, start 10), readouts f₂, gain dB; goal noise gain ≥ 20 with f₂ ≥ 250 kHz; numeric (f₂ for a non-inverting amp; GBW ∈ {1, 3, 8} MHz, R_f/R_i pairs); numeric (inverting gain −R_f/R_i: f₂ = GBW/(1 + R_f/R_i)); choice (an inverting amp with gain −1 has noise gain 2, half the follower's bandwidth); sim-task (hidden: the least GBW for (gain, bandwidth) ∈ {(10, 300 kHz), (20, 200 kHz), (40, 100 kHz), (50, 150 kHz)}).
- [ ] **Step 1: Write the failing tests** in `learn/tests/bode.test.js`: 'decibels' (db(10) = 20, db(100) = 40, db(0.1) = −20); 'the cut-off' (cutoff(10 000, 0.8e-6) within 0.01 of 19.89 Hz); 'the high-pass is 3 dB down at f_c' (db(highPass(fc, fc)) within 1e-9 of −3.0103); 'a decade below is about −20 dB' (db(highPass(fc/10, fc)) within 0.05 of −20); 'gain-bandwidth' (closedBW(5e6, 20) = 250 kHz, noiseGain(0, 1) = 1 → GBW); Review Focus 4 (the plot clamp at f = 1 Hz, f_c = 1 kHz stays on the axis).
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL (module missing).
- [ ] **Step 3: Build** the unit and wire `analog.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check at 320 px. Expected: all pass, nothing overflows.
- [ ] **Step 5: Commit** `feat: Analog unit 5 (Frequency response)`.

### Task 4: Power unit 5, "Thermal design" (`learn/subjects/power/unit5.js`)

**Interfaces:** `junction(P, Ta, thetas)` → `{ Tj, Tc, Ts }`; `sinkNeeded(P, TjMax, Ta, thetaJC, thetaCS)` = (TjMax − Ta)/P − θjc − θcs (negative means no heatsink can); `maxPower(TjMax, Ta, thetaTotal)` = (TjMax − Ta)/θ_total; `conduction(I, rds)` = I²·rds. `SINKS`: [{ name, theta }] = 9, 6.5, 4.2, 2.6, 1.2 °C/W, smallest first.

- **power-u5-l1 "Thermal resistance":** explain (heat flows from junction to case to heatsink to air through thermal resistances in °C/W; temperature acts like voltage and power like current, ΔT = P·θ, FSD §8.6, ModEL thermal §3.3; scene figure of the thermal ladder); sim: scene of the four temperatures as a ladder, θjc = 1.2, θcs = 0.4, T_a = 25 °C, P 0–30 W (1, start 10), θ_sa 0.5–10 °C/W (0.5, start 10), readouts T_j, T_c, T_s; goal: 20 W with T_j ≤ 125 °C on the largest θ_sa that works (3 °C/W); numeric (T_j = T_a + P·Σθ); choice (which θ the designer picks: θ_sa); numeric (T_j from a measured case temperature: T_c + P·θjc); sim-task (hidden: largest θ_sa for P ∈ {10, 15, 25} W).
- **power-u5-l2 "Choosing a heatsink":** explain (solve the same sum for the heatsink: θ_sa ≤ (T_j,max − T_a)/P − θjc − θcs; inside a box the ambient is warmer than the room, FSD §8.6); sim: scene with the catalogue, T_j,max = 150 °C, θjc = 1.0, θcs = 0.5, P = 12 W, sliders sink 0–4 (start 0), T_a 25–70 °C (5, start 25), readouts T_j, θ_sa; goal: at T_a = 50 °C, the smallest sink that keeps T_j ≤ 150 (6.5 °C/W); numeric (θ_sa needed, feasible combos only); numeric (highest ambient for a given sink); choice (thermal grease and a pad: lower θcs); sim-task (hidden: smallest sink for (P, T_a) pairs).
- **power-u5-l3 "Conduction loss & derating":** explain (an on MOSFET is a small resistor, so it dissipates I²·R_DS(on), ModEL qswitch; we hold R_DS(on) fixed though real ones rise when hot); explain (a hotter ambient leaves less ΔT, so the power a part may dissipate falls: P_max = (T_j,max − T_a)/θ_total, ModEL thermal §3.6); sim: scene of P_max against T_a with the operating point, R_DS(on) = 50 mΩ, θ_total = 8 °C/W, T_j,max = 150 °C, I 0–20 A (0.5, start 5), T_a 20–80 °C (5, start 25), readouts P, P_max, T_j; goal: the most current at T_a = 60 °C (15 A); numeric (I²R); numeric (P_max at T_a); choice (derating: a part rated at 25 °C may carry less in a hot enclosure); sim-task (hidden: the most current at T_a ∈ {30, 45, 70} °C).
- [ ] **Step 1: Write the failing tests** in `learn/tests/thermal.test.js`: 'temperatures add up the ladder' (P 20, θ 1.2/0.4/3, T_a 25 → T_j 117, T_c 93, T_s 85); 'sinkNeeded' (12 W, 150, 50, 1.0, 0.5 → 6.83 within 0.01; SINKS[1] fits, SINKS[0] doesn't); 'maxPower and the 15 A answer' (maxPower(150, 60, 8) = 11.25 W; conduction(15, 0.05) = 11.25 W; conduction(15.5, 0.05) > 11.25); Review Focus 5 (P = 0 → T_j = T_a; sinkNeeded(40, 125, 70, 1, 0.5) < 0).
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL (module missing).
- [ ] **Step 3: Build** the unit and wire `power.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`; check at 320 px. Expected: all pass, nothing overflows.
- [ ] **Step 5: Commit** `feat: Power unit 5 (Thermal design)`.

### Task 5: Smoke, docs, fact-check, review

- [ ] **Step 1:** `learn/tests/e2e/smoke.mjs`: a `FIVE_UNITS` set (ca, el, analog, power) counting 15 lessons, play targets for the 12 lessons' free sims (checked against the goals with a node script first), 320 px checks for ca-u5-l1, el-u5-l3 and analog-u5-l2.
- [ ] **Step 2:** README ("Circuit Analysis, Electronics, Analog and Power also have a playable fifth unit: …") and the `claude:search` meta in `learn/index.html`.
- [ ] **Step 3:** `docs/superpowers/factchecks/2026-12-13-stage20.md`: a quote from a source for every lesson claim; fix what fails.
- [ ] **Step 4:** run the smoke on a copy (`scratchpad/tree20/learn`). Expected: "smoke: all checks passed".
- [ ] **Step 5:** commit `test: stage 20 smoke, docs and fact-check`, push, self-review, republish the preview.
