// A program shown running: its listing with the line about to run highlighted, the
// variables it holds so far, and what it has printed. The state comes from a sim's
// compute(): a trace walked by a step counter, or a program whose values sliders change.
import { highlight } from './code.js';
import { h } from './dom.js';

const LANGS = new Set(['python', 'cpp']);

// A variable's name in pieces, split after each "::", so a narrow table can wrap a long
// "this (in Battery::charge)" between the class and the function instead of mid-word.
export const scopeParts = (name) => name.split(/(?<=::)/);

// A sim that steps through a recorded run, one frame per press of the step button.
// frames: [{ line, vars: { name: text }, out }], the last with line: null (finished).
// files: the data files the program reads ({ name: text }), shown beside it.
export function traceSim({ lang, src, frames, files, label = 'Lines run', button = '▶ Run one line' }) {
  return {
    kind: 'program', lang, src, frames, ...(files ? { files } : {}),
    controls: [{ type: 'step', id: 'n', label, value: 0, max: frames.length - 1, button }],
    compute: (c) => {
      const f = frames[c.n];
      const st = { src, lang, line: f.line, vars: f.vars, out: f.out, n: c.n, done: c.n === frames.length - 1 };
      return files ? { ...st, files } : st;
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
  if (st.files !== undefined && (typeof st.files !== 'object' || st.files === null || Object.values(st.files).some((v) => typeof v !== 'string'))) bad.push('files must map names to text');
  return bad;
}

// The data files a program reads, each under its name.
export const fileViews = (files) => Object.entries(files ?? {}).map(([name, text]) =>
  h('div', { class: 'prog-file' }, h('span', { class: 'code-output-label' }, `File: ${name}`), h('pre', { class: 'prog-file-text', tabindex: '0' }, text)));

export function createProgram(container) {
  const code = h('code', {});
  const listing = h('pre', { class: 'program-code listing', tabindex: '0' }, code);
  const varsBody = h('tbody', {});
  const vars = h('table', { class: 'program-vars' }, h('thead', {}, h('tr', {}, h('th', {}, 'Variable'), h('th', {}, 'Value'))), varsBody);
  const varsWrap = h('div', { class: 'program-vars-wrap' }, h('span', { class: 'code-output-label' }, 'Variables'), vars);
  const out = h('pre', { class: 'code-output', 'aria-live': 'polite' });
  const outWrap = h('div', { class: 'code-output-wrap' }, h('span', { class: 'code-output-label' }, 'Output'), out);
  const filesWrap = h('div', { class: 'program-files' });
  const root = h('div', { class: 'program' }, listing, h('div', { class: 'program-side' }, filesWrap, varsWrap, outWrap));
  container.append(root);
  let shownSrc = null, lineNodes = [], shownFiles = null;

  return {
    update(st) {
      if (!st) return;
      if (st.src !== shownSrc) {
        shownSrc = st.src;
        // the highlighter never puts a newline inside a span, so its output splits into lines
        lineNodes = highlight(st.src, st.lang).split('\n').map((html, k) => h('span', { class: 'code-line', 'data-line': String(k + 1), html: html || ' ' }));
        code.replaceChildren(...lineNodes.flatMap((n, k) => (k ? ['\n', n] : [n])));
      }
      if (st.files !== shownFiles) {
        shownFiles = st.files;
        filesWrap.replaceChildren(...fileViews(st.files));
      }
      filesWrap.hidden = !st.files;
      lineNodes.forEach((n, k) => {
        const on = st.line === k + 1;
        n.classList.toggle('current', on);
        if (on) n.setAttribute('aria-current', 'step'); else n.removeAttribute('aria-current');
      });
      const entries = Object.entries(st.vars ?? {});
      varsWrap.hidden = st.vars === undefined;
      varsBody.replaceChildren(...(entries.length
        ? entries.map(([k, v]) => h('tr', {}, h('td', {}, scopeParts(k).flatMap((part, i) => (i ? [h('wbr'), part] : [part]))), h('td', {}, v)))
        : [h('tr', {}, h('td', { colspan: '2', class: 'muted' }, '(none yet)'))]));
      out.replaceChildren(st.out ? st.out : h('span', { class: 'muted' }, st.done ? '(it printed nothing)' : '(nothing yet)'));
    },
    destroy() { root.remove(); },
  };
}
