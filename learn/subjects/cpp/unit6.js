// C++ Unit 6: structs; classes with private data and member functions; constructors. As in
// units 1–5, every program shown is compiled with g++ (-Wall -Wextra, no warnings) and run by
// the content tests, and each trace was recorded with gdb and is compared with gdb again,
// frame by frame. An object shows in the Variables table as gdb prints it, member by member,
// and a member function's this shows the object it works on (→ pack).
import { pick } from '../../js/random.js';
import { traceSim } from '../../js/program.js';

const TC = 'Downey, Think C++ (version 1.1.2)';
const URL = 'https://greenteapress.com/thinkcpp/thinkCScpp.pdf';
const CPPREF = 'cppreference.com, C++ language reference';
const CPPREF_URL = 'https://en.cppreference.com/w/cpp/language/';
const cpp = (src) => ({ lang: 'cpp', src });
const EXACT = { relTol: 0, absTol: 1e-9 }; // a printed number is exact
// A whole program: iostream, then the types (and any functions), then main with the body (indented 2).
const program = (types, body) => `#include <iostream>\nusing namespace std;\n\n${types}\nint main() {\n${body.replace(/^/gm, '  ')}\n  return 0;\n}\n`;
const fr = (line, vars, out = '') => ({ line, vars, out });
const minus = (n) => String(n).replace('-', '−'); // a negative number in lesson text

// A double as cout prints it by default: 6 significant figures, no trailing zeros.
export const cppDouble = (x) => String(Number(x.toPrecision(6)));
// What a Battery reads after these calls, from 0: charge caps at 100, use stops at 0.
export function batteryLevel(ops) {
  let percent = 0;
  for (const [op, p] of ops) percent = op === 'charge' ? Math.min(percent + p, 100) : Math.max(percent - p, 0);
  return percent;
}
// What Led::millivolts() returns for a duty (percent) given to its constructor, which caps it at 100.
export const ledMillivolts = (duty) => Math.trunc((3300 * Math.min(duty, 100)) / 100);
// What Divider::out(vin) returns for Divider d(r1, r2).
export const dividerOut = (vin, r1, r2) => (vin * r2) / (r1 + r2);

// ---------- Lesson 1: structs ----------

const READING = 'struct Reading {\n  int channel;\n  double volts;\n};\n';
const copySrc = program(READING, 'Reading a = {2, 1.5};\nReading b = a;\nb.volts = 4.75;\nb.channel = 5;\ncout << a.volts << " " << b.volts << endl;');
// Recorded with gdb. Lines: 10 a, 11 b = a, 12 b.volts, 13 b.channel, 14 cout, 15 return 0.
const A = { a: '{channel = 2, volts = 1.5}' };
const copyFrames = [
  fr(10, {}),
  fr(11, A),
  fr(12, { ...A, b: '{channel = 2, volts = 1.5}' }),
  fr(13, { ...A, b: '{channel = 2, volts = 4.75}' }),
  fr(14, { ...A, b: '{channel = 5, volts = 4.75}' }),
  fr(15, { ...A, b: '{channel = 5, volts = 4.75}' }, '1.5 4.75\n'),
  fr(null, { ...A, b: '{channel = 5, volts = 4.75}' }, '1.5 4.75\n'),
];

const CHANNEL = 'struct Channel {\n  int gain;\n  int offset;\n};\n';
const SAMPLE = 'struct Sample {\n  int channel;\n  int millivolts;\n};\n';
// calibrate takes the sample by value or by reference; only by reference does main's change.
function calProgram(c) {
  const param = c.ref ? 'Sample& s' : 'Sample s';
  const src = program(`${SAMPLE}\nvoid calibrate(${param}, int offset) {\n  s.millivolts = s.millivolts + offset;\n}\n`,
    `Sample probe = {4, 1200};\ncalibrate(probe, ${c.offset});\ncout << probe.millivolts << endl;`);
  return { lang: 'cpp', src, line: null, out: `${c.ref ? 1200 + c.offset : 1200}\n` };
}
const calSim = {
  kind: 'program',
  controls: [
    { type: 'toggle', id: 'ref', label: 'pass by reference (&)', value: false },
    { id: 'offset', label: 'offset (mV)', min: -300, max: 300, step: 50, value: 150 },
  ],
  compute: (c) => calProgram(c),
};
export const CAL_TASKS = [1050, 1450, 950];

