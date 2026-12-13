// Calculus I, unit 3: the load-power curve and its derivative, the capacitor's rate, and the
// tangent-line estimate of a diode's exponential current.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import unit3, { loadPower, dPdR, tangentLine, diodeError, SIM_RS } from '../subjects/calc1/unit3.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

test('a 12 V source with 20 Ω inside gives a matched load 1.8 W, and the slope there is 0', () => {
  assert.ok(near(loadPower(20, 12, 20), 1.8));
  assert.ok(near(dPdR(20, 12, 20), 0));
  assert.equal(loadPower(0, 12, 20), 0);
});

test('dPdR is the derivative of loadPower', () => {
  for (const [RL, V, Rs] of [[5, 12, 20], [37.5, 9, 15], [80, 24, 50]]) {
    const h = 1e-4, slope = (loadPower(RL + h, V, Rs) - loadPower(RL - h, V, Rs)) / (2 * h);
    assert.ok(near(dPdR(RL, V, Rs), slope, 1e-7), `at ${RL} Ω`);
  }
});

test('for every source the l1 sim offers, the slope changes sign at R_L = R_s', () => {
  for (const Rs of [20, ...SIM_RS]) {
    assert.ok(dPdR(Rs - 2.5, 12, Rs) > 0, `just below ${Rs} Ω`);
    assert.ok(dPdR(Rs + 2.5, 12, Rs) < 0, `just above ${Rs} Ω`);
    assert.ok(Number.isFinite(loadPower(0, 12, Rs)) && Number.isFinite(dPdR(0, 12, Rs)));
  }
});

test('the tangent to eˣ at 0 is 1 + x', () => {
  assert.ok(near(tangentLine(Math.exp, Math.exp, 0)(0.1), 1.1));
  assert.ok(near(tangentLine(Math.sqrt, (x) => 0.5 / Math.sqrt(x), 16)(18), 4.25));
});

test('the tangent to a diode current is within 1 % up to 3 mV and not at 4 mV', () => {
  assert.equal(diodeError(0), 0);
  assert.ok(diodeError(0.003) < 0.01);
  assert.ok(diodeError(0.004) > 0.01);
  assert.ok(diodeError(-0.003) < 0.01 && diodeError(-0.004) > 0.01);
});

test('the unit has three lessons', () => {
  assert.deepEqual(unit3.lessons.map((l) => l.id), ['calc1-u3-l1', 'calc1-u3-l2', 'calc1-u3-l3']);
});

// The square root to estimate is printed as it is: √100.6, never rounded to √101.
test('the tangent-line question names the exact number under the root', () => {
  const step = unit3.lessons[2].steps.find((s) => s.type === 'numeric' && String(s.hint).includes('√x'));
  for (const v of [{ a: 100, d: 0.6 }, { a: 100, d: 1.5 }, { a: 64, d: -2 }]) {
    const text = step.text(v).replace(/<[^>]+>/g, '');
    assert.ok(text.includes(`√${v.a + v.d}`), text);
    assert.ok(step.solution(v).some((l) => l.includes(`√${v.a + v.d} =`)), step.solution(v).join(' / '));
  }
});

// The estimate has to use the slope: answering √a alone, the value at the perfect square,
// is marked wrong, while the tangent's value and a calculator's √ are both accepted.
test('the tangent-line question rejects √a alone and accepts the tangent and the true root', async () => {
  const { makeRng } = await import('../js/random.js');
  const { checkNumeric } = await import('../js/answer.js');
  const step = unit3.lessons[2].steps.find((s) => s.type === 'numeric' && String(s.hint).includes('√x'));
  for (let seed = 1; seed <= 25; seed++) {
    const v = step.gen(makeRng(seed));
    const want = step.answer(v);
    assert.equal(checkNumeric(String(Math.sqrt(v.a)), want).status, 'wrong', `√${v.a} for √${v.a + v.d}`);
    assert.equal(checkNumeric(String(Math.sqrt(v.a + v.d)), want).status, 'correct', `calculator √${v.a + v.d}`);
  }
});

// The sensor sum stays in volts until the end: "0.75 + 0.06 = 0.81 V = 810 mV", not "= 810 mV".
test('the sensor solution adds in volts before changing to millivolts', () => {
  const step = unit3.lessons[2].steps.find((s) => s.type === 'numeric' && String(s.hint).startsWith('L(T)'));
  const last = step.solution({ f0: 0.75, m: 0.01, T: 31 }).at(-1).replace(/<[^>]+>/g, '');
  assert.match(last, /0\.75 \+ 0\.06 = 0\.81 V = 810 mV/);
  const big = step.solution({ f0: 1.2, m: 0.01, T: 40 }).at(-1).replace(/<[^>]+>/g, '');
  assert.match(big, /1\.2 \+ 0\.15 = 1\.35 V$/);
});
