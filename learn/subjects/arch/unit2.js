// Computer Architecture, Unit 2: two's complement; subtraction and overflow; inside the ALU.
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const DIS = 'Matthews, Newhall & Webb, Dive into Systems';
const DIS_URL = 'https://diveintosystems.org/book/';
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. IV (Digital)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/';

const EXACT = { relTol: 0 }; // whole-number answers
const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const bin4 = (n) => (n & 15).toString(2).padStart(4, '0');
const minus = (n) => String(n).replace('-', '−'); // a typographic minus for display

// ---- The arithmetic ----
// The signed value of an n-bit pattern u: the top bit's place value is negative.
export function toSigned(u, n) {
  return u >= 2 ** (n - 1) ? u - 2 ** n : u;
}

// A 4-bit ALU. a and b are bit patterns 0–15; op 0 AND, 1 OR, 2 ADD, 3 SUB. SUB is the adder
// fed the flipped b with a carry in of 1. Flags: N = top bit, Z = result 0, C = carry out of
// bit 3, V = signed overflow (operands that the adder sees share a sign the result lacks).
export const OPS = ['AND', 'OR', 'ADD', 'SUB'];
export function alu(op, a, b) {
  if (op === 0 || op === 1) {
    const r = op === 0 ? a & b : a | b;
    return { r, n: r >> 3, z: r === 0 ? 1 : 0, c: 0, v: 0 };
  }
  const bb = op === 3 ? ~b & 15 : b;
  const sum = a + bb + (op === 3 ? 1 : 0);
  const r = sum & 15;
  const sign = (x) => x >> 3;
  const v = sign(a) === sign(bb) && sign(r) !== sign(a) ? 1 : 0;
  return { r, n: sign(r), z: r === 0 ? 1 : 0, c: sum >> 4, v };
}

// ---- Lesson 1: two's complement ----
const PLACES = [-8, 4, 2, 1];
const BIT_IDS = ['b3', 'b2', 'b1', 'b0'];
const patternOf = (bits) => bits.reduce((u, b, k) => u + b * 2 ** (3 - k), 0);
const bitsOf = (u) => [3, 2, 1, 0].map((k) => (u >> k) & 1);

// Four cells, the sign bit on the left, place values below; the sum of the 1s' place values above.
function nibbleScene(bits, { value = true } = {}) {
  const shapes = [];
  bits.forEach((b, k) => {
    shapes.push(
      { type: 'rect', from: [k + 0.1, 0.9], to: [k + 0.9, 1.9], tone: b ? (k === 0 ? 'amber' : 'accent') : 'muted' },
      { type: 'text', at: [k + 0.5, 1.4], text: String(b), anchor: 'middle', dy: 6 },
      { type: 'text', at: [k + 0.5, 0.45], text: minus(PLACES[k]), anchor: 'middle', tone: k === 0 ? 'amber' : 'muted' },
    );
  });
  if (value) {
    const terms = PLACES.filter((p, k) => bits[k]);
    const sum = terms.reduce((s, p) => s + p, 0);
    const text = terms.length ? `${terms.map(minus).join(' + ')} = ${minus(sum)}` : '= 0';
    shapes.push({ type: 'text', at: [2, 2.35], text, anchor: 'middle', tone: 'accent' });
  }
  return { x: [-0.2, 4.2], y: [0.1, value ? 2.75 : 2.1], aspect: value ? 2 : 2.4, axes: null, grid: false, shapes };
}

const nibbleControls = PLACES.map((p, k) => ({ type: 'toggle', id: BIT_IDS[k], label: minus(p), value: false }));
const ctrlBits = (c) => BIT_IDS.map((id) => (c[id] ? 1 : 0));

const SIGNED_READS = [
  { u: 0b1001, s: -7 }, { u: 0b1110, s: -2 }, { u: 0b1010, s: -6 }, { u: 0b0101, s: 5 },
];

