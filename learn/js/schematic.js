// Draws a circuit as SVG and animates current as moving dots.
import { formatSI } from './answer.js';
import { Complex } from './complex.js';

const NS = 'http://www.w3.org/2000/svg';
const MAX_SPEED = 160; // viewBox units per second
const DOT_GAP = 20;
const SWING_HZ = 0.5; // AC dots swing back and forth this slowly, whatever the circuit's frequency
const SYMBOL = 40; // length of the symbol in the middle of a part

// Every part symbol the schematic can draw; layoutProblems reports any other name.
export const SYMBOLS = new Set(['resistor', 'battery', 'acsource', 'isource', 'bulb', 'switch', 'led', 'diode', 'zener', 'opamp', 'npn', 'nmos', 'capacitor', 'inductor']);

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

// How far an AC current's dots sit from rest at time t (s): a slowed copy of the current, at its
// own phase, whose fastest moment matches the speed a DC current of that size would give.
export function swingOffset(current, scale, t) {
  const w = 2 * Math.PI * SWING_HZ;
  const amp = dotSpeed(current.abs(), scale) / w;
  return amp === 0 ? 0 : amp * Math.sin(w * t + (current.argDeg() * Math.PI) / 180);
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
  } else if (draw === 'capacitor') {
    const mid = len / 2; // two equal plates, 10 apart
    lead(0, mid - 5); lead(mid + 5, len);
    for (const x of [mid - 5, mid + 5]) el('line', { x1: x, y1: -14, x2: x, y2: 14, ...wire }, g);
  } else if (draw === 'acsource') {
    const mid = len / 2; // a circle; its sine is drawn upright by the caller
    lead(0, mid - 16); lead(mid + 16, len);
    el('circle', { cx: mid, cy: 0, r: 16, ...wire }, g);
  } else if (draw === 'inductor') {
    lead(0, s0); lead(s1, len); // four humps of the coil, each a half circle
    el('path', { d: `M${s0},0 ${'a5,5 0 0 1 10,0 '.repeat(4)}`, ...wire }, g);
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
  } else if (draw === 'switch') {
    lead(0, s0); lead(s1, len);
    el('circle', { cx: s0, cy: 0, r: 3.5, ...wire, fill: 'var(--wire, #94a3b8)' }, g);
    el('circle', { cx: s1, cy: 0, r: 3.5, ...wire }, g);
    // the lever pivots at the left contact: flat when closed, raised when open
    return el('line', { x1: s0, y1: 0, x2: s1, y2: 0, ...wire, class: 'sch-lever' }, g);
  } else if (draw === 'led' || draw === 'diode' || draw === 'zener') {
    const t0 = s0 + 8, t1 = s1 - 8; // triangle from t0 to t1, pointing from a (anode) to b (cathode)
    lead(0, t0); lead(t1, len);
    el('polygon', { points: `${t0},-11 ${t0},11 ${t1},0`, ...wire, 'stroke-linejoin': 'round' }, g);
    if (draw === 'zener') { // the cathode bar with its ends bent, one each way
      el('polyline', { points: `${t1 - 5},-15 ${t1},-11 ${t1},11 ${t1 + 5},15`, ...wire, 'stroke-linejoin': 'round' }, g);
      return null;
    }
    el('line', { x1: t1, y1: -11, x2: t1, y2: 11, ...wire }, g);
    if (draw === 'diode') return null;
    for (const dx of [-2, 6]) { // two little arrows for the light it gives off
      const x = (t0 + t1) / 2 + dx;
      el('polyline', { points: `${x},-14 ${x + 7},-23`, ...wire, 'stroke-width': 1.6 }, g);
      el('polyline', { points: `${x + 2},-23 ${x + 7},-23 ${x + 7},-18`, ...wire, 'stroke-width': 1.6 }, g);
    }
  }
  return null;
}

// An op amp's pins, from its centre: inverting (−) input top left, non-inverting (+) bottom
// left (swapped when flip is set), output on the right.
export function opampPins(part) {
  const [x, y] = part.at;
  const top = [x - 36, y - 14], bottom = [x - 36, y + 14];
  return { minus: part.flip ? bottom : top, plus: part.flip ? top : bottom, out: [x + 36, y] };
}

// An npn transistor's pins, from its centre: base on the left, collector up, emitter down.
export function npnPins(part) {
  const [x, y] = part.at;
  return { b: [x - 30, y], c: [x + 12, y - 32], e: [x + 12, y + 32] };
}

// An n-channel MOSFET's pins, from its centre: gate on the left, drain up, source down.
export function nmosPins(part) {
  const [x, y] = part.at;
  return { g: [x - 30, y], d: [x + 12, y - 32], s: [x + 12, y + 32] };
}

function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const UNIT = { R: 'Ω', V: 'V', I: 'A', C: 'F', L: 'H' };

