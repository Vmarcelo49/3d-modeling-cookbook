#!/usr/bin/env node
/* node build.mjs out.glb [--base male|female] [--type athletic] [--hips 1.1 or any other body slider] [--hands fist] [--heads 7.5] [--meters 1.75] [--rig 0: no skeleton]
 * node build.mjs out.glb --part head|hand|foot|shoe      one part; --part hands: every hand pose side by side
 * --moves '{"weight":1.4,"walk":{"arms":0.6}}'   settings of the movements (idle, walk, run ...), false = none
 * node build.mjs --help                                  body types, sliders and hand poses with their limits
 * Also --quality 1 and any key of DEFAULTS in human.js, e.g. --hair long --shoes false */
import { writeFileSync } from 'node:fs';
import K from '../../scripts/sdfkit.js';
import H from './human.js';
import B from '../body.js';
import HA from '../hands.js';
import MO from '../moves.js';
if (process.argv.includes('--help')) { console.log(`${B.help()}\nhands: ${HA.POSE_NAMES.join(', ')}\nother: ${Object.keys(H.DEFAULTS).join(', ')}, part, rig, quality, meters`); process.exit(0); }
const o = { part: 'all', quality: 1, rig: 1 }; let out = 'human.glb';
for (let i = 2, a = process.argv; i < a.length; i++) if (a[i].startsWith('--')) { const v = a[++i]; o[a[i - 1].slice(2)] = v === 'true' ? true : v === 'false' ? false : v !== '' && !isNaN(v) ? +v : v; } else out = a[i];
for (const k of ['base', 'type', ...Object.keys(B.SLIDERS)]) if (o[k] != null) { (o.body ||= {})[k] = o[k]; delete o[k]; }
if (o.f != null) { console.log(`NOTE: --f was replaced by --base male|female, using ${o.f >= .5 ? 'female' : 'male'}`); o.body = { base: o.f >= .5 ? 'female' : 'male', ...o.body }; delete o.f; }
if (o.body && !o.body.base) o.body.base = 'male';
for (const k of Object.keys(o)) if (!(k in H.DEFAULTS) && !['part', 'quality', 'rig', 'meters', 'body', 'hold', 'review', 'moves'].includes(k)) { console.error(`BUILD STOPPED: option --${k} does not exist. See --help`); process.exit(1); }
const solo = { hand: [H.makeHand(o.body?.base === 'female' ? .9 : 1), [-.32, -.12, -.3], [.45, 1.08, .25]], foot: [H.makeFoot(), [-.3, -.06, -.12], [.3, .55, 1.08]], shoe: [H.makeShoe().sdf, [-.32, -.06, -.16], [.32, .62, 1.2]] };
let parts, bones, clips = [], scale = 1, moves; if (typeof o.moves === 'string') try { moves = JSON.parse(o.moves); } catch { console.error('BUILD STOPPED: --moves must be JSON, like \'{"weight":1.4}\''); process.exit(1); } else moves = o.moves;
const mask = (b, x) => b.finger ? 0 : b.name.endsWith('.L') ? K.smooth(-.06, .06, x) : b.name.endsWith('.R') ? K.smooth(.06, -.06, x) : 1; // left bones move the left side only
if (o.part === 'hands') { // catalogue of all poses, palm toward +z
  const f = H.makeHand(1), rig = HA.handRig({ o: [1, 0, 0], X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], s: 1 }, 'L'), g = (x, y, z) => f(x - 1, y, z), m = K.simplify(K.surfaceNets(g, { lo: [.65, -.12, -.32], hi: [1.48, 1.1, .25], h: .018 / o.quality, color: () => K.rgb('#e2ab88') }), { tol: .003, sdf: g }), n = m.pos.length / 3;
  const list = [{ name: 'hand.L' }, ...rig.bones('relaxed')], skin = HA.addFingers(m, { joints: Array(n * 4).fill(0), weights: Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : 1) }, list, [rig]);
  parts = HA.POSE_NAMES.map((p, i) => { const b = rig.bake(m, skin, list, p), t = a => a.map((v, k) => k % 3 === 1 ? v : -v); return { name: p, mesh: K.place({ ...b, pos: t(b.pos), nor: t(K.vertexNormals(b.pos, b.idx)) }, 1, [(i % 8) - 2.5, (1 - Math.floor(i / 8)) * 1.35 + .12, 0]) }; });
  console.log('poses, left to right, top row first: ' + HA.POSE_NAMES.join(', '));
} else if (solo[o.part]) { const [sdf, lo, hi] = solo[o.part]; parts = [{ name: o.part, mesh: K.surfaceNets(sdf, { lo, hi, h: .0125 / o.quality }) }]; }
else {
  const r = H.build(o, o), { F } = r; parts = r.parts; scale = (o.meters || { child: 1.2, teen: 1.5 }[o.body?.type] || (F.B.female ? 1.62 : 1.75)) / (F.headY + .5);
  if (o.part === 'head') { parts = parts.filter(p => /head|eye|brow|hair/.test(p.name)).map(p => ({ ...p, mesh: K.place(p.mesh, 1, [0, -F.headY, 0]) })); scale = 1; }
  if (o.part === 'all') {
    const { H: h, W: w } = F, tip = K.add(F.wr, F.hy, F.hs), m = p => [-p[0], p[1], p[2]];
    bones = [['hips', null, [0, h(3.8), 0], [0, h(4.3), 0], .6], ['spine', 'hips', [0, h(4.3), 0], [0, h(5), 0], .5], ['chest', 'spine', [0, h(5), 0], [0, h(6), w(-.08)], .6], ['neck', 'chest', [0, h(6.1), w(-.12)], [0, F.headY - .3, -.07], .25], ['head', 'neck', [0, F.headY - .3, -.07], [0, F.headY + .4, 0], .45]]
      .map(([name, parent, head, tail, r]) => ({ name, parent, head, tail, r }));
    for (const [s, q] of [['L', p => p], ['R', m]]) bones.push(...[['clavicle', 'chest', [w(.1), h(6.1), w(-.05)], F.sh, .2], ['upperarm', 'clavicle', F.sh, F.el, .2], ['forearm', 'upperarm', F.el, F.wr, .17], ['hand', 'forearm', F.wr, tip, .15], ['thigh', 'hips', F.hip, F.kn, .33], ['shin', 'thigh', F.kn, F.an, .22], ['foot', 'shin', F.an, [F.an[0], .06, F.an[2] + F.fs * .7], .15]]
      .map(([n, p, a, b, r]) => ({ name: n + '.' + s, parent: /chest|hips/.test(p) ? p : p + '.' + s, head: q(a), tail: q(b), r })));
    F.rigs.forEach(g => bones.push(...g.bones('relaxed')));
    for (const p of parts) p.skin = /head|eye|brow|hair/.test(p.name) ? solid(p.mesh, 'head', p.name === 'head' && F) : /hand/.test(p.name) ? HA.addFingers(p.mesh, solid(p.mesh, p.name), bones, F.rigs) : /shoe/.test(p.name) ? solid(p.mesh, p.name.replace('shoe', 'foot')) : K.autoWeights(p.mesh, bones, { mask });
    // build the wanted hand poses into the mesh, then add every pose as a clip
    for (const g of F.rigs) { for (const p of parts) p.mesh = g.bake(p.mesh, p.skin, bones, F.pose[g.side]); const posed = g.bones(F.pose[g.side]); bones = bones.map(b => posed.find(q => q.name === b.name) || b); }
    clips = [...HA.handClips(F.rigs, F.pose), ...MO.moveClips(bones, moves, { weight: F.B.shape.weight, sway: F.B.female ? 1.25 : .8, held: o.hold === 'both' ? 'LR' : o.hold || '' }, MO.shapeOf(bones, parts.map(p => ({ ...p, hair: /hair/.test(p.name) }))))];
  }
}
function solid(mesh, name, F) { // rigid pieces follow one bone
  const j = bones.findIndex(b => b.name === name), n = mesh.pos.length / 3;
  if (F) { // head mesh: 100% head from the jaw up, otherwise the eyes drift out of their sockets; body weights below
    const w = K.autoWeights(mesh, bones, { mask }), out = { joints: [], weights: [] };
    for (let i = 0; i < n; i++) {
      const [, y, z] = mesh.pos.slice(3 * i, 3 * i + 3), a = K.smooth(-.62, -.42, y - F.headY + .35 * (z - .05));
      out.joints.push(j, ...w.joints.slice(4 * i, 4 * i + 3));
      const r = w.weights.slice(4 * i, 4 * i + 3), s = r[0] + r[1] + r[2] || 1;
      out.weights.push(a, ...r.map(v => v / s * (1 - a)));
    }
    return out;
  }
  return { joints: Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : j), weights: Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : 1) };
}
writeFileSync(out, K.toGLB(o.rig ? parts : parts.map(p => ({ ...p, skin: undefined })), { bones: o.rig ? bones : undefined, scale, clips }));
let t = 0; for (const p of parts) { const s = K.stats(p.mesh); t += s.tris; console.log(p.name.padEnd(14), String(s.tris).padStart(7), 'tris', s.openEdges, 'open edges', s.insideOut ? 'INSIDE OUT' : ''); }
console.log('total', t, 'tris ->', out + (o.rig && clips.length ? `, ${clips.length} clips (hand poses, movements)` : ''));
