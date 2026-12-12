// Calculus I: Units 1 (Limits & derivatives) and 2 (Derivative rules) are playable;
// later units are "Coming soon".
import unit1 from './calc1/unit1.js';
import unit2 from './calc1/unit2.js';

export default {
  id: 'calc1',
  title: 'Calculus I',
  level: 'advanced',
  icon: '<path d="M3 3v18h18"/><path d="M5 19c6 0 11-5 14-14"/><path d="M8 20.5L18.5 10"/><circle cx="13.1" cy="15.4" r="1.3" fill="currentColor"/>',
  units: [
    unit1,
    unit2,
    { id: 'calc1-u3', title: 'Using derivatives', lessons: [] },
    { id: 'calc1-u4', title: 'Integrals', lessons: [] },
  ],
};
