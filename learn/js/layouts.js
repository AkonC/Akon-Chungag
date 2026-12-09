// Reusable schematic layouts. Coordinates are SVG viewBox units.

// A single loop: source on the left (+ at the top), load on the right.
// Conventional current runs clockwise: up through the source, right along the
// top wire, down through the load, left along the bottom wire.
export function seriesLoop({ source = 'V1', load = 'R1', loadDraw = 'resistor' } = {}) {
  const L = 85, R = 215, T = 30, B = 150;
  return {
    w: 300,
    h: 180,
    parts: [
      { el: source, draw: 'battery', a: [L, T + 10], b: [L, B - 10], label: 1 },
      { el: load, draw: loadDraw, a: [R, T + 10], b: [R, B - 10], label: -1 },
    ],
    wires: [
      { pts: [[L, T + 10], [L, T], [R, T], [R, T + 10]], flow: [{ el: load, sign: 1 }] },
      { pts: [[R, B - 10], [R, B], [L, B], [L, B - 10]], flow: [{ el: load, sign: 1 }] },
    ],
  };
}
