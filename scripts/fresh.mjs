/* Is this file a design of its own, or still the example it was copied from?
 * fresh(mine, { template: {...}, lume: {...} }, { limit, body }) returns text for the console ('' = fine). Used by the builders.
 * It compares choices and values name by name. Neutral ones (1, true, false) and what the request or the body plan decides do not count. */
const GIVEN = ['shape', 'kind', 'type', 'name', 'species', 'base', 'meters', 'person'];
const plain = v => Array.isArray(v) && v.every(e => typeof e !== 'object' || e === null || (Array.isArray(e) && plain(e)));
function leaves(v, path = '', out = []) {
  if (v === null || v === undefined || typeof v === 'function' || typeof v === 'boolean' || v === 1) return out;
  if (typeof v !== 'object') out.push([path, String(v).toLowerCase()]);
  else if (plain(v)) out.push([path, JSON.stringify(v).toLowerCase()]);                                    // an outline, a path, a floor plan: one decision
  else if (Array.isArray(v)) for (const e of v) leaves(e, path, out);                                       // lists: the order does not matter
  else for (const k of Object.keys(v)) if (!GIVEN.includes(k)) leaves(v[k], path ? `${path}.${k}` : k, out);
  return out;
}
export function fresh(mine, examples, { limit = .5, few = 6 } = {}) {
  const own = leaves(mine); if (own.length < few) return '';
  let best = { share: 0 };
  for (const [name, ex] of Object.entries(examples)) {
    const left = new Map(); for (const [k, v] of leaves(ex)) left.set(k + '=' + v, (left.get(k + '=' + v) || 0) + 1);
    const same = own.filter(([k, v]) => { const id = k + '=' + v, n = left.get(id) || 0; if (n) left.set(id, n - 1); return n > 0; });
    if (same.length / own.length > best.share) best = { name, same, share: same.length / own.length };
  }
  if (best.share < limit / 2) return '';
  const names = [...new Set(best.same.map(([k, v]) => `${k} ${v.length > 26 ? '(same outline)' : v}`))].sort((a, b) => /#/.test(b) - /#/.test(a)), list = names.slice(0, 14).join(', ') + (names.length > 14 ? `, and ${names.length - 14} more` : ''), pct = Math.round(best.share * 100);
  return best.share >= limit
    ? `MUST FIX design: ${pct}% of this file is still the example "${best.name}". The user would get the demonstration, not their model.\n  Decide each of these anew from the request: ${list}\n  (Leave it only if the user asked for exactly this example.)`
    : `CONSIDER design: ${pct}% of this file equals the example "${best.name}": ${list}. Keep what the request needs, change the rest.`;
}
