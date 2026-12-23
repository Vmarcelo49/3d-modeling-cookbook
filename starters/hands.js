/* Hands for every style: one shape, a skeleton of three bones per finger, a library of named poses, and clips for the engine.
 *
 *   hands: 'fist'                              both hands built in that pose
 *   hands: { L: 'open', R: 'point' }           one pose per hand
 *   hands: { R: { pose: 'fist', index: 0 } }   a pose with single fingers changed: 0 = straight, 1 = closed
 *
 * Every rigged character also carries each pose as an animation clip that moves finger bones only: "hand.L|fist", "hand.R|point" ...
 * Hand space: 1 = wrist to middle fingertip. +y fingers, +z back of the hand, +x thumb side. */
const K = require('../scripts/sdfkit.js');
const { clamp, mix, smooth, add, vsub, dot, cross, norm, ell, cap, uni, loft } = K;
const { hypot, sin, cos, PI, max, min, abs } = Math;
const NAMES = ['thumb', 'index', 'middle', 'ring', 'little'], rad = v => v * PI / 180;

// ---------- shape in the rest position: slightly curled, never flat ----------
const FINGERS = [ // knuckle x, y ; length from the knuckle ; radius ; spread (deg) ; curl
  [.13, .475, .455, .046, 7.5, .8], [.039, .49, .51, .048, 1.5, 1], [-.053, .47, .475, .045, -5, 1.2], [-.138, .425, .375, .039, -12, 1.45]];
const THUMB = [[.085, .1, -.045], [.2, .265, -.075], [.268, .41, -.09], [.306, .505, -.095]], THUMB_R = [.068, .054, .05, .04];
const rest = FINGERS.map(([x, y, L, r, sp, cu]) => { // joints and segment directions of one finger
  let p = [x, y, .004], a = 9 * cu; const s = rad(sp), seg = [];
  [.46, .3, .24].forEach((q, i) => { const A = rad(a), d = [sin(s) * cos(A), cos(s) * cos(A), -sin(A)], e = add(p, d, L * q - (i === 2 ? r * .8 : 0)); seg.push({ a: p, b: e, d, r }); p = e; a += [17, 12, 0][i] * cu; });
  return { seg, r, angles: [9 * cu, 17 * cu, 12 * cu], spread: sp, axis: [-cos(s), sin(s), 0] }; // axis: turning around it closes the finger
});
function makeHand(slim = 1) {
  const palm = loft({ a: [0, 0, 0], b: [0, 1, 0], side: [1, 0, 0], rings: [
    { t: -.08, w: .145, f: .095, k: .1 }, { t: .03, w: .15, f: .088, k: .1 }, { t: .15, w: .172, f: .075, k: .1 }, { t: .32, w: .196, f: .064, k: .085, n: 2.5 },
    { t: .45, w: .192, f: .05, k: .066, n: 2.6, x: -.004 }, { t: .5, w: .165, f: .032, k: .05, n: 2.4 }] });
  const parts = rest.map(({ seg, r }) => seg.map(({ a, b, d }, i) => [a, b, r * slim * [1.03, .95, .9][i], r * slim * [.95, .9, .8][i], d]));
  return (x, y, z) => {
    x /= slim; let d = palm(x, y, z);
    d = uni(d, ell(x, y, z, .105, .17, -.06, .075, .14, .055), .05);   // thumb pad
    d = uni(d, ell(x, y, z, -.115, .2, -.045, .055, .17, .05), .05);   // little finger pad
    let fg = 1e9;
    for (const seg of parts) {
      let e = 1e9;
      seg.forEach(([a, b, r1, r2], i) => { e = uni(e, cap(x, y, z, ...a, ...b, r1, r2), .008); if (i) e = uni(e, hypot(x - a[0], y - a[1], z - a[2] - r1 * .16) - r1 * .96, .012); });
      const [a, b, , r2, n] = seg[2], u = norm(cross([1, 0, 0], n)), q = vsub([x, y, z], add(add(b, n, -r2 * .05), u, r2 * .78)); // nail
      e = uni(e, ell(q[0], dot(q, n), dot(q, u), 0, 0, 0, r2 * .7, r2 * .85, r2 * .24), .004);
      e = uni(e, hypot(x - seg[0][0][0], y - seg[0][0][1] + .01, z - .008) - .043, .05); // knuckle
      fg = min(fg, e);
    }
    d = uni(d, fg, .04);
    let t = cap(x, y, z, ...THUMB[0], ...THUMB[1], THUMB_R[0], THUMB_R[1]);
    for (const i of [1, 2]) t = uni(t, cap(x, y, z, ...THUMB[i], ...THUMB[i + 1], THUMB_R[i], THUMB_R[i + 1]), .02);
    return uni(d, t, .045) * .95;
  };
}

