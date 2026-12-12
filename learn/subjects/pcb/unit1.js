// PCB Design, Unit 1: what's on a board, trace resistance, from schematic to layout.
import { formatValue as num, formatSci as sci } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const PCB = 'Kuphaldt, Printed Circuit Boards';
const PCB_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_pcb.pdf';
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_12.html';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;

// ---- The demo board: a connector J1 feeding a resistor R1 and an LED D1 ----
const PADS = {
  R1: [[2.5, 4.5], [5, 4.5]],
  D1: [[7.5, 4.5], [7.5, 2.5]], // anode, cathode
  J1: [[2.5, 1.5], [4, 1.5]], // pin 1 (+), pin 2 (−)
};
const ALL_PADS = Object.values(PADS).flat();
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
const SILK = [
  { type: 'polyline', points: box(2.1, 4.1, 5.4, 4.9), tone: 'ink' },
  { type: 'text', at: [3.75, 4.9], text: 'R1', anchor: 'middle', dy: -6 },
  { type: 'polyline', points: box(7.1, 2.1, 7.9, 4.9), tone: 'ink' },
  { type: 'text', at: [7.9, 3.5], text: 'D1', dx: 6, dy: 4 },
  { type: 'polyline', points: box(2.1, 1.1, 4.4, 1.9), tone: 'ink' },
  { type: 'text', at: [3.25, 1.1], text: 'J1', anchor: 'middle', dy: 14 },
];
const BOARD = [
  { type: 'rect', from: [0.5, 0.3], to: [9.5, 5.7], tone: 'muted' },
  { type: 'polyline', points: box(0.5, 0.3, 9.5, 5.7), tone: 'muted' },
];
const padShapes = (tone) => ALL_PADS.flatMap((p) => [
  { type: 'circle', at: p, r: 7, tone },
  { type: 'circle', at: p, r: 2.5, tone: 'ink' }, // the drilled hole
]);

// ---- Lesson 1: the layers of a two-layer board ----
const VIA = [5.5, 0.8];
const TOP_TRACES = [[PADS.J1[0], PADS.R1[0]], [PADS.R1[1], PADS.D1[0]], [VIA, [4, 0.8], PADS.J1[1]]];
const BOTTOM_TRACES = [[PADS.D1[1], [7.5, 0.8], VIA]];
const LAYERS = ['top', 'bottom', 'mask', 'silk'];

function layerScene(c) {
  const shapes = [...BOARD];
  const traces = (list, tone) => list.map((points) => ({ type: 'polyline', points, tone, width: 4 }));
  const via = (tone) => [{ type: 'circle', at: VIA, r: 5, tone }, { type: 'circle', at: VIA, r: 2, tone: 'ink' }];
  if (c.bottom) shapes.push(...traces(BOTTOM_TRACES, 'accent'), ...via('accent'), ...padShapes('accent'));
  if (c.top) shapes.push(...traces(TOP_TRACES, 'amber'), ...via('amber'), ...padShapes('amber'));
  if (c.mask) {
    shapes.push({ type: 'rect', from: [0.5, 0.3], to: [9.5, 5.7], tone: 'right' });
    if (c.top || c.bottom) shapes.push(...padShapes(c.top ? 'amber' : 'accent')); // the mask leaves the pads bare
  }
  if (c.silk) shapes.push(...SILK);
  return { x: [0, 10], y: [0, 6], aspect: 10 / 6, axes: null, grid: false, shapes };
}

const layerSim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 'top', label: 'Top copper', value: true },
    { type: 'toggle', id: 'bottom', label: 'Bottom copper', value: true },
    { type: 'toggle', id: 'mask', label: 'Soldermask', value: true },
    { type: 'toggle', id: 'silk', label: 'Silkscreen', value: true },
  ],
  draw: (c) => layerScene(c),
};
const only = (c, layer) => LAYERS.every((k) => c[k] === (k === layer));
const JOBS = { silk: 'labels the parts', mask: 'keeps solder from bridging between pads', bottom: 'holds the traces on the back' };
const NAMES = { silk: 'Silkscreen', mask: 'Soldermask', bottom: 'Bottom copper' };

