// Computer Architecture, Unit 4: opcodes and encoding; addressing modes; branches and loops.
// Lesson 1 uses a 16-bit format of our own (like Dive into Systems' example format); lessons 2
// and 3 use ARM64 assembly, as Dive into Systems ch. 9 writes it.
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const DIS = 'Matthews, Newhall & Webb, Dive into Systems';
const dis = (p) => `https://diveintosystems.org/book/${p}`;
const MODEL = 'Kuphaldt, Modular Electronics Learning Project: Assembly Language';
const MODEL_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_assembly.pdf';

const EXACT = { relTol: 0 }; // whole-number answers
const hex = (n, w = 1) => `0x${n.toString(16).toUpperCase().padStart(w, '0')}`;
const bits = (n, w) => n.toString(2).padStart(w, '0');

// ---- The teaching format: 4-bit opcode, then destination and two source registers ----
export const OPS = { 1: 'ADD', 2: 'SUB', 3: 'AND', 4: 'OR' };
export const encode = ({ op, rd, rs, rt }) => (op << 12) | (rd << 8) | (rs << 4) | rt;
export const decode = (w) => ({ op: (w >> 12) & 15, rd: (w >> 8) & 15, rs: (w >> 4) & 15, rt: w & 15 });
const asm = (f) => (OPS[f.op] ? `${OPS[f.op]} R${f.rd}, R${f.rs}, R${f.rt}` : `opcode ${f.op}: not used`);
const FIELDS = [
  { id: 'op', label: 'opcode', tone: 'amber' },
  { id: 'rd', label: 'Rd (result)', tone: 'accent' },
  { id: 'rs', label: 'Rs', tone: 'right' },
  { id: 'rt', label: 'Rt', tone: 'right' },
];

function encodeScene(f) {
  const w = encode(f);
  const b = bits(w, 16);
  const shapes = [];
  FIELDS.forEach((fl, k) => {
    for (let j = 0; j < 4; j++) {
      const i = 4 * k + j, x = 0.25 + 0.5 * i;
      shapes.push(
        { type: 'rect', from: [x, 2.3], to: [x + 0.45, 3.1], tone: fl.tone },
        { type: 'text', at: [x + 0.225, 2.7], text: b[i], anchor: 'middle', dy: 5 },
      );
    }
    shapes.push(
      { type: 'text', at: [1.2 + 2 * k, 3.55], text: fl.label, anchor: 'middle', tone: fl.tone },
      { type: 'text', at: [1.2 + 2 * k, 1.85], text: `${f[fl.id]} = ${hex(f[fl.id])}`, anchor: 'middle', tone: 'muted' },
    );
  });
  shapes.push(
    { type: 'text', at: [4.25, 1.0], text: `word ${hex(w, 4)}`, anchor: 'middle', tone: 'ink' },
    { type: 'text', at: [4.25, 0.35], text: asm(f), anchor: 'middle', tone: OPS[f.op] ? 'accent' : 'muted' },
  );
  return { x: [0, 8.5], y: [0, 4], aspect: 2.1, axes: null, grid: false, shapes };
}

const field = (id, label) => ({ id, label, min: 0, max: 15, step: 1, value: 0 });
const encodeSim = {
  kind: 'scene',
  controls: [field('op', 'opcode'), field('rd', 'Rd'), field('rs', 'Rs'), field('rt', 'Rt')],
  compute: (c) => ({ word: encode(c) }),
  draw: (c) => encodeScene(c),
  readouts: [{ label: 'the word read as a number', unit: '', get: (s) => s.word }],
};

