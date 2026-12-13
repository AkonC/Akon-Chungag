// RF & Wireless, Unit 3: transmission lines: characteristic impedance, reflection at a
// mismatched load, and the standing wave and its ratio (SWR).
import { formatValue as num, article, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The sources this unit is checked against (cited, never copied). Lesson text is our own wording.
const STEER = 'Steer, Microwave and RF Design II: Transmission Lines (LibreTexts)';
const STEER_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Microwave_and_RF_Design_II_-_Transmission_Lines_(Steer)/02%3A_Transmission_Lines';
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. II (AC), ch. 14 Transmission Lines';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC_14.html';
const RFINTRO = 'Kuphaldt, Introduction to RF';
const RFINTRO_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_rfintro.pdf';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const NB = ' '; // a no-break space, so "50 Ω" never wraps at phone width
const ohm = (z) => `${num(z)}${NB}Ω`;

// A coaxial line's characteristic impedance (Steer §2.9): (60/√εr)·ln(b/a), b/a the ratio of
// the shield's inner radius to the centre conductor's radius.
export const coaxZ0 = (ratio, er) => (60 / Math.sqrt(er)) * Math.log(ratio);
// The voltage reflection coefficient at a load (Steer §2.3): an open end (ZL = ∞) gives +1.
export const gamma = (ZL, Z0) => (ZL === Infinity ? 1 : (ZL - Z0) / (ZL + Z0));
// The voltage standing-wave ratio (Steer §2.3.5).
export const vswr = (g) => (1 + Math.abs(g)) / (1 - Math.abs(g));
// |V| / V⁺ a distance x (in wavelengths) back from a load with a real reflection coefficient g:
// |1 + g·e^(−j4πx)|, the forward and reflected waves adding in and out of step.
export const envelope = (g, x) => Math.sqrt(1 + g * g + 2 * g * Math.cos(4 * Math.PI * x));

const Z0 = 50; // every sim's line
const disc = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, k) => [cx + r * Math.cos((2 * Math.PI * k) / n), cy + r * Math.sin((2 * Math.PI * k) / n)]);