// ---------- poses ----------
/* A finger is [knuckle, middle joint, end joint] in degrees of bend, 0 = in line; spread turns it sideways, + toward the thumb.
 * thumb: the points its three bones reach for (hand space), so it can be placed where it is seen: beside, across, up. */
const STRAIGHT = [2, 4, 3], CLOSED = [93, 121, 68], GRIP = [62, 72, 48], F = (index, middle = index, ring = middle, little = ring) => ({ index, middle, ring, little });
const TH = { // thumb positions
  rest: THUMB.slice(1), out: [[.23, .24, -.065], [.33, .37, -.08], [.4, .46, -.09]], beside: [[.21, .26, -.06], [.245, .42, -.06], [.245, .53, -.055]], wide: [[.262, .193, -.065], [.39, .29, -.07], [.475, .365, -.07]],
  across: [[.185, .2, -.165], [.13, .325, -.235], [.02, .37, -.25]], far: [[.15, .22, -.17], [.06, .325, -.235], [-.045, .355, -.245]], little: [[.14, .22, -.175], [.02, .3, -.235], [-.085, .33, -.225]], palm: [[.17, .23, -.17], [.05, .33, -.175], [-.055, .37, -.145]],
  up: [[.24, .22, -.085], [.395, .255, -.085], [.51, .27, -.075]], wrap: [[.2, .21, -.18], [.175, .305, -.3], [.09, .37, -.345]], tip: [[.17, .23, -.16], [.185, .34, -.275], [.14, .425, -.335]], hook: [[.225, .22, -.13], [.28, .35, -.21], [.265, .42, -.3]] };
const POSES = {
  relaxed: {},
  open: { ...F(STRAIGHT), thumb: TH.out, spread: [6, 1, -4, -10] },
  flat: { ...F([0, 2, 2]), thumb: TH.beside, spread: [1.5, .5, -.5, -1.5] },
  splay: { ...F([-4, 2, 2]), thumb: TH.wide, spread: [16, 4, -9, -22] },
  fist: { ...F(CLOSED), thumb: TH.across, spread: [0, 0, 0, 0] },
  grip: { ...F(GRIP, GRIP, [66, 74, 46], [72, 76, 44]), thumb: TH.wrap, spread: [2, 0, -1, -2] },
  point: { ...F(STRAIGHT, CLOSED), thumb: TH.far, spread: [0, 0, 0, 0] },
  peace: { ...F(STRAIGHT, STRAIGHT, CLOSED), thumb: TH.far, spread: [12, -8, 0, 0] },
  three: { ...F(STRAIGHT, STRAIGHT, STRAIGHT, CLOSED), thumb: TH.little, spread: [10, 0, -10, 0] },
  four: { ...F(STRAIGHT), thumb: TH.palm, spread: [8, 2, -4, -11] },
  'thumb-up': { ...F(CLOSED), thumb: TH.up, spread: [0, 0, 0, 0] },
  ok: { ...F([48, 62, 34], [14, 18, 10], [8, 12, 8], [4, 8, 6]), thumb: TH.tip, spread: [2, 0, -6, -14] },
  pinch: { ...F([48, 62, 34], [58, 66, 36], [66, 72, 40], [72, 74, 42]), thumb: TH.tip, spread: [2, 0, -2, -4] },
  rock: { ...F(STRAIGHT, CLOSED, CLOSED, STRAIGHT), thumb: TH.far, spread: [5, 0, 0, -10] },
  call: { ...F(CLOSED, CLOSED, CLOSED, STRAIGHT), thumb: TH.wide, spread: [0, 0, 0, -14] },
  claw: { ...F([-2, 62, 44]), thumb: TH.hook, spread: [10, 3, -5, -14] },
};
const POSE_NAMES = Object.keys(POSES);
/* pose: a name, or { pose: 'fist', index: 0, thumb: .5 } where 0 = straight and 1 = closed for single fingers.
 * Returns the bend of every joint relative to the rest shape. */
