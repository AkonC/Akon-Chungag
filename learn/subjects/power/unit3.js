// Power Electronics, Unit 3: rectifiers. Half-wave, the full-wave bridge, and the filter
// capacitor's ripple, all on 60 Hz mains, as scene sims.
import { formatSI as fmt, near, article } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const FIORE = 'Fiore, Semiconductor Devices: Theory and Application';
const FIORE_32 = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/03%3A_Diode_Applications/3.2%3A_Rectification';
const LIEC1 = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const LIEC3 = 'Kuphaldt, Lessons In Electric Circuits, Vol. III (Semiconductors)';
const SEMI3_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI_3.html';
const DC13_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_13.html';

const DROP = 0.7, F = 60, T_MS = 1000 / F; // a silicon diode's drop; mains frequency and period
const drop = (bridge) => (bridge ? 2 * DROP : DROP);

// The load voltage at phase theta of an input with peak vp: one diode passes the positive
// half only; a bridge flips the negative half up, through two diodes in series.
export const rectOut = (theta, vp, bridge) => {
  const v = vp * Math.sin(theta);
  return Math.max(0, (bridge ? Math.abs(v) : v) - drop(bridge));
};
// The exact average over a cycle: the hump runs from θ1 to π − θ1, where vp·sin θ1 = the drop.
const avgOut = (vp, bridge) => {
  const d = drop(bridge);
  if (vp <= d) return 0;
  const t1 = Math.asin(d / vp);
  const hump = 2 * vp * Math.cos(t1) - d * (Math.PI - 2 * t1);
  return ((bridge ? 2 : 1) * hump) / (2 * Math.PI);
};
export const halfAvg = (vp) => avgOut(vp, false);

// Two cycles of input (dashed) and load voltage, with the average as an amber line.
const Y = 22;
function rectScene(vp, bridge) {
  const ph = (t) => (2 * Math.PI * t) / T_MS;
  return {
    x: [0, 2 * T_MS],
    y: [-Y, Y],
    axes: { x: 't (ms)', y: 'V' },
    shapes: [
      plot((t) => vp * Math.sin(ph(t)), 0, 2 * T_MS, { tone: 'muted', dash: true, width: 1.5 }),
      plot((t) => rectOut(ph(t), vp, bridge), 0, 2 * T_MS, { tone: 'accent', width: 3, n: 240 }),
      { type: 'line', from: [0, avgOut(vp, bridge)], to: [2 * T_MS, avgOut(vp, bridge)], tone: 'amber', dash: true, width: 2 },
      { type: 'text', at: [2 * T_MS - 0.3, Y - 2.6], text: 'dashed: input', anchor: 'end', tone: 'muted' },
    ],
  };
}
const peakOut = (vp, bridge) => Math.max(0, vp - drop(bridge));
const vpSlider = { id: 'vp', label: 'Input peak', min: 2, max: 20, step: 0.5, value: 2, unit: 'V' };

// ---- Lesson 1: the half-wave rectifier ----
const halfSim = {
  kind: 'scene',
  controls: [vpSlider],
  compute: (c) => ({ peak: peakOut(c.vp, false), avg: halfAvg(c.vp) }),
  draw: (c) => rectScene(c.vp, false),
  readouts: [
    { label: 'Output peak', unit: 'V', get: (s) => s.peak },
    { label: 'Average output', unit: 'V', get: (s) => s.avg },
  ],
};

