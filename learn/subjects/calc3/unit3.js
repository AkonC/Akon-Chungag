// Calculus III, Unit 3: multiple integrals as totals of charge: double Riemann sums over a
// charged plate, iterated integrals (slice by slice), and polar rings on a charged disk.
import { formatValue as num, article } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Schlicker, Austin & Boelkins, Active Calculus – Multivariable';
const URL = 'https://activecalculus.org/multi/';
const ELL = 'Ellingson, Electromagnetics, Vol. 1';
const ELL_53 = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electro-Optics/Book%3A_Electromagnetics_I_(Ellingson)/05%3A_Electrostatics/5.03%3A_Charge_Distributions';

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const NB = ' '; // a no-break space, so "2 cm" never wraps at phone width

// The midpoint double sum with m columns (x) and n rows (y).
export function doubleMidpoint(f, [a, b], [c, d], m, n) {
  const dx = (b - a) / m, dy = (d - c) / n;
  let sum = 0;
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) sum += f(a + (i + 0.5) * dx, c + (j + 0.5) * dy);
  return sum * dx * dy;
}
// ∫ₐᵇ (∫꜀ᵈ f(x, y) dy) dx, each by a fine midpoint rule: the inner integral is a slice at x.
export const iterated = (f, [a, b], [c, d], n = 1000) => doubleMidpoint(f, [a, b], [c, d], n, n);
// A disk cut into n rings: each ring's charge is σ(r)·2πr·Δr at its middle radius.
export function ringSum(sigma, R, n) {
  const dr = R / n;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const r = (i + 0.5) * dr;
    sum += sigma(r) * 2 * Math.PI * r * dr;
  }
  return sum;
}
export const diskCharge = (sigma, R) => ringSum(sigma, R, 4000);

// ---- The plate in lessons 1 and 2: 3 cm × 2 cm, charge piling up towards one corner ----
export const PLATE = { x: [0, 3], y: [0, 2] };
export const plateSigma = (x, y) => x * x + y * y; // nC/cm²
export const PLATE_Q = 26; // ∫₀³∫₀² (x² + y²) dy dx = 18 + 8
const SIG_MAX = 13;
const plateSum = (m, n) => doubleMidpoint(plateSigma, PLATE.x, PLATE.y, m, n);
const plateErr = (m, n) => (100 * Math.abs(plateSum(m, n) - PLATE_Q)) / PLATE_Q;

// The grid with the fewest cells whose sum is within pct % of the plate's charge.
export function fewestCells(pct) {
  let best = null;
  for (let m = 1; m <= 10; m++) {
    for (let n = 1; n <= 10; n++) if (plateErr(m, n) <= pct && (!best || m * n < best.cells)) best = { m, n, cells: m * n };
  }
  return best;
}

const outline = { type: 'rect', from: [0, 0], to: [3, 2], tone: 'accent' };
const dot = (x, y, tone = 'amber') => ({ type: 'circle', at: [x, y], r: 1.5 + (6 * plateSigma(x, y)) / SIG_MAX, tone });
const PLATE_AXES = { x: 'x (cm)', y: 'y (cm)' };

// ---- Lesson 1: double sums ----
function cellsScene(m, n) {
  const dx = 3 / m, dy = 2 / n, shapes = [outline];
  for (let i = 1; i < m; i++) shapes.push({ type: 'line', from: [i * dx, 0], to: [i * dx, 2], tone: 'muted', width: 1 });
  for (let j = 1; j < n; j++) shapes.push({ type: 'line', from: [0, j * dy], to: [3, j * dy], tone: 'muted', width: 1 });
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) shapes.push(dot((i + 0.5) * dx, (j + 0.5) * dy));
  return { x: [0, 3], y: [0, 2], axes: PLATE_AXES, shapes };
}

