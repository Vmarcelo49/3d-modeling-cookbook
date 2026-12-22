/* Simple solid shapes and groups of them, shared by all builders. An object is plain data:
 *   { shape: 'box', size: [1, 2, 1], at: [0, 1, 0], turn: [0, 45, 0], color: '#885533', metal: true }   or   { parts: [ ... ], at, turn, scale }
 * solid(data, items) returns [[mesh, kind], ...], kind: cloth | metal | flat | glow | skin. */
const K = require('../scripts/sdfkit.js');
const { clamp, mix, add, vsub, norm, ell, rgb, sheet } = K;
const { abs, hypot, sin, cos, sqrt, PI, max, min } = Math;

// solid of revolution around y from [radius, y] points, bottom to top: handles, hats, bottles, wheels, blades (flat: squeeze z)
function lathe(prof, color, { n = 20, flat = 1, open } = {}) { const p = prof.slice(), c = rgb(color), fine = []; if (open) p.push(p[0]); /* open: a ring-shaped profile with a hole along the axis */ else { if (p[0][0] > 0) p.unshift([0, p[0][1]]); if (p[p.length - 1][0] > 0) p.push([0, p[p.length - 1][1]]); }
  for (let i = 0; i < p.length - 1; i++) { const s = sheet((u, v) => { const a = u * 2 * PI, r = mix(p[i][0], p[i + 1][0], v) + 1e-5; return [sin(a) * r, mix(p[i][1], p[i + 1][1], v), cos(a) * r * flat]; }, n, 1, c); fine.push(s); } return K.merge(fine); }
