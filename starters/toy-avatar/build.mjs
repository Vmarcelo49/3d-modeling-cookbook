#!/usr/bin/env node
/* node build.mjs out.glb my-character.js     one rigged character from your file, checked, with a picture out-review.png
 * node build.mjs out.glb nina,theo|all       demonstration characters in a row, posed, without skeleton
 * node build.mjs --help                      every option and item name
 * Options: --quality 1 | --line .0085 (0 = no contour mesh) | --meters 1.2 (final height, wins over the file) | --review 0 | --rig 0 (statue) | any character option, e.g. --hair bowl */
import { writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import K from '../../scripts/sdfkit.js';
import A from './avatar.js';
import cast from './cast.js';
import template from './template.js';
import { fresh } from '../../scripts/fresh.mjs';
const here = dirname(fileURLToPath(import.meta.url)), fail = m => { console.error('BUILD STOPPED: ' + m); process.exit(1); };
if (process.argv.includes('--help')) { console.log(Object.entries(A.OPTIONS).map(([k, v]) => k + (v ? ': ' + Object.keys(v).join(' | ') : '')).join('\n') + `\npose: ${A.POSES.join(' | ')} | [[angle, bend], [angle, bend]]\nadd items: ${Object.keys(A.ITEMS).join(', ')}\nMeaning: GUIDE.md`); process.exit(0); }
const o = {}, pos = []; for (let i = 2, a = process.argv; i < a.length; i++) if (a[i].startsWith('--')) { const v = a[++i]; o[a[i - 1].slice(2)] = v === 'true' ? true : v === 'false' ? false : v !== '' && !isNaN(v) ? +v : v; } else pos.push(a[i]);
let list = cast, who = !pos[1] || pos[1] === 'all' ? Object.keys(cast) : pos[1].split(','), own = /\.c?js$/.test(pos[1] || '');
if (own) { const f = resolve(pos[1]); if (!existsSync(f)) fail('file not found: ' + f); try { list = { me: createRequire(import.meta.url)(f) }; } catch (e) { fail(`${f} cannot be read: ${e.message}. It must be CommonJS: module.exports = { ... }`); } who = ['me']; }
const { quality = 1, line = .0085, meters, review = own, rig = own, ...over } = o, out = resolve(pos[0] || 'avatar.glb');
if (rig && who.length > 1) fail('--rig needs one character');
let bones, parts, clips; const solo = who.length === 1, tall = meters || (solo && list[who[0]] && list[who[0]].meters) || 1.2 * (solo && list[who[0]] && list[who[0]].size || 1); if (!(tall >= .2 && tall <= 12)) fail(`meters: ${tall} is not a height in meters. Chibi characters are usually 1.0 to 1.3`);
try { parts = who.flatMap((n, i) => {
  if (!list[n]) throw new Error(`unknown character "${n}". Pass a .js file or one of: ${Object.keys(cast)}`);
  const { meters: _, ...P } = { ...list[n], ...over }; A.check(P); if (rig && typeof P.pose !== 'string') P.pose = [[38, 6], [38, 6]]; // arms low: a clean bind pose
  const a = A.avatar(P, { quality, line, rig }); bones = a.bones; clips = a.clips; return a.map(p => ({ ...p, name: who.length > 1 ? `${n}-${p.name}` : p.name, mesh: K.place(p.mesh, 1, [(i - (who.length - 1) / 2) * 1.5, 0, 0]) })); });
} catch (e) { fail(/^(Type|Reference|Range)Error/.test(e.name) ? e.stack.split('\n').slice(0, 4).join('\n') : e.message); }
writeFileSync(out, K.toGLB(parts, { bones, clips, scale: tall / 2.1 / (solo ? list[who[0]].size || 1 : 1) })); if (solo) console.log(`final height ${tall.toFixed(2)} m to the top of the head`);
console.log(who.join(), parts.map(p => p.name + ' ' + p.mesh.idx.length / 3).join(', '));
if (own) { const t = fresh(list.me, { template, ...cast }); if (t) console.log(t); }
if (review) process.stdout.write(spawnSync(process.execPath, [join(here, '../../scripts/review.mjs'), out, '--built', '1', '--mitten', '1'], { encoding: 'utf8' }).stdout);
