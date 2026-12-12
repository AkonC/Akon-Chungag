// Computer Architecture, Unit 3: registers; memory addresses; the stack.
import { pick } from '../../js/random.js';
import { article } from '../../js/answer.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const DIS = 'Matthews, Newhall & Webb, Dive into Systems';
const DIS_URL = 'https://diveintosystems.org/book/';
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. IV (Digital)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/';

const EXACT = { relTol: 0 }; // whole-number answers
const row = (y) => (y - 34) / 52; // logic-drawing rows from y, so wires run straight
const hex = (n) => `0x${n.toString(16).toUpperCase()}`;
const bits = (n, w) => n.toString(2).padStart(w, '0');

// ---- Lesson 1: registers ----
// Two D flip-flops sharing one clock: a 2-bit register. q1 q0 are the stored bits at the
// start, d1 d0 the D inputs. The pads sit a row apart; CLK's wire climbs past D0's (a crossing).
export const register = (q1 = 0, q0 = 0, d1 = 0, d0 = 0) => ({
  sequential: true,
  inputs: [
    { id: 'D1', at: [0.25, row(34)], value: d1 === 1 },
    { id: 'D0', at: [0.25, row(112)], value: d0 === 1 },
    { id: 'CLK', at: [0.25, row(164)] },
  ],
  gates: [
    { id: 'F1', type: 'dff', in: ['D1', 'CLK'], at: [1.4, row(43)], init: q1, bend: [null, 0.9] },
    { id: 'F0', type: 'dff', in: ['D0', 'CLK'], at: [1.4, row(121)], init: q0, bend: [null, 0.9] },
  ],
  outputs: [{ id: 'q1', from: 'F1', label: 'Q1', at: [2.6, row(43)] }, { id: 'q0', from: 'F0', label: 'Q0', at: [2.6, row(121)] }],
});

