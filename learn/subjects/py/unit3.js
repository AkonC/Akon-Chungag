// Python Unit 3: functions. def and return; parameters, keyword arguments and defaults;
// local variables and the call stack. As before, every program shown is run with CPython
// by the content tests, and each trace is checked line by line against sys.settrace
// (which now steps into the program's own functions: a local shows as "name (in f)").
import { pick } from '../../js/random.js';
import { traceSim } from '../../js/program.js';

const TP = 'Downey, Think Python (2nd edition)';
const tp = (n) => `https://greenteapress.com/thinkpython2/html/thinkpython2${n}.html`;
const py = (src) => ({ lang: 'python', src });
const fr = (line, vars, out = '') => ({ line, vars, out });
// How Python prints the result of a division: always a float, so 2 prints as 2.0.
const pyFloat = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));

// ---------- Lesson 1: def and return ----------

const callSrc = 'def current(v, r):\n    i = 1000 * v / r\n    return i\n\nma = current(6, 3000)\nprint(ma)';
const IN_CURRENT = { 'v (in current)': '6', 'r (in current)': '3000' };
// Recorded from CPython (the content test re-derives it with sys.settrace).
const callFrames = [
  fr(1, {}),
  fr(5, {}),
  fr(2, IN_CURRENT),
  fr(3, { ...IN_CURRENT, 'i (in current)': '2.0' }),
  fr(6, { ma: '2.0' }),
  fr(null, { ma: '2.0' }, '2.0\n'),
];

function currentProgram(c) {
  const ma = pyFloat((1000 * c.v) / c.r);
  return {
    lang: 'python',
    src: `def current(v, r):\n    return 1000 * v / r\n\nma = current(${c.v}, ${c.r})\nprint(ma)`,
    vars: { ma },
    out: `${ma}\n`,
  };
}

