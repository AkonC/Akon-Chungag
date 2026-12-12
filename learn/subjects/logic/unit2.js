// Digital Logic, Unit 2: Boolean rules; simplifying circuits; Karnaugh maps.
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const LIEC = 'Kuphaldt, Lessons In Electric Circuits, Vol. IV (Digital)';
const LIEC_URL = 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/';

const EXACT = { relTol: 0 }; // row counts are whole numbers
const gate = (id, type, ins, at, bend) => ({ id, type, in: ins, at, ...(bend ? { bend } : {}) });

// ---- The minimiser behind the Karnaugh map ----
// Three variables, A the most significant: cell k = 4A + 2B + C. A cube is three characters
// from '0', '1' and '-' (A, B, C), '-' meaning "either": '1-0' is AC′, cells 4 and 6.
const VARS = ['A', 'B', 'C'];
const ALL_CUBES = (() => {
  const out = [];
  for (const a of '01-') for (const b of '01-') for (const c of '01-') out.push(a + b + c);
  return out;
})();
const cubeCells = (cube) => [0, 1, 2, 3, 4, 5, 6, 7].filter((k) =>
  [...cube].every((ch, i) => ch === '-' || Number(ch) === ((k >> (2 - i)) & 1)));
const literals = (cube) => [...cube].filter((ch) => ch !== '-').length;
// Cube order: which variables a term uses first (A before B before C), then 0 before 1.
// It puts AB before AC before BC, and A′C before AC′.
const mask = (cube) => [...cube].map((ch) => (ch === '-' ? 1 : 0)).join('');
const cubeOrder = (p, q) => literals(p) - literals(q) || mask(p).localeCompare(mask(q)) || p.localeCompare(q);
// Whether cover p comes before cover q (same length, each already in cube order).
const firstInOrder = (p, q) => {
  const k = p.findIndex((cube, i) => cube !== q[i]);
  return k >= 0 && cubeOrder(p[k], q[k]) < 0;
};
const termText = (cube) => [...cube].map((ch, i) => (ch === '-' ? '' : VARS[i] + (ch === '0' ? '′' : ''))).join('');

// The simplest sum of products for a truth table: fewest terms, then fewest literals, ties
// to the first in cube order. `groups` are its cubes, in the order the text lists them.
export function minimalSOP(ones) {
  const isOne = (k) => Boolean(ones[k]);
  const implicants = ALL_CUBES.filter((q) => cubeCells(q).every(isOne));
  const contains = (big, small) => [...big].every((ch, i) => ch === '-' || ch === small[i]);
  const primes = implicants.filter((p) => !implicants.some((q) => q !== p && contains(q, p))).sort(cubeOrder);
  const need = [0, 1, 2, 3, 4, 5, 6, 7].filter(isOne);
  if (!need.length) return { text: '0', groups: [] };
  let best = null;
  for (let set = 1; set < 1 << primes.length; set++) {
    const pickd = primes.filter((_, i) => set & (1 << i));
    const covered = new Set(pickd.flatMap(cubeCells));
    if (!need.every((k) => covered.has(k))) continue;
    const score = [pickd.length, pickd.reduce((n, q) => n + literals(q), 0)];
    const better = !best || score[0] < best.score[0] || (score[0] === best.score[0] && (score[1] < best.score[1]
      || (score[1] === best.score[1] && firstInOrder(pickd, best.groups))));
    if (better) best = { score, groups: pickd };
  }
  const groups = [...best.groups].sort(cubeOrder);
  return { text: groups.length === 1 && groups[0] === '---' ? '1' : groups.map(termText).join(' + '), groups };
}

// ---- The map itself ----
// Rows are A = 0 (top) and A = 1; the columns run BC = 00, 01, 11, 10 (Gray order), so
// side-by-side cells differ in one variable, and so do the two end columns.
const GRAY = [0, 1, 3, 2];
const COLS = ['00', '01', '11', '10'];
const cellAt = (row, col) => 4 * row + GRAY[col];
const ROW_Y = [1, 0]; // bottom edge of each row in world units (y grows upward)

// Which rows and columns a cube covers on the map.
function cubeSpan(cube) {
  const rows = [0, 1].filter((r) => cube[0] === '-' || Number(cube[0]) === r);
  const cols = [0, 1, 2, 3].filter((j) => cubeCells(cube).includes(cellAt(rows[0], j)));
  return { rows, cols };
}

