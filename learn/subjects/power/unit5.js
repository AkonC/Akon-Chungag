// Power Electronics, Unit 5: thermal design. Thermal resistances in series from the junction to
// the air, picking a heatsink from a catalogue, and how a hot enclosure cuts the current a
// MOSFET may carry.
import { formatValue } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const FSD = 'Fiore, Semiconductor Devices: Theory and Application';
const FSD86 = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/08%3A_BJT_Class_A_Power_Amplifiers/8.6%3A_Heat_Sinks';
const MODEL = 'Kuphaldt, Modular Electronics Learning Project';
const THERMAL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_thermal.pdf';
const QSWITCH = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_qswitch.pdf';

// ---- the formulas ----
// Heat flows junction → case → heatsink → air; each step adds P·θ to the temperature below it.
export function junction(P, Ta, [jc, cs, sa]) {
  const Ts = Ta + P * sa;
  const Tc = Ts + P * cs;
  return { Tj: Tc + P * jc, Tc, Ts };
}
// The largest heatsink θ that keeps the junction at or below TjMax. Negative: no heatsink can.
export const sinkNeeded = (P, TjMax, Ta, jc, cs) => (TjMax - Ta) / P - jc - cs;
export const maxPower = (TjMax, Ta, total) => (TjMax - Ta) / total;
export const conduction = (I, rds) => I * I * rds;
// Our example heatsink catalogue, smallest (highest θ) first.
export const SINKS = [
  { name: '#1', theta: 9 },
  { name: '#2', theta: 6.5 },
  { name: '#3', theta: 4.2 },
  { name: '#4', theta: 2.6 },
  { name: '#5', theta: 1.2 },
];
const degC = (x) => formatValue(x, '°C');
const cw = (x) => formatValue(x, '°C/W');
const watts = (x) => formatValue(x, 'W');

// ---- Lesson 1: thermal resistance ----
const JC = 1.2, CS = 0.4, TA1 = 25, LIMIT1 = 125;
const TOP = 200; // bars taller than this are cut at the top of the chart
function ladderScene(P, sa, limit) {
  const t = junction(P, TA1, [JC, CS, sa]);
  const bars = [
    { x: 1.25, T: t.Tj, name: 'junction', tone: 'amber' },
    { x: 3.75, T: t.Tc, name: 'case', tone: 'accent' },
    { x: 6.25, T: t.Ts, name: 'heatsink', tone: 'accent' },
    { x: 8.75, T: TA1, name: 'air', tone: 'muted' },
  ];
  const shapes = [{ type: 'line', from: [0.2, 0], to: [9.8, 0], tone: 'muted', width: 1.5 }];
  if (limit) {
    shapes.push({ type: 'line', from: [0.2, limit], to: [9.8, limit], tone: 'wrong', dash: true, width: 1.5 });
    shapes.push({ type: 'text', at: [9.8, limit + 7], text: `limit ${degC(limit)}`, anchor: 'end', tone: 'wrong' });
  }
  for (const b of bars) {
    const h = Math.min(TOP, b.T);
    shapes.push({ type: 'rect', from: [b.x - 0.7, 0], to: [b.x + 0.7, h], tone: b.tone });
    shapes.push({ type: 'text', at: [b.x, h + 7], text: degC(b.T), anchor: 'middle', tone: 'ink' });
    shapes.push({ type: 'text', at: [b.x, -22], text: b.name, anchor: 'middle', tone: 'muted' });
  }
  for (const [x, name] of [[2.5, 'θjc'], [5, 'θcs'], [7.5, 'θsa']]) {
    shapes.push({ type: 'text', at: [x, -42], text: name, anchor: 'middle', tone: 'muted' });
  }
  return { x: [0, 10], y: [-50, TOP + 18], axes: null, shapes };
}
const ladderSim = (readouts) => ({
  kind: 'scene',
  controls: [
    { id: 'P', label: 'Power P', min: 0, max: 30, step: 1, value: 10, unit: 'W' },
    { id: 'sa', label: 'Heatsink θ_sa', min: 0.5, max: 10, step: 0.5, value: 10, unit: '°C/W' },
  ],
  compute: (c) => junction(c.P, TA1, [JC, CS, c.sa]),
  draw: (c) => ladderScene(c.P, c.sa, LIMIT1),
  ...(readouts ? {
    readouts: [
      { label: 'T_j', unit: '°C', get: (s) => s.Tj },
      { label: 'T_c', unit: '°C', get: (s) => s.Tc },
      { label: 'T_s', unit: '°C', get: (s) => s.Ts },
    ],
  } : {}),
});
// The largest θ_sa on the slider's 0.5 °C/W grid that keeps T_j ≤ 125 °C at P.
const largestSa = (P) => Math.floor(sinkNeeded(P, LIMIT1, TA1, JC, CS) / 0.5 + 1e-9) * 0.5;

