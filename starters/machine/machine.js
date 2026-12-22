/* Hard-surface objects from blueprints: vehicles, weapons, devices. A model is a list of parts; every part is data.
 * Unit meters. +z front (muzzle, bow, hood), +y up, left is +x. Part types:
 *   hull   solid carved from up to three outlines like a blueprint: side [[z, y], ...], top [[z, x], ...] (half, x >= 0), front [[x, y], ...] (half)
 *   blade  flat outline with a ground edge: side [[z, y], ...], thick, bevel
 *   wheel  tire + rim     tube, box, ball, cylinder, cone, ring, lathe: simple shapes (starters/parts.js)
 * Common: at, turn, scale, color, mirror (second copy at -x), metal | glass | glow | flat, group + pivot (a part that moves) */
const K = require('../../scripts/sdfkit.js');
const { solid: solidOf, moved, turner, lathe } = require('../parts.js');
const { clamp, mix, norm, uni, sub, int, S2, decal, paint, rgb } = K;
const { abs, hypot, PI, max, min } = Math;

const notes = [];
// outline with rounded corners. Points [a, b] or [a, b, radius]; r is the default radius. half: mirrored over b = 0 (top) or a = 0 (front)
function outline(pts, { r = 0, half } = {}) {
  let P = pts.map(p => p.slice()); if (half) { const i = half === 'a' ? 0 : 1; P = [...P, ...P.slice().reverse().filter(p => abs(p[i]) > 1e-6).map(p => { const q = p.slice(); q[i] = -q[i]; return q; })]; }
  const out = [], n = P.length;
  for (let k = 0; k < n; k++) { const a = P[(k + n - 1) % n], b = P[k], c = P[(k + 1) % n], la = hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = hypot(c[0] - b[0], c[1] - b[1]) || 1, R = min(b[2] ?? r, la * .48, lc * .48); if (R < 1e-4) { out.push([b[0], b[1]]); continue; }
    const s = [b[0] + (a[0] - b[0]) * R / la, b[1] + (a[1] - b[1]) * R / la], e = [b[0] + (c[0] - b[0]) * R / lc, b[1] + (c[1] - b[1]) * R / lc], m = 4; for (let i = 0; i <= m; i++) { const t = i / m, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); } }
  return out;
}
const bounds = P => [0, 1].flatMap(k => [min(...P.map(p => p[k])), max(...P.map(p => p[k]))]);
// carve: field and box of a hull
function carve(p) {
  const V = [], lo = [-1e3, -1e3, -1e3], hi = [1e3, 1e3, 1e3], lim = (k, a, b) => { lo[k] = max(lo[k], a); hi[k] = min(hi[k], b); };
  if (!p.side && !p.top && !p.front) throw new Error('hull needs at least two of the outlines side, top, front');
  if (p.side) { const o = outline(p.side, { r: p.r }), f = S2.poly(o), b = bounds(o); V.push((x, y, z) => f(z, y)); lim(2, b[0], b[1]); lim(1, b[2], b[3]); }
  if (p.top) { const o = outline(p.top, { r: p.r, half: p.top.some(q => q[1] < 0) ? 0 : 'b' }), f = S2.poly(o), b = bounds(o); V.push((x, y, z) => f(z, x)); lim(2, b[0], b[1]); lim(0, b[2], b[3]); }
  if (p.front) { const o = outline(p.front, { r: p.r, half: p.front.some(q => q[0] < 0) ? 0 : 'a' }), f = S2.poly(o), b = bounds(o); V.push((x, y) => f(x, y)); lim(0, b[0], b[1]); lim(1, b[2], b[3]); }
  if (p.width) { V.push(x => abs(x) - p.width / 2); lim(0, -p.width / 2, p.width / 2); }
  if (lo.some(v => v < -900)) throw new Error('hull: the outlines leave one direction open. Give side + top, side + front, or side + width');
  const k = p.round ?? .03, base = (x, y, z) => { let d = V[0](x, y, z); for (let i = 1; i < V.length; i++) d = int(d, V[i](x, y, z), k); return d; };
  const joins = (p.join || []).map(j => ({ ...carve(j), k: j.blend ?? .06, m: j.mirror })), cuts = (p.cut || []).map(c => ({ ...(c.wheel ? { f: (x, y, z) => max(hypot(y - c.wheel[1], z - c.wheel[0]) - c.wheel[2], (c.from ?? 0) - abs(x)) } : carve(c)), k: c.blend ?? .015 }));
  for (const j of joins) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], i === 0 && j.m ? -j.hi[0] : j.lo[i]); hi[i] = max(hi[i], j.hi[i]); }
  let room = null; if (p.hollow) { const { wall = .08, floor, from = -1e3, to = 1e3 } = p.hollow; if (floor == null) throw new Error('hollow needs floor: height of the inner floor'); // open at the top: boats, tubs, crates, cockpits
    const outer = (x, y, z) => { let d = -1e3, i = 0; if (p.side) d = V[i++](x, floor, z); if (p.top) d = max(d, V[i++](x, y, z)); if (p.front) d = max(d, V[i++](x, min(y, max(...p.front.map(q => q[1])) - wall * 1.5), z)); if (p.width) d = max(d, V[i](x, y, z)); return d; }; room = (x, y, z) => max(outer(x, y, z) + wall, floor - y, from - z, z - to); let n = 0; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) for (let l = 0; l < 24; l++) { const q = [i / 15, j / 15, l / 23].map((t, a) => mix(max(lo[a], -99), min(hi[a], 99), t)); if (room(...q) < 0 && base(...q) < 0) n++; } if (!n) notes.push(`"${p.name || 'hull'}": hollow removed nothing. The body ends below floor ${floor}, or from/to (z range) lie outside it: body y ${lo[1].toFixed(2)} to ${hi[1].toFixed(2)}, z ${lo[2].toFixed(2)} to ${hi[2].toFixed(2)}`); }
  return { lo, hi, views: V, f: (x, y, z) => { let d = base(x, y, z); if (room) d = sub(d, room(x, y, z), .02); for (const j of joins) d = uni(d, j.f(j.m ? abs(x) : x, y, z), j.k); for (const c of cuts) d = sub(d, c.f(x, y, z), c.k); return d; } };
}
/* paint and marks speak blueprint too: { view: 'side' | 'front' | 'back' | 'top', shape: [[a, b], ...] , r, color }. a is z for side and top, x for front and back.
 * line: [[a, b], ...] + w draws a stroke instead (panel gaps). Left-right symmetric unless one: true */
