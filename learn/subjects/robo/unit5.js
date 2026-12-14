// Robotics, Unit 5: path planning on a grid. Breadth-first search as a wave of move counts,
// Dijkstra's algorithm when moves cost different amounts (diagonals, mud), and A* with a
// heuristic that steers the search toward the goal.
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// The textbook this unit is checked against (cited, never copied). Lesson text is our own wording.
const BOOK = 'Lynch & Park, Modern Robotics (Cambridge University Press, 2017)';
const URL = 'https://hades.mech.northwestern.edu/images/2/25/MR-v2.pdf';

const NB = ' '; // a no-break space, so "√2" and its number never part at phone width
const R2 = Math.SQRT2;
const near = (a, b) => Math.abs(a - b) < 1e-9;

// ---- The grid and the search ----
// A map is a list of rows, the top row first: '.' free, '#' wall, '~' mud, 'S' start, 'G' goal.
// Cell (x, y) counts x from the left and y from the bottom, like a graph.
export function parseMap(rows) {
  const H = rows.length, W = rows[0].length;
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '#' : rows[H - 1 - y][x]);
  let S = null, G = null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (at(x, y) === 'S') S = [x, y];
    if (at(x, y) === 'G') G = [x, y];
  }
  return { rows, W, H, at, S, G };
}

const key = (x, y) => `${x},${y}`;
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

// Our model: a move costs its length (1 straight, √2 diagonal, Modern Robotics §10.4) times
// the cost of the cell it enters (mud costs `mud`, every other free cell 1). A diagonal move
// may not cut the corner of a wall.
function neighbours(m, [x, y], diag, mud) {
  const out = [];
  for (const [dx, dy] of diag ? [...STRAIGHT, ...DIAGONAL] : STRAIGHT) {
    const nx = x + dx, ny = y + dy, cell = m.at(nx, ny);
    if (cell === '#') continue;
    if (dx && dy && (m.at(x + dx, y) === '#' || m.at(x, y + dy) === '#')) continue;
    out.push([[nx, ny], (dx && dy ? R2 : 1) * (cell === '~' ? mud : 1)]);
  }
  return out;
}

// The heuristic: Manhattan distance for 4-connected moves, and for 8-connected moves the
// cost of the best obstacle-free path (√2 per diagonal step, 1 per straight one).
function costToGo([x, y], [gx, gy], diag) {
  const dx = Math.abs(x - gx), dy = Math.abs(y - gy);
  return diag ? R2 * Math.min(dx, dy) + Math.abs(dx - dy) : dx + dy;
}

// A* search (Modern Robotics §10.2.4.1) with the estimate past_cost + η·heuristic. η = 0 is
// Dijkstra's algorithm, η = 1 plain A*, η > 1 the "suboptimal A*" of §10.2.4.2. Of two open
// cells with the same estimate, the one added to OPEN first is explored first, so the counts
// the lessons quote never change. Returns null when the goal can't be reached.
export function search(m, { diag = false, mud = 1, eta = 0, start = m.S, goal = m.G } = {}) {
  const past = new Map([[key(...start), 0]]), parent = new Map(), added = new Map([[key(...start), 0]]);
  const closed = new Set(), order = [];
  let open = [start], seq = 1;
  const est = (p) => past.get(key(...p)) + eta * costToGo(p, goal, diag);
  while (open.length) {
    let best = 0;
    for (let i = 1; i < open.length; i++) {
      const a = est(open[i]), b = est(open[best]);
      if (a < b - 1e-9 || (near(a, b) && added.get(key(...open[i])) < added.get(key(...open[best])))) best = i;
    }
    const cur = open[best];
    open = open.filter((_, i) => i !== best);
    const ck = key(...cur);
    closed.add(ck);
    order.push(cur);
    if (cur[0] === goal[0] && cur[1] === goal[1]) {
      const path = [cur];
      for (let k = ck; parent.has(k);) { const p = parent.get(k); path.unshift(p); k = key(...p); }
      return { cost: past.get(ck), path, expanded: order.length, order };
    }
    for (const [nb, step] of neighbours(m, cur, diag, mud)) {
      const nk = key(...nb);
      if (closed.has(nk)) continue;
      const tentative = past.get(ck) + step;
      if (!past.has(nk) || tentative < past.get(nk) - 1e-12) {
        past.set(nk, tentative);
        parent.set(nk, cur);
        if (!added.has(nk)) { open.push(nb); added.set(nk, seq++); } // a cell already added is still open: closed ones were skipped
      }
    }
  }
  return null;
}

