// Calculus II, Unit 5: Taylor series. Taylor polynomials built by matching derivatives (cos x
// and its polynomials), the Taylor series and where it converges (the geometric series for
// 1/(1 − x) and substitution into it), and how accurate Tₙ is (the Lagrange Error Bound, with the
// small-angle approximation sin θ ≈ θ).
import { plot } from '../../js/scene.js';
import { formatValue as num, minus } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Boelkins, Active Calculus (2nd ed.)';
const sec = (s) => `https://activecalculus.org/single2e/${s}.html`;

const NB = ' '; // a no-break space, so "0.01 V" never wraps at phone width
const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;
const SUB = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
const SUP = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);

// ---- The models ----
const fact = (k) => (k <= 1 ? 1 : k * fact(k - 1));
// Taylor polynomials of cos and sin centred at 0, degree n (cos has only even powers, sin only odd).
export function cosT(n, x) {
  let s = 0;
  for (let k = 0; k <= n; k += 2) s += ((k / 2) % 2 ? -1 : 1) * x ** k / fact(k);
  return s;
}
export function sinT(n, x) {
  let s = 0;
  for (let k = 1; k <= n; k += 2) s += (((k - 1) / 2) % 2 ? -1 : 1) * x ** k / fact(k);
  return s;
}
// Partial sums of the geometric series 1 + x + … + xⁿ, and the function they aim at.
export const geoSum = (n, x) => { let s = 0; for (let k = 0; k <= n; k++) s += x ** k; return s; };
export const geoF = (x) => (Math.abs(1 - x) < 1e-9 ? NaN : 1 / (1 - x));
// The Lagrange Error Bound for sin or cos centred at 0: every derivative is at most 1 in size (M = 1).
export const lagrange = (n, x) => Math.abs(x) ** (n + 1) / fact(n + 1);
// The least degree n whose polynomial is within tol of f at x.
export function leastDegree(T, f, x, tol, max = 40) {
  for (let n = 0; n <= max; n++) if (Math.abs(T(n, x) - f(x)) < tol) return n;
  return NaN;
}
const cosLeast = (x) => leastDegree(cosT, Math.cos, x, 0.01);
const boundLeast = (x) => { let n = 1; while (lagrange(n, x) >= 0.001) n++; return n; };
const geoLeast = (x) => leastDegree(geoSum, geoF, x, 0.01);
// Clip a curve to the visible band, so a polynomial that runs away leaves the plot instead of squashing it.
const clip = (f, lim) => (x) => { const y = f(x); return Math.abs(y) <= lim ? y : NaN; };

// ---- Lesson 1: Taylor polynomials ----
const polySim = {
  kind: 'scene',
  controls: [
    { id: 'n', label: 'degree n', min: 0, max: 14, step: 1, value: 0 },
    { id: 'x', label: 'check at x', min: 0, max: 5, step: 0.5, value: 3 },
  ],
  compute: (c) => { const t = cosT(c.n, c.x), f = Math.cos(c.x); return { t, f, err: Math.abs(f - t) }; },
  draw: (c, v, s) => ({
    x: [-6, 6], y: [-3, 3], axes: { x: 'x', y: 'y' },
    shapes: [
      plot(Math.cos, -6, 6, { n: 300, tone: 'ink', width: 2 }),
      plot(clip((x) => cosT(c.n, x), 3.2), -6, 6, { n: 400, tone: 'accent', width: 2.5 }),
      { type: 'line', from: [c.x, -3], to: [c.x, 3], tone: 'muted', dash: true },
      { type: 'circle', at: [c.x, s.f], r: 5, tone: 'ink' },
      ...(Math.abs(s.t) <= 3 ? [{ type: 'circle', at: [c.x, s.t], r: 5, tone: s.err < 0.01 ? 'right' : 'amber' }] : []),
      { type: 'text', at: [-5.8, 2.7], text: `T${SUB(c.n)}`, anchor: 'start', tone: 'accent' },
      { type: 'text', at: [-5.8, 2.1], text: 'cos x', anchor: 'start', tone: 'ink' },
    ],
  }),
  readouts: [
    { label: 'Tₙ(x)', get: (s) => s.t },
    { label: 'cos x', get: (s) => s.f },
    { label: 'error', get: (s) => s.err },
  ],
};

const EXP_COEF = [[2, 3], [4, 2], [-1, 4], [0.5, 3]].map(([c, k]) => ({ c, k }));
const SQRT_AT = [4, 9, 16, 25].map((a) => ({ a }));
const COS_TASKS = [1, 2, 4, 5].map((X) => ({ X }));
const expName = (c) => (c === 1 ? 'eˣ' : c === -1 ? 'e<sup>−x</sup>' : `e<sup>${minus(c)}x</sup>`);

