// Routing and wiring: home → lesson/practice → end screen.
import { units, findLesson } from '../lessons/index.js';
import { createStore } from './progress.js';
import { createRun, buildPractice } from './lesson-run.js';
import { mountRun } from './player.js';
import { renderHome } from './home.js';
import { makeRng } from './random.js';
import { h } from './dom.js';

export function parseRoute(hash) {
  const parts = (hash || '').replace(/^#\/?/, '').split('/');
  if (parts.length === 2 && parts[1]) {
    if (parts[0] === 'lesson') return { name: 'lesson', id: parts[1] };
    if (parts[0] === 'practice') return { name: 'practice', unitId: parts[1] };
  }
  return { name: 'home' };
}

function renderEnd(container, { mode, summary, result, next }) {
  const total = summary.xp + result.xp;
  container.replaceChildren(h('div', { class: 'end' },
    h('div', { class: 'end-emoji', 'aria-hidden': 'true' }, mode === 'practice' ? '💪' : '🎉'),
    h('h1', {}, mode === 'practice' ? 'Practice complete!' : 'Lesson complete!'),
    h('div', { class: 'end-stats' },
      h('div', { class: 'end-stat' }, h('span', { class: 'end-value' }, `+${total}`), h('span', { class: 'muted' }, 'XP earned')),
      summary.graded > 0
        ? h('div', { class: 'end-stat' }, h('span', { class: 'end-value' }, `${Math.round(summary.accuracy * 100)}%`), h('span', { class: 'muted' }, 'first-try accuracy'))
        : null,
      h('div', { class: 'end-stat' },
        h('span', { class: 'end-value' }, `🔥 ${result.streak}`, result.streakUp ? h('span', { class: 'streak-up' }, '+1') : null),
        h('span', { class: 'muted' }, result.streak === 1 ? 'day streak' : 'days streak'))),
    h('div', { class: 'end-actions' },
      next ? h('a', { class: 'btn btn-primary', href: `#/lesson/${next.id}` }, 'Next lesson') : null,
      h('a', { class: next ? 'btn btn-ghost' : 'btn btn-primary', href: '#/' }, 'Back to path'))));
}

function boot() {
  const app = document.getElementById('app');
  const store = createStore();
  let current = null;
  const goHome = () => { location.hash = '#/'; };

  function play({ steps, title, mode, onDone }) {
    const run = createRun(steps, { rng: makeRng(Date.now() >>> 0) });
    current = mountRun(app, {
      run, title, mode,
      onXp: (n) => store.addXp(n),
      onExit: goHome,
      onFinish: (summary) => {
        current?.destroy();
        current = null;
        onDone(summary);
      },
    });
  }

  function show(route) {
    current?.destroy();
    current = null;
    app.replaceChildren();
    window.scrollTo(0, 0);

    if (route.name === 'lesson') {
      const found = findLesson(route.id);
      if (!found) return goHome();
      document.title = `${found.lesson.title} · Circuit Path`;
      return play({
        steps: found.lesson.steps, title: found.lesson.title, mode: 'lesson',
        onDone: (summary) => renderEnd(app, { mode: 'lesson', summary, result: store.completeLesson(route.id), next: found.next }),
      });
    }
    if (route.name === 'practice') {
      const unit = units.find((u) => u.id === route.unitId);
      const steps = unit ? buildPractice(unit, makeRng(Date.now() >>> 0), 8) : [];
      if (!steps.length) return goHome();
      document.title = `Practice: ${unit.title} · Circuit Path`;
      return play({
        steps, title: `Practice: ${unit.title}`, mode: 'practice',
        onDone: (summary) => renderEnd(app, { mode: 'practice', summary, result: store.completePractice(unit.id), next: null }),
      });
    }
    document.title = 'Circuit Path';
    renderHome(app, { units, view: store.view(), onReset: () => { store.reset(); show({ name: 'home' }); } });
  }

  window.addEventListener('hashchange', () => show(parseRoute(location.hash)));
  show(parseRoute(location.hash));
}

if (typeof document !== 'undefined') boot();
