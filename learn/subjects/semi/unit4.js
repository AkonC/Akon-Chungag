// Semiconductors, Unit 4: MOSFETs. What goes on inside an enhancement nMOS and its drain
// curves (scene sims), then a power MOSFET switching a load (circuit sim: the square law sets
// the current that a current source carries from drain to source).
import { formatSI as fmt, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';
import { drainCurrent, lowSide } from '../../js/mosfet.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const FIORE = 'Fiore, Semiconductor Devices: Theory and Application';
const CH12 = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/12%3A_Metal_Oxide_Semiconductor_FETs_(MOSFETs)/';
const FIORE_121 = `${CH12}12.1%3A_Introduction`;
const FIORE_124 = `${CH12}12.4%3A_The_E-MOSFET`;
const FIORE_125 = `${CH12}12.5%3A_E-MOSFET_Data_Sheet_Interpretation`;

// The unit's two devices (k in A/V², thresholds in volts). SMALL is a small-signal nMOS; Analog
// unit 4 biases the same part. POWER switches a 4 Ω load from 12 V in lesson 3.
export const SMALL = { k: 1e-3, vth: 1.5 };
export const POWER = { k: 5, vth: 2.5 };

const mA = (x) => `${Number((x * 1000).toFixed(3))} mA`;
const kmA = (k) => `${Number((k * 1000).toFixed(3))} mA/V²`;

// ---- Lesson 1: inside an nMOS ----
// A P body with N+ source and drain wells, a thin oxide and the gate on top. Past the threshold
// an N channel (drawn thicker as V_GS rises) joins the wells and electrons flow along it.
function nmosScene(vgs) {
  const ov = vgs - SMALL.vth;
  const shapes = [
    { type: 'rect', from: [0.6, 0.5], to: [9.4, 3.6], tone: 'wrong' },
    { type: 'rect', from: [0.6, 2.5], to: [3.0, 3.6], tone: 'accent' },
    { type: 'rect', from: [7.0, 2.5], to: [9.4, 3.6], tone: 'accent' },
    { type: 'rect', from: [2.8, 3.6], to: [7.2, 3.9], tone: 'muted' },
    { type: 'rect', from: [2.8, 3.9], to: [7.2, 4.5], tone: 'ink' },
    { type: 'text', at: [1.8, 2.9], text: 'N+', anchor: 'middle', tone: 'accent' },
    { type: 'text', at: [8.2, 2.9], text: 'N+', anchor: 'middle', tone: 'accent' },
    { type: 'text', at: [5, 0.85], text: 'P body', anchor: 'middle', tone: 'wrong' },
    { type: 'text', at: [7.35, 3.75], text: 'oxide', tone: 'muted' },
    { type: 'line', from: [1.2, 3.6], to: [1.2, 5.0] },
    { type: 'line', from: [5, 4.5], to: [5, 5.0] },
    { type: 'line', from: [8.8, 3.6], to: [8.8, 5.0] },
    { type: 'text', at: [1.2, 5.3], text: 'S', anchor: 'middle' },
    { type: 'text', at: [5, 5.3], text: 'G', anchor: 'middle' },
    { type: 'text', at: [8.8, 5.3], text: 'D', anchor: 'middle' },
  ];
  if (ov > 0) {
    const t = 0.12 + 0.16 * ov, id = drainCurrent(vgs, 6, SMALL);
    shapes.push(
      { type: 'rect', from: [3.0, 3.6 - t], to: [7.0, 3.6], tone: 'accent' },
      { type: 'arrow', from: [2.4, 3.6 - t / 2], to: [7.6, 3.6 - t / 2], tone: 'amber', width: 1.5 + 0.4 * id * 1000 },
      { type: 'text', at: [5, 3.6 - t - 0.4], text: 'electrons', anchor: 'middle', tone: 'amber' },
    );
  } else {
    shapes.push({ type: 'text', at: [5, 2.0], text: vgs > 0 ? 'below threshold: no channel yet' : 'no channel: off', anchor: 'middle', tone: 'muted' });
  }
  return { x: [0, 10], y: [0, 5.8], aspect: 1.6, axes: null, grid: false, shapes };
}
const insideSim = {
  kind: 'scene',
  controls: [{ id: 'vgs', label: 'V_GS', min: 0, max: 5, step: 0.25, value: 0, unit: 'V' }],
  compute: (c) => ({ ov: c.vgs - SMALL.vth, id: drainCurrent(c.vgs, 6, SMALL) }),
  draw: (c) => nmosScene(c.vgs),
  readouts: [
    { label: 'V_GS − V_th', unit: 'V', get: (s) => s.ov },
    { label: 'I_D', unit: 'A', get: (s) => s.id },
  ],
};

const inside = {
  id: 'semi-u4-l1',
  title: 'Inside an nMOS',
  sources: [
    { title: FIORE, where: '§12.1 Introduction', url: FIORE_121 },
    { title: FIORE, where: '§12.4 The E-MOSFET', url: FIORE_124 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An <b>enhancement-mode nMOS</b> transistor (E-MOSFET) is built on a <b>P-type body</b> with two heavily doped N+ regions, the <b>source</b> and the <b>drain</b>. Its <b>gate</b> is a metal plate on a very thin layer of oxide, so it is <b>insulated</b> from the silicon below: almost no gate current flows, and the input resistance is enormous. With V<sub>GS</sub> = 0 the two N+ regions are separated by P material and no drain current can flow. The device is <b>normally off</b>.',
      figure: { kind: 'scene', draw: () => nmosScene(0) },
    },
    {
      type: 'sim',
      text: 'V<sub>DS</sub> is held at 6 V. This nMOS has a threshold V<sub>th</sub> = 1.5 V (data sheets write V<sub>GS(th)</sub>) and k = 1 mA/V². Past the threshold it carries I<sub>D</sub> = k(V<sub>GS</sub> − V<sub>th</sub>)². Raise V<sub>GS</sub>, watch the channel form, and set the drain current to <b>4 mA</b>.',
      sim: insideSim,
      goal: {
        check: (s) => near(s.id, 4e-3, 1e-3),
        done: 'At 3.5 V the gate is 2 V past the threshold: 1 mA/V² × (2 V)² = 4 mA. Twice the overdrive gives four times the current.',
      },
    },
    {
      type: 'choice',
      text: 'What makes the channel between source and drain once V<sub>GS</sub> passes V<sub>th</sub>?',
      options: [
        'The positive gate draws electrons to the surface under the oxide, forming an N-type inversion layer',
        'Current flows from the gate down through the oxide into the body',
        'Holes from the N+ regions spread through the P body',
        'The whole P body turns N-type',
      ],
      answer: 0,
      hint: 'The oxide is an insulator, so the gate can only act through its electric field.',
      why: 'The gate’s field pushes holes away from the surface and pulls electrons up to it. Past V<sub>th</sub> there are enough of them to turn that thin layer N-type, an <b>inversion layer</b> joining source to drain.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [0.5e-3, 2e-3, 4e-3]), vth: pick(rng, [1, 2]), vgs: pick(rng, [3, 4.5]) }),
      text: (v) => `An nMOS has k = ${kmA(v.k)} and V<sub>th</sub> = ${v.vth} V. What drain current does it carry in saturation with V<sub>GS</sub> = ${v.vgs} V?`,
      answer: (v) => v.k * (v.vgs - v.vth) ** 2,
      unit: 'A',
      hint: 'I<sub>D</sub> = k(V<sub>GS</sub> − V<sub>th</sub>)².',
      solution: (v) => [
        `V<sub>GS</sub> − V<sub>th</sub> = ${v.vgs} − ${v.vth} = ${v.vgs - v.vth} V`,
        `I<sub>D</sub> = ${kmA(v.k)} × (${v.vgs - v.vth} V)² = <b>${fmt(v.k * (v.vgs - v.vth) ** 2, 'A')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ ion: pick(rng, [10e-3, 30e-3, 75e-3]), von: pick(rng, [4.5, 10]), vth: pick(rng, [1.5, 2.5]) }),
      text: (v) => `A data sheet gives one “on” point: I<sub>D(on)</sub> = ${mA(v.ion)} at V<sub>GS</sub> = ${v.von} V, with V<sub>th</sub> = ${v.vth} V. What is k, in mA/V²?`,
      answer: (v) => (v.ion * 1000) / (v.von - v.vth) ** 2,
      unit: 'mA/V²',
      hint: 'Put the on point into I<sub>D</sub> = k(V<sub>GS</sub> − V<sub>th</sub>)² and solve for k.',
      solution: (v) => [
        `k = I<sub>D(on)</sub> / (V<sub>GS</sub> − V<sub>th</sub>)² = ${mA(v.ion)} / (${v.von - v.vth} V)²`,
        `k = <b>${Number(((v.ion * 1000) / (v.von - v.vth) ** 2).toPrecision(3))} mA/V²</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'Why do MOSFETs need special care when they are handled?',
      options: [
        'Static discharge (ESD) can punch through the very thin gate oxide',
        'Touching the gate lets large currents flow into it',
        'They are normally on, so they short out when picked up',
        'The N+ regions corrode in air',
      ],
      answer: 0,
      hint: 'Think about what the insulation under the gate is like.',
      why: 'The oxide that gives the gate its huge input resistance is very thin. A static spark can put far more voltage across it than it can stand, so MOSFETs are very susceptible to <b>ESD</b>.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ id: pick(rng, [1e-3, 2.25e-3, 6.25e-3]) }),
      text: (v) => `Set V<sub>GS</sub> so the drain current is <b>${mA(v.id)}</b>, then press Check.`,
      sim: insideSim,
      goal: { check: (s, c, v) => near(s.id, v.id, 1e-3) },
      hint: 'Work backwards: V<sub>GS</sub> = V<sub>th</sub> + √(I<sub>D</sub> / k), with V<sub>th</sub> = 1.5 V and k = 1 mA/V².',
      solution: (v) => [`V<sub>GS</sub> = 1.5 V + √(${mA(v.id)} ÷ 1 mA/V²) = <b>${1.5 + Math.sqrt(v.id / 1e-3)} V</b>`],
    },
  ],
};

// ---- Lesson 2: drain curves ----
const CURVES = [2.5, 3, 3.5, 4], VDS_MAX = 6;
// curve labels sit left of the axis title at the bottom right
const curveLabel = (g) => ({ type: 'text', at: [4.9, drainCurrent(g, VDS_MAX, SMALL) * 1000 + 0.35], text: `${g} V`, anchor: 'end' });
function curvesScene(vgs, vds) {
  const inMA = (g) => (x) => drainCurrent(g, x, SMALL) * 1000;
  const shapes = [
    // the edge between the regions, V_DS = V_GS − V_th, where I_D = k·V_DS²
    plot((x) => SMALL.k * 1000 * x * x, 0, Math.sqrt(12.5), { tone: 'amber', dash: true, width: 1.5, n: 60 }),
    { type: 'text', at: [0.3, 9.5], text: 'ohmic', tone: 'amber' },
    { type: 'text', at: [VDS_MAX, 10.6], text: 'saturation', anchor: 'end', tone: 'amber' },
  ];
  for (const g of CURVES) {
    if (near(g, vgs, 1e-6)) continue;
    shapes.push(plot(inMA(g), 0, VDS_MAX, { tone: 'muted', width: 1.5, n: 120 }), { ...curveLabel(g), tone: 'muted' });
  }
  if (vgs > SMALL.vth + 0.75) shapes.push({ ...curveLabel(vgs), tone: 'accent' });
  else shapes.push({ type: 'text', at: [3, 5.2], text: `VGS = ${vgs} V: below threshold, off`, anchor: 'middle', tone: 'accent' });
  shapes.push(plot(inMA(vgs), 0, VDS_MAX, { tone: 'accent', width: 3, n: 120 }), { type: 'circle', at: [vds, inMA(vgs)(vds)], tone: 'wrong' });
  return { x: [0, 6.2], y: [0, 13.5], axes: { x: 'VDS (V)', y: 'ID (mA)' }, shapes };
}
const curvesSim = {
  kind: 'scene',
  controls: [
    { id: 'vgs', label: 'V_GS', min: 2, max: 5, step: 0.5, value: 2, unit: 'V' },
    { id: 'vds', label: 'V_DS', min: 0, max: VDS_MAX, step: 0.25, value: VDS_MAX, unit: 'V' },
  ],
  compute: (c) => ({ id: drainCurrent(c.vgs, c.vds, SMALL), edge: c.vgs - SMALL.vth }),
  draw: (c) => curvesScene(c.vgs, c.vds),
  readouts: [
    { label: 'I_D', unit: 'A', get: (s) => s.id },
    { label: 'edge at V_DS', unit: 'V', get: (s) => s.edge },
  ],
};

const curves = {
  id: 'semi-u4-l2',
  title: 'Drain curves',
  sources: [{ title: FIORE, where: '§12.4 The E-MOSFET (drain curves and the saturation formula)', url: FIORE_124 }],
  steps: [
    {
      type: 'explain',
      text: 'An nMOS’s <b>drain curves</b> plot I<sub>D</sub> against V<sub>DS</sub>, one curve for each V<sub>GS</sub>. On the left each curve climbs steeply: the <b>ohmic</b> (or triode) region, where the channel acts like a resistor. On the right it runs flat: the <b>saturation</b> (constant-current) region, where I<sub>D</sub> = k(V<sub>GS</sub> − V<sub>th</sub>)² whatever V<sub>DS</sub> is. The dashed curve is the edge between them, at V<sub>DS</sub> = V<sub>GS</sub> − V<sub>th</sub>. Far to the right, past the chart, is breakdown.',
      figure: { kind: 'scene', draw: () => curvesScene(3.5, 2) },
    },
    {
      type: 'sim',
      text: 'This is the same nMOS as before (V<sub>th</sub> = 1.5 V, k = 1 mA/V²), and the dot is its operating point. Pick the <b>3.5 V</b> curve, then slide V<sub>DS</sub> down until the dot sits <b>exactly on the edge</b>.',
      sim: curvesSim,
      goal: {
        check: (s, c) => near(c.vgs, 3.5, 1e-6) && near(c.vds, 2, 1e-6),
        done: 'On the edge V<sub>DS</sub> = V<sub>GS</sub> − V<sub>th</sub> = 2 V. Any lower and the current starts to fall: the MOSFET is in its ohmic region.',
      },
    },
    {
      type: 'explain',
      text: 'In the ohmic region a standard model is I<sub>D</sub> = k[2(V<sub>GS</sub> − V<sub>th</sub>)V<sub>DS</sub> − V<sub>DS</sub>²]. Our source gives only the saturation formula; this companion is the usual one, written with the same k. Put V<sub>DS</sub> = V<sub>GS</sub> − V<sub>th</sub> into it and you get k(V<sub>GS</sub> − V<sub>th</sub>)², so the two formulas meet on the edge and the curves have no step.',
      figure: { kind: 'scene', draw: () => curvesScene(4, 1) },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vgs: pick(rng, [3, 4.2, 6]), vth: pick(rng, [1.2, 2]) }),
      text: (v) => `An nMOS has V<sub>th</sub> = ${v.vth} V and V<sub>GS</sub> = ${v.vgs} V. Above what V<sub>DS</sub> is it in saturation?`,
      answer: (v) => v.vgs - v.vth,
      unit: 'V',
      hint: 'The edge is at V<sub>DS</sub> = V<sub>GS</sub> − V<sub>th</sub>.',
      solution: (v) => [`V<sub>DS</sub> = ${v.vgs} − ${v.vth} = <b>${fmt(v.vgs - v.vth, 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vgs: pick(rng, [3, 4, 5]), vds: pick(rng, [0.5, 1]) }),
      text: (v) => `The nMOS (k = 1 mA/V², V<sub>th</sub> = 1.5 V) has V<sub>GS</sub> = ${v.vgs} V and V<sub>DS</sub> = ${v.vds} V, which is in its ohmic region. What is I<sub>D</sub>?`,
      answer: (v) => drainCurrent(v.vgs, v.vds, SMALL),
      unit: 'A',
      hint: 'I<sub>D</sub> = k[2(V<sub>GS</sub> − V<sub>th</sub>)V<sub>DS</sub> − V<sub>DS</sub>²].',
      solution: (v) => [
        `I<sub>D</sub> = 1 mA/V² × [2 × ${v.vgs - 1.5} × ${v.vds} − ${v.vds}²] = 1 mA/V² × ${2 * (v.vgs - 1.5) * v.vds - v.vds ** 2} V²`,
        `I<sub>D</sub> = <b>${fmt(drainCurrent(v.vgs, v.vds, SMALL), 'A')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [1e-3, 4e-3]), vgs: pick(rng, [3.5, 5.5]) }),
      text: (v) => `For a small V<sub>DS</sub> the V<sub>DS</sub>² term hardly matters, so I<sub>D</sub> ≈ 2k(V<sub>GS</sub> − V<sub>th</sub>)·V<sub>DS</sub>: the channel is a resistor r<sub>DS</sub> = 1 / (2k(V<sub>GS</sub> − V<sub>th</sub>)). Find r<sub>DS</sub> for k = ${kmA(v.k)}, V<sub>th</sub> = 1.5 V and V<sub>GS</sub> = ${v.vgs} V.`,
      answer: (v) => 1 / (2 * v.k * (v.vgs - 1.5)),
      unit: 'Ω',
      hint: 'r<sub>DS</sub> = 1 / (2k(V<sub>GS</sub> − V<sub>th</sub>)), with k in A/V².',
      solution: (v) => [`r<sub>DS</sub> = 1 / (2 × ${v.k} A/V² × ${v.vgs - 1.5} V) = <b>${fmt(1 / (2 * v.k * (v.vgs - 1.5)), 'Ω')}</b>`, 'A harder-driven gate gives a lower resistance.'],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ vgs: pick(rng, [2.5, 3, 4.5]) }),
      text: (v) => `Put the dot exactly on the edge of the <b>${v.vgs} V</b> curve, then press Check.`,
      sim: curvesSim,
      goal: { check: (s, c, v) => near(c.vgs, v.vgs, 1e-6) && near(c.vds, v.vgs - SMALL.vth, 1e-6) },
      hint: 'The edge is at V<sub>DS</sub> = V<sub>GS</sub> − V<sub>th</sub>, with V<sub>th</sub> = 1.5 V.',
      solution: (v) => [`V<sub>GS</sub> = ${v.vgs} V and V<sub>DS</sub> = ${v.vgs} − 1.5 = <b>${v.vgs - 1.5} V</b>, where I<sub>D</sub> = ${mA(SMALL.k * (v.vgs - 1.5) ** 2)}`],
    },
  ],
};

