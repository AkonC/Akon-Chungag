import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, buildPractice, isGraded, resolve } from '../js/lesson-run.js';
import { makeRng } from '../js/random.js';
import { Complex } from '../js/complex.js';

const numStep = {
  type: 'numeric', gen: () => ({ V: 10, R: 5000 }), text: (v) => `I for ${v.V} V`,
  answer: (v) => v.V / v.R, unit: 'A', hint: 'I = V/R', solution: (v) => ['I = V/R', `= ${v.V / v.R}`],
};
const choiceStep = { type: 'choice', text: 'Q', options: ['a', 'b'], answer: 1, why: 'because', hint: 'h' };
const explainStep = { type: 'explain', text: 'hi' };
const goalStep = {
  type: 'sim', text: 's', sim: { layout: {}, build: () => ({ elements: [] }) },
  goal: { check: (state, ctrl) => ctrl.R === 5 },
};
const taskStep = {
  type: 'sim-task', text: 't', sim: { layout: {}, build: () => ({ elements: [] }) },
  goal: { check: (state, ctrl) => state === 'solved' && ctrl.V === 4 }, hint: 'h', solution: ['V = IR = 4 V'],
};

test('resolve and isGraded', () => {
  assert.equal(resolve(5, {}), 5);
  assert.equal(resolve((v) => v.x * 2, { x: 3 }), 6);
  assert.deepEqual([explainStep, goalStep, choiceStep, numStep, taskStep].map(isGraded), [false, false, true, true, true]);
});

test('current() exposes the step with vals computed once', () => {
  let calls = 0;
  const step = { ...numStep, gen: () => { calls++; return { V: 10, R: 5000 }; } };
  const run = createRun([step], { rng: makeRng(1) });
  run.current(); run.current();
  assert.equal(calls, 1);
  assert.deepEqual(run.current().vals, { V: 10, R: 5000 });
  assert.equal(run.current().graded, true);
  assert.equal(run.current().state, 'open');
  assert.equal(run.index, 0);
  assert.equal(run.total, 1);
});

test('first-try correct gives 10 XP once (double tap safe)', () => {
  const run = createRun([numStep], { rng: makeRng(1) });
  assert.equal(run.submit('2m').xp, 10);
  assert.deepEqual(run.submit('2m'), { status: 'correct', xp: 0 });
  assert.equal(run.current().state, 'correct');
  assert.equal(run.summary().xp, 10);
});

test('wrong then right gives 5 XP and a solution', () => {
  const run = createRun([numStep], { rng: makeRng(1) });
  const w = run.submit('3m');
  assert.equal(w.status, 'wrong');
  assert.equal(w.xp, 0);
  assert.deepEqual(w.solution, ['I = V/R', '= 0.002']);
  assert.equal(w.correctAnswer, '2.00 mA');
  assert.equal(run.current().state, 'wrong');
  assert.equal(run.canAdvance(), true);
  assert.equal(run.submit('2m').xp, 5);
  assert.deepEqual(run.summary(), { xp: 5, graded: 1, firstTry: 0, accuracy: 0 });
});

test('unparseable is not an attempt', () => {
  const run = createRun([numStep], { rng: makeRng(1) });
  assert.equal(run.submit('0,002').status, 'unparseable');
  assert.equal(run.submit('').status, 'unparseable');
  assert.equal(run.canAdvance(), false);
  assert.equal(run.current().state, 'open');
  assert.equal(run.submit('2m').xp, 10);
});

test('complex numeric answers', () => {
  const step = { ...numStep, answer: () => Complex.fromPolar(5, 30), unit: 'V' };
  const run = createRun([step], { rng: makeRng(1) });
  const w = run.submit('5∠40');
  assert.equal(w.status, 'wrong');
  assert.equal(w.correctAnswer, '5.00 V∠30.0°');
  assert.equal(run.submit('4.33+2.5j').status, 'correct');
});

test('a complex answer at a negative angle is shown with a minus sign and accepted back', () => {
  const step = { ...numStep, answer: () => Complex.fromPolar(9.43, -28), unit: 'V' };
  const run = createRun([step], { rng: makeRng(1) });
  const w = run.submit('1∠0');
  assert.equal(w.correctAnswer, '9.43 V∠−28.0°');
  assert.equal(run.submit(w.correctAnswer).status, 'correct');
});

test('choice grading and why', () => {
  const run = createRun([choiceStep], { rng: makeRng(1) });
  const w = run.submit(0);
  assert.equal(w.status, 'wrong');
  assert.equal(w.why, 'because');
  assert.equal(w.correctAnswer, 'b');
  const c = run.submit(1);
  assert.equal(c.status, 'correct');
  assert.equal(c.why, 'because');
});

test('sim-task graded by its goal', () => {
  const run = createRun([taskStep], { rng: makeRng(1) });
  const w = run.submit({ state: 'solved', ctrl: { V: 3 } });
  assert.equal(w.status, 'wrong');
  assert.deepEqual(w.solution, ['V = IR = 4 V']);
  assert.equal(run.submit({ state: 'solved', ctrl: { V: 4 } }).xp, 5);
});