function readPose(pose = 'relaxed', where = 'hands') {
  const o = typeof pose === 'string' ? { pose } : pose, { pose: name = 'relaxed', ...own } = o, p = POSES[name];
  if (!p) throw new Error(`${where}: pose "${name}" does not exist. Available: ${POSE_NAMES.join(', ')}. Single fingers: { pose: 'fist', index: 0 }`);
  const open = POSES.open, shut = POSES.fist, r = { thumb: p.thumb || TH.rest };
  for (const [i, n] of NAMES.slice(1).entries()) { const q = p[n]; r[n] = { bend: q ? q.map((v, k) => v - rest[i].angles[k]) : [0, 0, 0], spread: p.spread ? p.spread[i] - rest[i].spread : 0 }; }
  for (const [k, v] of Object.entries(own)) {
    if (!NAMES.includes(k)) throw new Error(`${where}: "${k}" is not a finger. Available: ${NAMES.join(', ')}`);
    if (typeof v !== 'number' || v < 0 || v > 1) throw new Error(`${where}.${k} must be a number from 0 (straight) to 1 (closed), got ${JSON.stringify(v)}`);
    if (k === 'thumb') r.thumb = open.thumb.map((a, j) => K.lerp3(a, shut.thumb[j], v));
    else { const i = NAMES.indexOf(k) - 1; r[k] = { bend: [0, 1, 2].map(j => mix(open[k][j], shut[k][j], v) - rest[i].angles[j]), spread: mix(open.spread[i], shut.spread[i], v) - rest[i].spread }; }
  }
  return r;
}

// ---------- small quaternion set: [x, y, z, w] ----------
const Q = {
  axis: (a, deg) => { const n = norm(a), h = rad(deg) / 2, s = sin(h); return [n[0] * s, n[1] * s, n[2] * s, cos(h)]; },
  mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  inv: q => [-q[0], -q[1], -q[2], q[3]],
  rot: (q, v) => { const u = [q[0], q[1], q[2]], t = cross(u, v).map(e => e * 2); return add(add(v, t, q[3]), cross(u, t)); },
};
// shortest turn that takes direction a to direction b
const between = (a, b) => { const u = norm(a), v = norm(b), c = cross(u, v), w = 1 + dot(u, v), l = hypot(...c, w) || 1; return [c[0] / l, c[1] / l, c[2] / l, w / l]; };
/* turns of the 15 joints in hand space, each relative to its parent, for a pose */
function turns(pose) {
  const p = pose.thumb && pose.index && pose.index.bend ? pose : readPose(pose), t = [THUMB[0], ...p.thumb], th = []; let q = [0, 0, 0, 1];
  for (let i = 0; i < 3; i++) { const l = between(vsub(THUMB[i + 1], THUMB[i]), Q.rot(Q.inv(q), vsub(t[i + 1], t[i]))); th.push(l); q = Q.mul(q, l); }
  return [th,
    ...rest.map((f, i) => { const { bend, spread } = p[NAMES[i + 1]]; return [Q.mul(Q.axis([0, 0, 1], -spread), Q.axis(f.axis, bend[0])), Q.axis(f.axis, bend[1]), Q.axis(f.axis, bend[2])]; })];
}
const chain = slim => [THUMB, ...rest.map(f => [...f.seg.map(s => s.a), add(f.seg[2].b, f.seg[2].d, f.r * .8)])].map(c => c.map(p => [p[0] * slim, p[1], p[2]]));

