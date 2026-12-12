// PCB Design, Unit 2: through-hole and surface-mount assembly, footprints, and the layers and
// thermal reliefs that make a board solderable.
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The textbook this unit is checked against. Lesson text is our own wording.
const PCB = 'Kuphaldt, Printed Circuit Boards';
const PCB_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_pcb.pdf';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;

// Centre of the first pad in a row to the centre of the last, for n pads at a given pitch.
export const rowLength = (n, pitch) => (n - 1) * pitch;

// ---- Lesson 1: through-hole and surface-mount ----
const copper = (points) => ({ type: 'polyline', points, tone: 'amber', width: 4 });
const solder = (points) => ({ type: 'area', points, tone: 'ink' });
const caption = (text) => ({ type: 'text', at: [5, 4.3], text, anchor: 'middle' });

const THT_HOLES = [3, 7];
const THT_STAGES = ['Plated holes, ringed by pads', 'Leads pushed through the holes', 'Underside dipped in molten solder', 'Solder wicks up: joints made'];
const SMD_STAGES = ['Flat pads, no holes', 'Paste printed through a stencil', 'Part placed on the paste', 'Reflowed: pulled into line'];

function thtShapes(n) {
  const shapes = [
    { type: 'rect', from: [1, 2], to: [2.82, 2.6], tone: 'muted' },
    { type: 'rect', from: [3.18, 2], to: [6.82, 2.6], tone: 'muted' },
    { type: 'rect', from: [7.18, 2], to: [9, 2.6], tone: 'muted' },
  ];
  for (const h of THT_HOLES) {
    // the pad on each face, joined by the plating down the hole wall
    shapes.push(copper([[h - 0.6, 2.6], [h - 0.18, 2.6], [h - 0.18, 2], [h - 0.6, 2]]));
    shapes.push(copper([[h + 0.6, 2.6], [h + 0.18, 2.6], [h + 0.18, 2], [h + 0.6, 2]]));
  }
  if (n >= 2 && n < 3) {
    shapes.push(solder([[0.5, 0.4], [0.5, 1.3], [2, 1.65], [3, 1.95], [4, 1.65], [5, 1.55], [6, 1.65], [7, 1.95], [8, 1.65], [9.5, 1.3], [9.5, 0.4]]));
    shapes.push({ type: 'text', at: [5, 0.8], text: 'molten solder', anchor: 'middle', tone: 'muted' });
  }
  if (n >= 3) {
    for (const h of THT_HOLES) {
      shapes.push(solder([[h - 0.6, 2.6], [h, 3.05], [h + 0.6, 2.6], [h + 0.18, 2.6], [h + 0.18, 2], [h + 0.6, 2], [h, 1.55], [h - 0.6, 2], [h - 0.18, 2], [h - 0.18, 2.6]]));
    }
  }
  if (n >= 1) {
    shapes.push({ type: 'rect', from: [4, 3.3], to: [6, 3.9], tone: 'accent' });
    shapes.push({ type: 'polyline', points: [[4, 3.6], [3, 3.6], [3, 1.4]], tone: 'muted', width: 3 });
    shapes.push({ type: 'polyline', points: [[6, 3.6], [7, 3.6], [7, 1.4]], tone: 'muted', width: 3 });
  }
  shapes.push(caption(THT_STAGES[n]));
  return shapes;
}

