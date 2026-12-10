// The scene engine: live graphs and diagrams. A lesson's draw() returns a Scene in world
// coordinates; this file maps it onto an SVG. The pure helpers (niceTicks, plot,
// validateScene) have no DOM so the content tests can use them.
//
// Scene = { x: [x0, x1], y: [y0, y1], aspect = 1.5, axes = { x, y } | null, grid = true, shapes }
// Shape tones: accent | right | amber | wrong | muted | ink (default accent; text defaults to ink).
import { formatValue } from './answer.js';

const NS = 'http://www.w3.org/2000/svg';
const TONES = new Set(['accent', 'right', 'amber', 'wrong', 'muted', 'ink']);
const W = 360; // viewBox width
const FAR = 1e6; // a value this large is off any chart a lesson draws

// Ticks at the finest 1-2-5 step that puts at most maxTicks of them inside [lo, hi].
export function niceTicks(lo, hi, maxTicks = 7) {
  const span = hi - lo;
  if (!(span > 0) || !Number.isFinite(span) || maxTicks < 2) return [];
  const first = (step) => Math.ceil(lo / step - 1e-9);
  const last = (step) => Math.floor(hi / step + 1e-9);
  // Start one decade below the step that fits for sure (span / (maxTicks − 1)) and walk up.
  let mag = 10 ** (Math.floor(Math.log10(span / (maxTicks - 1))) - 1);
  let step;
  for (;; mag *= 10) {
    step = [1, 2, 5].map((m) => m * mag).find((s) => last(s) - first(s) + 1 <= maxTicks);
    if (step) break;
  }
  const out = [];
  for (let k = first(step); k <= last(step); k++) out.push(Number((k * step).toFixed(10)));
  return out;
}

// y = f(x) sampled at n + 1 points; null (a break in the line) where f is undefined or off the chart.
export function plot(f, x0, x1, { n = 200, ...style } = {}) {
  const points = [];
  for (let k = 0; k <= n; k++) {
    const x = x0 + ((x1 - x0) * k) / n;
    let y;
    try { y = f(x); } catch { y = NaN; }
    points.push(Number.isFinite(y) && Math.abs(y) <= FAR ? [x, y] : null);
  }
  return { type: 'polyline', points, ...style };
}

const isPt = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const isRange = (r) => Array.isArray(r) && r.length === 2 && r.every(Number.isFinite) && r[0] < r[1];

// Problems with a scene, as readable strings; [] means it can be drawn.
export function validateScene(sc) {
  if (!sc || typeof sc !== 'object') return ['scene is not an object'];
  const bad = [];
  if (!isRange(sc.x)) bad.push('x range');
  if (!isRange(sc.y)) bad.push('y range');
  if (sc.aspect !== undefined && !(sc.aspect > 0)) bad.push('aspect');
  if (!Array.isArray(sc.shapes)) return [...bad, 'shapes'];
  sc.shapes.forEach((s, i) => {
    const where = `shape ${i} (${s?.type})`;
    if (!s || typeof s !== 'object') { bad.push(`shape ${i} is not an object`); return; }
    if (s.tone !== undefined && !TONES.has(s.tone)) bad.push(`${where}: tone ${s.tone}`);
    switch (s.type) {
      case 'line': case 'arrow': case 'rect':
        if (!isPt(s.from) || !isPt(s.to)) bad.push(`${where}: from/to`);
        break;
      case 'polyline':
        if (!Array.isArray(s.points) || s.points.length < 2 || !s.points.every((p) => p === null || isPt(p))) bad.push(`${where}: points`);
        break;
      case 'area':
        if (!Array.isArray(s.points) || s.points.length < 3 || !s.points.every(isPt)) bad.push(`${where}: points`);
        break;
      case 'circle':
        if (!isPt(s.at) || (s.r !== undefined && !(s.r > 0))) bad.push(`${where}: at/r`);
        break;
      case 'text':
        if (!isPt(s.at) || typeof s.text !== 'string' || !s.text.trim()) bad.push(`${where}: at/text`);
        break;
      default:
        bad.push(`${where}: unknown type`);
    }
  });
  return bad;
}

function el(tag, attrs, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null && v !== false) node.setAttribute(k, v);
  if (parent) parent.append(node);
  return node;
}

let clipCount = 0;

