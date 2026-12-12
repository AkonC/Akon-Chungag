// The logic engine: combinational gates with tappable inputs and lamp outputs. The pure
// helpers (evaluate, validateLogic, truthTable, truthTableHTML) have no DOM so the content
// tests can use them; createLogic draws a circuit as SVG.
//
// LogicCircuit = {
//   inputs:  [{ id, label?, value?: boolean, at: [col, row] }],
//   gates:   [{ id, type, in: [signal id, ...], at: [col, row], bend?: [col | null per input] }],
//   outputs: [{ id, from: signal id, label?, at: [col, row], bend?: col }],
//   names?: boolean,  // print each gate's name under it (default true)
//   sequential?: true // a circuit with memory: feedback loops and D flip-flops allowed
// }
// In a sequential circuit a gate may also have `init` (its value at power-up, 0 or 1) and
// `loop` (a row per input, or null: the channel a feedback wire runs along). A 'dff' gate
// is a rising-edge D flip-flop with in: [D, CLK]; its clock must be an input.
// A signal is an input or a gate; every id (inputs, gates, outputs) is distinct. A wire runs
// right from its source, turns vertical, then runs into its pin; `bend` sets the column where
// it turns (default: just before the pin), for layouts where the default would overlap.
// state maps every id to 0 or 1.

export const GATES = ['and', 'or', 'not', 'nand', 'nor', 'xor'];
const PINS = { and: [2, 3], or: [2, 3], nand: [2, 3], nor: [2, 3], xor: [2, 2], not: [1, 1], dff: [2, 2] };

function gateFn(type, ins) {
  const all = ins.every((v) => v === 1), any = ins.some((v) => v === 1);
  switch (type) {
    case 'and': return all ? 1 : 0;
    case 'or': return any ? 1 : 0;
    case 'nand': return all ? 0 : 1;
    case 'nor': return any ? 0 : 1;
    case 'xor': return ins[0] ^ ins[1];
    case 'not': return ins[0] ? 0 : 1;
    default: throw new Error(`unknown gate type ${type}`);
  }
}

// Every signal's value. An input takes ctrl[id] when that is a boolean, else its start value.
// A sequential circuit settles from `prev`, the state before this change (null at power-up).
export function evaluate(circuit, ctrl = {}, prev = null) {
  const state = {};
  const gates = new Map(circuit.gates.map((g) => [g.id, g]));
  for (const i of circuit.inputs) state[i.id] = (typeof ctrl[i.id] === 'boolean' ? ctrl[i.id] : Boolean(i.value)) ? 1 : 0;
  if (circuit.sequential) return settle(circuit, state, prev);
  const visiting = new Set();
  const get = (id) => {
    if (Object.hasOwn(state, id)) return state[id];
    const g = gates.get(id);
    if (!g) throw new Error(`unknown signal ${id}`);
    if (visiting.has(id)) throw new Error(`loop at ${id}`);
    visiting.add(id);
    const v = gateFn(g.type, g.in.map(get));
    visiting.delete(id);
    state[id] = v;
    return v;
  };
  for (const g of circuit.gates) get(g.id);
  for (const o of circuit.outputs) state[o.id] = get(o.from);
  return state;
}

// A circuit with memory. Every gate starts from its previous value (or its init); a flip-flop
// takes the D it saw before a rising clock edge and otherwise holds. Then the other gates are
// re-evaluated in order until nothing changes, like a real circuit settling after a change.
function settle(circuit, state, prev) {
  const was = (id) => (prev && (prev[id] === 0 || prev[id] === 1) ? prev[id] : null);
  for (const g of circuit.gates) state[g.id] = was(g.id) ?? (g.init === 1 ? 1 : 0);
  for (const g of circuit.gates) {
    if (g.type !== 'dff') continue;
    const [d, clk] = g.in;
    if (was(clk) === 0 && state[clk] === 1) state[g.id] = was(d) ?? 0;
  }
  const logic = circuit.gates.filter((g) => g.type !== 'dff');
  for (let pass = 0; pass < 2 * circuit.gates.length + 2; pass++) {
    let changed = false;
    for (const g of logic) {
      const v = gateFn(g.type, g.in.map((sig) => state[sig]));
      if (v !== state[g.id]) { state[g.id] = v; changed = true; }
    }
    if (!changed) {
      for (const o of circuit.outputs) state[o.id] = state[o.from];
      return state;
    }
  }
  throw new Error('no stable state: the feedback keeps changing');
}

