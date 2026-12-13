// Power Electronics, Unit 4: motor drives. The H-bridge, PWM speed control and its current
// ripple, and braking a spinning motor, all as scene sims.
import { formatSI as fmt, formatValue, near } from '../../js/answer.js';
import { pick } from '../../js/random.js';
import { plot } from '../../js/scene.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const FIORE = 'Fiore, Semiconductor Devices: Theory and Application';
const FIORE_144 = 'https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Semiconductor_Devices_-_Theory_and_Application_(Fiore)/14%3A_Class_D_Power_Amplifiers/14.4%3A_Output_Configurations';
const MODEL = 'Kuphaldt, Modular Electronics Learning Project: DC-DC Converters';
const MODEL_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_dc2dc.pdf';
const VALVANO = 'Valvano & Yerraballi, Embedded Systems: Introduction to Arm Cortex-M Microcontrollers';
const C12_URL = 'https://users.ece.utexas.edu/~valvano/Volume1/E-Book/C12_Interrupts.htm';
const MR = 'Lynch & Park, Modern Robotics (Cambridge University Press, 2017)';
const MR_URL = 'https://hades.mech.northwestern.edu/images/2/25/MR-v2.pdf';

// ---- Lesson 1: the H-bridge ----
// 12 V behind 0.1 Ω, 0.02 Ω per closed switch, and a running motor that draws a steady 2 A.
// S1 is upper left, S2 lower left, S3 upper right, S4 lower right.
const VS = 12, RS = 0.1, RON = 0.02, I_RUN = 2;
export function bridge({ s1 = false, s2 = false, s3 = false, s4 = false }) {
  const legs = (s1 && s2 ? 1 : 0) + (s3 && s4 ? 1 : 0);
  // a shorted leg is two switches in series; two shorted legs are in parallel
  if (legs) return { state: 'short', iMotor: 0, iSupply: VS / (RS + (2 * RON) / legs) };
  if (s1 && s4) return { state: 'forward', iMotor: I_RUN, iSupply: I_RUN };
  if (s2 && s3) return { state: 'reverse', iMotor: -I_RUN, iSupply: I_RUN };
  if ((s2 && s4) || (s1 && s3)) return { state: 'brake', iMotor: 0, iSupply: 0 };
  return { state: 'coast', iMotor: 0, iSupply: 0 };
}