// ---- Lesson 1: characteristic impedance ----
function coaxScene(ratio, er) {
  const a = 1 / ratio;
  const at = (r, deg) => [-0.9 + r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
  return {
    x: [-2.05, 2.05], y: [-1.15, 1.15], aspect: 360 / (16 + (344 * 2.3) / 4.1), axes: null, grid: false,
    shapes: [
      { type: 'area', points: disc(-0.9, 0, 1.06), tone: 'ink' },
      { type: 'area', points: disc(-0.9, 0, 1), tone: 'muted' },
      { type: 'area', points: disc(-0.9, 0, a), tone: 'amber' },
      { type: 'arrow', from: [-0.9, 0], to: at(a, -90), tone: 'ink', width: 1.5 },
      { type: 'arrow', from: [-0.9, 0], to: at(1, 35), tone: 'ink', width: 1.5 },
      { type: 'text', at: at(a / 2, -90), text: 'a', dx: 6, dy: 4 },
      { type: 'text', at: at(0.62, 35), text: 'b', dy: -6 },
      { type: 'text', at: [0.45, 0.55], text: `b/a = ${num(ratio)}` },
      { type: 'text', at: [0.45, 0.05], text: `εr = ${num(er)}` },
      { type: 'text', at: [0.45, -0.45], text: `Z₀ = ${ohm(coaxZ0(ratio, er))}`, tone: 'accent' },
      { type: 'text', at: [0.45, -0.8], text: 'grey: insulation', tone: 'muted' },
      { type: 'text', at: [0.45, -1.05], text: 'amber: centre wire', tone: 'muted' },
    ],
  };
}

const coaxSim = (start = { ratio: 2, er: 1 }) => ({
  kind: 'scene',
  controls: [
    { id: 'ratio', label: 'shield / wire radius b/a', min: 1.5, max: 5, step: 0.1, value: start.ratio },
    { id: 'er', label: 'insulation εr', min: 1, max: 4, step: 0.1, value: start.er },
  ],
  compute: (c) => ({ z0: coaxZ0(c.ratio, c.er), vf: 1 / Math.sqrt(c.er) }),
  draw: (c) => coaxScene(c.ratio, c.er),
  readouts: [{ label: 'Z₀', unit: 'Ω', get: (s) => s.z0 }, { label: 'velocity factor', get: (s) => s.vf }],
});

const LC = [[240, 96], [420, 75], [560, 100], [200, 50], [330, 132]].map(([L, C]) => ({ L, C }));
const ERS = [1.69, 2.89, 3.61].map((er) => ({ er }));
const Z_TASKS = [{ z: 50, er: 2 }, { z: 75, er: 1.5 }, { z: 93, er: 1 }];
function bestRatio(t) {
  let best = null;
  for (let k = 15; k <= 50; k++) {
    const z = coaxZ0(k / 10, t.er);
    if (!best || Math.abs(z - t.z) < Math.abs(best.z - t.z)) best = { ratio: k / 10, z };
  }
  return best;
}

const impedanceLesson = {
  id: 'rf-u3-l1',
  title: 'Characteristic impedance',
  sources: [
    { title: RFINTRO, where: '§3.2 Signal coupling and transmission lines (surge impedance; set by spacing and insulation, not length)', url: RFINTRO_URL },
    { title: LIEC, where: '“Characteristic impedance” (Z₀ = √(L/C); velocity factor = 1/√εr)', url: LIEC_URL },
    { title: STEER, where: '§2.9 Coaxial Line (eq. 14: Z₀ = 60/√εr · ln(b/a))', url: STEER_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `At radio frequencies a cable is not just a wire. Connect a source to a pair of conductors and, for the moment the signal is travelling down them, the line draws current like a resistor: its <b>characteristic impedance</b> Z₀. It comes from the line's inductance and capacitance per metre, <b>Z₀ = √(L/C)</b>, so it depends on how far apart the conductors are and on the insulation between them, never on the length. For a coaxial cable, with a centre wire of radius a inside a shield of radius b, <b>Z₀ = (60/√εr)·ln(b/a)</b>, where εr is the insulation's relative permittivity. Radio gear mostly uses 50${NB}Ω cable; TV and video use 75${NB}Ω.`,
    },
    {
      type: 'sim',
      text: 'Change the coax\'s proportions and its insulation. Design a <b>50 Ω</b> cable (within 1 Ω).',
      sim: coaxSim(),
      goal: { check: (s) => Math.abs(s.z0 - 50) <= 1 + 1e-9, done: 'With air (εr = 1) the shield must be about 2.3 times the wire\'s radius. A better insulator (bigger εr) lowers Z₀, so the shield must be wider still to stay at 50 Ω, but the cable is the same 50 Ω however long you cut it.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, LC),
      text: (v) => `A line has <b>${v.L}${NB}nH</b> of inductance and <b>${v.C}${NB}pF</b> of capacitance per metre. What is its characteristic impedance?`,
      answer: (v) => Math.sqrt((v.L * 1e-9) / (v.C * 1e-12)),
      unit: 'Ω',
      hint: 'Z₀ = √(L/C). The "per metre" cancels; just watch the prefixes (n = 10⁻⁹, p = 10⁻¹²).',
      solution: (v) => [`L/C = ${v.L}×10⁻⁹ / ${v.C}×10⁻¹² = ${num((v.L * 1e3) / v.C)}`, `Z₀ = √${num((v.L * 1e3) / v.C)} = <b>${ohm(Math.sqrt((v.L * 1e3) / v.C))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ERS),
      text: (v) => `A signal travels slower in a cable than in air. If the cable's insulation has εr = <b>${v.er}</b>, what is its velocity factor (the wave's speed as a fraction of the speed of light)?`,
      answer: (v) => 1 / Math.sqrt(v.er),
      unit: '',
      hint: 'Velocity factor = 1/√εr.',
      solution: (v) => [`√${v.er} = ${num(Math.sqrt(v.er))}`, `velocity factor = 1/${num(Math.sqrt(v.er))} = <b>${num(1 / Math.sqrt(v.er))}</b>`],
    },
    {
      type: 'choice',
      text: 'A 50 Ω coax cable is cut into two equal halves. What is the characteristic impedance of each half?',
      options: ['50 Ω', '25 Ω', '100 Ω', 'It depends on what is connected to the end'],
      answer: 0,
      hint: 'Z₀ = √(L/C) uses inductance and capacitance per metre.',
      why: 'Z₀ is set by the cable\'s cross-section, its wire and shield sizes and its insulation, which every piece of it shares. Halving the length halves the total L and the total C, and their ratio, so Z₀, stays the same.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, Z_TASKS),
      text: (v) => `The insulation is fixed at εr = <b>${v.er}</b>. Set it, then choose b/a to make a <b>${ohm(v.z)}</b> cable (within 1 Ω), and press Check.`,
      sim: coaxSim({ ratio: 1.5, er: 4 }),
      goal: { check: (s, c, v) => near(c.er, v.er) && Math.abs(s.z0 - v.z) <= 1 + 1e-9 },
      hint: 'ln(b/a) = Z₀·√εr / 60, so b/a = e^(Z₀·√εr/60).',
      solution: (v) => { const b = bestRatio(v); return [`ln(b/a) = ${v.z} × √${v.er} / 60 = ${num((v.z * Math.sqrt(v.er)) / 60)}`, `b/a = e^${num((v.z * Math.sqrt(v.er)) / 60)} ≈ ${num(Math.exp((v.z * Math.sqrt(v.er)) / 60))}, so the slider's <b>${num(b.ratio)}</b> gives ${ohm(b.z)}.`]; },
    },
  ],
};

// ---- Lesson 2: reflection ----
// A 1 V step has reached the load and its reflection is halfway back to the source.
function reflectScene(ZL) {
  const g = gamma(ZL, Z0);
  return {
    x: [-0.08, 1.25], y: [-1.3, 2.3], aspect: 1.5, axes: null, grid: false,
    shapes: [
      { type: 'line', from: [0, 0], to: [1, 0], tone: 'muted', width: 1.5 },
      { type: 'line', from: [0, 1], to: [1, 1], tone: 'muted', width: 1.5, dash: true },
      { type: 'line', from: [0.5, g], to: [1, g], tone: 'amber', width: 2.5 },
      { type: 'line', from: [0.5, 0], to: [0.5, g], tone: 'amber', width: 2.5 },
      { type: 'arrow', from: [0.72, g + (g >= 0 ? 0.25 : -0.25)], to: [0.55, g + (g >= 0 ? 0.25 : -0.25)], tone: 'amber' },
      { type: 'polyline', points: [[0, 1], [0.5, 1], [0.5, 1 + g], [1, 1 + g]], tone: 'accent', width: 3 },
      { type: 'rect', from: [1.02, -0.6], to: [1.18, 0.6], tone: 'ink' },
      { type: 'text', at: [1.1, 0.6], text: `Z_L = ${ohm(ZL)}`, anchor: 'middle', dy: -6 },
      { type: 'text', at: [0.02, 1], text: 'sent: 1 V', dy: -8, tone: 'muted' },
      { type: 'text', at: [0.52, 2.05], text: `total: ${num(1 + g, 'V')}`, tone: 'accent' },
      { type: 'text', at: [0.02, -1.05], text: 'amber: the reflection, heading back', tone: 'amber' },
    ],
  };
}

const reflectSim = (start = 100) => ({
  kind: 'scene',
  controls: [{ id: 'zl', label: 'load Z_L', min: 0, max: 200, step: 5, value: start, unit: 'Ω' }],
  compute: (c) => ({ g: gamma(c.zl, Z0) }),
  draw: (c) => reflectScene(c.zl),
  readouts: [{ label: 'Γ', get: (s) => s.g }, { label: 'load voltage', unit: 'V', get: (s) => 1 + s.g }],
});

const GAMMAS = [[50, 150], [50, 10], [75, 350], [75, 25], [50, 80]].map(([z0, zl]) => ({ z0, zl }));
const BOUNCES = [[4, 150], [6, 30], [10, 200], [3, 0]].map(([vp, zl]) => ({ vp, zl }));
const G_TASKS = [{ g: 1 / 3, text: '+1/3' }, { g: -1 / 3, text: '−1/3' }, { g: 0.6, text: '0.6' }];

const reflectLesson = {
  id: 'rf-u3-l2',
  title: 'Reflection',
  sources: [
    { title: STEER, where: '§2.3 The Terminated Lossless Line (eqs. 6–7: Γ = V⁻/V⁺ = (Z_L − Z₀)/(Z_L + Z₀); a short gives Γ = −1)', url: STEER_URL },
    { title: RFINTRO, where: '§3.2 Signal coupling and transmission lines (reflections from mismatched loads and from discontinuities)', url: RFINTRO_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `A wave travelling down a line has its voltage and current in the fixed ratio Z₀. At the far end the load insists on its own ratio, V/I = Z<sub>L</sub>. If Z<sub>L</sub> ≠ Z₀, both can only be true if part of the wave bounces back. The <b>reflection coefficient</b> is the reflected voltage over the arriving one: <b>Γ = V⁻/V⁺ = (Z<sub>L</sub> − Z₀)/(Z<sub>L</sub> + Z₀)</b>. A matched load (Z<sub>L</sub> = Z₀) gives Γ = 0 and takes everything; a short gives −1, an open end +1. A reflection is energy the load never gets, and it can disturb the signals behind it. Kinks, pinches and sharp corners in a cable or PCB trace reflect too, because the line's Z₀ changes there.`,
    },
    {
      type: 'sim',
      text: 'A 1 V step has run down a 50 Ω line, hit the load, and its reflection (amber) is halfway back. The blue line is the total voltage. Choose a load that sends <b>nothing</b> back.',
      sim: reflectSim(),
      goal: { check: (s) => near(s.g, 0), done: 'A 50 Ω load on a 50 Ω line looks, to the wave, just like more of the same line, so the whole wave goes into the load. That is why a radio\'s transmitter, cable and antenna are all built for the same impedance, most often 50 Ω.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, GAMMAS),
      text: (v) => `A <b>${ohm(v.z0)}</b> line ends in ${article(v.zl)} <b>${ohm(v.zl)}</b> load. What is the reflection coefficient Γ?`,
      answer: (v) => gamma(v.zl, v.z0),
      unit: '',
      hint: 'Γ = (Z<sub>L</sub> − Z₀)/(Z<sub>L</sub> + Z₀). It is negative when the load is below Z₀.',
      solution: (v) => [`Γ = (${v.zl} − ${v.z0}) / (${v.zl} + ${v.z0}) = ${num(v.zl - v.z0)} / ${num(v.zl + v.z0)} = <b>${num(gamma(v.zl, v.z0))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, BOUNCES),
      text: (v) => `A <b>${v.vp}${NB}V</b> step travels down a 50${NB}Ω line into a <b>${ohm(v.zl)}</b> load. How big is the step that reflects back? (Give its sign.)`,
      answer: (v) => gamma(v.zl, Z0) * v.vp,
      unit: 'V',
      hint: 'V⁻ = Γ·V⁺.',
      solution: (v) => [`Γ = (${v.zl} − 50)/(${v.zl} + 50) = ${num(gamma(v.zl, Z0))}`, `V⁻ = Γ·V⁺ = ${num(gamma(v.zl, Z0))} × ${v.vp} V = <b>${num(gamma(v.zl, Z0) * v.vp, 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'A 1 V step reaches the end of a line that is shorted. What travels back?',
      options: ['A −1 V step, so the line drops to 0 V as it passes', 'A +1 V step, so the line rises to 2 V', 'Nothing: a short absorbs the step', 'A +0.5 V step'],
      answer: 0,
      hint: 'Γ for Z<sub>L</sub> = 0, and the voltage across a short must be 0.',
      why: 'Γ = (0 − Z₀)/(0 + Z₀) = −1. The reflected step is the arriving one turned upside down, and the two add to 0 V, which is the only voltage a short allows. An open end does the opposite: Γ = +1 and the voltage doubles.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, G_TASKS),
      text: (v) => `Choose the load that gives <b>Γ = ${v.text}</b> on this 50 Ω line, then press Check.`,
      sim: reflectSim(50),
      goal: { check: (s, c, v) => near(s.g, v.g) },
      hint: 'Rearrange Γ = (Z<sub>L</sub> − Z₀)/(Z<sub>L</sub> + Z₀): Z<sub>L</sub> = Z₀(1 + Γ)/(1 − Γ).',
      solution: (v) => [`Z<sub>L</sub> = 50 × (1 + ${paren(num(v.g))}) / (1 − ${paren(num(v.g))}) = <b>${ohm((Z0 * (1 + v.g)) / (1 - v.g))}</b>`],
    },
  ],
};

// ---- Lesson 3: the standing wave and SWR ----
const XS = Array.from({ length: 201 }, (_, k) => k / 200); // one wavelength back from the load, in steps of λ/200
function standing(ZL) {
  const g = gamma(ZL, Z0), vs = XS.map((x) => envelope(g, x));
  const vmax = Math.max(...vs), vmin = Math.min(...vs);
  return { g, vs, vmax, vmin, swr: vmax / vmin };
}

function swrScene(ZL) {
  const { vs, vmax, vmin } = standing(ZL);
  return {
    x: [0, 1], y: [0, 2.1], aspect: 1.6, axes: { x: 'distance from load (λ)', y: '|V| / V⁺' },
    shapes: [
      { type: 'line', from: [0, vmax], to: [1, vmax], tone: 'amber', dash: true, width: 1.5 },
      { type: 'line', from: [0, vmin], to: [1, vmin], tone: 'amber', dash: true, width: 1.5 },
      { type: 'polyline', points: XS.map((x, k) => [x, vs[k]]), tone: 'accent', width: 2.5 },
      { type: 'text', at: [0.99, vmax], text: 'V_max', anchor: 'end', dy: -5, tone: 'amber' },
      { type: 'text', at: [0.99, vmin], text: 'V_min', anchor: 'end', dy: 14, tone: 'amber' },
    ],
  };
}

const swrSim = (start = 100) => ({
  kind: 'scene',
  controls: [{ id: 'zl', label: 'load Z_L', min: 10, max: 250, step: 10, value: start, unit: 'Ω' }],
  compute: (c) => { const s = standing(c.zl); return { vmax: s.vmax, vmin: s.vmin, swr: s.swr }; },
  draw: (c) => swrScene(c.zl),
  readouts: [{ label: 'V_max / V⁺', get: (s) => s.vmax }, { label: 'V_min / V⁺', get: (s) => s.vmin }, { label: 'VSWR', get: (s) => s.swr }],
});

const MAGS = [0.2, 0.5, 0.6, 0.25].map((g) => ({ g }));
const LOADS = [[50, 150], [50, 20], [75, 50], [75, 225], [50, 175]].map(([z0, zl]) => ({ z0, zl }));
const SWR_TASKS = [2, 3, 2.5, 4].map((s) => ({ s }));
const loadsFor = (s) => [Z0 / s, Z0 * s].filter((z) => z >= 10 && z <= 250 && near(z / 10, Math.round(z / 10)));

const swrLesson = {
  id: 'rf-u3-l3',
  title: 'SWR',
  sources: [
    { title: LIEC, where: '“Standing waves and resonance” (SWR as max/min; 1 when matched, infinite for an open or short; Z_L/Z₀ for a resistive load; why a high SWR is harmful)', url: LIEC_URL },
    { title: STEER, where: '§2.3.5 Standing Waves and Voltage Standing Wave Ratio (eqs. 23–24)', url: STEER_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'On a mismatched line the forward wave and its reflection travel through each other. At some points they arrive in step and add; a quarter-wavelength further on they are out of step and partly cancel. The result is a <b>standing wave</b>: a voltage pattern that stays put, repeating every half wavelength. Its <b>voltage standing-wave ratio</b> is the biggest voltage over the smallest, <b>VSWR = V<sub>max</sub>/V<sub>min</sub> = (1 + |Γ|)/(1 − |Γ|)</b>. A matched line has VSWR = 1 (a "flat" line); an open or shorted end gives an infinite VSWR. For a resistive load it is simply Z<sub>L</sub>/Z₀ or Z₀/Z<sub>L</sub>, whichever is bigger than 1.',
    },
    {
      type: 'sim',
      text: 'The blue curve is the voltage along the last wavelength of a 50 Ω line, for a 1 V wave sent. Change the load and make the line <b>flat</b>: a VSWR of 1.',
      sim: swrSim(),
      goal: { check: (s) => near(s.swr, 1), done: 'At 50 Ω nothing reflects, so the voltage is the same everywhere along the line. Every other load makes peaks and dips half a wavelength apart, and the further the load is from 50 Ω, the deeper they get.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, MAGS),
      text: (v) => `A load reflects with |Γ| = <b>${v.g}</b>. What is the VSWR on the line?`,
      answer: (v) => vswr(v.g),
      unit: '',
      hint: 'VSWR = (1 + |Γ|)/(1 − |Γ|).',
      solution: (v) => [`VSWR = (1 + ${v.g}) / (1 − ${v.g}) = ${num(1 + v.g)} / ${num(1 - v.g)} = <b>${num(vswr(v.g))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, LOADS),
      text: (v) => `A <b>${ohm(v.z0)}</b> line feeds a <b>${ohm(v.zl)}</b> resistive load. What is the VSWR?`,
      answer: (v) => Math.max(v.zl / v.z0, v.z0 / v.zl),
      unit: '',
      hint: 'For a resistive load, divide the bigger impedance by the smaller.',
      solution: (v) => [`VSWR = ${num(Math.max(v.zl, v.z0))} / ${num(Math.min(v.zl, v.z0))} = <b>${num(Math.max(v.zl / v.z0, v.z0 / v.zl))}</b>`, `Check: |Γ| = ${num(Math.abs(gamma(v.zl, v.z0)))}, and (1 + |Γ|)/(1 − |Γ|) gives the same.`],
    },
    {
      type: 'choice',
      text: 'Why do radio engineers try to keep the VSWR on a transmitter\'s cable close to 1?',
      options: ['Reflected power isn\'t delivered, and the voltage and current peaks can overstress the cable', 'A high VSWR changes the cable\'s characteristic impedance', 'VSWR only matters for DC, so it is mostly habit', 'A high VSWR makes the signal travel faster than the velocity factor allows'],
      answer: 0,
      hint: 'Think about where the reflected energy goes, and what the peaks of the standing wave mean.',
      why: 'Power that reflects never reaches the antenna. The standing wave\'s voltage peaks can stress the cable\'s insulation, and its current peaks its conductors, and a line with a high SWR can itself radiate and interfere with things nearby. Z₀ is a property of the cable and doesn\'t change.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, SWR_TASKS),
      text: (v) => `Find a load that gives a VSWR of exactly <b>${v.s}</b> on this 50 Ω line, then press Check.`,
      sim: swrSim(50),
      goal: { check: (s, c, v) => near(s.swr, v.s) },
      hint: 'For a resistive load VSWR = Z<sub>L</sub>/50 or 50/Z<sub>L</sub>. There may be two answers.',
      solution: (v) => [`Z<sub>L</sub> = 50 × ${v.s} = ${ohm(50 * v.s)} or 50 / ${v.s} = ${ohm(50 / v.s)}`, `On this slider: <b>${loadsFor(v.s).map(ohm).join(' or ')}</b>.`],
    },
  ],
};

export default { id: 'rf-u3', title: 'Transmission lines', lessons: [impedanceLesson, reflectLesson, swrLesson] };