// Breadth-first wave: each reachable cell's number of 4-connected moves from S.
export function waves(m) {
  const d = new Map([[key(...m.S), 0]]);
  for (let queue = [m.S]; queue.length;) {
    const cur = queue.shift();
    for (const [nb] of neighbours(m, cur, false, 1)) {
      if (!d.has(key(...nb))) { d.set(key(...nb), d.get(key(...cur)) + 1); queue.push(nb); }
    }
  }
  return d;
}

// ---- The maps (10 × 7 cells) ----
export const MAP_A = [
  '..........',
  '....#.....',
  '....#.....',
  'S...#...G.',
  '....#.....',
  '..........',
  '..........',
];
// A wall right across x = 4 with a one-cell door at height y.
export const doorMap = (door) => MAP_A.map((row, i) => {
  const r = [...row];
  r[4] = 6 - i === door ? '.' : '#';
  return r.join('');
});
// A band of mud `w` cells wide (from x = 4) and 5 cells tall, between S and G.
export const mudMap = (w) => Array.from({ length: 7 }, (_, i) => {
  const r = [...'..........'];
  if (i >= 1 && i <= 5) for (let x = 4; x < 4 + w; x++) r[x] = '~';
  if (i === 3) { r[0] = 'S'; r[9] = 'G'; }
  return r.join('');
});
// The wall of map A with a lip that hides the gap above it from a robot heading straight for G.
export const MAP_C = [
  '..........',
  '..........',
  '.####.....',
  'S...#....G',
  '....#.....',
  '....#.....',
  '..........',
];

const memo = (fn) => { const seen = new Map(); return (k) => { if (!seen.has(k)) seen.set(k, fn(k)); return seen.get(k); }; };
const mapOf = memo((rows) => parseMap(rows.split('|')));
const parsed = (rows) => mapOf(rows.join('|'));

// ---- Drawing a grid ----
function gridScene(m, { reached = [], front = [], path = null, mark = null, mudTone = 'amber' } = {}) {
  const shapes = [];
  const cell = ([x, y], tone) => ({ type: 'rect', from: [x - 0.5, y - 0.5], to: [x + 0.5, y + 0.5], tone });
  for (const p of reached) shapes.push(cell(p, 'accent'));
  for (const p of front) shapes.push(cell(p, 'amber'));
  for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
    const c = m.at(x, y);
    if (c === '#') shapes.push(cell([x, y], 'ink'), cell([x, y], 'ink'));
    if (c === '~') shapes.push(cell([x, y], mudTone));
  }
  for (let x = 0; x <= m.W; x++) shapes.push({ type: 'line', from: [x - 0.5, -0.5], to: [x - 0.5, m.H - 0.5], tone: 'muted', width: 0.6 });
  for (let y = 0; y <= m.H; y++) shapes.push({ type: 'line', from: [-0.5, y - 0.5], to: [m.W - 0.5, y - 0.5], tone: 'muted', width: 0.6 });
  if (path) shapes.push({ type: 'polyline', points: path, tone: 'right', width: 3.5 });
  if (mark) shapes.push({ type: 'circle', at: mark, r: 7, tone: 'wrong', hollow: true });
  shapes.push(
    { type: 'text', at: m.S, text: 'S', anchor: 'middle', dy: 5 },
    { type: 'text', at: m.G, text: 'G', anchor: 'middle', dy: 5 },
  );
  return { x: [-0.5, m.W - 0.5], y: [-0.5, m.H - 0.5], aspect: m.W / m.H, axes: null, shapes };
}

// ---- Lesson 1: grids and breadth-first search ----
const A = parsed(MAP_A);
const WAVE_A = waves(A);
const cellsAt = (d, test) => [...d.entries()].filter(([, n]) => test(n)).map(([k]) => k.split(',').map(Number));

function waveState(c) {
  const g = WAVE_A.get(key(...A.G));
  return {
    reached: cellsAt(WAVE_A, (n) => n < c.k), front: cellsAt(WAVE_A, (n) => n === c.k),
    count: cellsAt(WAVE_A, (n) => n <= c.k).length, hit: g <= c.k,
  };
}
const PATH_A = search(A).path;

const waveSim = {
  kind: 'scene',
  controls: [{ id: 'k', label: 'wave step', min: 0, max: 16, step: 1, value: 0 }],
  compute: (c) => waveState(c),
  draw: (c, v, s) => gridScene(A, {
    reached: s.reached, front: s.front, path: s.hit ? PATH_A : null,
    mark: v && v.x !== undefined ? [v.x, v.y] : null,
  }),
  readouts: [{ label: 'cells reached', get: (s) => s.count }],
};

