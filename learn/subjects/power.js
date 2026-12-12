// Power Electronics: Units 1 (Power & converters) and 2 (Boost & buck-boost) are playable;
// later units are "Coming soon".
import unit1 from './power/unit1.js';
import unit2 from './power/unit2.js';

export default {
  id: 'power',
  title: 'Power Electronics',
  level: 'advanced',
  icon: '<polygon points="13 2 4 14 11 14 10 22 20 9 13 9"/>',
  units: [
    unit1,
    unit2,
    { id: 'power-u3', title: 'Rectifiers', lessons: [] },
    { id: 'power-u4', title: 'Motor drives', lessons: [] },
    { id: 'power-u5', title: 'Thermal design', lessons: [] },
  ],
};
