#!/usr/bin/env node
/* node build.mjs outdir my-building.js      builds all pieces as single files, the assembled building, checks and pictures
 * node build.mjs outdir cottage|keep|...    a finished example
 * node build.mjs --copy keep my-building.js writes an example as your own editable file
 * node build.mjs --help                     names of pieces, looks, options
 * outdir gets: pieces/*.glb, building.glb (repeated pieces share one mesh), kit.json (placements), building-review.png, kit.png
 * Options: --review 0 | --line .012 (0 = no contour) */
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import K from '../../scripts/sdfkit.js';
import B from './kit.js';
import L from './layout.js';
import cast from './buildings.js';
import { fresh } from '../../scripts/fresh.mjs';
const here = dirname(fileURLToPath(import.meta.url)), req = createRequire(import.meta.url), fail = m => { console.error('BUILD STOPPED: ' + m); process.exit(1); }, TOP = ['look', 'style', 'grid', 'height', 'rise', 'thickness', 'chimney', 'modules', 'levels', 'line', 'person'];
if (process.argv.includes('--help')) { console.log(`options: ${TOP.join(', ')}\nlook: ${Object.keys(B.LOOKS).join(', ')}\nstyle: ${Object.keys(B.STYLE).join(', ')}\n  surface: ${B.SURFACES.join(', ')} | floorType: ${B.FLOORS.join(', ')} | roofType: ${B.ROOFS.join(', ')}\nlevel: ${L.LEVEL.join(', ')}\npieces: ${B.kit().names.join(', ')}\nkinds for own pieces: ${B.KINDS.join(', ')}\nexamples: ${Object.keys(cast).join(', ')}\nMeaning: GUIDE.md`); process.exit(0); }
if (process.argv[2] === '--copy') { const [n, f] = process.argv.slice(3); if (!cast[n] || !f) fail(`usage: node build.mjs --copy <${Object.keys(cast).join('|')}> my-building.js`); if (existsSync(resolve(f))) fail(`${f} exists already: choose another name`); writeFileSync(resolve(f), `// plan rows run from back to front, the last row faces the viewer. Letters = rooms, "." = outside. Options: GUIDE.md\nmodule.exports = ${JSON.stringify(cast[n], null, 1).replace(/"(\w+)":/g, '$1:').replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+),\s+"(\w+)"(?:,\s+"([\w-]+)")?\s+\]/g, (_, a, b, c, d) => `[${a}, ${b}, "${c}"${d ? `, "${d}"` : ''}]`)};\n`); console.log(`${f} written`); process.exit(0); }
const o = {}, pos = []; for (let i = 2, a = process.argv; i < a.length; i++) a[i].startsWith('--') ? o[a[i].slice(2)] = +a[++i] : pos.push(a[i]);
if (!pos[1]) fail(`usage: node build.mjs outdir my-building.js. Examples to try: ${Object.keys(cast).join(', ')}`); if (/\.glb$/.test(pos[0])) fail('the first argument is a folder, not a .glb: a kit consists of many files');
let P = cast[pos[1]]; const dir = resolve(pos[0]); if (/\.c?js$/.test(pos[1])) { const f = resolve(pos[1]); if (!existsSync(f)) fail('file not found: ' + f); try { P = req(f); } catch (e) { fail(`${f} cannot be read: ${e.message}. It must be CommonJS: module.exports = { ... }`); } } if (!P) fail(`unknown example "${pos[1]}". Pass a .js file or one of: ${Object.keys(cast)}`);
for (const k of Object.keys(P)) if (!TOP.includes(k)) fail(`option "${k}" does not exist at the top level.${k in B.STYLE ? ` It belongs into style: { ${k}: ... }.` : L.LEVEL.includes(k) ? ` It belongs into a level: levels: [{ plan: [...], ${k}: ... }].` : ''} Available: ${TOP.join(', ')}`);
const person = P.person || 1.65, k = Math.max(.125, Math.round(person / 1.65 * 8) / 8); if (!(person >= .3 && person <= 12)) fail(`person: ${person} is not a height in meters (final height of the characters that walk through the doors)`);
let kit, plan; try { kit = B.kit({ ...P, ...(o.line != null && { line: o.line }) }); plan = L.layout(P, kit); } catch (e) { fail(/^(Type|Reference|Range)Error/.test(e.name) ? e.stack.split('\n').slice(0, 5).join('\n') : e.message); }

