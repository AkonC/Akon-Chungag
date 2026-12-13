// PCB Design, Unit 4: design rules: how many traces fit between two pads, the copper ring a
// drilled hole leaves in its pad, and how far apart two conductors must be for the voltage
// between them.
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const PCB = 'Kuphaldt, Printed Circuit Boards';
const PCB_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_pcb.pdf';
const SOLDER = 'Kuphaldt, Soldering';
const SOLDER_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_solder.pdf';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;
const tidy = (x) => Math.round(x * 1e6) / 1e6 || 0; // no 1e-17 or −0 in a readout
const NB = ' '; // a no-break space, so "0.84 mm" never wraps at phone width
const MIL = 0.0254; // mm

// n traces of width w, each kept a clearance s from its neighbours and from both pads, need
// n·w + (n + 1)·s of room. The 1e-9 lets an exact fit count despite rounding.
export const tracesBetween = (gap, width, space) => Math.max(0, Math.floor((gap - space) / (width + space) + 1e-9));
// The copper ring around a hole, all round when the hole is centred, and on its thinnest side
// when the drill lands `offset` off centre.
export const ring = (pad, drill) => (pad - drill) / 2;
export const worstRing = (pad, drill, offset) => ring(pad, drill) - offset;
// The PCB book's guide (from IPC-2221) to the spacing between soldermask-coated conductors, in mm,
// for a peak voltage between them. Its table prints the 0.8 mm row as "301 to 800 Volts", but the
// per-volt term starts at 500 V, as the book's own worked example adds it.
export function minSpacing(volts) {
  if (volts <= 30) return 0.05;
  if (volts <= 100) return 0.13;
  if (volts <= 300) return 0.4;
  if (volts <= 500) return 0.8;
  return 0.8 + 0.00305 * (volts - 500);
}

// ---- Lesson 1: trace and space ----
// Two header pads on a 2.54 mm pitch, 1.7 mm square, leave a 0.84 mm gap between their edges.
const PITCH = 2.54, PAD = 1.7, GAP = 0.84;
const fitState = (c) => {
  const n = tracesBetween(GAP, c.w, c.s);
  return { n, spare: tidy(GAP - n * c.w - (n + 1) * c.s) };
};

function fitScene(c) {
  const { n } = fitState(c), left = PAD / 2, right = PITCH - PAD / 2;
  const shapes = [
    { type: 'rect', from: [-PAD / 2, -PAD / 2], to: [left, PAD / 2], tone: 'amber' },
    { type: 'rect', from: [right, -PAD / 2], to: [PITCH + PAD / 2, PAD / 2], tone: 'amber' },
  ];
  // Left to right from the first pad's edge: a clearance, a trace, a clearance, … A trace is
  // drawn three times over, so it reads as solid copper against the faint clearance strips.
  let x = left;
  const strip = (x0, x1, tone) => ({ type: 'rect', from: [x0, -1.05], to: [x1, 1.05], tone });
  for (let k = 0; k < n; k++) {
    shapes.push(strip(x, x + c.s, 'muted'));
    x += c.s;
    shapes.push(strip(x, x + c.w, 'accent'), strip(x, x + c.w, 'accent'), strip(x, x + c.w, 'accent'));
    x += c.w;
  }
  shapes.push(
    strip(x, x + c.s, 'muted'),
    { type: 'line', from: [left, 1.25], to: [right, 1.25], tone: 'ink', width: 1.5 },
    { type: 'line', from: [left, 1.15], to: [left, 1.35], tone: 'ink', width: 1.5 },
    { type: 'line', from: [right, 1.15], to: [right, 1.35], tone: 'ink', width: 1.5 },
    { type: 'text', at: [PITCH / 2, 1.25], text: `gap ${num(GAP, 'mm')}`, anchor: 'middle', dy: -6 },
    { type: 'text', at: [PITCH / 2, -1.05], text: n ? `${n} trace${n > 1 ? 's' : ''} fit` : 'no trace fits', anchor: 'middle', dy: 16, tone: n ? 'accent' : 'wrong' },
  );
  // y runs past the pads so the labels have room; equal mm in x and y
  return { x: [-0.5, 3.04], y: [-1.5, 1.6], aspect: 360 / (16 + (344 * 3.1) / 3.54), axes: null, grid: false, shapes };
}

