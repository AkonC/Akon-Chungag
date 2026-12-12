// Digital Logic, Unit 3: the SR latch; the D latch; flip-flops and dividing by 2.
// Every circuit here is sequential: it remembers, so the player settles each tap from the
// state before it (js/logic.js), and the content tests search tap orders for each goal.
import { pick } from '../../js/random.js';
import { article } from '../../js/answer.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. IV (Digital)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/';
const DIS = 'Matthews, Newhall & Webb, Dive into Systems';
const DIS_URL = 'https://diveintosystems.org/book/C5-Arch/storagecircs.html';

const EXACT = { relTol: 0 }; // counts of values are whole numbers
// Rows from drawing y (a gate's pins sit 9 above and below its row), so wires run straight.
const row = (y) => (y - 34) / 52;
const bit = (rng) => pick(rng, [0, 1]);

// ---- The circuits ----

// Two cross-coupled NOR gates. R feeds the Q gate, S the Q′ gate; q is the value at power-up.
export const norLatch = (q = 0) => ({
  sequential: true,
  inputs: [{ id: 'R', at: [0, row(34)] }, { id: 'S', at: [0, row(156)] }],
  gates: [
    { id: 'Q', type: 'nor', in: ['R', 'Qn'], at: [1.5, row(43)], init: q },
    { id: 'Qn', type: 'nor', in: ['Q', 'S'], at: [1.5, row(147)], init: 1 - q },
  ],
  outputs: [{ id: 'q', from: 'Q', label: 'Q', at: [2.6, row(43)] }, { id: 'qn', from: 'Qn', label: 'Q′', at: [2.6, row(147)] }],
});

// The same from NAND gates: active-low inputs S′ and R′ that rest at 1.
const nandLatch = (q = 0) => ({
  sequential: true,
  inputs: [{ id: 'Sn', label: 'S′', at: [0, row(34)], value: true }, { id: 'Rn', label: 'R′', at: [0, row(156)], value: true }],
  gates: [
    { id: 'Q', type: 'nand', in: ['Sn', 'Qn'], at: [1.5, row(43)], init: q },
    { id: 'Qn', type: 'nand', in: ['Q', 'Rn'], at: [1.5, row(147)], init: 1 - q },
  ],
  outputs: [{ id: 'q', from: 'Q', label: 'Q', at: [2.6, row(43)] }, { id: 'qn', from: 'Qn', label: 'Q′', at: [2.6, row(147)] }],
});

// A gated D latch: an AND in front of each NOR, both opened by E; R′s AND gets NOT D.
export const dLatch = (q = 0, d = 0) => ({
  sequential: true,
  inputs: [{ id: 'D', at: [0, row(34)], value: d === 1 }, { id: 'E', at: [0, row(112)] }],
  gates: [
    { id: 'n', type: 'not', in: ['D'], at: [1, row(34)] },
    { id: 'r', type: 'and', in: ['n', 'E'], at: [2, row(43)] },
    { id: 's', type: 'and', in: ['E', 'D'], at: [2, row(190)], bend: [null, 0.45] },
    { id: 'Q', type: 'nor', in: ['r', 'Qn'], at: [3, row(52)], init: q },
    { id: 'Qn', type: 'nor', in: ['Q', 's'], at: [3, row(181)], init: 1 - q },
  ],
  outputs: [{ id: 'q', from: 'Q', label: 'Q', at: [3.8, row(52)] }, { id: 'qn', from: 'Qn', label: 'Q′', at: [3.8, row(181)] }],
});

// One rising-edge D flip-flop.
export const dFlipFlop = (q = 0, d = 0) => ({
  sequential: true,
  // the pads sit a row apart (their tap areas are 44 high) and the wires bend into the pins
  inputs: [{ id: 'D', at: [0.25, row(60)], value: d === 1 }, { id: 'CLK', at: [0.25, row(112)] }],
  gates: [{ id: 'F', type: 'dff', in: ['D', 'CLK'], at: [1.4, row(86)], init: q }],
  outputs: [{ id: 'q', from: 'F', label: 'Q', at: [2.6, row(86)] }],
});

