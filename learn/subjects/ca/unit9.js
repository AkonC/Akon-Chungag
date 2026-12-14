// Circuit Analysis, Unit 9: AC power. Instantaneous and average power, complex power and the
// power triangle, and power-factor correction with a parallel capacitor. Lesson 1 starts from
// peak values (P = ½VmIm cos θ); from lesson 2 on, phasors carry rms sizes, as power engineers
// write them, so S = V·I* needs no ½.
import { formatSI as fmt, formatValue as num, near, minus, article } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';
import { Complex } from '../../js/complex.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const LIEC2 = 'Kuphaldt, Lessons In Electric Circuits, Vol. II (AC)';
const AC = 'https://www.ibiblio.org/kuphaldt/electricCircuits/AC/';
const FIORE = 'Fiore, AC Electrical Circuit Analysis: A Practical Approach';
const fiore = (page) => `https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/AC_Electrical_Circuit_Analysis%3A_A_Practical_Approach_(Fiore)/07%3A_AC_Power/${page}`;

const NB = ' '; // a no-break space, so "5 W" never wraps at phone width
const RAD = Math.PI / 180;
const cosd = (d) => Math.cos(d * RAD), sind = (d) => Math.sin(d * RAD);
const tand = (d) => Math.tan(d * RAD);
const acosd = (x) => Math.acos(x) / RAD;
const cap = (w) => w[0].toUpperCase() + w.slice(1);
const clean = (x) => (Math.abs(x) < 1e-9 ? 0 : x);

// ---- helpers (pinned by tests/acpower.test.js) ----
export const avgPower = (Vm, Im, theta) => 0.5 * Vm * Im * cosd(theta);
export const complexPower = (V, I) => V.mul(new Complex(I.re, -I.im));
export const pf = (P, Q) => P / Math.hypot(P, Q);
// A capacitor's vars at V rms and ω, and the capacitor that supplies Q vars.
export const qCap = (V, w, C) => V * V * w * C;
export const capFor = (Q, V, w) => Q / (V * V * w);

// ---- text ----
const rect = (z) => `${num(clean(z.re))} ${clean(z.im) < 0 ? '−' : '+'} j${num(Math.abs(clean(z.im)))}`;
const phasor = (z, unit) => `${fmt(z.abs(), unit)}∠${minus(z.argDeg().toFixed(1))}°`;
const ang = (d) => `${minus(d)}°`;

// ---- Lesson 1: instantaneous and average power ----
const VM = 10, IM = 2;
const TOP = 12, BOT = -12; // the two panels' zero lines
const P_SCALE = 0.5; // the power trace is drawn at half height to fit its panel
export const waveSim = {
  kind: 'scene',
  controls: [{ id: 'th', label: 'i lags v by θ', min: -90, max: 90, step: 15, value: 0, unit: '°' }],
  compute: (c) => ({ P: avgPower(VM, IM, c.th) }),
  draw: (c, v, s) => ({
    x: [0, 720],
    y: [-25, 25],
    aspect: 1.25,
    axes: null,
    grid: false,
    shapes: [
      { type: 'line', from: [0, TOP], to: [720, TOP], tone: 'muted', width: 1 },
      { type: 'line', from: [0, BOT], to: [720, BOT], tone: 'muted', width: 1 },
      plot((x) => TOP + VM * sind(x), 0, 720, { tone: 'accent', width: 3, n: 200 }),
      plot((x) => TOP + 4 * IM * sind(x - c.th), 0, 720, { tone: 'amber', width: 2.5, n: 200 }),
      plot((x) => BOT + P_SCALE * VM * sind(x) * IM * sind(x - c.th), 0, 720, { tone: 'right', width: 3, n: 200 }),
      { type: 'line', from: [0, BOT + P_SCALE * s.P], to: [720, BOT + P_SCALE * s.P], tone: 'right', width: 2, dash: true },
      { type: 'text', at: [6, 23.5], text: 'v (10 V peak)', tone: 'accent' },
      { type: 'text', at: [714, 23.5], text: 'i ×4 (2 A peak)', anchor: 'end', tone: 'amber' },
      { type: 'text', at: [6, -24.5], text: 'p = v·i, average dashed', tone: 'right' },
      { type: 'text', at: [714, -24.5], text: 'ωt: 0 → 720°', anchor: 'end', tone: 'muted' },
    ],
  }),
  readouts: [{ label: 'average P', unit: 'W', get: (s) => s.P }],
};
export const POWER_TASKS = [30, 45, 75, 15];
export const powerHit = (s, th) => near(s.P, avgPower(VM, IM, th));

