// Computer Architecture, Unit 1: bits, bytes and hex; the half and full adder;
// fetch–decode–execute.
import { pick, randInt } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const DIS = 'Matthews, Newhall & Webb, Dive into Systems';
const DIS_URL = 'https://diveintosystems.org/book/';
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. IV (Digital)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/';

const EXACT = { relTol: 0 }; // whole-number answers: 255 is not 256

// ---- Lesson 1: bits, bytes and hex ----
const PLACES = [128, 64, 32, 16, 8, 4, 2, 1];
const BIT_IDS = ['b7', 'b6', 'b5', 'b4', 'b3', 'b2', 'b1', 'b0'];
const bitsOf = (n) => PLACES.map((p) => (n & p ? 1 : 0));
const bin = (n, width) => n.toString(2).padStart(width, '0');
const bin8 = (n) => `${bin(n, 8).slice(0, 4)} ${bin(n, 8).slice(4)}`;
const hex = (n) => n.toString(16).toUpperCase();

// Eight cells, most significant bit on the left, place values above.
function byteScene(bits, { value = true, nibbles = false } = {}) {
  const n = bits.reduce((sum, b, k) => sum + b * PLACES[k], 0);
  const shapes = [];
  bits.forEach((b, k) => {
    const x = k + (nibbles && k >= 4 ? 0.3 : 0);
    shapes.push(
      { type: 'rect', from: [x + 0.08, 1.05], to: [x + 0.92, 2.05], tone: b ? 'accent' : 'muted' },
      { type: 'text', at: [x + 0.5, 1.55], text: String(b), anchor: 'middle', dy: 6 },
      { type: 'text', at: [x + 0.5, 2.25], text: String(PLACES[k]), anchor: 'middle', tone: 'muted' },
    );
  });
  if (nibbles) {
    shapes.push(
      { type: 'text', at: [2, 0.35], text: hex(n >> 4), anchor: 'middle', tone: 'amber' },
      { type: 'text', at: [6.3, 0.35], text: hex(n & 15), anchor: 'middle', tone: 'amber' },
      { type: 'line', from: [0.1, 0.85], to: [3.9, 0.85], tone: 'amber', width: 2 },
      { type: 'line', from: [4.4, 0.85], to: [8.2, 0.85], tone: 'amber', width: 2 },
    );
  } else if (value) {
    shapes.push({ type: 'text', at: [4, 0.3], text: `= ${n}   (0x${hex(n).padStart(2, '0')})`, anchor: 'middle', tone: 'accent' });
  }
  return { x: [0, nibbles ? 8.3 : 8], y: [0, 2.7], aspect: 2.6, axes: null, grid: false, shapes };
}

const byteControls = PLACES.map((p, k) => ({ type: 'toggle', id: BIT_IDS[k], label: String(p), value: false }));
const ctrlBits = (c) => BIT_IDS.map((id) => (c[id] ? 1 : 0));
const byteValue = (c) => ctrlBits(c).reduce((sum, b, k) => sum + b * PLACES[k], 0);

