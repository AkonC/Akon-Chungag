// RF & Wireless, Unit 2: antenna length (dipoles and whips), gain and directivity, EIRP and
// polarization.
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The sources this unit is checked against (cited, never copied). Lesson text is our own wording.
const STEER = 'Steer, Microwave and RF Design I: Radio Systems (LibreTexts)';
const STEER_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Microwave_and_RF_Design_I_-_Radio_Systems_(Steer)/04%3A_Antennas_and_the_RF_Link/';
const RFINTRO = 'Kuphaldt, Introduction to RF';
const RFINTRO_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_rfintro.pdf';

const C = 3e8; // m/s, rounded as in unit 1
const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const DEG = Math.PI / 180;

export const dipoleLength = (f) => C / (2 * f);
export const whipLength = (f) => C / (4 * f);
// A simple beam model: power ∝ cos^n θ in front, nothing behind. Its directivity is 2(n + 1).
export const cosnDirectivity = (n) => 2 * (n + 1);
export const toDbi = (G) => 10 * Math.log10(G);

const mhz = (f) => `${num(f / 1e6)} MHz`;

// ---- Lesson 1: antenna length ----
// The current on a centre-fed wire of length L is a standing wave, zero at the open ends.
const envelope = (L, lambda, d) => Math.abs(Math.sin((2 * Math.PI / lambda) * (L / 2 - Math.abs(d))));

function dipoleScene(L, lambda) {
  const pts = (sign) => Array.from({ length: 81 }, (_, k) => {
    const z = -L / 2 + (L * k) / 80;
    return [z, sign * 0.9 * envelope(L, lambda, z)];
  });
  return {
    x: [-0.85, 0.85], y: [-1.3, 1.5], aspect: 1.7, axes: null, grid: false,
    shapes: [
      { type: 'polyline', points: pts(1), tone: 'amber' },
      { type: 'polyline', points: pts(-1), tone: 'amber' },
      { type: 'line', from: [-L / 2, 0], to: [-0.015, 0], tone: 'ink', width: 4 },
      { type: 'line', from: [0.015, 0], to: [L / 2, 0], tone: 'ink', width: 4 },
      { type: 'circle', at: [0, 0], r: 4, tone: 'accent' },
      { type: 'line', from: [-0.25, -1.05], to: [0.25, -1.05], tone: 'muted' },
      { type: 'text', at: [0, -1.05], text: 'λ/2 = 0.5 m', tone: 'muted', anchor: 'middle', dy: 16 },
      { type: 'text', at: [0, 1.25], text: `L = ${num(L, 'm')} = ${num(L / lambda)} λ`, anchor: 'middle' },
    ],
  };
}

const dipoleSim = {
  kind: 'scene',
  controls: [{ id: 'L', label: 'dipole length L', min: 0.1, max: 1.5, step: 0.05, value: 0.2, unit: 'm' }],
  compute: (c) => ({ feed: envelope(c.L, 1, 0) }),
  draw: (c) => dipoleScene(c.L, 1),
  readouts: [{ label: 'current at the feed', unit: 'of peak', get: (s) => s.feed }],
};

function whipScene(L, lambda) {
  const pts = Array.from({ length: 61 }, (_, k) => {
    const y = (L * k) / 60;
    return [0.35 * Math.abs(Math.sin((2 * Math.PI / lambda) * (L - y))), y];
  });
  return {
    x: [-0.6, 0.6], y: [-0.28, 1.1], aspect: 1, axes: null, grid: false,
    shapes: [
      { type: 'rect', from: [-0.55, -0.1], to: [0.55, 0], tone: 'muted' },
      { type: 'polyline', points: pts, tone: 'amber' },
      { type: 'line', from: [0, 0], to: [0, L], tone: 'ink', width: 4 },
      { type: 'circle', at: [0, 0], r: 4, tone: 'accent' },
      { type: 'text', at: [-0.55, -0.1], text: 'ground plane', tone: 'muted', dy: 16 },
      { type: 'text', at: [-0.05, L], text: `${num(L, 'm')}`, anchor: 'end', dy: 5 },
    ],
  };
}

const whipSim = {
  kind: 'scene',
  controls: [{ id: 'L', label: 'whip length', min: 0.05, max: 1, step: 0.05, value: 1, unit: 'm' }],
  compute: (c, v) => ({ frac: c.L / (C / v.f) }),
  draw: (c, v) => whipScene(c.L, C / v.f),
  readouts: [{ label: 'length', unit: 'λ', get: (s) => s.frac }],
};