const polyLesson = {
  id: 'calc2-u5-l1',
  title: 'Taylor polynomials',
  sources: [
    { title: BOOK, where: '§8.1 Extending local linearization (a quadratic that also matches f″ stays close for more x)', url: sec('sec-8-1-linear-poly') },
    { title: BOOK, where: '§8.2 Taylor polynomials (Tₙ matches f and its first n derivatives at a; c_k = f⁽ᵏ⁾(a)/k!)', url: sec('sec-8-2-taylor-poly') },
  ],
  steps: [
    {
      type: 'explain',
      text: `The tangent line L(x) matches a function's value and slope at one point, and drifts away as you move off. To do better, also match the second derivative, then the third, and so on. The degree-n <b>Taylor polynomial</b> centred at a is the polynomial whose value and first n derivatives at a equal f's: <b>Tₙ(x) = c₀ + c₁(x − a) + c₂(x − a)² + … + cₙ(x − a)ⁿ</b> with <b>c<sub>k</sub> = f<sup>(k)</sup>(a)/k!</b>. Each extra term lets the polynomial follow the curve further from a.`,
    },
    {
      type: 'sim',
      text: `The black curve is cos x and the blue one its Taylor polynomial centred at 0. Raise the degree and watch it hug the curve further out. At x = 3, find the <b>least degree</b> whose error is under <b>0.01</b>.`,
      sim: polySim,
      goal: { check: (s, c) => near(c.x, 3) && c.n === cosLeast(3), done: `T₈ is still off by ${num(Math.abs(Math.cos(3) - cosT(8, 3)))} at x = 3; T₁₀ is within ${num(Math.abs(Math.cos(3) - cosT(10, 3)))}. Cos has only even powers, so T₉ is the same polynomial as T₈ and the odd degrees add nothing. The further x is from the centre, the more terms it takes.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, EXP_COEF),
      text: (v) => `For f(x) = ${expName(v.c)}, centred at a = 0, what is the coefficient of x${SUP(v.k)} in its Taylor polynomial?`,
      answer: (v) => v.c ** v.k / fact(v.k),
      hint: 'Each derivative of e^(cx) brings down another factor c, so f⁽ᵏ⁾(0) = cᵏ. Then divide by k!.',
      solution: (v) => [`f⁽${SUP(v.k)}⁾(0) = (${minus(v.c)})${SUP(v.k)} = ${num(v.c ** v.k)}`, `c${SUB(v.k)} = ${num(v.c ** v.k)} / ${v.k}! = <b>${num(v.c ** v.k / fact(v.k))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SQRT_AT),
      text: (v) => `f(x) = √x, centred at a = ${v.a}. What is c₂, the coefficient of (x − ${v.a})² in T₂?`,
      answer: (v) => -1 / (8 * v.a ** 1.5),
      hint: 'f″(x) = −¼·x^(−3/2). Then c₂ = f″(a)/2!.',
      solution: (v) => [`f″(${v.a}) = −¼ · ${v.a}<sup>−3/2</sup> = −1/${4 * v.a ** 1.5}`, `c₂ = f″(${v.a})/2 = <b>${num(-1 / (8 * v.a ** 1.5))}</b>`],
    },
    {
      type: 'choice',
      text: 'You have T₄ for a function. When you work out T₆, what happens to the coefficients c₀ to c₄?',
      options: [
        'They stay the same: T₆ just adds the x⁵ and x⁶ terms',
        'They all change to make room for the new terms',
        'They are divided by 6!',
        'Only c₀ stays the same',
      ],
      answer: 0,
      hint: 'What does c₃ depend on?',
      why: 'c<sub>k</sub> = f<sup>(k)</sup>(a)/k! depends only on k and on f at a, not on how many terms you keep. A higher degree adds terms and leaves the lower ones alone.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, COS_TASKS),
      text: (v) => `Now check at <b>x = ${v.X}</b>: choose a degree whose error there is under 0.01, then press Check.`,
      sim: polySim,
      goal: { check: (s, c, v) => near(c.x, v.X) && s.err < 0.01 },
      hint: 'Set x first, then raise the degree two at a time (cos skips the odd powers).',
      solution: (v) => { const n = cosLeast(v.X); return [`x = ${v.X}: T${SUB(n - 2)} is off by ${num(Math.abs(Math.cos(v.X) - cosT(n - 2, v.X)))}`, `the least degree is <b>${n}</b>, off by ${num(Math.abs(Math.cos(v.X) - cosT(n, v.X)))}; any higher degree works too`]; },
    },
  ],
};

// ---- Lesson 2: Taylor series and where they converge ----
const seriesSim = {
  kind: 'scene',
  controls: [
    { id: 'x', label: 'x', min: -1.5, max: 1.5, step: 0.1, value: 0.5 },
    { id: 'n', label: 'terms up to xⁿ', min: 1, max: 30, step: 1, value: 1 },
  ],
  compute: (c) => { const S = geoSum(c.n, c.x), f = geoF(c.x); return { S, f, gap: Math.abs(S - f) }; },
  draw: (c, v, s) => {
    const dots = [];
    for (let k = 0; k <= c.n; k++) {
      const y = geoSum(k, c.x);
      if (y >= -4 && y <= 11) dots.push({ type: 'circle', at: [k, y], r: 4, tone: 'accent' });
    }
    return {
      x: [-0.8, 30.5], y: [-4, 11], aspect: 1.3, axes: { x: 'n', y: 'Sₙ' },
      shapes: [
        ...(Number.isFinite(s.f) && s.f >= -4 && s.f <= 11
          ? [{ type: 'line', from: [0, s.f], to: [30, s.f], tone: 'right', dash: true }, { type: 'text', at: [29.5, s.f], text: '1/(1 − x)', anchor: 'end', dy: -6, tone: 'right' }]
          : []),
        ...dots,
      ],
    };
  },
  readouts: [
    { label: 'Sₙ', get: (s) => s.S },
    { label: '1/(1 − x)', get: (s) => s.f },
  ],
};

const SUBST_COEF = [[2, 4], [3, 3], [-2, 5], [0.5, 4]].map(([c, k]) => ({ c, k }));
const RADII = [4, 0.25, -3, 2.5].map((c) => ({ c }));
const GEO_TASKS = [0.3, -0.5, 0.6, -0.4].map((X) => ({ X }));
const oneMinus = (c) => (c < 0 ? `1 + ${num(-c)}x` : `1 − ${num(c)}x`);

const seriesLesson = {
  id: 'calc2-u5-l2',
  title: 'Taylor series & where they converge',
  sources: [
    { title: BOOK, where: '§8.4 Taylor series (1/(1 − x) = 1 + x + x² + … when |x| < 1; sin x, cos x and eˣ equal their series for every x)', url: sec('sec-8-4-taylor-series') },
    { title: BOOK, where: '§8.5 Finding and using Taylor series (new series by substitution, with their interval of convergence)', url: sec('sec-8-5-finding-using-taylor-series') },
  ],
  steps: [
    {
      type: 'explain',
      text: `Keep adding terms forever and the Taylor polynomials become the <b>Taylor series</b>, Σ c<sub>k</sub>(x − a)<sup>k</sup>. Sometimes it equals the function everywhere: the series for eˣ, sin x and cos x converge to them for every real x. Sometimes only near the centre. For f(x) = 1/(1 − x) every derivative at 0 gives c<sub>k</sub> = 1, so the series is 1 + x + x² + x³ + …, the geometric series from Unit 1. It equals 1/(1 − x) only when <b>|x| < 1</b>: that is its <b>interval of convergence</b>.`,
    },
    {
      type: 'sim',
      text: `Each dot is a partial sum Sₙ = 1 + x + … + xⁿ, and the green line is 1/(1 − x). Add terms and watch the dots. Find an x where 1/(1 − x) has a value but the sums <b>never settle</b> on it.`,
      sim: seriesSim,
      goal: { check: (s, c) => Math.abs(c.x) >= 1 - 1e-9 && Math.abs(c.x - 1) > 1e-9, done: 'At x = −1 the sums go 1, 0, 1, 0, … and never settle on ½. Beyond 1 in size the terms xⁿ grow, so the sums run away from the line. Inside (−1, 1) they close in on it, slowly when x is near ±1.' },
    },
    {
      type: 'explain',
      text: `Known series make new ones by <b>substitution</b>. Put cx in place of x: <b>1/(1 − cx) = 1 + cx + c²x² + c³x³ + …</b>, so the coefficient of x<sup>k</sup> is c<sup>k</sup>. The old condition |x| < 1 becomes |cx| < 1, so this series converges for <b>|x| < 1/|c|</b>. A bigger c means a narrower interval.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SUBST_COEF),
      text: (v) => `What is the coefficient of x${SUP(v.k)} in the Taylor series of 1/(${oneMinus(v.c)}) centred at 0?`,
      answer: (v) => v.c ** v.k,
      hint: 'Write it as 1/(1 − cx) and read off cᵏ.',
      solution: (v) => [`c = ${minus(v.c)}, so the coefficient is (${minus(v.c)})${SUP(v.k)} = <b>${num(v.c ** v.k)}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, RADII),
      text: (v) => `The Taylor series of 1/(${oneMinus(v.c)}) centred at 0 converges for |x| < R. What is R?`,
      answer: (v) => 1 / Math.abs(v.c),
      hint: 'It needs |cx| < 1.',
      solution: (v) => [`|${minus(v.c)}x| < 1 means |x| < 1/${num(Math.abs(v.c))}`, `R = <b>${num(1 / Math.abs(v.c))}</b>`],
    },
    {
      type: 'choice',
      text: 'Which of these functions equals its Taylor series (centred at 0) for every real x?',
      options: ['sin x', '1/(1 − x)', 'ln(1 + x)', '1/(1 − 2x)'],
      answer: 0,
      hint: 'Which of these is defined, and smooth, for every x?',
      why: 'The series for sin x converges to sin x for every real x. The other three are geometric or log series that work only for x near 0: |x| < 1, −1 < x < 1, and |x| < ½.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, GEO_TASKS),
      text: (v) => `Set <b>x = ${minus(v.X)}</b> and add terms until the partial sum is within <b>0.01</b> of 1/(1 − x), then press Check.`,
      sim: seriesSim,
      goal: { check: (s, c, v) => near(c.x, v.X, 1e-6) && s.gap < 0.01 },
      hint: 'The gap after Sₙ is |x|ⁿ⁺¹/|1 − x|: it shrinks by a factor |x| per term.',
      solution: (v) => { const n = geoLeast(v.X); return [`1/(1 − x) = ${num(geoF(v.X))}`, `S${SUB(n)} = ${num(geoSum(n, v.X))} is the first within 0.01: n = <b>${n}</b> or more`]; },
    },
  ],
};

