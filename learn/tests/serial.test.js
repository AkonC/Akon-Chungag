// Embedded unit 4: UART frames, the SPI shift-register swap, I2C addressing and the
// open-drain (wired-AND) bus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../js/random.js';
import { uartFrame, frameTime, spiShift, i2cAddress, wiredAnd, DEVICES } from '../subjects/emb/unit4.js';

test('a UART frame is a start bit, 8 data bits LSB first, and a stop bit', () => {
  assert.deepEqual(uartFrame(0x4b), [0, 1, 1, 0, 1, 0, 0, 1, 0, 1]);
  assert.deepEqual(uartFrame(0x00), [0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  assert.deepEqual(uartFrame(0x7f), [0, 1, 1, 1, 1, 1, 1, 1, 0, 1]);
  assert.ok(Math.abs(frameTime(9600) - 10 / 9600) < 1e-12);
  assert.ok(Math.abs(frameTime(96000, 5) - 50 / 96000) < 1e-12);
});

test('SPI swaps the two bytes in 8 clocks, MSB first, and only when selected', () => {
  assert.deepEqual(spiShift(0xa5, 0x3c, 4), { m: 0x53, s: 0xca });
  assert.deepEqual(spiShift(0xa5, 0x3c, 0), { m: 0xa5, s: 0x3c });
  assert.deepEqual(spiShift(0xa5, 0x3c, 8, false), { m: 0xa5, s: 0x3c });
  const rng = makeRng(3);
  for (let k = 0; k < 30; k++) {
    const m = Math.floor(rng() * 256), s = Math.floor(rng() * 256);
    assert.deepEqual(spiShift(m, s, 8), { m: s, s: m });
  }
});

test('I2C: the first byte is 2 × address + R/W, and only a device on the bus answers', () => {
  for (const addr of [0x00, 0x3c, 0x48, 0x68, 0x7f]) for (const read of [0, 1]) {
    const r = i2cAddress(addr, read);
    assert.equal(r.first, 2 * addr + read);
    assert.equal(r.ack, addr in DEVICES, `0x${addr.toString(16)}`);
    assert.equal(r.bits.length, 9);
    assert.deepEqual(r.bits.slice(0, 8), r.first.toString(2).padStart(8, '0').split('').map(Number), 'address MSB first, then R/W');
    assert.equal(r.bits[8], r.ack ? 0 : 1, 'ACK pulls SDA low; a NACK leaves it high');
  }
  assert.equal(i2cAddress(0x48, 1).first, 0x91);
});

test('an open-drain line is low if any device pulls it low', () => {
  for (let k = 0; k < 8; k++) {
    const pulls = [k & 1, (k >> 1) & 1, (k >> 2) & 1].map(Boolean);
    assert.equal(wiredAnd(pulls), pulls.some(Boolean) ? 0 : 1);
  }
});
