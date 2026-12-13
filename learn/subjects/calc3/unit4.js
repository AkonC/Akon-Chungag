// Calculus III, Unit 4: vector fields: arrows at every point, gradient fields (work that only
// depends on the ends, the reason a voltage is one number), and divergence and curl (spreading
// out and swirling).
import { formatValue as num, minus, paren } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The free textbook this unit is checked against (cited, never copied). Lesson text is our own wording.
const ELL = 'Ellingson, Electromagnetics, Vol. 1';
const ell = (page) => `https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electro-Optics/Book%3A_Electromagnetics_I_(Ellingson)/${page}`;
const ELL_25 = ell('02%3A_Electric_and_Magnetic_Fields/2.05%3A_Magnetic_Flux_Density');
const ELL_45 = ell('04%3A_Vector_Analysis/4.05%3A_Gradient');
const ELL_46 = ell('04%3A_Vector_Analysis/4.06%3A_Divergence');
const ELL_48 = ell('04%3A_Vector_Analysis/4.08%3A_Curl');
const ELL_59 = ell('05%3A_Electrostatics/5.09%3A_Independence_of_Path');
const ELL_510 = ell('05%3A_Electrostatics/5.10%3A_Kirchoffs_Voltage_Law_for_Electrostatics_-_Integral_Form');
const ELL_511 = ell('05%3A_Electrostatics/5.11%3A_Kirchoffs_Voltage_Law_for_Electrostatics_-_Differential_Form');

const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const NB = ' '; // a no-break space, so "2 V" never wraps at phone width
const tidy = (x) => Math.round(x * 1e9) / 1e9 || 0; // drops rounding dust such as 1e-16
const pt = ([x, y]) => `(${minus(num(x))}, ${minus(num(y))})`;

export const FIELDS = [
  { name: 'uniform (1, 0.5)', F: () => [1, 0.5] },
  { name: 'outward (x, y)', F: ([x, y]) => [x, y] },
  { name: 'swirl (−y, x)', F: ([x, y]) => [-y, x] },
  { name: 'saddle (x, −y)', F: ([x, y]) => [x, -y] },
];
// ∫F·dl along a polyline: n midpoints per piece (exact for the linear fields used here).
export function work(F, pts, n = 400) {
  let W = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], dx = (x1 - x0) / n, dy = (y1 - y0) / n;
    if (dx === 0 && dy === 0) continue;
    for (let k = 0; k < n; k++) {
      const [P, Q] = F([x0 + (k + 0.5) * dx, y0 + (k + 0.5) * dy]);
      W += P * dx + Q * dy;
    }
  }
  return W;
}
// ∂P/∂x + ∂Q/∂y and ∂Q/∂x − ∂P/∂y by central differences.
export const div = (F, [x, y], h = 1e-4) => (F([x + h, y])[0] - F([x - h, y])[0] + F([x, y + h])[1] - F([x, y - h])[1]) / (2 * h);
export const curl = (F, [x, y], h = 1e-4) => (F([x + h, y])[1] - F([x - h, y])[1] - (F([x, y + h])[0] - F([x, y - h])[0])) / (2 * h);
export const linear = ({ a, b, c, d }) => ([x, y]) => [a * x + b * y, c * x + d * y];

// ---- Drawing a field: a 7 × 7 grid of arrows, the longest 0.85 of a grid step ----
const GRID = [-3, -2, -1, 0, 1, 2, 3];
// No y label: it sits at the top of the axis, where each scene's title goes; the tick numbers mark the axis.
const BOX = { x: [-3.7, 3.7], y: [-3.7, 4.5], aspect: 0.92, axes: { x: 'x', y: '' } };
function fieldScale(F) {
  let big = 0;
  for (const x of GRID) for (const y of GRID) big = Math.max(big, Math.hypot(...F([x, y])));
  return big > 0 ? 0.85 / big : 0;
}
function arrows(F, scale, tone = 'muted', width = 1.5) {
  const out = [];
  for (const x of GRID) {
    for (const y of GRID) {
      const [P, Q] = F([x, y]);
      if (Math.hypot(P, Q) * scale > 0.05) out.push({ type: 'arrow', from: [x, y], to: [x + P * scale, y + Q * scale], tone, width });
    }
  }
  return out;
}
const title = (text) => ({ type: 'text', at: [0, 4.05], text, anchor: 'middle', tone: 'accent' });