// ---- Lesson 3: how accurate is Tₙ? ----
const errorSim = {
  kind: 'scene',
  controls: [
    { id: 'n', label: 'degree n', min: 1, max: 12, step: 1, value: 1 },
    { id: 'x', label: 'x', min: 0, max: 3, step: 0.25, value: 1 },
  ],
  compute: (c) => { const t = sinT(c.n, c.x), f = Math.sin(c.x); return { t, f, err: Math.abs(f - t), bound: lagrange(c.n, c.x) }; },
  draw: (c, v, s) => ({
    x: [-1, 4], y: [-2, 2], axes: { x: 'x', y: 'y' },
    shapes: [
      plot(Math.sin, -1, 4, { n: 300, tone: 'ink', width: 2 }),
      plot(clip((x) => sinT(c.n, x), 2.2), -1, 4, { n: 400, tone: 'accent', width: 2.5 }),
      { type: 'line', from: [c.x, -2], to: [c.x, 2], tone: 'muted', dash: true },
      { type: 'circle', at: [c.x, s.f], r: 5, tone: 'ink' },
      ...(Math.abs(s.t) <= 2 ? [{ type: 'circle', at: [c.x, s.t], r: 5, tone: s.bound < 0.001 ? 'right' : 'amber' }] : []),
      { type: 'text', at: [-0.9, 1.75], text: `T${SUB(c.n)}`, anchor: 'start', tone: 'accent' },
      { type: 'text', at: [-0.9, 1.3], text: 'sin x', anchor: 'start', tone: 'ink' },
    ],
  }),
  readouts: [
    { label: 'actual error', get: (s) => s.err },
    { label: 'Lagrange bound', get: (s) => s.bound },
  ],
};

