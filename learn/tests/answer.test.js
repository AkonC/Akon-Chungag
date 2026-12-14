import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Complex } from '../js/complex.js';
import { parseNumber, parseComplex, checkNumeric, checkComplex, formatSI, formatValue, near, checkText } from '../js/answer.js';
import { escapeHtml, highlight } from '../js/code.js';

test('parseNumber basics and prefixes', () => {
  assert.equal(parseNumber('4.7k'), 4700);
  assert.equal(parseNumber(' 4.7 kΩ '), 4700);
  assert.equal(parseNumber('2.2m'), 0.0022);
  assert.equal(parseNumber('2.2 mA'), 0.0022);
  assert.equal(parseNumber('3V'), 3);
  assert.equal(parseNumber('3 v'), 3);
  assert.equal(parseNumber('5 MΩ'), 5e6);
  assert.equal(parseNumber('10u'), 1e-5);
  assert.equal(parseNumber('10µF'), 1e-5);
  assert.equal(parseNumber('10μF'), 1e-5); // Greek mu
  assert.equal(parseNumber('-2.5e-3'), -0.0025);
  assert.equal(parseNumber('+7'), 7);
  assert.equal(parseNumber('.5'), 0.5);
  assert.equal(parseNumber('12 ohms'), 12);
  assert.equal(parseNumber('2 kHz'), 2000);
  assert.equal(parseNumber('3 nF'), 3e-9);
  assert.equal(parseNumber('1.5 GHz'), 1.5e9);
  assert.equal(parseNumber('2 W'), 2);
  assert.equal(parseNumber('5 VAR'), 5);
});

test('parseNumber rejects junk and commas', () => {
  for (const s of ['', '  ', 'abc', '0,5', '1,000', '5 kg', '4..7', 'k5', '-', '.', '5 k k', undefined, null])
    assert.equal(parseNumber(s), null, String(s));
});

test('parseComplex polar and rectangular', () => {
  const close = (z, re, im) => z && Math.abs(z.re - re) < 1e-3 && Math.abs(z.im - im) < 1e-3;
  assert.ok(close(parseComplex('5∠30'), 4.330, 2.5));
  assert.ok(close(parseComplex('5<30'), 4.330, 2.5));
  assert.ok(close(parseComplex('5 /_ 30°'), 4.330, 2.5));
  assert.ok(close(parseComplex('5∠-30'), 4.330, -2.5));
  assert.ok(close(parseComplex('5∠−30°'), 4.330, -2.5)); // a typographic minus, as lessons print it
  assert.ok(close(parseComplex('−3 − j4'), -3, -4));
  assert.ok(close(parseComplex('5 V ∠ 30'), 4.330, 2.5));
  assert.ok(close(parseComplex('4.33+2.5j'), 4.33, 2.5));
  assert.ok(close(parseComplex('4.33 + j2.5'), 4.33, 2.5));
  assert.ok(close(parseComplex('-3-4j'), -3, -4));
  assert.ok(close(parseComplex('-3 - j4'), -3, -4));
  assert.ok(close(parseComplex('2.5i'), 0, 2.5));
  assert.ok(close(parseComplex('-j'), 0, -1));
  assert.ok(close(parseComplex('j'), 0, 1));
  assert.ok(close(parseComplex('3+j'), 3, 1));
  assert.ok(close(parseComplex('7'), 7, 0));
  assert.ok(close(parseComplex('2k'), 2000, 0));
  assert.equal(parseComplex('5∠'), null);
  assert.equal(parseComplex('hello'), null);
  assert.equal(parseComplex(''), null);
  assert.equal(parseComplex('3+4'), null);
  assert.equal(parseComplex('jj'), null);
});

test('checkNumeric tolerance and statuses', () => {
  assert.equal(checkNumeric('2m', 0.002).status, 'correct');
  assert.equal(checkNumeric('0.00201', 0.002).status, 'correct'); // 0.5%
  assert.equal(checkNumeric('0.00203', 0.002).status, 'wrong');   // 1.5%
  assert.equal(checkNumeric('-2m', 0.002).status, 'wrong');
  assert.equal(checkNumeric('0', 0).status, 'correct');
  assert.equal(checkNumeric('0,5', 0.5).status, 'unparseable');
  assert.equal(checkNumeric('', 1).status, 'unparseable');
  assert.equal(checkNumeric('2m', 0.002).value, 0.002);
  assert.equal(checkNumeric('xyz', 1).value, null);
});

test('checkComplex magnitude and angle wrap', () => {
  const e = Complex.fromPolar(10, 179.5);
  assert.equal(checkComplex('10∠-180', e).status, 'correct'); // wraps
  assert.equal(checkComplex('10∠180', e).status, 'correct');
  assert.equal(checkComplex('10∠175', e).status, 'wrong');
  assert.equal(checkComplex('10.5∠179.5', e).status, 'wrong');
  assert.equal(checkComplex('-10', Complex.fromPolar(10, 180)).status, 'correct');
  assert.equal(checkComplex('0', new Complex(0, 0)).status, 'correct');
  assert.equal(checkComplex('5∠', e).status, 'unparseable');
});

