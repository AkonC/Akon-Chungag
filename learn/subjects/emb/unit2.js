// Embedded Systems, Unit 2: the SysTick counter; accurate delays; pulse-width modulation.
// The numbers are the TM4C123's, as the book gives them (a 16 MHz crystal, 80 MHz with the PLL).
import { formatSI as fmt, near, article } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const BOOK = 'Valvano & Yerraballi, Embedded Systems: Introduction to Arm Cortex-M Microcontrollers';
const BOOK_URL = 'https://users.ece.utexas.edu/~valvano/Volume1/E-Book/';

const EXACT = { relTol: 0 }; // a RELOAD value is a whole number, and the − 1 matters
const MHZ = 1e6;
const BUS = 80 * MHZ, XTAL = 16 * MHZ;
const comma = (n) => n.toLocaleString('en-US');

// ---- The timing ----
// SysTick counts down from RELOAD to 0 and reloads, so RELOAD = n repeats every n + 1 clocks.
export const sysTickSeconds = (reload, fbus) => (reload + 1) / fbus;
// The fraction of each period a PWM wave spends high.
export const pwmDuty = (h, l) => h / (h + l);

// ---- Lesson 1: the SysTick counter ----
// A tiny RELOAD so every count can be seen: CURRENT runs 4 3 2 1 0 4 3 … one step per tick.
const DEMO_RELOAD = 4, TICKS = 6;
const currentAt = (t) => DEMO_RELOAD - (t % (DEMO_RELOAD + 1));
const countSet = (t) => t >= DEMO_RELOAD; // set going from 1 to 0, and stays set until read

function sysTickScene(t) {
  const shapes = [{ type: 'text', at: [-0.1, 2.75], text: `RELOAD = ${DEMO_RELOAD}`, tone: 'muted' }];
  for (let k = 0; k <= TICKS; k++) {
    const now = k === t;
    shapes.push(
      { type: 'rect', from: [k + 0.1, 1.05], to: [k + 0.9, 2.05], tone: now ? 'accent' : 'muted' },
      { type: 'text', at: [k + 0.5, 1.55], text: String(currentAt(k)), anchor: 'middle', dy: 6, tone: now ? 'ink' : 'muted' },
      { type: 'text', at: [k + 0.5, 0.6], text: `t${k}`, anchor: 'middle', tone: 'muted' },
    );
  }
  // the reload: after 0 comes RELOAD again
  shapes.push(
    { type: 'arrow', from: [4.9, 2.3], to: [5.1, 2.3], tone: 'amber' },
    { type: 'text', at: [5, 2.5], text: 'reload', anchor: 'middle', tone: 'amber' },
    { type: 'circle', at: [8.1, 1.55], r: 9, tone: countSet(t) ? 'amber' : 'muted', hollow: !countSet(t) },
    { type: 'text', at: [8.1, 0.6], text: 'COUNT', anchor: 'middle', tone: countSet(t) ? 'amber' : 'muted' },
  );
  return { x: [-0.2, 8.8], y: [0.2, 3], aspect: 2.4, axes: null, grid: false, shapes };
}

const tickSim = {
  kind: 'scene',
  controls: [{ type: 'step', id: 't', label: 'Clock ticks', value: 0, max: TICKS, button: '▶ Clock tick' }],
  compute: (c) => ({ current: currentAt(c.t), count: countSet(c.t) ? 1 : 0 }),
  draw: (c) => sysTickScene(c.t),
  readouts: [{ label: 'CURRENT', unit: '', get: (s) => s.current }],
};