const registers = {
  id: 'arch-u3-l1',
  title: 'Registers',
  sources: [
    { title: DIS, where: '§5.4.3 Storage Circuits: “CPU Register”', url: `${DIS_URL}C5-Arch/storagecircs.html` },
    { title: LIEC, where: 'ch. 10, “Edge-triggered latches: Flip-Flops”', url: `${LIEC_URL}DIGI_10.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A CPU <b>register</b> is a row of 1-bit storage cells that load together. Here, two D flip-flops share one clock, so this is a 2-bit register: on each rising edge of CLK, Q1 takes D1 and Q0 takes D0, both at once. A 64-bit register is the same idea, 64 cells wide. (Dive into Systems builds its register from D latches sharing one write-enable; the shared signal is what makes the bits one value.)',
      figure: { kind: 'logic', circuit: register() },
    },
    {
      type: 'sim',
      text: 'Load <b>Q1 Q0 = 1 0</b> into the register, then change the inputs to <b>D1 D0 = 0 1</b> without disturbing it.',
      sim: { kind: 'logic', circuit: register() },
      goal: {
        check: (s) => s.F1 === 1 && s.F0 === 0 && s.D1 === 0 && s.D0 === 1,
        done: 'Both bits loaded on the same rising edge. Changing D1 and D0 afterwards did nothing, because there was no new edge: the register holds 1 0 until it is clocked again.',
      },
    },
    {
      type: 'choice',
      text: 'When does a register built from flip-flops change its value?',
      options: ['Only on a rising edge of its clock', 'Whenever a D input changes', 'The whole time CLK is 1', 'Only while CLK is 0'],
      answer: 0,
      hint: 'Think about what you did in the last step to load 1 0.',
      why: 'Each flip-flop samples its D input only as the clock rises. Between edges the register holds its value, which is what lets the rest of the CPU read it while new inputs are being worked out.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [8, 16, 32]) }),
      text: (v) => `A CPU has <b>${v.n}</b> registers, numbered 0 to ${v.n - 1}. How many bits does an instruction need to name one of them?`,
      unit: '',
      tol: EXACT,
      answer: (v) => Math.log2(v.n),
      hint: 'k bits can name 2<sup>k</sup> different things.',
      solution: (v) => [`2<sup>k</sup> must reach ${v.n}.`, `2<sup>${Math.log2(v.n)}</sup> = ${v.n}, so <b>${Math.log2(v.n)}</b> bits.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [8, 12, 16]) }),
      text: (v) => `What is the largest unsigned number ${article(v.n)} <b>${v.n}-bit</b> register can hold?`,
      unit: '',
      tol: EXACT,
      answer: (v) => 2 ** v.n - 1,
      hint: 'All bits 1. That is one less than the next power of 2.',
      solution: (v) => [`All ${v.n} bits at 1 is 2<sup>${v.n}</sup> − 1.`, `2<sup>${v.n}</sup> − 1 = <b>${2 ** v.n - 1}</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, [{ t: [0, 1] }, { t: [1, 1] }, { t: [1, 0] }]),
      text: (v) => `Load <b>Q1 Q0 = ${v.t.join(' ')}</b>, then leave the inputs at D1 D0 = ${v.t.map((b) => 1 - b).join(' ')}, and press Check.`,
      sim: { kind: 'logic', circuit: register() },
      goal: { check: (s, c, v) => s.F1 === v.t[0] && s.F0 === v.t[1] && s.D1 === 1 - v.t[0] && s.D0 === 1 - v.t[1] },
      hint: 'Set both D inputs first, give CLK one rising edge, then change the D inputs.',
      solution: (v) => [
        `Set D1 D0 = ${v.t.join(' ')} and tap CLK up to 1: both bits load on that edge.`,
        `Now set D1 D0 = ${v.t.map((b) => 1 - b).join(' ')}. With no new rising edge, the register keeps ${v.t.join(' ')}.`,
      ],
    },
  ],
};

// ---- Lesson 2: memory addresses ----
// A 16-cell memory, one byte per address. The values are fixed so a lesson can ask for one.
export const CELLS = [23, 7, 91, 40, 5, 66, 18, 72, 3, 55, 31, 88, 12, 47, 60, 9];

function memoryScene(addr) {
  const shapes = [];
  // the four address lines, A3 first
  for (let k = 0; k < 4; k++) {
    const on = (addr >> (3 - k)) & 1;
    shapes.push(
      { type: 'rect', from: [0.3 + 1.1 * k, 5.6], to: [1.1 + 1.1 * k, 6.4], tone: on ? 'accent' : 'muted' },
      { type: 'text', at: [0.7 + 1.1 * k, 6.0], text: String(on), anchor: 'middle', dy: 5 },
      { type: 'text', at: [0.7 + 1.1 * k, 6.75], text: `A${3 - k}`, anchor: 'middle', tone: 'muted' },
    );
  }
  shapes.push({ type: 'text', at: [4.8, 6.0], text: `address ${hex(addr)} = ${addr}`, dy: 5, tone: 'accent' });
  // the cells, 4 to a row, address 0 at the top left
  CELLS.forEach((v, k) => {
    const c = k % 4, r = Math.floor(k / 4);
    const x0 = 0.2 + 2.05 * c, y1 = 5.0 - 1.2 * r;
    const sel = k === addr;
    shapes.push(
      { type: 'rect', from: [x0, y1 - 1.05], to: [x0 + 1.9, y1], tone: sel ? 'amber' : 'muted' },
      { type: 'text', at: [x0 + 0.12, y1 - 0.52], text: hex(k), dy: 5, tone: sel ? 'amber' : 'muted' },
      { type: 'text', at: [x0 + 1.45, y1 - 0.52], text: String(v), anchor: 'middle', dy: 5, ...(sel ? { tone: 'amber' } : {}) },
    );
  });
  return { x: [0, 8.5], y: [0, 7.1], aspect: 1.2, axes: null, grid: false, shapes };
}

const addressSlider = [{ id: 'a', label: 'Address', min: 0, max: 15, step: 1, value: 0 }];
const memorySim = {
  kind: 'scene',
  controls: addressSlider,
  compute: (c) => ({ addr: c.a, data: CELLS[c.a] }),
  draw: (c) => memoryScene(c.a),
  readouts: [
    { label: 'Address', unit: '', get: (s) => s.addr },
    { label: 'Data', unit: '', get: (s) => s.data },
  ],
};

const memory = {
  id: 'arch-u3-l2',
  title: 'Memory addresses',
  sources: [
    { title: LIEC, where: 'ch. 15, “Digital memory terms and concepts”', url: `${LIEC_URL}DIGI_15.html` },
    { title: DIS, where: '§5.2 The von Neumann Architecture (memory)', url: `${DIS_URL}C5-Arch/von.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Main memory is a long row of numbered cells, here one byte each. A cell’s number is its <b>address</b>; what it holds is its <b>data</b>. The CPU puts an address on the <b>address lines</b> and a decoder inside the memory picks out that one cell. With 4 address lines there are 2<sup>4</sup> = 16 patterns, so 16 cells can be reached; each extra line doubles that.',
      figure: { kind: 'scene', draw: () => memoryScene(0) },
    },
    {
      type: 'sim',
      text: 'Move the address to find the cell that holds <b>47</b>.',
      sim: memorySim,
      goal: {
        check: (s) => s.data === 47,
        done: '47 lives at address 13, which is 0xD, or 1101 on the address lines: A3, A2 and A0 are on.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [2, 8, 32]) }),
      text: (v) => `A memory holds <b>${v.k} KiB</b> (${v.k} × 1024 bytes), one byte per address. How many address lines does it need?`,
      unit: '',
      tol: EXACT,
      answer: (v) => Math.log2(v.k * 1024),
      hint: '1024 = 2<sup>10</sup>. Write the whole size as a power of 2.',
      solution: (v) => [
        `${v.k} × 1024 = 2<sup>${Math.log2(v.k)}</sup> × 2<sup>10</sup> = 2<sup>${Math.log2(v.k * 1024)}</sup> bytes.`,
        `So <b>${Math.log2(v.k * 1024)}</b> address lines.`,
      ],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [8, 10, 12]) }),
      text: (v) => `A memory has <b>${v.n}</b> address lines, and addresses start at 0. What is the highest address, as a decimal number?`,
      unit: '',
      tol: EXACT,
      answer: (v) => 2 ** v.n - 1,
      hint: 'There are 2<sup>n</sup> addresses, and the first one is 0.',
      solution: (v) => [`${v.n} lines give 2<sup>${v.n}</sup> = ${2 ** v.n} addresses: 0 to ${2 ** v.n - 1}.`, `The highest is <b>${2 ** v.n - 1}</b>.`],
    },
    {
      type: 'choice',
      text: 'Why are memory addresses usually written in hex?',
      options: [
        'Each hex digit is exactly 4 address bits, so it maps straight onto the lines',
        'Hex addresses take up less memory',
        'The memory counts in base 16 inside',
        'Hex can show negative addresses',
      ],
      answer: 0,
      hint: 'Compare 0xD with the address lines in the sim.',
      why: 'Every hex digit stands for 4 bits, so you can read the address lines off a hex address digit by digit: 0xD is 1101. The memory itself only sees the bits.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ a: pick(rng, [6, 11, 14]) }),
      text: (v) => `Set the address to <b>${hex(v.a)}</b> and press Check.`,
      sim: memorySim,
      goal: { check: (s, c, v) => s.addr === v.a },
      hint: 'Turn the hex digit into decimal: A is 10, B is 11, … F is 15.',
      solution: (v) => [`${hex(v.a)} is ${bits(v.a, 4)} in binary.`, `That is <b>${v.a}</b> in decimal.`],
    },
  ],
};

