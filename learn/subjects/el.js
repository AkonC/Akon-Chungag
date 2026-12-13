// Electronics: Units 1 (First circuits), 2 (Diodes & LEDs), 3 (Transistors as switches) and 4
// (Capacitors in practice) are playable; later units are "Coming soon".
import unit1 from './el/unit1.js';
import unit2 from './el/unit2.js';
import unit3 from './el/unit3.js';
import unit4 from './el/unit4.js';

export default {
  id: 'el',
  title: 'Electronics',
  level: 'foundations',
  icon: '<path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/><path d="M9.5 18.5h5"/><path d="M10.5 21h3"/>',
  units: [
    unit1,
    unit2,
    unit3,
    unit4,
    { id: 'el-u5', title: 'Sensors', lessons: [] },
  ],
};
