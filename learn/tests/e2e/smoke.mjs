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
const setSlider = (page, value) => page.evaluate((v) => {
  const el = document.querySelector('.step input[type=range]');
  el.value = String(v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}, value);

// Plays the current step. Stops before a numeric step when stopAtNumeric is set.
async function playStep(page, { sliderTargets = [], stopAtNumeric = false, shots = '' } = {}) {
  await settle(page);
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
    await primary(page).click();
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
  if (await page.locator('.step input[type=range]').count()) {
    if ((await primary(page).innerText()) === 'Check') {
      // sim-task: grade as-is (wrong), then move on
      await primary(page).click();
      await settle(page);
      await page.locator('.banner button', { hasText: 'Continue' }).click();
      return;
    }
    if (shots) await shot(page, `${shots}-sim`);
    const max = await page.locator('.step input[type=range]').getAttribute('max');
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
    const r = await playStep(page, opts);
    if (r === 'numeric') return r;
  }
  throw new Error(`lesson ${id} did not finish`);
}

try {
  await waitForServer();
  browser = await chromium.launch();

  // 1. Home with fresh storage
  const page = await newPage(375, 800);
  await page.goto(BASE);
  await page.locator('.unit-card').first().waitFor();
  assert.equal(await page.locator('.home-header h1').innerText(), 'Circuit Path');
  assert.equal(await page.locator('.unit-card').first().locator('a.lesson').count(), 3);
  assert.ok((await page.locator('.coming-soon').count()) >= 1, 'coming soon units');
  await shot(page, 'home-375');

  // 2–3. Play u1-l1 to the end
  assert.equal(await playLesson(page, 'u1-l1', { shots: 'l1-375' }), 'end');
  assert.equal(await page.locator('.end h1').innerText(), 'Lesson complete!');
  const earned = Number((await page.locator('.end-value').first().innerText()).replace('+', ''));
  assert.ok(earned > 0, `XP earned ${earned}`);
  await shot(page, 'end-375');
  await page.locator('a', { hasText: 'Back to path' }).click();
  await page.locator('.unit-card').first().waitFor();
  assert.equal(await page.locator('a.lesson[href="#lesson-u1-l1"].done').count(), 1, 'u1-l1 marked done');
  assert.match(await page.locator('.stat.xp').innerText(), /⭐ [1-9]\d* XP/);
  assert.equal(await page.locator('.stat.streak').innerText(), '🔥 1');

  // 4. Unreadable and wrong answers on u1-l2's first numeric step
  assert.equal(await playLesson(page, 'u1-l2', { sliderTargets: [5000], stopAtNumeric: true }), 'numeric');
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
  assert.equal(await page.locator('a.lesson.done').count(), 0, 'no lessons done after reset');

  // A real double-click (or double-tap) must not skip feedback or a step: the second
  // click lands on whatever button replaced the first one.
  const dbl = await newPage(375, 800);
  await dbl.goto(`${BASE}#lesson-u1-l1`);
  await dbl.locator('.step-text').waitFor();
  await settle(dbl);
  let box = await primary(dbl).boundingBox();
  await dbl.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await dbl.waitForTimeout(300);
  assert.match(await dbl.locator('.step-text').innerText(), /Voltage/, 'double-click on Continue skipped a step');
  await dbl.goto(`${BASE}#lesson-u1-l2`);
  assert.equal(await playLesson(dbl, 'u1-l2', { sliderTargets: [5000], stopAtNumeric: true }), 'numeric');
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
  await narrow.locator('.unit-card').first().waitFor();
  const fits = () => narrow.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  assert.ok(await fits(), 'home fits at 320px');
  await narrow.goto(`${BASE}#lesson-u1-l2`);
  await narrow.locator('.step-text').waitFor();
  await settle(narrow);
  await primary(narrow).click();
  await narrow.locator('.step input[type=range]').waitFor();
  assert.ok(await fits(), 'sim step fits at 320px');

  // 9. Laptop-size screenshots
  if (SHOTS) {
    const wide = await newPage(1280, 800);
    await wide.goto(BASE);
    await wide.locator('.unit-card').first().waitFor();
    await shot(wide, 'home-1280');
    await playLesson(wide, 'u1-l3', { shots: 'l3-1280' });
    await shot(wide, 'end-1280');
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