const bitsBytesHex = {
  id: 'arch-u1-l1',
  title: 'Bits, bytes and hex',
  sources: [
    { title: DIS, where: '§4 Binary and Data Representation (intro)', url: `${DIS_URL}C4-Binary/index.html` },
    { title: DIS, where: '§4.1 Number Bases and Unsigned Integers', url: `${DIS_URL}C4-Binary/bases.html` },
    { title: DIS, where: '§4.2 Converting Between Bases', url: `${DIS_URL}C4-Binary/conversion.html` },
    { title: LIEC, where: 'ch. 1, “Decimal versus binary numeration”, “Octal and hexadecimal numeration”', url: `${LIEC_URL}DIGI_1.html` },
    { title: LIEC, where: 'ch. 2, “Bit groupings”', url: `${LIEC_URL}DIGI_2.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>bit</b> is one binary digit: 0 or 1. Eight bits make a <b>byte</b>. Each bit has a place value, like the digits of a decimal number, but the places double from right to left: 1, 2, 4, 8, … up to 128. A byte’s value is the sum of the places holding a 1. This one is 32 + 8 + 4 + 1 = 45.',
      figure: { kind: 'scene', draw: () => byteScene(bitsOf(45)) },
    },
    {
      type: 'sim',
      text: 'Each switch sets one bit. Make the byte equal <b>13</b>.',
      sim: {
        kind: 'scene',
        controls: byteControls,
        compute: (c) => ({ value: byteValue(c) }),
        draw: (c) => byteScene(ctrlBits(c)),
        readouts: [{ label: 'Value', unit: '', get: (s) => s.value }],
      },
      goal: { check: (s) => s.value === 13, done: '13 = 8 + 4 + 1, so the 8, 4 and 1 bits are on: 0000 1101.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: randInt(rng, 1, 255) }),
      text: (v) => `What is the byte <b>${bin8(v.n)}</b> in decimal?`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.n,
      hint: 'Add the place values (128, 64, 32, 16, 8, 4, 2, 1) of the bits that are 1.',
      solution: (v) => [`The 1 bits are worth ${PLACES.filter((p) => v.n & p).join(' + ')}.`, `That adds up to <b>${v.n}</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: randInt(rng, 1, 255) }),
      text: (v) => `Set the switches so the byte equals <b>${v.t}</b>, then press Check. This time the value isn’t shown: work it out from the place values.`,
      sim: {
        kind: 'scene',
        controls: byteControls,
        compute: (c) => ({ value: byteValue(c) }),
        draw: (c) => byteScene(ctrlBits(c), { value: false }),
      },
      goal: { check: (s, c, v) => s.value === v.t },
      hint: 'Start from the left: if the target is at least 128, switch on 128 and subtract it. Then try 64, 32, and so on.',
      solution: (v) => [`${v.t} = ${PLACES.filter((p) => v.t & p).join(' + ')}.`, `So the byte is <b>${bin8(v.t)}</b>.`],
    },
    {
      type: 'explain',
      text: 'Long rows of bits are hard to read, so programmers often write <b>hexadecimal</b> (base 16). Its digits are 0–9 and then A, B, C, D, E, F for 10 to 15. Four bits have 2⁴ = 16 patterns, so <b>one hex digit stands for exactly four bits</b>, and a byte is two hex digits. Hex is often written with a <b>0x</b> in front: 45 is 0010 1101, which is 0x2D.',
      figure: { kind: 'scene', draw: () => byteScene(bitsOf(45), { nibbles: true }) },
    },
    {
      type: 'choice',
      gen: (rng) => ({ n: randInt(rng, 0, 15) }),
      text: (v) => `Which hex digit stands for the four bits <b>${bin(v.n, 4)}</b>?`,
      options: (v) => [v.n, (v.n + 3) % 16, (v.n + 7) % 16, (v.n + 11) % 16].sort((a, b) => a - b).map(hex),
      answer: (v) => [v.n, (v.n + 3) % 16, (v.n + 7) % 16, (v.n + 11) % 16].sort((a, b) => a - b).indexOf(v.n),
      hint: 'Add the place values 8, 4, 2, 1 of the 1 bits. Values 10 to 15 are written A to F.',
      why: (v) => `${bin(v.n, 4)} = ${[8, 4, 2, 1].filter((p) => v.n & p).join(' + ') || '0'} = ${v.n}, which is hex ${hex(v.n)}.`,
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [3, 4, 6, 8]) }),
      text: (v) => `How many different patterns can <b>${v.n} bits</b> hold?`,
      unit: '',
      tol: EXACT,
      answer: (v) => 2 ** v.n,
      hint: 'Each bit is 0 or 1, so every extra bit doubles the number of patterns.',
      solution: (v) => [`${v.n} bits: 2<sup>${v.n}</sup> patterns.`, `2<sup>${v.n}</sup> = <b>${2 ** v.n}</b> (the values 0 to ${2 ** v.n - 1}).`],
    },
  ],
};

// ---- Lesson 2: the half and full adder ----
const gate = (id, type, ins, at) => ({ id, type, in: ins, at });

const halfAdder = {
  inputs: [{ id: 'A', at: [0, 0] }, { id: 'B', at: [0, 1] }],
  gates: [{ ...gate('x', 'xor', ['A', 'B'], [1.5, 0]), bend: [0.75, 0.55] }, { ...gate('c', 'and', ['A', 'B'], [1.5, 1]), bend: [0.75, 0.55] }],
  outputs: [{ id: 'S', from: 'x', at: [3, 0] }, { id: 'C', from: 'c', at: [3, 1] }],
};

