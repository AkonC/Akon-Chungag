// Embedded Systems, Unit 1: logic levels on a pin; a GPIO output driving an LED; reading a
// button with a pull-up resistor. The numbers are the TM4C123's, as the book gives them.
import { formatSI as fmt } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const BOOK = 'Valvano & Yerraballi, Embedded Systems: Introduction to Arm Cortex-M Microcontrollers';
const BOOK_URL = 'https://users.ece.utexas.edu/~valvano/Volume1/E-Book/';

const VDD = 3.3, VIL = 1.3, VIH = 2.0, VOL = 0.4, VOH = 2.4;
const r2 = (x) => Math.round(x * 100) / 100; // slider values like 1.3000000000000003 → 1.3
// What an input pin makes of a voltage: 0, 1, or NaN when it isn't defined.
const reads = (v) => (r2(v) <= VIL ? 0 : r2(v) >= VIH ? 1 : NaN);

// ---- Lesson 1: logic levels ----
function levelsScene(v, { marker = true } = {}) {
  const zone = (x0, y0, y1, tone, text) => [
    { type: 'rect', from: [x0, y0], to: [x0 + 2, y1], tone },
    { type: 'text', at: [x0 + 1, (y0 + y1) / 2 - 0.08], text, anchor: 'middle' },
  ];
  const tick = (x, y, anchor) => ({ type: 'text', at: [x, y - 0.08], text: `${y} V`, anchor, tone: 'muted' });
  const shapes = [
    { type: 'text', at: [2.2, 3.62], text: 'Input reads', anchor: 'middle', tone: 'muted' },
    { type: 'text', at: [7.2, 3.62], text: 'Output sends', anchor: 'middle', tone: 'muted' },
    ...zone(1.2, 0, VIL, 'muted', 'LOW'), ...zone(1.2, VIL, VIH, 'amber', '?'), ...zone(1.2, VIH, VDD, 'accent', 'HIGH'),
    ...zone(6.2, 0, VOL, 'muted', 'LOW'), ...zone(6.2, VOH, VDD, 'accent', 'HIGH'),
    { type: 'polyline', points: [[6.2, VOL], [6.2, VOH]], tone: 'muted', width: 1, dash: true },
    { type: 'polyline', points: [[8.2, VOL], [8.2, VOH]], tone: 'muted', width: 1, dash: true },
    tick(1.05, 0, 'end'), tick(1.05, VIL, 'end'), tick(1.05, VIH, 'end'), tick(1.05, VDD, 'end'),
    tick(8.35, VOL, 'start'), tick(8.35, VOH, 'start'),
  ];
  if (marker) {
    shapes.push(
      { type: 'line', from: [0.9, v], to: [8.5, v], tone: 'wrong', width: 2.5 },
      { type: 'text', at: [4.7, v + 0.1], text: `${r2(v).toFixed(1)} V`, anchor: 'middle', tone: 'wrong' },
    );
  }
  return { x: [-0.6, 10], y: [-0.15, 3.85], aspect: 1.25, axes: null, grid: false, shapes };
}
const voltSlider = (value) => [{ id: 'v', label: 'Voltage on the pin', min: 0, max: VDD, step: 0.1, value, unit: 'V' }];
const readsOut = { label: 'Input reads', unit: '', get: (s) => s.reads };

const TARGETS = {
  inLow: { text: 'an input reads as <b>LOW</b> (0)', ok: (v) => reads(v) === 0 },
  inHigh: { text: 'an input reads as <b>HIGH</b> (1)', ok: (v) => reads(v) === 1 },
  outHigh: { text: 'could be a TM4C123 output sending <b>HIGH</b>', ok: (v) => r2(v) >= VOH },
  outLow: { text: 'could be a TM4C123 output sending <b>LOW</b>', ok: (v) => r2(v) <= VOL },
};