const DIPOLE_F = [50e6, 150e6, 600e6];
const WHIP_F = [144e6, 446e6];
const WHIP_TASKS = [150e6, 250e6, 500e6];

const antennaLength = {
  id: 'rf-u2-l1',
  title: 'Antenna length',
  sources: [
    { title: STEER, where: '§4.3 Resonant Antennas (wire antennas, the half-wavelength wire, the monopole)', url: `${STEER_URL}4.03%3A_Resonant_Antennas` },
    { title: RFINTRO, where: 'Tutorial: the vertical 1/4-wave whip and the 1/2-wave dipole', url: RFINTRO_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A wire antenna radiates best at <b>resonance</b>, when a standing wave of current builds up on it. The current must be zero at the wire\'s open ends, and the standing wave repeats every half wavelength. So the simplest resonant antenna is a <b>half-wave dipole</b>: two wires, λ/2 long in total, fed in the middle where the current is largest. Its cousin is the <b>quarter-wave whip</b> (monopole): a single λ/4 wire standing on a ground plane, like a car or handheld radio aerial.',
    },
    {
      type: 'sim',
      text: 'A dipole for 300 MHz (λ = 1 m). The amber curve is the current along it. Find the <b>shortest</b> length that makes the current at the feed point, in the middle, as large as it can be.',
      sim: dipoleSim,
      goal: { check: (s, c) => near(c.L, 0.5), done: 'At 0.5 m = λ/2 one half-cycle of the standing wave fits on the wire: zero at both tips and largest at the feed. That is the half-wave dipole. (1.5 m = 3λ/2 also peaks at the feed, but a half-wave dipole is the usual choice.)' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ f: pick(rng, DIPOLE_F) }),
      text: (v) => `How long is a half-wave dipole for <b>${mhz(v.f)}</b>? Use c = 3 × 10⁸ m/s.`,
      answer: (v) => dipoleLength(v.f),
      unit: 'm',
      hint: 'Find λ = c/f, then halve it.',
      solution: (v) => [`λ = c/f = 3 × 10⁸ / ${num(v.f)} = ${num(C / v.f, 'm')}`, `L = λ/2 = <b>${num(dipoleLength(v.f), 'm')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ f: pick(rng, WHIP_F) }),
      text: (v) => `A handheld radio works at <b>${mhz(v.f)}</b>. How long is a quarter-wave whip for it?`,
      answer: (v) => whipLength(v.f),
      unit: 'm',
      hint: 'λ/4 = c/(4f).',
      solution: (v) => [`λ = 3 × 10⁸ / ${num(v.f)} = ${num(C / v.f, 'm')}`, `L = λ/4 = <b>${num(whipLength(v.f), 'm')}</b>`],
    },
    {
      type: 'choice',
      text: 'An AM broadcast station at 1 MHz uses a tall mast as its antenna, while a 2.4 GHz Wi-Fi antenna fits inside a phone. Why?',
      options: ['A resonant antenna\'s size follows the wavelength: λ/4 is 75 m at 1 MHz but about 3 cm at 2.4 GHz', 'AM stations send far more power', 'Masts are needed to clear the buildings', 'Phones use a different kind of radio wave'],
      answer: 0,
      hint: 'Work out λ/4 for each frequency.',
      why: 'λ = c/f, so λ/4 = 3 × 10⁸ / (4 × 10⁶) = 75 m at 1 MHz and 3 × 10⁸ / (4 × 2.4 × 10⁹) ≈ 3.1 cm at 2.4 GHz. The antenna\'s size scales with the wavelength.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ f: pick(rng, WHIP_TASKS) }),
      text: (v) => `Cut a quarter-wave whip for <b>${mhz(v.f)}</b>, then press Check. The readout gives the length in wavelengths.`,
      sim: whipSim,
      goal: { check: (s, c, v) => near(c.L, whipLength(v.f)) },
      hint: 'You want the length to read 0.25 λ.',
      solution: (v) => [`λ = 3 × 10⁸ / ${num(v.f)} = ${num(C / v.f, 'm')}`, `λ/4 = <b>${num(whipLength(v.f), 'm')}</b>`],
    },
  ],
};

// ---- Lesson 2: gain and directivity ----
const circle = (r, n = 72) => Array.from({ length: n + 1 }, (_, k) => [r * Math.cos((2 * Math.PI * k) / n), r * Math.sin((2 * Math.PI * k) / n)]);

function patternScene(n) {
  const D = cosnDirectivity(n);
  // Lobe length ∝ field strength, √(D·cos^n θ), next to the isotropic antenna's 1.
  const lobe = [];
  for (let d = -90; d <= 90; d += 1) {
    const r = Math.sqrt(D * Math.cos(d * DEG) ** n);
    lobe.push([r * Math.sin(d * DEG), r * Math.cos(d * DEG)]);
  }
  return {
    x: [-4.6, 4.6], y: [-1.6, 7.6], aspect: 1, axes: null, grid: false,
    shapes: [
      { type: 'polyline', points: circle(1), tone: 'muted' },
      { type: 'polyline', points: lobe, tone: 'accent' },
      { type: 'line', from: [-0.3, 0], to: [0.3, 0], tone: 'ink', width: 3 },
      { type: 'text', at: [1, -1], text: 'isotropic', tone: 'muted', dx: 4, dy: 4 },
      { type: 'text', at: [-4.5, 7.2], text: `D = ${num(D)}`, dy: 4 },
    ],
  };
}

const patternSim = (task = false) => ({
  kind: 'scene',
  controls: [{ id: 'n', label: 'beam sharpness n', min: 0, max: 24, step: 1, value: 0, unit: '' }],
  compute: (c) => {
    const D = cosnDirectivity(c.n);
    return { D, dbi: toDbi(D) };
  },
  draw: (c) => patternScene(c.n),
  readouts: task ? [{ label: 'gain', unit: 'dBi', get: (s) => s.dbi }] : [{ label: 'directivity D', unit: '×', get: (s) => s.D }, { label: 'gain', unit: 'dBi', get: (s) => s.dbi }],
});

const FACTORS = [4, 50, 200];
const DBIS = [20, 30];
// not 40: 16 dBi is the answer to Steer's Example 4.5.2
const D_TASKS = [16, 24, 36];

const gain = {
  id: 'rf-u2-l2',
  title: 'Gain and directivity',
  sources: [
    { title: STEER, where: '§4.5 Antenna Parameters (directivity, the isotropic antenna, antenna gain in dBi)', url: `${STEER_URL}4.05%3A_Antenna_Parameters` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Antennas are compared with an imaginary <b>isotropic</b> antenna that has no loss and radiates equally in every direction. A real antenna sends more power one way and less another: it <b>focuses</b>. Its <b>directivity</b> D says how much stronger the power density is in its best direction than the isotropic antenna\'s, for the same input power. With losses counted in, that factor is the antenna\'s <b>gain</b>, usually given in <b>dBi</b> (dB compared with isotropic): G<sub>dBi</sub> = 10·log<sub>10</sub>(G). A factor of 2 is 3 dBi, and a factor of 10 is 10 dBi.',
    },
    {
      type: 'sim',
      text: 'A simple beam model: power goes forward in a cos<sup>n</sup> pattern and none goes back. The lobe\'s length shows the field compared with the isotropic antenna (grey circle). Sharpen the beam until the gain is <b>10 dBi</b>.',
      sim: patternSim(),
      goal: { check: (s, c) => c.n === 4, done: 'At n = 4, D = 2 × (4 + 1) = 10, which is 10 dBi. The beam is narrower and reaches about √10 ≈ 3.2 times as far in field strength. The total power is the same: it is just aimed.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ g: pick(rng, FACTORS) }),
      text: (v) => `An antenna's peak power density is <b>${v.g} times</b> an isotropic antenna's. What is its gain in dBi?`,
      answer: (v) => toDbi(v.g),
      unit: 'dBi',
      hint: 'G<sub>dBi</sub> = 10·log<sub>10</sub>(G).',
      solution: (v) => [`10·log<sub>10</sub>(${v.g}) = <b>${num(toDbi(v.g))} dBi</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ d: pick(rng, DBIS) }),
      text: (v) => `A dish antenna has a gain of <b>${v.d} dBi</b>. By what factor does it beat an isotropic antenna in its best direction?`,
      answer: (v) => 10 ** (v.d / 10),
      unit: '',
      hint: 'Undo the decibels: G = 10<sup>dBi/10</sup>.',
      solution: (v) => [`G = 10<sup>${v.d}/10</sup> = <b>${num(10 ** (v.d / 10))}</b>`],
    },
    {
      type: 'choice',
      text: 'A transmitter feeds 1 W into a 10 dBi antenna. How much power does the antenna radiate in total?',
      options: ['At most 1 W: gain aims the power, it doesn\'t add any', '10 W', '100 W', '0.1 W, because gain wastes power'],
      answer: 0,
      hint: 'Gain is measured against an isotropic antenna with the same input power.',
      why: 'An antenna can\'t create power. Gain means the power density in the main beam is 10 times an isotropic antenna\'s; in other directions it is weaker, and the total is still the 1 W fed in (less any losses).',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ d: pick(rng, D_TASKS) }),
      text: (v) => `Set the beam so its gain is <b>${num(toDbi(v.d))} dBi</b> (a factor of ${v.d}), then press Check.`,
      sim: patternSim(true),
      goal: { check: (s, c, v) => near(s.D, v.d) },
      hint: 'In this model D = 2(n + 1). Turn the dBi back into a factor first.',
      solution: (v) => [`${num(toDbi(v.d))} dBi is a factor of ${v.d}.`, `2(n + 1) = ${v.d}, so n = <b>${v.d / 2 - 1}</b>`],
    },
  ],
};