const encoding = {
  id: 'arch-u4-l1',
  title: 'Opcodes and encoding',
  sources: [
    { title: DIS, where: '§5.6 Instruction Execution (the instruction format: opcode bits, operand bits, destination bits)', url: dis('C5-Arch/instrexec.html') },
    { title: MODEL, where: '§2 Tutorial: opcodes written in hexadecimal, and the mnemonics for them', url: MODEL_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'The CPU’s control unit reads an instruction as plain bits and splits them into <b>fields</b>. The high bits are the <b>opcode</b> (which operation), and the rest name the registers. Our teaching format packs one instruction into 16 bits: a 4-bit opcode, then Rd (where the result goes), Rs and Rt (the two sources). Real ARM instructions are 32 bits, with more fields, but the idea is the same.',
      figure: { kind: 'scene', draw: () => encodeScene({ op: 2, rd: 5, rs: 4, rt: 9 }) },
    },
    {
      type: 'sim',
      text: 'Opcode 1 is ADD, 2 is SUB, 3 is AND, 4 is OR. Encode <b>ADD R3, R1, R2</b> (R3 = R1 + R2).',
      sim: encodeSim,
      goal: {
        check: (s, c) => c.op === 1 && c.rd === 3 && c.rs === 1 && c.rt === 2,
        reach: () => ({ op: 1, rd: 3, rs: 1, rt: 2 }), // 65536 settings: too many to search
        done: 'Each field is one hex digit here, so the word reads straight off: 0x1312. The control unit sends the 1 to the ALU and the 3, 1 and 2 to the register file.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ k: pick(rng, [3, 5, 6, 7, 8]) }),
      text: (v) => `A format gives the opcode <b>${v.k} bits</b>. How many different opcodes can it have?`,
      answer: (v) => 2 ** v.k,
      tol: EXACT,
      hint: 'k bits make 2ᵏ patterns.',
      solution: (v) => [`${v.k} bits give 2<sup>${v.k}</sup> patterns.`, `<b>${2 ** v.k}</b> opcodes.`],
    },
    {
      type: 'choice',
      text: 'Why can our format name only <b>16 registers</b>?',
      options: ['Each register field is 4 bits wide', 'The opcode is 4 bits wide', 'The word is 16 bits long', 'There are 16 opcodes'],
      answer: 0,
      hint: 'How many bits does Rd get?',
      why: 'A 4-bit field holds 16 values, R0 to R15. A format with 5-bit register fields could name 32 registers, but would leave fewer bits for everything else.',
    },
    {
      type: 'numeric',
      gen: (rng) => {
        const f = { op: pick(rng, [1, 2, 3, 4]), rd: pick(rng, [6, 7, 10, 11, 12, 13]), rs: pick(rng, [1, 2, 3, 4, 5]), rt: pick(rng, [8, 9, 14, 15]) };
        return { w: encode(f), ask: pick(rng, ['rd', 'rt']) };
      },
      text: (v) => `In our format, which register does the word <b>${hex(v.w, 4)}</b> use as <b>${v.ask === 'rd' ? 'Rd (the result)' : 'Rt'}</b>? Give its number.`,
      answer: (v) => decode(v.w)[v.ask],
      tol: EXACT,
      hint: 'Each hex digit is one field: opcode, Rd, Rs, Rt.',
      solution: (v) => {
        const f = decode(v.w);
        return [`${hex(v.w, 4)} splits into ${f.op.toString(16).toUpperCase()} | ${f.rd.toString(16).toUpperCase()} | ${f.rs.toString(16).toUpperCase()} | ${f.rt.toString(16).toUpperCase()}: ${asm(f)}.`, `${v.ask === 'rd' ? 'Rd' : 'Rt'} is R<b>${f[v.ask]}</b>.`];
      },
    },
    {
      type: 'choice',
      text: 'Why do formats keep each field in the <b>same bits</b> for many instructions?',
      options: ['The decoder can send the same bits to the register file every time, with no extra logic', 'It makes the program shorter', 'It lets the CPU skip the fetch stage', 'It doubles the number of registers'],
      answer: 0,
      hint: 'Think of the decoder as wires from the instruction register.',
      why: 'If Rs is always bits 7 to 4, those four wires can go straight to the register file’s select input. Fixed positions keep the decoder simple and fast.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ op: pick(rng, [1, 2, 3, 4]), rd: pick(rng, [2, 5, 7, 12]), rs: pick(rng, [0, 3, 6, 9]), rt: pick(rng, [1, 4, 10, 15]) }),
      text: (v) => `Encode <b>${asm(v)}</b>, and press Check.`,
      sim: encodeSim,
      goal: { check: (s, c, v) => c.op === v.op && c.rd === v.rd && c.rs === v.rs && c.rt === v.rt, reach: (v) => ({ op: v.op, rd: v.rd, rs: v.rs, rt: v.rt }) },
      hint: 'Opcode 1 is ADD, 2 SUB, 3 AND, 4 OR. Then Rd, Rs, Rt in order.',
      solution: (v) => [`Opcode ${v.op} (${OPS[v.op]}), Rd ${v.rd}, Rs ${v.rs}, Rt ${v.rt}.`, `The word is <b>${hex(encode(v), 4)}</b>.`],
    },
  ],
};

// ---- Lesson 2: addressing modes ----
export const X0 = 0x2000;
// Six 4-byte words of memory (our own values), at 0x2000 to 0x2014.
export const MEM = { 0x2000: 17, 0x2004: 42, 0x2008: 96, 0x200c: 23, 0x2010: 61, 0x2014: 8 };
export const MODES = ['#imm', 'reg', '[x0]', '[x0, #imm]', '[x0, x1, lsl #2]'];
const MEM_ADDRS = Object.keys(MEM).map(Number);

export function operand(mode, { x0 = X0, x1, imm }) {
  switch (mode) {
    case '#imm': return { ea: null, value: imm };
    case 'reg': return { ea: null, value: x1 };
    case '[x0]': return { ea: x0, value: MEM[x0] };
    case '[x0, #imm]': return { ea: x0 + imm, value: MEM[x0 + imm] };
    default: return { ea: x0 + 4 * x1, value: MEM[x0 + 4 * x1] };
  }
}
const instr = (mode, c) => ({
  '#imm': `mov w2, #${c.imm}`,
  reg: 'mov w2, w1',
  '[x0]': 'ldr w2, [x0]',
  '[x0, #imm]': `ldr w2, [x0, #${c.imm}]`,
  '[x0, x1, lsl #2]': 'ldr w2, [x0, x1, lsl #2]',
}[mode]);
const FORM = { '#imm': 'constant', reg: 'register', '[x0]': 'memory', '[x0, #imm]': 'memory: base + offset', '[x0, x1, lsl #2]': 'memory: base + index × 4' };

function modeScene(c) {
  const mode = MODES[c.mode];
  const r = operand(mode, { x1: c.x1, imm: c.imm });
  const shapes = [
    { type: 'text', at: [0.2, 6.5], text: instr(mode, c), tone: 'accent' },
    { type: 'text', at: [0.2, 5.8], text: FORM[mode], tone: 'muted' },
    { type: 'text', at: [0.2, 4.8], text: `x0 = ${hex(X0)}`, tone: 'ink' },
    { type: 'text', at: [0.2, 4.1], text: `x1 = ${c.x1}`, tone: 'ink' },
    { type: 'text', at: [0.2, 2.9], text: r.ea === null ? 'no memory read' : `reads ${hex(r.ea)}`, tone: r.ea === null ? 'muted' : 'amber' },
    { type: 'text', at: [0.2, 2.2], text: `w2 = ${r.value}`, tone: 'right' },
  ];
  MEM_ADDRS.forEach((a, k) => {
    const y = 6.6 - 0.95 * k, sel = a === r.ea;
    shapes.push(
      { type: 'rect', from: [5.3, y - 0.8], to: [8.3, y], tone: sel ? 'amber' : 'muted' },
      { type: 'text', at: [5.45, y - 0.4], text: hex(a), dy: 5, tone: sel ? 'amber' : 'muted' },
      { type: 'text', at: [7.7, y - 0.4], text: String(MEM[a]), anchor: 'middle', dy: 5, ...(sel ? { tone: 'amber' } : {}) },
    );
  });
  return { x: [0, 8.5], y: [0.6, 7], aspect: 1.3, axes: null, grid: false, shapes };
}

const modeSim = {
  kind: 'scene',
  controls: [
    { id: 'mode', label: 'operand form (0 to 4)', min: 0, max: 4, step: 1, value: 0 },
    { id: 'imm', label: 'constant #', min: 0, max: 20, step: 4, value: 0 },
    { id: 'x1', label: 'x1', min: 0, max: 5, step: 1, value: 0 },
  ],
  compute: (c) => {
    const r = operand(MODES[c.mode], { x1: c.x1, imm: c.imm });
    return { value: r.value, reads: r.ea === null ? 0 : 1, ea: r.ea };
  },
  draw: (c) => modeScene(c),
  readouts: [
    { label: 'value loaded into w2', unit: '', get: (s) => s.value },
    { label: 'memory reads', unit: '', get: (s) => s.reads },
  ],
};
// Words to load with the scaled-index form (x1 picks the word).
const INDEX_TASKS = [1, 2, 4, 5];

const addressing = {
  id: 'arch-u4-l2',
  title: 'Addressing modes',
  sources: [
    { title: DIS, where: '§9.1 Diving into Assembly: Basics (instruction structure; constant, register and memory operands; Table 1)', url: dis('C9-ARM64/basics.html') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'An instruction’s operand can be a <b>constant</b> (<code>#8</code>: the number itself), a <b>register</b> (<code>w1</code>: what the register holds) or a <b>memory form</b> in square brackets: work out an address from registers and constants, then read memory there. These choices are the <b>addressing modes</b>.',
      figure: { kind: 'scene', draw: () => modeScene({ mode: 3, imm: 4, x1: 0 }) },
    },
    {
      type: 'sim',
      text: 'x0 holds 0x2000, the start of the table. Load the word at <b>0x2008</b> into w2 with the <b>base + offset</b> form, <code>[x0, #offset]</code> (form 3).',
      sim: modeSim,
      goal: {
        check: (s, c) => c.mode === 3 && c.imm === 8,
        done: '[x0, #8] adds 8 to x0: 0x2000 + 8 = 0x2008, so w2 gets 96. The offset is in bytes, and each word here is 4 bytes, so #8 skips two words.',
      },
    },
    {
      type: 'choice',
      text: 'Form 0, <code>mov w2, #12</code>, puts 12 in w2. How many times does it read memory?',
      options: ['None: the 12 is inside the instruction', 'Once, at address 12', 'Once, at 0x2000 + 12', 'Twice'],
      answer: 0,
      hint: 'Compare the "memory reads" readout for forms 0 and 3.',
      why: 'A constant operand travels inside the instruction’s own bits, so no data read is needed. That makes it fast, but it can only hold small numbers.',
    },
    {
      type: 'explain',
      text: 'The <b>scaled index</b> form <code>[x0, x1, lsl #2]</code> reads at x0 + x1 × 4 (lsl #2 shifts left twice, multiplying by 4). With 4-byte words, x1 is simply the word number: 0, 1, 2, … That is how a loop walks along an array: keep the start in x0 and count with x1.',
      figure: { kind: 'scene', draw: () => modeScene({ mode: 4, imm: 0, x1: 3 }) },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ x1: pick(rng, [2, 3, 6, 7, 9]) }),
      text: (v) => `With x1 = <b>${v.x1}</b>, how many bytes past x0 does <code>[x0, x1, lsl #2]</code> read?`,
      answer: (v) => 4 * v.x1,
      tol: EXACT,
      hint: 'lsl #2 multiplies x1 by 4.',
      solution: (v) => [`x1 × 4 = ${v.x1} × 4.`, `<b>${4 * v.x1}</b> bytes past x0.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ k: pick(rng, INDEX_TASKS) }),
      text: (v) => `Use form 4, the scaled index, to load the word at <b>${hex(X0 + 4 * v.k)}</b> into w2, and press Check.`,
      sim: modeSim,
      goal: { check: (s, c, v) => c.mode === 4 && c.x1 === v.k },
      hint: 'The address is 0x2000 + x1 × 4. Which x1 gives it?',
      solution: (v) => [`${hex(X0 + 4 * v.k)} − 0x2000 = ${4 * v.k} bytes = ${v.k} words.`, `Set x1 = <b>${v.k}</b>: w2 gets ${MEM[X0 + 4 * v.k]}.`],
    },
    {
      type: 'choice',
      text: 'Which form fits “the value in the variable whose address is in x0”?',
      options: ['[x0]', '#0', 'x0', '[x0, x1, lsl #2]'],
      answer: 0,
      hint: 'You want what is stored at the address, not the address itself.',
      why: '[x0] reads memory at the address x0 holds. Plain x0 would be the address itself, the way a C pointer differs from *pointer.',
    },
  ],
};

// ---- Lesson 3: branches and loops ----
// The listing: add n, n − 1, …, 1 into w0. Addresses 0x400, 0x404, … (4 bytes each).
export const LOOP_LINES = ['mov w0, #0', 'mov w1, #N', 'loop: add w0, w0, w1', 'sub w1, w1, #1', 'cmp w1, #0', 'b.gt loop', 'ret'];
export function runLoop(n) {
  const st = [];
  let w0 = 0, w1 = 0, line = 1, gt = false;
  const push = () => st.push({ pc: 0x400 + 4 * (line - 1), w0, w1, line });
  push();
  while (line !== 7 && st.length < 200) {
    if (line === 1) { w0 = 0; line = 2; } else if (line === 2) { w1 = n; line = 3; } else if (line === 3) { w0 += w1; line = 4; } else if (line === 4) { w1 -= 1; line = 5; } else if (line === 5) { gt = w1 > 0; line = 6; } else { line = gt ? 3 : 7; }
    push();
  }
  return st;
}
const LOOP_N = 5;
const TRACE = runLoop(LOOP_N);

function loopScene(k) {
  const s = TRACE[k];
  const shapes = [];
  LOOP_LINES.forEach((text, i) => {
    const y = 6.6 - 0.85 * i, on = s.line === i + 1;
    if (on) shapes.push({ type: 'text', at: [0.15, y], text: '▶', tone: 'amber' });
    shapes.push(
      { type: 'text', at: [0.6, y], text: hex(0x400 + 4 * i), tone: on ? 'amber' : 'muted' },
      { type: 'text', at: [2.4, y], text: text.replace('#N', `#${LOOP_N}`), tone: on ? 'amber' : 'ink' },
    );
  });
  shapes.push(
    { type: 'text', at: [0.6, 0.6], text: `PC = ${hex(s.pc)}`, tone: 'amber' },
    { type: 'text', at: [4.2, 0.6], text: `w0 = ${s.w0}`, tone: 'accent' },
    { type: 'text', at: [6.6, 0.6], text: `w1 = ${s.w1}`, tone: 'accent' },
  );
  return { x: [0, 8.5], y: [0.1, 7.1], aspect: 1.25, axes: null, grid: false, shapes };
}

