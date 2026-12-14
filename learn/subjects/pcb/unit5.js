// PCB Design, Unit 5: manufacturing files. The Gerber file for each layer, the drill file
// that places every hole, and the bill of materials and placement file an assembler needs.
import { formatValue as num, article } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The free textbook this unit is checked against. Lesson text is our own wording.
const PCB = 'Kuphaldt, Printed Circuit Boards';
const PCB_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_pcb.pdf';

const NB = ' '; // a no-break space, so "3.2 mm" never wraps at phone width

// ---- The models ----
// One Gerber file per layer: copper, soldermask, solder paste and silkscreen on each outer
// side, and one copper file for each inner layer of an n-layer board.
export const gerberCount = (n) => 8 + (n - 2);
// Protel-style extensions: .g, then t (top) or b (bottom), then l (copper), s (soldermask),
// p (paste) or o (silkscreen).
export const protelExt = (side, kind) => `.g${side}${kind}`;

// Our 40 × 30 mm board's drill listing: each tool (drill size, in mm) and its hits (x, y in mm
// from the bottom-left corner), smallest drill first.
export const DRILLS = [
  { tool: 'T1', d: 0.4, hits: [[10, 8], [22, 20], [28, 8], [34, 22]] },
  { tool: 'T2', d: 0.8, hits: [[6, 24], [8, 24]] },
  { tool: 'T3', d: 1.0, hits: [[36, 12], [36, 16]] },
  { tool: 'T4', d: 3.2, hits: [[4, 4], [36, 26]] },
];
export function holeAt(x, y) {
  for (const t of DRILLS) if (t.hits.some(([hx, hy]) => hx === x && hy === y)) return { tool: t.tool, d: t.d };
  return null;
}

// An 8-pin chip: pins 1–4 down the left side, 5–8 up the right, 2 mm apart, rows 8 mm apart.
const PINS = [[-4, 3], [-4, 1], [-4, -1], [-4, -3], [4, -3], [4, -1], [4, 1], [4, 3]];
// Our placement file measures rotation counter-clockwise, in degrees.
const turn = ([dx, dy], rot) => {
  const k = ((rot / 90) % 4 + 4) % 4;
  return [[dx, dy], [-dy, dx], [-dx, -dy], [dy, -dx]][k];
};
export const padsAt = (x, y, rot) => PINS.map((p) => { const [dx, dy] = turn(p, rot); return [x + dx, y + dy]; });
// How the part placed at c sits on the footprint at row: pads that land on a pad, and pin 1 on pin 1.
export function placed(c, row) {
  const part = padsAt(c.x, c.y, c.rot), foot = padsAt(row.x, row.y, row.rot);
  const same = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
  return { onPads: part.filter((p) => foot.some((f) => same(p, f))).length, pin1: same(part[0], foot[0]) };
}

// ---- Drawing the board ----
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
const OUTLINE = [{ type: 'polyline', points: box(0, 0, 40, 30), tone: 'muted', width: 2 }];
const U1 = { x: 22, y: 14, rot: 90 };
// An SMD pad: a 1.2 × 0.8 mm rectangle (long across the chip's body).
const smd = ([x, y], along, tone, grow = 0) => {
  const a = 0.6 + grow, b = 0.4 + grow;
  return along ? { type: 'rect', from: [x - b, y - a], to: [x + b, y + a], tone } : { type: 'rect', from: [x - a, y - b], to: [x + a, y + b], tone };
};
const smdPads = () => [
  ...padsAt(U1.x, U1.y, U1.rot).map((p) => [p, true]),
  [[10.5, 14], false], [[13.5, 14], false], // R1
  [[28, 20.5], true], [[28, 23.5], true], // R2
  [[14, 20.5], true], [[14, 23.5], true], // C1
];
const TH = [[6, 24], [8, 24], [36, 12], [36, 16]]; // D1 and J1, plated through-holes
const VIAS = DRILLS[0].hits;
const MOUNT = DRILLS[3].hits;
const TOP_TRACES = [[[13.5, 14], [17, 14], [19, 10]], [[25, 18], [28, 20.5]], [[25, 10], [33, 10], [36, 12]], [[14, 20.5], [14, 18], [19, 18]], [[8, 24], [13, 24], [14, 23.5]]];
const BOTTOM_TRACES = [[[10, 8], [28, 8]], [[22, 20], [22, 26], [34, 26], [34, 22]], [[34, 22], [36, 16]]];

