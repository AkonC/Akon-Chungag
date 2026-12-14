import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pollStats, loadPct, race, POLL_COST, IRQ_START } from '../subjects/emb/unit5.js';

test('polling: the worst-case latency is one period, and each check costs CPU', () => {
  const s = pollStats(2, false);
  assert.equal(s.latency, 2);
  assert.equal(s.overhead, (100 * POLL_COST) / 2);
  assert.equal(pollStats(2, false).overhead, 5);
});

test('interrupts answer at once whatever the poll period, and cost nothing between presses', () => {
  for (const T of [0.5, 5, 10]) {
    const s = pollStats(T, true);
    assert.equal(s.latency, IRQ_START);
    assert.ok(s.latency <= 0.01);
    assert.equal(s.overhead, 0);
  }
});

test('CPU load in whole µs × kHz is exact at the 10 % boundary', () => {
  assert.equal(loadPct(5, 20), 10);
  assert.ok(loadPct(6, 20) > 10);
  assert.equal(loadPct(25, 8), 20);
});

test('an ISR that lands between main’s load and store loses an update', () => {
  const r = race(1, false, 7);
  assert.equal(r.final, 8);
  assert.equal(r.expected, 9);
  assert.equal(race(2, false, 7).final, 8);
  assert.equal(race(0, false, 7).final, 9, 'before the load: no harm');
  assert.equal(race(3, false, 7).final, 9, 'after the store: no harm');
});

test('with interrupts off during the update, the ISR waits and nothing is lost', () => {
  for (const k of [0, 1, 2, 3]) assert.equal(race(k, true, 7).final, 9);
});
