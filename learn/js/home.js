// The lesson path: units in course order with their lessons.
import { h } from './dom.js';
import { routeHash } from './routes.js';

export function nextLessonId(units, done) {
  for (const unit of units) for (const lesson of unit.lessons) if (!done[lesson.id]) return lesson.id;
  return null;
}

export function unitProgress(unit, done) {
  return { done: unit.lessons.filter((l) => done[l.id]).length, total: unit.lessons.length };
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

export function renderHome(container, { units, view, onReset }) {
  const next = nextLessonId(units, view.done);
  const settings = h('details', { class: 'settings' },
    h('summary', { 'aria-label': 'Settings', title: 'Settings' }, '⚙'),
    h('div', { class: 'menu' }, resetControl(onReset)));

  const header = h('header', { class: 'home-header' },
    h('h1', {}, 'Circuit Path'),
    h('div', { class: 'stats' },
      h('span', { class: 'stat streak', title: 'Day streak', 'aria-label': `${view.streak} day streak` }, `🔥 ${view.streak}`),
      h('span', { class: 'stat xp', title: 'Total XP', 'aria-label': `${view.xp} XP` }, `⭐ ${view.xp} XP`),
      settings));

  const cards = units.map((unit, k) => {
    const { done, total } = unitProgress(unit, view.done);
    const head = h('div', { class: 'unit-head' },
      h('h2', {}, h('span', { class: 'unit-num' }, `Unit ${k + 1}`), ` ${unit.title}`),
      total ? h('span', { class: 'unit-count' }, `${done}/${total}`) : null);
    if (!total) {
      return h('section', { class: 'unit-card coming-soon' }, head, h('p', { class: 'muted' }, 'Coming soon'));
    }
    const lessons = h('ul', { class: 'lessons' }, unit.lessons.map((lesson) => {
      const state = view.done[lesson.id] ? 'done' : lesson.id === next ? 'next' : 'todo';
      const icon = { done: '✓', next: '▶', todo: '○' }[state];
      return h('li', {}, h('a', { class: `lesson ${state}`, href: routeHash({ name: 'lesson', id: lesson.id }) },
        h('span', { class: 'lesson-icon', 'aria-hidden': 'true' }, icon),
        h('span', { class: 'lesson-title' }, lesson.title),
        state === 'next' ? h('span', { class: 'sr-only' }, ' (up next)') : null,
        state === 'done' ? h('span', { class: 'sr-only' }, ' (done)') : null));
    }));
    return h('section', { class: 'unit-card' },
      head,
      h('div', { class: 'unit-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': done },
        h('div', { style: `width:${Math.round((done / total) * 100)}%` })),
      lessons,
      h('a', { class: 'btn btn-ghost practice', href: routeHash({ name: 'practice', unitId: unit.id }) }, 'Practice'));
  });

  container.replaceChildren(h('div', { class: 'home' }, header, ...cards));
}
