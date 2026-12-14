// RF & Wireless: Units 1 (Waves & decibels), 2 (Antennas), 3 (Transmission lines), 4 (Modulation)
// and 5 (Link budgets) are playable; later units are "Coming soon".
import unit1 from './rf/unit1.js';
import unit2 from './rf/unit2.js';
import unit3 from './rf/unit3.js';
import unit4 from './rf/unit4.js';
import unit5 from './rf/unit5.js';

export default {
  id: 'rf',
  title: 'RF & Wireless',
  level: 'core',
  icon: '<path d="M12 12v9"/><circle cx="12" cy="10" r="2"/><path d="M8 6a6 6 0 0 0 0 8M16 6a6 6 0 0 1 0 8"/><path d="M5 3a10 10 0 0 0 0 14M19 3a10 10 0 0 1 0 14"/>',
  units: [
    unit1,
    unit2,
    unit3,
    unit4,
    unit5,
  ],
};
