/* Limbs that are not arms or legs: tentacles, fish and snake tails, extra arms, antennae, trunks. A tube along points with its own chain of bones.
 *
 *   { name: 'tail', on: 'hips', points: [[0, 3.9, 0], [0, 2, .1], [0, .3, -.4], [0, .15, -1.6]], size: [.45, .3, .12, .05], color: '#3a7a8c' }
 *
 * points  through the middle of the limb, in the units and axes of the figure. The first point lies INSIDE the body, or a gap shows
 * size    half thickness: one number, or a list spread evenly from root to tip. An entry may be [half width, half depth]; in the figure builders the first one may be 'body': as wide as the trunk there
 * around  that many copies in a circle around the vertical axis; describe one as if it pointed to the front (+z). vary: 0..1 makes them unequal.
 *         turn: degrees the circle is rotated; default half a step, so no copy points straight at the viewer and looks like a leg
 * mirror  true: a second one on the other side
 * curl    { turns, size, dir: 'up' | 'down' | 'side' } rolls up the tip behind the last point; size = radius of the first turn
 * bones   how many (default 5). They are called name1.1, name1.2 ... and hang on `on`
 * color, tip (color at the end, blended), cap { color, from: .9 } (hoof, sock, nail: clean border), belly (color of the lower side), bands { color, n }
 * suckers { color, size, rows: 2, from: .08 } raised cups on the lower side (toward the body axis at the root, toward the ground further out)
 * fin     { width, length, color, notch: .35 } a flat fluke at the end
 * ground  the limb never sinks below y = 0, so points for a part that lies on the ground can simply have y = 0. false switches this off
 *
 * limb(spec) -> [{ name, mesh, t, cups: { mesh, t } or null, bones, on }]; skin(piece, list of all bones, piece.t) -> weights by position along the limb, so nothing bleeds into other parts;
 * sway(pieces) -> a looping clip that lets them move gently. */
const K = require('../scripts/sdfkit.js'), { quat } = require('./poses.js');
const { mix, smooth, clamp, add, vsub, dot, cross, norm, rgb, lerp3 } = K;
const { sin, cos, PI, max, min, hypot, abs, sqrt } = Math;

const KEYS = ['name', 'on', 'points', 'size', 'around', 'turn', 'vary', 'mirror', 'curl', 'bones', 'color', 'tip', 'cap', 'ground', 'belly', 'bands', 'suckers', 'fin', 'metal'];
const sizeAt = (size, t) => { const l = (Array.isArray(size) ? size : [size]).map(v => Array.isArray(v) ? v : [v, v]), s = clamp(t) * (l.length - 1), i = min(Math.floor(s), max(0, l.length - 2)), a = l[i], b = l[min(i + 1, l.length - 1)]; return [0, 1].map(k => mix(a[k], b[k], smooth(0, 1, s - i) * .5 + (s - i) * .5)); };

function check(L, i) {
  const where = `limbs[${i}]`; for (const k of Object.keys(L)) if (!KEYS.includes(k)) throw new Error(`${where}: "${k}" does not exist. Available: ${KEYS.join(', ')}`);
  if (!Array.isArray(L.points) || L.points.length < 2 || L.points.some(p => !Array.isArray(p) || p.length !== 3 || p.some(v => !isFinite(v)))) throw new Error(`${where}: points must be a list of at least two [x, y, z]`);
  if (L.size == null) throw new Error(`${where}: size is missing: half thickness, a number or a list from root to tip`);
  if (!L.color) throw new Error(`${where} needs a color`);
}

// points of a rolled up tip: a spiral that leaves in the direction of the limb
function curled(pts, c) {
  const { turns = 1.25, size = .25, dir = 'up' } = c, e = pts[pts.length - 1], T = norm(vsub(e, pts[pts.length - 2]));
  let N = dir === 'side' ? norm(cross([0, 1, 0], T)) : [0, dir === 'down' ? -1 : 1, 0]; N = norm(add(N, T, -dot(N, T)));
  const o = add(e, N, size), n = max(6, Math.round(turns * 8)), out = pts.slice();
  for (let i = 1; i <= n; i++) { const a = turns * 2 * PI * i / n, r = size * mix(1, .3, i / n); out.push(add(add(o, T, sin(a) * r), N, -cos(a) * r)); }
  return out;
}