const flat2 = m => m.line ? S2.stroke(m.line, m.w || .006, () => 1, m.line.length > 2 ? 24 : 1) : m.circle ? S2.circle(...m.circle) : S2.poly(outline(m.shape, { r: m.r || 0 }));
function paintHull(m, h, list) {
  for (const p of list) {
    if (p.edge) { m = paint(m, (x, y, z) => { const a = p.edge.map(i => h.views[i](x, y, z)); return max(abs(a[0] - a[1]) - p.w, p.above != null ? p.above - y : -1, p.below != null ? y - p.below : -1); }, rgb(p.color)); continue; } // strip along the edge where two outlines meet: 0 side, 1 top, 2 front
    const f = flat2(p), lim = p.x || [-1, 99], Y = p.y || [-99, 99], Z = p.z || [-99, 99], n = p.facing;
    m = paint(m, (x, y, z, nx, ny, nz) => { const a = abs(x), d = p.view === 'side' ? f(z, y) : p.view === 'top' ? f(z, p.one ? x : a) : f(p.one ? x : a, y); return max(d, lim[0] - a, a - lim[1], Y[0] - y, y - Y[1], Z[0] - z, z - Z[1], n === 'up' ? .5 - ny : n === 'out' ? .5 - abs(nx) : n === 'front' ? .5 - nz : n === 'back' ? .5 + nz : -1); }, typeof p.color === 'function' ? p.color : rgb(p.color)); }
  return m;
}
function marksOn(h, list, step) {
  const out = []; let lift = .002; const c = [0, 1, 2].map(i => (h.lo[i] + h.hi[i]) / 2);
  for (const p of list) { const f = flat2(p), pts = p.line || p.shape || [[p.circle[0] - p.circle[2], p.circle[1] - p.circle[2]], [p.circle[0] + p.circle[2], p.circle[1] + p.circle[2]]], b = bounds(pts), w = (p.line ? p.w || .006 : 0) + .004, size = max(b[1] - b[0], b[3] - b[2]) + 2 * w, hh = p.line ? min(step * .5, (p.w || .006) * 1.2) : min(step * .5, size / 14);
    for (const s of p.one ? [p.side || 1] : [1, -1]) {
      const V = { side: { at: (u, v) => ({ from: [s * (h.hi[0] + .3), v, -s * u], dir: [-s, 0, 0] }), sh: (u, v) => f(-s * u, v), u: s > 0 ? [-b[1], -b[0]] : [b[0], b[1]], v: [b[2], b[3]] }, front: { at: (u, v) => ({ from: [u, v, h.hi[2] + .3], dir: [0, 0, -1] }), sh: (u, v) => f(s * u, v), u: s > 0 ? [b[0], b[1]] : [-b[1], -b[0]], v: [b[2], b[3]] },
        back: { at: (u, v) => ({ from: [-u, v, h.lo[2] - .3], dir: [0, 0, 1] }), sh: (u, v) => f(s * u, v), u: s > 0 ? [b[0], b[1]] : [-b[1], -b[0]], v: [b[2], b[3]] }, top: { at: (u, v) => ({ from: [u, h.hi[1] + .3, -v], dir: [0, -1, 0] }), sh: (u, v) => f(-v, s * u), u: s > 0 ? [b[2], b[3]] : [-b[3], -b[2]], v: [-b[1], -b[0]] } }[p.view];
      if (!V) throw new Error(`mark: view "${p.view}" unknown. Available: side, front, back, top`);
      if (s < 0 && p.view !== 'side' && !p.one) { const q = p.view === 'top' ? b[2] : b[0]; if (q < -1e-6) continue; } // already crosses the middle
      const m = decal(h.f, V.sh, { lo: [V.u[0] - w, V.v[0] - w], hi: [V.u[1] + w, V.v[1] + w], h: hh, at: V.at, lift: lift + (p.lift || 0), reach: 12, depth: max(size * .8, min(...h.hi.map((v, i) => v - h.lo[i])) * .2), color: rgb(p.color || '#1c1a20') }); out.push([m.idx.length ? K.simplify(m, { tol: step * .02 }) : m, p.glow ? 'glow' : 'flat']); }
    lift += .0004; }
  return out.filter(v => v[0].idx.length);
}
function hull(p, q) {
  const h = carve(p), size = max(...h.hi.map((v, i) => v - h.lo[i])), step = (p.cell || clamp(size / 95, .004, .05)) / q, c = rgb(p.color || '#8a93a0'), pad = step * 2.2;
  let m = K.surfaceNets(h.f, { lo: h.lo.map(v => v - pad), hi: h.hi.map(v => v + pad), h: step, eps: step * .35, color: () => c });
  if (!m.idx.length) throw new Error('a hull came out empty: its outlines do not overlap. side is [z, y], top is [z, x], front is [x, y]');
  m = whole(m, p.name); if (p.paint) m = paintHull(m, h, p.paint);
  return [[K.simplify(m, { tol: step * .09, sdf: h.f, eps: step * .3 }), kindOf(p)], ...marksOn(h, p.marks || [], step)];
}
// very thin tips fall apart into crumbs on the grid: drop them and say so
function whole(m, name) {
  const n = m.pos.length / 3, up = Int32Array.from({ length: n }, (_, i) => i), top = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, I = m.idx; for (let i = 0; i < I.length; i += 3) { up[top(I[i])] = top(I[i + 1]); up[top(I[i + 1])] = top(I[i + 2]); }
  const c = new Map(); for (let i = 0; i < I.length; i += 3) c.set(top(I[i]), (c.get(top(I[i])) || 0) + 1); if (c.size < 2) return m; const big = max(...c.values()), bad = [...c].filter(v => v[1] < big * .06).length; if (!bad) return m;
  notes.push(`"${name || 'hull'}": an outline runs into very thin tips, ${bad} crumbs were removed. Make the tips thicker or set a smaller cell`); const idx = []; for (let i = 0; i < I.length; i += 3) if (c.get(top(I[i])) >= big * .06) idx.push(I[i], I[i + 1], I[i + 2]); return { ...m, idx };
}
const kindOf = p => p.glow ? 'glow' : p.metal ? 'metal' : p.glass ? 'glass' : p.flat ? 'flat' : 'cloth';
/* blade: both faces of a flat outline, thinning to the edge. thick: full thickness, bevel: width of the ground edge,
 * edge: color of the ground part, blunt: true keeps thickness at the rim (guards, plates). rib: raised middle */
