// Physics, Unit 1: motion graphs, projectile motion, Newton's second law.
import { plot } from '../../js/scene.js';
import { formatValue as num } from '../../js/answer.js';
import { pick } from '../../js/random.js';

// Free textbook this unit is checked against. Lesson text is our own wording.
const BOOK = 'OpenStax, University Physics Vol. 1';
const URL = 'https://openstax.org/books/university-physics-volume-1/pages/';

const g = 9.8; // m/s², the value the book uses
const near = (a, b) => Math.abs(a - b) < 1e-6;
const rad = (deg) => (deg * Math.PI) / 180;
const TX = { x: 't (s)', y: 'x (m)' };

// ---- Lesson 1: position and velocity graphs ----
const tangentAt = (t, [ta, tb]) => ({ type: 'line', from: [ta, t * t + 2 * t * (ta - t)], to: [tb, t * t + 2 * t * (tb - t)], tone: 'amber' });
const parabolaScene = (t) => ({
  x: [0, 5.5], y: [-2, 27], axes: TX,
  shapes: [plot((s) => s * s, 0, 5.5), tangentAt(t, [0, 5.5]), { type: 'circle', at: [t, t * t], tone: 'amber' }],
});

const motionGraphs = {
  id: 'phys-u1-l1',
  title: 'Position & velocity',
  sources: [
    { title: BOOK, where: '§3.1 Position, Displacement, and Average Velocity', url: `${URL}3-1-position-displacement-and-average-velocity` },
    { title: BOOK, where: '§3.2 Instantaneous Velocity and Speed', url: `${URL}3-2-instantaneous-velocity-and-speed` },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Displacement</b> is the change in position: Δx = x<sub>f</sub> − x<sub>i</sub>. It has a sign: negative means it moved the negative way. <b>Average velocity</b> is displacement over elapsed time, v = Δx/Δt, in metres per second. On a position–time graph it is the <b>slope</b> of the line joining the start and end points.',
    },
    {
      type: 'sim',
      text: 'An object starts at x = 0 and moves at a steady velocity v. Set v so that it is at <b>x = 10 m after 5 s</b>.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'v', label: 'velocity v', min: -3, max: 3, step: 0.5, value: 0.5, unit: 'm/s' }],
        compute: (c) => ({ x5: c.v * 5 }),
        draw: (c, v, s) => ({
          x: [0, 5.5], y: [-16, 16], axes: TX,
          shapes: [plot((t) => c.v * t, 0, 5), { type: 'circle', at: [5, s.x5], tone: 'amber' }],
        }),
        readouts: [{ label: 'v', unit: 'm/s', get: (s, c) => c.v }, { label: 'x at 5 s', unit: 'm', get: (s) => s.x5 }],
      },
      goal: { check: (s) => near(s.x5, 10), done: '10 m in 5 s is 2 m/s: the slope of the line. A steeper line is a faster object; a downhill line moves the negative way.' },
    },
    {
      type: 'choice',
      text: 'The slope of a position–time graph gives the…',
      options: ['velocity', 'acceleration', 'displacement', 'time'],
      answer: 0,
      hint: 'Slope = rise/run = Δx/Δt.',
      why: 'Slope = Δx/Δt, which is the velocity.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ x1: pick(rng, [-4, 2, 5]), x2: pick(rng, [10, 14, -6]), t: pick(rng, [2, 4, 5]) }),
      text: (v) => `A cart moves from x = ${num(v.x1)} m to x = ${num(v.x2)} m in ${v.t} s. What is its average velocity?`,
      answer: (v) => (v.x2 - v.x1) / v.t,
      unit: 'm/s',
      hint: 'v = Δx/Δt = (x<sub>f</sub> − x<sub>i</sub>)/Δt. Keep the sign.',
      solution: (v) => [`Δx = ${num(v.x2)} − (${num(v.x1)}) = ${num(v.x2 - v.x1)} m`, `v = ${num(v.x2 - v.x1)} m / ${v.t} s = <b>${num((v.x2 - v.x1) / v.t, 'm/s')}</b>`],
    },
    {
      type: 'explain',
      text: 'When the velocity changes, the x–t graph curves. The <b>instantaneous velocity</b> at a moment is the derivative v(t) = dx/dt: the slope of the tangent line there. Here x(t) = t² m, and the tangent at t = 2 s has slope 4 m/s.',
      figure: { kind: 'scene', draw: () => parabolaScene(2) },
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ target: pick(rng, [2, 4, 6, 8]) }),
      text: (v) => `x(t) = t² m. Move to the moment when the velocity is <b>${v.target} m/s</b>, then press Check.`,
      sim: {
        kind: 'scene',
        controls: [{ id: 't', label: 'time t', min: 0, max: 5, step: 0.5, value: 0, unit: 's' }],
        draw: (c) => parabolaScene(c.t),
        readouts: [{ label: 't', unit: 's', get: (s, c) => c.t }, { label: 'x', unit: 'm', get: (s, c) => c.t * c.t }],
      },
      goal: { check: (s, c, v) => near(2 * c.t, v.target) },
      hint: 'v = dx/dt = 2t. Solve 2t = target.',
      solution: (v) => [`v(t) = dx/dt = 2t`, `2t = ${v.target}, so t = <b>${v.target / 2} s</b>`],
    },
  ],
};