const doorRun = memo((door) => search(parsed(doorMap(door))));
const doorSim = {
  kind: 'scene',
  controls: [{ id: 'door', label: 'door height y', min: 0, max: 6, step: 1, value: 6 }],
  compute: (c) => doorRun(c.door),
  draw: (c, v, s) => gridScene(parsed(doorMap(c.door)), { path: s.path }),
  readouts: [{ label: 'shortest path', unit: 'moves', get: (s) => s.cost }],
};

const OPEN_MOVES = [[[1, 1], [7, 4]], [[0, 6], [5, 2]], [[2, 0], [9, 6]], [[3, 5], [8, 1]], [[9, 0], [1, 3]]].map(([a, b]) => ({ a, b }));
const GRID_SIZES = [20, 50, 64].flatMap((k) => [2, 3].map((n) => ({ k, n })));
const WAVE_CELLS = [[6, 0], [6, 6], [9, 5], [5, 2], [2, 6]].map(([x, y]) => ({ x, y, d: WAVE_A.get(key(x, y)) }));
const pt = ([x, y]) => `(${x}, ${y})`;

const bfsLesson = {
  id: 'robo-u5-l1',
  title: 'Grids & breadth-first search',
  sources: [
    { title: BOOK, where: '§10.4 Grid Methods (kⁿ grid points, 4- and 8-connected neighbours, resolution-complete)', url: URL },
    { title: BOOK, where: '§10.2.4.2 Other Search Methods (breadth-first search: the first solution found is a minimum-cost path)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `To plan a route, a robot first needs a map it can search. The simplest is a <b>grid</b>: split the floor into square cells and mark each one free or blocked by an obstacle. Each free cell's <b>neighbours</b> are the cells the robot may step to next. With <b>4-connected</b> moves those are north, south, east and west; with <b>8-connected</b> moves the four diagonals count too. Planning is now a search through cells for a chain of moves from the start S to the goal G.`,
    },
    {
      type: 'sim',
      text: `Breadth-first search spreads out from S like a wave. Step 0 is S itself; step 1 reaches every free neighbour of S; step 2 every new neighbour of those, and so on. The amber cells are this step's wave front and the blue ones were reached earlier. Walls stop the wave. Step the wave on until it <b>first reaches G</b>.`,
      sim: waveSim,
      goal: { check: (s) => s.hit, done: 'The wave first touched G at step 12, so no route is shorter than 12 moves. That is 4 more than the 8 a straight line would take, because the robot has to go round the wall. The green line traces one 12-move route back.' },
    },
    {
      type: 'explain',
      text: `Each wave reaches only cells one move further than the last, so cells are reached in order of how many moves they take. When every move costs the same, the first time the search reaches G is along a path with the fewest moves. Nothing found later can be shorter. This is <b>breadth-first search</b> (BFS). A grid search is also <b>resolution-complete</b>: if a free path exists at the grid's cell size, it finds one.`,
    },
    {
      type: 'sim',
      text: `Now the wall runs right across the room with a one-cell door in it. The robot still moves only north, south, east and west. Move the door to give the <b>shortest possible path</b> from S to G.`,
      sim: doorSim,
      goal: { check: (s) => s.cost === 8, done: 'With the door at y = 3, in line with S and G, the robot walks straight through: 8 moves, the same as with no wall at all. Every other door height adds the climb to the door and back.' },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, OPEN_MOVES),
      text: (v) => `On a 4-connected grid with no obstacles, how many moves does the shortest path from ${pt(v.a)} to ${pt(v.b)} take?`,
      answer: (v) => Math.abs(v.a[0] - v.b[0]) + Math.abs(v.a[1] - v.b[1]),
      unit: 'moves',
      hint: 'Each move changes x or y by one. Count the x steps and the y steps you need.',
      solution: (v) => [`|${v.b[0]} − ${v.a[0]}| + |${v.b[1]} − ${v.a[1]}| = ${Math.abs(v.a[0] - v.b[0])} + ${Math.abs(v.a[1] - v.b[1])} = <b>${Math.abs(v.a[0] - v.b[0]) + Math.abs(v.a[1] - v.b[1])} moves</b>`, 'This "city block" count is called the Manhattan distance.'],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, GRID_SIZES),
      text: (v) => `A planner splits each joint's range of an arm into ${v.k} cells, and the arm has ${v.n} joints. How many grid points does it have to search?`,
      answer: (v) => v.k ** v.n,
      unit: 'points',
      hint: 'Every joint can be in any of k cells, whatever the other joints are doing.',
      solution: (v) => [`k<sup>n</sup> = ${v.k}<sup>${v.n}</sup> = <b>${num(v.k ** v.n)}</b>`, 'The count grows exponentially with the number of joints, which is why grids suit only robots with few of them.'],
    },
    {
      type: 'choice',
      text: 'Why is the first path breadth-first search finds to G a shortest one?',
      options: [
        'It reaches cells in order of move count, so a shorter path would have reached G on an earlier wave',
        'It tries every possible path and keeps the best',
        'It always heads straight for the goal',
        'It is not: BFS only finds some path',
      ],
      answer: 0,
      hint: 'In what order does the wave reach cells?',
      why: 'All cells 1 move away are reached before any 2 moves away, and so on. If G could be reached in fewer moves, the wave would have reached it on that earlier step.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, WAVE_CELLS),
      text: (v) => `On the same map, step the wave to the step at which it <b>first reaches cell ${pt([v.x, v.y])}</b> (the red ring), then press Check.`,
      sim: waveSim,
      goal: { check: (s, c, v) => c.k === v.d },
      hint: 'Stop at the step where the ring turns amber: that is the wave front reaching it.',
      solution: (v) => [`The shortest route from S (0, 3) to ${pt([v.x, v.y])} takes ${v.d} moves${v.x > 4 ? ', round the end of the wall' : ''}.`, `So the wave first reaches it at step <b>${v.d}</b>.`],
    },
  ],
};

