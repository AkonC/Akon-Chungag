// Embedded Systems, Unit 5: polling vs interrupts; short handlers; shared data.
// Checked against Valvano & Yerraballi's Volume 1 (ch. 12 Interrupts, ch. 6 for volatile) and
// Valvano's EE445L e-book §2.8 (critical sections). The cost of one poll (0.1 ms) and the
// interrupt's start-up time (1 µs) are our own example numbers, and the lessons say so.
import { formatSI as fmt } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const VOL1 = 'Valvano & Yerraballi, Embedded Systems: Introduction to Arm Cortex-M Microcontrollers';
const C12 = 'https://users.ece.utexas.edu/~valvano/Volume1/E-Book/C12_Interrupts.htm';
const C6 = 'https://users.ece.utexas.edu/~valvano/Volume1/E-Book/C6_MicrocontrollerPorts.htm';
const BOOK = 'Valvano, Embedded Systems: Real-Time Interfacing (EE445L e-book)';
const CH2 = 'https://users.ece.utexas.edu/~valvano/EE445L/ebook/Chapter2_DigitalSampling.htm';

const EXACT = { relTol: 0 }; // whole-number answers
const ms = (x) => fmt(x / 1000, 's'); // a time given in ms, written with its prefix
const us = (x) => fmt(x / 1e6, 's'); // a time given in µs

// ---- Models (times in ms unless named) ----
export const POLL_COST = 0.1; // ms of CPU each check of the button takes (our example)
export const IRQ_START = 0.001; // ms from the press to the handler starting (our example: 1 µs)
// Polling every T ms: a press can wait a whole period, and the checks use POLL_COST of every T.
export const pollStats = (T, irq) => (irq ? { latency: IRQ_START, overhead: 0 } : { latency: T, overhead: (100 * POLL_COST) / T });
// Share of the CPU spent in an ISR of tUs µs run fKHz thousand times a second, in %:
// t µs × f kHz is t·f thousandths, so t·f / 10 per cent, exact for whole numbers.
export const loadPct = (tUs, fKHz) => (tUs * fKHz) / 10;
// main runs presses = presses + 1 as load (1), add (2), store (3); the ISR adds 1 to presses
// after main's step k (0: before the load). With interrupts off during the three steps, an
// ISR that lands in the middle waits until after the store.
export function race(k, guarded, start) {
  const at = guarded && k > 0 && k < 3 ? 3 : k;
  let mem = start, r0 = 0;
  const events = [];
  const isr = () => { mem += 1; events.push({ who: 'ISR', text: 'ISR +1', mem, waited: at !== k }); };
  if (at === 0) isr();
  r0 = mem; events.push({ who: 'main', text: 'load', r0, mem });
  if (at === 1) isr();
  r0 += 1; events.push({ who: 'main', text: 'add 1', r0, mem });
  if (at === 2) isr();
  mem = r0; events.push({ who: 'main', text: 'store', r0, mem });
  if (at === 3) isr();
  return { final: mem, expected: start + 2, events };
}

// ---------- Lesson 1: polling vs interrupts ----------