const logicLevels = {
  id: 'emb-u1-l1',
  title: 'Digital signals: HIGH, LOW and thresholds',
  sources: [{ title: BOOK, where: 'ch. 4, “Digital Logic”, §4.1 Binary information (V_IL, V_IH, V_OL, V_OH)', url: `${BOOK_URL}C4_DigitalLogic.htm` }],
  steps: [
    {
      type: 'explain',
      text: `A digital pin carries one <b>bit</b>, 0 or 1, as a voltage. On a microcontroller powered from ${VDD} V, like the TM4C123, a voltage near ${VDD} V is <b>HIGH</b> (1) and one near 0 V is <b>LOW</b> (0). In <b>positive logic</b>, HIGH means true.`,
      figure: { kind: 'scene', draw: () => levelsScene(VDD) },
    },
    {
      type: 'explain',
      text: `An input doesn’t need an exact voltage. The TM4C123 reads anything up to <b>V<sub>IL</sub> = ${VIL} V</b> as LOW and anything from <b>V<sub>IH</sub> = ${VIH} V</b> up as HIGH. Between the two, the reading isn’t defined. An output promises less slack: a LOW is at most <b>V<sub>OL</sub> = ${VOL} V</b> and a HIGH at least <b>V<sub>OH</sub> = ${VOH} V</b>.`,
    },
    {
      type: 'sim',
      text: 'Move the voltage into the band where an input’s reading <b>isn’t defined</b>.',
      sim: {
        kind: 'scene',
        controls: voltSlider(VDD),
        compute: (c) => ({ v: c.v, reads: reads(c.v) }),
        draw: (c) => levelsScene(c.v),
        readouts: [readsOut],
      },
      goal: { check: (s) => Number.isNaN(s.reads), done: `Between ${VIL} V and ${VIH} V the input isn’t guaranteed to read either 0 or 1. Good signals never sit there.` },
    },
    {
      type: 'choice',
      gen: (rng) => ({ v: pick(rng, [0.3, 0.8, 1.1, 2.2, 2.7, 3.1]) }),
      text: (v) => `A TM4C123 input sees <b>${v.v} V</b>. How does it read it?`,
      options: ['LOW (0)', 'HIGH (1)', 'Not defined'],
      answer: (v) => (v.v <= VIL ? 0 : 1),
      hint: `Compare with V<sub>IL</sub> = ${VIL} V and V<sub>IH</sub> = ${VIH} V.`,
      why: (v) => (v.v <= VIL ? `${v.v} V is at or below V<sub>IL</sub> = ${VIL} V, so it reads LOW.` : `${v.v} V is at or above V<sub>IH</sub> = ${VIH} V, so it reads HIGH.`),
    },
    {
      type: 'numeric',
      gen: (rng) => ({ side: pick(rng, ['high', 'low']) }),
      text: (v) => (v.side === 'high'
        ? 'An output’s HIGH is at least V<sub>OH</sub> and an input needs at least V<sub>IH</sub>. By how many volts does a HIGH output clear what the input needs?'
        : 'An output’s LOW is at most V<sub>OL</sub> and an input reads LOW up to V<sub>IL</sub>. By how many volts does a LOW output stay below the input’s limit?'),
      unit: 'V',
      answer: (v) => (v.side === 'high' ? VOH - VIH : VIL - VOL),
      hint: 'Subtract the two thresholds.',
      solution: (v) => (v.side === 'high'
        ? [`V<sub>OH</sub> − V<sub>IH</sub> = ${VOH} − ${VIH} = <b>${r2(VOH - VIH)} V</b>.`]
        : [`V<sub>IL</sub> − V<sub>OL</sub> = ${VIL} − ${VOL} = <b>${r2(VIL - VOL)} V</b>.`]),
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ t: pick(rng, Object.keys(TARGETS)) }),
      text: (v) => `The readout is hidden. Set a voltage that ${TARGETS[v.t].text}, then press Check.`,
      sim: {
        kind: 'scene',
        controls: voltSlider(1.8),
        compute: (c) => ({ v: c.v }),
        draw: (c) => levelsScene(c.v),
      },
      goal: { check: (s, c, v) => TARGETS[v.t].ok(s.v) },
      hint: 'Read the bars: the left one is for inputs, the right one for outputs.',
      solution: (v) => [({
        inLow: `Anything from 0 to ${VIL} V reads LOW.`,
        inHigh: `Anything from ${VIH} V to ${VDD} V reads HIGH.`,
        outHigh: `A HIGH output is between ${VOH} V and ${VDD} V.`,
        outLow: `A LOW output is between 0 and ${VOL} V.`,
      })[v.t]],
    },
  ],
};