// one file with every piece once and light nodes that point to them
function assemble(put, up = 0) { const names = [...new Set(put.map(p => p.m))], parts = names.flatMap(n => kit.make(n).parts.map(p => ({ ...p, name: `${n}-${p.name}`, group: n }))), b = Buffer.from(K.toGLB(parts, { scale: k })), jl = b.readUInt32LE(12), g = JSON.parse(b.toString('utf8', 20, 20 + jl)), src = {}; for (const n of g.nodes) if (names.includes(n.name) && n.children) src[n.name] = n.children.map(c => g.nodes[c]);
  const nodes = [], roots = [], num = {}; for (const p of put) { const kids = src[p.m].map(c => { nodes.push({ name: c.name, mesh: c.mesh }); return nodes.length - 1; }); num[p.m] = (num[p.m] || 0) + 1; roots.push(nodes.length); nodes.push({ name: `${p.m}.${num[p.m]}`, translation: [p.x * k, (p.y + up) * k, p.z * k], ...(p.r && { rotation: [0, Math.sin(p.r * Math.PI / 4), 0, Math.cos(p.r * Math.PI / 4)] }), children: kids }); }
  g.nodes = nodes; g.scenes[0].nodes = roots; let s = Buffer.from(JSON.stringify(g)); s = Buffer.concat([s, Buffer.alloc((4 - s.length % 4) % 4, 32)]); const rest = b.subarray(20 + jl), h = Buffer.from(b.subarray(0, 20)); h.writeUInt32LE(20 + s.length + rest.length, 8); h.writeUInt32LE(s.length, 12); return Buffer.concat([h, s, rest]); }
