// Physics: Units 1 (Motion & force) and 2 (Energy & work) are playable;
// later units are "Coming soon".
import unit1 from './phys/unit1.js';
import unit2 from './phys/unit2.js';

export default {
  id: 'phys',
  title: 'Physics',
  level: 'core',
  icon: '<circle cx="12" cy="12" r="1.5" fill="currentColor"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  units: [
    unit1,
    unit2,
    { id: 'phys-u3', title: 'Electric fields', lessons: [] },
    { id: 'phys-u4', title: 'Magnetism', lessons: [] },
    { id: 'phys-u5', title: 'Waves', lessons: [] },
  ],
};