// ---- Lesson 2: a GPIO pin driving an LED ----
// The pin is drawn as a labelled terminal; inside the chip it is a source of 3.3 V (HIGH) or 0 V (LOW).
const gpioLayout = () => ({
  w: 300,
  h: 190,
  parts: [
    { el: 'R1', draw: 'resistor', a: [90, 50], b: [190, 50], label: 1 },
    { el: 'D1', draw: 'led', a: [235, 70], b: [235, 140], label: 1, text: 'LED' },
  ],
  wires: [
    { pts: [[45, 50], [90, 50]], flow: [{ el: 'D1', sign: 1 }] },
    { pts: [[190, 50], [235, 50], [235, 70]], flow: [{ el: 'D1', sign: 1 }] },
    { pts: [[235, 140], [235, 150]], flow: [{ el: 'D1', sign: 1 }] },
  ],
  terminals: [{ at: [45, 50], text: 'PF1' }],
  grounds: [[235, 150]],
});
const LED_VF = 1.8;
const gpioCircuit = ({ high = true, R = 750 } = {}) => ({
  elements: [
    { id: 'PF1', type: 'V', n1: 'p', n2: 'gnd', value: high ? VDD : 0 },
    { id: 'R1', type: 'R', n1: 'p', n2: 'a', value: R },
    { id: 'D1', type: 'D', n1: 'a', n2: 'gnd', vf: LED_VF },
  ],
});
const LED_FULL = 0.002;
const readLED = { label: 'LED current', unit: 'A', get: (s) => s.i.D1 };
const rGPIO = (value) => [{ id: 'R', label: 'Resistor', min: 300, max: 2000, step: 50, value, unit: 'Ω' }];

const gpioLed = {
  id: 'emb-u1-l2',
  title: 'A GPIO pin driving an LED',
  sources: [
    { title: BOOK, where: 'ch. 8, “Switches and LEDs”, §8.2 LED interfaces', url: `${BOOK_URL}C8_SwitchLED.htm` },
    { title: BOOK, where: 'ch. 6, “Microcontroller Ports” (GPIO)', url: `${BOOK_URL}C6_MicrocontrollerPorts.htm` },
  ],
  steps: [
    {
      type: 'explain',
      text: `A <b>GPIO</b> (general-purpose input/output) pin set as an output drives its wire HIGH or LOW. Here pin PF1 drives a small LED through a resistor to ground, so the LED lights when the output is HIGH: <b>positive logic</b>. (We treat the pin as exactly ${VDD} V or 0 V; a real HIGH can be anywhere from ${VOH} V to ${VDD} V.)`,
      figure: { layout: gpioLayout(), build: () => gpioCircuit(), ledFull: LED_FULL },
    },
    {
      type: 'sim',
      text: 'The program sets the pin LOW, so the LED is off. <b>Set the output HIGH</b>.',
      sim: {
        layout: gpioLayout(),
        controls: [{ type: 'toggle', id: 'high', label: 'Output HIGH', value: false }],
        build: (c) => gpioCircuit({ high: c.high }),
        readouts: [readLED],
        ledFull: LED_FULL,
      },
      goal: { check: (s) => s.i.D1 > 0.001, done: `HIGH puts ${VDD} V on the pin; the resistor drops ${VDD} − ${LED_VF} = ${r2(VDD - LED_VF)} V and lets 2 mA through the LED.` },
    },
    {
      type: 'choice',
      text: 'This LED runs on 2 mA, straight from the pin. Why couldn’t you drive a 20 mA LED the same way?',
      options: [
        'Pin currents above about 8 mA can damage the chip; a bigger LED needs a driver',
        'A pin can only make 1.8 V',
        'LEDs above 10 mA only work in negative logic',
        'You could: any LED works straight from a pin',
      ],
      answer: 0,
      hint: 'Think about what the pin itself can safely supply.',
      why: 'The book’s rule for this chip: under about 8 mA an LED can hang straight off an output pin. Above that, the current could damage the chip, so a driver circuit sits in between.',
    },
    {
      type: 'sim',
      text: 'The output is HIGH. Pick the resistor that gives the LED <b>2 mA</b> (within 0.1 mA).',
      sim: {
        layout: gpioLayout(),
        controls: rGPIO(2000),
        build: (c) => gpioCircuit({ R: c.R }),
        readouts: [readLED],
        ledFull: LED_FULL,
      },
      goal: { check: (s) => Math.abs(s.i.D1 - 0.002) <= 0.0001, done: `R = (${VDD} − ${LED_VF}) V / 2 mA = 750 Ω.` },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ vf: pick(rng, [1.6, 1.8, 2.0]), ma: pick(rng, [2, 3, 5]) }),
      text: (v) => `A pin outputs ${VDD} V when HIGH. You want ${v.ma} mA through an LED that drops ${v.vf} V. What resistor do you need?`,
      unit: 'Ω',
      answer: (v) => (VDD - v.vf) / (v.ma / 1000),
      hint: 'R = (V<sub>pin</sub> − V<sub>LED</sub>) / I.',
      solution: (v) => [`The resistor drops ${VDD} − ${v.vf} = ${r2(VDD - v.vf)} V.`, `R = ${r2(VDD - v.vf)} V / ${v.ma / 1000} A = <b>${fmt((VDD - v.vf) / (v.ma / 1000), 'Ω')}</b>.`],
    },
    {
      type: 'choice',
      text: 'Wire the LED and resistor from +3.3 V <b>down to the pin</b> instead. When is the LED on now?',
      options: ['When the output is LOW (negative logic)', 'When the output is HIGH (positive logic)', 'Always', 'Never'],
      answer: 0,
      hint: 'Current only flows if there is a voltage across the LED and resistor.',
      why: 'With the top end at 3.3 V, current flows only when the pin pulls its end down to LOW. An LED that turns on when the program writes 0 is negative logic.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ ma: pick(rng, [1, 2, 3]) }),
      text: (v) => `The current readout is hidden. Pick the resistor that gives the LED <b>${v.ma} mA</b> (within 0.2 mA), then press Check.`,
      sim: { layout: gpioLayout(), controls: rGPIO(2000), build: (c) => gpioCircuit({ R: c.R }), ledFull: LED_FULL },
      goal: { check: (s, c, v) => Math.abs(s.i.D1 - v.ma / 1000) <= 0.0002 },
      hint: `The resistor has ${r2(VDD - LED_VF)} V across it.`,
      solution: (v) => [`R = ${r2(VDD - LED_VF)} V / ${v.ma / 1000} A = <b>${fmt((VDD - LED_VF) / (v.ma / 1000), 'Ω')}</b>.`],
    },
  ],
};

