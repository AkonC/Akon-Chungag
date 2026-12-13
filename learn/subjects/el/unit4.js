// Electronics, Unit 4: capacitors in practice. How an RC circuit charges, how a capacitor
// debounces a push button, and why every chip has a decoupling capacitor by its power pins.
import { formatSI as fmt, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';

// Free books this unit is checked against. Lesson text is our own wording.
const LIEC1 = 'Kuphaldt, Lessons In Electric Circuits, Vol. I (DC)';
const DC13_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_13.html';
const DC15_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_15.html';
const DC16_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC_16.html';
const LIEC4 = 'Kuphaldt, Lessons In Electric Circuits, Vol. IV (Digital)';
const DIGI4_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/DIGI_4.html';
const BOOK = 'Valvano & Yerraballi, Embedded Systems: Introduction to Arm Cortex-M Microcontrollers';
const C12_URL = 'https://users.ece.utexas.edu/~valvano/Volume1/E-Book/C12_Interrupts.htm';
const PCB = 'Kuphaldt, Printed Circuit Boards';
const PCB_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_pcb.pdf';

// ---- Lesson 1: RC charging ----
// v_C(t) = V_S(1 − e^(−t/RC)), from an empty capacitor.
export const rcCharge = (t, R, C, vs) => vs * (1 - Math.exp(-t / (R * C)));
const VS = 5, CAP = 10e-6, T_END = 2;

const rcSim = {
  kind: 'scene',
  controls: [
    { id: 'R', label: 'R', min: 10000, max: 100000, step: 5000, value: 10000, unit: 'Ω' },
    { id: 't', label: 't', min: 0, max: T_END, step: 0.05, value: 0, unit: 's' },
  ],
  compute: (c) => {
    const v = rcCharge(c.t, c.R, CAP, VS);
    return { tau: c.R * CAP, v, i: (VS - v) / c.R };
  },
  draw: (c) => {
    const tau = c.R * CAP, v = rcCharge(c.t, c.R, CAP, VS), mark = VS * (1 - Math.exp(-1));
    return {
      x: [0, T_END],
      y: [0, 5.6],
      axes: { x: 't (s)', y: 'v_C (V)' },
      shapes: [
        { type: 'line', from: [0, VS], to: [T_END, VS], tone: 'muted', dash: true },
        { type: 'line', from: [0, mark], to: [T_END, mark], tone: 'amber', dash: true },
        { type: 'text', at: [T_END, mark + 0.2], text: '63 %', anchor: 'end', tone: 'amber' },
        ...(tau <= T_END ? [{ type: 'line', from: [tau, 0], to: [tau, 5.6], tone: 'amber', dash: true }] : []),
        plot((t) => rcCharge(t, c.R, CAP, VS), 0, T_END, { tone: 'accent', width: 3 }),
        { type: 'circle', at: [c.t, v], tone: 'right' },
      ],
    };
  },
  readouts: [
    { label: 'τ = RC', unit: 's', get: (s) => s.tau },
    { label: 'v_C', unit: 'V', get: (s) => s.v },
    { label: 'i', unit: 'A', get: (s) => s.i },
  ],
};

const rcLesson = {
  id: 'el-u4-l1',
  title: 'RC charging and the time constant',
  sources: [{ title: LIEC1, where: 'ch. 16, “Capacitor transient response”, “Voltage and current calculations”', url: DC16_URL }],
  steps: [
    {
      type: 'explain',
      text: 'Connect an empty capacitor to a 5 V supply through a resistor. At first the capacitor acts like a short and the full current V<sub>S</sub>/R flows. As it charges, the voltage across it rises and the current falls, so it charges more and more slowly. The pace is set by the <b>time constant τ = RC</b>: in one τ the voltage covers about <b>63 %</b> of the distance still to go.',
    },
    {
      type: 'sim',
      text: 'A 10 µF capacitor charges from 5 V through R. Pick any R, then slide the time to the moment v<sub>C</sub> reaches <b>63 %</b> of 5 V (the amber line).',
      sim: rcSim,
      goal: {
        check: (s) => Math.abs(s.v - VS * (1 - Math.exp(-1))) < 0.01,
        done: 'That moment is always t = τ = RC, whatever R you chose: 3.16 V is 63.2 % of 5 V.',
      },
    },
    {
      type: 'explain',
      text: 'The whole curve is v<sub>C</sub> = V<sub>S</sub>(1 − e<sup>−t/τ</sup>), and the current is i = (V<sub>S</sub> − v<sub>C</sub>)/R, which starts at V<sub>S</sub>/R and dies away the same way. Kuphaldt writes the general version as change = (final − start)(1 − e<sup>−t/τ</sup>), which works for any start and end values.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ R: pick(rng, [4700, 10000, 33000]), C: pick(rng, [1e-6, 4.7e-6, 22e-6]) }),
      text: (v) => `What is the time constant of ${fmt(v.R, 'Ω')} in series with ${fmt(v.C, 'F')}?`,
      answer: (v) => v.R * v.C,
      unit: 's',
      hint: 'τ = R × C, in ohms and farads, gives seconds.',
      solution: (v) => [`τ = ${fmt(v.R, 'Ω')} × ${fmt(v.C, 'F')} = <b>${fmt(v.R * v.C, 's')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ V: pick(rng, [3.3, 5, 12]), tau: pick(rng, [0.1, 0.2, 0.5]), t: pick(rng, [0.1, 0.3, 0.5]) }),
      text: (v) => `An empty capacitor charges from ${fmt(v.V, 'V')} with τ = ${fmt(v.tau, 's')}. What is its voltage ${fmt(v.t, 's')} later?`,
      answer: (v) => v.V * (1 - Math.exp(-v.t / v.tau)),
      unit: 'V',
      hint: 'v<sub>C</sub> = V<sub>S</sub>(1 − e<sup>−t/τ</sup>). Work out t/τ first.',
      solution: (v) => [
        `t/τ = ${v.t} / ${v.tau} = ${fmt(v.t / v.tau, '')}, and e<sup>−${fmt(v.t / v.tau, '')}</sup> = ${fmt(Math.exp(-v.t / v.tau), '')}`,
        `v<sub>C</sub> = ${v.V} × (1 − ${fmt(Math.exp(-v.t / v.tau), '')}) = <b>${fmt(v.V * (1 - Math.exp(-v.t / v.tau)), 'V')}</b>`,
      ],
    },
    {
      type: 'choice',
      text: 'About how long does a capacitor take to count as fully charged?',
      options: ['About 5τ, by when it is over 99 % of the way', 'Exactly 1τ', 'About 2τ, when it reaches 100 %', 'It never gets past 63 %'],
      answer: 0,
      hint: 'Each τ covers 63 % of what is left.',
      why: 'After 5τ only e<sup>−5</sup>, about 0.7 %, is left. Strictly the curve never quite arrives, so engineers use 5τ as "done".',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ R: pick(rng, [100000, 50000, 25000]) }),
      text: (v) => `Set t to <b>0.5 s</b> and choose R so that the capacitor has reached <b>${fmt(rcCharge(0.5, v.R, CAP, VS), 'V')}</b> by then, then press Check.`,
      sim: rcSim,
      goal: { check: (s, c, v) => near(c.t, 0.5, 1e-6) && near(s.v, rcCharge(0.5, v.R, CAP, VS), 1e-3) },
      hint: 'Solve 5(1 − e<sup>−0.5/τ</sup>) = target for τ, then R = τ / 10 µF.',
      solution: (v) => [
        `1 − target/5 = e<sup>−0.5/τ</sup>, so τ = ${fmt(v.R * CAP, 's')}`,
        `R = τ / C = <b>${fmt(v.R, 'Ω')}</b>`,
      ],
    },
  ],
};

// ---- Lesson 2: debouncing a button ----
// Three bouncing presses, as the times (ms) at which the contact closes, opens, closes ...
// The button starts open (the pin pulled up to 3.3 V) and ends closed (0 V).
export const BOUNCES = {
  A: [1.0, 1.6, 2.0, 2.5, 2.8, 3.4, 3.6],
  B: [1.0, 1.3, 1.5, 2.2, 2.6, 2.9, 3.0],
  C: [1.0, 1.8, 2.1, 2.4, 2.9, 3.5, 3.9],
};
const VDD = 3.3, VIL = 1.3, VIH = 2.0, RF = 10e3, T_SEEN = 20; // ms
// τ in ms for C in nF, with the 10 kΩ filter resistor
export const tauOf = (cNF) => RF * cNF * 1e-9 * 1e3;

// The pin voltage after an RC filter with τ (ms), worked out exactly piece by piece. A press is
// counted when the pin goes from reading HIGH (above V_IH) to reading LOW (below V_IL).
export function debounce(edges, tau) {
  const pieces = [];
  let v0 = VDD, t0 = 0, high = true, count = 0, delay = NaN;
  const times = [...edges, T_SEEN];
  times.forEach((t1, k) => {
    const target = k % 2 === 0 ? VDD : 0; // before edge k the contact is open if k is even
    pieces.push({ t0, v0, target });
    const v1 = target + (v0 - target) * Math.exp(-(t1 - t0) / tau);
    if (high && target === 0 && v1 < VIL) {
      high = false;
      count++;
      if (Number.isNaN(delay)) delay = t0 + tau * Math.log(v0 / VIL) - edges[0];
    } else if (!high && target === VDD && v1 > VIH) high = true;
    v0 = v1;
    t0 = t1;
  });
  const v = (t) => {
    const p = pieces.findLast((q) => q.t0 <= t) ?? pieces[0];
    return p.target + (p.v0 - p.target) * Math.exp(-(t - p.t0) / tau);
  };
  return { count, delay, v };
}

const PLOT_MS = 6;
const rawPoints = (edges) => {
  const pts = [[0, VDD]];
  edges.forEach((e, k) => {
    const before = k % 2 === 0 ? VDD : 0;
    pts.push([e, before], [e, VDD - before]);
  });
  pts.push([PLOT_MS, 0]);
  return pts;
};
const bounceSim = {
  kind: 'scene',
  controls: [{ id: 'C', label: 'C', min: 10, max: 400, step: 10, value: 10, unit: 'nF' }],
  compute: (c, v) => {
    const d = debounce(BOUNCES[v?.pattern ?? 'A'], tauOf(c.C));
    return { tau: tauOf(c.C) / 1000, count: d.count, delay: d.delay / 1000 };
  },
  draw: (c, v) => {
    const edges = BOUNCES[v?.pattern ?? 'A'], d = debounce(edges, tauOf(c.C));
    return {
      x: [0, PLOT_MS],
      y: [-0.3, 4.1],
      axes: { x: 't (ms)', y: 'volts' },
      shapes: [
        { type: 'polyline', points: rawPoints(edges), tone: 'muted', width: 1.5 },
        { type: 'line', from: [0, VIH], to: [PLOT_MS, VIH], tone: 'amber', dash: true },
        { type: 'line', from: [0, VIL], to: [PLOT_MS, VIL], tone: 'amber', dash: true },
        { type: 'text', at: [PLOT_MS, VIH + 0.15], text: 'HIGH above 2.0 V', anchor: 'end', tone: 'amber' },
        { type: 'text', at: [PLOT_MS, VIL - 0.4], text: 'LOW below 1.3 V', anchor: 'end', tone: 'amber' },
        plot(d.v, 0, PLOT_MS, { n: 600, tone: 'accent', width: 3 }),
        { type: 'text', at: [PLOT_MS, 3.75], text: `presses counted: ${d.count}`, anchor: 'end', tone: d.count === 1 ? 'right' : 'wrong' },
      ],
    };
  },
  readouts: [
    { label: 'τ = RC', unit: 's', get: (s) => s.tau },
    { label: 'presses counted', unit: '', get: (s) => s.count },
    { label: 'delay to LOW', unit: 's', get: (s) => s.delay },
  ],
};
// the smallest capacitor on the slider that counts one press, for each pattern
const C_MIN = Object.fromEntries(Object.entries(BOUNCES).map(([k, e]) => {
  let c = 10;
  while (debounce(e, tauOf(c)).count > 1) c += 10;
  return [k, c];
}));
const slowDelay = debounce(BOUNCES.A, tauOf(400)).delay / 1000, quickDelay = debounce(BOUNCES.A, tauOf(C_MIN.A)).delay / 1000;

const bounceLesson = {
  id: 'el-u4-l2',
  title: 'Debouncing a button',
  sources: [
    { title: LIEC4, where: 'ch. 4, “Contact ‘bounce’”', url: DIGI4_URL },
    { title: BOOK, where: '§12.4 Edge-triggered Interrupts (switch bounce)', url: C12_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'In Embedded unit 1 a button pulled an input pin from 3.3 V down to 0 V. Real contacts don’t meet cleanly: they <b>bounce</b>, making and breaking several times over a few milliseconds before they settle. A slow lamp never notices, but a fast digital input sees every bounce as a separate press.',
    },
    {
      type: 'sim',
      text: 'The grey trace is the raw contact; the blue one is the pin after a 10 kΩ resistor and a capacitor C to ground. Raise <b>C</b> until the pin counts <b>one press</b>.',
      sim: bounceSim,
      goal: {
        check: (s) => s.count === 1,
        done: `From ${C_MIN.A} nF the capacitor can’t recharge past 2.0 V during the short gaps, so the pin reads LOW once and stays LOW.`,
      },
    },
    {
      type: 'choice',
      text: 'At C = 10 nF the pin counts 4 presses. What happens if that pin clocks a counter, adding 1 per press?',
      options: ['The counter jumps by 4 for a single push', 'The counter adds 1, as intended', 'The counter resets', 'Nothing: counters ignore fast edges'],
      answer: 0,
      hint: 'Each HIGH-to-LOW change looks like a new press.',
      why: 'This is the classic bounce bug: one push, several counts. Kuphaldt describes exactly this with a counter clocked by a pushbutton.',
    },
    {
      type: 'explain',
      text: 'The resistor and capacitor form a <b>low-pass filter</b>: the capacitor needs about a time constant to change its voltage much, so it can’t follow bounces much shorter than τ = RC. We model the filter as one R and one C, with the same τ for charging and discharging. A real pull-up circuit charges through a different resistance than it discharges, but the idea is the same.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ R: pick(rng, [4700, 10000, 22000]), C: pick(rng, [47e-9, 100e-9, 220e-9]) }),
      text: (v) => `A debounce filter uses ${fmt(v.R, 'Ω')} and ${fmt(v.C, 'F')}. What is its time constant?`,
      answer: (v) => v.R * v.C,
      unit: 's',
      hint: 'τ = RC.',
      solution: (v) => [`τ = ${fmt(v.R, 'Ω')} × ${fmt(v.C, 'F')} = <b>${fmt(v.R * v.C, 's')}</b>`],
    },
    {
      type: 'choice',
      text: 'A microcontroller can also debounce in software. Which approach does Valvano suggest?',
      options: [
        'Accept a change, then ignore further changes for about 10 ms',
        'Read the pin twice in a row, 1 µs apart',
        'Count every edge and divide by four',
        'Turn the internal pull-up off',
      ],
      answer: 0,
      hint: 'Bounce lasts a few milliseconds.',
      why: 'Bounce dies out within a few milliseconds, so a change that follows another within 10 ms can be treated as bounce and ignored.',
    },
    {
      type: 'choice',
      text: 'Why not simply fit the biggest capacitor, 400 nF?',
      options: [
        `It still counts one press, but the press registers later: about ${fmt(slowDelay, 's')} instead of ${fmt(quickDelay, 's')}`,
        'It would count no presses at all',
        'It would make the button bounce more',
        'Capacitors above 100 nF can’t be charged from 3.3 V',
      ],
      answer: 0,
      hint: 'Look at the delay readout as C grows.',
      why: 'A bigger τ smooths more but responds more slowly. Pick the smallest value that does the job, with some margin, since bounce varies from press to press.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ pattern: pick(rng, ['A', 'B', 'C']) }),
      text: () => 'This button bounces differently. Find the <b>smallest</b> C on the slider that makes the pin count exactly one press, then press Check.',
      sim: bounceSim,
      goal: {
        check: (s, c, v) => s.count === 1 && debounce(BOUNCES[v.pattern], tauOf(c.C - 10)).count > 1,
      },
      hint: 'Raise C one step at a time and watch the count.',
      solution: (v) => [`The count first drops to 1 at <b>${C_MIN[v.pattern]} nF</b>.`],
    },
  ],
};

// ---- Lesson 3: decoupling capacitors ----
// The chip draws a current pulse: 0 → I in t_r from 10 ns, flat, then back to 0 in t_r, holding
// the charge to I·dt. The capacitor supplies it through the path's inductance L (assumed:
// 1 nH right at the pins, 15 nH a few centimetres away).
const PULSE = { I: 0.2, dt: 20e-9, tr: 4e-9, t0: 10e-9 };
const L_NEAR = 1e-9, L_FAR = 15e-9, RAIL = 3.3, BUDGET = 0.05 * RAIL;
// The rail's lowest point: at the end of the rising edge (a little charge gone plus the whole
// L·di/dt dip) or after the pulse (all the charge gone, no spike).
export const railDip = ({ C, near: close, I = PULSE.I, dt = PULSE.dt, tr = PULSE.tr }) => {
  const L = close ? L_NEAR : L_FAR;
  return Math.max((I * tr) / (2 * C) + (L * I) / tr, (I * dt) / C);
};
function railAt(t, C, L) {
  const { I, dt, tr, t0 } = PULSE, flat = dt - tr, t1 = t0 + tr, t2 = t1 + flat, t3 = t2 + tr;
  let q, didt;
  if (t < t0) { q = 0; didt = 0; }
  else if (t < t1) { q = (I * (t - t0) ** 2) / (2 * tr); didt = I / tr; }
  else if (t < t2) { q = (I * tr) / 2 + I * (t - t1); didt = 0; }
  else if (t < t3) { const u = t - t2; q = (I * tr) / 2 + I * flat + I * u - (I * u * u) / (2 * tr); didt = -I / tr; }
  else { q = I * dt; didt = 0; }
  return RAIL - q / C - L * didt;
}
const decouplingSim = {
  kind: 'scene',
  controls: [
    { id: 'C', label: 'C', min: 10, max: 400, step: 10, value: 10, unit: 'nF' },
    { type: 'toggle', id: 'close', label: 'Capacitor at the pins', value: false },
  ],
  compute: (c) => {
    const C = c.C * 1e-9, L = c.close ? L_NEAR : L_FAR;
    return {
      q: PULSE.I * PULSE.dt,
      sag: (PULSE.I * PULSE.dt) / C,
      spike: (L * PULSE.I) / PULSE.tr,
      dip: railDip({ C, near: c.close }),
    };
  },
  draw: (c) => {
    const C = c.C * 1e-9, L = c.close ? L_NEAR : L_FAR, dip = railDip({ C, near: c.close });
    return {
      x: [0, 60],
      y: [2.3, 4.2],
      axes: { x: 't (ns)', y: 'rail (V)' },
      shapes: [
        { type: 'line', from: [0, RAIL - BUDGET], to: [60, RAIL - BUDGET], tone: 'amber', dash: true },
        { type: 'text', at: [60, RAIL - BUDGET - 0.15], text: 'lowest allowed: 3.135 V', anchor: 'end', tone: 'amber' },
        plot((t) => Math.min(4.15, Math.max(2.35, railAt(t * 1e-9, C, L))), 0, 60, { n: 600, tone: dip <= BUDGET ? 'right' : 'wrong', width: 3 }),
      ],
    };
  },
  readouts: [
    { label: 'charge drawn Q', unit: 'C', get: (s) => s.q },
    { label: 'sag Q/C', unit: 'V', get: (s) => s.sag },
    { label: 'spike L·I/t_r', unit: 'V', get: (s) => s.spike },
    { label: 'lowest dip', unit: 'V', get: (s) => s.dip },
  ],
};
const DIPS = [30, 50, 70].map((cNF) => ({ cNF, dip: railDip({ C: cNF * 1e-9, near: true }) }));

const decouplingLesson = {
  id: 'el-u4-l3',
  title: 'Decoupling capacitors',
  sources: [
    { title: PCB, where: '§3.6 PCB layout best practices (decoupling capacitors close to the IC power pins; trace length and inductance); §3.5 Basic layout elements (planes as decoupling capacitance)', url: PCB_URL },
    { title: LIEC1, where: 'ch. 13, “Capacitors and calculus”', url: DC13_URL },
    { title: LIEC1, where: 'ch. 15, “Inductors and calculus”', url: DC15_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A digital chip doesn’t draw a steady current: each time its logic switches it gulps a short pulse. The supply is centimetres away along traces that have inductance, so it can’t respond in nanoseconds. A <b>decoupling capacitor</b> right at the chip’s power pins holds a small store of charge and supplies each pulse locally, so the rail barely moves.',
    },
    {
      type: 'sim',
      text: 'A 3.3 V chip pulls a 0.2 A pulse lasting about 20 ns, and its rail must not dip more than 5 % (to 3.135 V). Choose the capacitor and where it sits until the rail stays above the amber line.',
      sim: decouplingSim,
      goal: {
        check: (s) => s.dip <= BUDGET,
        done: 'Two things eat the margin: the charge taken from the capacitor (Q/C) and the L·di/dt drop across the path to it. A bigger C fixes the first; only a short path fixes the second.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ I: pick(rng, [0.1, 0.25, 0.5]), t: pick(rng, [10e-9, 40e-9]) }),
      text: (v) => `A chip draws ${fmt(v.I, 'A')} for ${fmt(v.t, 's')}. How much charge does that take from its decoupling capacitor?`,
      answer: (v) => v.I * v.t,
      unit: 'C',
      hint: 'Charge is current × time.',
      solution: (v) => [`Q = I·Δt = ${fmt(v.I, 'A')} × ${fmt(v.t, 's')} = <b>${fmt(v.I * v.t, 'C')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ Q: pick(rng, [2e-9, 5e-9, 8e-9]), C: pick(rng, [47e-9, 100e-9, 220e-9]) }),
      text: (v) => `A pulse takes ${fmt(v.Q, 'C')} from a ${fmt(v.C, 'F')} capacitor. By how much does its voltage sag?`,
      answer: (v) => v.Q / v.C,
      unit: 'V',
      hint: 'Q = C·V, so ΔV = Q/C. This is i = C·dv/dt added up over the pulse.',
      solution: (v) => [`ΔV = Q/C = ${fmt(v.Q, 'C')} / ${fmt(v.C, 'F')} = <b>${fmt(v.Q / v.C, 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ L: pick(rng, [2e-9, 10e-9, 20e-9]), I: pick(rng, [0.1, 0.3]), t: pick(rng, [2e-9, 5e-9]) }),
      text: (v) => `The path to a capacitor has ${fmt(v.L, 'H')} of inductance, and the current through it rises by ${fmt(v.I, 'A')} in ${fmt(v.t, 's')}. How big is the voltage drop across that inductance?`,
      answer: (v) => (v.L * v.I) / v.t,
      unit: 'V',
      hint: 'v = L·di/dt, with di/dt = ΔI/t<sub>r</sub>.',
      solution: (v) => [`v = L·ΔI/t<sub>r</sub> = ${fmt(v.L, 'H')} × ${fmt(v.I, 'A')} / ${fmt(v.t, 's')} = <b>${fmt((v.L * v.I) / v.t, 'V')}</b>`],
    },
    {
      type: 'choice',
      text: 'Why does Kuphaldt say to place decoupling capacitors as close to the IC’s power pins as possible?',
      options: [
        'A longer trace has more inductance, and its L·di/dt drop shows up on the rail however big the capacitor is',
        'A capacitor far away discharges itself',
        'Long traces add capacitance, which cancels the capacitor',
        'Only to save board space',
      ],
      answer: 0,
      hint: 'In the sim, could any C fix the far position?',
      why: 'With the capacitor 15 nH away, the spike alone was 0.75 V. Trace length is proportional to trace inductance, so the capacitor has to be close.',
    },
    {
      type: 'choice',
      text: 'A board with a whole copper layer for power right next to a whole layer for ground gets one more benefit. Which?',
      options: [
        'The two planes form a capacitor of their own, which helps hold the supply steady',
        'The planes make the board immune to bounce',
        'The planes remove the need for a voltage regulator',
        'The planes double the supply voltage',
      ],
      answer: 0,
      hint: 'Two flat conductors with an insulator between them …',
      why: 'Parallel planes separated by the board material are a capacitor, which Kuphaldt calls natural decoupling capacitance.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, DIPS),
      text: (v) => `With the capacitor at the pins, choose C so the rail’s lowest dip is <b>${fmt(v.dip, 'V')}</b>, then press Check.`,
      sim: decouplingSim,
      goal: { check: (s, c, v) => c.close && near(s.dip, v.dip, 1e-3) },
      hint: 'At the pins the spike is only 0.05 V, so for most values the dip is the sag after the pulse: 4 nC / C.',
      solution: (v) => [`4 nC / C = ${fmt(v.dip, 'V')} gives C = <b>${fmt(v.cNF * 1e-9, 'F')}</b>`],
    },
  ],
};

export default { id: 'el-u4', title: 'Capacitors in practice', lessons: [rcLesson, bounceLesson, decouplingLesson] };
