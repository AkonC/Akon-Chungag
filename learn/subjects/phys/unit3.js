// Physics, Unit 3: electric fields: Coulomb's law, the field of point charges by
// superposition, and the uniform field (and potential) between two plates.
import { formatValue as num, formatSci as sci } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The free textbook this unit is checked against (cited, never copied). Lesson text is our own wording.
const ELL = 'Ellingson, Electromagnetics, Vol. 1';
const ELL_URL = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electro-Optics/Book%3A_Electromagnetics_I_(Ellingson)/05%3A_Electrostatics/';
const ell = (page) => `${ELL_URL}${page}`;

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const NB = ' '; // a no-break space, so "3 nC" never wraps at phone width

// 1/(4πε₀) in N·m²/C², to three figures.
export const K = 8.99e9;
// The force between q1 and q2 (coulombs) R metres apart: positive pushes apart, negative pulls together.
export const coulomb = (q1, q2, R) => (K * q1 * q2) / (R * R);
// The field at point p of charges [{ q, at: [x, y] }] (SI units), added up as vectors.
export function fieldAt(charges, [x, y]) {
  let ex = 0, ey = 0;
  for (const { q, at } of charges) {
    const dx = x - at[0], dy = y - at[1], r = Math.hypot(dx, dy);
    ex += (K * q * dx) / r ** 3;
    ey += (K * q * dy) / r ** 3;
  }
  return [ex, ey];
}
export const potentialAt = (charges, [x, y]) => charges.reduce((v, { q, at }) => v + (K * q) / Math.hypot(x - at[0], y - at[1]), 0);
export const plateField = (V, d) => V / d;

const sign = (q) => (q > 0 ? `+${q}` : `${q}`.replace('-', '−'));
const chargeTone = (q) => (q > 0 ? 'wrong' : q < 0 ? 'accent' : 'muted');
// Arrow lengths on a log scale, so a force or field 1000 times bigger is drawn about 3 times longer.
const logLen = (x, base = 0.4, per = 0.8, cap = 3.6) => Math.min(cap, base + per * Math.log10(1 + x));

// ---- Lesson 1: Coulomb's law ----
// Charges in nC, distance in cm, force in µN: F(µN) = 89.9 × q1·q2 / R².
const forceMicro = (q1, q2, Rcm) => 1e6 * coulomb(q1 * 1e-9, q2 * 1e-9, Rcm / 100);

function coulombScene(q1, q2, R) {
  const F = forceMicro(q1, q2, R), L = logLen(Math.abs(F), 0.8, 1.1, 4.2), apart = F > 0 ? 1 : -1;
  const arrows = F === 0 ? [] : [
    { type: 'arrow', from: [0, 1], to: [-apart * L, 1], tone: 'amber' },
    { type: 'arrow', from: [R, -1], to: [R + apart * L, -1], tone: 'amber' },
  ];
  return {
    x: [-4, 14], y: [-3, 3], aspect: 2.75, axes: null, grid: false,
    shapes: [
      { type: 'line', from: [-4, 0], to: [14, 0], tone: 'muted', width: 1 },
      ...arrows,
      { type: 'circle', at: [0, 0], r: 9, tone: chargeTone(q1) },
      { type: 'circle', at: [R, 0], r: 9, tone: chargeTone(q2) },
      { type: 'text', at: [-0.5, -2.4], text: `q₁ ${sign(q1)} nC`, anchor: 'end' },
      { type: 'text', at: [R + 0.5, -2.4], text: `q₂ ${sign(q2)} nC` },
      { type: 'text', at: [-3.8, 2.5], text: F > 0 ? 'repel' : F < 0 ? 'attract' : 'no force', tone: 'amber' },
    ],
  };
}

