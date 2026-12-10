// Modified nodal analysis (MNA). Arithmetic is complex throughout so that AC
// elements (capacitors, inductors as impedances) can be added later.
//
// Circuit: { elements: [...] }, each element one of
//   { id, type: 'R', n1, n2, value }          resistor (ohms, > 0)
//   { id, type: 'V', n1, n2, value }          voltage source, n1 is the + terminal
//   { id, type: 'I', n1, n2, value }          current source, the arrow points from n1 to n2
//   { id, type: 'S', n1, n2, closed }         switch: closed is a 0 V source, open carries nothing
//   { id, type: 'D', n1, n2, vf }             diode/LED, n1 = anode: conducting it drops vf,
//                                             blocking it carries nothing
//   { id, type: 'OA', plus, minus, out, lo, hi }  ideal op amp, output to ground, clipped to [lo, hi]
// For every element, i is the current through it from n1 to n2 and vd = v(n1) - v(n2), so
// vd * i is the power it absorbs. For an op amp, vd = v(out) and i is the current flowing
// into its output pin from the circuit.
// The result's mode says how each switch, diode and op amp ended up: 'closed' | 'open',
// 'on' | 'off', 'linear' | 'high' | 'low'.
import { Complex } from './complex.js';

const ZERO = new Complex(0, 0);
const ONE = new Complex(1, 0);
const isGround = (n) => n === 'gnd' || n === '0';
const SINGULAR = 'Circuit cannot be solved (floating node or short circuit)';
const UNSTABLE = 'Circuit has no stable state';
const TYPES = new Set(['R', 'V', 'I', 'S', 'D', 'OA']);

function gaussianSolve(A, b) {
  const n = b.length;
  // A pivot counts as zero relative to the largest entry its column started with, so a
  // circuit of huge resistances (tiny conductances) still solves.
  const colMax = Array.from({ length: n }, (_, c) => A.reduce((m, row) => Math.max(m, row[c].abs()), 0));
  for (let col = 0; col < n; col++) {
    let best = col;
    for (let r = col + 1; r < n; r++) if (A[r][col].abs() > A[best][col].abs()) best = r;
    if (!(colMax[col] > 0) || A[best][col].abs() < 1e-12 * colMax[col]) throw new Error(SINGULAR);
    [A[col], A[best]] = [A[best], A[col]];
    [b[col], b[best]] = [b[best], b[col]];
    for (let r = col + 1; r < n; r++) {
      const f = A[r][col].div(A[col][col]);
      if (f.re === 0 && f.im === 0) continue;
      for (let c = col; c < n; c++) A[r][c] = A[r][c].sub(f.mul(A[col][c]));
      b[r] = b[r].sub(f.mul(b[col]));
    }
  }
  const x = new Array(n);
  for (let r = n - 1; r >= 0; r--) {
    let sum = b[r];
    for (let c = r + 1; c < n; c++) sum = sum.sub(A[r][c].mul(x[c]));
    x[r] = sum.div(A[r][r]);
  }
  return x;
}

const nodesOf = (el) => (el.type === 'OA' ? [el.plus, el.minus, el.out] : [el.n1, el.n2]);

// Pairs of nodes an element ties together. `all` = as wired (switches closed, diodes on);
// otherwise as the present mode has them. An op amp ties its output to ground.
function links(el, mode, all) {
  if (el.type === 'R' || el.type === 'V') return [[el.n1, el.n2]];
  if (el.type === 'S' || el.type === 'D') return all || mode[el.id] === 'closed' || mode[el.id] === 'on' ? [[el.n1, el.n2]] : [];
  if (el.type === 'OA') return [[el.out, 'gnd']];
  return [];
}

function groundSet(elements, mode, all) {
  const parent = new Map();
  const find = (n) => {
    const k = isGround(n) ? 'gnd' : n;
    if (!parent.has(k)) parent.set(k, k);
    let r = k;
    while (parent.get(r) !== r) r = parent.get(r);
    parent.set(k, r);
    return r;
  };
  for (const el of elements) for (const [a, c] of links(el, mode, all)) parent.set(find(a), find(c));
  return { find, root: find('gnd') };
}

// Nodes cut off only by an open switch or a blocking diode: one node of each cut-off piece
// gets tied to ground. Nothing else connects that piece, so the tie carries no current; it
// just gives the piece a voltage. A node not wired to ground at all is left alone (and fails).
function islandTies(elements, mode) {
  const wired = groundSet(elements, mode, true), now = groundSet(elements, mode, false);
  const ties = [], seen = new Set();
  for (const el of elements) {
    for (const n of nodesOf(el)) {
      if (isGround(n) || now.find(n) === now.root || wired.find(n) !== wired.root) continue;
      const piece = now.find(n);
      if (!seen.has(piece)) { seen.add(piece); ties.push(n); }
    }
  }
  return ties;
}

