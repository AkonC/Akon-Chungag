// PCB Design, Unit 3: routing: how wide a trace must be for its current, crossing nets and
// carrying current through vias on a two-layer board, and keeping current loops small with
// ground planes.
import { formatValue as num, formatSci as sci, article } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const PCB = 'Kuphaldt, Printed Circuit Boards';
const PCB_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_pcb.pdf';
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_12.html';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;
const NB = ' '; // a no-break space, so "25 µm" never wraps at phone width

// The IPC-2221 trace-current formula as the PCB book gives it: I = k·ΔT^0.44·(1.38·w·z)^0.725,
// w the width in mil, z the copper weight in oz/ft² (1 oz ≈ 1.38 mil thick), ΔT the allowed
// temperature rise in °C, k = 0.048 for an outer layer and 0.024 for an inner one.
export const ampacity = (w, dT, oz, k = 0.048) => k * dT ** 0.44 * (1.38 * w * oz) ** 0.725;
export const widthFor = (I, dT, oz, k = 0.048) => (I / (k * dT ** 0.44)) ** (1 / 0.725) / (1.38 * oz);

// A via's barrel is a copper tube as long as the board is thick, with a plated wall t thick:
// R = ρh/(π·d·t), shared by n vias in parallel.
const RHO = 1.68e-8; // Ω·m, copper (as in unit 1)
export const viaResistance = (dMm, n, tUm = 25, hMm = 1.6) => (RHO * hMm * 1e-3) / (Math.PI * dMm * 1e-3 * tUm * 1e-6) / n;
export const loopArea = (len, sep) => len * sep;

// ---- Lesson 1: trace width and current ----
const MIL = 0.0254; // mm
// target: the current the step asks for, drawn as a dashed line beside the bar
function ampScene(c, target) {
  const I = ampacity(c.w, c.dT, c.oz), top = 10;
  const h = (c.w / 100) * 1.6; // the trace drawn from above, 100 mil = 1.6 units tall
  return {
    x: [0, 4], y: [-0.3, 2.3], aspect: 1.6, axes: null, grid: false,
    shapes: [
      { type: 'rect', from: [0.1, 1 - h / 2], to: [2.5, 1 + h / 2], tone: 'amber' },
      { type: 'text', at: [0.1, 1 + Math.max(h, 0.2) / 2], text: `${c.w} mil = ${num(c.w * MIL, 'mm')} wide, ${num(c.oz)} oz`, dy: -6 },
      { type: 'rect', from: [3.1, 0], to: [3.6, Math.min(I, top) * 0.2], tone: 'accent' },
      { type: 'line', from: [3, 0], to: [3.7, 0], tone: 'ink', width: 1.5 },
      { type: 'line', from: [3, target * 0.2], to: [3.7, target * 0.2], tone: 'muted', width: 1, dash: true },
      { type: 'text', at: [3, target * 0.2], text: `${target}${NB}A`, anchor: 'end', dx: -4, dy: 4, tone: 'muted' },
      { type: 'text', at: [3.35, Math.min(I, top) * 0.2], text: num(I, 'A'), anchor: 'middle', dy: -6, tone: 'accent' },
      { type: 'text', at: [0.1, -0.2], text: `outer layer, ${c.dT} °C rise allowed`, tone: 'muted' },
    ],
  };
}

// The free sim's target: 2.5 A at 1 oz and 10 °C, a current that is not a row of ModEL's table
const SIM_AMPS = 2.5;
const ampSim = (start = { w: 10, oz: 1, dT: 10 }) => ({
  kind: 'scene',
  controls: [
    { id: 'w', label: 'trace width', min: 5, max: 100, step: 5, value: start.w, unit: 'mil' },
    { id: 'oz', label: 'copper weight', min: 0.5, max: 2, step: 0.5, value: start.oz, unit: 'oz' },
    { id: 'dT', label: 'temperature rise', min: 10, max: 40, step: 10, value: start.dT, unit: '°C' },
  ],
  compute: (c) => ({ I: ampacity(c.w, c.dT, c.oz), mm: c.w * MIL }),
  draw: (c, v) => ampScene(c, v?.I ?? SIM_AMPS),
  readouts: [{ label: 'maximum current', unit: 'A', get: (s) => s.I }, { label: 'width', unit: 'mm', get: (s) => s.mm }],
});