// ---- Lesson 3: reading a button with a pull-up ----
// +3.3 V → pull-up → pin node → button → ground. The pin also draws up to 2 µA (the book's
// figure for the input current), drawn as a current source into the chip.
const IIN = 2e-6;
const pullUpLayout = () => ({
  w: 300,
  h: 200,
  parts: [
    { el: 'RPU', draw: 'resistor', a: [130, 30], b: [130, 92], label: 1 },
    { el: 'BTN', draw: 'switch', a: [130, 118], b: [130, 172], label: 1, text: 'button' },
  ],
  wires: [
    { pts: [[130, 92], [130, 105]], flow: [{ el: 'RPU', sign: 1 }] },
    { pts: [[130, 105], [130, 118]], flow: [{ el: 'BTN', sign: 1 }] },
    { pts: [[130, 105], [225, 105]], flow: [{ el: 'IIN', sign: 1 }] },
  ],
  terminals: [{ at: [130, 30], text: '+3.3 V' }, { at: [225, 105], text: 'PF4 in' }],
  junctions: [[130, 105]],
  grounds: [[130, 172]],
});
const pullUpCircuit = ({ pressed = false, R = 10000 } = {}) => ({
  elements: [
    { id: 'VDD', type: 'V', n1: 'vdd', n2: 'gnd', value: VDD },
    { id: 'RPU', type: 'R', n1: 'vdd', n2: 'pin', value: R },
    { id: 'BTN', type: 'S', n1: 'pin', n2: 'gnd', closed: pressed },
    { id: 'IIN', type: 'I', n1: 'pin', n2: 'gnd', value: IIN },
  ],
});
const pinReadouts = [
  { label: 'Pin voltage', unit: 'V', get: (s) => s.v.pin },
  { label: 'Input reads', unit: '', get: (s) => reads(s.v.pin) },
];
const pressToggle = [{ type: 'toggle', id: 'pressed', label: 'Button pressed', value: false }];

