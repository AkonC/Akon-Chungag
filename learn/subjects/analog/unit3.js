// Analog Electronics, Unit 3: BJT amplifiers. Voltage-divider bias on the circuit solver, then
// the small-signal model and the common-emitter amplifier on scene sims.
import { formatSI as fmt, near, minus } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';
import { solveDC } from '../../js/solver.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const FIORE = 'Fiore, Semiconductor Devices: Theory and Application';
const FIORE_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/';
const FIORE_54 = `${FIORE_URL}05%3A_BJT_Biasing/5.4%3A_Voltage_Divider_Bias`;
const FIORE_72 = `${FIORE_URL}07%3A_BJT_Small_Signal_Amplifiers/7.2%3A_Simplified_AC_Model_of_the_BJT`;
const FIORE_73 = `${FIORE_URL}07%3A_BJT_Small_Signal_Amplifiers/7.3%3A_Common_Emitter_Amplifier`;
const LIEC3 = 'Kuphaldt, Lessons In Electric Circuits, Vol. III (Semiconductors)';
const SEMI4_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI_4.html';

const VCC = 12, R2 = 4700, RC = 2200, RE = 1000, BETA = 150, VT = 0.026;

// ---- Lesson 1: voltage-divider bias ----
// R1 (top) and R2 set the base; R_C from V_CC to the collector; R_E from the emitter to ground.
export const biasCircuit = (R1) => ({
  elements: [
    { id: 'VCC', type: 'V', n1: 'vcc', n2: 'gnd', value: VCC },
    { id: 'R1', type: 'R', n1: 'vcc', n2: 'b', value: R1 },
    { id: 'R2', type: 'R', n1: 'b', n2: 'gnd', value: R2 },
    { id: 'RC', type: 'R', n1: 'vcc', n2: 'c', value: RC },
    { id: 'Q1', type: 'Q', c: 'c', b: 'b', e: 'e', beta: BETA },
    { id: 'RE', type: 'R', n1: 'e', n2: 'gnd', value: RE },
  ],
});
// The divider on the left, the transistor with R_C above and R_E below, V_CC on the right.
const biasLayout = () => {
  const L = 90, X = 172, T = 22, G = 228, B = 125, V = 290;
  const f = (...ids) => ids.map((el) => ({ el, sign: 1 }));
  return {
    w: 315,
    h: 250,
    parts: [
      { el: 'R1', draw: 'resistor', a: [L, 40], b: [L, 100], label: 1 },
      { el: 'R2', draw: 'resistor', a: [L, 150], b: [L, 210], label: 1 },
      { el: 'Q1', draw: 'npn', at: [160, B] },
      { el: 'RC', draw: 'resistor', a: [X, 35], b: [X, 80], label: -1 },
      { el: 'RE', draw: 'resistor', a: [X, 170], b: [X, 215], label: -1 },
      { el: 'VCC', draw: 'battery', a: [V, 60], b: [V, 200], label: 1 },
    ],
    wires: [
      { pts: [[V, 60], [V, T], [X, T]], flow: f('RC', 'R1') },
      { pts: [[X, T], [L, T], [L, 40]], flow: f('R1') },
      { pts: [[X, T], [X, 35]], flow: f('RC') },
      { pts: [[L, 100], [L, B]], flow: f('R1') },
      { pts: [[L, B], [L, 150]], flow: f('R2') },
      { pts: [[L, B], [130, B]], flow: f('Q1.b') },
      { pts: [[X, 80], [X, 93]], flow: f('RC') },
      { pts: [[X, 157], [X, 170]], flow: f('RE') },
      { pts: [[X, 215], [X, G]], flow: f('RE') },
      { pts: [[L, 210], [L, G], [X, G]], flow: f('R2') },
      { pts: [[X, G], [V, G], [V, 200]], flow: f('RE', 'R2') },
    ],
    junctions: [[X, T], [L, B], [X, G]],
    grounds: [[X, G]],
  };
};
const biasSim = {
  layout: biasLayout(),
  controls: [{ id: 'R1', label: 'R1', min: 6000, max: 45000, step: 1000, value: 45000, unit: 'Ω' }],
  build: (c) => biasCircuit(c.R1),
  readouts: [
    { label: 'Base voltage', unit: 'V', get: (s) => s.v.b },
    { label: 'Collector current', unit: 'A', get: (s) => s.i.Q1 },
    { label: 'Collector to emitter', unit: 'V', get: (s) => s.vd.Q1 },
  ],
};