export function createSchematic(container, layout, { dotScale = 8000, maxBulbW = 1, ledFull = 0.02 } = {}) {
  const svg = el('svg', {
    viewBox: `0 0 ${layout.w} ${layout.h}`, width: '100%', role: 'img', 'aria-label': 'Circuit diagram',
    class: 'schematic',
  });
  const glows = {}, labels = {}, levers = {};
  const gradId = `glow-${Math.random().toString(36).slice(2, 9)}`;
  const defs = el('defs', {}, svg);
  const grads = {};
  const gradFor = (colour) => { // one radial glow per colour, made on first use
    if (!grads[colour]) {
      const id = `${gradId}-${Object.keys(grads).length}`;
      const grad = el('radialGradient', { id }, defs);
      el('stop', { offset: '0%', 'stop-color': colour, 'stop-opacity': 0.95 }, grad);
      el('stop', { offset: '100%', 'stop-color': colour, 'stop-opacity': 0 }, grad);
      grads[colour] = id;
    }
    return grads[colour];
  };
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

  const textAt = (x, y, text, anchor = 'middle') => {
    const t = el('text', { x, y, 'text-anchor': anchor, class: 'sch-label', fill: 'var(--text, #f8fafc)', 'font-size': 14 }, textLayer);
    t.textContent = text;
    return t;
  };

  for (const p of layout.parts) {
    if (p.draw === 'opamp') {
      const [x, y] = p.at, pins = opampPins(p);
      const wire = { stroke: 'var(--wire, #94a3b8)', 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      el('polygon', { points: `${x - 24},${y - 28} ${x - 24},${y + 28} ${x + 26},${y}`, ...wire, fill: 'var(--card, #1e293b)' }, partLayer);
      for (const pin of [pins.minus, pins.plus]) el('line', { x1: pin[0], y1: pin[1], x2: x - 24, y2: pin[1], ...wire }, partLayer);
      el('line', { x1: x + 26, y1: y, x2: pins.out[0], y2: y, ...wire }, partLayer);
      textAt(x - 15, pins.minus[1] + 5, '−');
      textAt(x - 15, pins.plus[1] + 5, '+');
      if (p.label !== false) labels[p.el] = textAt(x, y + 46, p.text ?? p.el);
      continue;
    }
    if (p.draw === 'npn') {
      const [x, y] = p.at, pins = npnPins(p);
      const wire = { stroke: 'var(--wire, #94a3b8)', 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      el('circle', { cx: x + 2, cy: y, r: 21, ...wire, 'stroke-width': 1.6 }, partLayer);
      el('line', { x1: pins.b[0], y1: y, x2: x - 6, y2: y, ...wire }, partLayer); // base lead
      el('line', { x1: x - 6, y1: y - 13, x2: x - 6, y2: y + 13, ...wire, 'stroke-width': 4 }, partLayer); // base bar
      el('polyline', { points: `${x - 6},${y - 6} ${pins.c[0]},${y - 18} ${pins.c[0]},${pins.c[1]}`, ...wire }, partLayer);
      el('polyline', { points: `${x - 6},${y + 6} ${pins.e[0]},${y + 18} ${pins.e[0]},${pins.e[1]}`, ...wire }, partLayer);
      // the emitter arrow points out, the way conventional current leaves
      const [ax, ay] = [x + 6, y + 14];
      el('polygon', { points: `${ax + 6},${ay + 4} ${ax - 4},${ay + 3} ${ax + 1},${ay - 5}`, ...wire, fill: 'var(--wire, #94a3b8)' }, partLayer);
      if (p.label !== false) labels[p.el] = textAt(x + 28, y + 5, p.text ?? p.el, 'start');
      continue;
    }
    if (p.draw === 'nmos') {
      const [x, y] = p.at, pins = nmosPins(p);
      const wire = { stroke: 'var(--wire, #94a3b8)', 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      el('circle', { cx: x + 2, cy: y, r: 21, ...wire, 'stroke-width': 1.6 }, partLayer);
      el('polyline', { points: `${pins.g[0]},${y} ${x - 10},${y} ${x - 10},${y + 12}`, ...wire }, partLayer); // gate lead
      el('line', { x1: x - 10, y1: y - 12, x2: x - 10, y2: y + 12, ...wire }, partLayer); // gate plate
      // the channel: three separate pieces, for a device that is off until the gate turns it on
      for (const cy of [y - 10, y, y + 10]) el('line', { x1: x - 4, y1: cy - 4, x2: x - 4, y2: cy + 4, ...wire, 'stroke-width': 3 }, partLayer);
      el('polyline', { points: `${x - 4},${y - 10} ${pins.d[0]},${y - 10} ${pins.d[0]},${pins.d[1]}`, ...wire }, partLayer);
      el('polyline', { points: `${x - 4},${y + 10} ${pins.s[0]},${y + 10} ${pins.s[0]},${pins.s[1]}`, ...wire }, partLayer);
      el('line', { x1: x - 4, y1: y, x2: pins.s[0], y2: y, ...wire }, partLayer); // body, tied to the source
      el('line', { x1: pins.s[0], y1: y, x2: pins.s[0], y2: y + 10, ...wire }, partLayer);
      // the body arrow points in, toward the channel: an n-channel device
      el('polygon', { points: `${x - 2},${y} ${x + 6},${y - 4} ${x + 6},${y + 4}`, ...wire, fill: 'var(--wire, #94a3b8)' }, partLayer);
      if (p.label !== false) labels[p.el] = textAt(x + 28, y + 5, p.text ?? p.el, 'start');
      continue;
    }
    const [ax, ay] = p.a, [bx, by] = p.b;
    const len = Math.hypot(bx - ax, by - ay);
    const ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
    const g = el('g', { transform: `translate(${ax},${ay}) rotate(${ang})` }, partLayer);
    const lever = drawSymbol(g, p.draw, len);
    if (lever) levers[p.el] = { node: lever, pivot: (len - SYMBOL) / 2 };
    const ux = (bx - ax) / len, uy = (by - ay) / len;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    if (p.draw === 'bulb' || p.draw === 'led') {
      const led = p.draw === 'led';
      // bulbs glow yellow and LEDs red, unless the part names its own glow colour
      const fill = `url(#${gradFor(p.glow ?? (led ? '#f87171' : '#fde047'))})`;
      glows[p.el] = { led, node: el('circle', { cx: mx, cy: my, r: led ? 28 : 36, fill, opacity: 0, class: 'glow' }, glowLayer) };
    }
    if (p.draw === 'acsource') {
      // one cycle of a sine inside the circle, upright whichever way the part runs
      el('path', { d: `M${mx - 10},${my} q5,-12 10,0 t10,0`, stroke: 'var(--wire, #94a3b8)', 'stroke-width': 2, fill: 'none' }, partLayer);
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
      if (['switch', 'led', 'diode', 'zener'].includes(p.draw)) labels[p.el].textContent = p.text ?? p.el;
    }
  }

  for (const [x, y] of layout.grounds ?? []) {
    const wire = { stroke: 'var(--wire, #94a3b8)', 'stroke-width': 2.5, 'stroke-linecap': 'round' };
    el('line', { x1: x, y1: y, x2: x, y2: y + 8, ...wire }, partLayer);
    for (const [dy, half] of [[8, 10], [13, 6], [18, 2]]) el('line', { x1: x - half, y1: y + dy, x2: x + half, y2: y + dy, ...wire }, partLayer);
  }

  for (const [x, y] of layout.junctions ?? []) el('circle', { cx: x, cy: y, r: 4, fill: 'var(--wire, #94a3b8)' }, partLayer);

  for (const t of layout.terminals ?? []) {
    el('circle', { cx: t.at[0], cy: t.at[1], r: 4, fill: 'var(--wire, #94a3b8)' }, partLayer);
    el('text', { x: t.at[0], y: t.at[1] - 10, 'text-anchor': 'middle', class: 'sch-label', fill: 'var(--text, #f8fafc)', 'font-size': 14 },
      textLayer).textContent = t.text;
  }

  // Each piece of conductor that carries dots: wires, then the parts themselves. A part's
  // dots run from a to b; flowSign -1 is for a part drawn against its element's current
  // (a Zener drawn anode to cathode carries current the other way).
  const pieces = [
    ...layout.wires.map((w) => ({ pts: w.pts, flow: w.flow })),
    ...layout.parts.filter((p) => p.draw !== 'opamp' && p.draw !== 'npn' && p.draw !== 'nmos').map((p) => {
      // no dots drawn on top of the symbol itself, only along its leads
      const len = polylineLength([p.a, p.b]);
      return { pts: [p.a, p.b], flow: [{ el: p.el, sign: p.flowSign ?? 1 }], hide: [(len - SYMBOL) / 2 - 3, (len + SYMBOL) / 2 + 3] };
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
      if (piece.ac) {
        const d = swingOffset(piece.ac, dotScale, t / 1000);
        piece.phase = ((d % piece.gap) + piece.gap) % piece.gap;
        place(piece);
        continue;
      }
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
        if (labels[e.id] && UNIT[e.type]) labels[e.id].textContent = formatSI(e.value, UNIT[e.type]);
        if (levers[e.id]) levers[e.id].node.setAttribute('transform', e.closed ? '' : `rotate(-28 ${levers[e.id].pivot} 0)`);
      }
      for (const piece of pieces) {
        piece.ac = null;
        if (!solution) { piece.velocity = 0; continue; }
        if (solution.omega) { // AC: the dots swing with the sum of the piece's phasor currents
          piece.velocity = 0;
          piece.ac = piece.flow.reduce((sum, f) => sum.add(Complex.from(solution.i[f.el] ?? 0).mul(f.sign)), new Complex(0, 0));
          continue;
        }
        const amps = piece.flow.reduce((sum, f) => sum + f.sign * (solution.i[f.el] ?? 0), 0);
        piece.velocity = Math.sign(amps) * dotSpeed(amps, dotScale);
      }
      for (const [id, glow] of Object.entries(glows)) {
        // a bulb glows with its power; an LED with its current
        const level = !solution || solution.omega ? 0 : glow.led ? (solution.i[id] ?? 0) / ledFull : (solution.p[id] ?? 0) / maxBulbW;
        glow.node.setAttribute('opacity', Math.min(1, Math.max(0, level)).toFixed(3));
      }
    },
    destroy() {
      if (raf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
      raf = null;
      svg.remove();
    },
  };
}