const l1 = {
  id: 'py-u3-l1',
  title: 'def and return',
  sources: [
    { title: TP, where: 'ch. 3, §3.4 “Adding new functions” and §3.7 “Parameters and arguments”', url: tp('004') },
    { title: TP, where: 'ch. 3, §3.10 “Fruitful functions and void functions”', url: tp('004') },
    { title: TP, where: 'ch. 6, §6.1 “Return values”', url: tp('007') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>function</b> is a named piece of program you can run whenever you need it. The <code>def</code> line gives its name and, in brackets, its <b>parameters</b>: names that take the values passed in. The indented lines under it are the <b>body</b>. Running <code>def</code> only stores the function; the body runs when you <b>call</b> it, as in <code>current(9, 3000)</code>. <code>return</code> ends the call and hands a value back to the line that called it. This one gives the current through a resistor, in mA.',
      listing: py('def current(v, r):\n    return 1000 * v / r\n\nprint(current(9, 3000))'),
    },
    {
      type: 'sim',
      text: 'Step through the program one line at a time. Watch where Python goes after line 5, and what the Variables table shows while it is there.',
      sim: traceSim({ lang: 'python', src: callSrc, frames: callFrames }),
      goal: { check: (s) => s.done, done: 'Line 1 only stored the function. The call on line 5 jumped into the body with <code>v</code> = 6 and <code>r</code> = 3000, and <code>return</code> brought 2.0 back to line 5, where it was stored in <code>ma</code>. The function’s own variables were gone once it returned.' },
    },
    {
      type: 'sim',
      text: 'Now pick the arguments. Set <code>v</code> and <code>r</code> so the function returns a current of <b>2 mA</b>, and the program prints <b>2.0</b>.',
      sim: {
        kind: 'program',
        controls: [
          { id: 'v', label: 'v, the voltage (V)', min: 3, max: 12, step: 3, value: 3 },
          { id: 'r', label: 'r, the resistance (Ω)', min: 1000, max: 6000, step: 1000, value: 1000 },
        ],
        compute: (c) => currentProgram(c),
      },
      goal: { check: (s) => s.out === '2.0\n', done: 'Any pair with r = 500 × v works: 6 V and 3000 Ω, or 12 V and 6000 Ω. The same function gives the answer for every pair you pass it.' },
    },
    {
      type: 'code',
      text: 'Finish the function so it returns the power, <code>v</code> times <code>i</code> (in watts, with <code>i</code> in amps). The program should print <b>1.0</b>.',
      starter: 'def power(v, i):\n    return 0  # fix this line\n\nprint(power(5, 0.2))',
      expect: '1.0',
      solution: 'def power(v, i):\n    return v * i\n\nprint(power(5, 0.2))',
      hint: 'The body is one line: return v * i.',
      fallback: {
        type: 'text',
        text: 'Fill in the blank so the function returns the power and the program prints <b>1.0</b>.',
        listing: py('def power(v, i):\n    return ___\n\nprint(power(5, 0.2))'),
        accept: ['v * i', 'i * v', 'v*i', 'i*v'],
        caseSensitive: true,
        expect: '1.0',
        hint: 'Power is voltage times current.',
        why: '<code>return v * i</code> hands back 5 × 0.2 = 1.0 W to the call inside <code>print</code>.',
      },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'This function <i>prints</i> its answer instead of returning it. What does the program print?',
      listing: py('def double(x):\n    print(x * 2)\n\ny = double(4)\nprint(y)'),
      options: ['8\nNone', '8\n8', '8', 'None\n8'],
      answer: 0,
      hint: 'The call prints 8 on its way. But what does a function with no return statement hand back?',
      why: 'The call prints 8 itself, then gives back <code>None</code>, because the body has no <code>return</code>. So <code>y</code> is <code>None</code>, and the second print shows it. To use a function’s result later, it has to <b>return</b> it.',
    },
    {
      type: 'code',
      text: 'A board has two parts: one has 12 V across 4000 Ω, the other has 6 V across 3000 Ω. Call <code>current</code> once for each and add the results, so the program prints the total, <b>5.0</b> mA.',
      starter: 'def current(v, r):\n    return 1000 * v / r\n\ntotal = 0  # add the two currents here\nprint(total)',
      expect: '5.0',
      solution: 'def current(v, r):\n    return 1000 * v / r\n\ntotal = current(12, 4000) + current(6, 3000)\nprint(total)',
      hint: 'A call can go anywhere a value can: current(12, 4000) + current(6, 3000).',
      fallback: {
        type: 'text',
        text: 'Fill in the blank with the second call, so the program prints <b>5.0</b>.',
        listing: py('def current(v, r):\n    return 1000 * v / r\n\ntotal = current(12, 4000) + ___\nprint(total)'),
        accept: ['current(6, 3000)', 'current(6,3000)'],
        caseSensitive: true,
        expect: '5.0',
        hint: 'The second part has 6 V across 3000 Ω.',
        why: '<code>current(12, 4000)</code> returns 3.0 and <code>current(6, 3000)</code> returns 2.0, so the total is 5.0 mA.',
      },
    },
  ],
};

// ---------- Lesson 2: parameters and defaults ----------

function dividerProgram(c) {
  const r2 = c.pass ? 2000 : 1000;
  const vout = pyFloat((c.vin * r2) / (c.r1 + r2));
  const call = c.pass ? `divider(${c.vin}, ${c.r1}, r2=2000)` : `divider(${c.vin}, ${c.r1})`;
  return {
    lang: 'python',
    src: `def divider(vin, r1, r2=1000):\n    return vin * r2 / (r1 + r2)\n\nvout = ${call}\nprint(vout)`,
    vars: { vout },
    out: `${vout}\n`,
  };
}

const dividerSim = () => ({
  kind: 'program',
  controls: [
    { id: 'vin', label: 'vin (V)', min: 3, max: 18, step: 3, value: 9 },
    { id: 'r1', label: 'r1 (Ω)', min: 500, max: 3000, step: 500, value: 2000 },
    { type: 'toggle', id: 'pass', label: 'Pass r2=2000', value: false },
  ],
  compute: (c) => dividerProgram(c),
});

