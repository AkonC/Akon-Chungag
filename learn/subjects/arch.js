// Computer Architecture: Unit 1 (Bits to adders) is playable; later units are "Coming soon".
import unit1 from './arch/unit1.js';

export default {
  id: 'arch',
  title: 'Computer Architecture',
  level: 'core',
  icon: '<polygon points="12 3 21 8 12 13 3 8"/><polyline points="3 12 12 17 21 12"/><polyline points="3 16 12 21 21 16"/>',
  units: [
    unit1,
    { id: 'arch-u2', title: 'The ALU', lessons: [] },
    { id: 'arch-u3', title: 'Registers & memory', lessons: [] },
    { id: 'arch-u4', title: 'Instruction sets', lessons: [] },
    { id: 'arch-u5', title: 'Pipelines & caches', lessons: [] },
  ],
};
