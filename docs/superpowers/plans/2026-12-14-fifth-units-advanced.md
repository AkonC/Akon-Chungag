# Fifth Units, Stage 22 (Robotics, RF, AI, PCB, Physics) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make unit 5 playable in Robotics ("Path planning", ECE 3432), RF ("Link budgets", ECE 3722, 4512), AI ("Clustering", ECE 4527), PCB ("Manufacturing files", ECE 3614) and Physics ("Waves", PHYS 1062, ECE 3712). 15 lessons.

**Architecture:**
- **No engine changes.** Every sim is `kind: 'scene'` (grids, staircase charts, scatter plots, board views, wave plots).
- **Pure helpers:** each unit exports its models. One test file per unit pins them, written first (RED).
- **Wiring:** each unit is `learn/subjects/<id>/unit5.js`, imported by `learn/subjects/<id>.js` in place of the `<id>-u5` placeholder. The subject file's top comment lists unit 5.

**Tech Stack:** vanilla ES modules, SVG, node:test, Playwright smoke. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-all-subjects-design.md`, section "Round 5: fifth units, Calculus last" (stage 22), plus Quality checks and Sources.

## Global Constraints

- **Copy and numbers:** copy Ohmie's format and subject list only, never its name, logo, art or wording. Lesson text is in our own words. No book problems; our numbers differ from these examples:
  - MR §10.4: k = 32 (1,024 points), k = 100 and n = 3 (1 million), Euclidean √5 against Manhattan 3.
  - ModEL link budget: sensitivity −109 dBm and −75 dBm, Ptx(min) −31.93 dBm and 6.86 dBm (4.85 mW), noise floor −110 dBm, 12.1 dBi antennas, path loss 75.19 dB, 2.4 GHz to 3.75 km, tripling distance −9.54 dB, doubling −6.02 dB. Steer §4.6: 75.4 dB.
  - Austin §6.1.2: 177 points, v1 = (1, 1), (4, 1), (4, 4), objective 5/3, k from 2 to 9.
  - Ellingson §1.3: sound at 340 m/s. §9.5: 1.98 × 10⁸ m/s and 19.8 cm at 1 GHz.
  - Kuphaldt mod_pcb: the "MyFile" names.
- **No re-teaching:**
  - Robotics 1–4: sensors, motors, gearing, odometry, PID.
  - RF 1–4: frequency and wavelength, dB and dBm, antenna gain, EIRP, SWR, modulation.
  - AI 1–4: line fits, gradient descent, classifiers, softmax, networks, overfitting.
  - PCB 1–4: layers, trace resistance, footprints, mask, silk, vias, trace width, clearance, annular rings.
  - Physics 1–4: kinematics, energy, fields, magnetism.
  - Build on those.
- **Never OpenStax.** Sources, all read here (scratchpad `src-r22/`, `books6/`):
  - **MR:** Lynch & Park, *Modern Robotics* (`https://hades.mech.northwestern.edu/images/2/25/MR-v2.pdf`).
    - §10.2.4.1 A*: OPEN, past_cost, parent, est_total_cost = past_cost + an optimistic heuristic; the result is a minimum-cost path.
    - §10.2.4.2: Dijkstra = a zero heuristic; BFS when every edge costs the same ("the first solution found is a minimum-cost path"); suboptimal A* with the heuristic × η > 1.
    - §10.4: kⁿ grid points; 4- or 8-connected; diagonal cost √2; Manhattan for axis-aligned moves; resolution-complete.
  - **ModEL:** Kuphaldt, *RF Link Budgets* (`https://www.ibiblio.org/kuphaldt/socratic/model/mod_linkbudget.pdf`).
    - Prx = Ptx + Gtotal + Ltotal. Lp = −20 log(4πD/λ), only for clear free space. The inverse square law.
    - Prx(min) = Nf + Nrx + S. Pn = kTB. Sensitivity sums these. Ptx(min) = Prx(min) − (Gtotal + Ltotal).
    - Fade margin is typically 20–30 dB.
  - **Steer,** *Microwave and RF Design I* §4.6 "The RF Link" (engineering LibreTexts): L_PATH = 20 log(4πd/λ).
  - **Austin,** *Understanding Linear Algebra* §6.1.2 "k-means clustering" (math LibreTexts `…/06%3A_Orthogonality_and_Least_Squares/6.01%3A_The_dot_product`).
    - Distance |v − w|. The centroid is the average.
    - The algorithm: choose k points, assign each point to the closest, repeat (centroids, update) until no change.
    - The objective is the average squared distance to the cluster's centroid. Random starts give different clusterings, so keep the smallest objective.
    - The elbow plot. One cluster per point "defeats the point".
  - **mod_pcb:** Kuphaldt, *Printed Circuit Boards* (`https://www.ibiblio.org/kuphaldt/socratic/model/mod_pcb.pdf`) §3.4 "Production data files".
    - RS-274X Gerber: human-readable ASCII, one file per layer, zipped. Gerber X2 adds metadata.
    - The Protel extensions table (.gtl .gts .gtp .gto .g1 .g2 .gbl .gbs .gbp .gbo). No mask or silk files for inner layers.
    - The drill file gives x, y pairs and the drill size, for component holes and vias (.drl, .txt).
    - Assembly also needs BOM (which parts) and CPL (where to mount them) files, as .xlsx or .csv, with headings that differ by manufacturer.
    - §3.1: paste stencils with cut-outs matching the pads.
  - **Ellingson,** *Electromagnetics* Vol. 1 (engineering LibreTexts):
    - §1.3: p = cos(ωt − βx); β the wavenumber; λ = 2π/β; v_p = λf; +βx travels the other way.
    - §9.5: E, H and the direction of travel are mutually perpendicular, along E × H; c = 1/√(μ₀ε₀) ≅ 3.00 × 10⁸ m/s at any frequency; v_p = c/√εr in a material.
    - §9.7: S_ave = |E₀|²/(2η), η ≅ 377 Ω.
  - **Crowell,** *Conceptual Physics* §7.2 "Bounded Waves" (physics LibreTexts):
    - A standing wave is the superposition of a wave and its reflection, and it vibrates in place.
    - Half a wavelength on the string gives f₀; n humps give n·f₀.