const resistance = {
  id: 'power-u5-l1',
  title: 'Thermal resistance',
  sources: [
    { title: FSD, where: '§8.6 Heat Sinks, §8.6.1 Thermal Resistance (θ in °C/W; temperature acts like voltage and power like current; θjc, θcs and θsa in series; P_D = ΔT/θ_total)', url: FSD86 },
    { title: `${MODEL}: Thermal Management`, where: '§3.3 Heat transfer and thermal resistance', url: THERMAL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Every watt a power device wastes becomes heat at its <b>junction</b>, and that heat has to flow out: through the <b>case</b>, into the <b>heatsink</b>, and away into the <b>air</b>. Each step resists the flow with a <b>thermal resistance</b> θ in °C/W. It works like Ohm’s law with temperature in place of voltage and power in place of current: a step with θ = 2 °C/W carrying 10 W is 20 °C hotter on its hot side. The three steps are in series, so <b>T<sub>j</sub> = T<sub>a</sub> + P × (θ<sub>jc</sub> + θ<sub>cs</sub> + θ<sub>sa</sub>)</b>.',
      figure: { kind: 'scene', draw: () => ladderScene(10, 4) },
    },
    {
      type: 'sim',
      text: 'Our example part has θ<sub>jc</sub> = 1.2 °C/W and θ<sub>cs</sub> = 0.4 °C/W, in 25 °C air, and its junction must stay at or below 125 °C. It will dissipate <b>20 W</b>. Find the <b>largest</b> θ<sub>sa</sub> (the smallest, cheapest heatsink) that still keeps it safe.',
      sim: ladderSim(true),
      goal: {
        check: (s, c) => c.P === 20 && s.Tj <= LIMIT1 + 1e-9 && Math.abs(c.sa - largestSa(20)) < 1e-9,
        done: 'At 20 W the budget is (125 − 25) / 20 = 5 °C/W in total. The part and its mounting use 1.6, which leaves 3.4 °C/W for the heatsink, so 3 °C/W is the largest step that works: T<sub>j</sub> = 117 °C.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ P: pick(rng, [6, 18, 25]), sa: pick(rng, [2.5, 4, 7]), ta: pick(rng, [30, 35]) }),
      text: (v) => `A part with θ<sub>jc</sub> = 1.2 °C/W and θ<sub>cs</sub> = 0.4 °C/W sits on a ${cw(v.sa)} heatsink in ${degC(v.ta)} air. It dissipates ${watts(v.P)}. What is its junction temperature?`,
      unit: '°C',
      answer: (v) => junction(v.P, v.ta, [JC, CS, v.sa]).Tj,
      hint: 'Add the three θs, multiply by P, then add the air temperature.',
      solution: (v) => [`θ total = 1.2 + 0.4 + ${v.sa} = ${cw(JC + CS + v.sa)}.`, `T<sub>j</sub> = ${degC(v.ta)} + ${v.P} W × ${cw(JC + CS + v.sa)} = <b>${degC(junction(v.P, v.ta, [JC, CS, v.sa]).Tj)}</b>.`],
    },
    {
      type: 'choice',
      text: 'Of θ<sub>jc</sub>, θ<sub>cs</sub> and θ<sub>sa</sub>, which one does the circuit designer have the most say over?',
      options: ['θ<sub>sa</sub>: you choose the heatsink', 'θ<sub>jc</sub>: you choose the junction', 'θ<sub>cs</sub>: it is set by the air', 'None: all three come from the part’s datasheet'],
      answer: 0,
      hint: 'Which of the three is a part you buy separately?',
      why: 'θ<sub>jc</sub> is built into the part by its maker. θ<sub>cs</sub> depends on the case style and what goes between case and heatsink, so you have a little say. θ<sub>sa</sub> is whichever heatsink you pick, so it is the one you design.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ tc: pick(rng, [68, 82, 95]), P: pick(rng, [12, 18, 24]), jc: pick(rng, [0.8, 1.2, 2]) }),
      text: (v) => `A probe on a transistor’s case reads ${degC(v.tc)} while it dissipates ${watts(v.P)}. Its datasheet gives θ<sub>jc</sub> = ${cw(v.jc)}. How hot is the junction?`,
      unit: '°C',
      answer: (v) => v.tc + v.P * v.jc,
      hint: 'Only one thermal resistance sits between the case and the junction.',
      solution: (v) => [`T<sub>j</sub> = T<sub>c</sub> + P × θ<sub>jc</sub> = ${degC(v.tc)} + ${v.P} W × ${cw(v.jc)} = <b>${degC(v.tc + v.P * v.jc)}</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ P: pick(rng, [10, 15, 25]) }),
      text: (v) => `The readouts are hidden. Set the power to <b>${v.P} W</b> and pick the <b>largest</b> θ<sub>sa</sub> that keeps the junction at or below 125 °C, then press Check.`,
      sim: ladderSim(false),
      goal: { check: (s, c, v) => c.P === v.P && Math.abs(c.sa - largestSa(v.P)) < 1e-9 },
      hint: 'θ<sub>sa</sub> ≤ (125 − 25) / P − 1.6, rounded down to the next 0.5 °C/W.',
      solution: (v) => [`θ<sub>sa</sub> ≤ 100 / ${v.P} − 1.6 = ${cw(sinkNeeded(v.P, LIMIT1, TA1, JC, CS))}, so the largest step is <b>${cw(largestSa(v.P))}</b>.`],
    },
  ],
};

// ---- Lesson 2: choosing a heatsink ----
const TJMAX = 150, JC2 = 1.0, CS2 = 0.5, P2 = 12;
// The smallest catalogue heatsink (highest θ) that fits; −1 when none does.
const smallestSink = (P, Ta) => SINKS.findIndex((s) => s.theta <= sinkNeeded(P, TJMAX, Ta, JC2, CS2));
function catalogueScene(P, Ta, k) {
  const need = sinkNeeded(P, TJMAX, Ta, JC2, CS2);
  const line = Math.min(10.6, Math.max(0, need));
  const shapes = [{ type: 'line', from: [0.1, 0], to: [9.9, 0], tone: 'muted', width: 1.5 }];
  SINKS.forEach((s, i) => {
    const x = 1 + 2 * i;
    const tone = i !== k ? 'muted' : s.theta <= need ? 'right' : 'wrong';
    shapes.push({ type: 'rect', from: [x - 0.6, 0], to: [x + 0.6, s.theta], tone });
    shapes.push({ type: 'text', at: [x, -1.1], text: String(s.theta), anchor: 'middle', tone: i === k ? 'ink' : 'muted' });
  });
  shapes.push({ type: 'line', from: [0.1, line], to: [9.9, line], tone: 'amber', dash: true, width: 2 });
  shapes.push({ type: 'text', at: [9.9, line + 0.5], text: need > 0 ? 'most θsa allowed' : 'no heatsink can', anchor: 'end', tone: 'amber' });
  shapes.push({ type: 'text', at: [0.1, 11.6], text: 'θsa (°C/W)', anchor: 'start', tone: 'muted' });
  return { x: [0, 10], y: [-1.8, 12.2], axes: null, shapes };
}
const pOf = (v) => v?.P ?? P2;
const sinkSim = (readouts) => ({
  kind: 'scene',
  controls: [
    { id: 'n', label: 'Heatsink #', min: 1, max: 5, step: 1, value: 1, unit: '' },
    { id: 'ta', label: 'Air T_a', min: 25, max: 70, step: 5, value: 25, unit: '°C' },
  ],
  compute: (c, v) => ({ ...junction(pOf(v), c.ta, [JC2, CS2, SINKS[c.n - 1].theta]), sa: SINKS[c.n - 1].theta }),
  draw: (c, v) => catalogueScene(pOf(v), c.ta, c.n - 1),
  ...(readouts ? { readouts: [{ label: 'T_j', unit: '°C', get: (s) => s.Tj }, { label: 'Heatsink θ_sa', unit: '°C/W', get: (s) => s.sa }] } : {}),
});
// (P, T_a) pairs whose answers land on different catalogue sinks.
const SINK_TASKS = [{ P: 10, ta: 55 }, { P: 15, ta: 40 }, { P: 20, ta: 45 }, { P: 30, ta: 50 }];

const heatsink = {
  id: 'power-u5-l2',
  title: 'Choosing a heatsink',
  sources: [{ title: FSD, where: '§8.6 Heat Sinks, §8.6.1 Thermal Resistance (solve for θsa; θjc is set by the maker, θcs by the case and mounting, θsa by the heatsink you choose; local ambient runs warmer than the room; use grease or a thermal pad)', url: FSD86 }],
  steps: [
    {
      type: 'explain',
      text: 'Turn the sum around to choose a heatsink. With the part’s limit T<sub>j,max</sub>, its θ<sub>jc</sub> and θ<sub>cs</sub>, the power P and the air temperature T<sub>a</sub> known, the heatsink may have at most <b>θ<sub>sa</sub> = (T<sub>j,max</sub> − T<sub>a</sub>) / P − θ<sub>jc</sub> − θ<sub>cs</sub></b>. Any heatsink with that θ or less will do; a lower θ means a bigger, costlier one. Take T<sub>a</sub> where the part really sits: inside a box, the air near hot parts is warmer than the room. Below, the bars are our example catalogue and the dashed line is the most θ<sub>sa</sub> allowed.',
      figure: { kind: 'scene', draw: () => catalogueScene(P2, 40, 1) },
    },
    {
      type: 'sim',
      text: 'Our example part: T<sub>j,max</sub> = 150 °C, θ<sub>jc</sub> = 1.0 °C/W, θ<sub>cs</sub> = 0.5 °C/W, dissipating 12 W. Its enclosure runs at <b>50 °C</b>. Choose the <b>smallest</b> heatsink in the catalogue that keeps it safe.',
      sim: sinkSim(true),
      goal: {
        check: (s, c) => c.ta === 50 && c.n - 1 === smallestSink(P2, 50),
        done: 'At 50 °C: θ<sub>sa</sub> ≤ (150 − 50) / 12 − 1.5 = 6.83 °C/W. Heatsink #1 (9 °C/W) would run the junction at 176 °C; #2 (6.5 °C/W) holds it at 146 °C.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ P: pick(rng, [8, 10, 20]), ta: pick(rng, [30, 45, 55]), tj: pick(rng, [125, 150]) }),
      text: (v) => `A part rated T<sub>j,max</sub> = ${degC(v.tj)} with θ<sub>jc</sub> = 1.2 °C/W and θ<sub>cs</sub> = 0.4 °C/W must dissipate ${watts(v.P)} in ${degC(v.ta)} air. What is the largest θ<sub>sa</sub> its heatsink may have?`,
      unit: '°C/W',
      answer: (v) => sinkNeeded(v.P, v.tj, v.ta, 1.2, 0.4),
      hint: 'θ<sub>sa</sub> = (T<sub>j,max</sub> − T<sub>a</sub>) / P − θ<sub>jc</sub> − θ<sub>cs</sub>.',
      solution: (v) => [`(${v.tj} − ${v.ta}) / ${v.P} = ${cw((v.tj - v.ta) / v.P)} in total.`, `θ<sub>sa</sub> = ${cw((v.tj - v.ta) / v.P)} − 1.2 − 0.4 = <b>${cw(sinkNeeded(v.P, v.tj, v.ta, 1.2, 0.4))}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ P: pick(rng, [8, 10, 12]), k: pick(rng, [0, 1, 2]) }),
      text: (v) => `Our example part (T<sub>j,max</sub> = 150 °C, θ<sub>jc</sub> = 1.0 °C/W, θ<sub>cs</sub> = 0.5 °C/W) dissipates ${watts(v.P)} on heatsink ${SINKS[v.k].name} (${cw(SINKS[v.k].theta)}). What is the hottest air it can run in?`,
      unit: '°C',
      answer: (v) => TJMAX - v.P * (JC2 + CS2 + SINKS[v.k].theta),
      hint: 'T<sub>a</sub> = T<sub>j,max</sub> − P × θ total.',
      solution: (v) => {
        const tot = JC2 + CS2 + SINKS[v.k].theta;
        return [`θ total = 1.0 + 0.5 + ${SINKS[v.k].theta} = ${cw(tot)}.`, `T<sub>a</sub> = 150 °C − ${v.P} W × ${cw(tot)} = <b>${degC(TJMAX - v.P * tot)}</b>.`];
      },
    },
    {
      type: 'choice',
      text: 'Why spread thermal grease, or fit a thermal pad, between a transistor and its heatsink?',
      options: ['It lowers θ<sub>cs</sub>, so the junction runs cooler', 'It lowers θ<sub>jc</sub> inside the part', 'It raises T<sub>j,max</sub>', 'It insulates the heatsink so it stays cool'],
      answer: 0,
      hint: 'Which of the three θs sits at the joint between case and heatsink?',
      why: 'Grease or a pad improves the contact between the case and the heatsink, so heat crosses that joint more easily: θ<sub>cs</sub> goes down and the junction runs cooler. Use it sparingly, though: too much grease works against you.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, SINK_TASKS),
      text: (v) => `The readouts are hidden. The same part now dissipates <b>${v.P} W</b>. Set the air to <b>${v.ta} °C</b> and choose the <b>smallest</b> heatsink that keeps T<sub>j</sub> ≤ 150 °C, then press Check.`,
      sim: sinkSim(false),
      goal: { check: (s, c, v) => c.ta === v.ta && c.n - 1 === smallestSink(v.P, v.ta) },
      hint: 'Work out the most θ<sub>sa</sub> allowed, then take the first heatsink at or below it.',
      solution: (v) => {
        const k = smallestSink(v.P, v.ta);
        return [`θ<sub>sa</sub> ≤ (150 − ${v.ta}) / ${v.P} − 1.5 = ${cw(sinkNeeded(v.P, TJMAX, v.ta, JC2, CS2))}.`, `The first heatsink at or below that is <b>${SINKS[k].name} (${cw(SINKS[k].theta)})</b>.`];
      },
    },
  ],
};

