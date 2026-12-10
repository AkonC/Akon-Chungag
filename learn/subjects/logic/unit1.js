// Digital Logic, Unit 1: AND, OR and NOT; NAND, XOR and truth tables; De Morgan's laws.
import { truthTable, truthTableHTML } from '../../js/logic.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. IV (Digital)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/';

const NAME = { and: 'AND', or: 'OR', not: 'NOT', nand: 'NAND', nor: 'NOR', xor: 'XOR' };
const A = { id: 'A', at: [0, 0] }, B = { id: 'B', at: [0, 1] };
const gate = (id, type, ins, at) => ({ id, type, in: ins, at });

// One gate between the switches and the lamp.
function single(type, { names = true } = {}) {
  if (type === 'not') {
    return { inputs: [A], gates: [gate('g', 'not', ['A'], [1.5, 0])], outputs: [{ id: 'Y', from: 'g', at: [3, 0] }], names };
  }
  return { inputs: [A, B], gates: [gate('g', type, ['A', 'B'], [1.5, 0.5])], outputs: [{ id: 'Y', from: 'g', at: [3, 0.5] }], names };
}

// Two circuits fed by the same two switches: Y1 on top, Y2 below (for comparing both sides
// of a law). The bends keep every wire apart; B's wire to the top gate makes the one crossing.
function pair(top, bottom, { a = false } = {}) {
  return {
    inputs: [{ id: 'A', at: [0, 0.75], value: a }, { id: 'B', at: [0, 2.25] }],
    gates: [
      { ...gate('t', top, ['A', 'B'], [2.3, 0]), bend: [0.38, 0.69] },
      { ...gate('na', 'not', ['A'], [1.3, 1.5]), bend: [0.52] },
      { ...gate('nb', 'not', ['B'], [1.3, 3]), bend: [0.38] },
      { ...gate('b', bottom, ['na', 'nb'], [2.3, 2.5]), bend: [1.85, 1.85] },
    ],
    outputs: [{ id: 'Y1', from: 't', at: [3.2, 0] }, { id: 'Y2', from: 'b', at: [3.2, 2.5] }],
  };
}

const bit = (rng) => pick(rng, [0, 1]);

