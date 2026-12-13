// Analog Electronics, Unit 4: MOSFET amplifiers. Voltage-divider bias on the circuit solver (the
// square law sets the current a current source carries from drain to source), then
// transconductance and the common-source amplifier on scene sims.
import { formatSI as fmt, formatValue, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';
import { lowSide } from '../../js/mosfet.js';
import { SMALL } from '../semi/unit4.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const FIORE = 'Fiore, Semiconductor Devices: Theory and Application';
const FIORE_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/';
const FIORE_124 = `${FIORE_URL}12%3A_Metal_Oxide_Semiconductor_FETs_(MOSFETs)/12.4%3A_The_E-MOSFET`;
const FIORE_126 = `${FIORE_URL}12%3A_Metal_Oxide_Semiconductor_FETs_(MOSFETs)/12.6%3A_E-MOSFET_Biasing`;
const FIORE_132 = `${FIORE_URL}13%3A_MOSFET_Small_Signal_Amplifiers/13.2%3A_MOSFET_Common_Source_Amplifiers`;
const FIORE_72 = `${FIORE_URL}07%3A_BJT_Small_Signal_Amplifiers/7.2%3A_Simplified_AC_Model_of_the_BJT`;

// Semiconductors unit 4's small nMOS (k = 1 mA/V², V_th = 1.5 V) with a 12 V supply,
// R1 = 300 kΩ and R_D = 1.5 kΩ.
const VDD = 12, R1 = 300e3, RD = 1500;
const gateV = (R2) => (VDD * R2) / (R1 + R2);
export const dividerBias = (R2) => ({ vg: gateV(R2), ...lowSide({ vg: gateV(R2), vdd: VDD, rd: RD, ...SMALL }) });

// Transconductance, the slope of I_D against V_GS: 2k(V_GS − V_th), in siemens.
export const gm = (vgs) => (vgs > SMALL.vth ? 2 * SMALL.k * (vgs - SMALL.vth) : 0);

// The common-source stage of lesson 3: biased at 4 mA (V_GS = 3.5 V, g_m = 4 mS, drain at 6 V),
// R_D = 1.5 kΩ, and a 3 kΩ load that brings r_D down to 1 kΩ.
const GM = 4e-3, RLOAD = 3000;
const rD = (load) => (load ? (RD * RLOAD) / (RD + RLOAD) : RD);
export const csGain = (rs, load) => (-GM * rD(load)) / (GM * rs + 1);

// ---- Lesson 1: gate bias ----
export const biasCircuit = (R2) => ({
  elements: [
    { id: 'VDD', type: 'V', n1: 'vdd', n2: 'gnd', value: VDD },
    { id: 'R1', type: 'R', n1: 'vdd', n2: 'g', value: R1 },
    { id: 'R2', type: 'R', n1: 'g', n2: 'gnd', value: R2 },
    { id: 'RD', type: 'R', n1: 'vdd', n2: 'd', value: RD },
    { id: 'M1', type: 'I', n1: 'd', n2: 'gnd', value: dividerBias(R2).id },
  ],
});
// The divider down the left into the gate, R_D above the drain, the source straight to ground,
// V_DD down the right. No current flows along the gate wire.
const biasLayout = () => {
  const L = 90, X = 172, T = 22, G = 228, B = 125, V = 290;
  const f = (...ids) => ids.map((el) => ({ el, sign: 1 }));
  return {
    w: 315,
    h: 250,
    parts: [
      { el: 'R1', draw: 'resistor', a: [L, 40], b: [L, 100], label: 1 },
      { el: 'R2', draw: 'resistor', a: [L, 150], b: [L, 210], label: 1 },
      { el: 'M1', draw: 'nmos', at: [160, B], label: false },
      { el: 'RD', draw: 'resistor', a: [X, 35], b: [X, 80], label: -1 },
      { el: 'VDD', draw: 'battery', a: [V, 60], b: [V, 200], label: 1 },
    ],
    wires: [
      { pts: [[V, 60], [V, T], [X, T]], flow: f('RD', 'R1') },
      { pts: [[X, T], [L, T], [L, 40]], flow: f('R1') },
      { pts: [[X, T], [X, 35]], flow: f('RD') },
      { pts: [[L, 100], [L, B]], flow: f('R1') },
      { pts: [[L, B], [L, 150]], flow: f('R2') },
      { pts: [[L, B], [130, B]], flow: [] },
      { pts: [[X, 80], [X, 93]], flow: f('RD') },
      { pts: [[X, 157], [X, G]], flow: f('M1') },
      { pts: [[L, 210], [L, G], [X, G]], flow: f('R2') },
      { pts: [[X, G], [V, G], [V, 200]], flow: f('M1', 'R2') },
    ],
    junctions: [[X, T], [L, B], [X, G]],
    grounds: [[X, G]],
  };
};
const biasSim = {
  layout: biasLayout(),
  controls: [{ id: 'R2', label: 'R2', min: 20e3, max: 400e3, step: 10e3, value: 20e3, unit: 'Ω' }],
  build: (c) => biasCircuit(c.R2),
  readouts: [
    { label: 'V_G', unit: 'V', get: (s) => s.v.g },
    { label: 'I_D', unit: 'A', get: (s) => s.i.M1 },
    { label: 'V_DS', unit: 'V', get: (s) => s.v.d },
  ],
};

const bias = {
  id: 'analog-u4-l1',
  title: 'Gate bias',
  sources: [{ title: FIORE, where: '§12.6.1 Voltage Divider Bias', url: FIORE_126 }],
  steps: [
    {
      type: 'explain',
      text: 'A MOSFET amplifier needs a DC operating point too. In <b>voltage-divider bias</b>, R1 and R2 set the gate voltage V<sub>G</sub>, and with the source grounded, <b>V<sub>GS</sub> = V<sub>G</sub></b>. The gate draws almost no current, so the divider is not loaded, unlike a BJT’s base divider: R1 and R2 can be hundreds of kilohms, and V<sub>G</sub> is simply V<sub>DD</sub>·R2/(R1 + R2). The square law then gives I<sub>D</sub>, and R<sub>D</sub> turns it into a drain voltage.',
      figure: { layout: biasLayout(), build: () => biasCircuit(120e3) },
    },
    {
      type: 'sim',
      text: 'Here V<sub>DD</sub> = 12 V, R1 = 300 kΩ, R<sub>D</sub> = 1.5 kΩ, and the nMOS has k = 1 mA/V² and V<sub>th</sub> = 1.5 V. Raise <b>R2</b> until V<sub>DS</sub> is between <b>5 V and 7 V</b>, near the middle of the supply.',
      sim: biasSim,
      goal: {
        check: (s) => s.v.d >= 5 && s.v.d <= 7,
        done: 'Mid-supply leaves room for the drain to swing both ways. Notice how sharply V<sub>DS</sub> moves with R2: I<sub>D</sub> goes as the square of the overdrive.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vdd: pick(rng, [9, 12, 15]), r1: pick(rng, [220e3, 470e3]), r2: pick(rng, [100e3, 150e3]) }),
      text: (v) => `A ${v.vdd} V supply feeds a gate divider with R1 = ${fmt(v.r1, 'Ω')} on top and R2 = ${fmt(v.r2, 'Ω')} below. The source is grounded. What is V<sub>GS</sub>?`,
      answer: (v) => (v.vdd * v.r2) / (v.r1 + v.r2),
      unit: 'V',
      hint: 'No gate current loads the divider, so V<sub>GS</sub> = V<sub>G</sub> = V<sub>DD</sub>·R2/(R1 + R2).',
      solution: (v) => [`V<sub>GS</sub> = ${v.vdd} V × ${fmt(v.r2, 'Ω')} / ${fmt(v.r1 + v.r2, 'Ω')} = <b>${fmt((v.vdd * v.r2) / (v.r1 + v.r2), 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vg: pick(rng, [2.8, 3.2, 3.7]) }),
      text: (v) => `The divider sets V<sub>G</sub> = ${v.vg} V on an nMOS with k = 1 mA/V² and V<sub>th</sub> = 1.5 V, in saturation. What is I<sub>D</sub>?`,
      answer: (v) => SMALL.k * (v.vg - SMALL.vth) ** 2,
      unit: 'A',
      hint: 'V<sub>GS</sub> = V<sub>G</sub>, and I<sub>D</sub> = k(V<sub>GS</sub> − V<sub>th</sub>)².',
      solution: (v) => [`I<sub>D</sub> = 1 mA/V² × (${v.vg} − 1.5 V)² = <b>${fmt(SMALL.k * (v.vg - SMALL.vth) ** 2, 'A')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ id: pick(rng, [2e-3, 3.5e-3, 5e-3]), rd: pick(rng, [1000, 1500]) }),
      text: (v) => `With V<sub>DD</sub> = 12 V, ${fmt(v.id, 'A')} flows through R<sub>D</sub> = ${fmt(v.rd, 'Ω')}. What is V<sub>DS</sub>?`,
      answer: (v) => VDD - v.id * v.rd,
      unit: 'V',
      hint: 'The source is grounded, so V<sub>DS</sub> = V<sub>DD</sub> − I<sub>D</sub>·R<sub>D</sub>.',
      solution: (v) => [`V<sub>DS</sub> = 12 V − ${fmt(v.id, 'A')} × ${fmt(v.rd, 'Ω')} = <b>${fmt(VDD - v.id * v.rd, 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'With R2 = 300 kΩ, V<sub>DS</sub> is under 1 V, and raising R2 further hardly changes I<sub>D</sub>. What has happened?',
      options: [
        'The MOSFET has left saturation for its ohmic region: R<sub>D</sub> now sets the current, as if a switch had closed',
        'The MOSFET has turned off',
        'The gate has started drawing current from the divider',
        'The MOSFET has broken down',
      ],
      answer: 0,
      hint: 'Compare V<sub>DS</sub> with V<sub>GS</sub> − V<sub>th</sub> = 4.5 V.',
      why: 'The square law asks for more current than R<sub>D</sub> can pass from 12 V, so V<sub>DS</sub> drops below V<sub>GS</sub> − V<sub>th</sub> and the MOSFET is ohmic. The current is then about 12 V / 1.5 kΩ, set by the resistor: useless as an amplifier, fine as a switch.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ r2: pick(rng, [100e3, 110e3, 140e3]) }),
      text: (v) => `Set R2 so that V<sub>DS</sub> = <b>${fmt(dividerBias(v.r2).vds, 'V')}</b>, then press Check.`,
      sim: biasSim,
      goal: { check: (s, c, v) => near(s.v.d, dividerBias(v.r2).vds, 0.01) },
      hint: 'Larger R2 gives a larger V<sub>G</sub>, more current and a lower V<sub>DS</sub>.',
      solution: (v) => {
        const q = dividerBias(v.r2);
        return [`R2 = <b>${fmt(v.r2, 'Ω')}</b>: V<sub>G</sub> = ${fmt(q.vg, 'V')}, I<sub>D</sub> = ${fmt(q.id, 'A')}, V<sub>DS</sub> = 12 V − I<sub>D</sub> × 1.5 kΩ = ${fmt(q.vds, 'V')}`];
      },
    },
  ],
};

// ---- Lesson 2: transconductance ----
// The saturation curve I_D(V_GS), the tangent at the Q-point, and a ±0.1 V wiggle of the gate
// mapped onto the current.
const WIGGLE = 0.1, ID_TOP = 15.5;
const idMA = (vgs) => (vgs > SMALL.vth ? SMALL.k * 1000 * (vgs - SMALL.vth) ** 2 : 0);
function gmScene(vq) {
  const iq = idMA(vq), slope = gm(vq) * 1000; // mA per volt
  // the tangent, kept inside the chart: not below zero current, not above its top
  const x0 = Math.max(vq - 0.8, vq - iq / slope), x1 = Math.min(vq + 0.8, vq + (ID_TOP - iq) / slope);
  const lo = vq - WIGGLE, hi = vq + WIGGLE;
  return {
    x: [0, 6.5],
    y: [0, ID_TOP],
    axes: { x: 'VGS (V)', y: 'ID (mA)' },
    shapes: [
      plot(idMA, 0, SMALL.vth + Math.sqrt(ID_TOP), { tone: 'muted', width: 2, n: 140 }),
      { type: 'line', from: [x0, iq + slope * (x0 - vq)], to: [x1, iq + slope * (x1 - vq)], tone: 'accent', width: 2 },
      { type: 'line', from: [lo, 0], to: [lo, idMA(lo)], tone: 'amber', dash: true },
      { type: 'line', from: [hi, 0], to: [hi, idMA(hi)], tone: 'amber', dash: true },
      { type: 'line', from: [0, idMA(lo)], to: [lo, idMA(lo)], tone: 'amber', dash: true },
      { type: 'line', from: [0, idMA(hi)], to: [hi, idMA(hi)], tone: 'amber', dash: true },
      { type: 'circle', at: [vq, iq], tone: 'wrong' },
    ],
  };
}
const gmSim = {
  kind: 'scene',
  controls: [{ id: 'vq', label: 'Q-point V_GS', min: 2, max: 5, step: 0.125, value: 2, unit: 'V' }],
  compute: (c) => ({ id: idMA(c.vq) / 1000, gm: gm(c.vq), swing: (idMA(c.vq + WIGGLE) - idMA(c.vq - WIGGLE)) / 2000 }),
  draw: (c) => gmScene(c.vq),
  readouts: [
    { label: 'I_D', unit: 'A', get: (s) => s.id },
    { label: 'g_m', unit: 'S', get: (s) => s.gm },
    { label: 'i_d peak for ±0.1 V', unit: 'A', get: (s) => s.swing },
  ],
};

const transconductance = {
  id: 'analog-u4-l2',
  title: 'Transconductance',
  sources: [
    { title: FIORE, where: '§12.4 The E-MOSFET (transconductance)', url: FIORE_124 },
    { title: FIORE, where: '§7.2 Simplified AC Model of the BJT', url: FIORE_72 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An amplifier wiggles V<sub>GS</sub> a little around its Q-point, and the drain current wiggles with it. How much is set by the slope of the I<sub>D</sub>–V<sub>GS</sub> curve at that point, the <b>transconductance</b>: g<sub>m</sub> = ΔI<sub>D</sub>/ΔV<sub>GS</sub>. For the square law the slope is <b>g<sub>m</sub> = 2k(V<sub>GS</sub> − V<sub>th</sub>)</b>, which can also be written 2√(k·I<sub>D</sub>). It is measured in siemens, amps per volt.',
      figure: { kind: 'scene', draw: () => gmScene(3.5) },
    },
    {
      type: 'sim',
      text: 'The blue line is the tangent at the Q-point, and the amber lines map a ±0.1 V wiggle of the gate onto the current. Move the Q-point until <b>g<sub>m</sub> = 4 mS</b>.',
      sim: gmSim,
      goal: {
        check: (s) => near(s.gm, 4e-3, 1e-6),
        done: 'At V<sub>GS</sub> = 3.5 V, g<sub>m</sub> = 2 × 1 mA/V² × 2 V = 4 mS: a 0.1 V wiggle moves the current by 0.4 mA. Higher on the curve it is steeper, so g<sub>m</sub> grows with the bias current.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [0.5e-3, 2e-3]), ov: pick(rng, [0.5, 1.2, 2]) }),
      text: (v) => `An nMOS with k = ${v.k * 1000} mA/V² is biased ${v.ov} V past its threshold. What is its g<sub>m</sub>?`,
      answer: (v) => 2 * v.k * v.ov,
      unit: 'S',
      hint: 'g<sub>m</sub> = 2k(V<sub>GS</sub> − V<sub>th</sub>).',
      solution: (v) => [`g<sub>m</sub> = 2 × ${v.k * 1000} mA/V² × ${v.ov} V = <b>${fmt(2 * v.k * v.ov, 'S')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [1e-3, 4e-3]), id: pick(rng, [1e-3, 4e-3, 9e-3]) }),
      text: (v) => `An nMOS with k = ${v.k * 1000} mA/V² is biased at I<sub>D</sub> = ${fmt(v.id, 'A')}. What is its g<sub>m</sub>?`,
      answer: (v) => 2 * Math.sqrt(v.k * v.id),
      unit: 'S',
      hint: 'g<sub>m</sub> = 2√(k·I<sub>D</sub>), with k in A/V² and I<sub>D</sub> in A.',
      solution: (v) => [`g<sub>m</sub> = 2√(${v.k} A/V² × ${v.id} A) = <b>${fmt(2 * Math.sqrt(v.k * v.id), 'S')}</b>`],
    },
    {
      type: 'choice',
      text: 'At 2 mA, a BJT’s r′<sub>e</sub> is 26 mV / 2 mA = 13 Ω, so it acts like g<sub>m</sub> = 1/r′<sub>e</sub> ≈ 77 mS. This nMOS (k = 1 mA/V²) at 2 mA has g<sub>m</sub> = 2√(k·I<sub>D</sub>) ≈ 2.8 mS. What does that mean?',
      options: [
        'For the same current and drain resistor, the MOSFET stage gives much less voltage gain',
        'The MOSFET stage gives much more voltage gain',
        'The two give the same gain, since the current is the same',
        'The MOSFET cannot amplify at all',
      ],
      answer: 0,
      hint: 'Voltage gain is about g<sub>m</sub> times the drain (or collector) resistance.',
      why: 'With some 27 times less g<sub>m</sub>, the MOSFET gives far less gain at the same current. What it offers instead is a gate that draws almost no current.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ gm: pick(rng, [2e-3, 3e-3, 5e-3]) }),
      text: (v) => `Move the Q-point so that g<sub>m</sub> = <b>${fmt(v.gm, 'S')}</b>, then press Check.`,
      sim: gmSim,
      goal: { check: (s, c, v) => near(s.gm, v.gm, 1e-6) },
      hint: 'V<sub>GS</sub> = V<sub>th</sub> + g<sub>m</sub>/(2k), with V<sub>th</sub> = 1.5 V and k = 1 mA/V².',
      solution: (v) => [`V<sub>GS</sub> = 1.5 V + ${fmt(v.gm, 'S')} / (2 × 1 mA/V²) = <b>${1.5 + v.gm / 2e-3} V</b>`],
    },
  ],
};

// ---- Lesson 3: the common-source amplifier ----
// A 50 mV, 1 kHz signal at the gate and the drain's swing about its 6 V bias, both in mV.
const VIN = 0.05;
function csScene(rs, load) {
  const av = csGain(rs, load);
  return {
    x: [0, 2],
    y: [-340, 340],
    axes: { x: 't (ms)', y: 'mV' },
    shapes: [
      plot((t) => VIN * 1000 * Math.sin(2 * Math.PI * t), 0, 2, { tone: 'muted', width: 2, n: 120 }),
      plot((t) => av * VIN * 1000 * Math.sin(2 * Math.PI * t), 0, 2, { tone: 'accent', width: 3, n: 120 }),
    ],
  };
}
const csSim = {
  kind: 'scene',
  controls: [
    { id: 'rs', label: 'swamping r_S', min: 0, max: 500, step: 25, value: 0, unit: 'Ω' },
    { type: 'toggle', id: 'load', label: '3 kΩ load', value: false },
  ],
  compute: (c) => ({ av: csGain(c.rs, c.load), out: Math.abs(csGain(c.rs, c.load)) * VIN }),
  draw: (c) => csScene(c.rs, c.load),
  readouts: [
    { label: 'A_v', unit: '', get: (s) => s.av },
    { label: 'output peak', unit: 'V', get: (s) => s.out },
  ],
};
const RS_GRID = Array.from({ length: 21 }, (_, n) => n * 25);
const settingsFor = (av) => [false, true].flatMap((load) => RS_GRID.filter((rs) => near(csGain(rs, load), av, 1e-9)).map((rs) => ({ rs, load })));

const commonSource = {
  id: 'analog-u4-l3',
  title: 'The common-source amplifier',
  sources: [{ title: FIORE, where: '§13.2 MOSFET Common Source Amplifiers (§13.2.1 Voltage Gain)', url: FIORE_132 }],
  steps: [
    {
      type: 'explain',
      text: 'In a <b>common-source amplifier</b> the signal goes in at the gate and comes out at the drain, <b>inverted</b>: more gate voltage means more current, a bigger drop across R<sub>D</sub> and a lower drain. Its voltage gain is <b>A<sub>v</sub> = −g<sub>m</sub>·r<sub>D</sub> / (g<sub>m</sub>·r<sub>S</sub> + 1)</b>. Here r<sub>D</sub> is R<sub>D</sub> in parallel with any load, and r<sub>S</sub> is an unbypassed <b>swamping</b> resistance in the source lead; without one, A<sub>v</sub> = −g<sub>m</sub>·r<sub>D</sub>.',
      figure: { kind: 'scene', draw: () => csScene(0, false) },
    },
    {
      type: 'sim',
      text: 'This stage runs at the 4 mA Q-point (g<sub>m</sub> = 4 mS) with R<sub>D</sub> = 1.5 kΩ, so its drain sits at 6 V. The grey trace is the 50 mV signal at the gate; the blue one is the drain’s swing around 6 V. Add swamping resistance until the gain is <b>−3</b>, with no load.',
      sim: csSim,
      goal: {
        check: (s) => near(s.av, -3, 1e-6),
        done: 'With r<sub>S</sub> = 250 Ω, g<sub>m</sub>·r<sub>S</sub> = 1, so the gain halves from −6 to −3. In exchange it depends less on g<sub>m</sub>, which drifts from part to part and with temperature.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ gm: pick(rng, [2e-3, 4e-3, 6e-3]), rd: pick(rng, [1000, 2200, 3300]) }),
      text: (v) => `An unswamped common-source stage has g<sub>m</sub> = ${fmt(v.gm, 'S')} and r<sub>D</sub> = ${fmt(v.rd, 'Ω')}. What is its voltage gain?`,
      answer: (v) => -v.gm * v.rd,
      unit: '',
      hint: 'Unswamped, A<sub>v</sub> = −g<sub>m</sub>·r<sub>D</sub>. Don’t forget the sign.',
      solution: (v) => [`A<sub>v</sub> = −${fmt(v.gm, 'S')} × ${fmt(v.rd, 'Ω')} = <b>${formatValue(-v.gm * v.rd)}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ gm: pick(rng, [3e-3, 5e-3]), rd: pick(rng, [1500, 2700]), rs: pick(rng, [100, 220, 330]) }),
      text: (v) => `A common-source stage has g<sub>m</sub> = ${fmt(v.gm, 'S')}, r<sub>D</sub> = ${fmt(v.rd, 'Ω')} and a ${v.rs} Ω swamping resistor. What is its voltage gain?`,
      answer: (v) => (-v.gm * v.rd) / (v.gm * v.rs + 1),
      unit: '',
      hint: 'A<sub>v</sub> = −g<sub>m</sub>·r<sub>D</sub> / (g<sub>m</sub>·r<sub>S</sub> + 1).',
      solution: (v) => [
        `g<sub>m</sub>·r<sub>D</sub> = ${formatValue(v.gm * v.rd)} and g<sub>m</sub>·r<sub>S</sub> + 1 = ${formatValue(v.gm * v.rs + 1)}`,
        `A<sub>v</sub> = <b>${formatValue((-v.gm * v.rd) / (v.gm * v.rs + 1))}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'What does swamping (an unbypassed r<sub>S</sub>) do for a common-source amplifier?',
      options: [
        'It makes the gain steadier and lowers distortion, but the gain is smaller',
        'It raises the gain',
        'It makes the output in phase with the input',
        'It stops the MOSFET from inverting the signal',
      ],
      answer: 0,
      hint: 'Look at what happens to A<sub>v</sub> when g<sub>m</sub>·r<sub>S</sub> is much bigger than 1.',
      why: 'When g<sub>m</sub>·r<sub>S</sub> ≫ 1 the gain tends to −r<sub>D</sub>/r<sub>S</sub>, set by resistors rather than by the MOSFET’s variable g<sub>m</sub>. The price is a smaller gain.',
    },
    {
      type: 'choice',
      text: 'Connecting a 3 kΩ load to the drain drops the gain from −6 to −4. Why?',
      options: [
        'The load sits in parallel with R<sub>D</sub>, so r<sub>D</sub> falls from 1.5 kΩ to 1 kΩ',
        'The load draws current from the gate',
        'The load changes g<sub>m</sub>',
        'The load adds swamping resistance',
      ],
      answer: 0,
      hint: 'For the signal, the supply is a short, so R<sub>D</sub> and the load both run from the drain to ground.',
      why: 'r<sub>D</sub> = R<sub>D</sub> ∥ R<sub>L</sub> = 1.5 kΩ ∥ 3 kΩ = 1 kΩ, and A<sub>v</sub> = −4 mS × 1 kΩ = −4. A heavier load means less gain.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ av: pick(rng, [-4, -2.4, -2]) }),
      text: (v) => `Set the stage so its gain is <b>${formatValue(v.av)}</b>, then press Check.`,
      sim: csSim,
      goal: { check: (s, c, v) => near(s.av, v.av, 1e-3) },
      hint: 'A<sub>v</sub> = −g<sub>m</sub>·r<sub>D</sub>/(g<sub>m</sub>·r<sub>S</sub> + 1) with g<sub>m</sub> = 4 mS; r<sub>D</sub> = 1.5 kΩ, or 1 kΩ with the load.',
      solution: (v) => [
        `Any of: ${settingsFor(v.av).map(({ rs, load }) => `<b>r<sub>S</sub> = ${rs} Ω ${load ? 'with' : 'without'} the load</b>`).join('; ')}.`,
      ],
    },
  ],
};

export default { id: 'analog-u4', title: 'MOSFET amplifiers', lessons: [bias, transconductance, commonSource] };
