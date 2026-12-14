// Calculus III, Unit 5: Line & surface integrals. The line integral ∫F·dr along a curved path
// (the swirl field (−y, x) on circle arcs), circulation and Ampère's law ∮H·dl = I_encl (a loop
// round two long wires), and flux through a surface with Gauss's law ∮D·ds = Q_encl (a tilted
// plate in a uniform D).
import { formatValue as num, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against (cited, never copied). Lesson text is our own wording.
const GUI = 'Guichard, Calculus (Mathematics LibreTexts)';
const gui = (page) => `https://math.libretexts.org/Bookshelves/Calculus/Calculus_(Guichard)/16%3A_Vector_Calculus/${page}`;
const ELL = 'Ellingson, Electromagnetics, Vol. 1';
const ell = (page) => `https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electro-Optics/Book%3A_Electromagnetics_I_(Ellingson)/${page}`;

const NB = ' '; // a no-break space, so "3 A" never wraps at phone width
const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;
const tidy = (x) => Math.round(x * 1e9) / 1e9 || 0; // drops rounding dust such as 6e-17
const rad = (deg) => (deg * Math.PI) / 180;
const co = (k) => (k === 1 ? '' : num(k)); // a coefficient in front of a letter: "t", not "1t"

// ---- The models ----
// Work done by the swirl field (−y, x) along a circle arc of radius r, counterclockwise through deg
// degrees: on the circle the field runs along the path with length r, so F·r′ = r² at every moment.
export const arcWork = (r, deg) => r * r * rad(deg);
// ∫F·dr along r(t) for t from t0 to t1: a midpoint sum of F(r(t))·r′(t) Δt.
export function lineWork(F, r, dr, t0, t1, N) {
  const h = (t1 - t0) / N;
  let W = 0;
  for (let k = 0; k < N; k++) {
    const t = t0 + (k + 0.5) * h, [P, Q] = F(r(t)), [dx, dy] = dr(t);
    W += (P * dx + Q * dy) * h;
  }
  return W;
}
// Two long straight wires through the page: A carries 3 A out of it, B carries 1 A into it.
export const WIRES = [{ x: -1, y: 0, I: 3 }, { x: 1, y: 0, I: -1 }];
// H (A/m) of the two wires: each circles its wire with size I/(2πρ), counterclockwise for current out of the page.
export function hField(x, y) {
  let hx = 0, hy = 0;
  for (const w of WIRES) {
    const dx = x - w.x, dy = y - w.y, k = w.I / (2 * Math.PI * (dx * dx + dy * dy));
    hx -= k * dy;
    hy += k * dx;
  }
  return [hx, hy];
}
// ∮H·dl once counterclockwise round the circle of radius r about (cx, cy), as a midpoint sum.
export function circulation(cx, cy, r, N = 720) {
  let C = 0;
  for (let k = 0; k < N; k++) {
    const t = ((k + 0.5) * 2 * Math.PI) / N, [hx, hy] = hField(cx + r * Math.cos(t), cy + r * Math.sin(t));
    C += (hx * -Math.sin(t) + hy * Math.cos(t)) * r * ((2 * Math.PI) / N);
  }
  return C;
}
// Flux (µC) of a uniform D = 2 µC/m² through a flat 0.5 m² plate whose normal is deg degrees from D.
export const D_PLATE = 2, A_PLATE = 0.5;
export const plateFlux = (deg) => D_PLATE * A_PLATE * Math.cos(rad(deg));
// D on a sphere of radius r round a point charge q (Gauss's law: D × 4πr² = q).
export const dAt = (q, r) => q / (4 * Math.PI * r * r);

// ---- Lesson 1: line integrals along a path ----
const GRID = [-3, -2, -1, 0, 1, 2, 3];
const BOX = { x: [-3.7, 3.7], y: [-3.7, 4.5], aspect: 0.92, axes: { x: 'x', y: '' } };
const title = (text) => ({ type: 'text', at: [0, 4.05], text, anchor: 'middle', tone: 'accent' });
const swirl = ([x, y]) => [-y, x];
const SWIRL_ARROWS = GRID.flatMap((x) => GRID.map((y) => [x, y]))
  .filter(([x, y]) => x || y)
  .map(([x, y]) => ({ type: 'arrow', from: [x, y], to: [x - 0.2 * y, y + 0.2 * x], tone: 'muted', width: 1.5 }));

function arcScene(r, deg) {
  const th = rad(deg), pts = [];
  for (let k = 0; k <= 72; k++) pts.push([r * Math.cos((th * k) / 72), r * Math.sin((th * k) / 72)]);
  const end = [r * Math.cos(th), r * Math.sin(th)], tan = [-Math.sin(th), Math.cos(th)];
  return {
    ...BOX,
    shapes: [
      title('swirl (−y, x)'),
      ...SWIRL_ARROWS,
      { type: 'polyline', points: pts, tone: 'accent', width: 3.5 },
      { type: 'arrow', from: end, to: [end[0] + 0.5 * tan[0], end[1] + 0.5 * tan[1]], tone: 'accent', width: 3.5 },
      { type: 'circle', at: [r, 0], r: 6, tone: 'amber' },
    ],
  };
}

const arcSim = {
  kind: 'scene',
  controls: [
    { id: 'r', label: 'radius r', min: 0.5, max: 3, step: 0.5, value: 1, unit: '' },
    { id: 'deg', label: 'angle θ', min: 0, max: 360, step: 15, value: 90, unit: '°' },
  ],
  compute: (c) => ({ W: arcWork(c.r, c.deg), th: rad(c.deg) }),
  draw: (c) => arcScene(c.r, c.deg),
  readouts: [
    { label: 'θ in radians', unit: '', get: (s) => s.th },
    { label: 'work ∫F·dr', unit: '', get: (s) => s.W },
  ],
};
export const ARC_TASKS = [
  { k: 1, r: 1, deg: 180 },
  { k: 3, r: 2, deg: 135 },
  { k: 4, r: 2, deg: 180 },
  { k: 8, r: 2, deg: 360 },
];
const piText = (k) => `${k === 1 ? '' : k}π`;

const SEGMENTS = [
  { F: [3, -2], P: [1, 1], Q: [4, 3] },
  { F: [-1, 4], P: [2, -1], Q: [0, 2] },
  { F: [2, 0.5], P: [-1, 3], Q: [3, 1] },
  { F: [0.5, -3], P: [0, 2], Q: [2, -1] },
  { F: [-2, -1], P: [3, 0], Q: [1, 2] },
  { F: [4, 1.5], P: [1, 4], Q: [-1, 0] },
];
const pt = ([x, y]) => `(${minus(num(x))}, ${minus(num(y))})`;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const sub = (Q, P) => [Q[0] - P[0], Q[1] - P[1]];
const PARABOLAS = [{ k: 3, T: 2 }, { k: 2, T: 1.5 }, { k: 0.5, T: 3 }, { k: 1.5, T: 2 }];

const lineIntegrals = {
  id: 'calc3-u5-l1',
  title: 'Line integrals along a path',
  sources: [
    { title: GUI, where: '§16.2 Line Integrals (work ≈ F·r′Δt over a short time, added up as ∫F·r′ dt = ∫F·dr)', url: gui('16.02%3A_Line_Integrals') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'In unit 4 the work along a path was ∫F·dl, added up over short straight steps. A curved path is easier to handle with a <b>parameter</b>: r(t) = (x(t), y(t)) gives the point at time t, from t = a to t = b. Over a short time Δt the point moves by about <b>r′(t) Δt</b>, so the field does about <b>F(r(t))·r′(t) Δt</b> of work. Add these up and let Δt shrink: <b>∫F·dr = ∫ F(r(t))·r′(t) dt</b>, an ordinary integral in t.',
    },
    {
      type: 'sim',
      text: 'The path (blue) starts at the orange dot and runs counterclockwise round a circle of radius r through the angle θ, in the swirl field (−y, x). Find an arc on which the field does <b>2π ≈ 6.28</b> of work.',
      sim: arcSim,
      goal: {
        check: (s) => near(s.W, 2 * Math.PI),
        done: 'On the circle, r(t) = (r cos t, r sin t) and r′(t) = (−r sin t, r cos t), which is the field itself: F·r′ = r² at every moment. So the work is <b>r²θ</b>, with θ in radians: radius 1 all the way round, or radius 2 for a quarter turn (4 × π/2). Unit 4\'s full circle, 2πR², is the case θ = 2π.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SEGMENTS),
      text: (v) => `A uniform field F${NB}=${NB}${pt(v.F)}, the same arrow everywhere. The straight path r(t) = P + t(Q − P), with t from 0 to 1, runs from P${NB}=${NB}${pt(v.P)} to Q${NB}=${NB}${pt(v.Q)}. What is ∫F·dr?`,
      answer: (v) => dot(v.F, sub(v.Q, v.P)),
      unit: '',
      hint: 'Here r′(t) = Q − P, a constant, and F is constant too: F·r′ is the same at every t.',
      solution: (v) => {
        const d = sub(v.Q, v.P), W = dot(v.F, d);
        return [
          `r′(t) = Q − P = ${pt(d)}, so F·r′ = ${minus(num(v.F[0]))} × ${paren(num(d[0]))} + ${paren(num(v.F[1]))} × ${paren(num(d[1]))} = ${minus(num(W))} for every t`,
          `∫ from 0 to 1 of ${paren(num(W))} dt = <b>${num(W)}</b>`,
        ];
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PARABOLAS),
      text: (v) => `The swirl field F = (−y, x). A path runs along the parabola r(t) = (t, ${co(v.k)}t²) from t = 0 to t = ${num(v.T)}. What is ∫F·dr?`,
      answer: (v) => (v.k * v.T ** 3) / 3,
      unit: '',
      hint: 'Put r(t) into F, find r′(t), take the dot product, then integrate in t.',
      solution: (v) => [
        `F(r(t)) = (−${co(v.k)}t², t) and r′(t) = (1, ${co(2 * v.k)}t)`,
        `F·r′ = −${co(v.k)}t² + ${co(2 * v.k)}t² = ${co(v.k)}t²`,
        `∫ from 0 to ${num(v.T)} of ${co(v.k)}t² dt = ${num(v.k)} × ${num(v.T)}³ / 3 = <b>${num((v.k * v.T ** 3) / 3)}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'The field F = (x, y) points straight out from the origin. How much work does it do along a quarter of a circle centred at the origin?',
      options: ['0: on the circle F is at right angles to r′ at every moment', 'r²π/2, as for the swirl field', 'It depends on which quarter', 'It can\'t be found without a formula for the work'],
      answer: 0,
      hint: 'On the circle, which way does F point, and which way does the path go?',
      why: 'With r(t) = (r cos t, r sin t), F(r(t)) = (r cos t, r sin t) and r′(t) = (−r sin t, r cos t), so F·r′ = 0 for every t. A field at right angles to the path does no work along it, however long the path.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, ARC_TASKS),
      text: (v) => `Choose a radius and an angle so the swirl field does <b>${piText(v.k)} ≈ ${num(v.k * Math.PI)}</b> of work along the arc, then press Check.`,
      sim: arcSim,
      goal: { check: (s, c, v) => near(s.W, v.k * Math.PI) },
      hint: 'The work is r²θ with θ in radians. Try r = 2, so r² = 4.',
      solution: (v) => [`r²θ = ${piText(v.k)}`, `for example <b>r = ${v.r}, θ = ${v.deg}°</b> (${v.r}² × ${piText(v.k / (v.r * v.r))})`],
    },
  ],
};

// ---- Lesson 2: circulation and Ampère's law ----
const LOOP_BOX = { x: [-6, 6], y: [-3.2, 3.2], aspect: 1.8, axes: { x: 'x', y: '' } };
// H's direction on a grid (fixed length: near a wire H is far stronger than a step away). The grid
// skips the wires themselves and (2, 0), where the two fields cancel and H has no direction.
const H_ARROWS = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].flatMap((x) => [-2, -1, 0, 1, 2].map((y) => [x, y, ...hField(x, y)]))
  .filter(([x, y, hx, hy]) => WIRES.every((w) => Math.hypot(x - w.x, y - w.y) > 0.3) && Math.hypot(hx, hy) > 1e-9)
  .map(([x, y, hx, hy]) => {
    const m = Math.hypot(hx, hy);
    return { type: 'arrow', from: [x, y], to: [x + (0.55 * hx) / m, y + (0.55 * hy) / m], tone: 'muted', width: 1.4 };
  });

function loopScene(cx, r) {
  const pts = [];
  for (let k = 0; k <= 96; k++) pts.push([cx + r * Math.cos((2 * Math.PI * k) / 96), r * Math.sin((2 * Math.PI * k) / 96)]);
  // Arrowheads at the top and bottom show the loop runs counterclockwise.
  const a = Math.min(0.4, r);
  return {
    ...LOOP_BOX,
    shapes: [
      ...H_ARROWS,
      { type: 'polyline', points: pts, tone: 'accent', width: 3 },
      { type: 'arrow', from: [cx + a / 2, r], to: [cx - a / 2, r], tone: 'accent', width: 3 },
      { type: 'arrow', from: [cx - a / 2, -r], to: [cx + a / 2, -r], tone: 'accent', width: 3 },
      { type: 'circle', at: [-1, 0], r: 6, tone: 'amber' },
      { type: 'circle', at: [1, 0], r: 6, tone: 'wrong' },
      { type: 'text', at: [-1, 0], dy: 20, text: 'A', anchor: 'middle', tone: 'amber' },
      { type: 'text', at: [1, 0], dy: 20, text: 'B', anchor: 'middle', tone: 'wrong' },
      { type: 'text', at: [-5.8, 2.65], text: `A: 3${NB}A out`, tone: 'amber' },
      { type: 'text', at: [5.8, 2.65], text: `B: 1${NB}A in`, anchor: 'end', tone: 'wrong' },
    ],
  };
}

const loopSim = {
  kind: 'scene',
  controls: [
    { id: 'cx', label: 'loop centre x', min: -3, max: 3, step: 0.5, value: -3, unit: '' },
    { id: 'r', label: 'loop radius', min: 0.25, max: 2.75, step: 0.5, value: 0.25, unit: '' },
  ],
  compute: (c) => ({ circ: tidy(circulation(c.cx, 0, c.r)) }),
  draw: (c) => loopScene(c.cx, c.r),
  readouts: [{ label: '∮H·dl', unit: 'A', get: (s) => s.circ }],
};
export const LOOP_TASKS = [
  { T: 3, cx: -1, r: 0.25, why: 'only wire A inside' },
  { T: 2, cx: 0, r: 1.25, why: 'both wires inside: 3 + (−1)' },
];

const H_WIRES = [{ I: 4, rho: 0.05 }, { I: 12, rho: 0.2 }, { I: 0.6, rho: 0.01 }, { I: 25, rho: 0.5 }];
// Currents in amps; + is out of the page. The loop runs counterclockwise as seen from the front.
const BUNDLES = [
  { inside: [5, -2], outside: [4] },
  { inside: [2, 3, -7], outside: [-1] },
  { inside: [-4, -1.5], outside: [6] },
  { inside: [8, -3, -1], outside: [2, -5] },
];
const wireText = (I) => `${num(Math.abs(I))}${NB}A ${I > 0 ? 'out of' : 'into'} the page`;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const listed = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const signed = (xs) => xs.map((I, i) => (i === 0 ? minus(num(I)) : `${I < 0 ? '−' : '+'} ${num(Math.abs(I))}`)).join(' ');

const ampere = {
  id: 'calc3-u5-l2',
  title: 'Circulation & Ampère\'s law',
  sources: [
    { title: ELL, where: '§7.4 Ampère\'s Circuital Law (Magnetostatics), integral form (∮H·dl = I_encl, signed by the right-hand rule)', url: ell('07%3A_Magnetostatics/7.04%3A_Amperes_Circuital_Law_(Magnetostatics)_-_Integral_Form') },
    { title: ELL, where: '§7.5 Magnetic Field of an Infinitely-Long Straight Current-Bearing Wire (a circle round the wire gives H = I/(2πρ))', url: ell('07%3A_Magnetostatics/7.05%3A_Magnetic_Field_of_an_Infinitely-Long_Straight_Current-Bearing_Wire') },
  ],
  steps: [
    {
      type: 'explain',
      text: `A line integral once round a closed loop is the <b>circulation</b>, ∮F·dl. In unit 4 an electrostatic field had ∮E·dl = 0 round every loop. The magnetic field H (in A/m) is different: <b>Ampère's law</b> says ∮H·dl = <b>I<sub>encl</sub></b>, the net current through the loop, in amps. The sign comes from the <b>right-hand rule</b>: curl your fingers the way you go round, and current along your thumb counts +. Here the loop runs counterclockwise, so current out of the page is +. Two long wires run through the page: A at (−1, 0) carries 3${NB}A out of it, B at (1, 0) carries 1${NB}A into it.`,
    },
    {
      type: 'sim',
      text: 'Grey arrows show which way H points; the blue loop runs counterclockwise. Move and size the loop until <b>∮H·dl = −1 A</b>.',
      sim: loopSim,
      goal: {
        check: (s) => near(s.circ, -1, 1e-6),
        done: 'Only wire B is inside, and its 1 A runs into the page, against the thumb: −1 A. Wire A\'s field still reaches the loop, so H isn\'t zero on it, but once round, A\'s part adds up to 0 because A is outside. Only the current through the loop counts.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, H_WIRES),
      text: (v) => `A long straight wire carries ${num(v.I)}${NB}A. Take a circle of radius ρ${NB}=${NB}${num(v.rho)}${NB}m round it: H is the same size all the way round and points along the circle, so ∮H·dl = H × 2πρ. How strong is H at that distance?`,
      answer: (v) => v.I / (2 * Math.PI * v.rho),
      unit: 'A/m',
      hint: 'Ampère\'s law: H × 2πρ = I.',
      solution: (v) => [`H × 2πρ = I, so H = I/(2πρ)`, `H = ${num(v.I)} A / (2π × ${num(v.rho)} m) = <b>${num(v.I / (2 * Math.PI * v.rho), 'A/m')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, BUNDLES),
      text: (v) => `A loop runs counterclockwise. The wires through it carry ${listed(v.inside.map(wireText))}. Outside it, ${v.outside.length > 1 ? 'wires carry' : 'a wire carries'} ${listed(v.outside.map(wireText))}. What is ∮H·dl round the loop?`,
      answer: (v) => sum(v.inside),
      unit: 'A',
      hint: 'Add the currents inside, + for out of the page and − for into it. Leave out the wires outside.',
      solution: (v) => [`I<sub>encl</sub> = (${signed(v.inside)})${NB}A (the wires outside don't count)`, `∮H·dl = <b>${minus(num(sum(v.inside), 'A'))}</b>`],
    },
    {
      type: 'choice',
      text: 'A loop has no current through it, but a wire just outside it makes H strong on the near side. What is ∮H·dl?',
      options: ['0: H·dl is + on part of the loop and − on the rest, and they cancel', 'Positive, since H is strong on the near side', 'It depends on how close the wire is', 'The wire\'s current'],
      answer: 0,
      hint: 'Ampère\'s law counts only current through the loop.',
      why: 'I<sub>encl</sub> = 0, so ∮H·dl = 0. Along part of the loop H runs with the path and along the rest against it; the strong near side is short in angle and the weak far side long, and the two cancel exactly.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, LOOP_TASKS),
      text: (v) => `Move and size the loop so <b>∮H·dl = ${v.T}${NB}A</b>, then press Check.`,
      sim: loopSim,
      goal: { check: (s, c, v) => near(s.circ, v.T, 1e-6) },
      hint: 'Only the wires inside count: A is +3 A, B is −1 A.',
      solution: (v) => [`${v.T} A means ${v.why}`, `for example <b>centre x = ${minus(num(v.cx))}, radius ${num(v.r)}</b>`],
    },
  ],
};

// ---- Lesson 3: flux and Gauss's law ----
const PLATE_BOX = { x: [-3, 3], y: [-2.1, 2.3], aspect: 1.45, axes: null };

function plateScene(deg) {
  const th = rad(deg), N = [Math.cos(th), Math.sin(th)], along = [-N[1], N[0]], arc = [];
  for (let k = 0; k <= 24; k++) arc.push([0.5 * Math.cos((th * k) / 24), 0.5 * Math.sin((th * k) / 24)]);
  return {
    ...PLATE_BOX,
    shapes: [
      ...[-1.6, -0.8, 0, 0.8, 1.6].map((y) => ({ type: 'arrow', from: [-2.9, y], to: [2.9, y], tone: 'muted', width: 1.5 })),
      { type: 'line', from: [-1.2 * along[0], -1.2 * along[1]], to: [1.2 * along[0], 1.2 * along[1]], tone: 'ink', width: 6 },
      { type: 'polyline', points: arc, tone: 'amber', width: 2 },
      { type: 'arrow', from: [0, 0], to: [1.3 * N[0], 1.3 * N[1]], tone: 'accent', width: 3.5 },
      { type: 'text', at: [1.3 * N[0], 1.3 * N[1]], dx: N[0] < -0.3 ? -10 : 8, dy: N[1] < -0.3 ? 14 : -4, text: 'N', anchor: N[0] < -0.3 ? 'end' : 'start', tone: 'accent' },
      { type: 'text', at: [2.9, 2.05], text: `D = 2${NB}µC/m² →`, anchor: 'end', tone: 'muted' },
      { type: 'text', at: [-2.9, 2.05], text: `A = 0.5${NB}m²`, tone: 'ink' },
    ],
  };
}

const plateSim = {
  kind: 'scene',
  controls: [{ id: 'deg', label: 'tilt θ (N from D)', min: 0, max: 180, step: 15, value: 0, unit: '°' }],
  compute: (c) => ({ flux: tidy(plateFlux(c.deg)), cos: tidy(Math.cos(rad(c.deg))) }),
  draw: (c) => plateScene(c.deg),
  readouts: [
    { label: 'cos θ', unit: '', get: (s) => s.cos },
    { label: 'flux ∬D·N dS', unit: 'µC', get: (s) => s.flux },
  ],
};
export const FLUX_TASKS = [
  { F: -0.5, deg: 120, tol: 1e-6 },
  { F: 0, deg: 90, tol: 1e-6 },
  { F: -1, deg: 180, tol: 1e-6 },
  { F: 0.707, deg: 45, tol: 1e-3 },
];

const PLATES = [
  { E: 200, A: 0.02, deg: 30 },
  { E: 1500, A: 0.1, deg: 60 },
  { E: 50, A: 0.5, deg: 45 },
  { E: 800, A: 0.004, deg: 0 },
];
const flatFlux = (v) => v.E * v.A * Math.cos(rad(v.deg));
// Charges in nC: inside and outside a closed surface.
const CHARGES = [
  { inside: [3, -5], outside: [2] },
  { inside: [4, 1.5], outside: [-6] },
  { inside: [-2, -0.5, 7], outside: [3] },
  { inside: [10, -4], outside: [-1, 8] },
];
const qText = (q) => `${minus(num(q))}${NB}nC`;
const SPHERES = [{ q: 5, r: 0.1 }, { q: 12, r: 0.3 }, { q: 2, r: 0.05 }, { q: 40, r: 0.5 }];

const gauss = {
  id: 'calc3-u5-l3',
  title: 'Flux & Gauss\'s law',
  sources: [
    { title: GUI, where: '§16.7 Surface Integrals (flux ∬F·N dS, with the normals pointing the same way through the surface)', url: gui('16.07%3A_Surface_Integrals') },
    { title: GUI, where: '§16.9 The Divergence Theorem (a closed surface oriented outward)', url: gui('16.09%3A_The_Divergence_Theorem') },
    { title: ELL, where: '§2.4 Electric Flux Density (D = εE in C/m²; the flux through a sphere round a charge does not depend on its radius)', url: ell('02%3A_Electric_and_Magnetic_Fields/2.04%3A_Electric_Flux_Density') },
    { title: ELL, where: '§5.5 Gauss\' Law, integral form (∮D·ds = Q_encl)', url: ell('05%3A_Electrostatics/5.05%3A_Gauss_Law_-_Integral_Form') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'The <b>flux</b> of a field through a surface measures how much of it passes through. Give the surface a unit normal <b>N</b>, choosing N so it points the same way through every part, and add up F·N over small patches: <b>∬F·N dS</b>. For a flat plate of area A in a uniform field, F·N is the same everywhere, so the flux is <b>|F| A cos θ</b>, with θ the angle between F and N. The electric flux density <b>D = εE</b>, in C/m², gives a flux in coulombs.',
    },
    {
      type: 'sim',
      text: 'The plate (black, seen edge-on) has an area of 0.5 m² and sits in a uniform D of 2 µC/m² pointing right. N (blue) is its normal. Tilt it until the flux through it is <b>0.5 µC</b>.',
      sim: plateSim,
      goal: {
        check: (s) => near(s.flux, 0.5),
        done: 'At 60°, cos θ = 0.5, so the flux is 2 µC/m² × 0.5 m² × 0.5 = 0.5 µC: half of what crosses the plate face-on. At 90° the plate lies along D and nothing crosses it; past 90° N points against D and the flux is negative.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, PLATES),
      text: (v) => `A uniform E of ${num(v.E)}${NB}V/m crosses a flat plate of area ${num(v.A)}${NB}m². The plate's normal makes ${v.deg}° with E. What is the flux ∬E·N dS?`,
      answer: flatFlux,
      unit: 'V·m',
      hint: 'In a uniform field the flux through a flat plate is |E| A cos θ.',
      solution: (v) => [`|E| A cos θ = ${num(v.E)} V/m × ${num(v.A)} m² × cos ${v.deg}°`, `= <b>${num(flatFlux(v), 'V·m')}</b>`],
    },
    {
      type: 'explain',
      text: 'Now close the surface, like a balloon, with N pointing <b>outward</b> everywhere. <b>Gauss\'s law</b> says the net flux of D out of it equals the charge inside: <b>∮D·ds = Q<sub>encl</sub></b>. A charge outside sends flux in on one side and out on the other, adding nothing. So the flux through a sphere round a charge is the same whatever the sphere\'s size. This is the <b>Divergence Theorem</b> at work: the flux out of a closed surface equals the divergence (unit 4) added up over the inside.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CHARGES),
      text: (v) => `A closed surface holds charges of ${listed(v.inside.map(qText))}. Outside it ${v.outside.length > 1 ? 'are charges' : 'is a charge'} of ${listed(v.outside.map(qText))}. What is the net flux of D out of the surface?`,
      answer: (v) => sum(v.inside),
      unit: 'nC',
      hint: 'Gauss\'s law: add up the charges inside, with their signs. The ones outside don\'t count.',
      solution: (v) => [`Q<sub>encl</sub> = (${signed(v.inside)})${NB}nC (the charges outside add nothing)`, `∮D·ds = <b>${num(sum(v.inside), 'nC')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SPHERES),
      text: (v) => `A small ball 1${NB}cm across holds ${num(v.q)}${NB}nC. Take a sphere of radius ${num(v.r)}${NB}m round it: D points straight out and has the same size all over the sphere. How big is D there?`,
      answer: (v) => dAt(v.q, v.r),
      unit: 'nC/m²',
      hint: 'Gauss\'s law on the sphere: D × 4πr² = q.',
      solution: (v) => [`D × 4πr² = q, so D = q/(4πr²)`, `D = ${num(v.q)} nC / (4π × (${num(v.r)} m)²) = <b>${num(dAt(v.q, v.r), 'nC/m²')}</b>`],
    },
    {
      type: 'choice',
      text: 'A closed surface has no charge inside it, but a large charge sits just outside. What is the net flux of D out of the surface?',
      options: ['0: what flows in on the near side flows out on the far side', 'The outside charge', 'Negative, as the field pushes in', 'It depends on how close the charge is'],
      answer: 0,
      hint: 'Gauss\'s law counts only Q<sub>encl</sub>.',
      why: 'Q<sub>encl</sub> = 0, so ∮D·ds = 0. D isn\'t zero on the surface: its flux in through the near side and out through the far side cancel.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, FLUX_TASKS),
      text: (v) => `Tilt the plate so the flux through it is <b>${minus(num(v.F))}${NB}µC</b>, then press Check.`,
      sim: plateSim,
      goal: { check: (s, c, v) => near(s.flux, v.F, v.tol) },
      hint: 'The flux is 2 × 0.5 × cos θ = cos θ µC.',
      solution: (v) => [`cos θ = ${minus(num(v.F))}`, `θ = <b>${v.deg}°</b>`],
    },
  ],
};

export default {
  id: 'calc3-u5',
  title: 'Line & surface integrals',
  lessons: [lineIntegrals, ampere, gauss],
};