const LX = 2.5, RX = 7.5, TOP = 7.0, MID = 4.0, BOT = 1.0;
// a switch between y0 (top) and y1 (bottom): two stubs and a lever, straight when closed
function switchShapes(x, y0, y1, closed, name) {
  return [
    { type: 'line', from: [x, y0], to: [x, y0 - 0.7] },
    { type: 'line', from: [x, y1], to: [x, y1 + 0.7] },
    closed
      ? { type: 'line', from: [x, y1 + 0.7], to: [x, y0 - 0.7], tone: 'accent', width: 3 }
      : { type: 'line', from: [x, y1 + 0.7], to: [x + 0.9, y0 - 0.9], tone: 'muted', width: 2 },
    { type: 'text', at: [x - 0.35, (y0 + y1) / 2 - 0.15], text: name, anchor: 'end', tone: closed ? 'accent' : 'muted' },
  ];
}
const STATE_TEXT = {
  forward: 'forward: S1 → motor → S4',
  reverse: 'reverse: S3 → motor → S2',
  brake: 'brake: the winding is shorted',
  coast: 'coast: no path through the motor',
  short: 'SHORT: a leg shoots through!',
};
function bridgeScene(c) {
  const b = bridge(c);
  const shapes = [
    { type: 'line', from: [LX, TOP], to: [RX, TOP] },
    { type: 'line', from: [LX, BOT], to: [RX, BOT] },
    { type: 'text', at: [5, TOP + 0.3], text: '+12 V', anchor: 'middle' },
    { type: 'text', at: [5, BOT - 0.75], text: 'ground', anchor: 'middle', tone: 'muted' },
    ...switchShapes(LX, TOP, MID, c.s1, 'S1'),
    ...switchShapes(LX, MID, BOT, c.s2, 'S2'),
    ...switchShapes(RX, TOP, MID, c.s3, 'S3'),
    ...switchShapes(RX, MID, BOT, c.s4, 'S4'),
    { type: 'line', from: [LX, MID], to: [4.2, MID] },
    { type: 'line', from: [5.8, MID], to: [RX, MID] },
  ];
  if (b.state === 'short') {
    for (const [x, on] of [[LX, c.s1 && c.s2], [RX, c.s3 && c.s4]]) {
      if (on) shapes.push({ type: 'line', from: [x - 0.15, TOP], to: [x - 0.15, BOT], tone: 'wrong', width: 5 });
    }
  } else if (b.state === 'forward' || b.state === 'reverse') {
    const dir = b.state === 'forward' ? 1 : -1;
    shapes.push({ type: 'arrow', from: [5 - 2 * dir, MID + 0.45], to: [5 + 2 * dir, MID + 0.45], tone: 'amber', width: 3 });
  } else if (b.state === 'brake') {
    const y = c.s2 ? BOT + 0.3 : TOP - 0.3;
    shapes.push({ type: 'polyline', points: [[LX + 0.3, MID - 0.3 * Math.sign(MID - y)], [LX + 0.3, y], [RX - 0.3, y], [RX - 0.3, MID - 0.3 * Math.sign(MID - y)]], tone: 'amber', dash: true, width: 2 });
  }
  shapes.push(
    { type: 'circle', at: [5, MID], r: 20, hollow: true, tone: b.state === 'forward' || b.state === 'reverse' ? 'amber' : 'muted' },
    { type: 'text', at: [5, MID - 0.2], text: 'M', anchor: 'middle' },
    { type: 'text', at: [5, 8.1], text: STATE_TEXT[b.state], anchor: 'middle', tone: b.state === 'short' ? 'wrong' : 'ink' },
  );
  return { x: [0, 10], y: [0, 8.6], aspect: 10 / 8.6, axes: null, grid: false, shapes };
}
const bridgeSim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 's1', label: 'S1 (upper left)', value: false },
    { type: 'toggle', id: 's2', label: 'S2 (lower left)', value: false },
    { type: 'toggle', id: 's3', label: 'S3 (upper right)', value: false },
    { type: 'toggle', id: 's4', label: 'S4 (lower right)', value: false },
  ],
  compute: (c) => bridge(c),
  draw: (c) => bridgeScene(c),
  readouts: [
    { label: 'motor current from the supply', unit: 'A', get: (s) => s.iMotor },
    { label: 'supply current', unit: 'A', get: (s) => s.iSupply },
  ],
};
const BRIDGE_TASKS = {
  reverse: { text: 'Run the motor in <b>reverse</b>', check: (c) => bridge(c).state === 'reverse', how: 'S2 and S3 on, S1 and S4 off' },
  low: { text: 'Brake the motor through the <b>two low switches</b>', check: (c) => c.s2 && c.s4 && !c.s1 && !c.s3, how: 'S2 and S4 on, S1 and S3 off' },
  high: { text: 'Brake the motor through the <b>two high switches</b>', check: (c) => c.s1 && c.s3 && !c.s2 && !c.s4, how: 'S1 and S3 on, S2 and S4 off' },
};

