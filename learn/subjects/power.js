// Power Electronics: Units 1 (Power & converters), 2 (Boost & buck-boost) and 3 (Rectifiers) are playable;
// later units are "Coming soon".
import unit1 from './power/unit1.js';
import unit2 from './power/unit2.js';
import unit3 from './power/unit3.js';

export default {
  id: 'power',
  title: 'Power Electronics',
  level: 'advanced',
  icon: '<polygon points="13 2 4 14 11 14 10 22 20 9 13 9"/>',
  units: [
    unit1,
    unit2,
    unit3,
    { id: 'power-u4', title: 'Motor drives', lessons: [] },
    { id: 'power-u5', title: 'Thermal design', lessons: [] },
  ],
};