const structs = {
  id: 'cpp-u6-l1',
  title: 'Structs',
  sources: [
    { title: TC, where: 'ch. 8, §8.1 “Compound values”, §8.2 “Point objects”, §8.3 “Accessing instance variables” and §8.4 “Operations on structures”', url: URL },
    { title: TC, where: 'ch. 8, §8.5 “Structures as parameters”, §8.6 “Call by value” and §8.7 “Call by reference”', url: URL },
    { title: CPPREF, where: '“Aggregate initialization”: the braces initialize the members in the order the class declares them', url: `${CPPREF_URL}aggregate_initialization` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>struct</b> bundles several values into one new type. Each value is a <b>member</b>, with its own name and type. The definition goes above main and ends with <code>};</code>. A variable of the new type holds all its members together, and a dot reaches one of them: <code>r.volts</code> is the volts member of r. Braces fill the members in the order the struct declares them, so <code>{3, 1.25}</code> gives channel 3 and volts 1.25.',
      listing: cpp(program(READING, 'Reading r = {3, 1.25};\nr.volts = r.volts * 2;\ncout << "ch" << r.channel << ": " << r.volts << endl;  // ch3: 2.5')),
    },
    {
      type: 'sim',
      text: 'b starts as a copy of a. Step through until b’s channel changes, and keep an eye on a.',
      sim: traceSim({ lang: 'cpp', src: copySrc, frames: copyFrames }),
      goal: {
        check: (s) => s.vars.b === '{channel = 5, volts = 4.75}',
        done: '<code>Reading b = a;</code> copied every member of a into b. From then on they are two separate variables: b’s new volts and channel left a at channel 2 and volts 1.5, so the program prints 1.5 4.75. The Variables table shows a struct the way the debugger gdb prints it, member by member.',
      },
    },
    {
      type: 'choice',
      text: 'What happens when you compile this?',
      listing: { ...cpp(program(READING.replace('};', '}'), 'Reading r = {3, 1.25};\ncout << r.volts << endl;')), compiles: false },
      options: [
        'It doesn’t compile: the struct definition needs a semicolon after its closing brace',
        'It prints 1.25',
        'It prints 3',
        'It prints 3 1.25',
      ],
      answer: 0,
      hint: 'Look closely at the end of the struct definition.',
      why: 'A struct definition ends with a semicolon: <code>};</code>. Without it, the compiler reads straight on into <code>int main()</code> and stops with an error. It’s an easy one to miss, because a function’s closing brace needs no semicolon.',
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => ({ g: pick(rng, [2, 3, 5]), o: pick(rng, [10, 25, 40]), r: pick(rng, [12, 30, 47]) }),
      text: 'What does this program print?',
      listing: (v) => cpp(program(CHANNEL, `Channel c = {${v.g}, ${v.o}};\nint raw = ${v.r};\ncout << raw * c.gain + c.offset << endl;`)),
      unit: '',
      tol: EXACT,
      answer: (v) => v.r * v.g + v.o,
      hint: 'The braces fill the members in the order the struct lists them.',
      solution: (v) => [`The braces give gain ${v.g} and offset ${v.o}, in the struct’s order.`, `${v.r} × ${v.g} + ${v.o} = <b>${v.r * v.g + v.o}</b>.`],
    },
    {
      type: 'explain',
      text: 'A struct goes in and out of functions like any other type, by the rules of Unit 3. Passed by value, the function gets a <b>copy</b> of the whole struct, so its changes stay inside the function. Passed by reference, <code>Reading&amp; r</code>, the function works on the caller’s struct itself. And <code>const Reading&amp;</code> lets a function read a struct without copying it and without being able to change it.',
      listing: cpp(program(`${READING}\nvoid scale(Reading& r, double k) {\n  r.volts = r.volts * k;\n}\n\ndouble total(const Reading& a, const Reading& b) {\n  return a.volts + b.volts;\n}\n`, 'Reading x = {1, 0.5};\nReading y = {2, 1.25};\nscale(y, 2);\ncout << total(x, y) << endl;  // 0.5 + 2.5 = 3')),
    },
    {
      type: 'sim',
      text: 'calibrate adds an offset to a sample. Make the change reach <code>probe</code> in main, so the program prints something other than 1200.',
      sim: calSim,
      goal: {
        check: (s) => s.out !== '1200\n',
        done: 'Passed by value, calibrate changed its own copy, s, and the copy was gone once the function returned, so probe kept 1200. With <code>Sample&amp; s</code>, s <i>is</i> probe, and the offset lands.',
      },
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, CAL_TASKS) }),
      text: (v) => `Set the controls so the program prints <b>${v.t}</b>, then press Check.`,
      sim: calSim,
      goal: { check: (s, c, v) => s.out === `${v.t}\n` },
      hint: 'Only a reference lets calibrate change probe. The offset is then the target minus 1200.',
      solution: (v) => [`${v.t} − 1200 = ${minus(v.t - 1200)} mV.`, `Turn on <b>pass by reference</b> and set the <b>offset to ${minus(v.t - 1200)}</b>.`],
    },
  ],
};