const boardLayers = {
  id: 'pcb-u1-l1',
  title: 'What\'s on a board',
  sources: [
    { title: PCB, where: '§3.2 PCB construction', url: PCB_URL },
    { title: PCB, where: '§3.5 Basic layout elements (layers, vias)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>printed circuit board</b> (PCB) is a fibreglass board, usually FR4, with copper bonded to it. Copper <b>traces</b> (also called tracks) are its wires, and <b>pads</b> are the copper spots where a part\'s terminals are soldered; for a through-hole part the pad rings a drilled hole. Most boards have copper on both sides, and a <b>via</b>, a drilled hole plated with copper, lets a trace jump from one layer to the other. Over the copper goes <b>soldermask</b>, the coating (often green) that leaves only the pads bare so solder can\'t bridge between traces, and on top of that the <b>silkscreen</b>: printed labels that name the parts.',
      figure: { kind: 'scene', draw: () => layerScene({ top: true, bottom: true, mask: false, silk: true }) },
    },
    {
      type: 'sim',
      text: 'This two-layer board holds a resistor R1, an LED D1 and a two-pin connector J1. Top copper is orange and bottom copper blue. Follow the trace on the back: show <b>only the bottom copper</b>.',
      sim: layerSim,
      goal: { check: (s, c) => only(c, 'bottom'), done: 'One trace runs on the back, from D1 to the via, where it comes up to the top layer. The pads go right through the board, so they show on both copper layers.' },
    },
    {
      type: 'choice',
      text: 'What does a via do?',
      options: ['joins copper on different layers through a plated hole', 'holds a part\'s leg while it is soldered', 'labels a part', 'stops solder bridging between pads'],
      answer: 0,
      hint: 'Look at where the blue trace ends.',
      why: 'A via is a drilled hole plated with copper, so a trace can carry on from one copper layer to another.',
    },
    {
      type: 'choice',
      text: 'What is soldermask for?',
      options: ['covering the copper so solder can\'t bridge between traces', 'printing the part labels', 'joining the top and bottom layers', 'carrying current between parts'],
      answer: 0,
      hint: 'It covers everything except the pads.',
      why: 'Soldermask is an epoxy coating over the copper. It leaves only the pads bare, so solder stays where it belongs, and it protects the traces from corrosion.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ layer: pick(rng, ['silk', 'mask', 'bottom']) }),
      text: (v) => `Show <b>only</b> the layer that ${JOBS[v.layer]}, then press Check.`,
      sim: layerSim,
      goal: { check: (s, c, v) => only(c, v.layer) },
      hint: 'Copper carries current, soldermask covers the copper, silkscreen is printing.',
      solution: (v) => [`That is the <b>${NAMES[v.layer]}</b> layer: turn it on and the other three off.`],
    },
    {
      type: 'choice',
      text: 'What is a pad?',
      options: ['the bare copper where a part\'s terminal is soldered', 'a plated hole that joins two copper layers', 'the green coating', 'a label printed on the board'],
      answer: 0,
      hint: 'Where does the solder go?',
      why: 'A pad is the exposed copper a terminal is soldered to. A part\'s footprint sets its pads\' size and position.',
    },
  ],
};

// ---- Lesson 2: trace resistance ----
const RHO = 1.68e-8; // Ω·m, copper at 20 °C
const OZ1 = 0.035; // mm: the thickness of "1 oz" copper
// R = ρL/A with A = width × thickness, all lengths in mm.
export const traceR = (Lmm, wmm, tmm = OZ1) => (RHO * Lmm * 1e-3) / (wmm * 1e-3 * tmm * 1e-3);