// The setting that prints each sim-task target, for the worked solution.
const DIVIDER_WAYS = {
  4: 'vin = 6 and r1 = 500, with r2 left at 1000: 6 × 1000 / 1500 = 4.0',
  8: 'vin = 12 and r1 = 500, with r2 left at 1000: 12 × 1000 / 1500 = 8.0',
  9: 'vin = 18 and r1 = 1000, with r2 left at 1000: 18 × 1000 / 2000 = 9.0',
};

const l2 = {
  id: 'py-u3-l2',
  title: 'Parameters and defaults',
  sources: [
    { title: TP, where: 'ch. 3, §3.7 “Parameters and arguments”', url: tp('004') },
    { title: TP, where: 'ch. 4, §4.5 “Generalization” (keyword arguments)', url: tp('005') },
    { title: TP, where: 'ch. 13, §13.5 “Optional parameters”', url: tp('014') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'Arguments are matched to parameters <b>in order</b> unless you name them. A <b>keyword argument</b>, written <code>name=value</code>, goes to the parameter with that name, so keyword arguments can come in any order (after any plain ones). A parameter can also have a <b>default value</b> in the <code>def</code> line, like <code>r2=1000</code> here: a call that leaves it out gets the default. This function gives the output of a voltage divider.',
      listing: py('def divider(vin, r1, r2=1000):\n    return vin * r2 / (r1 + r2)\n\nprint(divider(12, 1000))\nprint(divider(12, 1000, 3000))\nprint(divider(12, r2=3000, r1=1000))'),
    },
    {
      type: 'sim',
      text: 'Set the arguments. With the switch off, the call leaves <code>r2</code> out, so it is 1000. With it on, the call passes <code>r2=2000</code>. Make the divider print <b>6.0</b>.',
      sim: dividerSim(),
      goal: { check: (s) => s.out === '6.0\n', done: 'For example 12 V with r1 = 1000 and the default r2, or 9 V with r1 = 1000 and r2=2000. Passing <code>r2</code> overrides the default for that one call only.' },
    },
    {
      type: 'code',
      text: 'An LED blinks <code>n</code> times, on for <code>delay</code> seconds and off for <code>delay</code> seconds each time. Both calls below should work: give <code>delay</code> a default of <b>0.5</b>. The program should print <b>4.0</b> and then <b>2.0</b>.',
      starter: 'def blink_time(n, delay):\n    return 2 * n * delay\n\nprint(blink_time(4))\nprint(blink_time(4, 0.25))',
      expect: '4.0\n2.0',
      solution: 'def blink_time(n, delay=0.5):\n    return 2 * n * delay\n\nprint(blink_time(4))\nprint(blink_time(4, 0.25))',
      hint: 'The default goes in the def line: delay=0.5.',
      fallback: {
        type: 'text',
        text: 'Fill in the blank so <code>delay</code> defaults to 0.5, and the program prints <b>4.0</b> then <b>2.0</b>.',
        listing: py('def blink_time(n, delay___):\n    return 2 * n * delay\n\nprint(blink_time(4))\nprint(blink_time(4, 0.25))'),
        accept: ['=0.5', '= 0.5', '=.5'],
        caseSensitive: true,
        expect: '4.0\n2.0',
        hint: 'A default value is written with = after the parameter’s name.',
        why: 'With <code>delay=0.5</code>, the first call uses the default: 2 × 4 × 0.5 = 4.0 s. The second passes 0.25, so it gets 2.0 s.',
      },
    },
    {
      type: 'choice',
      text: 'Python won’t run this. Why?',
      listing: { lang: 'python', src: 'def rc_time(r=1000, c):\n    return r * c', raises: 'SyntaxError' },
      options: [
        'A parameter with no default can’t come after one that has a default',
        'A default value can’t be a number',
        'A function needs at least three parameters',
        'Parameters can’t be one letter long',
      ],
      answer: 0,
      hint: 'Think about a call like rc_time(0.001): which parameter would the one argument go to?',
      why: 'Plain arguments fill the parameters in order, so the ones with defaults must come last, or Python couldn’t tell which ones a short call leaves out. <code>def rc_time(c, r=1000):</code> works.',
    },
    {
      type: 'text',
      text: 'Keyword arguments can come in any order. Fill in the blank so this prints <b>8.0</b>.',
      listing: py('def divider(vin, r1, r2=1000):\n    return vin * r2 / (r1 + r2)\n\nprint(divider(r2=4000, r1=1000, vin=___))'),
      accept: ['10', '10.0'],
      caseSensitive: true,
      expect: '8.0',
      hint: 'vout = vin × 4000 / 5000, so vin is 8.0 × 5000 / 4000.',
      why: 'All three arguments are named, so the order doesn’t matter: 10 × 4000 / (1000 + 4000) = 8.0.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, [4, 8, 9]) }),
      text: (v) => `Set the arguments so the divider prints <b>${v.t}.0</b>. Then press Check.`,
      sim: dividerSim(),
      goal: { check: (s, c, v) => s.out === `${v.t}.0\n` },
      hint: 'With the default r2 = 1000, vout = vin × 1000 / (r1 + 1000). Passing r2=2000 gives vin a bigger share.',
      solution: (v) => ['vout = vin × r2 / (r1 + r2)', `one way: ${DIVIDER_WAYS[v.t]}`],
    },
  ],
};