const used = Object.keys(plan.use), bad = [...plan.bad, ...kit.check(used)], total = plan.put.length, single = used.filter(n => plan.use[n] === 1 && !['object', 'stairs'].includes(kit.kindOf(n)));
for (const p of plan.put) for (const [v, u] of [[p.x, 'x'], [p.z, 'z']]) if (!/end|corner|door|step|chimney/.test(p.m) && Math.abs(v * 2 / kit.G - Math.round(v * 2 / kit.G)) > 1e-6) bad.push(`${p.m} is off the grid at ${u} ${v}`);
mkdirSync(join(dir, 'pieces'), { recursive: true }); for (const n of used) writeFileSync(join(dir, 'pieces', n + '.glb'), K.toGLB(kit.make(n).parts, { scale: k }));
writeFileSync(join(dir, 'building.glb'), assemble(plan.put, .2)); writeFileSync(join(dir, 'building-open.glb'), assemble(plan.put.filter(p => p.y < kit.H - .01 && !/roof|gable|chimney/.test(p.m)), .2));
writeFileSync(join(dir, 'kit.json'), JSON.stringify({ grid: kit.G * k, height: kit.H * k, thickness: kit.T * k, door: [kit.doorHole.w * k, kit.doorHole.h * k], person, axes: '+y up, +z front of a piece, turn = quarter turns around y (counterclockwise from above)', pieces: Object.fromEntries(used.map(n => [n, { kind: kit.kindOf(n), file: `pieces/${n}.glb`, used: plan.use[n], triangles: kit.make(n).tris }])), placements: plan.put.map(p => ({ piece: p.m, at: [p.x, p.y, p.z].map(v => +(v * k).toFixed(4)), turn: p.r })) }, null, 1));
// kit sheet: every piece, walls and roofs three in a row to show that they repeat
{ const put = []; let x = 0, z = 0, row = 0; const order = ['wall', 'low', 'gable', 'floor', 'roof', 'post', 'object', 'stairs']; for (const n of [...used].sort((a, b) => order.indexOf(kit.kindOf(a)) - order.indexOf(kit.kindOf(b)))) { const k = kit.kindOf(n), m = ['wall', 'low'].includes(k) || /^(roof|roof-flat|roof-top|floor)$/.test(n) ? 3 : 1, w = (m === 3 ? 3 : 1.2) * kit.G + .6; if (x + w > kit.G * 9) { x = 0; z += k === 'stairs' ? 5.5 : /floor|roof/.test(k) ? 4 : 3; } for (let i = 0; i < m; i++) put.push({ m: n, x: x + kit.G / 2 + i * kit.G, y: 0, z, r: 0 }); x += w; } writeFileSync(join(dir, 'kit-sheet.glb'), assemble(put, .2)); }
const tri = plan.put.reduce((s, p) => s + kit.make(p.m).tris, 0), own = used.reduce((s, n) => s + kit.make(n).tris, 0);
if (kit.doorHole.h * k < person * 1.12) bad.push(`doors are ${(kit.doorHole.h * k).toFixed(2)} m high, too low for people of ${person} m: raise height`);
console.log(`scale: made for people of ${person} m: door ${(kit.doorHole.w * k).toFixed(2)} x ${(kit.doorHole.h * k).toFixed(2)} m, wall ${(kit.H * k).toFixed(2)} m\ngrid ${kit.G * k} m, level ${kit.H * k} m, ${plan.size[0]} x ${plan.size[2]} cells, ${plan.size[1]} level(s)\n${used.length} different pieces, placed ${total} times (each ${(total / used.length).toFixed(1)} times on average); ${tri} triangles drawn, ${own} stored\n${used.map(n => `${n} x${plan.use[n]}`).join(', ')}`);
if (total / used.length < 2.5 && total > 12) bad.push(`pieces repeat only ${(total / used.length).toFixed(1)} times on average: use fewer different pieces`);
const show = bad.length ? 'MUST FIX\n' + [...new Set(bad)].map(v => '- ' + v).join('\n') : 'OK: all pieces fit the grid and each other'; console.log(show); for (const n of plan.notes) console.log('NOTE ' + n); if (single.length) console.log(`NOTE used only once: ${single.join(', ')}. Fine for a focal point, otherwise replace it by a repeated piece`);
if (!cast[pos[1]]) { const t = fresh(P, cast, { few: 3 }); if (t) console.log(t); }
if (o.review !== 0) { const run = a => new Promise(r => { const c = spawn(process.execPath, [join(here, '../../scripts/preview.mjs'), ...a, '--style', 'toon'], { stdio: ['ignore', 'pipe', 'pipe'] }); let t = ''; c.stdout.on('data', d => t += d); c.stderr.on('data', d => t += d); c.on('close', e => r(e ? t : '')); });
  const out = [await run([join(dir, 'building.glb'), join(dir, 'building-review.png'), '--views', 'high,scale,qback,top', '--cols', '2', '--size', '700', '--person', String(person)]), await run([join(dir, 'building-open.glb'), join(dir, 'building-open.png'), '--views', 'high,top', '--cols', '2', '--size', '700']), await run([join(dir, 'kit-sheet.glb'), join(dir, 'kit.png'), '--views', 'high', '--cols', '1', '--size', '1300'])]; for (const t of out) if (t) console.log(t);
  console.log(`\nLOOK at ${join(dir, 'building-review.png')} (outside), building-open.png (ground level without roof) and kit.png (pieces, walls and floors three in a row). Answer honestly, fix every "no" and build again:
1. Squint at "high". YES if a stranger would name the building and its use from outline and colors.
2. Go through the request word by word. YES if each named item is visible.
3. Outline. YES if it has at least one step: a wing, a tower, a second roof height, a chimney; NO for a plain box, unless a box was asked for.
4. Entrance. YES if the door is found at once and faces the viewer or a path.
5. Openings. YES if windows follow a rhythm (every cell, every second cell) and line up between levels.
6. Seams. YES if rows of walls, floors and roofs run through without steps, gaps or a doubled edge.
7. Open view. YES if every room can be reached through a door or arch.
8. "scale" view. YES if the gray person fits through the door with a hand of space above the head.
9. Colors. YES if walls, roof and trim differ clearly in light and dark and one accent repeats.
One "no" means: not finished. Fix it, build, look again. Hand over with an open "no" only after five rounds, and then name each one to the user.`); }
process.exit(bad.length ? 1 : 0);
