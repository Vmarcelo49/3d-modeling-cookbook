#!/usr/bin/env node
// node build.mjs out.glb [--part all|head|hand|foot|shoe] [--quality 1] [--meters 1.75] [--rig 1] [any key of DEFAULTS, e.g. --heads 3 --f 1 --hair long]
import { writeFileSync } from 'node:fs';
import K from '../../scripts/sdfkit.js';
import H from './human.js';
const o = { part: 'all', quality: 1 }; let out = 'human.glb';
for (let i = 2, a = process.argv; i < a.length; i++) if (a[i].startsWith('--')) { const v = a[++i]; o[a[i - 1].slice(2)] = v === 'true' ? true : v === 'false' ? false : v !== '' && !isNaN(v) ? +v : v; } else out = a[i];
const solo = { hand: [H.makeHand(o.f || 0), [-.32, -.12, -.3], [.45, 1.08, .25]], foot: [H.makeFoot(), [-.3, -.06, -.12], [.3, .55, 1.08]], shoe: [H.makeShoe().sdf, [-.32, -.06, -.16], [.32, .62, 1.2]] };
let parts, bones, scale = 1;
const mask = (b, x) => b.name.endsWith('.L') ? K.smooth(-.06, .06, x) : b.name.endsWith('.R') ? K.smooth(.06, -.06, x) : 1; // left bones move the left side only
if (solo[o.part]) { const [sdf, lo, hi] = solo[o.part]; parts = [{ name: o.part, mesh: K.surfaceNets(sdf, { lo, hi, h: .0125 / o.quality }) }]; }
else {
  const r = H.build(o, o), { F } = r; parts = r.parts; scale = (o.meters || ((o.f ?? 0) > .5 ? 1.62 : 1.75)) / F.P.heads;
  if (o.part === 'head') { parts = parts.filter(p => /head|eye|brow|hair/.test(p.name)).map(p => ({ ...p, mesh: K.place(p.mesh, 1, [0, -F.headY, 0]) })); scale = 1; }
  if (o.rig && o.part === 'all') {
    const { H: h, W: w } = F, tip = K.add(F.wr, F.hy, F.hs), m = p => [-p[0], p[1], p[2]];
    bones = [['hips', null, [0, h(3.8), 0], [0, h(4.3), 0], .6], ['spine', 'hips', [0, h(4.3), 0], [0, h(5), 0], .5], ['chest', 'spine', [0, h(5), 0], [0, h(6), w(-.08)], .6], ['neck', 'chest', [0, h(6.1), w(-.12)], [0, F.headY - .3, -.07], .25], ['head', 'neck', [0, F.headY - .3, -.07], [0, F.headY + .4, 0], .45]]
      .map(([name, parent, head, tail, r]) => ({ name, parent, head, tail, r }));
    for (const [s, q] of [['L', p => p], ['R', m]]) bones.push(...[['clavicle', 'chest', [w(.1), h(6.1), w(-.05)], F.sh, .2], ['upperarm', 'clavicle', F.sh, F.el, .2], ['forearm', 'upperarm', F.el, F.wr, .17], ['hand', 'forearm', F.wr, tip, .15], ['thigh', 'hips', F.hip, F.kn, .33], ['shin', 'thigh', F.kn, F.an, .22], ['foot', 'shin', F.an, [F.an[0], .06, F.an[2] + F.fs * .7], .15]]
      .map(([n, p, a, b, r]) => ({ name: n + '.' + s, parent: /chest|hips/.test(p) ? p : p + '.' + s, head: q(a), tail: q(b), r })));
    for (const p of parts) p.skin = /head|eye|brow|hair/.test(p.name) ? solid(p.mesh, 'head', p.name === 'head' && F) : /hand|shoe/.test(p.name) ? solid(p.mesh, p.name.replace('shoe', 'foot')) : K.autoWeights(p.mesh, bones, { mask });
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
writeFileSync(out, K.toGLB(parts, { bones, scale }));
let t = 0; for (const p of parts) { const s = K.stats(p.mesh); t += s.tris; console.log(p.name.padEnd(14), String(s.tris).padStart(7), 'tris', s.openEdges, 'open edges', s.insideOut ? 'INSIDE OUT' : ''); }
console.log('total', t, 'tris ->', out);