- **Our models are said out loud:**
  - The search grid is 10 × 7 cells. A move costs its length (1 or √2) times the cost of the cell it enters. Ties go to the cell added first.
  - c = 3 × 10⁸ m/s. Path loss is a positive number of dB that we subtract. kT at 290 K is −174 dBm per hertz.
  - The 15-point data set. The six starting picks.
  - The 40 × 30 mm board and its parts.
  - The string: 1.5 m, 60 m/s.
- **Checks:**
  - Answers are computed by code. Numeric questions run 25 seeds with finite, non-zero answers.
  - Goals are reachable and not met at the start. Sliders have at most 40 steps.
  - Negative numbers use "−" (U+2212).
- **Phone width:** at 320 px nothing overflows and labels don't collide.
- Commits end with the two attribution lines. Push only to `ccr-97035f9d-cl4k53`.

## Review Focus

1. **Ties in the search:** equal estimates go to the cell added first, so the expanded counts are fixed and the η sweep is fixed (η ≤ 2 finds 13 moves, η = 2.5 finds 15). Pinned in `tests/pathplan.test.js`.
2. **√2 sums at a threshold:** costs compare with a 1e-9 slack. Mud 2 goes through at a cost of 11, and mud 3 goes around at 6√2 + 3. Pinned in `tests/pathplan.test.js`.
3. **A centre that wins no points:** it stays where it is, with no NaN. Pinned in `tests/clustering.test.js`.
4. **Path loss on the boundary:** 13 km at 1800 MHz is ≤ 120 dB and 14 km is over. The 600 kHz bandwidth is the widest with sensitivity ≤ −100 dBm. Pinned in `tests/linkbudget.test.js`.
5. **Float products in goals:** a crest at λ·f·t, and 2Lf/v harmonics, are compared with `near`. Pinned in `tests/waves.test.js`.

---

### Task 1: Robotics unit 5, "Path planning" (`learn/subjects/robo/unit5.js`)