const sysTick = {
  id: 'emb-u2-l1',
  title: 'The SysTick counter',
  sources: [
    { title: BOOK, where: '§9.2 SysTick Timer', url: `${BOOK_URL}C9_ArrayFunctionalDebugging.htm` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'The TM4C123’s Arm Cortex-M core, like most Cortex-M chips, has a simple timer called <b>SysTick</b>: a 24-bit counter that counts <b>down</b> once per bus clock. Its value is in a register called CURRENT. When CURRENT goes from 1 to 0, a flag called <b>COUNT</b> is set, and on the next clock CURRENT is loaded again from the <b>RELOAD</b> register. So with RELOAD = n the counter runs n, n − 1, …, 1, 0, n, … and repeats every <b>n + 1</b> ticks, not n. Here RELOAD is 4 so each step can be seen.',
      figure: { kind: 'scene', draw: () => sysTickScene(0) },
    },
    {
      type: 'sim',
      text: 'Press <b>▶ Clock tick</b> to advance the bus clock one tick at a time. Keep going until the <b>COUNT</b> flag is set.',
      sim: tickSim,
      goal: { check: (s) => s.count === 1, done: 'COUNT sets on the 4th tick, as CURRENT goes from 1 to 0. One more tick and CURRENT is back at 4: a full cycle is 5 ticks.' },
    },
    {
      type: 'choice',
      text: 'With <b>RELOAD = 4</b>, how many clock ticks does one full SysTick cycle take?',
      options: ['5', '4', '3', '8'],
      answer: 0,
      hint: 'List the values CURRENT takes before it repeats: 4, 3, …',
      why: 'CURRENT runs 4, 3, 2, 1, 0: five values, one per tick. RELOAD = n repeats every n + 1 ticks.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ f: pick(rng, [16, 50, 80]) * MHZ }),
      text: (v) => `The bus clock runs at <b>${fmt(v.f, 'Hz')}</b>. How long is one SysTick tick?`,
      unit: 's',
      answer: (v) => 1 / v.f,
      hint: 'The counter moves once per bus clock, so one tick lasts one clock period, 1/f.',
      solution: (v) => [`One tick is 1/f = 1/${fmt(v.f, 'Hz')}.`, `That is <b>${fmt(1 / v.f, 's')}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [15999, 39999, 79999]), f: pick(rng, [16, 80]) * MHZ }),
      text: (v) => `SysTick has <b>RELOAD = ${comma(v.n)}</b> and ${article(fmt(v.f, 'Hz'))} ${fmt(v.f, 'Hz')} bus clock. How often does COUNT get set?`,
      unit: 's',
      answer: (v) => sysTickSeconds(v.n, v.f),
      hint: 'RELOAD = n repeats every n + 1 ticks. Multiply by the length of one tick.',
      solution: (v) => [`One cycle is ${comma(v.n)} + 1 = ${comma(v.n + 1)} ticks.`, `${comma(v.n + 1)} / ${fmt(v.f, 'Hz')} = <b>${fmt(sysTickSeconds(v.n, v.f), 's')}</b>.`],
    },
    {
      type: 'choice',
      text: 'SysTick is a 24-bit counter. What is the <b>largest</b> value RELOAD can hold?',
      options: ['2²⁴ − 1 = 16,777,215', '2²⁴ = 16,777,216', '2¹⁶ − 1 = 65,535', '2³² − 1 = 4,294,967,295'],
      answer: 0,
      hint: 'n bits hold the values 0 to 2ⁿ − 1.',
      why: 'Twenty-four bits all set to 1 (0xFFFFFF) is 2²⁴ − 1 = 16,777,215. That gives the longest cycle, 2²⁴ ticks.',
    },
  ],
};

// ---- Lesson 2: accurate delays ----
const SCALE_MS = 20;
function delayScene(t) {
  const ms = t * 1e3;
  const shown = Math.min(ms, SCALE_MS);
  const labelX = Math.min(Math.max(shown / 2, 3), SCALE_MS - 3); // kept on the chart
  const shapes = [
    { type: 'rect', from: [0, 1], to: [Math.max(shown, 0.05), 2], tone: ms > SCALE_MS ? 'amber' : 'accent' },
    { type: 'line', from: [0, 0.8], to: [SCALE_MS, 0.8], tone: 'muted' },
    { type: 'text', at: [labelX, 2.35], text: `wait ${fmt(t, 's')}`, anchor: 'middle', tone: ms > SCALE_MS ? 'amber' : 'accent' },
  ];
  for (let m = 0; m <= SCALE_MS; m += 5) {
    shapes.push(
      { type: 'line', from: [m, 0.65], to: [m, 0.8], tone: 'muted' },
      { type: 'text', at: [m, 0.2], text: `${m} ms`, anchor: 'middle', tone: 'muted' },
    );
  }
  if (ms > SCALE_MS) shapes.push({ type: 'arrow', from: [SCALE_MS - 1.5, 1.5], to: [SCALE_MS + 0.9, 1.5], tone: 'amber' });
  return { x: [-1.5, SCALE_MS + 1.5], y: [-0.2, 2.75], aspect: 2.6, axes: null, grid: false, shapes };
}

// Whole ticks in ms milliseconds, in integer arithmetic (0.001 × 80e6 isn't exactly 80000).
const ticksIn = (ms, f) => ms * (f / 1000);
const delayTime = (c) => c.counts / (c.pll ? BUS : XTAL);
const delaySim = {
  kind: 'scene',
  controls: [
    { id: 'counts', label: 'Counts to wait', min: 40000, max: 1600000, step: 40000, value: 40000, unit: '' },
    { type: 'toggle', id: 'pll', label: 'PLL on (80 MHz)', value: true },
  ],
  compute: (c) => ({ t: delayTime(c) }),
  draw: (c) => delayScene(delayTime(c)),
  readouts: [{ label: 'Delay', unit: 's', get: (s) => s.t }],
};

const DELAY_TASKS = [
  { ms: 5, pll: true }, { ms: 15, pll: true }, { ms: 5, pll: false },
];

const delays = {
  id: 'emb-u2-l2',
  title: 'Accurate delays',
  sources: [
    { title: BOOK, where: '§10.2 Accurate Time Delays using SysTick', url: `${BOOK_URL}C10_FiniteStateMachines.htm` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'To wait an exact time, software can load RELOAD with <b>(counts − 1)</b>, write to CURRENT (any write clears it and the COUNT flag), and then loop until COUNT is set. That takes exactly <b>counts</b> ticks. With the PLL running the bus at 80 MHz, each tick is 12.5 ns. The bus clock comes from a <b>quartz crystal</b>, so the delay is very accurate: the LaunchPad’s crystal is within about ±50 parts per million.',
    },
    {
      type: 'sim',
      text: 'Set the number of counts to wait. The PLL switch picks the bus clock: 80 MHz when on, the bare 16 MHz crystal when off. Make a <b>2 ms</b> delay with the PLL on.',
      sim: delaySim,
      goal: { check: (s, c) => c.pll && near(s.t, 2e-3), done: '160,000 counts × 12.5 ns = 2 ms. So RELOAD gets 159,999.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ ms: pick(rng, [1, 2, 5]), f: pick(rng, [16, 80]) * MHZ }),
      text: (v) => `What value goes in RELOAD for a <b>${v.ms} ms</b> wait with ${article(fmt(v.f, 'Hz'))} ${fmt(v.f, 'Hz')} bus clock? (Type it without commas.)`,
      unit: '',
      tol: EXACT,
      answer: (v) => ticksIn(v.ms, v.f) - 1,
      hint: 'First find the number of ticks: time × frequency. RELOAD is one less than that.',
      solution: (v) => [`${v.ms} ms × ${fmt(v.f, 'Hz')} = ${comma(ticksIn(v.ms, v.f))} ticks.`, `RELOAD = ${comma(ticksIn(v.ms, v.f))} − 1 = <b>${comma(ticksIn(v.ms, v.f) - 1)}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ f: pick(rng, [16, 40, 50]) * MHZ }),
      text: (v) => `RELOAD is 24 bits wide. With a <b>${fmt(v.f, 'Hz')}</b> bus clock, what is the longest wait one SysTick cycle can make?`,
      unit: 's',
      answer: (v) => 2 ** 24 / v.f,
      hint: 'The largest RELOAD, 2²⁴ − 1, gives 2²⁴ ticks.',
      solution: (v) => [`2²⁴ = ${comma(2 ** 24)} ticks.`, `${comma(2 ** 24)} / ${fmt(v.f, 'Hz')} = <b>${fmt(2 ** 24 / v.f, 's')}</b>.`],
    },
    {
      type: 'choice',
      text: 'At 80 MHz one SysTick cycle can wait at most about 210 ms. How can a program wait <b>one second</b>?',
      options: ['Call a 10 ms wait 100 times in a loop', 'Write 80,000,000 to RELOAD', 'Wait for COUNT to be set twice as long', 'Clear CURRENT halfway through'],
      answer: 0,
      hint: 'Which option keeps every single wait within the 24-bit limit?',
      why: '80,000,000 doesn’t fit in 24 bits. Repeating a short, exact wait in a loop builds any length: 100 × 10 ms = 1 s.',
    },
    {
      type: 'choice',
      text: 'Why are SysTick delays on the LaunchPad so accurate?',
      options: [
        'The bus clock comes from a quartz crystal, good to about ±50 parts per million',
        'SysTick corrects itself against an internet time server',
        'The counter skips a tick whenever it runs fast',
        'The PLL measures the delay and fixes it afterwards',
      ],
      answer: 0,
      hint: 'Where does the bus clock come from?',
      why: 'The PLL multiplies a 16 MHz crystal’s frequency, so the bus clock is as good as the crystal: ±50 parts per million, about ±5 seconds a day.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, DELAY_TASKS),
      text: (v) => `Make a <b>${v.ms} ms</b> delay with the PLL <b>${v.pll ? 'on (80 MHz)' : 'off (16 MHz)'}</b>, then press Check.`,
      sim: delaySim,
      goal: { check: (s, c, v) => c.pll === v.pll && near(s.t, v.ms * 1e-3) },
      hint: (v) => `Counts = time × bus frequency = ${v.ms} ms × ${v.pll ? '80' : '16'} MHz.`,
      solution: (v) => {
        const n = ticksIn(v.ms, v.pll ? BUS : XTAL);
        return [`${v.ms} ms × ${v.pll ? '80' : '16'} MHz = ${comma(n)} counts.`, `Set the PLL ${v.pll ? 'on' : 'off'} and the counts to <b>${comma(n)}</b>.`];
      },
    },
  ],
};

