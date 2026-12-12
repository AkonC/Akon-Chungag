// Digital Logic: Units 1 (Gates) and 2 (Boolean algebra & K-maps) are playable;
// later units are "Coming soon".
import unit1 from './logic/unit1.js';
import unit2 from './logic/unit2.js';

export default {
  id: 'logic',
  title: 'Digital Logic',
  level: 'core',
  icon: '<path d="M5 6h6a6 6 0 0 1 0 12H5z"/><path d="M2 9h3M2 15h3M17 12h5"/>',
  units: [
    unit1,
    unit2,
    { id: 'logic-u3', title: 'Latches & flip-flops', lessons: [] },
    { id: 'logic-u4', title: 'Counters & state machines', lessons: [] },
  ],
};