**Interfaces:**
- `parseMap(rows)` returns `{ W, H, at(x, y), S, G }`. Row 0 is the top; `#` is a wall and `~` is mud.
- `search(map, { diag = false, mud = 1, eta = 0, start, goal })` returns `{ cost, path, expanded, order }` or `null`.
  - The priority is g + η·h, with h = Manhattan (4-connected) or octile (8-connected). A diagonal may not cut a wall's corner.
- `waves(map)` maps each cell to its BFS move count.

**Lessons:**
- **robo-u5-l1 "Grids & breadth-first search":**
  - Explain: a grid map of free and blocked cells; 4-connected neighbours; MR §10.4.
  - Sim: a wavefront on map A (a wall at x = 4, y 1–4; S (0, 3), G (8, 3)). Wave step k 0–16. Goal: the wave first reaches G (k = 12).
  - Explain: BFS reaches cells in order of move count, so its first arrival is a shortest path; MR §10.2.4.2.
  - Sim: a full wall with a one-cell door at y 0–6 (start 6). Goal: the shortest path (door at y = 3, 8 moves).
  - Numeric: open-grid moves |Δx| + |Δy|.
  - Numeric: kⁿ cells, with k ∈ {20, 50, 64} and n ∈ {2, 3}.
  - Choice: why the first arrival is shortest.
  - Sim-task: step the wave to the step that first reaches cell (x, y).
- **robo-u5-l2 "Costs & Dijkstra":**
  - Explain: diagonal moves cost √2; mud cells cost more; Dijkstra expands the open cell with the least past cost; MR §10.2.4.2, §10.4.
  - Sim: 8-connected map B (a mud band 2 wide at x 4–5, y 1–5; S (0, 3), G (9, 3)). Mud cost 1–9. Readouts: path cost and mud cells crossed. Goal: the cheapest mud that sends the robot around (3).
  - Numeric: open-grid 8-connected cost √2·min + |Δx − Δy|.
  - Numeric: a path's cost from s straight moves and d diagonal moves.
  - Choice: BFS against Dijkstra (fewest moves against least cost).
  - Sim-task: band width w ∈ {1, 2, 3} with thresholds 4, 3 and 2.
- **robo-u5-l3 "A* & a heuristic":**
  - Explain: est_total = past_cost + heuristic; an optimistic heuristic keeps the result best; MR §10.2.4.1.
  - Sim: map C (wall x = 4, y 1–4, plus a lip x 1–3 at y = 4; S (0, 3), G (9, 3)). η 0–3 (0.5), start 0. Readouts: cells expanded and path moves. Goal: the largest η that still finds the 13-move path (η = 2).
  - Numeric: h = Manhattan to G.
  - Numeric: est_total = g + h.
  - Explain: η > 1 explores less but loses the guarantee; MR suboptimal A*.
  - Choice: why h must not overestimate.
  - Sim-task: the fewest cells at the best path, at η = 1.5 or 2.

**Steps:**
- [ ] **Step 1: Write the failing tests** in `learn/tests/pathplan.test.js`:
  - 'BFS on map A': cost 12; waves(G) = 12.
  - 'door': y = 3 gives 8 and y = 6 gives 14.
  - 'mud threshold': mud 2 gives 11 through the mud, mud 3 gives 6√2 + 3 around.
  - 'band widths': thresholds 4, 3 and 2.
  - 'A* sweep on map C': expanded [62, 56, 33, 24, 24, 22, 22] and cost 13 for η ≤ 2, 15 above.
  - 'no corner cutting'.
  - 'unreachable goal → null'.
- [ ] **Step 2: Run** `npm --prefix learn test`. Expected: the new tests FAIL (module missing).
- [ ] **Step 3: Build** the unit and wire `robo.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`, and check the grids at 320 px. Expected: all pass, nothing overflows.
- [ ] **Step 5: Commit** `feat: Robotics unit 5 (Path planning)`.

### Task 2: RF unit 5, "Link budgets" (`learn/subjects/rf/unit5.js`)