function smdShapes(n) {
  const off = n === 2 ? 0.35 : 0; // placed a little off; the molten solder pulls it back
  const shapes = [{ type: 'rect', from: [1, 2], to: [9, 2.6], tone: 'muted' }, copper([[3.3, 2.6], [4.2, 2.6]]), copper([[5.8, 2.6], [6.7, 2.6]])];
  if (n === 1) {
    for (const [a, b] of [[1.2, 3.3], [4.2, 5.8], [6.7, 8.8]]) shapes.push({ type: 'polyline', points: [[a, 2.95], [b, 2.95]], tone: 'muted', width: 4 });
    shapes.push({ type: 'text', at: [1.2, 2.95], text: 'stencil', tone: 'muted', dy: -10 });
  }
  if (n === 1 || n === 2) {
    shapes.push({ type: 'rect', from: [3.3, 2.65], to: [4.2, 2.85], tone: 'ink' });
    shapes.push({ type: 'rect', from: [5.8, 2.65], to: [6.7, 2.85], tone: 'ink' });
  }
  if (n === 3) {
    shapes.push(solder([[3.3, 2.65], [3.6, 3.35], [3.6, 2.65]]));
    shapes.push(solder([[6.7, 2.65], [6.4, 3.35], [6.4, 2.65]]));
  }
  if (n >= 2) {
    const y0 = n === 2 ? 2.85 : 2.65;
    shapes.push({ type: 'rect', from: [3.6 + off, y0], to: [6.4 + off, y0 + 0.6], tone: 'accent' });
    shapes.push({ type: 'rect', from: [3.6 + off, y0], to: [4 + off, y0 + 0.6], tone: 'ink' });
    shapes.push({ type: 'rect', from: [6 + off, y0], to: [6.4 + off, y0 + 0.6], tone: 'ink' });
  }
  shapes.push(caption(SMD_STAGES[n]));
  return shapes;
}

const assemblySim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 'smd', label: 'Surface-mount', value: false },
    { type: 'step', id: 'n', label: 'Assembly steps', value: 0, max: 3, button: '▶ Next step' },
  ],
  draw: (c) => ({ x: [0, 10], y: [0.2, 4.6], aspect: 10 / 4.4, axes: null, grid: false, shapes: c.smd ? smdShapes(c.n) : thtShapes(c.n) }),
};

const ASSEMBLY_TASKS = [
  { smd: false, n: 2, text: 'a through-hole board <b>with its underside in the molten solder</b>', solution: 'Surface-mount off, then two steps: leads in, then the molten solder.' },
  { smd: true, n: 1, text: 'a surface-mount board <b>just after the paste is printed</b>', solution: 'Surface-mount on, then one step: the stencil puts paste on the pads.' },
  { smd: true, n: 2, text: 'a surface-mount part <b>placed but not yet reflowed</b>', solution: 'Surface-mount on, then two steps: paste, then placing the part.' },
];

const thtSmd = {
  id: 'pcb-u2-l1',
  title: 'Through-hole and surface-mount',
  sources: [
    { title: PCB, where: '§3.1 Introduction to PCBs (through-hole and surface-mount parts, wave and reflow soldering)', url: PCB_URL },
    { title: PCB, where: '§1.2 Challenging concepts (vias versus through-hole pads)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Parts reach a board in two styles. <b>Through-hole</b> (THT) parts have wire leads that go through drilled holes; each hole is plated and ringed by a copper pad. A factory solders them by <b>wave soldering</b>: a conveyor carries the board so its underside just dips into molten solder, which wicks up through the holes and joins each lead to its pad. <b>Surface-mount</b> devices (SMDs) have metal terminals that sit on pads with no holes. They are <b>reflow soldered</b>: solder paste (powdered solder mixed with flux) is spread onto the pads through a metal <b>stencil</b>, the parts are placed on the paste, and the board goes through an oven that melts it. As the solder melts, its surface tension tends to pull each part into line with its pads.',
    },
    {
      type: 'sim',
      text: 'Step through each style of assembly. Finish with a <b>surface-mount</b> part <b>reflowed</b> onto its pads.',
      sim: assemblySim,
      goal: { check: (s, c) => c.smd && c.n === 3, done: 'The paste melted in the oven and pulled the part, placed a little off, back over its pads. A through-hole part can\'t drift like that: its leads are held in the holes.' },
    },
    {
      type: 'choice',
      text: 'A factory is soldering a board full of <b>through-hole</b> parts. Which process does it most likely use?',
      options: ['wave soldering', 'reflow soldering in an oven', 'printing paste through a stencil', 'no solder: the leads are pressed in'],
      answer: 0,
      hint: 'The solder has to get into the holes from underneath.',
      why: 'In wave soldering the board\'s underside is dipped just into molten solder, which wicks up the plated holes around each lead. Reflow, with paste and a stencil, is the surface-mount process.',
    },
    {
      type: 'choice',
      text: 'What is the metal stencil for in surface-mount assembly?',
      options: ['putting the right amount of solder paste exactly on each pad', 'holding the parts in place in the oven', 'printing the part labels', 'covering the traces so solder can\'t reach them'],
      answer: 0,
      hint: 'It has holes cut out exactly where the pads are.',
      why: 'The stencil\'s cut-outs line up with the pads, so paste is spread onto every pad and nowhere else. Good reflow joints depend on getting this right.',
    },
    {
      type: 'choice',
      text: 'A surface-mount resistor is placed slightly off its pads. What usually happens in the reflow oven?',
      options: ['the molten solder\'s surface tension pulls it into line', 'it is soldered where it sits, off-centre', 'the paste burns off and it falls away', 'the oven\'s air blows it back into place'],
      answer: 0,
      hint: 'Think about what liquid solder does to the metal it wets.',
      why: 'Molten solder pulls toward the pad and terminal it wets, and that tends to centre the part. Through-hole parts don\'t need this: their leads already fix them in place.',
    },
    {
      type: 'choice',
      text: 'A through-hole pad and a via are both plated holes. What is the difference?',
      options: ['a pad is for soldering a lead; a via only joins copper on different layers', 'a via is bigger, so it can take thicker leads', 'a via is only on the top layer', 'there is none: the two words mean the same thing'],
      answer: 0,
      hint: 'Does anything get soldered into a via?',
      why: 'A through-hole pad holds a part\'s lead and is soldered to it. A via just carries a trace from one layer to another, and nothing is soldered to it.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, ASSEMBLY_TASKS),
      text: (v) => `Show ${v.text}, then press Check.`,
      sim: assemblySim,
      goal: { check: (s, c, v) => c.smd === v.smd && c.n === v.n },
      hint: 'Choose the style with the switch, then count the steps. Reset goes back to the start.',
      solution: (v) => [v.solution],
    },
  ],
};