// A closed outline as a polyline.
const box = (x0, y0, x1, y1, d) => ({
  type: 'polyline', tone: 'amber', width: 2.5,
  points: [[x0 + d, y0 + d], [x1 - d, y0 + d], [x1 - d, y1 - d], [x0 + d, y1 - d], [x0 + d, y0 + d]],
});

// The outline of one group; a group of the two end columns wraps, so it is drawn as two halves
// that run off the edges of the map.
function groupShapes(cube, k) {
  const { rows, cols } = cubeSpan(cube);
  const y0 = Math.min(...rows.map((r) => ROW_Y[r])), y1 = y0 + rows.length;
  const d = 0.07 + 0.06 * k; // each group a little further in, so overlapping outlines stay apart
  if (cols.length === 2 && cols[0] === 0 && cols[1] === 3) {
    return [box(-0.35, y0, 1, y1, d), box(3, y0, 4.35, y1, d)];
  }
  return [box(cols[0], y0, cols[cols.length - 1] + 1, y1, d)];
}

// The map of `ones` (truth table order). With `solve`, the simplest groups are outlined and
// "Y = …" is printed below; without it the map is bare (for questions and tasks).
export function kmapScene(ones, { solve = true } = {}) {
  const shapes = [
    { type: 'text', at: [-0.5, 2.55], text: 'A \\ BC', anchor: 'middle', tone: 'muted' },
    { type: 'text', at: [-0.5, 1.5], text: '0', anchor: 'middle', dy: 6, tone: 'muted' },
    { type: 'text', at: [-0.5, 0.5], text: '1', anchor: 'middle', dy: 6, tone: 'muted' },
  ];
  COLS.forEach((label, j) => shapes.push({ type: 'text', at: [j + 0.5, 2.2], text: label, anchor: 'middle', tone: 'muted' }));
  for (let j = 0; j <= 4; j++) shapes.push({ type: 'line', from: [j, 0], to: [j, 2], tone: 'muted' });
  for (let y = 0; y <= 2; y++) shapes.push({ type: 'line', from: [0, y], to: [4, y], tone: 'muted' });
  for (const row of [0, 1]) {
    for (let j = 0; j < 4; j++) {
      const on = Boolean(ones[cellAt(row, j)]);
      shapes.push({ type: 'text', at: [j + 0.5, ROW_Y[row] + 0.5], text: on ? '1' : '0', anchor: 'middle', dy: 7, tone: on ? 'accent' : 'muted' });
    }
  }
  if (solve) {
    const sop = minimalSOP(ones);
    sop.groups.filter((q) => q !== '---').forEach((q, k) => shapes.push(...groupShapes(q, k)));
    if (sop.groups[0] === '---') shapes.push(box(0, 0, 4, 2, 0.07));
    shapes.push({ type: 'text', at: [2, -0.55], text: `Y = ${sop.text}`, anchor: 'middle', tone: 'amber' });
  }
  return { x: [-1, 4.5], y: [solve ? -1 : -0.2, 2.8], aspect: solve ? 1.45 : 1.8, axes: null, grid: false, shapes };
}

const CELL_IDS = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => `m${k}`);
const bits3 = (k) => k.toString(2).padStart(3, '0');
const mapControls = CELL_IDS.map((id, k) => ({ type: 'toggle', id, label: bits3(k), value: false }));
const ctrlOnes = (c) => CELL_IDS.map((id) => Boolean(c[id]));
const onesOf = (f) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => Boolean(f((k >> 2) & 1, (k >> 1) & 1, k & 1)));
const countOnes = (ones) => ones.filter(Boolean).length;

function mapSim({ solve = true } = {}) {
  return {
    kind: 'scene',
    controls: mapControls,
    compute: (c) => {
      const ones = ctrlOnes(c);
      return { ones, count: countOnes(ones), text: minimalSOP(ones).text };
    },
    draw: (c) => kmapScene(ctrlOnes(c), { solve }),
    readouts: [{ label: 'cells set to 1', unit: '', get: (s) => s.count }],
  };
}