const pullUp = {
  id: 'emb-u1-l3',
  title: 'Reading a button: pull-up resistors',
  sources: [
    { title: BOOK, where: 'ch. 8, “Switches and LEDs”, §8.1 Switch interfaces', url: `${BOOK_URL}C8_SwitchLED.htm` },
    { title: BOOK, where: 'ch. 6, “Microcontroller Ports” (internal pull-ups on the LaunchPad switches)', url: `${BOOK_URL}C6_MicrocontrollerPorts.htm` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A push button is a switch: pressed, it’s a near-zero resistance; released, a near-infinite one. That isn’t a voltage yet. A <b>pull-up resistor</b> from +3.3 V to the input pin turns it into one: released, the resistor pulls the pin up to 3.3 V; pressed, the button connects the pin to ground.',
      figure: { layout: pullUpLayout(), build: () => pullUpCircuit() },
    },
    {
      type: 'sim',
      text: '<b>Press the button</b> and watch what the input reads.',
      sim: { layout: pullUpLayout(), controls: pressToggle, build: (c) => pullUpCircuit({ pressed: c.pressed }), readouts: pinReadouts },
      goal: { check: (s) => reads(s.v.pin) === 0, done: 'Pressed, the pin sits at 0 V and reads 0. Released, it reads 1.' },
    },
    {
      type: 'choice',
      text: 'With a pull-up, pressing the button makes the input read <b>0</b>. What is that called?',
      options: ['Negative logic', 'Positive logic', 'A floating input', 'An open circuit'],
      answer: 0,
      hint: 'The active state (pressed) is the low voltage.',
      why: 'When the asserted state is LOW, it’s negative logic. The LaunchPad’s two buttons work this way, using the chip’s built-in pull-ups.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ r: pick(rng, [4700, 10000, 22000, 47000]) }),
      text: (v) => `The pull-up is ${fmt(v.r, 'Ω')} to ${VDD} V. How much current flows through it while the button is pressed?`,
      unit: 'A',
      answer: (v) => VDD / v.r,
      hint: 'Pressed, the pin is at 0 V, so the whole 3.3 V is across the resistor.',
      solution: (v) => [`I = ${VDD} V / ${fmt(v.r, 'Ω')} = <b>${fmt(VDD / v.r, 'A')}</b>.`],
    },
    {
      type: 'choice',
      text: 'Swap them: resistor from the pin to <b>ground</b>, button from the pin to <b>+3.3 V</b>. What does a press read now?',
      options: ['1: a pull-down gives positive logic', '0: still negative logic', 'Nothing: the pin floats', 'It depends on the resistor value'],
      answer: 0,
      hint: 'Released, the resistor holds the pin at ground.',
      why: 'That’s a pull-down: released reads 0, pressed connects 3.3 V and reads 1. Pressed = HIGH is positive logic.',
    },
    {
      type: 'explain',
      text: `The pin itself draws a little current, under ${fmt(IIN, 'A')}. Through 10 kΩ that drops just 0.02 V, so the pin still sits near 3.3 V. Through a very large pull-up the drop grows, and the pin can sag out of the HIGH band. Too small a pull-up wastes current while the button is held. The sim below draws the full ${fmt(IIN, 'A')}.`,
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ ua: pick(rng, [50, 100]) }),
      text: (v) => `Pick a pull-up that wastes at most <b>${v.ua} µA</b> while the button is held, and still reads <b>1</b> with the button released. Leave it released and press Check.`,
      sim: {
        layout: pullUpLayout(),
        controls: [{ id: 'R', label: 'Pull-up', min: 25000, max: 1000000, step: 25000, value: 1000000, unit: 'Ω' }, ...pressToggle],
        build: (c) => pullUpCircuit({ pressed: c.pressed, R: c.R }),
        readouts: pinReadouts,
      },
      goal: { check: (s, c, v) => !c.pressed && reads(s.v.pin) === 1 && VDD / c.R <= v.ua * 1e-6 },
      hint: (v) => `Held: I = 3.3 V / R must be ${v.ua} µA or less. Released: 3.3 V − 2 µA × R must stay at ${VIH} V or more.`,
      solution: (v) => [
        `Held: R ≥ 3.3 V / ${v.ua} µA = ${fmt(VDD / (v.ua * 1e-6), 'Ω')}.`,
        `Released: 2 µA × R ≤ 1.3 V, so R ≤ 650 kΩ.`,
        'Any step in between works.',
      ],
    },
  ],
};

export default {
  id: 'emb-u1',
  title: 'Pins & signals',
  lessons: [logicLevels, gpioLed, pullUp],
};