// ---------- Lesson 2: classes and member functions ----------

const CHARGE = '  void charge(int p) {\n    percent += p;\n    if (percent > 100) {\n      percent = 100;\n    }\n  }\n';
const USE = '  void use(int p) {\n    percent -= p;\n    if (percent < 0) {\n      percent = 0;\n    }\n  }\n';
const LEVEL = '  int level() const {\n    return percent;\n  }\n';
const battery = (methods, label = 'public') => `class Battery {\n  int percent = 0;\n\n${label}:\n${methods}};\n`;
const BATTERY = battery(CHARGE + LEVEL);
const BATTERY_FULL = battery(CHARGE + USE + LEVEL);
const packSrc = program(BATTERY, 'Battery pack;\npack.charge(70);\npack.charge(50);\ncout << pack.level() << endl;');
// Recorded with gdb. Lines: 20 pack, 21 and 22 the charges (9–11 inside charge), 23 cout
// (15 inside level), 24 return 0.
const inCharge = (pack, p) => ({ pack, 'this (in Battery::charge)': '→ pack', 'p (in Battery::charge)': p });
const packFrames = [
  fr(20, {}),
  fr(21, { pack: '{percent = 0}' }),
  fr(9, inCharge('{percent = 0}', '70')),
  fr(10, inCharge('{percent = 70}', '70')),
  fr(22, { pack: '{percent = 70}' }),
  fr(9, inCharge('{percent = 70}', '50')),
  fr(10, inCharge('{percent = 120}', '50')),
  fr(11, inCharge('{percent = 120}', '50')),
  fr(23, { pack: '{percent = 100}' }),
  fr(15, { pack: '{percent = 100}', 'this (in Battery::level)': '→ pack' }),
  fr(24, { pack: '{percent = 100}' }, '100\n'),
  fr(null, { pack: '{percent = 100}' }, '100\n'),
];

// The battery sim: it starts at 60, then charge(c) and use(u).
const batteryOps = (c) => [['charge', 60], ['charge', c.c], ['use', c.u]];
function batteryProgram(c) {
  const src = program(BATTERY_FULL, `Battery pack;\npack.charge(60);\npack.charge(${c.c});\npack.use(${c.u});\ncout << pack.level() << endl;`);
  return { lang: 'cpp', src, line: null, out: `${batteryLevel(batteryOps(c))}\n` };
}
const batterySim = {
  kind: 'program',
  controls: [
    { id: 'c', label: 'charge', min: 0, max: 100, step: 10, value: 20 },
    { id: 'u', label: 'use', min: 0, max: 100, step: 10, value: 30 },
  ],
  compute: (c) => batteryProgram(c),
};
export const BATTERY_TASKS = [100, 20, 70];
function batterySolution(t) {
  if (t === 100) return ['The battery starts at 60, so charging 40 or more fills it, and charge caps it at 100.', 'Set <b>charge to 40</b> or more and <b>use to 0</b>.'];
  if (t > 60) return [`From 60, the battery needs ${t - 60} more.`, `Set <b>charge to ${t - 60}</b> and <b>use to 0</b>.`];
  return [`From 60, the battery has to lose ${60 - t}.`, `Set <b>charge to 0</b> and <b>use to ${60 - t}</b>.`];
}