// ---- Lesson 1: vector fields ----
function probeScene(f, x, y) {
  const { name, F } = FIELDS[f], s = fieldScale(F), [P, Q] = F([x, y]);
  const shapes = [title(name), ...arrows(F, s), { type: 'circle', at: [x, y], r: 4, tone: 'amber' }];
  // The probe's arrow shows direction only, always 0.9 long (the grid's own arrows can be too short to see under the dot).
  const m = Math.hypot(P, Q);
  if (m > 1e-9) shapes.push({ type: 'arrow', from: [x, y], to: [x + (0.9 * P) / m, y + (0.9 * Q) / m], tone: 'accent', width: 3.5 });
  return { ...BOX, shapes };
}

const probeSim = {
  kind: 'scene',
  controls: [
    { id: 'f', label: 'field (0–3)', min: 0, max: 3, step: 1, value: 1, unit: '' },
    { id: 'x', label: 'probe x', min: -3, max: 3, step: 0.5, value: 1, unit: '' },
    { id: 'y', label: 'probe y', min: -3, max: 3, step: 0.5, value: 1, unit: '' },
  ],
  compute: (c) => {
    const [P, Q] = FIELDS[c.f].F([c.x, c.y]);
    return { P: tidy(P), Q: tidy(Q), mag: Math.hypot(P, Q) };
  },
  draw: (c) => probeScene(c.f, c.x, c.y),
  readouts: [
    { label: 'P (x-part)', unit: '', get: (s) => s.P },
    { label: 'Q (y-part)', unit: '', get: (s) => s.Q },
    { label: '|F|', unit: '', get: (s) => s.mag },
  ],
};
// Where each field equals (P, Q): outward (P, Q); swirl (Q, −P); saddle (P, −Q).
const solveProbe = ({ f, P, Q }) => (f === 1 ? [P, Q] : f === 2 ? [Q, -P] : [P, -Q]);
export const PROBE_TASKS = [
  { f: 1, P: -2, Q: 1.5 }, { f: 1, P: 3, Q: -0.5 }, { f: 2, P: 1, Q: -2.5 },
  { f: 2, P: -1.5, Q: 3 }, { f: 3, P: 2.5, Q: 1 }, { f: 3, P: -1, Q: -2 },
];

const MAG_PTS = [[1, 2], [2, -1], [-1.5, 2], [3, 1], [-2, -2], [0.5, 3]];
const Q_PTS = [[1, 1], [2, -3], [-1, 2], [3, 0.5], [-4, 1], [0.5, -2]];

