// XP, daily streak and completed lessons, saved in the browser.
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

const fresh = () => ({ xp: 0, streak: 0, lastDay: null, done: {} });

function defaultStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

function load(storage) {
  try {
    const s = JSON.parse(storage?.getItem(KEY) ?? 'null');
    if (!s || typeof s !== 'object' || typeof s.xp !== 'number') return fresh();
    return {
      xp: s.xp,
      streak: Number.isInteger(s.streak) ? s.streak : 0,
      lastDay: typeof s.lastDay === 'string' ? s.lastDay : null,
      done: s.done && typeof s.done === 'object' ? s.done : {},
    };
  } catch {
    return fresh();
  }
}

export function createStore({ storage = defaultStorage(), now = () => new Date() } = {}) {
  let state = load(storage);
  const save = () => { try { storage?.setItem(KEY, JSON.stringify(state)); } catch { /* keep going in memory */ } };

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
    view: () => ({ xp: state.xp, streak: shownStreak(), done: { ...state.done } }),
    addXp(n) { state.xp += n; save(); },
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