const twosComplement = {
  id: 'arch-u2-l1',
  title: 'Negative numbers: two’s complement',
  sources: [
    { title: DIS, where: '§4.3 Signed Binary Integers', url: `${DIS_URL}C4-Binary/signed.html` },
    { title: LIEC, where: 'ch. 2, “Negative binary numbers”', url: `${LIEC_URL}DIGI_2.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Computers store negative whole numbers in <b>two’s complement</b>. It reads bits with the usual place values, except that the top bit’s place value is <b>negative</b>. With 4 bits the places are −8, 4, 2 and 1, so 1101 is −8 + 4 + 1 = <b>−3</b>. A top bit of 1 always means a negative number. The largest 4-bit value is 0111 = 7, the smallest is 1000 = −8, and 1111 is −8 + 7 = −1.',
      figure: { kind: 'scene', draw: () => nibbleScene([1, 1, 0, 1]) },
    },
    {
      type: 'sim',
      text: 'Each switch sets one bit; the leftmost one is worth −8. Make the bits stand for <b>−3</b>.',
      sim: {
        kind: 'scene',
        controls: nibbleControls,
        compute: (c) => {
          const u = patternOf(ctrlBits(c));
          return { u, signed: toSigned(u, 4) };
        },
        draw: (c) => nibbleScene(ctrlBits(c)),
        readouts: [
          { label: 'as unsigned', unit: '', get: (s) => s.u },
          { label: 'as signed', unit: '', get: (s) => s.signed },
        ],
      },
      goal: { check: (s) => s.signed === -3, done: '1101: −8 + 4 + 1 = −3. Read as an unsigned number the same bits mean 13; only the place value of the top bit differs.' },
    },
    {
      type: 'choice',
      text: 'In a two’s complement number, what does the <b>top bit</b> tell you at a glance?',
      options: ['Whether the number is negative', 'Whether the number is odd', 'Whether the number is zero', 'Nothing; you must add up every bit'],
      answer: 0,
      hint: 'The top bit’s place value is negative and bigger than all the other places together.',
      why: 'The top bit is worth −8, while the other three add up to at most 7. So a 1 there makes the number negative, and a 0 makes it zero or more.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [4, 8, 16]) }),
      text: (v) => `What is the <b>smallest</b> (most negative) value ${v.n === 8 ? 'an' : 'a'} ${v.n}-bit two’s complement number can hold?`,
      unit: '',
      tol: EXACT,
      answer: (v) => -(2 ** (v.n - 1)),
      hint: 'The smallest number has only the top bit set. What is that bit’s place value?',
      solution: (v) => [`The top bit of ${v.n} bits is worth −2^${v.n - 1}.`, `With the other bits 0, the value is <b>${minus(-(2 ** (v.n - 1)))}</b>.`],
    },
    {
      type: 'explain',
      text: 'To <b>negate</b> a two’s complement number, flip every bit and add 1. For example 3 = 0011. Flipped, that is 1100; adding 1 gives 1101, which is −3. Do it again and you’re back: 1101 flips to 0010, plus 1 is 0011 = 3.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, SIGNED_READS),
      text: (v) => `What value does the 4-bit two’s complement number <b>${bin4(v.u)}</b> stand for?`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.s,
      hint: 'Add the place values −8, 4, 2 and 1 of the bits that are 1.',
      solution: (v) => [`The 1 bits are worth ${andList(PLACES.filter((p, k) => bitsOf(v.u)[k]).map(minus))}.`, `They add up to <b>${minus(v.s)}</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [-8, -1, 6]) }),
      text: (v) => `Set the bits so they stand for <b>${minus(v.t)}</b>, then press Check. This time the sum isn’t shown.`,
      sim: {
        kind: 'scene',
        controls: nibbleControls,
        compute: (c) => ({ signed: toSigned(patternOf(ctrlBits(c)), 4) }),
        draw: (c) => nibbleScene(ctrlBits(c), { value: false }),
      },
      goal: { check: (s, c, v) => s.signed === v.t },
      hint: (v) => (v.t < 0 ? `A negative number needs the −8 bit. What must the other bits add to, so the total is ${minus(v.t)}?` : 'A positive number leaves the −8 bit off.'),
      solution: (v) => {
        const terms = PLACES.filter((p, k) => bitsOf(v.t & 15)[k]).map(minus);
        const first = terms.length === 1 ? `${minus(v.t)} is the ${terms[0]} bit on its own.` : `${minus(v.t)} = ${terms.join(' + ')}.`;
        return [first, `So the bits are <b>${bin4(v.t)}</b>.`];
      },
    },
  ],
};

