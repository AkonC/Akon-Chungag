// Architecture unit 4: the teaching instruction format, the addressing modes and the loop
// interpreter behind the branch lesson.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../js/random.js';
import { encode, decode, operand, MODES, MEM, X0, runLoop } from '../subjects/arch/unit4.js';

test('encode and decode are inverse, with the opcode in the top 4 bits', () => {
  assert.equal(encode({ op: 1, rd: 3, rs: 1, rt: 2 }), 0x1312);
  assert.deepEqual(decode(0x2a57), { op: 2, rd: 10, rs: 5, rt: 7 });
  const rng = makeRng(7);
  for (let k = 0; k < 50; k++) {
    const f = { op: Math.floor(rng() * 16), rd: Math.floor(rng() * 16), rs: Math.floor(rng() * 16), rt: Math.floor(rng() * 16) };
    const w = encode(f);
    assert.ok(w >= 0 && w <= 0xffff);
    assert.deepEqual(decode(w), f);
  }
});

test('each addressing mode finds its operand', () => {
  const regs = { x0: X0, x1: 3 };
  assert.deepEqual(operand('#imm', { ...regs, imm: 8 }), { ea: null, value: 8 });
  assert.deepEqual(operand('reg', { ...regs, imm: 8 }), { ea: null, value: 3 });
  assert.deepEqual(operand('[x0]', { ...regs, imm: 8 }), { ea: 0x2000, value: MEM[0x2000] });
  assert.deepEqual(operand('[x0, #imm]', { ...regs, imm: 8 }), { ea: 0x2008, value: MEM[0x2008] });
  assert.deepEqual(operand('[x0, x1, lsl #2]', { ...regs, imm: 8 }), { ea: 0x200c, value: MEM[0x200c] });
  // every setting the lesson's sliders allow reads a word that is in the table
  for (const mode of MODES) for (let imm = 0; imm <= 20; imm += 4) for (let x1 = 0; x1 <= 5; x1++) {
    const r = operand(mode, { x0: X0, x1, imm });
    assert.ok(Number.isFinite(r.value), `${mode} imm ${imm} x1 ${x1}`);
  }
});

test('the loop runs its body n times and halts at ret', () => {
  for (let n = 1; n <= 12; n++) {
    const st = runLoop(n);
    const last = st.at(-1);
    assert.equal(last.line, 7, `n = ${n} ends at ret`);
    assert.equal(last.w0, (n * (n + 1)) / 2);
    assert.equal(last.w1, 0);
    assert.equal(st.filter((s) => s.line === 3).length, n, 'the add line comes up n times');
    assert.equal(st.length - 1, 4 * n + 2, 'instructions run before ret');
    assert.ok(st.every((s) => [s.pc, s.w0, s.w1, s.line].every(Number.isFinite)));
    assert.equal(st[0].pc, 0x400);
    assert.equal(last.pc, 0x400 + 4 * 6);
  }
});
