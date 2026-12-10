// The lesson player screen. All grading and XP logic lives in lesson-run.js;
// this file only draws steps and forwards what the student does.
import { resolve } from './lesson-run.js';
import { createSchematic } from './schematic.js';
import { createScene } from './scene.js';
import { createLogic, truthTable, truthTableHTML, tableRow } from './logic.js';
import { solveDC } from './solver.js';
import { simKind, simState, simControls, startCtrl } from './sim-state.js';
import { formatValue, isSIUnit } from './answer.js';
import { h } from './dom.js';
import { highlight } from './code.js';

// An interactive figure: a live circuit (schematic), a logic circuit or a scene (graph or
// diagram), with its controls and readouts. Calls onChange({ state, ctrl }) on every change,
// where state is the circuit's solution, every logic signal, or the scene's compute() result.
function mountSim(parent, sim, vals, onChange = () => {}) {
  const wrap = h('div', { class: 'sim' });
  const fig = h('div', { class: 'sim-figure' });
  wrap.append(fig);
  const kind = simKind(sim);
  const logic = kind === 'logic' ? resolve(sim.circuit, vals) : null;
  const controls = simControls(sim, vals);
  const ctrl = startCtrl(controls);
  let view;
  if (kind === 'circuit') view = createSchematic(fig, resolve(sim.layout, vals), { dotScale: sim.dotScale, maxBulbW: sim.maxBulbW, ledFull: sim.ledFull });
  // a logic circuit's inputs are its pads: tapping one flips that input
  else if (kind === 'logic') view = createLogic(fig, { onFlip: (id) => { ctrl[id] = !ctrl[id]; recompute(); } });
  else view = createScene(fig);
  let current = { state: null, ctrl: { ...ctrl } };

  let table = null, tableData = null;
  if (logic && sim.table) {
    tableData = truthTable(logic);
    table = h('div', { class: 'truth-wrap' });
    wrap.append(table);
  }

  if (controls.length && kind !== 'logic') {
    // a row of on/off switches (bits, say) wraps across the width instead of stacking
    const box = h('div', { class: controls.every((c) => c.type === 'toggle') ? 'controls controls-wrap' : 'controls' });
    for (const c of controls) box.append(controlNode(c));
    wrap.append(box);
  }

  function controlNode(c) {
    if (c.type === 'toggle') {
      const btn = h('button', {
        class: 'toggle', type: 'button', 'aria-pressed': String(ctrl[c.id]), 'data-control': c.id,
        onclick: () => { ctrl[c.id] = !ctrl[c.id]; btn.setAttribute('aria-pressed', String(ctrl[c.id])); recompute(); },
      }, h('span', { class: 'toggle-track', 'aria-hidden': 'true' }), h('span', {}, c.label));
      return h('div', { class: 'control control-toggle' }, btn);
    }
    if (c.type === 'step') {
      const count = h('output', {}, String(ctrl[c.id]));
      const sync = () => { count.textContent = String(ctrl[c.id]); add.disabled = ctrl[c.id] >= c.max; reset.disabled = ctrl[c.id] === c.value; };
      const add = h('button', {
        class: 'btn btn-ghost step-add', type: 'button', 'data-control': c.id,
        onclick: () => { if (ctrl[c.id] < c.max) { ctrl[c.id] += 1; sync(); recompute(); } },
      }, c.button ?? `＋ ${c.label}`);
      const reset = h('button', {
        class: 'btn btn-ghost step-reset', type: 'button',
        onclick: () => { ctrl[c.id] = c.value; sync(); recompute(); },
      }, 'Reset');
      sync();
      return h('div', { class: 'control control-step' }, h('span', { class: 'control-head' }, h('span', {}, c.label), count), h('div', { class: 'step-buttons' }, add, reset));
    }
    const out = h('output', {}, formatValue(c.value, c.unit ?? ''));
    const input = h('input', {
      type: 'range', min: c.min, max: c.max, step: c.step, value: c.value, 'aria-label': c.label,
      'data-control': c.id,
      oninput: () => { ctrl[c.id] = Number(input.value); out.textContent = formatValue(ctrl[c.id], c.unit ?? ''); recompute(); },
    });
    return h('label', { class: 'control' }, h('span', { class: 'control-head' }, h('span', {}, c.label), out), input);
  }

  const readouts = (sim.readouts ?? []).map((r) => {
    const value = h('span', { class: 'readout-value' }, '—');
    return { r, value, node: h('div', { class: 'readout' }, h('span', { class: 'readout-label' }, `${r.label} =`), value) };
  });
  if (readouts.length) wrap.append(h('div', { class: 'readouts' }, readouts.map((x) => x.node)));

  function recompute() {
    const now = { ...ctrl };
    let state = null;
    if (kind === 'circuit') {
      let circuit = null;
      try { circuit = sim.build(now, vals); state = solveDC(circuit); } catch { state = null; }
      if (circuit) view.update(circuit, state);
    } else if (kind === 'logic') {
      try { state = simState(sim, now, vals); } catch { state = null; }
      if (state) {
        view.update(logic, state);
        if (table) table.innerHTML = truthTableHTML(tableData, tableRow(logic, state), { hide: sim.table.hide ?? [] });
      }
    } else {
      try { state = simState(sim, now, vals); } catch { state = null; }
      try { view.update(sim.draw(now, vals, state)); } catch { /* keep the last good picture */ }
    }
    for (const { r, value } of readouts) {
      let text = '—';
      if (state) {
        try {
          const v = r.get(state, now);
          text = Number.isFinite(v) ? formatValue(v, r.unit ?? '') : 'undefined';
        } catch { text = '—'; }
      }
      value.textContent = text;
    }
    current = { state, ctrl: now };
    onChange(current);
  }

  parent.append(wrap);
  recompute();
  return { get state() { return current; }, destroy: () => view.destroy() };
}

