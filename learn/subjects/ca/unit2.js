// Circuit Analysis, Unit 2: Kirchhoff's voltage law, Kirchhoff's current law, and
// series-parallel circuits.
import { formatSI as fmt, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/';

// ---- Lesson 1: KVL ----
// Battery V1 (12 V, + at a), then R1, R2, R3 in series back to the battery's − (gnd).
export const kvlCircuit = (R2) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 12 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'b', value: 1000 },
    { id: 'R2', type: 'R', n1: 'b', n2: 'c', value: R2 },
    { id: 'R3', type: 'R', n1: 'c', n2: 'gnd', value: 2000 },
  ],
});

// Battery on the left, R1 along the top, R2 down the right, R3 along the bottom.
// Conventional current runs clockwise.
const kvlLayout = () => {
  const flow = [{ el: 'R1', sign: 1 }];
  const L = 85, R = 215, T = 35, B = 155; // side labels need ~70 units outside the loop
  return {
    w: 300,
    h: 192,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, T + 15], b: [L, B - 15], label: 1 },
      { el: 'R1', draw: 'resistor', a: [115, T], b: [185, T], label: -1 },
      { el: 'R2', draw: 'resistor', a: [R, T + 15], b: [R, B - 15], label: -1 },
      { el: 'R3', draw: 'resistor', a: [185, B], b: [115, B], label: -1 },
    ],
    wires: [
      { pts: [[L, T + 15], [L, T], [115, T]], flow },
      { pts: [[185, T], [R, T], [R, T + 15]], flow },
      { pts: [[R, B - 15], [R, B], [185, B]], flow },
      { pts: [[115, B], [L, B], [L, B - 15]], flow },
    ],
  };
};

const drop = (id) => ({ label: `V across ${id}`, unit: 'V', get: (s) => s.vd[id] });
const kvlReadouts = [drop('R1'), drop('R2'), drop('R3'), { label: 'Sum of drops', unit: 'V', get: (s) => s.vd.R1 + s.vd.R2 + s.vd.R3 }];
const r2Slider = [{ id: 'R2', label: 'R2', min: 500, max: 10000, step: 500, value: 1000, unit: 'Ω' }];
const kvlSim = { layout: kvlLayout(), controls: r2Slider, build: (c) => kvlCircuit(c.R2), readouts: kvlReadouts };