// ---- Lesson 2: subtraction and overflow ----
// Column addition the way the adder sees it: A, plus B (or B flipped with a carry in of 1),
// the carries above, the 4-bit result, and the C and V flags.
function adderScene(a, b, sub) {
  const ua = a & 15, ub = b & 15;
  const bb = sub ? ~ub & 15 : ub;
  const out = alu(sub ? 3 : 2, ua, ub);
  const col = (k) => 1.6 + k; // k = 0 is the sign column
  const shapes = [];
  let carry = sub ? 1 : 0;
  const carries = [0, 0, 0, 0, sub ? 1 : 0]; // carries[k] goes into column k; [4] is the carry in
  for (let k = 3; k >= 0; k--) {
    const s = ((ua >> (3 - k)) & 1) + ((bb >> (3 - k)) & 1) + carry;
    carry = s >> 1;
    if (k > 0) carries[k - 1] = carry;
  }
  for (let k = 0; k < 4; k++) {
    if (carries[k]) shapes.push({ type: 'text', at: [col(k), 3.35], text: '1', anchor: 'middle', tone: 'amber' });
    shapes.push(
      { type: 'text', at: [col(k), 2.55], text: bin4(ua)[k], anchor: 'middle' },
      { type: 'text', at: [col(k), 1.75], text: bin4(bb)[k], anchor: 'middle', tone: sub ? 'amber' : 'ink' },
      { type: 'text', at: [col(k), 0.55], text: bin4(out.r)[k], anchor: 'middle', tone: 'accent' },
    );
  }
  if (sub) shapes.push({ type: 'text', at: [col(3) + 0.45, 3.35], text: '+1 in', tone: 'amber' });
  shapes.push(
    { type: 'text', at: [0.8, 1.75], text: '+', anchor: 'middle' },
    { type: 'line', from: [0.6, 1.3], to: [5.1, 1.3], tone: 'ink', width: 2 },
    { type: 'text', at: [6.3, 2.55], text: `(${minus(a)})`, anchor: 'middle', tone: 'muted' },
    { type: 'text', at: [6.3, 1.75], text: sub ? `(${minus(b)} flipped)` : `(${minus(b)})`, anchor: 'middle', tone: 'muted' },
    { type: 'text', at: [6.3, 0.55], text: `(${minus(toSigned(out.r, 4))})`, anchor: 'middle', tone: out.v ? 'wrong' : 'muted' },
    { type: 'text', at: [0.25, 3.35], text: 'carry', tone: 'amber' },
    { type: 'text', at: [1.1, -0.45], text: `C = ${out.c}`, tone: 'muted' },
    { type: 'text', at: [3.6, -0.45], text: out.v ? 'V = 1  overflow!' : 'V = 0', tone: out.v ? 'wrong' : 'muted' },
  );
  return { x: [0, 7.6], y: [-0.85, 3.9], aspect: 1.6, axes: null, grid: false, shapes };
}

const signedSlider = (id, label, value) => ({ id, label, min: -8, max: 7, step: 1, value, unit: '' });
const adderSim = {
  kind: 'scene',
  controls: [signedSlider('a', 'A', 0), signedSlider('b', 'B', 0), { type: 'toggle', id: 'sub', label: 'Subtract', value: false }],
  compute: (c) => {
    const out = alu(c.sub ? 3 : 2, c.a & 15, c.b & 15);
    return { ...out, signed: toSigned(out.r, 4) };
  },
  draw: (c) => adderScene(c.a, c.b, c.sub),
  readouts: [
    { label: 'result', unit: '', get: (s) => s.signed },
    { label: 'V (overflow)', unit: '', get: (s) => s.v },
  ],
};

const OVERFLOW8 = [100, 120].flatMap((a) => [50, 60, 90].map((b) => ({ a, b })));