// ---------- Lesson 3: scope ----------

const scopeSrc = 'count = 0\n\ndef press():\n    count = 5\n    return count\n\nn = press()\nprint(count, n)';
const scopeFrames = [
  fr(1, {}),
  fr(3, { count: '0' }),
  fr(7, { count: '0' }),
  fr(4, { count: '0' }),
  fr(5, { count: '0', 'count (in press)': '5' }),
  fr(8, { count: '0', n: '5' }),
  fr(null, { count: '0', n: '5' }, '0 5\n'),
];

const stackSrc = 'def current(v, r):\n    i = 1000 * v / r\n    return i\n\ndef total(v, r1, r2):\n    a = current(v, r1)\n    b = current(v, r2)\n    return a + b\n\nprint(total(6, 2000, 1500))';
const IN_TOTAL = { 'v (in total)': '6', 'r1 (in total)': '2000', 'r2 (in total)': '1500' };
const A = { ...IN_TOTAL, 'a (in total)': '3.0' };
const stackFrames = [
  fr(1, {}),
  fr(5, {}),
  fr(10, {}),
  fr(6, IN_TOTAL),
  fr(2, { ...IN_TOTAL, 'v (in current)': '6', 'r (in current)': '2000' }),
  fr(3, { ...IN_TOTAL, 'v (in current)': '6', 'r (in current)': '2000', 'i (in current)': '3.0' }),
  fr(7, A),
  fr(2, { ...A, 'v (in current)': '6', 'r (in current)': '1500' }),
  fr(3, { ...A, 'v (in current)': '6', 'r (in current)': '1500', 'i (in current)': '4.0' }),
  fr(8, { ...A, 'b (in total)': '4.0' }),
  fr(null, {}, '7.0\n'),
];

