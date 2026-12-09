// Every subject, in display order, grouped into levels on the home screen.
// Ids are globally unique and prefixed by subject: unit '<subject>-uN', lesson '<subject>-uN-lM'.
import el from './el.js';
import emb from './emb.js';
import semi from './semi.js';
import phys from './phys.js';
import logic from './logic.js';
import arch from './arch.js';
import pcb from './pcb.js';
import robo from './robo.js';
import rf from './rf.js';
import ca from './ca.js';
import analog from './analog.js';
import power from './power.js';
import calc1 from './calc1.js';
import calc2 from './calc2.js';
import calc3 from './calc3.js';
import ai from './ai.js';
import py from './py.js';
import cpp from './cpp.js';

export const LEVELS = [
  { id: 'foundations', title: 'Foundations' },
  { id: 'core', title: 'Core' },
  { id: 'advanced', title: 'Advanced' },
  { id: 'programming', title: 'Programming' },
];

export const subjects = [
  el, emb, semi, phys, logic, arch, pcb, robo, rf,
  ca, analog, power, calc1, calc2, calc3, ai, py, cpp,
];

export function findSubject(id) {
  return subjects.find((s) => s.id === id) ?? null;
}

export function findUnit(unitId) {
  for (const subject of subjects) {
    const unit = subject.units.find((u) => u.id === unitId);
    if (unit) return { subject, unit };
  }
  return null;
}

// `next` is the following lesson in the same subject (never another subject's), or null.
export function findLesson(id) {
  for (const subject of subjects) {
    const all = subject.units.flatMap((unit) => unit.lessons.map((lesson) => ({ unit, lesson })));
    const k = all.findIndex((x) => x.lesson.id === id);
    if (k >= 0) return { subject, ...all[k], next: all[k + 1]?.lesson ?? null };
  }
  return null;
}
