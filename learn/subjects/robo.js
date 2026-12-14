// Robotics: Units 1 (Moving & sensing), 2 (Motors & drivers), 3 (Kinematics), 4 (PID control)
// and 5 (Path planning) are playable; later units are "Coming soon".
import unit1 from './robo/unit1.js';
import unit2 from './robo/unit2.js';
import unit3 from './robo/unit3.js';
import unit4 from './robo/unit4.js';
import unit5 from './robo/unit5.js';

export default {
  id: 'robo',
  title: 'Robotics',
  level: 'core',
  icon: '<path d="M4 21h8"/><path d="M8 21v-4l4-7 6 2"/><circle cx="12" cy="10" r="1.5"/><path d="M18 12l2-3M18 12l3 1"/>',
  units: [
    unit1,
    unit2,
    unit3,
    unit4,
    unit5,
  ],
};
