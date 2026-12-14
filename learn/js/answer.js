// Reading, checking and formatting the answers a student types.
import { Complex } from './complex.js';

// Prefixes as powers of ten. Small ones are applied by dividing (10 / 1e6, not 10 * 1e-6)
// so that '10u' gives exactly 1e-5 instead of 9.999999999999999e-6.
// 'K' is accepted as kilo too: it's how many people write kilo-ohms, and no other prefix uses it.
const PREFIX = { p: -12, n: -9, u: -6, 'µ': -6, 'μ': -6, m: -3, k: 3, K: 3, M: 6, G: 9 };
const scale = (value, exp) => (exp < 0 ? value / 10 ** -exp : value * 10 ** exp);
// Compared lower-cased; 'ω' is what 'Ω'.toLowerCase() gives.
const UNITS = new Set(['ω', 'ohm', 'ohms', 'v', 'a', 'w', 'f', 'h', 'hz', 's', 'va', 'var', 'c']);
const NUM = '(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?';
const NUM_THEN_REST = new RegExp(`^([+-]?${NUM})\\s*(.*)$`, 'i');
const PLAIN_NUM = new RegExp(`^[+-]?${NUM}$`, 'i');

const FRACTION = new RegExp(`^([+-]?${NUM})\\s*/\\s*(${NUM})\\s*(.*)$`, 'i');

// A unit as typed, made comparable: lower case, and m/s^2, m/s2 and m/s² all alike.
// Joiners and spaces drop out, so N·m, Nm, N m and N*m all read the same.
const unitKey = (s) => s.toLowerCase().replace(/[\s·⋅*]/g, '').replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/([a-z])2$/, '$1²').replace(/([a-z])3$/, '$1³');

const isUnit = (s) => s === '' || UNITS.has(s.toLowerCase());
// Electrical units get SI prefixes (4.7 kΩ, 2.20 mA); maths and mechanics values don't.
export const isSIUnit = (unit) => unit !== '' && UNITS.has(unit.toLowerCase());
// Tolerance comparisons get a hair of slack so an answer exactly at the limit isn't
// rejected by floating-point error (3.3k vs 3333.33 is exactly 1%).
const within = (diff, limit) => diff <= limit * (1 + 1e-9);

// `unit` is the unit the question asks for. When given, "5 m" with unit 'm' means
// 5 metres (not 5 milli-), and "5 km" means 5000 m.
export function parseNumber(str, unit = '') {
  if (typeof str !== 'string' || str.includes(',')) return null;
  const s = str.trim().replace(/\u2212/g, '-'); // a typographic minus sign reads as '-'
  const f = s.match(FRACTION);
  if (f) {
    const q = Number(f[1]) / Number(f[2]);
    const rest = f[3].trim();
    if (rest !== '' && !(unit && unitKey(rest) === unitKey(unit))) return null;
    return Number.isFinite(q) ? q : null;
  }
  const m = s.match(NUM_THEN_REST);
  if (!m) return null;
  const value = Number(m[1]);
  const rest = m[2].trim();
  if (rest === '') return value;
  if (unit) {
    const u = unitKey(unit);
    if (unitKey(rest) === u) return value;
    if (u === 'm' && rest === 'cm') return value / 100; // lengths: centimetres too
    const p = PREFIX[rest[0]];
    if (p !== undefined && unitKey(rest.slice(1).trim()) === u) return scale(value, p);
  }
  const p = PREFIX[rest[0]];
  if (p !== undefined && isUnit(rest.slice(1).trim())) return scale(value, p);
  if (isUnit(rest)) return value;
  return null;
}

const RECT_FULL = new RegExp(`^([+-]?${NUM})([+-])(?:(${NUM})j|j(${NUM})?)$`);
const RECT_IMAG = new RegExp(`^([+-]?)(?:(${NUM})j|j(${NUM})?)$`);

export function parseComplex(str) {
  if (typeof str !== 'string' || str.trim() === '') return null;
  str = str.replace(/\u2212/g, '-'); // a typographic minus sign reads as '-', in the angle too
  const polar = str.split(/∠|<|\/_/);
  if (polar.length === 2) {
    const mag = parseNumber(polar[0]);
    const ang = polar[1].trim().replace(/(°|deg)$/i, '').trim();
    if (mag === null || !PLAIN_NUM.test(ang)) return null;
    return Complex.fromPolar(mag, Number(ang));
  }
  if (polar.length > 2) return null;

  const real = parseNumber(str);
  if (real !== null) return new Complex(real, 0);

  const s = str.replace(/\s+/g, '').toLowerCase().replace(/i/g, 'j');
  let m = s.match(RECT_FULL);
  if (m) {
    const mag = Number(m[3] ?? m[4] ?? 1);
    return new Complex(Number(m[1]), m[2] === '-' ? -mag : mag);
  }
  m = s.match(RECT_IMAG);
  if (m) {
    const mag = Number(m[2] ?? m[3] ?? 1);
    return new Complex(0, m[1] === '-' ? -mag : mag);
  }
  return null;
}

