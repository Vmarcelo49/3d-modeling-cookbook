#!/usr/bin/env node
/* Starting points for a vague request, so that two of them do not end as the same model.
 *   node spark.mjs [person|creature|vehicle|weapon|building|prop] [--seed 7]
 * Draws three combinations at random. They are directions, not designs: no ready costume, no option values. --seed repeats a draw. */
const pos = [], o = {}; for (let i = 2, a = process.argv; i < a.length; i++) a[i].startsWith('--') ? o[a[i].slice(2)] = a[++i] : pos.push(a[i]);
const KINDS = ['person', 'creature', 'vehicle', 'weapon', 'building', 'prop'], kind = pos[0] || 'person';
if (!KINDS.includes(kind)) { console.error(`"${kind}" does not exist. Available: ${KINDS.join(', ')}`); process.exit(2); }
let s = (o.seed === undefined ? Math.floor(Math.random() * 1e9) : Math.floor(+o.seed) || 0) >>> 0; // mulberry32
const rnd = () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mixed = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const LIST = {
  world: ['high mountains', 'desert', 'dense forest', 'big modern city', 'space station', 'royal court', 'farmland', 'frozen north', 'underground', 'tropical islands', 'school', 'traveling circus', 'floating city', 'swamp', 'battlefield long after the war', 'temple', 'night market', 'laboratory'],
  age: ['late teens', 'early twenties', 'early twenties', 'around thirty', 'around forty-five', 'over sixty'],
  role: ['makes things', 'protects someone', 'performs for a crowd', 'carries things or news', 'studies', 'heals', 'hunts or searches', 'rules or inherits', 'steals or smuggles', 'competes', 'grows or cooks', 'serves a belief', 'has no task any more'],
  temper: ['warm and loud', 'shy', 'proud', 'tired but kind', 'mischievous', 'fearless', 'dreamy', 'strict', 'melancholic', 'curious', 'lazy', 'elegant and cold'],
  outline: ['wide at the top, narrow below', 'narrow at the top, wide below', 'one tall straight line', 'round and compact', 'pointed, spiky', 'long flowing shapes', 'square and heavy', 'one side much larger', 'very slim with one huge piece', 'many hanging pieces'],
  surface: ['rough and handmade', 'smooth and new', 'worn and mended', 'soft and thick', 'stiff and polished', 'light and thin', 'knitted or woven', 'hard plates'],
  color: ['nearly white, one dark piece', 'nearly black, one light piece', 'warm reds and browns', 'fresh greens and yellow', 'pinks and violet', 'pale pastel colors', 'one strong color from top to bottom', 'earth colors, one bright cool spot', 'cool blues and white, no metal color', 'two strong opposite colors', 'grays, one warm spot'],
};
const rows = kind === 'person' ? ['world', 'age', 'role', 'temper', 'outline', 'surface', 'color'] : ['world', 'temper', 'outline', 'surface', 'color'];
const cols = rows.map(k => mixed(LIST[k]));
console.log(`Three starting points for a ${kind}:\n` + [0, 1, 2].map(i => `${i + 1}. ` + rows.map((k, j) => `${k}: ${cols[j][i]}`).join(' | ')).join('\n'));
console.log('Take the one that surprises you most and find out who or what it is. The words of the user win: drop every entry that contradicts them. Then plan as in core/design.md.');
