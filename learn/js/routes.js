// Screens are addressed by plain #name hashes (#home, #subject-ca, #lesson-ca-u1-l2, #practice-ca-u1):
// the claude.ai artifact viewer only passes plain names through, and they read well in links.
// Old links (#lesson-u1-l2, #practice-u1) are upgraded to their Circuit Analysis ids.
import { upgradeId } from './ids.js';

export function parseRoute(hash) {
  const name = (hash || '').replace(/^#/, '');
  let m = name.match(/^subject-([A-Za-z0-9-]+)$/);
  if (m) return { name: 'subject', id: m[1] };
  m = name.match(/^lesson-([A-Za-z0-9-]+)$/);
  if (m) return { name: 'lesson', id: upgradeId(m[1]) };
  m = name.match(/^practice-([A-Za-z0-9-]+)$/);
  if (m) return { name: 'practice', unitId: upgradeId(m[1]) };
  return { name: 'home' };
}

export function routeHash(route) {
  if (route.name === 'subject') return `#subject-${route.id}`;
  if (route.name === 'lesson') return `#lesson-${route.id}`;
  if (route.name === 'practice') return `#practice-${route.unitId}`;
  return '#home';
}