// D = NOT Q: each rising edge loads the opposite of Q, so Q flips once per clock pulse.
export const toggle = () => ({
  sequential: true,
  inputs: [{ id: 'CLK', at: [0.25, row(121)] }],
  gates: [
    { id: 'F', type: 'dff', in: ['N', 'CLK'], at: [1.4, row(112)], loop: [row(18), null] },
    { id: 'N', type: 'not', in: ['F'], at: [2.6, row(60)] },
  ],
  outputs: [{ id: 'q', from: 'F', label: 'Q', at: [3.4, row(112)] }],
});

// ---- Lesson 1: the SR latch ----
const srLatch = {
  id: 'logic-u3-l1',
  title: 'The SR latch',
  sources: [
    { title: LIEC, where: 'ch. 10, “Digital logic with feedback”, “The S-R latch”', url: `${LIEC_URL}DIGI_10.html` },
    { title: DIS, where: '§5.4.3 Storage Circuits: “RS Latch”', url: DIS_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Every gate circuit so far had one output for each input setting. Feed an output <b>back</b> into an earlier gate and that stops being true: the circuit can <b>remember</b>. Two NOR gates, each feeding the other, make an <b>SR latch</b>. <b>S</b> (set) makes Q = 1, <b>R</b> (reset) makes Q = 0, and <b>Q′</b> is the opposite of Q. Tap S, then R, and watch the loop.',
      figure: { kind: 'logic', circuit: norLatch() },
    },
    {
      type: 'sim',
      text: 'Q starts at 0. Make the latch <b>store a 1</b>: Q = 1 with <b>both</b> S and R back at 0.',
      sim: { kind: 'logic', circuit: norLatch() },
      goal: {
        check: (s) => s.Q === 1 && s.S === 0 && s.R === 0,
        done: 'S = 1 set the latch. When S went back to 0, the feedback from Q kept Q′ at 0, and Q′ = 0 kept Q at 1. Nothing outside is holding Q up now: the loop is the memory.',
      },
    },
    {
      type: 'choice',
      text: 'S = 0 and R = 0. What is Q?',
      options: ['Whatever it was before', 'Always 0', 'Always 1', 'It keeps switching'],
      answer: 0,
      hint: 'Think about what the last step showed with both inputs at 0.',
      why: 'With both inputs at 0, each NOR just inverts the other’s output, and the pair holds whichever state it was in. That is the latch’s memory, or “hold” setting.',
    },
    {
      type: 'choice',
      text: 'Try <b>S = 1 and R = 1</b> on this latch. What happens?',
      figure: { kind: 'logic', circuit: norLatch() },
      options: ['Q and Q′ are both 0, so Q′ is no longer the opposite of Q', 'Q = 1 and Q′ = 0', 'Q flips every time you tap', 'Nothing changes'],
      answer: 0,
      hint: 'A NOR gate outputs 0 when any input is 1. Each gate has one input tied to S or R.',
      why: 'Each NOR has a 1 on one input, so both output 0. Q and Q′ match, which breaks the latch’s promise that they are opposites. This is called the <b>invalid</b> (or illegal) input, and circuits are designed so it never happens.',
    },
    {
      type: 'explain',
      text: 'The latch can also be built from <b>NAND</b> gates. Then the inputs work the other way round: they rest at <b>1</b>, and a <b>0</b> does the writing. They are written <b>S′</b> and <b>R′</b> to show they are <b>active-low</b>. Pull S′ to 0 for a moment and Q becomes 1; pull R′ to 0 and Q becomes 0; with both at 1 the latch holds. Both at 0 is the invalid input here.',
      figure: { kind: 'logic', circuit: nandLatch() },
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ b: bit(rng) }),
      text: (v) => `This NAND latch is holding Q = ${1 - v.b}. Store a <b>${v.b}</b>: get Q = ${v.b} with <b>both</b> inputs back at 1, then press Check.`,
      sim: { kind: 'logic', circuit: (v) => nandLatch(1 - v.b) },
      goal: { check: (s, c, v) => s.Q === v.b && s.Sn === 1 && s.Rn === 1 },
      hint: 'A NAND latch input acts when it goes to 0. S′ = 0 sets (Q = 1); R′ = 0 resets (Q = 0).',
      solution: (v) => [
        `To store a ${v.b}, pull <b>${v.b ? 'S′' : 'R′'}</b> to 0: Q becomes ${v.b}.`,
        'Then put it back to 1. With both inputs at 1 the latch holds what was written.',
      ],
    },
  ],
};