function one(L, name, pts, fit, quality = 1) { // fit(y) -> [half width, half depth, z] of the trunk at that height, for a limb that continues it
  if (L.curl) pts = curled(pts, L.curl);
  // resample by length, so rings, bones and suckers are evenly spread whatever the points are
  const c = K.curve(pts), S = 200, raw = Array.from({ length: S + 1 }, (_, i) => c(i / S)), len = [0]; for (let i = 1; i <= S; i++) len.push(len[i - 1] + hypot(...vsub(raw[i], raw[i - 1])));
  const full = len[S], at = t => { const d = clamp(t) * full; let i = 1; while (i < S && len[i] < d) i++; return lerp3(raw[i - 1], raw[i], (d - len[i - 1]) / (len[i] - len[i - 1] || 1)); };
  const cups = L.suckers && { size: .34, rows: 2, from: .08, to: .92, ...L.suckers }, ground = L.ground !== false, flat = !!L.cap, clear = t => { const [w, d] = sizeAt(L.size, t); return max(d, cups ? d * .9 + w * cups.size * .5 : 0); };
  // rings: evenly spaced, closer together at the round tip. A capped limb (hoof) ends flat
  const n0 = clamp(Math.round(full / .085 * quality), 12, 96), M = max(8, Math.round(14 * min(1, quality))), rEnd = flat ? 0 : min(.3, sizeAt(L.size, 1)[1] / full), TS = Array.from({ length: n0 + 1 }, (_, i) => i / n0 * (1 - rEnd)); if (rEnd) for (const a of [.35, .65, .88, 1]) TS.push(1 - rEnd + rEnd * a);
  if (flat) { const c = L.cap.from ?? .9; TS.push(c - 1e-4, c); }
  if (L.bands) { const q = L.bands.n || 8, last = 1 - rEnd - .002; for (let i = 0; i < q; i++) for (const t of [i / q, (i + .4) / q]) if (t > .002 && t < last) TS.push(t - 1e-4, t + 1e-4); } // rings right at each border keep it crisp
  TS.sort((a, b) => a - b); for (let i = TS.length - 1; i > 0; i--) if (TS[i] - TS[i - 1] < 5e-5) TS.splice(i, 1);
  const N = TS.length - 1, P = TS.map(at), dir = () => P.map((_, i) => { let a = i, b = i; while (a > 0 && TS[i] - TS[a] < .3 / n0) a--; while (b < N && TS[b] - TS[i] < .3 / n0) b++; return norm(vsub(P[b], P[a])); });
  if (ground) { const D = dir(); P.forEach((p, i) => { const c = clear(TS[i]) * sqrt(max(0, 1 - D[i][1] ** 2)), k = .22 * (1 - abs(D[i][1])), e = p[1] - c; p[1] = c + (k > .01 ? (e + sqrt(e * e + k * k * (e < k ? 1 : (k / e) ** 2))) / 2 : max(e, 0)); }); } // comes to rest on the ground in a curve, without a kink
  const sizes = TS.map((t, i) => { let [w, d] = sizeAt(L.size, t); if (fit) { const f = fit(P[i][1]); if (f) { const q = clamp((t - .0) * 12); w = max(w * q, f[0]); d = max(d * q, f[1]); P[i] = [P[i][0], P[i][1], mix(P[i][2], f[2], smooth(3.3, 3.9, P[i][1]))]; } } const u = rEnd ? max(0, (t - 1 + rEnd) / rEnd) : 0, e = max(.12, sqrt(1 - u * u)); return [w * e, d * e]; }), T = dir();
  if (fit) for (let i = 1; i <= N; i++) { const l = .24 * hypot(...vsub(P[i], P[i - 1])); if (P[i - 1][1] < 4.1) for (const k of [0, 1]) sizes[i][k] = max(sizes[i][k], sizes[i - 1][k] - l); } // below the widest place of the hips it narrows gently, without a step
  // lower side: away from where the limb leads (front, if it continues the trunk), for level limbs simply down. Carried along without twisting, and turned to the ground wherever the limb lies on it
  const lead = vsub(P[N], P[0]); let U = fit ? [0, 0, 1] : abs(T[1][1]) < .5 ? [0, -1, 0] : hypot(lead[0], lead[2]) > .05 ? [-lead[0], 0, -lead[2]] : [0, 0, 1];
  const F = T.map((t, i) => { if (ground && P[i][1] < clear(TS[i]) + .1) U = add(U, [0, -1, 0], .3); U = norm(add(U, t, -dot(U, t))); return { U, S: norm(cross(t, U)) }; });
  const base = rgb(L.color), tip = L.tip ? rgb(L.tip) : base, belly = L.belly && rgb(L.belly), pos = [], col = [], idx = [], ts = [];
  for (let i = 0; i <= N; i++) { const t = TS[i], [w, d] = sizes[i], { U: u, S: s } = F[i];
    for (let j = 0; j < M; j++) { const a = 2 * PI * j / M, x = sin(a), y = cos(a); // y = 1: lower side
      pos.push(...add(add(P[i], s, x * w), u, y * d)); ts.push(t);
      let k = lerp3(base, tip, smooth(.25, 1, t)); if (L.bands && ((t * (L.bands.n || 8) + 50) % 1) < .4) k = lerp3(k, rgb(L.bands.color), .85); if (belly && y > .6) k = belly; if (L.cap && t >= (L.cap.from ?? .9)) k = rgb(L.cap.color); col.push(...k); } }
  const quad = (a, b, c2, d) => idx.push(a, b, c2, a, c2, d);
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; quad(a, b, b + M, a + M); }
  for (const [i, f] of [[0, 1], [N, 0]]) { const o = pos.length / 3; pos.push(...P[i]); col.push(...(f ? base : col.slice(3 * N * M, 3 * N * M + 3))); ts.push(TS[i]); for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; f ? idx.push(o, b, a) : idx.push(o, a, b); } }
  // which way do the triangles face? turn them outward if needed
  { const m = (N >> 1) * M, g = k => pos.slice(3 * k, 3 * k + 3), n = cross(vsub(g(m + 1), g(m)), vsub(g(m + M), g(m))); if (dot(n, vsub(g(m), P[N >> 1])) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; }
  if (ground) for (let i = 1; i < pos.length; i += 3) pos[i] = max(pos[i], 0);
  const meshes = [{ pos, nor: K.vertexNormals(pos, idx), col, idx }], tt = [ts], cupM = [], cupT = [];
  if (cups) { const q = cups, k = rgb(q.color || '#f3d9e4'), dark = k.map(v => v * .72), G = 7, prof = [[1.0, -.5], [1.04, .4], [.62, .45], [0, .05]]; // cup: rim and hollow
    let d = q.from * full; while (d < q.to * full) { const t = d / full, j0 = max(0, TS.findIndex(v => v >= t) - 1), f0 = clamp((t - TS[j0]) / (TS[j0 + 1] - TS[j0] || 1)), i = f0 < .5 ? j0 : j0 + 1, [w, th] = lerp3([...sizes[j0], 0], [...sizes[j0 + 1], 0], f0), r = max(.014, w * q.size), { U: u, S: s } = F[i], p = lerp3(P[j0], P[j0 + 1], f0), Tn = T[i];
      for (let e = 0; e < q.rows; e++) { const side = q.rows === 1 ? 0 : (e / (q.rows - 1) - .5) * 1.15, O = norm(add(add([0, 0, 0], u, cos(side) / th), s, sin(side) / w)), o = add(add(p, s, sin(side) * w), u, cos(side) * th), A = norm(cross(O, Tn)), B = cross(O, A), v = [], vc = [], vi = [];
        prof.forEach(([a, h], y) => { for (let j = 0; j < G; j++) { const f = 2 * PI * j / G; v.push(...add(add(add(o, A, cos(f) * r * a), B, sin(f) * r * a), O, h * r)); vc.push(...(y > 2 ? dark : k)); if (ground) v[v.length - 2] = max(v[v.length - 2], 0); } });
        for (let y = 0; y < prof.length - 1; y++) for (let j = 0; j < G; j++) { const a = y * G + j, b = y * G + (j + 1) % G; vi.push(a, b, b + G, a, b + G, a + G); }
        { const g = z => v.slice(3 * z, 3 * z + 3), n = cross(vsub(g(1), g(0)), vsub(g(G), g(0))); if (dot(n, vsub(g(0), o)) < 0) for (let z = 0; z < vi.length; z += 3) [vi[z + 1], vi[z + 2]] = [vi[z + 2], vi[z + 1]]; }
        cupM.push({ pos: v, nor: K.vertexNormals(v, vi), col: vc, idx: vi }); cupT.push(...Array(v.length / 3).fill(t)); }
      d += r * 2.5; } }
  if (L.fin) { const f = { width: .7, length: .6, notch: .35, ...L.fin }, k = rgb(f.color || L.tip || L.color), e = P[N], t = T[N], s = abs(F[N].S[0]) > .3 ? F[N].S : norm(cross(t, [0, 1, 0])), n = norm(cross(s, t)), th = max(.015, sizeAt(L.size, 1)[1] * .5); // two lobes with a notch between them
    const rows = 9, W = 13, v = [], vc = [], vi = []; for (const side of [1, -1]) { const o = v.length / 3; for (let a = 0; a <= rows; a++) for (let b = 0; b < W; b++) { const y = a / rows, x = b / (W - 1) * 2 - 1, reach = f.length * mix(1 - f.notch, 1, abs(x) ** .8) * (1 - .25 * abs(x) ** 3), wide = mix(sizeAt(L.size, 1)[0], f.width, sin(y * PI / 2) ** .8), thin = th * (1 - .85 * y) * (1 - .6 * abs(x)); v.push(...add(add(add(e, t, y * reach - .06), s, x * wide), n, side * thin)); vc.push(...lerp3(k, k.map(c2 => min(1, c2 * 1.25 + .06)), y)); if (ground) v[v.length - 2] = max(v[v.length - 2], .008); }
      for (let a = 0; a < rows; a++) for (let b = 0; b < W - 1; b++) { const p = o + a * W + b; side > 0 ? vi.push(p, p + 1, p + W + 1, p, p + W + 1, p + W) : vi.push(p, p + W + 1, p + 1, p, p + W, p + W + 1); } }
    const m = { pos: v, nor: K.vertexNormals(v, vi), col: vc, idx: vi }; { const g = z => v.slice(3 * z, 3 * z + 3), q = cross(vsub(g(1), g(0)), vsub(g(W), g(0))); if (dot(q, n) < 0) for (let z = 0; z < vi.length; z += 3) [vi[z + 1], vi[z + 2]] = [vi[z + 2], vi[z + 1]]; m.nor = K.vertexNormals(v, vi); }
    meshes.push(m); tt.push(Array(v.length / 3).fill(1)); }
  const B = L.bones || 5, bones = Array.from({ length: B }, (_, i) => ({ name: `${name}.${i + 1}`, parent: i ? `${name}.${i}` : L.on || 'hips', head: at(i / B), tail: at((i + 1) / B), r: .1, limb: true }));
  return { name, mesh: K.merge(meshes), t: tt.flat(), cups: cupM.length ? { mesh: K.merge(cupM), t: cupT } : null, bones, on: L.on || 'hips', metal: L.metal };
}