const cellsSim = {
  kind: 'scene',
  controls: [
    { id: 'm', label: 'columns m', min: 1, max: 10, step: 1, value: 1, unit: '' },
    { id: 'n', label: 'rows n', min: 1, max: 10, step: 1, value: 1, unit: '' },
  ],
  compute: (c) => ({ sum: plateSum(c.m, c.n), err: plateErr(c.m, c.n) }),
  draw: (c) => cellsScene(c.m, c.n),
  readouts: [
    { label: 'sum of the cells', unit: 'nC', get: (s) => s.sum },
    { label: 'exact charge', unit: 'nC', get: () => PLATE_Q },
    { label: 'error', unit: '%', get: (s) => s.err },
  ],
};

// A 2 × 2 midpoint sum of σ = x² + y on an a × b cm plate.
const SMALL = [2, 4].flatMap((a) => [2, 4, 6].map((b) => ({ a, b })));
const smallSum = ({ a, b }) => doubleMidpoint((x, y) => x * x + y, [0, a], [0, b], 2, 2);
const UNIFORM = [20, 50].flatMap((s) => [[10, 15], [4, 25], [30, 30]].map(([w, h]) => ({ s, w, h })));
export const CELL_TARGETS = [5, 2, 1];

const doubleSums = {
  id: 'calc3-u3-l1',
  title: 'Double sums',
  sources: [
    { title: BOOK, where: '§12.2 Double Riemann Sums and Double Integrals over Rectangles (a density\'s double integral is a total amount, such as electric charge)', url: URL },
    { title: ELL, where: '§5.3 Charge Distributions (surface charge density)', url: ELL_53 },
  ],
  steps: [
    {
      type: 'explain',
      text: `Charge on a flat plate is often spread unevenly: a <b>surface charge density</b> σ(x, y), in nC per cm², says how much sits near each point. To total it, cut the plate into small cells, take σ at each cell's middle times the cell's area, and add: <b>Q ≈ Σ σ(x<sub>i</sub>, y<sub>j</sub>)·ΔA</b>. That is a double Riemann sum. As the cells shrink, it approaches the <b>double integral</b> ∬σ${NB}dA, the plate's exact charge. Here σ = x² + y², so the charge piles up towards the far corner (bigger dots).`,
      figure: { kind: 'scene', draw: () => cellsScene(3, 2) },
    },
    {
      type: 'sim',
      text: `The plate is 3${NB}cm × 2${NB}cm with σ = x² + y²${NB}nC/cm². Choose how many columns and rows to cut it into, and get the sum <b>within 1${NB}%</b> of the exact charge.`,
      sim: cellsSim,
      goal: {
        check: (s) => s.err <= 1 + 1e-9,
        done: `The exact charge is ∬(x² + y²)${NB}dA = 26${NB}nC. One cell guesses 19.5${NB}nC; 10 × 10 cells are off by only 0.25${NB}%. More cells, smaller error: the double integral is what the sums settle on.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SMALL),
      text: (v) => `A ${v.a}${NB}cm × ${v.b}${NB}cm plate (0 ≤ x ≤ ${v.a}, 0 ≤ y ≤ ${v.b}) carries σ = x² + y${NB}nC/cm². Estimate its charge with a 2 × 2 midpoint sum.`,
      answer: smallSum,
      unit: 'nC',
      hint: 'Each cell is (a/2) × (b/2). Its middle is at x = a/4 or 3a/4 and y = b/4 or 3b/4.',
      solution: (v) => {
        const xs = [v.a / 4, (3 * v.a) / 4], ys = [v.b / 4, (3 * v.b) / 4], dA = (v.a * v.b) / 4;
        const terms = xs.flatMap((x) => ys.map((y) => x * x + y));
        return [
          `ΔA = ${num(v.a / 2)} × ${num(v.b / 2)} = ${num(dA)} cm²; middles at x = ${xs.map((x) => num(x)).join(', ')} and y = ${ys.map((y) => num(y)).join(', ')}`,
          `σ at the four middles: ${terms.map((t) => num(t)).join(', ')} (sum ${num(terms.reduce((p, q) => p + q, 0))})`,
          `Q ≈ ${num(terms.reduce((p, q) => p + q, 0))} × ${num(dA)} = <b>${num(smallSum(v), 'nC')}</b>`,
        ];
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, UNIFORM),
      text: (v) => `A ${v.w}${NB}cm × ${v.h}${NB}cm plate carries a uniform σ = <b>${v.s}${NB}µC/m²</b>. How much charge is on it, in nC?`,
      answer: (v) => v.s * 1e-6 * (v.w / 100) * (v.h / 100) * 1e9,
      unit: 'nC',
      hint: 'With σ constant, ∬σ dA = σ × area. Put the area in m² first (1 cm = 0.01 m).',
      solution: (v) => [`area = ${v.w / 100} m × ${v.h / 100} m = ${num((v.w * v.h) / 1e4)} m²`, `Q = ${v.s} µC/m² × ${num((v.w * v.h) / 1e4)} m² = ${num((v.s * v.w * v.h) / 1e4)} µC = <b>${num((v.s * v.w * v.h) / 10, 'nC')}</b>`],
    },
    {
      type: 'choice',
      text: 'σ(x, y) is the charge density on a plate R. What does ∬<sub>R</sub> σ dA measure?',
      options: ['The total charge on the plate', 'The average charge density', 'The plate\'s area', 'The largest density on the plate'],
      answer: 0,
      hint: 'Each piece σ·ΔA is a density times an area.',
      why: 'Density (nC/cm²) times area (cm²) is charge (nC), and the integral adds every piece. Divide by the area and you would have the average density instead. A density can be negative, so a plate\'s total can be too.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ p: pick(rng, CELL_TARGETS) }),
      text: (v) => `Get the sum within <b>${v.p}${NB}%</b> of the exact charge using <b>as few cells as possible</b> (at most ${fewestCells(v.p).cells}), then press Check.`,
      sim: cellsSim,
      goal: { check: (s, c, v) => s.err <= v.p + 1e-9 && c.m * c.n <= fewestCells(v.p).cells },
      hint: 'σ bends more across the 3 cm width than the 2 cm height, so columns help more than rows.',
      solution: (v) => {
        const b = fewestCells(v.p);
        return [`<b>${b.m} columns × ${b.n} rows</b> = ${b.cells} cells`, `The sum is ${num(plateSum(b.m, b.n), 'nC')}, ${num(plateErr(b.m, b.n))} % off`];
      },
    },
  ],
};

// ---- Lesson 2: iterated integrals ----
// A slice at x holds A(x) = ∫₀² (x² + y²) dy = 2x² + 8/3 nC per cm of width, and the plate to
// the left of x holds Q(x) = ∫₀ˣ A = 2x³/3 + 8x/3.
const slice = (x) => 2 * x * x + 8 / 3;
const leftOf = (x) => (2 * x ** 3) / 3 + (8 * x) / 3;
export const closestSlice = (q) => {
  let best = 0;
  for (let k = 0; k <= 30; k++) if (Math.abs(leftOf(k / 10) - q) < Math.abs(leftOf(best) - q)) best = k / 10;
  return best;
};

function sliceScene(x) {
  const shapes = [outline];
  if (x > 0) shapes.push({ type: 'rect', from: [0, 0], to: [x, 2], tone: 'right' });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) shapes.push(dot(0.25 + i * 0.5, 0.25 + j * 0.5, 'muted'));
  shapes.push({ type: 'line', from: [x, 0], to: [x, 2], tone: 'amber', width: 3 });
  return { x: [0, 3], y: [0, 2], axes: PLATE_AXES, shapes };
}

const sliceSim = {
  kind: 'scene',
  controls: [{ id: 'x', label: 'slice at x', min: 0, max: 3, step: 0.1, value: 0, unit: 'cm' }],
  compute: (c) => ({ A: slice(c.x), Q: leftOf(c.x) }),
  draw: (c) => sliceScene(c.x),
  readouts: [{ label: 'slice A(x) = ∫σ dy', unit: 'nC/cm', get: (s) => s.A }, { label: 'charge left of x', unit: 'nC', get: (s) => s.Q }],
};

const PRODUCTS = [2, 3].flatMap((k) => [2, 5].flatMap((a) => [3, 4].map((b) => ({ k, a, b }))));
const SUMS = [1, 4].flatMap((c) => [3, 6].flatMap((a) => [2, 5].map((b) => ({ c, a, b }))));
const FRACTIONS = [[0.25, 'a quarter'], [0.75, 'three quarters'], [0.1, 'a tenth']].map(([f, name]) => ({ f, name }));

const iteratedLesson = {
  id: 'calc3-u3-l2',
  title: 'Iterated integrals',
  sources: [
    { title: BOOK, where: '§12.3 Iterated Integrals (integrate one variable at a time; Fubini\'s Theorem)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `A double integral over a rectangle can be done one variable at a time. Hold x fixed and integrate σ over y: that is the charge in a thin slice at x, <b>A(x) = ∫σ(x, y)${NB}dy</b>, per cm of width. Then add the slices: <b>Q = ∫A(x)${NB}dx</b>. This is an <b>iterated integral</b>, ∫∫σ${NB}dy${NB}dx, and each step is an ordinary single-variable integral. On our plate, A(x) = ∫₀²(x² + y²)${NB}dy = 2x² + 8/3.`,
      figure: { kind: 'scene', draw: () => sliceScene(1.2) },
    },
    {
      type: 'sim',
      text: `Sweep the slice across the plate: the green part is the charge added up so far. The whole plate holds 26${NB}nC. Stop at the slice closest to where <b>half</b> of it, 13${NB}nC, lies to the left.`,
      sim: sliceSim,
      goal: {
        check: (s, c) => near(c.x, closestSlice(13)),
        done: `Q(x) = ∫₀ˣ(2t² + 8/3)${NB}dt = 2x³/3 + 8x/3 reaches 13${NB}nC near x = 2.2${NB}cm, well past the middle (1.5${NB}cm): the slices on the right hold more, since σ grows with x.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PRODUCTS),
      text: (v) => `A plate 0 ≤ x ≤ ${v.a}${NB}cm, 0 ≤ y ≤ ${v.b}${NB}cm carries σ = ${v.k}xy${NB}nC/cm². Find its charge with an iterated integral.`,
      answer: (v) => (v.k * v.a * v.a * v.b * v.b) / 4,
      unit: 'nC',
      hint: 'Inner: ∫₀ᵇ kxy dy = kx·b²/2. Outer: integrate that from 0 to a.',
      solution: (v) => [`inner: ∫₀<sup>${v.b}</sup> ${v.k}xy dy = ${v.k}x × ${v.b}²/2 = ${num((v.k * v.b * v.b) / 2)}x`, `outer: ∫₀<sup>${v.a}</sup> ${num((v.k * v.b * v.b) / 2)}x dx = ${num((v.k * v.b * v.b) / 2)} × ${v.a}²/2 = <b>${num((v.k * v.a * v.a * v.b * v.b) / 4, 'nC')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SUMS),
      text: (v) => `A plate 0 ≤ x ≤ ${v.a}${NB}cm, 0 ≤ y ≤ ${v.b}${NB}cm carries σ = ${v.c} + x²${NB}nC/cm². How much charge is on it?`,
      answer: (v) => v.b * (v.c * v.a + v.a ** 3 / 3),
      unit: 'nC',
      hint: 'σ doesn\'t depend on y, so the inner integral over y just multiplies by the height.',
      solution: (v) => [`inner: ∫₀<sup>${v.b}</sup> (${v.c} + x²) dy = ${v.b}(${v.c} + x²)`, `outer: ${v.b} × ∫₀<sup>${v.a}</sup> (${v.c} + x²) dx = ${v.b} × (${v.c * v.a} + ${v.a ** 3 / 3}) = <b>${num(v.b * (v.c * v.a + v.a ** 3 / 3), 'nC')}</b>`],
    },
    {
      type: 'choice',
      text: 'On a rectangle, you integrate dy first and then dx; a classmate does dx first and then dy. What do you find?',
      options: ['The same answer', 'Different answers unless σ is constant', 'Answers with opposite signs', 'Only the dy-first order is allowed'],
      answer: 0,
      hint: 'Both orders add up the same little pieces σ·ΔA, just grouped differently.',
      why: 'Fubini\'s Theorem: over a rectangle, either order gives the double integral. Slicing in columns or in rows only changes how you group the pieces. Pick whichever order makes the inner integral easier.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, FRACTIONS),
      text: (v) => `Stop at the slice closest to where <b>${v.name}</b> of the plate's 26${NB}nC (${num(v.f * PLATE_Q)}${NB}nC) lies to the left, then press Check.`,
      sim: sliceSim,
      goal: { check: (s, c, v) => near(c.x, closestSlice(v.f * PLATE_Q)) },
      hint: 'Watch the "charge left of x" readout; Q(x) = 2x³/3 + 8x/3.',
      solution: (v) => {
        const x = closestSlice(v.f * PLATE_Q);
        return [`Q(${num(x)}) = ${num(leftOf(x))} nC, the closest the 0.1 cm steps get to ${num(v.f * PLATE_Q)} nC`, `So x = <b>${num(x)} cm</b>`];
      },
    },
  ],
};

// ---- Lesson 3: polar coordinates, charge on a disk ----
// A 5 cm disk whose density grows towards the rim, σ = 0.4·r nC/cm² (r in cm).
export const DISK = { R: 5, sigma: (r) => 0.4 * r };
const DISK_Q = (2 * Math.PI * 0.4 * 5 ** 3) / 3;
const diskErr = (n) => (100 * Math.abs(ringSum(DISK.sigma, DISK.R, n) - DISK_Q)) / DISK_Q;
export const fewestRings = (pct) => {
  let n = 1;
  while (diskErr(n) > pct) n++;
  return n;
};

const circle = (r, k = 72) => Array.from({ length: k + 1 }, (_, i) => [r * Math.cos((2 * Math.PI * i) / k), r * Math.sin((2 * Math.PI * i) / k)]);
function ringsScene(n) {
  const dr = DISK.R / n, outer = circle(DISK.R), inner = circle(DISK.R - dr).reverse();
  return {
    x: [-5.6, 5.6], y: [-5.6, 5.6], aspect: 1, axes: null, grid: false,
    shapes: [
      { type: 'area', points: [...outer, ...inner], tone: 'amber' },
      ...Array.from({ length: n }, (_, i) => ({ type: 'polyline', points: circle((i + 1) * dr), tone: i === n - 1 ? 'accent' : 'muted', width: i === n - 1 ? 2.5 : 1 })),
      { type: 'line', from: [0, 0], to: [DISK.R, 0], tone: 'ink', width: 1 },
      { type: 'text', at: [2.5, 0], text: 'R = 5 cm', anchor: 'middle', dy: -6 },
    ],
  };
}

const ringsSim = {
  kind: 'scene',
  controls: [{ id: 'n', label: 'rings n', min: 1, max: 20, step: 1, value: 1, unit: '' }],
  compute: (c) => ({ sum: ringSum(DISK.sigma, DISK.R, c.n), err: diskErr(c.n) }),
  draw: (c) => ringsScene(c.n),
  readouts: [
    { label: 'sum over the rings', unit: 'nC', get: (s) => s.sum },
    { label: 'exact charge', unit: 'nC', get: () => DISK_Q },
    { label: 'error', unit: '%', get: (s) => s.err },
  ],
};

const UNIFORM_DISKS = [3, 8].flatMap((s) => [2, 4.5, 6].map((R) => ({ s, R })));
const RAMP_DISKS = [0.5, 1.5].flatMap((k) => [2, 3, 4].map((R) => ({ k, R })));
export const RING_TARGETS = [5, 2, 0.5];

const polar = {
  id: 'calc3-u3-l3',
  title: 'Polar: charge on a disk',
  sources: [
    { title: BOOK, where: '§12.6 Double Integrals in Polar Coordinates (dA = r dr dθ)', url: URL },
    { title: BOOK, where: '§12.5 Applications of Double Integrals (charge from a charge density)', url: URL },
    { title: ELL, where: '§5.3 Charge Distributions (Q is the integral of ρ_s over the surface)', url: ELL_53 },
  ],
  steps: [
    {
      type: 'explain',
      text: `A disk is awkward in x and y but easy in polar coordinates. Cut it into thin rings and wedges: a cell at radius r is Δr thick and rΔθ long, so its area is about r${NB}Δr${NB}Δθ. That is why <b>dA = r${NB}dr${NB}dθ</b>, with an extra r. When the density depends only on r, the θ integral just gives 2π, and the disk's charge is <b>Q = ∫₀ᴿ σ(r)·2πr${NB}dr</b>: each ring adds its density times its area, 2πr${NB}Δr.`,
      figure: { kind: 'scene', draw: () => ringsScene(4) },
    },
    {
      type: 'sim',
      text: `This 5${NB}cm disk's charge density grows towards the rim, σ = 0.4r${NB}nC/cm², as charge on a conductor tends to. The orange band is one ring. Cut the disk into enough rings that their sum is <b>within 1${NB}%</b> of the exact charge.`,
      sim: ringsSim,
      goal: {
        check: (s) => s.err <= 1 + 1e-9,
        done: `Exact: ∫₀⁵ 0.4r · 2πr${NB}dr = 0.8π × 5³/3 ≈ 104.7${NB}nC. The ring sum's error falls as 1/(4n²): 5 rings get within 1${NB}%, 20 within 0.07${NB}%.`,
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, UNIFORM_DISKS),
      text: (v) => `A disk of radius <b>${v.R}${NB}cm</b> carries a uniform σ = <b>${v.s}${NB}nC/cm²</b>. How much charge is on it?`,
      answer: (v) => v.s * Math.PI * v.R * v.R,
      unit: 'nC',
      hint: 'Q = ∫₀^R σ·2πr dr with σ constant.',
      solution: (v) => [`Q = ∫₀<sup>${v.R}</sup> ${v.s} · 2πr dr = ${v.s} × π × ${v.R}²`, `= <b>${num(v.s * Math.PI * v.R * v.R, 'nC')}</b> (σ times the area πR², as it should be)`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RAMP_DISKS),
      text: (v) => `${article(v.R) === 'an' ? 'An' : 'A'} <b>${v.R}${NB}cm</b> disk carries σ = <b>${v.k}r</b>${NB}nC/cm² (r in cm). How much charge is on it?`,
      answer: (v) => (2 * Math.PI * v.k * v.R ** 3) / 3,
      unit: 'nC',
      hint: 'Q = ∫₀^R σ(r)·2πr dr = 2πk∫₀^R r² dr.',
      solution: (v) => [`Q = ∫₀<sup>${v.R}</sup> ${v.k}r · 2πr dr = 2π × ${v.k} × ${v.R}³/3`, `= <b>${num((2 * Math.PI * v.k * v.R ** 3) / 3, 'nC')}</b>`],
    },
    {
      type: 'choice',
      text: 'Why does a polar double integral have dA = r dr dθ, not just dr dθ?',
      options: ['A cell further out is longer: its arc is r·Δθ, so its area grows with r', 'To make the units come out in radians', 'Because θ is measured in degrees', 'It is a correction for the disk\'s centre'],
      answer: 0,
      hint: 'Picture two cells with the same Δr and Δθ, one near the centre and one near the rim.',
      why: 'The same Δθ sweeps a longer arc further out: r·Δθ. So a polar cell is about Δr by rΔθ. Leave the r out and every ring counts as if it were the same size, and the disk\'s area comes out wrong.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ p: pick(rng, RING_TARGETS) }),
      text: (v) => `Use the <b>fewest rings</b> that bring the sum within <b>${v.p}${NB}%</b> of the exact charge, then press Check.`,
      sim: ringsSim,
      goal: { check: (s, c, v) => c.n === fewestRings(v.p) },
      hint: 'Add one ring at a time and watch the error readout.',
      solution: (v) => {
        const n = fewestRings(v.p);
        return [`${n - 1} rings: ${num(diskErr(n - 1))} % off; ${n} rings: ${num(diskErr(n))} %`, `So <b>${n} rings</b>`];
      },
    },
  ],
};

export default {
  id: 'calc3-u3',
  title: 'Multiple integrals',
  lessons: [doubleSums, iteratedLesson, polar],
};
