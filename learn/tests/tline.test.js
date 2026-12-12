import test from 'node:test';
import assert from 'node:assert/strict';
import unit3, { coaxZ0, gamma, vswr, envelope } from '../subjects/rf/unit3.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);

test('coaxZ0 is (60/√εr)·ln(b/a)', () => {
  close(coaxZ0(Math.E, 1), 60);
  close(coaxZ0(Math.E, 4), 30);
});

test('gamma is (ZL − Z0)/(ZL + Z0)', () => {
  close(gamma(50, 50), 0);
  close(gamma(100, 50), 1 / 3);
  close(gamma(25, 50), -1 / 3);
});

test('a short reflects −1 and an open +1, with no NaN', () => {
  assert.equal(gamma(0, 50), -1);
  assert.equal(gamma(Infinity, 50), 1);
});

test('vswr is (1 + |Γ|)/(1 − |Γ|)', () => {
  close(vswr(0), 1);
  close(vswr(1 / 3), 2);
  close(vswr(-1 / 3), 2);
});

test('the standing wave swings between 1 + |Γ| and 1 − |Γ|', () => {
  close(envelope(0.5, 0), 1.5);
  close(envelope(0.5, 0.25), 0.5);
  close(envelope(-0.5, 0), 0.5);
});

test('the SWR sim plots an envelope whose max/min is the VSWR at every load', () => {
  const sim = unit3.lessons[2].steps.find((s) => s.type === 'sim').sim;
  const zl = sim.controls.find((c) => c.id === 'zl');
  for (let ZL = zl.min; ZL <= zl.max; ZL += zl.step) {
    const s = sim.compute({ zl: ZL });
    assert.ok(Number.isFinite(s.swr), `VSWR at ${ZL} Ω is not finite`);
    close(s.vmax / s.vmin, vswr(gamma(ZL, 50)), 1e-9);
    close(s.swr, vswr(gamma(ZL, 50)), 1e-9);
  }
});

test("no RF question reuses LIEC's worked pairs (75 Ω with a 100 Ω or 300 Ω load)", async () => {
  const { makeRng } = await import('../js/random.js');
  for (const lesson of unit3.lessons) {
    for (const step of lesson.steps.filter((s) => s.type === 'numeric')) {
      for (let seed = 1; seed <= 50; seed++) {
        const v = step.gen(makeRng(seed));
        if (v.z0 === 75) assert.ok(![100, 300].includes(v.zl), `${lesson.id}: 75 Ω line with a ${v.zl} Ω load`);
      }
    }
  }
});