function linearSolve(elements, mode, ties) {
  const nodeIndex = new Map();
  for (const el of elements) for (const n of nodesOf(el)) if (!isGround(n) && !nodeIndex.has(n)) nodeIndex.set(n, nodeIndex.size);
  const isBranch = (el) => el.type === 'V' || el.type === 'OA'
    || (el.type === 'S' && mode[el.id] === 'closed') || (el.type === 'D' && mode[el.id] === 'on');
  const branch = new Map(elements.filter(isBranch).map((el, k) => [el.id, nodeIndex.size + k]));
  const size = nodeIndex.size + branch.size;
  const A = Array.from({ length: size }, () => new Array(size).fill(ZERO));
  const b = new Array(size).fill(ZERO);
  const idx = (n) => (isGround(n) ? -1 : nodeIndex.get(n));
  const addA = (r, c, val) => { if (r >= 0 && c >= 0) A[r][c] = A[r][c].add(Complex.from(val)); };
  const addB = (r, val) => { if (r >= 0) b[r] = b[r].add(Complex.from(val)); };

  for (const el of elements) {
    const a = idx(el.n1), c = idx(el.n2);
    if (el.type === 'R') {
      const G = new Complex(1 / el.value, 0);
      addA(a, a, G); addA(c, c, G); addA(a, c, G.neg()); addA(c, a, G.neg());
    } else if (el.type === 'I') {
      addB(a, -el.value); addB(c, el.value);
    } else if (el.type === 'OA') {
      const k = branch.get(el.id), o = idx(el.out);
      addA(o, k, 1); // the branch current leaves node out into the output pin
      const m = mode[el.id];
      if (m === 'linear') { addA(k, idx(el.plus), 1); addA(k, idx(el.minus), -1); } else { addA(k, o, 1); b[k] = Complex.from(m === 'high' ? el.hi : el.lo); }
    } else if (branch.has(el.id)) {
      const k = branch.get(el.id);
      addA(a, k, 1); addA(c, k, -1); addA(k, a, 1); addA(k, c, -1);
      b[k] = Complex.from(el.type === 'V' ? el.value : el.type === 'D' ? el.vf : 0);
    }
  }
  for (const n of ties) addA(idx(n), idx(n), ONE);

  const x = size > 0 ? gaussianSolve(A, b) : [];
  const v = {};
  for (const el of elements) for (const n of nodesOf(el)) v[n] = isGround(n) ? ZERO : x[nodeIndex.get(n)];

  const i = {}, vd = {};
  for (const el of elements) {
    vd[el.id] = el.type === 'OA' ? v[el.out] : v[el.n1].sub(v[el.n2]);
    if (el.type === 'R') i[el.id] = vd[el.id].div(el.value);
    else if (el.type === 'I') i[el.id] = Complex.from(el.value);
    else i[el.id] = branch.has(el.id) ? x[branch.get(el.id)] : ZERO;
  }
  return { v, i, vd };
}

// The mode an op amp or diode should switch to under this solution, or null if it fits.
// Returns [newMode, how far off] so the worst misfit can go first.
function misfit(el, s, mode) {
  const m = mode[el.id];
  if (el.type === 'D') {
    const i = s.i[el.id].re, over = s.vd[el.id].re - el.vf;
    if (m === 'on' && i <= 1e-12) return ['off', Infinity]; // conducting backwards: drop it first
    if (m === 'off' && over > 1e-9) return ['on', over];
    return null;
  }
  const out = s.v[el.out].re, diff = s.v[el.plus].re - s.v[el.minus].re;
  if (m === 'linear' && out > el.hi + 1e-9) return ['high', out - el.hi];
  if (m === 'linear' && out < el.lo - 1e-9) return ['low', el.lo - out];
  if (m === 'high' && diff < -1e-9) return ['linear', -diff];
  if (m === 'low' && diff > 1e-9) return ['linear', diff];
  return null;
}

export function solve(circuit) {
  const { elements } = circuit;
  const mode = {};
  for (const el of elements) {
    if (!TYPES.has(el.type)) throw new Error(`Unknown element type ${el.type} (${el.id})`);
    if (el.type === 'R' && !(el.value > 0)) throw new Error(`Resistor ${el.id} must be > 0 Ω`);
    if (el.type === 'S') mode[el.id] = el.closed ? 'closed' : 'open';
    if (el.type === 'D') mode[el.id] = 'off'; // diodes start blocking and turn on one at a time
    if (el.type === 'OA') mode[el.id] = 'linear';
  }
  const flipping = elements.filter((el) => el.type === 'D' || el.type === 'OA');
  for (let round = 0; round <= 4 * flipping.length + 4; round++) {
    const s = linearSolve(elements, mode, islandTies(elements, mode));
    let worst = null;
    for (const el of flipping) {
      const f = misfit(el, s, mode);
      if (f && (!worst || f[1] > worst.f[1])) worst = { el, f };
    }
    if (!worst) return { ...s, mode: { ...mode } };
    mode[worst.el.id] = worst.f[0];
  }
  throw new Error(UNSTABLE);
}

export function solveDC(circuit) {
  const s = solve(circuit);
  const re = (rec) => Object.fromEntries(Object.entries(rec).map(([k, z]) => [k, z.re]));
  const v = re(s.v), i = re(s.i), vd = re(s.vd);
  // Round-off: a part that carries nothing can come out as 1e-18 A. A resistor whose voltage
  // is negligible next to the circuit's voltages carries exactly 0, and any other current
  // negligible next to the largest a resistor could carry (biggest voltage / smallest R) is 0.
  const vscale = Math.max(0, ...Object.values(v).map(Math.abs));
  const rs = circuit.elements.filter((e) => e.type === 'R').map((e) => e.value);
  const iscale = rs.length ? vscale / Math.min(...rs) : 0;
  for (const el of circuit.elements) {
    if (el.type === 'R' && Math.abs(vd[el.id]) <= 1e-12 * vscale) { vd[el.id] = 0; i[el.id] = 0; }
    else if (el.type !== 'R' && el.type !== 'I' && Math.abs(i[el.id]) <= 1e-12 * iscale) i[el.id] = 0;
  }
  const p = Object.fromEntries(Object.keys(i).map((k) => [k, vd[k] * i[k]]));
  return { v, i, vd, p, mode: s.mode };
}
