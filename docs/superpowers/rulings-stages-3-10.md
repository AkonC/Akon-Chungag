# Rulings and deferred minors, stages 3–10

Every decision made on the plan's behalf while building stages 3–10, copied from the
build ledgers in the order made, and every review finding set aside as minor. Each
ruling reads: what was decided — why — what it costs if wrong. All final reviews
were self-reviews (no reviewer subagent was available).

## Stage 3: Digital Logic and Computer Architecture starters

**Rulings**

- Task 1: Ruling: calc3 ring labels go on the 45° diagonal below-right, not on the x axis as the brief said — on the axis the three labels overlapped each other (rings ~26 px apart) — cost if wrong: labels sit slightly off their rings. Grid check passed on first run (no start value off grid); niceTicks RED was a hang killed by timeout 120.
- Task 2: Ruling: added tableRow(circuit, state) export (not in brief) — player needs the current row and the brief left 'rowOf' unnamed; tested — cost if wrong: none. Lamp gets role=img so its aria-label is read.
- Task 3: Ruling: added optional 'bend' (per gate input / per output, in columns) to the logic engine — the default turn-before-the-pin router put two different signals on one vertical in the De Morgan two-circuit layout and no placement avoids it; validated + tested (RED→GREEN) — cost if wrong: one more field for authors. Ruling: second-law sim starts with A = 1 — at 0,0 both lamps were already lit (goal met at start). Ruling: sim-tasks in this unit show no truth table (simpler than a table with hidden outputs).
- Task 4: Ruling: engine changes in this task — wireRoutes/junctions extracted as pure tested functions (RED→GREEN; two first-run failures were fixture mistakes, fixed in the test), junction rule now 'three or more directions meet', straight-wire tolerance 0.5, pad hit area 52×44 — the full adder needed T-junction dots and bigger tap targets at 0.59 scale on 320 px — cost if wrong: none known. Ruling: exact tolerance (relTol 0) on whole-number answers (byte value, bit patterns, PC) — 1% would accept 255 for 256 — cost if wrong: none. Ruling: 'n bits' question limited to n ∈ {3,4,6,8} — formatValue rounds 1024/65536 to 3 s.f. in the shown answer. Ruling: CPU stage named 'WriteBack' as Dive into Systems spells it. Ruling: full adder drawn with Cin on top so each second-stage gate lines up with one input (2 crossings, no overlaps).
- Task 5: smoke 'all checks passed' (node learn/tests/e2e/smoke.mjs, run with SMOKE_SHOTS). Ruling: played all six new lessons (plan named three) — cheap and covers the toggle-only byte sim — cost if wrong: a slower smoke run.
- Final: Ruling: sims stay live after Check (pads, like every other control, can still be flipped) — matches all earlier sims; nothing is re-graded — cost if wrong: a student can change the picture after seeing the result

**Deferred minors**

- full adder at 320 px fits without sideways scroll but its text renders at about 9 px
- pad aria-label says "tap to switch" to keyboard and screen-reader users too
- a fraction with a prefixed unit ("1/2 km" for a metres answer) is read as unreadable rather than converted

## Stage 4: circuit additions and five starters

**Rulings**

