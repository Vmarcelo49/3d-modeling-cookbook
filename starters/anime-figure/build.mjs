#!/usr/bin/env node
/* node build.mjs out.glb my-character.js      builds the character described in that file, checks it and draws out-review.png
 * node build.mjs out.glb lume|caio|all        the demonstration characters
 * node build.mjs --help                       every option with its possible names
 * Options: --quality .8 (lighter) | --line 0 (no contour mesh) | --meters 1.6 (final height, wins over the file) | --review 0 (skip check and picture) | any character option, e.g. --hair bob --iris "#c04040" */
import { writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import K from '../../scripts/sdfkit.js';
import A from './figure.js';
import cast from './cast.js';
import BODY from '../body.js';
import HANDS from '../hands.js';
import LIMBS from '../limbs.js';
import POSES from '../poses.js';
import template from './template.js';
import { fresh } from '../../scripts/fresh.mjs';
const here = dirname(fileURLToPath(import.meta.url)), fail = m => { console.error('BUILD STOPPED: ' + m); process.exit(1); };
if (process.argv.includes('--help')) {
  console.log('character: ' + A.TOP.join(', ') + '\n\n' + BODY.help() + '\n\nhands: ' + HANDS.POSE_NAMES.join(', ') + `\nposes: L, R: ${Object.keys(POSES.ARM).join(', ')} or a point [x, y, z]; bones in degrees\nlimbs: ${LIMBS.KEYS.join(', ')}\n` + '\nface: ' + A.FACE.join(', ') + '\n\nwear (garment: options)\n' + Object.keys(A.WEAR).map(k => `  ${k}: ${A.options(k).join(', ')}`).join('\n') + '\n\nadd: shape box|ball|cylinder|cone|ring|lathe, size, on (bone), at, turn, color, metal, flat, mirror\nMeaning and defaults: GUIDE.md. Working examples: template.js, cast.js'); process.exit(0); }
const o = {}, pos = []; for (let i = 2, a = process.argv; i < a.length; i++) if (a[i].startsWith('--')) { const v = a[++i]; o[a[i - 1].slice(2)] = v === 'true' ? true : v === 'false' ? false : v !== '' && !isNaN(v) ? +v : v; } else pos.push(a[i]);
const { quality = 1, line = .0075, meters, review, ...over } = o, out = resolve(pos[0] || 'figure.glb');
let list = cast, who = !pos[1] || pos[1] === 'all' ? Object.keys(cast) : pos[1].split(',');
if (/\.c?js$/.test(pos[1] || '')) { const f = resolve(pos[1]); if (!existsSync(f)) fail('file not found: ' + f); try { list = { me: createRequire(import.meta.url)(f) }; } catch (e) { fail(`${f} cannot be read: ${e.message}. It must be CommonJS: module.exports = { ... }`); } if (!list.me.wear) fail(f + ' must be module.exports = { skin, hair, wear: { ... } }'); who = ['me']; }
const solo = who.length === 1; let bones, parts, clips = []; const heights = [];
try { parts = who.flatMap((n, i) => {
  if (!list[n]) throw new Error(`unknown character "${n}". Pass a .js file or one of: ${Object.keys(cast)}`);
  const { meters: own, ...P } = { ...list[n], ...over }, body = BODY.resolve(P.body || (P.frame < .5 ? 'male' : 'female')), tall = meters || own || { child: 1.2, teen: 1.5 }[body.type] || (body.base === 'female' ? 1.62 : 1.76); if (!(tall >= .3 && tall <= 12)) throw new Error(`meters: ${tall} is not a height in meters. A woman is about 1.6, a man 1.75, a child 1.2`); const r = A.figure(P, { quality, line, rig: solo }), s = tall / 1.65 * 7 / r.height; heights.push(`${solo ? 'final height' : n} ${tall.toFixed(2)} m to the top of the head`); clips = r.clips; bones = r.bones && r.bones.map(b => ({ ...b, head: b.head.map(v => v * s), tail: b.tail.map(v => v * s) }));
  const c = r.filter(p => p.name !== 'outline').reduce((t, p) => t + p.mesh.idx.length / 3, 0); console.log(n, 'tris', c, '+ outline', (r.find(p => p.name === 'outline')?.mesh.idx.length || 0) / 3, '|', r.count.map(v => v.join(' ')).join(', '));
  return r.map(p => ({ ...p, name: solo ? p.name : `${n}-${p.name}`, mesh: K.place(p.mesh, s, [solo ? 0 : (i - (who.length - 1) / 2) * 3.4, 0, 0]) }));
}); } catch (e) { fail(/^(Type|Reference|Range)Error/.test(e.name) ? e.stack.split('\n').slice(0, 4).join('\n') : e.message); }
writeFileSync(out, K.toGLB(parts, { bones, scale: 1.65 / 7, clips: solo ? clips : [] })); console.log(heights.join(', '));
if (who[0] === 'me') { const t = fresh(list.me, { template, ...cast }), b = list.me.body || {}, own = Object.keys(b).filter(k => typeof b[k] === 'number' && Math.abs(b[k] - 1) > .04); if (t) console.log(t);
  if (own.length < 2 && (!b.type || b.type === 'average')) console.log('CONSIDER body: it is the neutral average body. Give it a type or move two or more sliders (' + Object.keys(BODY.SLIDERS).join(', ') + ') toward the person described'); }
if (solo && review !== 0) process.stdout.write(spawnSync(process.execPath, [join(here, '../../scripts/review.mjs'), out], { encoding: 'utf8' }).stdout);
