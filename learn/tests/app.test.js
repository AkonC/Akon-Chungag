import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, routeHash } from '../js/routes.js';
import { nextLessonId, unitProgress, subjectProgress, continueTarget } from '../js/home.js';
import { upgradeId } from '../js/ids.js';

test('parseRoute uses plain #name routes', () => {
  assert.deepEqual(parseRoute(''), { name: 'home' });
  assert.deepEqual(parseRoute('#'), { name: 'home' });
  assert.deepEqual(parseRoute('#home'), { name: 'home' });
  assert.deepEqual(parseRoute('#lesson-u1-l2'), { name: 'lesson', id: 'ca-u1-l2' }); // old links upgraded
  assert.deepEqual(parseRoute('#practice-u1'), { name: 'practice', unitId: 'ca-u1' });
  assert.deepEqual(parseRoute('#bogus-x'), { name: 'home' });
  assert.deepEqual(parseRoute('#lesson-'), { name: 'home' });
  assert.deepEqual(parseRoute('#/lesson/u1-l2'), { name: 'home' });
});

test('routeHash builds the same hashes parseRoute reads', () => {
  assert.equal(routeHash({ name: 'lesson', id: 'u1-l2' }), '#lesson-u1-l2');
  assert.equal(routeHash({ name: 'practice', unitId: 'u1' }), '#practice-u1');
  assert.equal(routeHash({ name: 'home' }), '#home');
  for (const r of [{ name: 'lesson', id: 'ca-u3-l1' }, { name: 'practice', unitId: 'ca-u9' }, { name: 'home' }])
    assert.deepEqual(parseRoute(routeHash(r)), r);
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

test('upgradeId maps only the old Circuit Analysis ids', () => {
  assert.equal(upgradeId('u1'), 'ca-u1');
  assert.equal(upgradeId('u1-l3'), 'ca-u1-l3');
  assert.equal(upgradeId('u12-l10'), 'ca-u12-l10');
  for (const same of ['ca-u1-l1', 'py-u1', 'u1-x', 'lesson', '']) assert.equal(upgradeId(same), same);
});

test('subject routes', () => {
  assert.deepEqual(parseRoute('#subject-ca'), { name: 'subject', id: 'ca' });
  assert.deepEqual(parseRoute('#subject-'), { name: 'home' });
  assert.equal(routeHash({ name: 'subject', id: 'calc1' }), '#subject-calc1');
  assert.deepEqual(parseRoute('#lesson-ca-u1-l2'), { name: 'lesson', id: 'ca-u1-l2' });
  for (const r of [{ name: 'subject', id: 'py' }, { name: 'lesson', id: 'py-u1-l2' }, { name: 'practice', unitId: 'cpp-u1' }])
    assert.deepEqual(parseRoute(routeHash(r)), r);
});

const fake = [
  { id: 'aa', units: [{ id: 'aa-u1', lessons: [{ id: 'aa-u1-l1', title: 'One' }, { id: 'aa-u1-l2', title: 'Two' }] }, { id: 'aa-u2', lessons: [] }] },
  { id: 'bb', units: [{ id: 'bb-u1', lessons: [] }] },
];

test('subjectProgress counts every lesson in the subject', () => {
  assert.deepEqual(subjectProgress(fake[0], { 'aa-u1-l2': true }), { done: 1, total: 2 });
  assert.deepEqual(subjectProgress(fake[1], {}), { done: 0, total: 0 });
});

test('continueTarget picks the next lesson in the last subject played', () => {
  const v = (lastSubject, done = {}) => ({ lastSubject, done });
  assert.equal(continueTarget(fake, v('aa')).lesson.id, 'aa-u1-l1');
  assert.equal(continueTarget(fake, v('aa', { 'aa-u1-l1': true })).lesson.title, 'Two');
  assert.equal(continueTarget(fake, v('aa', { 'aa-u1-l1': true })).subject.id, 'aa');
  assert.equal(continueTarget(fake, v('aa', { 'aa-u1-l1': true, 'aa-u1-l2': true })), null); // finished
  assert.equal(continueTarget(fake, v('bb')), null); // no lessons yet
  assert.equal(continueTarget(fake, v('zz')), null); // unknown
  assert.equal(continueTarget(fake, v(null)), null); // nothing played
});