const isPt = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);

// Problems with a circuit, as readable strings; [] means it can be evaluated and drawn.
export function validateLogic(c) {
  if (!c || typeof c !== 'object') return ['circuit is not an object'];
  const bad = [];
  for (const k of ['inputs', 'gates', 'outputs']) if (!Array.isArray(c[k])) bad.push(`no ${k} list`);
  if (bad.length) return bad;
  const ids = new Set();
  for (const it of [...c.inputs, ...c.gates, ...c.outputs]) {
    if (!it || typeof it.id !== 'string' || !it.id) { bad.push('an item has no id'); continue; }
    if (ids.has(it.id)) bad.push(`duplicate id ${it.id}`);
    ids.add(it.id);
    if (!isPt(it.at)) bad.push(`${it.id}: at`);
    if (it.label !== undefined && (typeof it.label !== 'string' || !it.label.trim())) bad.push(`${it.id}: label`);
  }
  const signals = new Set([...c.inputs, ...c.gates].map((x) => x?.id));
  const memory = [];
  for (const g of c.gates) {
    if (!PINS[g.type]) { bad.push(`${g.id}: unknown type ${g.type}`); continue; }
    const n = Array.isArray(g.in) ? g.in.length : 0;
    const [lo, hi] = PINS[g.type];
    if (n < lo || n > hi) bad.push(`${g.id}: ${g.type} takes ${lo === hi ? lo : `${lo}–${hi}`} inputs, has ${n}`);
    for (const s of g.in ?? []) if (!signals.has(s)) bad.push(`${g.id}: unknown signal ${s}`);
    if (g.bend !== undefined && !(Array.isArray(g.bend) && g.bend.length === n && g.bend.every((b) => b === null || Number.isFinite(b)))) {
      bad.push(`${g.id}: bend needs one column (or null) per input`);
    }
    if (g.type === 'dff' && n === 2 && !c.inputs.some((i) => i?.id === g.in[1])) bad.push(`${g.id}: a flip-flop's clock must be an input`);
    // memory-only fields: reported after the evaluation below, which they don't stop
    if (g.type === 'dff' && !c.sequential) memory.push(`${g.id}: a dff needs sequential: true`);
    if (g.init !== undefined && (!c.sequential || (g.init !== 0 && g.init !== 1))) memory.push(`${g.id}: init must be 0 or 1, in a sequential circuit`);
    if (g.loop !== undefined && (!c.sequential || !(Array.isArray(g.loop) && g.loop.length === n && g.loop.every((r) => r === null || Number.isFinite(r))))) {
      memory.push(`${g.id}: loop needs one row (or null) per input, in a sequential circuit`);
    }
  }
  for (const o of c.outputs) {
    if (!signals.has(o.from)) bad.push(`${o.id}: unknown signal ${o.from}`);
    if (o.bend !== undefined && !Number.isFinite(o.bend)) bad.push(`${o.id}: bend`);
  }
  if (!bad.length) {
    try { evaluate(c, {}); } catch (e) { bad.push(e.message); }
  }
  return [...bad, ...memory];
}

// The inputs as toggle controls, so sweeps and start values work as for any sim.
export const logicControls = (c) =>
  c.inputs.map((i) => ({ type: 'toggle', id: i.id, label: i.label ?? i.id, value: Boolean(i.value) }));

