// Seeded randomness so lessons can be replayed and tested deterministically.

// mulberry32: small, fast, good-enough PRNG returning floats in [0, 1).
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function shuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];

// Every E12 value times a power of ten that lies within [minOhms, maxOhms].
function resistorChoices(minOhms, maxOhms) {
  const out = [];
  const lo = Math.floor(Math.log10(minOhms));
  const hi = Math.ceil(Math.log10(maxOhms));
  for (let p = lo; p <= hi; p++) {
    for (const e of E12) {
      // round away float noise (e.g. 4.7 * 1000 = 4700.000000000001)
      const v = Number((e * 10 ** p).toPrecision(6));
      if (v >= minOhms && v <= maxOhms) out.push(v);
    }
  }
  return out;
}

export function pickResistor(rng, minOhms, maxOhms) {
  return pick(rng, resistorChoices(minOhms, maxOhms));
}
