// Semiconductors: Unit 1 (Inside a semiconductor) is playable; later units are "Coming soon".
import unit1 from './semi/unit1.js';

export default {
  id: 'semi',
  title: 'Semiconductors',
  level: 'core',
  icon: '<path d="M2 12h6M16 12h6"/><polygon points="8 6 8 18 16 12"/><path d="M16 6v12"/>',
  units: [
    unit1,
    { id: 'semi-u2', title: 'The p–n junction', lessons: [] },
    { id: 'semi-u3', title: 'BJTs', lessons: [] },
    { id: 'semi-u4', title: 'MOSFETs', lessons: [] },
  ],
};