const hBridge = {
  id: 'power-u4-l1',
  title: 'The H-bridge',
  sources: [{ title: FIORE, where: '§14.4 Output Configurations (full bridge, shoot-through, dead time)', url: FIORE_144 }],
  steps: [
    {
      type: 'explain',
      text: 'To run a DC motor both ways from one supply, put it in an <b>H-bridge</b>: four switches (transistors) around the motor, two on each side. The switches are driven as <b>diagonal pairs</b>. Turn on the upper left and lower right, and current flows through the motor one way; turn on the other pair, and it flows the other way.',
      figure: { kind: 'scene', draw: () => bridgeScene({ s1: true, s4: true }) },
    },
    {
      type: 'sim',
      text: 'The motor draws 2 A when it runs. Turn on switches until it runs <b>forward</b> (current left to right).',
      sim: bridgeSim,
      goal: { check: (s) => s.state === 'forward', done: 'S1 and S4 form one diagonal: 2 A flows from the supply, through the motor left to right, and down to ground.' },
    },
    {
      type: 'choice',
      text: 'Which pair of switches runs the motor in <b>reverse</b>?',
      options: ['S2 and S3', 'S1 and S2', 'S1 and S3', 'S3 and S4'],
      answer: 0,
      hint: 'Reverse uses the other diagonal.',
      why: 'S3 and S2 send the current from the upper right, through the motor right to left, and down the left side to ground.',
    },
    {
      type: 'choice',
      text: 'What happens if <b>S1 and S2</b> are on at the same time?',
      options: [
        'They join the supply straight to ground through one leg, and only tiny resistances limit the current',
        'The motor runs twice as fast',
        'The motor brakes',
        'Nothing, because the motor is not in that path',
      ],
      answer: 0,
      hint: 'Follow the path from +12 V down the left side.',
      why: 'Two closed switches in one leg are a short across the supply: a huge current <b>shoots through</b> them. That can destroy the transistors in moments.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ v: pick(rng, [12, 24, 48]), rs: pick(rng, [0.05, 0.1, 0.2]) }),
      text: (v) => `A ${v.v} V supply with ${fmt(v.rs, 'Ω')} of internal resistance feeds an H-bridge whose switches each have r<sub>on</sub> = 20 mΩ. If one leg shoots through, how much current flows?`,
      answer: (v) => v.v / (v.rs + 2 * RON),
      unit: 'A',
      hint: 'The leg is two switches in series with the supply’s resistance: I = V / (R<sub>s</sub> + 2·r<sub>on</sub>).',
      solution: (v) => [`I = ${v.v} V / (${fmt(v.rs, 'Ω')} + 2 × 20 mΩ) = <b>${fmt(v.v / (v.rs + 2 * RON), 'A')}</b>`],
    },
    {
      type: 'explain',
      text: 'Real transistors take time to turn off. If a leg’s upper switch is told to turn on at the instant the lower one is told to turn off, both conduct for a moment and a pulse of current shoots through. The cure is <b>dead time</b>: a short gap after one switch is turned off before the other in its leg is turned on, matched to the devices’ rise and fall times.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ td: pick(rng, [100e-9, 250e-9, 500e-9]), f: pick(rng, [20e3, 50e3, 100e3]) }),
      text: (v) => `A bridge switches at ${fmt(v.f, 'Hz')}. Each period has two dead times of ${fmt(v.td, 's')}, when neither switch in a leg is on. What percentage of each period is dead time?`,
      answer: (v) => 2 * v.td * v.f * 100,
      unit: '%',
      hint: 'The period is 1/f, so the share is 2·t<sub>dead</sub>·f.',
      solution: (v) => [`2 × ${fmt(v.td, 's')} × ${fmt(v.f, 'Hz')} = <b>${formatValue(2 * v.td * v.f * 100, '%')}</b>`, 'The faster the switching, the bigger the share lost to dead time.'],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ task: pick(rng, ['reverse', 'low', 'high']) }),
      text: (v) => `${BRIDGE_TASKS[v.task].text}, then press Check.`,
      sim: bridgeSim,
      goal: { check: (s, c, v) => BRIDGE_TASKS[v.task].check(c) },
      hint: 'Never turn on both switches in one leg. A brake connects both ends of the motor to the same rail.',
      solution: (v) => [`<b>${BRIDGE_TASKS[v.task].how}</b>`],
    },
  ],
};

// ---- Lesson 2: PWM speed and current ripple ----
// The bridge chops 12 V at duty cycle D; a 1 mH winding smooths the current into a triangle
// about the steady 2 A the load draws.
const L_WIND = 1e-3;
export const ripple = (D, f) => (VS * D * (1 - D)) / (L_WIND * f);
function pwmScene(f, D) {
  const T = 1e6 / f, di = ripple(D, f), lo = I_RUN - di / 2, hi = I_RUN + di / 2;
  const shapes = [];
  for (const k of [0, 1, 2]) shapes.push({ type: 'rect', from: [k * T, 0], to: [Math.min((k + D) * T, 2.15 * T), 3.9], tone: 'amber' });
  shapes.push({ type: 'line', from: [0, I_RUN], to: [2.15 * T, I_RUN], tone: 'muted', dash: true });
  // the current at time t: up during each on-time, down during each off-time
  const at = (t) => {
    if (D >= 1) return I_RUN;
    const p = (t / T) % 1;
    return p < D ? lo + (di * p) / D : hi - (di * (p - D)) / (1 - D);
  };
  // a little past two periods, so the last tick's number isn't cut off at the edge
  const end = 2.15 * T;
  const corners = [0, D, 1, 1 + D, 2, 2 + D].map((k) => k * T).filter((t) => t < end);
  shapes.push({ type: 'polyline', points: [...corners, end].map((t) => [t, at(t)]), tone: 'accent', width: 3 });
  return { x: [0, end], y: [0, 4.6], axes: { x: 't (µs)', y: 'current (A)' }, shapes };
}
const pwmSim = {
  kind: 'scene',
  controls: [
    { id: 'f', label: 'PWM frequency', min: 1000, max: 40000, step: 1000, value: 1000, unit: 'Hz' },
    { id: 'D', label: 'duty cycle D', min: 5, max: 100, step: 5, value: 50, unit: '%' },
  ],
  compute: (c) => ({ vavg: (VS * c.D) / 100, di: ripple(c.D / 100, c.f) }),
  draw: (c) => pwmScene(c.f, c.D / 100),
  readouts: [
    { label: 'average voltage', unit: 'V', get: (s) => s.vavg },
    { label: 'ripple ΔI', unit: 'A', get: (s) => s.di },
  ],
};
// a setting on the grid for each sim-task ripple
const RIPPLE_TASKS = [{ D: 50, f: 10e3 }, { D: 20, f: 10e3 }, { D: 50, f: 25e3 }];

