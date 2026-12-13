import test from 'node:test';
import assert from 'node:assert/strict';
import { amLines, amBandwidth, besselJ, fmLines, carson, carsonShare, keyed } from '../subjects/rf/unit4.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b} (±${tol})`);

test('AM puts sidebands at fc ± fm, each m/2 of the carrier', () => {
  assert.deepEqual(amLines(1000, 4, 0.5), [{ f: 996, a: 0.25 }, { f: 1000, a: 1 }, { f: 1004, a: 0.25 }]);
  assert.equal(amBandwidth(3.4), 6.8);
});

test('Bessel functions: J0 crosses zero at 2.4048, J1 peaks at 0.5819 near 1.8412', () => {
  close(besselJ(0, 2.4048), 0, 1e-4);
  close(besselJ(1, 1.8412), 0.5819, 1e-4);
  close(besselJ(-3, 2), -besselJ(3, 2), 1e-15);
});

test('FM lines sit fm apart with heights |Jn(β)|', () => {
  const lines = fmLines(100, 10, 5); // β = 2
  const n1 = lines.find((l) => l.f === 105);
  close(n1.a, Math.abs(besselJ(1, 2)), 1e-12);
  assert.ok(lines.some((l) => l.f === 100) && lines.some((l) => l.f === 70), 'lines out to n = ±(⌈β⌉ + 4)');
});

test("Carson's rule: BW = 2(Δf + fm), holding about 98 % of the power", () => {
  assert.equal(carson(50, 10), 120);
  const share = carsonShare(5);
  assert.ok(share > 0.97 && share < 1, `share ${share}`);
});

test('ASK switches the carrier off for a 0', () => {
  assert.equal(keyed(0b0111, 0, 0.1), 0);
  close(keyed(0b1000, 0, 0.1), Math.sin(2 * Math.PI * 3 * 0.1));
});

test('FSK sends 4 cycles per bit for a 1 and 2 for a 0', () => {
  close(keyed(0b1000, 1, 0.125), 0, 1e-12); // sin(2π·4·0.125) = sin π
  close(keyed(0b0000, 1, 0.125), 1, 1e-12); // sin(2π·2·0.125) = sin π/2
});

test('BPSK flips the carrier for a 0', () => {
  close(keyed(0b0000, 2, 0.1), -keyed(0b1000, 2, 0.1));
  close(keyed(0b0100, 2, 1.1), keyed(0b1000, 2, 0.1)); // the second bit, one bit-time later
});

// Review Focus 3: at the largest β the sliders reach (75 kHz / 5 kHz = 15), the power in the
// lines adds up to the whole.
test('the Bessel lines hold all the power at the largest β on the sliders', () => {
  const beta = 15;
  let sum = 0;
  for (let n = -(Math.ceil(beta) + 10); n <= Math.ceil(beta) + 10; n++) sum += besselJ(n, beta) ** 2;
  close(sum, 1, 1e-6);
});