const PRESSES = [3.2, 9.7, 15.1]; // ms: when the button is pressed in the window shown
const WINDOW = 20;
function pollScene(T, irq) {
  const shapes = [];
  const MAIN = 2.2, BTN = 1.0;
  shapes.push(
    { type: 'text', at: [-0.4, MAIN], text: 'main', anchor: 'end', dy: 4, tone: 'muted' },
    { type: 'text', at: [-0.4, BTN], text: 'button', anchor: 'end', dy: 4, tone: 'muted' },
    { type: 'rect', from: [0, MAIN - 0.3], to: [WINDOW, MAIN + 0.3], tone: 'accent' },
  );
  if (!irq) {
    for (let t = 0; t <= WINDOW + 1e-9; t += T) shapes.push({ type: 'line', from: [t, MAIN - 0.45], to: [t, MAIN + 0.45], tone: 'amber', width: 2 });
  }
  for (const p of PRESSES) {
    const served = irq ? p + IRQ_START : Math.ceil(p / T - 1e-9) * T;
    shapes.push({ type: 'arrow', from: [p, BTN - 0.55], to: [p, BTN - 0.05], tone: 'ink', width: 2 });
    if (irq) {
      shapes.push({ type: 'rect', from: [p, MAIN - 0.45], to: [p + 0.35, MAIN + 0.45], tone: 'amber' });
    } else {
      shapes.push({ type: 'rect', from: [p, BTN + 0.08], to: [Math.min(served, WINDOW), BTN + 0.38], tone: 'wrong' });
    }
  }
  shapes.push({ type: 'line', from: [0, 0.1], to: [WINDOW, 0.1], tone: 'muted', width: 1 });
  for (let t = 0; t <= WINDOW; t += 5) shapes.push({ type: 'text', at: [t, 0.1], text: `${t} ms`, anchor: 'middle', dy: 14, tone: 'muted' });
  shapes.push({ type: 'text', at: [0, 3.2], text: irq ? 'amber: the handler runs at each press' : 'amber: a check · red: a press waiting', tone: 'muted' });
  return { x: [-3.4, WINDOW + 1], y: [-0.8, 3.5], aspect: 1.9, axes: null, grid: false, shapes };
}
const pollSim = {
  kind: 'scene',
  controls: [
    { id: 'T', label: 'Check the button every', min: 0.5, max: 10, step: 0.5, value: 5, unit: 'ms' },
    { type: 'toggle', id: 'irq', label: 'Use an interrupt', value: false },
  ],
  compute: (c) => pollStats(c.T, c.irq),
  draw: (c) => pollScene(c.T, c.irq),
  readouts: [
    { label: 'Worst-case latency', unit: 's', get: (s) => s.latency / 1000 },
    { label: 'CPU spent checking', unit: '%', get: (s) => s.overhead },
  ],
};
// The sim-task: polling only, readouts hidden; find the longest period that meets the spec.
const pollTaskSim = {
  kind: 'scene',
  controls: [{ id: 'T', label: 'Check the button every', min: 0.5, max: 10, step: 0.5, value: 10, unit: 'ms' }],
  compute: (c) => pollStats(c.T, false),
  draw: (c) => pollScene(c.T, false),
  readouts: [],
};
// Main-loop task lists for "how long can a press wait?" (ms).
const LOOPS = [[2.5, 4, 1.5], [6, 1.2, 0.8], [3.5, 3.5, 2], [0.7, 5.3, 1]];

