// Semiconductors, Unit 1: energy bands and the band gap; doping silicon N-type and P-type;
// the diode's current–voltage curve and the constant-drop model.
import { formatSI as fmt } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const FIORE = 'Fiore, Semiconductor Devices: Theory and Application';
const FIORE_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/';
const LIEC3 = 'Kuphaldt, Lessons In Electric Circuits, Vol. III (Semiconductors)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/';
const MODEL = 'Kuphaldt, Modular Electronics Learning Project: Semiconductor Fundamentals';

// ---- Lesson 1: bands and the band gap ----
// This sim's own dividing line between "semiconductor" and "insulator"; real materials have no sharp one.
const INSULATOR_GAP = 3;
const KINDS = {
  conductor: { name: 'Conductor', tone: 'right' },
  semiconductor: { name: 'Semiconductor', tone: 'amber' },
  insulator: { name: 'Insulator', tone: 'wrong' },
};
const classify = (g) => (g <= 0 ? 'conductor' : g <= INSULATOR_GAP ? 'semiconductor' : 'insulator');
const r2 = (x) => Math.round(x * 100) / 100;

function bandScene(g, { label = true } = {}) {
  const B = 1.2; // band thickness; the valence band runs 0–B
  const top = B + g; // bottom of the conduction band
  const shapes = [
    { type: 'arrow', from: [0.6, -0.4], to: [0.6, 9.4], tone: 'muted', width: 1.5 },
    { type: 'text', at: [0.85, 9.0], text: 'electron energy', tone: 'muted' },
    { type: 'rect', from: [2, 0], to: [7, B], tone: 'accent' },
    { type: 'text', at: [4.5, B / 2 - 0.2], text: 'valence band', anchor: 'middle' },
    { type: 'rect', from: [2, top], to: [7, top + B], tone: 'amber' },
    { type: 'text', at: [4.5, top + B / 2 - 0.2], text: 'conduction band', anchor: 'middle' },
  ];
  if (g > 0) {
    shapes.push(
      { type: 'arrow', from: [7.8, B], to: [7.8, top], tone: 'ink', width: 1.5 },
      { type: 'arrow', from: [7.8, top], to: [7.8, B], tone: 'ink', width: 1.5 },
      { type: 'text', at: [8.1, B + g / 2 - 0.2], text: `${r2(g)} eV`, tone: 'ink' },
    );
  } else {
    shapes.push({ type: 'text', at: [7.3, B - 0.2], text: 'overlap', tone: 'ink' });
  }
  if (label) {
    const k = KINDS[classify(g)];
    shapes.push({ type: 'text', at: [4.5, 10.3], text: k.name, anchor: 'middle', tone: k.tone });
  }
  return { x: [0, 10.5], y: [-0.6, 10.9], aspect: 1.1, axes: null, grid: false, shapes };
}
const gapSlider = (value) => [{ id: 'g', label: 'Band gap', min: -1, max: 6, step: 0.25, value, unit: 'eV' }];
const gapReadout = { label: 'Band gap', unit: 'eV', get: (s) => Math.max(0, s.g) };