// ---- Lesson 2: footprints ----
const LEADS = 10; // mm between the demo part's leads

function footprintScene(s, L) {
  const fits = near(s, L, 1e-6);
  const px = [10 - s / 2, 10 + s / 2], lx = [10 - L / 2, 10 + L / 2];
  return {
    x: [0, 20], y: [0, 10], aspect: 2, axes: null, grid: false,
    shapes: [
      { type: 'rect', from: [0.5, 0.5], to: [19.5, 5.5], tone: 'muted' },
      ...px.flatMap((x) => [{ type: 'circle', at: [x, 3.5], r: 10, tone: 'amber' }, { type: 'circle', at: [x, 3.5], r: 4, tone: 'ink' }]),
      { type: 'line', from: [px[0], 1.6], to: [px[1], 1.6], tone: 'amber', width: 1.5 },
      { type: 'text', at: [10, 1.6], text: `pads ${num(s)} mm`, anchor: 'middle', tone: 'amber', dy: -6 },
      { type: 'rect', from: [lx[0] + 0.6, 6.4], to: [lx[1] - 0.6, 7.6], tone: 'accent' },
      { type: 'polyline', points: [[lx[0] + 0.6, 7], [lx[0], 7], [lx[0], 3.5]], tone: 'ink', width: 3 },
      { type: 'polyline', points: [[lx[1] - 0.6, 7], [lx[1], 7], [lx[1], 3.5]], tone: 'ink', width: 3 },
      { type: 'text', at: [10, 7], text: `leads ${num(L)} mm`, anchor: 'middle', dy: 5 },
      { type: 'text', at: [10, 9.8], text: fits ? 'the leads drop into the holes' : 'the leads miss the holes', anchor: 'middle', tone: fits ? 'right' : 'wrong', dy: 12 },
    ],
  };
}

const footprintSim = {
  kind: 'scene',
  controls: [{ id: 's', label: 'pad spacing', min: 5, max: 15, step: 0.5, value: 6, unit: 'mm' }],
  draw: (c, v) => footprintScene(c.s, v?.lead ?? LEADS),
};

const PITCHES = [
  { p: 2.54, what: 'a DIP chip, whose pins are 100 mils (2.54 mm) apart' },
  { p: 2.0, what: 'a connector with a 2.0 mm pitch' },
];

