// Unit 1: Basics: voltage, current, Ohm's law, power.
import { seriesLoop } from '../../js/layouts.js';
import { formatSI as fmt, near, article } from '../../js/answer.js';
import { pick, pickResistor } from '../../js/random.js';

const loop = (V, R, load = 'R1') => ({
  elements: [
    { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: V },
    { id: load, type: 'R', n1: 'a', n2: 'gnd', value: R },
  ],
});

// Free textbooks this unit is checked against. Lesson text is our own wording.
const OPENSTAX = 'OpenStax, University Physics Vol. 2';
const OPENSTAX_URL = 'https://openstax.org/books/university-physics-volume-2/pages/';
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/';
const MODEL_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/';

const readV = { label: 'V', unit: 'V', get: (sol) => sol.vd.V1 };
const readI = (id = 'R1') => ({ label: 'I', unit: 'A', get: (sol) => sol.i[id] });

const voltageAndCurrent = {
  id: 'ca-u1-l1',
  title: 'Voltage & current',
  sources: [
    { title: OPENSTAX, where: '§9.1 Electrical Current', url: `${OPENSTAX_URL}9-1-electrical-current` },
    { title: 'Kuphaldt, Voltage, Current, Resistance, and Basic Circuit Concepts', where: '§4.3 Electric potential and voltage', url: `${MODEL_URL}mod_vir.pdf` },
    { title: LIEC, where: 'ch. 1, “Conventional versus electron flow”', url: `${LIEC_URL}DC_1.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Current</b> is how fast charge flows past a point: I = ΔQ/Δt. It\'s measured in <b>amperes (A)</b>, and 1 A means one coulomb of charge passing each second. The moving dots show it.',
      figure: { layout: seriesLoop(), build: () => loop(9, 1000) },
    },
    {
      type: 'explain',
      text: '<b>Voltage</b> is the energy each coulomb of charge gains or loses between two points, measured in <b>volts (V)</b>: 1 V = 1 joule per coulomb. It only exists <i>between</i> two points. A battery gives charge energy, so its <b>+</b> terminal sits at a higher potential than its − terminal.',
    },
    {
      type: 'sim',
      text: 'Turn the battery up to <b>9 V or more</b> and watch the current.',
      sim: {
        layout: seriesLoop(),
        controls: [{ id: 'V', label: 'Battery voltage', min: 1, max: 12, step: 0.5, value: 3, unit: 'V' }],
        build: (c) => loop(c.V, 1000),
        readouts: [readV, readI()],
      },
      goal: { check: (sol, c) => c.V >= 9, done: 'Faster dots mean more current: more voltage across the same resistor drives more current.' },
    },
    {
      type: 'choice',
      text: 'With the same resistor, what happens to the current if you double the battery voltage?',
      options: ['It halves', 'It doubles', 'It stays the same', 'It drops to zero'],
      answer: 1,
      hint: 'Look back at the sim: 3 V gave 3 mA. What did 6 V give?',
      why: 'For a resistor, current is proportional to voltage: double the voltage, double the current.',
    },
    {
      type: 'explain',
      text: '<b>Conventional current</b> is drawn as if positive charge moves: out of the battery\'s <b>+</b> terminal, around the circuit and back into −. In metal wires the moving charges are electrons, which drift the other way. Most engineering books, and this course, use conventional current.',
      figure: { layout: seriesLoop(), build: () => loop(6, 1000) },
    },
    {
      type: 'choice',
      text: 'Conventional current leaves a battery from which terminal?',
      options: ['The − terminal', 'The + terminal'],
      answer: 1,
      hint: 'Follow the dots out of the battery in the picture.',
      why: 'Conventional current flows out of + and back into −.',
    },
    {
      type: 'choice',
      text: 'A current of 0.004 A is the same as…',
      options: ['40 mA', '0.4 mA', '4 mA', '4 kA'],
      answer: 2,
      hint: '"m" (milli) means one thousandth: 1 mA = 0.001 A.',
      why: '0.004 A = 4 × 0.001 A = 4 mA.',
    },
  ],
};

const ohmsLaw = {
  id: 'ca-u1-l2',
  title: "Ohm's law",
  sources: [
    { title: LIEC, where: 'ch. 2, “How voltage, current, and resistance relate”', url: `${LIEC_URL}DC_2.html` },
    { title: OPENSTAX, where: '§9.4 Ohm’s Law', url: `${OPENSTAX_URL}9-4-ohms-law` },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Ohm\'s law:</b> V = I·R. <b>Resistance</b> R, in <b>ohms (Ω)</b>, measures how strongly a part opposes current. The law holds for <i>ohmic</i> parts such as resistors, where current is proportional to voltage.',
    },
    {
      type: 'sim',
      text: 'The battery is fixed at 10 V. Drag R until the current is <b>2.00 mA</b>.',
      sim: {
        layout: seriesLoop(),
        controls: [{ id: 'R', label: 'Resistance R', min: 1000, max: 10000, step: 500, value: 1000, unit: 'Ω' }],
        build: (c) => loop(10, c.R),
        readouts: [{ label: 'R', unit: 'Ω', get: (sol, c) => c.R }, readI()],
      },
      goal: { check: (sol) => near(sol.i.R1, 0.002), done: 'Right: 10 V / 5 kΩ = 2 mA.' },
    },
    {
      type: 'choice',
      text: 'The voltage stays the same and R gets bigger. What happens to the current?',
      options: ['It increases', 'It stays the same', 'It decreases'],
      answer: 2,
      hint: 'I = V / R. What happens to a fraction when its bottom gets bigger?',
      why: 'I = V / R, so a bigger R means less current.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [5, 6, 9, 12]), R: pickResistor(rng, 1000, 10000) }),
      text: (v) => `A ${fmt(v.V, 'V')} battery is connected across ${article(fmt(v.R, 'Ω'))} ${fmt(v.R, 'Ω')} resistor. What current flows?`,
      figure: { layout: seriesLoop(), build: (c, v) => loop(v.V, v.R) },
      answer: (v) => v.V / v.R,
      unit: 'A',
      hint: 'Rearrange V = I·R to get I = V / R.',
      solution: (v) => ['I = V / R', `I = ${fmt(v.V, 'V')} / ${fmt(v.R, 'Ω')} = <b>${fmt(v.V / v.R, 'A')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ I: pick(rng, [1, 2, 2.5, 3, 4, 5]) / 1000, R: pickResistor(rng, 1000, 4700) }),
      text: (v) => `${fmt(v.I, 'A')} flows through a ${fmt(v.R, 'Ω')} resistor. What is the voltage across it?`,
      answer: (v) => v.I * v.R,
      unit: 'V',
      hint: 'Use V = I·R directly. Convert mA to A first.',
      solution: (v) => ['V = I·R', `V = ${fmt(v.I, 'A')} × ${fmt(v.R, 'Ω')} = <b>${fmt(v.I * v.R, 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [3, 5, 9, 12]), I: pick(rng, [0.5, 1, 1.5, 2, 3]) / 1000 }),
      text: (v) => `A resistor has ${fmt(v.V, 'V')} across it and ${fmt(v.I, 'A')} through it. What is its resistance?`,
      answer: (v) => v.V / v.I,
      unit: 'Ω',
      hint: 'Rearrange V = I·R to get R = V / I.',
      solution: (v) => ['R = V / I', `R = ${fmt(v.V, 'V')} / ${fmt(v.I, 'A')} = <b>${fmt(v.V / v.I, 'Ω')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ R: pick(rng, [1000, 2000, 4000, 5000]), target: pick(rng, [1, 2, 3, 4]) / 1000 }),
      text: (v) => `Set the battery so that exactly <b>${fmt(v.target, 'A')}</b> flows through the ${fmt(v.R, 'Ω')} resistor, then press Check.`,
      sim: {
        layout: seriesLoop(),
        controls: [{ id: 'V', label: 'Battery voltage', min: 0, max: 20, step: 0.5, value: 0, unit: 'V' }],
        build: (c, v) => loop(c.V, v.R),
        readouts: [readV, readI()],
      },
      goal: { check: (sol, c, v) => Boolean(sol) && near(sol.i.R1, v.target) },
      hint: 'Work out the voltage first with V = I·R, then set the slider to it.',
      solution: (v) => [`V = I·R = ${fmt(v.target, 'A')} × ${fmt(v.R, 'Ω')} = <b>${fmt(v.target * v.R, 'V')}</b>`],
    },
  ],
};