const classes = {
  id: 'cpp-u6-l2',
  title: 'Classes & member functions',
  sources: [
    { title: TC, where: 'ch. 11, §11.1 “Objects and functions”, §11.3 “Implicit variable access” and §11.5 “Yet another example” (a const member function)', url: URL },
    { title: TC, where: 'ch. 14, §14.1 “Private data and classes” and §14.2 “What is a class?”', url: URL },
    { title: CPPREF, where: '“Access specifiers”: a class’s members are private by default, a struct’s public', url: `${CPPREF_URL}access` },
    { title: CPPREF, where: '“The this pointer”: a member’s name inside a member function means this->member', url: `${CPPREF_URL}this` },
    { title: CPPREF, where: '“Non-static data members”: a default member initializer, as in int percent = 0;', url: `${CPPREF_URL}data_members` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>class</b> keeps data together with the functions that work on it, its <b>member functions</b>. Members under <code>private:</code> can be used only by the class’s own member functions; members under <code>public:</code> are what the rest of the program uses. The keywords <code>class</code> and <code>struct</code> differ only in how they start: a class’s members are private until a label says otherwise, a struct’s public. You call a member function on an object with a dot, <code>pack.charge(30)</code>, and inside it <code>percent</code> means that object’s percent. <code>int percent = 0;</code> gives every new Battery its starting value.',
      listing: cpp(program(BATTERY, 'Battery pack;\npack.charge(30);\ncout << pack.level() << endl;  // 30')),
    },
    {
      type: 'sim',
      text: 'Step through. <code>this</code> shows which object a member function is working on. Step until pack’s percent goes over 100.',
      sim: traceSim({ lang: 'cpp', src: packSrc, frames: packFrames }),
      goal: {
        check: (s) => s.vars.pack === '{percent = 120}',
        done: 'The second charge took percent to 120 for a moment; then the if on line 10 brings it back to 100. Since percent is private, only charge can change it, so a Battery never ends up over 100. All along, <code>this</code> points to pack: it’s the object the call works on.',
      },
    },
    {
      type: 'choice',
      text: 'What happens when you compile this?',
      listing: { ...cpp(program(BATTERY, 'Battery pack;\npack.percent = 250;\ncout << pack.level() << endl;')), compiles: false },
      options: [
        'It doesn’t compile: percent is private, so main can’t use it',
        'It prints 250',
        'It prints 100, because the class caps the charge',
        'It prints 0, because main’s change is ignored',
      ],
      answer: 0,
      hint: 'Where is percent declared: above or below public:?',
      why: 'percent comes before the <code>public:</code> label, so it’s private: only Battery’s own member functions may touch it, and the compiler stops at <code>pack.percent = 250;</code>. That’s the point of private data: the class can promise that every Battery stays between 0 and 100, because nothing else can write to percent.',
    },
    {
      type: 'explain',
      text: 'Every object has its own copy of the data members: two Batteries, two percents. A member function knows which one to use through <code>this</code>, a pointer to the object it was called on; <code>percent</code> inside it is short for <code>this-&gt;percent</code>. A <code>const</code> after the parameter list, as in <code>level() const</code>, promises that the function won’t change the object, and the compiler holds it to that. Here the class gains <code>use</code>, which stops at 0.',
      listing: cpp(program(BATTERY_FULL, 'Battery a;\nBattery b;\na.charge(80);\nb.charge(45);\na.use(50);\ncout << a.level() << " " << b.level() << endl;  // 30 45')),
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => ({ a: pick(rng, [40, 55, 65]), b: pick(rng, [20, 35]), c: pick(rng, [30, 50, 60]) }),
      text: 'What does this program print? Battery is the class from the start of this lesson.',
      listing: (v) => cpp(program(BATTERY, `Battery x;\nBattery y;\nx.charge(${v.a});\ny.charge(${v.b});\nx.charge(${v.c});\ncout << x.level() + y.level() << endl;`)),
      unit: '',
      tol: EXACT,
      answer: (v) => batteryLevel([['charge', v.a], ['charge', v.c]]) + v.b,
      hint: 'x and y each have their own percent. Remember the cap at 100.',
      solution: (v) => {
        const x = batteryLevel([['charge', v.a], ['charge', v.c]]);
        return [`x: ${v.a} + ${v.c} = ${v.a + v.c}${v.a + v.c > 100 ? ', capped at 100' : ''}.`, `y: ${v.b}.`, `${x} + ${v.b} = <b>${x + v.b}</b>.`];
      },
    },
    {
      type: 'sim',
      text: 'The battery is charged to 60, then the sliders charge and use it. Drain it completely: make the program print <b>0</b>.',
      sim: batterySim,
      goal: {
        check: (s) => s.out === '0\n',
        done: 'use took more than the battery held, and its if stopped percent at 0 instead of letting it go negative. Between charge’s cap and use’s floor, the class keeps every Battery between 0 and 100, whatever main asks of it.',
      },
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, BATTERY_TASKS) }),
      text: (v) => `Set the sliders so the program prints <b>${v.t}</b>, then press Check.`,
      sim: batterySim,
      goal: { check: (s, c, v) => s.out === `${v.t}\n` },
      hint: 'The battery starts at 60. charge adds, up to 100; use takes away, down to 0.',
      solution: (v) => batterySolution(v.t),
    },
    {
      type: 'text',
      text: 'Fill in the label so main may call charge and level, and the program prints <b>45</b>.',
      listing: cpp(program(battery(CHARGE + LEVEL, '___'), 'Battery pack;\npack.charge(45);\ncout << pack.level() << endl;')),
      accept: ['public'],
      caseSensitive: true,
      expect: '45',
      hint: 'Which label opens a class up to the rest of the program?',
      why: '<code>public:</code> makes everything after it usable from outside the class, so main can call <code>pack.charge(45)</code> and <code>pack.level()</code>. percent, above the label, stays private.',
    },
  ],
};