const footprints = {
  id: 'pcb-u2-l2',
  title: 'Footprints',
  sources: [
    { title: PCB, where: '§4.4.3 Installing new schematic symbols and layout footprints', url: PCB_URL },
    { title: PCB, where: '§3.9 KiCad design example (assigning footprints); §3.5 Basic layout elements (specifying dimensions and units)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Every part lives twice in a PCB program. In the schematic it is a <b>symbol</b>: pin numbers and functions, drawn to be easy to read. On the board it is a <b>footprint</b>: the pads (and holes, for through-hole parts) it will be soldered to, at their real sizes and spacing, with an outline for the silkscreen. One symbol can have many footprints: the same resistor comes in through-hole and surface-mount packages. Some library parts come with a footprint already; for a generic one you choose it yourself, and it has to match the part you will actually solder, so you need its real terminal spacing from the datasheet.',
    },
    {
      type: 'sim',
      text: 'This part\'s leads are 10 mm apart. Set the footprint\'s pad spacing so they <b>drop into the holes</b>.',
      sim: footprintSim,
      goal: { check: (s, c) => near(c.s, LEADS, 1e-6), done: 'Pads 10 mm apart, leads 10 mm apart: the part fits. Get a footprint wrong and the board comes back from the factory with holes that the real part can\'t reach.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [4, 6, 8]), ...pick(rng, PITCHES) }),
      text: (v) => `A row of <b>${v.n}</b> pads is laid out for ${v.what}. How far is it from the centre of the first pad in the row to the centre of the last?`,
      answer: (v) => rowLength(v.n, v.p),
      unit: 'mm',
      hint: 'Count the gaps, not the pads.',
      solution: (v) => [`${v.n} pads have ${v.n - 1} gaps between them.`, `${v.n - 1} × ${v.p} mm = <b>${num(rowLength(v.n, v.p), 'mm')}</b>`],
    },
    {
      type: 'choice',
      text: 'A generic resistor in your schematic has no footprint yet. What do you need to know to choose one?',
      options: ['the real part\'s terminal spacing and package', 'only its resistance', 'only its tolerance', 'nothing: any resistor footprint fits any resistor'],
      answer: 0,
      hint: 'The footprint sets where the pads go.',
      why: 'The footprint places the pads, so it has to match the terminals of the part you will really solder. A datasheet gives those dimensions.',
    },
    {
      type: 'choice',
      text: 'One resistor symbol offers two footprints: through-hole and surface-mount. Which should you pick?',
      options: ['the one that matches the part you\'ll actually solder', 'always through-hole: it is stronger', 'always surface-mount: it is smaller', 'either: the factory adjusts the pads to fit'],
      answer: 0,
      hint: 'The symbol is the same either way. What differs?',
      why: 'The symbol only describes the pins and what they do. The footprint fixes pad size and spacing, so it has to match the package you buy.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ lead: pick(rng, [7.5, 12.5]) }),
      text: (v) => `A different part's leads are <b>${v.lead} mm</b> apart. Set the pad spacing to fit it, then press Check.`,
      sim: footprintSim,
      goal: { check: (s, c, v) => near(c.s, v.lead, 1e-6) },
      hint: 'The pads go exactly where the leads land.',
      solution: (v) => [`Pad spacing = lead spacing = <b>${v.lead} mm</b>.`],
    },
  ],
};

// ---- Lesson 3: soldermask, silkscreen and thermal reliefs ----
const MELT_STEPS = 6;
const heatOf = (relief, n) => (relief ? n / MELT_STEPS : n / (2 * MELT_STEPS));

function reliefScene(relief, n) {
  const heat = heatOf(relief, n), melted = heat >= 1 - 1e-9;
  const pad = [5, 3];
  const shapes = [{ type: 'rect', from: [0.3, 0.3], to: [9.7, 5.7], tone: 'amber' }];
  if (relief) {
    shapes.push({ type: 'circle', at: pad, r: 34, tone: 'amber', hollow: true }); // the clearance gap
    for (const [dx, dy] of [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) shapes.push(copper([pad, [pad[0] + dx, pad[1] + dy]]));
  }
  shapes.push({ type: 'circle', at: pad, r: 17, tone: 'amber' });
  shapes.push(melted ? { type: 'circle', at: pad, r: 15, tone: 'ink' } : { type: 'circle', at: pad, r: 5, tone: 'ink' });
  if (n >= 1) shapes.push({ type: 'line', from: [8.6, 5.4], to: [5.6, 3.4], tone: 'muted', width: 7 });
  // the heat bar: no temperatures, just how close the pad is to melting the solder
  shapes.push({ type: 'rect', from: [11, 1.2], to: [12, 1.2 + 3.8 * heat], tone: 'wrong' });
  shapes.push({ type: 'polyline', points: [[11, 1.2], [11, 5], [12, 5], [12, 1.2], [11, 1.2]], tone: 'muted', width: 1.5 });
  shapes.push({ type: 'line', from: [10.6, 5], to: [12.4, 5], tone: 'wrong', width: 2 });
  shapes.push({ type: 'text', at: [11.5, 5], text: 'melts', anchor: 'middle', tone: 'wrong', dy: -6 });
  shapes.push({ type: 'text', at: [11.5, 1.2], text: 'heat', anchor: 'middle', tone: 'muted', dy: 16 });
  if (melted) shapes.push({ type: 'text', at: [5, 0.3], text: 'joint made', anchor: 'middle', tone: 'right', dy: -6 });
  else if (n === MELT_STEPS) shapes.push({ type: 'text', at: [5, 0.3], text: 'the fill soaks up the heat', anchor: 'middle', tone: 'wrong', dy: -6 });
  return { x: [0, 13], y: [0, 6], aspect: 13 / 6, axes: null, grid: false, shapes };
}

const reliefSim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 'relief', label: 'Thermal relief', value: false },
    { type: 'step', id: 'n', label: 'Heating', value: 0, max: MELT_STEPS, button: '▶ Heat with the iron' },
  ],
  compute: (c) => ({ melted: heatOf(c.relief, c.n) >= 1 - 1e-9 }),
  draw: (c) => reliefScene(c.relief, c.n),
};