test('formatSI', () => {
  assert.equal(formatSI(0.002, 'A'), '2.00 mA');
  assert.equal(formatSI(4700, 'Ω'), '4.70 kΩ');
  assert.equal(formatSI(999.6, 'Ω'), '1.00 kΩ');
  assert.equal(formatSI(12, 'V'), '12.0 V');
  assert.equal(formatSI(150, 'Ω'), '150 Ω');
  assert.equal(formatSI(0, 'A'), '0 A');
  assert.equal(formatSI(-0.0045, 'W'), '−4.50 mW'); // a minus sign, not a hyphen
  assert.equal(formatSI(1e-5, 'F'), '10.0 µF');
  assert.equal(formatSI(0.000999, 'A'), '999 µA');
  assert.equal(formatSI(2.5), '2.50');
});

test('charge in coulombs takes SI prefixes both ways', () => {
  assert.equal(formatValue(4e-9, 'C'), '4.00 nC');
  assert.equal(parseNumber('4 nC', 'C'), 4e-9);
});

test('formatted answers are accepted by the checker', () => {
  for (const v of [0.0012345, 4.4449, 98765, 0.333333, 7.77e-7, 999.7, -0.0456])
    assert.equal(checkNumeric(formatSI(v, 'A'), v).status, 'correct', `${v} → ${formatSI(v, 'A')}`);
});

test('near', () => {
  assert.ok(near(0.00201, 0.002));
  assert.ok(!near(0.0021, 0.002));
  assert.ok(near(0, 0));
});

test('answers exactly at the 1% limit count as correct despite float error', () => {
  assert.equal(checkNumeric('3.3k', 5 / 0.0015).status, 'correct'); // 3333.33 Ω, exactly 1.000% off
  assert.ok(near(3300, 5 / 0.0015));
  assert.equal(checkComplex('3.3k', new Complex(5 / 0.0015, 0)).status, 'correct');
});

test('capital K is read as kilo', () => {
  assert.equal(parseNumber('4.7K'), 4700);
  assert.equal(parseNumber('10 KΩ'), 10000);
  assert.equal(parseNumber('6K'), 6000);
});

test('fractions are accepted as plain numbers', () => {
  assert.equal(parseNumber('8/3'), 8 / 3);
  assert.equal(parseNumber('-1/2'), -0.5);
  assert.equal(parseNumber(' 3 / 4 '), 0.75);
  assert.equal(parseNumber('1/0'), null);
  assert.equal(parseNumber('1/2/3'), null);
});

test('the step unit is read as a unit, not a prefix', () => {
  assert.equal(parseNumber('5 m', 'm'), 5);
  assert.equal(parseNumber('5 km', 'm'), 5000);
  assert.equal(parseNumber('12 m/s', 'm/s'), 12);
  assert.equal(parseNumber('9.8 m/s²', 'm/s²'), 9.8);
  assert.equal(parseNumber('12 N', 'N'), 12);
  assert.equal(parseNumber('5 m'), 0.005); // no step unit: old meaning kept
  assert.equal(parseNumber('2.2 mA', 'A'), 0.0022); // electrical units unchanged
  assert.equal(checkNumeric('5 m', 5, { unit: 'm' }).status, 'correct');
});

test('formatValue: SI prefixes only for electrical units', () => {
  assert.equal(formatValue(0.0022, 'A'), '2.20 mA');
  assert.equal(formatValue(0.5, 's'), '500 ms');
  assert.equal(formatValue(2.5, ''), '2.5');
  assert.equal(formatValue(1 / 3, ''), '0.333');
  assert.equal(formatValue(1234, 'm'), '1230 m');
  assert.equal(formatValue(12, 'm/s'), '12 m/s');
  assert.equal(formatValue(45, '°'), '45°');
  // a count (an ADC code, an address) shows every digit; other plain numbers keep 3 figures
  assert.equal(formatValue(4095, ''), '4095');
  assert.equal(formatValue(65536, ''), '65536');
  assert.equal(formatValue(1234.5, ''), '1230');
  assert.equal(formatValue(-0.5, 'm/s²'), '−0.5 m/s²');
  assert.equal(formatValue(-3), '−3');
  assert.equal(parseNumber(formatValue(-0.5, 'm/s²'), 'm/s²'), -0.5); // what is shown types back
  assert.equal(formatValue(0, ''), '0');
  for (const [v, u] of [[1 / 3, ''], [8 / 3, ''], [20.41, 'm'], [0.0022, 'A'], [7.5, 'm/s²']]) {
    assert.equal(checkNumeric(formatValue(v, u), v, { unit: u }).status, 'correct', `${v} ${u}`);
  }
});

test('parseNumber reads Unicode minus, ^2/2 unit spellings and a fraction with a unit', () => {
  assert.equal(parseNumber('−3'), -3);
  assert.equal(parseNumber('−2.5 m', 'm'), -2.5);
  assert.equal(parseNumber('9.8 m/s^2', 'm/s²'), 9.8);
  assert.equal(parseNumber('9.8 m/s2', 'm/s²'), 9.8);
  assert.equal(parseNumber('9.8 m/s²', 'm/s²'), 9.8);
  assert.equal(parseNumber('8/3 m', 'm'), 8 / 3);
  assert.equal(parseNumber('8/3 km', 'm'), null); // no prefix on a fraction
  assert.equal(parseNumber('12 m2', 'm²'), 12);
  assert.equal(parseNumber('3 m^3', 'm³'), 3);
});