const power = {
  id: 'ca-u1-l3',
  title: 'Power',
  sources: [
    { title: 'Kuphaldt, Ohm’s and Joule’s Laws, Resistor Ratings, and Electrical Safety', where: '§4.4 Joule’s Law', url: `${MODEL_URL}mod_ohm.pdf` },
    { title: LIEC, where: 'ch. 2, “Calculating electric power” and “Nonlinear conduction”', url: `${LIEC_URL}DC_2.html` },
    { title: 'Kuphaldt, Sources and Loads, Voltmeters and Ammeters', where: '§6.1 Passive sign convention', url: `${MODEL_URL}mod_sourceload.pdf` },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Power</b> is the rate of energy transfer, measured in <b>watts (W)</b>: 1 W = 1 joule per second. For any part, P = V·I. A resistor turns that energy into heat, and a bulb turns it into light and heat.',
    },
    {
      type: 'sim',
      text: 'We treat this bulb as a fixed 100 Ω resistor (a real filament\'s resistance rises as it heats up). Make it use <b>more than 1 W</b>.',
      sim: {
        layout: seriesLoop({ load: 'B1', loadDraw: 'bulb' }),
        controls: [{ id: 'V', label: 'Battery voltage', min: 0, max: 12, step: 0.5, value: 2, unit: 'V' }],
        build: (c) => loop(c.V, 100, 'B1'),
        readouts: [readV, readI('B1'), { label: 'P', unit: 'W', get: (sol) => sol.p.B1 }],
        dotScale: 1000,
        maxBulbW: 1.44,
      },
      goal: { check: (sol) => Boolean(sol) && sol.p.B1 > 1, done: 'Bright! With R fixed, doubling the voltage gives four times the power.' },
    },
    {
      type: 'explain',
      text: 'Combine P = V·I with Ohm\'s law and you get two more forms: <b>P = I²R</b> and <b>P = V²/R</b>. Use whichever matches what you know.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [5, 9, 12, 24]), I: pick(rng, [0.1, 0.25, 0.5, 2]) }),
      text: (v) => `A device draws ${fmt(v.I, 'A')} from a ${fmt(v.V, 'V')} supply. How much power does it use?`,
      answer: (v) => v.V * v.I,
      unit: 'W',
      hint: 'P = V·I.',
      solution: (v) => ['P = V·I', `P = ${fmt(v.V, 'V')} × ${fmt(v.I, 'A')} = <b>${fmt(v.V * v.I, 'W')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ I: pick(rng, [1, 2, 5, 10]) / 1000, R: pickResistor(rng, 100, 10000) }),
      text: (v) => `${fmt(v.I, 'A')} flows through ${article(fmt(v.R, 'Ω'))} ${fmt(v.R, 'Ω')} resistor. How much power does it turn into heat?`,
      answer: (v) => v.I * v.I * v.R,
      unit: 'W',
      hint: 'You know I and R, so use P = I²R. Convert mA to A first.',
      solution: (v) => ['P = I²R', `P = (${fmt(v.I, 'A')})² × ${fmt(v.R, 'Ω')} = <b>${fmt(v.I * v.I * v.R, 'W')}</b>`],
    },
    {
      type: 'choice',
      text: 'A 100 Ω resistor and a 1 kΩ resistor are each connected across their own 10 V battery. Which one gets hotter?',
      options: ['The 1 kΩ resistor', 'The 100 Ω resistor', 'They heat up equally'],
      answer: 1,
      hint: 'Both have the same V. Which power formula uses only V and R?',
      why: 'P = V²/R: 1 W for the 100 Ω and only 0.1 W for the 1 kΩ. With the same voltage, smaller R means more power.',
    },
    {
      type: 'explain',
      text: '<b>Passive sign convention:</b> if current enters a part at its <b>+</b> terminal, P = V·I is the power it <b>absorbs</b>. A load such as a resistor absorbs positive power. A battery that is supplying power has current leaving its + terminal, so its absorbed power is <b>negative</b>.',
    },
    {
      type: 'choice',
      text: 'A 9 V battery has 0.5 A leaving its + terminal. Using the passive sign convention, what power does it absorb?',
      options: ['+4.5 W', '18 W', '−4.5 W', '0 W'],
      answer: 2,
      hint: 'Current leaves + instead of entering it, so flip the sign of V·I.',
      why: 'V·I = 9 × 0.5 = 4.5 W, but current leaves the + terminal, so P<sub>absorbed</sub> = −4.5 W. The battery is delivering 4.5 W.',
    },
  ],
};

export default { id: 'ca-u1', title: 'Basics', lessons: [voltageAndCurrent, ohmsLaw, power] };
