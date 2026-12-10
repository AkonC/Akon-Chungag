// Routing and wiring: subject picker → subject page → lesson/practice → end screen.
import { LEVELS, subjects, findSubject, findUnit, findLesson } from '../subjects/index.js';
import { createStore } from './progress.js';
import { createRun, buildPractice } from './lesson-run.js';
import { mountRun } from './player.js';
import { renderHome, renderSubject } from './home.js';
import { makeRng } from './random.js';
import { h } from './dom.js';
import { parseRoute, routeHash } from './routes.js';

export { parseRoute, routeHash };

// "Based on" credits: the textbook sections a lesson's facts come from.
function renderSources(sources) {
  if (!sources?.length) return null;
  return h('div', { class: 'end-sources' },
    h('p', { class: 'muted' }, 'Based on'),
    h('ul', {}, sources.map((s) => h('li', {},
      h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title), `, ${s.where}`))));
}

function renderEnd(container, { mode, summary, result, next, backHref, sources }) {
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
    renderSources(sources),
    h('div', { class: 'end-actions' },
      next ? h('a', { class: 'btn btn-primary', href: routeHash({ name: 'lesson', id: next.id }) }, 'Next lesson') : null,
      h('a', { class: next ? 'btn btn-ghost' : 'btn btn-primary', href: backHref }, 'Back to path'))));
}

function boot() {
  const app = document.getElementById('app');
  const store = createStore();
  let current = null;
  // Replace (not push) so the back button doesn't land on a link that redirects again.
  const redirect = (route) => { location.replace(routeHash(route)); };

  function play({ steps, title, mode, backHref, onDone }) {
    const run = createRun(steps, { rng: makeRng(Date.now() >>> 0) });
    current = mountRun(app, {
      run, title, mode,
      onXp: (n) => store.addXp(n),
      onExit: () => { location.hash = backHref; },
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

    if (route.name === 'subject') {
      const subject = findSubject(route.id);
      if (!subject) return redirect({ name: 'home' });
      document.title = `${subject.title} · Circuit Path`;
      return renderSubject(app, { subject, view: store.view() });
    }
    if (route.name === 'lesson') {
      const found = findLesson(route.id);
      if (!found) return redirect({ name: 'home' });
      const backHref = routeHash({ name: 'subject', id: found.subject.id });
      store.setLastSubject(found.subject.id);
      document.title = `${found.lesson.title} · Circuit Path`;
      return play({
        steps: found.lesson.steps, title: found.lesson.title, mode: 'lesson', backHref,
        onDone: (summary) => renderEnd(app, {
          mode: 'lesson', summary, result: store.completeLesson(found.lesson.id), next: found.next, backHref,
          sources: found.lesson.sources,
        }),
      });
    }
    if (route.name === 'practice') {
      const found = findUnit(route.unitId);
      if (!found) return redirect({ name: 'home' });
      const { subject, unit } = found;
      const steps = buildPractice(unit, makeRng(Date.now() >>> 0), 8);
      if (!steps.length) return redirect({ name: 'subject', id: subject.id }); // nothing to practise yet
      const backHref = routeHash({ name: 'subject', id: subject.id });
      store.setLastSubject(subject.id);
      document.title = `Practice: ${unit.title} · Circuit Path`;
      return play({
        steps, title: `Practice: ${unit.title}`, mode: 'practice', backHref,
        onDone: (summary) => renderEnd(app, { mode: 'practice', summary, result: store.completePractice(unit.id), next: null, backHref }),
      });
    }
    document.title = 'Circuit Path';
    renderHome(app, { subjects, levels: LEVELS, view: store.view(), onReset: () => { store.reset(); show({ name: 'home' }); } });
  }

  window.addEventListener('hashchange', () => show(parseRoute(location.hash)));
  show(parseRoute(location.hash));
}

if (typeof document !== 'undefined') boot();