const LAYERS = {
  bcu: () => [
    ...BOTTOM_TRACES.map((points) => ({ type: 'polyline', points, tone: 'muted', width: 3 })),
    ...[...TH, ...VIAS].map((p) => ({ type: 'circle', at: p, r: 5, tone: 'muted' })),
  ],
  cu: () => [
    ...TOP_TRACES.map((points) => ({ type: 'polyline', points, tone: 'accent', width: 3 })),
    ...smdPads().map(([p, along]) => smd(p, along, 'accent')),
    ...[...TH, ...VIAS].map((p) => ({ type: 'circle', at: p, r: 5, tone: 'accent' })),
  ],
  mask: () => [ // the soldermask file holds the openings in the mask, a little larger than each pad
    ...smdPads().map(([p, along]) => smd(p, along, 'right', 0.3)),
    ...TH.map((p) => ({ type: 'circle', at: p, r: 7, tone: 'right', hollow: true })),
  ],
  paste: () => smdPads().map(([p, along]) => smd(p, along, 'amber')), // paste only where SMD parts sit
  silk: () => [
    { type: 'polyline', points: box(18.2, 11, 25.8, 17), tone: 'ink', width: 1.5 },
    { type: 'circle', at: [19.4, 12.2], r: 2.5, tone: 'ink' },
    { type: 'text', at: [22, 14], text: 'U1', anchor: 'middle', dy: 5 },
    { type: 'polyline', points: box(34.6, 10.4, 37.4, 17.6), tone: 'ink', width: 1.5 },
    { type: 'text', at: [36, 17.6], text: 'J1', anchor: 'middle', dy: -6 },
    { type: 'text', at: [7, 24], text: 'D1', anchor: 'middle', dy: -12 },
    { type: 'text', at: [12, 14], text: 'R1', anchor: 'middle', dy: -12 },
    { type: 'text', at: [28, 22], text: 'R2', dx: 8, dy: 5 },
    { type: 'text', at: [14, 22], text: 'C1', dx: 8, dy: 5 },
  ],
};
const ORDER = ['bcu', 'cu', 'mask', 'paste', 'silk'];
const boardScene = (shapes) => ({ x: [-1, 41], y: [-1, 31], aspect: 42 / 32, axes: null, shapes: [...OUTLINE, ...shapes] });

// ---- Lesson 1: Gerber layers ----
const layerSim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 'cu', label: 'Top copper', value: true },
    { type: 'toggle', id: 'mask', label: 'Top soldermask', value: true },
    { type: 'toggle', id: 'paste', label: 'Top solder paste', value: true },
    { type: 'toggle', id: 'silk', label: 'Top silkscreen', value: true },
    { type: 'toggle', id: 'bcu', label: 'Bottom copper', value: true },
  ],
  compute: (c) => ({ shown: ORDER.filter((k) => c[k]).length }),
  draw: (c) => boardScene([
    ...MOUNT.map((p) => ({ type: 'circle', at: p, r: 9, tone: 'muted', hollow: true })),
    ...ORDER.filter((k) => c[k]).flatMap((k) => LAYERS[k]()),
  ]),
  readouts: [{ label: 'files shown', get: (s) => s.shown }],
};

const LAYER_COUNTS = [4, 6, 8].map((n) => ({ n }));