/* a hand placed on an arm. frame: { o: wrist, X, Y, Z: axes, s: size, side: 'L' | 'R', slim } with the axes of the LEFT hand; the right one is mirrored */
function handRig({ o, X, Y, Z, s, slim = 1 }, side) {
  const flip = side === 'R' ? v => [-v[0], v[1], v[2]] : v => v, out = p => flip(add(add(add(o, X, p[0] * s), Y, p[1] * s), Z, p[2] * s));
  const back = p => { const q = vsub(flip(p), o); return [dot(q, X) / s, dot(q, Y) / s, dot(q, Z) / s]; };
  const dir = v => add(add(X.map(e => e * v[0]), Y, v[1]), Z, v[2]), C = chain(slim);
  const world = q => { const a = dir(q.slice(0, 3)); return side === 'R' ? [a[0], -a[1], -a[2], q[3]] : [...a, q[3]]; }; // a mirrored turn keeps its x part and swaps the others
  const names = NAMES.flatMap(n => [1, 2, 3].map(i => `${n}${i}.${side}`));
  // posed joints: every finger as a chain that starts at the hand
  const solve = pose => { const T = turns(pose); return C.map((c, f) => { let q = [0, 0, 0, 1], p = c[0]; const at = [out(p)], all = []; for (let i = 0; i < 3; i++) { q = Q.mul(q, T[f][i]); all.push(world(q)); p = add(p, Q.rot(q, vsub(c[i + 1], c[i]))); at.push(out(p)); } return { at, q: all }; }); };
  const base = solve('relaxed');
  const bones = pose => solve(pose).flatMap((c, f) => [0, 1, 2].map(i => ({ name: `${NAMES[f]}${i + 1}.${side}`, parent: i ? `${NAMES[f]}${i}.${side}` : 'hand.' + side, head: c.at[i], tail: c.at[i + 1], r: (f ? rest[f - 1].r : .05) * s, finger: true })));
  /* how much each finger bone holds a point of the rest shape: [[name, weight], ...]; what is missing to 1 belongs to the hand */
  const hold = p => {
    const v = back(p); if (v[1] < .02 || v[1] > 1.25 || hypot(v[0], v[2]) > .6) return [];
    let bf = -1, bd = 1e9, second = 1e9, bs = 0; const L = [];
    C.forEach((c, f) => { let run = 0, d = 1e9, at = 0; const len = []; for (let i = 0; i < 3; i++) { const a = c[i], e = vsub(c[i + 1], a), l = hypot(...e), t = dot(vsub(v, a), e) / (l * l), k = clamp(t, i ? 0 : -1, i === 2 ? 1.2 : 1), q = hypot(...vsub(v, add(a, e, k))) - (f ? rest[f - 1].r : THUMB_R[i]); if (q < d) { d = q; at = run + k * l; } run += l; len.push(run); } L.push(len); if (d < bd) { second = bd; bd = d; bf = f; bs = at; } else second = min(second, d); });
    const r = bf ? rest[bf - 1].r : .055, j = [0, L[bf][0], L[bf][1]], w = bf ? .85 * r : 1.05 * r;
    // the first joint of a finger lies inside the palm: the bend starts there and is complete just above the webbing
    const s0 = bf ? smooth(-.7 * r, 1.25 * r, bs) : smooth(-.2 * r, 1.9 * r, bs) * smooth(1.5 * r, .1 * r, bd), s1 = smooth(j[1] - w, j[1] + w, bs), s2 = smooth(j[2] - w, j[2] + w, bs);
    const n = NAMES[bf], a = [[1, s0 * (1 - s1)], [2, s0 * s1 * (1 - s2)], [3, s0 * s1 * s2]]; return a.filter(e => e[1] > 1e-3).map(([i, e]) => [`${n}${i}.${side}`, e]);
  };
  // turns of each bone that lead from the built pose to another one
  const clip = (from, to) => { const A = solve(from), B = solve(to); return A.flatMap((c, f) => { const d = c.q.map((q, i) => Q.mul(B[f].q[i], Q.inv(q))); return d.map((q, i) => ({ bone: `${NAMES[f]}${i + 1}.${side}`, turn: i ? Q.mul(Q.inv(d[i - 1]), q) : q })); }); };
  /* bake: move a mesh from the rest shape into a pose, with its weights { joints, weights } and the names of the bones */
  const bake = (m, skin, list, pose) => {
    const S = solve(pose), mv = new Map(); S.forEach((c, f) => c.q.forEach((q, i) => mv.set(`${NAMES[f]}${i + 1}.${side}`, [q, base[f].at[i], c.at[i], base[f].q[i]])));
    const T = list.map(b => mv.get(b.name)), pos = m.pos.slice(), nor = m.nor.slice(); let hit = false;
    for (let i = 0; i < pos.length / 3; i++) { let any = false; for (let k = 0; k < 4; k++) if (skin.weights[4 * i + k] > 0 && T[skin.joints[4 * i + k]]) any = true; if (!any) continue; hit = true;
      const p = m.pos.slice(3 * i, 3 * i + 3), n = m.nor.slice(3 * i, 3 * i + 3); let P = [0, 0, 0], N = [0, 0, 0];
      for (let k = 0; k < 4; k++) { const w = skin.weights[4 * i + k]; if (!w) continue; const t = T[skin.joints[4 * i + k]]; if (!t) { P = add(P, p, w); N = add(N, n, w); continue; } P = add(P, add(Q.rot(t[0], vsub(p, t[1])), t[2]), w); N = add(N, Q.rot(t[0], n), w); }
      N = norm(N); for (let k = 0; k < 3; k++) { pos[3 * i + k] = P[k]; nor[3 * i + k] = N[k]; } }
    return hit ? { ...m, pos, nor } : m;
  };
  return { side, names, bones, hold, bake, clip, solve };
}