const pwm = {
  id: 'power-u4-l2',
  title: 'PWM speed and current ripple',
  sources: [
    { title: MODEL, where: '§3.4 Simple step-down converter (PWM motor speed control)', url: MODEL_URL },
    { title: VALVANO, where: '§12.6 DC Motor Interface with PWM', url: C12_URL },
    { title: MR, where: '§8.9.1 DC Motors and Gearing (eq. 8.103)', url: MR_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'To set a motor’s speed, a drive switches the bridge on and off thousands of times a second: <b>pulse-width modulation</b> (PWM). The <b>duty cycle</b> D is the fraction of each period that the switch is on, and the motor sees an average voltage of <b>D·V<sub>s</sub></b>. The winding’s inductance stops the current from following the pulses: it ramps up while the switch is on and down while it is off, a small <b>ripple</b> around a steady value.',
      figure: { kind: 'scene', draw: () => pwmScene(5000, 0.5) },
    },
    {
      type: 'sim',
      text: 'The amber bands are the on-times, the blue line the motor current. This drive runs from 12 V, the winding has L = 1 mH, and the load draws a steady 2 A on average (we hold it there to keep things simple). Keep D at 50 % and raise the frequency until the ripple is <b>0.2 A or less</b>.',
      sim: pwmSim,
      goal: {
        check: (s, c) => near(c.D, 50, 1e-9) && s.di <= 0.2 + 1e-9,
        done: 'At 15 kHz each on-time is so short that the current barely moves. The average voltage, and so the speed, is still set by D alone.',
      },
    },
    {
      type: 'explain',
      text: 'Where does the ripple come from? On average the winding’s back-emf and resistance take up D·V<sub>s</sub>, so during an on-time its inductance sees about V<sub>s</sub> − D·V<sub>s</sub>. With v = L·di/dt, over an on-time of D/f the current rises by <b>ΔI ≈ V<sub>s</sub>·D(1 − D)/(L·f)</b>, then falls by the same amount while the switch is off. (This follows from the motor equation V = k<sub>t</sub>ω + I·R + L·dI/dt; it is our derivation, not the book’s.)',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ d: pick(rng, [0.25, 0.6, 0.85]), vs: pick(rng, [12, 24]) }),
      text: (v) => `A PWM drive chops a ${v.vs} V supply at a duty cycle of ${Math.round(v.d * 100)} %. What average voltage does the motor see?`,
      answer: (v) => v.d * v.vs,
      unit: 'V',
      hint: 'V<sub>avg</sub> = D·V<sub>s</sub>.',
      solution: (v) => [`V<sub>avg</sub> = ${v.d} × ${v.vs} V = <b>${fmt(v.d * v.vs, 'V')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vs: pick(rng, [12, 24]), d: pick(rng, [0.3, 0.5]), l: pick(rng, [0.5e-3, 2e-3]), f: pick(rng, [5e3, 20e3]) }),
      text: (v) => `A ${v.vs} V drive runs a motor with L = ${fmt(v.l, 'H')} at D = ${Math.round(v.d * 100)} % and ${fmt(v.f, 'Hz')}. What is the current ripple ΔI?`,
      answer: (v) => (v.vs * v.d * (1 - v.d)) / (v.l * v.f),
      unit: 'A',
      hint: 'ΔI ≈ V<sub>s</sub>·D(1 − D)/(L·f).',
      solution: (v) => [`ΔI = ${v.vs} × ${v.d} × ${Number((1 - v.d).toFixed(2))} / (${fmt(v.l, 'H')} × ${fmt(v.f, 'Hz')}) = <b>${fmt((v.vs * v.d * (1 - v.d)) / (v.l * v.f), 'A')}</b>`],
    },
    {
      type: 'choice',
      text: 'At a fixed frequency, which duty cycle gives the <b>largest</b> ripple?',
      options: ['50 %', '10 %', '90 %', '100 %'],
      answer: 0,
      hint: 'Look at D(1 − D).',
      why: 'D(1 − D) peaks at D = 0.5, where it is 0.25. At 100 % the switch never turns off and there is no ripple at all.',
    },
    {
      type: 'choice',
      text: 'A drive switches at 4 kHz and the motor <b>whines</b>. Why?',
      options: [
        'The current pulsations shake the motor mechanically, and 4 kHz is in the audible range',
        'The motor is overloaded',
        'The bridge is shooting through',
        'The duty cycle is too high',
      ],
      answer: 0,
      hint: 'People hear roughly 20 Hz to 20 kHz.',
      why: 'Motors turn current pulsations into vibration. With the PWM frequency in the audible range you can hear it, which is one reason drives often switch above about 20 kHz.',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const t = pick(rng, RIPPLE_TASKS);
        return { ...t, di: ripple(t.D / 100, t.f) };
      },
      text: (v) => `Set the drive so the current ripple is <b>${fmt(v.di, 'A')}</b>, then press Check.`,
      sim: pwmSim,
      goal: { check: (s, c, v) => near(s.di, v.di, 0.02) },
      hint: 'ΔI = 12 V × D(1 − D) / (1 mH × f). Pick a duty cycle, then solve for f.',
      solution: (v) => [`For example, <b>D = ${v.D} % at ${fmt(v.f, 'Hz')}</b>: 12 × ${v.D / 100} × ${Number((1 - v.D / 100).toFixed(2))} / (1 mH × ${fmt(v.f, 'Hz')}) = ${fmt(v.di, 'A')}`],
    },
  ],
};

// ---- Lesson 3: braking ----
// Robotics unit 2's motor: k = 0.02 (V·s/rad, the same number as k_t in N·m/A), R = 1 Ω,
// spinning at 600 rad/s, with J = 1e-5 kg·m² and friction b = 5e-6 N·m·s/rad. Shorted through
// R_b, the back-emf drives I = kω/(R + R_b), and J·dω/dt = −(b + k²/(R + R_b))·ω.
const K = 0.02, R_M = 1, W0 = 600, J = 1e-5, B = 5e-6;
export const brake = (Rb) => ({ i0: (K * W0) / (R_M + Rb), tau: J / (B + K ** 2 / (R_M + Rb)) });
const COAST_TAU = J / B;
function brakeScene(on, Rb) {
  const tau = on ? brake(Rb).tau : COAST_TAU;
  return {
    x: [0, 0.5],
    y: [0, 720],
    axes: { x: 't (s)', y: 'ω (rad/s)' },
    shapes: [
      plot((t) => W0 * Math.exp(-t / COAST_TAU), 0, 0.5, { tone: 'muted', dash: true, width: 1.5, n: 60 }),
      plot((t) => W0 * Math.exp(-t / tau), 0, 0.5, { tone: 'accent', width: 3, n: 160 }),
    ],
  };
}
const brakeSim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 'on', label: 'Brake (low switches on)', value: false },
    { id: 'Rb', label: 'braking resistor R_b', min: 0, max: 5, step: 0.25, value: 0, unit: 'Ω' },
  ],
  compute: (c) => {
    const b = brake(c.Rb);
    return c.on ? { i0: b.i0, tau: b.tau, torque: K * b.i0 } : { i0: 0, tau: COAST_TAU, torque: 0 };
  },
  draw: (c) => brakeScene(c.on, c.Rb),
  readouts: [
    { label: 'braking current at the start', unit: 'A', get: (s) => s.i0 },
    { label: 'time constant', unit: 's', get: (s) => s.tau },
    { label: 'braking torque at the start', unit: 'N·m', get: (s) => s.torque },
  ],
};

const braking = {
  id: 'power-u4-l3',
  title: 'Braking',
  sources: [
    { title: MR, where: '§8.9.1 DC Motors and Gearing (eq. 8.103, a motor run as a generator)', url: MR_URL },
    { title: FIORE, where: '§14.4 Output Configurations (the full bridge)', url: FIORE_144 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A DC motor obeys V = k<sub>t</sub>ω + I·R + L·dI/dt. The k<sub>t</sub>ω term, the back-emf, is what lets a motor run as a <b>generator</b>: switch the drive off while the rotor spins and k·ω is still there. To <b>coast</b>, leave the winding open: no current flows, and only friction slows it. To <b>brake</b>, turn on the bridge’s two low switches so the winding is shorted, perhaps through a resistor R<sub>b</sub>. The back-emf then drives a current I = kω/(R + R<sub>b</sub>), and its torque opposes the motion.',
      figure: { kind: 'scene', draw: () => brakeScene(true, 1) },
    },
    {
      type: 'sim',
      text: 'This motor (k = 0.02, R = 1 Ω) is spinning at 600 rad/s when the drive lets go. The dashed curve is coasting. We ignore the winding’s inductance and every loss but the friction b. Turn the brake on, then add braking resistance until the starting current is <b>3 A or less</b>.',
      sim: brakeSim,
      goal: {
        check: (s, c) => c.on && s.i0 <= 3 + 1e-9,
        done: 'R<sub>b</sub> = 3 Ω limits the current to 12 V / 4 Ω = 3 A, kinder to the switches and the winding, but the motor takes longer to stop.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [0.02, 0.05]), w: pick(rng, [300, 500]), r: pick(rng, [1, 2.5, 4]) }),
      text: (v) => `A motor with k = ${v.k} V·s/rad spins at ${v.w} rad/s. It is braked through a total resistance (winding plus R<sub>b</sub>) of ${v.r} Ω. What current flows at the start?`,
      answer: (v) => (v.k * v.w) / v.r,
      unit: 'A',
      hint: 'I = kω / (R + R<sub>b</sub>).',
      solution: (v) => [`back-emf = ${v.k} × ${v.w} = ${formatValue(v.k * v.w, 'V')}`, `I = ${formatValue(v.k * v.w, 'V')} / ${v.r} Ω = <b>${fmt((v.k * v.w) / v.r, 'A')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [0.02, 0.05]), i: pick(rng, [3, 8, 12]) }),
      text: (v) => `A motor with k<sub>t</sub> = ${v.k} N·m/A starts braking with ${v.i} A in its winding. How much braking torque does that make?`,
      answer: (v) => v.k * v.i,
      unit: 'N·m',
      hint: 'Torque = k<sub>t</sub>·I, whichever way the current flows.',
      solution: (v) => [`τ = ${v.k} × ${v.i} A = <b>${formatValue(v.k * v.i, 'N·m')}</b>`],
    },
    {
      type: 'choice',
      text: 'When the motor brakes to a stop, where does its kinetic energy go?',
      options: [
        'Into heat in the winding and the braking resistor',
        'Back into the 12 V supply',
        'Nowhere: it is stored in the motor',
        'Into the switches as stored charge',
      ],
      answer: 0,
      hint: 'The low switches are on, so the supply is not in the current’s path.',
      why: 'The motor is a generator driving a current around a loop of resistance, R + R<sub>b</sub>. Every joule of kinetic energy ends up as I²R heat there (plus a little in friction).',
    },
    {
      type: 'choice',
      text: 'What does a larger braking resistor R<sub>b</sub> do?',
      options: [
        'Lowers the braking current but makes the stop slower',
        'Raises the braking current and stops the motor faster',
        'Makes no difference to the stop',
        'Turns braking into coasting with no current',
      ],
      answer: 0,
      hint: 'Look at I = kω/(R + R<sub>b</sub>) and the time constant in the sim.',
      why: 'More resistance means less current, so less braking torque and a longer time constant: a gentler, slower stop.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ rb: pick(rng, [1, 2, 4]) }),
      text: (v) => `Brake the motor so its speed falls with a time constant of <b>${fmt(brake(v.rb).tau, 's')}</b>, then press Check.`,
      sim: brakeSim,
      goal: { check: (s, c, v) => c.on && near(s.tau, brake(v.rb).tau, 0.01) },
      hint: 'τ = J / (b + k²/(R + R<sub>b</sub>)), with J = 10⁻⁵ kg·m², b = 5×10⁻⁶ N·m·s/rad, k = 0.02 and R = 1 Ω. A bigger R<sub>b</sub> gives a longer τ.',
      solution: (v) => [`Brake on with <b>R<sub>b</sub> = ${v.rb} Ω</b>: τ = 10⁻⁵ / (5×10⁻⁶ + 0.0004/${1 + v.rb}) = ${fmt(brake(v.rb).tau, 's')}`],
    },
  ],
};

export default { id: 'power-u4', title: 'Motor drives', lessons: [hBridge, pwm, braking] };
