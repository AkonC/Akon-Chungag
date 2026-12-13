// Embedded Systems, Unit 4: UART framing and baud; SPI; I2C addresses and acknowledge.
// UART is the common 8N1 frame (8 data bits, no parity, 1 stop bit). The I2C bus is made up for
// the lessons: a display at 0x3C, a temperature sensor at 0x48 and a clock at 0x68.
import { formatSI as fmt } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbooks this unit is checked against. Lesson text is our own wording.
const BOOK = 'Valvano, Embedded Systems: Real-Time Interfacing (EE445L e-book)';
const CH3 = 'https://users.ece.utexas.edu/~valvano/EE445L/ebook/Chapter3_HumanInterfaces.htm';
const VOL1 = 'Valvano & Yerraballi, Embedded Systems: Introduction to Arm Cortex-M Microcontrollers';
const C11 = 'https://users.ece.utexas.edu/~valvano/Volume1/E-Book/C11_SerialInterface.htm';
const SPI = 'Kuphaldt, Modular Electronics Learning Project: Serial Peripheral Interface';
const SPI_URL = 'https://www.ibiblio.org/kuphaldt/socratic/model/mod_spi.pdf';

const EXACT = { relTol: 0 }; // whole-number answers
const hex = (n, w = 2) => `0x${n.toString(16).toUpperCase().padStart(w, '0')}`;
const bin = (n, w) => n.toString(2).padStart(w, '0');

// ---- The three buses ----
// A UART frame as it appears on the wire: start bit 0, the data bits LSB first, stop bit 1.
export const uartFrame = (byte) => [0, ...Array.from({ length: 8 }, (_, i) => (byte >> i) & 1), 1];
// Seconds to send `bytes` 10-bit frames back to back.
export const frameTime = (baud, bytes = 1) => (10 * bytes) / baud;

// SPI: the master's and the slave's 8-bit shift registers form one 16-bit ring. Each clock moves
// the master's MSB into the slave's LSB and the slave's MSB into the master's LSB.
export function spiShift(m, s, clocks, selected = true) {
  if (!selected) return { m, s }; // CS high: the slave ignores the clock
  for (let k = 0; k < clocks; k++) [m, s] = [((m << 1) | (s >> 7)) & 0xff, ((s << 1) | (m >> 7)) & 0xff];
  return { m, s };
}

export const DEVICES = { 0x3c: 'display', 0x48: 'temperature sensor', 0x68: 'clock' };
// The first I2C byte: 7 address bits then R/W, MSB first; on the 9th clock the device with that
// address pulls SDA low (ACK, 0). With no such device SDA stays high (NACK, 1).
export function i2cAddress(addr, read) {
  const first = 2 * addr + (read ? 1 : 0);
  const ack = addr in DEVICES;
  return { first, ack, bits: [...bin(first, 8)].map(Number).concat(ack ? 0 : 1) };
}
// An open-drain line: high only when no device pulls it low.
export const wiredAnd = (pulls) => (pulls.some(Boolean) ? 0 : 1);