// ---- Lesson 3: the MOSFET switch ----
// A 4 Ω load from 12 V to the drain, the source grounded and V_G on the gate. The square law
// (lowSide) gives the drain current, which a current source carries from drain to source; the
// gate source drives no current.
const VDD = 12, RLOAD = 4;
export const switchCircuit = (vg) => ({
  elements: [
    { id: 'VDD', type: 'V', n1: 'vdd', n2: 'gnd', value: VDD },
    { id: 'RL', type: 'R', n1: 'vdd', n2: 'd', value: RLOAD },
    { id: 'M1', type: 'I', n1: 'd', n2: 'gnd', value: lowSide({ vg, vdd: VDD, rd: RLOAD, ...POWER }).id },
    { id: 'VG', type: 'V', n1: 'g', n2: 'gnd', value: vg },
  ],
});
// V_G down the left into the gate, the load above the drain, V_DD down the right.
const switchLayout = () => {
  const X = 162, T = 20, G = 215, M = [150, 125];
  const f = (...ids) => ids.map((el) => ({ el, sign: 1 }));
  return {
    w: 300,
    h: 240,
    parts: [
      { el: 'VG', draw: 'battery', a: [50, 125], b: [50, 200], label: -1 },
      { el: 'M1', draw: 'nmos', at: M, label: false },
      { el: 'RL', draw: 'resistor', a: [X, 32], b: [X, 80], label: -1 },
      { el: 'VDD', draw: 'battery', a: [262, 50], b: [262, 195], label: 1 },
    ],
    wires: [
      { pts: [[50, 125], [120, 125]], flow: f('VG') },
      { pts: [[262, 50], [262, T], [X, T], [X, 32]], flow: f('RL') },
      { pts: [[X, 80], [X, 93]], flow: f('RL') },
      { pts: [[X, 157], [X, G]], flow: f('M1') },
      { pts: [[X, G], [262, G], [262, 195]], flow: f('M1') },
      { pts: [[50, 200], [50, G], [X, G]], flow: f('VG') },
    ],
    junctions: [[X, G]],
    grounds: [[X, G]],
  };
};
export const switchSim = {
  layout: switchLayout(),
  controls: [{ id: 'vg', label: 'V_G', min: 0, max: 10, step: 0.25, value: 0, unit: 'V' }],
  build: (c) => switchCircuit(c.vg),
  readouts: [
    { label: 'I_D', unit: 'A', get: (s) => s.i.M1 },
    { label: 'V_DS', unit: 'V', get: (s) => s.v.d },
    { label: 'P in the MOSFET', unit: 'W', get: (s) => s.v.d * s.i.M1 },
    { label: 'P in the load', unit: 'W', get: (s) => (VDD - s.v.d) * s.i.M1 },
  ],
};
const wasted = (vg) => {
  const { id, vds } = lowSide({ vg, vdd: VDD, rd: RLOAD, ...POWER });
  return id * vds;
};