export function createScene(parent) {
  const svg = el('svg', { class: 'scene', role: 'img', 'aria-label': 'Interactive graph' }, parent);
  const clipId = `scene-clip-${++clipCount}`;

  function update(sc) {
    svg.replaceChildren();
    const [x0, x1] = sc.x, [y0, y1] = sc.y;
    const H = Math.round(W / (sc.aspect ?? 1.5));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const axes = sc.axes === undefined ? { x: 'x', y: 'y' } : sc.axes;
    const pad = axes ? { l: 34, r: 12, t: 10, b: 22 } : { l: 8, r: 8, t: 8, b: 8 };
    const X0 = pad.l, X1 = W - pad.r, Y0 = pad.t, Y1 = H - pad.b;
    const sx = (x) => X0 + ((x - x0) / (x1 - x0)) * (X1 - X0);
    const sy = (y) => Y1 - ((y - y0) / (y1 - y0)) * (Y1 - Y0);
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

    const defs = el('defs', {}, svg);
    el('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0 }, el('clipPath', { id: clipId }, defs));

    if (axes) {
      const xt = niceTicks(x0, x1, 7), yt = niceTicks(y0, y1, 5);
      if (sc.grid !== false) {
        for (const t of xt) el('line', { class: 'grid', x1: sx(t), y1: Y0, x2: sx(t), y2: Y1 }, svg);
        for (const t of yt) el('line', { class: 'grid', x1: X0, y1: sy(t), x2: X1, y2: sy(t) }, svg);
      }
      const ax = sy(clamp(0, y0, y1)), ay = sx(clamp(0, x0, x1));
      el('line', { class: 'axis', x1: X0, y1: ax, x2: X1, y2: ax }, svg);
      el('line', { class: 'axis', x1: ay, y1: Y0, x2: ay, y2: Y1 }, svg);
      for (const t of xt) el('text', { class: 'tick', x: sx(t), y: Y1 + 16, 'text-anchor': 'middle' }, svg).textContent = formatValue(t);
      for (const t of yt) el('text', { class: 'tick', x: X0 - 4, y: sy(t) + 4, 'text-anchor': 'end' }, svg).textContent = formatValue(t);
      if (axes.x) el('text', { class: 'axis-label', x: X1 - 2, y: ax - 6, 'text-anchor': 'end' }, svg).textContent = axes.x;
      if (axes.y) el('text', { class: 'axis-label', x: ay + 6, y: Y0 + 12 }, svg).textContent = axes.y;
    }

    const g = el('g', { 'clip-path': `url(#${clipId})` }, svg);
    const labels = [];
    for (const s of sc.shapes) {
      const cls = (base) => `${base} s-${s.tone ?? (s.type === 'text' ? 'ink' : 'accent')}`;
      const stroke = { 'stroke-width': s.width ?? 2.5, 'stroke-dasharray': s.dash ? '6 5' : undefined };
      if (s.type === 'line') {
        el('line', { class: cls('ln'), x1: sx(s.from[0]), y1: sy(s.from[1]), x2: sx(s.to[0]), y2: sy(s.to[1]), ...stroke }, g);
      } else if (s.type === 'polyline') {
        let d = '', pen = false;
        for (const p of s.points) {
          if (!p) { pen = false; continue; }
          d += `${pen ? 'L' : 'M'}${sx(p[0]).toFixed(2)} ${sy(p[1]).toFixed(2)}`;
          pen = true;
        }
        if (d) el('path', { class: cls('ln'), d, ...stroke }, g);
      } else if (s.type === 'area') {
        el('polygon', { class: cls('area'), points: s.points.map((p) => `${sx(p[0]).toFixed(2)},${sy(p[1]).toFixed(2)}`).join(' ') }, g);
      } else if (s.type === 'rect') {
        const ax0 = sx(Math.min(s.from[0], s.to[0])), ax1 = sx(Math.max(s.from[0], s.to[0]));
        const ay0 = sy(Math.max(s.from[1], s.to[1])), ay1 = sy(Math.min(s.from[1], s.to[1]));
        el('rect', { class: cls('area'), x: ax0, y: ay0, width: ax1 - ax0, height: ay1 - ay0 }, g);
      } else if (s.type === 'circle') {
        el('circle', { class: cls(s.hollow ? 'dot hollow' : 'dot'), cx: sx(s.at[0]), cy: sy(s.at[1]), r: s.r ?? 5 }, g);
      } else if (s.type === 'arrow') {
        const ax0 = sx(s.from[0]), ay0 = sy(s.from[1]), ax1 = sx(s.to[0]), ay1 = sy(s.to[1]);
        const len = Math.hypot(ax1 - ax0, ay1 - ay0);
        if (len < 1) continue; // a zero vector draws nothing
        const ux = (ax1 - ax0) / len, uy = (ay1 - ay0) / len, head = Math.min(10, len);
        const bx = ax1 - ux * head, by = ay1 - uy * head;
        el('line', { class: cls('ln'), x1: ax0, y1: ay0, x2: bx, y2: by, ...stroke }, g);
        el('polygon', { class: cls('head'), points: `${ax1},${ay1} ${bx - uy * 5},${by + ux * 5} ${bx + uy * 5},${by - ux * 5}` }, g);
      } else if (s.type === 'text') {
        labels.push(s); // drawn last and unclipped, so a label near the edge stays readable
      }
    }
    for (const s of labels) {
      el('text', {
        class: `lbl s-${s.tone ?? 'ink'}`, x: sx(s.at[0]), y: sy(s.at[1]), dx: s.dx, dy: s.dy,
        'text-anchor': s.anchor ?? 'start',
      }, svg).textContent = s.text;
    }
  }

  return { update, destroy: () => svg.remove() };
}
