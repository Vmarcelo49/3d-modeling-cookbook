#!/usr/bin/env node
/* Finds mistakes in a .glb that are easy to overlook in pictures, and says how to fix them.
 *   node check.mjs model.glb [--static 1: no skeleton expected] [--held 1: origin at the grip, may lie below 0] [--max 80000: triangle limit] [--gap .0015: largest allowed gap, share of the height]
 * Exit code 1 when something must be fixed. It cannot judge beauty: look at the preview as well. */
import { readFileSync } from 'node:fs';
const pos = [], o = { max: 80000, gap: .0015 };
for (let i = 2, a = process.argv; i < a.length; i++) a[i].startsWith('--') ? o[a[i].slice(2)] = a[i] === '--kind' ? a[++i] : +a[++i] : pos.push(a[i]);
if (!pos[0]) { console.error('usage: node check.mjs model.glb [--static 1] [--max 80000]'); process.exit(2); }
const buf = readFileSync(pos[0]), jl = buf.readUInt32LE(12), g = JSON.parse(buf.toString('utf8', 20, 20 + jl)), bin = buf.subarray(28 + jl);
const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const read = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = TYPE[a.componentType], n = N[a.type], st = v.byteStride || n * T.BYTES_PER_ELEMENT, out = new Float64Array(a.count * n), at = (v.byteOffset || 0) + (a.byteOffset || 0), dv = new DataView(bin.buffer, bin.byteOffset);
  const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType]; for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[get](at + k * st + c * T.BYTES_PER_ELEMENT, true); return out; };
const bad = [], warn = [], ok = [];

// node transforms (translation, rotation, scale or matrix)
const mul = (a, b) => { const r = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) for (let k = 0; k < 4; k++) r[c * 4 + q] += a[k * 4 + q] * b[c * 4 + k]; return r; }, I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const local = n => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1]; };
const tris = [], names = [], drawnOn = new Set(); /* unlit meshes: drawings laid just above a surface */ let drawn = 0, contour = 0, skinned = 0, meshes = 0, moving = 0;
const visit = (i, M, sub) => { const n = g.nodes[i], W = n.skin != null ? I : mul(M, local(n)); if (n.mesh != null) for (const p of g.meshes[n.mesh].primitives) {
  meshes++; if (sub) moving++; if (n.skin != null) skinned++; const name = n.name || g.meshes[n.mesh].name || 'mesh ' + n.mesh, P = read(p.attributes.POSITION), X = p.indices != null ? read(p.indices) : Float64Array.from({ length: P.length / 3 }, (_, k) => k);
  if (!X.length) { bad.push(`"${name}" has no triangles. Its field and its bounds do not overlap, or a cut removed everything.`); continue; }
  if (!p.attributes.NORMAL) bad.push(`"${name}" has no normals: it will look faceted or black.`);
  if (P.some(v => !isFinite(v))) { bad.push(`"${name}" contains invalid numbers (NaN).`); continue; }
  if (/outline|contour/i.test(name)) { contour += X.length / 3; continue; } drawn += X.length / 3;
  if (p.attributes.JOINTS_0 != null) { const w = read(p.attributes.WEIGHTS_0); let zero = 0; for (let k = 0; k < w.length; k += 4) if (w[k] + w[k + 1] + w[k + 2] + w[k + 3] < .5) zero++; if (zero) bad.push(`"${name}": ${zero} vertices follow no bone and will stay behind.`); }
  const Q = new Float64Array(P.length); for (let k = 0; k < P.length; k += 3) for (let c = 0; c < 3; c++) Q[k + c] = W[c] * P[k] + W[4 + c] * P[k + 1] + W[8 + c] * P[k + 2] + W[12 + c];
  if (g.materials?.[p.material]?.extensions?.KHR_materials_unlit) drawnOn.add(name); tris.push([Q, X, names.push(name) - 1]); }
  for (const c of n.children || []) visit(c, W === I ? mul(M, local(n)) : W, true); };
