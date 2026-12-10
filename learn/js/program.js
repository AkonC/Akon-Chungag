// A program shown running: its listing with the line about to run highlighted, the
// variables it holds so far, and what it has printed. The state comes from a sim's
// compute(): a trace walked by a step counter, or a program whose values sliders change.
import { highlight } from './code.js';
import { h } from './dom.js';

const LANGS = new Set(['python', 'cpp']);

// A sim that steps through a recorded run, one frame per press of the step button.
// frames: [{ line, vars: { name: text }, out }], the last with line: null (finished).
export function traceSim({ lang, src, frames, label = 'Run one line', button }) {
  return {
    kind: 'program', lang, src, frames,
    controls: [{ type: 'step', id: 'n', label, value: 0, max: frames.length - 1, ...(button ? { button } : {}) }],
    compute: (c) => {
      const f = frames[c.n];
      return { src, lang, line: f.line, vars: f.vars, out: f.out, n: c.n, done: c.n === frames.length - 1 };
    },
  };
}

// Problems with a program state, for the content tests (empty when fine).
export function validateProgram(st) {
  const bad = [];
  if (typeof st.src !== 'string' || !st.src.trim()) bad.push('src');
  if (!LANGS.has(st.lang)) bad.push(`lang ${st.lang}`);
  const lines = typeof st.src === 'string' ? st.src.split('\n').length : 0;
  if (st.line !== null && st.line !== undefined && !(Number.isInteger(st.line) && st.line >= 1 && st.line <= lines)) bad.push(`line ${st.line} is outside the program`);
  if (typeof st.out !== 'string') bad.push('out');
  if (st.vars !== undefined && (typeof st.vars !== 'object' || Object.values(st.vars).some((v) => typeof v !== 'string'))) bad.push('vars must map names to text');
  return bad;
}

export function createProgram(container) {
  const code = h('code', {});
  const listing = h('pre', { class: 'program-code listing', tabindex: '0' }, code);
  const varsBody = h('tbody', {});
  const vars = h('table', { class: 'program-vars' }, h('thead', {}, h('tr', {}, h('th', {}, 'Variable'), h('th', {}, 'Value'))), varsBody);
  const varsWrap = h('div', { class: 'program-vars-wrap' }, h('span', { class: 'code-output-label' }, 'Variables'), vars);
  const out = h('pre', { class: 'code-output', 'aria-live': 'polite' });
  const outWrap = h('div', { class: 'code-output-wrap' }, h('span', { class: 'code-output-label' }, 'Output'), out);
  const root = h('div', { class: 'program' }, listing, h('div', { class: 'program-side' }, varsWrap, outWrap));
  container.append(root);
  let shownSrc = null, lineNodes = [];

  return {
    update(st) {
      if (!st) return;
      if (st.src !== shownSrc) {
        shownSrc = st.src;
        // the highlighter never puts a newline inside a span, so its output splits into lines
        lineNodes = highlight(st.src, st.lang).split('\n').map((html, k) => h('span', { class: 'code-line', 'data-line': String(k + 1), html: html || ' ' }));
        code.replaceChildren(...lineNodes.flatMap((n, k) => (k ? ['\n', n] : [n])));
      }
      lineNodes.forEach((n, k) => {
        const on = st.line === k + 1;
        n.classList.toggle('current', on);
        if (on) n.setAttribute('aria-current', 'step'); else n.removeAttribute('aria-current');
      });
      const entries = Object.entries(st.vars ?? {});
      varsWrap.hidden = st.vars === undefined;
      varsBody.replaceChildren(...(entries.length
        ? entries.map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', {}, v)))
        : [h('tr', {}, h('td', { colspan: '2', class: 'muted' }, '(none yet)'))]));
      out.replaceChildren(st.out ? st.out : h('span', { class: 'muted' }, st.done ? '(it printed nothing)' : '(nothing yet)'));
    },
    destroy() { root.remove(); },
  };
}
