// C++: Units 1 (first programs) and 2 (Control flow) are playable;
// later units are "Coming soon".
import unit1 from './cpp/unit1.js';
import unit2 from './cpp/unit2.js';
export default {
  id: 'cpp',
  title: 'C++',
  level: 'programming',
  icon: '<path d="M7 4c-2 0-3 1-3 3v2c0 1.5-.7 3-2 3 1.3 0 2 1.5 2 3v2c0 2 1 3 3 3"/><path d="M11 9.5v5M8.5 12h5"/><path d="M18 9.5v5M15.5 12h5"/>',
  units: [
    unit1,
    unit2,
    { id: 'cpp-u3', title: 'Functions', lessons: [] },
    { id: 'cpp-u4', title: 'Arrays & vectors', lessons: [] },
    { id: 'cpp-u5', title: 'Pointers & references', lessons: [] },
    { id: 'cpp-u6', title: 'Classes', lessons: [] },
  ],
};