// The narrowest width on the slider (5-mil steps) that carries at least I.
const leastWidth = (I, dT, oz) => Math.ceil(widthFor(I, dT, oz) / 5 - 1e-9) * 5;
const AMPS = [[20, 1, 10], [30, 2, 10], [12, 1, 20], [80, 0.5, 30]].map(([w, oz, dT]) => ({ w, oz, dT }));
const WIDTHS = [[2, 1, 10], [5, 2, 10], [1.5, 1, 20], [4, 1, 30]].map(([I, oz, dT]) => ({ I, oz, dT }));
const AMP_TASKS = [[2, 1, 10], [3.5, 2, 10], [1.5, 1, 20]].map(([I, oz, dT]) => ({ I, oz, dT }));
const ampGoal = (s, c, t) => near(c.oz, t.oz) && near(c.dT, t.dT) && s.I >= t.I - 1e-9 && ampacity(c.w - 5, c.dT, c.oz) < t.I;

const widthLesson = {
  id: 'pcb-u3-l1',
  title: 'Trace width and current',
  sources: [
    { title: PCB, where: '§4.1 Trace ampacity ratings (the IPC-2221 table and formula; outer and inner layers; 1 oz ≈ 1.38 mil)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `A trace's resistance (unit 1) turns current into heat, and too much heat lifts or burns the copper. A trace's <b>ampacity</b> is the most current it can carry for a chosen temperature rise. The IPC-2221 design standard gives it for a trace on an outer layer as <b>I = 0.048·ΔT<sup>0.44</sup>·A<sup>0.725</sup></b>, where ΔT is the allowed rise in °C and A = 1.38·w·z is the cross-section in square mils: w is the width in mils (thousandths of an inch, 0.0254${NB}mm) and z the copper weight in oz (1${NB}oz copper is about 1.38${NB}mil thick). Doubling the width doesn't double the current: the power 0.725 means you need more than twice the copper for twice the amps.`,
    },
    {
      type: 'sim',
      text: 'A motor driver\'s supply trace must carry <b>2.5 A</b> on 1 oz copper with no more than a 10 °C rise. Find the <b>narrowest</b> width that does it.',
      sim: ampSim(),
      goal: { check: (s, c) => ampGoal(s, c, { I: SIM_AMPS, oz: 1, dT: 10 }), done: '45 mil (1.1 mm) carries about 2.64 A; 40 mil only 2.42 A. Thicker copper or a bigger allowed rise would let the trace be narrower, but on a standard 1 oz board, 2.5 A needs a wide trace.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, AMPS),
      text: (v) => `An outer-layer trace is <b>${v.w}${NB}mil</b> wide on <b>${num(v.oz)}${NB}oz</b> copper. How much current can it carry for a <b>${v.dT}${NB}°C</b> rise?`,
      answer: (v) => ampacity(v.w, v.dT, v.oz),
      unit: 'A',
      tol: { relTol: 0.02 },
      hint: 'A = 1.38·w·z in square mils, then I = 0.048·ΔT<sup>0.44</sup>·A<sup>0.725</sup>.',
      solution: (v) => [`A = 1.38 × ${v.w} × ${num(v.oz)} = ${num(1.38 * v.w * v.oz)} mil²`, `I = 0.048 × ${v.dT}<sup>0.44</sup> × ${num(1.38 * v.w * v.oz)}<sup>0.725</sup> = 0.048 × ${num(v.dT ** 0.44)} × ${num((1.38 * v.w * v.oz) ** 0.725)} = <b>${num(ampacity(v.w, v.dT, v.oz), 'A')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, WIDTHS),
      text: (v) => `How wide must an outer-layer trace on <b>${num(v.oz)}${NB}oz</b> copper be to carry <b>${num(v.I)}${NB}A</b> with a <b>${v.dT}${NB}°C</b> rise?`,
      answer: (v) => widthFor(v.I, v.dT, v.oz),
      unit: 'mil',
      tol: { relTol: 0.02 },
      hint: 'Solve the formula for A: A = (I / (0.048·ΔT<sup>0.44</sup>))<sup>1/0.725</sup>, then w = A / (1.38·z).',
      solution: (v) => { const A = (v.I / (0.048 * v.dT ** 0.44)) ** (1 / 0.725); return [`A = (${num(v.I)} / (0.048 × ${num(v.dT ** 0.44)}))<sup>1/0.725</sup> = ${num(A)} mil²`, `w = ${num(A)} / (1.38 × ${num(v.oz)}) = <b>${num(widthFor(v.I, v.dT, v.oz))} mil</b>`]; },
    },
    {
      type: 'choice',
      text: 'The same trace is moved from the top layer to an inner layer of a four-layer board. What happens to its current rating?',
      options: ['It drops: inner traces can\'t shed heat to the air, and inner copper is often thinner', 'It rises: the board around it soaks up the heat', 'It stays the same: only width and copper weight matter', 'It rises, because inner layers are plated thicker'],
      answer: 0,
      hint: 'Where does an outer trace\'s heat go?',
      why: 'An outer trace cools into the air and is usually solder-plated, which thickens it. An inner trace is buried in fibreglass, and inner copper is often only 0.5 oz. IPC-2221 halves the constant for inner traces (0.024 instead of 0.048).',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, AMP_TASKS),
      text: (v) => `Set <b>${num(v.oz)}${NB}oz</b> copper and a <b>${v.dT}${NB}°C</b> rise, then find the narrowest trace that carries <b>${num(v.I)}${NB}A</b>, and press Check.`,
      sim: ampSim({ w: 100, oz: 0.5, dT: 40 }),
      goal: { check: (s, c, v) => ampGoal(s, c, v) },
      hint: 'Set copper and temperature first, then slide the width down until the current falls below the target, and go back one step.',
      solution: (v) => [`The exact width is ${num(widthFor(v.I, v.dT, v.oz))} mil, so on the slider <b>${leastWidth(v.I, v.dT, v.oz)} mil</b> (${num(ampacity(leastWidth(v.I, v.dT, v.oz), v.dT, v.oz), 'A')}).`],
    },
  ],
};