**Interfaces:**
- `fspl(dKm, fMHz)` = 20 log₁₀(4π·d·f/c), in dB, positive.
- `rxPower({ ptx, gt, gr, lt, lr, path })` = ptx + gt + gr − lt − lr − path.
- `noiseFloor(bHz)` = −174 + 10 log₁₀ B.
- `sensitivity(bHz, nf, snr)` = noiseFloor + nf + snr.
- `margin(prx, sens)` = prx − sens.

**Lessons:**
- **rf-u5-l1 "Free-space path loss":**
  - Explain: spreading, the inverse square law, L = 20 log(4πd/λ) for clear space only; ModEL §3.2, Steer §4.6.
  - Sim: L against d (1–30 km), with f 100–2500 MHz (100) and start (900 MHz, 5 km). Goal: at 1800 MHz, the longest d with L ≤ 120 dB (13 km).
  - Numeric: L for d ∈ {2, 5, 12} km and f ∈ {433, 868, 2450} MHz.
  - Numeric: the extra loss for d × k, k ∈ {4, 5, 8, 10}.
  - Choice: why ×2 distance costs 6 dB.
  - Sim-task: (f, Lmax) ∈ {(900, 110), (433, 105), (1200, 115), (600, 100)} gives 8, 9, 11 and 3 km.
- **rf-u5-l2 "Received power & sensitivity":**
  - Explain: add every gain and loss in dB; ModEL Prx = Ptx + Gtotal + Ltotal.
  - Sim: a staircase chart Tx → cable → antenna → path → antenna → cable, at 10 km and 900 MHz, with 2 dB cables and sensitivity −98 dBm.
    - Controls: Ptx 0–30 dBm (start 10) and each antenna's gain 0–18 dBi (3, start 0).
    - Goal: reach the sensitivity with Ptx ≤ 10 dBm (gain 6 dBi or more).
  - Numeric: Prx from a table.
  - Numeric: Ptx(min) = sens − (gains − losses).
  - Choice: what sensitivity means.
- **rf-u5-l3 "Noise & link margin":**
  - Explain: Pn = kTB; −174 dBm/Hz at 290 K; noise floor; noise figure; SNR; sensitivity = Nf + NF + S; ModEL.
  - Sim: B 100–2000 kHz (100, start 1000), NF 0–12 dB (start 3), S = 10 dB. Goal: with NF = 6, the widest B with sensitivity ≤ −100 dBm (600 kHz).
  - Numeric: the noise floor for B ∈ {25 kHz, 200 kHz, 5 MHz}.
  - Explain: margin = Prx − sensitivity; fade margin 20–30 dB.
  - Sim: margin at Ptx 20 dBm, 900 MHz, 2 dB cables and sensitivity −100 dBm. Gain 0–24 (3, start 0), d 1–30 km (start 10). Goal: 25 km with ≥ 20 dB margin at the least gain (12 dBi).
  - Numeric: the margin.
  - Choice: what fade margin covers.

**Steps:**
- [ ] **Step 1: Write the failing tests** in `learn/tests/linkbudget.test.js`:
  - 'fspl': fspl(1, 1000) ≈ 92.44.
  - 'the 120 dB boundary': 13 km ≤ 120 < 14 km at 1800 MHz.
  - 'distance ×10 adds 20 dB'.
  - 'noise floor': 1 Hz gives −174; 1 MHz gives −114.
  - 'the 600 kHz boundary'.
  - 'rxPower sums'.
  - 'margin at 25 km': gain 12 gives ≥ 20 and gain 9 gives < 20.
- [ ] **Step 2: Run** the tests. Expected: FAIL (module missing).
- [ ] **Step 3: Build** the unit and wire `rf.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`, and check at 320 px. Expected: all pass.
- [ ] **Step 5: Commit** `feat: RF unit 5 (Link budgets)`.

### Task 3: AI unit 5, "Clustering" (`learn/subjects/ai/unit5.js`)

**Interfaces:**
- `dist(a, b)`.
- `nearest(p, centres)`: ties go to the lower index.
- `assign(points, centres)`.
- `centroids(points, labels, old)`: an empty cluster keeps its old centre.
- `kmeansSteps(points, init)` returns `[{ centres, labels, changed }]` until nothing changes.
- `objective(points, centres, labels)`.
- `bestObjective(points, k)`: the best of 30 seeded starts.