const polling = {
  id: 'emb-u5-l1',
  title: 'Polling vs interrupts',
  sources: [
    { title: VOL1, where: 'ch. 12, §12.1 “Interrupt Concepts” (trigger flags; busy-wait vs interrupt synchronization; interface latency; when busy-wait is appropriate)', url: C12 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A program can learn that a button was pressed in two ways. With <b>busy-wait</b> (polling), the main loop checks the button’s flag itself, once per pass. With an <b>interrupt</b>, the hardware sets a <b>trigger flag</b> when the event happens, and the processor stops what it is doing and runs a short function, the <b>interrupt service routine</b> (ISR), then goes back. The time from the event to the software reading it is the <b>latency</b>.',
    },
    {
      type: 'sim',
      text: 'The main loop checks the button every T ms, and each check costs 0.1 ms of CPU (our example numbers). Our example interrupt starts its handler 1 µs after a press. Meet a spec of <b>at most 1 ms</b> latency while spending <b>less than 5 %</b> of the CPU on the button.',
      sim: pollSim,
      goal: {
        check: (s) => s.latency <= 1 && s.overhead < 5,
        done: 'Polling can’t do both: at T = 1 ms, checking already takes 10 % of the CPU, and a slower loop is too late. An interrupt answers within microseconds and costs nothing between presses, because the CPU does no checking at all.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ t: pick(rng, LOOPS) }),
      text: (v) => `A main loop runs three tasks taking <b>${v.t.map(ms).join('</b>, <b>')}</b>, then checks the button once. At worst, how long can a press wait before the program sees it?`,
      answer: (v) => v.t.reduce((a, b) => a + b, 0) / 1000,
      unit: 's',
      hint: 'The worst case is a press just after a check.',
      solution: (v) => [`A press just after a check waits for a whole pass of the loop.`, `${v.t.map((x) => String(x)).join(' + ')} = <b>${ms(v.t.reduce((a, b) => a + b, 0))}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ T: pick(rng, [0.5, 2, 4, 8]) }),
      text: (v) => `Each check of a flag costs <b>0.1 ms</b>. If the loop checks every <b>${ms(v.T)}</b>, what share of the CPU goes on checking, in %?`,
      answer: (v) => pollStats(v.T, false).overhead,
      unit: '%',
      hint: 'Divide the cost of one check by the time between checks.',
      solution: (v) => [`0.1 ms out of every ${String(v.T)} ms.`, `= <b>${Number(pollStats(v.T, false).overhead.toFixed(2))} %</b>.`],
    },
    {
      type: 'choice',
      text: 'When is <b>busy-wait</b> polling the right choice?',
      options: [
        'When the timing is predictable and the program has nothing else to do while it waits',
        'When several devices run at very different speeds',
        'When an event is rare but must be handled at once, like a power failure',
        'Whenever the latency must be as short as possible',
      ],
      answer: 0,
      hint: 'What does the CPU do while it polls?',
      why: 'Polling suits a simple, fixed job with predictable timing and nothing else to do. Interrupts suit variable timing, devices of different speeds, and rare but urgent events.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ L: pick(rng, [2, 3.5, 6]) }),
      text: (v) => `The readouts are hidden. Using polling only, set the <b>longest</b> check period that still keeps the worst-case latency within <b>${ms(v.L)}</b>, then press Check.`,
      sim: pollTaskSim,
      goal: { check: (s, c, v) => c.T === v.L },
      hint: 'The worst-case latency of polling is the time between checks.',
      solution: (v) => [`The worst case is one whole period, so T ≤ ${String(v.L)} ms.`, `The longest is <b>${ms(v.L)}</b>.`],
    },
  ],
};

// ---------- Lesson 2: short handlers ----------

const SPAN = 500; // µs of timeline shown
function loadScene(t, f) {
  const period = 1000 / f; // µs between interrupts
  const shapes = [];
  if (t >= period) {
    shapes.push({ type: 'rect', from: [0, 1.25], to: [SPAN, 2.35], tone: 'wrong' });
    shapes.push({ type: 'text', at: [SPAN / 2, 2.85], text: 'the ISRs can’t keep up', anchor: 'middle', tone: 'wrong' });
  } else {
    for (let s = 0; s < SPAN; s += period) {
      shapes.push({ type: 'rect', from: [s, 1.25], to: [Math.min(s + t, SPAN), 2.35], tone: 'amber' });
      if (s + t < SPAN) shapes.push({ type: 'rect', from: [s + t, 1.4], to: [Math.min(s + period, SPAN), 2.2], tone: 'accent' });
    }
    shapes.push({ type: 'text', at: [0, 2.85], text: 'amber: ISR · blue: main program', tone: 'muted' });
  }
  shapes.push({ type: 'line', from: [0, 0.9], to: [SPAN, 0.9], tone: 'muted', width: 1 });
  for (let x = 0; x <= SPAN; x += 100) shapes.push({ type: 'text', at: [x, 0.9], text: `${x} µs`, anchor: 'middle', dy: 14, tone: 'muted' });
  return { x: [-25, SPAN + 25], y: [0.2, 3.2], aspect: 2.4, axes: null, grid: false, shapes };
}
const tCtl = (value) => ({ id: 't', label: 'ISR time', min: 1, max: 40, step: 1, value, unit: 'µs' });
const loadSim = {
  kind: 'scene',
  controls: [tCtl(30), { id: 'f', label: 'Interrupts per second', min: 1, max: 40, step: 1, value: 20, unit: 'kHz' }],
  compute: (c) => ({ load: loadPct(c.t, c.f) }),
  draw: (c) => loadScene(c.t, c.f),
  readouts: [
    { label: 'CPU load from the ISR', unit: '%', get: (s) => s.load },
    { label: 'Left for the main program', unit: '%', get: (s) => Math.max(0, 100 - s.load) },
  ],
};
const loadTaskSim = {
  kind: 'scene',
  controls: [tCtl(40)],
  compute: (c, v) => ({ load: loadPct(c.t, v.f) }),
  draw: (c, v) => loadScene(c.t, v.f),
  readouts: [],
};
const LOAD_TASKS = [{ f: 10, b: 5 }, { f: 25, b: 10 }, { f: 8, b: 20 }, { f: 40, b: 12 }];
const longest = (f, b) => (b * 10) / f; // the longest whole-µs ISR within b % at f kHz

const handlers = {
  id: 'emb-u5-l2',
  title: 'Short handlers',
  sources: [
    { title: VOL1, where: 'ch. 12, §12.1 “Interrupt Concepts” (the ISR should execute as fast as possible; time in ISRs small next to the time between triggers; requests postponed while interrupts are disabled or the level is not high enough)', url: C12 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An ISR borrows the processor from the main program. A good one does its job and returns: read the new data, store it or set a flag, done. It shouldn’t wait in a loop for anything. Every microsecond spent in it is taken from everything else, so the time in ISRs must stay small compared with the time between interrupts.',
    },
    {
      type: 'sim',
      text: 'A sensor interrupts the processor at a steady rate. Keep the rate at <b>20 kHz</b> and find the <b>longest</b> ISR that keeps its CPU load at or below <b>10 %</b>.',
      sim: loadSim,
      goal: {
        check: (s, c) => c.f === 20 && loadPct(c.t, c.f) <= 10 && loadPct(c.t + 1, c.f) > 10,
        done: 'At 20 kHz an interrupt arrives every 50 µs, and 5 µs of that is 10 %. A 30 µs handler would take 60 % of the processor, and one of 50 µs or more could never finish before the next interrupt.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ t: pick(rng, [4, 12, 25]), f: pick(rng, [2, 5, 10]) }),
      text: (v) => `An ISR takes <b>${us(v.t)}</b> and runs at a rate of <b>${fmt(v.f * 1000, 'Hz')}</b>. What share of the CPU does it use, in %?`,
      answer: (v) => loadPct(v.t, v.f),
      unit: '%',
      hint: 'Time per run × runs per second gives the fraction of each second.',
      solution: (v) => [`${v.t} µs × ${v.f * 1000} runs per second = ${Number(((v.t * v.f) / 1000).toFixed(4))} s of every second.`, `= <b>${loadPct(v.t, v.f)} %</b>.`],
    },
    {
      type: 'explain',
      text: 'A long handler also delays other interrupts. A request is not lost while another ISR at the same level is running, it is <b>postponed</b> until that one returns. So the worst wait for an interrupt includes the longest handler that can be running when it arrives.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ a: pick(rng, [6, 15, 22]), c: pick(rng, [9, 18]) }),
      text: (v) => `Two other ISRs at the same level take <b>${us(v.a)}</b> and <b>${us(v.c)}</b>. A third interrupt arrives just as one of them starts. At worst, how long does it wait before its own handler can begin?`,
      answer: (v) => Math.max(v.a, v.c) / 1e6,
      unit: 's',
      hint: 'Only one of them can be running when it arrives. Which is worse?',
      solution: (v) => [`It waits for whichever ISR is running to finish; the worst is the longer one.`, `<b>${us(Math.max(v.a, v.c))}</b>.`],
    },
    {
      type: 'choice',
      text: 'Which of these belongs <b>inside</b> an ISR?',
      options: [
        'Read the new data, put it in a buffer or set a flag, and return',
        'Wait in a loop until the next byte arrives',
        'Send a long report over the UART',
        'Recompute the average of every sample so far',
      ],
      answer: 0,
      hint: 'The ISR should finish as fast as possible.',
      why: 'The ISR does the urgent part and hands the data to the main program, which does the slow work (reports, long sums) in its own time. Loops that wait don’t belong in an ISR at all.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, LOAD_TASKS),
      text: (v) => `The readouts are hidden. An interrupt runs at <b>${fmt(v.f * 1000, 'Hz')}</b>. Set the <b>longest</b> ISR that keeps its load at or below <b>${v.b} %</b>, then press Check.`,
      sim: loadTaskSim,
      goal: { check: (s, c, v) => c.t === longest(v.f, v.b) },
      hint: 'Load in % = t (µs) × f (kHz) / 10.',
      solution: (v) => [`t × ${v.f} / 10 ≤ ${v.b}, so t ≤ ${v.b} × 10 / ${v.f}.`, `<b>${longest(v.f, v.b)} µs</b>.`],
    },
  ],
};

// ---------- Lesson 3: shared data ----------

const START = 7;
function raceScene(k, guarded) {
  const r = race(k, guarded, START);
  const shapes = [];
  const MAIN = 2.3, ISR = 0.9;
  shapes.push(
    { type: 'text', at: [-0.15, MAIN], text: 'main', anchor: 'end', dy: 4, tone: 'muted' },
    { type: 'text', at: [-0.15, ISR], text: 'ISR', anchor: 'end', dy: 4, tone: 'muted' },
  );
  const mainSlots = r.events.map((e, j) => (e.who === 'main' ? j : null)).filter((j) => j !== null);
  if (guarded) shapes.push({ type: 'rect', from: [mainSlots[0] + 0.02, MAIN - 0.62], to: [mainSlots[2] + 0.98, MAIN + 0.62], tone: 'muted' });
  r.events.forEach((e, j) => {
    const y = e.who === 'main' ? MAIN : ISR;
    shapes.push({ type: 'rect', from: [j + 0.1, y - 0.4], to: [j + 0.9, y + 0.4], tone: e.who === 'main' ? 'accent' : 'amber' });
    shapes.push({ type: 'text', at: [j + 0.5, y], text: e.text, anchor: 'middle', dy: 4 });
    shapes.push({ type: 'text', at: [j + 0.5, -0.05], text: `${e.mem}`, anchor: 'middle', tone: 'ink' });
    if (e.who === 'main') shapes.push({ type: 'text', at: [j + 0.5, MAIN + 0.78], text: `R0 = ${e.r0}`, anchor: 'middle', tone: 'muted' });
  });
  shapes.push({ type: 'text', at: [-0.15, -0.05], text: 'presses', anchor: 'end', tone: 'muted' });
  if (guarded) shapes.push({ type: 'text', at: [4, 3.55], text: 'shaded: interrupts off', anchor: 'end', tone: 'muted' });
  return { x: [-1.3, 4.05], y: [-0.45, 3.8], aspect: 1.5, axes: null, grid: false, shapes };
}
const raceSim = {
  kind: 'scene',
  controls: [
    { id: 'k', label: 'ISR arrives after main’s step', min: 0, max: 3, step: 1, value: 0 },
    { type: 'toggle', id: 'guard', label: 'Interrupts off during the update', value: false },
  ],
  compute: (c) => race(c.k, c.guard, START),
  draw: (c) => raceScene(c.k, c.guard),
  readouts: [
    { label: 'presses at the end', unit: '', get: (s) => s.final },
    { label: 'presses should be', unit: '', get: (s) => s.expected },
  ],
};

const shared = {
  id: 'emb-u5-l3',
  title: 'Shared data',
  sources: [
    { title: VOL1, where: 'ch. 12, §12.1 “Interrupt Concepts” (a count shared with an ISR declared volatile; atomic sections: save PRIMASK, disable, run, restore; requests postponed, not dismissed)', url: C12 },
    { title: VOL1, where: 'ch. 6, §6.3 “I/O Programming and the Direction Register” (volatile forces the compiler to read a new value each time)', url: C6 },
    { title: BOOK, where: 'ch. 2, §2.8 “Critical Sections” (num = num + 1 is a non-atomic read-modify-write)', url: CH2 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An ISR and the main program often share a variable: the ISR counts button presses in <code>presses</code>, and main reads and changes it. Such a variable is declared <code>volatile</code>. That tells the C compiler its value can change without this code changing it, so the compiler must read it from memory every time rather than reuse a copy it read earlier.',
    },
    {
      type: 'explain',
      text: 'Now say main does <code>presses = presses + 1;</code>. To the processor that is three steps: <b>load</b> presses into a register, <b>add 1</b>, <b>store</b> it back. An interrupt can land between any two of them. If the ISR adds 1 to presses after main’s load but before its store, main then stores its old value plus 1, and the ISR’s update is lost. A sequence like this, which goes wrong if it is interrupted, is a <b>critical section</b>.',
    },
    {
      type: 'sim',
      text: 'presses starts at 7, and both main and the ISR add 1, so it should end at 9. Put the interrupt <b>in the middle</b> of main’s update (after step 1 or 2) and still make the count come out right.',
      sim: raceSim,
      goal: {
        check: (s, c) => (c.k === 1 || c.k === 2) && s.final === s.expected,
        done: 'With interrupts off for the three steps, the ISR’s request waits until main has stored 8, then the ISR adds 1: 9. Without the guard, the same timing ends at 8. The bug only shows when the interrupt lands in that small window, which is why it is so hard to find by testing.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ c: pick(rng, [12, 40, 99, 230]) }),
      text: (v) => `presses is <b>${v.c}</b>. Main loads it into a register; then an interrupt arrives and its ISR adds 1 to presses; then main adds 1 to its register and stores it. What is presses now?`,
      answer: (v) => v.c + 1,
      unit: '',
      tol: EXACT,
      hint: 'Main’s register still holds the value from before the ISR ran.',
      solution: (v) => [`The ISR makes presses ${v.c + 1}, but main’s register still holds ${v.c}.`, `Main stores ${v.c} + 1, so presses is <b>${v.c + 1}</b>, not ${v.c + 2}: one update was lost.`],
    },
    {
      type: 'explain',
      text: 'The cure is to make the update <b>atomic</b>: once started, it can’t be interrupted. On a Cortex-M, save the interrupt mask (PRIMASK), disable interrupts, do the update, then restore PRIMASK. An interrupt requested in the meantime isn’t lost, only <b>postponed</b> until interrupts are on again. So keep these sections short: each one delays every interrupt by up to its own length.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ s: pick(rng, [[4, 9, 6], [3, 2, 7], [12, 5, 8]]) }),
      text: (v) => `A program turns interrupts off three times, for <b>${v.s.map(us).join('</b>, <b>')}</b>, at different moments. At worst, how much later than usual can an interrupt’s handler start because of them?`,
      answer: (v) => Math.max(...v.s) / 1e6,
      unit: 's',
      hint: 'An interrupt can only be caught inside one section at a time.',
      solution: (v) => [`At worst it arrives just as the longest section starts, and waits for all of it.`, `<b>${us(Math.max(...v.s))}</b>.`],
    },
    {
      type: 'choice',
      text: 'presses is changed by an ISR. What does declaring it <code>volatile</code> do?',
      options: [
        'Makes the compiler read it from memory every time instead of reusing an earlier copy',
        'Makes presses = presses + 1 safe from interrupts',
        'Lets the ISR see the variable at all',
        'Keeps it in a register for speed',
      ],
      answer: 0,
      hint: 'Is volatile about the compiler, or about interrupts?',
      why: '<code>volatile</code> stops the compiler from assuming the value hasn’t changed. It does not make the load–add–store atomic: that still needs interrupts off around the update.',
    },
  ],
};

export default {
  id: 'emb-u5',
  title: 'Interrupts',
  lessons: [polling, handlers, shared],
};