// ---- Lesson 3: pulse-width modulation ----
// H high counts and L low counts of an 80 MHz clock, H + L = 8000: a 100 µs period (10 kHz).
const PERIOD = 8000, V_HIGH = 3.3, PERIOD_US = (PERIOD / BUS) * 1e6, SHOWN = 3;

function pwmScene(h) {
  const d = h / PERIOD;
  const end = SHOWN * PERIOD_US;
  let points;
  if (d <= 0) points = [[0, 0], [end, 0]]; // always low
  else if (d >= 1) points = [[0, V_HIGH], [end, V_HIGH]]; // always high
  else {
    points = [];
    for (let p = 0; p < SHOWN; p++) {
      const x0 = p * PERIOD_US, x1 = x0 + d * PERIOD_US;
      points.push([x0, 0], [x0, V_HIGH], [x1, V_HIGH], [x1, 0], [x0 + PERIOD_US, 0]);
    }
  }
  const avg = V_HIGH * d;
  return {
    x: [0, end],
    y: [-0.4, 4.4],
    aspect: 1.8,
    axes: { x: 'µs', y: 'V' },
    shapes: [
      { type: 'polyline', points, tone: 'accent' },
      { type: 'line', from: [0, avg], to: [end, avg], tone: 'amber', width: 2, dash: true },
      // lifted clear of the axis's own label when the average is near 0
      { type: 'text', at: [end - 4, Math.max(avg, 0.55)], text: `average ${fmt(avg, 'V')}`, anchor: 'end', dy: -6, tone: 'amber' },
    ],
  };
}