function limb(L, i = 0, fit, quality = 1) {
  check(L, i); const name = L.name || 'limb' + (i + 1), n = L.around || 1, out = [];
  if (n === 1 && !L.mirror) return [one(L, name + '1', L.points, fit, quality)];
  for (let k = 0; k < n; k++) { const a = 2 * PI * k / n + (L.turn != null ? L.turn * PI / 180 : n > 1 ? PI / n : 0), v = L.vary ?? (n > 1 ? .35 : 0), h = z => (K.hash(k, z) - .5) * v, turn = h(1) * PI / n, c = cos(a + turn), s = sin(a + turn), far = 1 + h(2) * .5, last = L.points.length - 1;
    out.push(one({ ...L, ...(L.curl && { curl: { ...L.curl, turns: (L.curl.turns ?? 1.25) * (1 + h(3) * .6), size: (L.curl.size ?? .25) * (1 + h(4) * .5) } }) }, name + (out.length + 1), L.points.map((p, j) => { const g = mix(1, far, j / last), x = p[0] * g, z = p[2] * g; return [x * c + z * s, p[1], -x * s + z * c]; }), null, quality)); }
  if (L.mirror) out.push(one(L, name + (out.length + 1), L.points.map(p => [-p[0], p[1], p[2]]), null, quality));
  return out;
}