const traceSim = {
  kind: 'scene',
  controls: [
    { id: 'L', label: 'length L', min: 10, max: 200, step: 10, value: 100, unit: 'mm' },
    { id: 'w', label: 'width w', min: 0.1, max: 2, step: 0.1, value: 0.3, unit: 'mm' },
  ],
  compute: (c) => ({ R: traceR(c.L, c.w) }),
  draw: (c, v, s) => ({
    x: [-12, 212], y: [-21, 19], aspect: 2.8, axes: null, grid: false,
    shapes: [
      { type: 'rect', from: [0, -5 * c.w], to: [c.L, 5 * c.w], tone: 'amber' },
      { type: 'circle', at: [0, 0], r: 8, tone: 'amber' },
      { type: 'circle', at: [c.L, 0], r: 8, tone: 'amber' },
      { type: 'text', at: [0, -12], text: `L = ${c.L} mm, w = ${num(c.w)} mm (width ×10)`, dy: 16 },
      { type: 'text', at: [0, 12], text: `R = ${num(s.R, 'Ω')}` },
    ],
  }),
  readouts: [
    { label: 'R', unit: 'Ω', get: (s) => s.R },
    { label: 'drop at 1 A', unit: 'V', get: (s) => s.R * 1 },
  ],
};

const traceResistance = {
  id: 'pcb-u1-l2',
  title: 'Trace resistance',
  sources: [
    { title: LIEC, where: 'ch. 12, “Specific resistance”', url: LIEC_URL },
    { title: PCB, where: '§3.6 PCB layout best practices; §4.1 Trace ampacity ratings (1 oz copper ≈ 0.035 mm)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Copper conducts very well, but not perfectly. A conductor\'s resistance is <b>R = ρL/A</b>: it grows with the length L and shrinks with the cross-sectional area A. ρ is the material\'s <b>resistivity</b> (specific resistance); for copper ρ = 1.68 × 10⁻⁸ Ω·m. A trace is a flat strip, so A = width × thickness, and its thickness is given as copper weight: standard “1 oz” copper (one ounce per square foot) is about <b>0.035 mm</b> thick.',
    },
    {
      type: 'sim',
      text: 'A 100 mm trace in 1 oz copper. Keep it <b>100 mm</b> long and make it wide enough that its resistance is <b>under 50 mΩ</b>.',
      sim: traceSim,
      goal: { check: (s, c) => near(c.L, 100) && s.R < 0.05, done: 'At 1.0 mm wide, R = 1.68 × 10⁻⁸ × 0.1 / (1.0 × 10⁻³ × 0.035 × 10⁻³) = 48 mΩ. Wider and shorter traces have less resistance.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ L: pick(rng, [50, 80, 120]), w: pick(rng, [0.25, 0.5, 1]) }),
      text: (v) => `A 1 oz copper trace (0.035 mm thick) is ${v.L} mm long and ${num(v.w)} mm wide. What is its resistance? (ρ = 1.68 × 10⁻⁸ Ω·m)`,
      answer: (v) => traceR(v.L, v.w),
      unit: 'Ω',
      hint: 'R = ρL/(w·t). Put every length in metres first.',
      solution: (v) => [
        `A = ${num(v.w)} mm × 0.035 mm = ${sci(v.w * OZ1 * 1e-6)} m²`,
        `R = 1.68 × 10⁻⁸ × ${num(v.L / 1000)} / ${sci(v.w * OZ1 * 1e-6)} = <b>${num(traceR(v.L, v.w), 'Ω')}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'You make a trace twice as wide. Its resistance…',
      options: ['halves', 'doubles', 'stays the same', 'falls to a quarter'],
      answer: 0,
      hint: 'R = ρL/A, and A = width × thickness.',
      why: 'Twice the width is twice the area A, so R = ρL/A halves.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ L: pick(rng, [100, 150]), w: pick(rng, [0.5, 0.25]) }),
      text: (v) => `A trace ${v.L} mm long and ${num(v.w)} mm wide is made in 2 oz copper, 0.070 mm thick instead of 0.035 mm. What is its resistance?`,
      answer: (v) => traceR(v.L, v.w, 2 * OZ1),
      unit: 'Ω',
      hint: 'Twice the thickness is twice the area.',
      solution: (v) => [`In 1 oz copper it would be ${num(traceR(v.L, v.w), 'Ω')}.`, `Twice as thick, so half that: <b>${num(traceR(v.L, v.w, 2 * OZ1), 'Ω')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ L: pick(rng, [100, 200]), I: pick(rng, [0.5, 2, 3]) }),
      text: (v) => `A 0.5 mm wide, ${v.L} mm long trace in 1 oz copper has a resistance of ${num(traceR(v.L, 0.5), 'Ω')}. It carries ${num(v.I, 'A')}. How much voltage does the trace drop?`,
      answer: (v) => v.I * traceR(v.L, 0.5),
      unit: 'V',
      hint: 'Ohm\'s law: V = I·R.',
      solution: (v) => [`V = I·R = ${num(v.I, 'A')} × ${num(traceR(v.L, 0.5), 'Ω')} = <b>${num(v.I * traceR(v.L, 0.5), 'V')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ R: pick(rng, [0.02, 0.1, 0.24]) }),
      text: (v) => `Make a 1 oz trace with a resistance of <b>${num(v.R, 'Ω')}</b> (within 5%), then press Check.`,
      sim: traceSim,
      goal: { check: (s, c, v) => Math.abs(s.R - v.R) <= 0.05 * v.R },
      hint: 'R = ρL/(w·t) works out to 0.48 mΩ × L/w, with L and w in mm. Choose a ratio L/w.',
      solution: (v) => {
        const [L, w] = { 0.02: [50, 1.2], 0.1: [100, 0.5], 0.24: [50, 0.1] }[v.R];
        return [`L/w = ${num(v.R)} Ω / 0.48 mΩ ≈ ${Math.round(v.R / 4.8e-4)}`, `For example L = <b>${L} mm</b>, w = <b>${num(w)} mm</b>: R = ${num(traceR(L, w), 'Ω')}`];
      },
    },
  ],
};

// ---- Lesson 3: from schematic to layout ----
const NETS = [[PADS.J1[0], PADS.R1[0]], [PADS.R1[1], PADS.D1[0]], [PADS.D1[1], [7.5, 1.5], PADS.J1[1]]];
const STAGES = ['1 · Schematic capture', '2 · Parts placed: the ratsnest shows the nets', '3 · Routing: trace 1 of 3', '4 · Routing: trace 2 of 3', '5 · Routing: trace 3 of 3', '6 · Design rule check: 0 errors'];

function schematicShapes() {
  const zig = [[3.6, 4.8], [3.85, 5.1], [4.2, 4.5], [4.55, 5.1], [4.9, 4.5], [5.25, 5.1], [5.6, 4.8]];
  return [
    { type: 'polyline', points: box(0.8, 1.8, 1.6, 4.2), tone: 'ink' },
    { type: 'text', at: [1.2, 4.2], text: 'J1', anchor: 'middle', dy: -6 },
    { type: 'text', at: [1.6, 3.6], text: '+', dx: -12, dy: 4 },
    { type: 'text', at: [1.6, 2.4], text: '−', dx: -12, dy: 4 },
    { type: 'polyline', points: [[1.6, 3.6], [3, 3.6], [3, 4.8], [3.6, 4.8]], tone: 'ink' },
    { type: 'polyline', points: zig, tone: 'ink', width: 2 },
    { type: 'text', at: [4.6, 5.1], text: 'R1', anchor: 'middle', dy: -6 },
    { type: 'polyline', points: [[5.6, 4.8], [7.5, 4.8], [7.5, 4.0]], tone: 'ink' },
    { type: 'area', points: [[7.1, 4.0], [7.9, 4.0], [7.5, 3.3]], tone: 'ink' },
    { type: 'line', from: [7.1, 3.3], to: [7.9, 3.3], tone: 'ink', width: 2 },
    { type: 'text', at: [7.9, 3.65], text: 'D1', dx: 8, dy: 4 },
    { type: 'polyline', points: [[7.5, 3.3], [7.5, 2.4], [1.6, 2.4]], tone: 'ink' },
  ];
}

function layoutScene(n) {
  const shapes = [];
  if (n === 0) shapes.push(...schematicShapes());
  else {
    const routed = Math.min(3, n - 1);
    shapes.push(...BOARD, ...SILK);
    NETS.forEach((points, k) => {
      if (k < routed) shapes.push({ type: 'polyline', points, tone: 'amber', width: 4 });
      else shapes.push({ type: 'line', from: points[0], to: points[points.length - 1], tone: 'muted', dash: true });
    });
    shapes.push(...padShapes('amber'));
    if (n === 5) shapes.push({ type: 'text', at: [5, 0.3], text: 'DRC: clearances and widths OK ✓', anchor: 'middle', dy: 16 });
  }
  shapes.push({ type: 'text', at: [0, 6.6], text: STAGES[n], dy: 4 });
  return { x: [0, 10], y: [-0.6, 6.8], aspect: 10 / 7.4, axes: null, grid: false, shapes };
}

const unrouted = (n) => (n <= 1 ? 3 : Math.max(0, 4 - n));

const schematicToLayout = {
  id: 'pcb-u1-l3',
  title: 'From schematic to layout',
  sources: [
    { title: PCB, where: '§3.3 Layout tools; §3.4 Production data files', url: PCB_URL },
    { title: PCB, where: '§3.5 Basic layout elements (nets and the ratsnest)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'PCB software splits the work in two. In <b>schematic capture</b> you draw the circuit in the abstract: symbols joined by wires. In <b>board layout</b> the same circuit becomes real parts with real sizes, placed on the board and joined by copper. Every set of terminals that are connected together is a <b>net</b>. Once the parts are placed, the layout editor draws each net that has no copper yet as a thin line, the <b>ratsnest</b>, showing where traces still have to go.',
    },
    {
      type: 'sim',
      text: 'Lay out a small board: a connector J1 powering an LED D1 through a resistor R1. Press ▶ Next step to go from the schematic to a routed board that passes its <b>design rule check</b>.',
      sim: {
        kind: 'scene',
        controls: [{ type: 'step', id: 'n', label: 'Design steps', value: 0, max: 5, button: '▶ Next step' }],
        compute: (c) => ({ left: unrouted(c.n) }),
        draw: (c) => layoutScene(c.n),
        readouts: [{ label: 'unrouted connections', unit: '', get: (s) => s.left }],
      },
      goal: { check: (s, c) => c.n === 5, done: 'Every net is copper and the design rule check found nothing wrong. Next the layout program exports the production files for the board shop.' },
    },
    {
      type: 'choice',
      text: 'In a layout editor, what do the thin ratsnest lines show?',
      options: ['connections from the schematic that still need copper', 'finished copper traces', 'where the board will be cut out', 'the silkscreen outlines'],
      answer: 0,
      hint: 'Watch what happened to them as each trace was routed.',
      why: 'The ratsnest joins terminals that belong to the same net. Each line disappears once a trace makes that connection in copper.',
    },
    {
      type: 'choice',
      text: 'What does design rule checking (DRC) check?',
      options: ['that the layout keeps minimum clearances and minimum trace widths', 'that the circuit does what you meant it to', 'that the parts are in stock', 'that the board is a nice colour'],
      answer: 0,
      hint: 'It checks the layout against manufacturing rules, not the circuit\'s purpose.',
      why: 'DRC tests the layout against rules such as minimum clearances (to avoid arcing and solder bridges) and minimum trace widths (so traces can carry their current).',
    },
    {
      type: 'choice',
      text: 'What are Gerber files?',
      options: ['the files a board shop builds from, usually one per layer, plus a drill file', 'the schematic drawing', 'the list of parts to buy', 'a simulation of the circuit'],
      answer: 0,
      hint: 'They are what you send to the manufacturer.',
      why: 'Gerber (RS-274X) files are text files describing every feature of the board, typically one file per layer (top copper, bottom copper, soldermask…), sent with a drill file.',
    },
    {
      type: 'choice',
      text: 'Which order does a board design follow?',
      options: [
        'schematic → place parts → route traces → DRC → Gerber files',
        'route traces → schematic → DRC → place parts → Gerber files',
        'Gerber files → schematic → place parts → route traces → DRC',
        'place parts → Gerber files → schematic → route traces → DRC',
      ],
      answer: 0,
      hint: 'You can\'t route a net before the schematic says what connects to what.',
      why: 'The schematic defines the nets, layout places parts and routes the nets in copper, DRC checks the result, and the Gerber files go to the board shop.',
    },
  ],
};

export default { id: 'pcb-u1', title: 'Board basics', lessons: [boardLayers, traceResistance, schematicToLayout] };