const half = {
  id: 'power-u3-l1',
  title: 'The half-wave rectifier',
  sources: [
    { title: FIORE, where: '§3.2.1 Half-wave Rectification', url: FIORE_32 },
    { title: LIEC3, where: 'ch. 3, “Rectifier circuits”', url: SEMI3_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Almost every gadget runs on DC, but the wall gives 60 Hz AC. A <b>rectifier</b> turns it into DC. The simplest is one diode in series with the load: it conducts on the positive half-cycles and blocks the negative ones. The load gets a row of positive <b>pulses</b>, each one diode drop (0.7 V) below the input.',
      figure: { kind: 'scene', draw: () => rectScene(12, false) },
    },
    {
      type: 'sim',
      text: 'The dashed trace is the input, the solid one the load voltage, and the amber line its average. Raise the input peak until the output peaks at <b>11.3 V</b>.',
      sim: halfSim,
      goal: {
        check: (s) => near(s.peak, 11.3, 1e-6),
        done: 'A 12 V peak in gives 12 − 0.7 = 11.3 V out. The negative half-cycles are simply thrown away.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vp: pick(rng, [5, 9.5, 17]) }),
      text: (v) => `A half-wave rectifier with a silicon diode is fed a ${fmt(v.vp, 'V')} peak sine. What is the peak voltage across the load?`,
      answer: (v) => v.vp - DROP,
      unit: 'V',
      hint: 'The diode drops about 0.7 V while it conducts.',
      solution: (v) => [`${fmt(v.vp, 'V')} − 0.7 V = <b>${fmt(v.vp - DROP, 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'On 60 Hz mains, how many pulses a second does a half-wave rectifier deliver?',
      options: ['60', '120', '30', '240'],
      answer: 0,
      hint: 'How many positive half-cycles does each cycle have?',
      why: 'One positive half-cycle per cycle, so one pulse per cycle: 60 a second, with a gap of half a cycle (about 8.3 ms) between them.',
    },
    {
      type: 'explain',
      text: 'A DC meter reads the <b>average</b> of the pulses. With an ideal diode, the area under one positive half of a sine of peak V<sub>p</sub> is 2V<sub>p</sub> (in volt-radians), and a whole cycle is 2π long, so the average is <b>V<sub>p</sub>/π ≈ 0.318·V<sub>p</sub></b>. The real diode’s 0.7 V takes a little more off, as the sim’s readout shows.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vp: pick(rng, [11, 17, 34]) }),
      text: (v) => `Treating the diode as ideal, what is the average output of a half-wave rectifier fed ${article(fmt(v.vp, 'V'))} ${fmt(v.vp, 'V')} peak sine?`,
      answer: (v) => v.vp / Math.PI,
      unit: 'V',
      hint: 'Average = V<sub>p</sub> / π.',
      solution: (v) => [`${fmt(v.vp, 'V')} / π = <b>${fmt(v.vp / Math.PI, 'V')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ vp: pick(rng, [5, 9, 17]) }),
      text: (v) => `Set the input so the load peaks at <b>${fmt(v.vp - DROP, 'V')}</b>, then press Check.`,
      sim: halfSim,
      goal: { check: (s, c, v) => near(s.peak, v.vp - DROP, 1e-6) },
      hint: 'Add the diode’s drop back on.',
      solution: (v) => [`V<sub>p</sub> = ${fmt(v.vp - DROP, 'V')} + 0.7 V = <b>${fmt(v.vp, 'V')}</b>`],
    },
  ],
};

// ---- Lesson 2: the full-wave bridge ----
const bridgeSim = {
  kind: 'scene',
  controls: [{ type: 'toggle', id: 'bridge', label: 'Bridge (full-wave)', value: false }, vpSlider],
  compute: (c) => ({ peak: peakOut(c.vp, c.bridge), avg: avgOut(c.vp, c.bridge), rate: c.bridge ? 2 * F : F }),
  draw: (c) => rectScene(c.vp, c.bridge),
  readouts: [
    { label: 'Output peak', unit: 'V', get: (s) => s.peak },
    { label: 'Average output', unit: 'V', get: (s) => s.avg },
    { label: 'Pulse rate', unit: 'Hz', get: (s) => s.rate },
  ],
};

const bridge = {
  id: 'power-u3-l2',
  title: 'The full-wave bridge',
  sources: [
    { title: FIORE, where: '§3.2.4 Full-wave Rectification (the four-diode bridge)', url: FIORE_32 },
    { title: LIEC3, where: 'ch. 3, “Rectifier circuits” (full-wave bridge: two diode drops)', url: SEMI3_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>bridge rectifier</b> uses four diodes so that neither half-cycle is wasted. On the positive half, two of them conduct in series and steer current down through the load; on the negative half, the other two conduct and steer it down through the load the same way. The load sees the same polarity both times, but always through <b>two</b> diodes: it loses about <b>1.4 V</b>.',
      figure: { kind: 'scene', draw: () => rectScene(12, true) },
    },
    {
      type: 'sim',
      text: 'Switch to the <b>bridge</b>, then set the input so the output peaks at <b>15.6 V</b>.',
      sim: bridgeSim,
      goal: {
        check: (s, c) => c.bridge && near(s.peak, 15.6, 1e-6),
        done: '17 V − 1.4 V = 15.6 V. Every half-cycle now makes a pulse, and the average has roughly doubled.',
      },
    },
    {
      type: 'choice',
      text: 'On 60 Hz mains, how many pulses a second does a bridge deliver?',
      options: ['120', '60', '240', '30'],
      answer: 0,
      hint: 'Both half-cycles of each cycle now make a pulse.',
      why: 'Two pulses per cycle, 60 cycles a second: 120 pulses a second.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vrms: pick(rng, [6, 12, 18]) }),
      text: (v) => `A transformer gives ${fmt(v.vrms, 'V')} RMS into a silicon bridge. What is the peak output voltage?`,
      answer: (v) => Math.SQRT2 * v.vrms - 2 * DROP,
      unit: 'V',
      hint: 'The peak of a sine is √2 × its RMS value. Then take off two diode drops.',
      solution: (v) => [`V<sub>p</sub> = √2 × ${fmt(v.vrms, 'V')} = ${fmt(Math.SQRT2 * v.vrms, 'V')}`, `Output peak = ${fmt(Math.SQRT2 * v.vrms, 'V')} − 1.4 V = <b>${fmt(Math.SQRT2 * v.vrms - 2 * DROP, 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vp: pick(rng, [11, 17, 34]) }),
      text: (v) => `With ideal diodes, what is the average output of a full-wave rectifier fed ${article(fmt(v.vp, 'V'))} ${fmt(v.vp, 'V')} peak sine?`,
      answer: (v) => (2 * v.vp) / Math.PI,
      unit: 'V',
      hint: 'Twice the half-wave average: 2V<sub>p</sub>/π.',
      solution: (v) => [`2 × ${fmt(v.vp, 'V')} / π = <b>${fmt((2 * v.vp) / Math.PI, 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'Why is a full-wave output easier to smooth into steady DC?',
      options: [
        'The gaps between pulses are half as long',
        'Its pulses are twice as tall',
        'It has no diode drop',
        'It runs at a lower frequency',
      ],
      answer: 0,
      hint: 'Compare the time between pulses in the two modes.',
      why: 'The smoothing capacitor has to carry the load through each gap. Full-wave gaps are about 8.3 ms instead of 16.7 ms, so it can be smaller for the same smoothness.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ vp: pick(rng, [5, 12, 15]) }),
      text: (v) => `Using the bridge, make the output peak at <b>${fmt(v.vp - 2 * DROP, 'V')}</b>, then press Check.`,
      sim: bridgeSim,
      goal: { check: (s, c, v) => c.bridge && near(s.peak, v.vp - 2 * DROP, 1e-6) },
      hint: 'Bridge on, then add back two drops: V<sub>p</sub> = output peak + 1.4 V.',
      solution: (v) => [`Bridge on, V<sub>p</sub> = ${fmt(v.vp - 2 * DROP, 'V')} + 1.4 V = <b>${fmt(v.vp, 'V')}</b>`],
    },
  ],
};

// ---- Lesson 3: the filter capacitor and ripple ----
// A bridge fed 17 V peak (15.6 V out) into a capacitor and a load drawing a steady 0.24 A.
const VPK = 17, I_LOAD = 0.24, OUT_PK = VPK - 2 * DROP;
export const ripple = (c, i = I_LOAD, f = 2 * F) => i / (f * c);
// The capacitor voltage over two cycles, in steady state: between humps it falls at I/C; a
// rising hump that overtakes it charges it back up. Starts a full cycle early so it settles.
export const filtered = (c) => {
  const dt = (2 * T_MS) / 480; // ms
  const pts = [];
  let v = OUT_PK, min = Infinity;
  for (let t = -T_MS; t <= 2 * T_MS + 1e-9; t += dt) {
    v = Math.max(0, v - (I_LOAD / c) * (dt / 1000));
    v = Math.max(v, rectOut((2 * Math.PI * t) / T_MS, VPK, true));
    if (t >= -1e-9) {
      pts.push([t, v]);
      min = Math.min(min, v);
    }
  }
  return { pts, min };
};
function capScene(c) {
  const { pts, min } = filtered(c);
  return {
    x: [0, 2 * T_MS],
    y: [0, 18],
    axes: { x: 't (ms)', y: 'V' },
    shapes: [
      plot((t) => rectOut((2 * Math.PI * t) / T_MS, VPK, true), 0, 2 * T_MS, { tone: 'muted', dash: true, width: 1.5 }),
      { type: 'line', from: [0, min], to: [2 * T_MS, min], tone: 'amber', dash: true, width: 1.5 },
      { type: 'polyline', points: pts, tone: 'accent', width: 3 },
    ],
  };
}
const capSim = {
  kind: 'scene',
  controls: [{ id: 'c', label: 'Filter capacitor', min: 200e-6, max: 4000e-6, step: 100e-6, value: 200e-6, unit: 'F' }],
  compute: (c) => ({ ripple: ripple(c.c), min: filtered(c.c).min }),
  draw: (c) => capScene(c.c),
  readouts: [
    { label: 'Ripple estimate', unit: 'V', get: (s) => s.ripple },
    { label: 'Lowest output', unit: 'V', get: (s) => s.min },
  ],
};

const cap = {
  id: 'power-u3-l3',
  title: 'The filter capacitor and ripple',
  sources: [
    { title: FIORE, where: '§3.2.3 Smoothing (Filtering) the Output (ripple, charging-current spikes)', url: FIORE_32 },
    { title: LIEC1, where: 'ch. 13, “Capacitors and calculus” (i = C·dv/dt)', url: DC13_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Pulses aren’t steady DC. Put a big capacitor across the load: it charges up to the peak, then feeds the load through each gap, sagging until the next pulse tops it up. The sag is the <b>ripple</b>. With a steady load current I, i = C·dv/dt says the capacitor falls at I/C volts per second. A bridge’s pulses come every 1/120 s, so the ripple is about <b>ΔV ≈ I / (120·C)</b>. (A slight overestimate: the next pulse catches the capacitor a little before the full 1/120 s.)',
      figure: { kind: 'scene', draw: () => capScene(1000e-6) },
    },
    {
      type: 'sim',
      text: 'This bridge gives 15.6 V peaks, and the load draws a steady <b>0.24 A</b>. The dashed humps are the bridge without a capacitor. Raise the capacitance until the ripple estimate is <b>1 V or less</b>.',
      sim: capSim,
      goal: {
        check: (s) => s.ripple <= 1 + 1e-9,
        done: '0.24 A / (120 Hz × 2000 µF) = 1 V. The output now stays between about 14.7 V and 15.6 V.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ i: pick(rng, [0.1, 0.5, 1]), c: pick(rng, [1000e-6, 2200e-6, 4700e-6]) }),
      text: (v) => `A bridge rectifier on 60 Hz mains feeds ${fmt(v.i, 'A')} through a ${fmt(v.c, 'F')} filter capacitor. About how much ripple is there?`,
      answer: (v) => ripple(v.c, v.i),
      unit: 'V',
      hint: 'ΔV ≈ I / (120 Hz × C).',
      solution: (v) => [`ΔV ≈ ${fmt(v.i, 'A')} / (120 Hz × ${fmt(v.c, 'F')}) = <b>${fmt(ripple(v.c, v.i), 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ i: pick(rng, [0.2, 0.5]), dv: pick(rng, [0.5, 1, 2]) }),
      text: (v) => `A bridge supply on 60 Hz mains must deliver ${fmt(v.i, 'A')} with no more than ${fmt(v.dv, 'V')} of ripple. What filter capacitance does it need?`,
      answer: (v) => v.i / (2 * F * v.dv),
      unit: 'F',
      hint: 'Turn ΔV ≈ I / (120·C) around: C ≈ I / (120·ΔV).',
      solution: (v) => [`C ≈ ${fmt(v.i, 'A')} / (120 Hz × ${fmt(v.dv, 'V')}) = <b>${fmt(v.i / (2 * F * v.dv), 'F')}</b>`],
    },
    {
      type: 'choice',
      text: 'The same load on a <b>half-wave</b> rectifier needs how much filter capacitance for the same ripple?',
      options: ['About twice as much', 'About half as much', 'The same', 'Four times as much'],
      answer: 0,
      hint: 'How often do its pulses come?',
      why: 'Half-wave pulses come every 1/60 s, so the capacitor has to carry the load twice as long: ΔV ≈ I/(60·C), which needs double the C.',
    },
    {
      type: 'choice',
      text: 'What happens in the diodes as the filter capacitor gets bigger?',
      options: [
        'They conduct for a shorter time each cycle, in taller current spikes',
        'They carry less current altogether',
        'They stop conducting',
        'They conduct for the whole cycle',
      ],
      answer: 0,
      hint: 'The diodes only conduct while the input is above the capacitor’s voltage.',
      why: 'A bigger capacitor sags less, so the input overtakes it only briefly near each peak. All the charge the load used must go back in that short window, so the charging current comes in tall spikes, which the diodes and transformer must be rated for.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, [{ dv: 4, c: 500e-6 }, { dv: 2.5, c: 800e-6 }, { dv: 1.25, c: 1600e-6 }]),
      text: (v) => `Pick the capacitor that gives a ripple estimate of <b>${fmt(v.dv, 'V')}</b>, then press Check.`,
      sim: capSim,
      goal: { check: (s, c, v) => near(s.ripple, v.dv, 1e-6) },
      hint: 'C = 0.24 A / (120 Hz × ΔV).',
      solution: (v) => [`C = 0.24 A / (120 Hz × ${fmt(v.dv, 'V')}) = <b>${fmt(v.c, 'F')}</b>`],
    },
  ],
};

export default { id: 'power-u3', title: 'Rectifiers', lessons: [half, bridge, cap] };
