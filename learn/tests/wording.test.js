// Generated question text and worked solutions read as written maths, not as program output.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { subjects } from '../subjects/index.js';
import { makeRng } from '../js/random.js';
import { formatValue } from '../js/answer.js';

const plain = (s) => String(s).replace(/<[^>]+>/g, '');
// every generated text and solution line, for 25 seeds
function* lines(ids) {
  for (const subject of subjects.filter((s) => ids.includes(s.id))) {
    for (const unit of subject.units) {
      for (const lesson of unit.lessons) {
        for (const step of lesson.steps.filter((s) => s.gen)) {
          for (let seed = 1; seed <= 25; seed++) {
            const v = step.gen(makeRng(seed));
            if (typeof step.text === 'function') yield [lesson.id, plain(step.text(v))];
            if (typeof step.solution === 'function') for (const l of step.solution(v)) yield [lesson.id, plain(l)];
          }
        }
      }
    }
  }
}
const ALL = subjects.map((s) => s.id);

test('no worked solution shows a number in e-notation (7.54e-8)', () => {
  for (const [id, line] of lines(ALL)) assert.doesNotMatch(line, /\de[-+]?\d/, `${id}: ${line}`);
});

test('"a" never comes before a number said with a vowel sound (an 8, an 80, an 11, an 18)', () => {
  for (const [id, line] of lines(ALL)) assert.doesNotMatch(line, /\b[Aa] (8[\d.]*|1[18]|1[18]\d{3})\b/, `${id}: ${line}`);
});

test('a count of 1 takes the singular ("1 output", not "1 outputs")', () => {
  for (const [id, line] of lines(ALL)) assert.doesNotMatch(line, /(^|[^\d.])1 [a-z]+puts\b/, `${id}: ${line}`);
});

// A lesson's NB constant is what keeps "3 mA" on one line at phone width: an ordinary space
// typed in its place lets the number and its unit wrap apart.
test('every lesson file\'s NB is a no-break space', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const root = new URL('../subjects/', import.meta.url);
  for (const dir of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    for (const f of readdirSync(new URL(`${dir.name}/`, root)).filter((n) => n.endsWith('.js'))) {
      const m = readFileSync(new URL(`${dir.name}/${f}`, root), 'utf8').match(/const NB = '([^']*)'/);
      if (m) assert.equal(m[1], ' ', `${dir.name}/${f}`);
    }
  }
});

// A negative number is written with a real minus sign (−2), and adding one reads as a
// subtraction ("1.2 − 0.07", not "1.2 + -0.07"). Checked for the maths and physics third units;
// their first two units still write "-2" with a hyphen.
const MATHS = ['calc1', 'calc2', 'calc3', 'phys'];
const thirdUnits = function* () { for (const [id, line] of lines(MATHS)) if (id.includes('-u3-')) yield [id, line]; };
test('maths and physics third units write negatives with a minus sign, not a hyphen', () => {
  for (const [id, line] of thirdUnits()) assert.doesNotMatch(line, /(^|[\s(×=+/])-\d/, `${id}: ${line}`);
});

test('maths and physics third units never add a negative ("+ −0.07")', () => {
  for (const [id, line] of thirdUnits()) assert.doesNotMatch(line, /\+ [-−]\d/, `${id}: ${line}`);
});

// The worked solution ends on the answer the checker shows, digit for digit: rounding
// (30/√2)² gives 56.2 W while 30²/(2 × 8) gives 56.3 W, and a learner sees both.
test('a maths or physics solution\'s bold result matches the shown answer', () => {
  for (const subject of subjects.filter((s) => MATHS.includes(s.id))) {
    for (const lesson of subject.units.flatMap((u) => u.lessons)) {
      for (const step of lesson.steps.filter((s) => s.type === 'numeric')) {
        for (let seed = 1; seed <= 25; seed++) {
          const v = step.gen(makeRng(seed));
          const bold = [...step.solution(v).join(' ').matchAll(/<b>(.*?)<\/b>/g)].map((m) => plain(m[1]).trim().replace('−', '-'));
          if (bold.length) assert.equal(bold.at(-1), formatValue(step.answer(v), step.unit || ''), lesson.id);
        }
      }
    }
  }
});