// ---- Lesson 2: projectile motion ----
const range = (v0, deg) => (v0 * v0 * Math.sin(2 * rad(deg))) / g;
const peak = (v0, deg) => (v0 * Math.sin(rad(deg))) ** 2 / (2 * g);
const path = (v0, deg) => {
  const R = range(v0, deg), c = Math.cos(rad(deg));
  return plot((x) => x * Math.tan(rad(deg)) - (g * x * x) / (2 * v0 * v0 * c * c), 0, R, { n: 80 });
};
const XY = { x: 'x (m)', y: 'y (m)' };

const projectile = {
  id: 'phys-u1-l2',
  title: 'Projectile motion',
  sources: [
    { title: BOOK, where: '§4.3 Projectile Motion', url: `${URL}4-3-projectile-motion` },
  ],
  steps: [
    {
      type: 'explain',
      text: 'A <b>projectile</b> moves only under gravity (we ignore air resistance). Its horizontal and vertical motions are <b>independent</b>: horizontally there is no acceleration (a<sub>x</sub> = 0), vertically a<sub>y</sub> = −g = −9.8 m/s². The path is a parabola. Here v<sub>0</sub> = 15 m/s at 45°, with its components dashed.',
      figure: {
        kind: 'scene',
        draw: () => {
          const c = 15 * Math.cos(rad(45)) * 0.4, s = 15 * Math.sin(rad(45)) * 0.4;
          return {
            x: [-1, 25], y: [-1, 16.3], axes: XY,
            shapes: [path(15, 45), { type: 'arrow', from: [0, 0], to: [c, 0], tone: 'muted', dash: true }, { type: 'arrow', from: [0, 0], to: [0, s], tone: 'muted', dash: true },
              { type: 'arrow', from: [0, 0], to: [c, s], tone: 'amber' }, { type: 'text', at: [c, s], text: 'v₀', dx: 6 }],
          };
        },
      },
    },
    {
      type: 'sim',
      text: 'v<sub>0</sub> = 15 m/s on level ground. Find the launch angle that sends the ball <b>the farthest</b>.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'theta', label: 'angle θ', min: 10, max: 80, step: 5, value: 20, unit: '°' }],
        compute: (c) => ({ R: range(15, c.theta), H: peak(15, c.theta) }),
        draw: (c, v, s) => ({
          x: [-1, 25], y: [-1, 16.3], axes: XY,
          shapes: [path(15, c.theta), { type: 'circle', at: [s.R, 0], tone: 'amber' }],
        }),
        readouts: [{ label: 'range R', unit: 'm', get: (s) => s.R }, { label: 'height H', unit: 'm', get: (s) => s.H }],
      },
      goal: { check: (s, c) => c.theta === 45, done: 'R = v₀² sin 2θ / g is largest when sin 2θ = 1, at 45°. Angles that add up to 90°, like 30° and 60°, land at the same spot.' },
    },
    {
      type: 'choice',
      text: 'At the top of its path, what is a projectile\'s vertical velocity?',
      options: ['zero', 'its maximum', 'v₀', 'g'],
      answer: 0,
      hint: 'It is going up just before the top and down just after.',
      why: 'v<sub>y</sub> changes from positive to negative, so it is 0 at the top. The horizontal velocity is unchanged.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ v0: pick(rng, [10, 15, 20, 25]), th: pick(rng, [30, 45, 60]) }),
      text: (v) => `A ball is launched at ${v.v0} m/s, ${v.th}° above level ground. How long is it in the air? (g = 9.8 m/s²)`,
      answer: (v) => (2 * v.v0 * Math.sin(rad(v.th))) / g,
      unit: 's',
      hint: 'Time of flight on level ground: T = 2v₀ sin θ / g.',
      solution: (v) => [`T = 2v₀ sin θ / g`, `T = 2 × ${v.v0} × sin ${v.th}° / 9.8 = <b>${num((2 * v.v0 * Math.sin(rad(v.th))) / g, 's')}</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ v0: pick(rng, [10, 15, 20]), th: pick(rng, [30, 45, 60]) }),
      text: (v) => `A ball is launched at ${v.v0} m/s, ${v.th}° above level ground. How far away does it land? (g = 9.8 m/s²)`,
      answer: (v) => range(v.v0, v.th),
      unit: 'm',
      hint: 'Range on level ground: R = v₀² sin 2θ / g.',
      solution: (v) => [`R = v₀² sin 2θ / g`, `R = ${v.v0}² × sin ${2 * v.th}° / 9.8 = <b>${num(range(v.v0, v.th), 'm')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ D: pick(rng, [15, 20, 25, 30]) }),
      text: (v) => `Launching at 45°, choose the speed that lands the ball on the flag <b>${v.D} m</b> away (within 3%), then press Check.`,
      sim: {
        kind: 'scene',
        controls: [{ id: 'v0', label: 'speed v₀', min: 5, max: 25, step: 0.5, value: 5, unit: 'm/s' }],
        compute: (c) => ({ R: range(c.v0, 45) }),
        draw: (c, v, s) => ({
          x: [-1, 36], y: [-1, 23.7], axes: XY,
          shapes: [
            { type: 'line', from: [v.D, 0], to: [v.D, 4], tone: 'right', width: 2 },
            { type: 'area', points: [[v.D, 4], [v.D + 2.5, 3.3], [v.D, 2.6]], tone: 'right' },
            path(c.v0, 45),
            { type: 'circle', at: [s.R, 0], tone: 'amber' },
          ],
        }),
      },
      goal: { check: (s, c, v) => Math.abs(s.R - v.D) <= 0.03 * v.D },
      hint: 'At 45°, sin 2θ = 1, so R = v₀²/g. Solve for v₀.',
      solution: (v) => [`R = v₀²/g at 45°, so v₀ = √(g·R)`, `v₀ = √(9.8 × ${v.D}) ≈ <b>${num(Math.sqrt(g * v.D), 'm/s')}</b>`],
    },
  ],
};