// ---- Lesson 3: conduction loss and derating ----
const RDS = 0.05, THETA3 = 8; // our example MOSFET and its whole path to the air
const pMax = (Ta) => maxPower(TJMAX, Ta, THETA3);
// The most current on the slider's 0.5 A grid that stays within P_max at Ta.
const mostCurrent = (Ta) => Math.floor(Math.sqrt(pMax(Ta) / RDS) / 0.5 + 1e-9) * 0.5;
function derateScene(I, Ta) {
  const P = conduction(I, RDS), lim = pMax(Ta);
  return {
    x: [0, 200],
    y: [0, 22],
    axes: { x: 'T (°C)', y: 'P (W)' },
    shapes: [
      { type: 'area', points: [[0, 0], [0, pMax(0)], [TJMAX, 0]], tone: 'right' },
      { type: 'line', from: [0, pMax(0)], to: [TJMAX, 0], tone: 'right', width: 3 },
      { type: 'text', at: [TJMAX - 52, pMax(TJMAX - 60) + 1.2], text: 'P max', anchor: 'start', tone: 'right' },
      { type: 'line', from: [Ta, 0], to: [Ta, Math.max(lim, Math.min(P, 21))], tone: 'muted', dash: true, width: 1.5 },
      { type: 'circle', at: [Ta, Math.min(P, 21.5)], tone: P <= lim + 1e-9 ? 'right' : 'wrong' },
    ],
  };
}
const derateSim = (readouts) => ({
  kind: 'scene',
  controls: [
    { id: 'I', label: 'Current I', min: 0, max: 20, step: 0.5, value: 5, unit: 'A' },
    { id: 'ta', label: 'Air T_a', min: 20, max: 80, step: 5, value: 25, unit: '°C' },
  ],
  compute: (c) => ({ P: conduction(c.I, RDS), pmax: pMax(c.ta), Tj: c.ta + conduction(c.I, RDS) * THETA3 }),
  draw: (c) => derateScene(c.I, c.ta),
  ...(readouts ? {
    readouts: [
      { label: 'Loss P', unit: 'W', get: (s) => s.P },
      { label: 'P_max', unit: 'W', get: (s) => s.pmax },
      { label: 'T_j', unit: '°C', get: (s) => s.Tj },
    ],
  } : {}),
});

