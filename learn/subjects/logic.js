// Digital Logic: Unit 1 (Gates) is playable; later units are "Coming soon".
import unit1 from './logic/unit1.js';

export default {
  id: 'logic',
  title: 'Digital Logic',
  level: 'core',
  icon: '<path d="M5 6h6a6 6 0 0 1 0 12H5z"/><path d="M2 9h3M2 15h3M17 12h5"/>',
  units: [
    unit1,
    { id: 'logic-u2', title: 'Boolean algebra & K-maps', lessons: [] },
    { id: 'logic-u3', title: 'Latches & flip-flops', lessons: [] },
    { id: 'logic-u4', title: 'Counters & state machines', lessons: [] },
  ],
};