// ---- Lesson 2: costs and Dijkstra ----
const mudRun = memo((k) => { const [w, mud] = k.split(',').map(Number); const m = parsed(mudMap(w)); const r = search(m, { diag: true, mud }); return { ...r, crossed: r.path.filter(([x, y]) => m.at(x, y) === '~').length }; });
const aroundAt = memo((w) => { for (let mud = 1; mud <= 9; mud++) if (mudRun(`${w},${mud}`).crossed === 0) return mud; return NaN; });
const widthOf = (v) => (v && v.w) || 2;

const mudSim = {
  kind: 'scene',
  controls: [{ id: 'mud', label: 'mud cost', min: 1, max: 9, step: 1, value: 1 }],
  compute: (c, v) => mudRun(`${widthOf(v)},${c.mud}`),
  draw: (c, v, s) => gridScene(parsed(mudMap(widthOf(v))), { path: s.path }),
  readouts: [
    { label: 'path cost', get: (s) => s.cost },
    { label: 'mud cells crossed', get: (s) => s.crossed },
  ],
};

const OCTILE = [[3, 5], [6, 2], [4, 4], [7, 3], [2, 6]].map(([a, b]) => ({ a, b }));
const MUD_PATHS = [[6, 2, 4], [5, 3, 3], [8, 1, 6], [4, 4, 2], [7, 2, 5]].map(([s, n, m]) => ({ s, n, m }));
const BANDS = [1, 2, 3].map((w) => ({ w }));