const mosSwitch = {
  id: 'semi-u4-l3',
  title: 'The MOSFET switch',
  sources: [
    { title: FIORE, where: '§12.4 The E-MOSFET (power E-MOSFETs)', url: FIORE_124 },
    { title: FIORE, where: '§12.5 E-MOSFET Data Sheet Interpretation', url: FIORE_125 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'To switch a lamp or motor from a logic signal, put an nMOS on its <b>low side</b>: the load from the supply to the drain, the source to ground, and the control voltage on the gate. The gate draws no current, so almost any logic output can drive it. Driven hard, a power MOSFET sits deep in its ohmic region, where the channel is a tiny resistance, its <b>r<sub>DS(on)</sub></b>, just milliohms in a big device, so nearly all the supply reaches the load.',
      figure: { layout: switchLayout(), build: () => switchCircuit(10) },
    },
    {
      type: 'sim',
      text: 'This power MOSFET has V<sub>th</sub> = 2.5 V and k = 5 A/V², and switches a 4 Ω load from 12 V. Raise the gate voltage until the load gets its current and the MOSFET wastes <b>less than 0.25 W</b>. Watch its power on the way up.',
      sim: switchSim,
      goal: {
        check: (s) => s.i.M1 > 2.5 && s.v.d * s.i.M1 < 0.25,
        done: 'Driven hard, it is deep in its ohmic region: tens of millivolts across it, V<sub>DS</sub> ÷ I<sub>D</sub> only tens of milliohms, and under 1 % of the power wasted. On the way up, near 3 V, it was wasting several watts.',
      },
    },
    {
      type: 'choice',
      text: 'At V<sub>G</sub> = 3 V the MOSFET passes 1.25 A with 7 V across it. What is going on?',
      options: [
        'It is in saturation, only half on, and turns 8.75 W into heat',
        'It is fully on, and the load gets the whole 12 V',
        'It is off, and the 1.25 A is leakage',
        'It is in its ohmic region with an r<sub>DS(on)</sub> of milliohms',
      ],
      answer: 0,
      hint: 'Compare V<sub>DS</sub> with V<sub>GS</sub> − V<sub>th</sub>, and work out V<sub>DS</sub> × I<sub>D</sub>.',
      why: 'V<sub>GS</sub> − V<sub>th</sub> is only 0.5 V, far less than the 7 V across it, so it is in saturation, passing k(0.5 V)² = 1.25 A. That is 7 V × 1.25 A = 8.75 W of heat, which is why a switch should never sit between off and fully on.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ i: pick(rng, [2, 5, 10]), r: pick(rng, [8e-3, 25e-3, 60e-3]) }),
      text: (v) => `A fully-on MOSFET with r<sub>DS(on)</sub> = ${fmt(v.r, 'Ω')} carries ${v.i} A. How much power does it turn into heat?`,
      answer: (v) => v.i ** 2 * v.r,
      unit: 'W',
      hint: 'In its ohmic region it is a resistor: P = I²·r<sub>DS(on)</sub>.',
      solution: (v) => [`P = (${v.i} A)² × ${fmt(v.r, 'Ω')} = <b>${fmt(v.i ** 2 * v.r, 'W')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ r: pick(rng, [10e-3, 22e-3, 47e-3]), f: pick(rng, [1.4, 1.7]) }),
      text: (v) => `r<sub>DS(on)</sub> rises as a MOSFET heats up. A data sheet gives ${fmt(v.r, 'Ω')} when cool, and ${v.f} times that when hot. What is the hot r<sub>DS(on)</sub>?`,
      answer: (v) => v.r * v.f,
      unit: 'Ω',
      hint: 'Multiply the cool value by the factor.',
      solution: (v) => [`r<sub>DS(on)</sub> = ${v.f} × ${fmt(v.r, 'Ω')} = <b>${fmt(v.r * v.f, 'Ω')}</b>`, 'More resistance means more heat at the same current, so the part gets hotter still: leave margin.'],
    },
    {
      type: 'choice',
      text: 'A data sheet says V<sub>GS(th)</sub> can be anywhere from 2.0 V to 4.0 V. What gate drive switches every part fully on?',
      options: [
        'Well above 4 V, so even a part with the highest threshold is deep in its ohmic region',
        'Exactly 2.0 V, the lowest threshold',
        '3.0 V, the middle of the range',
        'Anything above 0 V',
      ],
      answer: 0,
      hint: 'At its threshold a MOSFET is only just starting to conduct.',
      why: 'Thresholds spread from part to part. A gate drive just past 4 V would leave the worst part barely on, half on and hot, so the drive goes well beyond the highest V<sub>GS(th)</sub>.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ p: wasted(pick(rng, [3.5, 5, 10])) }),
      text: (v) => `Set the gate voltage so the MOSFET wastes <b>${fmt(v.p, 'W')}</b>, then press Check.`,
      sim: switchSim,
      goal: { check: (s, c, v) => near(s.v.d * s.i.M1, v.p, 0.02) },
      hint: 'The wasted power falls as the gate voltage rises past about 3 V. Try a few settings and watch the MOSFET’s power.',
      solution: (v) => {
        const vg = [3.5, 5, 10].find((g) => near(wasted(g), v.p, 1e-9));
        return [`V<sub>G</sub> = <b>${vg} V</b>, where V<sub>DS</sub> = ${fmt(lowSide({ vg, vdd: VDD, rd: RLOAD, ...POWER }).vds, 'V')}`];
      },
    },
  ],
};

export default { id: 'semi-u4', title: 'MOSFETs', lessons: [inside, curves, mosSwitch] };
