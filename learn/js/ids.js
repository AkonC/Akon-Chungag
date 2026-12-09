// Before subjects existed, Circuit Analysis ids had no prefix: 'u1' (unit), 'u1-l2' (lesson).
// Saved progress and old links use them, so they are upgraded here, in one place.
const LEGACY = /^u\d+(-l\d+)?$/;

export function upgradeId(id) {
  return LEGACY.test(id) ? `ca-${id}` : id;
}
