// Draws a circuit as SVG and animates current as moving dots.
import { formatSI } from './answer.js';

const NS = 'http://www.w3.org/2000/svg';
const MAX_SPEED = 160; // viewBox units per second
const DOT_GAP = 20;
const SYMBOL = 40; // length of the symbol in the middle of a part

export function polylineLength(pts) {
  let len = 0;
  for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  return len;
}

export function pointAt(pts, dist) {
  if (dist <= 0) return [pts[0][0], pts[0][1]];
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
    const seg = Math.hypot(x1 - x0, y1 - y0);
    if (dist <= seg) {
      const t = seg === 0 ? 0 : dist / seg;
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
    }
    dist -= seg;
  }
  const last = pts[pts.length - 1];
  return [last[0], last[1]];
}

export function dotSpeed(amps, scale) {
  const a = Math.abs(amps);
  return a < 1e-9 ? 0 : Math.min(MAX_SPEED, a * scale);
}

function el(tag, attrs = {}, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

// Symbols are drawn along the x axis from 0 to len, then rotated into place.
function drawSymbol(g, draw, len) {
  const s0 = (len - SYMBOL) / 2, s1 = s0 + SYMBOL;
  const wire = { stroke: 'var(--wire, #94a3b8)', 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round' };
  const lead = (x0, x1) => el('line', { x1: x0, y1: 0, x2: x1, y2: 0, ...wire }, g);
  if (draw === 'resistor') {
    lead(0, s0); lead(s1, len);
    const pts = [[s0, 0]];
    for (let k = 0; k < 6; k++) pts.push([s0 + (k + 0.5) * (SYMBOL / 6), k % 2 ? 8 : -8]);
    pts.push([s1, 0]);
    el('polyline', { points: pts.map((p) => p.join(',')).join(' '), ...wire, 'stroke-linejoin': 'round' }, g);
  } else if (draw === 'battery') {
    const mid = len / 2;
    lead(0, mid - 4); lead(mid + 4, len);
    el('line', { x1: mid - 4, y1: -16, x2: mid - 4, y2: 16, ...wire }, g); // long plate: + side (a end)
    el('line', { x1: mid + 4, y1: -8, x2: mid + 4, y2: 8, ...wire, 'stroke-width': 5 }, g);
  } else if (draw === 'isource' || draw === 'bulb') {
    const mid = len / 2, r = 16;
    lead(0, mid - r); lead(mid + r, len);
    el('circle', { cx: mid, cy: 0, r, ...wire }, g);
    if (draw === 'isource') {
      el('line', { x1: mid - 9, y1: 0, x2: mid + 7, y2: 0, ...wire }, g);
      el('polyline', { points: `${mid + 2},-5 ${mid + 9},0 ${mid + 2},5`, ...wire }, g);
    } else {
      el('path', { d: `M${mid - r},0 L${mid - 7},0 q3.5,-12 7,0 q3.5,-12 7,0 L${mid + r},0`, ...wire }, g);
    }
  }
}

function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const UNIT = { R: 'Ω', V: 'V', I: 'A' };

export function createSchematic(container, layout, { dotScale = 8000, maxBulbW = 1 } = {}) {
  const svg = el('svg', {
    viewBox: `0 0 ${layout.w} ${layout.h}`, width: '100%', role: 'img', 'aria-label': 'Circuit diagram',
    class: 'schematic',
  });
  const glows = {}, labels = {};
  const gradId = `glow-${Math.random().toString(36).slice(2, 9)}`;
  const grad = el('radialGradient', { id: gradId }, el('defs', {}, svg));
  el('stop', { offset: '0%', 'stop-color': '#fde047', 'stop-opacity': 0.95 }, grad);
  el('stop', { offset: '100%', 'stop-color': '#fde047', 'stop-opacity': 0 }, grad);
  const glowLayer = el('g', {}, svg);
  const partLayer = el('g', {}, svg);
  const dotLayer = el('g', {}, svg);
  const textLayer = el('g', {}, svg);

  for (const w of layout.wires) {
    el('polyline', {
      points: w.pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: 'var(--wire, #94a3b8)',
      'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
    }, partLayer);
  }

  for (const p of layout.parts) {
    const [ax, ay] = p.a, [bx, by] = p.b;
    const len = Math.hypot(bx - ax, by - ay);
    const ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
    const g = el('g', { transform: `translate(${ax},${ay}) rotate(${ang})` }, partLayer);
    drawSymbol(g, p.draw, len);
    const ux = (bx - ax) / len, uy = (by - ay) / len;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    if (p.draw === 'bulb') {
      glows[p.el] = el('circle', { cx: mx, cy: my, r: 36, fill: `url(#${gradId})`, opacity: 0, class: 'glow' }, glowLayer);
    }
    if (p.draw === 'battery') {
      // '+' beside the long plate, on the side away from the label
      const side = -(p.label === false ? 1 : p.label ?? 1);
      el('text', {
        x: mx - ux * 14 + -uy * side * 18, y: my - uy * 14 + ux * side * 18 + 5,
        'text-anchor': 'middle', class: 'sch-plus', fill: 'var(--accent, #38bdf8)', 'font-size': 16,
      }, textLayer).textContent = '+';
    }
    if (p.label !== false && p.draw !== 'bulb') {
      const side = p.label ?? 1;
      const px = -uy * side, py = ux * side; // perpendicular, scaled by side
      const anchor = px < -0.5 ? 'end' : px > 0.5 ? 'start' : 'middle';
      labels[p.el] = el('text', {
        x: mx + px * 26, y: my + py * 26 + 5, 'text-anchor': anchor, class: 'sch-label', fill: 'var(--text, #f8fafc)',
        'font-size': 14,
      }, textLayer);
    }
  }

  for (const t of layout.terminals ?? []) {
    el('circle', { cx: t.at[0], cy: t.at[1], r: 4, fill: 'var(--wire, #94a3b8)' }, partLayer);
    el('text', { x: t.at[0], y: t.at[1] - 10, 'text-anchor': 'middle', class: 'sch-label', fill: 'var(--text, #f8fafc)', 'font-size': 14 },
      textLayer).textContent = t.text;
  }

  // Each piece of conductor that carries dots: wires, then the parts themselves.
  const pieces = [
    ...layout.wires.map((w) => ({ pts: w.pts, flow: w.flow })),
    ...layout.parts.map((p) => {
      // no dots drawn on top of the symbol itself, only along its leads
      const len = polylineLength([p.a, p.b]);
      return { pts: [p.a, p.b], flow: [{ el: p.el, sign: 1 }], hide: [(len - SYMBOL) / 2 - 3, (len + SYMBOL) / 2 + 3] };
    }),
  ].map((piece) => {
    const length = polylineLength(piece.pts);
    const count = Math.max(1, Math.floor(length / DOT_GAP));
    const dots = Array.from({ length: count }, () => el('circle', { r: 3, fill: 'var(--accent, #38bdf8)', class: 'dot' }, dotLayer));
    return { ...piece, length, gap: length / count, dots, phase: 0, velocity: 0 };
  });

  const place = (piece) => {
    piece.dots.forEach((dot, k) => {
      const d = piece.phase + k * piece.gap;
      const [x, y] = pointAt(piece.pts, d);
      dot.setAttribute('cx', x.toFixed(2));
      dot.setAttribute('cy', y.toFixed(2));
      if (piece.hide) dot.setAttribute('opacity', d > piece.hide[0] && d < piece.hide[1] ? 0 : 1);
    });
  };
  pieces.forEach(place);

  let raf = null, last = null;
  const reduced = prefersReducedMotion();
  const tick = (t) => {
    const dt = last === null ? 0 : Math.min(0.05, (t - last) / 1000);
    last = t;
    for (const piece of pieces) {
      if (!piece.velocity) continue;
      piece.phase = (((piece.phase + piece.velocity * dt) % piece.gap) + piece.gap) % piece.gap;
      place(piece);
    }
    raf = requestAnimationFrame(tick);
  };
  if (!reduced && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(tick);

  container.appendChild(svg);

  return {
    svg,
    update(circuit, solution) {
      for (const e of circuit.elements) {
        if (labels[e.id]) labels[e.id].textContent = formatSI(e.value, UNIT[e.type] ?? '');
      }
      for (const piece of pieces) {
        if (!solution) { piece.velocity = 0; continue; }
        const amps = piece.flow.reduce((sum, f) => sum + f.sign * (solution.i[f.el] ?? 0), 0);
        piece.velocity = Math.sign(amps) * dotSpeed(amps, dotScale);
      }
      for (const [id, glow] of Object.entries(glows)) {
        const p = solution ? solution.p[id] ?? 0 : 0;
        glow.setAttribute('opacity', Math.min(1, Math.max(0, p / maxBulbW)).toFixed(3));
      }
    },
    destroy() {
      if (raf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
      raf = null;
      svg.remove();
    },
  };
}