const gerberLesson = {
  id: 'pcb-u5-l1',
  title: 'Gerber layers',
  sources: [
    { title: PCB, where: '§3.4 Production data files (RS-274X "Gerber" files, one per layer, human-readable ASCII; zipped and sent to the board maker; Gerber X2 metadata; the Protel filename extensions)', url: PCB_URL },
    { title: PCB, where: '§3.1 Introduction to PCBs (solder paste applied through metal stencils with cut-outs matching the pads)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `A finished layout has to leave the design software in a form a board maker's machines can use. The usual format is <b>RS-274X</b>, called <b>Gerber</b>. A Gerber file is plain readable text listing the position and size of every feature on <b>one layer</b>. So a board gets one file per layer: top copper, bottom copper, each soldermask, each silkscreen and so on. Together with a drill file they are zipped into one archive and sent off. A newer version, Gerber X2, adds labels saying which layer each file is.`,
    },
    {
      type: 'sim',
      text: `Each switch shows one Gerber file drawn on our board. The paste layer marks where solder paste goes before the surface-mount parts are placed. A metal stencil is cut to match it, with a hole for each of those pads. Show <b>only the file the stencil is cut from</b>.`,
      sim: layerSim,
      goal: { check: (s, c) => c.paste && !c.cu && !c.mask && !c.silk && !c.bcu, done: 'The paste file has a shape only for each surface-mount pad: none for the through-hole pads of D1 and J1, which are soldered another way. That is exactly the set of holes the stencil needs.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, LAYER_COUNTS),
      text: (v) => `${article(v.n) === 'an' ? 'An' : 'A'} ${v.n}-layer board has copper, soldermask, solder paste and silkscreen files for its front and its back, plus one copper file for each inner layer. How many Gerber files is that (not counting the drill file)?`,
      answer: (v) => gerberCount(v.n),
      unit: 'files',
      hint: 'Four files per outer side, then count the inner copper layers: a board with n copper layers has n − 2 inside.',
      solution: (v) => [`outer sides: 2 × 4 = 8`, `inner copper layers: ${v.n} − 2 = ${v.n - 2}`, `8 + ${v.n - 2} = <b>${gerberCount(v.n)} files</b>`],
    },
    {
      type: 'explain',
      text: `Gerber files usually end in <b>.gbr</b>. Many board makers also accept an older naming scheme from a layout program called Protel, where the extension alone says which layer a file is. It is <b>.g</b>, then <b>t</b> (top) or <b>b</b> (bottom), then <b>l</b> for copper, <b>s</b> soldermask, <b>p</b> paste or <b>o</b> silkscreen. So top copper is <code>.gtl</code> and bottom soldermask <code>.gbs</code>. Inner copper layers are just <code>.g1</code>, <code>.g2</code>, …`,
    },
    {
      type: 'text',
      text: 'Fill in the Protel extension for the <b>bottom silkscreen</b>: <code>.gb___</code>',
      accept: ['o'],
      caseSensitive: false,
      hint: 'Silkscreen is the one letter that isn\'t its own first letter: think "overlay".',
      why: '<code>.gbo</code>: g for Gerber, b for bottom, o for the silkscreen overlay.',
    },
    {
      type: 'choice',
      text: 'Why are there no soldermask or silkscreen files for a board\'s inner layers?',
      options: [
        'Inner layers are buried copper: mask and silkscreen only go on the outside surfaces',
        'The board maker draws them by hand',
        'Inner layers use the same files as the top',
        'Inner layers carry no signals',
      ],
      answer: 0,
      hint: 'Can you print on or solder to a layer inside the board?',
      why: 'An inner layer is sealed inside the stack. Nothing is soldered to it and nobody reads it, so it is only ever copper.',
    },
  ],
};

// ---- Lesson 2: drill files ----
const drillTable = `<table class="truth"><tr><th>tool</th><th>drill</th><th>hits (x, y) in mm</th></tr>${DRILLS.map((t) => `<tr><td>${t.tool}</td><td>${num(t.d)}${NB}mm</td><td>${t.hits.map(([x, y]) => `(${x}, ${y})`).join(' ')}</td></tr>`).join('')}</table>`;
const drillR = { 0.4: 3, 0.8: 4.5, 1: 5.5, 3.2: 9 };
const drillSim = {
  kind: 'scene',
  controls: [
    { id: 'x', label: 'bit x', min: 0, max: 40, step: 2, value: 20, unit: 'mm' },
    { id: 'y', label: 'bit y', min: 0, max: 30, step: 2, value: 14, unit: 'mm' },
  ],
  compute: (c) => ({ hole: holeAt(c.x, c.y) }),
  draw: (c, v, s) => boardScene([
    ...DRILLS.flatMap((t) => t.hits.map((p) => ({ type: 'circle', at: p, r: drillR[t.d], tone: 'muted' }))),
    { type: 'line', from: [c.x, -1], to: [c.x, 31], tone: 'wrong', width: 1, dash: true },
    { type: 'line', from: [-1, c.y], to: [41, c.y], tone: 'wrong', width: 1, dash: true },
    { type: 'circle', at: [c.x, c.y], r: 6, tone: s.hole ? 'right' : 'wrong', hollow: true },
  ]),
  readouts: [{ label: 'drill at the bit', unit: 'mm', get: (s) => (s.hole ? s.hole.d : 0) }],
};

const HOLE_COUNTS = [[2, 6, 10], [3, 4, 15], [1, 10, 22], [4, 0, 9]].map(([c, t, w]) => ({ c, t, w }));
const HITS = [['T1', 3], ['T2', 1], ['T3', 2], ['T1', 4]].map(([tool, n]) => ({ tool, n }));
const hitOf = (v) => DRILLS.find((t) => t.tool === v.tool).hits[v.n - 1];
const ordinal = (n) => ['first', 'second', 'third', 'fourth'][n - 1];

const drillLesson = {
  id: 'pcb-u5-l2',
  title: 'Drill files',
  sources: [
    { title: PCB, where: '§3.4 Production data files (the CNC drill file: x and y coordinates and drill size for component holes and vias; .drl and .txt extensions)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `Copper files show pads, but they don't drill anything. Holes come from a separate <b>drill file</b> for the board maker's computer-controlled drilling machine. For every hole it gives the <b>x, y position</b> and the <b>drill size</b>: component leads, vias and mounting holes alike. Drill files often end in <code>.drl</code> or <code>.txt</code>. Ours is laid out as a list of tools, each a drill size with the positions it drills (its "hits"), measured in mm from the board's bottom-left corner:${drillTable}`,
    },
    {
      type: 'sim',
      text: `Move the drill bit with the two sliders, reading positions from the listing:${drillTable}Put the bit over a hole that needs the <b>largest drill</b> in the file.`,
      sim: drillSim,
      goal: { check: (s) => s.hole?.d === 3.2, done: 'T4 is the 3.2 mm drill, used for the two mounting holes at (4, 4) and (36, 26). Screws go through those. The tiny 0.4 mm holes are vias, and the mid-size ones take component leads.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, HOLE_COUNTS),
      text: (v) => `A board has ${v.c} eight-pin through-hole chip${v.c > 1 ? 's' : ''}, ${v.t} two-lead through-hole parts and ${v.w} vias. How many holes does its drill file list?`,
      answer: (v) => 8 * v.c + 2 * v.t + v.w,
      unit: 'holes',
      hint: 'Every lead needs a hole, and so does every via.',
      solution: (v) => [`${v.c} × 8 + ${v.t} × 2 + ${v.w} = <b>${8 * v.c + 2 * v.t + v.w} holes</b>`],
    },
    {
      type: 'choice',
      text: 'The board maker asks what size the via holes are. Which file answers?',
      options: [
        'The drill file: it gives every hole\'s size and position',
        'The top copper Gerber file',
        'The silkscreen file',
        'The bill of materials',
      ],
      answer: 0,
      hint: 'Which file drives the drilling machine?',
      why: 'The copper files show the pads around holes, but the hole sizes and positions live in the drill file, tool by tool.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, HITS),
      text: (v) => `Put the bit on <b>tool ${v.tool}'s ${ordinal(v.n)} hit</b> in the listing, then press Check.${drillTable}`,
      sim: drillSim,
      goal: { check: (s, c, v) => c.x === hitOf(v)[0] && c.y === hitOf(v)[1] },
      hint: 'Find the tool\'s row, count along its hits, and set x and y to that pair.',
      solution: (v) => [`${v.tool}'s hits are ${DRILLS.find((t) => t.tool === v.tool).hits.map(([x, y]) => `(${x}, ${y})`).join(', ')}.`, `The ${ordinal(v.n)} is <b>(${hitOf(v).join(', ')})</b>.`],
    },
  ],
};

// ---- Lesson 3: assembly files ----
// Four short columns, so the table fits a phone: every part in our file sits on the top side.
const cplTable = (row) => `<table class="truth"><tr><th>ref</th><th>x</th><th>y</th><th>rotation</th></tr><tr><td>${row.ref}</td><td>${row.x}</td><td>${row.y}</td><td>${row.rot}°</td></tr></table>`;
const footprint = (row) => padsAt(row.x, row.y, row.rot).map((p, i) => smd(p, row.rot % 180 === 90, i === 0 ? 'amber' : 'accent', 0.2));
function partShapes(c) {
  const corners = [[-2.8, -3.8], [2.8, -3.8], [2.8, 3.8], [-2.8, 3.8], [-2.8, -3.8]].map((p) => { const [dx, dy] = turn(p, c.rot); return [c.x + dx, c.y + dy]; });
  const [dx, dy] = turn([-1.6, 2.6], c.rot);
  return [
    { type: 'polyline', points: corners, tone: 'ink', width: 2 },
    ...padsAt(c.x, c.y, c.rot).map((p) => ({ type: 'circle', at: p, r: 3, tone: 'right' })),
    { type: 'circle', at: [c.x + dx, c.y + dy], r: 3, tone: 'ink' },
  ];
}
const rowOf = (v) => (v && v.ref ? v : { ref: 'U1', ...U1 });
const placeSim = {
  kind: 'scene',
  controls: [
    { id: 'x', label: 'x', min: 0, max: 40, step: 2, value: 6, unit: 'mm' },
    { id: 'y', label: 'y', min: 0, max: 30, step: 2, value: 24, unit: 'mm' },
    { id: 'rot', label: 'rotation', min: 0, max: 270, step: 90, value: 0, unit: '°' },
  ],
  compute: (c, v) => placed(c, rowOf(v)),
  draw: (c, v) => boardScene([...footprint(rowOf(v)), ...partShapes(c)]),
  readouts: [{ label: 'pins on pads', get: (s) => s.onPads }],
};

const QTY = [[6, 25], [4, 40], [12, 15], [2, 120]].map(([per, boards]) => ({ per, boards }));
const PART_LISTS = [
  [['R1', '10 kΩ'], ['R2', '10 kΩ'], ['R3', '1 kΩ'], ['C1', '100 nF'], ['C2', '100 nF'], ['C3', '10 µF'], ['U1', 'the chip']],
  [['R1', '4.7 kΩ'], ['R2', '4.7 kΩ'], ['R3', '4.7 kΩ'], ['R4', '330 Ω'], ['C1', '1 µF'], ['D1', 'an LED']],
  [['R1', '220 Ω'], ['R2', '1 kΩ'], ['R3', '220 Ω'], ['R4', '1 kΩ'], ['C1', '100 nF'], ['C2', '22 pF'], ['C3', '22 pF'], ['C4', '100 nF']],
].map((parts) => ({ parts }));
const ROWS = [['U2', 10, 20, 0], ['U3', 30, 8, 180], ['U4', 12, 8, 270]].map(([ref, x, y, rot]) => ({ ref, x, y, rot }));

const assemblyLesson = {
  id: 'pcb-u5-l3',
  title: 'Assembly files (BOM & placement)',
  sources: [
    { title: PCB, where: '§3.4 Production data files (for assembly: Bill of Materials (BOM) and Component Placement (CPL) files as .xlsx or .csv; headings specific to each board manufacturer)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `Gerber and drill files are enough to make a bare board. If the board maker also assembles it, two more files go with them. The <b>bill of materials (BOM)</b> says which parts to buy: each part type, its value and how many. The <b>component placement (CPL)</b> file says where each part goes on the board. Both are spreadsheets, sent as <code>.csv</code> or <code>.xlsx</code>. Each manufacturer wants its own column headings, so check theirs before exporting.`,
    },
    {
      type: 'sim',
      text: `Here is U1's row of our placement file. It gives the centre of the part (x and y in mm) and its rotation (counter-clockwise, in our file); every part here goes on the top side:${cplTable({ ref: 'U1', ...U1 })}The amber pad on the footprint is pin 1. Place the chip as the row says, so that <b>every pin lands on its pad, pin 1 (the dot) on pin 1</b>.`,
      sim: placeSim,
      goal: { check: (s) => s.onPads === 8 && s.pin1, done: 'At (22, 14) and 90° every pin is on its own pad. At 270° all eight pins still land on pads, but pin 1 is on pin 5\'s pad. The chip would be soldered in back to front, which is why the rotation column matters.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, QTY),
      text: (v) => `Each board uses ${v.per} of one resistor, and you order ${v.boards} assembled boards. How many of that resistor must the BOM's total cover?`,
      answer: (v) => v.per * v.boards,
      unit: 'parts',
      hint: 'Parts per board times boards.',
      solution: (v) => [`${v.per} × ${v.boards} = <b>${v.per * v.boards}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PART_LISTS),
      text: (v) => `A BOM groups identical parts into one line, with their reference designators and a quantity. How many lines does it need for these parts? ${v.parts.map(([r, val]) => `${r}: ${val}`).join(', ')}.`,
      answer: (v) => new Set(v.parts.map(([, val]) => val)).size,
      unit: 'lines',
      hint: 'Count the different values, not the parts.',
      solution: (v) => {
        const groups = [...new Set(v.parts.map(([, val]) => val))].map((val) => `${val}: ${v.parts.filter(([, x]) => x === val).map(([r]) => r).join(', ')}`);
        return [groups.join('; '), `<b>${groups.length} lines</b>`];
      },
    },
    {
      type: 'choice',
      text: 'You only want bare boards, and you will solder the parts yourself. Which files does the board maker need?',
      options: [
        'The Gerber files and the drill file',
        'The BOM and placement files only',
        'All four: Gerber, drill, BOM and placement',
        'Only the top copper file',
      ],
      answer: 0,
      hint: 'Which files describe the board itself, and which describe the parts?',
      why: 'The Gerber and drill files hold everything needed to make the board. The BOM and placement files are about the parts, so they matter only when the maker assembles the board as well.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, ROWS),
      text: (v) => `Another chip, another row of the placement file:${cplTable(v)}Place it so <b>every pin is on its pad, pin 1 on pin 1</b>, then press Check.`,
      sim: placeSim,
      goal: { check: (s) => s.onPads === 8 && s.pin1 },
      hint: 'Set x and y to the row\'s centre, then turn the chip until its dot sits on the amber pad.',
      solution: (v) => [`x = ${v.x}${NB}mm, y = ${v.y}${NB}mm, rotation = <b>${v.rot}°</b>.`, 'Any other rotation leaves pin 1 off the amber pad, and some turns leave pins off the pads altogether.'],
    },
  ],
};

export default {
  id: 'pcb-u5',
  title: 'Manufacturing files',
  lessons: [gerberLesson, drillLesson, assemblyLesson],
};
