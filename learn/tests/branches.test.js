// A C++ program view that highlights a line must highlight the cout that really prints:
// in an if / else if / else chain, the branch the shown value takes (Review Focus 5).
import test from 'node:test';
import assert from 'node:assert/strict';
import cppUnit2 from '../subjects/cpp/unit2.js';
import { simState, simControls, controlGrid } from '../js/sim-state.js';

function* settings(controls, k = 0, acc = {}) {
  if (k === controls.length) { yield { ...acc }; return; }
  for (const v of controlGrid(controls[k])) yield* settings(controls, k + 1, { ...acc, [controls[k].id]: v });
}

test('every highlighted line in a C++ program view is the cout that prints', () => {
  let checked = 0;
  for (const lesson of cppUnit2.lessons) {
    for (const step of lesson.steps) {
      // traces highlight every line they step through, and are checked frame by frame elsewhere
      if (step.sim?.kind !== 'program' || !step.sim.compute || step.sim.frames) continue;
      for (const r of [0, 0.4, 0.8]) {
        const vals = step.gen ? step.gen(() => r) : {};
        for (const ctrl of settings(simControls(step.sim, vals))) {
          const s = simState(step.sim, ctrl, vals);
          if (s.line == null) continue;
          const text = s.src.split('\n')[s.line - 1];
          const literal = text.match(/cout << .*"([^"]+)"/);
          assert.ok(literal, `${lesson.id}: line ${s.line} (${text.trim()}) is not a cout of some text`);
          assert.ok(s.out.includes(literal[1]), `${lesson.id} at ${JSON.stringify(ctrl)}: the highlighted line prints "${literal[1]}" but the output is ${JSON.stringify(s.out)}`);
          checked++;
        }
      }
    }
  }
  assert.ok(checked > 0, 'no highlighted program views found');
});

test('cpp-u2-l3 asks what a while loop prints when its condition is false from the start', () => {
  const l3 = cppUnit2.lessons.find((l) => l.id === 'cpp-u2-l3');
  const q = l3.steps.find((s) => s.type === 'choice' && s.asks === 'output' && /while \(i > 5\)/.test(s.listing?.src ?? ""));
  assert.ok(q, 'an output question with a loop that starts false');
  assert.equal(q.options[q.answer], 'done', 'only the line after the loop prints');
});