**Lessons:**
- **ai-u5-l1 "Distance & the nearest centre":**
  - Explain: points are vectors; distance; each point goes to its nearest centre; Austin.
  - Sim: c1 and c2 are fixed; c3 is set by x and y sliders 0–10 (0.5). Goal: c3 wins exactly the five upper points.
  - Numeric: a distance.
  - Choice: which centre a point joins (computed).
  - Numeric: a squared distance.
  - Sim-task: c3 wins exactly n points, n ∈ {2, 3, 4}.
- **ai-u5-l2 "The k-means steps":**
  - Explain: the algorithm; Austin.
  - Sim: step 0–S from three starting centres in one corner. Readouts: objective and points changed. Goal: the first step with no change.
  - Numeric: a centroid coordinate.
  - Numeric: the objective of a small clustering.
  - Explain: starts matter, so run several times and keep the smallest objective; Austin.
  - Sim: starting pick 1–6, from a bad one. Goal: the lowest objective.
  - Choice: what stops the loop.
- **ai-u5-l3 "Choosing k":**
  - Explain: the objective falls as k grows; one cluster per point gives 0 and is useless; Austin.
  - Sim: k 1–8 with the elbow plot and the clustering. Goal: the elbow (k = 3; the drop before is over 5× the drop after).
  - Numeric: a centroid of 1-D readings.
  - Numeric: the drop between two k.
  - Choice: why not the largest k.
  - Sim-task: the least k with objective < X.

**Steps:**
- [ ] **Step 1: Write the failing tests** in `learn/tests/clustering.test.js`:
  - 'nearest ties go to the first'.
  - 'centroid'.
  - 'an empty cluster keeps its centre'.
  - 'k-means converges': the last step changes 0.
  - 'objective'.
  - 'the elbow is at 3'.
  - 'start 1 is a worse local minimum than the best'.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Build** the unit and wire `ai.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`. Expected: all pass.
- [ ] **Step 5: Commit** `feat: AI unit 5 (Clustering)`.

### Task 4: PCB unit 5, "Manufacturing files" (`learn/subjects/pcb/unit5.js`)

**Interfaces:**
- `gerberCount(n)` = 8 + (n − 2).
- `protelExt(side, kind)`: side 't' or 'b'; kind 'l', 's', 'p' or 'o'.
- `holeAt(x, y)`: the drill listing's hole under (x, y), or null.
- `placed(c)`: the part's pads against the footprint.

**Lessons:**
- **pcb-u5-l1 "Gerber layers":**
  - Explain: RS-274X, one text file per layer, zipped; mod_pcb §3.4.
  - Sim: toggles for top copper, top mask, top paste, top silk and bottom copper (all on). Goal: show only the layer the paste stencil follows.
  - Numeric: `gerberCount` for n ∈ {4, 6, 8}.
  - Explain: Protel extensions.
  - Text: bottom silkscreen `.gb___` (o).
  - Choice: no mask or silk for inner layers.
- **pcb-u5-l2 "Drill files":**
  - Explain: x, y and size for every hole and via; .drl.
  - Sim: drill-bit cross-hairs x 0–40 and y 0–30 (2 mm) over a board, with our listing in the text. Goal: the hole that needs the largest drill.
  - Numeric: the hole count.
  - Choice: which file gives hole sizes.
  - Sim-task: move to tool T, hit n.
- **pcb-u5-l3 "Assembly files (BOM & placement)":**
  - Explain: the BOM says which parts, the CPL says where; .csv or .xlsx; headings differ by manufacturer.
  - Sim: place U1 with x, y and rotation 0–270 from its CPL row. Goal: on the footprint, pin 1 matched.
  - Numeric: the BOM quantity for N boards.
  - Numeric: BOM lines.
  - Choice: which files a bare-board order needs.
  - Sim-task: place another row.

