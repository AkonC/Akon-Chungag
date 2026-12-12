// Calculus II: Units 1 (Integrals & series) and 2 (Integration techniques) are playable;
// later units are "Coming soon".
import unit1 from './calc2/unit1.js';
import unit2 from './calc2/unit2.js';

export default {
  id: 'calc2',
  title: 'Calculus II',
  level: 'advanced',
  icon: '<path d="M3 3v18h18"/><path d="M5 14c4-7 9-8 15-5"/><path d="M8 21v-9.5M12 21v-12M16 21v-12.5M20 21v-12"/>',
  units: [
    unit1,
    unit2,
    { id: 'calc2-u3', title: 'Using integrals', lessons: [] },
    { id: 'calc2-u4', title: 'Sequences & series', lessons: [] },
    { id: 'calc2-u5', title: 'Taylor series', lessons: [] },
  ],
};
