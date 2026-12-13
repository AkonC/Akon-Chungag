// Calculus III: Units 1 (Vectors & surfaces), 2 (Gradients), 3 (Multiple integrals) and 4 (Vector fields)
// are playable; later units are "Coming soon".
import unit1 from './calc3/unit1.js';
import unit2 from './calc3/unit2.js';
import unit3 from './calc3/unit3.js';
import unit4 from './calc3/unit4.js';

export default {
  id: 'calc3',
  title: 'Calculus III',
  level: 'advanced',
  icon: '<path d="M7 17V3"/><path d="M7 17h14"/><path d="M7 17l-4 4"/><path d="M7 17l9-9"/><path d="M16 8h-4M16 8v4"/>',
  units: [
    unit1,
    unit2,
    unit3,
    unit4,
    { id: 'calc3-u5', title: 'Line & surface integrals', lessons: [] },
  ],
};
