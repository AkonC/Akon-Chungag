import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute } from '../js/app.js';
import { nextLessonId, unitProgress } from '../js/home.js';

test('parseRoute', () => {
  assert.deepEqual(parseRoute(''), { name: 'home' });
  assert.deepEqual(parseRoute('#/'), { name: 'home' });
  assert.deepEqual(parseRoute('#/lesson/u1-l2'), { name: 'lesson', id: 'u1-l2' });
  assert.deepEqual(parseRoute('#/practice/u1'), { name: 'practice', unitId: 'u1' });
  assert.deepEqual(parseRoute('#/bogus/x'), { name: 'home' });
  assert.deepEqual(parseRoute('#/lesson/'), { name: 'home' });
  assert.deepEqual(parseRoute('#/lesson/u1-l2/extra'), { name: 'home' });
});

test('nextLessonId and unitProgress', () => {
  const us = [{ id: 'u1', lessons: [{ id: 'a' }, { id: 'b' }] }, { id: 'u2', lessons: [{ id: 'c' }] }];
  assert.equal(nextLessonId(us, {}), 'a');
  assert.equal(nextLessonId(us, { a: true }), 'b');
  assert.equal(nextLessonId(us, { b: true }), 'a');
  assert.equal(nextLessonId(us, { a: true, b: true, c: true }), null);
  assert.deepEqual(unitProgress(us[0], { b: true }), { done: 1, total: 2 });
  assert.deepEqual(unitProgress({ id: 'u3', lessons: [] }, {}), { done: 0, total: 0 });
});
