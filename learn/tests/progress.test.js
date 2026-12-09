import { test } from 'node:test';
import assert from 'node:assert/strict';
import { XP, dayKey, dayDiff, createStore } from '../js/progress.js';

function memStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}
const d = (s) => { const [y, mo, day] = s.split('-').map(Number); return new Date(y, mo - 1, day, 12); };

test('XP constants match the spec', () => {
  assert.deepEqual(XP, { FIRST_TRY: 10, RETRY: 5, LESSON: 20, PRACTICE: 10 });
});

test('dayKey is local YYYY-MM-DD', () => {
  assert.equal(dayKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(dayKey(new Date(2026, 11, 9, 0, 1)), '2026-12-09');
});

test('dayDiff across DST change and month ends', () => {
  assert.equal(dayDiff('2026-03-07', '2026-03-09'), 2);
  assert.equal(dayDiff('2026-12-31', '2027-01-01'), 1);
  assert.equal(dayDiff('2026-12-09', '2026-12-09'), 0);
});

test('xp accumulates and persists', () => {
  const st = memStorage();
  const s1 = createStore({ storage: st, now: () => d('2026-12-09') });
  s1.addXp(10);
  s1.completeLesson('ca-u1-l1');
  const s2 = createStore({ storage: st, now: () => d('2026-12-09') });
  assert.equal(s2.view().xp, 30);
  assert.equal(s2.view().done['ca-u1-l1'], true);
});

test('streak: same day, next day, gap', () => {
  let today = d('2026-12-09');
  const s = createStore({ storage: memStorage(), now: () => today });
  assert.deepEqual(s.completeLesson('a'), { xp: 20, streak: 1, streakUp: true });
  assert.deepEqual(s.completePractice('u1'), { xp: 10, streak: 1, streakUp: false }); // same day
  today = d('2026-12-10');
  assert.deepEqual(s.completeLesson('b'), { xp: 20, streak: 2, streakUp: true });
  today = d('2026-12-12');
  assert.equal(s.view().streak, 0); // missed the 11th
  assert.deepEqual(s.completeLesson('c'), { xp: 20, streak: 1, streakUp: true });
});

test('clock moved backwards does not crash', () => {
  let today = d('2026-12-20');
  const s = createStore({ storage: memStorage(), now: () => today });
  s.completeLesson('a');
  today = d('2026-12-09');
  assert.equal(s.completeLesson('b').streak, 1);
});

test('corrupt JSON and throwing storage fall back to memory', () => {
  const bad = memStorage();
  bad.setItem('circuitpath.v1', '{oops');
  assert.equal(createStore({ storage: bad }).view().xp, 0);
  const weird = memStorage();
  weird.setItem('circuitpath.v1', '42');
  assert.equal(createStore({ storage: weird }).view().xp, 0);
  const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const s = createStore({ storage: throwing });
  s.addXp(5);
  assert.equal(s.view().xp, 5);
  const none = createStore({ storage: null });
  none.completeLesson('x');
  assert.equal(none.view().xp, 20);
});

test('view returns a copy of done', () => {
  const s = createStore({ storage: memStorage() });
  s.view().done.hack = true;
  assert.equal(s.view().done.hack, undefined);
});

test('reset', () => {
  const st = memStorage();
  const s = createStore({ storage: st });
  s.addXp(50);
  s.completeLesson('a');
  s.reset();
  assert.deepEqual(s.view(), { xp: 0, streak: 0, done: {}, lastSubject: null });
  assert.deepEqual(createStore({ storage: st }).view(), { xp: 0, streak: 0, done: {}, lastSubject: null });
});

test('old Circuit Analysis ids are migrated once and written back', () => {
  const st = memStorage();
  st.setItem('circuitpath.v1', JSON.stringify({ xp: 70, streak: 3, lastDay: '2026-12-09', done: { 'u1-l1': true, 'u1-l2': true } }));
  const s = createStore({ storage: st, now: () => d('2026-12-09') });
  const v = s.view();
  assert.deepEqual(v.done, { 'ca-u1-l1': true, 'ca-u1-l2': true });
  assert.equal(v.xp, 70);
  assert.equal(v.streak, 3);
  assert.equal(v.lastSubject, 'ca'); // Continue points into Circuit Analysis
  const raw = JSON.parse(st.getItem('circuitpath.v1'));
  assert.deepEqual(Object.keys(raw.done).sort(), ['ca-u1-l1', 'ca-u1-l2']); // old keys gone from storage
});

test('lastSubject is saved and cleared by reset', () => {
  const st = memStorage();
  const s = createStore({ storage: st });
  assert.equal(s.view().lastSubject, null);
  s.setLastSubject('py');
  assert.equal(createStore({ storage: st }).view().lastSubject, 'py');
  s.reset();
  assert.equal(s.view().lastSubject, null);
});

test('new-style ids are left alone and lastSubject is not invented', () => {
  const st = memStorage();
  st.setItem('circuitpath.v1', JSON.stringify({ xp: 20, streak: 1, lastDay: '2026-12-09', done: { 'py-u1-l1': true } }));
  const v = createStore({ storage: st }).view();
  assert.deepEqual(v.done, { 'py-u1-l1': true });
  assert.equal(v.lastSubject, null);
});
