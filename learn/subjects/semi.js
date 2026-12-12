// Semiconductors: Units 1 (Inside a semiconductor), 2 (The p–n junction) and 3 (BJTs) are playable;
// later units are "Coming soon".
import unit1 from './semi/unit1.js';
import unit2 from './semi/unit2.js';
import unit3 from './semi/unit3.js';

export default {
  id: 'semi',
  title: 'Semiconductors',
  level: 'core',
  icon: '<path d="M2 12h6M16 12h6"/><polygon points="8 6 8 18 16 12"/><path d="M16 6v12"/>',
  units: [
    unit1,
    unit2,
    unit3,
    { id: 'semi-u4', title: 'MOSFETs', lessons: [] },
  ],
};