const PEAK_CASES = [
  { Vm: 20, Im: 0.5, th: 35 },
  { Vm: 40, Im: 3, th: 50 },
  { Vm: 170, Im: 2, th: 20 },
  { Vm: 40, Im: 0.5, th: 70 },
];
const RMS_CASES = [
  { V: 230, I: 4, th: 25 },
  { V: 120, I: 7.5, th: 40 },
  { V: 240, I: 2.5, th: 60 },
  { V: 400, I: 12, th: 18 },
];

const instant = {
  id: 'ca-u9-l1',
  title: 'Instantaneous and average power',
  sources: [
    { title: FIORE, where: '§7.2 Power Waveforms', url: fiore('7.2%3A_Power_Waveforms') },
    { title: LIEC2, where: 'ch. 11, “Power in resistive and reactive AC circuits”', url: `${AC}AC_11.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: `The power into a part at each instant is <b>p(t) = v(t)·i(t)</b>. Take v = V<sub>m</sub> sin ωt and a current lagging it by θ, i = I<sub>m</sub> sin(ωt − θ). A product-to-sum identity splits their product into a steady part and a part swinging at twice the frequency: p = ½V<sub>m</sub>I<sub>m</sub> cos θ − ½V<sub>m</sub>I<sub>m</sub> cos(2ωt − θ). The swing averages to zero, which leaves the <b>average power P = ½V<sub>m</sub>I<sub>m</sub> cos θ</b>.`,
    },
    {
      type: 'sim',
      text: `v is 10${NB}V peak and i is 2${NB}A peak, lagging v by θ. The bottom trace is p = v·i, with its average dashed. Set <b>θ</b> so the average power is <b>5${NB}W</b>.`,
      sim: waveSim,
      goal: {
        check: (s) => near(s.P, 5),
        done: `θ = ±60°: cos 60° = 0.5, so P = ½ × 10 × 2 × 0.5 = 5${NB}W. Wherever p dips below zero, the part is handing energy back to the source.`,
      },
    },
    {
      type: 'explain',
      text: `At θ = 0, a resistor, p never goes negative and P = ½V<sub>m</sub>I<sub>m</sub>. At θ = ±90°, a pure coil or capacitor, p swings as far below zero as above, so energy only sloshes back and forth and P = 0. With rms values (Calculus II), V<sub>rms</sub> = V<sub>m</sub>/√2 and I<sub>rms</sub> = I<sub>m</sub>/√2, so <b>P = V<sub>rms</sub>I<sub>rms</sub> cos θ</b>, the form power engineers use. The factor cos θ is the <b>power factor</b>.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PEAK_CASES),
      text: (v) => `A part's voltage is ${fmt(v.Vm, 'V')} peak and its current ${fmt(v.Im, 'A')} peak, lagging by ${v.th}°. What average power does it take?`,
      answer: (v) => avgPower(v.Vm, v.Im, v.th),
      unit: 'W',
      hint: 'With peak values, P = ½V<sub>m</sub>I<sub>m</sub> cos θ.',
      solution: (v) => [`P = ½ × ${v.Vm} × ${v.Im} × cos ${v.th}° = <b>${fmt(avgPower(v.Vm, v.Im, v.th), 'W')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RMS_CASES),
      text: (v) => `A load on ${fmt(v.V, 'V')} rms draws ${fmt(v.I, 'A')} rms, lagging the voltage by ${v.th}°. What average power does it take?`,
      answer: (v) => v.V * v.I * cosd(v.th),
      unit: 'W',
      hint: 'With rms values there is no ½: P = V<sub>rms</sub>I<sub>rms</sub> cos θ.',
      solution: (v) => [`P = ${v.V} × ${v.I} × cos ${v.th}° = <b>${fmt(v.V * v.I * cosd(v.th), 'W')}</b>`],
    },
    {
      type: 'choice',
      text: 'A source feeds a resistor, a coil and a capacitor. Which of them takes in average power?',
      options: ['Only the resistor', 'Only the coil and the capacitor', 'All three, in proportion to their impedance', 'None: AC power averages to zero'],
      answer: 0,
      hint: 'What is θ between a resistor\'s voltage and current? Between a coil\'s?',
      why: 'A resistor\'s current is in step with its voltage (θ = 0), so its p never goes negative. A coil\'s or a capacitor\'s is 90° off, so what it takes in one quarter cycle it gives back in the next: an average of zero.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ th: pick(rng, POWER_TASKS) }),
      text: (v) => `Set θ so the average power is <b>${fmt(avgPower(VM, IM, v.th), 'W')}</b>, then press Check.`,
      sim: waveSim,
      goal: { check: (s, c, v) => powerHit(s, v.th) },
      hint: 'Here P = ½ × 10 × 2 × cos θ = 10 cos θ, so cos θ = P/10.',
      solution: (v) => [
        `cos θ = ${num(avgPower(VM, IM, v.th))} / 10 = ${num(cosd(v.th))}`,
        `<b>θ = ±${v.th}°</b> (a lag or a lead gives the same P)`,
      ],
    },
  ],
};

// ---- Lesson 2: complex power and the power triangle ----
const V_TRI = 100; // V rms
export const triangleSim = {
  kind: 'scene',
  controls: [
    { id: 'R', label: 'R', min: 20, max: 80, step: 5, value: 50, unit: 'Ω' },
    { id: 'X', label: 'X', min: -60, max: 60, step: 5, value: 0, unit: 'Ω' },
  ],
  compute: (c) => {
    const z2 = c.R * c.R + c.X * c.X;
    const P = (V_TRI * V_TRI * c.R) / z2, Q = (V_TRI * V_TRI * c.X) / z2;
    return { P, Q, S: Math.hypot(P, Q), pf: pf(P, Q) };
  },
  draw: (c, v, s) => ({
    x: [-30, 530],
    y: [-280, 280],
    aspect: 1.1,
    axes: { x: 'P (W)', y: 'Q (var)' },
    shapes: [
      { type: 'arrow', from: [0, 0], to: [s.P, 0], tone: 'accent', width: 3 },
      ...(Math.abs(s.Q) > 1 ? [{ type: 'arrow', from: [s.P, 0], to: [s.P, s.Q], tone: 'amber', width: 3 }] : []),
      { type: 'arrow', from: [0, 0], to: [s.P, s.Q], tone: 'right', width: 3 },
      { type: 'text', at: [s.P / 2, 0], text: 'P', dy: s.Q > 0 ? 16 : -8, tone: 'accent' },
      { type: 'text', at: [s.P / 2, s.Q / 2], text: 'S', dx: -14, dy: s.Q > 0 ? -6 : 14, tone: 'right' },
      ...(Math.abs(s.Q) > 1 ? [{ type: 'text', at: [s.P, s.Q / 2], text: 'Q', dx: 8, tone: 'amber' }] : []),
      { type: 'text', at: [520, 262], text: s.Q > 1e-9 ? 'lagging (coil)' : s.Q < -1e-9 ? 'leading (capacitor)' : 'PF = 1', anchor: 'end', tone: 'muted' },
    ],
  }),
  readouts: [
    { label: 'P', unit: 'W', get: (s) => s.P },
    { label: 'Q', unit: 'var', get: (s) => s.Q },
    { label: '|S|', unit: 'VA', get: (s) => s.S },
    { label: 'PF', unit: '', get: (s) => s.pf },
  ],
};

const S_CASES = [
  { V: 230, Vd: 0, I: 5, Id: -30 },
  { V: 120, Vd: 10, I: 8, Id: -25 },
  { V: 400, Vd: 0, I: 2.5, Id: 20 },
  { V: 240, Vd: 30, I: 6, Id: 15 },
];
const sOf = (v) => complexPower(Complex.fromPolar(v.V, v.Vd), Complex.fromPolar(v.I, v.Id));
const Q_CASES = [
  { S: 1500, pf: 0.6 },
  { S: 2400, pf: 0.75 },
  { S: 800, pf: 0.9 },
  { S: 5000, pf: 0.8 },
];
const qOf = (v) => Math.sqrt(v.S * v.S - (v.S * v.pf) ** 2);
const I_CASES = [
  { P: 1800, V: 230, pf: 0.75 },
  { P: 900, V: 120, pf: 0.6 },
  { P: 3000, V: 240, pf: 0.9 },
  { P: 500, V: 230, pf: 0.5 },
];

const triangle = {
  id: 'ca-u9-l2',
  title: 'Complex power and the power triangle',
  sources: [
    { title: FIORE, where: '§7.3 Power Triangle', url: fiore('7.3%3A_Power_Triangle') },
    { title: LIEC2, where: 'ch. 11, “True, Reactive, and Apparent power”, “Calculating power factor”', url: `${AC}AC_11.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: `From here on, phasors carry <b>rms</b> sizes, as power engineers write them: a 230${NB}V outlet is 230∠0°${NB}V rms (325${NB}V peak). Then the <b>complex power</b> S = V·I*, where I* is I with its angle negated, needs no ½, and S = P + jQ. Its real part <b>P</b> is the average power in watts. Its imaginary part <b>Q</b> is the <b>reactive power</b>, in volt-amperes reactive (var): energy that only sloshes in and out. Its size <b>|S| = V<sub>rms</sub>I<sub>rms</sub></b> is the <b>apparent power</b>, in VA.`,
    },
    {
      type: 'sim',
      text: `100${NB}V rms across R in series with a reactance X (positive for a coil, negative for a capacitor). P runs along, Q up or down, S is the hypotenuse. Keep <b>|S| at 200${NB}VA</b> but bring the power factor down to <b>0.8 lagging</b>.`,
      sim: triangleSim,
      goal: {
        check: (s) => near(s.S, 200) && near(s.pf, 0.8) && s.Q > 0,
        done: `R = 40${NB}Ω, X = 30${NB}Ω: |Z| = 50${NB}Ω, so |S| = 100²/50 = 200${NB}VA, P = 160${NB}W and Q = 120${NB}var. The power triangle 160, 120, 200 is the impedance triangle 40, 30, 50 scaled by I² = 4.`,
      },
    },
    {
      type: 'explain',
      text: `The <b>power factor</b> is PF = P/|S| = cos θ, where θ is the impedance angle, the voltage's angle minus the current's. A coil makes the current lag: Q > 0 and the PF is <b>lagging</b>. A capacitor makes it lead: Q < 0 and the PF is <b>leading</b>. PF tells you how much of the current a load draws goes into real work.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, S_CASES),
      text: (v) => `A load's voltage is ${v.V}∠${ang(v.Vd)}${NB}V rms and its current ${v.I}∠${ang(v.Id)}${NB}A rms. What is its complex power S? Type it like 300 + j400 or 500∠53.1.`,
      answer: sOf,
      unit: 'VA',
      hint: 'S = V·I*: multiply the sizes, and take the voltage\'s angle minus the current\'s.',
      solution: (v) => [
        `|S| = ${v.V} × ${v.I} = ${fmt(v.V * v.I, 'VA')}, angle ${ang(v.Vd)} − ${v.Id < 0 ? `(${ang(v.Id)})` : ang(v.Id)} = ${ang(v.Vd - v.Id)}`,
        `<b>S = ${phasor(sOf(v), 'VA')}</b> = ${rect(sOf(v))}: P = ${fmt(sOf(v).re, 'W')}, Q = ${num(sOf(v).im, 'var')}`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, Q_CASES),
      text: (v) => `A motor draws ${fmt(v.S, 'VA')} at a power factor of ${v.pf} lagging. What is its reactive power Q?`,
      answer: qOf,
      unit: 'var',
      hint: 'P = |S|·PF, then Q = √(|S|² − P²).',
      solution: (v) => [
        `P = ${num(v.S)} × ${v.pf} = ${fmt(v.S * v.pf, 'W')}`,
        `Q = √(${num(v.S)}² − ${num(v.S * v.pf)}²) = <b>${num(qOf(v), 'var')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, I_CASES),
      text: (v) => `${cap(article(fmt(v.P, 'W')))} ${fmt(v.P, 'W')} load runs on ${fmt(v.V, 'V')} rms at a power factor of ${v.pf}. What current (rms) does it draw?`,
      answer: (v) => v.P / (v.V * v.pf),
      unit: 'A',
      hint: 'P = V·I·PF, so I = P / (V·PF).',
      solution: (v) => [`I = ${num(v.P)} / (${v.V} × ${v.pf}) = <b>${fmt(v.P / (v.V * v.pf), 'A')}</b>`],
    },
    {
      type: 'choice',
      text: 'A load\'s current leads its voltage by 20°. What are its Q and its power factor?',
      options: ['Q < 0, and its PF is cos 20° = 0.940 leading', 'Q > 0, and its PF is 0.940 lagging', 'Q < 0, and its PF is −0.940', 'Q = 0, and its PF is 1'],
      answer: 0,
      hint: 'A leading current means a capacitive load. Which way does its Q point?',
      why: 'The impedance angle is the voltage angle minus the current angle, −20° here: a capacitive load. Its Q = |S| sin(−20°) is negative, and its PF = cos 20° = 0.940, labelled leading rather than given a sign.',
    },
  ],
};

// ---- Lesson 3: power-factor correction ----
const V_LINE = 230, W_LINE = 100 * Math.PI; // 230 V rms, 50 Hz
const R_M = 30, L_M = 40 / W_LINE; // the motor: 30 + j40 Ω
const pfLayout = () => {
  const L = 80, M = 205, C = 290, T = 40, B = 230;
  const motor = [{ el: 'R1', sign: 1 }], cap = [{ el: 'C1', sign: 1 }], both = [...motor, ...cap];
  return {
    w: 370,
    h: 260,
    parts: [
      { el: 'V1', draw: 'acsource', a: [L, T + 40], b: [L, B - 40], label: 1 },
      { el: 'R1', draw: 'resistor', a: [M, T + 10], b: [M, 125], label: 1 },
      { el: 'L1', draw: 'inductor', a: [M, 145], b: [M, B - 10], label: 1 },
      { el: 'C1', draw: 'capacitor', a: [C, T + 40], b: [C, B - 40], label: -1 },
    ],
    wires: [
      { pts: [[L, T + 40], [L, T], [M, T]], flow: both },
      { pts: [[M, T], [M, T + 10]], flow: motor },
      { pts: [[M, 125], [M, 145]], flow: motor },
      { pts: [[M, T], [C, T], [C, T + 40]], flow: cap },
      { pts: [[C, B - 40], [C, B], [M, B]], flow: cap },
      { pts: [[M, B - 10], [M, B]], flow: motor },
      { pts: [[M, B], [L, B], [L, B - 40]], flow: both },
    ],
    junctions: [[M, T], [M, B]],
  };
};
const pfCircuit = (C) => ({ omega: W_LINE, elements: [
  { id: 'V1', type: 'V', n1: 'a', n2: 'gnd', value: V_LINE },
  { id: 'R1', type: 'R', n1: 'a', n2: 'm', value: R_M },
  { id: 'L1', type: 'L', n1: 'm', n2: 'gnd', value: L_M },
  { id: 'C1', type: 'C', n1: 'a', n2: 'gnd', value: C }] });
// What the source delivers: its current is the motor's plus the capacitor's.
export const sourcePower = (s) => {
  const I = s.i.R1.add(s.i.C1);
  const S = complexPower(new Complex(V_LINE, 0), I);
  return { P: S.re, Q: S.im, pf: pf(S.re, S.im), I: I.abs() };
};
export const pfSim = {
  controls: [{ id: 'C', label: 'C', min: 2e-6, max: 80e-6, step: 2e-6, value: 2e-6, unit: 'F' }],
  layout: pfLayout(),
  build: (c) => pfCircuit(c.C),
  dotScale: 20,
  readouts: [
    { label: 'source |I|', unit: 'A', get: (s) => sourcePower(s).I },
    { label: 'PF', unit: '', get: (s) => sourcePower(s).pf },
    { label: 'Q', unit: 'var', get: (s) => sourcePower(s).Q },
  ],
};
export const PF_TASKS = [
  { pf: 0.75, lag: true },
  { pf: 0.9, lag: true },
  { pf: 0.9, lag: false },
];
export const pfHit = (s, t) => {
  const p = sourcePower(s);
  return Math.abs(p.pf - t.pf) < 0.015 && p.Q > 0 === t.lag;
};
const I_M = V_LINE / Math.hypot(R_M, 40); // the motor's 4.6 A
const P_M = I_M * I_M * R_M, Q_M = I_M * I_M * 40; // 635 W and 846 var

const CAP_CASES = [
  { Q: 450, V: 230, f: 50 },
  { Q: 800, V: 240, f: 60 },
  { Q: 300, V: 120, f: 60 },
  { Q: 1200, V: 400, f: 50 },
];
const capOf = (v) => capFor(v.Q, v.V, 2 * Math.PI * v.f);
const QC_CASES = [
  { P: 2000, pf1: 0.7, pf2: 0.95 },
  { P: 5000, pf1: 0.6, pf2: 0.9 },
  { P: 800, pf1: 0.8, pf2: 1 },
  { P: 12000, pf1: 0.75, pf2: 0.95 },
];
const qcOf = (v) => v.P * (tand(acosd(v.pf1)) - tand(acosd(v.pf2)));
const SAVE_CASES = [
  { P: 1200, V: 230, pf: 0.7 },
  { P: 2000, V: 120, pf: 0.8 },
  { P: 900, V: 230, pf: 0.6 },
  { P: 3300, V: 400, pf: 0.75 },
];
const saveOf = (v) => v.P / (v.V * v.pf) - v.P / v.V;

const correction = {
  id: 'ca-u9-l3',
  title: 'Power-factor correction',
  sources: [
    { title: FIORE, where: '§7.4 Power Systems (power factor correction)', url: fiore('7.4%3A_Power_Systems') },
    { title: LIEC2, where: 'ch. 11, “Practical power factor correction”', url: `${AC}AC_11.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: `A motor at a lagging PF of 0.6 draws 1/0.6 = 1.67 times the current a heater of the same power would. The utility has to carry that extra current through its wires and loses I²R in them, so it wants loads near PF = 1. The fix is a <b>capacitor in parallel</b> with the load. Its Q is negative, Q<sub>C</sub> = −V²ωC, so it cancels the motor's vars before they reach the source. The motor itself is untouched: same voltage, same P, same current.`,
      figure: { layout: pfLayout(), build: () => pfCircuit(50e-6), dotScale: 20 },
    },
    {
      type: 'sim',
      text: `230${NB}V rms at 50${NB}Hz feeds a motor, modelled as 30${NB}Ω in series with 127${NB}mH (30 + j40${NB}Ω), with a capacitor across it. Raise <b>C</b> until the source sees a power factor of at least <b>0.95</b>.`,
      sim: pfSim,
      goal: {
        check: (s) => sourcePower(s).pf >= 0.95,
        done: `Anything from about 40 to 62${NB}µF does it. Near 51${NB}µF the capacitor's vars cancel the motor's 846${NB}var: the source current falls from 4.6${NB}A to 2.76${NB}A while P stays ${num(P_M, 'W')}.`,
      },
    },
    {
      type: 'explain',
      text: `To size the capacitor, find the vars to remove: <b>Q<sub>C</sub> = P(tan θ<sub>old</sub> − tan θ<sub>new</sub>)</b>, with each θ = cos⁻¹ PF. Then <b>C = Q<sub>C</sub> / (V²ω)</b>, with V in rms and ω = 2πf.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CAP_CASES),
      text: (v) => `What capacitor supplies ${num(v.Q, 'var')} on ${fmt(v.V, 'V')} rms at ${fmt(v.f, 'Hz')}?`,
      answer: capOf,
      unit: 'F',
      hint: 'C = Q / (V²ω), with ω = 2πf.',
      solution: (v) => [
        `ω = 2π × ${v.f} = ${num(2 * Math.PI * v.f, 'rad/s')}`,
        `C = ${v.Q} / (${v.V}² × ${num(2 * Math.PI * v.f)}) = <b>${fmt(capOf(v), 'F')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, QC_CASES),
      text: (v) => `${cap(article(fmt(v.P, 'W')))} ${fmt(v.P, 'W')} load runs at PF ${v.pf1} lagging. How many var must a capacitor supply to raise it to ${v.pf2 === 1 ? 'PF 1' : `${v.pf2} lagging`}?`,
      answer: qcOf,
      unit: 'var',
      hint: 'Q<sub>C</sub> = P(tan θ<sub>old</sub> − tan θ<sub>new</sub>), with θ = cos⁻¹ PF.',
      solution: (v) => [
        `θ<sub>old</sub> = cos⁻¹ ${v.pf1} = ${num(acosd(v.pf1))}°, θ<sub>new</sub> = cos⁻¹ ${v.pf2} = ${num(acosd(v.pf2))}°`,
        `Q<sub>C</sub> = ${num(v.P)} × (${num(tand(acosd(v.pf1)))} − ${num(clean(tand(acosd(v.pf2))))}) = <b>${num(qcOf(v), 'var')}</b>`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SAVE_CASES),
      text: (v) => `${cap(article(fmt(v.P, 'W')))} ${fmt(v.P, 'W')} load on ${fmt(v.V, 'V')} rms runs at PF ${v.pf}. Corrected to PF 1, how much less current does it draw from the line?`,
      answer: saveOf,
      unit: 'A',
      hint: 'I = P/(V·PF) before, and P/V after: P does not change.',
      solution: (v) => [
        `before: ${num(v.P)} / (${v.V} × ${v.pf}) = ${fmt(v.P / (v.V * v.pf), 'A')}; after: ${num(v.P)} / ${v.V} = ${fmt(v.P / v.V, 'A')}`,
        `<b>${fmt(saveOf(v), 'A')} less</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'Why not fit an even bigger capacitor than the one that reaches PF = 1?',
      options: [
        'Past that point the source sees a leading PF and its current rises again',
        'A bigger capacitor starts taking average power',
        'The motor would slow down',
        'A capacitor cannot supply more vars than the load uses',
      ],
      answer: 0,
      hint: 'Push C to the top of the slider and watch Q and the source current.',
      why: 'Extra C keeps adding negative vars after the motor\'s are cancelled. Q goes below zero, the PF turns leading, and |S|, and with it the line current, grows again. The capacitor still takes no average power.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, PF_TASKS),
      text: (v) => `Set C so the source sees a power factor of <b>${v.pf} ${v.lag ? 'lagging' : 'leading'}</b> (within 0.015), then press Check.`,
      sim: pfSim,
      goal: { check: (s, c, v) => pfHit(s, v) },
      hint: (v) => (v.lag ? 'Lagging means some of the motor\'s vars are left: stop short of the best C.' : 'Leading means the capacitor has more than cancelled the motor: go past the best C.'),
      solution: (v) => {
        const Q = P_M * tand(acosd(v.pf)) * (v.lag ? 1 : -1);
        const C = capFor(Q_M - Q, V_LINE, W_LINE);
        return [
          `Q left = ${v.lag ? '' : '−'}${num(P_M)} × tan(cos⁻¹ ${v.pf}) = ${num(Q, 'var')}`,
          `C = (846 − ${Q < 0 ? `(${num(Q)})` : num(Q)}) / (230² × 314) ≈ <b>${fmt(C, 'F')}</b>, so the nearest slider step`,
        ];
      },
    },
  ],
};

export default {
  id: 'ca-u9',
  title: 'AC power',
  lessons: [instant, triangle, correction],
};
