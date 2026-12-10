// Calculus III: Unit 1 (Vectors & surfaces) is playable; later units are "Coming soon".
import unit1 from './calc3/unit1.js';

export default {
  id: 'calc3',
  title: 'Calculus III',
  level: 'advanced',
  icon: '<path d="M7 17V3"/><path d="M7 17h14"/><path d="M7 17l-4 4"/><path d="M7 17l9-9"/><path d="M16 8h-4M16 8v4"/>',
  units: [
    unit1,
    { id: 'calc3-u2', title: 'Gradients', lessons: [] },
    { id: 'calc3-u3', title: 'Multiple integrals', lessons: [] },
    { id: 'calc3-u4', title: 'Vector fields', lessons: [] },
    { id: 'calc3-u5', title: 'Line & surface integrals', lessons: [] },
  ],
};