const fitSim = (start = { w: 0.25, s: 0.25 }) => ({
  kind: 'scene',
  controls: [
    { id: 'w', label: 'trace width', min: 0.1, max: 0.4, step: 0.01, value: start.w, unit: 'mm' },
    { id: 's', label: 'clearance', min: 0.1, max: 0.4, step: 0.01, value: start.s, unit: 'mm' },
  ],
  compute: (c) => fitState(c),
  draw: (c) => fitScene(c),
  readouts: [{ label: 'traces that fit', get: (s) => s.n }, { label: 'spare room', unit: 'mm', get: (s) => s.spare }],
});

const GAPS = [[2.54, 1.5], [2, 1.2], [3.96, 2.4], [5.08, 2.5], [2.54, 1.9]].map(([pitch, pad]) => ({ pitch, pad }));
const FITS = [[1, 0.2, 0.15], [1.4, 0.25, 0.2], [0.9, 0.12, 0.12], [1.8, 0.3, 0.2], [2, 0.2, 0.2]].map(([gap, w, s]) => ({ gap, w, s }));
// The widest trace on the slider (0.01 mm steps, 0.4 mm at most) that still fits n at clearance s.
const widest = (n, s) => Math.min(0.4, Math.floor(((GAP - (n + 1) * s) / n) * 100 + 1e-6) / 100);
const FIT_TASKS = [[1, 0.3], [2, 0.15], [2, 0.13], [3, 0.1]].map(([n, s]) => ({ n, s }));
const fitGoal = (s, c, t) => near(c.s, t.s) && s.n === t.n && (near(c.w, 0.4) || tracesBetween(GAP, c.w + 0.01, c.s) < t.n);

