// End-to-end smoke test: plays real lessons in Chromium.
// Run from anywhere: node learn/tests/e2e/smoke.mjs
// Set SMOKE_SHOTS=/some/dir to also save screenshots for a visual check.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const PORT = 8765;
const BASE = `http://localhost:${PORT}/learn/`;
const SHOTS = process.env.SMOKE_SHOTS;

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: repo, stdio: 'ignore' });
const errors = [];
let browser;

async function waitForServer() {
  for (let k = 0; k < 50; k++) {
    try { if ((await fetch(BASE)).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('server did not start');
}

async function newPage(width, height) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${width}px] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[${width}px] ${e}`));
  return page;
}

const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
const primary = (page) => page.locator('.footer .btn-primary');
// the player ignores clicks for a moment after new buttons appear (double-tap guard)
const settle = (page) => page.waitForFunction(() => {
  const p = document.querySelector('.player');
  return !p || p.dataset.armed === 'true';
});
const storedXp = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('circuitpath.v1') ?? '{"xp":0}').xp);
// A target is a value for the first slider, { i, v } for slider i, { flip: i } to click toggle i,
// or { pad: id } to tap a logic pad (used, in order, by sims that have that pad).
const setSlider = async (page, target) => {
  if (target?.flip === undefined) return setRange(page, target);
  const toggle = page.locator('.step button.toggle').nth(target.flip);
  if (await toggle.count()) await toggle.click(); // a trace step in the same lesson has none
};
const setRange = (page, target) => page.evaluate((t) => {
  const { i, v } = typeof t === 'object' ? t : { i: 0, v: t };
  const el = document.querySelectorAll('.step input[type=range]')[i];
  if (!el) return; // a lesson's targets are for its slider sims; a trace step has none
  el.value = String(v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}, target);

// Plays the current step. Stops before a numeric step when stopAtNumeric is set.
async function playStep(page, { sliderTargets = [], stopAtNumeric = false, shots = '' } = {}) {
  await settle(page);
  if (await page.locator('.code-editor').count()) {
    // a Python code step: wait for Python (or for the step to turn into its question)
    await page.waitForFunction(() => document.querySelector('.py-note')
      || (document.querySelector('.code-editor') && !document.querySelector('.footer .btn-primary').disabled), null, { timeout: 120000 });
    if (await page.locator('.py-note').count()) return playStep(page, { sliderTargets, stopAtNumeric, shots });
    if (shots) await shot(page, `${shots}-code`);
    await primary(page).click(); // the starter code doesn't pass
    await page.locator('.banner.wrong').waitFor({ timeout: 30000 });
    const reference = await page.locator('.banner .reference pre').textContent();
    await settle(page);
    await page.locator('.banner button', { hasText: 'Try again' }).click();
    await settle(page);
    await page.fill('.code-editor', reference);
    await primary(page).click();
    await page.locator('.banner.correct').waitFor({ timeout: 30000 });
    await settle(page);
    await page.locator('.banner button', { hasText: 'Continue' }).click();
    return;
  }
  if (await page.locator('.options').count()) {
    const n = await page.locator('.option').count();
    for (let k = 0; k < n; k++) {
      await page.locator('.option').nth(k).click();
      await primary(page).click();
      await page.locator('.banner:not([hidden])').waitFor();
      await settle(page);
      if (await page.locator('.banner.correct').count()) break;
      await page.locator('.banner button', { hasText: 'Try again' }).click();
      await settle(page);
    }
    await page.locator('.banner button', { hasText: 'Continue' }).click();
    return;
  }
  if (await page.locator('.answer-input').count()) {
    if (stopAtNumeric) return 'numeric';
    await page.fill('.answer-input', '999');
    await settle(page);
    await primary(page).click();
    await page.locator('.banner:not([hidden])').waitFor();
    await settle(page);
    if (await page.locator('.banner.correct').count()) {
      // some generated values make 999 right (e.g. a 1 kΩ answer within 1%)
      await page.locator('.banner button', { hasText: 'Continue' }).click();
      return;
    }
    const answer = await page.locator('.correct-answer b').innerText();
    await settle(page);
    await page.locator('.banner button', { hasText: 'Try again' }).click();
    await settle(page);
    await page.fill('.answer-input', answer);
    await primary(page).click();
    await page.locator('.banner.correct').waitFor();
    await settle(page);
    await page.locator('.banner button', { hasText: 'Continue' }).click();
    return;
  }
  if ((await page.locator('.step .sim').count()) && (await primary(page).innerText()) === 'Check') {
    // any sim-task (slider, step button, switches, logic pads): grade as-is (wrong), then move on
    await primary(page).click();
    await page.locator('.banner:not([hidden])').waitFor();
    await settle(page);
    await page.locator('.banner button', { hasText: 'Continue' }).click();
    return;
  }
  const flips = page.locator('.step .lg-pad, .step button.toggle');
  if ((await flips.count()) && !(await page.locator('.step input[type=range], .step .step-add').count())) {
    // a sim of on/off switches (logic pads or toggles): walk every setting in Gray-code order
    // (one flip per move) until the goal is met
    if (shots) await shot(page, `${shots}-sim`);
    // a latch or flip-flop remembers, so its goal can need taps in a set order: those first
    for (const t of sliderTargets.filter((x) => x?.pad !== undefined)) {
      if (await primary(page).isEnabled()) break;
      const pad = page.locator(`.step .lg-pad[data-input="${t.pad}"]`);
      if (await pad.count()) await pad.click();
    }
    const n = await flips.count();
    for (let k = 1; k < 2 ** n && !(await primary(page).isEnabled()); k++) {
      await flips.nth(Math.log2(k & -k)).click();
    }
    assert.ok(await primary(page).isEnabled(), 'sim goal reached by flipping switches');
    await primary(page).click();
    return;
  }
  const adder = page.locator('.step .step-add');
  if ((await adder.count()) && (await primary(page).innerText()) === 'Continue') {
    // a step-button sim: set any slider targets, then press it until the goal is met
    if (shots) await shot(page, `${shots}-sim`);
    for (const v of sliderTargets) await setSlider(page, v);
    while (!(await primary(page).isEnabled()) && (await adder.first().isEnabled())) await adder.first().click();
    assert.ok(await primary(page).isEnabled(), 'sim goal reached with the step button');
    await primary(page).click();
    return;
  }
  if (await page.locator('.step input[type=range]').count()) {
    if (shots) await shot(page, `${shots}-sim`);
    const max = await page.locator('.step input[type=range]').first().getAttribute('max');
    for (const v of [...sliderTargets, max]) {
      if (await primary(page).isEnabled()) break;
      await setSlider(page, v);
    }
    assert.ok(await primary(page).isEnabled(), 'sim goal reached, Continue enabled');
  }
  await primary(page).click(); // explain or sim → Continue
}

async function playLesson(page, id, opts = {}) {
  await page.goto(`${BASE}#lesson-${id}`);
  await page.locator('.step-text').waitFor();
  for (let guard = 0; guard < 20; guard++) {
    if (await page.locator('.end').count()) return 'end';
    if (opts.until && (await opts.until(page))) return 'until';
    const r = await playStep(page, opts);
    if (r === 'numeric') return r;
  }
  throw new Error(`lesson ${id} did not finish`);
}

try {
  await waitForServer();
  browser = await chromium.launch();

  // 1. Fresh picker: four levels, 18 tiles, and every subject has lessons
  const page = await newPage(375, 800);
  await page.goto(BASE);
  await page.locator('.tile').first().waitFor();
  assert.equal(await page.locator('.home-header h1').innerText(), 'Circuit Path');
  assert.equal(await page.locator('.level-title').count(), 4);
  assert.equal(await page.locator('.tile').count(), 18);
  assert.equal(await page.locator('.tile .soon').count(), 0);
  const caTile = page.locator('a.tile[href="#subject-ca"]');
  // lessons per subject: 3 per built unit (every subject has two; stages 11 to 14 add a third;
  // stage 16 adds a fourth to the circuit subjects, stage 17 to the digital and programming ones,
  // stage 18 to robotics, RF, AI and PCB, stage 19 to the maths and physics subjects: now all 18;
  // stage 20 adds a fifth to circuit analysis, electronics, analog and power, stage 21 to
  // architecture, embedded, Python and C++, stage 22 to robotics, RF, AI, PCB and physics, stage 23
  // to Calculus II and III; stage 24 adds Circuit Analysis units 6 and 7, stage 25 units 8 and 9,
  // stage 26 C++ unit 6)
  const TWO_UNITS = new Set(['ca', 'el', 'semi', 'analog', 'power', 'logic', 'arch', 'emb', 'py', 'cpp', 'robo', 'rf', 'ai', 'pcb', 'calc1', 'calc2', 'calc3', 'phys']);
  const THREE_UNITS = new Set(['ca', 'el', 'semi', 'analog', 'power', 'logic', 'arch', 'emb', 'py', 'cpp', 'robo', 'rf', 'ai', 'pcb', 'calc1', 'calc2', 'calc3', 'phys']);
  const FOUR_UNITS = new Set(['ca', 'el', 'semi', 'analog', 'power', 'logic', 'arch', 'emb', 'py', 'cpp', 'robo', 'rf', 'ai', 'pcb', 'calc1', 'calc2', 'calc3', 'phys']);
  const FIVE_UNITS = new Set(['ca', 'el', 'analog', 'power', 'arch', 'emb', 'py', 'cpp', 'robo', 'rf', 'ai', 'pcb', 'calc2', 'calc3', 'phys']);
  const NINE_UNITS = new Set(['ca']);
  const SIX_UNITS = new Set(['cpp']);
  const total = (id) => (NINE_UNITS.has(id) ? 27 : SIX_UNITS.has(id) ? 18 : FIVE_UNITS.has(id) ? 15 : FOUR_UNITS.has(id) ? 12 : THREE_UNITS.has(id) ? 9 : TWO_UNITS.has(id) ? 6 : 3);
  assert.equal(await caTile.locator('.tile-count').innerText(), `0/${total('ca')}`);
  for (const id of ['calc1', 'calc2', 'calc3', 'phys', 'logic', 'arch', 'el', 'emb', 'semi', 'analog', 'power', 'py', 'cpp', 'robo', 'rf', 'ai', 'pcb']) {
    assert.equal(await page.locator(`a.tile[href="#subject-${id}"] .tile-count`).innerText(), `0/${total(id)}`, `${id} tile`);
  }
  assert.equal(await page.locator('a.continue').count(), 0, 'no Continue row before playing');
  await shot(page, 'home-375');

  // 2. The Circuit Analysis page holds the lesson path
  await caTile.click();
  await page.locator('.unit-card').first().waitFor();
  assert.equal(await page.locator('.unit-card').first().locator('a.lesson').count(), 3);
  assert.equal(await page.locator('.coming-soon').count(), 0, 'every Circuit Analysis unit is playable (stage 25)');
  assert.equal(await page.locator('a.back').count(), 1);
  await shot(page, 'subject-375');

  // 3. Play ca-u1-l1 to the end
  assert.equal(await playLesson(page, 'ca-u1-l1', { shots: 'l1-375' }), 'end');
  assert.equal(await page.locator('.end h1').innerText(), 'Lesson complete!');
  const earned = Number((await page.locator('.end-value').first().innerText()).replace('+', ''));
  assert.ok(earned > 0, `XP earned ${earned}`);
  // the lesson credits the textbook sections it is based on; links open in a new tab
  const credits = page.locator('.end-sources li');
  assert.ok((await credits.count()) >= 1, 'end screen lists the lesson sources');
  for (const a of await page.locator('.end-sources a').all()) {
    assert.match(await a.getAttribute('href'), /^https:\/\//);
    assert.equal(await a.getAttribute('target'), '_blank');
    assert.match(await a.getAttribute('rel'), /noopener/);
  }
  await shot(page, 'end-375');
  await page.locator('a', { hasText: 'Back to path' }).click();
  await page.locator('.unit-card').first().waitFor();
  assert.match(page.url(), /#subject-ca$/, 'Back to path goes to the subject page');
  assert.equal(await page.locator('a.lesson[href="#lesson-ca-u1-l1"].done').count(), 1, 'ca-u1-l1 marked done');
  assert.match(await page.locator('.stat.xp').innerText(), /⭐ [1-9]\d* XP/);
  assert.equal(await page.locator('.stat.streak').innerText(), '🔥 1');
  await page.locator('a.back').click();
  await page.locator('.tile').first().waitFor();
  assert.equal(await caTile.locator('.tile-count').innerText(), `1/${total('ca')}`);
  assert.equal(await page.locator('a.continue').getAttribute('href'), '#lesson-ca-u1-l2', 'Continue points at the next lesson');

  // 3b. A graph lesson plays to the end; its end screen credits OpenStax Calculus
  assert.equal(await playLesson(page, 'calc1-u1-l2', { sliderTargets: [0.1], shots: 'calc1-l2-375' }), 'end');
  assert.equal(await page.locator('.end h1').innerText(), 'Lesson complete!');
  assert.match(await page.locator('.end-sources a').first().getAttribute('href'),
    /^https:\/\/openstax\.org\/books\/calculus-volume-1\/pages\/3-1-defining-the-derivative$/);
  await shot(page, 'calc1-end-375');

  // At the hole the readout says "undefined" rather than NaN or a number
  await page.goto(`${BASE}#lesson-calc1-u1-l1`);
  await page.locator('.step-text').waitFor();
  await settle(page);
  await primary(page).click();
  await page.locator('.step input[type=range]').waitFor();
  await setSlider(page, 1);
  assert.equal(await page.locator('.readout-value').nth(1).innerText(), 'undefined', 'f(1) reads undefined');
  await setSlider(page, 0.95);
  assert.equal(await page.locator('.readout-value').nth(1).innerText(), '1.95');
  assert.ok(await primary(page).isEnabled(), 'within 0.1 of 1 meets the goal');

  // 3c. The step button: counts up, stops at its max, Reset goes back; the goal needs 6 terms (5 presses)
  await page.goto(`${BASE}#lesson-calc2-u1-l3`);
  await page.locator('.step-text').waitFor();
  await settle(page);
  await primary(page).click();
  const add = page.locator('.step .step-add');
  await add.waitFor();
  const count = page.locator('.step .control-step output');
  assert.equal(await count.innerText(), '1');
  assert.equal(await add.innerText(), '＋ Add a term');
  for (let k = 1; k <= 4; k++) await add.click();
  assert.equal(await count.innerText(), '5');
  assert.ok(!(await primary(page).isEnabled()), 'goal not met at 5 terms');
  await add.click();
  assert.ok(await primary(page).isEnabled(), 'goal met at 6 terms');
  while (await add.isEnabled()) await add.click();
  assert.equal(await count.innerText(), '12', 'step button stops at its max');
  await shot(page, 'calc2-series-375');
  await page.locator('.step .step-reset').click();
  assert.equal(await count.innerText(), '1', 'Reset goes back to the start');
  assert.ok(await add.isEnabled());

  // 3d. The toggle flips aria-pressed and the readout changes
  await page.goto(`${BASE}#lesson-calc2-u1-l1`);
  await page.locator('.step-text').waitFor();
  await settle(page);
  await primary(page).click();
  const toggle = page.locator('.step button.toggle');
  await toggle.waitFor();
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
  const leftSum = await page.locator('.readout-value').first().innerText();
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
  assert.notEqual(await page.locator('.readout-value').first().innerText(), leftSum, 'right sum differs from left sum');
  await shot(page, 'calc2-riemann-375');

  // 3e. Logic pads: tapping lights the lamp and moves the truth table's row; Space flips
  // a focused pad and focus stays on it
  await page.goto(`${BASE}#lesson-logic-u1-l1`);
  await page.locator('.step-text').waitFor();
  await settle(page);
  await primary(page).click();
  const padA = page.locator('.step .lg-pad[data-input="A"]');
  const padB = page.locator('.step .lg-pad[data-input="B"]');
  await padA.waitFor();
  assert.ok(!(await primary(page).isEnabled()), 'AND goal not met at the start');
  await padA.click();
  assert.equal(await page.locator('.step .lg-lamp[data-output="Y"].on').count(), 0, 'AND with only A is dark');
  await padB.click();
  assert.equal(await page.locator('.step .lg-lamp[data-output="Y"].on').count(), 1, 'AND lamp lights with A and B');
  assert.equal(await page.locator('.step table.truth tbody tr').last().getAttribute('class'), 'now', 'the 1 1 row is highlighted');
  assert.ok(await primary(page).isEnabled(), 'AND goal met');
  await shot(page, 'logic-and-375');
  await padA.focus();
  await page.keyboard.press('Space');
  assert.equal(await padA.getAttribute('aria-pressed'), 'false', 'Space flipped pad A');
  assert.equal(await page.evaluate(() => document.activeElement?.dataset?.input), 'A', 'focus stays on pad A');
  await page.keyboard.press('Enter');
  assert.equal(await padA.getAttribute('aria-pressed'), 'true', 'Enter flipped pad A back');
  // two quick taps on a pad flip it twice; they must not zoom the page on a phone
  assert.equal(await page.locator('.step svg.logic').evaluate((n) => getComputedStyle(n).touchAction), 'manipulation', 'logic circuit blocks double-tap zoom');

  // 3f. Every new lesson plays to the end: logic gates, bits and hex, adders, the toy CPU
  for (const id of ['logic-u1-l1', 'logic-u1-l2', 'logic-u1-l3', 'arch-u1-l1', 'arch-u1-l2', 'arch-u1-l3']) {
    assert.equal(await playLesson(page, id, { shots: `${id}-375` }), 'end', `${id} plays to the end`);
  }
  assert.match(await page.locator('.end-sources a').first().getAttribute('href'), /^https:\/\/diveintosystems\.org\/book\//);

  // 3g. The LED lights when its switch closes and goes dark when it opens
  await page.goto(`${BASE}#lesson-el-u1-l1`);
  await page.locator('.step-text').waitFor();
  await settle(page);
  await primary(page).click();
  const ledGlow = page.locator('.step .sim .glow');
  await ledGlow.waitFor({ state: 'attached' });
  const glowLevel = async () => Number(await ledGlow.getAttribute('opacity'));
  assert.ok((await glowLevel()) < 0.05, 'LED dark with the switch open');
  await page.locator('.step button.toggle').click();
  assert.ok((await glowLevel()) > 0.5, 'LED lit with the switch closed');
  await shot(page, 'led-on-375');
  await page.locator('.step button.toggle').click();
  assert.ok((await glowLevel()) < 0.05, 'LED dark again with the switch open');
  await page.goto(BASE); // leave the lesson, so playing it again starts from its first step
  await page.locator('.tile').first().waitFor();

  // 3h. The five circuit starters play to the end (slider targets reach each sim's goal)
  const circuitLessons = {
    'el-u1-l1': [], 'el-u1-l2': [350], 'el-u1-l3': [],
    'emb-u1-l1': [1.6], 'emb-u1-l2': [750], 'emb-u1-l3': [],
    'semi-u1-l1': [0], 'semi-u1-l2': [3], 'semi-u1-l3': [0.7],
    'analog-u1-l1': [], 'analog-u1-l2': [{ i: 1, v: 4000 }, { i: 1, v: 20000 }], 'analog-u1-l3': [160],
    'power-u1-l1': [], 'power-u1-l2': [], 'power-u1-l3': [0.25],
  };
  for (const [id, sliderTargets] of Object.entries(circuitLessons)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }

  // 3i. Python and C++ play to the end; Python code steps run real Python (Pyodide from the CDN)
  const programLessons = {
    'py-u1-l1': [], 'py-u1-l2': [{ i: 0, v: 9 }, { i: 1, v: 450 }], 'py-u1-l3': [20],
    'cpp-u1-l1': [], 'cpp-u1-l2': [{ i: 0, v: 1 }], 'cpp-u1-l3': [],
  };
  for (const [id, sliderTargets] of Object.entries(programLessons)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }

  // 3i2. The last four starters play to the end
  const lastFour = {
    'robo-u1-l1': [100], 'robo-u1-l2': [{ i: 0, v: 0 }, { i: 1, v: 90 }], 'robo-u1-l3': [],
    'rf-u1-l1': [600], 'rf-u1-l2': [20], 'rf-u1-l3': [0.5],
    'ai-u1-l1': [{ i: 0, v: 2 }, { i: 1, v: 1 }], 'ai-u1-l2': [0.5], 'ai-u1-l3': [{ i: 1, v: 1 }, { i: 2, v: -1.5 }],
    'pcb-u1-l1': [], 'pcb-u1-l2': [{ i: 1, v: 1 }], 'pcb-u1-l3': [],
  };
  for (const [id, sliderTargets] of Object.entries(lastFour)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }

  // 3i3. The circuit second units play to the end; each subject page lists unit 2 and its
  // Practice round opens
  const secondUnits = {
    'ca-u2-l1': [3000], 'ca-u2-l2': [1000], 'ca-u2-l3': [2000],
    'el-u2-l1': [3], 'el-u2-l2': [800], 'el-u2-l3': [8.5],
    'semi-u2-l1': [], 'semi-u2-l2': [0.8], 'semi-u2-l3': [14],
    'analog-u2-l1': [8], 'analog-u2-l2': [3], 'analog-u2-l3': [{ flip: 0 }, 8],
    'power-u2-l1': [0.75], 'power-u2-l2': [0.6], 'power-u2-l3': [0.5],
  };
  for (const [id, sliderTargets] of Object.entries(secondUnits)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  for (const id of ['ca', 'el', 'semi', 'analog', 'power']) {
    await page.goto(`${BASE}#subject-${id}`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.unit-card').nth(1).locator('a.lesson').count(), 3, `${id} unit 2 is playable`);
    await page.goto(`${BASE}#practice-${id}-u2`);
    await page.locator('.step-text').waitFor();
    assert.equal(await page.evaluate(() => location.hash), `#practice-${id}-u2`, `${id}-u2 Practice opens`);
  }
  // 3i4. The digital and programming second units play to the end too. Switch-only sims
  // (logic pads, the K-map, the 4 bits) are walked automatically; trace steps ignore targets.
  const stage8Units = {
    'logic-u2-l1': [], 'logic-u2-l2': [], 'logic-u2-l3': [],
    'arch-u2-l1': [], 'arch-u2-l2': [{ i: 0, v: 3 }, { i: 1, v: 5 }, { flip: 0 }], 'arch-u2-l3': [{ i: 0, v: 3 }, { i: 2, v: 5 }],
    'emb-u2-l1': [], 'emb-u2-l2': [160000], 'emb-u2-l3': [2000],
    'py-u2-l1': [3], 'py-u2-l2': [500], 'py-u2-l3': [5],
    'cpp-u2-l1': [7], 'cpp-u2-l2': [1500], 'cpp-u2-l3': [6],
  };
  for (const [id, sliderTargets] of Object.entries(stage8Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  for (const id of ['logic', 'arch', 'emb', 'py', 'cpp']) {
    await page.goto(`${BASE}#subject-${id}`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.unit-card').nth(1).locator('a.lesson').count(), 3, `${id} unit 2 is playable`);
    await page.goto(`${BASE}#practice-${id}-u2`);
    await page.locator('.step-text').waitFor();
    assert.equal(await page.evaluate(() => location.hash), `#practice-${id}-u2`, `${id}-u2 Practice opens`);
  }
  // 3i5. The robotics, RF, AI and PCB second units play to the end. A switch-and-step sim
  // flips its switch ({ flip: 0 }) and then presses its step button until the goal is met.
  const stage9Units = {
    'robo-u2-l1': [600], 'robo-u2-l2': [0.12], 'robo-u2-l3': [25],
    'rf-u2-l1': [0.5], 'rf-u2-l2': [4], 'rf-u2-l3': [{ i: 0, v: 20 }, { i: 1, v: 10 }],
    'ai-u2-l1': [{ i: 2, v: 2 }, { i: 0, v: -1 }], 'ai-u2-l2': [0.95], 'ai-u2-l3': [0.35],
    'pcb-u2-l1': [{ flip: 0 }], 'pcb-u2-l2': [10], 'pcb-u2-l3': [{ flip: 0 }],
  };
  for (const [id, sliderTargets] of Object.entries(stage9Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  for (const id of ['robo', 'rf', 'ai', 'pcb']) {
    await page.goto(`${BASE}#subject-${id}`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.unit-card').nth(1).locator('a.lesson').count(), 3, `${id} unit 2 is playable`);
    await page.goto(`${BASE}#practice-${id}-u2`);
    await page.locator('.step-text').waitFor();
    assert.equal(await page.evaluate(() => location.hash), `#practice-${id}-u2`, `${id}-u2 Practice opens`);
  }
  // 3i6. The calculus and physics second units play to the end. The numerical-integration
  // sim switches to the midpoint rule ({ flip: 0 }) before setting n.
  const stage10Units = {
    'calc1-u2-l1': [Math.PI], 'calc1-u2-l2': [0.1], 'calc1-u2-l3': [3],
    'calc2-u2-l1': [1.2], 'calc2-u2-l2': [3.2], 'calc2-u2-l3': [{ flip: 0 }, 4],
    'calc3-u2-l1': [135], 'calc3-u2-l2': [{ i: 0, v: 0 }, { i: 1, v: 0 }], 'calc3-u2-l3': [{ i: 0, v: 0.2 }, { i: 1, v: 0 }],
    'phys-u2-l1': [{ i: 1, v: 10 }], 'phys-u2-l2': [5], 'phys-u2-l3': [40],
  };
  for (const [id, sliderTargets] of Object.entries(stage10Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  for (const id of ['calc1', 'calc2', 'calc3', 'phys']) {
    await page.goto(`${BASE}#subject-${id}`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.unit-card').nth(1).locator('a.lesson').count(), 3, `${id} unit 2 is playable`);
    await page.goto(`${BASE}#practice-${id}-u2`);
    await page.locator('.step-text').waitFor();
    assert.equal(await page.evaluate(() => location.hash), `#practice-${id}-u2`, `${id}-u2 Practice opens`);
  }
  // 3i7. The five circuit third units play to the end (stage 11).
  const stage11Units = {
    'ca-u3-l1': [4], 'ca-u3-l2': [6000], 'ca-u3-l3': [{ flip: 0 }, { flip: 1 }],
    'el-u3-l1': [2.5], 'el-u3-l2': [{ flip: 0 }, 5000], 'el-u3-l3': [{ flip: 0 }, 1],
    'semi-u3-l1': [40e-6], 'semi-u3-l2': [{ i: 0, v: 30e-6 }, { i: 1, v: 0 }], 'semi-u3-l3': [0.7],
    'analog-u3-l1': [17000], 'analog-u3-l2': [0.002], 'analog-u3-l3': [100],
    'power-u3-l1': [12], 'power-u3-l2': [{ flip: 0 }, 17], 'power-u3-l3': [0.002],
  };
  for (const [id, sliderTargets] of Object.entries(stage11Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  for (const id of ['ca', 'el', 'semi', 'analog', 'power']) {
    await page.goto(`${BASE}#subject-${id}`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.unit-card').nth(2).locator('a.lesson').count(), 3, `${id} unit 3 is playable`);
    await page.goto(`${BASE}#practice-${id}-u3`);
    await page.locator('.step-text').waitFor();
    assert.equal(await page.evaluate(() => location.hash), `#practice-${id}-u3`, `${id}-u3 Practice opens`);
  }
  // 3i8. The digital and programming third units play to the end (stage 12). A latch or
  // flip-flop remembers, so its sim taps the pads given ({ pad }), in order, before the walk.
  const stage12Units = {
    'logic-u3-l1': [{ pad: 'S' }, { pad: 'S' }],
    'logic-u3-l2': [{ pad: 'D' }, { pad: 'E' }, { pad: 'E' }, { pad: 'D' }],
    'logic-u3-l3': [{ pad: 'D' }, { pad: 'CLK' }, { pad: 'D' }],
    'arch-u3-l1': [{ pad: 'D1' }, { pad: 'CLK' }, { pad: 'D1' }, { pad: 'D0' }], 'arch-u3-l2': [13], 'arch-u3-l3': [],
    'emb-u3-l1': [2.3], 'emb-u3-l2': [10], 'emb-u3-l3': [1500],
    'py-u3-l1': [{ i: 0, v: 6 }, { i: 1, v: 3000 }], 'py-u3-l2': [{ i: 0, v: 12 }, { i: 1, v: 1000 }], 'py-u3-l3': [],
    'cpp-u3-l1': [7], 'cpp-u3-l2': [], 'cpp-u3-l3': [],
  };
  for (const [id, sliderTargets] of Object.entries(stage12Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  for (const id of ['logic', 'arch', 'emb', 'py', 'cpp']) {
    await page.goto(`${BASE}#subject-${id}`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.unit-card').nth(2).locator('a.lesson').count(), 3, `${id} unit 3 is playable`);
    await page.goto(`${BASE}#practice-${id}-u3`);
    await page.locator('.step-text').waitFor();
    assert.equal(await page.evaluate(() => location.hash), `#practice-${id}-u3`, `${id}-u3 Practice opens`);
  }
  // 3i9. The robotics, RF, AI and PCB third units play to the end (stage 13). The vias lesson's
  // crossing sim walks its switch; its via sim takes a 1 mm hole and two vias.
  const stage13Units = {
    'robo-u3-l1': [150], 'robo-u3-l2': [{ i: 0, v: -5 }, { i: 1, v: 5 }], 'robo-u3-l3': [{ i: 0, v: -180 }, { i: 1, v: 180 }],
    'rf-u3-l1': [2.3], 'rf-u3-l2': [50], 'rf-u3-l3': [50],
    'ai-u3-l1': [-1], 'ai-u3-l2': [-1], 'ai-u3-l3': [1.5],
    'pcb-u3-l1': [45], 'pcb-u3-l2': [{ i: 0, v: 1 }, { i: 1, v: 2 }], 'pcb-u3-l3': [{ flip: 0 }],
  };
  for (const [id, sliderTargets] of Object.entries(stage13Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  for (const id of ['robo', 'rf', 'ai', 'pcb']) {
    await page.goto(`${BASE}#subject-${id}`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.unit-card').nth(2).locator('a.lesson').count(), 3, `${id} unit 3 is playable`);
    await page.goto(`${BASE}#practice-${id}-u3`);
    await page.locator('.step-text').waitFor();
    assert.equal(await page.evaluate(() => location.hash), `#practice-${id}-u3`, `${id}-u3 Practice opens`);
  }
  // 3i10. The maths and physics third units play to the end (stage 14): the matched load, a
  // charging rate, the small-signal limit, a charge, an average, an RMS, a fine grid, the
  // half-charge slice, enough rings, an attracting pair, the null point and a 10 kV/m gap.
  const stage14Units = {
    'calc1-u3-l1': [20], 'calc1-u3-l2': [{ i: 0, v: 1 }, { i: 1, v: 2 }], 'calc1-u3-l3': [3],
    'calc2-u3-l1': [4], 'calc2-u3-l2': [6.25], 'calc2-u3-l3': [7],
    'calc3-u3-l1': [{ i: 0, v: 10 }, { i: 1, v: 10 }], 'calc3-u3-l2': [2.2], 'calc3-u3-l3': [10],
    'phys-u3-l1': [{ i: 0, v: 3 }, { i: 1, v: -4 }, { i: 2, v: 1 }], 'phys-u3-l2': [{ i: 0, v: 6 }, { i: 1, v: 0 }], 'phys-u3-l3': [{ i: 0, v: 50 }, { i: 1, v: 5 }],
  };
  for (const [id, sliderTargets] of Object.entries(stage14Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  for (const id of ['calc1', 'calc2', 'calc3', 'phys']) {
    await page.goto(`${BASE}#subject-${id}`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.unit-card').nth(2).locator('a.lesson').count(), 3, `${id} unit 3 is playable`);
    await page.goto(`${BASE}#practice-${id}-u3`);
    await page.locator('.step-text').waitFor();
    assert.equal(await page.evaluate(() => location.hash), `#practice-${id}-u3`, `${id}-u3 Practice opens`);
  }
  // 3i11. The five circuit fourth units play to the end (stage 16): a 6 V load and a 4 mA
  // short (then 6 V across the Norton form), the matched load, one time constant, the smallest
  // capacitor that counts one press, a close 30 nF capacitor, 4 mA, the edge of the 3.5 V curve,
  // a 6.25 V gate, mid-supply bias, 4 mS, a gain of −3, the forward pair (by walking the
  // switches), 15 kHz at 50 %, and the brake through 3 Ω.
  const stage16Units = {
    'ca-u4-l1': [6000], 'ca-u4-l2': [6000, { flip: 0 }], 'ca-u4-l3': [2000],
    'el-u4-l1': [{ i: 1, v: 0.1 }], 'el-u4-l2': [70], 'el-u4-l3': [{ flip: 0 }, 30],
    'semi-u4-l1': [3.5], 'semi-u4-l2': [{ i: 0, v: 3.5 }, { i: 1, v: 2 }], 'semi-u4-l3': [6.25],
    'analog-u4-l1': [120000], 'analog-u4-l2': [3.5], 'analog-u4-l3': [250],
    'power-u4-l1': [], 'power-u4-l2': [15000], 'power-u4-l3': [{ flip: 0 }, 3],
  };
  for (const [id, sliderTargets] of Object.entries(stage16Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  // 3i12. The digital and programming fourth units play to the end (stage 17): six CLK taps
  // count to 3, four to the mod-3 counter's 2, then N = 6; X and two clock pulses hold the
  // Moore machine; ADD R3, R1, R2; mode 3 with #8; the loop's line 7 (the step slider's 22nd
  // setting); K at 19200 baud; CS low and 8 clocks; a read from 0x48; a threshold of 600.
  // The trace sims press their step button, and the code steps run their reference answers.
  const CLK = { pad: 'CLK' };
  const stage17Units = {
    'logic-u4-l1': [CLK, CLK, CLK, CLK, CLK, CLK], 'logic-u4-l2': [CLK, CLK, CLK, CLK, 6], 'logic-u4-l3': [{ pad: 'X' }, CLK, CLK, CLK],
    'arch-u4-l1': [{ i: 0, v: 1 }, { i: 1, v: 3 }, { i: 2, v: 1 }, { i: 3, v: 2 }], 'arch-u4-l2': [{ i: 0, v: 3 }, { i: 1, v: 8 }], 'arch-u4-l3': [22],
    'emb-u4-l1': [{ i: 0, v: 4 }, { i: 1, v: 11 }, { i: 2, v: 19200 }], 'emb-u4-l2': [{ flip: 0 }, 8], 'emb-u4-l3': [{ i: 0, v: 4 }, { i: 1, v: 8 }, { flip: 0 }],
    'py-u4-l1': [], 'py-u4-l2': [], 'py-u4-l3': [],
    'cpp-u4-l1': [], 'cpp-u4-l2': [], 'cpp-u4-l3': [600],
  };
  for (const [id, sliderTargets] of Object.entries(stage17Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  // 3i13. The robotics, RF, AI and PCB fourth units play to the end (stage 18): Ki = 20 on the
  // ramp, Kd = 2, the PID gains 3/1.2/1; a 4 kHz tone, Δf 50 kHz at 10 kHz, 1011 in BPSK;
  // degree 5, degree 5 from 7 points, the 7th decay setting; 0.15 mm traces at 0.15 mm, a
  // 1.5 mm pad, and 575 V.
  const stage18Units = {
    'robo-u4-l1': [{ i: 1, v: 20 }], 'robo-u4-l2': [{ i: 1, v: 2 }], 'robo-u4-l3': [{ i: 0, v: 3 }, { i: 1, v: 1.2 }, { i: 2, v: 1 }],
    'rf-u4-l1': [4], 'rf-u4-l2': [{ i: 0, v: 50 }, { i: 1, v: 10 }], 'rf-u4-l3': [{ i: 0, v: 11 }, { i: 1, v: 2 }],
    'ai-u4-l1': [5], 'ai-u4-l2': [{ i: 0, v: 5 }, { i: 1, v: 7 }], 'ai-u4-l3': [6],
    'pcb-u4-l1': [{ i: 0, v: 0.15 }, { i: 1, v: 0.15 }], 'pcb-u4-l2': [1.5], 'pcb-u4-l3': [575],
  };
  for (const [id, sliderTargets] of Object.entries(stage18Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  // 3i14. The maths and physics fourth units play to the end (stage 19): F = t³ − 2t², v(0) = −2 V
  // with a 0.75 mA/ms ramp, 10 mA for 30 ms; r = −0.5 then k = 0.4, N = 6, series 1 to 20 terms;
  // the swirl at (2, 0), the swirl field with W at the origin, (−y, x); +2 µC at 300 m/s towards
  // −x in 0.5 T, 10 A at 2 cm, I₂ turned to −10 A. (Each target was checked against its goal.)
  const stage19Units = {
    'calc1-u4-l1': [{ i: 0, v: 1 }, { i: 1, v: -2 }], 'calc1-u4-l2': [{ i: 0, v: -2 }, { i: 1, v: 0.75 }], 'calc1-u4-l3': [{ i: 0, v: 10 }, { i: 1, v: 30 }],
    'calc2-u4-l1': [-0.5, 0.4], 'calc2-u4-l2': [6], 'calc2-u4-l3': [{ i: 0, v: 1 }, { i: 1, v: 20 }],
    'calc3-u4-l1': [{ i: 0, v: 2 }, { i: 1, v: 2 }, { i: 2, v: 0 }], 'calc3-u4-l2': [1], 'calc3-u4-l3': [{ i: 0, v: 0 }, { i: 1, v: -1 }, { i: 2, v: 1 }, { i: 3, v: 0 }],
    'phys-u4-l1': [{ i: 0, v: 300 }, { i: 1, v: 0.5 }, { i: 2, v: 180 }], 'phys-u4-l2': [{ i: 0, v: 10 }, { i: 1, v: 2 }], 'phys-u4-l3': [{ i: 1, v: -10 }],
  };
  for (const [id, sliderTargets] of Object.entries(stage19Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  for (const id of FOUR_UNITS) {
    await page.goto(`${BASE}#subject-${id}`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.unit-card').nth(3).locator('a.lesson').count(), 3, `${id} unit 4 is playable`);
    await page.goto(`${BASE}#practice-${id}-u4`);
    await page.locator('.step-text').waitFor();
    assert.equal(await page.evaluate(() => location.hash), `#practice-${id}-u4`, `${id}-u4 Practice opens`);
  }
  // 3i15. The circuit fifth units play to the end (stage 20): Rf = 12 kΩ for a gain of 7, then the
  // buffer switched in; Rf = 10 kΩ for −(V1 + V2), and the DAC's bits walked to −2 V; V1 = V2 = 3 V,
  // then R2 = 150 kΩ; R = 10 kΩ at 25 °C; Vref = 1.5 V; the dial at +1.5 Ω, then 0.7 Ω of strain 20 °C
  // warmer; 4 × 25; 0.8 µF; noise gain 20 on 5 MHz; 20 W on 3 °C/W; heatsink #2 at 50 °C; 15 A at 60 °C.
  // (Each target was checked against its goal.)
  const stage20Units = {
    'ca-u5-l1': [{ i: 1, v: 12000 }, { flip: 0 }], 'ca-u5-l2': [{ i: 2, v: 10000 }], 'ca-u5-l3': [{ i: 0, v: 3 }, 150000],
    'el-u5-l1': [{ i: 1, v: 10000 }], 'el-u5-l2': [{ i: 1, v: 1.5 }], 'el-u5-l3': [1.5, { i: 0, v: 0.7 }, { i: 1, v: 20 }],
    'analog-u5-l1': [{ i: 0, v: 4 }, { i: 1, v: 25 }], 'analog-u5-l2': [8e-7], 'analog-u5-l3': [{ i: 1, v: 20 }, { i: 0, v: 5000000 }],
    'power-u5-l1': [{ i: 0, v: 20 }, { i: 1, v: 3 }], 'power-u5-l2': [{ i: 1, v: 50 }, { i: 0, v: 2 }], 'power-u5-l3': [{ i: 1, v: 60 }, { i: 0, v: 15 }],
  };
  for (const [id, sliderTargets] of Object.entries(stage20Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  // 3i16. The digital and programming fifth units play to the end (stage 21): a pipelined
  // 5-stage run of 9 instructions; a 2-instruction gap without forwarding, 95 % accuracy; stride
  // 4, B 1152 bytes on; interrupts on; a 5 µs handler at 20 kHz; one race with the guard on;
  // the axis 1.5 to 4; 5 bins; a 4-sample window; no sensor wired. The trace sims press their
  // step button. (Each target was checked against its goal.)
  const stage21Units = {
    'arch-u5-l1': [{ flip: 0 }, { i: 1, v: 5 }, { i: 0, v: 9 }], 'arch-u5-l2': [2, 95], 'arch-u5-l3': [4, 1152],
    'emb-u5-l1': [{ flip: 0 }], 'emb-u5-l2': [{ i: 0, v: 5 }], 'emb-u5-l3': [{ flip: 0 }, 1],
    'py-u5-l1': [{ i: 0, v: 1.5 }, { i: 1, v: 4 }], 'py-u5-l2': [5], 'py-u5-l3': [4],
    'cpp-u5-l1': [], 'cpp-u5-l2': [], 'cpp-u5-l3': [{ flip: 0 }],
  };
  for (const [id, sliderTargets] of Object.entries(stage21Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  // 3i17. The robotics, RF, AI, PCB and physics fifth units play to the end (stage 22): the
  // breadth-first wave stepped to 16 (it reaches G at 12), then the door at row 3; mud 3 wide;
  // η = 2; 13 km at 1800 MHz; 12 dBi on each antenna at 10 dBm; NF 6 dB on 600 kHz, then 12 dBi at 25 km; the third centre
  // at (8, 8); 3 rounds, then start pick 2; k = 3; the paste layer alone (switches flipped in
  // turn); the 3.2 mm hole at (4, 4); U1 at (22, 14) turned 90°; 5 Hz at 0.5 s; the reflection at
  // 0.25 s, then 60 Hz; 1500 MHz with εr = 4. (Each target was checked against its goal.)
  const stage22Units = {
    'robo-u5-l1': [16, 3], 'robo-u5-l2': [3], 'robo-u5-l3': [2],
    'rf-u5-l1': [{ i: 0, v: 1800 }, { i: 1, v: 13 }], 'rf-u5-l2': [{ i: 1, v: 12 }], 'rf-u5-l3': [{ i: 1, v: 6 }, { i: 0, v: 600 }, { i: 1, v: 25 }, { i: 0, v: 12 }],
    'ai-u5-l1': [{ i: 0, v: 8 }, { i: 1, v: 8 }], 'ai-u5-l2': [3, 2], 'ai-u5-l3': [3],
    'pcb-u5-l1': [], 'pcb-u5-l2': [{ i: 0, v: 4 }, { i: 1, v: 4 }], 'pcb-u5-l3': [{ i: 0, v: 22 }, { i: 1, v: 14 }, { i: 2, v: 90 }],
    'phys-u5-l1': [5, { i: 1, v: 0.5 }], 'phys-u5-l2': [60, { flip: 0 }, { i: 0, v: 0.25 }], 'phys-u5-l3': [{ i: 0, v: 1500 }, { i: 1, v: 4 }],
  };
  for (const [id, sliderTargets] of Object.entries(stage22Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  // 3i18. The Calculus II and III fifth units play to the end (stage 23): cos at x = 3 to degree 10;
  // the geometric series at x = −1.2; the sin bound at x = 1.5, degree 7; the swirl arc of radius 2
  // (a quarter turn); the loop round wire B alone (centre 1); the plate tilted 60°. (Each target was
  // checked against its goal.)
  const stage23Units = {
    'calc2-u5-l1': [10], 'calc2-u5-l2': [-1.2], 'calc2-u5-l3': [{ i: 1, v: 1.5 }, { i: 0, v: 7 }],
    'calc3-u5-l1': [2], 'calc3-u5-l2': [1], 'calc3-u5-l3': [60],
  };
  for (const [id, sliderTargets] of Object.entries(stage23Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  // 3i19. Circuit Analysis units 6 and 7 play to the end (stage 24): 6 µF on the 1 V/ms ramp
  // (6 mA); the 20 mH coil on a 0.6 A/ms ramp (12 V); R1 = 6 kΩ, R2 = 3 kΩ (4 V, τ = 2 ms); a 90°
  // lead; the arrow at φ = 90°, ωt = 180° (−3 V), then the 2.5 V wave at 90° (6.5 V); the point
  // 2.5 − j6. (Each target was checked against its goal.)
  const stage24Units = {
    'ca-u6-l1': [6], 'ca-u6-l2': [{ i: 1, v: 0.6 }], 'ca-u6-l3': [6000, { i: 1, v: 3000 }],
    'ca-u7-l1': [{ i: 1, v: 90 }], 'ca-u7-l2': [90, { i: 1, v: 180 }], 'ca-u7-l3': [2.5, { i: 1, v: -6 }],
  };
  for (const [id, sliderTargets] of Object.entries(stage24Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  // 3i20. Circuit Analysis units 8 and 9 play to the end (stage 25): X_L = X_C at ω = 1000 rad/s;
  // R = 400 Ω (8 V across R); C = 1.5 µF (|v_n| = 4.8 V); θ = 60° (5 W); R = 40 Ω, X = 30 Ω
  // (200 VA at 0.8 lagging); C = 50 µF (PF above 0.95). (Each target was checked against its goal.)
  const stage25Units = {
    'ca-u8-l1': [1000], 'ca-u8-l2': [400], 'ca-u8-l3': [1.5e-6],
    'ca-u9-l1': [60], 'ca-u9-l2': [40, { i: 1, v: 30 }], 'ca-u9-l3': [50e-6],
  };
  for (const [id, sliderTargets] of Object.entries(stage25Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  // an AC circuit's dots swing: the coil figure's dots are somewhere else a moment later
  await page.goto(`${BASE}#lesson-ca-u8-l1`);
  await page.locator('.schematic .dot').first().waitFor();
  const dotsAt = () => page.evaluate(() => [...document.querySelectorAll('.schematic .dot')].map((d) => `${d.getAttribute('cx')},${d.getAttribute('cy')}`).join(' '));
  const dotsBefore = await dotsAt();
  await page.waitForTimeout(400);
  assert.notEqual(await dotsAt(), dotsBefore, 'AC dots move');
  for (const u of [6, 7, 8, 9]) {
    await page.goto(`${BASE}#subject-ca`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.unit-card').nth(u - 1).locator('a.lesson').count(), 3, `ca unit ${u} is playable`);
    await page.goto(`${BASE}#practice-ca-u${u}`);
    await page.locator('.step-text').waitFor();
    assert.equal(await page.evaluate(() => location.hash), `#practice-ca-u${u}`, `ca-u${u} Practice opens`);
  }
  // 3i21. C++ unit 6 plays to the end (stage 26): the traces step through; by reference (the
  // offset lands); charge 0 then use 100 (empty); a duty of 100 (3300 mV). After it no subject
  // has a "Coming soon" unit.
  const stage26Units = {
    'cpp-u6-l1': [{ flip: 0 }], 'cpp-u6-l2': [0, { i: 1, v: 100 }], 'cpp-u6-l3': [100],
  };
  for (const [id, sliderTargets] of Object.entries(stage26Units)) {
    try {
      assert.equal(await playLesson(page, id, { sliderTargets, shots: `${id}-375` }), 'end', `${id} plays to the end`);
    } catch (e) {
      e.message = `${id}: ${e.message}`;
      throw e;
    }
  }
  await page.goto(`${BASE}#practice-cpp-u6`);
  await page.locator('.step-text').waitFor();
  assert.equal(await page.evaluate(() => location.hash), '#practice-cpp-u6', 'cpp-u6 Practice opens');
  for (const id of ['ca', 'el', 'semi', 'analog', 'power', 'logic', 'arch', 'emb', 'py', 'cpp', 'robo', 'rf', 'ai', 'pcb', 'calc1', 'calc2', 'calc3', 'phys']) {
    await page.goto(`${BASE}#subject-${id}`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.coming-soon').count(), 0, `${id} has no "Coming soon" unit (stage 26)`);
  }
  for (const id of FIVE_UNITS) {
    await page.goto(`${BASE}#subject-${id}`);
    await page.locator('.unit-card').first().waitFor();
    assert.equal(await page.locator('.unit-card').nth(4).locator('a.lesson').count(), 3, `${id} unit 5 is playable`);
    await page.goto(`${BASE}#practice-${id}-u5`);
    await page.locator('.step-text').waitFor();
    assert.equal(await page.evaluate(() => location.hash), `#practice-${id}-u5`, `${id}-u5 Practice opens`);
  }
  await page.goto(BASE);
  await page.locator('.tile').first().waitFor();

  // 3j. A program that never ends is stopped, and the next run still works
  await page.goto(`${BASE}#lesson-py-u1-l1`);
  await page.locator('.step-text').waitFor();
  await settle(page);
  await primary(page).click(); // past the explain step
  await page.locator('.code-editor').waitFor();
  await page.waitForFunction(() => !document.querySelector('.code-run').disabled, null, { timeout: 120000 });
  await page.fill('.code-editor', 'while True:\n    pass');
  await page.locator('.code-run').click();
  await page.locator('.code-output .code-error', { hasText: 'Stopped' }).waitFor({ timeout: 20000 });
  await page.fill('.code-editor', "print('Circuit Path')");
  await page.waitForFunction(() => !document.querySelector('.code-run').disabled, null, { timeout: 120000 });
  await settle(page);
  await primary(page).click();
  await page.locator('.banner.correct').waitFor({ timeout: 120000 });
  assert.match(await page.locator('.code-output').innerText(), /^Circuit Path\s*$/);
  await page.goto(BASE);
  await page.locator('.tile').first().waitFor();

  // 3j2. If Python can't start again after an endless loop (the network went away), the step
  // becomes its question instead of waiting forever
  {
    const lost = await newPage(375, 800);
    await lost.goto(`${BASE}#lesson-py-u1-l1`);
    await lost.locator('.step-text').waitFor();
    await settle(lost);
    await primary(lost).click();
    await lost.waitForFunction(() => document.querySelector('.code-run') && !document.querySelector('.code-run').disabled, null, { timeout: 120000 });
    await lost.fill('.code-editor', 'while True:\n    pass');
    await lost.locator('.code-run').click();
    await lost.locator('.code-output .code-error', { hasText: 'Stopped' }).waitFor({ timeout: 20000 });
    await lost.route('https://cdn.jsdelivr.net/**', (r) => r.abort());
    await lost.fill('.code-editor', "print('Circuit Path')");
    await lost.locator('.code-run').click();
    await lost.locator('.py-note').waitFor({ timeout: 20000 });
    assert.equal(await lost.locator('.answer-input').count(), 1, 'the fill-in question replaced the editor');
    await lost.context().close();
  }

  // 3k. Where Python can't be downloaded, code steps become their questions and the lesson ends
  {
    const blocked = await newPage(375, 800);
    await blocked.route('https://cdn.jsdelivr.net/**', (r) => r.abort());
    await blocked.goto(`${BASE}#lesson-py-u1-l1`);
    await blocked.locator('.step-text').waitFor();
    await settle(blocked);
    await primary(blocked).click();
    await blocked.locator('.py-note').waitFor({ timeout: 20000 });
    assert.equal(await blocked.locator('.code-editor').count(), 0);
    assert.equal(await blocked.locator('.answer-input').count(), 1, 'the fill-in question replaced the editor');
    await shot(blocked, 'py-fallback-375');
    assert.equal(await playLesson(blocked, 'py-u1-l1'), 'end', 'py-u1-l1 plays to the end without Python');
    await blocked.context().close();
  }

  // 3l. Code with < and > shows literally
  await page.goto(`${BASE}#lesson-cpp-u1-l1`);
  await page.locator('.step .listing').waitFor();
  assert.match(await page.locator('.step .listing').innerText(), /#include <iostream>/);
  await page.goto(BASE);
  await page.locator('.tile').first().waitFor();

  // 4. Unreadable and wrong answers on ca-u1-l2's first numeric step
  assert.equal(await playLesson(page, 'ca-u1-l2', { sliderTargets: [5000], stopAtNumeric: true }), 'numeric');
  await settle(page);
  await page.fill('.answer-input', '0,5');
  await primary(page).click();
  await page.locator('.banner.unparseable').waitFor();
  assert.match(await page.locator('.banner').innerText(), /Couldn't read/);
  await page.fill('.answer-input', '999');
  await primary(page).click();
  await page.locator('.banner.wrong').waitFor();
  await settle(page);
  assert.ok((await page.locator('.banner .solution li').count()) >= 1, 'numbered solution shown');
  assert.doesNotMatch(await page.locator('.banner').innerText(), /\b(null|undefined)\b/, 'no stray null/undefined');
  const answer = await page.locator('.correct-answer b').innerText();
  await shot(page, 'wrong-375');

  // 5. Double tap on Check awards XP once
  const before = await storedXp(page);
  await page.locator('.banner button', { hasText: 'Try again' }).click();
  await settle(page);
  await page.fill('.answer-input', answer);
  await page.evaluate(() => { const b = document.querySelector('.footer .btn-primary'); b.click(); b.click(); });
  await page.locator('.banner.correct').waitFor();
  assert.equal((await storedXp(page)) - before, 5, 'retry gives exactly 5 XP once');

  // Reset progress uses an in-page confirm (the artifact viewer blocks window.confirm)
  await page.goto(`${BASE}#home`);
  await page.locator('.settings summary').click();
  await page.locator('.settings button', { hasText: 'Reset progress' }).click();
  await page.locator('.settings button', { hasText: 'Yes, reset' }).click({ timeout: 3000 });
  await page.locator('.stat.xp', { hasText: '⭐ 0 XP' }).waitFor({ timeout: 3000 });
  assert.equal(await caTile.locator('.tile-count').innerText(), `0/${total('ca')}`, 'no lessons done after reset');
  assert.equal(await page.locator('a.continue').count(), 0, 'Continue row gone after reset');

  // ✕ in a lesson goes back to that subject's page
  await page.goto(`${BASE}#lesson-ca-u1-l3`);
  await page.locator('.step-text').waitFor();
  await page.locator('.player .close').click();
  await page.locator('.unit-card').first().waitFor();
  assert.match(page.url(), /#subject-ca$/, '✕ goes back to the subject page');

  // Old links from before subjects still open their lesson
  await page.goto(`${BASE}#lesson-u1-l2`);
  await page.locator('.step-text').waitFor({ timeout: 3000 });
  assert.equal(await page.locator('.tile').count(), 0, 'old lesson link bounced to the picker');

  // Old saved progress shows under Circuit Analysis
  const legacy = await newPage(375, 800);
  await legacy.goto(BASE);
  await legacy.evaluate(() => localStorage.setItem('circuitpath.v1',
    JSON.stringify({ xp: 70, streak: 0, lastDay: null, done: { 'u1-l1': true } })));
  await legacy.reload();
  await legacy.locator('.tile').first().waitFor();
  assert.equal(await legacy.locator('a.tile[href="#subject-ca"] .tile-count').innerText(), `1/${total('ca')}`, 'old progress shows under Circuit Analysis');
  assert.equal(await legacy.locator('.stat.xp').innerText(), '⭐ 70 XP');
  assert.equal(await legacy.locator('a.continue').getAttribute('href'), '#lesson-ca-u1-l2');

  // Every subject page opens; bad links go somewhere sensible
  const titleIs = (p, t) => p.waitForFunction((x) => document.querySelector('.subject-title')?.textContent.trim() === x, t, { timeout: 3000 });
  const tiles = await legacy.evaluate(() => [...document.querySelectorAll('a.tile')]
    .map((a) => ({ id: a.getAttribute('href').replace('#subject-', ''), title: a.querySelector('.tile-title').textContent })));
  assert.equal(tiles.length, 18);
  for (const { id, title } of tiles) {
    await legacy.goto(`${BASE}#subject-${id}`);
    await titleIs(legacy, title);
    assert.ok((await legacy.locator('.unit-card').count()) >= 3, `${id} subject page has its units`);
  }
  await legacy.goto(`${BASE}#subject-xyz`);
  await legacy.waitForFunction(() => location.hash === '#home', null, { timeout: 3000 });
  assert.equal(await legacy.locator('.tile').count(), 18, 'unknown subject shows the picker');
  await legacy.goto(`${BASE}#practice-cpp-u99`); // a unit that doesn't exist
  await legacy.waitForFunction(() => location.hash === '#home', null, { timeout: 3000 });
  assert.equal(await legacy.locator('.tile').count(), 18, 'unknown unit shows the picker');

  // A real double-click (or double-tap) must not skip feedback or a step: the second
  // click lands on whatever button replaced the first one.
  const dbl = await newPage(375, 800);
  await dbl.goto(`${BASE}#lesson-ca-u1-l1`);
  await dbl.locator('.step-text').waitFor();
  await settle(dbl);
  let box = await primary(dbl).boundingBox();
  await dbl.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await dbl.waitForTimeout(300);
  assert.match(await dbl.locator('.step-text').innerText(), /Voltage/, 'double-click on Continue skipped a step');
  await dbl.goto(`${BASE}#lesson-ca-u1-l2`);
  assert.equal(await playLesson(dbl, 'ca-u1-l2', { sliderTargets: [5000], stopAtNumeric: true }), 'numeric');
  await settle(dbl);
  await dbl.fill('.answer-input', '999');
  box = await primary(dbl).boundingBox();
  await dbl.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await dbl.waitForTimeout(300);
  assert.equal(await dbl.locator('.banner.wrong:not([hidden])').count(), 1, 'double-click on Check skipped the feedback');

  // The settings menu stays on screen on phones
  for (const width of [320, 375]) {
    const p = await newPage(width, 700);
    await p.goto(`${BASE}#home`);
    await p.locator('.settings summary').click();
    await p.locator('.settings button', { hasText: 'Reset progress' }).click();
    const m = await p.locator('.settings .menu').boundingBox();
    assert.ok(m.x >= 0 && m.x + m.width <= width, `settings menu off screen at ${width}px (x=${m.x}, w=${m.width})`);
  }

  // 6. Narrow screens
  const narrow = await newPage(320, 640);
  await narrow.goto(BASE);
  await narrow.locator('.tile').first().waitFor();
  const fits = () => narrow.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  assert.ok(await fits(), 'picker fits at 320px');
  const [t1, t2] = [await narrow.locator('.tile').nth(0).boundingBox(), await narrow.locator('.tile').nth(1).boundingBox()];
  assert.equal(t1.y, t2.y, 'two tiles per row at 320px');
  for (const [id, title] of [['ca', 'Circuit Analysis'], ['ai', 'AI & Machine Learning']]) {
    await narrow.goto(`${BASE}#subject-${id}`);
    await titleIs(narrow, title);
    assert.ok(await fits(), `#subject-${id} fits at 320px`);
  }
  await narrow.goto(`${BASE}#lesson-ca-u1-l2`);
  await narrow.locator('.step-text').waitFor();
  await settle(narrow);
  await primary(narrow).click();
  await narrow.locator('.step input[type=range]').waitFor();
  assert.ok(await fits(), 'sim step fits at 320px');
  await narrow.goto(`${BASE}#lesson-calc2-u1-l1`);
  await narrow.locator('.step-text').waitFor();
  await settle(narrow);
  await primary(narrow).click();
  await narrow.locator('.step svg.scene').waitFor();
  assert.ok(await fits(), 'graph step fits at 320px');
  await shot(narrow, 'calc2-riemann-320');
  // the full adder is the widest circuit: it scales down instead of scrolling the page
  const fullAdder = (p) => p.locator('.step .lg-pad[data-input="Cin"]').count();
  assert.equal(await playLesson(narrow, 'arch-u1-l2', { until: fullAdder }), 'until');
  assert.ok(await fits(), 'full adder fits at 320px');
  const pad = await narrow.locator('.step .lg-pad[data-input="Cin"]').boundingBox();
  assert.ok(pad.width >= 24 && pad.height >= 22, `pad tap area ${pad.width}×${pad.height}`);
  await shot(narrow, 'full-adder-320');
  // eight bit switches wrap onto a few rows instead of one tall column
  assert.equal(await playLesson(narrow, 'arch-u1-l1', { until: (p) => p.locator('.step .controls-wrap').count() }), 'until');
  assert.ok(await fits(), 'bit switches fit at 320px');
  const box8 = await narrow.locator('.step .controls-wrap').boundingBox();
  assert.ok(box8.height < 200, `bit switches take ${box8.height}px`);
  await shot(narrow, 'bits-320');
  // the op-amp amplifier fits without sideways scroll
  await narrow.goto(`${BASE}#lesson-analog-u1-l2`);
  await narrow.locator('.step-text').waitFor();
  await settle(narrow);
  await primary(narrow).click();
  await narrow.locator('.step .sim svg').first().waitFor();
  assert.ok(await fits(), 'op-amp step fits at 320px');
  await shot(narrow, 'opamp-320');

  // a Python code step and a program view fit too
  await narrow.goto(`${BASE}#lesson-py-u1-l1`);
  await narrow.locator('.step-text').waitFor();
  await settle(narrow);
  await primary(narrow).click();
  await narrow.locator('.code-editor').waitFor();
  assert.ok(await fits(), 'code step fits at 320px');
  await shot(narrow, 'py-code-320');
  await narrow.goto(`${BASE}#lesson-cpp-u1-l3`);
  await narrow.locator('.step-text').waitFor();
  await settle(narrow);
  await primary(narrow).click();
  await narrow.locator('.program').waitFor();
  assert.ok(await fits(), 'program view fits at 320px');
  await shot(narrow, 'cpp-trace-320');
  // the robot arm and the classifier (square plots with axes) fit too
  for (const [id, name] of [['robo-u1-l2', 'arm'], ['ai-u1-l3', 'classifier']]) {
    await narrow.goto(`${BASE}#lesson-${id}`);
    await narrow.locator('.step-text').waitFor();
    await settle(narrow);
    await primary(narrow).click();
    await narrow.locator('.step input[type=range]').first().waitFor();
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }

  // the three-branch KCL circuit and the Zener regulator fit too
  for (const [id, name] of [['ca-u2-l2', 'kcl'], ['semi-u2-l3', 'zener']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }
  // the K-map's eight cell switches wrap, and the ALU fits, at 320 px
  assert.equal(await playLesson(narrow, 'logic-u2-l3', { until: (p) => p.locator('.step .controls-wrap').count() }), 'until');
  assert.ok(await fits(), 'K-map sim fits at 320px');
  const box8k = await narrow.locator('.step .controls-wrap').boundingBox();
  assert.ok(box8k.height < 200, `K-map switches take ${box8k.height}px`);
  await shot(narrow, 'kmap-320');
  assert.equal(await playLesson(narrow, 'arch-u2-l3', { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
  assert.ok(await fits(), 'ALU sim fits at 320px');
  await shot(narrow, 'alu-320');
  // the speed–torque chart, the antenna pattern, the classifier threshold, the parts picture,
  // the trapezoid chart, the gradient map, the energy bars and the stage 11 sims (the npn
  // switch, the T circuit, the collector curves, the CE amplifier, the ripple plot) fit at 320 px
  for (const [id, name] of [['robo-u2-l2', 'speed-torque'], ['rf-u2-l2', 'pattern'], ['ai-u2-l3', 'threshold'],
    ['calc2-u2-l2', 'parts'], ['calc2-u2-l3', 'trapezoid'], ['calc3-u2-l2', 'gradient'], ['phys-u2-l2', 'energy-bars'],
    ['el-u3-l1', 'npn-switch'], ['ca-u3-l1', 't-circuit'], ['semi-u3-l2', 'collector-curves'], ['analog-u3-l3', 'ce-amp'], ['power-u3-l3', 'ripple']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }

  // stage 12: the D latch and the register (logic pads), the ADC staircase, the alias plot,
  // and a program view with a function's variables fit at 320 px
  for (const [id, name] of [['logic-u3-l2', 'd-latch'], ['arch-u3-l1', 'register']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step .lg-pad').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }
  for (const [id, name] of [['emb-u3-l1', 'adc-staircase'], ['emb-u3-l3', 'alias']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }
  assert.equal(await playLesson(narrow, 'cpp-u3-l2', { until: (p) => p.locator('.step .program').count() }), 'until');
  assert.ok(await fits(), 'by-reference program view fits at 320px');
  await shot(narrow, 'by-reference-320');
  // stage 13: the diff-drive path, the standing wave, the XOR corners and the loop area fit at 320 px
  // stage 14: the power curve, the RMS plot, the disk's rings and the field arrows too
  for (const [id, name] of [['robo-u3-l2', 'diff-drive'], ['rf-u3-l3', 'standing-wave'], ['ai-u3-l2', 'xor-corners'], ['pcb-u3-l3', 'loop-area'],
    ['calc1-u3-l1', 'max-power'], ['calc2-u3-l3', 'rms'], ['calc3-u3-l3', 'disk-rings'], ['phys-u3-l2', 'field-arrows']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }
  // stage 16: the Thevenin network, the debounce plot, the drain curves, the gate-bias circuit
  // and the H-bridge (switches only) fit at 320 px
  for (const [id, name, until] of [['ca-u4-l1', 'thevenin-network', 'input[type=range]'], ['el-u4-l2', 'debounce', 'input[type=range]'],
    ['semi-u4-l2', 'drain-curves', 'input[type=range]'], ['analog-u4-l1', 'gate-bias', 'input[type=range]'], ['power-u4-l1', 'h-bridge', 'button.toggle']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator(`.step ${until}`).count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }

  // stage 17: the counter (logic pads), the instruction encoder, the UART frame, a program
  // reading a data file (with the file shown) and a C++ vector trace fit at 320 px
  for (const [id, name, until] of [['logic-u4-l1', 'counter', '.lg-pad'], ['arch-u4-l1', 'encoder', 'input[type=range]'],
    ['emb-u4-l1', 'uart-frame', 'input[type=range]'], ['py-u4-l3', 'file-program', '.program-files .prog-file'], ['cpp-u4-l2', 'vector-trace', '.program']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator(`.step ${until}`).count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    if (name === 'file-program') assert.ok(await narrow.locator('.step .program-files .prog-file').first().isVisible(), 'the data file shows beside the program');
    await shot(narrow, `${name}-320`);
  }

  // stage 18: the PID step response, the FM spectrum, the overfit plot and the annular ring fit at 320 px
  for (const [id, name] of [['robo-u4-l3', 'pid-step'], ['rf-u4-l2', 'fm-spectrum'], ['ai-u4-l1', 'overfit'], ['pcb-u4-l2', 'annular-ring']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }

  // stage 19: the square-wave sum, the divergence-and-curl field and the wire's field fit at 320 px
  for (const [id, name] of [['calc2-u4-l2', 'square-wave'], ['calc3-u4-l3', 'div-curl'], ['phys-u4-l2', 'wire-field']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }

  // stage 20: the non-inverting amp, the strain-gauge bridge and the Bode plot fit at 320 px
  for (const [id, name] of [['ca-u5-l1', 'non-inverting'], ['el-u5-l3', 'strain-bridge'], ['analog-u5-l2', 'bode-cutoff']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }

  // stage 21: the pipeline chart, the polling timeline and a pointer trace (stepped until p
  // points into the array, shown by name) fit at 320 px
  for (const [id, name, until] of [['arch-u5-l1', 'pipeline', 'input[type=range]'], ['emb-u5-l1', 'polling', 'input[type=range]'], ['cpp-u5-l2', 'pointer-trace', '.program']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator(`.step ${until}`).count() }), 'until');
    if (name === 'pointer-trace') {
      for (let k = 0; k < 7; k++) await narrow.locator('.step .step-add').click();
      assert.match(await narrow.locator('.step .program-vars').innerText(), /→ codes\[2\]/, 'the pointer shows what it points at');
    }
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }

  // stage 22: the search grid, the link-budget staircase and the two waves adding fit at 320 px
  for (const [id, name] of [['robo-u5-l1', 'bfs-grid'], ['rf-u5-l2', 'link-staircase'], ['phys-u5-l2', 'superposition']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }

  // stage 23: the Taylor polynomials of cos and the loop round two wires fit at 320 px
  for (const [id, name] of [['calc2-u5-l1', 'taylor-cos'], ['calc3-u5-l2', 'ampere-loop']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }

  // stage 24: the RC divider's transient and the rotating phasor fit at 320 px
  for (const [id, name] of [['ca-u6-l3', 'rc-transient'], ['ca-u7-l2', 'rotating-phasor']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }

  // stage 25: the AC series circuit, the power triangle and the PF-correction circuit fit at 320 px
  for (const [id, name] of [['ca-u8-l2', 'ac-series'], ['ca-u9-l2', 'power-triangle'], ['ca-u9-l3', 'pf-correction']]) {
    assert.equal(await playLesson(narrow, id, { until: (p) => p.locator('.step input[type=range]').count() }), 'until');
    assert.ok(await fits(), `${name} sim fits at 320px`);
    await shot(narrow, `${name}-320`);
  }

  // stage 26: the constructor trace fits at 320 px; inside the constructor this names the
  // object being built, and a member function's name wraps after "::", not mid-word
  assert.equal(await playLesson(narrow, 'cpp-u6-l3', { until: (p) => p.locator('.step .program').count() }), 'until');
  for (let k = 0; k < 2; k++) await narrow.locator('.step .step-add').click();
  assert.match(await narrow.locator('.step .program-vars').innerText(), /→ status \(being built\)/, 'this names the object being built');
  assert.equal(await narrow.locator('.step .program-vars wbr').count(), 3, 'each Led::Led name can wrap after ::');
  assert.ok(await fits(), 'constructor trace fits at 320px');
  await shot(narrow, 'constructor-trace-320');

  // Tile titles never split a word, from phones to laptops
  const wordsSplit = (p) => p.evaluate(() => [...document.querySelectorAll('.tile-title')].filter((el) => {
    const probe = document.createElement('span');
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${getComputedStyle(el).font}`;
    document.body.append(probe);
    const tooWide = el.textContent.split(/\s+/).some((w) => { probe.textContent = w; return probe.getBoundingClientRect().width > el.clientWidth + 0.5; });
    probe.remove();
    return tooWide;
  }).map((el) => el.textContent));
  // also with a wider font than this machine's system-ui (Inter) and with "larger text" (18 px root)
  const variants = {
    default: '',
    'wide font': 'body { font-family: "DejaVu Sans", sans-serif !important; }',
    'larger text': 'html { font-size: 18px !important; }',
  };
  for (const width of [320, 360, 375, 520, 560, 1280]) {
    const p = await newPage(width, 800);
    await p.goto(BASE);
    await p.locator('.tile').first().waitFor();
    for (const [name, css] of Object.entries(variants)) {
      await p.evaluate((c) => {
        let el = document.getElementById('smoke-variant');
        if (!el) { el = document.createElement('style'); el.id = 'smoke-variant'; document.head.append(el); }
        el.textContent = c;
      }, css);
      assert.deepEqual(await wordsSplit(p), [], `tile titles split mid-word at ${width}px (${name})`);
    }
  }

  // 9. Laptop-size screenshots
  if (SHOTS) {
    const wide = await newPage(1280, 800);
    await wide.goto(BASE);
    await wide.locator('.tile').first().waitFor();
    await shot(wide, 'home-1280');
    await wide.goto(`${BASE}#subject-ca`);
    await titleIs(wide, 'Circuit Analysis');
    await shot(wide, 'subject-1280');
    await playLesson(wide, 'ca-u1-l3', { shots: 'l3-1280' });
    await shot(wide, 'end-1280');
    await playLesson(wide, 'phys-u1-l2', { sliderTargets: [45], shots: 'phys-l2-1280' });
    await playLesson(wide, 'calc1-u1-l1', { sliderTargets: [0.95], shots: 'calc1-l1-1280' });
    await playLesson(wide, 'logic-u1-l3', { shots: 'logic-l3-1280' });
    await playLesson(wide, 'arch-u1-l3', { shots: 'arch-l3-1280' });
  }

  // 8. No console errors on any served page
  assert.deepEqual(errors, [], 'console errors');

  // 7. file:// shows guidance instead of a blank page (its blocked-module error is expected)
  const ctx = await browser.newContext();
  const filePage = await ctx.newPage();
  await filePage.goto(`file://${path.join(repo, 'learn', 'index.html')}`);
  assert.match(await filePage.locator('#app').innerText(), /needs to be opened from a web address/);

  console.log('smoke: all checks passed');
} catch (err) {
  console.error('smoke: FAILED\n', err);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server.kill();
}