// ---- Lesson 1: Boolean rules ----
// Y = A + AB: the AND's output joins A at the OR.
const absorb = {
  inputs: [{ id: 'A', at: [0, 0] }, { id: 'B', at: [0, 1 + 9 / 52] }],
  gates: [gate('g1', 'and', ['A', 'B'], [1, 1]), gate('g2', 'or', ['A', 'g1'], [2, 0.5])],
  outputs: [{ id: 'Y', from: 'g2', at: [3, 0.5] }],
};
// Y = A + A′B. Columns a little closer than 1 apart keep it wide on a phone.
const absorbNot = {
  inputs: [{ id: 'A', at: [0, 0] }, { id: 'B', at: [0, 1 + 9 / 52] }],
  gates: [
    gate('n', 'not', ['A'], [0.95, 43 / 52]),
    gate('g1', 'and', ['n', 'B'], [1.85, 1]),
    gate('g2', 'or', ['A', 'g1'], [2.75, 0.5]),
  ],
  outputs: [{ id: 'Y', from: 'g2', at: [3.55, 0.5] }],
};

const RULE_CASES = [
  { e: 'A·0', a: 0, why: 'AND with a 0 is always 0.' },
  { e: 'A·1', a: 2, why: 'AND with a 1 passes A through: A·1 = A.' },
  { e: 'A + A', a: 2, why: 'OR-ing A with itself gives A again: 0 + 0 = 0 and 1 + 1 = 1.' },
  { e: 'A·A′', a: 0, why: 'A and A′ are never both 1, so their AND is always 0.' },
  { e: 'A + A′', a: 1, why: 'One of A and A′ is always 1, so their OR is always 1.' },
];
const ROWS2 = [
  { e: 'A + AB', n: 2, s: 'A + AB = A, which is 1 in the 2 rows with A = 1.' },
  { e: 'A + A′B', n: 3, s: 'A + A′B = A + B, which is 0 only when A = 0 and B = 0: 3 rows.' },
  { e: 'A(A + B)', n: 2, s: 'A(A + B) = A·A + AB = A + AB = A: the 2 rows with A = 1.' },
  { e: 'A′ + AB', n: 3, s: 'A′ + AB = A′ + B, which is 0 only when A = 1 and B = 0: 3 rows.' },
];