const loopSim = {
  kind: 'scene',
  controls: [{ id: 'k', label: 'instructions run', min: 0, max: TRACE.length - 1, step: 1, value: 0 }],
  compute: (c) => TRACE[c.k],
  draw: (c) => loopScene(c.k),
  readouts: [
    { label: 'w0', unit: '', get: (s) => s.w0 },
    { label: 'w1', unit: '', get: (s) => s.w1 },
  ],
};

const branches = {
  id: 'arch-u4-l3',
  title: 'Branches and loops',
  sources: [
    { title: DIS, where: '§9.4.1 Preliminaries (cmp subtracts and sets the condition-code flags; b.gt, branch if greater than)', url: dis('C9-ARM64/preliminaries.html') },
    { title: DIS, where: '§9.4.3 Loops in Assembly (a compare, then a conditional branch back to the top)', url: dis('C9-ARM64/loops.html') },
    { title: MODEL, where: '§2.15–2.16 Examples: looping (a counter, a compare and a conditional jump back)', url: MODEL_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'The program counter (PC) normally moves to the next instruction, 4 bytes on. A <b>branch</b> loads the PC with another address instead. <code>cmp w1, #0</code> compares w1 with 0 and sets the condition flags; <code>b.gt loop</code> then branches back to <code>loop</code> only if w1 was <b>greater than</b> 0. Together they make a loop.',
      figure: { kind: 'scene', draw: () => loopScene(0) },
    },
    {
      type: 'sim',
      text: 'This program adds 5 + 4 + 3 + 2 + 1 into w0. Step through it until it reaches <b>ret</b>, watching the PC jump back at each b.gt.',
      sim: loopSim,
      goal: {
        check: (s) => s.line === 7,
        done: 'Five times round the loop: w0 = 15. The last cmp saw w1 = 0, which is not greater than 0, so b.gt fell through to ret. 22 instructions ran: 2 movs and 4 per pass.',
      },
    },
    {
      type: 'choice',
      text: 'What does <code>b.gt loop</code> change when it branches?',
      options: ['The PC, to the address of loop', 'w1, by subtracting 1', 'w0, by adding w1', 'The flags'],
      answer: 0,
      hint: 'A branch decides which instruction runs next.',
      why: 'A branch only writes the PC. The flags it tests were set earlier, by cmp.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [3, 4, 6, 7, 8, 10, 12]) }),
      text: (v) => `The same program starts with <code>mov w1, #${v.n}</code>. What is in w0 when it reaches ret?`,
      answer: (v) => (v.n * (v.n + 1)) / 2,
      tol: EXACT,
      hint: 'w0 collects n + (n − 1) + … + 1.',
      solution: (v) => [`w0 = ${v.n} + ${v.n - 1} + … + 1 = ${v.n} × ${v.n + 1} ÷ 2.`, `w0 = <b>${(v.n * (v.n + 1)) / 2}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [3, 4, 6, 7, 9]) }),
      text: (v) => `With <code>mov w1, #${v.n}</code>, how many instructions run before the program reaches ret?`,
      answer: (v) => 4 * v.n + 2,
      tol: EXACT,
      hint: 'Two movs, then add, sub, cmp and b.gt on every pass.',
      solution: (v) => [`2 + 4 × ${v.n}.`, `<b>${4 * v.n + 2}</b> instructions.`],
    },
    {
      type: 'choice',
      text: 'If <code>b.gt</code> were replaced by <code>b.ge</code> (branch if greater than or equal), what would happen?',
      options: ['One extra pass with w1 = 0, then w1 = −1 ends it', 'The loop would never end', 'The loop would run one pass fewer', 'Nothing would change'],
      answer: 0,
      hint: 'Is 0 ≥ 0?',
      why: 'At w1 = 0, b.ge still branches, so the loop adds 0 and subtracts again. Then w1 = −1 fails the test. w0 is the same, but four more instructions run: an off-by-one to watch for.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ w: pick(rng, [1, 2, 3, 4]) }),
      text: (v) => `Step to the moment <b>cmp</b> is about to check <b>w1 = ${v.w}</b>, and press Check.`,
      sim: loopSim,
      goal: { check: (s, c, v) => s.line === 5 && s.w1 === v.w },
      hint: 'cmp runs right after the sub that brings w1 down to that value.',
      solution: (v) => {
        const k = TRACE.findIndex((s) => s.line === 5 && s.w1 === v.w);
        return [`w1 reaches ${v.w} after ${LOOP_N - v.w} subs; cmp is next.`, `Set “instructions run” to <b>${k}</b>.`];
      },
    },
  ],
};

export default { id: 'arch-u4', title: 'Instruction sets', lessons: [encoding, addressing, branches] };
