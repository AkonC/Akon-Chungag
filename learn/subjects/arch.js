// Computer Architecture: Units 1 (Bits to adders), 2 (The ALU), 3 (Registers & memory)
// and 4 (Instruction sets) are playable; later units are "Coming soon".
import unit1 from './arch/unit1.js';
import unit2 from './arch/unit2.js';
import unit3 from './arch/unit3.js';
import unit4 from './arch/unit4.js';

export default {
  id: 'arch',
  title: 'Computer Architecture',
  level: 'core',
  icon: '<polygon points="12 3 21 8 12 13 3 8"/><polyline points="3 12 12 17 21 12"/><polyline points="3 16 12 21 21 16"/>',
  units: [
    unit1,
    unit2,
    unit3,
    unit4,
    { id: 'arch-u5', title: 'Pipelines & caches', lessons: [] },
  ],
};