const bands = {
  id: 'semi-u1-l1',
  title: 'Energy bands and the band gap',
  sources: [
    { title: FIORE, where: '§1.3 Crystals (energy bands, band gap, electrons and holes)', url: `${FIORE_URL}01%3A_Semiconductor_Fundamentals/1.3%3A_Crystals` },
    { title: LIEC3, where: 'ch. 2, “Band theory of solids”', url: `${LIEC_URL}SEMI_2.html` },
    { title: MODEL, where: 'LED note (silicon’s band gap vs. gallium arsenide’s)', url: 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_semi.pdf' },
  ],
  steps: [
    {
      type: 'explain',
      text: 'In a single atom an electron can only sit at certain energy levels. Pack billions of atoms into a crystal and those levels blur into <b>bands</b>. The <b>valence band</b> holds the electrons tied up in bonds; the <b>conduction band</b> above it is where an electron is free to wander. Between them is a forbidden zone, the <b>band gap</b>: the energy an electron needs to jump up and conduct.',
      figure: { kind: 'scene', draw: () => bandScene(1.5) },
    },
    {
      type: 'explain',
      text: `The size of the gap sorts materials. In a metal the bands <b>overlap</b>, so electrons move with almost no push: a <b>conductor</b>. A <b>semiconductor</b> has a narrow gap that some electrons can cross. An <b>insulator</b> has a wide gap that almost none cross. There’s no sharp line between the last two; this sim calls anything over ${INSULATOR_GAP} eV an insulator.`,
    },
    {
      type: 'sim',
      text: 'Shrink the gap until the bands <b>overlap</b>.',
      sim: { kind: 'scene', controls: gapSlider(1.5), compute: (c) => ({ g: c.g }), draw: (c) => bandScene(c.g), readouts: [gapReadout] },
      goal: { check: (s) => s.g <= 0, done: 'Overlapping bands leave electrons free to move: that’s a metal, a conductor.' },
    },
    {
      type: 'choice',
      gen: (rng) => ({ k: pick(rng, ['conductor', 'semiconductor', 'insulator']) }),
      text: (v) => ({
        conductor: 'A material’s valence and conduction bands <b>overlap</b>. What is it?',
        semiconductor: 'A material has a <b>narrow</b> gap: at room temperature, heat lifts a few electrons across it. What is it?',
        insulator: 'A material has a <b>wide</b> gap that almost no electron can cross. What is it?',
      })[v.k],
      options: ['A conductor', 'A semiconductor', 'An insulator'],
      answer: (v) => ['conductor', 'semiconductor', 'insulator'].indexOf(v.k),
      hint: 'Overlap, narrow gap, wide gap.',
      why: (v) => ({
        conductor: 'With no gap to cross, electrons move freely: a conductor.',
        semiconductor: 'A narrow gap that some electrons cross is the mark of a semiconductor.',
        insulator: 'A wide gap keeps electrons bound: an insulator.',
      })[v.k],
    },
    {
      type: 'choice',
      text: 'Warm up a piece of pure silicon. An electron gains enough energy to jump into the conduction band. What does it leave behind in the valence band?',
      options: ['A hole: an empty spot that acts as a positive charge', 'Nothing: the valence band refills at once', 'A proton', 'A second free electron'],
      answer: 0,
      hint: 'The bond it left is now missing an electron.',
      why: 'The empty spot is a <b>hole</b>. A neighbouring electron can drop into it, so the hole moves too, like a positive charge. In pure silicon, heat makes electrons and holes in equal numbers, and more of them the hotter it gets.',
    },
    {
      type: 'choice',
      text: 'LEDs that give off visible light are made from compound semiconductors such as gallium arsenide and its relatives, not silicon. Why not silicon?',
      options: ['Silicon’s gap is too small to give off visible light', 'Silicon’s gap is too large to conduct', 'Silicon is a metal', 'Silicon has no band gap'],
      answer: 0,
      hint: 'The light an LED gives off depends on the energy an electron loses falling across the gap.',
      why: 'The colour of an LED’s light is set by its band gap: the energy an electron gives up as it falls back across. Silicon’s gap is too small for visible light, so visible LEDs use materials with larger gaps.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ k: pick(rng, ['conductor', 'semiconductor', 'insulator']) }),
      text: (v) => `The label is hidden. Set the gap so this sim counts the material as ${v.k === 'insulator' ? 'an' : 'a'} <b>${v.k}</b>, then press Check.`,
      sim: {
        kind: 'scene',
        // Start in a different class from the target, so the task always needs a move.
        controls: (v) => gapSlider(v.k === 'conductor' ? 1.5 : -1),
        compute: (c) => ({ g: c.g }),
        draw: (c) => bandScene(c.g, { label: false }),
      },
      goal: { check: (s, c, v) => classify(s.g) === v.k },
      hint: `Overlap: conductor. Gap up to ${INSULATOR_GAP} eV: semiconductor. Wider: insulator.`,
      solution: (v) => [({
        conductor: 'Slide the gap down to 0 eV or below, so the bands overlap.',
        semiconductor: `Any gap above 0 and up to ${INSULATOR_GAP} eV.`,
        insulator: `Any gap above ${INSULATOR_GAP} eV.`,
      })[v.k]],
    },
  ],
};

// ---- Lesson 2: doping ----
// A 3×3 patch of crystal; the centre atom has 3, 4 or 5 valence electrons (boron, silicon, phosphorus).
const ATOM = { 3: 'B', 4: 'Si', 5: 'P' };
function latticeScene(n) {
  const shapes = [];
  const xs = [2, 5, 8], ys = [1.5, 4.5, 7.5];
  // Bonds between neighbours, each normally two shared electrons.
  for (const y of ys) for (let i = 0; i < 2; i += 1) shapes.push({ type: 'line', from: [xs[i] + 0.6, y], to: [xs[i + 1] - 0.6, y], tone: 'muted', width: 1.5 });
  for (const x of xs) for (let i = 0; i < 2; i += 1) shapes.push({ type: 'line', from: [x, ys[i] + 0.6], to: [x, ys[i + 1] - 0.6], tone: 'muted', width: 1.5 });
  const pair = (a, b, holeAt = -1) => [a, b].forEach((p, k) => shapes.push(
    k === holeAt ? { type: 'circle', at: p, r: 5, tone: 'wrong', hollow: true } : { type: 'circle', at: p, r: 4, tone: 'accent' },
  ));
  for (const y of ys) for (let i = 0; i < 2; i += 1) {
    const mx = (xs[i] + xs[i + 1]) / 2;
    const centreBond = y === 4.5 && i === 1; // the bond to the right of the centre atom
    pair([mx, y + 0.35], [mx, y - 0.35], centreBond && n === 3 ? 0 : -1);
  }
  for (const x of xs) for (let i = 0; i < 2; i += 1) {
    const my = (ys[i] + ys[i + 1]) / 2;
    pair([x - 0.35, my], [x + 0.35, my]);
  }
  for (const y of ys) for (const x of xs) {
    const centre = x === 5 && y === 4.5;
    shapes.push(
      { type: 'circle', at: [x, y], r: 15, tone: centre && n !== 4 ? 'amber' : 'muted', hollow: true },
      { type: 'text', at: [x, y - 0.22], text: centre ? ATOM[n] : 'Si', anchor: 'middle' },
    );
  }
  if (n === 5) {
    shapes.push(
      { type: 'circle', at: [6.5, 6], r: 5, tone: 'right' },
      { type: 'text', at: [5, -0.2], text: 'green: the spare electron, free to move', tone: 'right', anchor: 'middle' },
    );
  } else if (n === 3) {
    shapes.push({ type: 'text', at: [5, -0.2], text: 'red ring: a hole, a missing electron', tone: 'wrong', anchor: 'middle' });
  }
  return { x: [0.5, 9.5], y: [-0.7, 8.4], aspect: 1.1, axes: null, grid: false, shapes };
}
const dopeSlider = (value) => [{ id: 'n', label: 'Centre atom’s valence electrons', min: 3, max: 5, step: 1, value, unit: '' }];
const typeOf = (n) => (n === 5 ? 'N' : n === 3 ? 'P' : 'pure');
const DOPANTS = [
  { name: 'phosphorus', n: 5 }, { name: 'arsenic', n: 5 }, { name: 'antimony', n: 5 },
  { name: 'boron', n: 3 }, { name: 'gallium', n: 3 }, { name: 'indium', n: 3 },
];

const doping = {
  id: 'semi-u1-l2',
  title: 'Doping: N-type and P-type silicon',
  sources: [
    { title: FIORE, where: '§1.4 Doped Materials', url: `${FIORE_URL}01%3A_Semiconductor_Fundamentals/1.4%3A_Doped_Materials` },
    { title: LIEC3, where: 'ch. 2, “Electrons and holes”', url: `${LIEC_URL}SEMI_2.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A silicon atom has <b>4</b> electrons in its outer (valence) shell. In a crystal each atom shares one with each of its four neighbours, so every bond holds two electrons and none is left over. Pure silicon has very few free carriers, so it conducts poorly.',
      figure: { kind: 'scene', draw: () => latticeScene(4) },
    },
    {
      type: 'sim',
      text: '<b>Doping</b> swaps in a few atoms of another element. Replace the centre atom with <b>phosphorus</b>, which has 5 valence electrons.',
      sim: { kind: 'scene', controls: dopeSlider(4), compute: (c) => ({ n: c.n }), draw: (c) => latticeScene(c.n) },
      goal: { check: (s) => s.n === 5, done: 'Four of phosphorus’s electrons fill the four bonds. The fifth has no bond to sit in, so it is free to move through the crystal.' },
    },
    {
      type: 'choice',
      text: 'Silicon doped with phosphorus has extra free electrons. What type is it, and what are its <b>majority carriers</b>?',
      options: ['N-type; electrons', 'P-type; holes', 'N-type; holes', 'P-type; electrons'],
      answer: 0,
      hint: 'N for negative.',
      why: 'Extra electrons, which are negative, make <b>N-type</b> silicon. Electrons far outnumber the few heat-made holes, so they are the majority carriers.',
    },
    {
      type: 'sim',
      text: 'Now make the centre atom <b>boron</b>, with 3 valence electrons.',
      sim: { kind: 'scene', controls: dopeSlider(4), compute: (c) => ({ n: c.n }), draw: (c) => latticeScene(c.n) },
      goal: { check: (s) => s.n === 3, done: 'Boron can fill only three of its four bonds. The empty spot is a hole, which a neighbouring electron can hop into.' },
    },
    {
      type: 'choice',
      text: 'In <b>P-type</b> silicon, what are the majority carriers?',
      options: ['Holes, which act as positive charges', 'Free electrons', 'Protons', 'Boron atoms moving through the crystal'],
      answer: 0,
      hint: 'P for positive.',
      why: 'Each boron atom leaves a hole. Holes move as electrons hop into them, so they carry the current as positive charges. The dopant atoms themselves stay put in the crystal.',
    },
    {
      type: 'choice',
      gen: (rng) => ({ d: pick(rng, DOPANTS) }),
      text: (v) => `${v.d.name[0].toUpperCase()}${v.d.name.slice(1)} has ${v.d.n} valence electrons. Doping silicon with it makes which type?`,
      options: ['N-type', 'P-type', 'Neither: it stays pure'],
      answer: (v) => (v.d.n === 5 ? 0 : 1),
      hint: 'Compare with silicon’s 4.',
      why: (v) => (v.d.n === 5
        ? `${v.d.n} is one more than silicon’s 4, so each atom adds a free electron: N-type.`
        : `${v.d.n} is one fewer than silicon’s 4, so each atom leaves a hole: P-type.`),
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, ['N', 'P']) }),
      text: (v) => `Pick the centre atom that makes <b>${v.t}-type</b> silicon, then press Check.`,
      sim: { kind: 'scene', controls: dopeSlider(4), compute: (c) => ({ n: c.n }), draw: (c) => latticeScene(c.n) },
      goal: { check: (s, c, v) => typeOf(s.n) === v.t },
      hint: 'N-type needs a spare electron; P-type needs a missing one.',
      solution: (v) => [v.t === 'N' ? 'Five valence electrons (phosphorus): one too many for the bonds.' : 'Three valence electrons (boron): one too few for the bonds.'],
    },
  ],
};

// ---- Lesson 3: the diode's I–V curve ----
// The diode equation with LIEC's room-temperature thermal voltage (about 26 mV), a nonideality
// of 1 and a saturation current of 1e-14 A (the SPICE default it lists). That puts the knee near 0.7 V.
export const IS = 1e-14, VT = 0.026; // saturation current and thermal voltage (unit 2 reuses them)
const diodeI = (v) => IS * (Math.exp(v / VT) - 1);
const I_TOP = 22e-3; // the plot's current range, in amperes
function ivScene(v, { point = true } = {}) {
  const pts = [];
  for (let x = -0.2; x <= 0.8001; x += 0.005) {
    const i = diodeI(x);
    pts.push([x, i * 1000]);
    if (i > I_TOP) break;
  }
  const shapes = [{ type: 'polyline', points: pts, tone: 'accent' }];
  if (point) {
    const i = diodeI(v);
    if (i <= I_TOP) shapes.push({ type: 'circle', at: [v, i * 1000], tone: 'wrong' });
    else shapes.push({ type: 'text', at: [0.4, 19.5], text: 'off the top of the chart', tone: 'wrong', anchor: 'middle' });
  }
  return { x: [-0.2, 0.8], y: [-2, 22], aspect: 1.3, axes: { x: 'V', y: 'I (mA)' }, shapes };
}
const vSlider = (value) => [{ id: 'v', label: 'Voltage across the diode', min: -0.2, max: 0.8, step: 0.025, value, unit: 'V' }];
const iReadout = { label: 'Diode current', unit: 'A', get: (s) => s.i };
const BANDS = [[1, 3], [3, 8], [10, 20]]; // target current bands, mA

const ivCurve = {
  id: 'semi-u1-l3',
  title: 'The diode’s current–voltage curve',
  sources: [
    { title: LIEC3, where: 'ch. 3, “Introduction” (forward voltage, the diode equation, leakage) and “SPICE models” (default saturation current)', url: `${LIEC_URL}SEMI_3.html` },
    { title: FIORE, where: '§2.2 The PN Junction (knee voltage, reverse current)', url: `${FIORE_URL}02%3A_PN_Junctions_and_Diodes/2.2%3A_The_PN_Junction` },
    { title: FIORE, where: '§2.4 Diode Circuit Models (constant-drop approximation)', url: `${FIORE_URL}02%3A_PN_Junctions_and_Diodes/2.4%3A_Diode_Circuit_Models` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A diode is a P-N junction: P-type and N-type silicon side by side. Its current grows <b>exponentially</b> with the voltage across it, following the <b>diode equation</b>. On a graph the current stays near zero, then shoots up past a bend called the <b>knee</b>, roughly 0.7 V for silicon. (This sim uses a room-temperature thermal voltage of 26 mV and a saturation current of 10<sup>−14</sup> A.)',
      figure: { kind: 'scene', draw: () => ivScene(0, { point: false }) },
    },
    {
      type: 'sim',
      text: 'Raise the voltage until the diode carries between <b>1 and 20 mA</b>.',
      sim: {
        kind: 'scene',
        controls: vSlider(0),
        compute: (c) => ({ v: c.v, i: diodeI(c.v) }),
        draw: (c) => ivScene(c.v),
        readouts: [iReadout],
      },
      goal: { check: (s) => s.i >= 1e-3 && s.i <= 20e-3, done: 'Every extra 25 mV multiplies the current by about 2.6. That steep bend is the knee.' },
    },
    {
      type: 'choice',
      text: 'Now <b>reverse-bias</b> the diode: put the higher voltage on its cathode. What current flows?',
      options: [
        'A tiny leakage current, small enough to ignore in most circuits',
        'The same current as forward bias, but backwards',
        'A large current that grows with the voltage',
        'Exactly 0.7 V worth',
      ],
      answer: 0,
      hint: 'Look at the curve to the left of zero.',
      why: 'Reverse-biased, a diode blocks: only a very small leakage current gets through, until the voltage is high enough to break it down.',
    },
    {
      type: 'explain',
      text: 'Since the voltage across a conducting diode changes so little, circuits are usually worked with the <b>constant-drop model</b>: a conducting silicon diode drops a fixed <b>0.7 V</b>; a reverse-biased one is an open switch. With a source V<sub>S</sub> driving a resistor R and a forward-biased diode in series: <b>I = (V<sub>S</sub> − 0.7 V) / R</b>.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vs: pick(rng, [3, 5, 9, 12]), r: pick(rng, [470, 1000, 2200, 4700]) }),
      text: (v) => `A ${v.vs} V source drives a ${fmt(v.r, 'Ω')} resistor and a forward-biased silicon diode in series. Using the constant-drop model, what current flows?`,
      unit: 'A',
      answer: (v) => (v.vs - 0.7) / v.r,
      hint: 'The resistor gets whatever the diode’s 0.7 V doesn’t take.',
      solution: (v) => [`V<sub>R</sub> = ${v.vs} − 0.7 = ${r2(v.vs - 0.7)} V.`, `I = ${r2(v.vs - 0.7)} V / ${fmt(v.r, 'Ω')} = <b>${fmt((v.vs - 0.7) / v.r, 'A')}</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ b: pick(rng, [0, 1, 2]) }),
      text: (v) => `The readout is hidden. Set the voltage so the diode carries between <b>${BANDS[v.b][0]} and ${BANDS[v.b][1]} mA</b>, then press Check.`,
      sim: {
        kind: 'scene',
        controls: vSlider(0),
        compute: (c) => ({ v: c.v, i: diodeI(c.v) }),
        draw: (c) => ivScene(c.v),
      },
      goal: { check: (s, c, v) => s.i >= BANDS[v.b][0] / 1000 && s.i <= BANDS[v.b][1] / 1000 },
      hint: 'Read the curve: find where it crosses the band, then match the voltage.',
      solution: (v) => [`About ${['0.675', '0.7', '0.725'][v.b]} V gives ${fmt(diodeI([0.675, 0.7, 0.725][v.b]), 'A')}.`],
    },
  ],
};

export default {
  id: 'semi-u1',
  title: 'Inside a semiconductor',
  lessons: [bands, doping, ivCurve],
};