const pwmSim = {
  kind: 'scene',
  controls: [{ id: 'h', label: 'High counts H (of H + L = 8000)', min: 0, max: PERIOD, step: 400, value: 4000, unit: '' }],
  compute: (c) => ({ duty: pwmDuty(c.h, PERIOD - c.h), avg: V_HIGH * pwmDuty(c.h, PERIOD - c.h) }),
  draw: (c) => pwmScene(c.h),
  readouts: [
    { label: 'Duty cycle', unit: '', get: (s) => s.duty },
    { label: 'Average', unit: 'V', get: (s) => s.avg },
  ],
};

const DUTY_READS = [{ h: 1500, l: 6000 }, { h: 7000, l: 3000 }, { h: 2400, l: 5600 }, { h: 4500, l: 500 }];
const POWER = [2, 5].flatMap((p) => [0.25, 0.5, 0.8].map((d) => ({ p, d })));

const pwm = {
  id: 'emb-u2-l3',
  title: 'Pulse-width modulation',
  sources: [
    { title: BOOK, where: '§12.6 DC Motor Interface with PWM', url: `${BOOK_URL}C12_Interrupts.htm` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A pin is either fully on or fully off, yet a microcontroller can still deliver a <i>variable</i> amount of power with <b>pulse-width modulation</b> (PWM). The output is a square wave of <b>fixed frequency</b>: high for H counts, low for L, with H + L constant. Its <b>duty cycle</b> is the fraction of time it is high, D = H / (H + L), from 0 to 1. A motor or lamp fed this wave responds to its <b>average</b>, which is proportional to D and doesn’t depend on the frequency. So the power delivered is proportional to D too.',
      figure: { kind: 'scene', draw: () => pwmScene(2400) },
    },
    {
      type: 'sim',
      text: 'The wave runs at 10 kHz: H + L = 8000 counts of the 80 MHz clock. Slide H to set a <b>25%</b> duty cycle (D = 0.25).',
      sim: pwmSim,
      goal: { check: (s) => near(s.duty, 0.25), done: 'H = 2000 and L = 6000: high a quarter of the time. The average is a quarter of 3.3 V, about 0.83 V.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, DUTY_READS),
      text: (v) => `A PWM wave is high for <b>H = ${comma(v.h)}</b> counts and low for <b>L = ${comma(v.l)}</b>. What is its duty cycle, as a fraction from 0 to 1?`,
      unit: '',
      answer: (v) => pwmDuty(v.h, v.l),
      hint: 'D = H / (H + L).',
      solution: (v) => [`H + L = ${comma(v.h + v.l)}.`, `D = ${comma(v.h)} / ${comma(v.h + v.l)} = <b>${pwmDuty(v.h, v.l)}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [8000, 40000, 1600]) }),
      text: (v) => `A PWM wave on an 80 MHz clock has <b>H + L = ${comma(v.n)}</b> counts. What is its frequency?`,
      unit: 'Hz',
      answer: (v) => BUS / v.n,
      hint: 'One period lasts H + L ticks of 12.5 ns. Frequency is 1 / period.',
      solution: (v) => [`The period is ${comma(v.n)} × 12.5 ns = ${fmt(v.n / BUS, 's')}.`, `f = 80 MHz / ${comma(v.n)} = <b>${fmt(BUS / v.n, 'Hz')}</b>.`],
    },
    {
      type: 'choice',
      text: 'Why is a motor’s PWM frequency chosen to be <b>high</b>?',
      options: [
        'So the motor follows the average instead of starting and stopping with each pulse',
        'Because a higher frequency delivers more power',
        'Because the duty cycle can only change at high frequencies',
        'To make the pulses louder',
      ],
      answer: 0,
      hint: 'The average doesn’t depend on frequency. What would a very slow wave do to the motor?',
      why: 'With slow pulses the motor would lurch on and off. Fast enough, it can’t follow each pulse and responds to the average, which is set by the duty cycle alone.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, POWER),
      text: (v) => `A motor takes <b>${v.p} W</b> while the PWM signal is high. At a duty cycle of <b>${v.d}</b> (constant speed and load), what average power does it get?`,
      unit: 'W',
      answer: (v) => v.p * v.d,
      hint: 'Power flows only while the signal is high, so the average is the full power times the duty cycle.',
      solution: (v) => [`P_avg = P × D = ${v.p} W × ${v.d}.`, `That is <b>${fmt(v.p * v.d, 'W')}</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ d: pick(rng, [0.1, 0.6, 0.85]) }),
      text: (v) => `Set the duty cycle to <b>${v.d}</b>, then press Check.`,
      sim: pwmSim,
      goal: { check: (s, c, v) => near(s.duty, v.d) },
      hint: 'H = D × (H + L), and H + L = 8000.',
      solution: (v) => [`H = ${v.d} × 8000 = ${comma(Math.round(v.d * PERIOD))}.`, `Slide H to <b>${comma(Math.round(v.d * PERIOD))}</b>.`],
    },
  ],
};

export default { id: 'emb-u2', title: 'Timers & PWM', lessons: [sysTick, delays, pwm] };
