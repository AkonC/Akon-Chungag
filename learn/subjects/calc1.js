// Calculus I: Units 1 (Limits & derivatives), 2 (Derivative rules), 3 (Using derivatives) and
// 4 (Integrals) are playable.
import unit1 from './calc1/unit1.js';
import unit2 from './calc1/unit2.js';
import unit3 from './calc1/unit3.js';
import unit4 from './calc1/unit4.js';

export default {
  id: 'calc1',
  title: 'Calculus I',
  level: 'advanced',
  icon: '<path d="M3 3v18h18"/><path d="M5 19c6 0 11-5 14-14"/><path d="M8 20.5L18.5 10"/><circle cx="13.1" cy="15.4" r="1.3" fill="currentColor"/>',
  units: [
    unit1,
    unit2,
    unit3,
    unit4,
  ],
};
