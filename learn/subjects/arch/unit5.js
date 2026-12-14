// Computer Architecture, Unit 5: pipelining; hazards and stalls; caches and hit rate.
// The pipeline charts follow Dive into Systems §5.7–5.8; the caches follow §11.3–11.4 and
// Severance's High Performance Computing §2.1. The bubble rule, the branch numbers and the
// small cache are our own teaching models, and the lessons say so.
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const DIS = 'Matthews, Newhall & Webb, Dive into Systems';
const dis = (p) => `https://diveintosystems.org/book/${p}`;
const HPC = 'Severance, High Performance Computing (Engineering LibreTexts)';
const HPC_URL = 'https://eng.libretexts.org/Bookshelves/Computer_Science/Programming_and_Computation_Fundamentals/High_Performance_Computing_(Severance)/02%3A_Modern_Computer_Architectures/2.01%3A_Memory';

const EXACT = { relTol: 0 }; // whole-number answers
const fix = (x, d = 2) => String(Number(x.toFixed(d)));

// ---- Models ----
// Cycles for n instructions on a k-stage CPU: one after another, or overlapped.
export const cycles = (n, k, piped) => (piped ? k + n - 1 : n * k);
// Our 5-stage model: a result is written in the last stage, so an instruction that reads it
// waits 2 cycles if it comes right behind, 1 with one instruction between, none with two.
export const bubbles = (gap, fwd) => (fwd ? 0 : Math.max(0, 2 - gap));
// Average cycles per instruction when a share f of instructions are branches, guessed right
// accPct % of the time, and each wrong guess costs p cycles. Kept in whole percent, so the
// 95 % boundary is exact.
export const branchCPI = (f, accPct, p) => 1 + (f * (100 - accPct) * p) / 100;
// A direct-mapped cache of `lines` lines, each `lineBytes` long, starting empty.
export function cacheRun(addrs, lines, lineBytes) {
  const tags = new Array(lines).fill(null);
  let hits = 0;
  const hit = [];
  for (const a of addrs) {
    const block = Math.floor(a / lineBytes), line = block % lines, tag = Math.floor(block / lines);
    const h = tags[line] === tag;
    if (h) hits++; else tags[line] = tag;
    hit.push(h);
  }
  return { hits, misses: addrs.length - hits, rate: addrs.length ? hits / addrs.length : 0, hit };
}
// Byte addresses of a loop over 64 ints (4 bytes each), taking every s-th element.
export function strideAddrs(s) {
  const out = [];
  for (let i = 0; i < 64; i += s) out.push(4 * i);
  return out;
}
// A loop that reads A[i] then B[i] for 64 ints: A starts at 0, B at byte b.
export function pairAddrs(b) {
  const out = [];
  for (let i = 0; i < 64; i++) out.push(4 * i, b + 4 * i);
  return out;
}
// Average access time: a hit with probability p takes `hit`, a miss goes to memory.
export const amat = (p, hit, mem) => p * hit + (1 - p) * mem;

const STAGE_TONES = ['accent', 'right', 'amber', 'muted'];

// ---------- Lesson 1: pipelining ----------

// Each instruction's stages against the clock. Rows run down from I1.
function pipeScene(n, k, piped, { total = true } = {}) {
  const T = cycles(n, k, piped);
  const W = Math.max(T, 10);
  const shapes = [];
  const label = T <= 24; // room for a letter in each cell
  for (let i = 0; i < n; i++) {
    const y = n - i, start = piped ? i : i * k;
    shapes.push({ type: 'text', at: [-0.3, y], text: `I${i + 1}`, anchor: 'end', dy: 4, tone: 'muted' });
    for (let j = 0; j < k; j++) {
      const x = start + j;
      shapes.push({ type: 'rect', from: [x + 0.06, y - 0.38], to: [x + 0.94, y + 0.38], tone: STAGE_TONES[j % 4] });
      if (label) shapes.push({ type: 'text', at: [x + 0.5, y], text: String(j + 1), anchor: 'middle', dy: 4 });
    }
  }
  shapes.push({ type: 'line', from: [0, 0.3], to: [W, 0.3], tone: 'muted', width: 1 });
  for (let t = 0; t <= W; t += W > 40 ? 10 : 5) shapes.push({ type: 'text', at: [t, 0.3], text: String(t), anchor: 'middle', dy: 14, tone: 'muted' });
  if (total) shapes.push({ type: 'text', at: [T, n + 0.9], text: `${T} cycles`, anchor: T > W / 2 ? 'end' : 'start', tone: 'ink' });
  return { x: [-2.2, W + 0.5], y: [-0.9, n + 1.4], aspect: 1.5, axes: null, grid: false, shapes };
}