const dijkstraLesson = {
  id: 'robo-u5-l2',
  title: 'Costs & Dijkstra',
  sources: [
    { title: BOOK, where: '§10.2.4.2 Other Search Methods (Dijkstra\'s algorithm: explore from the open node with the least past cost)', url: URL },
    { title: BOOK, where: '§10.4 Grid Methods (8-connected grids: a diagonal neighbour costs √2)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `Counting moves isn't enough once moves cost different amounts. On an 8-connected grid a diagonal step covers √2${NB}≈${NB}1.41 cells, so it should cost √2, not 1. Some cells are slow going, like mud, sand or a ramp. Our model: a move costs its length (1 or √2) times the cost of the cell it enters. <b>Dijkstra's algorithm</b> keeps the cheapest cost found so far to each cell (its <b>past cost</b>). It always explores next from the open cell with the <b>least past cost</b>, so cells are settled in order of cost, not move count.`,
    },
    {
      type: 'sim',
      text: `The amber band is mud, and the robot may move diagonally. At mud cost 1 the mud is like any other cell. Raise the mud cost and watch the cheapest path. Find the <b>cheapest mud cost that sends the robot around</b> the band instead of through it.`,
      sim: mudSim,
      goal: { check: (s, c) => s.crossed === 0 && c.mud === aroundAt(2), done: `At mud cost 2 crossing still wins: 7 plain moves + 2 mud cells × 2 = 11. Going round costs 6 diagonals and 3 straight moves, 6√2 + 3 ≈ 11.49. At mud cost 3 crossing costs 13, so the detour is cheaper.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, OCTILE),
      text: (v) => `On an empty 8-connected grid, what is the cost of the cheapest path from (0, 0) to (${v.a}, ${v.b})? (Straight moves cost 1, diagonals √2.)`,
      answer: (v) => R2 * Math.min(v.a, v.b) + Math.abs(v.a - v.b),
      hint: 'Use diagonals while both x and y still need to change, then go straight.',
      solution: (v) => [`${Math.min(v.a, v.b)} diagonals and ${Math.abs(v.a - v.b)} straight moves`, `${Math.min(v.a, v.b)}·√2 + ${Math.abs(v.a - v.b)} = <b>${num(R2 * Math.min(v.a, v.b) + Math.abs(v.a - v.b))}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, MUD_PATHS),
      text: (v) => `A path makes ${v.s + v.n} straight moves: ${v.s} into plain cells and ${v.n} into mud cells that cost ${v.m}. What does the path cost?`,
      answer: (v) => v.s + v.n * v.m,
      hint: 'A straight move costs 1 times the cost of the cell it enters.',
      solution: (v) => [`${v.s} × 1 + ${v.n} × ${v.m} = <b>${v.s + v.n * v.m}</b>`],
    },
    {
      type: 'choice',
      text: 'With mud cost 9, what would plain breadth-first search (counting moves only) do on the band map?',
      options: [
        'Go straight through the mud, since that has the fewest moves',
        'Go around, the same as Dijkstra',
        'Fail to find any path',
        'Avoid every cell next to the mud',
      ],
      answer: 0,
      hint: 'What does BFS treat as the cost of a move?',
      why: 'BFS counts moves and treats every move as costing the same, so it takes the 9-move straight line through the mud. Dijkstra weighs each move by its cost and goes around. When all moves cost the same, the two agree.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, BANDS),
      text: (v) => `This band of mud is ${v.w} cell${v.w > 1 ? 's' : ''} wide. Find the <b>cheapest mud cost that sends the robot around it</b>, then press Check.`,
      sim: mudSim,
      goal: { check: (s, c, v) => s.crossed === 0 && c.mud === aroundAt(v.w) },
      hint: 'Going round always costs 6√2 + 3 ≈ 11.49. Crossing costs 9 − w plain moves plus w mud cells.',
      solution: (v) => [`Crossing costs (9 − ${v.w}) + ${v.w}·m = ${9 - v.w} + ${v.w}m, against 11.49 to go round.`, `That first passes 11.49 at m = <b>${aroundAt(v.w)}</b>.`],
    },
  ],
};

// ---- Lesson 3: A* and a heuristic ----
const C = parsed(MAP_C);
const astarRun = memo((eta) => search(C, { eta }));
const BEST_C = astarRun(0).cost;
const ETAS = [0, 0.5, 1, 1.5, 2, 2.5, 3];
const ETA_MAX = Math.max(...ETAS.filter((e) => astarRun(e).cost === BEST_C));

const astarSim = {
  kind: 'scene',
  controls: [{ id: 'eta', label: 'heuristic weight η', min: 0, max: 3, step: 0.5, value: 0 }],
  compute: (c) => astarRun(c.eta),
  draw: (c, v, s) => gridScene(C, { reached: s.order, path: s.path }),
  readouts: [
    { label: 'cells explored', get: (s) => s.expanded },
    { label: 'path', unit: 'moves', get: (s) => s.cost },
  ],
};

const H_CELLS = [[2, 6], [5, 0], [7, 5], [1, 1], [6, 2]].map(([x, y]) => ({ x, y }));
const EST = [[2, 5, 4], [6, 1, 9], [3, 6, 6], [8, 4, 11], [5, 5, 10]].map(([x, y, g]) => ({ x, y, g }));
const CAPS = [60, 40, 30].map((cap) => ({ cap }));
const manhattan = (v) => Math.abs(v.x - 9) + Math.abs(v.y - 3);