// ---------- Lesson 3: constructors ----------

const LED_TWO = '  Led(int p, int d) : pin(p), duty(d) {\n    if (duty > 100) {\n      duty = 100;\n    }\n  }\n';
const LED_ONE = '  Led(int p) : pin(p), duty(0) {\n  }\n';
const LED_NONE = '  Led() : pin(0), duty(0) {\n  }\n';
const MILLIVOLTS = '  int millivolts() const {  // the average on a 3300 mV pin\n    return 3300 * duty / 100;\n  }\n';
const led = (ctors) => `class Led {\n  int pin;\n  int duty;  // percent of the time on\n\npublic:\n${ctors}${MILLIVOLTS}};\n`;
const LED = led(LED_TWO + LED_ONE);
const ledSrc = program(LED, 'Led status(13, 120);\nLed power(9);\ncout << status.millivolts() << " " << power.millivolts() << endl;');
// Recorded with gdb. Lines: 22 status (10–11 inside its constructor), 23 power (its
// constructor's body is empty, so nothing to stop on), 24 cout (17 inside millivolts, once
// for each LED), 25 return 0.
const building = { 'this (in Led::Led)': '→ status (being built)', 'p (in Led::Led)': '13', 'd (in Led::Led)': '120' };
const S = { status: '{pin = 13, duty = 100}' };
const SP = { ...S, power: '{pin = 9, duty = 0}' };
const ledFrames = [
  fr(22, {}),
  fr(10, building),
  fr(11, building),
  fr(23, S),
  fr(24, SP),
  fr(17, { ...SP, 'this (in Led::millivolts)': '→ status' }),
  fr(17, { ...SP, 'this (in Led::millivolts)': '→ power' }, '3300 '),
  fr(25, SP, '3300 0\n'),
  fr(null, SP, '3300 0\n'),
];