// ---- Lesson 3: Newton's second law ----
function blockScene({ F, Fo = 0, a }) {
  const shapes = [
    { type: 'line', from: [-4, 0], to: [10, 0], tone: 'muted', width: 2 },
    { type: 'rect', from: [0, 0], to: [2, 1.5], tone: 'ink' },
    { type: 'arrow', from: [2, 0.75], to: [2 + F / 4, 0.75], tone: 'amber', width: 3 },
    { type: 'text', at: [2 + F / 4, 0.75], text: `F = ${num(F, 'N')}`, dx: 6, dy: 5 },
    { type: 'arrow', from: [1, 2.3], to: [1 + a, 2.3], tone: 'right', width: 3 },
    { type: 'text', at: [1, 2.3], text: `a = ${num(a, 'm/s²')}`, anchor: 'middle', dy: -12 },
  ];
  if (Fo) {
    shapes.push({ type: 'arrow', from: [0, 0.75], to: [-Fo / 4, 0.75], tone: 'wrong', width: 3 });
    shapes.push({ type: 'text', at: [-Fo / 4, 0.75], text: `${num(Fo, 'N')}`, anchor: 'end', dx: -6, dy: 5 });
  }
  return { x: [-4, 10], y: [-0.5, 3.4], aspect: 2.5, axes: null, shapes };
}