// Two half adders and an OR. Cin is drawn on top so each second-stage gate lines up with one of its inputs.
const fullAdder = {
  inputs: [{ id: 'A', at: [0, 1] }, { id: 'B', at: [0, 2] }, { id: 'Cin', at: [0, 0] }],
  gates: [
    gate('x1', 'xor', ['A', 'B'], [1, 1.5]),
    gate('a1', 'and', ['A', 'B'], [1, 2.5]),
    gate('x2', 'xor', ['Cin', 'x1'], [2, 9 / 52]),
    gate('a2', 'and', ['Cin', 'x1'], [2, 69 / 52]),
    gate('o', 'or', ['a2', 'a1'], [3, 2.2]),
  ],
  outputs: [{ id: 'S', from: 'x2', at: [3.9, 9 / 52] }, { id: 'Cout', from: 'o', at: [3.9, 2.2] }],
};

// Column addition of two 4-bit numbers, with the carries above.
function additionScene(a, b) {
  const shapes = [];
  const col = (k) => 1.6 + k; // k = 0 is the leftmost (8s) column
  let carry = 0;
  const carries = [0, 0, 0, 0];
  for (let k = 3; k >= 0; k--) {
    const s = ((a >> (3 - k)) & 1) + ((b >> (3 - k)) & 1) + carry;
    carry = s >> 1;
    if (k > 0) carries[k - 1] = carry;
  }
  for (let k = 0; k < 4; k++) {
    if (carries[k]) shapes.push({ type: 'text', at: [col(k), 3.35], text: '1', anchor: 'middle', tone: 'amber' });
    shapes.push(
      { type: 'text', at: [col(k), 2.55], text: bin(a, 4)[k], anchor: 'middle' },
      { type: 'text', at: [col(k), 1.75], text: bin(b, 4)[k], anchor: 'middle' },
      { type: 'text', at: [col(k), 0.55], text: bin(a + b, 4)[k], anchor: 'middle', tone: 'accent' },
    );
  }
  shapes.push(
    { type: 'text', at: [0.8, 1.75], text: '+', anchor: 'middle' },
    { type: 'line', from: [0.6, 1.3], to: [5.1, 1.3], tone: 'ink', width: 2 },
    { type: 'text', at: [6.1, 2.55], text: `(${a})`, anchor: 'middle', tone: 'muted' },
    { type: 'text', at: [6.1, 1.75], text: `(${b})`, anchor: 'middle', tone: 'muted' },
    { type: 'text', at: [6.1, 0.55], text: `(${a + b})`, anchor: 'middle', tone: 'muted' },
    { type: 'text', at: [0.25, 3.35], text: 'carry', tone: 'amber' },
  );
  return { x: [0, 7], y: [0, 3.9], aspect: 1.8, axes: null, grid: false, shapes };
}