const PROP = ['item', 'colors', 'parts', 'shape', 'size', 'points', 'flatten', 'sides', 'round', 'on', 'at', 'turn', 'scale', 'color', 'metal', 'flat', 'glow', 'skin', 'mirror', 'upright'];
const turner = t => { const [rx, ry, rz] = (t || [0, 0, 0]).map(v => v * PI / 180); return ([x, y, z]) => { [y, z] = [y * cos(rx) - z * sin(rx), y * sin(rx) + z * cos(rx)]; [x, z] = [x * cos(ry) + z * sin(ry), -x * sin(ry) + z * cos(ry)]; return [x * cos(rz) - y * sin(rz), x * sin(rz) + y * cos(rz), z]; }; };
function moved(m, rot, at, k = 1) { const f = (A, t) => { const r = []; for (let i = 0; i < A.length; i += 3) { const v = rot(A.slice(i, i + 3)); r.push(...(t ? add(at, v, k) : v)); } return r; }; return { ...m, pos: f(m.pos, 1), nor: f(m.nor, 0) }; }
// one object as a list of [mesh, kind] in its own axes: +y up, +z front. Size, turn, at of a group apply to all its parts
function solid(a, ITEMS = {}) {
  for (const k of Object.keys(a)) if (!PROP.includes(k)) throw new Error(`add: "${k}" does not exist. Available: ${PROP.join(', ')}`);
  const c = a.color || '#888888', kind = a.glow ? 'glow' : a.metal ? 'metal' : a.flat ? 'flat' : a.skin ? 'skin' : 'cloth'; let l;
  if (a.item) { if (!ITEMS[a.item]) throw new Error(`add: item "${a.item}" unknown. Available: ${Object.keys(ITEMS).join(', ')}. Or build it from shapes with "parts"`); const n = ITEMS[a.item]; l = n.make(...n.colors.map((v, i) => (a.colors || [])[i] || v)).flatMap(p => solid(p, ITEMS)); }
  else if (a.parts) l = a.parts.flatMap(p => solid({ ...p, on: undefined }, ITEMS));
  else {
    let m; const sz = a.size; if (!sz && a.shape !== 'lathe') throw new Error(`add: ${a.shape} needs "size"`);
    if (a.shape === 'lathe') { if (!a.points) throw new Error('add: lathe needs "points": [[radius, y], ...] from bottom to top'); m = lathe(a.points, c, { flat: a.flatten || 1, n: a.sides || 20 }); }
    else if (a.shape === 'cylinder') { const [w, h] = sz, r = w / 2, e = min(.02, h * .1, r * .3); m = lathe([[r - e, -h / 2], [r, -h / 2 + e], [r, h / 2 - e], [r - e, h / 2]], c, { n: a.sides || 16 }); }
    else if (a.shape === 'cone') { const [w, h] = sz, r = w / 2; m = lathe([[r * .94, -h / 2], [r, -h / 2 + min(.02, h * .1)], [r * .04, h / 2 - min(.02, h * .1)], [r * .02, h / 2]], c, { n: a.sides || 20 }); }
    else if (a.shape === 'ring') { const [w, t = .03] = sz; m = K.tube(Array.from({ length: 33 }, (_, i) => { const q = -i / 32 * 2 * PI; return [sin(q) * w / 2, 0, cos(q) * w / 2]; }), { w: t / 2, th: t / 2, out: p => p, N: 32, M: 8, color: rgb(c) }); }
    else if (a.shape === 'box') { const [w, h, d] = sz, r = typeof a.round === 'number' ? min(a.round, w / 2.1, h / 2.1, d / 2.1) : min(w, h, d) * .12, F = []; // beveled box: six faces, edges and corners from a rounded cube grid
      const g = [-1, -.999, .999, 1], P0 = [w / 2 - r, h / 2 - r, d / 2 - r]; for (const [i, j, k, s] of [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]]) F.push(sheet((u, v) => { const q = [0, 0, 0], t = [u, v].map(e => e < .25 ? [-1, e * 4 - 1] : e > .75 ? [1, (e - .75) * 4] : [(e - .5) * 4, 0]); const n = [0, 0, 0]; n[k] = s; n[i] = (s > 0 ? 1 : -1) * t[0][1]; n[j] = t[1][1]; const N = norm(n); q[i] = (s > 0 ? 1 : -1) * t[0][0] * P0[i] + N[i] * r; q[j] = t[1][0] * P0[j] + N[j] * r; q[k] = s * P0[k] + N[k] * r; return q; }, 8, 8, rgb(c))); m = K.simplify(K.merge(F), { tol: .0008 }); }
    else if (a.shape === 'ball') { const [w, h = w, d = w] = sz, g = max(min(w, h, d) / 7, max(w, h, d) / 26); m = K.surfaceNets((x, y, z) => ell(x, y, z, 0, 0, 0, w / 2, h / 2, d / 2), { lo: [w, h, d].map(v => -v / 2 - 2.2 * g), hi: [w, h, d].map(v => v / 2 + 2.2 * g), h: g, color: () => rgb(c) }); m = K.simplify(m, { tol: max(w, h, d) * .008, sdf: (x, y, z) => ell(x, y, z, 0, 0, 0, w / 2, h / 2, d / 2) }); }
    else if (a.shape === 'tube') { if (!a.points || a.points.length < 2) throw new Error('add: tube needs "points": [[x, y, z], ...] and "size": [thickness, thickness at the end]'); const [w, e = w] = sz, pts = a.points, d = norm(vsub(pts[pts.length - 1], pts[0])), o = abs(d[0]) > .8 ? [0, 0, 1] : [1, 0, 0]; m = K.tube(pts, { w: w / 2, th: w / 2, out: () => o, shape: t => mix(1, e / w, t) * sqrt(clamp(min(t * 12 + .1, (1 - t) * 12 + .1))), color: rgb(c), N: 20, M: 10 }); }
    else throw new Error(`add: shape "${a.shape}" unknown. Use box, ball, cylinder, cone, ring, lathe, tube, or item, or parts`);
    l = [[m, kind]];
  }
  const rot = turner(a.turn), k = a.scale || 1; return l.map(([m, q]) => [moved(m, rot, a.at || [0, 0, 0], k), q]);
}

module.exports = { PROP, lathe, turner, moved, solid };