- Task 1: Ruling: diodes start blocking and the worst-overvoltage diode turns on first (the spec says start 'on' and drop it if its current is negative) — with two LEDs in parallel, all-on is two clashing voltage sources and the matrix is singular; on-diodes with current ≤ 0 still drop first, as the spec says — cost if wrong: none for these circuits; a circuit with several diodes could settle differently from 'start on'. Ruling: zero current counts as off (i ≤ 1e-12 A), so an LED in a dead loop reads off.
- Task 2: Ruling: added layout.junctions (dots where wires meet) without a unit test — pure SVG decoration, checked by eye in a rendered gallery at 375 px — cost if wrong: a missing dot. ledLoop margins widened (L 85, R 215) after the gallery showed side labels clipped.
- Task 3: Ruling: solveDC flushes round-off (a resistor with |vd| ≤ 1e-12·max|v| carries 0; other currents ≤ 1e-12·max|v|/min R are 0) — the gallery showed a dead series bulb reading 8.9e-18 A ('0.00000888 pA'); test RED→GREEN — cost if wrong: a real current a trillion times smaller than the circuit's largest would read 0. Ruling: el-u1-l1 sim-task is two switches in series instead of reversing the battery — a layout is fixed for a step, so a flip-the-battery control couldn't redraw the + sign; the reversed LED is shown as a figure instead. Ruling: el-u1-l3 has no sim-task (two sims instead) and cut the plan's 'household outlets' choice — no source for it; a burnt filament is an open switch F2 in series with the bulb.
- Task 4: Ruling: the GPIO pin is an ideal 3.3 V / 0 V source and the LED drops 1.8 V — keeps the resistor maths exact; the lesson says aloud that a real HIGH is 2.4–3.3 V — cost if wrong: a student over-trusts 3.3 V.
- Task 4: Ruling: the pull-up's input current is a fixed 2 µA current source (the book's upper bound), so a 1 MΩ pull-up sags to 1.3 V and reads LOW — makes "too large a pull-up" visible — cost if wrong: overstates sag for typical pins (real leakage is usually far lower).
- Task 4: Ruling: "Input reads" shows 'undefined' between V_IL and V_IH (the player's text for a non-finite readout) — no new readout type needed — cost if wrong: the word reads a little odd.
- Task 4: Ruling: the LED-current numeric uses vf ∈ {1.6, 1.8, 2.0} and I ∈ {2, 3, 5} mA, not Valvano's worked example — own problems only.
- Task 5: Ruling: no exact silicon band gap in the lesson — OpenStax (the only fetched source with a number, 1.14 eV) now says its books may not be ingested into AI models without permission, and Fiore/LIEC/ModEL give none; the lesson uses LIEC's GaAs 1.42 eV and ModEL's "silicon's gap is smaller than GaAs's" — cost if wrong: a student misses the 1.1 eV figure. No further OpenStax fetches; flagged to the user.
- Task 5: Ruling: the sim draws its own semiconductor/insulator line at 3 eV and says so aloud — sources give only "narrow" vs "wide" — cost if wrong: a student takes 3 eV as a hard rule.
- Task 5: Ruling: doping uses one slider (centre atom's valence electrons 3/4/5) instead of two toggles — two toggles allow an impossible both-on state — cost if wrong: none for learning.
- Task 5: Ruling: diode equation uses LIEC's 26 mV thermal voltage, nonideality 1 and Is = 1e-14 A (its SPICE default) — all sourced — knee lands at 0.65–0.725 V.
- Task 6: Ruling: op-amp lesson cites LIEC Vol III ch. 8 ("Divided feedback", "Negative feedback") instead of Fiore Op Amps §3.4 — §3.4 covers the four feedback variants in general and defers the inverting amp to the next chapter; LIEC states the −R2/R1 gain, virtual ground and saturation — cost if wrong: none.
- Task 6: Ruling: the low-pass scene draws the output's phase lag (atan(f/fc)) although the lesson text says nothing about phase — drawing it without lag would be physically wrong; the sourced claims are amplitude only — cost if wrong: a curious student has no text explaining the shift.
- Task 7: Ruling: the switching regulator is a fixed 90 % — ModEL says modern DC-DC converters "routinely exhibit energy efficiencies well over 90%" (its worked example is 80 %); the lesson says "we assume 90 %, typical for a modern one" — cost if wrong: a student takes 90 % as guaranteed.
- Task 7: Ruling: the efficiency circuit's loss is 1 Ω of wiring resistance in series with the load — the plan's "series loss resistor" given a physical meaning — cost if wrong: none.
- Task 7: Ruling: the buck sim-task takes Vin from the generated values through compute(c, v)/draw(c, v) rather than a per-step sim function — sims aren't resolved from vals — cost if wrong: none.
- Task 8: Ruling: smoke now settles before clicking Check on a numeric step and leaves a lesson before replaying it — one run hit a 30 s wait for the answer banner that 60 probe replays never reproduced; the guard click race is the likely cause — cost if wrong: a rare flake remains.

**Deferred minors**

- layoutProblems checks the circuit only at its start controls; a build that dropped an element under other controls would leave a stale part (no current lesson does this).
- the analog op-amp lesson's Gain readout shows "undefined" when Vin is set to 0 V (0/0); correct but reads like a glitch.
- a switch drawn right-to-left would open its lever downward; every current layout draws switches left-to-right or top-down.

## Stage 5: code steps, Python and C++ starters

**Rulings**

- Pre-flight: Task 2 consumes outputMatches from Task 3 (python.js) — Ruling: Task 2 keeps a local copy in programs.js and Task 3 swaps it for the import — the order of tasks keeps the test helpers usable first — cost if wrong: two copies drift for one task.
- Ruling: Pyodide in the claude.ai viewer — checked with the viewer emulator: its CSP "connect-src 'self' blob: fonts" blocks Pyodide's fetches of pyodide-lock.json, python_stdlib.zip and pyodide.asm.wasm from cdn.jsdelivr.net. Shipping Pyodide as the artifact's own files was rejected: its stdlib is a .zip and artifacts refuse archives. So the spec's fallback applies: each code step carries a fallback question that replaces it, with XP, whenever Python can't start (viewer or offline) — the spec's offline wording ("continue") is met by giving the question instead of skipping — cost if wrong: in the preview, Python is predict-the-output, not live.
- Ruling: a new sim kind 'program' (listing + highlighted line + vars + console) so every Python and C++ lesson keeps a live, interactive step even where Python can't run — spec's anti-goal "each lesson needs a live, interactive step" vs its C++ [text/choice] row — cost if wrong: one more engine to maintain.
- Ruling: Pyodide v0.29.5 (Python 3.13) rather than the newer 314.0.8 — the tests' python3 is 3.13, so the reference outputs come from the same Python version — cost if wrong: an older Pyodide line.
- Task 3: Ruling: the plan's worker said stdin raises an error; Pyodide's error mode gave 'OSError: I/O error', so stdin returns end-of-file and input() raises EOFError like the CPython runner — same message in tests and browser — cost if wrong: none found. Also flush stdout after each run (end='' text leaked into the next run; found in a real-browser check).
- Task 5: Ruling: the plan's l1 text step ("fill the blank") became a choice on legal variable names — l1 already has a text fallback on each code step, and names (§2.2) were otherwise untested — cost if wrong: one fewer typed answer in l1.
- Task 5: Ruling: slider programs also show variables and a highlighted line, and the content test checks both against a real trace (added to checkProgramSim with a RED→GREEN test) — cost if wrong: none.
- Task 5: Ruling: the trace's step counter reads "Lines run" with a "▶ Run one line" button (the label repeated the button text) — cosmetic.
- Task 6: Ruling: Think C++ §3.2 calls `int x = 1.1;` illegal and §2.7 says integer division "rounds down"; modern C++ compiles the first and truncates toward zero. The lessons say "drops the fractional part" and show an explicit int(v) conversion, which is true either way and compiles without warnings — cost if wrong: none for positive values, which are all the lessons use.
- Task 6: Ruling: C++ traces are hand-written (no C++ tracer here); the test checks each frame's output is a prefix of the real output and the last frame is all of it, but not the variable values — those were reviewed by hand — cost if wrong: a wrong value in a trace's Variables table would go uncaught.
- Task 7: Ruling: smoke's empty-unit redirect check used #practice-py-u1, which now has lessons — pointed it at #practice-robo-u1 (still empty) — costs nothing once Robotics gets lessons except updating it again.
- Task 7: Ruling: smoke's numeric step typed 999 as a sure-wrong answer, but el-u1-l2 step 3 (~10% of seeds) and ca-u1-l2 step 5 (~5%) accept 999 within 1% — smoke now continues when the first guess is right; RED→GREEN shown with Date.now pinned to seed 31 — costs nothing if wrong (test-only).
- Task 8: Ruling: three statements lacked a citation (TP §1.1 "what a program is", TC §1.1 compiling, TC §7.10 i++) — added them to the lessons' sources rather than cutting the statements — none.
- Task 8: Ruling: "range(n) counts 0..n−1", "resistor 2 is not a name" and "#include <iostream> defines cout" are not in the cited sections — kept them as "Run" verdicts (verified with CPython / g++) — a reader wanting a book quote won't find one.

**Deferred minors**

- restarting Python after a timeout shows "Running…" for the several seconds the reload takes, without saying Python is restarting.
- a code step that falls back after a wrong try resets attempts, so its fallback question can still earn first-try XP.
- py-worker.js repeats the Pyodide URL from python.js (the worker is a classic script and can't import it); a version bump must change both.
- Practice rounds leave Python code steps out entirely rather than using their fallback questions.

## Stage 6: the last four starters

**Rulings**

- Task 1: Ruling: the every-setting readout check allows NaN (the player shows it as "undefined") — emb-u1-l1/l3 (input in the undefined band), analog-u1-l2 (gain at Vin = 0) and calc1-u1-l1 (f at the hole) show it on purpose; ±Infinity and non-numbers still fail — cost if wrong: an accidental NaN readout at an in-between setting would pass.
- Task 2: Ruling: unit keys drop joiners and spaces, so "1.6 Nm", "1.6 N m" and "1.6 N*m" read as N·m (test "a product unit like N·m reads with any joiner or none", RED→GREEN) — otherwise a student typing Nm is told the answer can't be read — cost if wrong: with N·m asked, "nm" means N·m, not nanometres.
- Task 2: Ruling: the FK x numeric leaves out (θ1, θ2) = (90°, 0°) — there x = 0, which shows as a 6e-17 float — cost if wrong: one fewer of the brief's 16 cases.
- Task 2: Ruling: the servo plot draws its line only from tick 1 (a polyline needs two points; caught by the content test).
- Task 3: Ruling: the P → dBm numeric uses {0.1, 0.5, 10, 50, 1000} mW instead of {0.1, 1, 10, 100, 1000} — 1 mW is 0 dBm, and a zero answer fails the content check — cost if wrong: none; the cases still span −10 to +30 dBm.
- Task 3: Ruling: the dB chain draws input {−10, −15, −5} dBm, gain {23, 26, 30} dB and loss {2, 3, 6} dB, so the output is never 0 dBm. The +3 dB ≈ ×2 step is kept: ModEL rfintro §4.1 says it. The band step is kept: ModEL's table has UHF = 300 MHz to 3 GHz.
- Task 4: Ruling: the line-fit goal is a fixed L < 0.05 (L(2, 1) ≈ 0.042, next best on the grid ≈ 0.073) rather than a value computed in the file; tests/ai.test.js proves only (2, 1) meets it (RED: module missing → GREEN) — cost if wrong: none while the data and grid stay as they are, and the test fails if they change.
- Task 4: Ruling: the score numeric's bias is drawn from {−0.75, 0.25}, not {−1, 0.5}: with −1, the case w = (−1, −2), x = (1, −1) scores exactly 0, which the content check refuses — cost if wrong: none.
- Task 4: Ruling: the classifier starts at w₁ = 1, w₂ = −1, b = 0.5, so no corner starts exactly on the boundary (the first try put two there) — 2 of 4 right for AND, OR and NAND alike.
- Task 5: Ruling: the layout sim's goal is the DRC step (step 5), not just "none unrouted" (step 4) — otherwise the lesson ends before showing the check it then asks about — cost if wrong: one extra tick.
- Task 5: Ruling: the trace sim-task's targets are {20, 100, 240} mΩ; 100 mΩ is met at L/w = 200 (96 mΩ, inside the 5%) — cost if wrong: none; all three are reachable on the grid (content check).
- Task 5: Ruling: copper's ρ is 1.68 × 10⁻⁸ Ω·m, LIEC §12.5's 1.678 µΩ·cm rounded; 2 oz = 0.070 mm is derived from ModEL's "1 oz ≈ 0.035 mm" (weight per area ∝ thickness) and marked as derived in the fact-check.
- Task 6: Ruling: the smoke test's step-button branch now sets slider targets before pressing — ai-u1-l2 starts at η = 0.1, where 20 steps can't reach |x| < 0.01 by design — cost if wrong: none; other step-button sims pass no targets. Smoke run 1: PASS.
- Task 7: Ruling: two citations added rather than claims cut (MR §8.9 Fig. 8.10 for the encoder on the motor shaft; MR ch. 1's outline of ch. 6 for "inverse kinematics can have more than one answer"); "Wi-Fi uses 2.4 GHz" is kept as a familiar example that no cited section states — cost if wrong: one uncited everyday fact.
- Final: Ruling: Declined-to-judge list is empty; Practice for the new units was checked by opening each rather than in the smoke test — cost if wrong: a Practice-only bug in a new unit would go unseen until used.

**Deferred minors**

- slider values with unit ':1' and '1/s' show as "10 :1" and "5 1/s" (robo-u1-l1 gear ratio, robo-u1-l3 gain).
- robo-u1-l3's sim-task opens "Same digital controller.", which loses its context in Practice, where the earlier step isn't shown.
- the P-control and gradient-descent plots redraw their whole history when the gain changes mid-run (they show what that gain would have done from the start).
- the layout sim's schematic stage leaves the lower part of its picture empty (all six stages share one frame).

## Stage 7: second units for Circuit Analysis, Electronics, Semiconductors, Analog, Power

**Rulings**

- Task 2: Ruling: findLesson's 'next' after ca-u1-l3 is now ca-u2-l1 (next unit, same subject); the content test asserted null only because unit 2 was empty — updated, and ca-u2-l3's next is null — cost if wrong: none; the end screen's Next button leads into unit 2.
- Task 2: Ruling: the parallel groups (ca-u2-l2, l3) are drawn as horizontal rungs between two rails, not side-by-side verticals — side labels ('2.00 kΩ') collided with the next branch at 320 px; rungs put each label above its own resistor — cost if wrong: a less common (but standard) way to draw parallel resistors.
- Task 3: Ruling: LEDs can name their own glow colour (part field glow, e.g. green '#4ade80'); default stays red for LEDs and yellow for bulbs — a green LED glowing red would contradict the colour lesson; DOM-only, checked by eye at 320 px (unit 1's LED unchanged) — cost if wrong: a wrong glow colour.
- Task 3: Ruling: the l2 colour numeric's red LED is 2.0 V and the parallel-LED lesson's red is 1.8 V — both inside LIEC's red range (1.5–2.4 V); the l3 sim needs red < green to show current hogging — cost if wrong: a student notices two 'red' values (each lesson states its own).
- Task 4: Ruling: the Zener is drawn cathode-up but its D element conducts out→gnd, so the part's dots ran backwards — added an optional per-part flowSign (default 1) to the schematic — if wrong, only that part's dot direction changes.
- Task 4: Ruling: the reverse-bias picture uses a 6.8 V breakdown with a 10 Ω slope and a depletion width ∝ √(0.7 − V), capped to the bar; the lesson says it is drawn to show the trend, not to scale — if wrong, the curve's breakdown slope is illustrative, not a real part's.
- Task 5: Ruling: the plan's diode-model sim-task used 12 V with R = 2 kΩ, which is Fiore's worked example (5.65 mA) — moved the supply to 9 V (targets 8.3, 4.15, 2.075 mA) so no book problem is reused — if wrong, only the numbers differ from the plan.
- Task 5: Ruling: the biased-clamper numeric could draw V_p = 10 V with a 5.7 V bias, Fiore's worked example — changed the pools to V_p ∈ {4, 6, 9} and V_bias ∈ {2.7, 4.7} — same cost as above.
- Task 5: Ruling: the clamper's level label moved to the top right (it collided with the axis label) and the sim-task bias tops out at 8 V, not 10 V, so the wave stays clear of it — targets (bias 2, 4.5, 7) are unchanged — if wrong, the slider is shorter than planned.
- Task 8: Ruling: the dual-clipper question's 12 V peak input matched Fiore §3.3's example — now 10 V (every clip level stays below the peak) — if wrong, only the input differs.

**Deferred minors**

- the Power unit 2 switch strip has no on/off labels; it reads as a square wave with the duty cycle in its caption.
- on the semi-u2-l2 I–V plot the "I (mA)" axis label touches the steep forward curve at the top right.
- in the depletion-region picture the amber region over the red and blue blocks blends to muddy tones (still readable).

## Stage 8: second units for Digital Logic, Architecture, Embedded, Python, C++

**Rulings**

- Task 1: Ruling: K-map sim goal Y ≡ B → Y ≡ B′; read-the-map pattern C′ → A′C′; fill task A′ → A + B′C — LIEC ch. 8 works Out = B, A′ and C′ as examples, and no lesson copies a book's worked problem — cost if wrong: none, same skill practised.
- Task 1: Ruling: cube order = literal count, then which variables a term uses (A first), then 0 before 1 — the plan's tests need AB, AC, BC and A′C before AC′, which plain string order can't give — cost if wrong: only the order terms are printed in.
- Task 1: Ruling: the read-the-map choice and the fill task show a bare map (no groups, no "Y =") — otherwise the map prints the answer — cost if wrong: none.
- Task 1: Ruling: logic circuits put inputs a full row apart and gates at columns 0.95/1.85/2.75 — at 18 units apart the input pads overlapped, and 4 full columns shrank too far at 320 px — cost if wrong: none (layout only).
- Task 2: Ruling: negation example is 3 → 0011 → 1100 → 1101 (plan: 0101 → 1011); the read-a-pattern pool is 1001, 1110, 1010, 0101 (plan: 1011, 0110 instead of 1010, 0101) — DIS §4.3 uses 1011 (−5) and 0110 (6) as its sign-extension examples — cost if wrong: none.
- Task 2: Ruling: the AND-or-OR numeric drops the AND pairs with no common bits (10&5, 6&9, 12&3) — the content tests forbid a 0 numeric answer — cost if wrong: fewer AND variants (6 remain).
- Task 2: Ruling: ALU figure and sim start at ADD 5 + 2 (not 6 + 3), and the explain says N copies the result's top bit — 6 + 3 = 1001 lights N, which would puzzle a first look — cost if wrong: none.
- Task 2: Ruling: the two's-complement sim-task has no readouts — readouts of the signed value would print the answer — cost if wrong: none.
- Task 3: Ruling: delay sim goal 2 ms (plan: 10 ms) and the RELOAD pool t ∈ {1, 2, 5} ms (plan: {1, 5, 10}) — Valvano §10.2 works 800,000 × 12.5 ns = 10 ms — cost if wrong: none.
- Task 3: Ruling: the longest-wait numeric uses 16, 40 and 50 MHz, not 80 — Valvano's Checkpoint 10.2 asks for the longest wait at 80 MHz — cost if wrong: none.
- Task 3: Ruling: the PWM frequency pool is H + L ∈ {8000, 40,000, 1600} (plan: 80,000 in place of 40,000) — Valvano's PWM program uses H + L = 80,000 (1 kHz) — cost if wrong: none.
- Task 3: Ruling: the SysTick explain says "like most Cortex-M chips", not "every" — SysTick is optional on some Cortex-M cores, so the book's "all" overstates — cost if wrong: none.
- Task 3: Ruling: the RELOAD numeric is exact and asks for the number without commas — the answer parser rejects commas, and the − 1 is the point of the question — cost if wrong: a student who types commas sees the "can't read that" banner first.
- Task 4: Ruling: Think Python ch. 10 and ch. 7 were read from the author's LaTeX source on GitHub (AllenDowney/ThinkPython2, book/book.tex), because greenteapress.com answered 429 Too Many Requests; the lesson links still point at greenteapress's HTML — cost if wrong: none, it is the same book text.
- Task 4: Ruling: the change-with-indexes question triples ([1, 2, 3] → [3, 6, 9]) instead of doubling, and the explain adds 1 — Think Python §10.3's own example doubles each element with range(len(...)) — cost if wrong: none.
- Task 4: Ruling: the infinite-loop question has no listing, only inline code — the content tests run every listing, and this one would never end — cost if wrong: none.
- Task 5: Ruling: the if/else sim is a blinking LED (tick % 4 == 0 → "LED on", else "LED off") instead of the even/odd check — Think C++ §4.3's own example is exactly the x%2 parity check — cost if wrong: none.
- Task 5: Ruling: the times-table row sim and its sim-task (rows ending 24, 42, 54) became a row of squares 1…n² (goal n = 6; targets 25, 49, 81) — Think C++ §6.5's printMultiples prints a times-table row — cost if wrong: none.
- Task 5: Ruling: added tests/branches.test.js — the plan pinned Review Focus 5 to "the program-view checks", but those check highlighted lines only for Python; the new test checks every highlighted C++ line is the cout that prints, at every setting (trace sims excluded: they are checked frame by frame) — cost if wrong: none.
- Task 5: Ruling: the modulus pool drops pairs with remainder 0 (40 % 5) — numeric answers can't be 0 — cost if wrong: none.
- Task 5: Ruling: the middle branch prints "unclear" (plan: "in between") — the longer line clipped the listing at 320 px — cost if wrong: none.
- Task 6: Ruling: smoke targets differ from the brief's list — switch-only sims (logic pads, K-map, nibble) are walked automatically in Gray-code order, so their lessons take no targets; setRange now skips a missing slider so a lesson with a trace step can still carry targets — cost if wrong: a K-map goal reached only late in the walk makes the smoke slower, not wrong.
- Task 6: Ruling: the smoke found that a missed exact numeric showed its answer rounded to 3 figures (RELOAD 159999 shown as 160000, then refused). Fixed in lesson-run (shownAnswer writes an exact whole number in full) with a RED→GREEN unit test, and the content test now types back every shown answer at the step's own tolerance — cost if wrong: none; earlier exact answers were all under 1000, so nothing else changes.
- Task 6: Ruling: index.html has no meta description; the claude:search meta was extended instead — cost if wrong: none.
- Task 7: Ruling: SysTick RELOAD pool 159,999 → 39,999 — at 16 MHz 159,999 gives 10 ms, the delay Valvano §10.2 works; 39,999 gives 2.5 ms / 0.5 ms — cost if wrong: none, a different number.
- Task 7: Ruling: kept the negation example 3 → 0011 → 1100 → 1101 although DIS §4.4.2 flips 3 to 1100 inside its 7 − 3 subtraction — ours is a negation, not that subtraction, and one bit flip is a fact, not a worked problem; changing it would also move the −3 sim goal and the explain — cost if wrong: one sentence to reword later.
- Task 7: Ruling: Python "the loop variable is a copy of each element" reworded to follow TP §10.3 (reading is fine; assigning to the loop variable only rebinds the name) — a copy is not what Python does — cost if wrong: none.
- Task 7: Ruling: SysTick "like most Cortex-M chips" kept although Valvano §9.2 says "all Cortex-M microcontrollers" — the careful word is still true, and SysTick is optional on some cores — cost if wrong: none.

**Deferred minors**

- the smoke walks the 8-switch K-map in Gray-code order, up to 255 clicks for a goal reached late (B′ takes about 34).
- the ledger's task-done result column shows the test log's last line (duration), not the pass count.

## Stage 9: second units for Robotics, RF, AI, PCB

**Rulings**

- Task 1: Ruling: the voltage task's slider is 4–16 V, step 0.5 (plan: 0–24) — 0–24 is 48 steps, over the 40 limit, and 16 V keeps the speed axis to 3-digit ticks at 320 px; all three targets (8.5, 10.5, 11 V) stay on the grid — cost if wrong: none.
- Task 2: Ruling: the beam slider runs n = 0–24 (plan: 0–38) — the lobe for n = 38 needed a 430 px tall view at 320 px wide; 24 still covers the tasks (n = 7, 11, 19) and the 10 dBi goal — cost if wrong: none.
- Task 2: Ruling: the dipole sim asks for the shortest length with the largest feed current — 1.5 m (3λ/2) also peaks at the feed, so "as large as it can be" alone had two answers — cost if wrong: none.
- Task 3: Ruling: crossEntropy returns ln(1/p), not −ln p — −ln 1 is −0, which the loss readout could show as "−0" — none if wrong; the two are equal for every p < 1.
- Task 3: Ruling: the threshold chart draws its own score ticks with no y axis — the default axes put 0/0.5/1 ticks on a y that means nothing (the rows only split faulty from good) — cosmetic only.
- Task 4: Ruling: l1 gains a sim-task (show a named assembly stage: THT on the wave, SMD just pasted, SMD placed but not reflowed) — the brief gave l1 no practice step, and every other lesson has one — none if wrong; it reuses the lesson's sim.
- Task 4: Ruling: l3's soldermask question asks how the mask helps reflow (paste stays on its pads), not "what soldermask does" — unit 1 already asks what it is for — none if wrong.
- Task 4: Ruling: the pitch numeric uses 2.54 mm as "100 mils" (the source's DIP pitch, with 1 in = 25.4 mm) and a 2.0 mm connector — keeps the question tied to the source — none.
- Task 5: Ruling: the smoke's "unit with no lessons yet" check moves from #practice-robo-u2 to #practice-robo-u3 — robo-u2 now has lessons, so the old check failed (smoke exit 1 at line 588) — none if wrong; robo-u3 is still empty.
- Task 6: Ruling: RF polarization — "travelling through the air hardly changes it" removed (no source says it; the ionosphere can rotate polarization) and replaced by RFINTRO §4.4's "exchange energy efficiently only if appropriately oriented" — none if wrong.
- Task 6: Ruling: beam sim-task factor 40 (16 dBi) → 36 (15.6 dBi), because 16 dBi is the answer to Steer Example 4.5.2; AI loss task p = 0.1 (2.30) → 0.2, because −log 0.10 ≈ 2.30 is d2l §3.1's worked example — single-number overlaps, changed under the no-book-problems rule — none if wrong.
- Task 6: Ruling: PCB designator distractor L1 → C1 — "L is for inductors" has no source in the PCB module, C1 does (§3.9) — none.

**Deferred minors**

- RF unit 2 solutions print the frequency in full ("3 × 10⁸ / 600000000"), which is correct but hard to read.
- in the PCB assembly sim, stepping through-hole to 3 and then switching to surface-mount meets the goal without stepping the SMD stages; the thermal-relief sim likewise melts at once if relief is switched on after 6 heats.

## Stage 10: second units for Calculus I–III and Physics

**Rulings**

- Ruling: Physics unit 2 cites Gea-Banacloche, University Physics I (LibreTexts, CC BY-NC 4.0), not Light and Matter — Light and Matter is not on phys.libretexts.org (URL guesses 404, search API 403) and Crowell's Conceptual Physics energy page there has almost no body text — if wrong, the unit cites a less familiar book; the physics is standard.
- Ruling: Active Calculus is read from the authors' PreTeXt source on GitHub (active-calculus-single-mbx 7a1df88; AC3PreTeXt) — activecalculus.org serves a JavaScript bot check that blocks automated reads, and the rules forbid bypassing it — if wrong, a source line may differ from the web edition; section numbers come from the same source.
- Ruling: Active Calculus Multivariable licence is recorded as stated both ways (frontmatter license tag CC BY-SA 4.0; text CC BY-NC-SA 4.0) — we cite and never copy, so either licence permits it — if wrong, nothing changes in the app.
- Ruling: the numerical-integration goal bar is error < 0.003, not the 0.002 first drafted — M_4 = 0.00193 sits within 4% of 0.002; 0.003 keeps ≥13% margin on both rules — if wrong, the goal is slightly easier.
- Task 1: Ruling: Active Calculus sources link to the book's root (activecalculus.org/single2e/), with the section in "where" — the section pages sit behind the bot check, so their addresses could not be confirmed; the root is attested in the book's own source — if wrong, a reader takes one more click.
- Task 1: Ruling: numDeriv is used for the measured slopes in the l1 and l3 sims (not only in tests), shown beside cos a — it makes "the slope traces cos" something the sim measures — if wrong, readouts differ from exact values by ~1e-10, below display precision.
- Task 2: Ruling: the parts picture uses u = t, v = e^(t/2) (slider 0.2–4, step 0.2; goal met from b = 3.2), and partsAreas(b) follows it, not v = eᵗ as planned — AC §5.4's exercises use x·eˣ, t·e^(−t), e^(−2x) and e^(3x), so e^(t/2) keeps clear of them — if wrong, the crossing margin at b = 3.2 is small (0.04) but exact.
- Task 2: Ruling: the first parts numeric is ∫₀ᵃ x·e^(x/2) dx, not ∫₀ᵃ x·e^(−x) dx — ∫t·e^(−t) dt is an AC §5.4 exercise — if wrong, nothing; the method is the same.
- Task 3: Ruling: vector readouts are shown as components (u₁ = cos θ, u₂ = sin θ; fx = 2x, fy = 4y) — the player formats readouts as numbers only — if wrong, two lines instead of one.
- Task 3: Ruling: the gradient-map arrow shows direction with its length capped at 1 (0.2·|∇f| below that), and |∇f| is a readout — true-length arrows run off the map at the edges — if wrong, arrow length under-states |∇f| far from the origin; the readout gives the value.
- Task 4: Ruling: the third lifting-power set is (30 kg, 5 m, 10 s) = 147 W, not (80, 10, 40) — the planned set gives 196 W, the same as the first — if wrong, nothing.
- Task 4: Ruling: g = 9.8 m/s² is stated as "as in unit 1"; the GB sections cited do not give a value for g — if wrong, answers shift by under 0.1% against g = 9.81.
- Task 6: Ruling: "with x in radians" stays in Calculus I lesson 1 though AC §2.2 doesn't say it — it is true and needed (degrees add π/180) — if wrong, nothing; it is marked Derived.
- Task 6: Ruling: ACM §10.7 added as a source for the gradient lesson; the muscle line removed from the work lesson — fact-check found them unsourced — if wrong, nothing.

**Deferred minors**

- Calculus II trapezoid/midpoint solutions list f values to 3 significant figures (f(0.25) = 1.06), so the listed values add to 4.62 while the answer is 4.625 (shown as 4.63).
- on a range input, max = 2π may not be exactly step-aligned, so a browser can stop the sine slider one notch short of 2π; the goal is at π, so nothing is blocked.