export function checkNumeric(input, expected, { relTol = 0.01, absTol = 1e-9, unit = '' } = {}) {
  const value = parseNumber(input, unit);
  if (value === null) return { status: 'unparseable', value: null };
  const ok = within(Math.abs(value - expected), Math.max(relTol * Math.abs(expected), absTol));
  return { status: ok ? 'correct' : 'wrong', value };
}

// Angle difference folded into [-180, 180).
const angleDiff = (a, b) => ((((a - b + 180) % 360) + 360) % 360) - 180;

export function checkComplex(input, expected, { relTol = 0.01, angleTolDeg = 1 } = {}) {
  const value = parseComplex(input);
  if (value === null) return { status: 'unparseable', value: null };
  const em = expected.abs();
  let ok = within(Math.abs(value.abs() - em), Math.max(relTol * em, 1e-9));
  if (ok && em > 1e-9) ok = within(Math.abs(angleDiff(value.argDeg(), expected.argDeg())), angleTolDeg);
  return { status: ok ? 'correct' : 'wrong', value };
}

const PREFIX_FOR_EXP = { '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', 0: '', 3: 'k', 6: 'M', 9: 'G' };

export function formatSI(value, unit = '', digits = 3) {
  const tail = (prefix) => (prefix + unit ? ` ${prefix}${unit}` : '');
  if (value === 0) return `0${tail('')}`;
  if (!Number.isFinite(value)) return String(value);
  const abs = Math.abs(value);
  let exp = Math.floor(Math.log10(abs) / 3) * 3;
  exp = Math.min(9, Math.max(-12, exp));
  // choose the prefix after rounding, so 999.6 becomes 1.00 k rather than 1.00e+3
  if (Number(scale(abs, -exp).toPrecision(digits)) >= 1000 && exp < 9) exp += 3;
  const mantissa = scale(abs, -exp).toPrecision(digits);
  return `${value < 0 ? '−' : ''}${mantissa}${tail(PREFIX_FOR_EXP[exp])}`; // U+2212, which parseNumber reads back
}

// A number as text with a minus sign (−2), not a hyphen (-2); paren() also brackets a negative
// for use after +, − or × ("2 × (−1)").
export const minus = (n) => String(n).replace(/^-/, '−');
export const paren = (n) => { const t = minus(n); return t.startsWith('−') ? `(${t})` : t; }; // a number or formatted text

// How every readout, slider value and shown answer is written: SI prefixes for electrical
// units, otherwise 3 significant figures with the unit after it ("2.5", "1230 m", "45°").
export function formatValue(value, unit = '') {
  if (isSIUnit(unit)) return formatSI(value, unit);
  // a plain whole number is a count (a code, an address): rounding it would change it
  if (!unit && Number.isInteger(value)) return minus(value);
  const n = Number.isFinite(value) ? minus(Number(value.toPrecision(3))) : String(value);
  if (!unit) return n;
  return unit === '°' ? `${n}°` : `${n} ${unit}`;
}

// A number as a worked solution writes it: 3 significant figures times a power of ten
// ("7.54×10⁻⁸"), never a program's "7.54e-8". Only for text, not for answers to type back.
const SUPERSCRIPT = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export function formatSci(value) {
  if (value === 0 || !Number.isFinite(value)) return String(value);
  const [mantissa, exp] = Math.abs(value).toExponential(2).split('e');
  const sup = String(Number(exp)).replace(/./g, (ch) => SUPERSCRIPT[ch]);
  return `${value < 0 ? '−' : ''}${Number(mantissa)}×10${sup}`;
}

// The article a number takes when it is read out: "an 80 Ω load", "an 11 V peak",
// "a 110 Ω load". Numbers starting with 8, and 11 or 18 (or 11/18 thousand), start with a vowel sound.
export const article = (n) => (/^(8|1[18](\d{3})?(?!\d))/.test(String(n).trim()) ? 'an' : 'a');

export function near(a, b, relTol = 0.01) {
  return within(Math.abs(a - b), Math.max(relTol * Math.abs(b), 1e-12));
}

// A typed word or snippet, made comparable: trimmed, runs of spaces as one, no spaces next to
// symbols (so `i+=1` matches `i += 1`, while `return0` stays different from `return 0`),
// and lower case unless the step says case matters.
function textKey(s, caseSensitive) {
  const k = s.trim().replace(/\s+/g, ' ').replace(/ ?([^\w ]) ?/g, '$1');
  return caseSensitive ? k : k.toLowerCase();
}

// Fill-in-the-blank answers: 'correct' if the input matches any accepted answer.
export function checkText(input, accept, { caseSensitive = false } = {}) {
  if (typeof input !== 'string' || input.trim() === '') return 'unparseable';
  const key = textKey(input, caseSensitive);
  return accept.some((a) => textKey(a, caseSensitive) === key) ? 'correct' : 'wrong';
}