**Steps:**
- [ ] **Step 1: Write the failing tests** in `learn/tests/pcbfiles.test.js`:
  - 'gerberCount': gerberCount(2) = 8 and gerberCount(4) = 10.
  - 'protelExt': 't', 'l' gives .gtl and 'b', 'o' gives .gbo.
  - 'holeAt': on a hole, between holes.
  - 'placement needs rotation and position'.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Build** and wire `pcb.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`. Expected: all pass.
- [ ] **Step 5: Commit** `feat: PCB unit 5 (Manufacturing files)`.

### Task 5: Physics unit 5, "Waves" (`learn/subjects/phys/unit5.js`)

**Interfaces:**
- `wave(x, t, { A, lam, f, dir })` = A cos(2πf·t ∓ 2πx/λ).
- `standing(x, t, …)`: the sum of both directions.
- `harmonicF(n, L, v)` = n·v/(2L).
- `vIn(er)` = c/√εr.
- `sAve(E0)` = E0²/(2·η0), with η0 = 376.73 (≅ 377).

**Lessons:**
- **phys-u5-l1 "A travelling wave":**
  - Explain: p = cos(ωt − βx), λ = 2π/β, T = 1/f, v_p = λf; Ellingson §1.3.
  - Sim: λ = 1.2 m; f 1–8 Hz and t 0–1 s (0.05). Goal: the marked crest at the post x = 3 m.
  - Numeric: v = λf.
  - Numeric: β = 2π/λ.
  - Choice: + βx travels toward −x.
  - Sim-task: the crest reaches x_v.
- **phys-u5-l2 "Superposition & standing waves":**
  - Explain: superposition; a wave plus its reflection gives a standing wave; Crowell §7.2.
  - Sim: a toggle for the reflection and t 0–1 s (0.05) at f = 1 Hz. Goal: the sum flat everywhere (t = 0.25 or 0.75 with the reflection on).
  - Explain: n humps, L = nλ/2, f_n = n·v/(2L).
  - Sim: the string, 1.5 m at 60 m/s, f 10–200 Hz (5). Goal: three humps (60 Hz).
  - Numeric: f_n.
  - Numeric: node spacing λ/2.
  - Choice: why the pattern stands still.
- **phys-u5-l3 "Electromagnetic waves":**
  - Explain: E ⟂ H ⟂ the direction of travel; c at any frequency; v = c/√εr; Ellingson §9.5.
  - Sim: f 100–3000 MHz (100, start 600) and εr 1–9 (start 1). Readouts: v and λ. Goal: λ = 10 cm at 1500 MHz (εr = 4).
  - Numeric: λ in free space.
  - Numeric: λ in a material.
  - Explain: S_ave = E₀²/(2η); Ellingson §9.7.
  - Numeric: S for E₀ ∈ {2, 5, 12, 30} V/m.
  - Choice: the perpendicular directions.

**Steps:**
- [ ] **Step 1: Write the failing tests** in `learn/tests/waves.test.js`:
  - 'v = λf'.
  - 'a crest moves at v'.
  - 'standing sum is zero at T/4 everywhere'.
  - 'harmonics': 20, 40 and 60 Hz.
  - 'vIn(4) = c/2'.
  - 'sAve(10) ≈ 0.1327'.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Build** and wire `phys.js`.
- [ ] **Step 4: Run** `npm --prefix learn test`. Expected: all pass.
- [ ] **Step 5: Commit** `feat: Physics unit 5 (Waves)`.

### Task 6: Smoke, docs, fact-check, review

- [ ] **Step 1:** In `learn/tests/e2e/smoke.mjs`, `FIVE_UNITS` adds robo, rf, ai, pcb and phys. Add play targets for the free sims, checked first with a node script. Add 320 px checks for robo-u5-l1, rf-u5-l2 and phys-u5-l2.
- [ ] **Step 2:** Update the README and the `claude:search` meta.
- [ ] **Step 3:** Write `docs/superpowers/factchecks/2026-12-14-stage22.md`, with a quote for every lesson claim; fix whatever fails.
- [ ] **Step 4:** Run the smoke on a copy (`scratchpad/tree22/learn`). Expected: "smoke: all checks passed".
- [ ] **Step 5:** Commit `test: stage 22 smoke, docs and fact-check`, push, self-review, and republish the preview.