// ---- Lesson 1: UART framing and baud ----
const charName = (b) => (b === 0x20 ? 'a space' : b > 0x20 && b < 0x7f ? `'${String.fromCharCode(b)}'` : 'not a printable character');
const FRAME_NAMES = ['S', 'b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'P'];

function uartScene(byte, baud) {
  const f = uartFrame(byte), HI = 3.1, LO = 2.0;
  const levels = [1, ...f, 1]; // one idle bit time on each side
  const pts = levels.flatMap((b, i) => [[i, b ? HI : LO], [i + 1, b ? HI : LO]]);
  const shapes = [{ type: 'polyline', points: pts, tone: 'accent', width: 2.5 }];
  for (let i = 1; i <= 11; i++) shapes.push({ type: 'line', from: [i, 1.75], to: [i, 3.35], tone: 'muted', dash: true });
  f.forEach((b, k) => {
    const edge = k === 0 || k === 9;
    shapes.push(
      { type: 'text', at: [k + 1.5, 3.6], text: String(b), anchor: 'middle', tone: edge ? 'amber' : 'ink' },
      { type: 'text', at: [k + 1.5, 1.35], text: FRAME_NAMES[k], anchor: 'middle', tone: edge ? 'amber' : 'muted' },
    );
  });
  shapes.push(
    { type: 'text', at: [0.5, 1.35], text: 'idle', anchor: 'middle', tone: 'muted' },
    { type: 'text', at: [11.5, 1.35], text: 'idle', anchor: 'middle', tone: 'muted' },
    { type: 'text', at: [6, 4.5], text: `${hex(byte)} = ${charName(byte)} · ${baud} baud`, anchor: 'middle', tone: 'ink' },
    { type: 'text', at: [6, 0.45], text: `S = start, P = stop · one bit lasts ${fmt(1 / baud, 's')}`, anchor: 'middle', tone: 'muted' },
  );
  return { x: [0, 12], y: [0, 5], aspect: 2, axes: null, grid: false, shapes };
}

const byteOf = (c) => 16 * c.hi + c.lo;
const uartSim = {
  kind: 'scene',
  controls: [
    { id: 'hi', label: 'high hex digit', min: 0, max: 7, step: 1, value: 4 },
    { id: 'lo', label: 'low hex digit', min: 0, max: 15, step: 1, value: 1 },
    { id: 'baud', label: 'baud rate', min: 2400, max: 96000, step: 2400, value: 2400, unit: 'baud' },
  ],
  compute: (c) => ({ bit: 1 / c.baud, frame: frameTime(c.baud), rate: c.baud / 10 }),
  draw: (c) => uartScene(byteOf(c), c.baud),
  readouts: [
    { label: 'Bit time', unit: 's', get: (s) => s.bit },
    { label: 'Frame time', unit: 's', get: (s) => s.frame },
    { label: 'Bytes per second', unit: '', get: (s) => s.rate },
  ],
};

// Bytes for the "read the wire" task: printable, and none of them the slider's start, 0x41.
const WIRE_BYTES = [0x31, 0x5a, 0x26, 0x6d, 0x3f];
const wireOrder = (b) => uartFrame(b).slice(1, 9).join(' ');

const uart = {
  id: 'emb-u4-l1',
  title: 'UART framing and baud',
  sources: [
    { title: BOOK, where: '§3.1.2 Universal Asynchronous Receiver Transmitter (frame, start and stop bits, baud rate, bandwidth)', url: CH3 },
    { title: VOL1, where: 'ch. 11, Serial Interfacing (the UART frame, least significant bit first)', url: C11 },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>UART</b> sends bytes one bit at a time over a single wire, with no clock wire. The line rests high (1). To send a byte the transmitter pulls it low for one bit time, the <b>start bit</b>, then sends the 8 data bits <b>least significant bit first</b>, then a <b>stop bit</b> (1) that leaves the line idle again. The common setting, 8 data bits, no parity, 1 stop bit, takes <b>10 bits per byte</b>. The <b>baud rate</b> is bits per second, so one bit lasts 1 ÷ baud.',
      figure: { kind: 'scene', draw: () => uartScene(0x41, 9600) },
    },
    {
      type: 'sim',
      text: 'The capital letter K is <b>0x4B</b> in ASCII. Set the byte to K and the baud rate to <b>19200</b>. Watch the order its bits leave in.',
      sim: uartSim,
      goal: {
        check: (s, c) => byteOf(c) === 0x4b && c.baud === 19200,
        reach: () => ({ hi: 4, lo: 11, baud: 19200 }), // 5120 settings: too many to search
        done: '0x4B is 0100 1011, but the wire carries 1101 0010: bit 0 goes first. At 19200 baud each bit lasts 52.1 µs, and the 10-bit frame takes 521 µs.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [5, 12, 20, 32]), baud: pick(rng, [19200, 38400, 57600, 115200]) }),
      text: (v) => `How long does a UART at <b>${v.baud} baud</b> take to send a <b>${v.n}-character</b> message, with 10 bits per character and no gaps?`,
      unit: 's',
      answer: (v) => frameTime(v.baud, v.n),
      hint: 'Count the bits, start and stop bits included, then divide by the baud rate.',
      solution: (v) => [`${v.n} characters × 10 bits = ${10 * v.n} bits.`, `${10 * v.n} ÷ ${v.baud} bits per second = <b>${fmt(frameTime(v.baud, v.n), 's')}</b>.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ baud: pick(rng, [4800, 38400, 57600, 115200]) }),
      text: (v) => `At most, how many bytes per second can a UART at <b>${v.baud} baud</b> deliver?`,
      unit: '',
      tol: EXACT,
      answer: (v) => v.baud / 10,
      hint: 'Only 8 of every 10 bits on the wire are data: one byte per 10 bits.',
      solution: (v) => ['Each byte costs 10 bits on the wire.', `${v.baud} ÷ 10 = <b>${v.baud / 10}</b> bytes per second.`],
    },
    {
      type: 'choice',
      text: 'The receiver has no clock wire. What tells it where a byte begins?',
      options: ['The fall from 1 to 0 at the start bit', 'A separate clock pulse', 'The stop bit of the byte before', 'The first 1 among the data bits'],
      answer: 0,
      hint: 'What is the line doing while nothing is being sent?',
      why: 'An idle line sits at 1, so the first drop to 0 marks a start bit. From that edge the receiver times every bit with its own clock, which is why both ends must be set to the same baud rate.',
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ b: pick(rng, WIRE_BYTES) }),
      text: (v) => `A logic analyser shows a frame whose 8 data bits arrive as <b>${wireOrder(v.b)}</b>, first to last. Set the byte that was sent, then press Check.`,
      sim: uartSim,
      goal: { check: (s, c, v) => byteOf(c) === v.b, reach: (v) => ({ hi: v.b >> 4, lo: v.b & 15 }) },
      hint: 'The first data bit is bit 0. Write the bits in reverse to read them as a binary number.',
      solution: (v) => [`Reversed, the bits are ${bin(v.b, 8).slice(0, 4)} ${bin(v.b, 8).slice(4)}.`, `That is <b>${hex(v.b)}</b>, ${charName(v.b)}: high digit ${v.b >> 4}, low digit ${v.b & 15}.`],
    },
  ],
};

// ---- Lesson 2: SPI ----
const M0 = 0xa5, S0 = 0x3c; // the bytes loaded into the master and the slave

function spiScene(clocks, cs) {
  const k = cs ? clocks : 0;
  const { m, s } = spiShift(M0, S0, k);
  const ring = [...bin(m, 8), ...bin(s, 8)];
  const shapes = [];
  // cell j of the ring held, before any clock, ring bit (j + k) mod 16 of the starting bytes
  ring.forEach((b, j) => {
    const x = j < 8 ? 0.3 + 0.5 * j : 5.7 + 0.5 * (j - 8);
    const tone = (j + k) % 16 < 8 ? 'amber' : 'accent';
    shapes.push(
      { type: 'rect', from: [x, 2.0], to: [x + 0.45, 2.7], tone },
      { type: 'text', at: [x + 0.225, 2.35], text: b, anchor: 'middle', dy: 5 },
    );
  });
  shapes.push(
    { type: 'polyline', points: [[0.3, 2.35], [0.08, 2.35], [0.08, 3.45], [9.92, 3.45], [9.92, 2.35], [9.75, 2.35]], tone: 'amber', width: 2 },
    { type: 'arrow', from: [4.5, 3.45], to: [5.5, 3.45], tone: 'amber' },
    { type: 'text', at: [5, 3.75], text: 'MOSI', anchor: 'middle', tone: 'amber' },
    { type: 'arrow', from: [5.65, 2.35], to: [4.35, 2.35], tone: 'accent' },
    { type: 'text', at: [5, 2.7], text: 'MISO', anchor: 'middle', tone: 'accent' },
    { type: 'text', at: [2.3, 1.5], text: `master ${hex(m)}`, anchor: 'middle', tone: 'ink' },
    { type: 'text', at: [7.7, 1.5], text: `slave ${hex(s)}`, anchor: 'middle', tone: 'ink' },
    {
      type: 'text', at: [5, 0.55], anchor: 'middle', tone: cs ? 'ink' : 'muted',
      text: cs ? `CS low · ${k} of 8 clocks${k === 8 ? ' · bytes swapped' : ''}` : 'CS high: the slave ignores the clock',
    },
  );
  return { x: [0, 10], y: [0, 4.1], aspect: 2.2, axes: null, grid: false, shapes };
}

const spiSim = {
  kind: 'scene',
  controls: [
    { type: 'toggle', id: 'cs', label: 'CS low (slave selected)', value: false },
    { id: 'n', label: 'clock pulses', min: 0, max: 8, step: 1, value: 0 },
  ],
  compute: (c) => spiShift(M0, S0, c.n, c.cs),
  draw: (c) => spiScene(c.n, c.cs),
  readouts: [
    { label: 'Master holds (decimal)', unit: '', get: (s) => s.m },
    { label: 'Slave holds (decimal)', unit: '', get: (s) => s.s },
  ],
};

const SPI_TASK_CLOCKS = [2, 3, 5, 6];

const spi = {
  id: 'emb-u4-l2',
  title: 'SPI',
  sources: [
    { title: BOOK, where: '§3.1.3 Serial Peripheral Interface (CS, SCLK, MOSI and MISO; synchronous transfer)', url: CH3 },
    { title: SPI, where: '§2.1 to §2.4: shift registers, a minimal SPI network, full duplex, one chip select per slave', url: SPI_URL },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>SPI</b> is <b>synchronous</b>: the master sends a clock, <b>SCLK</b>, on its own wire, so the bits need no start or stop bits. <b>CS</b> (chip select, active low) picks the slave. Each side has an 8-bit shift register, joined in a ring: <b>MOSI</b> (master out, slave in) and <b>MISO</b> (master in, slave out). Every clock moves one bit each way, MSB first. Orange bits started in the master, blue in the slave. (Newer datasheets say controller and peripheral, PICO and POCI.)',
      figure: { kind: 'scene', draw: () => spiScene(3, true) },
    },
    {
      type: 'sim',
      text: 'The master holds 0xA5 and the slave 0x3C. Select the slave, then clock until the two bytes have <b>swapped</b>.',
      sim: spiSim,
      goal: {
        check: (s, c) => c.cs && s.m === S0 && s.s === M0,
        done: 'After 8 clocks, 8 bits have gone each way at once: the master has the slave’s 0x3C, and the slave has 0xA5. SPI always exchanges bytes, so to read, the master must send something, even a byte it doesn’t care about.',
      },
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [2, 3, 4, 5]) }),
      text: (v) => `A master talks to <b>${v.n} slaves</b> that share SCLK, MOSI and MISO, with a separate CS line for each. How many signal wires leave the master, not counting ground?`,
      unit: '',
      tol: EXACT,
      answer: (v) => 3 + v.n,
      hint: 'Three shared wires, plus one chip select per slave.',
      solution: (v) => ['SCLK, MOSI and MISO are shared: 3 wires.', `Plus ${v.n} CS lines: <b>${3 + v.n}</b> wires.`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ n: pick(rng, [2, 3, 6, 16]), mhz: pick(rng, [1, 2, 4, 8]) }),
      text: (v) => `How long does it take to clock <b>${v.n} bytes</b> over SPI with SCLK at <b>${v.mhz} MHz</b>, with no gaps between bytes?`,
      unit: 's',
      answer: (v) => (8 * v.n) / (v.mhz * 1e6),
      hint: 'One bit per clock, 8 bits per byte, and no start or stop bits.',
      solution: (v) => [`${v.n} bytes × 8 = ${8 * v.n} clocks.`, `${8 * v.n} ÷ ${v.mhz} MHz = <b>${fmt((8 * v.n) / (v.mhz * 1e6), 's')}</b>.`],
    },
    {
      type: 'choice',
      text: 'Why can SPI run at many megahertz with no start or stop bits, while a UART needs both?',
      options: ['The master sends the clock, so the slave knows exactly when each bit arrives', 'SPI bytes are always 8 bits long', 'The CS line carries the data', 'SPI wires are shorter'],
      answer: 0,
      hint: 'What does a UART receiver have to work out for itself?',
      why: 'A UART receiver has to find each byte from its start bit and time the bits itself. On SPI every bit comes with a clock edge from the master, so nothing needs to be framed, and the clock can be as fast as both chips allow.',
    },
    {
      type: 'sim-task',
      gen: (rng) => {
        const k = pick(rng, SPI_TASK_CLOCKS);
        return { k, t: spiShift(M0, S0, k).m };
      },
      text: (v) => `Starting from 0xA5 and 0x3C again, clock until the <b>master</b> holds <b>${hex(v.t)}</b>, then press Check.`,
      sim: spiSim,
      goal: { check: (s, c, v) => c.cs && s.m === v.t },
      hint: 'Each clock shifts the master left by one and brings in the slave’s top bit. Look for the master’s old bits moving out on the left.',
      solution: (v) => [`${hex(v.t)} is ${bin(v.t, 8)}: the master’s last ${8 - v.k} bits, then the slave’s first ${v.k}.`, `Select the slave and give <b>${v.k}</b> clock pulses.`],
    },
  ],
};

// ---- Lesson 3: I2C addresses and acknowledge ----
const BUS = ['display', 'sensor', 'clock'];

function busScene(pulls) {
  const level = wiredAnd(pulls);
  const shapes = [
    { type: 'line', from: [0.8, 3.2], to: [9.6, 3.2], tone: level ? 'accent' : 'amber', width: 2.5 },
    { type: 'line', from: [0.8, 3.2], to: [0.8, 3.5], tone: 'muted' },
    { type: 'rect', from: [0.6, 3.5], to: [1.0, 4.3], tone: 'muted' },
    { type: 'line', from: [0.8, 4.3], to: [0.8, 4.55], tone: 'muted' },
    { type: 'text', at: [0.8, 4.8], text: '3.3 V', anchor: 'middle', tone: 'muted' },
    { type: 'text', at: [1.25, 3.85], text: 'pull-up', tone: 'muted' },
    { type: 'text', at: [9.6, 3.5], text: `SDA = ${level} (${level ? 'high' : 'low'})`, anchor: 'end', tone: level ? 'accent' : 'amber' },
  ];
  BUS.forEach((name, i) => {
    const x = 3 + 2.6 * i;
    shapes.push(
      { type: 'line', from: [x, 3.2], to: [x, 2.4], tone: 'muted' },
      { type: 'rect', from: [x - 1, 0.9], to: [x + 1, 2.4], tone: pulls[i] ? 'amber' : 'muted' },
      { type: 'text', at: [x, 1.95], text: name, anchor: 'middle', tone: 'ink' },
      { type: 'text', at: [x, 1.3], text: pulls[i] ? 'pulls low' : 'lets go', anchor: 'middle', tone: pulls[i] ? 'amber' : 'muted' },
    );
  });
  return { x: [0, 10], y: [0, 5.1], aspect: 2, axes: null, grid: false, shapes };
}

function frameScene(addr, read) {
  const r = i2cAddress(addr, read);
  const SH = 4.0, SL = 3.4, DH = 2.4, DL = 1.8, y = (b) => (b ? DH : DL);
  // SCL: high through START, then one pulse per bit in the middle of each slot
  const scl = [[0, SH], [1, SH], [1, SL]];
  for (let i = 0; i < 9; i++) scl.push([1 + i + 0.35, SL], [1 + i + 0.35, SH], [1 + i + 0.75, SH], [1 + i + 0.75, SL]);
  scl.push([10.4, SL]);
  // SDA: falls while SCL is high (START), then changes only while SCL is low
  const sda = [[0, DH], [0.6, DH], [0.6, DL], [1.1, DL]];
  for (let i = 0; i < 8; i++) sda.push([1.1 + i, y(r.bits[i])], [2.1 + i, y(r.bits[i])]);
  const ackTone = r.ack ? 'right' : 'wrong';
  const shapes = [
    { type: 'polyline', points: scl, tone: 'muted', width: 2 },
    { type: 'polyline', points: sda, tone: 'accent', width: 2.5 },
    { type: 'polyline', points: [[9.1, y(r.bits[7])], [9.1, y(r.bits[8])], [10.1, y(r.bits[8])], [10.4, y(r.bits[8])]], tone: ackTone, width: 2.5 },
    { type: 'text', at: [-0.95, 3.7], text: 'SCL', dy: 5, tone: 'muted' },
    { type: 'text', at: [-0.95, 2.1], text: 'SDA', dy: 5, tone: 'muted' },
    { type: 'text', at: [0.35, 2.85], text: 'START', anchor: 'middle', tone: 'muted' },
  ];
  const names = ['A6', 'A5', 'A4', 'A3', 'A2', 'A1', 'A0', read ? 'R' : 'W', r.ack ? 'ACK' : 'NACK'];
  r.bits.forEach((b, i) => {
    const tone = i === 8 ? ackTone : i === 7 ? 'amber' : 'ink';
    shapes.push(
      { type: 'text', at: [1.6 + i, 2.85], text: String(b), anchor: 'middle', tone },
      { type: 'text', at: [1.6 + i, 1.25], text: names[i], anchor: 'middle', tone: i >= 7 ? tone : 'muted' },
    );
  });
  shapes.push(
    { type: 'text', at: [4.7, 4.65], anchor: 'middle', tone: 'ink', text: `address ${hex(addr)} · ${read ? 'read' : 'write'} · first byte ${hex(r.first)}` },
    { type: 'text', at: [4.7, 0.45], anchor: 'middle', tone: ackTone, text: r.ack ? `ACK: the ${DEVICES[addr]} pulls SDA low` : `NACK: no device at ${hex(addr)}` },
  );
  return { x: [-1.1, 10.5], y: [0, 5], aspect: 2.1, axes: null, grid: false, shapes };
}

const addrOf = (c) => 16 * c.hi + c.lo;
const frameSim = {
  kind: 'scene',
  controls: [
    { id: 'hi', label: 'address, high hex digit', min: 0, max: 7, step: 1, value: 1 },
    { id: 'lo', label: 'address, low hex digit', min: 0, max: 15, step: 1, value: 0 },
    { type: 'toggle', id: 'read', label: 'Read (R/W = 1)', value: false },
  ],
  compute: (c) => {
    const r = i2cAddress(addrOf(c), c.read);
    return { first: r.first, ackBit: r.bits[8] };
  },
  draw: (c) => frameScene(addrOf(c), c.read),
  readouts: [
    { label: 'First byte (decimal)', unit: '', get: (s) => s.first },
    { label: '9th bit (0 = ACK)', unit: '', get: (s) => s.ackBit },
  ],
};

// First bytes for the task: each device, read and write, except the sim's own 0x91.
const FIRST_BYTES = [0x78, 0x79, 0x90, 0xd0, 0xd1];

const i2c = {
  id: 'emb-u4-l3',
  title: 'I2C addresses and acknowledge',
  sources: [
    { title: BOOK, where: '§3.1.4 Inter-Integrated Circuit (open-drain SCL and SDA, pull-ups, START, 7-bit address and R/W, ACK on the 9th clock)', url: CH3 },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>I2C</b> connects many chips with just two wires: <b>SCL</b>, the clock the master drives, and <b>SDA</b>, the data. Both are <b>open drain</b>: a device can pull a line low or let it go, but never drives it high. A <b>pull-up</b> resistor of a few kilohms brings the line high when nobody pulls. So a line is high only if every device lets go, a <b>wired AND</b>.',
      figure: { kind: 'scene', draw: () => busScene([false, true, false]) },
    },
    {
      type: 'choice',
      text: 'On an open-drain line, the display and the clock let go while the sensor pulls low. What does SDA read?',
      options: ['0 (low)', '1 (high)', 'About half of 3.3 V', 'Nothing: the devices short out'],
      answer: 0,
      hint: 'Letting go doesn’t drive the line either way.',
      why: 'One pull is enough to hold the line low against the resistor. Since no device ever drives the line high, two devices can’t fight each other into a short circuit.',
    },
    {
      type: 'explain',
      text: 'Every transfer begins with a <b>START</b>: SDA falls while SCL is high. The master then clocks out a 7-bit <b>address</b>, MSB first, and an <b>R/W</b> bit (1 = read, 0 = write). On the 9th clock it lets go of SDA, and the device with that address pulls it low: an <b>ACK</b>. Data changes only while SCL is low. Below, the master writes to the clock at 0x68.',
      figure: { kind: 'scene', draw: () => frameScene(0x68, false) },
    },
    {
      type: 'sim',
      text: 'Our bus has a display at <b>0x3C</b>, a temperature sensor at <b>0x48</b> and a clock at <b>0x68</b>. Set up the address frame to <b>read</b> from the temperature sensor.',
      sim: frameSim,
      goal: {
        check: (s, c) => addrOf(c) === 0x48 && c.read,
        done: '0x48 is 1001000 in 7 bits. With R/W = 1 the first byte is 1001 0001 = 0x91: in general, first byte = 2 × address + R/W. The sensor answered with an ACK on the 9th clock.',
      },
    },
    {
      type: 'choice',
      text: 'The master sends address 0x50, and SDA stays high on the 9th clock. What does that tell it?',
      options: ['No device at 0x50 answered', 'The device at 0x50 is sending a 1', 'The bus has switched to read mode', 'The address has to be sent LSB first'],
      answer: 0,
      hint: 'Who pulls SDA low on the 9th clock, and what if nobody does?',
      why: 'That is a <b>NACK</b>: the pull-up held SDA high because no device claimed the address, or the device is not responding. The master can stop and report an error, or try again.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ kbps: pick(rng, [100, 400]), n: pick(rng, [1, 2, 4]) }),
      text: (v) => `At <b>${v.kbps} kbps</b> (one bit per SCL clock), how long do the address byte and <b>${v.n}</b> data byte${v.n > 1 ? 's' : ''} take, with an ACK bit after each byte? Leave out START and STOP.`,
      unit: 's',
      answer: (v) => (9 * (1 + v.n)) / (v.kbps * 1000),
      hint: 'Each byte takes 9 clocks: 8 bits and its ACK.',
      solution: (v) => [`${1 + v.n} bytes × 9 clocks = ${9 * (1 + v.n)} clocks.`, `${9 * (1 + v.n)} ÷ ${v.kbps} kbps = <b>${fmt((9 * (1 + v.n)) / (v.kbps * 1000), 's')}</b>.`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ b: pick(rng, FIRST_BYTES) }),
      text: (v) => `Set up the address frame so the first byte on the wire is <b>${hex(v.b)}</b>, then press Check.`,
      sim: frameSim,
      goal: { check: (s, c, v) => s.first === v.b },
      hint: 'The first 7 bits are the address and the last bit is R/W, so the address is the byte divided by 2, rounded down.',
      solution: (v) => {
        const a = v.b >> 1, rw = v.b & 1;
        return [`${hex(v.b)} is ${bin(a, 7)} then ${rw}: address ${hex(a)}, the ${DEVICES[a]}, and R/W = ${rw}, a ${rw ? 'read' : 'write'}.`, `Set the digits to <b>${a >> 4}</b> and <b>${a & 15}</b>, with Read <b>${rw ? 'on' : 'off'}</b>.`];
      },
    },
  ],
};

export default { id: 'emb-u4', title: 'Serial buses', lessons: [uart, spi, i2c] };
