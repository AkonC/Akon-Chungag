// Circuit Analysis, Unit 4: the Thevenin equivalent, Norton's form and source transformation,
// and what happens when a real source is loaded. One network runs through all three lessons.
import { formatSI as fmt, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC10 = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_10.html';

// The network: V_S 16 V (+ at a), R1 2 kΩ a→m, R2 2 kΩ m→gnd, R3 1 kΩ m→A. The load R_L hangs
// from A to ground through S_load; S_short can join A straight to ground. Seen from A–B it is
// 8 V behind 2 kΩ, or 4 mA beside 2 kΩ.
const VS = 16, R1 = 2000, R2 = 2000, R3 = 1000;
export const VTH = (VS * R2) / (R1 + R2), RTH = (R1 * R2) / (R1 + R2) + R3, IN = VTH / RTH;

export const network = ({ RL, load = true, short = false }) => ({
  elements: [
    { id: 'VS', type: 'V', n1: 'a', n2: 'gnd', value: VS },
    { id: 'R1', type: 'R', n1: 'a', n2: 'm', value: R1 },
    { id: 'R2', type: 'R', n1: 'm', n2: 'gnd', value: R2 },
    { id: 'R3', type: 'R', n1: 'm', n2: 'A', value: R3 },
    { id: 'SL', type: 'S', n1: 'A', n2: 'x', closed: load },
    { id: 'RL', type: 'R', n1: 'x', n2: 'gnd', value: RL },
    { id: 'SS', type: 'S', n1: 'A', n2: 'gnd', closed: short },
  ],
});

// The two equivalents, with the load across A and ground.
export const thevenin = (RL) => ({
  elements: [
    { id: 'VTH', type: 'V', n1: 'a', n2: 'gnd', value: VTH },
    { id: 'RTH', type: 'R', n1: 'a', n2: 'A', value: RTH },
    { id: 'RL', type: 'R', n1: 'A', n2: 'gnd', value: RL },
  ],
});
export const norton = (RL) => ({
  elements: [
    { id: 'IN', type: 'I', n1: 'gnd', n2: 'A', value: IN },
    { id: 'RN', type: 'R', n1: 'A', n2: 'gnd', value: RTH },
    { id: 'RL', type: 'R', n1: 'A', n2: 'gnd', value: RL },
  ],
});

// V_S down the left, R1 and R3 along the top with R2 down from node m between them, then the
// short switch down at x = 226, the terminals A and B, the load switch along the top and R_L
// down the right. Each wire's dots follow the current it carries.
const T = 45, B = 170;
const netLayout = () => {
  const r1 = [{ el: 'R1', sign: 1 }], r2 = [{ el: 'R2', sign: 1 }], r3 = [{ el: 'R3', sign: 1 }];
  const rl = [{ el: 'RL', sign: 1 }], ss = [{ el: 'SS', sign: 1 }];
  return {
    w: 360,
    h: 205,
    parts: [
      { el: 'VS', draw: 'battery', a: [34, T + 20], b: [34, B - 20], label: -1 },
      { el: 'R1', draw: 'resistor', a: [52, T], b: [106, T], label: -1 },
      { el: 'R2', draw: 'resistor', a: [124, T + 20], b: [124, B - 20], label: -1 },
      { el: 'R3', draw: 'resistor', a: [142, T], b: [196, T], label: -1 },
      { el: 'SS', draw: 'switch', a: [226, T + 22], b: [226, B - 22], label: false },
      { el: 'SL', draw: 'switch', a: [254, T], b: [312, T], label: false },
      { el: 'RL', draw: 'resistor', a: [336, T + 20], b: [336, B - 20], label: 1 },
    ],
    wires: [
      { pts: [[34, T + 20], [34, T], [52, T]], flow: r1 },
      { pts: [[106, T], [124, T]], flow: r1 },
      { pts: [[124, T], [142, T]], flow: r3 },
      { pts: [[124, T], [124, T + 20]], flow: r2 },
      { pts: [[196, T], [226, T]], flow: r3 },
      { pts: [[226, T], [226, T + 22]], flow: ss },
      { pts: [[226, T], [254, T]], flow: rl },
      { pts: [[312, T], [336, T], [336, T + 20]], flow: rl },
      { pts: [[336, B - 20], [336, B], [226, B]], flow: rl },
      { pts: [[226, B - 22], [226, B]], flow: ss },
      { pts: [[226, B], [124, B]], flow: [...rl, ...ss] },
      { pts: [[124, B - 20], [124, B]], flow: r2 },
      { pts: [[124, B], [34, B], [34, B - 20]], flow: r1 },
    ],
    junctions: [[124, T], [226, T], [124, B], [226, B]],
    terminals: [{ at: [240, T], text: 'A' }, { at: [240, B], text: 'B' }],
    grounds: [[124, B]],
  };
};

// The Thevenin form: V_th, R_th along the top, the terminals, and R_L down the right.
const thLayout = () => {
  const rl = [{ el: 'RL', sign: 1 }];
  return {
    w: 300,
    h: 205,
    parts: [
      { el: 'VTH', draw: 'battery', a: [70, T + 20], b: [70, B - 20], label: 1 },
      { el: 'RTH', draw: 'resistor', a: [100, T], b: [160, T], label: -1 },
      { el: 'RL', draw: 'resistor', a: [240, T + 20], b: [240, B - 20], label: 1 },
    ],
    wires: [
      { pts: [[70, T + 20], [70, T], [100, T]], flow: rl },
      { pts: [[160, T], [240, T], [240, T + 20]], flow: rl },
      { pts: [[240, B - 20], [240, B], [70, B], [70, B - 20]], flow: rl },
    ],
    terminals: [{ at: [195, T], text: 'A' }, { at: [195, B], text: 'B' }],
    grounds: [[150, B]],
  };
};

// The Norton form: I_N pointing up on the left, R_N in the middle, R_L on the right.
const noLayout = () => {
  const iN = [{ el: 'IN', sign: 1 }], rn = [{ el: 'RN', sign: 1 }], rl = [{ el: 'RL', sign: 1 }];
  return {
    w: 340,
    h: 205,
    parts: [
      { el: 'IN', draw: 'isource', a: [88, B - 20], b: [88, T + 20], label: -1 },
      { el: 'RN', draw: 'resistor', a: [210, T + 20], b: [210, B - 20], label: 1 },
      { el: 'RL', draw: 'resistor', a: [318, T + 20], b: [318, B - 20], label: 1 },
    ],
    wires: [
      { pts: [[88, T + 20], [88, T], [210, T]], flow: iN },
      { pts: [[210, T], [210, T + 20]], flow: rn },
      { pts: [[210, T], [318, T], [318, T + 20]], flow: rl },
      { pts: [[318, B - 20], [318, B], [210, B]], flow: rl },
      { pts: [[210, B - 20], [210, B]], flow: rn },
      { pts: [[210, B], [88, B], [88, B - 20]], flow: iN },
    ],
    junctions: [[210, T], [210, B]],
    terminals: [{ at: [264, T], text: 'A' }, { at: [264, B], text: 'B' }],
    grounds: [[150, B]],
  };
};

const rlSlider = (value = 20000) => ({ id: 'RL', label: 'R_L', min: 500, max: 20000, step: 500, value, unit: 'Ω' });
const vAB = { label: 'V_AB', unit: 'V', get: (s) => s.v.A };
const iL = { label: 'I_L ↓', unit: 'A', get: (s) => s.i.RL };
const pL = { label: 'P_L (in R_L)', unit: 'W', get: (s) => s.p.RL };

const loadSim = {
  layout: netLayout(),
  controls: [rlSlider(), { type: 'toggle', id: 'load', label: 'Load connected', value: true }],
  build: (c) => network({ RL: c.RL, load: c.load }),
  readouts: [vAB, iL],
};
const shortSim = {
  layout: netLayout(),
  controls: [rlSlider(), { type: 'toggle', id: 'short', label: 'Short A–B', value: false }],
  build: (c) => network({ RL: c.RL, short: c.short }),
  readouts: [vAB, { label: 'I(short) ↓', unit: 'A', get: (s) => s.i.SS }],
};
const nortonSim = { layout: noLayout(), controls: [rlSlider()], build: (c) => norton(c.RL), readouts: [vAB, iL] };
const powerSim = { layout: netLayout(), controls: [rlSlider()], build: (c) => network({ RL: c.RL }), readouts: [vAB, iL, pL] };

const kOhm = (r) => fmt(r, 'Ω');
const par = (a, b) => (a * b) / (a + b);

// ---- Lesson 1: the Thevenin equivalent ----
const theveninLesson = {
  id: 'ca-u4-l1',
  title: 'The Thevenin equivalent',
  sources: [{ title: LIEC, where: 'ch. 10, “Thevenin’s Theorem”', url: LIEC10 }],
  steps: [
    {
      type: 'explain',
      text: 'A load R<sub>L</sub> hangs from terminals <b>A</b> and <b>B</b> of a network: a 16 V source, R1 and R3 along the top, R2 across the middle. <b>Thevenin’s theorem</b> says that, as far as the load can tell, any linear network like this behaves as <b>one voltage source V<sub>th</sub> in series with one resistor R<sub>th</sub></b>. Find those two numbers once, and every new load is a simple series circuit.',
      figure: { layout: netLayout(), build: () => network({ RL: 6000 }) },
    },
    {
      type: 'sim',
      text: 'Change the load <b>R<sub>L</sub></b> until the voltage across the terminals, <b>V<sub>AB</sub></b>, is <b>6 V</b>.',
      sim: loadSim,
      goal: {
        check: (s, c) => c.load && near(s.v.A, 6, 1e-3),
        done: 'R<sub>L</sub> = 6 kΩ. Keep an eye on V<sub>AB</sub>: it falls as R<sub>L</sub> gets smaller and draws more current.',
      },
    },
    {
      type: 'choice',
      text: 'Now switch off <b>Load connected</b>. V<sub>AB</sub> reads <b>8 V</b> and no current leaves the terminals. What is that 8 V?',
      options: [
        'V<sub>th</sub>: the open-circuit voltage at the terminals',
        'The source voltage minus one diode drop',
        'Half of the 16 V source, by chance',
        'The voltage across R3',
      ],
      answer: 0,
      hint: 'With nothing connected, no current flows through R<sub>th</sub>, so nothing drops across it.',
      why: 'With the load removed, the Thevenin resistor carries no current and drops nothing, so the terminals show V<sub>th</sub> itself. Measuring the open-circuit voltage is how V<sub>th</sub> is found.',
    },
    {
      type: 'explain',
      text: 'For <b>R<sub>th</sub></b>, turn the sources off (a voltage source becomes a plain wire) and find the resistance looking back in from A–B: R1 ∥ R2 + R3 = 1 kΩ + 1 kΩ = <b>2 kΩ</b>. So the whole network is <b>8 V behind 2 kΩ</b>. Check it against the sim: 8 V × 6 kΩ / (2 kΩ + 6 kΩ) = 6 V.',
      figure: { layout: thLayout(), build: () => thevenin(6000) },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [10, 12, 20]), Ra: pick(rng, [1000, 3000]), Rb: pick(rng, [2000, 6000]) }),
      text: (v) => `A network of the same shape has V<sub>S</sub> = ${fmt(v.V, 'V')}, R1 = ${kOhm(v.Ra)} along the top and R2 = ${kOhm(v.Rb)} across the middle. (With the load removed, R3 carries no current.) What is V<sub>th</sub>?`,
      answer: (v) => (v.V * v.Rb) / (v.Ra + v.Rb),
      unit: 'V',
      hint: 'With the terminals open, R1 and R2 form a plain voltage divider.',
      solution: (v) => [`V<sub>th</sub> = V<sub>S</sub> · R2 / (R1 + R2) = ${v.V} × ${v.Rb / 1000} / (${v.Ra / 1000} + ${v.Rb / 1000}) = <b>${fmt((v.V * v.Rb) / (v.Ra + v.Rb), 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ Ra: pick(rng, [1000, 3000]), Rb: pick(rng, [2000, 6000]), Rc: pick(rng, [470, 1000]) }),
      text: (v) => `In the same shape, R1 = ${kOhm(v.Ra)}, R2 = ${kOhm(v.Rb)} and R3 = ${kOhm(v.Rc)}. What is R<sub>th</sub>, seen from A–B with the source turned off?`,
      answer: (v) => par(v.Ra, v.Rb) + v.Rc,
      unit: 'Ω',
      hint: 'The source becomes a wire, which puts R1 and R2 in parallel. R3 is in series with that pair.',
      solution: (v) => [
        `R1 ∥ R2 = ${v.Ra / 1000} × ${v.Rb / 1000} / (${v.Ra / 1000} + ${v.Rb / 1000}) kΩ = ${kOhm(par(v.Ra, v.Rb))}`,
        `R<sub>th</sub> = ${kOhm(par(v.Ra, v.Rb))} + ${kOhm(v.Rc)} = <b>${kOhm(par(v.Ra, v.Rb) + v.Rc)}</b>`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ target: pick(rng, [4.8, 6, 7]) }),
      text: (v) => `With the load connected, set R<sub>L</sub> so that V<sub>AB</sub> = <b>${fmt(v.target, 'V')}</b>, then press Check.`,
      sim: loadSim,
      goal: { check: (s, c, v) => c.load && near(s.v.A, v.target, 1e-3) },
      hint: 'V<sub>AB</sub> = 8 V × R<sub>L</sub> / (2 kΩ + R<sub>L</sub>). Solve for R<sub>L</sub>.',
      solution: (v) => [`R<sub>L</sub> = 2 kΩ × V<sub>AB</sub> / (8 − V<sub>AB</sub>) = 2 × ${v.target} / ${fmt(8 - v.target, '')} kΩ = <b>${kOhm((2000 * v.target) / (8 - v.target))}</b>`],
    },
  ],
};

// ---- Lesson 2: Norton and source transformation ----
const nortonLesson = {
  id: 'ca-u4-l2',
  title: 'Norton and source transformation',
  sources: [{ title: LIEC, where: 'ch. 10, “Norton’s Theorem”, “Thevenin-Norton equivalencies”', url: LIEC10 }],
  steps: [
    {
      type: 'explain',
      text: '<b>Norton’s theorem</b> is Thevenin’s twin: the same network can be replaced by <b>a current source I<sub>N</sub> in parallel with a resistor R<sub>N</sub></b>. R<sub>N</sub> is found exactly like R<sub>th</sub>, so the two are equal. I<sub>N</sub> is the current that flows through a <b>short</b> placed across the terminals.',
      figure: { layout: noLayout(), build: () => norton(6000) },
    },
    {
      type: 'sim',
      text: 'Back to the full network. Switch on <b>Short A–B</b> to join the terminals with a wire, and read the current through it.',
      sim: shortSim,
      goal: {
        check: (s, c) => c.short && near(s.i.SS, 0.004, 1e-3),
        done: 'I<sub>N</sub> = 4 mA, which is V<sub>th</sub> / R<sub>th</sub> = 8 V / 2 kΩ. The load gets nothing while the short is on: V<sub>AB</sub> is 0.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [5, 9, 12]), R: pick(rng, [1500, 3000, 4700]) }),
      text: (v) => `A network’s Thevenin equivalent is ${fmt(v.V, 'V')} behind ${kOhm(v.R)}. What current flows through a short across its terminals (its Norton current)?`,
      answer: (v) => v.V / v.R,
      unit: 'A',
      hint: 'Shorted, the terminals put all of V<sub>th</sub> across R<sub>th</sub>.',
      solution: (v) => [`I<sub>N</sub> = V<sub>th</sub> / R<sub>th</sub> = ${v.V} / ${v.R / 1000} kΩ = <b>${fmt(v.V / v.R, 'A')}</b>`],
    },
    {
      type: 'explain',
      text: 'This works in both directions and is called <b>source transformation</b>: a voltage source V in series with R can be swapped for a current source V/R in parallel with the same R. The terminals can’t tell the difference: every load sees the same voltage and current. The sim next is the Norton form of our network, 4 mA beside 2 kΩ.',
    },
    {
      type: 'sim',
      text: 'Change <b>R<sub>L</sub></b> on the Norton form until V<sub>AB</sub> = <b>6 V</b>. Compare it with what lesson 1’s network needed.',
      sim: nortonSim,
      goal: {
        check: (s) => near(s.v.A, 6, 1e-3),
        done: 'R<sub>L</sub> = 6 kΩ again. The 4 mA splits between R<sub>N</sub> (3 mA) and R<sub>L</sub> (1 mA), and 1 mA × 6 kΩ = 6 V.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [3.3, 9, 24]), R: pick(rng, [330, 1000, 2200]) }),
      text: (v) => `A ${fmt(v.V, 'V')} source sits in series with ${kOhm(v.R)}. Transformed into a current source in parallel with ${kOhm(v.R)}, what current must that source give?`,
      answer: (v) => v.V / v.R,
      unit: 'A',
      hint: 'The two forms must give the same current into a short.',
      solution: (v) => [`I = V / R = ${v.V} / ${v.R} Ω = <b>${fmt(v.V / v.R, 'A')}</b>`],
    },
    {
      type: 'choice',
      text: 'To find R<sub>N</sub> you turn the sources off. What does an ideal <b>current</b> source become when it is turned off?',
      options: ['An open circuit (a break)', 'A short (a wire)', 'A 1 kΩ resistor', 'A voltage source'],
      answer: 0,
      hint: 'Turned off means it gives zero current.',
      why: 'A source that passes zero current whatever the voltage across it is a break. A voltage source turned off holds zero volts whatever the current, which is a wire.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ target: pick(rng, [0.0032, 0.002, 0.001]) }),
      text: (v) => `On the Norton form, set R<sub>L</sub> so that <b>${fmt(v.target, 'A')}</b> flows through it, then press Check.`,
      sim: nortonSim,
      goal: { check: (s, c, v) => near(s.i.RL, v.target, 1e-3) },
      hint: 'The 4 mA divides between R<sub>N</sub> and R<sub>L</sub>: I<sub>L</sub> = 4 mA × R<sub>N</sub> / (R<sub>N</sub> + R<sub>L</sub>).',
      solution: (v) => [`R<sub>L</sub> = R<sub>N</sub> × (4 mA / I<sub>L</sub> − 1) = 2 kΩ × (${fmt(0.004 / v.target, '')} − 1) = <b>${kOhm(2000 * (0.004 / v.target - 1))}</b>`],
    },
  ],
};

// ---- Lesson 3: loading a real source ----
const LAB = [5, 9, 12].flatMap((voc) => [1000, 4700].flatMap((rl) => [100, 330, 680].map((rth) => ({ voc, rl, rth }))));
const loadingLesson = {
  id: 'ca-u4-l3',
  title: 'Loading a real source',
  sources: [{ title: LIEC, where: 'ch. 10, “Thevenin’s Theorem”, “Maximum Power Transfer Theorem”', url: LIEC10 }],
  steps: [
    {
      type: 'explain',
      text: 'Every real source, whether a battery, a sensor or a signal generator’s output, acts like a Thevenin equivalent. Draw current from it and its terminal voltage sags by I × R<sub>th</sub>, the drop across its own internal resistance. That sag is called <b>loading</b>.',
    },
    {
      type: 'sim',
      text: 'Here is our 8 V, 2 kΩ network again, with the power going into the load. Find the R<sub>L</sub> that takes the <b>most power</b>.',
      sim: powerSim,
      goal: {
        check: (s) => near(s.p.RL, 0.008, 1e-3),
        done: 'R<sub>L</sub> = 2 kΩ = R<sub>th</sub>, taking 8 mW. Smaller loads get more current but less voltage; bigger ones get the voltage but little current. Calculus I, unit 3, proves the peak is at R<sub>L</sub> = R<sub>th</sub>.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, LAB),
      text: (v) => {
        const vl = ((v.voc * v.rl) / (v.rl + v.rth)).toFixed(3);
        return `In the lab, a source reads ${fmt(v.voc, 'V')} with nothing connected. With a ${kOhm(v.rl)} resistor across it, it reads ${vl} V. What is its internal resistance R<sub>th</sub>?`;
      },
      answer: (v) => {
        const vl = Number(((v.voc * v.rl) / (v.rl + v.rth)).toFixed(3));
        return v.rl * (v.voc / vl - 1);
      },
      unit: 'Ω',
      hint: 'The open reading is V<sub>th</sub>. Loaded, V = V<sub>th</sub> · R<sub>L</sub> / (R<sub>th</sub> + R<sub>L</sub>). Solve for R<sub>th</sub>.',
      solution: (v) => {
        const vl = Number(((v.voc * v.rl) / (v.rl + v.rth)).toFixed(3));
        return [
          `The current is ${vl} V / ${kOhm(v.rl)} = ${fmt(vl / v.rl, 'A')}, and the missing ${fmt(v.voc - vl, 'V')} drops inside the source.`,
          `R<sub>th</sub> = R<sub>L</sub> × (V<sub>oc</sub> / V − 1) = <b>${kOhm(v.rl * (v.voc / vl - 1))}</b>`,
        ];
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [5, 8, 12]), R: pick(rng, [50, 600, 2000]) }),
      text: (v) => `A source has V<sub>th</sub> = ${fmt(v.V, 'V')} and R<sub>th</sub> = ${kOhm(v.R)}. What is the most power it can deliver to a load resistor?`,
      answer: (v) => (v.V * v.V) / (4 * v.R),
      unit: 'W',
      hint: 'Use R<sub>L</sub> = R<sub>th</sub>: the load then gets half of V<sub>th</sub>.',
      solution: (v) => [`With R<sub>L</sub> = R<sub>th</sub>, V<sub>L</sub> = ${fmt(v.V / 2, 'V')}, so P = V<sub>th</sub>² / (4 R<sub>th</sub>) = ${v.V * v.V} / ${4 * v.R} = <b>${fmt((v.V * v.V) / (4 * v.R), 'W')}</b>`],
    },
    {
      type: 'choice',
      text: 'At the maximum-power load (R<sub>L</sub> = R<sub>th</sub>), what share of the power the source produces actually reaches the load?',
      options: ['Half: the other half heats R<sub>th</sub>', 'All of it', 'A quarter', 'Nearly all, if R<sub>th</sub> is small'],
      answer: 0,
      hint: 'R<sub>th</sub> and R<sub>L</sub> are equal and carry the same current.',
      why: 'Equal resistors carrying the same current take equal power, so the efficiency is only 50 %. Maximum power transfer is not maximum efficiency, which is why power systems use loads much larger than the source’s resistance.',
    },
    {
      type: 'choice',
      text: 'You measure this 2 kΩ network’s open-circuit voltage with a meter whose own resistance is 10 MΩ. What does it read?',
      options: [
        'Almost exactly 8 V: the meter draws so little current that it barely loads the source',
        'About 4 V, because the meter and R<sub>th</sub> split the voltage evenly',
        '16 V, the source voltage',
        '0 V: a meter is a short',
      ],
      answer: 0,
      hint: 'The meter is a 10 MΩ load on 8 V behind 2 kΩ.',
      why: '8 V × 10 MΩ / (10 MΩ + 2 kΩ) is 7.998 V. A voltmeter needs a resistance far above the source’s, or it changes what it measures.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ target: pick(rng, [0.0032, 0.002, 0.001]) }),
      text: (v) => `Draw <b>${fmt(v.target, 'A')}</b> from the network: set R<sub>L</sub> so that I<sub>L</sub> = ${fmt(v.target, 'A')}, then press Check.`,
      sim: powerSim,
      goal: { check: (s, c, v) => near(s.i.RL, v.target, 1e-3) },
      hint: 'I<sub>L</sub> = 8 V / (2 kΩ + R<sub>L</sub>).',
      solution: (v) => [`R<sub>L</sub> = 8 V / I<sub>L</sub> − 2 kΩ = ${kOhm(8 / v.target)} − 2 kΩ = <b>${kOhm(8 / v.target - 2000)}</b>`],
    },
  ],
};

export default { id: 'ca-u4', title: 'Thevenin & Norton', lessons: [theveninLesson, nortonLesson, loadingLesson] };
