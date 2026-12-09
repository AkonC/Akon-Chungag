// Home is the subject picker; each subject page shows that subject's lesson path.
import { h } from './dom.js';
import { routeHash } from './routes.js';

export function nextLessonId(units, done) {
  for (const unit of units) for (const lesson of unit.lessons) if (!done[lesson.id]) return lesson.id;
  return null;
}

export function unitProgress(unit, done) {
  return { done: unit.lessons.filter((l) => done[l.id]).length, total: unit.lessons.length };
}

export function subjectProgress(subject, done) {
  return subject.units.reduce((sum, unit) => {
    const p = unitProgress(unit, done);
    return { done: sum.done + p.done, total: sum.total + p.total };
  }, { done: 0, total: 0 });
}

// The next unfinished lesson in the subject played last, or null.
export function continueTarget(subjects, view) {
  const subject = subjects.find((s) => s.id === view.lastSubject);
  if (!subject) return null;
  const id = nextLessonId(subject.units, view.done);
  if (!id) return null;
  return { subject, lesson: subject.units.flatMap((u) => u.lessons).find((l) => l.id === id) };
}

// window.confirm() is blocked in the claude.ai viewer, so confirm inside the menu instead.
function resetControl(onReset) {
  const box = h('div', { class: 'reset' });
  const ask = () => box.replaceChildren(
    h('p', { class: 'reset-q' }, 'Erase all XP, your streak and completed lessons?'),
    h('div', { class: 'reset-actions' },
      h('button', { type: 'button', class: 'btn btn-ghost', onclick: idle }, 'Cancel'),
      h('button', { type: 'button', class: 'btn btn-danger', onclick: () => onReset() }, 'Yes, reset')));
  function idle() {
    box.replaceChildren(h('button', { type: 'button', class: 'btn btn-ghost', onclick: ask }, 'Reset progress'));
  }
  idle();
  return box;
}

function stats(view, ...extra) {
  return h('div', { class: 'stats' },
    h('span', { class: 'stat streak', title: 'Day streak', 'aria-label': `${view.streak} day streak` }, `🔥 ${view.streak}`),
    h('span', { class: 'stat xp', title: 'Total XP', 'aria-label': `${view.xp} XP` }, `⭐ ${view.xp} XP`),
    ...extra);
}

// subject.icon is authored markup from the subject files (the content test allows only plain shapes).
const SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">';
const icon = (subject, cls) => h('span', { class: cls, 'aria-hidden': 'true', html: `${SVG_OPEN}${subject.icon}</svg>` });

function tile(subject, done) {
  const p = subjectProgress(subject, done);
  return h('a', { class: p.total ? 'tile' : 'tile is-soon', href: routeHash({ name: 'subject', id: subject.id }) },
    icon(subject, 'tile-icon'),
    h('span', { class: 'tile-title' }, subject.title),
    p.total
      ? h('span', { class: 'tile-progress' },
        h('span', { class: 'tile-count' }, `${p.done}/${p.total}`),
        h('span', { class: 'sr-only' }, ' lessons done'),
        h('span', { class: 'tile-bar', 'aria-hidden': 'true' }, h('span', { style: `width:${Math.round((p.done / p.total) * 100)}%` })))
      : h('span', { class: 'soon' }, 'Coming soon'));
}

export function renderHome(container, { subjects, levels, view, onReset }) {
  const settings = h('details', { class: 'settings' },
    h('summary', { 'aria-label': 'Settings', title: 'Settings' }, '⚙'),
    h('div', { class: 'menu' }, resetControl(onReset)));
  const header = h('header', { class: 'home-header' }, h('h1', {}, 'Circuit Path'), stats(view, settings));

  const target = continueTarget(subjects, view);
  const resume = target
    ? h('a', { class: 'continue', href: routeHash({ name: 'lesson', id: target.lesson.id }) },
      h('span', { class: 'continue-text' },
        h('span', { class: 'continue-label' }, 'Continue'),
        h('span', { class: 'continue-title' }, target.lesson.title),
        h('span', { class: 'continue-subject' }, target.subject.title)),
      h('span', { class: 'continue-go', 'aria-hidden': 'true' }, '▶'))
    : null;

  const groups = levels.map((level) => {
    const list = subjects.filter((s) => s.level === level.id);
    return list.length
      ? h('section', { class: 'level' },
        h('h2', { class: 'level-title' }, level.title),
        h('div', { class: 'tiles' }, list.map((s) => tile(s, view.done))))
      : null;
  });

  container.replaceChildren(h('div', { class: 'home' }, header, resume, ...groups));
}

function unitCard(unit, k, done, next) {
  const p = unitProgress(unit, done);
  const head = h('div', { class: 'unit-head' },
    h('h2', {}, h('span', { class: 'unit-num' }, `Unit ${k + 1}`), ` ${unit.title}`),
    p.total ? h('span', { class: 'unit-count' }, `${p.done}/${p.total}`) : null);
  if (!p.total) {
    return h('section', { class: 'unit-card coming-soon' }, head, h('p', { class: 'muted' }, 'Coming soon'));
  }
  const lessons = h('ul', { class: 'lessons' }, unit.lessons.map((lesson) => {
    const state = done[lesson.id] ? 'done' : lesson.id === next ? 'next' : 'todo';
    const mark = { done: '✓', next: '▶', todo: '○' }[state];
    return h('li', {}, h('a', { class: `lesson ${state}`, href: routeHash({ name: 'lesson', id: lesson.id }) },
      h('span', { class: 'lesson-icon', 'aria-hidden': 'true' }, mark),
      h('span', { class: 'lesson-title' }, lesson.title),
      state === 'next' ? h('span', { class: 'sr-only' }, ' (up next)') : null,
      state === 'done' ? h('span', { class: 'sr-only' }, ' (done)') : null));
  }));
  return h('section', { class: 'unit-card' },
    head,
    h('div', { class: 'unit-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': p.total, 'aria-valuenow': p.done },
      h('div', { style: `width:${Math.round((p.done / p.total) * 100)}%` })),
    lessons,
    h('a', { class: 'btn btn-ghost practice', href: routeHash({ name: 'practice', unitId: unit.id }) }, 'Practice'));
}

export function renderSubject(container, { subject, view }) {
  const next = nextLessonId(subject.units, view.done);
  container.replaceChildren(h('div', { class: 'subject' },
    h('header', { class: 'subject-header' },
      h('a', { class: 'back', href: routeHash({ name: 'home' }) }, '← All subjects'),
      stats(view)),
    h('h1', { class: 'subject-title' }, icon(subject, 'subject-icon'), subject.title),
    ...subject.units.map((unit, k) => unitCard(unit, k, view.done, next))));
}