test('checkText: spacing that does not change the meaning is ignored', () => {
  assert.equal(checkText('i+=1', ['i += 1']), 'correct');
  assert.equal(checkText('  cout   <<  x ', ['cout << x']), 'correct');
  assert.equal(checkText('iostream', ['iostream']), 'correct');
  assert.equal(checkText('return0', ['return 0']), 'wrong'); // spaces between two words are kept
  assert.equal(checkText('x', ['y', 'x']), 'correct');
});

test('checkText: case matters only when the step says so', () => {
  assert.equal(checkText('INT', ['int']), 'correct');
  assert.equal(checkText('INT', ['int'], { caseSensitive: true }), 'wrong');
  assert.equal(checkText('int', ['int'], { caseSensitive: true }), 'correct');
});

test('checkText: an empty answer is not an attempt', () => {
  assert.equal(checkText('  ', ['x']), 'unparseable');
  assert.equal(checkText(undefined, ['x']), 'unparseable');
});

test('escapeHtml and highlight show code literally', () => {
  assert.equal(escapeHtml(`a < b && "c" > 'd'`), 'a &lt; b &amp;&amp; &quot;c&quot; &gt; &#39;d&#39;');
  const cpp = highlight('#include <iostream>\nint main() { std::cout << "Hi <b>"; return 0; } // done', 'cpp');
  assert.ok(cpp.includes('&lt;iostream&gt;') && !cpp.includes('<iostream>'));
  assert.ok(!cpp.includes('<b>'));
  assert.match(cpp, /<span class="tok-kw">int<\/span>/);
  assert.match(cpp, /<span class="tok-str">&quot;Hi &lt;b&gt;&quot;<\/span>/);
  assert.match(cpp, /<span class="tok-com">\/\/ done<\/span>/);
  const py = highlight('for i in range(3):\n    print("i", i)  # loop', 'python');
  assert.match(py, /<span class="tok-kw">for<\/span>/);
  assert.match(py, /<span class="tok-num">3<\/span>/);
  assert.match(py, /<span class="tok-com"># loop<\/span>/);
  // turning the markup back into text gives the source exactly
  const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  assert.equal(text(py), 'for i in range(3):\n    print("i", i)  # loop');
});

test('a length answer in metres also reads cm and mm, and centi is only for metres', () => {
  assert.equal(checkNumeric('12.5 cm', 0.125, { unit: 'm' }).status, 'correct');
  assert.equal(checkNumeric('125 mm', 0.125, { unit: 'm' }).status, 'correct');
  assert.equal(checkNumeric('0.125 m', 0.125, { unit: 'm' }).status, 'correct');
  assert.equal(parseNumber('5 cV', 'V'), null);
  assert.equal(parseNumber('5 cm'), null); // no unit asked: centi isn't guessed
});

test('a product unit like N·m reads with any joiner or none', () => {
  for (const s of ['1.6 N·m', '1.6 Nm', '1.6 N m', '1.6 N*m', '1.6 N⋅m', '1.6 n·m']) assert.equal(parseNumber(s, 'N·m'), 1.6, s);
  assert.equal(parseNumber('3 rad / s', 'rad/s'), 3);
  assert.equal(parseNumber('5 kV', 'V'), 5000);
});

test('formatSci writes powers of ten as maths (for worked solutions)', async () => {
  const { formatSci } = await import('../js/answer.js');
  assert.equal(formatSci(7.5398e-8), '7.54×10⁻⁸');
  assert.equal(formatSci(8.75e-9), '8.75×10⁻⁹');
  assert.equal(formatSci(1500), '1.5×10³');
  assert.equal(formatSci(-0.000212), '−2.12×10⁻⁴');
  assert.equal(formatSci(9.996e-8), '1×10⁻⁷');
  assert.equal(formatSci(0), '0'); // not 0×10⁰
  assert.equal(formatSci(Infinity), 'Infinity');
});

test('article picks "an" for numbers read with a vowel sound', async () => {
  const { article } = await import('../js/answer.js');
  for (const n of ['8', '80', '8.20 kΩ', '820', '11.0 V', '18', '11000', 8]) assert.equal(article(n), 'an', String(n));
  for (const n of ['1', '50', '110', '180', '1.5', '100', '5', 1100]) assert.equal(article(n), 'a', String(n));
});

test('minus and paren write negatives for worked lines', async () => {
  const { minus, paren } = await import('../js/answer.js');
  assert.equal(minus(-2), '−2');
  assert.equal(minus(2.5), '2.5');
  assert.equal(paren(-0.5), '(−0.5)');
  assert.equal(paren(3), '3');
  assert.equal(paren('−4.19'), '(−4.19)'); // already formatted
  assert.equal(paren('-1'), '(−1)');
});
