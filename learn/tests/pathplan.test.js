import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMap, search, waves, MAP_A, MAP_C, doorMap, mudMap } from '../subjects/robo/unit5.js';

const near = (a, b) => Math.abs(a - b) < 1e-9;

test('BFS on map A: around the wall in 12 moves, and the wave reaches G at step 12', () => {
  const m = parseMap(MAP_A);
  assert.deepEqual(m.S, [0, 3]);
  assert.deepEqual(m.G, [8, 3]);
  const r = search(m);
  assert.equal(r.cost, 12);
  assert.equal(r.path.length, 13);
  assert.deepEqual(r.path[0], m.S);
  assert.deepEqual(r.path.at(-1), m.G);
  assert.equal(waves(m).get('8,3'), 12);
  assert.equal(waves(m).get('0,3'), 0);
});

test('the door: in line with S and G gives the 8-move straight path, at the top 14', () => {
  assert.equal(search(parseMap(doorMap(3))).cost, 8);
  assert.equal(search(parseMap(doorMap(6))).cost, 14);
  assert.equal(search(parseMap(doorMap(0))).cost, 14);
});

test('mud: at cost 2 the robot still crosses (11), at 3 it goes around (6√2 + 3)', () => {
  const m = parseMap(mudMap(2));
  const crossed = (r) => r.path.filter(([x, y]) => m.at(x, y) === '~').length;
  const two = search(m, { diag: true, mud: 2 });
  assert.ok(near(two.cost, 11));
  assert.equal(crossed(two), 2);
  const three = search(m, { diag: true, mud: 3 });
  assert.ok(near(three.cost, 6 * Math.SQRT2 + 3));
  assert.equal(crossed(three), 0);
});

test('the cheapest mud that sends the robot around: 4, 3, 2 for bands 1, 2, 3 wide', () => {
  for (const [w, at] of [[1, 4], [2, 3], [3, 2]]) {
    const m = parseMap(mudMap(w));
    const around = (mud) => !search(m, { diag: true, mud }).path.some(([x, y]) => m.at(x, y) === '~');
    assert.equal(around(at - 1), false, `width ${w}, mud ${at - 1}`);
    assert.equal(around(at), true, `width ${w}, mud ${at}`);
  }
});

test('A* sweep on map C: ties go to the cell added first, so the counts are fixed', () => {
  const m = parseMap(MAP_C);
  const runs = [0, 0.5, 1, 1.5, 2, 2.5, 3].map((eta) => search(m, { eta }));
  assert.deepEqual(runs.map((r) => r.expanded), [62, 56, 33, 24, 24, 22, 22]);
  assert.deepEqual(runs.map((r) => r.cost), [13, 13, 13, 13, 13, 15, 15]);
});

test('a diagonal move never cuts the corner of a wall', () => {
  const m = parseMap(['S#', '.G']);
  const r = search(m, { diag: true });
  assert.equal(r.cost, 2, 'S → down → right, not the diagonal past the wall');
});

test('a goal walled off is unreachable: null', () => {
  assert.equal(search(parseMap(['S#G'])), null);
  assert.equal(waves(parseMap(['S#G'])).has('2,0'), false);
});