// ---- Lesson 1: AND, OR, NOT ----
const andOrNot = {
  id: 'logic-u1-l1',
  title: 'AND, OR and NOT',
  sources: [
    { title: LIEC, where: 'ch. 3, “Digital signals and gates”, “The NOT gate”', url: `${LIEC_URL}DIGI_3.html` },
    { title: LIEC, where: 'ch. 3, “The AND gate”, “The OR gate”', url: `${LIEC_URL}DIGI_3.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Digital circuits work with just two values: <b>1</b> (a high voltage) and <b>0</b> (a low voltage). A <b>logic gate</b> takes input bits and makes an output bit. The simplest is the <b>NOT gate</b>, or inverter: its output is the opposite of its input. Tap the <b>A</b> pad to flip it. A lit wire carries 1.',
      figure: { kind: 'logic', circuit: single('not') },
    },
    {
      type: 'sim',
      text: 'An <b>AND gate</b> outputs 1 only when <b>all</b> of its inputs are 1. Tap the pads to light the lamp. The table lists every input combination; your current one is highlighted.',
      sim: { kind: 'logic', circuit: single('and'), table: true },
      goal: { check: (s) => s.Y === 1, done: 'Both inputs are 1, so the AND outputs 1. If any input is 0, its output is 0.' },
    },
    {
      type: 'sim',
      text: 'An <b>OR gate</b> outputs 1 when <b>any</b> of its inputs is 1. Light the lamp with <b>just one</b> switch on.',
      sim: { kind: 'logic', circuit: single('or'), table: true },
      goal: { check: (s) => s.Y === 1 && s.A + s.B === 1, done: 'One input at 1 is enough for an OR. Its output is 0 only when every input is 0.' },
    },
    {
      type: 'choice',
      gen: (rng) => ({ a: bit(rng) }),
      text: (v) => `The input of a NOT gate is <b>${v.a}</b>. What is its output?`,
      options: ['0', '1'],
      answer: (v) => 1 - v.a,
      hint: 'A NOT gate gives the opposite of what goes in.',
      why: (v) => `A NOT gate flips its input, so ${v.a} becomes ${1 - v.a}.`,
    },
    {
      type: 'choice',
      gen: (rng) => ({ type: pick(rng, ['and', 'or', 'not']) }),
      text: 'Which gate is this? Tap its pads if you want to test it.',
      figure: { kind: 'logic', circuit: (v) => single(v.type, { names: false }) },
      options: ['AND', 'OR', 'NOT'],
      answer: (v) => ['and', 'or', 'not'].indexOf(v.type),
      hint: 'AND: flat back, round front. OR: curved back, pointed front. NOT: a triangle with a small circle (bubble) on its output.',
      why: (v) => ({
        and: 'A flat back and a rounded front is the AND symbol. It lights the lamp only when both inputs are 1.',
        or: 'A curved back and a pointed front is the OR symbol. It lights the lamp when either input is 1.',
        not: 'A triangle with a bubble is the NOT (inverter) symbol. The bubble means “flip the signal”.',
      })[v.type],
    },
    {
      type: 'sim-task',
      text: 'Here B goes through a NOT before it reaches the AND gate. Set the switches so the lamp lights, then press Check.',
      sim: {
        kind: 'logic',
        circuit: {
          inputs: [A, B],
          gates: [gate('n', 'not', ['B'], [1, 1]), gate('g', 'and', ['A', 'n'], [2, 0.5])],
          outputs: [{ id: 'Y', from: 'g', at: [3, 0.5] }],
        },
      },
      goal: { check: (s) => s.Y === 1 },
      hint: 'The AND gate needs both of its inputs at 1. What must B be for NOT B to be 1?',
      solution: ['The AND gate’s inputs are A and NOT B, and both must be 1.', 'So A = 1, and B = 0 (because NOT 0 = 1).'],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ type: pick(rng, ['and', 'or']) }),
      text: (v) => `A two-input ${NAME[v.type]} gate has 4 possible input combinations: 00, 01, 10 and 11. For how many of them is its output 1?`,
      unit: '',
      answer: (v) => (v.type === 'and' ? 1 : 3),
      hint: (v) => (v.type === 'and' ? 'AND needs every input at 1.' : 'OR needs at least one input at 1.'),
      solution: (v) => (v.type === 'and'
        ? ['AND gives 1 only for 11.', 'That is <b>1</b> combination.']
        : ['OR gives 1 for 01, 10 and 11; only 00 gives 0.', 'That is <b>3</b> combinations.']),
    },
  ],
};

// ---- Lesson 2: NAND, XOR and truth tables ----
const TABLE_TYPES = ['and', 'or', 'nand', 'nor', 'xor'];
const TABLE_WHY = {
  and: 'Only the 1 1 row gives 1: that is AND.',
  or: 'Every row with a 1 in it gives 1; only 0 0 gives 0: that is OR.',
  nand: 'Every row gives 1 except 1 1: the opposite of AND, which is NAND.',
  nor: 'Only 0 0 gives 1: the opposite of OR, which is NOR.',
  xor: 'The rows where A and B differ give 1: that is XOR.',
};

const nandXor = {
  id: 'logic-u1-l2',
  title: 'NAND, XOR and truth tables',
  sources: [
    { title: LIEC, where: 'ch. 3, “The NOT gate” (truth tables), “Multiple-input gates”', url: `${LIEC_URL}DIGI_3.html` },
    { title: LIEC, where: 'ch. 3, “The NAND gate”, “The NOR gate”, “The Exclusive-OR gate”, “Gate universality”', url: `${LIEC_URL}DIGI_3.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>truth table</b> lists every combination of inputs and the output for each one. Each input is 0 or 1, so a gate with 2 inputs has 4 rows and one with 3 inputs has 8. Below is the AND gate’s table. Tap the pads and watch the highlighted row follow you.',
      figure: { kind: 'logic', circuit: single('and'), table: true },
    },
    {
      type: 'sim',
      text: '<b>NAND</b> means NOT-AND: an AND gate with its output flipped. The bubble on the output is the flip. Find the row where the NAND outputs <b>0</b>.',
      sim: { kind: 'logic', circuit: single('nand'), table: true },
      goal: { check: (s) => s.Y === 0, done: 'Only 1 and 1 give 0. Every other row gives 1: exactly the opposite of AND.' },
    },
    {
      type: 'sim',
      text: '<b>XOR</b> (exclusive OR) outputs 1 when its inputs are <b>different</b>. Light the lamp with <b>A = 1</b>.',
      sim: { kind: 'logic', circuit: single('xor'), table: true },
      goal: { check: (s) => s.Y === 1 && s.A === 1, done: 'A = 1 and B = 0 are different, so XOR gives 1. With both at 1 they match and XOR gives 0, unlike OR.' },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [2, 3, 4]) }),
      text: (v) => `A gate has <b>${v.n} inputs</b>. How many rows does its truth table need?`,
      unit: '',
      answer: (v) => 2 ** v.n,
      hint: 'Each input can be 0 or 1, so every extra input doubles the number of combinations.',
      solution: (v) => [`Each of the ${v.n} inputs has 2 values: ${Array(v.n).fill('2').join(' × ')}.`, `That is 2<sup>${v.n}</sup> = <b>${2 ** v.n}</b> rows.`],
    },
    {
      type: 'choice',
      gen: (rng) => ({ type: pick(rng, TABLE_TYPES) }),
      text: (v) => `Which gate has this truth table?${truthTableHTML(truthTable(single(v.type)))}`,
      options: TABLE_TYPES.map((t) => NAME[t]),
      answer: (v) => TABLE_TYPES.indexOf(v.type),
      hint: 'Look at which rows have Y = 1.',
      why: (v) => TABLE_WHY[v.type],
    },
    {
      type: 'sim-task',
      text: 'A <b>NOR</b> gate is an OR gate with its output flipped. Right now A = 1. Set the switches so the NOR outputs <b>1</b>, then press Check.',
      sim: { kind: 'logic', circuit: { ...single('nor'), inputs: [{ ...A, value: true }, B] } },
      goal: { check: (s) => s.Y === 1 },
      hint: 'An OR gives 0 only when all of its inputs are 0. A NOR flips that.',
      solution: ['NOR = NOT (A OR B).', 'It is 1 only when A OR B is 0, which needs A = 0 and B = 0.'],
    },
    {
      type: 'choice',
      text: 'NAND and NOR gates are called <b>universal</b>. Why?',
      options: [
        'With enough of them you can build any other gate',
        'They work at any supply voltage',
        'They can have any number of inputs',
        'They switch faster than other gates',
      ],
      answer: 0,
      hint: 'Think about what you could build from a large pile of just one gate type.',
      why: 'Given enough NAND gates, or enough NOR gates, you can wire up a circuit that does what any other gate does: NOT, AND, OR and so on.',
    },
  ],
};