const DIVIDER = 'class Divider {\n  int top;\n  int bottom;\n\npublic:\n  Divider(int r1, int r2) : top(r1), bottom(r2) {\n  }\n  double out(double vin) const {\n    return vin * bottom / (top + bottom);\n  }\n};\n';
const DIVIDERS = [
  { vin: 12, r1: 2000, r2: 1000 },
  { vin: 9, r1: 1000, r2: 2000 },
  { vin: 10, r1: 1500, r2: 500 },
  { vin: 5, r1: 3000, r2: 2000 },
  { vin: 6, r1: 500, r2: 1500 },
];

function ledProgram(c) {
  const make = c.two ? `Led status(13, ${c.d});` : 'Led status(13);';
  return { lang: 'cpp', src: program(LED, `${make}\ncout << status.millivolts() << endl;`), line: null, out: `${c.two ? ledMillivolts(c.d) : 0}\n` };
}
const ledSim = {
  kind: 'program',
  controls: [
    { type: 'toggle', id: 'two', label: 'give a duty', value: true },
    { id: 'd', label: 'duty (%)', min: 0, max: 150, step: 10, value: 40 },
  ],
  compute: (c) => ledProgram(c),
};
export const LED_TASKS = [0, 1650, 2310];

const constructors = {
  id: 'cpp-u6-l3',
  title: 'Constructors',
  sources: [
    { title: TC, where: 'ch. 11, §11.7 “Constructors” and §11.8 “Initialize or construct?” (more than one constructor)', url: URL },
    { title: CPPREF, where: '“Constructors and member initializer lists”: members are initialized in the order the class declares them', url: `${CPPREF_URL}constructor` },
    { title: CPPREF, where: '“Default constructors”: the compiler declares one only for a class that declares no constructor', url: `${CPPREF_URL}default_constructor` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>constructor</b> sets an object up as it’s made. It has the same name as the class and no return type, and it runs by itself when you declare an object with arguments in parentheses: <code>Led status(13, 50);</code>. After the colon comes the <b>member initializer list</b>, <code>pin(p), duty(d)</code>, which gives each member its first value before the body runs. The body can then check those values: here it caps the duty, the percent of the time the LED is on, at 100.',
      listing: cpp(program(led(LED_TWO), 'Led status(13, 50);\ncout << status.millivolts() << endl;  // 1650')),
    },
    {
      type: 'sim',
      text: 'This Led class has two constructors. Step through until status exists, and watch <code>this</code> while its constructor runs.',
      sim: traceSim({ lang: 'cpp', src: ledSrc, frames: ledFrames }),
      goal: {
        check: (s) => s.vars.status !== undefined,
        done: 'While the constructor ran, status was still being built, and <code>this</code> pointed to it. The initializer list set duty to 120, the body cut it to 100, and only then did status exist. Step on: <code>Led power(9);</code> uses the one-argument constructor, whose body is empty, so there is no line inside it to stop on.',
      },
    },
    {
      type: 'choice',
      text: 'With this class, which constructor does <code>Led power(9);</code> run?',
      options: [
        'Led(int p): one int argument matches it, and it sets duty to 0',
        'Led(int p, int d), with d left at 0',
        'Both, the one-argument one first',
        'Neither: an object made with one argument skips the constructors',
      ],
      answer: 0,
      hint: 'Count the arguments, and compare them with each constructor’s parameters.',
      why: 'A class can have several constructors as long as their parameter lists differ. The compiler picks the one whose parameters match the arguments: one int, so <code>Led(int p)</code>, which sets pin to 9 and duty to 0. C++ fills in a missing argument only when the constructor declares a default value for it, and this one doesn’t.',
    },
    {
      type: 'numeric',
      asks: 'output',
      gen: (rng) => pick(rng, DIVIDERS),
      text: 'What does this program print?',
      listing: (v) => cpp(program(DIVIDER, `Divider d(${v.r1}, ${v.r2});\ncout << d.out(${v.vin}) << endl;`)),
      unit: '',
      tol: EXACT,
      answer: (v) => dividerOut(v.vin, v.r1, v.r2),
      hint: 'The constructor stores its first argument in top and its second in bottom.',
      solution: (v) => [`d gets top = ${v.r1} and bottom = ${v.r2}.`, `out(${v.vin}) = ${v.vin} × ${v.r2} / (${v.r1} + ${v.r2}) = <b>${cppDouble(dividerOut(v.vin, v.r1, v.r2))}</b>.`],
    },
    {
      type: 'choice',
      text: 'Here Led has only its two-argument constructor. What happens when you compile this?',
      listing: { ...cpp(program(led(LED_TWO), 'Led spare;\ncout << spare.millivolts() << endl;')), compiles: false },
      options: [
        'It doesn’t compile: Led has a constructor, but none that takes no arguments',
        'spare gets pin 0 and duty 0, so it prints 0',
        'spare’s members hold whatever was in memory before',
        'It compiles, then stops with an error when it runs',
      ],
      answer: 0,
      hint: 'Which constructor could <code>Led spare;</code> use?',
      why: 'A class that declares no constructor gets a no-argument one from the compiler, which is why <code>Battery pack;</code> worked in the last lesson. Led declares <code>Led(int p, int d)</code>, so the compiler adds none, and <code>Led spare;</code> has nothing to call: the compiler stops with an error.',
    },
    {
      type: 'explain',
      text: 'To make <code>Led spare;</code> work, give the class a constructor that takes no arguments, a <b>default constructor</b>. One more rule: members get their first values in the order the class <b>declares</b> them, whatever order the initializer list is written in. Keep the two orders the same: with <code>-Wall</code> on, g++ warns when they differ.',
      listing: cpp(program(led(LED_NONE + LED_TWO), 'Led spare;\nLed status(13, 50);\ncout << spare.millivolts() << " " << status.millivolts() << endl;  // 0 1650')),
    },
    {
      type: 'sim',
      text: 'Make status with one argument or two. Turn the LED fully on: make the program print <b>3300</b>.',
      sim: ledSim,
      goal: {
        check: (s) => s.out === '3300\n',
        done: 'Any duty from 100 up prints 3300: the constructor caps duty at 100 before anything else can use it. However a Led is made, its duty starts between 0 and 100.',
      },
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, LED_TASKS) }),
      text: (v) => `Set the controls so the program prints <b>${v.t}</b>, then press Check.`,
      sim: ledSim,
      goal: { check: (s, c, v) => s.out === `${v.t}\n` },
      hint: 'millivolts gives 3300 × duty / 100. The one-argument constructor sets duty to 0.',
      solution: (v) => (v.t === 0
        ? ['0 mV needs a duty of 0.', 'Turn off <b>give a duty</b>, so the one-argument constructor sets duty to 0, or set the <b>duty to 0</b>.']
        : [`${v.t} = 3300 × duty / 100, so the duty is ${(v.t * 100) / 3300} %.`, `Leave <b>give a duty</b> on and set the <b>duty to ${(v.t * 100) / 3300}</b>.`]),
    },
    {
      type: 'text',
      text: 'Fill in the blank so the class has its constructor and the program prints <b>6</b>.',
      listing: cpp(program(DIVIDER.replace('  Divider(', '  ___('), 'Divider d(1000, 3000);\ncout << d.out(8) << endl;')),
      accept: ['Divider'],
      caseSensitive: true,
      expect: '6',
      hint: 'A constructor is named after its class.',
      why: 'A constructor has exactly the class’s name and no return type, not even void. <code>Divider d(1000, 3000);</code> calls it, and out gives 8 × 3000 / 4000 = 6.',
    },
  ],
};

export default { id: 'cpp-u6', title: 'Classes', lessons: [structs, classes, constructors] };