// A small board, for showing which layers are on.
const LPADS = [[2.5, 4], [5, 4], [7.5, 4], [7.5, 2]];
const LVIA = [4, 2];
function layersScene(c) {
  const shapes = [{ type: 'rect', from: [0.5, 0.3], to: [9.5, 5.7], tone: 'muted' }];
  const pads = LPADS.flatMap((p) => [{ type: 'circle', at: p, r: 8, tone: 'amber' }, { type: 'circle', at: p, r: 3, tone: 'ink' }]);
  if (c.copper) {
    shapes.push(copper([[0.5, 4], [2.5, 4]]), copper([[5, 4], [7.5, 4]]), copper([[7.5, 2], LVIA]));
    shapes.push({ type: 'circle', at: LVIA, r: 5, tone: 'amber' }, { type: 'circle', at: LVIA, r: 2, tone: 'ink' });
    shapes.push(...pads);
  }
  if (c.mask) {
    shapes.push({ type: 'rect', from: [0.5, 0.3], to: [9.5, 5.7], tone: 'right' });
    if (c.copper) shapes.push(...pads); // the mask leaves the pads bare, but covers the via
  }
  if (c.silk) {
    shapes.push({ type: 'polyline', points: [[2.05, 3.55], [5.45, 3.55], [5.45, 4.45], [2.05, 4.45], [2.05, 3.55]], tone: 'ink', width: 1.5 });
    shapes.push({ type: 'text', at: [3.75, 4.45], text: 'R1', anchor: 'middle', dy: -6 });
    shapes.push({ type: 'polyline', points: [[7.05, 1.55], [7.95, 1.55], [7.95, 4.45], [7.05, 4.45], [7.05, 1.55]], tone: 'ink', width: 1.5 });
    shapes.push({ type: 'text', at: [7.95, 3], text: 'D1', dx: 6, dy: 5 });
  }
  return { x: [0, 10], y: [0, 6], aspect: 10 / 6, axes: null, grid: false, shapes };
}

const layersSim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 'copper', label: 'Copper', value: true },
    { type: 'toggle', id: 'mask', label: 'Soldermask', value: false },
    { type: 'toggle', id: 'silk', label: 'Silkscreen', value: true },
  ],
  draw: (c) => layersScene(c),
};

