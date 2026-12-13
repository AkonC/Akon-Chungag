// PCB Design: Units 1 (Board basics), 2 (Footprints & parts), 3 (Routing & ground planes) and
// 4 (Design rules) are playable; later units are "Coming soon".
import unit1 from './pcb/unit1.js';
import unit2 from './pcb/unit2.js';
import unit3 from './pcb/unit3.js';
import unit4 from './pcb/unit4.js';

export default {
  id: 'pcb',
  title: 'PCB Design',
  level: 'core',
  icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="7" cy="8" r="1.5"/><path d="M8.5 8H12l4 4v3.5"/><circle cx="16" cy="17" r="1.5"/>',
  units: [
    unit1,
    unit2,
    unit3,
    unit4,
    { id: 'pcb-u5', title: 'Manufacturing files', lessons: [] },
  ],
};