const coulombSim = {
  kind: 'scene',
  controls: [
    { id: 'q1', label: 'charge q₁', min: -5, max: 5, step: 1, value: 2, unit: 'nC' },
    { id: 'q2', label: 'charge q₂', min: -5, max: 5, step: 1, value: 2, unit: 'nC' },
    { id: 'R', label: 'distance R', min: 1, max: 10, step: 0.5, value: 5, unit: 'cm' },
  ],
  compute: (c) => ({ F: forceMicro(c.q1, c.q2, c.R) }),
  draw: (c) => coulombScene(c.q1, c.q2, c.R),
  readouts: [{ label: 'force F (+ push, − pull)', unit: 'µN', get: (s) => s.F }],
};

export const FORCE_TARGETS = [[50, 1], [200, -1], [10, 1], [1000, -1]].map(([F, way]) => ({ F, way }));
const hits = (F, t) => Math.sign(F) === t.way && Math.abs(Math.abs(F) - t.F) <= 0.05 * t.F;
function forceSetting(t) {
  for (let q1 = -5; q1 <= 5; q1++) for (let q2 = -5; q2 <= 5; q2++) {
    for (let R = 1; R <= 10; R += 0.5) if (hits(forceMicro(q1, q2, R), t)) return { q1, q2, R };
  }
  return null;
}

const FORCES = [2, 6].flatMap((q1) => [-3, 4].flatMap((q2) => [2, 5].map((R) => ({ q1, q2, R }))));
const RESCALES = [40, 90].flatMap((F0) => [[2, 4], [3, 6], [2, 6], [3, 1.5], [4, 2]].map(([R1, R2]) => ({ F0, R1, R2 })));