// weights from the position along the limb: between two neighboring bones, and at the root a little of the parent
function skin(piece, bones, list = piece.t) {
  const at = n => { const i = bones.findIndex(b => b.name === n); if (i < 0) throw new Error(`limb ${piece.name}: no bone "${n}"`); return i; }, own = piece.bones.map(b => at(b.name)), par = at(piece.on), B = own.length, joints = [], weights = [];
  for (const t of list) { const s = clamp(t) * B, i = min(B - 1, Math.floor(s)), f = s - i, prev = i ? own[i - 1] : par, next = own[min(B - 1, i + 1)], a = f < .5 ? .5 - f : 0, b = f > .5 && i < B - 1 ? f - .5 : 0; joints.push(own[i], prev, next, 0); weights.push(1 - a - b, a, b, 0); }
  return { joints, weights };
}

// two seconds, starts and ends in the built pose
function sway(pieces, deg = 5) {
  const times = [0, .25, .5, .75, 1, 1.25, 1.5, 1.75, 2];
  return { name: 'limbs|sway', tracks: pieces.flatMap((p, k) => p.bones.slice(1).map((b, i) => ({ bone: b.name, times, values: times.flatMap(t => { const w = sin(PI * t + i * .7 + k * 1.3) - sin(i * .7 + k * 1.3), g = deg * (.4 + .6 * (i + 1) / p.bones.length); return quat(w * g * .5, w * g, 0); }) }))) };
}
module.exports = { limb, skin, sway, KEYS };