// All 2ⁿ input rows in counting order (first input is the most significant bit), each
// followed by the outputs.
export function truthTable(c) {
  const ins = c.inputs, outs = c.outputs;
  const cols = [
    ...ins.map((i) => ({ id: i.id, label: i.label ?? i.id, kind: 'in' })),
    ...outs.map((o) => ({ id: o.id, label: o.label ?? o.id, kind: 'out' })),
  ];
  const rows = [];
  for (let k = 0; k < 2 ** ins.length; k++) {
    const bits = ins.map((_, j) => (k >> (ins.length - 1 - j)) & 1);
    const st = evaluate(c, Object.fromEntries(ins.map((i, j) => [i.id, bits[j] === 1])));
    rows.push([...bits, ...outs.map((o) => st[o.id])]);
  }
  return { cols, rows };
}

// The truth-table row that the inputs in `state` select.
export const tableRow = (c, state) => c.inputs.reduce((k, i) => 2 * k + state[i.id], 0);

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

// The table as HTML. Row nowRow is highlighted; columns listed in hide show '?'.
export function truthTableHTML(table, nowRow = -1, { hide = [] } = {}) {
  const cell = (tag, col, text) => `<${tag}${col.kind === 'out' ? ' class="out"' : ''}>${text}</${tag}>`;
  const head = `<thead><tr>${table.cols.map((c) => cell('th', c, esc(c.label))).join('')}</tr></thead>`;
  const body = table.rows.map((r, k) => `<tr${k === nowRow ? ' class="now"' : ''}>${
    r.map((v, j) => cell('td', table.cols[j], hide.includes(table.cols[j].id) ? '?' : v)).join('')}</tr>`).join('');
  return `<table class="truth">${head}<tbody>${body}</tbody></table>`;
}

// ---- Drawing ----

const NS = 'http://www.w3.org/2000/svg';
const X = (col) => 52 + 84 * col;
const Y = (row) => 34 + 52 * row;
const BUBBLE = new Set(['not', 'nand', 'nor']);
const PIN_OFFSETS = { 1: [0], 2: [-9, 9], 3: [-12, 0, 12] };
// Where each body ends on the right (before any bubble), in gate-local units.
const FRONT = { and: 15, nand: 15, or: 20, nor: 20, xor: 20, not: 12, dff: 16 };
const BODY = {
  and: 'M-20 -15 H0 A15 15 0 0 1 0 15 H-20 Z',
  or: 'M-20 -15 Q-8 0 -20 15 Q8 15 20 0 Q8 -15 -20 -15 Z',
  not: 'M-16 -13 L12 0 L-16 13 Z',
};
BODY.nand = BODY.and; BODY.nor = BODY.or; BODY.xor = BODY.or;
BODY.dff = 'M-20 -18 H16 V18 H-20 Z'; // a box, with D, a clock triangle and Q marked on it
const NAME = { dff: 'D FF' };
const outX = (g) => X(g.at[0]) + (BUBBLE.has(g.type) ? 30 : 24);

// Every wire as a polyline in viewBox units: right from its source, vertical at the bend,
// then right into its pin (or one straight segment when source and pin share a row).
// In a sequential circuit a wire whose source is right of its pin is feedback: it goes right
// 8, along a channel (the gate's `loop` row, else just off the midpoint), back left to just
// before the pin (or its `bend` column), and into the pin.
export function wireRoutes(c) {
  const gates = new Map(c.gates.map((g) => [g.id, g]));
  const inputs = new Map(c.inputs.map((i) => [i.id, i]));
  const source = (sig) => (inputs.has(sig)
    ? [X(inputs.get(sig).at[0]) + 18, Y(inputs.get(sig).at[1])]
    : [outX(gates.get(sig)), Y(gates.get(sig).at[1])]);
  const ends = [];
  for (const g of c.gates) {
    const offs = PIN_OFFSETS[g.in.length];
    g.in.forEach((sig, k) => ends.push({ sig, to: [X(g.at[0]) - 28, Y(g.at[1]) + offs[k]], k, bend: g.bend?.[k], loop: g.loop?.[k] }));
  }
  for (const o of c.outputs) ends.push({ sig: o.from, to: [X(o.at[0]) - 13, Y(o.at[1])], k: 0, bend: o.bend });
  return ends.map(({ sig, to: [dx, dy], k, bend, loop }) => {
    const [sx, sy] = source(sig);
    if (c.sequential && sx + 6 > dx) {
      // feedback going up turns back further left, so two crossing loops don't overlap
      const up = sy > dy;
      const cy = Number.isFinite(loop) ? Y(loop) : (sy + dy) / 2 + (up ? 5 : -5);
      const px = Number.isFinite(bend) ? X(bend) : dx - 10 - 8 * k - (up ? 8 : 0);
      return { sig, points: [[sx, sy], [sx + 8, sy], [sx + 8, cy], [px, cy], [px, dy], [dx, dy]] };
    }
    if (Math.abs(dy - sy) < 0.5) return { sig, points: [[sx, sy], [dx, sy]] };
    const mx = Math.max(Number.isFinite(bend) ? X(bend) : dx - 10 - 8 * k, sx + 6);
    return { sig, points: [[sx, sy], [mx, sy], [mx, dy], [dx, dy]] };
  });
}