const derating = {
  id: 'power-u5-l3',
  title: 'Conduction loss & derating',
  sources: [
    { title: `${MODEL}: Transistor Switching Circuits`, where: '§2.7 Example: designing a MOSFET switching circuit (an on MOSFET dissipates I²·R_DS(on), as if its channel were a resistor), §3.7 Paralleling transistors (a FET’s channel resistance rises with temperature)', url: QSWITCH },
    { title: `${MODEL}: Thermal Management`, where: '§3.3 Heat transfer and thermal resistance, §3.6 Thermal de-rating (a hotter ambient leaves less ΔT, so less heat can be shed)', url: THERMAL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A MOSFET switched fully on behaves like a small resistor, R<sub>DS(on)</sub>, often only milliohms. Its loss while on is the <b>conduction loss</b>, <b>P = I² × R<sub>DS(on)</sub></b>: double the current and the heat goes up four times. Our example MOSFET has R<sub>DS(on)</sub> = 50 mΩ, held fixed here; a real one’s R<sub>DS(on)</sub> rises as it heats up, which makes things worse.',
    },
    {
      type: 'explain',
      text: 'The power a part may shed is P<sub>max</sub> = (T<sub>j,max</sub> − T<sub>a</sub>) / θ<sub>total</sub>. The hotter the air, the smaller the gap T<sub>j,max</sub> − T<sub>a</sub>, so the less power it may dissipate. This is <b>derating</b>: the allowed power falls in a straight line as the ambient rises, reaching zero when the air is at T<sub>j,max</sub>. Below the green line is safe.',
      figure: { kind: 'scene', draw: () => derateScene(10, 40) },
    },
    {
      type: 'sim',
      text: 'Our example MOSFET: R<sub>DS(on)</sub> = 50 mΩ, θ<sub>total</sub> = 8 °C/W (junction to air, on its heatsink), T<sub>j,max</sub> = 150 °C. It will live in a <b>60 °C</b> enclosure. Find the <b>most current</b> it can carry there.',
      sim: derateSim(true),
      goal: {
        check: (s, c) => c.ta === 60 && Math.abs(c.I - mostCurrent(60)) < 1e-9,
        done: 'At 60 °C, P<sub>max</sub> = (150 − 60) / 8 = 11.25 W. I² × 0.05 Ω = 11.25 W gives I = 15 A, and the junction sits right at 150 °C. At 25 °C the same part could take 17.5 A.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ I: pick(rng, [6, 12, 18]), r: pick(rng, [0.008, 0.025, 0.06]) }),
      text: (v) => `A MOSFET with R<sub>DS(on)</sub> = ${formatValue(v.r, 'Ω')} carries ${formatValue(v.I, 'A')} while on. What is its conduction loss?`,
      unit: 'W',
      answer: (v) => conduction(v.I, v.r),
      hint: 'P = I² × R<sub>DS(on)</sub>.',
      solution: (v) => [`P = (${formatValue(v.I, 'A')})² × ${formatValue(v.r, 'Ω')} = <b>${watts(conduction(v.I, v.r))}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ ta: pick(rng, [35, 50, 65]), th: pick(rng, [5, 6.4, 10]) }),
      text: (v) => `A part with T<sub>j,max</sub> = 150 °C has θ<sub>total</sub> = ${cw(v.th)} from junction to air. How much power may it dissipate in ${degC(v.ta)} air?`,
      unit: 'W',
      answer: (v) => maxPower(TJMAX, v.ta, v.th),
      hint: 'P<sub>max</sub> = (T<sub>j,max</sub> − T<sub>a</sub>) / θ<sub>total</sub>.',
      solution: (v) => [`P<sub>max</sub> = (150 − ${v.ta}) / ${v.th} = <b>${watts(maxPower(TJMAX, v.ta, v.th))}</b>.`],
    },
    {
      type: 'choice',
      text: 'A part handles 20 W on the bench at 25 °C. You move it into a sealed box where the air reaches 70 °C. What happens to the power it may dissipate?',
      options: ['It falls: there is less temperature gap to push the heat out', 'It stays 20 W: the rating is printed on the part', 'It rises: warm air carries more heat', 'It falls only if the heatsink is changed'],
      answer: 0,
      hint: 'P<sub>max</sub> = (T<sub>j,max</sub> − T<sub>a</sub>) / θ<sub>total</sub>. What changed?',
      why: 'θ<sub>total</sub> is the same, but T<sub>j,max</sub> − T<sub>a</sub> shrank by 45 °C, so P<sub>max</sub> falls. A hot enclosure derates every part in it.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ ta: pick(rng, [30, 45, 70]) }),
      text: (v) => `The readouts are hidden. Set the air to <b>${v.ta} °C</b> and find the <b>most current</b> our example MOSFET can carry there, then press Check.`,
      sim: derateSim(false),
      goal: { check: (s, c, v) => c.ta === v.ta && Math.abs(c.I - mostCurrent(v.ta)) < 1e-9 },
      hint: 'P<sub>max</sub> = (150 − T<sub>a</sub>) / 8, then I = √(P<sub>max</sub> / 0.05 Ω), rounded down to the next 0.5 A.',
      solution: (v) => [`P<sub>max</sub> = (150 − ${v.ta}) / 8 = ${watts(pMax(v.ta))}.`, `I ≤ √(${watts(pMax(v.ta))} / 0.05 Ω) = ${formatValue(Math.sqrt(pMax(v.ta) / RDS), 'A')}, so the most on the slider is <b>${formatValue(mostCurrent(v.ta), 'A')}</b>.`],
    },
  ],
};

export default { id: 'power-u5', title: 'Thermal design', lessons: [resistance, heatsink, derating] };