// ---- Lesson 3: EIRP and polarization ----
const XMAX = 48;
function eirpScene(p, g, limit, label) {
  return {
    x: [0, XMAX], y: [0, 3], aspect: 1.9, axes: null, grid: false,
    shapes: [
      { type: 'rect', from: [0, 1.2], to: [p, 2], tone: 'accent' },
      ...(g > 0 ? [{ type: 'rect', from: [p, 1.2], to: [p + g, 2], tone: 'amber' }] : []),
      { type: 'line', from: [limit, 0.6], to: [limit, 2.6], tone: p + g > limit ? 'wrong' : 'right', width: 2 },
      { type: 'text', at: [limit, 2.6], text: label, anchor: 'middle', dy: -4 },
      { type: 'text', at: [0, 1.2], text: `P = ${p} dBm`, tone: 'accent', dy: 18 },
      { type: 'text', at: [XMAX, 1.2], text: `+ G = ${g} dBi`, tone: 'amber', anchor: 'end', dy: 18 },
      { type: 'text', at: [0, 0.3], text: `EIRP = ${p + g} dBm`, dy: 4 },
    ],
  };
}

const eirpSim = {
  kind: 'scene',
  controls: [
    { id: 'p', label: 'transmitter power P', min: 0, max: 30, step: 1, value: 10, unit: 'dBm' },
    { id: 'g', label: 'antenna gain G', min: 0, max: 15, step: 1, value: 0, unit: 'dBi' },
  ],
  compute: (c) => ({ eirp: c.p + c.g }),
  draw: (c) => eirpScene(c.p, c.g, 30, 'limit 30 dBm'),
  readouts: [{ label: 'EIRP', unit: 'dBm', get: (s) => s.eirp }],
};