const newton = {
  id: 'phys-u1-l3',
  title: 'Newton\'s second law',
  sources: [
    { title: BOOK, where: '§5.3 Newton’s Second Law', url: `${URL}5-3-newtons-second-law` },
  ],
  steps: [
    {
      type: 'explain',
      text: '<b>Newton\'s second law:</b> a = F<sub>net</sub>/m. The acceleration is proportional to the <b>net</b> external force (the sum of all forces on the object), points the same way, and is inversely proportional to the mass. Force is measured in <b>newtons</b>: 1 N = 1 kg·m/s².',
    },
    {
      type: 'sim',
      text: 'A 4 kg block on frictionless ice. Push until its acceleration is <b>3 m/s²</b>.',
      sim: {
        kind: 'scene',
        controls: [{ id: 'F', label: 'force F', min: 0, max: 20, step: 1, value: 4, unit: 'N' }],
        compute: (c) => ({ a: c.F / 4 }),
        draw: (c, v, s) => blockScene({ F: c.F, a: s.a }),
        readouts: [{ label: 'F', unit: 'N', get: (s, c) => c.F }, { label: 'a', unit: 'm/s²', get: (s) => s.a }],
      },
      goal: { check: (s) => near(s.a, 3), done: 'a = F/m = 12 N / 4 kg = 3 m/s². Double the force and the acceleration doubles.' },
    },
    {
      type: 'choice',
      text: 'The same net force acts on an object with twice the mass. Its acceleration…',
      options: ['halves', 'doubles', 'stays the same'],
      answer: 0,
      hint: 'a = F/m. What happens to a fraction when its bottom doubles?',
      why: 'a = F<sub>net</sub>/m, so twice the mass gives half the acceleration.',
    },
    {
      type: 'numeric',
      gen: (rng) => ({ F: pick(rng, [10, 12, 20, 30]), m: pick(rng, [2, 4, 5]) }),
      text: (v) => `A net force of ${v.F} N acts on a ${v.m} kg cart. What is its acceleration?`,
      answer: (v) => v.F / v.m,
      unit: 'm/s²',
      hint: 'a = F<sub>net</sub>/m.',
      solution: (v) => [`a = F<sub>net</sub>/m = ${v.F} N / ${v.m} kg = <b>${num(v.F / v.m, 'm/s²')}</b>`],
    },
    {
      type: 'sim-task',
      gen: (rng) => ({ Fo: pick(rng, [4, 6, 8]), a: pick(rng, [1, 2, 3]) }),
      text: (v) => `A 2 kg block is sliding to the right, and friction pulls back on it with ${v.Fo} N. Push it to the right so that it speeds up at <b>${v.a} m/s²</b>, then press Check.`,
      sim: {
        kind: 'scene',
        controls: [{ id: 'F', label: 'your push F', min: 0, max: 20, step: 1, value: 0, unit: 'N' }],
        compute: (c, v) => ({ net: c.F - v.Fo }),
        draw: (c, v, s) => blockScene({ F: c.F, Fo: v.Fo, a: s.net / 2 }),
        readouts: [{ label: 'F', unit: 'N', get: (s, c) => c.F }, { label: 'net force', unit: 'N', get: (s) => s.net }],
      },
      goal: { check: (s, c, v) => near(s.net / 2, v.a) },
      hint: 'The net force is your push minus the friction, and F<sub>net</sub> = m·a.',
      solution: (v) => [`F<sub>net</sub> = m·a = 2 kg × ${v.a} m/s² = ${2 * v.a} N`, `F − ${v.Fo} N = ${2 * v.a} N, so F = <b>${v.Fo + 2 * v.a} N</b>`],
    },
    {
      type: 'numeric',
      gen: (rng) => ({ F1: pick(rng, [20, 30, 40]), F2: pick(rng, [5, 10, 15]), m: pick(rng, [2, 5]) }),
      text: (v) => `Two forces act on a ${v.m} kg box: ${v.F1} N to the right and ${v.F2} N to the left. What is its acceleration (taking right as positive)?`,
      answer: (v) => (v.F1 - v.F2) / v.m,
      unit: 'm/s²',
      hint: 'Add the forces with signs to get F<sub>net</sub>, then divide by m.',
      solution: (v) => [`F<sub>net</sub> = ${v.F1} − ${v.F2} = ${v.F1 - v.F2} N`, `a = ${v.F1 - v.F2} N / ${v.m} kg = <b>${num((v.F1 - v.F2) / v.m, 'm/s²')}</b>`],
    },
  ],
};

export default { id: 'phys-u1', title: 'Motion & force', lessons: [motionGraphs, projectile, newton] };
