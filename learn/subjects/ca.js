// Circuit Analysis: the first course, with Units 1 (Basics), 2 (KVL & KCL), 3 (Nodal & mesh),
// 4 (Thevenin & Norton), 5 (Op amps), 6 (Capacitors & inductors) and 7 (Phasors) playable;
// units 8 and 9 are "Coming soon".
import unit1 from './ca/unit1.js';
import unit2 from './ca/unit2.js';
import unit3 from './ca/unit3.js';
import unit4 from './ca/unit4.js';
import unit5 from './ca/unit5.js';
import unit6 from './ca/unit6.js';
import unit7 from './ca/unit7.js';

export default {
  id: 'ca',
  title: 'Circuit Analysis',
  level: 'advanced',
  icon: '<path d="M10 5H3v14h18v-4"/><path d="M21 9V5h-7"/><path d="M10 2v6M14 3.5v3"/><polyline points="21 9 19.5 10 22.5 11.5 19.5 13 22.5 14 21 15"/>',
  units: [
    unit1,
    unit2,
    unit3,
    unit4,
    unit5,
    unit6,
    unit7,
    { id: 'ca-u8', title: 'Impedance & AC analysis', lessons: [] },
    { id: 'ca-u9', title: 'AC power', lessons: [] },
  ],
};