const BOUNDS = [[0.3, 3], [1.2, 4], [0.8, 5], [1.6, 6]].map(([x, n]) => ({ x, n }));
const ANGLE_TOL = [[0.001, '0.001'], [0.0001, '0.0001'], [0.0005, '0.0005'], [0.002, '0.002']].map(([tol, txt]) => ({ tol, txt }));
const BOUND_TASKS = [1, 1.75, 2.5, 3].map((X) => ({ X }));

const errorLesson = {
  id: 'calc2-u5-l3',
  title: 'How accurate is Tₙ?',
  sources: [
    { title: BOOK, where: '§8.6 Quantifying the accuracy of approximations (the Lagrange Error Bound |f(c) − Tₙ(c)| ≤ M|c − a|ⁿ⁺¹/(n + 1)!)', url: sec('sec-8-6-accuracy-of-approx') },
    { title: BOOK, where: '§8.2 Taylor polynomials (sin x centred at 0 has only odd powers)', url: sec('sec-8-2-taylor-poly') },
  ],
  steps: [
    {
      type: 'explain',
      text: `How close is Tₙ without knowing f(x) itself? The <b>Lagrange Error Bound</b> says: if the (n + 1)th derivative of f stays within M in size between a and x, then <b>|f(x) − Tₙ(x)| ≤ M·|x − a|ⁿ⁺¹/(n + 1)!</b>. Two things make it small: x close to the centre, and the factorial, which soon beats any power. For sin x and cos x centred at 0, every derivative is ±sin or ±cos, so M = 1 and the bound is simply |x|ⁿ⁺¹/(n + 1)!.`,
    },
    {
      type: 'sim',
      text: `Blue is Tₙ for sin x, centred at 0. The readouts give the true error at x and the bound that guarantees it. At <b>x = 1.5</b>, find the <b>least degree</b> whose bound is under <b>0.001</b>.`,
      sim: errorSim,
      goal: { check: (s, c) => near(c.x, 1.5) && c.n === boundLeast(1.5), done: `At n = 6 the bound is 1.5⁷/7! = ${num(lagrange(6, 1.5))}; at n = 7 it is 1.5⁸/8! = ${num(lagrange(7, 1.5))}. The true error of T₇ is only ${num(Math.abs(Math.sin(1.5) - sinT(7, 1.5)))}: a bound is a guarantee, never smaller than the real error and often much bigger.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, BOUNDS),
      text: (v) => `T${SUB(v.n)} approximates cos x, centred at 0. Use the Lagrange bound (M = 1) to say how big its error can be at x = ${v.x}.`,
      answer: (v) => lagrange(v.n, v.x),
      hint: '|x|ⁿ⁺¹/(n + 1)!',
      solution: (v) => [`${v.x}${SUP(v.n + 1)} / ${v.n + 1}! = ${num(v.x ** (v.n + 1))} / ${fact(v.n + 1)}`, `= <b>${num(lagrange(v.n, v.x))}</b>`],
    },
    {
      type: 'explain',
      text: `The <b>small-angle approximation</b> sin θ ≈ θ is the Taylor polynomial T₁. Sin has no θ² term, so it is also T₂, and the Lagrange bound with n = 2 applies: the error is at most |θ|³/3! = |θ|³/6, with θ in radians.`,
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ANGLE_TOL),
      text: (v) => `What is the largest angle θ, in radians, for which the bound |θ|³/6 promises that sin θ ≈ θ is off by no more than ${v.txt}?`,
      answer: (v) => Math.cbrt(6 * v.tol),
      unit: 'rad',
      hint: 'Solve θ³/6 = the tolerance for θ.',
      solution: (v) => [`θ³ = 6 × ${v.txt} = ${num(6 * v.tol)}`, `θ = ∛${num(6 * v.tol)} = <b>${num(Math.cbrt(6 * v.tol), 'rad')}</b>`],
    },
    {
      type: 'choice',
      text: 'The Lagrange bound for an approximation at some x works out to 0.004. What does that tell you about the actual error there?',
      options: [
        'It is at most 0.004, and may be much smaller',
        'It is exactly 0.004',
        'It is at least 0.004',
        'Nothing until you know f(x)',
      ],
      answer: 0,
      hint: 'The bound is an inequality.',
      why: 'The bound says |f(x) − Tₙ(x)| ≤ 0.004. It uses the largest the next derivative could be, so the true error is often well below it, as at x = 1.5 in the sim.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, BOUND_TASKS),
      text: (v) => `At <b>x = ${v.X}</b>, choose a degree whose Lagrange bound is under <b>0.001</b>, then press Check.`,
      sim: errorSim,
      goal: { check: (s, c, v) => near(c.x, v.X) && s.bound < 0.001 },
      hint: 'Set x, then raise n until |x|ⁿ⁺¹/(n + 1)! drops under 0.001.',
      solution: (v) => { const n = boundLeast(v.X); return [`n = ${n - 1}: ${v.X}${SUP(n)}/${n}! = ${num(lagrange(n - 1, v.X))}`, `n = <b>${n}</b>: ${v.X}${SUP(n + 1)}/${n + 1}! = ${num(lagrange(n, v.X))}, under 0.001`]; },
    },
  ],
};

export default {
  id: 'calc2-u5',
  title: 'Taylor series',
  lessons: [polyLesson, seriesLesson, errorLesson],
};