for (const r of g.scenes[g.scene || 0].nodes) visit(r, I);
if (!tris.length) { console.log('MUST FIX\n- nothing to see in this file'); process.exit(1); }

const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const [Q] of tris) for (let k = 0; k < Q.length; k++) { lo[k % 3] = Math.min(lo[k % 3], Q[k]); hi[k % 3] = Math.max(hi[k % 3], Q[k]); }
const H = hi[1] - lo[1], size = Math.max(H, hi[0] - lo[0], hi[2] - lo[2]);
if (!o.held && Math.abs(lo[1]) > .02 * H) bad.push(`lowest point is at y = ${lo[1].toFixed(3)}, not 0: the model floats or sinks.`);
{ const R = { person: [.8, 2.4, H, 'high', 'woman 1.6, man 1.75, chibi 1.0-1.3, plus hair and hat'], creature: [.1, 9, H, 'high', 'cat .3 at the shoulder, dog .55, horse 1.55, dragon 2-4'], vehicle: [1.4, 40, size, 'long', 'motorcycle 2.1, car 4.3, pickup 5.2, bus 11'], weapon: [.15, 2.8, size, 'long', 'pistol .25, sword 1.0, rifle 1.0, spear 2.2'] }[o.kind] || [.05, 60, size, 'large', 'compare with a door, 2.15 high']; // files are in meters
  if (R[2] < R[0] || R[2] > R[1]) warn.push(`the model is ${R[2].toFixed(2)} m ${R[3]}. Usual sizes: ${R[4]}. Keep it only if it is meant to be a giant or a miniature.`); }

// loose pieces: weld, split into connected pieces, then see which pieces touch
const par = [], find = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }, join = (a, b) => { par[find(a)] = find(b); }, ids = new Map(), P = [], owner = [], e = size * 1e-5, T = [];
for (const [Q, X, n] of tris) { const id = []; for (let k = 0; k < Q.length; k += 3) { const key = n + ':' + Math.round(Q[k] / e) + ',' + Math.round(Q[k + 1] / e) + ',' + Math.round(Q[k + 2] / e); let v = ids.get(key); if (v == null) { v = P.length; ids.set(key, v); P.push([Q[k], Q[k + 1], Q[k + 2]]); par.push(v); owner.push(n); } id.push(v); } for (let k = 0; k < X.length; k += 3) { const t = [id[X[k]], id[X[k + 1]], id[X[k + 2]]]; T.push(t); join(t[0], t[1]); join(t[1], t[2]); } }
const gap = o.gap * size, NX = 4096, key = (x, y, z) => ((x + 2) * NX + y + 2) * NX + z + 2, cells = new Map(), num = new Map(), piece = []; // cells: which pieces pass through each small cube
for (const [a, b, c] of T) { const r = find(a), A = P[a], B = P[b], C = P[c]; let id = num.get(r); if (id == null) { num.set(r, id = piece.length); piece.push({ n: 0, name: names[owner[a]], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); } const q = piece[id]; q.n++;
  for (const v of [A, B, C]) for (let k = 0; k < 3; k++) { q.lo[k] = Math.min(q.lo[k], v[k]); q.hi[k] = Math.max(q.hi[k], v[k]); }
  const L = Math.max(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), Math.hypot(A[0] - C[0], A[1] - C[1], A[2] - C[2]), Math.hypot(C[0] - B[0], C[1] - B[1], C[2] - B[2])), m = Math.max(1, Math.min(60, Math.ceil(L / gap)));
  for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, w = 1 - u - v, K = key(Math.floor((A[0] * w + B[0] * u + C[0] * v - lo[0]) / gap), Math.floor((A[1] * w + B[1] * u + C[1] * v - lo[1]) / gap), Math.floor((A[2] * w + B[2] * u + C[2] * v - lo[2]) / gap)), s = cells.get(K); if (s === undefined) cells.set(K, id); else if (typeof s === 'number') { if (s !== id) cells.set(K, [s, id]); } else if (!s.includes(id)) s.push(id); } }
