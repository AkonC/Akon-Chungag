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

// A battery, switch, resistor and LED in one loop: battery on the left (+ at the top), the
// switch along the top, the resistor down the right side, and the LED along the bottom
// pointing left (anode on the right). Conventional current runs clockwise.
export function ledLoop({ withSwitch = true } = {}) {
  const L = 85, R = 215, T = 40, B = 160, S0 = 110, S1 = 190; // side labels need ~70 units outside the loop
  const flow = [{ el: 'D1', sign: 1 }];
  const parts = [
    { el: 'V1', draw: 'battery', a: [L, T + 15], b: [L, B - 15], label: 1 },
    { el: 'R1', draw: 'resistor', a: [R, T + 15], b: [R, B - 15], label: -1 },
    { el: 'D1', draw: 'led', a: [S1, B], b: [S0, B], label: 1, text: 'LED' },
  ];
  const wires = [
    { pts: [[R, B - 15], [R, B], [S1, B]], flow },
    { pts: [[S0, B], [L, B], [L, B - 15]], flow },
  ];
  if (withSwitch) {
    parts.push({ el: 'S1', draw: 'switch', a: [S0, T], b: [S1, T], label: 1, text: 'switch' });
    wires.push({ pts: [[L, T + 15], [L, T], [S0, T]], flow }, { pts: [[S1, T], [R, T], [R, T + 15]], flow });
  } else {
    wires.push({ pts: [[L, T + 15], [L, T], [R, T], [R, T + 15]], flow });
  }
  return { w: 300, h: 195, parts, wires };
}
