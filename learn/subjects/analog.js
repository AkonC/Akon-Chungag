// Analog Electronics: Unit 1 (Dividers, op amps & filters) is playable; later units are "Coming soon".
import unit1 from './analog/unit1.js';

export default {
  id: 'analog',
  title: 'Analog Electronics',
  level: 'advanced',
  icon: '<polygon points="5 4 5 20 20 12"/><path d="M2 8h3M2 16h3M20 12h3"/><path d="M7 8h2.5M8.25 6.75v2.5M7 16h2.5"/>',
  units: [
    unit1,
    { id: 'analog-u2', title: 'Diode circuits', lessons: [] },
    { id: 'analog-u3', title: 'BJT amplifiers', lessons: [] },
    { id: 'analog-u4', title: 'MOSFET amplifiers', lessons: [] },
    { id: 'analog-u5', title: 'Frequency response', lessons: [] },
  ],
};