const up = piece.map((_, i) => i), top = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, list = s => typeof s === 'number' ? [s] : s;
for (const s of cells.values()) if (typeof s !== 'number') for (const r of s) up[top(r)] = top(s[0]);
const main = () => { const n = new Map(); piece.forEach((q, i) => n.set(top(i), (n.get(top(i)) || 0) + q.n)); return [...n].sort((a, b) => b[1] - a[1])[0][0]; };
const near = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) if (i || j || k) near.push((i * NX + j) * NX + k);
{ const M = main(); for (const [K, s] of cells) { const f = list(s)[0]; if (top(f) === top(M)) continue; for (const d of near) { const t = cells.get(K + d); if (t !== undefined) for (const r of list(t)) up[top(r)] = top(f); } } }
const M = top(main()), groups = new Map(); piece.forEach((q, i) => { const t = top(i); if (!groups.has(t)) groups.set(t, []); groups.get(t).push(q); });
// a loose piece around or inside another one (arm in a wide sleeve, hand in a glove) is fine: look for points with the other piece on all four sides
const wrapped = (t, box) => { const reach = Math.round(.06 / o.gap), [a, b] = box, side = inner => { let n = 0, hit = 0; for (const [K, s] of cells) { if (list(s).some(r => (top(r) === t) === inner) !== true) continue; const z = K % NX - 2, y = Math.floor(K / NX) % NX - 2, x = Math.floor(K / NX / NX) - 2; if (y * gap + lo[1] < a[1] || y * gap + lo[1] > b[1] || x * gap + lo[0] < a[0] || x * gap + lo[0] > b[0] || z * gap + lo[2] < a[2] || z * gap + lo[2] > b[2] || ++n % 5) continue; let dirs = 0; for (const d of [NX * NX, -NX * NX, 1, -1]) for (let q = 1; q < reach; q++) { const c = cells.get(K + d * q); if (c !== undefined && list(c).some(r => (top(r) === t) !== inner)) { dirs++; break; } } if (dirs === 4) hit++; } return hit > 12; }; return side(true) || side(false); };
const sorted = [...groups].filter(([t]) => t !== M);
for (const [t, l] of sorted) { const a = [0, 1, 2].map(k => Math.min(...l.map(q => q.lo[k]))), b = [0, 1, 2].map(k => Math.max(...l.map(q => q.hi[k]))); if (Math.hypot(...b.map((v, k) => v - a[k])) < .016 * size || l.every(q => drawnOn.has(q.name)) || wrapped(t, [a, b])) continue;
  bad.push(`loose piece in "${[...new Set(l.map(q => q.name))].join('", "')}" near (${a.map((v, k) => ((v + b[k]) / 2).toFixed(2))}): it touches nothing. Move it or extend it until it sinks slightly into its neighbor (for objects from "add": change "at").`); }
if (!bad.some(v => /^loose/.test(v))) ok.push('all pieces touch each other');

if (!g.skins && !o.static) bad.push('no skeleton: the character cannot move in a game. Pass --static 1 if it is a prop or statue.'); else if (g.skins) { ok.push(`skeleton with ${g.skins[0].joints.length} bones`); if (skinned < meshes) bad.push(`${meshes - skinned} mesh(es) are not attached to the skeleton.`); }
if (drawn > o.max) warn.push(`${drawn} triangles without contour, more than ${o.max}: build with lower quality or simplify.`); else ok.push(`${drawn} triangles` + (contour ? ` + ${contour} contour` : ''));
const colors = new Set(); for (const m of g.materials || []) colors.add((m.pbrMetallicRoughness?.baseColorFactor || []).map(v => v.toFixed(2)).join()); 
if (meshes - moving > 12) warn.push(`${meshes} separate meshes: merge parts that share a material, every mesh costs a draw call.`);
console.log(`${pos[0]}: ${H.toFixed(2)} high`); if (bad.length) console.log('MUST FIX\n' + bad.map(s => '- ' + s).join('\n')); if (warn.length) console.log('CONSIDER\n' + warn.map(s => '- ' + s).join('\n')); console.log('OK: ' + (ok.join('; ') || '-'));
process.exit(bad.length ? 1 : 0);