const kvl = {
  id: 'ca-u2-l1',
  title: 'Kirchhoff’s voltage law',
  sources: [
    { title: LIEC, where: 'ch. 6, “Voltage divider circuits”, “Kirchhoff’s Voltage Law (KVL)”', url: `${LIEC_URL}DC_6.html` },
    { title: LIEC, where: 'ch. 5, “Simple series circuits”', url: `${LIEC_URL}DC_5.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'In a <b>series</b> loop the same current flows through every part, and the voltage drops across the parts add up to the source voltage. <b>Kirchhoff’s voltage law (KVL)</b> says it in general: going all the way around any loop, the voltages add to <b>zero</b>, counting rises as + and drops as −.',
      figure: { layout: kvlLayout(), build: () => kvlCircuit(3000) },
    },
    {
      type: 'sim',
      text: 'A 12 V battery drives R1 = 1 kΩ, R2 and R3 = 2 kΩ in series. Change <b>R2</b> until it drops <b>6 V</b>, and watch the sum of the drops.',
      sim: kvlSim,
      goal: { check: (s) => near(s.vd.R2, 6), done: 'R2 = 3 kΩ takes 6 V; R1 and R3 share the other 6 V. However you set R2, the drops add up to 12 V.' },
    },
    {
      type: 'choice',
      text: 'As you made R2 bigger, what happened to the <b>sum</b> of the three drops?',
      options: ['It stayed at 12 V, the battery’s voltage', 'It grew with R2', 'It shrank, because the current fell', 'It depends on which way the current flows'],
      answer: 0,
      hint: 'The battery’s 12 V has to be used up somewhere around the loop.',
      why: 'KVL: around the loop the drops must add up to the battery’s rise. A bigger R2 takes a bigger share; R1 and R3 take less.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [2, 2.5, 3]), b: pick(rng, [1.5, 3.5, 4]) }),
      text: (v) => `A 9 V battery drives three resistors in series. Two of them drop ${fmt(v.a, 'V')} and ${fmt(v.b, 'V')}. What does the third one drop?`,
      answer: (v) => 9 - v.a - v.b,
      unit: 'V',
      hint: 'The three drops must add up to 9 V.',
      solution: (v) => ['KVL: the drops add up to the battery voltage.', `V₃ = 9 − ${v.a} − ${v.b} = <b>${fmt(9 - v.a - v.b, 'V')}</b>`],
    },
    {
      type: 'explain',
      text: 'Because the current is shared, each resistor’s share of the voltage is its share of the total resistance. For two resistors this is the <b>voltage divider</b>: V<sub>R2</sub> = V<sub>s</sub> · R2 / (R1 + R2).',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [10, 12, 15]), R1: pick(rng, [1000, 2200, 4700]), R2: pick(rng, [1000, 3300, 10000]) }),
      text: (v) => `A ${fmt(v.V, 'V')} source drives R1 = ${fmt(v.R1, 'Ω')} in series with R2 = ${fmt(v.R2, 'Ω')}. What is the voltage across R2?`,
      answer: (v) => (v.V * v.R2) / (v.R1 + v.R2),
      unit: 'V',
      hint: 'V<sub>R2</sub> = V<sub>s</sub> · R2 / (R1 + R2).',
      solution: (v) => [
        `R1 + R2 = ${fmt(v.R1 + v.R2, 'Ω')}`,
        `V<sub>R2</sub> = ${fmt(v.V, 'V')} × ${fmt(v.R2, 'Ω')} / ${fmt(v.R1 + v.R2, 'Ω')} = <b>${fmt((v.V * v.R2) / (v.R1 + v.R2), 'V')}</b>`,
      ],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ target: pick(rng, [4, 8, 9]) }),
      text: (v) => `Set R2 so that it drops <b>${fmt(v.target, 'V')}</b>, then press Check.`,
      sim: kvlSim,
      goal: { check: (s, c, v) => near(s.vd.R2, v.target) },
      hint: 'R1 and R3 together are 3 kΩ. R2 needs the same share of the total resistance as its share of the 12 V.',
      solution: (v) => [
        `R2 / (3 kΩ + R2) = ${v.target} / 12`,
        `R2 = 3 kΩ × ${v.target} / (12 − ${v.target}) = <b>${fmt((3000 * v.target) / (12 - v.target), 'Ω')}</b>`,
      ],
    },
  ],
};

// ---- Lesson 2: KCL ----
// Battery V1 (6 V) with R1 = 1 kΩ, R2 = 2 kΩ and R3 in parallel across it.
export const kclCircuit = (R3) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 6 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'gnd', value: 1000 },
    { id: 'R2', type: 'R', n1: 'a', n2: 'gnd', value: 2000 },
    { id: 'R3', type: 'R', n1: 'a', n2: 'gnd', value: R3 },
  ],
});

// Battery on the left; R1, R2 and R3 are rungs between a left rail (+) and a right rail (−),
// so each value label sits above its own rung. Each rail piece carries the rungs beyond it.
const kclLayout = () => {
  const L = 75, A = 125, Z = 255, Y = [40, 95, 150], B = 185;
  const f = (...ids) => ids.map((el) => ({ el, sign: 1 }));
  return {
    w: 300,
    h: 200,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, 60], b: [L, 130], label: 1 },
      ...['R1', 'R2', 'R3'].map((el, k) => ({ el, draw: 'resistor', a: [A + 25, Y[k]], b: [Z - 25, Y[k]], label: -1 })),
    ],
    wires: [
      { pts: [[L, 60], [L, Y[0]], [A, Y[0]]], flow: f('R1', 'R2', 'R3') },
      { pts: [[A, Y[0]], [A + 25, Y[0]]], flow: f('R1') },
      { pts: [[A, Y[0]], [A, Y[1]]], flow: f('R2', 'R3') },
      { pts: [[A, Y[1]], [A + 25, Y[1]]], flow: f('R2') },
      { pts: [[A, Y[1]], [A, Y[2]], [A + 25, Y[2]]], flow: f('R3') },
      { pts: [[Z - 25, Y[0]], [Z, Y[0]], [Z, Y[1]]], flow: f('R1') },
      { pts: [[Z - 25, Y[1]], [Z, Y[1]]], flow: f('R2') },
      { pts: [[Z, Y[1]], [Z, Y[2]]], flow: f('R1', 'R2') },
      { pts: [[Z - 25, Y[2]], [Z, Y[2]]], flow: f('R3') },
      { pts: [[Z, Y[2]], [Z, B], [L, B], [L, 130]], flow: f('R1', 'R2', 'R3') },
    ],
    junctions: [[A, Y[0]], [A, Y[1]], [Z, Y[1]], [Z, Y[2]]],
  };
};

const branch = (id, n) => ({ label: `I${n}`, unit: 'A', get: (s) => s.i[id] });
const batteryI = { label: 'Battery current', unit: 'A', get: (s) => Math.abs(s.i.V1) };
const kclSim = {
  layout: kclLayout(),
  controls: [{ id: 'R3', label: 'R3', min: 500, max: 6000, step: 500, value: 6000, unit: 'Ω' }],
  build: (c) => kclCircuit(c.R3),
  readouts: [branch('R1', 1), branch('R2', 2), branch('R3', 3), batteryI],
};

const kcl = {
  id: 'ca-u2-l2',
  title: 'Kirchhoff’s current law',
  sources: [
    { title: LIEC, where: 'ch. 6, “Current divider circuits”, “Kirchhoff’s Current Law (KCL)”', url: `${LIEC_URL}DC_6.html` },
    { title: LIEC, where: 'ch. 5, “Simple parallel circuits”', url: `${LIEC_URL}DC_5.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'In <b>parallel</b>, every branch has the same voltage across it: here, the battery’s full 6 V. The branch currents then meet again. <b>Kirchhoff’s current law (KCL)</b> says that at any node, the current flowing in equals the current flowing out: nothing piles up.',
      figure: { layout: kclLayout(), build: () => kclCircuit(2000) },
    },
    {
      type: 'sim',
      text: 'R1 = 1 kΩ, R2 = 2 kΩ and R3 sit across a 6 V battery. Change <b>R3</b> until the battery supplies <b>15 mA</b>.',
      sim: kclSim,
      goal: { check: (s) => near(Math.abs(s.i.V1), 0.015), done: 'I1 + I2 + I3 = 6 + 3 + 6 = 15 mA, exactly what the battery supplies.' },
    },
    {
      type: 'choice',
      text: 'When you lowered R3, what happened to the currents in <b>R1 and R2</b>?',
      options: ['Nothing: each still has the full 6 V across it', 'They fell, because R3 took their current', 'They rose along with I3', 'They reversed direction'],
      answer: 0,
      hint: 'What voltage does each branch see?',
      why: 'Each branch is connected straight across the battery, so its current is 6 V divided by its own resistance. Only I3 and the total change.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [10, 12, 20]), b: pick(rng, [3, 5, 8]), c: pick(rng, [4, 6, 9]) }),
      text: (v) => `Four wires meet at a node. ${v.a} mA and ${v.b} mA flow <b>in</b> on two of them, and ${v.c} mA flows <b>out</b> on the third. How much flows out on the fourth?`,
      answer: (v) => (v.a + v.b - v.c) / 1000,
      unit: 'A',
      hint: 'Current in = current out.',
      solution: (v) => [`In: ${v.a} + ${v.b} = ${v.a + v.b} mA.`, `Out on the fourth wire: ${v.a + v.b} − ${v.c} = <b>${v.a + v.b - v.c} mA</b>`],
    },
    {
      type: 'explain',
      text: 'For two resistors in parallel, the total current splits in the opposite proportion to their resistance: the <b>current divider</b>, I<sub>1</sub> = I · R2 / (R1 + R2). The smaller resistor takes the bigger share.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ I: pick(rng, [10, 20, 30]) / 1000, R1: pick(rng, [1000, 2000]), R2: pick(rng, [3000, 4000]) }),
      text: (v) => `${fmt(v.I, 'A')} splits between R1 = ${fmt(v.R1, 'Ω')} and R2 = ${fmt(v.R2, 'Ω')} in parallel. How much flows through R1?`,
      answer: (v) => (v.I * v.R2) / (v.R1 + v.R2),
      unit: 'A',
      hint: 'I<sub>1</sub> = I · R2 / (R1 + R2): R1’s share uses the <i>other</i> resistor on top.',
      solution: (v) => [`I<sub>1</sub> = ${fmt(v.I, 'A')} × ${fmt(v.R2, 'Ω')} / ${fmt(v.R1 + v.R2, 'Ω')} = <b>${fmt((v.I * v.R2) / (v.R1 + v.R2), 'A')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ target: pick(rng, [12, 13, 21]) / 1000 }),
      text: (v) => `Set R3 so the battery supplies <b>${fmt(v.target, 'A')}</b>, then press Check.`,
      sim: kclSim,
      goal: { check: (s, c, v) => near(Math.abs(s.i.V1), v.target) },
      hint: 'R1 and R2 always take 6 mA + 3 mA = 9 mA. R3 has to supply the rest.',
      solution: (v) => [
        `I3 = ${fmt(v.target, 'A')} − 9 mA = ${fmt(v.target - 0.009, 'A')}`,
        `R3 = 6 V / ${fmt(v.target - 0.009, 'A')} = <b>${fmt(6 / (v.target - 0.009), 'Ω')}</b>`,
      ],
    },
  ],
};

// ---- Lesson 3: series-parallel ----
// Battery V1 (12 V), R1 = 1 kΩ from a to b, then R2 = 2 kΩ and R3 in parallel from b to gnd.
export const spCircuit = (R3) => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: 12 },
    { id: 'R1', type: 'R', n1: 'a', n2: 'b', value: 1000 },
    { id: 'R2', type: 'R', n1: 'b', n2: 'gnd', value: 2000 },
    { id: 'R3', type: 'R', n1: 'b', n2: 'gnd', value: R3 },
  ],
});

// Battery on the left, R1 along the top, then R2 and R3 as rungs between two rails.
const spLayout = () => {
  const L = 75, T = 35, A = 200, Z = 280, Y2 = 75, Y3 = 135, B = 175;
  const f = (...ids) => ids.map((el) => ({ el, sign: 1 }));
  return {
    w: 300,
    h: 190,
    parts: [
      { el: 'V1', draw: 'battery', a: [L, 60], b: [L, 140], label: 1 },
      { el: 'R1', draw: 'resistor', a: [105, T], b: [175, T], label: -1 },
      { el: 'R2', draw: 'resistor', a: [A + 15, Y2], b: [Z - 15, Y2], label: -1 },
      { el: 'R3', draw: 'resistor', a: [A + 15, Y3], b: [Z - 15, Y3], label: -1 },
    ],
    wires: [
      { pts: [[L, 60], [L, T], [105, T]], flow: f('R1') },
      { pts: [[175, T], [A, T], [A, Y2]], flow: f('R1') },
      { pts: [[A, Y2], [A + 15, Y2]], flow: f('R2') },
      { pts: [[A, Y2], [A, Y3], [A + 15, Y3]], flow: f('R3') },
      { pts: [[Z - 15, Y2], [Z, Y2], [Z, Y3]], flow: f('R2') },
      { pts: [[Z - 15, Y3], [Z, Y3]], flow: f('R3') },
      { pts: [[Z, Y3], [Z, B], [L, B], [L, 140]], flow: f('R1') },
    ],
    junctions: [[A, Y2], [Z, Y3]],
  };
};

const spSim = {
  layout: spLayout(),
  controls: [{ id: 'R3', label: 'R3', min: 500, max: 10000, step: 500, value: 10000, unit: 'Ω' }],
  build: (c) => spCircuit(c.R3),
  readouts: [
    { label: 'V across R2 ∥ R3', unit: 'V', get: (s) => s.vd.R2 },
    { label: 'I through R1', unit: 'A', get: (s) => s.i.R1 },
    branch('R2', 2),
    branch('R3', 3),
  ],
};
const par = (a, b) => (a * b) / (a + b);

const seriesParallel = {
  id: 'ca-u2-l3',
  title: 'Series-parallel circuits',
  sources: [
    { title: LIEC, where: 'ch. 7, “What is a series-parallel circuit?”, “Analysis technique”', url: `${LIEC_URL}DC_7.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Most circuits mix series and parallel. To solve one, <b>reduce</b> it: replace each parallel group by its equivalent, R<sub>p</sub> = R2·R3 / (R2 + R3), then add series resistances to get the total. The total current is V / R<sub>total</sub>. Then work back out: Ohm’s law for each part, with KVL and KCL as checks.',
      figure: { layout: spLayout(), build: () => spCircuit(2000) },
    },
    {
      type: 'sim',
      text: 'R1 = 1 kΩ feeds R2 = 2 kΩ in parallel with R3. Change <b>R3</b> until the parallel pair has <b>6 V</b> across it.',
      sim: spSim,
      goal: { check: (s) => near(s.vd.R2, 6), done: 'With R3 = 2 kΩ the pair is 1 kΩ, the same as R1, so the two halves split the 12 V evenly.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ R2: pick(rng, [1000, 2000, 6000]), R3: pick(rng, [3000, 6000, 12000]) }),
      text: (v) => `What single resistance equals ${fmt(v.R2, 'Ω')} in parallel with ${fmt(v.R3, 'Ω')}?`,
      answer: (v) => par(v.R2, v.R3),
      unit: 'Ω',
      hint: 'Product over sum: R2·R3 / (R2 + R3).',
      solution: (v) => [`R<sub>p</sub> = ${fmt(v.R2, 'Ω')} × ${fmt(v.R3, 'Ω')} / ${fmt(v.R2 + v.R3, 'Ω')} = <b>${fmt(par(v.R2, v.R3), 'Ω')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ R1: pick(rng, [1000, 2200]), R: pick(rng, [2000, 4700]) }),
      text: (v) => `R1 = ${fmt(v.R1, 'Ω')} is in series with two equal ${fmt(v.R, 'Ω')} resistors in parallel. What is the total resistance?`,
      answer: (v) => v.R1 + v.R / 2,
      unit: 'Ω',
      hint: 'Two equal resistors in parallel make half of one.',
      solution: (v) => [`${fmt(v.R, 'Ω')} ∥ ${fmt(v.R, 'Ω')} = ${fmt(v.R / 2, 'Ω')}`, `R<sub>total</sub> = ${fmt(v.R1, 'Ω')} + ${fmt(v.R / 2, 'Ω')} = <b>${fmt(v.R1 + v.R / 2, 'Ω')}</b>`],
    },
    {
      type: 'choice',
      text: 'If R3 is taken out of the circuit, what happens to the current from the battery?',
      options: ['It falls: the total resistance goes up', 'It rises: there is one less resistor', 'It stays the same: R1 sets it', 'It drops to zero'],
      answer: 0,
      hint: 'With R3 gone, what is left in place of the parallel pair?',
      why: 'Without R3 the pair becomes just R2 = 2 kΩ, more than R2 ∥ R3, so the total resistance rises and the current falls. It doesn’t stop: R2 still completes the loop.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ R: pick(rng, [2000, 4000, 6000]) }),
      text: (v) => `A 12 V battery drives R1 = 1 kΩ in series with R2 = R3 = ${fmt(v.R, 'Ω')} in parallel. What current flows through R2?`,
      answer: (v) => 12 / (1000 + v.R / 2) / 2,
      unit: 'A',
      hint: 'Find the total current first, then split it between two equal branches.',
      solution: (v) => [
        `R<sub>total</sub> = 1 kΩ + ${fmt(v.R / 2, 'Ω')} = ${fmt(1000 + v.R / 2, 'Ω')}`,
        `I = 12 V / ${fmt(1000 + v.R / 2, 'Ω')} = ${fmt(12 / (1000 + v.R / 2), 'A')}`,
        `The equal branches split it in half: <b>${fmt(12 / (1000 + v.R / 2) / 2, 'A')}</b>`,
      ],
    },
    {
      type: 'sim-task',
      // Targets come from grid settings (1, 2 and 6 kΩ give 4.8, 3 and 1.2 mA).
      gen: (rng) => {
        const R3 = pick(rng, [1000, 2000, 6000]);
        const Rp = par(2000, R3);
        return { R3, Rp, V: (12 * Rp) / (1000 + Rp), target: (12 * Rp) / (1000 + Rp) / R3 };
      },
      text: (v) => `Set R3 so that <b>${fmt(v.target, 'A')}</b> flows through it, then press Check.`,
      sim: spSim,
      goal: { check: (s, c, v) => near(s.i.R3, v.target) },
      hint: 'A smaller R3 takes more current, but it also lowers the voltage across the pair. Try values and watch I3.',
      solution: (v) => [
        `R3 = <b>${fmt(v.R3, 'Ω')}</b>: R2 ∥ R3 = ${fmt(v.Rp, 'Ω')}, so V<sub>pair</sub> = 12 V × ${fmt(v.Rp, 'Ω')} / ${fmt(1000 + v.Rp, 'Ω')} = ${fmt(v.V, 'V')}`,
        `I3 = ${fmt(v.V, 'V')} / ${fmt(v.R3, 'Ω')} = ${fmt(v.target, 'A')}`,
      ],
    },
  ],
};

export default { id: 'ca-u2', title: 'KVL & KCL', lessons: [kvl, kcl, seriesParallel] };