const coulombLesson = {
  id: 'phys-u3-l1',
  title: 'Coulomb\'s law',
  sources: [{ title: ELL, where: '§5.1 Coulomb\'s Law (F = q₁q₂/(4πεR²); like charges repel; force falls as 1/ε)', url: ell('5.01%3A_Coulombs_Law') }],
  steps: [
    {
      type: 'explain',
      text: `Every circuit runs on electric charge, measured in coulombs (C); one electron carries −1.6×10⁻¹⁹${NB}C. Two charges q₁ and q₂ a distance R apart push or pull on each other along the line between them with a force <b>F = q₁q₂/(4πεR²)</b>. Like signs repel, opposite signs attract. ε is the <b>permittivity</b> of the material between them; in vacuum (and nearly in air) ε₀ = 8.854×10⁻¹²${NB}F/m, which makes 1/(4πε₀) ≈ 8.99×10⁹${NB}N·m²/C². This is <b>Coulomb's law</b>.`,
      figure: { kind: 'scene', draw: () => coulombScene(3, -2, 6) },
    },
    {
      type: 'sim',
      text: `Red is positive, blue negative; the orange arrows are the forces (on a log scale). Set the charges and the distance so the two <b>attract</b> with a force of <b>at least 100${NB}µN</b>.`,
      sim: coulombSim,
      goal: {
        check: (s) => s.F <= -100,
        done: `F = 8.99×10⁹ × q₁q₂/R². Opposite signs make the product negative: a pull. And the 1/R² matters most: halve the distance and the force grows four times.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, FORCES),
      text: (v) => `A charge of <b>${sign(v.q1)}${NB}nC</b> and one of <b>${sign(v.q2)}${NB}nC</b> sit <b>${v.R}${NB}cm</b> apart in air. How strong is the force between them, in µN?`,
      answer: (v) => Math.abs(forceMicro(v.q1, v.q2, v.R)),
      unit: 'µN',
      hint: 'F = 8.99×10⁹ × |q₁q₂| / R², with charges in C and R in m. Then 1 N = 10⁶ µN.',
      solution: (v) => [
        `F = 8.99×10⁹ × ${v.q1}×10⁻⁹ × ${Math.abs(v.q2)}×10⁻⁹ / (${v.R / 100})²`,
        `= ${sci(Math.abs(forceMicro(v.q1, v.q2, v.R)) / 1e6)} N = <b>${num(Math.abs(forceMicro(v.q1, v.q2, v.R)), 'µN')}</b>, ${v.q2 < 0 ? 'attracting (opposite signs)' : 'repelling (like signs)'}`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RESCALES),
      text: (v) => `Two charges <b>${v.R1}${NB}cm</b> apart push on each other with <b>${v.F0}${NB}µN</b>. They are moved to <b>${v.R2}${NB}cm</b> apart. What is the force now?`,
      answer: (v) => v.F0 * (v.R1 / v.R2) ** 2,
      unit: 'µN',
      hint: 'F ∝ 1/R²: the force changes by (old distance / new distance)².',
      solution: (v) => [`F₂ = F₁ × (R₁/R₂)² = ${v.F0} × (${v.R1}/${v.R2})²`, `= ${v.F0} × ${num((v.R1 / v.R2) ** 2)} = <b>${num(v.F0 * (v.R1 / v.R2) ** 2, 'µN')}</b>`],
    },
    {
      type: 'choice',
      text: 'The same two charges, the same distance apart, are moved from air into a plastic whose permittivity is 3 times ε₀. What happens to the force?',
      options: ['It drops to a third', 'It triples', 'It stays the same: only the charges and R matter', 'It drops to a ninth'],
      answer: 0,
      hint: 'ε sits in the denominator of Coulomb\'s law.',
      why: 'F = q₁q₂/(4πεR²), so the force is inversely proportional to ε: three times the permittivity, a third of the force. That is why capacitors use insulators with a high permittivity between their plates.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, FORCE_TARGETS),
      text: (v) => `Make the charges <b>${v.way > 0 ? 'repel' : 'attract'}</b> with <b>${v.F}${NB}µN</b> (within 5${NB}%), then press Check.`,
      sim: coulombSim,
      goal: { check: (s, c, v) => hits(s.F, v) },
      hint: 'F in µN is 89.9 × q₁q₂ / R² with q in nC and R in cm. Pick a distance, then the charge product you need.',
      solution: (v) => {
        const k = forceSetting(v);
        return [`For example q₁ = ${sign(k.q1)} nC, q₂ = ${sign(k.q2)} nC, R = ${k.R} cm`, `F = 89.9 × ${String(k.q1 * k.q2).replace('-', '−')} / ${k.R}² = <b>${num(forceMicro(k.q1, k.q2, k.R), 'µN').replace('-', '−')}</b>`];
      },
    },
  ],
};

// ---- Lesson 2: the field of point charges ----
// Two positive charges (nC) 12 cm apart on the x axis; the probe moves on a 0.5 cm grid that
// never sits on a charge. Fields in kV/m (1 kV/m = 1 kN/C).
export const GAP = 12;
export const PAIRS = [[1, 1], [1, 4], [1, 9], [4, 1], [9, 1]];
export const PROBE_X = Array.from({ length: 23 }, (_, k) => 0.5 + k * 0.5);
// Between two like charges the fields cancel where q1/a² = q2/(GAP − a)².
export const nullX = (q1, q2) => GAP / (1 + Math.sqrt(q2 / q1));
const pairCharges = ([q1, q2]) => [{ q: q1 * 1e-9, at: [0, 0] }, { q: q2 * 1e-9, at: [GAP / 100, 0] }];
const kvm = (charges, x, y) => fieldAt(charges, [x / 100, y / 100]).map((e) => e / 1000);

function probeArrow([ex, ey], x, y, tone, width) {
  const E = Math.hypot(ex, ey);
  if (E < 1e-9) return [];
  const L = logLen(E, 1.2, 1.4, 5);
  return [{ type: 'arrow', from: [x, y], to: [x + (L * ex) / E, y + (L * ey) / E], tone, width }];
}

function fieldScene(pair, x, y) {
  const [c1, c2] = pairCharges(pair);
  return {
    x: [-0.5, 12.5], y: [-4.5, 4.5], aspect: 1.42, axes: null, grid: false,
    shapes: [
      { type: 'line', from: [-0.5, 0], to: [12.5, 0], tone: 'muted', width: 1 },
      ...probeArrow(kvm([c1], x, y), x, y, 'muted', 1.5),
      ...probeArrow(kvm([c2], x, y), x, y, 'muted', 1.5),
      ...probeArrow(kvm([c1, c2], x, y), x, y, 'amber', 3),
      { type: 'circle', at: [0, 0], r: 9, tone: 'wrong' },
      { type: 'circle', at: [GAP, 0], r: 9, tone: 'wrong' },
      { type: 'circle', at: [x, y], r: 4, tone: 'ink' },
      { type: 'text', at: [0, -1.4], text: `+${pair[0]} nC`, anchor: 'middle' },
      { type: 'text', at: [GAP, -1.4], text: `+${pair[1]} nC`, anchor: 'middle' },
      { type: 'text', at: [-0.3, 4], text: 'grey: each charge · orange: total', tone: 'muted' },
    ],
  };
}

const fieldSim = {
  kind: 'scene',
  controls: [
    { id: 'x', label: 'probe x', min: 0.5, max: 11.5, step: 0.5, value: 3, unit: 'cm' },
    { id: 'y', label: 'probe y', min: -4, max: 4, step: 0.5, value: 2, unit: 'cm' },
  ],
  compute: (c, v) => {
    const [ex, ey] = kvm(pairCharges(v?.pair ?? PAIRS[0]), c.x, c.y);
    return { E: Math.hypot(ex, ey), ex, ey };
  },
  draw: (c, v) => fieldScene(v?.pair ?? PAIRS[0], c.x, c.y),
  readouts: [
    { label: '|E|', unit: 'kV/m', get: (s) => s.E },
    { label: 'E_x', unit: 'kV/m', get: (s) => s.ex },
    { label: 'E_y', unit: 'kV/m', get: (s) => s.ey },
  ],
};
const atNull = (c, [q1, q2]) => near(c.x, nullX(q1, q2)) && near(c.y, 0);

const SINGLES = [3, 12].flatMap((q) => [2, 5, 30].map((r) => ({ q, r })));
const DIPOLES = [2, 5].flatMap((q) => [4, 10].map((d) => ({ q, d })));
const singleField = (v) => (K * v.q * 1e-9) / (v.r / 100) ** 2 / 1000;
const dipoleField = (v) => (2 * K * v.q * 1e-9) / (v.d / 200) ** 2 / 1000;

const fieldLesson = {
  id: 'phys-u3-l2',
  title: 'Field of point charges',
  sources: [
    { title: ELL, where: '§5.1 Coulomb\'s Law (electric field intensity E = F/q, in V/m)', url: ell('5.01%3A_Coulombs_Law') },
    { title: ELL, where: '§5.2 Electric Field Due to Point Charges (superposition: the fields add as vectors)', url: ell('5.02%3A_Electric_Field_Due_to_Point_Charges') },
  ],
  steps: [
    {
      type: 'explain',
      text: `Instead of working out forces pair by pair, describe what a charge does to the space around it: the <b>electric field</b> E is the force per coulomb a small positive test charge would feel there, <b>E = F/q</b>, in N/C, the same as V/m. A point charge q makes a field of strength <b>Kq/r²</b> pointing straight away from it (towards it, if q is negative). With several charges, the fields simply add as vectors: <b>superposition</b>.`,
      figure: { kind: 'scene', draw: () => fieldScene([1, 1], 4, 2) },
    },
    {
      type: 'sim',
      text: `Two +1${NB}nC charges sit 12${NB}cm apart. Move the probe (the black dot): the grey arrows are each charge's field there, the orange one their sum (log-scale lengths). Find the spot where the total field is <b>zero</b>.`,
      sim: fieldSim,
      goal: {
        check: (s, c) => atNull(c, PAIRS[0]),
        done: `Halfway, at 6${NB}cm, each charge makes Kq/r² = 8.99×10⁹ × 10⁻⁹ / 0.06² ≈ 2.5${NB}kV/m, pointing in opposite directions: they cancel. Anywhere off the line, the two fields no longer point in opposite directions, so they don't.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SINGLES),
      text: (v) => `How strong is the electric field <b>${v.r}${NB}cm</b> from a <b>${v.q}${NB}nC</b> point charge, in kV/m?`,
      answer: singleField,
      unit: 'kV/m',
      hint: 'E = Kq/r², with q in C and r in m. 1 kV/m = 1000 V/m.',
      solution: (v) => [`E = 8.99×10⁹ × ${v.q}×10⁻⁹ / (${v.r / 100})²`, `= ${num(singleField(v) * 1000)} V/m = <b>${num(singleField(v), 'kV/m')}</b>, pointing away from the charge`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, DIPOLES),
      text: (v) => `A <b>+${v.q}${NB}nC</b> and a <b>−${v.q}${NB}nC</b> charge are <b>${v.d}${NB}cm</b> apart. How strong is the field halfway between them, in kV/m?`,
      answer: dipoleField,
      unit: 'kV/m',
      hint: 'Halfway, each is d/2 away. The + charge\'s field points away from it, towards the − charge; the − charge\'s field points towards itself. Same direction: they add.',
      solution: (v) => [`each: Kq/(d/2)² = 8.99×10⁹ × ${v.q}×10⁻⁹ / (${v.d / 200})² = ${num(dipoleField(v) / 2, 'kV/m')}`, `both point towards the − charge, so E = 2 × ${num(dipoleField(v) / 2)} = <b>${num(dipoleField(v), 'kV/m')}</b>`],
    },
    {
      type: 'choice',
      text: 'Near a negative point charge, which way does the electric field point?',
      options: ['Towards the charge', 'Away from the charge', 'Around it in circles', 'Nowhere: a negative charge makes no field'],
      answer: 0,
      hint: 'The field is the push on a positive test charge. Which way would a negative charge pull it?',
      why: 'E is the direction a positive test charge is pushed. A negative charge attracts it, so the field points in towards the negative charge, and out from a positive one. An electron, being negative, is pushed against the field.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ pair: pick(rng, PAIRS.slice(1)) }),
      text: (v) => `Now the charges are <b>+${v.pair[0]}${NB}nC</b> (left) and <b>+${v.pair[1]}${NB}nC</b> (right), 12${NB}cm apart. Put the probe where the field is zero, then press Check.`,
      sim: fieldSim,
      goal: { check: (s, c, v) => atNull(c, v.pair) },
      hint: 'The zero is on the line between them, closer to the smaller charge: q₁/a² = q₂/(12 − a)².',
      solution: (v) => {
        const a = nullX(...v.pair);
        return [`${v.pair[0]}/a² = ${v.pair[1]}/(12 − a)² gives (12 − a)/a = √${v.pair[1] / v.pair[0] >= 1 ? v.pair[1] / v.pair[0] : `(${v.pair[1]}/${v.pair[0]})`}`, `a = 12 / (1 + ${num(Math.sqrt(v.pair[1] / v.pair[0]))}) = <b>${num(a)} cm</b> from the left charge, y = 0`];
      },
    },
  ],
};

// ---- Lesson 3: the uniform field between plates, and potential ----
// V in volts and d in mm give E = V/d in kV/m (1 V/mm = 1 kV/m).
function platesScene(V, d) {
  const rows = [-3, -1.5, 0, 1.5, 3];
  return {
    x: [-2.5, 12.5], y: [-5, 5], axes: null, grid: false,
    shapes: [
      ...[0.25, 0.5, 0.75].map((f) => ({ type: 'line', from: [f * d, -4], to: [f * d, 4], tone: 'muted', dash: true, width: 1 })),
      ...(V > 0 ? rows.map((y) => ({ type: 'arrow', from: [0.12 * d, y], to: [0.88 * d, y], tone: 'amber', width: 2 })) : []),
      { type: 'line', from: [0, -4], to: [0, 4], tone: 'wrong', width: 6 },
      { type: 'line', from: [d, -4], to: [d, 4], tone: 'accent', width: 6 },
      { type: 'text', at: [-0.4, 4.4], text: `+${V} V`, anchor: 'end' },
      { type: 'text', at: [d + 0.4, 4.4], text: '0 V' },
      { type: 'text', at: [d / 2, -4.6], text: `d = ${num(d)} mm`, anchor: 'middle', tone: 'muted' },
    ],
  };
}

const platesSim = {
  kind: 'scene',
  controls: [
    { id: 'V', label: 'voltage V', min: 0, max: 100, step: 5, value: 50, unit: 'V' },
    { id: 'd', label: 'gap d', min: 1, max: 10, step: 0.5, value: 10, unit: 'mm' },
  ],
  compute: (c) => ({ E: c.V / c.d }),
  draw: (c) => platesScene(c.V, c.d),
  readouts: [{ label: 'field E', unit: 'kV/m', get: (s) => s.E }, { label: 'an electron crossing gains', unit: 'eV', get: (s, c) => c.V }],
};

export const FIELD_TARGETS = [4, 25, 40, 75];
const fieldSetting = (E) => {
  for (let d = 1; d <= 10; d += 0.5) {
    const V = E * d;
    if (V <= 100 && near(V / 5, Math.round(V / 5))) return { V, d };
  }
  return null;
};

const GAPS = [12, 150, 400].flatMap((V) => [0.5, 2, 8].map((d) => ({ V, d })));
const POTENTIALS = [2, 7].flatMap((q) => [3, 10, 25].map((r) => ({ q, r })));
const PUSHES = [2, 5].flatMap((q) => [60, 200].flatMap((V) => [4, 10].map((d) => ({ q, V, d }))));
const push = (v) => (v.q * 1e-9 * v.V) / (v.d / 1000) * 1e6; // µN

const platesLesson = {
  id: 'phys-u3-l3',
  title: 'Uniform field and potential',
  sources: [
    { title: ELL, where: '§5.16 Potential Field Within a Parallel Plate Capacitor (V changes linearly; E = V/d between the plates)', url: ell('5.16%3A_Potential_Field_Within_a_Parallel_Plate_Capacitor') },
    { title: ELL, where: '§5.8 Force, Energy, and Potential Difference (moving charge q through V takes energy qV)', url: ell('5.08%3A_Force_Energy_and_Potential_Difference') },
    { title: ELL, where: '§5.12 Electric Potential Field Due to Point Charges (V = q/(4πεr))', url: ell('5.12%3A_Electric_Potential_Field_Due_to_Point_Charges') },
    { title: ELL, where: '§5.14 Electric Field as the Gradient of Potential (E points from high potential to low)', url: ell('5.14%3A_Electric_Field_as_the_Gradient_of_Potential') },
  ],
  steps: [
    {
      type: 'explain',
      text: `Put a voltage V across two large parallel plates a small gap d apart, as in a capacitor. Between them the <b>potential</b> falls in a straight line from one plate to the other, so the field is the same everywhere inside: <b>E = V/d</b>, in V/m, pointing from the higher-potential plate to the lower. Potential is energy per coulomb: moving a charge q through a potential difference V takes or gives energy <b>W = qV</b>. An electron moved through 1${NB}V gains 1 electron-volt (eV), 1.6×10⁻¹⁹${NB}J.`,
      figure: { kind: 'scene', draw: () => platesScene(60, 6) },
    },
    {
      type: 'sim',
      text: `The orange arrows are the field; the dashed lines are where the potential is ¾, ½ and ¼ of V. Set the voltage and the gap so the field between the plates is <b>10${NB}kV/m</b>.`,
      sim: platesSim,
      goal: {
        check: (s) => near(s.E, 10),
        done: `E = V/d, and 1${NB}V per mm is 1${NB}kV/m: 10${NB}V across 1${NB}mm, 50${NB}V across 5${NB}mm and 100${NB}V across 10${NB}mm all make 10${NB}kV/m. Narrow gaps make strong fields from small voltages, which is why chips' thin insulating layers see huge fields.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, GAPS),
      text: (v) => `<b>${v.V}${NB}V</b> is put across plates <b>${v.d}${NB}mm</b> apart. What is the field between them, in kV/m?`,
      answer: (v) => v.V / v.d,
      unit: 'kV/m',
      hint: 'E = V/d. Volts per millimetre are kilovolts per metre.',
      solution: (v) => [`E = V/d = ${v.V} V / ${v.d / 1000} m = ${num((v.V / v.d) * 1000)} V/m`, `= <b>${num(v.V / v.d, 'kV/m')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PUSHES),
      text: (v) => `A tiny <b>${v.q}${NB}nC</b> charged dust grain sits between plates <b>${v.d}${NB}mm</b> apart with <b>${v.V}${NB}V</b> across them. What force does it feel, in µN?`,
      answer: push,
      unit: 'µN',
      hint: 'First E = V/d, then F = qE.',
      solution: (v) => [`E = ${v.V} V / ${v.d / 1000} m = ${num((v.V / v.d) * 1000)} V/m`, `F = qE = ${v.q}×10⁻⁹ C × ${num((v.V / v.d) * 1000)} V/m = <b>${num(push(v), 'µN')}</b>, the same anywhere between the plates`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, POTENTIALS),
      text: (v) => `What is the potential <b>${v.r}${NB}cm</b> from a <b>${v.q}${NB}nC</b> point charge (taking 0${NB}V far away)?`,
      answer: (v) => (K * v.q * 1e-9) / (v.r / 100),
      unit: 'V',
      hint: 'V = Kq/r: one power of r, not two as for the field.',
      solution: (v) => [`V = 8.99×10⁹ × ${v.q}×10⁻⁹ / ${v.r / 100}`, `= <b>${num((K * v.q * 1e-9) / (v.r / 100), 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'One plate is at +50 V and the other at 0 V. Which way does the field point, and which way is an electron between them pushed?',
      options: ['E points from the +50 V plate to the 0 V plate; the electron is pushed towards the +50 V plate', 'E points from the 0 V plate to the +50 V plate; the electron is pushed towards 0 V', 'Both point towards the 0 V plate', 'There is no field: the plates are not touching'],
      answer: 0,
      hint: 'E points downhill in potential. An electron is negative.',
      why: 'The field points from high potential to low, the way a positive charge would roll. An electron is negative, so it is pushed the other way, towards the positive plate, gaining 50 eV on the way across. That is how a vacuum tube or a CRT speeds up electrons.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ E: pick(rng, FIELD_TARGETS) }),
      text: (v) => `Set the voltage and the gap so the field is <b>${v.E}${NB}kV/m</b>, then press Check.`,
      sim: platesSim,
      goal: { check: (s, c, v) => Math.abs(s.E - v.E) <= 0.005 * v.E },
      hint: 'V (in volts) = E (in kV/m) × d (in mm). Pick a gap that makes V a multiple of 5.',
      solution: (v) => {
        const k = fieldSetting(v.E);
        return [`V = E × d`, `For example d = ${num(k.d)} mm and V = ${v.E} × ${num(k.d)} = <b>${num(k.V)} V</b>`];
      },
    },
  ],
};

export default {
  id: 'phys-u3',
  title: 'Electric fields',
  lessons: [coulombLesson, fieldLesson, platesLesson],
};