const traceLesson = {
  id: 'pcb-u4-l1',
  title: 'Trace and space',
  sources: [
    { title: PCB, where: '§3.5 Basic layout elements (design-rule checking: minimum clearances against arcing and solder bridges, minimum trace widths and hole sizes); §3.9.3 Design rule checking using KiCad', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `Every layout program can run a <b>design-rule check</b> (DRC): it tests the board against a list of minimums, such as trace width, hole size and the <b>clearance</b> between copper that belongs to different nets. Clearance keeps a high voltage from arcing across the gap, and keeps solder from bridging two pads during assembly. To route traces between two pads, each trace needs its width plus a clearance on each side, so <b>n</b> traces of width w at clearance s need <b>n·w + (n + 1)·s</b> of room between the pad edges.`,
    },
    {
      type: 'sim',
      text: `Two header pads, 1.7${NB}mm square on a 2.54${NB}mm pitch, leave a 0.84${NB}mm gap. Blue strips are traces, grey strips the clearance around them. Find a width and clearance that leave room for <b>two</b> traces.`,
      sim: fitSim(),
      goal: { check: (s) => s.n >= 2, done: `Two traces need 2w + 3s ≤ 0.84${NB}mm: 0.15${NB}mm traces at 0.15${NB}mm clearance use 0.75${NB}mm. Narrower traces leave room, but they carry less current (unit 3), so the rules trade one against the other.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, GAPS),
      text: (v) => `Two pads ${num(v.pad, 'mm')} wide sit on a <b>${num(v.pitch, 'mm')}</b> pitch (centre to centre). How wide is the gap between their edges?`,
      answer: (v) => v.pitch - v.pad,
      unit: 'mm',
      tol: { relTol: 0.01 },
      hint: 'Centre to centre is the pitch. Each pad reaches half its width towards the other.',
      solution: (v) => [`gap = pitch − 2 × (pad / 2) = ${num(v.pitch)} − ${num(v.pad)} = <b>${num(v.pitch - v.pad, 'mm')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, FITS),
      text: (v) => `A ${num(v.gap, 'mm')} gap between two pads must carry traces <b>${num(v.w, 'mm')}</b> wide, with a clearance of <b>${num(v.s, 'mm')}</b> to each other and to the pads. How many traces fit?`,
      answer: (v) => tracesBetween(v.gap, v.w, v.s),
      unit: '',
      tol: { relTol: 0.001 },
      hint: 'n traces need n·w + (n + 1)·s ≤ gap, so n ≤ (gap − s) / (w + s). Round down.',
      solution: (v) => [`n ≤ (${num(v.gap)} − ${num(v.s)}) / (${num(v.w)} + ${num(v.s)}) = ${num((v.gap - v.s) / (v.w + v.s))}`, `so <b>${tracesBetween(v.gap, v.w, v.s)}</b> traces fit.`],
    },
    {
      type: 'choice',
      text: 'Why does the design-rule check insist on a minimum clearance between copper on different nets?',
      options: ['To stop arcing across the gap at high voltage, and solder bridges between pads', 'To keep the traces cool enough for their current', 'To lower the traces\' resistance', 'To leave room for the silkscreen labels'],
      answer: 0,
      hint: 'What could jump, or flow, across a gap that is too narrow?',
      why: 'Clearance is about the space between conductors: enough voltage arcs across a small gap, and molten solder can bridge two pads that sit too close. Keeping traces cool is the job of the minimum <i>width</i>.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, FIT_TASKS),
      text: (v) => `The fab's clearance rule is <b>${num(v.s, 'mm')}</b>. Set it, then find the <b>widest</b> traces that still fit <b>${v.n}</b> between the pads, and press Check.`,
      sim: fitSim({ w: 0.4, s: 0.4 }),
      goal: { check: (s, c, v) => fitGoal(s, c, v) },
      hint: (v) => `${v.n} ${v.n > 1 ? 'traces need' : 'trace needs'} ${v.n}·w + ${v.n + 1}·s ≤ 0.84${NB}mm. Set the clearance, then narrow the traces until ${v.n} fit.`,
      solution: (v) => [`${v.n}·w ≤ 0.84 − ${v.n + 1} × ${num(v.s)} = ${num(GAP - (v.n + 1) * v.s)}${NB}mm, so w ≤ ${num((GAP - (v.n + 1) * v.s) / v.n)}${NB}mm: on the slider <b>${num(widest(v.n, v.s), 'mm')}</b>.`],
    },
  ],
};

// ---- Lesson 2: drills and annular rings ----
// A round pad and its hole seen from above, the hole pushed `off` to the right.
const arc = (cx, r, t0, t1, n = 48) => Array.from({ length: n + 1 }, (_, k) => { const t = t0 + ((t1 - t0) * k) / n; return [cx + r * Math.cos(t), r * Math.sin(t)]; });
// The copper left of the pad once the hole is drilled, as one polygon (null when none is left).
// Hole inside the pad: a ring, the outer edge one way round and the hole's edge back the other,
// joined on the right, where the thinnest-side marker covers the join. Hole across the pad's
// edge: the crescent between the two circles' crossing points.
function copper(pad, drill, off) {
  const rp = pad / 2, rh = drill / 2;
  if (off + rh <= rp + 1e-12) return [...arc(0, rp, 0, 2 * Math.PI), ...arc(off, rh, 2 * Math.PI, 0)];
  if (rh >= rp + off) return null;
  const x = (rp * rp - rh * rh + off * off) / (2 * off), y = Math.sqrt(Math.max(0, rp * rp - x * x));
  const t = Math.atan2(y, x), f = Math.atan2(y, x - off);
  return [...arc(0, rp, t, 2 * Math.PI - t), ...arc(off, rh, 2 * Math.PI - f, f)];
}
const ringState = (c) => ({ ring: tidy(ring(c.pad, c.drill)), worst: tidy(worstRing(c.pad, c.drill, c.off)) });

function ringScene(c) {
  const { worst } = ringState(c), edge = c.off + c.drill / 2, ok = worst >= 0.15 - 1e-9;
  const cu = copper(c.pad, c.drill, c.off);
  const shapes = [
    { type: 'polyline', points: arc(0, c.pad / 2, 0, 2 * Math.PI), tone: 'amber', width: 1, dash: true },
    ...(cu ? [{ type: 'area', points: cu, tone: 'amber' }, { type: 'area', points: cu, tone: 'amber' }] : []),
    { type: 'polyline', points: arc(c.off, c.drill / 2, 0, 2 * Math.PI), tone: 'ink', width: 1.5 },
    { type: 'line', from: [-0.04, 0], to: [0.04, 0], tone: 'muted', width: 1.5 },
    { type: 'line', from: [0, -0.04], to: [0, 0.04], tone: 'muted', width: 1.5 },
    { type: 'text', at: [-1.15, 1.25], text: `pad ${num(c.pad, 'mm')} · drill ${num(c.drill, 'mm')}`, dy: 4 },
    { type: 'text', at: [-1.15, 1.25], text: c.off > 0 ? `drill lands ${num(c.off, 'mm')} off centre` : 'drill on centre', dy: 24, tone: 'muted' },
  ];
  if (worst < 0) {
    shapes.push({ type: 'text', at: [0, -1.25], text: 'breakout: the hole cuts the pad edge', anchor: 'middle', tone: 'wrong' });
  } else {
    shapes.push(
      { type: 'line', from: [edge, 0], to: [c.pad / 2, 0], tone: ok ? 'right' : 'wrong', width: 3 },
      { type: 'text', at: [0, -1.25], text: `thinnest side ${num(worst, 'mm')}`, anchor: 'middle', tone: ok ? 'right' : 'wrong' },
    );
  }
  return { x: [-1.2, 1.2], y: [-1.35, 1.35], aspect: 360 / (16 + 344 * (2.7 / 2.4)), axes: null, grid: false, shapes };
}

const ringSim = (start = { pad: 1.2, drill: 1, off: 0.1 }) => ({
  kind: 'scene',
  controls: [
    { id: 'pad', label: 'pad diameter', min: 1, max: 2, step: 0.05, value: start.pad, unit: 'mm' },
    { id: 'drill', label: 'drill', min: 0.6, max: 1.2, step: 0.05, value: start.drill, unit: 'mm' },
    { id: 'off', label: 'drill offset', min: 0, max: 0.2, step: 0.05, value: start.off, unit: 'mm' },
  ],
  compute: (c) => ringState(c),
  draw: (c) => ringScene(c),
  readouts: [{ label: 'annular ring', unit: 'mm', get: (s) => s.ring }, { label: 'thinnest side', unit: 'mm', get: (s) => s.worst }],
});

const RINGS = [[1.8, 1], [1.4, 0.8], [2.2, 1.3], [1.6, 1], [1.9, 1.1]].map(([pad, drill]) => ({ pad, drill }));
const PADS = [[0.8, 0.15, 0.1], [1, 0.2, 0.075], [1.1, 0.125, 0.1], [0.9, 0.2, 0.05], [1.2, 0.15, 0.125]].map(([drill, r, off]) => ({ drill, r, off }));
const RING_TASKS = [[0.7, 0.1], [0.9, 0.05], [1.1, 0.15], [0.8, 0.15]].map(([drill, off]) => ({ drill, off }));
const padsFor = (t) => Array.from({ length: 21 }, (_, k) => 1 + k * 0.05).filter((p) => { const w = worstRing(p, t.drill, t.off); return w >= 0.15 - 1e-9 && w <= 0.25 + 1e-9; });

const ringLesson = {
  id: 'pcb-u4-l2',
  title: 'Drills and annular rings',
  sources: [
    { title: SOLDER, where: '§2.1 Basic concepts of soldering (the size of the copper pad around a hole sets how strongly the pad bonds to the board)', url: SOLDER_URL },
    { title: PCB, where: '§3.5 Basic layout elements (minimum hole sizes in the design-rule check); §4.3 Tony\'s PCB layout recommendations (pad diameters with their drill sizes)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `A through-hole pad is a disc of copper with a hole drilled through it. The copper left around the hole, often called the <b>annular ring</b>, is <b>(pad − drill) / 2</b> wide when the hole is centred. A bigger pad bonds more strongly to the fibreglass, which matters when a wire soldered into the hole gets pulled. But the drill never lands exactly on centre: if it lands <b>offset</b> to one side, the ring on that side is only <b>ring − offset</b>, and that thinnest side is what a design rule must protect.`,
    },
    {
      type: 'sim',
      text: `A part's leads need a <b>1.0${NB}mm</b> hole, and the board shop's drill can land up to <b>0.1${NB}mm</b> off centre. Keep those two settings, and make the pad big enough to leave at least <b>0.15${NB}mm</b> of copper on the thinnest side.`,
      sim: ringSim(),
      goal: { check: (s, c) => near(c.drill, 1) && near(c.off, 0.1) && s.worst >= 0.15 - 1e-9, done: `A 1.5${NB}mm pad leaves (1.5 − 1.0) / 2 = 0.25${NB}mm all round, so 0.15${NB}mm on the side the drill wanders towards. The 1.2${NB}mm pad you started with left nothing there.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RINGS),
      text: (v) => `A ${num(v.pad, 'mm')} pad is drilled with a <b>${num(v.drill, 'mm')}</b> hole, dead centre. How wide is the copper ring around the hole?`,
      answer: (v) => ring(v.pad, v.drill),
      unit: 'mm',
      tol: { relTol: 0.01 },
      hint: 'The pad and the hole are both diameters; the ring is on each side.',
      solution: (v) => [`ring = (${num(v.pad)} − ${num(v.drill)}) / 2 = <b>${num(ring(v.pad, v.drill), 'mm')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PADS),
      text: (v) => `A hole is drilled at <b>${num(v.drill, 'mm')}</b>, the drill can wander <b>${num(v.off, 'mm')}</b>, and the rule says the thinnest side must keep <b>${num(v.r, 'mm')}</b> of copper. What is the smallest pad diameter?`,
      answer: (v) => v.drill + 2 * (v.r + v.off),
      unit: 'mm',
      tol: { relTol: 0.01 },
      hint: 'The centred ring must be the rule plus the offset, and the pad is the drill plus that ring on both sides.',
      solution: (v) => [`centred ring = ${num(v.r)} + ${num(v.off)} = ${num(v.r + v.off, 'mm')}`, `pad = ${num(v.drill)} + 2 × ${num(v.r + v.off)} = <b>${num(v.drill + 2 * (v.r + v.off), 'mm')}</b>`],
    },
    {
      type: 'choice',
      text: 'The drill wanders further than the ring is wide, so the hole cuts through the edge of the pad (a <b>breakout</b>). What is the trouble?',
      options: ['The pad is torn open on that side: less copper holds it to the board, and a trace leaving that side can lose its connection', 'Nothing: the solder fills the missing copper', 'The hole comes out smaller than drilled', 'The pad bonds more strongly, because the hole is bigger'],
      answer: 0,
      hint: 'What is left of the copper on the side the drill wandered to?',
      why: 'Where the hole breaks out there is no copper at all, so the pad grips the fibreglass less strongly, and a trace that joins the pad on that side can be cut off from it. That is why the rule is set on the thinnest side, not the centred ring.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, RING_TASKS),
      text: (v) => `Set a <b>${num(v.drill, 'mm')}</b> drill that wanders <b>${num(v.off, 'mm')}</b>. Choose a pad that leaves between <b>0.15 and 0.25${NB}mm</b> on the thinnest side, and press Check.`,
      sim: ringSim({ pad: 2, drill: 0.6, off: 0 }),
      goal: { check: (s, c, v) => near(c.drill, v.drill) && near(c.off, v.off) && s.worst >= 0.15 - 1e-9 && s.worst <= 0.25 + 1e-9 },
      hint: 'The thinnest side is (pad − drill) / 2 − offset. Set the drill and offset first, then shrink the pad.',
      solution: (v) => [`pad = drill + 2 × (thinnest side + offset), so ${num(v.drill + 2 * (0.15 + v.off), 'mm')} to ${num(v.drill + 2 * (0.25 + v.off), 'mm')}: on the slider <b>${padsFor(v).map((p) => num(p)).join(', ')}${NB}mm</b>.`],
    },
  ],
};

// ---- Lesson 3: voltage clearance ----
// The spacing guide as a step chart, with a dot at the slider's voltage.
const STEPS = [[0, 0.05], [30, 0.05], [30, 0.13], [100, 0.13], [100, 0.4], [300, 0.4], [300, 0.8], [500, 0.8], [1000, minSpacing(1000)]];
const spaceState = (c) => { const mm = minSpacing(c.V); return { mm, mil: mm / MIL }; };

const XMAX = 1060; // room for the 1000 V tick label
// band: { lo, hi } for a sim-task's target spacing; without one, the free sim's 1 mm line
function spaceScene(c, band) {
  const mm = minSpacing(c.V);
  const shapes = band?.lo !== undefined
    ? [{ type: 'rect', from: [0, band.lo], to: [XMAX, band.hi], tone: 'right' }]
    : [{ type: 'line', from: [0, 1], to: [XMAX, 1], tone: 'muted', width: 1, dash: true }, { type: 'text', at: [20, 1], text: `1${NB}mm`, dy: -6, tone: 'muted' }];
  shapes.push(
    { type: 'polyline', points: STEPS, tone: 'accent' },
    { type: 'line', from: [c.V, 0], to: [c.V, mm], tone: 'amber', width: 1.5, dash: true },
    { type: 'circle', at: [c.V, mm], tone: 'amber' },
    { type: 'text', at: [c.V, mm], text: num(mm, 'mm'), anchor: c.V > 700 ? 'end' : 'start', dx: c.V > 700 ? -8 : 8, dy: -8, tone: 'amber' },
  );
  return { x: [0, XMAX], y: [0, 2.5], aspect: 1.5, axes: { x: 'peak voltage (V)', y: 'spacing (mm)' }, shapes };
}

const spaceSim = (start = { V: 50 }) => ({
  kind: 'scene',
  controls: [{ id: 'V', label: 'voltage between them', min: 0, max: 1000, step: 25, value: start.V, unit: 'V' }],
  compute: (c) => spaceState(c),
  draw: (c, v) => spaceScene(c, v),
  readouts: [{ label: 'minimum spacing', unit: 'mm', get: (s) => s.mm }, { label: 'in mils', unit: 'mil', get: (s) => s.mil }],
});

const PEAKS = [24, 72, 170, 340, 450];
const HIGHS = [560, 650, 720, 950, 1200];
const GAPS_V = [1, 1.25, 1.6, 2.1];
const highest = (mm) => 500 + (mm - 0.8) / 0.00305;
const BANDS = [[0.9, 1.1], [1.2, 1.4], [1.5, 1.7], [1.8, 2]].map(([lo, hi]) => ({ lo, hi }));
const voltsFor = (b) => Array.from({ length: 41 }, (_, k) => 25 * k).filter((V) => minSpacing(V) >= b.lo && minSpacing(V) <= b.hi);

const clearanceLesson = {
  id: 'pcb-u4-l3',
  title: 'Voltage clearance',
  sources: [
    { title: PCB, where: '§4.2 Trace voltage ratings (the IPC-2221 spacing guide for soldermask-coated traces; bare metal and altitude); §3.5 Basic layout elements (clearance against arcing)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `Two conductors at different voltages are separated by insulation: soldermask, fibreglass and air. Too much voltage across too small a gap and the insulation breaks down in an arc. The PCB book gives an approximate guide, from the IPC-2221 standard, for traces under soldermask, by the <b>peak</b> voltage between them: up to 30${NB}V, 0.05${NB}mm; 31–100${NB}V, 0.13${NB}mm; 101–300${NB}V, 0.4${NB}mm; 301–500${NB}V, 0.8${NB}mm; above 500${NB}V, 0.8${NB}mm plus <b>0.00305${NB}mm for every volt over 500</b>. It is a guide only: a real design follows the current standard and the board shop's own rules.`,
    },
    {
      type: 'sim',
      text: `These two traces sit 1${NB}mm apart. Raise the voltage between them to find the <b>lowest</b> setting on the slider where 1${NB}mm is no longer enough.`,
      sim: spaceSim(),
      goal: { check: (s, c) => s.mm > 1 && minSpacing(c.V - 25) <= 1, done: `At 575${NB}V the guide asks for 0.8 + 75 × 0.00305 ≈ 1.03${NB}mm; at 550${NB}V, 0.95${NB}mm still fits. Below 500${NB}V the guide jumps in steps; above it, it climbs steadily.` },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, PEAKS) }),
      text: (v) => `Two soldermask-coated traces carry a peak difference of <b>${v.V}${NB}V</b>. What minimum spacing does the guide give?`,
      answer: (v) => minSpacing(v.V),
      unit: 'mm',
      tol: { relTol: 0.01 },
      hint: 'Find the row of the table the voltage falls in.',
      solution: (v) => [`${v.V}${NB}V falls in the ${v.V <= 30 ? 'up to 30' : v.V <= 100 ? '31–100' : v.V <= 300 ? '101–300' : '301–500'}${NB}V row: <b>${num(minSpacing(v.V), 'mm')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, HIGHS) }),
      text: (v) => `Two coated traces must stand a peak of <b>${v.V}${NB}V</b> between them. How far apart must they be?`,
      answer: (v) => minSpacing(v.V),
      unit: 'mm',
      tol: { relTol: 0.01 },
      hint: 'Start from the 0.8 mm row and add 0.00305 mm for every volt above 500 V.',
      solution: (v) => [`0.8 + (${v.V} − 500) × 0.00305 = 0.8 + ${num((v.V - 500) * 0.00305)} = <b>${num(minSpacing(v.V), 'mm')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ d: pick(rng, GAPS_V) }),
      text: (v) => `A layout leaves <b>${num(v.d, 'mm')}</b> between two coated traces. What is the highest peak voltage the guide allows between them?`,
      answer: (v) => highest(v.d),
      unit: 'V',
      tol: { relTol: 0.01 },
      hint: 'Above 0.8 mm you are in the per-volt part of the guide: solve 0.8 + (V − 500) × 0.00305 = spacing for V.',
      solution: (v) => [`V = 500 + (${num(v.d)} − 0.8) / 0.00305 = 500 + ${num((v.d - 0.8) / 0.00305)} = <b>${num(highest(v.d), 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'Why do bare copper conductors, and boards flown at high altitude, need more spacing than this guide gives?',
      options: ['Without soldermask only air insulates them, and the thinner air at altitude breaks down at a lower voltage', 'Bare copper conducts better, so it holds more voltage', 'At altitude the board is colder, so the copper shrinks away from the gap', 'They don\'t: the guide covers every board'],
      answer: 0,
      hint: 'The guide is for traces under soldermask. What insulates bare metal?',
      why: 'The guide counts on the soldermask\'s polymer coat. Bare metal, including component leads on a coated board, has only air between it, and less dense air at altitude breaks down at a lower voltage. A conformal coat over the finished board adds insulation back.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, BANDS),
      text: (v) => `Find a voltage on the slider whose minimum spacing falls between <b>${num(v.lo, 'mm')}</b> and <b>${num(v.hi, 'mm')}</b> (the green band), and press Check.`,
      sim: spaceSim({ V: 0 }),
      goal: { check: (s, c, v) => s.mm >= v.lo - 1e-9 && s.mm <= v.hi + 1e-9 },
      hint: 'Above 500 V every 100 V adds about 0.3 mm.',
      solution: (v) => [`V = 500 + (spacing − 0.8) / 0.00305 runs from ${num(highest(v.lo), 'V')} to ${num(highest(v.hi), 'V')}: on the slider <b>${voltsFor(v).join(' or ')}${NB}V</b>.`],
    },
  ],
};

export default { id: 'pcb-u4', title: 'Design rules', lessons: [traceLesson, ringLesson, clearanceLesson] };
