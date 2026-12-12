// Semiconductors, unit 3: BJTs. Three lessons on scene sims: what goes on inside an npn
// transistor, its collector curves, and how its collector current follows V_BE.
import { formatSI as fmt, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';
import { IS, VT } from './unit1.js';

const FIORE = 'Fiore, Semiconductor Devices: Theory and Application';
const FIORE_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/';
const FIORE_42 = `${FIORE_URL}04%3A_Bipolar_Junction_Transistors_(BJTs)/4.2%3A_The_Bipolar_Junction_Transistor`;
const FIORE_43 = `${FIORE_URL}04%3A_Bipolar_Junction_Transistors_(BJTs)/4.3%3A_BJT_Collector_Curves`;
const FIORE_72 = `${FIORE_URL}07%3A_BJT_Small_Signal_Amplifiers/7.2%3A_Simplified_AC_Model_of_the_BJT`;
const LIEC3 = 'Kuphaldt, Lessons In Electric Circuits, Vol. III (Semiconductors)';
const SEMI4_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI_4.html';

// One transistor for the whole unit: β = 150 and an Early voltage of 100 V.
export const BETA = 150, VA = 100;

// The collector current on a collector curve: β·I_B, tilted up by the Early effect, and pulled
// down to zero below a few tenths of a volt (saturation). The knee's 0.1 V is our choice.
export const collector = (ib, vce) => BETA * ib * (1 + vce / VA) * (1 - Math.exp(-vce / 0.1));

// The collector current set by V_BE: the base–emitter junction is a diode, so I_C follows the
// same exponential, with unit 1's I_S and V_T (the "−1" and the Early tilt left out).
export const icFromVbe = (vbe) => IS * Math.exp(vbe / VT);

const uA = (x) => `${Math.round(x * 1e6)} µA`;

// ---- Lesson 1: inside an npn transistor ----
// The emitter (N), a thin P base and a wider N collector, with electrons drawn as amber arrows:
// a wide one from emitter to collector and a thin one out of the base (the few that recombine).
function npnScene(ib) {
  const ic = BETA * ib;
  const shapes = [
    { type: 'rect', from: [0.6, 1.8], to: [3.6, 4.2], tone: 'accent' },
    { type: 'rect', from: [3.6, 1.8], to: [4.4, 4.2], tone: 'wrong' },
    { type: 'rect', from: [4.4, 1.8], to: [9.4, 4.2], tone: 'accent' },
    { type: 'text', at: [1.8, 4.55], text: 'N emitter', anchor: 'middle', tone: 'accent' },
    { type: 'text', at: [4.0, 4.55], text: 'P base', anchor: 'middle', tone: 'wrong' },
    { type: 'text', at: [7.1, 4.55], text: 'N collector', anchor: 'middle', tone: 'accent' },
    { type: 'text', at: [0.3, 2.85], text: 'E', anchor: 'middle' },
    { type: 'text', at: [9.7, 2.85], text: 'C', anchor: 'middle' },
    { type: 'text', at: [4.0, 0.15], text: 'B', anchor: 'middle' },
    { type: 'text', at: [2.1, 5.35], text: 'B–E forward-biased', anchor: 'middle', tone: 'muted' },
    { type: 'text', at: [6.9, 5.35], text: 'C–B reverse-biased', anchor: 'middle', tone: 'muted' },
  ];
  if (ib > 0) {
    shapes.push(
      { type: 'arrow', from: [0.9, 3.2], to: [9.1, 3.2], tone: 'amber', width: 1.5 + 0.6 * ic * 1000 },
      { type: 'arrow', from: [4.0, 2.9], to: [4.0, 0.55], tone: 'amber', width: 1 + 0.05 * ib * 1e6 },
      { type: 'text', at: [6.9, 2.2], text: 'electrons', anchor: 'middle', tone: 'amber' },
    );
  } else {
    shapes.push({ type: 'text', at: [5, 1.0], text: 'no base current: no collector current', anchor: 'middle', tone: 'muted' });
  }
  return { x: [0, 10], y: [0, 5.8], aspect: 1.6, axes: null, grid: false, shapes };
}
const insideSim = {
  kind: 'scene',
  controls: [{ id: 'ib', label: 'Base current', min: 0, max: 80e-6, step: 5e-6, value: 0, unit: 'A' }],
  compute: (c) => ({ ib: c.ib, ic: BETA * c.ib, ie: (BETA + 1) * c.ib }),
  draw: (c) => npnScene(c.ib),
  readouts: [
    { label: 'Base current', unit: 'A', get: (s) => s.ib },
    { label: 'Collector current', unit: 'A', get: (s) => s.ic },
    { label: 'Emitter current', unit: 'A', get: (s) => s.ie },
  ],
};

const inside = {
  id: 'semi-u3-l1',
  title: 'Inside an npn transistor',
  sources: [
    { title: FIORE, where: '§4.2 The Bipolar Junction Transistor', url: FIORE_42 },
    { title: LIEC3, where: 'ch. 4, “Introduction”', url: SEMI4_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An <b>npn bipolar junction transistor</b> (BJT) is three layers in one crystal: an N <b>emitter</b>, a P <b>base</b> and an N <b>collector</b>. The base is made <b>thin and lightly doped</b>. Forward-bias the base–emitter junction and reverse-bias the collector–base junction, and electrons pour from the emitter into the base. With so few holes there to meet, only a few recombine and leave by the base lead; nearly all of them (95 % to over 99 %) are swept on into the collector.',
      figure: { kind: 'scene', draw: () => npnScene(40e-6) },
    },
    {
      type: 'sim',
      text: 'This transistor has a current gain <b>β = 150</b>: the collector current is 150 times the base current. Raise the base current until the collector carries <b>6 mA</b>.',
      sim: insideSim,
      goal: {
        check: (s) => near(s.ic, 6e-3, 1e-3),
        done: '40 µA into the base controls 6 mA in the collector. The emitter carries both: 6.04 mA.',
      },
    },
    {
      type: 'choice',
      text: 'For the transistor to work as an amplifier, how are its two junctions biased?',
      options: [
        'Base–emitter forward-biased, collector–base reverse-biased',
        'Both forward-biased',
        'Both reverse-biased',
        'Base–emitter reverse-biased, collector–base forward-biased',
      ],
      answer: 0,
      hint: 'Electrons have to get into the base, then be pulled across to the collector.',
      why: 'The forward-biased B–E junction injects electrons into the base; the reverse-biased C–B junction’s field sweeps them into the collector.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ beta: pick(rng, [80, 120, 200]), ib: pick(rng, [20e-6, 50e-6, 80e-6]) }),
      text: (v) => `A transistor with β = ${v.beta} has ${fmt(v.ib, 'A')} of base current. What is its emitter current?`,
      answer: (v) => (v.beta + 1) * v.ib,
      unit: 'A',
      hint: 'Every electron leaves by the collector or the base: I<sub>E</sub> = I<sub>C</sub> + I<sub>B</sub>, and I<sub>C</sub> = β·I<sub>B</sub>.',
      solution: (v) => [
        `I<sub>C</sub> = ${v.beta} × ${fmt(v.ib, 'A')} = ${fmt(v.beta * v.ib, 'A')}`,
        `I<sub>E</sub> = I<sub>C</sub> + I<sub>B</sub> = (β + 1)·I<sub>B</sub> = <b>${fmt((v.beta + 1) * v.ib, 'A')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ beta: pick(rng, [49, 99, 199]) }),
      text: (v) => `The fraction of the emitter current that reaches the collector is called <b>α</b> = I<sub>C</sub>/I<sub>E</sub>. What is α for a transistor with β = ${v.beta}?`,
      answer: (v) => v.beta / (v.beta + 1),
      unit: '',
      hint: 'I<sub>C</sub> = β·I<sub>B</sub> and I<sub>E</sub> = (β + 1)·I<sub>B</sub>, so α = β / (β + 1).',
      solution: (v) => [`α = ${v.beta} / ${v.beta + 1} = <b>${(v.beta / (v.beta + 1)).toFixed(3)}</b>`, 'Just under 1: almost every electron makes it across.'],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ ic: pick(rng, [3e-3, 7.5e-3, 12e-3]) }),
      text: (v) => `Set the base current so the collector carries <b>${fmt(v.ic, 'A')}</b>, then press Check.`,
      sim: insideSim,
      goal: { check: (s, c, v) => near(s.ic, v.ic, 1e-3) },
      hint: 'I<sub>B</sub> = I<sub>C</sub> / β, with β = 150.',
      solution: (v) => [`I<sub>B</sub> = ${fmt(v.ic, 'A')} / 150 = <b>${uA(v.ic / BETA)}</b>`],
    },
  ],
};

// ---- Lesson 2: collector curves ----
const IBS = [10e-6, 20e-6, 30e-6, 40e-6, 50e-6], VMAX = 10, SAT = 0.35;
function curvesScene(ib, vce) {
  const shapes = [
    { type: 'rect', from: [0, 0], to: [SAT, 9.4], tone: 'amber' },
    { type: 'text', at: [0.45, 0.4], text: '← saturation', tone: 'amber' },
    { type: 'text', at: [3, 8.75], text: 'active region', tone: 'right' },
  ];
  for (const b of IBS) {
    const on = near(b, ib, 1e-6);
    shapes.push(
      plot((x) => collector(b, x) * 1000, 0, VMAX, { tone: on ? 'accent' : 'muted', width: on ? 3 : 1.5, n: 120 }),
      { type: 'text', at: [9.9, collector(b, VMAX) * 1000 + 0.3], text: uA(b), anchor: 'end', tone: on ? 'accent' : 'muted' },
    );
  }
  shapes.push({ type: 'circle', at: [vce, collector(ib, vce) * 1000], tone: 'wrong' });
  return { x: [0, 10.4], y: [0, 9.4], axes: { x: 'VCE (V)', y: 'IC (mA)' }, shapes };
}
const curvesSim = {
  kind: 'scene',
  controls: [
    { id: 'ib', label: 'Base current', min: 10e-6, max: 50e-6, step: 10e-6, value: 10e-6, unit: 'A' },
    { id: 'vce', label: 'Collector to emitter', min: 0, max: VMAX, step: 0.25, value: 5, unit: 'V' },
  ],
  compute: (c) => ({ ic: collector(c.ib, c.vce) }),
  draw: (c) => curvesScene(c.ib, c.vce),
  readouts: [
    { label: 'Collector current', unit: 'A', get: (s) => s.ic },
    { label: 'Collector ÷ base current', unit: '', get: (s, c) => s.ic / c.ib },
  ],
};

const curves = {
  id: 'semi-u3-l2',
  title: 'Collector curves',
  sources: [
    { title: FIORE, where: '§4.3 BJT Collector Curves (and §4.3.1 Early voltage)', url: FIORE_43 },
    { title: LIEC3, where: 'ch. 4, “Active mode operation”', url: SEMI4_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A transistor’s <b>collector curves</b> plot I<sub>C</sub> against V<sub>CE</sub>, one curve for each base current. Each curve climbs steeply over the first few tenths of a volt (the <b>saturation</b> region, shaded), then runs almost flat: the <b>active</b> region, where I<sub>C</sub> ≈ β·I<sub>B</sub> whatever V<sub>CE</sub> is. Far off to the right, past the chart, the collector junction would <b>break down</b>.',
      figure: { kind: 'scene', draw: () => curvesScene(30e-6, 5) },
    },
    {
      type: 'sim',
      text: 'The dot is the transistor’s operating point. Put it on the <b>30 µA</b> curve, then lower V<sub>CE</sub> into <b>saturation</b> (0.25 V or less) and watch the collector ÷ base ratio.',
      sim: curvesSim,
      goal: {
        check: (s, c) => near(c.ib, 30e-6, 1e-6) && c.vce <= 0.25 + 1e-9,
        done: 'In saturation I<sub>C</sub> falls well below β·I<sub>B</sub>: the collector can’t take all the current the base asks for, so the ratio collapses.',
      },
    },
    {
      type: 'choice',
      text: 'In the active region, what does the transistor’s collector act like?',
      options: [
        'A current source, set by the base current',
        'A short circuit',
        'A fixed resistor',
        'A voltage source, set by V<sub>CE</sub>',
      ],
      answer: 0,
      hint: 'Move V<sub>CE</sub> across the flat part of a curve and watch I<sub>C</sub>.',
      why: 'Across the flat part, I<sub>C</sub> hardly changes with V<sub>CE</sub>: the base current sets it, as a current source would.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ ic: pick(rng, [2.4e-3, 4.5e-3, 6e-3]), ib: pick(rng, [20e-6, 30e-6, 40e-6]) }),
      text: (v) => `On a datasheet’s curves, the ${uA(v.ib)} curve sits at I<sub>C</sub> = ${fmt(v.ic, 'A')} in the active region. What is β?`,
      answer: (v) => v.ic / v.ib,
      unit: '',
      hint: 'β = I<sub>C</sub> / I<sub>B</sub>.',
      solution: (v) => [`β = ${fmt(v.ic, 'A')} / ${uA(v.ib)} = <b>${Number((v.ic / v.ib).toPrecision(4))}</b>`],
    },
    {
      type: 'explain',
      text: 'The curves aren’t quite flat: they tilt up a little. A bigger V<sub>CE</sub> means a bigger reverse bias on the collector–base junction, so its depletion region widens into the base. The base gets effectively thinner, fewer electrons recombine there, and β creeps up. This is the <b>Early effect</b>; extend the flat parts backwards and they meet at the <b>Early voltage</b>, V<sub>A</sub>. Our curves use V<sub>A</sub> = 100 V.',
    },
    {
      type: 'choice',
      text: 'Which regions does a transistor <b>switch</b> use?',
      options: [
        'Cutoff (off) and saturation (fully on)',
        'Only the active region',
        'Breakdown',
        'Active and breakdown',
      ],
      answer: 0,
      hint: 'A switch is either open or closed: no current, or as much as the load allows.',
      why: 'A switch jumps between cutoff (no current) and saturation (V<sub>CE</sub> only a few tenths of a volt). Amplifiers sit in the active region, where I<sub>C</sub> follows I<sub>B</sub>.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ ib: pick(rng, [20e-6, 40e-6, 50e-6]) }),
      text: (v) => `Put the operating point at <b>V<sub>CE</sub> = 6 V</b> with <b>I<sub>C</sub> = ${fmt(collector(v.ib, 6), 'A')}</b>, then press Check.`,
      sim: curvesSim,
      goal: { check: (s, c, v) => near(c.vce, 6, 1e-6) && near(c.ib, v.ib, 1e-6) },
      hint: 'At 6 V the Early tilt adds 6 %: I<sub>C</sub> = 150 × I<sub>B</sub> × 1.06. Find the curve that passes through that current.',
      solution: (v) => [`I<sub>B</sub> = <b>${uA(v.ib)}</b>: 150 × ${uA(v.ib)} × 1.06 = ${fmt(collector(v.ib, 6), 'A')}`, 'and V<sub>CE</sub> = <b>6 V</b>.'],
    },
  ],
};

// ---- Lesson 3: collector current and V_BE ----
const VB0 = 0.58, VB1 = 0.74;
function vbeScene(vbe) {
  const ic = icFromVbe(vbe) * 1000;
  return {
    x: [VB0, VB1],
    y: [0, 12],
    axes: { x: 'VBE (V)', y: 'IC (mA)' },
    shapes: [
      plot((x) => icFromVbe(x) * 1000, VB0, VB1, { tone: 'accent', width: 3, n: 150 }),
      { type: 'line', from: [0.7, 0], to: [0.7, 12], tone: 'muted', dash: true },
      { type: 'text', at: [0.698, 10.8], text: '0.7 V', anchor: 'end', tone: 'muted' },
      { type: 'circle', at: [vbe, ic], tone: 'wrong' },
    ],
  };
}
const vbeSim = {
  kind: 'scene',
  controls: [{ id: 'vbe', label: 'Base to emitter', min: 0.6, max: 0.72, step: 0.005, value: 0.6, unit: 'V' }],
  compute: (c) => ({ ic: icFromVbe(c.vbe) }),
  draw: (c) => vbeScene(c.vbe),
  readouts: [{ label: 'Collector current', unit: 'A', get: (s) => s.ic }],
};
const DECADE = VT * Math.log(10); // 59.9 mV

const vbeLesson = {
  id: 'semi-u3-l3',
  title: 'Collector current and VBE',
  sources: [
    { title: FIORE, where: '§7.2 Simplified AC Model of the BJT (I_C = I_S·e^(V_BE/V_T))', url: FIORE_72 },
    { title: LIEC3, where: 'ch. 4, “Active mode operation”', url: SEMI4_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'The base–emitter junction is a diode, so the collector current follows the same exponential you met in unit 1: <b>I<sub>C</sub> = I<sub>S</sub>·e<sup>V<sub>BE</sub>/V<sub>T</sub></sup></b>, with V<sub>T</sub> ≈ 26 mV at room temperature. The curve is so steep that, over the currents a circuit actually uses, V<sub>BE</sub> barely moves from about <b>0.7 V</b>. That is why “V<sub>BE</sub> = 0.7 V” works so well in bias calculations. (Our transistor has I<sub>S</sub> = 10<sup>−14</sup> A.)',
      figure: { kind: 'scene', draw: () => vbeScene(0.7) },
    },
    {
      type: 'sim',
      text: 'Raise V<sub>BE</sub> until the collector carries about <b>5 mA</b>.',
      sim: vbeSim,
      goal: {
        check: (s) => Math.abs(s.ic - 5e-3) <= 0.03 * 5e-3,
        done: 'At 0.700 V the collector carries 4.92 mA. Notice how the current jumps with each 5 mV step.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ dv: pick(rng, [0.018, 0.036, 0.06]) }),
      text: (v) => `V<sub>BE</sub> rises by ${fmt(v.dv, 'V')}. By what factor does I<sub>C</sub> grow? (V<sub>T</sub> = 26 mV.)`,
      answer: (v) => Math.exp(v.dv / VT),
      unit: '',
      hint: 'I<sub>C2</sub> / I<sub>C1</sub> = e<sup>ΔV/V<sub>T</sub></sup>: the I<sub>S</sub> cancels.',
      solution: (v) => [`I<sub>C2</sub> / I<sub>C1</sub> = e<sup>${fmt(v.dv, 'V')} / 26 mV</sup> = e<sup>${(v.dv / VT).toFixed(3)}</sup> = <b>${Math.exp(v.dv / VT).toFixed(2)}</b>`],
    },
    {
      type: 'choice',
      text: 'About how much more V<sub>BE</sub> makes the collector current <b>ten times</b> bigger?',
      options: ['About 60 mV', 'About 0.7 V', 'About 6 mV', 'About 260 mV'],
      answer: 0,
      hint: 'Solve e<sup>ΔV/26 mV</sup> = 10.',
      why: `ΔV = 26 mV × ln 10 = ${(DECADE * 1000).toFixed(1)} mV. Every 60 mV or so is another factor of ten in I<sub>C</sub>.`,
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [2, 5, 100]) }),
      text: (v) => `How much must V<sub>BE</sub> rise to make I<sub>C</sub> ${v.k} times bigger? (V<sub>T</sub> = 26 mV.)`,
      answer: (v) => VT * Math.log(v.k),
      unit: 'V',
      hint: 'Take the log of I<sub>C2</sub>/I<sub>C1</sub> = e<sup>ΔV/V<sub>T</sub></sup>: ΔV = V<sub>T</sub>·ln(k).',
      solution: (v) => [`ΔV = 26 mV × ln ${v.k} = <b>${fmt(VT * Math.log(v.k), 'V')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ vbe: pick(rng, [0.64, 0.67, 0.69]) }),
      text: (v) => `Set V<sub>BE</sub> so the collector carries <b>${fmt(icFromVbe(v.vbe), 'A')}</b>, then press Check.`,
      sim: vbeSim,
      goal: { check: (s, c, v) => near(s.ic, icFromVbe(v.vbe), 1e-3) },
      hint: 'Every 60 mV is a factor of ten, and 0.70 V gives about 4.9 mA. Work back from there.',
      solution: (v) => [`V<sub>BE</sub> = <b>${fmt(v.vbe, 'V')}</b> gives I<sub>C</sub> = 10<sup>−14</sup> A × e<sup>${v.vbe} / 0.026</sup> = ${fmt(icFromVbe(v.vbe), 'A')}`],
    },
  ],
};

export default { id: 'semi-u3', title: 'BJTs', lessons: [inside, curves, vbeLesson] };