// ---- Lesson 2: crossing nets and vias ----
// (a) Net A runs left–right on the top layer. Net B must get from the bottom of the board to the
// top. On the top layer it would touch A; on the bottom layer it drops through a via, passes
// under A at right angles, and comes back up through a second via.
function crossScene(c) {
  const bottom = c.bottom, bTone = bottom ? 'accent' : 'amber';
  const shapes = [
    { type: 'rect', from: [0.2, 0.2], to: [9.8, 5.8], tone: 'muted' },
    { type: 'line', from: [1, 3], to: [9, 3], tone: 'amber', width: 5 },
    { type: 'rect', from: [0.6, 2.6], to: [1.4, 3.4], tone: 'amber' },
    { type: 'rect', from: [8.6, 2.6], to: [9.4, 3.4], tone: 'amber' },
    { type: 'rect', from: [4.6, 0.6], to: [5.4, 1.4], tone: 'amber' },
    { type: 'rect', from: [4.6, 4.6], to: [5.4, 5.4], tone: 'amber' },
    { type: 'text', at: [1, 3.4], text: 'net A', dy: -8, tone: 'amber' },
    { type: 'text', at: [5.4, 1], text: 'net B', dx: 8, dy: 4 },
  ];
  if (bottom) {
    shapes.push(
      { type: 'line', from: [5, 1.4], to: [5, 1.9], tone: 'amber', width: 5 },
      { type: 'line', from: [5, 4.1], to: [5, 4.6], tone: 'amber', width: 5 },
      { type: 'line', from: [5, 1.9], to: [5, 4.1], tone: bTone, width: 5, dash: true },
      { type: 'circle', at: [5, 1.9], r: 6, tone: 'right' },
      { type: 'circle', at: [5, 4.1], r: 6, tone: 'right' },
      { type: 'text', at: [5.3, 1.9], text: 'via', dx: 6, dy: 4, tone: 'right' },
      { type: 'text', at: [0.2, -0.5], text: 'amber: top layer · blue dashed: bottom', tone: 'muted' },
    );
  } else {
    shapes.push(
      { type: 'line', from: [5, 1.4], to: [5, 4.6], tone: bTone, width: 5 },
      { type: 'circle', at: [5, 3], r: 8, tone: 'wrong' },
      { type: 'text', at: [5.4, 3], text: 'short!', dx: 10, dy: -8, tone: 'wrong' },
    );
  }
  // the legend sits under the board, so y starts below 0
  return { x: [0, 10], y: [-1, 6], aspect: 360 / (16 + (344 * 7) / 10), axes: null, grid: false, shapes };
}