/* finger weights on top of an existing binding: whatever hung on the hand bone is shared with the fingers it lies on */
function addFingers(m, skin, bones, rigs) {
  const at = new Map(bones.map((b, i) => [b.name, i])), J = skin.joints, W = skin.weights;
  for (let i = 0; i < m.pos.length / 3; i++) {
    const p = [m.pos[3 * i], m.pos[3 * i + 1], m.pos[3 * i + 2]], rig = rigs.find(r => (r.side === 'L') === p[0] > 0), h = rig && at.get('hand.' + rig.side); if (h == null) continue;
    let k = -1; for (let q = 0; q < 4; q++) if (J[4 * i + q] === h && W[4 * i + q] > .02) k = q; if (k < 0) continue;
    const f = rig.hold(p); if (!f.length) continue; const own = W[4 * i + k], sum = f.reduce((a, e) => a + e[1], 0);
    const l = [[h, own * (1 - sum)], ...f.map(([n, w]) => [at.get(n), w * own])]; for (let q = 0; q < 4; q++) if (q !== k && W[4 * i + q] > 0) l.push([J[4 * i + q], W[4 * i + q]]);
    l.sort((a, b) => b[1] - a[1]); l.length = min(4, l.length); while (l.length < 4) l.push([0, 0]); const t = l.reduce((a, e) => a + e[1], 0) || 1; l.forEach(([j, w], q) => { J[4 * i + q] = j; W[4 * i + q] = w / t; });
  }
  return skin;
}
// { L, R } from what the user wrote; hold: 'R' closes that hand around a handle unless a pose is given
function readHands(hands, hold) {
  const h = typeof hands === 'string' || (hands && !('L' in hands) && !('R' in hands)) ? { L: hands, R: hands } : { ...hands };
  for (const k of Object.keys(h)) if (!/^[LR]$/.test(k)) throw new Error(`hands: use 'fist', or { L: 'open', R: 'point' }, got key "${k}"`);
  const out = {}; for (const s of ['L', 'R']) { out[s] = h[s] || (hold === 'both' || hold === s ? 'grip' : 'relaxed'); readPose(out[s], 'hands.' + s); } return out;
}
/* clips for the file: one per pose and hand, finger bones only. Two equal keys, so an engine can hold it or fade to it.
 * "grab" is a movement: opens, reaches, closes around a handle. */
function handClips(rigs, built, names = POSE_NAMES) {
  const out = []; for (const r of rigs) { const from = built[r.side], key = (list, times) => list[0].map((t, i) => ({ bone: t.bone, times, values: list.flatMap(l => l[i].turn) }));
    for (const n of names) { const c = r.clip(from, n); out.push({ name: `hand.${r.side}|${n}`, tracks: key([c, c], [0, .1]) }); }
    out.push({ name: `hand.${r.side}|grab`, tracks: key(['relaxed', 'open', 'open', 'grip'].map(n => r.clip(from, n)), [0, .16, .26, .42]) }); }
  return out;
}
module.exports = { makeHand, handRig, addFingers, readHands, readPose, handClips, POSES, POSE_NAMES, NAMES, Q };
