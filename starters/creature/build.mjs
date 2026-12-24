#!/usr/bin/env node
/* node build.mjs out.glb my-animal.js       builds the animal described in that file, checks it and draws out-review.png
 * node build.mjs out.glb mimo|tobi|...      a demonstration animal; "all" puts them in a row (no skeleton)
 * node build.mjs --help                     species and option names
 * Options: --quality 1 | --line .006 (0 = no contour mesh) | --meters 1.5 (shoulder height) | --review 0 */
import { writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import K from '../../scripts/sdfkit.js';
import C from './creature.js';
import S from './species.js';
import cast from './cast.js';
import template from './template.js';
import { fresh } from '../../scripts/fresh.mjs';
const here = dirname(fileURLToPath(import.meta.url)), fail = m => { console.error('BUILD STOPPED: ' + m); process.exit(1); };
if (process.argv.includes('--help')) { console.log(`species: ${Object.keys(S.SPECIES).join(', ')}\nbuild: ${S.BUILD.join(', ')} (1 = unchanged)\noptions: ${C.TOP.join(', ')}\nMeaning and defaults: GUIDE.md. Examples: template.js, cast.js`); process.exit(0); }
const o = {}, pos = []; for (let i = 2, a = process.argv; i < a.length; i++) a[i].startsWith('--') ? o[a[i].slice(2)] = +a[++i] : pos.push(a[i]);
let list = cast, who = !pos[1] || pos[1] === 'all' ? Object.keys(cast) : pos[1].split(',');
if (/\.c?js$/.test(pos[1] || '')) { const f = resolve(pos[1]); if (!existsSync(f)) fail('file not found: ' + f); try { list = { me: createRequire(import.meta.url)(f) }; } catch (e) { fail(`${f} cannot be read: ${e.message}. It must be CommonJS: module.exports = { ... }`); } who = ['me']; }
const { quality = 1, line = .006, review = 1 } = o, out = resolve(pos[0] || 'creature.glb'), solo = who.length === 1; let bones, clips, parts, scale = o.meters || .6, x = 0;
try { parts = who.flatMap(n => {
  const me = list[n]; if (!me) throw new Error(`unknown animal "${n}". Pass a .js file or one of: ${Object.keys(cast)}`);
  const base = S.SPECIES[me.species]; if (!base) throw new Error(`species: "${me.species}" unknown. Available: ${Object.keys(S.SPECIES).join(', ')}. Take the nearest body plan and change build, head, ears, tail, coat`);
  const { species, build, ...rest } = me; for (const k of Object.keys(rest)) if (!C.TOP.includes(k)) throw new Error(`option "${k}" does not exist. Available: species, build, ${C.TOP.join(', ')}`);
  for (const g of ['head', 'eyes', 'ears', 'coat', 'wings', 'tail', 'legs']) if (rest[g] && typeof rest[g] !== 'object') throw new Error(`${g} must be an object { ... }`);
  let P = S.merged(base, rest); for (const k of Object.keys(P)) if (P[k] === false || P[k] === null) if (k !== 'mouth' && k !== 'moves') delete P[k]; if (rest.tail) { const own = ['path', 'hair', 'fan'].filter(k => rest.tail[k]); if (own.length && !own.some(k => base.tail && base.tail[k])) for (const k of ['path', 'hair', 'fan', 'spade']) if (!rest.tail[k]) delete P.tail[k]; delete P.tail.replace; }
  // (above) another kind of tail replaces the one of the species
  P = S.tune(P, build); if (o.meters) P.meters = o.meters; for (const w of S.checkLegs(P)) console.log('MUST FIX ' + w);
  const r = C.creature(P, { quality, line, rig: solo }); if (solo) { bones = r.bones; clips = r.clips; scale = o.meters || P.meters; }
  const box = r.filter(p => p.name !== 'outline').map(p => K.stats(p.mesh)), w = Math.max(...box.map(b => b.hi[0])); if (!solo) x += w + .25; const X = solo ? 0 : x; if (!solo) x += w;
  console.log(n, 'tris', r.filter(p => p.name !== 'outline').reduce((t, p) => t + p.mesh.idx.length / 3, 0), '|', r.count.map(v => v.join(' ')).join(', '));
  return r.map(p => ({ ...p, name: solo ? p.name : `${n}-${p.name}`, mesh: K.place(p.mesh, 1, [X, 0, 0]) }));
}); } catch (e) { fail(/^(Type|Reference|Range)Error/.test(e.name) ? e.stack.split('\n').slice(0, 5).join('\n') : e.message); }
writeFileSync(out, K.toGLB(parts, { bones, scale, clips })); if (solo) { const b = parts.filter(p => p.name !== 'outline').map(p => K.stats(p.mesh)), d = k => ((Math.max(...b.map(v => v.hi[k])) - Math.min(...b.map(v => v.lo[k]))) * scale).toFixed(2); console.log(`${scale} m at the shoulder; whole model ${d(1)} m high, ${d(2)} long, ${d(0)} wide`); }
if (who[0] === 'me') { const t = fresh(list.me, { template, ...cast }); if (t) console.log(t); }
if (solo && review) process.stdout.write(spawnSync(process.execPath, [join(here, '../../scripts/review.mjs'), out, '--built', '1'], { encoding: 'utf8' }).stdout);