const LAYER_TASKS = [
  { on: { copper: true, mask: false, silk: false }, text: 'just after etching: <b>bare copper</b> with nothing over it', solution: 'Copper on, soldermask and silkscreen off.' },
  { on: { copper: true, mask: true, silk: false }, text: 'with its <b>soldermask on</b>, before the labels are printed', solution: 'Copper and soldermask on, silkscreen off.' },
  { on: { copper: true, mask: true, silk: true }, text: '<b>finished</b>, with its labels printed', solution: 'All three on: copper, then soldermask over it, then silkscreen on top.' },
];

const maskSilkRelief = {
  id: 'pcb-u2-l3',
  title: 'Soldermask, silkscreen and thermal reliefs',
  sources: [
    { title: PCB, where: '§3.2 PCB construction (soldermask, silkscreen); §1.2 Challenging concepts (vias versus pads)', url: PCB_URL },
    { title: PCB, where: '§3.5 Basic layout elements (copper fills, the heat-sink effect, thermal reliefs; designators R1, D1, J1)', url: PCB_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Two layers go over the copper. <b>Soldermask</b> is an epoxy coating over everything except the pads, so solder can\'t bridge between traces; it also covers the vias, since nothing is soldered to them. <b>Silkscreen</b> is ink printed on top: part outlines and <b>designators</b>, a letter for the kind of part plus a number, like R1 for a resistor, C1 for a capacitor and D1 for a diode or LED. Boards often also have a <b>copper fill</b>, a large area of copper, often used as the ground conductor. A pad joined solidly to a fill is hard to solder by hand: the fill acts as a heat sink and draws the iron\'s heat away. A <b>thermal relief</b> joins the pad to the fill with a few thin spokes across a small gap, so the pad can get hot enough.',
      figure: { kind: 'scene', draw: () => layersScene({ copper: true, mask: true, silk: true }) },
    },
    {
      type: 'sim',
      text: 'A pad sits in a ground fill. Heat it with the iron until the solder <b>melts</b>. Use the thermal-relief switch if you need it, and Reset to start again.',
      sim: reliefSim,
      goal: { check: (s) => s.melted, done: 'The spokes let only a little heat leak into the fill, so the pad got hot enough to melt the solder. Joined solidly, the fill drained the heat away. In a wave or reflow machine the whole board is heated, so this matters most when a person solders or repairs the board by hand.' },
    },
    {
      type: 'choice',
      text: 'Soldermask also helps when a surface-mount board is reflowed. How?',
      options: ['it keeps the molten paste from flowing onto copper where it doesn\'t belong', 'it melts with the paste and glues the parts down', 'it carries heat into the pads', 'it marks where each part goes'],
      answer: 0,
      hint: 'The mask covers everything but the pads.',
      why: 'Molten solder wets bare copper, not mask. With everything but the pads masked, each blob of paste stays on its own pad.',
    },
    {
      type: 'choice',
      text: 'The soldermask covers the vias completely but leaves the pads bare. Why?',
      options: ['nothing is soldered to a via, but a pad needs bare copper for the solder to bond to', 'vias carry more current, so they need insulation', 'the mask can\'t reach the pads', 'pads are made of a metal the mask won\'t stick to'],
      answer: 0,
      hint: 'Which of the two gets solder on it?',
      why: 'A via only links copper layers, so it is safest covered. A pad is where a part\'s terminal is soldered, so it must stay bare.',
    },
    {
      type: 'choice',
      text: 'Which designator is an LED on the silkscreen most likely to have?',
      options: ['D1', 'C1', 'R1', 'J1'],
      answer: 0,
      hint: 'LED stands for light-emitting diode.',
      why: 'An LED is a light-emitting diode, so it gets D. R is for resistors, C for capacitors and J for connectors, as on unit 1\'s board.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, LAYER_TASKS),
      text: (v) => `Show the board ${v.text}, then press Check.`,
      sim: layersSim,
      goal: { check: (s, c, v) => Object.keys(v.on).every((k) => c[k] === v.on[k]) },
      hint: 'The layers are made in order: copper, then soldermask, then silkscreen.',
      solution: (v) => [v.solution],
    },
  ],
};

export default { id: 'pcb-u2', title: 'Footprints & parts', lessons: [thtSmd, footprints, maskSilkRelief] };