// ---- Lesson 3: the stack ----
// A fixed program of pushes and pops. The stack starts empty with SP = 512 (0x200) and, as on
// x86-64, grows toward lower addresses 8 bytes at a time.
const BASE = 512;
export const PROGRAM = [['push', 5], ['push', 12], ['pop'], ['push', 7], ['push', 30], ['pop'], ['push', 2], ['pop'], ['pop']];
export function stackAt(n) {
  const stack = [];
  for (const [op, v] of PROGRAM.slice(0, n)) {
    if (op === 'push') stack.push(v);
    else stack.pop();
  }
  return { stack, sp: BASE - 8 * stack.length, depth: stack.length, top: stack.length ? stack[stack.length - 1] : null };
}

function stackScene(n) {
  const s = stackAt(n);
  const shapes = [{ type: 'text', at: [0.2, 6.6], text: 'Program', tone: 'muted' }];
  PROGRAM.forEach(([op, v], k) => {
    const done = k < n, next = k === n;
    shapes.push({ type: 'text', at: [0.3, 6.0 - 0.62 * k], text: `${next ? '▶ ' : '   '}${op}${v === undefined ? '' : ` ${v}`}`, ...(next ? { tone: 'accent' } : done ? { tone: 'muted' } : {}) });
  });
  shapes.push({ type: 'text', at: [5.0, 6.6], text: 'Stack', tone: 'muted' });
  for (let i = 0; i < 4; i++) {
    const y1 = 6.0 - 1.1 * i;
    const filled = i < s.depth;
    shapes.push(
      { type: 'rect', from: [5.0, y1 - 0.95], to: [7.6, y1], tone: filled ? (i === s.depth - 1 ? 'amber' : 'accent') : 'muted' },
      { type: 'text', at: [4.85, y1 - 0.48], text: String(BASE - 8 * (i + 1)), anchor: 'end', dy: 5, tone: 'muted' },
    );
    if (filled) shapes.push({ type: 'text', at: [6.3, y1 - 0.48], text: String(s.stack[i]), anchor: 'middle', dy: 5 });
  }
  // SP points at the top value, or at the base (512) when the stack is empty
  const spY = s.depth ? 6.0 - 1.1 * (s.depth - 1) - 0.48 : 6.25;
  shapes.push(
    { type: 'arrow', from: [9.3, spY], to: [7.75, spY], tone: 'amber' },
    { type: 'text', at: [8.0, spY + 0.3], text: 'SP', tone: 'amber' },
    { type: 'text', at: [5.0, 1.15], text: 'lower addresses ↓', tone: 'muted' },
  );
  return { x: [0, 9.5], y: [0.8, 7.0], aspect: 1.35, axes: null, grid: false, shapes };
}