test('explain advances freely; goal gates sim', () => {
  const run = createRun([explainStep, goalStep], { rng: makeRng(1) });
  assert.equal(run.canAdvance(), true);
  assert.equal(run.next(), true);
  assert.equal(run.index, 1);
  assert.equal(run.canAdvance(), false);
  assert.equal(run.goalMet(null, { R: 4 }), false);
  assert.equal(run.canAdvance(), false);
  assert.equal(run.goalMet(null, { R: 5 }), true);
  assert.equal(run.canAdvance(), true);
  run.goalMet(null, { R: 4 }); // moving away again does not re-lock
  assert.equal(run.canAdvance(), true);
  assert.equal(run.next(), false);
});

test('cannot advance past an unanswered graded step', () => {
  const run = createRun([choiceStep, explainStep], { rng: makeRng(1) });
  assert.equal(run.canAdvance(), false);
  run.next(); // ignored: the choice hasn't been answered
  assert.equal(run.index, 0);
});

test('summary accuracy with no graded steps is 1', () => {
  const run = createRun([explainStep], { rng: makeRng(1) });
  assert.deepEqual(run.summary(), { xp: 0, graded: 0, firstTry: 0, accuracy: 1 });
});

test('buildPractice picks only graded steps, at most n', () => {
  const unit = { id: 'u', title: 'U', lessons: [{ id: 'l', title: 'L',
    steps: [explainStep, numStep, choiceStep, goalStep, taskStep, choiceStep] }] };
  const p = buildPractice(unit, makeRng(2), 3);
  assert.equal(p.length, 3);
  assert.ok(p.every(isGraded));
  assert.equal(buildPractice(unit, makeRng(2), 99).length, 4);
});

test('a numeric step in metres reads "5 m" as 5 metres and shows its answer without a prefix', () => {
  const step = { type: 'numeric', text: 'How far?', answer: 5, unit: 'm', hint: 'h' };
  const run = createRun([step], { rng: makeRng(1) });
  const w = run.submit('4 m');
  assert.equal(w.status, 'wrong');
  assert.equal(w.correctAnswer, '5 m');
  assert.equal(run.submit('5 m').status, 'correct');
});

const textStep = { type: 'text', text: 'Fill in', accept: ['<<', 'operator<<'], hint: 'h', caseSensitive: true };

test('a text step: right, wrong (with the answer shown as text), and empty', () => {
  assert.equal(isGraded(textStep), true);
  let run = createRun([textStep], { rng: makeRng(1) });
  assert.equal(run.submit('   ').status, 'unparseable');
  const wrong = run.submit('>>');
  assert.equal(wrong.status, 'wrong');
  assert.equal(wrong.correctAnswer, '&lt;&lt;');
  assert.equal(run.submit(' << ').status, 'correct');
  run = createRun([textStep], { rng: makeRng(1) });
  assert.deepEqual(run.submit('<<'), { status: 'correct', xp: 10 });
});

const codeStep = {
  type: 'code', text: 'Print 7 then 5', starter: 'print()', expect: '7 5', solution: 'x = 7\ny = 5\nprint(x, y)', hint: 'h',
  fallback: { type: 'choice', text: 'What does it print?', options: ['7 5', '5 7'], answer: 0, why: 'w', hint: 'h' },
};

test('a code step is graded on what the program printed', () => {
  assert.equal(isGraded(codeStep), true);
  let run = createRun([codeStep], { rng: makeRng(1) });
  const wrong = run.submit({ out: '5 7\n' });
  assert.equal(wrong.status, 'wrong');
  assert.equal(wrong.expected, '7 5');
  assert.equal(wrong.reference, codeStep.solution);
  assert.equal(run.submit({ out: '7 5  \n' }).status, 'correct');
  run = createRun([codeStep], { rng: makeRng(1) });
  // an error is wrong even when the output so far matches
  assert.equal(run.submit({ out: '7 5\n', error: 'Line 4: NameError: oops' }).status, 'wrong');
});

test('useFallback turns a code step into its question, graded as usual', () => {
  const run = createRun([codeStep, explainStep], { rng: makeRng(1) });
  assert.equal(run.useFallback(), true);
  assert.equal(run.current().step.type, 'choice');
  assert.equal(run.useFallback(), false); // nothing more to fall back to
  assert.deepEqual(run.submit(0), { status: 'correct', xp: 10, why: 'w' });
  assert.equal(run.next(), true);
  assert.equal(run.summary().graded, 1);
  const plain = createRun([choiceStep], { rng: makeRng(1) });
  assert.equal(plain.useFallback(), false);
});

test('Practice leaves code steps out', () => {
  const unit = { lessons: [{ steps: [codeStep, choiceStep, textStep] }] };
  for (let seed = 1; seed <= 10; seed++) {
    const picked = buildPractice(unit, makeRng(seed), 8);
    assert.equal(picked.length, 2);
    assert.ok(picked.every((s) => s.type !== 'code'));
  }
});

test('an exact whole-number answer is shown in full, not rounded to 3 figures', () => {
  const step = { type: 'numeric', text: 'RELOAD?', answer: 159999, tol: { relTol: 0 }, hint: 'h', solution: ['s'] };
  const run = createRun([step], { rng: makeRng(1) });
  const w = run.submit('160000');
  assert.equal(w.status, 'wrong');
  assert.equal(w.correctAnswer, '159999');
  assert.equal(run.submit('159999').status, 'correct');
});