const crossSim = {
  kind: 'scene',
  controls: [{ type: 'toggle', id: 'bottom', label: 'Route B on the bottom layer', value: false }],
  compute: (c) => ({ shorts: c.bottom ? 0 : 1 }),
  draw: (c) => crossScene(c),
  readouts: [{ label: 'shorts', get: (s) => s.shorts }],
};

// (b) Vias carrying 3 A from one layer to the other.
const VIA_AMPS = 3;
function viaScene(c) {
  const shapes = [
    { type: 'rect', from: [0, 0], to: [10, 1.6], tone: 'muted' },
    { type: 'line', from: [0, 1.6], to: [10, 1.6], tone: 'amber', width: 4 },
    { type: 'line', from: [0, 0], to: [10, 0], tone: 'accent', width: 4 },
    { type: 'text', at: [0.1, 1.6], text: 'top copper', dy: -8, tone: 'amber' },
    { type: 'text', at: [0.1, 0], text: 'bottom copper', dy: 16, tone: 'accent' },
    { type: 'text', at: [9.9, 0.8], text: '1.6 mm', anchor: 'end', dy: 4, tone: 'muted' },
  ];
  const gap = 8 / (c.n + 1);
  for (let k = 1; k <= c.n; k++) {
    const x = 0.8 + gap * k, half = c.d / 2;
    shapes.push(
      { type: 'line', from: [x - half, 0], to: [x - half, 1.6], tone: 'ink', width: 2.5 },
      { type: 'line', from: [x + half, 0], to: [x + half, 1.6], tone: 'ink', width: 2.5 },
    );
  }
  shapes.push({ type: 'arrow', from: [9, 2.6], to: [9, 1.8], tone: 'right' }, { type: 'text', at: [9, 2.6], text: `${VIA_AMPS} A`, anchor: 'middle', dy: -4, tone: 'right' });
  return { x: [-0.2, 10.2], y: [-0.9, 3.1], aspect: 360 / (16 + (344 * 4) / 10.4), axes: null, grid: false, shapes };
}

const viaSim = (start = { d: 0.3, n: 1 }) => ({
  kind: 'scene',
  controls: [
    { id: 'd', label: 'hole diameter', min: 0.3, max: 1, step: 0.1, value: start.d, unit: 'mm' },
    { id: 'n', label: 'vias in parallel', min: 1, max: 8, step: 1, value: start.n },
  ],
  compute: (c) => { const R = viaResistance(c.d, c.n); return { R, drop: VIA_AMPS * R }; },
  draw: (c) => viaScene(c),
  readouts: [{ label: 'resistance', unit: 'Ω', get: (s) => s.R }, { label: 'voltage drop', unit: 'V', get: (s) => s.drop }],
});

// The fewest vias (with the best diameter on the slider) that keep the 3 A drop below a limit.
const fewestVias = (limit) => {
  for (let n = 1; n <= 8; n++) if (VIA_AMPS * viaResistance(1, n) < limit) return n;
  return null;
};
const BARRELS = [[0.4, 25], [0.5, 20], [0.8, 30], [0.6, 25]].map(([d, t]) => ({ d, t }));
const SHARES = [[1.5, 2, 4], [0.8, 5, 2], [2.4, 3, 6], [1.2, 1.5, 3]].map(([mR, I, n]) => ({ mR, I, n }));
const DROP_TASKS = [2e-3, 0.5e-3, 0.3e-3].map((limit) => ({ limit }));

