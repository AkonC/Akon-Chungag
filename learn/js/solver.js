// Modified nodal analysis (MNA). Arithmetic is complex throughout so that AC
// elements (capacitors, inductors as impedances) can be added later.
//
// Circuit: { elements: [{ id, type: 'R'|'V'|'I', n1, n2, value }] }
//   V: n1 is the + terminal.  I: the arrow points from n1 to n2.
// For every element, i is the current through it from n1 to n2 and
// vd = v(n1) - v(n2), so vd * i is the power it absorbs.
import { Complex } from './complex.js';

const ZERO = new Complex(0, 0);
const isGround = (n) => n === 'gnd' || n === '0';
const SINGULAR = 'Circuit cannot be solved (floating node or short circuit)';

function gaussianSolve(A, b) {
  const n = b.length;
  for (let col = 0; col < n; col++) {
    let best = col;
    for (let r = col + 1; r < n; r++) if (A[r][col].abs() > A[best][col].abs()) best = r;
    if (A[best][col].abs() < 1e-12) throw new Error(SINGULAR);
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

export function solve(circuit) {
  const { elements } = circuit;
  const nodeIndex = new Map();
  for (const el of elements) {
    for (const n of [el.n1, el.n2]) if (!isGround(n) && !nodeIndex.has(n)) nodeIndex.set(n, nodeIndex.size);
    if (el.type === 'R' && !(el.value > 0)) throw new Error(`Resistor ${el.id} must be > 0 Ω`);
  }
  const sources = elements.filter((el) => el.type === 'V');
  const size = nodeIndex.size + sources.length;
  const A = Array.from({ length: size }, () => new Array(size).fill(ZERO));
  const b = new Array(size).fill(ZERO);
  const idx = (n) => (isGround(n) ? -1 : nodeIndex.get(n));
  const addA = (r, c, val) => { if (r >= 0 && c >= 0) A[r][c] = A[r][c].add(val); };
  const addB = (r, val) => { if (r >= 0) b[r] = b[r].add(val); };

  for (const el of elements) {
    const a = idx(el.n1), c = idx(el.n2);
    if (el.type === 'R') {
      const G = new Complex(1 / el.value, 0);
      addA(a, a, G); addA(c, c, G); addA(a, c, G.neg()); addA(c, a, G.neg());
    } else if (el.type === 'I') {
      addB(a, -el.value); addB(c, el.value);
    } else if (el.type === 'V') {
      const k = nodeIndex.size + sources.indexOf(el);
      addA(a, k, 1); addA(c, k, -1); addA(k, a, 1); addA(k, c, -1);
      b[k] = Complex.from(el.value);
    } else {
      throw new Error(`Unknown element type ${el.type} (${el.id})`);
    }
  }

  const x = size > 0 ? gaussianSolve(A, b) : [];
  const v = {};
  for (const el of elements) for (const n of [el.n1, el.n2]) v[n] = isGround(n) ? ZERO : x[nodeIndex.get(n)];

  const i = {}, vd = {};
  for (const el of elements) {
    vd[el.id] = v[el.n1].sub(v[el.n2]);
    if (el.type === 'R') i[el.id] = vd[el.id].div(el.value);
    else if (el.type === 'I') i[el.id] = Complex.from(el.value);
    else i[el.id] = x[nodeIndex.size + sources.indexOf(el)];
  }
  return { v, i, vd };
}

export function solveDC(circuit) {
  const s = solve(circuit);
  const re = (rec) => Object.fromEntries(Object.entries(rec).map(([k, z]) => [k, z.re]));
  const v = re(s.v), i = re(s.i), vd = re(s.vd);
  const p = Object.fromEntries(Object.keys(i).map((k) => [k, vd[k] * i[k]]));
  return { v, i, vd, p };
}
