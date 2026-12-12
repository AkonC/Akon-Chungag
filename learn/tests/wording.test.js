// Generated question text and worked solutions read as written maths, not as program output.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { subjects } from '../subjects/index.js';
import { makeRng } from '../js/random.js';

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