const booleanRules = {
  id: 'logic-u2-l1',
  title: 'Boolean rules',
  sources: [
    { title: LIEC, where: 'ch. 7, “Boolean arithmetic”, “Boolean algebraic identities”', url: `${LIEC_URL}DIGI_7.html` },
    { title: LIEC, where: 'ch. 7, “Boolean rules for simplification”', url: `${LIEC_URL}DIGI_7.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Boolean algebra</b> is arithmetic with only 0 and 1. <b>+</b> means OR, <b>·</b> (or two letters side by side, like AB) means AND, and <b>A′</b> (“A prime”) means NOT A, the same as unit 1’s bar. Since OR is 1 when any input is, <b>1 + 1 = 1</b>. That gives a short list of rules, the <b>identities</b>, true for every value of A:<br>A + 0 = A &nbsp; A + 1 = 1 &nbsp; A + A = A &nbsp; A + A′ = 1<br>A·0 = 0 &nbsp; A·1 = A &nbsp; A·A = A &nbsp; A·A′ = 0<br>and A′′ = A (two NOTs cancel).',
    },
    {
      type: 'sim',
      text: 'This circuit computes <b>Y = A + AB</b>. Compare the Y column of the table with the A column. Then light the lamp with <b>B = 0</b>.',
      sim: { kind: 'logic', circuit: absorb, table: true },
      goal: { check: (s) => s.Y === 1 && s.B === 0, done: 'A = 1 lights it on its own. Y matches A in every row: A + AB = A, so the AND gate adds nothing.' },
    },
    {
      type: 'choice',
      text: 'What is <b>A + 1</b>?',
      options: ['1', 'A', '0', 'A′'],
      answer: 0,
      hint: 'An OR is 1 when any of its inputs is 1.',
      why: 'One input is always 1, so the OR is 1 whatever A is: A + 1 = 1.',
    },
    {
      type: 'choice',
      gen: (rng) => pick(rng, RULE_CASES),
      text: (v) => `Simplify <b>${v.e}</b>.`,
      options: ['0', '1', 'A', 'A′'],
      answer: (v) => v.a,
      hint: 'Try A = 0 and then A = 1, and see what the expression gives each time.',
      why: (v) => v.why,
    },
    {
      type: 'explain',
      text: 'Two rules come up again and again. <b>A + AB = A</b>: if A is 1 the output is 1, and if A is 0 then AB is 0 too, so the output is just A. (In algebra: A + AB = A(1 + B) = A·1 = A.) And <b>A + A′B = A + B</b>: when A is 1 the output is 1 anyway, and when A is 0, A′ is 1, so the second term is just B.',
    },
    {
      type: 'sim-task',
      text: 'This circuit computes <b>Y = A + A′B</b>. Simplify it, then light the lamp while keeping <b>A = 0</b>, and press Check.',
      sim: { kind: 'logic', circuit: absorbNot },
      goal: { check: (s) => s.Y === 1 && s.A === 0 },
      hint: 'A + A′B = A + B. With A held at 0, which input is left?',
      solution: ['A + A′B = A + B.', 'With A = 0 the lamp follows B, so set <b>B = 1</b>.'],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ROWS2),
      text: (v) => `A two-input truth table has 4 rows. In how many of them is <b>${v.e}</b> equal to 1? Simplifying first makes it quick.`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.n,
      hint: 'Use A + AB = A or A + A′B = A + B (with A and A′ swapped if needed), then count rows.',
      solution: (v) => [v.s, `So the answer is <b>${v.n}</b>.`],
    },
  ],
};

// ---- Lesson 2: simplifying circuits ----
// Y = AB + AB′. A's wire down to the lower AND makes the one crossing.
const factorA = {
  inputs: [{ id: 'A', at: [0, 0] }, { id: 'B', at: [0, 1] }],
  gates: [
    gate('g1', 'and', ['A', 'B'], [1.85, 0.5]),
    gate('nb', 'not', ['B'], [0.95, 113 / 52]),
    gate('g2', 'and', ['A', 'nb'], [1.85, 2]),
    gate('g3', 'or', ['g1', 'g2'], [2.75, 1.25]),
  ],
  outputs: [{ id: 'Y', from: 'g3', at: [3.55, 1.25] }],
};
// Y = AB + A′B, the A′B gate fed B first so only A's wire to the NOT crosses another.
const factorB = {
  inputs: [{ id: 'A', at: [0, 0] }, { id: 'B', at: [0, 1] }],
  gates: [
    gate('g1', 'and', ['A', 'B'], [1.85, 0.5]),
    gate('na', 'not', ['A'], [0.95, 113 / 52]),
    gate('g2', 'and', ['B', 'na'], [1.85, 2]),
    gate('g3', 'or', ['g1', 'g2'], [2.75, 1.25]),
  ],
  outputs: [{ id: 'Y', from: 'g3', at: [3.55, 1.25] }],
};

const ROWS3 = [
  { e: 'AB + AC', n: 3, s: 'AB + AC = A(B + C): A must be 1, and B or C must be 1. That is 3 of the 4 rows with A = 1.' },
  { e: 'A + BC', n: 5, s: 'A + BC is 1 in the 4 rows with A = 1, plus the one row A = 0, B = 1, C = 1: 5 rows.' },
  { e: 'AB + AB′', n: 4, s: 'AB + AB′ = A(B + B′) = A, which is 1 in the 4 rows with A = 1.' },
];

const simplifying = {
  id: 'logic-u2-l2',
  title: 'Simplifying circuits',
  sources: [
    { title: LIEC, where: 'ch. 7, “Boolean algebraic properties”', url: `${LIEC_URL}DIGI_7.html` },
    { title: LIEC, where: 'ch. 7, “Circuit simplification examples”', url: `${LIEC_URL}DIGI_7.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Three properties let you move terms around. <b>Commutative</b>: order doesn’t matter (A + B = B + A, AB = BA). <b>Associative</b>: grouping doesn’t matter (A + (B + C) = (A + B) + C). <b>Distributive</b>: A(B + C) = AB + AC, just as in ordinary algebra. Read backwards, that is <b>factoring</b>, the main tool for shrinking a circuit: AB + AB′ = A(B + B′) = A·1 = <b>A</b>. Three gates and an inverter collapse to a plain wire.',
    },
    {
      type: 'sim',
      text: 'This circuit computes <b>Y = AB + AB′</b>. Watch the table’s Y column as you try inputs, then light the lamp with <b>B = 0</b>.',
      sim: { kind: 'logic', circuit: factorA, table: true },
      goal: { check: (s) => s.Y === 1 && s.B === 0, done: 'With A = 1, one AND gate or the other always passes, whatever B is. Y matches A in every row: the whole circuit is the wire A.' },
    },
    {
      type: 'choice',
      text: 'What does <b>AB + AB′</b> simplify to?',
      options: ['A', 'B', '1', 'AB'],
      answer: 0,
      hint: 'Factor A out of both terms. What is B + B′?',
      why: 'AB + AB′ = A(B + B′) = A·1 = A.',
    },
    {
      type: 'choice',
      text: 'Which expression is <b>AB + AC</b> with A factored out?',
      options: ['A(B + C)', 'A + BC', '(A + B)(A + C)', 'ABC'],
      answer: 0,
      hint: 'Factoring is the distributive property read backwards.',
      why: 'A(B + C) = AB + AC by the distributive property, so AB + AC = A(B + C). That needs one AND and one OR instead of two ANDs and an OR.',
    },
    {
      type: 'choice',
      text: 'Boolean algebra has a second distributive law that ordinary algebra lacks. What does <b>(A + B)(A + C)</b> equal?',
      options: ['A + BC', 'A(B + C)', 'AB + C', 'ABC'],
      answer: 0,
      hint: 'Multiply out: AA + AC + AB + BC. Then use AA = A and A + AX = A.',
      why: '(A + B)(A + C) = A + AC + AB + BC = A(1 + C + B) + BC = A + BC.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, ROWS3),
      text: (v) => `A three-input truth table (A, B, C) has 8 rows. In how many of them is <b>${v.e}</b> equal to 1?`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.n,
      hint: 'Simplify or factor first, then count the rows where the result is 1.',
      solution: (v) => [v.s, `So the answer is <b>${v.n}</b>.`],
    },
    {
      type: 'sim-task',
      text: 'This circuit computes <b>Y = AB + A′B</b>. Simplify it, then light the lamp while keeping <b>A = 0</b>, and press Check.',
      sim: { kind: 'logic', circuit: factorB },
      goal: { check: (s) => s.Y === 1 && s.A === 0 },
      hint: 'Factor B out of both terms: AB + A′B = B(A + A′).',
      solution: ['AB + A′B = B(A + A′) = B·1 = B.', 'So the lamp follows B: set <b>B = 1</b>, with A left at 0.'],
    },
  ],
};

