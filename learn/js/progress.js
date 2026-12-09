// XP, daily streak, completed lessons and the last subject played, saved in the browser.
import { upgradeId } from './ids.js';
export const XP = Object.freeze({ FIRST_TRY: 10, RETRY: 5, LESSON: 20, PRACTICE: 10 });

const KEY = 'circuitpath.v1';
const pad = (n) => String(n).padStart(2, '0');

export function dayKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Whole days from one day key to another, immune to daylight-saving shifts.
export function dayDiff(fromKey, toKey) {
  const utc = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((utc(toKey) - utc(fromKey)) / 86400000);
}

const fresh = () => ({ xp: 0, streak: 0, lastDay: null, done: {}, lastSubject: null });

function defaultStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

// Returns the saved state, with old Circuit Analysis ids upgraded; `migrated` says if any were.
function load(storage) {
  try {
    const s = JSON.parse(storage?.getItem(KEY) ?? 'null');
    if (!s || typeof s !== 'object' || typeof s.xp !== 'number') return { state: fresh(), migrated: false };
    const done = {};
    let migrated = false;
    for (const [id, v] of Object.entries(s.done && typeof s.done === 'object' ? s.done : {})) {
      const up = upgradeId(id);
      if (up !== id) migrated = true;
      done[up] = v;
    }
    let lastSubject = typeof s.lastSubject === 'string' ? s.lastSubject : null;
    if (migrated && lastSubject === null) lastSubject = 'ca'; // old progress was all Circuit Analysis
    return {
      state: {
        xp: s.xp,
        streak: Number.isInteger(s.streak) ? s.streak : 0,
        lastDay: typeof s.lastDay === 'string' ? s.lastDay : null,
        done,
        lastSubject,
      },
      migrated,
    };
  } catch {
    return { state: fresh(), migrated: false };
  }
}

export function createStore({ storage = defaultStorage(), now = () => new Date() } = {}) {
  const loaded = load(storage);
  let state = loaded.state;
  const save = () => { try { storage?.setItem(KEY, JSON.stringify(state)); } catch { /* keep going in memory */ } };
  if (loaded.migrated) save();

  const shownStreak = () => {
    if (!state.lastDay) return 0;
    return dayDiff(state.lastDay, dayKey(now())) > 1 ? 0 : state.streak;
  };

  const bumpStreak = () => {
    const before = shownStreak();
    const today = dayKey(now());
    if (state.lastDay !== today) {
      state.streak = state.lastDay && dayDiff(state.lastDay, today) === 1 ? state.streak + 1 : 1;
      state.lastDay = today;
    }
    const streak = shownStreak();
    return { streak, streakUp: streak > before };
  };

  return {
    view: () => ({ xp: state.xp, streak: shownStreak(), done: { ...state.done }, lastSubject: state.lastSubject }),
    addXp(n) { state.xp += n; save(); },
    setLastSubject(id) { state.lastSubject = id; save(); },
    completeLesson(lessonId) {
      state.xp += XP.LESSON;
      state.done[lessonId] = true;
      const r = bumpStreak();
      save();
      return { xp: XP.LESSON, ...r };
    },
    completePractice() {
      state.xp += XP.PRACTICE;
      const r = bumpStreak();
      save();
      return { xp: XP.PRACTICE, ...r };
    },
    reset() { state = fresh(); save(); },
  };
}
