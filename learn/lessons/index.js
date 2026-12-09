// All units in course order. Units without lessons show as "Coming soon".
import unit1 from './unit1.js';

export const units = [
  unit1,
  { id: 'u2', title: 'KVL & KCL', lessons: [] },
  { id: 'u3', title: 'Nodal & mesh', lessons: [] },
  { id: 'u4', title: 'Thevenin & Norton', lessons: [] },
  { id: 'u5', title: 'Op amps', lessons: [] },
  { id: 'u6', title: 'Capacitors & inductors', lessons: [] },
  { id: 'u7', title: 'Phasors', lessons: [] },
  { id: 'u8', title: 'Impedance & AC analysis', lessons: [] },
  { id: 'u9', title: 'AC power', lessons: [] },
];

export function findLesson(id) {
  const all = units.flatMap((unit) => unit.lessons.map((lesson) => ({ unit, lesson })));
  const k = all.findIndex((x) => x.lesson.id === id);
  if (k < 0) return null;
  return { ...all[k], next: all[k + 1]?.lesson ?? null };
}