const subtraction = {
  id: 'arch-u2-l2',
  title: 'Subtraction and overflow',
  sources: [
    { title: DIS, where: '§4.4 Binary Integer Arithmetic (4.4.1 Addition, 4.4.2 Subtraction)', url: `${DIS_URL}C4-Binary/arithmetic_subtraction.html` },
    { title: DIS, where: '§4.5 Overflow', url: `${DIS_URL}C4-Binary/overflow.html` },
    { title: LIEC, where: 'ch. 2, “Subtraction”, “Overflow”', url: `${LIEC_URL}DIGI_2.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A computer doesn’t need a separate circuit to subtract. A − B is A + (−B), and −B is “flip every bit of B and add 1”. So the adder gets A, the flipped bits of B, and a <b>carry in of 1</b> into its lowest column for the “add 1”. One adder, plus a row of inverters that can be switched in, does both jobs.',
    },
    {
      type: 'sim',
      text: 'The adder works on 4-bit two’s complement numbers. Set <b>A = 3</b> and <b>B = 5</b>, and switch on <b>Subtract</b>. Watch B’s bits flip and the extra 1 come in at the right.',
      sim: adderSim,
      goal: { check: (s, c) => c.a === 3 && c.b === 5 && c.sub, done: '0011 + 1010 + 1 = 1110, which is −2. The same adder that adds also subtracts.' },
    },
    {
      type: 'explain',
      text: 'Four bits only reach from −8 to 7. A sum outside that range <b>overflows</b>: it wraps around and comes out with the wrong sign. Here 7 + 1 should be 8, but 0111 + 0001 = 1000, which is −8. The rule: overflow happens when two numbers of the <b>same sign</b> give a result of the <b>other sign</b>. The adder reports it on a flag, <b>V</b>.',
      figure: { kind: 'scene', draw: () => adderScene(7, 1, false) },
    },
    {
      type: 'choice',
      text: 'Which of these 4-bit two’s complement sums <b>overflows</b>?',
      options: ['7 + 1', '3 + 4', '−8 + 7', '−2 + (−3)'],
      answer: 0,
      hint: 'The range is −8 to 7. Which true answer falls outside it?',
      why: '7 + 1 = 8 is past the largest value, 7, so it wraps to −8. The others fit: 3 + 4 = 7, −8 + 7 = −1 and −2 + (−3) = −5.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, OVERFLOW8),
      text: (v) => `An 8-bit two’s complement adder holds −128 to 127. It adds <b>${v.a} + ${v.b}</b>. What signed value comes out?`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.a + v.b - 256,
      hint: 'The true sum is over 127. Wrapping around 8 bits takes away 2⁸ = 256.',
      solution: (v) => [`The true sum is ${v.a + v.b}, more than 127, so it overflows.`, `It wraps to ${v.a + v.b} − 256 = <b>${minus(v.a + v.b - 256)}</b>: two positives giving a negative.`],
    },
    {
      type: 'choice',
      text: 'Can adding a <b>positive</b> number to a <b>negative</b> one ever overflow?',
      options: ['No, never', 'Yes, if the positive one is large', 'Yes, if the negative one is large', 'Only when the result is zero'],
      answer: 0,
      hint: 'Where does the answer land compared with the two numbers you started with?',
      why: 'The result always lies between the two operands, and both are in range, so the result is too. Only two numbers of the same sign can push past an end.',
    },
    {
      type: 'sim-task',
      text: 'Make the adder <b>overflow while subtracting</b> (V = 1 with Subtract on), then press Check.',
      sim: adderSim,
      goal: { check: (s, c) => c.sub && s.v === 1 },
      hint: 'A − B is A + (−B). Overflow needs A and −B to have the same sign and a sum past −8 or 7.',
      solution: ['For example A = 5, B = −4: 5 − (−4) should be 9, past 7.', 'Or A = −6, B = 3: −6 − 3 should be −9, past −8.'],
    },
  ],
};

// ---- Lesson 3: inside the ALU ----
// The classic ALU outline: two inputs on top with a notch between them, the output at the bottom.
function aluScene(op, a, b, { flags = true } = {}) {
  const out = alu(op, a, b);
  const shapes = [
    { type: 'polyline', tone: 'accent', width: 2.5, points: [[0, 4], [2.4, 4], [3, 3.4], [3.6, 4], [6, 4], [4.8, 1.6], [1.2, 1.6], [0, 4]] },
    { type: 'text', at: [3, 2.55], text: `ALU: ${OPS[op]}`, anchor: 'middle', tone: 'accent' },
    { type: 'arrow', from: [1.2, 5.1], to: [1.2, 4.05], tone: 'muted' },
    { type: 'arrow', from: [4.8, 5.1], to: [4.8, 4.05], tone: 'muted' },
    { type: 'text', at: [1.2, 5.3], text: `A = ${bin4(a)} (${a})`, anchor: 'middle' },
    { type: 'text', at: [4.8, 5.3], text: `B = ${bin4(b)} (${b})`, anchor: 'middle' },
    { type: 'arrow', from: [-1.3, 2.8], to: [0.55, 2.8], tone: 'amber' },
    { type: 'text', at: [-1.3, 2.0], text: `opcode ${op}`, tone: 'amber' },
    { type: 'arrow', from: [3, 1.6], to: [3, 0.6], tone: 'accent' },
    { type: 'text', at: [3, 0.05], text: `result ${bin4(out.r)} (${out.r})`, anchor: 'middle', tone: 'accent' },
  ];
  if (flags) {
    [['N', out.n], ['Z', out.z], ['C', out.c]].forEach(([name, on], k) => {
      const y = 2.6 - 0.75 * k;
      shapes.push(
        { type: 'line', from: [5.3, y], to: [6.45, y], tone: 'muted' },
        { type: 'circle', at: [6.7, y], r: 8, tone: on ? 'amber' : 'muted', hollow: !on },
        { type: 'text', at: [7.05, y], text: `${name} = ${on}`, dy: 5, tone: on ? 'amber' : 'muted' },
      );
    });
  }
  return { x: [-1.4, 8.4], y: [-0.4, 5.8], aspect: 1.45, axes: null, grid: false, shapes };
}

const aluSim = {
  kind: 'scene',
  controls: [
    { id: 'op', label: 'opcode (0 AND, 1 OR, 2 ADD, 3 SUB)', min: 0, max: 3, step: 1, value: 2, unit: '' },
    { id: 'a', label: 'A', min: 0, max: 15, step: 1, value: 5, unit: '' },
    { id: 'b', label: 'B', min: 0, max: 15, step: 1, value: 2, unit: '' },
  ],
  compute: (c) => alu(c.op, c.a, c.b),
  draw: (c) => aluScene(c.op, c.a, c.b),
  readouts: [
    { label: 'result', unit: '', get: (s) => s.r },
    { label: 'N', unit: '', get: (s) => s.n },
    { label: 'Z', unit: '', get: (s) => s.z },
    { label: 'C', unit: '', get: (s) => s.c },
  ],
};

// numeric answers can't be 0, so the AND pairs with no bits in common (10 AND 5, say) are left out
const BITWISE = [12, 10, 6].flatMap((a) => [5, 9, 3].flatMap((b) => [0, 1].map((op) => ({ a, b, op }))))
  .filter(({ a, b, op }) => op === 1 || (a & b) !== 0);
const ALU_TASKS = [
  { text: 'Make the ALU output <b>15</b> using <b>OR</b> (opcode 1).', check: (s, c) => c.op === 1 && s.r === 15, hint: 'OR gives a 1 wherever either input has a 1. Between them, A and B need all four bits.', solution: ['Opcode 1, with A and B covering all four bits between them.', 'For example A = 12 (1100) and B = 3 (0011).'] },
  { text: 'With <b>ADD</b> (opcode 2) and <b>A = 9</b>, make the carry flag <b>C</b> light.', check: (s, c) => c.op === 2 && c.a === 9 && s.c === 1, hint: 'C lights when the sum doesn’t fit in 4 bits: when it reaches 16.', solution: ['9 + B must be 16 or more.', 'So any <b>B from 7 to 15</b> works.'] },
  { text: 'With <b>AND</b> (opcode 0) and <b>A = 15</b>, make the result <b>0</b>.', check: (s, c) => c.op === 0 && c.a === 15 && s.r === 0, hint: 'A = 1111, so A AND B is just B.', solution: ['15 AND B = B.', 'So set <b>B = 0</b>; the Z flag lights too.'] },
];

const insideAlu = {
  id: 'arch-u2-l3',
  title: 'Inside the ALU',
  sources: [
    { title: DIS, where: '§5.5.1 The ALU', url: `${DIS_URL}C5-Arch/cpu.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'The <b>ALU</b> (arithmetic logic unit) is the part of a CPU that does the sums and the logic. It takes two <b>operands</b>, A and B, and an <b>opcode</b> that says which operation to do. It outputs the result, plus one-bit <b>condition codes</b> (flags) about it: <b>N</b> (the result is negative), <b>Z</b> (it is zero) and <b>C</b> (there was a carry out). N is just a copy of the result’s top bit, so it means “negative” when the bits are read as a signed number. Later instructions test these flags to decide whether to jump.',
      figure: { kind: 'scene', draw: () => aluScene(2, 5, 2) },
    },
    {
      type: 'sim',
      text: 'Our ALU has 4-bit operands and four operations. Using <b>SUB</b> (opcode 3) with <b>A not 0</b>, make the <b>Z</b> flag light.',
      sim: aluSim,
      goal: { check: (s, c) => c.op === 3 && c.a !== 0 && s.z === 1, done: 'A − B is zero exactly when A = B. That is how a CPU compares two numbers: it subtracts them and looks at Z. (C lights too: when subtracting, a carry out just means no borrow was needed.)' },
    },
    {
      type: 'choice',
      text: 'The ALU does <b>ADD</b> with A = 9 and B = 9. Which of the N, Z and C flags light?',
      options: ['Only C', 'N and C', 'Z and C', 'None of them'],
      answer: 0,
      hint: '9 + 9 = 18, which needs 5 bits. What is left in the low 4?',
      why: '18 = 1 0010: the 1 carries out (C = 1) and the 4-bit result is 0010 = 2, which is not zero (Z = 0) and has a top bit of 0 (N = 0).',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, BITWISE),
      text: (v) => `The ALU does <b>${OPS[v.op]}</b> with A = ${v.a} (${bin4(v.a)}) and B = ${v.b} (${bin4(v.b)}). What is the result, in decimal?`,
      unit: '',
      tol: EXACT,
      answer: (v) => (v.op === 0 ? v.a & v.b : v.a | v.b),
      hint: (v) => `Work bit by bit: ${v.op === 0 ? 'AND gives 1 only where both bits are 1' : 'OR gives 1 where either bit is 1'}.`,
      solution: (v) => {
        const r = v.op === 0 ? v.a & v.b : v.a | v.b;
        return [`${bin4(v.a)} ${OPS[v.op]} ${bin4(v.b)} = ${bin4(r)}.`, `That is <b>${r}</b>.`];
      },
    },
    {
      type: 'choice',
      text: 'Inside the ALU, an adder, an AND circuit and an OR circuit all work on A and B at once. What does the <b>opcode</b> do?',
      options: ['It picks which circuit’s result comes out', 'It turns the other circuits off to save power', 'It decides how many bits A and B have', 'It sets the flags directly'],
      answer: 0,
      hint: 'Think of the multiplexer: many inputs, one output, chosen by select lines.',
      why: 'Every circuit computes its answer; a multiplexer driven by the opcode passes one of them to the output. The flags are then worked out from that result.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ k: pick(rng, [0, 1, 2]) }),
      text: (v) => `${ALU_TASKS[v.k].text} Then press Check.`,
      sim: aluSim,
      goal: { check: (s, c, v) => ALU_TASKS[v.k].check(s, c) },
      hint: (v) => ALU_TASKS[v.k].hint,
      solution: (v) => ALU_TASKS[v.k].solution,
    },
  ],
};

export default { id: 'arch-u2', title: 'The ALU', lessons: [twosComplement, subtraction, insideAlu] };
