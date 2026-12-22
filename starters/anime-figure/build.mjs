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
const here = dirname(fileURLToPath(import.meta.url)), fail = m => { console.error('BUILD STOPPED: ' + m); process.exit(1); };
if (process.argv.includes('--help')) {
  console.log('character: ' + A.TOP.join(', ') + '\nface: ' + A.FACE.join(', ') + '\n\nwear (garment: options)\n' + Object.keys(A.WEAR).map(k => `  ${k}: ${A.options(k).join(', ')}`).join('\n') + '\n\nadd: shape box|ball|cylinder|cone|ring|lathe, size, on (bone), at, turn, color, metal, flat, mirror\nMeaning and defaults: GUIDE.md. Working examples: template.js, cast.js'); process.exit(0); }
const o = {}, pos = []; for (let i = 2, a = process.argv; i < a.length; i++) if (a[i].startsWith('--')) { const v = a[++i]; o[a[i - 1].slice(2)] = v === 'true' ? true : v === 'false' ? false : v !== '' && !isNaN(v) ? +v : v; } else pos.push(a[i]);
const { quality = 1, line = .0075, meters, review, ...over } = o, out = resolve(pos[0] || 'figure.glb');
let list = cast, who = !pos[1] || pos[1] === 'all' ? Object.keys(cast) : pos[1].split(',');
if (/\.c?js$/.test(pos[1] || '')) { const f = resolve(pos[1]); if (!existsSync(f)) fail('file not found: ' + f); try { list = { me: createRequire(import.meta.url)(f) }; } catch (e) { fail(`${f} cannot be read: ${e.message}. It must be CommonJS: module.exports = { ... }`); } if (!list.me.wear) fail(f + ' must be module.exports = { skin, hair, wear: { ... } }'); who = ['me']; }
const solo = who.length === 1; let bones, parts; const heights = [];
try { parts = who.flatMap((n, i) => {
  if (!list[n]) throw new Error(`unknown character "${n}". Pass a .js file or one of: ${Object.keys(cast)}`);
  const { meters: own, ...P } = { ...list[n], ...over }, tall = meters || own || ((P.frame ?? .5) >= .5 ? 1.62 : 1.76); if (!(tall >= .3 && tall <= 12)) throw new Error(`meters: ${tall} is not a height in meters. A woman is about 1.6, a man 1.75, a child 1.2`); const r = A.figure(P, { quality, line, rig: solo }), s = tall / 1.65; heights.push(`${solo ? 'final height' : n} ${tall.toFixed(2)} m to the top of the head`); bones = r.bones && r.bones.map(b => ({ ...b, head: b.head.map(v => v * s), tail: b.tail.map(v => v * s) }));
  const c = r.filter(p => p.name !== 'outline').reduce((t, p) => t + p.mesh.idx.length / 3, 0); console.log(n, 'tris', c, '+ outline', (r.find(p => p.name === 'outline')?.mesh.idx.length || 0) / 3, '|', r.count.map(v => v.join(' ')).join(', '));
  return r.map(p => ({ ...p, name: solo ? p.name : `${n}-${p.name}`, mesh: K.place(p.mesh, s, [solo ? 0 : (i - (who.length - 1) / 2) * 3.4, 0, 0]) }));
}); } catch (e) { fail(/^(Type|Reference|Range)Error/.test(e.name) ? e.stack.split('\n').slice(0, 4).join('\n') : e.message); }
writeFileSync(out, K.toGLB(parts, { bones, scale: 1.65 / 7 })); console.log(heights.join(', '));
if (solo && review !== 0) process.stdout.write(spawnSync(process.execPath, [join(here, '../../scripts/review.mjs'), out], { encoding: 'utf8' }).stdout);