export function mountRun(container, { run, title, mode = 'lesson', onXp = () => {}, onFinish = () => {}, onExit = () => {} }) {
  const bar = h('div', { class: 'progress-bar' });
  const root = h('div', { class: `player mode-${mode}` },
    h('div', { class: 'topbar' },
      h('button', { class: 'close', type: 'button', 'aria-label': 'Leave', onclick: () => onExit() }, '✕'),
      h('div', { class: 'progress', role: 'progressbar', 'aria-label': `${title} progress` }, bar)),
  );
  const body = h('div', { class: 'step' });
  const hintText = h('div', { class: 'hint-text', hidden: true });
  const hintBtn = h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => { hintText.hidden = false; hintBtn.disabled = true; } }, '💡 Hint');
  const primary = h('button', { class: 'btn btn-primary', type: 'button', onclick: () => onPrimary() }, 'Check');
  const footer = h('div', { class: 'footer' }, hintBtn, primary);
  const banner = h('div', { class: 'banner', hidden: true, role: 'status', 'aria-live': 'polite' });
  root.append(body, hintText, footer, banner);
  container.append(root);

  let sims = [];
  let selected = null; // choice index
  let input = null;    // numeric text box
  let task = null;     // the sim graded by a sim-task
  let showingResult = false;

  // A double-tap's second click lands on whatever button just replaced the first one
  // (Continue where Check was, the next step's button). Ignore clicks for a moment after
  // anything new appears. data-armed lets tests wait until the screen accepts clicks.
  const SETTLE_MS = 400;
  let armedAt = 0, armTimer = null;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  function arm() {
    armedAt = now();
    root.dataset.armed = 'false';
    clearTimeout(armTimer);
    armTimer = setTimeout(() => { root.dataset.armed = 'true'; }, SETTLE_MS);
  }
  const settled = () => now() - armedAt >= SETTLE_MS;

  const setProgress = (frac) => { bar.style.width = `${Math.round(frac * 100)}%`; };

  function refreshPrimary() {
    const { step } = run.current();
    if (step.type === 'explain' || step.type === 'sim') {
      primary.textContent = 'Continue';
      primary.disabled = !run.canAdvance();
    } else {
      primary.textContent = 'Check';
      primary.disabled = showingResult
        || (step.type === 'choice' && selected === null)
        || ((step.type === 'numeric' || step.type === 'text') && input && input.value.trim() === '');
    }
  }

  function hideBanner() {
    banner.hidden = true;
    banner.className = 'banner';
    banner.replaceChildren();
    footer.hidden = false;
    showingResult = false;
  }

  function showBanner(kind, children, buttons = []) {
    if (kind !== 'unparseable') arm(); // the amber note doesn't replace any button
    banner.className = `banner ${kind}`;
    // replaceChildren() would print a null child as the text "null", so drop empty entries
    banner.replaceChildren(...children.filter(Boolean), ...(buttons.length ? [h('div', { class: 'banner-actions' }, buttons)] : []));
    banner.hidden = false;
    if (kind !== 'unparseable') { footer.hidden = true; showingResult = true; }
  }

  const continueBtn = () => h('button', { class: 'btn btn-primary', type: 'button', onclick: advance }, 'Continue');

  function onPrimary() {
    if (!settled()) return;
    const { step } = run.current();
    if (step.type === 'explain' || step.type === 'sim') { if (run.canAdvance()) advance(); return; }
    if (showingResult) return;
    let answer;
    if (step.type === 'choice') { if (selected === null) return; answer = selected; }
    else if (step.type === 'numeric' || step.type === 'text') answer = input.value;
    else answer = task.state;
    const r = run.submit(answer);
    if (r.status === 'unparseable' && step.type === 'text') {
      showBanner('unparseable', [h('p', {}, 'Type your answer first.')]);
      return;
    }
    if (r.status === 'unparseable') {
      const example = isSIUnit(step.unit ?? '') ? '4.7k or 0.002' : '2.5, -3 or 8/3';
      showBanner('unparseable', [h('p', {}, `Couldn't read that number. Try something like ${example}`)]);
      return;
    }
    if (r.status === 'correct') {
      if (r.xp > 0) onXp(r.xp);
      showBanner('correct', [
        h('p', { class: 'banner-title' }, r.xp > 0 ? `Correct! +${r.xp} XP` : 'Correct!'),
        r.why ? h('p', { html: r.why }) : null,
      ], [continueBtn()]);
    } else {
      showBanner('wrong', [
        h('p', { class: 'banner-title' }, 'Not quite.'),
        r.why ? h('p', { html: r.why }) : null,
        r.solution ? h('ol', { class: 'solution' }, r.solution.map((s) => h('li', { html: s }))) : null,
        r.correctAnswer ? h('p', { class: 'correct-answer' }, 'Answer: ', h('b', { html: r.correctAnswer })) : null,
      ], [h('button', { class: 'btn btn-ghost', type: 'button', onclick: tryAgain }, 'Try again'), continueBtn()]);
    }
  }

  function tryAgain() {
    if (!settled()) return;
    hideBanner();
    if (run.current().step.type === 'choice') {
      selected = null;
      body.querySelectorAll('.option').forEach((b) => b.classList.remove('selected'));
    }
    if (input) { input.focus(); input.select(); }
    refreshPrimary();
  }

  function advance() {
    if (!settled()) return;
    if (!run.next()) { setProgress(1); onFinish(run.summary()); return; }
    renderStep();
  }

  function renderStep() {
    sims.forEach((s) => s.destroy());
    sims = [];
    selected = null; input = null; task = null;
    hideBanner();
    body.replaceChildren();
    const { step, vals, graded } = run.current();
    setProgress(run.index / run.total);

    body.append(h('div', { class: 'step-text', html: resolve(step.text, vals) }));
    const listing = resolve(step.listing, vals);
    if (listing) body.append(h('pre', { class: `listing lang-${listing.lang}`, tabindex: '0' }, h('code', { html: highlight(listing.src, listing.lang) })));
    hintBtn.hidden = !graded;
    hintBtn.disabled = false;
    hintText.hidden = true;
    hintText.innerHTML = graded ? resolve(step.hint, vals) ?? '' : '';

    const figure = step.figure ?? null;
    if (figure) sims.push(mountSim(body, figure, vals));

    if (step.type === 'sim') {
      const doneMsg = h('p', { class: 'goal-done', hidden: true, html: step.goal?.done ?? 'Nice!' });
      sims.push(mountSim(body, step.sim, vals, ({ state, ctrl }) => {
        if (step.goal && run.goalMet(state, ctrl)) doneMsg.hidden = false;
        refreshPrimary();
      }));
      if (step.goal) body.append(doneMsg);
    } else if (step.type === 'sim-task') {
      task = mountSim(body, step.sim, vals);
      sims.push(task);
    } else if (step.type === 'choice') {
      const opts = resolve(step.options, vals);
      const literal = step.asks === 'output'; // program output: shown as typed, in monospace
      body.append(h('div', { class: 'options' }, opts.map((text, k) => h('button', {
        class: literal ? 'option option-output' : 'option', type: 'button', ...(literal ? {} : { html: text }),
        onclick: (e) => {
          if (showingResult || !settled()) return;
          selected = k;
          body.querySelectorAll('.option').forEach((b) => b.classList.toggle('selected', b === e.currentTarget));
          refreshPrimary();
        },
      }, literal ? h('code', {}, text) : null))));
    } else if (step.type === 'numeric' || step.type === 'text') {
      input = h('input', {
        type: 'text', class: 'answer-input', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off',
        spellcheck: 'false', placeholder: 'Your answer', 'aria-label': 'Your answer',
        oninput: () => { if (banner.classList.contains('unparseable')) hideBanner(); refreshPrimary(); },
        onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); onPrimary(); } },
      });
      if (step.type === 'text') input.classList.add('answer-text');
      body.append(h('div', { class: 'answer-row' }, input, step.unit ? h('span', { class: 'unit' }, step.unit) : null));
    }
    refreshPrimary();
    arm();
    root.scrollTop = 0;
    if (typeof window !== 'undefined') window.scrollTo?.(0, 0);
  }

  renderStep();
  return { destroy() { clearTimeout(armTimer); sims.forEach((s) => s.destroy()); root.remove(); } };
}
