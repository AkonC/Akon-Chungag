// The lesson state machine: which step we're on, grading, XP. No DOM here.
import { checkNumeric, checkComplex, checkText, formatSI, formatValue, minus } from './answer.js';
import { escapeHtml } from './code.js';
import { outputMatches } from './python.js';
import { Complex } from './complex.js';
import { XP } from './progress.js';
import { shuffle } from './random.js';

export const resolve = (field, vals) => (typeof field === 'function' ? field(vals) : field);

const GRADED = new Set(['choice', 'numeric', 'text', 'code', 'sim-task']);
export const isGraded = (step) => GRADED.has(step.type);

export function buildPractice(unit, rng, n = 8) {
  // code steps need Python running, so Practice leaves them out
  const graded = unit.lessons.flatMap((l) => l.steps.filter((s) => isGraded(s) && s.type !== 'code'));
  return shuffle(rng, graded).slice(0, n);
}

// The answer shown after a miss. An exact whole number is written in full (159999, not the
// 3-figure 160000), so typing back what is shown is always right.
export function shownAnswer(expected, step) {
  if (expected instanceof Complex) return `${formatSI(expected.abs(), step.unit)}∠${minus(expected.argDeg().toFixed(1))}°`;
  if (step.tol?.relTol === 0 && Number.isInteger(expected)) {
    const n = String(expected);
    return !step.unit ? n : step.unit === '°' ? `${n}°` : `${n} ${step.unit}`;
  }
  return formatValue(expected, step.unit);
}

export function createRun(steps, { rng }) {
  let index = 0;
  let xp = 0, firstTry = 0;
  let cur = null;

  const enter = () => {
    const step = steps[index];
    cur = { step, vals: step.gen ? step.gen(rng) : {}, state: 'open', attempts: 0, goalMet: false };
  };
  enter();

  const grade = (answer) => {
    const { step, vals } = cur;
    if (step.type === 'choice') {
      const correct = resolve(step.answer, vals);
      return {
        status: answer === correct ? 'correct' : 'wrong',
        correctAnswer: resolve(step.options, vals)[correct],
      };
    }
    if (step.type === 'numeric') {
      const expected = resolve(step.answer, vals);
      const { status } = expected instanceof Complex
        ? checkComplex(answer, expected, step.tol)
        : checkNumeric(answer, expected, { ...step.tol, unit: step.unit ?? '' });
      return { status, correctAnswer: shownAnswer(expected, step) };
    }
    if (step.type === 'code') {
      const expect = resolve(step.expect, vals);
      const ok = !answer.error && !answer.timedOut && outputMatches(answer.out, expect);
      return { status: ok ? 'correct' : 'wrong', expected: expect, reference: resolve(step.solution, vals) };
    }
    if (step.type === 'text') {
      const accept = resolve(step.accept, vals);
      return { status: checkText(answer, accept, { caseSensitive: step.caseSensitive }), correctAnswer: escapeHtml(accept[0]) };
    }
    // sim-task
    return { status: step.goal.check(answer.state, answer.ctrl, vals) ? 'correct' : 'wrong' };
  };

  return {
    get index() { return index; },
    get total() { return steps.length; },

    current() {
      return { step: cur.step, vals: cur.vals, graded: isGraded(cur.step), state: cur.state };
    },

    submit(answer) {
      if (cur.state === 'correct') return { status: 'correct', xp: 0 };
      const { status, correctAnswer, expected, reference } = grade(answer);
      if (status === 'unparseable') return { status, xp: 0 };
      const { step, vals } = cur;
      const result = { status, xp: 0 };
      if (step.why !== undefined) result.why = resolve(step.why, vals);
      if (status === 'correct') {
        result.xp = cur.attempts === 0 ? XP.FIRST_TRY : XP.RETRY;
        if (cur.attempts === 0) firstTry++;
        xp += result.xp;
        cur.state = 'correct';
      } else {
        cur.state = 'wrong';
        if (step.type === 'code') Object.assign(result, { expected, reference });
        else if (step.solution !== undefined) result.solution = resolve(step.solution, vals);
        if (correctAnswer !== undefined) result.correctAnswer = correctAnswer;
      }
      cur.attempts++;
      return result;
    },

    // Where Python can't run, a code step becomes its fallback question (same values).
    useFallback() {
      if (cur.step.type !== 'code' || !cur.step.fallback || cur.state === 'correct') return false;
      cur = { ...cur, step: cur.step.fallback, state: 'open', attempts: 0 };
      return true;
    },

    goalMet(state, ctrl) {
      const goal = cur.step.goal;
      if (!goal) return true;
      let met = false;
      try { met = Boolean(goal.check(state, ctrl, cur.vals)); } catch { met = false; }
      if (met) cur.goalMet = true;
      return met;
    },

    canAdvance() {
      const { step, state } = cur;
      if (isGraded(step)) return state !== 'open';
      return !step.goal || cur.goalMet;
    },

    next() {
      if (!this.canAdvance()) return true;
      if (index + 1 >= steps.length) return false;
      index++;
      enter();
      return true;
    },

    summary() {
      const graded = steps.filter(isGraded).length;
      return { xp, graded, firstTry, accuracy: graded === 0 ? 1 : firstTry / graded };
    },
  };
}