// Where one signal's wires split three or more ways: the points that get a junction dot.
// Wires of different signals that cross get none.
export function junctions(routes) {
  const dots = [], seen = new Set();
  const bySig = new Map();
  for (const r of routes) {
    if (!bySig.has(r.sig)) bySig.set(r.sig, []);
    for (let k = 1; k < r.points.length; k++) bySig.get(r.sig).push([r.points[k - 1], r.points[k]]);
  }
  for (const r of routes) {
    for (const [px, py] of r.points.slice(1, -1)) {
      const dirs = new Set();
      for (const [[x1, y1], [x2, y2]] of bySig.get(r.sig)) {
        if (Math.abs(y1 - y2) < 0.5 && Math.abs(py - y1) < 0.5 && Math.min(x1, x2) - 0.5 <= px && px <= Math.max(x1, x2) + 0.5) {
          if (Math.max(x1, x2) > px + 0.5) dirs.add('R');
          if (Math.min(x1, x2) < px - 0.5) dirs.add('L');
        } else if (Math.abs(x1 - x2) < 0.5 && Math.abs(px - x1) < 0.5 && Math.min(y1, y2) - 0.5 <= py && py <= Math.max(y1, y2) + 0.5) {
          if (Math.max(y1, y2) > py + 0.5) dirs.add('D');
          if (Math.min(y1, y2) < py - 0.5) dirs.add('U');
        }
      }
      const key = `${r.sig}@${px.toFixed(1)},${py.toFixed(1)}`;
      if (dirs.size >= 3 && !seen.has(key)) { seen.add(key); dots.push({ sig: r.sig, at: [px, py] }); }
    }
  }
  return dots;
}

function el(tag, attrs, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) node.setAttribute(k, v);
  if (parent) parent.append(node);
  return node;
}

