// Semiconductors, Unit 2: the depletion region; forward bias, reverse bias and breakdown;
// the Zener regulator.
import { formatSI as fmt, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { IS, VT } from './unit1.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const FIORE = 'Fiore, Semiconductor Devices: Theory and Application';
const FIORE_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/';
const FIORE_22 = `${FIORE_URL}02%3A_PN_Junctions_and_Diodes/2.2%3A_The_PN_Junction`;
const FIORE_25 = `${FIORE_URL}02%3A_PN_Junctions_and_Diodes/2.5%3A_Other_Types_of_Diodes`;
const LIEC3 = 'Kuphaldt, Lessons In Electric Circuits, Vol. III (Semiconductors)';
const SEMI3_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI_3.html';

const BARRIER = 0.7; // silicon

// ---- Lesson 1: the depletion region ----
// Columns of carriers: holes on the P side, free electrons on the N side, the junction at x = 5.
// Each step empties one more column on each side, leaving fixed ions behind.
const P_COLS = [1.1, 1.7, 2.3, 2.9, 3.5, 4.1, 4.7], N_COLS = [5.3, 5.9, 6.5, 7.1, 7.7, 8.3, 8.9], ROWS = [1.8, 3, 4.2];
const STEPS = 3;
const halfWidth = (n) => (n === 0 ? 0 : 0.6 * n - 0.25);
function junctionScene(n) {
  const w = halfWidth(n);
  const shapes = [
    { type: 'rect', from: [0.6, 1.1], to: [5, 4.9], tone: 'wrong' },
    { type: 'rect', from: [5, 1.1], to: [9.4, 4.9], tone: 'accent' },
    { type: 'text', at: [2.8, 5.35], text: 'P (holes)', anchor: 'middle', tone: 'wrong' },
    { type: 'text', at: [7.2, 5.35], text: 'N (free electrons)', anchor: 'middle', tone: 'accent' },
  ];
  if (w > 0) {
    shapes.push(
      { type: 'rect', from: [5 - w, 1.1], to: [5 + w, 4.9], tone: 'amber' },
      { type: 'text', at: [5, 0.35], text: 'depletion region', anchor: 'middle', tone: 'amber' },
    );
  }
  for (const y of ROWS) {
    for (const x of P_COLS) {
      shapes.push(5 - x < w ? { type: 'text', at: [x, y - 0.2], text: '−', anchor: 'middle', tone: 'muted' } : { type: 'circle', at: [x, y], r: 5, tone: 'wrong', hollow: true });
    }
    for (const x of N_COLS) {
      shapes.push(x - 5 < w ? { type: 'text', at: [x, y - 0.2], text: '+', anchor: 'middle', tone: 'muted' } : { type: 'circle', at: [x, y], r: 4, tone: 'accent' });
    }
  }
  return { x: [0.4, 9.6], y: [0, 5.8], aspect: 1.6, axes: null, grid: false, shapes };
}
const crossSim = {
  kind: 'scene',
  controls: [{ type: 'step', id: 'n', label: 'Carriers crossed', value: 0, max: STEPS, button: '▶ Let carriers cross' }],
  compute: (c) => ({ barrier: (BARRIER * c.n) / STEPS }),
  draw: (c) => junctionScene(c.n),
  readouts: [{ label: 'Barrier potential', unit: 'V', get: (s) => s.barrier }],
};
const MATERIALS = [['silicon', 0.7], ['germanium', 0.3]];

const depletion = {
  id: 'semi-u2-l1',
  title: 'The depletion region',
  sources: [{ title: FIORE, where: '§2.2 The PN Junction', url: FIORE_22 }],
  steps: [
    {
      type: 'explain',
      text: 'Make one crystal of silicon that is <b>P-type</b> (holes are its majority carriers) at one end and <b>N-type</b> (free electrons) at the other. Two separate pieces pressed together won’t do: the junction is formed inside a single crystal when the part is made. Near the junction, free electrons from the N side fall into holes on the P side. That leaves a thin <b>depletion region</b> with no free carriers, only fixed charged atoms (− on the P side, + on the N side).',
      figure: { kind: 'scene', draw: () => junctionScene(STEPS) },
    },
    {
      type: 'sim',
      text: 'The junction has just been formed. Let carriers cross until the region stops growing.',
      sim: crossSim,
      goal: { check: (s, c) => c.n === STEPS, done: 'The charged region now builds a voltage, the <b>barrier potential</b>, that stops any more electrons crossing: about 0.7 V for silicon.' },
    },
    {
      type: 'choice',
      text: 'What is in the depletion region?',
      options: ['Fixed charged atoms, but no free electrons or holes', 'Extra free electrons', 'Extra holes', 'Nothing at all: it’s a gap in the crystal'],
      answer: 0,
      hint: 'The carriers there met and cancelled out.',
      why: 'Electrons filled the holes, so the region is empty of free carriers, which is where its name comes from. The atoms stay, now charged.',
    },
    {
      type: 'choice',
      text: 'Which junction has the <b>biggest</b> barrier potential?',
      options: ['An LED’s (about 1.5 to 3 V)', 'Silicon (about 0.7 V)', 'Germanium (about 0.3 V)', 'They are all the same'],
      answer: 0,
      hint: 'The barrier depends on the material.',
      why: 'Germanium’s barrier is about 0.3 V and silicon’s about 0.7 V. LEDs, made of other compounds, need about 1.5 to 3 V depending on colour.',
    },
    {
      type: 'explain',
      text: 'To push current across, an outside voltage has to overcome the barrier first. That is why a silicon diode needs about <b>0.7 V</b> before it conducts, and keeps about 0.7 V while it does.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ N: pick(rng, [2, 3, 4]), m: pick(rng, MATERIALS) }),
      text: (v) => `${v.N} conducting ${v.m[0]} diodes are in series. About how much voltage do they drop altogether?`,
      answer: (v) => v.N * v.m[1],
      unit: 'V',
      hint: 'Each diode drops its barrier potential.',
      solution: (v) => [`Each ${v.m[0]} diode drops about ${fmt(v.m[1], 'V')}.`, `${v.N} × ${fmt(v.m[1], 'V')} = <b>${fmt(v.N * v.m[1], 'V')}</b>`],
    },
  ],
};

// ---- Lesson 2: bias and breakdown ----
const VBR = 6.8, RZ = 10; // breakdown voltage and the steepness of the breakdown line
// Junction current: the diode equation, plus a steep line past breakdown.
export const junctionI = (v) => (v <= -VBR + 1e-9 ? -IS - (-v - VBR) / RZ : IS * (Math.exp(v / VT) - 1));
const I_MAX = 0.35; // the plot's range, in amperes
function biasScene(v) {
  const pts = [];
  for (let k = 0; k <= 1100; k += 1) {
    const x = -10 + k * 0.01;
    const i = junctionI(x);
    pts.push([x, i * 1000]);
    if (i > I_MAX) break;
  }
  // The junction drawn above the curve: its depletion region widens with reverse bias.
  const w = v >= BARRIER ? 0 : Math.min(2.7, 0.65 * Math.sqrt((BARRIER - v) / BARRIER));
  const i = junctionI(v);
  const shapes = [
    { type: 'rect', from: [-9.5, 250], to: [-6.5, 335], tone: 'wrong' },
    { type: 'rect', from: [-6.5, 250], to: [-3.5, 335], tone: 'accent' },
    { type: 'text', at: [-9.1, 280], text: 'P', anchor: 'middle', tone: 'wrong' },
    { type: 'text', at: [-3.9, 280], text: 'N', anchor: 'middle', tone: 'accent' },
    { type: 'polyline', points: pts, tone: 'accent' },
  ];
  if (w > 0) shapes.push({ type: 'rect', from: [-6.5 - w, 250], to: [-6.5 + w, 335], tone: 'amber' });
  shapes.push({ type: 'text', at: [-6.5, 205], text: w > 0 ? 'depletion region' : 'region collapsed', anchor: 'middle', tone: 'amber' });
  if (Math.abs(i) <= I_MAX) shapes.push({ type: 'circle', at: [v, i * 1000], tone: 'wrong' });
  return { x: [-10, 1.8], y: [-360, 360], aspect: 1.2, axes: { x: 'V', y: 'I (mA)' }, shapes };
}
const biasSlider = [{ id: 'v', label: 'Bias voltage', min: -10, max: 0.8, step: 0.4, value: 0, unit: 'V' }];
const biasSim = {
  kind: 'scene',
  controls: biasSlider,
  compute: (c) => ({ i: junctionI(c.v) }),
  draw: (c) => biasScene(c.v),
  readouts: [{ label: 'Current', unit: 'A', get: (s) => s.i }],
};

const bias = {
  id: 'semi-u2-l2',
  title: 'Bias and breakdown',
  sources: [
    { title: FIORE, where: '§2.2 The PN Junction', url: FIORE_22 },
    { title: LIEC3, where: 'ch. 3, “Introduction”', url: SEMI3_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Forward bias</b> (P side more positive) pushes carriers toward the junction and makes the depletion region thinner; once the barrier is overcome, it collapses and current rises steeply. <b>Reverse bias</b> pulls carriers away and widens the region, so almost no current flows: ideally an open circuit. Push the reverse voltage far enough, though, and the junction <b>breaks down</b> and conducts. (The region’s width is drawn to show the trend, not to scale.)',
      figure: { kind: 'scene', draw: () => biasScene(0) },
    },
    {
      type: 'sim',
      text: 'This diode breaks down at 6.8 V. Forward-bias it until at least <b>1 mA</b> flows, and watch the depletion region.',
      sim: biasSim,
      goal: { check: (s) => s.i >= 1e-3, done: 'Past about 0.7 V the barrier is overcome, the region collapses and the current shoots up.' },
    },
    {
      type: 'choice',
      text: 'What does <b>reverse</b> bias do, before breakdown?',
      options: ['Widens the depletion region, so almost no current flows', 'Narrows the region and lets current flow', 'Removes the barrier', 'Turns the P side into N'],
      answer: 0,
      hint: 'Try a negative bias in the sim and look at the region.',
      why: 'Reverse bias pulls the carriers away from the junction, so the depletion region grows and only a tiny current flows.',
    },
    {
      type: 'sim-task',
      text: 'Now push the diode into <b>breakdown</b>: make at least <b>20 mA</b> flow the reverse way, then press Check.',
      sim: biasSim,
      goal: { check: (s) => s.i <= -0.02 },
      hint: 'Breakdown starts at −6.8 V. Go a little further.',
      solution: ['At −7.2 V the diode is 0.4 V past breakdown and carries <b>40 mA</b> in reverse.'],
    },
    {
      type: 'choice',
      text: 'In a heavily doped junction that breaks down below about 5 or 6 V, what causes the breakdown?',
      options: ['The Zener effect', 'Avalanche', 'The barrier potential', 'Doping wears off'],
      answer: 0,
      hint: 'One of the two breakdown effects is named after a person.',
      why: 'Below about 5 to 6 V, in heavily doped junctions, the Zener effect causes breakdown. At higher voltages, avalanche takes over.',
    },
    {
      type: 'choice',
      text: 'Should an ordinary rectifier diode be run in breakdown?',
      options: ['No: only Zener diodes are made for it', 'Yes: that is its normal mode', 'Only with AC', 'Only below 0.7 V'],
      answer: 0,
      hint: 'Which diode is designed to sit in breakdown?',
      why: 'Ordinary diodes should stay out of breakdown. Zener diodes are designed to work there, at their rated voltage.',
    },
  ],
};

// ---- Lesson 3: the Zener regulator ----
// V_in (+ at a), R_s = 100 Ω to the output node, a 12 V Zener from the output to ground
// (Fiore's model: open below 12 V, a 12 V source above, so a D element wired cathode-first),
// and the load R_L = 1.2 kΩ.
const VZ = 12, RS = 100, RL = 1200;
export const zenerReg = (Vin) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: Vin },
    { id: 'RS', type: 'R', n1: 'a', n2: 'out', value: RS },
    { id: 'Z1', type: 'D', n1: 'out', n2: 'gnd', vf: VZ },
    { id: 'RL', type: 'R', n1: 'out', n2: 'gnd', value: RL },
  ],
});
// Battery on the left, R_s along the top, the Zener (cathode up) and the load down to ground.
const zenerLayout = () => {
  const L = 75, T = 35, B = 155, XZ = 175, XL = 285;
  const f = (...ids) => ids.map((el) => ({ el, sign: 1 }));
  return {
    w: 300,
    h: 170,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, 50], b: [L, 140], label: 1 },
      { el: 'RS', draw: 'resistor', a: [100, T], b: [150, T], label: -1 },
      { el: 'Z1', draw: 'zener', a: [XZ, 140], b: [XZ, 50], label: -1, text: '12 V', flowSign: -1 },
      { el: 'RL', draw: 'resistor', a: [XL, 50], b: [XL, 140], label: 1 },
    ],
    wires: [
      { pts: [[L, 50], [L, T], [100, T]], flow: f('RS') },
      { pts: [[150, T], [XZ, T]], flow: f('RS') },
      { pts: [[XZ, T], [XZ, 50]], flow: f('Z1') },
      { pts: [[XZ, T], [XL, T], [XL, 50]], flow: f('RL') },
      { pts: [[XL, 140], [XL, B], [XZ, B]], flow: f('RL') },
      { pts: [[XZ, 140], [XZ, B]], flow: f('Z1') },
      { pts: [[XZ, B], [L, B], [L, 140]], flow: f('RS') },
    ],
    junctions: [[XZ, T], [XZ, B]],
  };
};
const zenerSim = {
  layout: zenerLayout(),
  controls: [{ id: 'V', label: 'Input voltage', min: 0, max: 24, step: 1, value: 6, unit: 'V' }],
  build: (c) => zenerReg(c.V),
  readouts: [
    { label: 'Output voltage', unit: 'V', get: (s) => s.vd.RL },
    { label: 'Zener current', unit: 'A', get: (s) => s.i.Z1 },
    { label: 'Load current', unit: 'A', get: (s) => s.i.RL },
  ],
};
const izAt = (Vin) => (Vin - VZ) / RS - VZ / RL;

