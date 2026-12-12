// AI & Machine Learning: Units 1 (Models & learning), 2 (Classification) and 3 (Neural networks) are playable;
// later units are "Coming soon".
import unit1 from './ai/unit1.js';
import unit2 from './ai/unit2.js';
import unit3 from './ai/unit3.js';

export default {
  id: 'ai',
  title: 'AI & Machine Learning',
  level: 'advanced',
  icon: '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><path d="M6.5 7.5l4 3M6.5 16.5l4-3M14 12h3"/>',
  units: [
    unit1,
    unit2,
    unit3,
    { id: 'ai-u4', title: 'Training & overfitting', lessons: [] },
    { id: 'ai-u5', title: 'Clustering', lessons: [] },
  ],
};