// ---- Lesson 2: the D latch ----
const dLatchLesson = {
  id: 'logic-u3-l2',
  title: 'The D latch',
  sources: [
    { title: LIEC, where: 'ch. 10, “The gated S-R latch”, “The D latch”', url: `${LIEC_URL}DIGI_10.html` },
    { title: DIS, where: '§5.4.3 Storage Circuits: “Gated D Latch”', url: DIS_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: 'The <b>D latch</b> removes the invalid input. An AND gate goes in front of each side of an SR latch, and both are opened by an <b>enable</b> input <b>E</b>. One AND gets <b>D</b>, the other gets <b>NOT D</b>, so the two can never both be 1. While E = 1, the latch takes D. When E = 0, both ANDs output 0 and the latch holds.',
      figure: { kind: 'logic', circuit: dLatch() },
    },
    {
      type: 'sim',
      text: 'Store a <b>1</b>, then prove it is stored: finish with <b>E = 0 and D = 0</b>, and Q still at 1.',
      sim: { kind: 'logic', circuit: dLatch() },
      goal: {
        check: (s) => s.Q === 1 && s.E === 0 && s.D === 0,
        done: 'With E = 1 the latch took D = 1. Once E went back to 0, D could change freely and Q kept the 1. That is one bit of memory.',
      },
    },
    {
      type: 'choice',
      text: 'E = 1. What does Q do as D changes?',
      options: ['Follows D', 'Holds its last value', 'Flips each time D changes', 'Stays at 0'],
      answer: 0,
      hint: 'Try it in the last step: set E = 1, then tap D a few times.',
      why: 'With the enable on, Q copies D straight through, so the latch is called <b>transparent</b> while E = 1. It only holds once E goes back to 0.',
    },
    {
      type: 'choice',
      text: 'Why can’t a D latch reach the SR latch’s invalid input?',
      options: [
        'One side gets D and the other gets NOT D, so they are never both 1',
        'The enable input is never 1',
        'NOR gates can’t both output 0',
        'It can, whenever E = 1',
      ],
      answer: 0,
      hint: 'Look at what feeds the two AND gates.',
      why: 'The set side sees D AND E and the reset side sees (NOT D) AND E. D and NOT D are always opposites, so at most one side is 1 and Q and Q′ always stay opposite.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [4, 8, 16]) }),
      text: (v) => `A row of <b>${v.n}</b> D latches sharing one enable stores ${article(v.n)} ${v.n}-bit number. How many different values can it hold?`,
      unit: '',
      tol: EXACT,
      answer: (v) => 2 ** v.n,
      hint: 'Each latch holds 0 or 1, and every extra latch doubles the number of patterns.',
      solution: (v) => [`Each of the ${v.n} latches has 2 states.`, `${v.n} of them give 2<sup>${v.n}</sup> = <b>${2 ** v.n}</b> patterns.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ b: bit(rng) }),
      text: (v) => `The latch holds Q = ${1 - v.b}, and D = ${1 - v.b}. Store a <b>${v.b}</b>, then leave <b>E = 0</b> and D back at <b>${1 - v.b}</b>, and press Check.`,
      sim: { kind: 'logic', circuit: (v) => dLatch(1 - v.b, 1 - v.b) },
      goal: { check: (s, c, v) => s.Q === v.b && s.E === 0 && s.D === 1 - v.b },
      hint: 'The latch only listens while E = 1. Set D first, open E, close E, then change D.',
      solution: (v) => [
        `Set D = ${v.b}, then E = 1: Q becomes ${v.b}.`,
        `Set E = 0 to close the latch, then put D back to ${1 - v.b}. Q keeps ${v.b}.`,
      ],
    },
  ],
};

// ---- Lesson 3: flip-flops and dividing by 2 ----
const flipFlops = {
  id: 'logic-u3-l3',
  title: 'Flip-flops and dividing by 2',
  sources: [
    { title: LIEC, where: 'ch. 10, “Edge-triggered latches: Flip-Flops”', url: `${LIEC_URL}DIGI_10.html` },
    { title: LIEC, where: 'ch. 11, “Binary count sequence”, “Asynchronous counters”', url: `${LIEC_URL}DIGI_11.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A latch with E = 1 lets every change of D through. A <b>flip-flop</b> looks at D only at one instant: the <b>rising edge</b> of its clock, the moment CLK goes from 0 to 1. Then it copies D to Q and holds it until the next rising edge, whatever D does in between. The small triangle on the clock input marks an edge-triggered part.',
      figure: { kind: 'logic', circuit: dFlipFlop() },
    },
    {
      type: 'sim',
      text: 'Store a <b>1</b> in the flip-flop and finish with <b>D = 0</b>. Try changing D while CLK stays at 1.',
      sim: { kind: 'logic', circuit: dFlipFlop() },
      goal: {
        check: (s) => s.F === 1 && s.D === 0,
        done: 'Q took D only as CLK rose from 0 to 1. After that, D went back to 0 with CLK still at 1, and Q held. A latch with E = 1 would have followed D.',
      },
    },
    {
      type: 'choice',
      text: 'CLK is held at 1 and D changes from 0 to 1. What does Q do?',
      options: ['Nothing until the next rising edge', 'Follows D at once', 'Goes to 0', 'Flips'],
      answer: 0,
      hint: 'When does a flip-flop look at D?',
      why: 'An edge-triggered flip-flop samples D only as the clock rises. With CLK sitting at 1 there is no edge, so Q waits.',
    },
    {
      type: 'explain',
      text: 'Now feed the flip-flop’s own Q back through a NOT gate into D. Every rising edge loads the <b>opposite</b> of Q, so Q flips once per clock pulse. Q needs two clock pulses to go up and come back down, so it runs at <b>half</b> the clock frequency: a divide-by-2. Chain several and each one halves the last, which is how a binary counter counts.',
      figure: { kind: 'logic', circuit: toggle() },
    },
    {
      type: 'sim',
      text: 'Clock the circuit: tap CLK up and down. Get <b>Q = 1</b> with <b>CLK back at 0</b>.',
      sim: { kind: 'logic', circuit: toggle() },
      goal: {
        check: (s) => s.F === 1 && s.CLK === 0,
        done: 'One clock pulse (up, then down) flipped Q once. The next pulse flips it back, so Q makes one full cycle for every two clock cycles.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ f: pick(rng, [1e6, 16e6, 32768]), n: pick(rng, [2, 3, 4]) }),
      text: (v) => `A <b>${v.f === 32768 ? '32.768 kHz' : `${v.f / 1e6} MHz`}</b> clock drives a chain of <b>${v.n}</b> divide-by-2 flip-flops, each clocked by the one before. What frequency comes out of the last one?`,
      unit: 'Hz',
      answer: (v) => v.f / 2 ** v.n,
      hint: 'Each stage halves the frequency it is given.',
      solution: (v) => [`${v.n} halvings divide by 2<sup>${v.n}</sup> = ${2 ** v.n}.`, `f = ${v.f} Hz ÷ ${2 ** v.n} = <b>${v.f / 2 ** v.n} Hz</b>.`],
    },
    {
      type: 'choice',
      text: 'On a schematic symbol, what tells you a part is a flip-flop and not a latch?',
      options: ['A small triangle on its clock input', 'A bubble on its Q output', 'An input labelled E', 'It has no Q′ output'],
      answer: 0,
      hint: 'Look at the clock input of the flip-flop in this lesson.',
      why: 'The triangle marks an edge-triggered input. A bubble in front of the triangle means it triggers on the falling edge instead.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ b: bit(rng) }),
      text: (v) => `The flip-flop holds Q = ${1 - v.b}, and D = ${1 - v.b}. Store a <b>${v.b}</b>, then put D back to <b>${1 - v.b}</b>, and press Check.`,
      sim: { kind: 'logic', circuit: (v) => dFlipFlop(1 - v.b, 1 - v.b) },
      goal: { check: (s, c, v) => s.F === v.b && s.D === 1 - v.b },
      hint: 'Set D first. Q only takes it when CLK goes from 0 to 1.',
      solution: (v) => [
        `Set D = ${v.b}, then tap CLK up to 1: the rising edge stores ${v.b}.`,
        `Now change D back to ${1 - v.b}. With no new rising edge, Q keeps ${v.b}.`,
      ],
    },
  ],
};

export default { id: 'logic-u3', title: 'Latches & flip-flops', lessons: [srLatch, dLatchLesson, flipFlops] };