export function createLogic(parent, { onFlip = () => {} } = {}) {
  const svg = el('svg', { class: 'logic', role: 'group', 'aria-label': 'Logic circuit' }, parent);
  let built = null;
  let parts = []; // [{ sig, node, kind }] updated on every change

  function build(c) {
    svg.replaceChildren();
    parts = [];
    const items = [...c.inputs, ...c.gates, ...c.outputs];
    const W = Math.max(360, X(Math.max(...items.map((i) => i.at[0]))) + 60);
    const H = Y(Math.max(...items.map((i) => i.at[1]))) + 34;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const wireLayer = el('g', {}, svg); // wires first, so gate bodies and pads sit on top
    for (const w of wireRoutes(c)) {
      const d = w.points.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
      parts.push({ sig: w.sig, kind: 'wire', node: el('path', { class: 'lg-wire', d }, wireLayer) });
    }
    for (const j of junctions(wireRoutes(c))) {
      parts.push({ sig: j.sig, kind: 'wire', node: el('circle', { class: 'lg-dot', cx: j.at[0], cy: j.at[1], r: 3.5 }, wireLayer) });
    }

    for (const g of c.gates) {
      const gx = X(g.at[0]), gy = Y(g.at[1]);
      const grp = el('g', { class: 'lg-gate', transform: `translate(${gx} ${gy})` }, svg);
      const offs = PIN_OFFSETS[g.in.length];
      g.in.forEach((sig, k) => parts.push({ sig, kind: 'wire', node: el('path', { class: 'lg-wire', d: `M-28 ${offs[k]} H-12` }, grp) }));
      const front = FRONT[g.type];
      const tail = BUBBLE.has(g.type) ? front + 8 : front;
      parts.push({ sig: g.id, kind: 'wire', node: el('path', { class: 'lg-wire', d: `M${tail} 0 H${outX(g) - gx}` }, grp) });
      el('path', { class: 'lg-body', d: BODY[g.type] }, grp);
      if (g.type === 'xor') el('path', { class: 'lg-body lg-back', d: 'M-26 -15 Q-14 0 -26 15' }, grp);
      if (BUBBLE.has(g.type)) el('circle', { class: 'lg-body', cx: front + 4, cy: 0, r: 4 }, grp);
      if (g.type === 'dff') {
        el('path', { class: 'lg-body lg-back', d: 'M-20 3 L-12 9 L-20 15' }, grp); // the clock input
        el('text', { class: 'lg-pin', x: -16, y: -5 }, grp).textContent = 'D';
        el('text', { class: 'lg-pin', x: 12, y: 4, 'text-anchor': 'end' }, grp).textContent = 'Q';
      }
      if (c.names !== false) el('text', { class: 'lg-name', x: 0, y: g.type === 'dff' ? 31 : 28, 'text-anchor': 'middle' }, grp).textContent = NAME[g.type] ?? g.type.toUpperCase();
      const val = el('text', { class: 'lg-val', x: outX(g) - gx + 3, y: -5 }, grp);
      parts.push({ sig: g.id, kind: 'val', node: val });
    }

    for (const i of c.inputs) {
      const ix = X(i.at[0]), iy = Y(i.at[1]);
      const pad = el('g', { class: 'lg-pad', role: 'button', tabindex: '0', 'data-input': i.id, transform: `translate(${ix} ${iy})` }, svg);
      el('rect', { class: 'lg-hit', x: -26, y: -22, width: 52, height: 44 }, pad); // a bigger target for fingers
      el('rect', { class: 'lg-face', x: -18, y: -16, width: 36, height: 32, rx: 7 }, pad);
      const txt = el('text', { class: 'lg-pad-val', x: 0, y: 6, 'text-anchor': 'middle' }, pad);
      el('text', { class: 'lg-label', x: -24, y: 5, 'text-anchor': 'end' }, pad).textContent = i.label ?? i.id;
      pad.addEventListener('click', () => onFlip(i.id));
      pad.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onFlip(i.id); }
      });
      parts.push({ sig: i.id, kind: 'pad', node: pad, txt, label: i.label ?? i.id });
    }

    for (const o of c.outputs) {
      const ox = X(o.at[0]), oy = Y(o.at[1]);
      const lamp = el('g', { class: 'lg-lamp', role: 'img', 'data-output': o.id, transform: `translate(${ox} ${oy})` }, svg);
      el('circle', { r: 13 }, lamp);
      const txt = el('text', { class: 'lg-lamp-val', x: 0, y: 5, 'text-anchor': 'middle' }, lamp);
      el('text', { class: 'lg-label', x: 19, y: 5 }, lamp).textContent = o.label ?? o.id;
      parts.push({ sig: o.id, kind: 'lamp', node: lamp, txt, label: o.label ?? o.id });
    }
    built = c;
  }

  function update(c, state) {
    if (c !== built) build(c);
    for (const p of parts) {
      const v = state?.[p.sig] === 1 ? 1 : 0;
      p.node.classList.toggle('on', v === 1);
      if (p.kind === 'val') p.node.textContent = String(v);
      if (p.kind === 'pad') {
        p.txt.textContent = String(v);
        p.node.setAttribute('aria-pressed', String(v === 1));
        p.node.setAttribute('aria-label', `${p.label} = ${v}, tap to switch`);
      }
      if (p.kind === 'lamp') {
        p.txt.textContent = String(v);
        p.node.setAttribute('aria-label', `${p.label} = ${v}`);
      }
    }
  }

  return { update, destroy: () => svg.remove() };
}