const astarLesson = {
  id: 'robo-u5-l3',
  title: 'A* & a heuristic',
  sources: [
    { title: BOOK, where: '§10.2.4.1 A* Search (est_total_cost = past_cost + an optimistic heuristic_cost_to_go; a minimum-cost path)', url: URL },
    { title: BOOK, where: '§10.2.4.2 Other Search Methods (Dijkstra as a zero heuristic; suboptimal A* with the heuristic inflated by η > 1)', url: URL },
    { title: BOOK, where: '§10.4 Grid Methods (the Manhattan distance for axis-aligned moves)', url: URL },
  ],
  steps: [
    {
      type: 'explain',
      text: `Dijkstra's algorithm spreads out evenly in every direction, even away from the goal. <b>A*</b> (say "A star") ranks each open cell by an estimate of the whole trip through it: <b>est = past cost + heuristic</b>. The heuristic is a quick guess of the cost still to go. For 4-connected moves a good guess is the Manhattan distance to G, which ignores the walls. If the guess never overestimates (it is <b>optimistic</b>), A* still returns a minimum-cost path. Setting the heuristic to 0 gives back Dijkstra's algorithm.`,
    },
    {
      type: 'sim',
      text: `The search ranks cells by past cost + η × Manhattan distance. η${NB}=${NB}0 is Dijkstra, η${NB}=${NB}1 is A*, and a larger η trusts the guess more. Blue cells are the ones it explored. The best path is 13 moves, up over the lip. Find the <b>largest η that still finds the 13-move path</b>.`,
      sim: astarSim,
      goal: { check: (s, c) => c.eta === ETA_MAX, done: `Dijkstra explored 62 cells and A* only 33, for the same 13 moves. Up to η = 2 the path is still the best one. At 2.5 the search dives under the wall and settles for 15 moves after exploring fewer cells.` },
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, H_CELLS),
      text: (v) => `G is at (9, 3), and the robot moves north, south, east or west. What is the Manhattan heuristic for the cell (${v.x}, ${v.y})?`,
      answer: (v) => manhattan(v),
      hint: 'Ignore the walls: add the x distance and the y distance to G.',
      solution: (v) => [`|9 − ${v.x}| + |3 − ${v.y}| = <b>${manhattan(v)}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => pick(rng, EST),
      text: (v) => `A* reached the cell (${v.x}, ${v.y}) with a past cost of ${v.g}. With the Manhattan heuristic to G at (9, 3), what is its estimated total cost?`,
      answer: (v) => v.g + manhattan(v),
      hint: 'Estimated total = past cost + heuristic.',
      solution: (v) => [`h = |9 − ${v.x}| + |3 − ${v.y}| = ${manhattan(v)}`, `est = ${v.g} + ${manhattan(v)} = <b>${v.g + manhattan(v)}</b>`],
    },
    {
      type: 'explain',
      text: `Inflating the heuristic by a factor η > 1 biases the search toward cells near the goal over cells with a low past cost. It usually finds a path faster, but the guarantee is gone: the path may not be the cheapest. One way to use this is to start with a big η for a quick first answer, then rerun with smaller η until there is time to run with η = 1.`,
    },
    {
      type: 'choice',
      text: 'Why must an A* heuristic never overestimate the cost still to go?',
      options: [
        'An overestimate can make the best route look worse than it is, so A* may settle for a longer path',
        'An overestimate makes A* explore every cell',
        'An overestimate makes the search fail to find any path',
        'It doesn\'t matter: any heuristic gives the best path',
      ],
      answer: 0,
      hint: 'Think about the η = 2.5 run on the lip map.',
      why: 'A* stops when G has the lowest estimate of all open cells. With an optimistic guess no unexplored route can beat it. If the guess is too high, a cell on the best route can sit unexplored while a worse route reaches G first.',
    },
    {
      type: 'sim-task',
      gen: (rng) => pick(rng, CAPS),
      text: (v) => `Find a heuristic weight that still finds the best (13-move) path <b>while exploring at most ${v.cap} cells</b>, then press Check.`,
      sim: astarSim,
      goal: { check: (s, c, v) => s.cost === BEST_C && s.expanded <= v.cap },
      hint: 'Raising η explores fewer cells, until it starts to lose the best path.',
      solution: (v) => {
        const ok = ETAS.filter((e) => astarRun(e).cost === BEST_C && astarRun(e).expanded <= v.cap);
        return [`Cells explored with the 13-move path: ${ETAS.filter((e) => astarRun(e).cost === BEST_C).map((e) => `η = ${num(e)}: ${astarRun(e).expanded}`).join(', ')}.`, `So η = <b>${ok.map((e) => num(e)).join(' or ')}</b> works.`];
      },
    },
  ],
};

export default {
  id: 'robo-u5',
  title: 'Path planning',
  lessons: [bfsLesson, dijkstraLesson, astarLesson],
};
