// Analog Electronics: Units 1 (Dividers, op amps & filters), 2 (Diode circuits), 3 (BJT amplifiers) and
// 4 (MOSFET amplifiers) are playable; later units are "Coming soon".
import unit1 from './analog/unit1.js';
import unit2 from './analog/unit2.js';
import unit3 from './analog/unit3.js';
import unit4 from './analog/unit4.js';

export default {
  id: 'analog',
  title: 'Analog Electronics',
  level: 'advanced',
  icon: '<polygon points="5 4 5 20 20 12"/><path d="M2 8h3M2 16h3M20 12h3"/><path d="M7 8h2.5M8.25 6.75v2.5M7 16h2.5"/>',
  units: [
    unit1,
    unit2,
    unit3,
    unit4,
    { id: 'analog-u5', title: 'Frequency response', lessons: [] },
  ],
};