const adders = {
  id: 'arch-u1-l2',
  title: 'Adding binary: the half and full adder',
  sources: [
    { title: LIEC, where: 'ch. 2, “Binary addition”', url: `${LIEC_URL}DIGI_2.html` },
    { title: LIEC, where: 'ch. 9, “A Half-Adder”, “A Full-Adder”', url: `${LIEC_URL}DIGI_9.html` },
    { title: DIS, where: '§5.4.1 Arithmetic and Logic Circuits', url: `${DIS_URL}C5-Arch/arithlogiccircs.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Binary numbers add column by column, like decimal ones, but each column has only four cases: 0 + 0 = 0, 0 + 1 = 1, 1 + 0 = 1, and 1 + 1 = 10 (two). That last case writes 0 and <b>carries</b> 1 into the next column, just as 5 + 5 in decimal writes 0 and carries 1. Here is 6 + 3.',
      figure: { kind: 'scene', draw: () => additionScene(6, 3) },
    },
    {
      type: 'sim',
      text: 'A <b>half adder</b> adds two bits. Its sum bit S is A XOR B, and its carry bit C is A AND B. Make it <b>carry</b>.',
      sim: { kind: 'logic', circuit: halfAdder, table: true },
      goal: { check: (s) => s.C === 1, done: '1 + 1 = 10 in binary: sum 0, carry 1.' },
    },
    {
      type: 'choice',
      text: 'Which gate gives a half adder’s <b>sum</b> bit?',
      options: ['XOR', 'AND', 'OR', 'NOT'],
      answer: 0,
      hint: 'The sum bit is 1 for 0 + 1 and 1 + 0, but 0 for 1 + 1.',
      why: 'The sum bit is 1 exactly when the two bits differ, which is XOR. The carry is AND: it is 1 only for 1 + 1.',
    },
    {
      type: 'sim',
      text: 'To add longer numbers, each column must also add the carry coming in from the column to its right. A <b>full adder</b> adds three bits: A, B and the carry in, Cin. It is built from two half adders and an OR gate. Make both outputs <b>1</b>.',
      sim: {
        kind: 'logic', circuit: fullAdder, table: true,
        readouts: [
          { label: 'A + B + Cin', unit: '', get: (s) => s.A + s.B + s.Cin },
          { label: '2 × Cout + S', unit: '', get: (s) => 2 * s.Cout + s.S },
        ],
      },
      goal: { check: (s) => s.S === 1 && s.Cout === 1, done: '1 + 1 + 1 = 3, which is 11 in binary: S = 1 and Cout = 1.' },
    },
    {
      type: 'choice',
      gen: (rng) => ({ a: pick(rng, [0, 1]), b: pick(rng, [0, 1]), c: pick(rng, [0, 1]) }),
      text: (v) => `A full adder gets A = ${v.a}, B = ${v.b} and Cin = ${v.c}. What is its carry out, Cout?`,
      options: ['0', '1'],
      answer: (v) => (v.a + v.b + v.c >= 2 ? 1 : 0),
      hint: 'Add the three bits. Cout is the 2s bit of the total.',
      why: (v) => {
        const t = v.a + v.b + v.c;
        return `${v.a} + ${v.b} + ${v.c} = ${t}, which is ${bin(t, 2)} in binary: Cout = ${t >> 1} and S = ${t & 1}.`;
      },
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, [{ s: 1, c: 0 }, { s: 0, c: 1 }, { s: 1, c: 1 }]),
      text: (v) => `Set the inputs so the full adder outputs <b>S = ${v.s}</b> and <b>Cout = ${v.c}</b>, then press Check.`,
      sim: { kind: 'logic', circuit: fullAdder },
      goal: { check: (s, c, v) => s.S === v.s && s.Cout === v.c },
      hint: (v) => `Cout and S together are the total in binary: ${v.c}${v.s} is ${2 * v.c + v.s}. How many of the three inputs must be 1?`,
      solution: (v) => [`${v.c}${v.s} in binary is ${2 * v.c + v.s}.`, `So exactly <b>${2 * v.c + v.s}</b> of A, B and Cin must be 1.`],
    },
    {
      type: 'choice',
      gen: (rng) => ({ n: pick(rng, [4, 8, 16, 32]) }),
      text: (v) => `A <b>ripple-carry adder</b> chains full adders, each one’s Cout feeding the next one’s Cin. How many 1-bit full adders does it need to add two ${v.n}-bit numbers?`,
      options: (v) => [v.n / 2, v.n - 1, v.n, 2 * v.n].map(String),
      answer: 2,
      hint: 'Each full adder handles one column of the sum.',
      why: (v) => `One full adder per bit: ${v.n} of them. The carry ripples from the lowest bit up to the highest, which is where the name comes from.`,
    },
  ],
};

// ---- Lesson 3: fetch–decode–execute ----
const STAGES = ['Fetch', 'Decode', 'Execute', 'WriteBack'];
const PROGRAM = [
  { text: 'ADD R2, R0, R1', a: 0, b: 1, d: 2 },
  { text: 'ADD R3, R2, R1', a: 2, b: 1, d: 3 },
];

// What the toy CPU holds after n clock ticks (4 ticks per instruction).
function cpuAt(n) {
  const r = [3, 4, 0, 0];
  let pc = 0, ir = null, alu = null;
  for (let t = 1; t <= n; t++) {
    const ins = PROGRAM[Math.floor((t - 1) / 4)];
    const stage = (t - 1) % 4;
    if (stage === 0) { ir = ins; pc += 4; }
    if (stage === 2) alu = { a: r[ins.a], b: r[ins.b], sum: r[ins.a] + r[ins.b] };
    if (stage === 3) r[ins.d] = alu.sum;
  }
  const instr = n === 0 ? 0 : Math.floor((n - 1) / 4) + 1;
  return { n, instr, stage: n === 0 ? 'Ready' : STAGES[(n - 1) % 4], pc, ir, alu, r };
}

function cpuScene(s, { caption = true } = {}) {
  const hl = (y, x0, x1) => ({ type: 'rect', from: [x0, y - 0.28], to: [x1, y + 0.62], tone: 'amber' });
  const MEM = 0.15, MEM_END = 5.55, CPU = 5.9, CPU_END = 11.85;
  const memY = (i) => 4.5 - 0.9 * i;
  const shapes = [];
  const ins = s.instr > 0 ? PROGRAM[s.instr - 1] : null;
  if (s.stage === 'Fetch') shapes.push(hl(memY(s.instr - 1), MEM, MEM_END), hl(4.5, CPU, CPU_END), hl(3.6, CPU, CPU_END));
  // register i sits in one of two columns on one of two rows
  const reg = (i) => hl(i < 2 ? 2.7 : 1.8, CPU + 3 * (i % 2), CPU + 3 * (i % 2) + 2.8);
  if (s.stage === 'Decode') shapes.push(hl(3.6, CPU, CPU_END), reg(ins.a), reg(ins.b));
  if (s.stage === 'Execute') shapes.push(hl(0.9, CPU, CPU_END));
  if (s.stage === 'WriteBack') shapes.push(reg(ins.d));
  const label = {
    Ready: 'Ready: tick the clock to start',
    Fetch: 'Fetch: IR ← memory[PC], PC + 4',
    Decode: ins ? `Decode: ADD, read R${ins.a} and R${ins.b}` : '',
    Execute: s.alu ? `Execute: ALU adds ${s.alu.a} + ${s.alu.b}` : '',
    WriteBack: ins && s.alu ? `WriteBack: R${ins.d} ← ${s.alu.sum}` : '',
  }[s.stage];
  if (caption) shapes.push({ type: 'text', at: [6, 6.3], text: label, anchor: 'middle', tone: 'accent' });
  shapes.push(
    { type: 'text', at: [MEM + 0.15, 5.4], text: 'Memory', tone: 'muted' },
    { type: 'text', at: [CPU + 0.15, 5.4], text: 'CPU', tone: 'muted' },
    ...PROGRAM.map((p, i) => ({ type: 'text', at: [MEM + 0.15, memY(i)], text: `${4 * i}: ${p.text}` })),
    { type: 'text', at: [CPU + 0.15, 4.5], text: `PC = ${s.pc}` },
    { type: 'text', at: [CPU + 0.15, 3.6], text: `IR: ${s.ir ? s.ir.text : '—'}` },
    ...s.r.map((v, i) => ({ type: 'text', at: [CPU + 0.15 + 3 * (i % 2), i < 2 ? 2.7 : 1.8], text: `R${i} = ${v}` })),
    { type: 'text', at: [CPU + 0.15, 0.9], text: s.stage === 'Execute' ? `ALU: ${s.alu.a} + ${s.alu.b} = ${s.alu.sum}` : 'ALU' },
  );
  return { x: [0, 12], y: [0.4, 6.8], aspect: 1.75, axes: null, grid: false, shapes };
}

const clock = (max = 8) => [{ type: 'step', id: 'n', label: 'Clock ticks', value: 0, max, button: '⏱ Tick the clock' }];
const ORDINAL = ['first', 'second'];

const fetchDecodeExecute = {
  id: 'arch-u1-l3',
  title: 'Fetch, decode, execute',
  sources: [
    { title: DIS, where: '§5.2 The von Neumann Architecture', url: `${DIS_URL}C5-Arch/von.html` },
    { title: DIS, where: '§5.6 The Processor’s Execution of Program Instructions; §5.6.1 Clock-Driven Execution', url: `${DIS_URL}C5-Arch/instrexec.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A program is a list of <b>instructions</b> kept in memory, along with the data it works on. A simple <b>CPU</b> like this one runs it one instruction at a time, and each instruction goes through four stages: <b>Fetch</b> it from memory, <b>Decode</b> what it asks for, <b>Execute</b> it in the ALU (arithmetic logic unit), and <b>WriteBack</b> the result into a register. Two special registers keep track: the <b>PC</b> (program counter) holds the address of the next instruction, and the <b>IR</b> (instruction register) holds the one being run.',
      figure: { kind: 'scene', draw: () => cpuScene(cpuAt(0)) },
    },
    {
      type: 'sim',
      text: 'Each tick of the clock starts the next stage. Tick through one whole instruction and watch where the 7 ends up.',
      sim: {
        kind: 'scene',
        controls: clock(),
        compute: (c) => cpuAt(c.n),
        draw: (c, v, s) => cpuScene(s),
        readouts: [{ label: 'PC', unit: '', get: (s) => s.pc }],
      },
      goal: { check: (s) => s.n >= 4, done: 'Four ticks: fetch, decode, execute, write back. R2 now holds 3 + 4 = 7, and the PC already points at the next instruction.' },
    },
    {
      type: 'choice',
      text: 'Which register holds the memory address of the <b>next</b> instruction to fetch?',
      options: ['The program counter (PC)', 'The instruction register (IR)', 'R0', 'The ALU'],
      answer: 0,
      hint: 'One register counts its way through the program.',
      why: 'The PC holds the address of the next instruction. The IR holds the instruction currently being run, and the ALU does arithmetic; it isn’t a register.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ p: 4 * randInt(rng, 1, 25) }),
      text: (v) => `On this CPU every instruction is 4 bytes long, and each byte has its own address. The PC holds <b>${v.p}</b>. What does it hold once that instruction has been fetched?`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.p + 4,
      hint: 'The fetch stage moves the PC on to the next instruction.',
      solution: (v) => ['The next instruction starts right after this 4-byte one.', `${v.p} + 4 = <b>${v.p + 4}</b>.`],
    },
    {
      type: 'choice',
      text: 'What happens in the <b>Decode</b> stage?',
      options: [
        'The instruction’s bits are split into the operation and the registers it uses',
        'The instruction is copied from memory into the IR',
        'The ALU computes the result',
        'The result is stored in the destination register',
      ],
      answer: 0,
      hint: 'Decode comes after Fetch and before the ALU does anything.',
      why: 'Decode splits the bits in the IR into the operation code (ADD here) and the source and destination registers, and sends them to the ALU and the registers.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ stage: randInt(rng, 0, 3), instr: randInt(rng, 1, 2) }),
      text: (v) => `The caption is hidden now. Tick the clock until the CPU is in the <b>${STAGES[v.stage]}</b> stage of the <b>${ORDINAL[v.instr - 1]}</b> instruction, then press Check.`,
      sim: {
        kind: 'scene',
        controls: clock(),
        compute: (c) => cpuAt(c.n),
        draw: (c, v, s) => cpuScene(s, { caption: false }),
      },
      goal: { check: (s, c, v) => s.instr === v.instr && s.stage === STAGES[v.stage] },
      hint: 'Each instruction takes four ticks, always in the order Fetch, Decode, Execute, WriteBack.',
      solution: (v) => [
        `The ${ORDINAL[v.instr - 1]} instruction’s Fetch is tick ${4 * (v.instr - 1) + 1}.`,
        `${STAGES[v.stage]} is stage ${v.stage + 1} of 4, so stop at tick <b>${4 * (v.instr - 1) + v.stage + 1}</b>.`,
      ],
    },
    {
      type: 'choice',
      text: 'What decides when each stage starts?',
      options: ['The clock', 'The ALU', 'The memory', 'The instruction register'],
      answer: 0,
      hint: 'In the sim, what did you press to move on?',
      why: 'A clock drives the CPU: each clock tick starts the next stage, so the circuits for a stage only use their inputs once those inputs are ready.',
    },
  ],
};

export default { id: 'arch-u1', title: 'Bits to adders', lessons: [bitsBytesHex, adders, fetchDecodeExecute] };