const bias = {
  id: 'analog-u3-l1',
  title: 'Voltage-divider bias',
  sources: [
    { title: FIORE, where: '§5.4 Voltage Divider Bias', url: FIORE_54 },
    { title: LIEC3, where: 'ch. 4, “Voltage divider bias”', url: SEMI4_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Before a transistor can amplify, it needs a steady DC operating point, its <b>bias</b>. In <b>voltage-divider bias</b>, R1 and R2 fix the base voltage. The emitter sits about 0.7 V lower, so R<sub>E</sub> fixes the emitter current, and the collector current is almost the same. R<sub>C</sub> turns that current into a collector voltage. An amplifier wants V<sub>CE</sub> near the <b>middle</b> of the supply, so the signal can swing both ways.',
      figure: { layout: biasLayout(), build: () => biasCircuit(17000) },
    },
    {
      type: 'sim',
      text: 'Here V<sub>CC</sub> = 12 V, R2 = 4.7 kΩ, R<sub>C</sub> = 2.2 kΩ, R<sub>E</sub> = 1 kΩ and β = 150. Lower <b>R1</b> to raise the base voltage, until V<sub>CE</sub> is between <b>5.5 V and 6.5 V</b>.',
      sim: biasSim,
      goal: {
        check: (s) => s.vd.Q1 >= 5.5 && s.vd.Q1 <= 6.5,
        done: 'At R1 = 17 kΩ the base sits near 2.55 V, about 1.84 mA flows and V<sub>CE</sub> ≈ 6.1 V: room to swing either way.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ R1: pick(rng, [15000, 22000, 33000]), R2: pick(rng, [3300, 4700]) }),
      text: (v) => `V<sub>CC</sub> = 12 V, R1 = ${fmt(v.R1, 'Ω')} and R2 = ${fmt(v.R2, 'Ω')}. Ignoring the base current, what is the base voltage?`,
      answer: (v) => (VCC * v.R2) / (v.R1 + v.R2),
      unit: 'V',
      hint: 'It’s a plain voltage divider: V<sub>B</sub> = V<sub>CC</sub> × R2 / (R1 + R2).',
      solution: (v) => [`V<sub>B</sub> = 12 V × ${fmt(v.R2, 'Ω')} / ${fmt(v.R1 + v.R2, 'Ω')} = <b>${fmt((VCC * v.R2) / (v.R1 + v.R2), 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vb: pick(rng, [1.7, 2.2, 3.2]), re: pick(rng, [470, 1000]) }),
      text: (v) => `The base sits at ${fmt(v.vb, 'V')} and R<sub>E</sub> = ${fmt(v.re, 'Ω')}. About how much collector current flows?`,
      answer: (v) => (v.vb - 0.7) / v.re,
      unit: 'A',
      hint: 'V<sub>E</sub> = V<sub>B</sub> − 0.7 V, and I<sub>C</sub> ≈ I<sub>E</sub> = V<sub>E</sub> / R<sub>E</sub>.',
      solution: (v) => [`V<sub>E</sub> = ${fmt(v.vb, 'V')} − 0.7 V = ${fmt(v.vb - 0.7, 'V')}`, `I<sub>C</sub> ≈ ${fmt(v.vb - 0.7, 'V')} / ${fmt(v.re, 'Ω')} = <b>${fmt((v.vb - 0.7) / v.re, 'A')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ ic: pick(rng, [1e-3, 1.5e-3, 2e-3]), rc: pick(rng, [2200, 3300]) }),
      text: (v) => `V<sub>CC</sub> = 12 V, I<sub>C</sub> = ${fmt(v.ic, 'A')}, R<sub>C</sub> = ${fmt(v.rc, 'Ω')} and R<sub>E</sub> = 1 kΩ. Taking I<sub>E</sub> ≈ I<sub>C</sub>, what is V<sub>CE</sub>?`,
      answer: (v) => VCC - v.ic * (v.rc + RE),
      unit: 'V',
      hint: 'Go round the collector loop: V<sub>CE</sub> = V<sub>CC</sub> − I<sub>C</sub>·(R<sub>C</sub> + R<sub>E</sub>).',
      solution: (v) => [`V<sub>CE</sub> = 12 V − ${fmt(v.ic, 'A')} × ${fmt(v.rc + RE, 'Ω')} = <b>${fmt(VCC - v.ic * (v.rc + RE), 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'At R1 = 17 kΩ these shortcuts give I<sub>C</sub> ≈ 1.90 mA, but the sim shows 1.84 mA. Why?',
      options: [
        'The base draws some current from the divider, pulling V<sub>B</sub> down a little',
        'The sim uses a different V<sub>CC</sub>',
        'R<sub>C</sub> takes some of the emitter current',
        'The transistor is saturated',
      ],
      answer: 0,
      hint: 'The shortcut treats the divider as if nothing were connected to its middle.',
      why: 'The shortcut assumes a <b>lightly loaded</b> divider: its own current much bigger than the base current. Here the divider carries about 0.55 mA and the base takes about 12 µA, so the error is only a few percent. Smaller divider resistors would make it smaller still, at the cost of more wasted current.',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const R1 = pick(rng, [12000, 22000, 30000]);
        return { R1, vce: solveDC(biasCircuit(R1)).vd.Q1 };
      },
      text: (v) => `Set R1 so V<sub>CE</sub> = <b>${fmt(v.vce, 'V')}</b>, then press Check.`,
      sim: biasSim,
      goal: { check: (s, c, v) => near(s.vd.Q1, v.vce, 1e-3) },
      hint: 'A bigger R1 lowers the base voltage, so less current flows and V<sub>CE</sub> rises.',
      solution: (v) => [`R1 = <b>${fmt(v.R1, 'Ω')}</b> gives V<sub>CE</sub> = ${fmt(v.vce, 'V')}.`],
    },
  ],
};

// ---- Lesson 2: the small-signal model ----
export const re = (ic) => VT / ic;
const WIGGLE = 0.005; // a ±5 mV input on top of the bias
function smallScene(ic) {
  const mA = ic * 1000, k = 1000 * VT; // k: V_T in mV
  const curve = (x) => mA * Math.exp(x / k);
  return {
    x: [-30, 30],
    y: [0, 10],
    axes: { x: 'ΔVBE (mV)', y: 'IC (mA)' },
    shapes: [
      { type: 'line', from: [-5, 0], to: [-5, 8.6], tone: 'amber', dash: true, width: 1.5 },
      { type: 'line', from: [5, 0], to: [5, 8.6], tone: 'amber', dash: true, width: 1.5 },
      plot(curve, -30, 30, { tone: 'accent', width: 3 }),
      { type: 'line', from: [-30, mA * (1 - 30 / k)], to: [30, mA * (1 + 30 / k)], tone: 'amber', dash: true, width: 2 },
      { type: 'circle', at: [-5, curve(-5)], tone: 'wrong', r: 4 },
      { type: 'circle', at: [5, curve(5)], tone: 'wrong', r: 4 },
      { type: 'circle', at: [0, mA], tone: 'right' },
      { type: 'text', at: [-29, 9.1], text: '±5 mV input', tone: 'amber' },
    ],
  };
}
const smallSim = {
  kind: 'scene',
  controls: [{ id: 'ic', label: 'Bias collector current', min: 0.5e-3, max: 5e-3, step: 0.25e-3, value: 0.5e-3, unit: 'A' }],
  compute: (c) => ({ ic: c.ic, re: re(c.ic), ipk: WIGGLE / re(c.ic) }),
  draw: (c) => smallScene(c.ic),
  readouts: [
    { label: 'r′e', unit: 'Ω', get: (s) => s.re },
    { label: 'Signal current peak', unit: 'A', get: (s) => s.ipk },
  ],
};

const small = {
  id: 'analog-u3-l2',
  title: 'The small-signal model',
  sources: [{ title: FIORE, where: '§7.2 Simplified AC Model of the BJT', url: FIORE_72 }],
  steps: [
    {
      type: 'explain',
      text: 'An amplifier’s input is a <b>small signal</b> riding on the DC bias: a few millivolts added to V<sub>BE</sub>. Zoom in on the I<sub>C</sub>–V<sub>BE</sub> curve around the bias point (green) and it is nearly a straight line (dashed). The line’s slope is I<sub>C</sub>/26 mV, so to a small signal the base–emitter junction looks like a resistor, <b>r′e = 26 mV / I<sub>C</sub></b>.',
      figure: { kind: 'scene', draw: () => smallScene(2e-3) },
    },
    {
      type: 'sim',
      text: 'The amber lines mark a ±5 mV input. Raise the bias current and watch the curve steepen. Set the bias so that <b>r′e = 13 Ω</b>.',
      sim: smallSim,
      goal: {
        check: (s) => near(s.re, 13, 1e-6),
        done: 'At 2 mA, r′e = 26 mV / 2 mA = 13 Ω, and the ±5 mV input makes about ±0.38 mA of signal current.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ ic: pick(rng, [0.4e-3, 1.3e-3, 2.6e-3, 5.2e-3]) }),
      text: (v) => `A transistor is biased at I<sub>C</sub> = ${fmt(v.ic, 'A')}. What is its r′e?`,
      answer: (v) => re(v.ic),
      unit: 'Ω',
      hint: 'r′e = 26 mV / I<sub>C</sub>.',
      solution: (v) => [`r′e = 26 mV / ${fmt(v.ic, 'A')} = <b>${fmt(re(v.ic), 'Ω')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vbe: pick(rng, [0.002, 0.005]), ic: pick(rng, [1e-3, 2.6e-3]) }),
      text: (v) => `A transistor biased at ${fmt(v.ic, 'A')} gets a ${fmt(v.vbe, 'V')} peak signal across its base–emitter junction. What is the peak signal current i<sub>c</sub>?`,
      answer: (v) => v.vbe / re(v.ic),
      unit: 'A',
      hint: 'Find r′e first, then i<sub>c</sub> = v<sub>be</sub> / r′e.',
      solution: (v) => [`r′e = 26 mV / ${fmt(v.ic, 'A')} = ${fmt(re(v.ic), 'Ω')}`, `i<sub>c</sub> = ${fmt(v.vbe, 'V')} / ${fmt(re(v.ic), 'Ω')} = <b>${fmt(v.vbe / re(v.ic), 'A')}</b>`],
    },
    {
      type: 'choice',
      text: 'You double the bias current. What happens to r′e?',
      options: ['It halves', 'It doubles', 'It stays the same', 'It quadruples'],
      answer: 0,
      hint: 'r′e = 26 mV / I<sub>C</sub>.',
      why: 'r′e is inversely proportional to I<sub>C</sub>: twice the current, half the resistance (and a steeper curve).',
    },
    {
      type: 'choice',
      text: 'Why does a <b>big</b> input swing distort the output?',
      options: [
        'The curve bends, so the straight-line r′e model stops holding',
        'r′e is negative for big signals',
        'The base current stops flowing',
        'The collector voltage is fixed',
      ],
      answer: 0,
      hint: 'Compare the curve and the dashed line far from the bias point.',
      why: 'The exponential curve rises faster on the positive swing than it falls on the negative one, so a large sine comes out lopsided. The small-signal model only holds for a few millivolts.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ target: pick(rng, [26, 10.4, 6.5]) }),
      text: (v) => `Bias the transistor so that <b>r′e = ${fmt(v.target, 'Ω')}</b>, then press Check.`,
      sim: smallSim,
      goal: { check: (s, c, v) => near(s.re, v.target, 1e-6) },
      hint: 'Turn r′e = 26 mV / I<sub>C</sub> around: I<sub>C</sub> = 26 mV / r′e.',
      solution: (v) => [`I<sub>C</sub> = 26 mV / ${fmt(v.target, 'Ω')} = <b>${fmt(VT / v.target, 'A')}</b>`],
    },
  ],
};

// ---- Lesson 3: the common-emitter amplifier ----
// Biased at I_C = 2.6 mA (r′e = 10 Ω) with R_C = 2.2 kΩ, so the collector rests at 6.28 V. The
// emitter rests at about 2.6 V, so the collector saturates near 2.8 V and cuts off at 12 V.
const IQ = 2.6e-3, VCQ = VCC - IQ * RC, LO = 2.8, HI = VCC;
export const ceOut = (rsw, vin) => {
  const gain = -RC / (re(IQ) + rsw);
  const swing = Math.abs(gain) * vin;
  const lo = Math.max(LO, VCQ - swing), hi = Math.min(HI, VCQ + swing);
  return { gain, vppOut: hi - lo, lo, hi };
};
const clip = (v) => Math.min(HI, Math.max(LO, v));
// Time across two periods. The input sits in a band at the top (its own scale); the collector
// voltage below, in volts, between its saturation and cutoff limits.
function ceScene(rsw, vin) {
  const { gain } = ceOut(rsw, vin);
  const s = (t) => Math.sin(2 * Math.PI * t);
  return {
    x: [0, 2],
    y: [0, 17.5],
    aspect: 1.25,
    axes: null,
    grid: false,
    shapes: [
      { type: 'line', from: [0, 15], to: [2, 15], tone: 'muted', width: 1 },
      plot((t) => 15 + (vin / 0.05) * 1.6 * s(t), 0, 2, { tone: 'amber', width: 2 }),
      { type: 'text', at: [0.02, 17.05], text: `input ±${Math.round(vin * 1000)} mV`, tone: 'amber' },
      { type: 'line', from: [0, HI], to: [2, HI], tone: 'wrong', dash: true, width: 1.5 },
      { type: 'line', from: [0, LO], to: [2, LO], tone: 'wrong', dash: true, width: 1.5 },
      { type: 'line', from: [0, VCQ], to: [2, VCQ], tone: 'muted', dash: true, width: 1 },
      { type: 'line', from: [0, 0], to: [2, 0], tone: 'muted', width: 1 },
      plot((t) => clip(VCQ + gain * vin * s(t)), 0, 2, { tone: 'accent', width: 3, n: 240 }),
      { type: 'text', at: [1.98, 12.35], text: '12 V: cutoff', anchor: 'end', tone: 'wrong' },
      { type: 'text', at: [1.98, 1.6], text: '2.8 V: saturation', anchor: 'end', tone: 'wrong' },
      { type: 'text', at: [0.02, 0.35], text: '0 V', tone: 'muted' },
      { type: 'text', at: [1, 0.35], text: 'collector voltage', anchor: 'middle', tone: 'accent' },
    ],
  };
}
const ceSim = {
  kind: 'scene',
  controls: [
    { id: 'rsw', label: 'Swamping resistor', min: 0, max: 400, step: 10, value: 0, unit: 'Ω' },
    { id: 'vin', label: 'Input peak', min: 0.005, max: 0.05, step: 0.005, value: 0.01, unit: 'V' },
  ],
  compute: (c) => ceOut(c.rsw, c.vin),
  draw: (c) => ceScene(c.rsw, c.vin),
  readouts: [
    { label: 'Voltage gain', unit: '', get: (s) => s.gain },
    { label: 'Output peak-to-peak', unit: 'V', get: (s) => s.vppOut },
  ],
};
const avOf = (rc, ic, rE) => -rc / (re(ic) + rE);

const ce = {
  id: 'analog-u3-l3',
  title: 'The common-emitter amplifier',
  sources: [
    { title: FIORE, where: '§7.3 Common Emitter Amplifier (voltage gain, swamping)', url: FIORE_73 },
    { title: LIEC3, where: 'ch. 4, “The common-emitter amplifier”', url: SEMI4_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'In a <b>common-emitter amplifier</b> the signal goes in at the base and comes out at the collector. A rise at the base pulls more current through R<sub>C</sub>, so the collector <b>falls</b>: the output is inverted. The voltage gain is <b>A<sub>v</sub> = −r<sub>C</sub> / (r′e + r<sub>E</sub>)</b>, where r<sub>C</sub> is R<sub>C</sub> (in parallel with any load) and r<sub>E</sub> is the emitter resistance the signal sees: a <b>swamping</b> resistor left unbypassed. Ours is biased at 2.6 mA (r′e = 10 Ω) with R<sub>C</sub> = 2.2 kΩ and no load, so the collector rests at 6.28 V.',
      figure: { kind: 'scene', draw: () => ceScene(100, 0.03) },
    },
    {
      type: 'sim',
      text: 'With no swamping resistor the gain is −2.2 kΩ / 10 Ω = −220. Add swamping resistance until the gain is <b>−20</b>.',
      sim: ceSim,
      goal: {
        check: (s) => near(s.gain, -20, 1e-6),
        done: '−2.2 kΩ / (10 Ω + 100 Ω) = −20. Less gain, but now it barely depends on r′e.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ rc: pick(rng, [3300, 4700, 10000]), ic: pick(rng, [1e-3, 2e-3, 2.6e-3]), rE: pick(rng, [100, 220, 470]) }),
      text: (v) => `A common-emitter stage has r<sub>C</sub> = ${fmt(v.rc, 'Ω')}, a ${fmt(v.rE, 'Ω')} swamping resistor and I<sub>C</sub> = ${fmt(v.ic, 'A')}. What is its voltage gain A<sub>v</sub>?`,
      answer: (v) => avOf(v.rc, v.ic, v.rE),
      unit: '',
      hint: 'r′e = 26 mV / I<sub>C</sub>, then A<sub>v</sub> = −r<sub>C</sub> / (r′e + r<sub>E</sub>). Don’t forget the sign.',
      solution: (v) => [
        `r′e = 26 mV / ${fmt(v.ic, 'A')} = ${fmt(re(v.ic), 'Ω')}`,
        `A<sub>v</sub> = −${fmt(v.rc, 'Ω')} / (${fmt(re(v.ic), 'Ω')} + ${fmt(v.rE, 'Ω')}) = <b>${minus(Number(avOf(v.rc, v.ic, v.rE).toPrecision(3)))}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'Why add a swamping resistor if it cuts the gain?',
      options: [
        'It makes the gain depend much less on r′e, which drifts with temperature and bias current',
        'It raises the gain at high frequencies',
        'It stops the transistor from conducting',
        'It sets the DC collector voltage to zero',
      ],
      answer: 0,
      hint: 'Which term in r′e + r<sub>E</sub> can you trust?',
      why: 'r′e changes with I<sub>C</sub> and temperature, and the exponential curve distorts big signals. With r<sub>E</sub> much bigger than r′e, the gain is close to −r<sub>C</sub>/r<sub>E</sub>, set by two resistors.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ av: pick(rng, [-20, -35, -50]), vin: pick(rng, [0.01, 0.025, 0.04]) }),
      text: (v) => `An amplifier with A<sub>v</sub> = ${minus(v.av)} gets a ${fmt(v.vin, 'V')} peak input. What is the output’s peak (ignoring its sign)?`,
      answer: (v) => Math.abs(v.av) * v.vin,
      unit: 'V',
      hint: 'Output peak = |A<sub>v</sub>| × input peak.',
      solution: (v) => [`${Math.abs(v.av)} × ${fmt(v.vin, 'V')} = <b>${fmt(Math.abs(v.av) * v.vin, 'V')}</b>, upside down.`],
    },
    {
      type: 'choice',
      text: 'With no swamping resistor (A<sub>v</sub> = −220) and a 20 mV peak input, what happens to the output?',
      options: [
        'It clips at the bottom: the transistor saturates near 2.8 V',
        'It clips at the top, at 12 V',
        'It is a clean 8.8 V peak-to-peak sine',
        'Nothing comes out',
      ],
      answer: 0,
      hint: 'The output would swing ±4.4 V around 6.28 V. Try it in the sim.',
      why: '6.28 V − 4.4 V = 1.88 V is below the 2.8 V saturation limit, so the bottom is flattened. The top only reaches 10.7 V, under 12 V.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, [{ av: -55, rsw: 30 }, { av: -44, rsw: 40 }, { av: -11, rsw: 190 }]),
      text: (v) => `Set the swamping resistor for a gain of <b>${minus(v.av)}</b>, then press Check.`,
      sim: ceSim,
      goal: { check: (s, c, v) => near(s.gain, v.av, 1e-6) },
      hint: 'r′e + r<sub>E</sub> = 2.2 kΩ / |A<sub>v</sub>|, and r′e = 10 Ω.',
      solution: (v) => [`r′e + r<sub>E</sub> = 2.2 kΩ / ${-v.av} = ${fmt(RC / -v.av, 'Ω')}, so r<sub>E</sub> = <b>${fmt(v.rsw, 'Ω')}</b>`],
    },
  ],
};

export default { id: 'analog-u3', title: 'BJT amplifiers', lessons: [bias, small, ce] };