const nCtl = (value) => ({ id: 'n', label: 'Instructions n', min: 1, max: 12, step: 1, value });
const pipeSim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 'piped', label: 'Pipelined', value: false },
    nCtl(2),
    { id: 'k', label: 'Stages k', min: 3, max: 6, step: 1, value: 4 },
  ],
  compute: (c) => {
    const T = cycles(c.n, c.k, c.piped);
    return { T, cpi: T / c.n };
  },
  draw: (c) => pipeScene(c.n, c.k, c.piped),
  readouts: [
    { label: 'Total cycles', unit: '', get: (s) => s.T },
    { label: 'Cycles per instruction', unit: '', get: (s) => s.cpi },
  ],
};
// The sim-task: k comes from the task, pipelining is on, and the readouts are hidden.
const pipeTaskSim = {
  kind: 'scene',
  controls: [nCtl(1)],
  compute: (c, v) => ({ T: cycles(c.n, v.k, true) }),
  draw: (c, v) => pipeScene(c.n, v.k, true, { total: false }),
  readouts: [],
};
const PIPE_TASKS = [{ k: 4, T: 14 }, { k: 5, T: 12 }, { k: 6, T: 15 }, { k: 3, T: 9 }];

const pipelining = {
  id: 'arch-u5-l1',
  title: 'Pipelining',
  sources: [
    { title: DIS, where: '§5.7 “Pipelining: Making the CPU Faster” (overlapped stages, a CPI of 1 once full, latency unchanged, throughput up)', url: dis('C5-Arch/pipelining.html') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Running one instruction takes several steps, called <b>stages</b>. In Dive into Systems’ four-stage CPU they are Fetch, Decode, Execute and WriteBack, one clock cycle each. If each instruction must finish before the next one starts, n instructions on a k-stage CPU take <b>n × k</b> cycles, and most of the hardware sits idle: while one instruction executes, the fetch circuit has nothing to do.',
      figure: { kind: 'scene', draw: () => pipeScene(4, 4, false) },
    },
    {
      type: 'explain',
      text: '<b>Pipelining</b> overlaps them. As soon as I1 moves from Fetch to Decode, I2 is fetched; a cycle later I3, and so on, so every stage works on a different instruction at once. The first instruction still needs k cycles, but after that one instruction finishes <b>every cycle</b>: n instructions take <b>k + n − 1</b> cycles.',
      figure: { kind: 'scene', draw: () => pipeScene(4, 4, true) },
    },
    {
      type: 'sim',
      text: 'Each row is one instruction and each coloured cell one stage, numbered 1 to k. Turn pipelining on, set <b>5 stages</b>, and find the <b>fewest instructions</b> that bring the average below <b>1.5 cycles per instruction</b>.',
      sim: pipeSim,
      goal: {
        check: (s, c) => c.piped && c.k === 5 && c.n === 9,
        done: 'With 5 stages, 9 instructions take 5 + 9 − 1 = 13 cycles, 13 / 9 ≈ 1.44 per instruction. 8 take 12 cycles, exactly 1.5. The longer the run, the closer the average gets to 1, because the k − 1 cycles of filling the pipeline are shared among more instructions.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [4, 5, 6]), n: pick(rng, [20, 50, 100]) }),
      text: (v) => `A <b>${v.k}-stage</b> pipelined CPU runs <b>${v.n} instructions</b> in a row, with no stalls. How many cycles from the first fetch to the last instruction finishing?`,
      answer: (v) => cycles(v.n, v.k, true),
      unit: '',
      tol: EXACT,
      hint: 'The first instruction takes k cycles; each one after it finishes one cycle later.',
      solution: (v) => [`k + n − 1 = ${v.k} + ${v.n} − 1.`, `<b>${cycles(v.n, v.k, true)}</b> cycles.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [4, 5, 6]), n: pick(rng, [10, 20, 50]) }),
      text: (v) => `How many times faster does a <b>${v.k}-stage</b> CPU run <b>${v.n} instructions</b> when it is pipelined than when it isn’t? (Give the speed-up, n·k over k + n − 1.)`,
      answer: (v) => cycles(v.n, v.k, false) / cycles(v.n, v.k, true),
      unit: '',
      hint: 'Work out both cycle counts and divide.',
      solution: (v) => {
        const a = cycles(v.n, v.k, false), b = cycles(v.n, v.k, true);
        return [`Without pipelining: ${v.n} × ${v.k} = ${a} cycles. Pipelined: ${v.k} + ${v.n} − 1 = ${b} cycles.`, `${a} / ${b} ≈ <b>${fix(a / b)}</b>, close to k = ${v.k} for a long run.`];
      },
    },
    {
      type: 'choice',
      text: 'A four-stage CPU is pipelined. How long does <b>one</b> instruction now take, from its fetch to its write-back?',
      options: [
        'Still 4 cycles: it passes through every stage, one cycle each',
        '1 cycle',
        'A quarter of a cycle',
        'It depends on how many instructions follow it',
      ],
      answer: 0,
      hint: 'Does pipelining remove any stage?',
      why: 'An instruction’s <b>latency</b>, the cycles from start to finish, doesn’t shrink. What rises is <b>throughput</b>: how many instructions finish per cycle, because the stages overlap.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, PIPE_TASKS),
      text: (v) => `The cycle count is hidden. On a pipelined <b>${v.k}-stage</b> CPU, set the number of instructions so the run takes exactly <b>${v.T} cycles</b>, then press Check.`,
      sim: pipeTaskSim,
      goal: { check: (s, c, v) => s.T === v.T },
      hint: 'k + n − 1 = T, so n = T − k + 1.',
      solution: (v) => [`n = ${v.T} − ${v.k} + 1 = <b>${v.T - v.k + 1}</b> instructions.`],
    },
  ],
};

// ---------- Lesson 2: hazards and stalls ----------

// I1 writes R1, `gap` independent instructions follow, then I2 reads R1. 5 stages.
function hazardScene(gap, fwd) {
  const b = bubbles(gap, fwd), rows = gap + 2, T = 5 + rows - 1 + b;
  const shapes = [];
  for (let i = 0; i < rows; i++) {
    const y = rows - i, last = i === rows - 1;
    shapes.push({ type: 'text', at: [-0.3, y], text: i === 0 ? 'I1' : last ? 'I2' : 'other', anchor: 'end', dy: 4, tone: i === 0 || last ? 'ink' : 'muted' });
    let x = i;
    for (let j = 0; j < 5; j++) {
      if (last && j === 2) {
        for (let q = 0; q < b; q++, x++) {
          shapes.push({ type: 'rect', from: [x + 0.06, y - 0.38], to: [x + 0.94, y + 0.38], tone: 'wrong' });
          shapes.push({ type: 'text', at: [x + 0.5, y], text: '–', anchor: 'middle', dy: 4 });
        }
      }
      const tone = i === 0 || last ? STAGE_TONES[j % 4] : 'muted';
      shapes.push({ type: 'rect', from: [x + 0.06, y - 0.38], to: [x + 0.94, y + 0.38], tone });
      shapes.push({ type: 'text', at: [x + 0.5, y], text: 'FDEMW'[j], anchor: 'middle', dy: 4 });
      x++;
    }
  }
  shapes.push({ type: 'text', at: [T, rows + 0.9], text: `${T} cycles`, anchor: 'end', tone: 'ink' });
  return { x: [-2.6, 9.6], y: [0, rows + 1.4], aspect: 2, axes: null, grid: false, shapes };
}

const hazardSim = {
  kind: 'scene',
  controls: [
    { id: 'gap', label: 'Instructions in between', min: 0, max: 3, step: 1, value: 0 },
    { type: 'toggle', id: 'fwd', label: 'Forwarding', value: false },
  ],
  compute: (c) => {
    const b = bubbles(c.gap, c.fwd);
    return { b, T: 5 + c.gap + 1 + b };
  },
  draw: (c) => hazardScene(c.gap, c.fwd),
  readouts: [
    { label: 'Bubbles', unit: '', get: (s) => s.b },
    { label: 'Total cycles', unit: '', get: (s) => s.T },
  ],
};

// Our branch model: 20 % of instructions are branches and a wrong guess costs 3 cycles.
const BRANCH_F = 0.2, PENALTY = 3, CPI_LIMIT = 1.03;
function branchScene(f, p, acc) {
  const cpi = branchCPI(f, acc, p), top = branchCPI(f, 50, p);
  const ymax = Math.ceil(top * 20 + 0.5) / 20;
  return {
    x: [50, 100], y: [0.95, ymax], aspect: 1.6,
    axes: { x: 'accuracy (%)', y: 'CPI' },
    shapes: [
      { type: 'polyline', points: [[50, top], [100, 1]], tone: 'accent' },
      { type: 'circle', at: [acc, cpi], tone: cpi <= CPI_LIMIT + 1e-12 ? 'right' : 'amber' },
    ],
  };
}
const accCtl = { id: 'acc', label: 'Prediction accuracy (%)', min: 50, max: 100, step: 5, value: 60 };
const branchSim = (withReadouts) => ({
  kind: 'scene',
  controls: [accCtl],
  compute: (c, v) => ({ cpi: branchCPI(v?.f ?? BRANCH_F, c.acc, v?.p ?? PENALTY) }),
  draw: (c, v) => branchScene(v?.f ?? BRANCH_F, v?.p ?? PENALTY, c.acc),
  readouts: withReadouts ? [{ label: 'Cycles per instruction', unit: '', get: (s) => s.cpi }] : [],
});
const BRANCH_TASKS = [
  { f: 0.25, p: 2, cpi: 1.1, acc: 80 },
  { f: 0.2, p: 3, cpi: 1.06, acc: 90 },
  { f: 0.15, p: 4, cpi: 1.09, acc: 85 },
  { f: 0.1, p: 5, cpi: 1.075, acc: 85 },
];

const hazards = {
  id: 'arch-u5-l2',
  title: 'Hazards & stalls',
  sources: [
    { title: DIS, where: '§5.8 “Advanced Pipelining Considerations”: 5.8.1 data hazards (bubbles, operand forwarding), 5.8.2 control hazards (stalls, flushing, branch prediction)', url: dis('C5-Arch/pipelining_advanced.html') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Overlap has a catch. If I2 uses a register that I1 is still computing, I2 can’t go ahead until the value exists: a <b>data hazard</b>. The pipeline makes I2 wait by slipping in <b>bubbles</b>, empty cycles in which it does nothing, and the whole run gets longer: a <b>stall</b>. Here we use a five-stage pipeline (F, D, E, M, W) with a simple rule of our own: I1’s result is ready <b>3 instructions later</b>, so I2 waits 2 cycles if it comes right behind, 1 with one instruction between, and none with two.',
    },
    {
      type: 'sim',
      text: 'I1 writes R1; I2 reads R1. Red cells are bubbles. With forwarding <b>off</b>, put the <b>fewest</b> independent instructions in between that let I2 run with <b>no bubbles</b>.',
      sim: hazardSim,
      goal: {
        check: (s, c) => !c.fwd && c.gap === 2,
        done: 'Two instructions in between give R1 time to be written before I2 needs it, so the useful work fills the slots the bubbles would have taken. Compilers reorder code this way when they can. Now try forwarding with nothing in between.',
      },
    },
    {
      type: 'explain',
      text: 'The value I2 needs exists at the end of I1’s <b>Execute</b> stage, cycles before WriteBack puts it in R1. <b>Operand forwarding</b> hands it straight from there to I2, so with forwarding our I2 needs no bubbles even right behind I1.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [8, 10, 12]), h: pick(rng, [1, 2, 3]) }),
      text: (v) => `In our 5-stage pipeline with <b>no forwarding</b>, a program of <b>${v.n} instructions</b> has <b>${v.h}</b> instruction${v.h > 1 ? 's' : ''} that use${v.h > 1 ? '' : 's'} the result of the instruction right before. How many cycles does it take?`,
      answer: (v) => 5 + v.n - 1 + 2 * v.h,
      unit: '',
      tol: EXACT,
      hint: 'Start from k + n − 1, then add 2 bubbles for each back-to-back pair.',
      solution: (v) => [`Without hazards: 5 + ${v.n} − 1 = ${5 + v.n - 1} cycles.`, `Each hazard adds 2 bubbles: ${5 + v.n - 1} + 2 × ${v.h} = <b>${5 + v.n - 1 + 2 * v.h}</b> cycles.`],
    },
    {
      type: 'explain',
      text: 'Branches cause a <b>control hazard</b>: the pipeline fetches the next instructions before it knows which way the branch goes. A CPU can stall until it knows, or use a <b>branch predictor</b> that guesses from the branch’s past. A right guess costs nothing; a wrong one means the fetched instructions must be thrown away (<b>flushed</b>). In our model 20 % of instructions are branches and a wrong guess costs 3 cycles, so the average cycles per instruction is 1 + 0.2 × (miss rate) × 3.',
    },
    {
      type: 'sim',
      text: 'Raise the predictor’s accuracy. Find the <b>least</b> accuracy that keeps the average at or below <b>1.03</b> cycles per instruction.',
      sim: branchSim(true),
      goal: {
        check: (s, c) => c.acc === 95,
        done: 'At 95 %, 1 in 20 branches is guessed wrong: 1 + 0.2 × 0.05 × 3 = 1.03. At 90 % it is 1.06. Every point of accuracy counts, which is why real predictors are so elaborate.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ f: pick(rng, [0.15, 0.2, 0.25]), acc: pick(rng, [85, 90, 95]), p: pick(rng, [2, 3, 4]) }),
      text: (v) => `<b>${Math.round(v.f * 100)} %</b> of a program’s instructions are branches, the predictor is right <b>${v.acc} %</b> of the time, and a wrong guess costs <b>${v.p} cycles</b>. What is the average number of cycles per instruction?`,
      answer: (v) => branchCPI(v.f, v.acc, v.p),
      unit: '',
      hint: 'CPI = 1 + (branch share) × (wrong share) × (penalty).',
      solution: (v) => [`1 + ${v.f} × ${fix((100 - v.acc) / 100)} × ${v.p}.`, `= <b>${fix(branchCPI(v.f, v.acc, v.p), 3)}</b> cycles per instruction.`],
    },
    {
      type: 'choice',
      text: 'What does <b>operand forwarding</b> do?',
      options: [
        'Passes a result from the stage that computed it straight to the next instruction, before it is written to the register',
        'Runs the waiting instruction ahead of the one it depends on',
        'Adds bubbles until the register has been written',
        'Guesses which way a branch will go',
      ],
      answer: 0,
      hint: 'Where does the value exist before WriteBack?',
      why: 'The result is known as soon as Execute finishes. Forwarding routes it to the next instruction’s Execute stage directly, so it doesn’t have to wait for WriteBack.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, BRANCH_TASKS),
      text: (v) => `The readout is hidden. Here <b>${Math.round(v.f * 100)} %</b> of instructions are branches and a wrong guess costs <b>${v.p} cycles</b>. Set the accuracy that gives exactly <b>${v.cpi}</b> cycles per instruction, then press Check.`,
      sim: branchSim(false),
      goal: { check: (s, c, v) => Math.abs(s.cpi - v.cpi) < 1e-9 },
      hint: 'Solve 1 + f × (miss share) × p = target for the miss share.',
      solution: (v) => [`Miss share = (${v.cpi} − 1) / (${v.f} × ${v.p}) = ${fix((v.cpi - 1) / (v.f * v.p))}.`, `Accuracy = <b>${v.acc} %</b>.`],
    },
  ],
};

// ---------- Lesson 3: caches and hit rate ----------

// 64 ints in four 64-byte lines (one row each): read every s-th one.
function strideScene(s) {
  const run = cacheRun(strideAddrs(s), 64, 64);
  const tone = new Array(64).fill('muted');
  strideAddrs(s).forEach((a, j) => { tone[a / 4] = run.hit[j] ? 'right' : 'wrong'; });
  const shapes = [];
  for (let i = 0; i < 64; i++) {
    const r = Math.floor(i / 16), x = i % 16, y = 3 - r;
    shapes.push({ type: 'rect', from: [x + 0.08, y + 0.12], to: [x + 0.92, y + 0.88], tone: tone[i] });
  }
  for (let r = 0; r < 4; r++) shapes.push({ type: 'text', at: [-0.2, 3.5 - r], text: `line ${r}`, anchor: 'end', dy: 4, tone: 'muted' });
  shapes.push({ type: 'text', at: [0, 4.35], text: 'red: miss · green: hit · grey: not read', tone: 'muted' });
  return { x: [-3.2, 16.2], y: [-0.1, 4.7], aspect: 2.6, axes: null, grid: false, shapes };
}
const strideCtl = { id: 's', label: 'Stride (elements)', min: 1, max: 16, step: 1, value: 1 };
const strideSim = {
  kind: 'scene',
  controls: [strideCtl],
  compute: (c) => {
    const run = cacheRun(strideAddrs(c.s), 64, 64);
    return { pct: 100 * run.rate, reads: run.hits + run.misses, misses: run.misses };
  },
  draw: (c) => strideScene(c.s),
  readouts: [
    { label: 'Hit rate', unit: '%', get: (s) => s.pct },
    { label: 'Reads', unit: '', get: (s) => s.reads },
    { label: 'Misses', unit: '', get: (s) => s.misses },
  ],
};

// Our small cache: 8 lines of 64 bytes (512 bytes). A is 64 ints at 0; B is 64 ints at b.
const LINES = 8, LINE = 64, CACHE = LINES * LINE;
function pairScene(b) {
  const shapes = [];
  const at = new Array(LINES).fill(null).map(() => []);
  for (let q = 0; q < 4; q++) {
    at[q].push({ name: `A${q}`, q });
    at[(b / LINE + q) % LINES].push({ name: `B${q}`, q });
  }
  for (let l = 0; l < LINES; l++) {
    const fight = at[l].length === 2 && at[l][0].q === at[l][1].q;
    const tone = fight ? 'wrong' : at[l].length ? 'accent' : 'muted';
    shapes.push({ type: 'rect', from: [l + 0.06, 0.6], to: [l + 0.94, 1.9], tone });
    shapes.push({ type: 'text', at: [l + 0.5, 0.25], text: String(l), anchor: 'middle', dy: 4, tone: 'muted' });
    at[l].forEach((x, j) => shapes.push({ type: 'text', at: [l + 0.5, 1.55 - 0.6 * j], text: x.name, anchor: 'middle', dy: 4 }));
  }
  shapes.push({ type: 'text', at: [0, 2.35], text: 'cache lines (red: A and B fight for a line)', tone: 'muted' });
  return { x: [-0.1, 8.1], y: [-0.1, 2.6], aspect: 2.4, axes: null, grid: false, shapes };
}
const pairSim = {
  kind: 'scene',
  controls: [{ id: 'b', label: 'B starts at byte', min: 256, max: 2048, step: 128, value: 1024 }],
  compute: (c) => ({ pct: 100 * cacheRun(pairAddrs(c.b), LINES, LINE).rate }),
  draw: (c) => pairScene(c.b),
  readouts: [{ label: 'Hit rate', unit: '%', get: (s) => s.pct }],
};

const caches = {
  id: 'arch-u5-l3',
  title: 'Caches & hit rate',
  sources: [
    { title: DIS, where: '§11.3 “Locality” (temporal and spatial) and §11.4 “CPU Caches” (hits and misses, 11.4.1 direct-mapped caches, 11.4.2 conflict misses)', url: dis('C11-MemHierarchy/caching.html') },
    { title: HPC, where: '§2.1 “Memory”: hit rate, average memory performance, unit stride, direct-mapped caches and thrashing', url: HPC_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Main memory is far slower than the CPU, so a small fast <b>cache</b> keeps copies of recently used data. If the data asked for is in the cache, that’s a <b>hit</b>; if not, a <b>miss</b>, and the CPU waits while it is fetched. A miss brings in a whole <b>line</b> (block) of neighbouring bytes, not just the one asked for. That pays off because programs tend to use nearby data soon (<b>spatial locality</b>) and the same data again (<b>temporal locality</b>).',
    },
    {
      type: 'sim',
      text: 'A loop reads an array of 64 ints (4 bytes each) through a cache with <b>64-byte lines</b>, so each row is one line of 16 ints. The stride is how many elements it moves each time. Find the <b>largest stride</b> that keeps the hit rate at <b>75 %</b> or more.',
      sim: strideSim,
      goal: {
        check: (s, c) => c.s === 4,
        done: 'With stride 4 each line is read 4 times: 1 miss, then 3 hits, 75 %. Stride 1 hits 15 times in 16. Once the stride reaches a whole line (16 ints), every read is a miss and the cache brings in 60 bytes the loop never uses.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ b: pick(rng, [1, 4]), L: pick(rng, [64, 128]), s: pick(rng, [1, 2, 4]) }),
      text: (v) => `A loop reads a long array of <b>${v.b}-byte</b> elements ${v.s === 1 ? '<b>in order</b>' : `taking every <b>${v.s}${v.s === 2 ? 'nd' : 'th'}</b> element`}, through a cache with <b>${v.L}-byte lines</b>. What hit rate does it get, in %?`,
      answer: (v) => 100 * (1 - (v.s * v.b) / v.L),
      unit: '%',
      hint: 'Each line costs one miss. How many reads land in one line?',
      solution: (v) => {
        const per = v.L / (v.s * v.b);
        return [`One line holds ${v.L / v.b} elements, and the loop reads ${per} of them: 1 miss, then ${per - 1} hits.`, `${per - 1} / ${per} = <b>${fix(100 * (1 - 1 / per))} %</b>.`];
      },
    },
    {
      type: 'explain',
      text: 'Where can a line go? In a <b>direct-mapped</b> cache each memory block has exactly one place: block number mod the number of lines. So addresses a whole cache size apart share a line. Our small cache has 8 lines of 64 bytes, 512 bytes in all. If a loop uses two arrays whose blocks keep landing on the same line, each read throws out the line the other one needs: every access misses. That is called <b>thrashing</b>.',
    },
    {
      type: 'sim',
      text: 'The loop reads A[i], then B[i], for 64 ints each. A starts at byte 0 and B at byte 1024, exactly 2 cache sizes later. Move B to a <b>higher</b> address that stops the thrashing, so the hit rate is above 90 %.',
      sim: pairSim,
      goal: {
        check: (s, c) => c.b > 1024 && s.pct > 90,
        done: 'Now A[i] and B[i] land on different lines, and each line serves 15 hits after its first miss. Only starts that are a multiple of 512 bytes from A thrash. Two blocks can share a line without trouble if the loop is done with one before it needs the other.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ p: pick(rng, [0.9, 0.95, 0.98]), h: pick(rng, [1, 2]), m: pick(rng, [60, 80, 100]) }),
      text: (v) => `A cache answers in <b>${v.h} ns</b> and hits <b>${Math.round(v.p * 100)} %</b> of the time; a miss goes to memory, which takes <b>${v.m} ns</b>. What is the average time per access, in ns?`,
      answer: (v) => amat(v.p, v.h, v.m),
      unit: 'ns',
      hint: 'Weigh each time by how often it happens.',
      solution: (v) => [`${v.p} × ${v.h} + ${fix(1 - v.p)} × ${v.m}.`, `= <b>${fix(amat(v.p, v.h, v.m))} ns</b>. Even a few % of misses dominate the average.`],
    },
    {
      type: 'choice',
      text: 'Why does a loop that reads an array <b>in order</b> mostly hit in the cache?',
      options: [
        'Each miss brings in a whole line, so the next elements are already there',
        'The compiler copies the whole array into registers',
        'The cache keeps every address the program has ever used',
        'Each element is read twice, and the second read hits',
      ],
      answer: 0,
      hint: 'What comes into the cache along with the element that missed?',
      why: 'That is spatial locality at work: one miss loads a line of neighbours, and the loop uses them next. Reading in order is the best case for a cache.',
    },
  ],
};

export default {
  id: 'arch-u5',
  title: 'Pipelines & caches',
  lessons: [pipelining, hazards, caches],
};