// ---- Lesson 3: Karnaugh maps ----
const READ_CASES = [
  { e: 'A′C′', ones: onesOf((a, b, c) => !a && !c), why: 'The two 1s sit in the top row’s end columns (BC = 00 and 10). The end columns are neighbours, so they make one wrapped pair. In both, A = 0 and C = 0; B changes. So Y = A′C′.' },
  { e: 'A', ones: onesOf((a) => a), why: 'The whole bottom row (A = 1) is 1: one group of four. B and C both change across it, so Y = A.' },
  { e: 'AB + C', ones: onesOf((a, b, c) => (a && b) || c), why: 'The middle two columns (C = 1) make a group of four, C. The last 1, at A = 1 and BC = 10, pairs with its neighbour at BC = 11 to make AB. So Y = AB + C.' },
];
const FILL_CASES = [
  { e: 'A + B′C', f: (a, b, c) => a || (!b && c), hint: 'A is the whole bottom row. B′C is the column BC = 01, both rows.' },
  { e: 'B + C', f: (a, b, c) => b || c, hint: 'B is the two right-hand columns (BC = 11 and 10); C is the middle two (01 and 11).' },
  { e: 'A′C + AC′', f: (a, b, c) => a !== c, hint: 'A′C is the top row where C = 1 (BC = 01 and 11); AC′ is the bottom row where C = 0 (BC = 00 and 10).' },
];
const where = (ones) => [0, 1, 2, 3, 4, 5, 6, 7].filter((k) => ones[k]).map(bits3).join(', ');