const viaLesson = {
  id: 'pcb-u3-l2',
  title: 'Vias and two layers',
  sources: [
    { title: PCB, where: '§3.5 Basic layout elements (vias between layers)', url: PCB_URL },
    { title: PCB, where: '§3.7 Preserving signal integrity (traces that must cross do so at right angles, on different layers)', url: PCB_URL },
    { title: LIEC, where: 'ch. 12, “Specific resistance” (R = ρL/A, ρ for copper)', url: LIEC_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `On a one-layer board two nets that need to cross simply can't. A <b>two-layer</b> board has copper on both faces, so one net drops through a via (unit 1) to the other side, passes under, and comes back up. When traces cross like this they should cross at <b>right angles</b>: the less they overlap and run side by side, the less one couples into the other. But a via is not free. Its barrel is a copper tube as long as the board is thick (1.6${NB}mm here) with a thin plated wall, so its cross-section is about <b>π·d·t</b> (hole diameter d, plating thickness t) and its resistance is unit 1's R = ρL/A again: <b>R = ρh/(π·d·t)</b>. We'll take the plating as 25${NB}µm thick.`,
    },
    {
      type: 'sim',
      text: 'Net A already runs across the board on the top layer. Net B has to get from its bottom pad to its top pad. Route it <b>without a short</b>.',
      sim: crossSim,
      goal: { check: (s) => s.shorts === 0, done: 'B drops through a via, crosses under A on the bottom layer at a right angle, and comes back up through a second via. Two layers let nets cross, at the cost of two vias.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, BARRELS),
      text: (v) => `A via in a 1.6${NB}mm board has a <b>${num(v.d)}${NB}mm</b> hole plated <b>${v.t}${NB}µm</b> thick. What is its resistance? (ρ = 1.68 × 10⁻⁸ Ω·m)`,
      answer: (v) => viaResistance(v.d, 1, v.t),
      unit: 'Ω',
      hint: 'A = π·d·t (in m²), L = 1.6 mm, then R = ρL/A.',
      solution: (v) => [`A = π × ${num(v.d)}×10⁻³ × ${v.t}×10⁻⁶ = ${sci(Math.PI * v.d * 1e-3 * v.t * 1e-6)} m²`, `R = 1.68×10⁻⁸ × 1.6×10⁻³ / ${sci(Math.PI * v.d * 1e-3 * v.t * 1e-6)} = <b>${num(viaResistance(v.d, 1, v.t), 'Ω')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SHARES),
      text: (v) => `Each via has a resistance of <b>${num(v.mR)}${NB}mΩ</b>. <b>${v.n}</b> of them in parallel carry <b>${num(v.I)}${NB}A</b> between layers. What voltage do they drop?`,
      answer: (v) => (v.I * v.mR * 1e-3) / v.n,
      unit: 'V',
      hint: 'n equal resistors in parallel make R/n. Then V = I·R.',
      solution: (v) => [`R = ${num(v.mR)} mΩ / ${v.n} = ${num(v.mR / v.n)} mΩ`, `V = ${num(v.I)} A × ${num(v.mR / v.n)} mΩ = <b>${num((v.I * v.mR * 1e-3) / v.n, 'V')}</b>`],
    },
    {
      type: 'sim',
      text: `A power net carries ${VIA_AMPS}${NB}A from the top copper to the bottom. Choose the hole size and how many vias, and get the drop across them <b>below 1 mV</b> using as <b>few vias</b> as you can.`,
      sim: viaSim(),
      goal: { check: (s, c) => s.drop < 1e-3 && c.n === fewestVias(1e-3), done: 'One via can\'t do it even at 1 mm (about 1.03 mV), but two big ones can. A wider hole gives a bigger barrel, and vias in parallel share the current, which is why power nets get rows of vias.' },
    },
    {
      type: 'choice',
      text: 'A fast clock trace on the top layer has to get past a sensitive analog trace on the bottom layer. How should their paths meet?',
      options: ['Cross once, at right angles', 'Run side by side for a short stretch, one above the other', 'Cross at a shallow angle so the clock trace stays short', 'It makes no difference on different layers'],
      answer: 0,
      hint: 'Coupling grows with how much of the two traces face each other.',
      why: 'Crossing at right angles leaves the smallest overlap, so the least capacitance between the traces and the least mutual inductance. Running one above the other makes a long overlap, which couples the clock straight into the analog signal.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, DROP_TASKS),
      text: (v) => `Now get the drop below <b>${num(v.limit, 'V')}</b> with the fewest vias possible, then press Check.`,
      sim: viaSim(),
      goal: { check: (s, c, v) => s.drop < v.limit && c.n === fewestVias(v.limit) },
      hint: 'Use the biggest hole first, then add vias one at a time until the drop is under the limit.',
      solution: (v) => [`One 1 mm via drops ${num(VIA_AMPS * viaResistance(1, 1), 'V')}; n of them drop 1/n of that.`, `So <b>${fewestVias(v.limit)} via${fewestVias(v.limit) === 1 ? '' : 's'}</b> at 1 mm (${num(VIA_AMPS * viaResistance(1, fewestVias(v.limit)), 'V')}) is the fewest.`],
    },
  ],
};

// ---- Lesson 3: ground planes ----
// A 50 mm signal trace and its return path, seen from above. Without a plane the return is a
// separate ground trace s mm away; with a plane it can run in the plane right under the trace,
// a board thickness (1.6 mm) below it.
const LEN = 50, BOARD = 1.6;
const sepOf = (c) => (c.plane ? BOARD : c.s);
function loopScene(c) {
  const sep = sepOf(c);
  const shapes = [
    { type: 'rect', from: [0, -sep], to: [LEN, 0], tone: c.plane ? 'right' : 'wrong' },
    { type: 'line', from: [0, 0], to: [LEN, 0], tone: 'amber', width: 4 },
    { type: 'line', from: [0, -sep], to: [LEN, -sep], tone: c.plane ? 'accent' : 'ink', width: 3, dash: c.plane },
    { type: 'rect', from: [-4, -sep - 1], to: [0, 1], tone: 'ink' },
    { type: 'rect', from: [LEN, -sep - 1], to: [LEN + 4, 1], tone: 'ink' },
    { type: 'text', at: [-2, 1], text: 'driver', anchor: 'middle', dy: -6 },
    { type: 'text', at: [LEN + 2, 1], text: 'receiver', anchor: 'end', dy: -6 },
    { type: 'arrow', from: [18, 2], to: [30, 2], tone: 'amber' },
    { type: 'arrow', from: [30, -sep - 2.2], to: [18, -sep - 2.2], tone: c.plane ? 'accent' : 'ink' },
    { type: 'text', at: [24, 2], text: 'signal', anchor: 'middle', dy: -8, tone: 'amber' },
    { type: 'text', at: [24, -sep - 2.2], text: c.plane ? 'return, in the plane below' : 'return, in a ground trace', anchor: 'middle', dy: 16, tone: c.plane ? 'accent' : 'ink' },
  ];
  return { x: [-6, 56], y: [-27, 6], aspect: 1.6, axes: null, grid: false, shapes };
}

const loopSim = (start = { s: 20, plane: false }) => ({
  kind: 'scene',
  controls: [
    { id: 's', label: 'ground trace distance', min: 2, max: 20, step: 2, value: start.s, unit: 'mm' },
    { type: 'toggle', id: 'plane', label: 'Ground plane under the trace', value: start.plane },
  ],
  compute: (c) => ({ area: loopArea(LEN, sepOf(c)) }),
  draw: (c) => loopScene(c),
  readouts: [{ label: 'loop area', unit: 'mm²', get: (s) => s.area }],
});

const AREAS = [[40, 5], [60, 1.6], [25, 12], [80, 0.8]].map(([L, s]) => ({ L, s }));
const STITCH = [1e9, 2.4e9, 5e9].map((f) => ({ f }));
const LOOP_TASKS = [400, 200, 80].map((a) => ({ a }));

const planeLesson = {
  id: 'pcb-u3-l3',
  title: 'Ground planes',
  sources: [
    { title: PCB, where: '§3.7 Preserving signal integrity (ground and power planes; minimising current-loop area; never cross a gap between pours)', url: PCB_URL },
    { title: PCB, where: '§3.8 High-speed design principles (stitching vias no farther apart than λ/20)', url: PCB_URL },
    { title: PCB, where: '§3.6 PCB layout best practices (whole layers for power and ground planes)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Every current flows in a loop: out along the signal trace and back through ground to where it started. The area that loop encloses matters. A changing current makes a magnetic field through the loop, so a big loop couples into nearby traces and radiates noise, and picks noise up too. Keep current loops <b>small</b>. A <b>ground plane</b>, a whole layer or a large pour of copper connected to ground, gives every trace a return path right underneath it, as close as the board is thick. It also lowers the current density of power and ground connections and shields the traces near it.',
    },
    {
      type: 'sim',
      text: 'A signal goes 50 mm from a driver to a receiver. Move its ground return closer, or give it a ground plane, and make the current loop <b>as small as you can</b>.',
      sim: loopSim(),
      goal: { check: (s) => s.area <= LEN * BOARD + 1e-9, done: 'The closest a separate ground trace gets here is 2 mm (100 mm²). A plane under the trace lets the return run a board thickness below it: 50 × 1.6 = 80 mm², and it does that for every trace on the board at once.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, AREAS),
      text: (v) => `${article(v.L) === 'an' ? 'An' : 'A'} <b>${v.L}${NB}mm</b> trace's return current runs <b>${num(v.s)}${NB}mm</b> away from it, the whole way. What area does the current loop enclose?`,
      answer: (v) => loopArea(v.L, v.s),
      unit: 'mm²',
      hint: 'The loop is a long thin rectangle: length × separation.',
      solution: (v) => [`area = ${v.L} mm × ${num(v.s)} mm = <b>${num(loopArea(v.L, v.s))} mm²</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, STITCH),
      text: (v) => `Ground pours on the top layer are tied to the bottom ground plane by "stitching" vias, spaced no more than λ/20 apart for the highest frequency on the board. How far apart, at most, for <b>${num(v.f / 1e9)}${NB}GHz</b>? (Use λ = c/f with c = 3 × 10⁸ m/s.)`,
      answer: (v) => (3e8 / v.f / 20) * 1000,
      unit: 'mm',
      hint: 'λ = c/f, then divide by 20. Give it in mm.',
      solution: (v) => [`λ = 3×10⁸ / ${num(v.f / 1e9)}×10⁹ = ${num((3e8 / v.f) * 1000)} mm`, `λ/20 = <b>${num((3e8 / v.f / 20) * 1000)} mm</b>. (Inside the board the wave is slower, so the real λ is shorter: closer is safer.)`],
    },
    {
      type: 'choice',
      text: 'A fast signal trace on the top layer runs over a gap cut through the ground plane below it. What is the problem?',
      options: ['The return path is broken there: the impedance jumps, and the signal reflects and couples more', 'Nothing: the trace is on a different layer', 'The trace\'s DC resistance goes up', 'The gap shorts the signal to ground'],
      answer: 0,
      hint: 'Where does the return current under the trace have to go at the gap?',
      why: 'At the gap the return current can\'t follow right under the trace any more, so it detours round the gap, making a bigger loop. The trace\'s impedance changes there too, and like any sudden change on a transmission line that causes reflections. Route fast signals over unbroken ground.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, LOOP_TASKS),
      text: (v) => `Set up the return path so the loop encloses exactly <b>${v.a}${NB}mm²</b>, then press Check.`,
      sim: loopSim({ s: 10, plane: false }),
      goal: { check: (s, c, v) => near(s.area, v.a) },
      hint: 'Area = 50 mm × distance. With the plane, the distance is the board thickness, 1.6 mm.',
      solution: (v) => [near(v.a, LEN * BOARD) ? `Turn on the <b>ground plane</b>: 50 × 1.6 = 80 mm².` : `distance = ${v.a} / 50 = <b>${num(v.a / LEN)} mm</b>, with no plane.`],
    },
  ],
};

export default { id: 'pcb-u3', title: 'Routing & ground planes', lessons: [widthLesson, viaLesson, planeLesson] };