const fields = {
  id: 'calc3-u4-l1',
  title: 'Vector fields',
  sources: [
    { title: ELL, where: '§4.5 Gradient (the vector field E(r) beside the scalar field V(r))', url: ELL_45 },
    { title: ELL, where: '§2.5 Magnetic Flux Density (the magnetic field drawn as field lines)', url: ELL_25 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>vector field</b> puts an arrow at every point: <b>F(x, y) = (P(x, y), Q(x, y))</b>, where P is the x-part and Q the y-part. The electric field around charges is one; the magnetic field around a current is another. Drawn on a grid, the arrows show the field\'s shape. Here F = (x, y): every arrow points away from the origin, longer the farther out it is.',
      figure: { kind: 'scene', draw: () => ({ ...BOX, shapes: [title('outward (x, y)'), ...arrows(FIELDS[1].F, fieldScale(FIELDS[1].F), 'accent', 2)] }) },
    },
    {
      type: 'sim',
      text: 'Pick a field and move the probe (orange). Its blue arrow shows which way the field points there; the readouts give the parts and the length. In the <b>swirl field</b> (field 2), find the point where the field is <b>(0, 2)</b>: straight up, length 2.',
      sim: probeSim,
      goal: {
        check: (s, c) => c.f === 2 && near(s.P, 0) && near(s.Q, 2),
        done: 'At (2, 0) the swirl field (−y, x) is (−0, 2) = (0, 2). Each arrow of this field is at right angles to the line from the origin, and as long as the point is far out: the arrows run round in circles.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, MAG_PTS),
      text: (v) => `F(x, y) = (xy, x − y). How long is the arrow at ${pt(v)}?`,
      answer: ([x, y]) => Math.hypot(x * y, x - y),
      unit: '',
      hint: 'Find P = xy and Q = x − y there, then |F| = √(P² + Q²).',
      solution: ([x, y]) => [`P = ${paren(minus(num(x)))} × ${paren(minus(num(y)))} = ${minus(num(x * y))}, Q = ${minus(num(x))} − ${paren(minus(num(y)))} = ${minus(num(x - y))}`, `|F| = √(${paren(minus(num(x * y)))}² + ${paren(minus(num(x - y)))}²) = <b>${num(Math.hypot(x * y, x - y))}</b>`],
    },
    {
      type: 'choice',
      text: 'Which way do the arrows of F(x, y) = (x, y) point?',
      options: ['Straight away from the origin, longer farther out', 'Round the origin in circles', 'All the same way, all the same length', 'Towards the origin, longer closer in'],
      answer: 0,
      hint: 'The arrow at a point is that point\'s own position vector.',
      why: 'At (x, y) the arrow is (x, y) itself: it points from the origin out through the point, and its length is the distance from the origin.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, Q_PTS),
      text: (v) => `F(x, y) = (y², x + 2y). What is its y-part Q at ${pt(v)}?`,
      answer: ([x, y]) => x + 2 * y,
      unit: '',
      hint: 'The y-part is the second entry: put the point into x + 2y.',
      solution: ([x, y]) => [`Q = x + 2y = ${minus(num(x))} + 2 × ${paren(minus(num(y)))}`, `= <b>${minus(num(x + 2 * y))}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, PROBE_TASKS),
      text: (v) => `In field ${v.f}, ${FIELDS[v.f].name}, find the point where the field is <b>(${minus(num(v.P))}, ${minus(num(v.Q))})</b>, then press Check.`,
      sim: probeSim,
      goal: { check: (s, c, v) => c.f === v.f && near(s.P, v.P) && near(s.Q, v.Q) },
      hint: 'Set the field\'s formula equal to the target and solve for x and y.',
      solution: (v) => [`${FIELDS[v.f].name} = (${minus(num(v.P))}, ${minus(num(v.Q))})`, `at <b>${pt(solveProbe(v))}</b>`],
    },
  ],
};

// ---- Lesson 2: gradient fields and potential ----
const PATH_FIELDS = [
  { name: 'gradient (y, x) = ∇(xy)', F: ([x, y]) => [y, x] },
  { name: 'swirl (−y, x)', F: ([x, y]) => [-y, x] },
];
const A = [-2, 1], B = [2, 2];

function pathScene(f, w) {
  const { name, F } = PATH_FIELDS[f];
  return {
    ...BOX,
    shapes: [
      title(name),
      ...arrows(F, fieldScale(F)),
      { type: 'line', from: A, to: B, tone: 'muted', width: 2, dash: true },
      { type: 'polyline', points: [A, w, B], tone: 'accent', width: 3 },
      { type: 'circle', at: A, r: 6, tone: 'amber' },
      { type: 'circle', at: B, r: 6, tone: 'amber' },
      { type: 'circle', at: w, r: 5, tone: 'accent' },
      { type: 'text', at: [A[0] - 0.25, A[1] + 0.3], text: 'A', anchor: 'end', tone: 'amber' },
      { type: 'text', at: [B[0] + 0.25, B[1] + 0.3], text: 'B', tone: 'amber' },
      // W's label goes on the side its two path pieces leave free: below when they run up to A and B, else above.
      { type: 'text', at: [w[0], w[1] < 1.5 ? w[1] - 0.6 : w[1] + 0.3], text: 'W', anchor: 'middle', tone: 'accent' },
    ],
  };
}

const pathSim = {
  kind: 'scene',
  controls: [
    { id: 'f', label: 'field (0 gradient, 1 swirl)', min: 0, max: 1, step: 1, value: 0, unit: '' },
    { id: 'wx', label: 'waypoint x', min: -3, max: 3, step: 0.5, value: 0, unit: '' },
    { id: 'wy', label: 'waypoint y', min: -3, max: 3, step: 0.5, value: 0, unit: '' },
  ],
  compute: (c) => {
    const F = PATH_FIELDS[c.f].F;
    return { bent: tidy(work(F, [A, [c.wx, c.wy], B])), straight: tidy(work(F, [A, B])) };
  },
  draw: (c) => pathScene(c.f, [c.wx, c.wy]),
  readouts: [
    { label: 'work along A → W → B', unit: '', get: (s) => s.bent },
    { label: 'work along the straight path', unit: '', get: (s) => s.straight },
  ],
};
export const WORK_TASKS = [-10, 0, 4, 9];
// A waypoint giving the swirl field's bent-path work T (here it is wx − 4·wy).
function waypointFor(T) {
  for (const wx of GRID.flatMap((g) => [g, g + 0.5]).filter((g) => g <= 3)) {
    for (const wy of GRID.flatMap((g) => [g, g + 0.5]).filter((g) => g <= 3)) {
      if (near(work(PATH_FIELDS[1].F, [A, [wx, wy], B]), T)) return [wx, wy];
    }
  }
  return null;
}

const x2y = ([x, y]) => x * x * y;
const ENDS = [[1, 2], [-1, 3], [2, -1]].flatMap((a) => [[3, 1], [0.5, 4], [-2, 2]].map((b) => ({ a, b })));
const RADII = [0.5, 1.5, 2, 3];

const gradientFields = {
  id: 'calc3-u4-l2',
  title: 'Gradient fields and potential',
  sources: [
    { title: ELL, where: '§4.5 Gradient (E = −∇V)', url: ELL_45 },
    { title: ELL, where: '§5.9 Independence of Path (the integral of E between two points does not depend on the path)', url: ELL_59 },
    { title: ELL, where: '§5.10 Kirchhoff\'s Voltage Law for Electrostatics, integral form (∮E·dl = 0)', url: ELL_510 },
  ],
  steps: [
    {
      type: 'explain',
      text: `Some fields are the <b>gradient</b> of a scalar function: F = ∇f. The electric field is one, E = −∇V. For these, the <b>work</b> along a path from A to B (add up F·Δr over small steps, written ∫F·dl) depends only on the ends: it is <b>f(B) − f(A)</b>, whatever route you take. That is why the voltage between two points is a single number. Around a closed loop, back to the start, the total is 0.`,
    },
    {
      type: 'sim',
      text: 'The blue path runs from A through the waypoint W to B; the dashed one goes straight. Find a field and a waypoint that make the two works <b>differ by at least 4</b>.',
      sim: pathSim,
      goal: {
        check: (s) => Math.abs(s.bent - s.straight) >= 4 - 1e-9,
        done: 'Only the swirl field lets you: there the work depends on the route. In the gradient field (y, x) = ∇(xy), every path gives f(B) − f(A) = 2 × 2 − (−2) × 1 = 6, wherever W is. A field whose work depends on the path can\'t be the gradient of anything.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ENDS),
      text: (v) => `F = ∇(x²y). How much work does F do along any path from A${NB}=${NB}${pt(v.a)} to B${NB}=${NB}${pt(v.b)}?`,
      answer: (v) => x2y(v.b) - x2y(v.a),
      unit: '',
      hint: 'For a gradient field the work is f(B) − f(A). No need to pick a path.',
      solution: (v) => [`f(B) = ${paren(minus(num(v.b[0])))}² × ${paren(minus(num(v.b[1])))} = ${minus(num(x2y(v.b)))}, f(A) = ${paren(minus(num(v.a[0])))}² × ${paren(minus(num(v.a[1])))} = ${minus(num(x2y(v.a)))}`, `f(B) − f(A) = ${minus(num(x2y(v.b)))} − ${paren(minus(num(x2y(v.a))))} = <b>${minus(num(x2y(v.b) - x2y(v.a)))}</b>`],
    },
    {
      type: 'choice',
      text: 'An electrostatic field E (charges at rest). What is ∮E·dl, the work per unit charge once round any closed loop?',
      options: ['0, for every loop', 'The loop\'s area times E', 'It depends on the loop\'s shape', 'The voltage at the loop\'s start'],
      answer: 0,
      hint: 'A closed loop ends where it starts. What is V(A) − V(A)?',
      why: 'E = −∇V, so the work only depends on the ends, and a loop\'s ends are the same point. This is Kirchhoff\'s voltage law: the voltages around any closed loop add to 0.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ R: pick(rng, RADII) }),
      text: (v) => `Go once round a circle of radius ${v.R} counterclockwise in the swirl field (−y, x). On the circle every arrow points along the path and has length ${v.R}. What is the work ∮F·dl?`,
      answer: (v) => 2 * Math.PI * v.R * v.R,
      unit: '',
      hint: 'F·dl is (arrow length) × (step length) everywhere on the circle.',
      solution: (v) => [`F·dl = ${v.R} × ds all the way round, and the circle is 2π × ${v.R} long`, `${v.R} × 2π × ${v.R} = 2π${v.R === 1 ? '' : ` × ${v.R}²`} = <b>${num(2 * Math.PI * v.R * v.R)}</b>`],
    },
    {
      type: 'choice',
      text: 'So is the swirl field (−y, x) the gradient of some function f?',
      options: ['No: a gradient field gives 0 round a closed loop, and this one doesn\'t', 'Yes: f = xy', 'Yes: every field is a gradient', 'Only inside the circle'],
      answer: 0,
      hint: 'Compare with the closed-loop rule for gradient fields.',
      why: 'If (−y, x) were ∇f, its work round any loop would be f(start) − f(start) = 0. Round a circle it is 2πR², so no such f exists. ∇(xy) is (y, x), a different field.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ T: pick(rng, WORK_TASKS) }),
      text: (v) => `In the <b>swirl</b> field, place the waypoint so the work along A → W → B is exactly <b>${minus(v.T)}</b>, then press Check.`,
      sim: pathSim,
      goal: { check: (s, c, v) => c.f === 1 && near(s.bent, v.T) },
      hint: 'Here the bent path\'s work works out to (W\'s x) − 4 × (W\'s y). Moving W changes it.',
      solution: (v) => {
        const w = waypointFor(v.T);
        return [`in the swirl field the work A → W → B is w<sub>x</sub> − 4w<sub>y</sub> for this A and B`, `for example W = <b>${pt(w)}</b>`];
      },
    },
  ],
};

// ---- Lesson 3: divergence and curl ----
const term = (k, v, first) => {
  if (k === 0) return '';
  const mag = Math.abs(k), body = `${mag === 1 ? '' : num(mag)}${v}`;
  return first ? `${k < 0 ? '−' : ''}${body}` : ` ${k < 0 ? '−' : '+'} ${body}`;
};
const linText = (p, q) => (p === 0 && q === 0 ? '0' : `${term(p, 'x', true)}${term(q, 'y', p === 0)}`);

function linearScene(c) {
  const F = linear(c);
  return { ...BOX, shapes: [title(`(${linText(c.a, c.b)}, ${linText(c.c, c.d)})`), ...arrows(F, fieldScale(F), 'accent', 1.8)] };
}

const sliders = ['a', 'b', 'c', 'd'].map((id) => ({ id, label: id, min: -2, max: 2, step: 0.5, value: id === 'a' || id === 'd' ? 1 : 0, unit: '' }));
const linearSim = {
  kind: 'scene',
  controls: sliders,
  compute: (c) => ({ div: c.a + c.d, curl: c.c - c.b }),
  draw: (c) => linearScene(c),
  readouts: [
    { label: 'divergence', unit: '', get: (s) => s.div },
    { label: 'curl', unit: '', get: (s) => s.curl },
  ],
};
export const DIVCURL_TASKS = [
  { div: -2, curl: 0, reach: { a: -1, b: 0, c: 0, d: -1 } },
  { div: 0, curl: -3, reach: { a: 0, b: 1.5, c: -1.5, d: 0 } },
  { div: 1, curl: 2, reach: { a: 0.5, b: -1, c: 1, d: 0.5 } },
  { div: 3, curl: -1, reach: { a: 1.5, b: 0.5, c: -0.5, d: 1.5 } },
];

const DIV_PTS = [[1, 2], [2, -1], [-1, 1], [3, 0.5], [0.5, -2], [2, 1]];
const CURL_PTS = [[1, 1], [2, -1], [-1, 2], [1, -1], [0.5, 2], [-2, 1]];

const divCurl = {
  id: 'calc3-u4-l3',
  title: 'Divergence and curl',
  sources: [
    { title: ELL, where: '§4.6 Divergence (∇·A = ∂Ax/∂x + ∂Ay/∂y + ∂Az/∂z; net outflow; a uniform field has none; div D = ρv)', url: ELL_46 },
    { title: ELL, where: '§4.8 Curl (circulation per unit area; its z-part ∂Ay/∂x − ∂Ax/∂y)', url: ELL_48 },
    { title: ELL, where: '§5.11 Kirchhoff\'s Voltage Law for Electrostatics, differential form (∇ × E = 0)', url: ELL_511 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Two numbers say what a field does near a point. <b>Divergence</b>, ∇·F = ∂P/∂x + ∂Q/∂y, is the net flow <i>out</i> per unit area: positive at a source, where arrows spread apart, negative at a sink. <b>Curl</b> (in 2-D, one number), ∂Q/∂x − ∂P/∂y, is the circulation per unit area: how much the field swirls round the point, positive counterclockwise. For F = (ax + by, cx + dy) they are the same everywhere: div = a + d, curl = c − b.',
    },
    {
      type: 'sim',
      text: 'The field is (ax + by, cx + dy). Make it a <b>pure swirl</b>: divergence <b>0</b> and curl <b>2</b>.',
      sim: linearSim,
      goal: {
        check: (s) => near(s.div, 0) && near(s.curl, 2),
        reach: () => ({ a: 0, b: -1, c: 1, d: 0 }),
        done: 'a = d = 0, b = −1, c = 1 gives (−y, x): the arrows go round the origin and none spread out. Any a = −d with c − b = 2 also works; then the arrows stretch one way and squeeze the other as they turn, but the net outflow is still 0.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, DIV_PTS),
      text: (v) => `F = (x²y, xy³). What is ∇·F at ${pt(v)}?`,
      answer: ([x, y]) => 2 * x * y + 3 * x * y * y,
      unit: '',
      hint: '∂(x²y)/∂x = 2xy and ∂(xy³)/∂y = 3xy².',
      solution: ([x, y]) => [`∇·F = 2xy + 3xy²`, `= 2 × ${paren(minus(num(x)))} × ${paren(minus(num(y)))} + 3 × ${paren(minus(num(x)))} × ${paren(minus(num(y)))}² = <b>${minus(num(2 * x * y + 3 * x * y * y))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, CURL_PTS),
      text: (v) => `F = (−xy², x³). What is its curl ∂Q/∂x − ∂P/∂y at ${pt(v)}?`,
      answer: ([x, y]) => 3 * x * x + 2 * x * y,
      unit: '',
      hint: '∂(x³)/∂x = 3x² and ∂(−xy²)/∂y = −2xy.',
      solution: ([x, y]) => [`curl = 3x² − (−2xy) = 3x² + 2xy`, `= 3 × ${paren(minus(num(x)))}² + 2 × ${paren(minus(num(x)))} × ${paren(minus(num(y)))} = <b>${minus(num(3 * x * x + 2 * x * y))}</b>`],
    },
    {
      type: 'choice',
      text: 'What is the curl of any electrostatic field E?',
      options: ['0 everywhere', 'The charge density', 'E itself', 'Large near the charges'],
      answer: 0,
      hint: 'Curl is circulation per unit area. What is E\'s circulation round any loop?',
      why: '∮E·dl = 0 round every loop (Kirchhoff\'s voltage law), so the circulation per unit area is 0 too: ∇ × E = 0. Charge shows up in the divergence instead: the divergence of the electric flux density D is the volume charge density ρ<sub>v</sub>.',
    },
    {
      type: 'choice',
      text: 'A uniform field F = (3, −1), the same arrow everywhere. What are its divergence and curl?',
      options: ['Both 0', 'div 3, curl −1', 'div 2, curl 0', 'div 0, curl 4'],
      answer: 0,
      hint: 'Every partial derivative of a constant is 0.',
      why: 'P and Q are constants, so ∂P/∂x, ∂Q/∂y, ∂Q/∂x and ∂P/∂y are all 0. As much flows into any small box as out, and nothing turns round.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, DIVCURL_TASKS),
      text: (v) => `Set the sliders so the field has divergence <b>${minus(v.div)}</b> and curl <b>${minus(v.curl)}</b>, then press Check.`,
      sim: linearSim,
      goal: { check: (s, c, v) => near(s.div, v.div) && near(s.curl, v.curl), reach: (v) => v.reach },
      hint: 'a + d sets the divergence and c − b the curl; the two are independent.',
      solution: (v) => [`for example a = ${minus(v.reach.a)}, b = ${minus(v.reach.b)}, c = ${minus(v.reach.c)}, d = ${minus(v.reach.d)}`, `div = a + d = <b>${minus(v.div)}</b>, curl = c − b = <b>${minus(v.curl)}</b>`],
    },
  ],
};

export default {
  id: 'calc3-u4',
  title: 'Vector fields',
  lessons: [fields, gradientFields, divCurl],
};
