#!/usr/bin/env node
/* node build.mjs out.glb my-model.js       builds the model described in that file, checks it and draws out-review.png
 * node build.mjs out.glb car|boat|...      a finished example (vehicles.js, weapons.js); without a name: list
 * node build.mjs --copy car my-car.js     writes a finished example as your own editable file, one part per line
 * node build.mjs --help                    part types and their options
 * Options: --quality 1 | --line .012 (contour in model units, 0 = none) | --review 0 */
import { writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import K from '../../scripts/sdfkit.js';
import M from './machine.js';
import { fresh } from '../../scripts/fresh.mjs';
const here = dirname(fileURLToPath(import.meta.url)), req = createRequire(import.meta.url), fail = m => { console.error('BUILD STOPPED: ' + m); process.exit(1); };
const cast = Object.assign({}, ...['vehicles.js', 'weapons.js'].filter(f => existsSync(join(here, f))).map(f => req('./' + f)));
if (process.argv.includes('--help')) { console.log(`model: kind (vehicle | weapon | prop), parts, line, person (height of the people who use it, 1.65)\npart types: ${M.TYPES.join(', ')}\nevery part: ${M.COMMON.join(', ')}\n${Object.entries(M.KEYS).map(([k, v]) => `${k}: ${v.join(', ')}`).join('\n')}\nexamples: ${Object.keys(cast).join(', ')}\nMeaning: GUIDE.md`); process.exit(0); }
if (process.argv[2] === '--copy') { const [n, f] = process.argv.slice(3); if (!cast[n] || !f) fail(`usage: node build.mjs --copy <${Object.keys(cast).join('|')}> my-model.js`); if (existsSync(resolve(f))) fail(`${f} exists already: choose another name`); const js = v => Array.isArray(v) ? '[' + v.map(js).join(', ') + ']' : v && typeof v === 'object' ? '{ ' + Object.entries(v).filter(e => e[1] !== undefined).map(([k, w]) => `${k}: ${js(w)}`).join(', ') + ' }' : typeof v === 'string' ? `'${v}'` : String(v);
  writeFileSync(resolve(f), `// side: [z, y]   top: [z, half width]   front: [half width, y]   in meters, +z = front. Meaning of the options: GUIDE.md\nmodule.exports = { kind: '${cast[n].kind}', parts: [\n${cast[n].parts.map(p => '  ' + js(p) + ',').join('\n')}\n] };\n`); console.log(`${f} written. Change it, then: node build.mjs model.glb ${f}`); process.exit(0); }
const o = {}, pos = []; for (let i = 2, a = process.argv; i < a.length; i++) a[i].startsWith('--') ? o[a[i].slice(2)] = +a[++i] : pos.push(a[i]);
if (!pos[1]) fail(`usage: node build.mjs out.glb my-model.js. Examples to try: ${Object.keys(cast).join(', ')}`);
let P = cast[pos[1]], parts; const out = resolve(pos[0]);
if (/\.c?js$/.test(pos[1])) { const f = resolve(pos[1]); if (!existsSync(f)) fail('file not found: ' + f); try { P = req(f); } catch (e) { fail(`${f} cannot be read: ${e.message}. It must be CommonJS: module.exports = { ... }`); } }
if (!P) fail(`unknown example "${pos[1]}". Pass a .js file or one of: ${Object.keys(cast)}`);
for (const k of Object.keys(P)) if (!['kind', 'parts', 'line', 'person'].includes(k)) fail(`option "${k}" does not exist. Available: kind, parts, line, person`);
if (!Array.isArray(P.parts)) fail('parts must be a list: parts: [ { type: "hull", ... }, ... ]');
const held = P.kind === 'weapon', k = (P.person || 1.65) / 1.65;
try { parts = M.machine(P, { quality: o.quality || 1, line: o.line ?? P.line ?? (held ? .004 : .014) }); } catch (e) { fail(/^(Type|Reference|Range)Error/.test(e.name) ? e.message + '\n' + e.stack.split('\n').slice(1, 5).join('\n') : e.message); }
const solid = parts.filter(p => !/outline$/.test(p.name)), lo = [0, 1, 2].map(k => Math.min(...solid.map(p => K.stats(p.mesh).lo[k]))), hi = [0, 1, 2].map(k => Math.max(...solid.map(p => K.stats(p.mesh).hi[k])));
if (!held) for (const p of parts) { p.mesh = K.place(p.mesh, 1, [0, -lo[1], 0]); if (p.pivot) p.pivot = [p.pivot[0], p.pivot[1] - lo[1], p.pivot[2]]; } // stands on the ground
console.log(`size ${hi.map((v, i) => ((v - lo[i]) * k).toFixed(2)).join(' x ')} m (wide x high x long)${k !== 1 ? `, made for people of ${P.person} m` : ''}\n${parts.count.map(v => v.join(' ')).join(', ')}${parts.notes.map(n => '\nNOTE ' + n).join('')}`);
writeFileSync(out, K.toGLB(parts, { scale: k }));
if (!cast[pos[1]]) { const t = fresh(P, cast, { limit: .7 }); if (t) console.log(t); }
if (o.review !== 0) process.stdout.write(spawnSync(process.execPath, [join(here, '../../scripts/review.mjs'), out, '--built', '1', '--static', '1', '--kind', P.kind || 'prop', '--person', String(P.person || 1.65)], { encoding: 'utf8' }).stdout.replace(/(loose piece in .*?near \((.*?)\))/g, (m, a, c) => { const q = c.split(',').map(v => v / k), up = held ? 0 : -lo[1]; const w = parts.where.map(w => [Math.hypot(w.c[0] - q[0], w.c[1] + up - q[1], w.c[2] - q[2]), w.name]).sort((x, y) => x[0] - y[0])[0]; return `${a} = part "${w[1]}"`; }));