const regulator = {
  id: 'semi-u2-l3',
  title: 'The Zener regulator',
  sources: [
    { title: FIORE, where: '§2.5.1 Zener Diode', url: FIORE_25 },
    { title: LIEC3, where: 'ch. 3, “Zener diodes”', url: SEMI3_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>Zener diode</b> is built to work in breakdown, reverse-biased, at a rated voltage such as 5.1 V or 12 V. Put one across a load, fed through a series resistor, and it holds the load’s voltage steady: a <b>regulator</b>. We model it as an open circuit below 12 V and as a 12 V source above, so the series resistor drops whatever is left over.',
      figure: { layout: zenerLayout(), build: () => zenerReg(18) },
    },
    {
      type: 'sim',
      text: 'Raise the input until the Zener <b>regulates</b> (carries at least 2 mA), and watch the output voltage.',
      sim: zenerSim,
      goal: { check: (s) => s.i.Z1 >= 0.002, done: 'Above about 13 V the Zener breaks down and pins the output at 12 V. Keep raising the input: the output stays put.' },
    },
    {
      type: 'choice',
      text: 'The input rises from 15 V to 24 V. What happens?',
      options: ['The output stays at 12 V; the Zener takes the extra current', 'The output rises to 24 V', 'The load current doubles', 'The Zener switches off'],
      answer: 0,
      hint: 'Watch the readouts as you slide past 15 V.',
      why: 'The Zener holds 12 V, so the load’s current doesn’t change. The extra input voltage appears across R_s, and the extra current goes through the Zener.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [15, 18, 24]), vz: pick(rng, [5.1, 12]), R: pick(rng, [100, 220, 470]) }),
      text: (v) => `A ${fmt(v.vz, 'V')} Zener regulator runs from ${fmt(v.V, 'V')} through a ${fmt(v.R, 'Ω')} series resistor. What current flows through the resistor?`,
      answer: (v) => (v.V - v.vz) / v.R,
      unit: 'A',
      hint: 'The resistor has the input minus the Zener voltage across it.',
      solution: (v) => [`V<sub>R</sub> = ${fmt(v.V, 'V')} − ${fmt(v.vz, 'V')} = ${fmt(v.V - v.vz, 'V')}`, `I = ${fmt(v.V - v.vz, 'V')} / ${fmt(v.R, 'Ω')} = <b>${fmt((v.V - v.vz) / v.R, 'A')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [18, 24]), R: pick(rng, [100, 150]), RL: pick(rng, [1200, 2400]) }),
      text: (v) => `A 12 V Zener regulator runs from ${fmt(v.V, 'V')} through ${fmt(v.R, 'Ω')} and feeds a ${fmt(v.RL, 'Ω')} load. How much current flows through the <b>Zener</b>?`,
      answer: (v) => (v.V - 12) / v.R - 12 / v.RL,
      unit: 'A',
      hint: 'Resistor current in = load current + Zener current (KCL at the output).',
      solution: (v) => [
        `I<sub>s</sub> = (${fmt(v.V, 'V')} − 12 V) / ${fmt(v.R, 'Ω')} = ${fmt((v.V - 12) / v.R, 'A')}`,
        `I<sub>L</sub> = 12 V / ${fmt(v.RL, 'Ω')} = ${fmt(12 / v.RL, 'A')}`,
        `I<sub>Z</sub> = I<sub>s</sub> − I<sub>L</sub> = <b>${fmt((v.V - 12) / v.R - 12 / v.RL, 'A')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vz: pick(rng, [5.1, 12]), I: pick(rng, [10, 20, 50]) / 1000 }),
      text: (v) => `A ${fmt(v.vz, 'V')} Zener carries ${fmt(v.I, 'A')}. How much power does it turn into heat?`,
      answer: (v) => v.vz * v.I,
      unit: 'W',
      hint: 'P = V · I.',
      solution: (v) => [`P = ${fmt(v.vz, 'V')} × ${fmt(v.I, 'A')} = <b>${fmt(v.vz * v.I, 'W')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const V = pick(rng, [14, 15, 18]);
        return { V, target: izAt(V) };
      },
      text: (v) => `Set the input so the Zener carries <b>${fmt(v.target, 'A')}</b>, then press Check.`,
      sim: zenerSim,
      goal: { check: (s, c, v) => near(s.i.Z1, v.target) },
      hint: 'The load always takes 12 V / 1.2 kΩ = 10 mA. R_s must carry that plus the Zener’s share.',
      solution: (v) => [`I<sub>s</sub> = ${fmt(v.target, 'A')} + 10 mA = ${fmt(v.target + 0.01, 'A')}`, `V<sub>in</sub> = 12 V + ${fmt(v.target + 0.01, 'A')} × 100 Ω = <b>${fmt(v.V, 'V')}</b>`],
    },
  ],
};

export default { id: 'semi-u2', title: 'The p–n junction', lessons: [depletion, bias, regulator] };