function blade(p, q) {
  const o = outline(p.side, { r: p.r || 0 }), f = S2.poly(o), b = bounds(o), size = max(b[1] - b[0], b[3] - b[2]), h = (p.cell || size / 90) / q, T = (p.thick || .02) / 2, B = p.bevel ?? .03, c = rgb(p.color || '#cfd6df'), e = rgb(p.edge || p.color || '#eef2f6'), rim = p.blunt ? .35 : .06;
  let m = decal((x, y, z) => z, f, { lo: [b[0] - h, b[2] - h], hi: [b[1] + h, b[3] + h], h, lift: 0, color: c }); m = paint(m, (x, y) => -f(x, y) - B, e);
  const pos = [], nor = [], d2 = (x, y) => [f(x + h * .3, y) - f(x - h * .3, y), f(x, y + h * .3) - f(x, y - h * .3)].map(v => v / (h * .6));
  const ids = new Int8Array(m.pos.length / 3); for (let i = 0; i < m.idx.length; i += 3) { const t = [m.idx[i], m.idx[i + 1], m.idx[i + 2]], g = t.reduce((s, j) => s - f(m.pos[3 * j], m.pos[3 * j + 1]), 0) / 3; for (const j of t) ids[j] = g < B ? 1 : 0; }
  for (let i = 0; i < m.pos.length; i += 3) { const x = m.pos[i], y = m.pos[i + 1], d = -f(x, y), t = clamp(d / B), X = T * mix(rim, 1, t); pos.push(X, y, x); const g = d2(x, y), k = ids[i / 3] ? T * (1 - rim) / B : 0; nor.push(...norm([1, g[1] * k, g[0] * k])); }
  // facing: mapping (x, y) to (z, y) flips the triangle order
  const idx = []; for (let i = 0; i < m.idx.length; i += 3) idx.push(m.idx[i], m.idx[i + 2], m.idx[i + 1]); let g = K.simplify({ pos, nor, col: m.col, idx }, { tol: size * .0006 });
  const both = [g, K.mirrorX(g)], N = o.length, r = { pos: [], nor: [], col: [], idx: [] }; for (let i = 0; i < N; i++) { const a = o[i], c2 = o[(i + 1) % N], l = hypot(c2[0] - a[0], c2[1] - a[1]); if (l < 1e-6) continue; let n = [(c2[1] - a[1]) / l, -(c2[0] - a[0]) / l]; const mid = [(a[0] + c2[0]) / 2, (a[1] + c2[1]) / 2]; if (f(mid[0] + n[0] * h * .2, mid[1] + n[1] * h * .2) < 0) n = n.map(v => -v); const s = r.pos.length / 3, R = T * rim; for (const [w, x] of [[a, R], [c2, R], [a, -R], [c2, -R]]) { r.pos.push(x, w[1], w[0]); r.nor.push(0, n[1], n[0]); r.col.push(...e); } const nx = (c2[1] - a[1]) * n[0] - (c2[0] - a[0]) * n[1]; r.idx.push(...(nx > 0 ? [s, s + 2, s + 1, s + 1, s + 2, s + 3] : [s, s + 1, s + 2, s + 1, s + 3, s + 2])); }
  const field = { f: (x, y, z) => max(abs(x) - T, f(z, y)), lo: [-T, b[2], b[0]], hi: [T, b[3], b[1]] };
  return [[K.merge([...both, r]), p.metal === false ? 'cloth' : 'metal'], ...marksOn(field, p.marks || [], size / 40)];
}
/* wheel standing on y = 0 axis along x: radius, width, rim color, spokes 5, tire color */
function wheel(p) {
  const R = p.radius || .33, W = (p.width || .22) / 2, rr = R * (p.rim ?? .68), rc = p.color || '#c9ced6', n = p.spokes ?? 5, out = [], T = turner([0, 0, -90]);
  const put = (prof, c, k, n, open) => out.push([moved(lathe(prof, c, { n, open }), T, [0, 0, 0]), k]);
  put([[rr * .94, -W * .82], [R * .93, -W], [R, -W * .72], [R, W * .72], [R * .93, W], [rr * .94, W * .82]], p.tire || '#26242b', 'cloth', 30, true);
  put([[rr, W * .1], [rr, W * .22]], p.inner || '#3a3842', 'cloth', 26);
  if (p.axle !== 0) put([[rr * .2, W * .15 - W - (p.axle ?? R * .8)], [rr * .2, W * .15]], p.inner || '#3a3842', 'cloth', 10);
  put([[rr * .86, W * .2], [rr * 1.02, W * .2], [rr * 1.02, W * .9], [rr * .95, W * 1.02], [rr * .86, W * .84]], rc, 'metal', 30, true);
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; out.push(...solidOf({ shape: 'box', size: [W * .34, rr * .92, rr * (p.spoke ?? .26)], round: .012, color: rc, metal: true }).map(([m, k]) => [moved(moved(m, v => v, [W * .62, rr * .5, 0]), turner([a * 180 / PI, 0, 0]), [0, 0, 0]), k])); }
  out.push([moved(lathe([[rr * .24, W * .3], [rr * .24, W * .82], [rr * .15, W * .95], [0, W * .96]], p.hub || rc, { n: 16 }), T, [0, 0, 0]), 'metal']);
  return p.side === -1 ? out.map(([m, k]) => [K.mirrorX(m), k]) : out;
}
const TYPES = ['hull', 'blade', 'wheel', 'box', 'ball', 'cylinder', 'cone', 'ring', 'lathe', 'tube', 'parts'];
const KEYS = { hull: ['side', 'top', 'front', 'width', 'r', 'round', 'join', 'cut', 'hollow', 'paint', 'marks', 'cell'], blade: ['side', 'thick', 'bevel', 'edge', 'blunt', 'r', 'marks', 'cell'], wheel: ['radius', 'width', 'rim', 'spokes', 'spoke', 'tire', 'inner', 'hub', 'axle', 'side'] }, COMMON = ['type', 'name', 'at', 'turn', 'scale', 'color', 'mirror', 'metal', 'glass', 'glow', 'flat', 'group', 'pivot'];
function part(p, q) {
  let l; const t = p.type || (p.shape ? p.shape : p.parts ? 'parts' : 'hull'); if (!TYPES.includes(t)) throw new Error(`part type "${t}" unknown. Available: ${TYPES.join(', ')}`);
  if (KEYS[t]) for (const k of Object.keys(p)) if (!KEYS[t].includes(k) && !COMMON.includes(k)) throw new Error(`${t}${p.name ? ` "${p.name}"` : ''}: option "${k}" does not exist. Available: ${[...KEYS[t], ...COMMON].join(', ')}`);
  try { if (t === 'hull') l = hull(p, q); else if (t === 'blade') l = blade(p, q); else if (t === 'wheel') l = wheel(p); else { const { name, type, group, pivot, mirror, at, turn, scale, glass, ...o } = p; l = t === 'parts' ? p.parts.flatMap(c => part(c, q)) : solidOf({ ...o, shape: t }).map(([m, k]) => [m, glass ? 'glass' : k]); } } catch (e) { e.message = `${p.name ? `part "${p.name}": ` : ''}${e.message}`; throw e; }
  if (p.at || p.turn || p.scale) l = l.map(([m, k]) => [moved(m, turner(p.turn), p.at || [0, 0, 0], p.scale || 1), k]);
  if (p.mirror && !p.group) l = l.flatMap(([m, k]) => [[m, k], [K.mirrorX(m), k]]);
  return l;
}
// list of parts -> meshes for export, one per material, moving groups separate
function machine(P, { quality: q = 1, line = .004 } = {}) {
  const groups = new Map(), count = [], where = []; const put = (g, pivot, l, name) => { if (!groups.has(g)) groups.set(g, { pivot, l: [] }); groups.get(g).l.push(...l); };
  for (const p of P.parts) { if (!p) continue; const l = part(p, q); for (const [m] of l) if (m.pos.length) { const s = K.stats(m); where.push({ name: p.name || p.type || p.shape || 'part', c: s.lo.map((v, i) => (v + s.hi[i]) / 2) }); if (p.mirror && p.group) where.push({ name: p.name, c: [-(s.lo[0] + s.hi[0]) / 2, (s.lo[1] + s.hi[1]) / 2, (s.lo[2] + s.hi[2]) / 2] }); } count.push([p.name || p.type || p.shape || 'part', l.reduce((s, v) => s + v[0].idx.length / 3, 0)]); if (p.group) { const v = p.pivot || p.at || [0, 0, 0]; if (p.mirror) { put(p.group + '.L', v, l); put(p.group + '.R', [-v[0], v[1], v[2]], l.map(([m, k]) => [K.mirrorX(m), k])); } else put(p.group, v, l); } else put('', [0, 0, 0], l); }
  for (const [g, v] of groups) if (g) for (const w of v.l) if (w[1] === 'metal') w[1] = 'cloth'; // one material per moving part saves draw calls
  const MAT = { cloth: { roughness: .55 }, metal: { roughness: .35, metallic: .8 }, glass: { roughness: .12 }, flat: { unlit: true }, glow: { emissive: 1 }, skin: { roughness: .8 } }, NAME = { cloth: 'body', flat: 'drawn' }, out = [];
  for (const [g, { pivot, l }] of groups) { const add2 = (n, mesh, material) => out.push({ name: g ? `${g}-${n}` : n, mesh, material, ...(g && { group: g, pivot }) });
    for (const k of Object.keys(MAT)) { const s = l.filter(v => v[1] === k); if (s.length) add2(NAME[k] || k, K.merge(s.map(v => v[0])), MAT[k]); }
    const s = l.filter(v => !/flat|glow/.test(v[1])); if (line && s.length) add2('outline', K.merge(s.map(v => K.outline(v[0], line, c => c.map((e, i) => e * [.36, .3, .34][i])))), { unlit: true }); }
  out.count = count; out.notes = notes; out.where = where; return out;
}
module.exports = { machine, part, carve, outline, TYPES, KEYS, COMMON };
