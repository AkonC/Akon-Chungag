// Embedded Systems: Units 1 (Pins & signals) and 2 (Timers & PWM) are playable;
// later units are "Coming soon".
import unit1 from './emb/unit1.js';
import unit2 from './emb/unit2.js';

export default {
  id: 'emb',
  title: 'Embedded Systems',
  level: 'foundations',
  icon: '<rect x="7" y="7" width="10" height="10" rx="1"/><path d="M10 7V3M14 7V3M10 21v-4M14 21v-4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
  units: [
    unit1,
    unit2,
    { id: 'emb-u3', title: 'Analog input', lessons: [] },
    { id: 'emb-u4', title: 'Serial buses', lessons: [] },
    { id: 'emb-u5', title: 'Interrupts', lessons: [] },
  ],
};
