// Circuit Analysis: the first course, with Unit 1 (Basics) playable.
import unit1 from './ca/unit1.js';

export default {
  id: 'ca',
  title: 'Circuit Analysis',
  level: 'advanced',
  icon: '<path d="M10 5H3v14h18v-4"/><path d="M21 9V5h-7"/><path d="M10 2v6M14 3.5v3"/><polyline points="21 9 19.5 10 22.5 11.5 19.5 13 22.5 14 21 15"/>',
  units: [
    unit1,
    { id: 'ca-u2', title: 'KVL & KCL', lessons: [] },
    { id: 'ca-u3', title: 'Nodal & mesh', lessons: [] },
    { id: 'ca-u4', title: 'Thevenin & Norton', lessons: [] },
    { id: 'ca-u5', title: 'Op amps', lessons: [] },
    { id: 'ca-u6', title: 'Capacitors & inductors', lessons: [] },
    { id: 'ca-u7', title: 'Phasors', lessons: [] },
    { id: 'ca-u8', title: 'Impedance & AC analysis', lessons: [] },
    { id: 'ca-u9', title: 'AC power', lessons: [] },
  ],
};