const TASK_P = 20;
const eirpTaskSim = {
  kind: 'scene',
  controls: [{ id: 'g', label: 'antenna gain G', min: 0, max: 15, step: 1, value: 0, unit: 'dBi' }],
  compute: (c) => ({ eirp: TASK_P + c.g }),
  draw: (c, v) => eirpScene(TASK_P, c.g, v.target, `target ${v.target} dBm`),
  readouts: [{ label: 'EIRP', unit: 'dBm', get: (s) => s.eirp }],
};

const EIRP_DBM = [17, 23].flatMap((p) => [6, 9].map((g) => ({ p, g })));
const EIRP_W = [0.5, 2].flatMap((p) => [3, 10].map((g) => ({ p, g })));
const EIRP_TARGETS = [26, 29, 33];

const eirp = {
  id: 'rf-u2-l3',
  title: 'EIRP and polarization',
  sources: [
    { title: STEER, where: '§4.5 Antenna Parameters (EIRP; matched polarization)', url: `${STEER_URL}4.05%3A_Antenna_Parameters` },
    { title: RFINTRO, where: '§3.8 Near-field testing (probe polarization); §4.4 Near-field versus far-field regions', url: RFINTRO_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'In its main beam, a high-gain antenna looks like an isotropic antenna fed with much more power. That imagined power is the <b>EIRP</b> (effective isotropic radiated power). In decibels it is a sum: <b>EIRP (dBm) = P (dBm) + G (dBi)</b>, for a feed with no loss. Regulators limit the EIRP, not just the transmitter\'s power. An antenna also has a <b>polarization</b>, the direction of its electric field. For a simple wire antenna it lies along the wire. Two antennas pass energy well only when their polarizations line up, so a receiving wire works best parallel to the transmitting one.',
    },
    {
      type: 'sim',
      text: 'A link must stay at or under <b>30 dBm EIRP</b>. Your cheap transmitter gives at most <b>20 dBm</b>. Choose P and G to reach the limit exactly without going over 20 dBm on P.',
      sim: eirpSim,
      goal: { check: (s, c) => s.eirp === 30 && c.p <= 20, done: 'For example 20 dBm into a 10 dBi antenna: 20 + 10 = 30 dBm. In the main beam that matches 1 W fed into an isotropic antenna, from a 0.1 W transmitter.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, EIRP_DBM),
      text: (v) => `A transmitter gives <b>${v.p} dBm</b> to an antenna with <b>${v.g} dBi</b> of gain, with no feed loss. What is the EIRP?`,
      answer: (v) => v.p + v.g,
      unit: 'dBm',
      hint: 'In decibels, the gain adds.',
      solution: (v) => [`EIRP = ${v.p} + ${v.g} = <b>${v.p + v.g} dBm</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, EIRP_W),
      text: (v) => `A transmitter puts <b>${num(v.p, 'W')}</b> into a <b>${v.g} dBi</b> antenna. What is the EIRP in watts?`,
      answer: (v) => v.p * 10 ** (v.g / 10),
      unit: 'W',
      hint: 'Turn the gain into a factor, G = 10<sup>dBi/10</sup>, and multiply.',
      // four figures for the factor, so 10^0.3 shows as 1.995 and the product reads right
      solution: (v) => [`G = 10<sup>${v.g}/10</sup> = ${Number((10 ** (v.g / 10)).toPrecision(4))}`, `EIRP = ${num(v.p, 'W')} × ${Number((10 ** (v.g / 10)).toPrecision(4))} = <b>${num(v.p * 10 ** (v.g / 10), 'W')}</b>`],
    },
    {
      type: 'choice',
      text: 'A transmitter uses a vertical wire antenna. The receiver\'s wire antenna is mounted horizontally. What happens?',
      options: ['Very little signal is received: the polarizations are crossed', 'Nothing changes; polarization doesn\'t matter', 'The signal is twice as strong', 'The same signal arrives, because the distance hasn\'t changed'],
      answer: 0,
      hint: 'A wire antenna responds to the electric field along the wire.',
      why: 'The transmitted electric field is vertical, and a horizontal wire hardly responds to it. Wire antennas pass energy well only when they are lined up, so turn the receiving wire vertical too.',
    },
    {
      type: 'choice',
      text: 'Why do the rules limit EIRP rather than only the transmitter\'s output power?',
      options: ['Because a high-gain antenna makes the beam as strong as a much bigger transmitter would', 'Because antennas add power of their own', 'Because transmitter power can\'t be measured', 'Because EIRP is always smaller than the transmitter power'],
      answer: 0,
      hint: 'What does someone standing in the main beam receive?',
      why: 'In the main beam, what matters is the power density, and that depends on P × G. Limiting P alone would let anyone get round the rule with a high-gain antenna.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ target: pick(rng, EIRP_TARGETS) }),
      text: (v) => `The transmitter is fixed at <b>${TASK_P} dBm</b>. Choose the antenna gain that gives an EIRP of exactly <b>${v.target} dBm</b>, then press Check.`,
      sim: eirpTaskSim,
      goal: { check: (s, c, v) => s.eirp === v.target },
      hint: 'G = EIRP − P, all in decibels.',
      solution: (v) => [`G = ${v.target} − ${TASK_P} = <b>${v.target - TASK_P} dBi</b>`],
    },
  ],
};

export default { id: 'rf-u2', title: 'Antennas', lessons: [antennaLength, gain, eirp] };