const stepper = [{ type: 'step', id: 'n', label: 'Instructions run', value: 0, max: PROGRAM.length, button: '▶ Run the next one' }];
const stackSim = {
  kind: 'scene',
  controls: stepper,
  compute: (c) => stackAt(c.n),
  draw: (c) => stackScene(c.n),
  readouts: [
    { label: 'SP', unit: '', get: (s) => s.sp },
    { label: 'Depth', unit: '', get: (s) => s.depth },
  ],
};

const theStack = {
  id: 'arch-u3-l3',
  title: 'The stack',
  sources: [
    { title: DIS, where: '§7.2 Common Instructions (the stack, push, pop)', url: `${DIS_URL}C7-x86_64/common.html` },
    { title: DIS, where: '§7.5 Functions in Assembly (call, ret, %rsp)', url: `${DIS_URL}C7-x86_64/functions.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'The <b>stack</b> is a region of memory used <b>last in, first out</b> (LIFO): the last value pushed is the first one popped. A register called the <b>stack pointer</b> (SP; on x86-64 it is <code>%rsp</code>) holds the address of the top value. On x86-64 the stack grows toward <b>lower</b> addresses: <b>push</b> moves SP down 8 bytes and writes the value there; <b>pop</b> reads the top value and moves SP back up 8. (The program here is simplified: real code pushes registers, as in <code>push %rbp</code>.)',
      figure: { kind: 'scene', draw: () => stackScene(2) },
    },
    {
      type: 'sim',
      text: 'Run the program one instruction at a time. Stop when the stack is <b>3 deep</b> for the first time.',
      sim: stackSim,
      goal: {
        check: (s) => s.depth === 3,
        done: 'Three values: 5 at the bottom, then 7, then 30 on top, with SP = 488 = 512 − 3 × 8. The 12 pushed earlier was popped off before 7 went on.',
      },
    },
    {
      type: 'choice',
      gen: (rng) => pick(rng, [{ a: 4, b: 9 }, { a: 6, b: 3 }, { a: 8, b: 1 }]),
      text: (v) => `A program runs <code>push ${v.a}</code>, <code>push ${v.b}</code>, then <code>pop</code>. What value does the pop give back?`,
      options: (v) => [String(v.b), String(v.a), String(v.a + v.b), 'Nothing: pop only moves SP'],
      answer: 0,
      hint: 'Last in, first out.',
      why: (v) => `${v.b} went on last, so it sits on top and comes off first. ${v.a} stays on the stack.`,
    },
    {
      type: 'numeric',
      gen: (rng) => ({ start: pick(rng, [4096, 2048, 1024]), k: pick(rng, [2, 3, 5]) }),
      text: (v) => `SP holds <b>${hex(v.start)}</b> (${v.start}). The program pushes <b>${v.k}</b> 8-byte values. What does SP hold now, in decimal?`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.start - 8 * v.k,
      hint: 'Each push moves SP down by 8.',
      solution: (v) => [`${v.k} pushes move SP down ${v.k} × 8 = ${8 * v.k} bytes.`, `${v.start} − ${8 * v.k} = <b>${v.start - 8 * v.k}</b>.`],
    },
    {
      type: 'choice',
      text: 'When one function calls another, what does the <code>call</code> instruction push onto the stack?',
      options: [
        'The return address: where to carry on once the called function is done',
        'The called function’s result',
        'Every register',
        'The called function’s code',
      ],
      answer: 0,
      hint: 'After the called function finishes, how does the CPU know where to go back to?',
      why: '<code>call</code> pushes the address of the next instruction and jumps to the function. At its end, <code>ret</code> pops that address back into the instruction pointer, so the caller carries on where it left off.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [12, 30, 2]) }),
      text: (v) => `Run the program until <b>${v.t}</b> is on top of the stack, then press Check.`,
      sim: stackSim,
      goal: { check: (s, c, v) => s.top === v.t },
      hint: 'Each push puts its value on top; each pop uncovers the one below.',
      solution: (v) => {
        const n = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((k) => stackAt(k).top === v.t);
        return [`${v.t} goes on top with instruction ${n}, <code>push ${v.t}</code>.`, `Stop after <b>${n}</b> instructions.`];
      },
    },
  ],
};

export default { id: 'arch-u3', title: 'Registers & memory', lessons: [registers, memory, theStack] };