const karnaugh = {
  id: 'logic-u2-l3',
  title: 'Karnaugh maps',
  sources: [
    { title: LIEC, where: 'ch. 8, “Karnaugh maps, truth tables, and Boolean expressions”', url: `${LIEC_URL}DIGI_8.html` },
    { title: LIEC, where: 'ch. 8, “Logic simplification with Karnaugh maps”', url: `${LIEC_URL}DIGI_8.html` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>Karnaugh map</b> is a truth table laid out so that simplifying becomes spotting shapes. For three inputs it has 2 rows (A = 0, 1) and 4 columns (BC). The columns go <b>00, 01, 11, 10</b>, so cells side by side differ in just one variable. To simplify: circle the 1s in <b>groups of 1, 2 or 4</b> (rectangles, as big as possible), with every 1 in some group. Each group is one term, made of the variables that <b>don’t change</b> inside it. Groups may <b>wrap</b> from the left edge to the right. Here the right half is B, and the pair in the top row is A′C: Y = B + A′C.',
      figure: { kind: 'scene', draw: () => kmapScene(onesOf((a, b, c) => b || (!a && c))) },
    },
    {
      type: 'sim',
      text: 'Each switch sets one cell, named by its ABC value. The map groups the 1s as you go and prints the simplest Y. Make the map simplify to <b>Y = B′</b>.',
      sim: mapSim(),
      goal: { check: (s) => s.text === 'B′', done: 'B′ is the left half of the map, BC = 00 and 01, in both rows: a group of four in which only B stays fixed (at 0).' },
    },
    {
      type: 'choice',
      text: 'Why do the columns go 00, 01, <b>11, 10</b> instead of counting 00, 01, 10, 11?',
      options: [
        'So that neighbouring cells differ in only one variable',
        'Because 11 is smaller than 10',
        'To make the map fit on a page',
        'There’s no reason; either order works',
      ],
      answer: 0,
      hint: 'Compare 01 → 10 with 01 → 11. How many bits change each time?',
      why: 'Going 01 → 10 would change two bits at once. In the order 00, 01, 11, 10 (a Gray code), each step changes one bit, so neighbouring 1s differ in one variable, and that variable drops out of the group’s term.',
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, [{ n: 1, lits: 3 }, { n: 2, lits: 2 }, { n: 4, lits: 1 }]),
      text: (v) => `On a three-input map, a group of <b>${v.n}</b> cell${v.n > 1 ? 's' : ''} gives a term with how many letters (literals)?`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.lits,
      hint: 'Each doubling of a group lets one more variable change, and a variable that changes drops out.',
      solution: (v) => [`A group of ${v.n} has ${Math.log2(v.n)} variable${v.n === 2 ? '' : 's'} changing inside it.`, `That leaves 3 − ${Math.log2(v.n)} = <b>${v.lits}</b>.`],
    },
    {
      type: 'choice',
      text: 'On a three-input map, which cell is a neighbour of the cell in the <b>left</b> column (BC = 00)?',
      options: ['The cell in the right column, BC = 10, same row', 'Only the cell to its right, BC = 01', 'The cell diagonally below it', 'None: edge cells have no neighbours'],
      answer: 0,
      hint: 'Compare BC = 00 with BC = 10. How many bits differ?',
      why: '00 and 10 differ in one bit (B), so the end columns are neighbours, as if the map were rolled into a tube. The cell to its right (01) and the one below it (other row, same column) are neighbours too; diagonal cells never are.',
    },
    {
      type: 'choice',
      gen: (rng) => pick(rng, READ_CASES),
      text: 'Group the 1s on this map. What is the simplest expression for Y?',
      figure: { kind: 'scene', draw: (c, v) => kmapScene(v.ones, { solve: false }) },
      options: ['A′C′', 'A', 'AB + C', 'A′B′'],
      answer: (v) => ['A′C′', 'A', 'AB + C'].indexOf(v.e),
      hint: 'Look for the biggest groups first, and remember the end columns are neighbours.',
      why: (v) => v.why,
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, FILL_CASES),
      text: (v) => `Fill in the map for <b>Y = ${v.e}</b>, then press Check. This time the map won’t group the 1s for you.`,
      sim: mapSim({ solve: false }),
      goal: { check: (s, c, v) => onesOf(v.f).every((on, k) => on === s.ones[k]) },
      hint: (v) => v.hint,
      solution: (v) => [`${v.e} is 1 in the cells ABC = ${where(onesOf(v.f))}.`, 'Switch on exactly those cells.'],
    },
  ],
};

export default { id: 'logic-u2', title: 'Boolean algebra & K-maps', lessons: [booleanRules, simplifying, karnaugh] };