const l3 = {
  id: 'py-u3-l3',
  title: 'Scope',
  sources: [
    { title: TP, where: 'ch. 3, §3.8 “Variables and parameters are local” and §3.9 “Stack diagrams”', url: tp('004') },
    { title: TP, where: 'ch. 11, §11.7 “Global variables”', url: tp('012') },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A variable made inside a function is <b>local</b>: it exists only while that call runs, and the rest of the program can’t see it. Parameters are local too. A variable made outside every function is <b>global</b>. A function can <i>read</i> a global, but assigning to a name inside a function makes a new local one, even if a global has the same name. In the Variables table, a local shows which function it belongs to, as in <code>count (in press)</code>.',
    },
    {
      type: 'sim',
      text: 'There are two variables called <code>count</code> here. Step through until the table shows both of them, holding different values.',
      sim: traceSim({ lang: 'python', src: scopeSrc, frames: scopeFrames }),
      goal: {
        check: (s) => s.vars['count (in press)'] !== undefined && s.vars['count (in press)'] !== s.vars.count,
        done: 'Line 4 made a new local <code>count</code> inside <code>press</code>. The global <code>count</code> is still 0, and the local one vanishes when the call returns. That’s why the program prints <b>0 5</b>.',
      },
    },
    {
      type: 'choice',
      asks: 'output',
      text: 'What does this program print?',
      listing: py('v = 5\n\ndef boost():\n    v = 12\n    return v * 2\n\nprint(boost(), v)'),
      options: ['24 5', '24 12', '10 5', '24 24'],
      answer: 0,
      hint: 'Which v does line 4 set: the global one or a new local one?',
      why: 'Inside <code>boost</code>, <code>v = 12</code> makes a local <code>v</code>, so the call returns 24. The global <code>v</code> was never changed and is still 5.',
    },
    {
      type: 'choice',
      text: 'What happens when this program runs?',
      listing: { lang: 'python', src: 'total = 10\n\ndef add_reading(x):\n    total = total + x\n    return total\n\nprint(add_reading(3))', raises: 'UnboundLocalError' },
      options: ['It stops with an UnboundLocalError', 'It prints 13', 'It prints 3', 'It prints 10'],
      answer: 0,
      hint: 'Line 4 assigns to total, so total is local everywhere in this function. Does the local one have a value yet when the right-hand side is worked out?',
      why: 'Because the function assigns to <code>total</code>, Python treats <code>total</code> as local in the whole body. The right-hand side reads that local before it has a value, so Python stops with an <code>UnboundLocalError</code>. Writing <code>global total</code> first would make it use the global, but passing the value in and returning the result is clearer.',
    },
    {
      type: 'code',
      text: 'Fix the function: pass the running total in as a parameter and <b>return</b> the new total, instead of touching the global. The program should print <b>13</b>.',
      starter: 'def add_reading(x):\n    total = total + x\n    return total\n\ntotal = 10\ntotal = add_reading(3)\nprint(total)',
      expect: '13',
      solution: 'def add_reading(total, x):\n    return total + x\n\ntotal = 10\ntotal = add_reading(total, 3)\nprint(total)',
      hint: 'def add_reading(total, x): then call it as add_reading(total, 3).',
      fallback: {
        type: 'text',
        text: 'The function now takes the total as a parameter. Fill in the blank so the program prints <b>13</b>.',
        listing: py('def add_reading(total, x):\n    return total + x\n\ntotal = 10\ntotal = add_reading(___, 3)\nprint(total)'),
        accept: ['total', '10'],
        caseSensitive: true,
        expect: '13',
        hint: 'Pass the running total in, as the first argument.',
        why: '<code>add_reading(total, 3)</code> gets 10 and 3, returns 13, and the main program stores it back in <code>total</code>.',
      },
    },
    {
      type: 'explain',
      text: 'When one function calls another, both calls are under way at once: <code>total</code> waits at its line while <code>current</code> runs. Each call gets its own <b>frame</b> holding its own locals, so the two <code>v</code>s below never clash. The frames form a <b>stack</b>: the newest call is on top, and its frame goes away when it returns.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ r: pick(rng, [2000, 1500]) }),
      text: (v) => `<code>total</code> adds the currents of two resistors in parallel across 6 V. Step through until <code>current</code> has just worked out <code>i</code> for the <b>${v.r} Ω</b> resistor. Then press Check.`,
      sim: traceSim({ lang: 'python', src: stackSrc, frames: stackFrames }),
      goal: { check: (s, c, v) => s.vars['r (in current)'] === String(v.r) && s.vars['i (in current)'] !== undefined },
      hint: 'current runs twice, once per resistor. Watch r (in current) to see which call is running.',
      solution: (v) => [
        `${v.r === 2000 ? 'the first' : 'the second'} call, current(v, ${v.r === 2000 ? 'r1' : 'r2'}), has r = ${v.r}`,
        `stop after line 2 of that call, when i (in current) shows ${v.r === 2000 ? '3.0' : '4.0'}`,
      ],
    },
  ],
};

export default { id: 'py-u3', title: 'Functions', lessons: [l1, l2, l3] };