// ---- Lesson 3: De Morgan's laws ----
const bar = (s) => `<span class="bar">${s}</span>`;

const deMorgan = {
  id: 'logic-u1-l3',
  title: 'De Morgan’s laws',
  sources: [
    { title: LIEC, where: 'ch. 7, “DeMorgan’s Theorems”', url: `${LIEC_URL}DIGI_7.html` },
    { title: LIEC, where: 'ch. 3, “The Negative-AND gate”, “The Negative-OR gate”', url: `${LIEC_URL}DIGI_3.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: `<b>De Morgan’s theorems</b> say how to remove a NOT from over a whole group. The first one: NOT (A AND B) = (NOT A) OR (NOT B). Books often write NOT as a bar, so this reads ${bar('AB')} = ${bar('A')} + ${bar('B')}. The trick: <b>break the bar and change the operation</b>. The AND under the long bar becomes an OR, and each letter keeps its own short bar.`,
    },
    {
      type: 'sim',
      text: 'Top: NOT (A AND B), which is a NAND gate. Bottom: (NOT A) OR (NOT B). Try the switches and compare the lamps. Make <b>both lamps go dark</b>.',
      sim: { kind: 'logic', circuit: pair('nand', 'or'), table: true },
      goal: { check: (s) => s.Y1 === 0 && s.Y2 === 0, done: 'Both go dark only at A = 1, B = 1. In every row the two lamps agree, because the two circuits are equal.' },
    },
    {
      type: 'sim',
      text: 'The second theorem: NOT (A OR B) = (NOT A) AND (NOT B). Top is a NOR; bottom is the AND of the flipped inputs. A starts at 1. <b>Light both lamps.</b>',
      sim: { kind: 'logic', circuit: pair('nor', 'and', { a: true }), table: true },
      goal: { check: (s) => s.Y1 === 1 && s.Y2 === 1, done: 'Both light only at A = 0, B = 0: the same single row for both circuits.' },
    },
    {
      type: 'choice',
      gen: (rng) => ({ op: pick(rng, ['AND', 'OR']) }),
      text: (v) => `Which expression equals <b>NOT (A ${v.op} B)</b>?`,
      options: ['(NOT A) OR (NOT B)', '(NOT A) AND (NOT B)', 'A OR B', 'A AND B'],
      answer: (v) => (v.op === 'AND' ? 0 : 1),
      hint: 'Break the bar: the NOT moves onto each letter and the operation changes.',
      why: (v) => (v.op === 'AND'
        ? 'Breaking the bar over A AND B turns the AND into an OR: (NOT A) OR (NOT B).'
        : 'Breaking the bar over A OR B turns the OR into an AND: (NOT A) AND (NOT B).'),
    },
    {
      type: 'choice',
      gen: (rng) => ({ a: bit(rng), b: bit(rng) }),
      text: (v) => `A = ${v.a} and B = ${v.b}. What is NOT (A AND B)? Either side of De Morgan’s law gets you there.`,
      options: ['0', '1'],
      answer: (v) => (v.a && v.b ? 0 : 1),
      hint: 'Work out A AND B first, then flip it. Or work out (NOT A) OR (NOT B).',
      why: (v) => `A AND B = ${v.a & v.b}, so NOT (A AND B) = ${v.a && v.b ? 0 : 1}. Check: (NOT A) OR (NOT B) = ${1 - v.a} OR ${1 - v.b} = ${v.a && v.b ? 0 : 1}.`,
    },
    {
      type: 'sim-task',
      text: 'This circuit computes NOT ((NOT A) OR B): the NOR gate is an OR with a flipped output. Use De Morgan to see which single row lights the lamp, set the switches to it, then press Check.',
      sim: {
        kind: 'logic',
        circuit: {
          inputs: [A, B],
          gates: [gate('n', 'not', ['A'], [1, 0]), gate('g', 'nor', ['n', 'B'], [2, 0.5])],
          outputs: [{ id: 'Y', from: 'g', at: [3, 0.5] }],
        },
      },
      goal: { check: (s) => s.Y === 1 },
      hint: 'Break the bar: NOT ((NOT A) OR B) = (NOT NOT A) AND (NOT B), and NOT NOT A is just A.',
      solution: ['NOT ((NOT A) OR B) = A AND (NOT B).', 'That is 1 only when A = 1 and B = 0.'],
    },
    {
      type: 'choice',
      text: 'A NAND gate can also be drawn as an OR gate with bubbles on its <b>inputs</b> (a “negative-OR” gate). Why do both symbols do the same thing?',
      options: [
        'De Morgan: (NOT A) OR (NOT B) = NOT (A AND B)',
        'Bubbles on the inputs make no difference',
        'An OR gate and an AND gate always agree',
        'They don’t: the two outputs differ',
      ],
      answer: 0,
      hint: 'Input bubbles flip A and B before the OR. What is (NOT A) OR (NOT B)?',
      why: 'The input bubbles make (NOT A) OR (NOT B), and by De Morgan’s first theorem that equals NOT (A AND B), which is a NAND.',
    },
  ],
};

export default { id: 'logic-u1', title: 'Gates', lessons: [andOrNot, nandXor, deMorgan] };
