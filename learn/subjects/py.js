// Python: Units 1 (first programs) and 2 (Lists & loops) are playable;
// later units are "Coming soon".
import unit1 from './py/unit1.js';
import unit2 from './py/unit2.js';
export default {
  id: 'py',
  title: 'Python',
  level: 'programming',
  icon: '<rect x="3" y="4" width="18" height="16" rx="2"/><polyline points="7 9 10 12 7 15"/><path d="M12 15h5"/>',
  units: [
    unit1,
    unit2,
    { id: 'py-u3', title: 'Functions', lessons: [] },
    { id: 'py-u4', title: 'Dictionaries & files', lessons: [] },
    { id: 'py-u5', title: 'Plotting data', lessons: [] },
  ],
};
