/* Hair and cloth that swing: own chains of bones for long hair, ponytails, skirts, capes and hanging panels, ready for the spring bones of an engine,
 * and their movement calculated into every clip of moves.js, so it also works without physics.
 *   swing: { hair: 1, cloth: 1, breeze: 1 }        in the character file; 0 stiff ... 2 very loose. swing: false = no extra bones
 * Bones: hair1.C hair2.C ... hair1.L hair1.R | ponytail1.C, twintail1.L | skirt-front1.L skirt-side1.L skirt-back1.L ... | cape1.L cape1.C cape1.R | panel1.a. Number 1 is at the root.
 * Below its first joint the cloth follows only its chains. Animations made elsewhere know nothing of them: connect spring bones with capsules on the legs, or build with swing: false, then skirts follow the thighs.
 * Inside: attach() finds the hanging part of a mesh, lays chains through it and mixes the weights; simulate() lets the chains swing on springs around the moving body, pushed out by round capsules. */
const K = require('../scripts/sdfkit.js'), { Q } = require('./hands.js');
const { add, vsub, dot, cross, norm, clamp, mix, smooth, lerp3 } = K, { sin, cos, PI, max, min, abs, hypot, exp, round, atan2, floor } = Math;
const SET = { hair: 1, cloth: 1, breeze: 1 };
function settings(s) {
  if (s === false) return null; const o = { ...SET, ...(s || {}) }; for (const [k, v] of Object.entries(o)) { if (!(k in SET)) throw new Error(`swing: "${k}" is unknown. Use ${Object.keys(SET).join(', ')} or swing: false`); if (!(v >= 0 && v <= 2)) throw new Error(`swing.${k} must be 0 (stiff) to 2 (very loose)`); } return o;
}
const wrap = a => atan2(sin(a), cos(a)), at3 = (a, i) => [a[3 * i], a[3 * i + 1], a[3 * i + 2]];

/* columns: angle around the body, 0 = front, + = left. from: height where the hanging part begins. n(length): bones per chain */
const KINDS = {
  skirt: { parent: 'hips', free: /^$/, start: .1, n: L => L < .9 ? 1 : L < 2 ? 2 : 3, cols: [['skirt-front', 'L', .5], ['skirt-side', 'L', 1.2], ['skirt-back', 'L', 2.64], ['skirt-back', 'R', -2.64], ['skirt-side', 'R', -1.2], ['skirt-front', 'R', -.5]],
    long: [['skirt-front', 'L', .3], ['skirt-knee', 'L', .85], ['skirt-side', 'L', 1.6], ['skirt-back', 'L', 2.64], ['skirt-back', 'R', -2.64], ['skirt-side', 'R', -1.6], ['skirt-knee', 'R', -.85], ['skirt-front', 'R', -.3]], hz: 2.2, // below the knee: one more chain beside each knee
    hit: /thigh|shin/ },
  cape: { parent: 'chest', free: /arm|hand/, start: .14, n: L => L < 1.2 ? 2 : 3, cols: [['cape', 'L', 2.25], ['cape', 'C', PI], ['cape', 'R', -2.25]], hz: 1.5, hit: /hips|spine|chest|thigh|shin/ },
  panel: { parent: 'hips', free: /^$/, start: .1, n: L => L < .9 ? 1 : L < 1.7 ? 2 : 3, hz: 1.8, hit: /thigh|shin/ },
  hair: { parent: 'head', free: /^$/, start: 0, n: L => clamp(round(L / .6), 2, 4), cols: [['hair', 'L', 2], ['hair', 'C', PI], ['hair', 'R', -2]], hz: 1.7, hit: /chest|spine|hips/, soft: 'hair' },
  tail: { parent: 'head', free: /^$/, start: .16, n: L => clamp(round(L / .55), 2, 4), hz: 1.5, hit: /chest|spine|hips/, soft: 'hair', floor: .2 },
};
const kindOf = p => /^skirt/.test(p.name) ? 'skirt' : /^cape$/.test(p.name) ? 'cape' : /^tails$/.test(p.name) ? 'panel' : null;

/* parts: [{ name, mesh, skin, follow, tails }] in the rest pose with finished weights. Adds bones to `bones` and changes the weights. head: middle of the head, size: height of a head */
function attach(parts, bones, spec, { head, size }) {
  const set = settings(spec), chains = [], id = n => bones.findIndex(b => b.name === n); if (!set) return chains;
  const chain = (K0, name, side, path) => { // path(t) -> point
    const L = hypot(...vsub(path(1), path(K0.start))), n = K0.n(L), pts = Array.from({ length: n + 1 }, (_, i) => path(mix(K0.start, 1, i / n))), own = pts.slice(0, -1).map((p, i) => ({ name: `${name}${i + 1}.${side}`, parent: i ? `${name}${i}.${side}` : K0.parent, head: p, tail: pts[i + 1], r: .1, swing: true }));
    const c = { K: K0, bones: own.map(b => b.name), n, first: bones.length }; bones.push(...own); chains.push(c); return c; };
  // share of each bone of a chain at t along it; the rest stays with the body
  const shares = (c, t) => { const s = (t - c.K.start) / (1 - c.K.start) * c.n, e = .38, w = []; for (let j = 0; j < c.n; j++) w.push(smooth(j - e, j + e, s) - (j < c.n - 1 ? smooth(j + 1 - e, j + 1 + e, s) : 0)); return w; };
  const give = (skin, i, free, list) => { const all = new Map(); let body = 0; for (let k = 0; k < 4; k++) { const j = skin.joints[4 * i + k], w = skin.weights[4 * i + k]; if (w <= 0) continue; if (!free.test(bones[j].name)) body += w; all.set(j, (all.get(j) || 0) + w); }
    const taken = list.reduce((s, [, w]) => s + w, 0); if (taken < 1e-4) return; if (!body) return; for (const [j, w] of all) if (!free.test(bones[j].name)) all.set(j, w * (1 - taken)); for (const [j, w] of list) all.set(j, (all.get(j) || 0) + w * body);
    const top = [...all].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, [, w]) => s + w, 0); for (let k = 0; k < 4; k++) { skin.joints[4 * i + k] = top[k] ? top[k][0] : 0; skin.weights[4 * i + k] = top[k] ? top[k][1] / sum : 0; } };
  // hanging sheet around the body: chains at fixed angles, the points between two of them follow both
  const sheet = (K0, list, y0, y1, pick = () => true) => { const pts = []; for (const p of list) for (let i = 0; i < p.mesh.pos.length / 3; i += 3) { const v = at3(p.mesh.pos, i); if (v[1] <= y0 + .05 && pick(v)) pts.push([v, atan2(v[0], v[2])]); } if (!pts.length) return;
    const cols = (K0.long && y0 - y1 > 2 ? K0.long : K0.cols).map(([name, side, a]) => { const mean = y => { let s = 0, q = [0, 0]; for (const [v, b] of pts) { const w = exp(-((wrap(a - b) / .28) ** 2) - ((y - v[1]) / .12) ** 2) + 1e-30 * exp(-abs(wrap(a - b)) * 4 - abs(y - v[1]) * 4); s += w; q[0] += v[0] * w; q[1] += v[2] * w; } return [q[0] / s, y, q[1] / s]; }; return { a, c: chain(K0, name, side, t => mean(mix(y0, y1, t))) }; }).sort((p, q) => p.a - q.a);
    for (const p of list) for (let i = 0; i < p.mesh.pos.length / 3; i++) { const v = at3(p.mesh.pos, i), t = clamp((y0 - v[1]) / (y0 - y1)); if (v[1] > y0 + .3 || !pick(v)) continue; const b = atan2(v[0], v[2]); let k = cols.findIndex(q => q.a > b), A = cols[(k < 0 ? cols.length : k) - 1] || cols[cols.length - 1], B = cols[k < 0 ? 0 : k], gap = (B.a - A.a + 2 * PI) % (2 * PI), f = smooth(0, 1, ((b - A.a + 2 * PI) % (2 * PI)) / gap);
      give(p.skin, i, K0.free, [...shares(A.c, t).map((w, j) => [A.c.first + j, w * (1 - f)]), ...shares(B.c, t).map((w, j) => [B.c.first + j, w * f])].filter(q => q[1] > 1e-4)); } };
  const box = list => { let lo = 1e9, hi = -1e9; for (const p of list) for (let i = 1; i < p.mesh.pos.length; i += 3) { lo = min(lo, p.mesh.pos[i]); hi = max(hi, p.mesh.pos[i]); } return [lo, hi]; };
  if (set.cloth) for (const kind of ['skirt', 'cape']) { const list = parts.filter(p => kindOf(p) === kind && (!p.follow || p.follow === 'body')); if (!list.length) continue; const [lo, hi] = box(list); if (hi - lo > .45) sheet(KINDS[kind], list, hi, lo); }
  if (set.cloth) parts.filter(p => kindOf(p) === 'panel' && !p.follow).forEach((p, k) => { const [lo, hi] = box([p]); if (hi - lo < .45) return; const K0 = KINDS.panel, n = p.mesh.pos.length / 3, mean = y => { let s = 0, q = [0, 0]; for (let i = 0; i < n; i++) { const v = at3(p.mesh.pos, i), w = exp(-(((y - v[1]) / .1) ** 2)) + 1e-30; s += w; q[0] += v[0] * w; q[1] += v[2] * w; } return [q[0] / s, y, q[1] / s]; };
    const c = chain(K0, 'panel', 'abcdefghijklmnopqrstuvwxyz'[k % 26] + (k > 25 ? floor(k / 26) : ''), t => mean(mix(hi, lo, t))); for (let i = 0; i < n; i++) give(p.skin, i, K0.free, shares(c, clamp((hi - p.mesh.pos[3 * i + 1]) / (hi - lo))).map((w, j) => [c.first + j, w])); });
  // hair: what is tied hangs on its own chain, what falls loose below the chin gets three
  if (set.hair) for (const p of parts.filter(q => q.name === 'hair' && !q.follow)) { const tied = new Set(), groups = new Map(); for (const l of p.tails || []) { const k = l.root.map(v => v.toFixed(2)).join(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(l); for (let i = l.from; i < l.to; i++) tied.add(i); }
    for (const g of groups.values()) { const o = g[0].root, ids = g.flatMap(l => Array.from({ length: l.to - l.from }, (_, i) => l.from + i)), d = ids.map(i => hypot(...vsub(at3(p.mesh.pos, i), o))), far = max(...d); if (far < .7 * size) continue;
      const path = t => { let s = 0, q = [0, 0, 0]; ids.forEach((i, k) => { const w = exp(-(((d[k] / far - t) / .06) ** 2)) + 1e-30; s += w; q = add(q, at3(p.mesh.pos, i), w); }); return q.map(v => v / s); }, c = chain(KINDS.tail, groups.size > 1 ? 'twintail' : 'ponytail', groups.size > 1 ? o[0] > .05 ? 'L' : o[0] < -.05 ? 'R' : 'C' : 'C', path); ids.forEach((i, k) => give(p.skin, i, KINDS.tail.free, shares(c, d[k] / far).map((w, j) => [c.first + j, w]))); }
    const y0 = head[1] - .42 * size; let lo = 1e9, n = 0; for (let i = 0; i < p.mesh.pos.length / 3; i++) if (!tied.has(i)) { const y = p.mesh.pos[3 * i + 1]; lo = min(lo, y); if (y < y0 - .45 * size) n++; } if (n < 60) continue; // short hair stays with the head
    const l = { ...p, mesh: { pos: p.mesh.pos } }; sheet(KINDS.hair, [l], y0, lo, v => v[1] < y0 + .3); }
  return chains;
}

/* round capsules around trunk and legs, measured on the finished body. parts: solid pieces only */
function colliders(bones, parts) {
  const by = Object.fromEntries(bones.map(b => [b.name, b])), out = []; for (const b of bones) { if (!/^(hips|spine|chest|thigh\..|shin\..)$/.test(b.name)) continue; const next = { hips: 'spine', spine: 'chest', chest: 'neck' }[b.name], leg = /^thigh/.test(b.name) ? b.name.replace('thigh', 'shin') : /^shin/.test(b.name) ? b.name.replace('shin', 'foot') : null, end = by[next || leg] ? by[next || leg].head : b.tail, id = bones.indexOf(b), u = vsub(end, b.head), l2 = dot(u, u) || 1, d = [];
    for (const p of parts) for (let i = 0; i < p.mesh.pos.length / 3; i += 2) if (p.skin.joints[4 * i] === id && p.skin.weights[4 * i] > .5) { const v = vsub(at3(p.mesh.pos, i), b.head), t = dot(v, u) / l2; if (t > .1 && t < .95) d.push(hypot(...vsub(v, u.map(q => q * t)))); }
    d.sort((a, b) => a - b); out.push({ bone: b.name, a: b.head, b: end, r: d.length > 8 ? d[floor(d.length * .85)] : b.r }); } return out;
}
const between = (a, b) => { const u = norm(a), v = norm(b), c = cross(u, v), w = 1 + dot(u, v), l = hypot(...c, w) || 1; return [c[0] / l, c[1] / l, c[2] / l, w / l]; };
const near = (p, a, b) => { const u = vsub(b, a), t = clamp(dot(vsub(p, a), u) / (dot(u, u) || 1)); return add(a, u, t); };
const nl = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => v + (b[i] * s - v) * t), l = hypot(...q); return q.map(v => v / l); }, ID = [0, 0, 0, 1];

/* returns a function that adds the turns of the chains to the poses of a clip: [{ turns, hips }], one per time */
function swinger(bones, chains, parts, spec) {
  const set = settings(spec); if (!set || !chains.length) return null; const by = Object.fromEntries(bones.map(b => [b.name, b])), body = bones.filter(b => /^(hips|spine|chest|neck|head|thigh\..|shin\..)$/.test(b.name)), caps = colliders(bones, parts);
  const made = chains.map((c, k) => { const own = c.bones.map(n => by[n]), axis = by[c.K.parent].head; return { ...c, k, sheet: c.K.start !== .16, own, amount: set[c.K.soft || 'cloth'], parent: by[c.K.parent], rest: own.map(b => vsub(b.tail, b.head)), out: norm([own[0].tail[0] - axis[0], 0, own[0].tail[2] - axis[2]]), hits: null }; });
  // a sheet stays outside the legs even when a knee passes between two chains: distance counts along the outward direction of the chain, sideways only partly
  const depth = (c, n, d, r) => { const o = dot(d, n), side = hypot(hypot(d[0] - n[0] * o, d[2] - n[2] * o) * .2, d[1]); return side < r ? Math.sqrt(r * r - side * side) - o : -1; };
  for (const c of made) c.hits = c.own.map(b => caps.filter(q => c.K.hit.test(q.bone)).flatMap(q => [.33, .66, 1].map(f => { const p = lerp3(b.head, b.tail, f), d = vsub(p, near(p, q.a, q.b)), r = q.r + .12, leg = /thigh|shin/.test(q.bone); return c.sheet && leg ? { leg, ...q, f, r, slack: max(0, depth(c, c.out, d, r)) } : { ...q, f, r: min(r, hypot(...d)) }; })));
  return (poses, times, { loop, speed = 0, breeze = 1 } = {}) => {
    const T = times[times.length - 1] || 1, step = 1 / 180, warm = loop ? Math.ceil(2.5 / T) : 0, state = made.map(c => ({ x: null, v: null, from: null })), calm = max(1, round(T / 2.4));
    const frame = t => { let i = 0; while (i < times.length - 2 && times[i + 1] < t) i++; const f = clamp((t - times[i]) / (times[i + 1] - times[i] || 1)), A = poses[i], B = poses[i + 1] || A, G = {}, P = {}; for (const b of body) { const q = nl(A.turns[b.name] || ID, B.turns[b.name] || ID, f), p = b.parent; P[b.name] = p ? add(P[p], Q.rot(G[p], vsub(b.head, by[p].head))) : add(b.head, lerp3(A.hips, B.hips, f)); G[b.name] = p ? Q.mul(G[p], q) : q; } return { G, P }; };
    const move = (F, dt, t, into) => { const put = (n, p) => add(F.P[n], Q.rot(F.G[n], vsub(p, by[n].head))); made.forEach((c, k) => { const S = state[k], first = !S.x; if (first) { S.x = []; S.v = c.rest.map(() => [0, 0, 0]); } const w0 = 2 * PI * c.K.hz / max(.35, c.amount) ** .5, damp = 2 * .42 * w0, Gr = F.G[c.K.parent], l = hypot(Gr[1], Gr[3]), yaw = l > .2 ? [0, Gr[1] / l, 0, Gr[3] / l] : ID; let from = put(c.K.parent, c.own[0].head), G = Gr; const n = Q.rot(yaw, c.out), carry = S.from && dt ? vsub(from, S.from).map(q => q * .55) : [0, 0, 0]; S.from = from; // part of the way of the body is taken along, or quick steps throw everything around
      const ph = 2 * PI * calm * t / T + c.k * 1.1, gust = set.breeze * breeze * c.amount; for (let i = 0; i < c.n; i++) { const L = hypot(...c.rest[i]), carried = Q.rot(G, c.rest[i]), dir = norm(lerp3(carried, Q.rot(yaw, c.rest[i]), .55)), goal = add(from, dir, L); let x = add(S.x[i] || goal, carry), v = S.v[i];
        const wind = [gust * .75 * sin(ph - i * .8), 0, -speed * .24 * c.amount - gust * (.5 + .7 * sin(ph * 1 + 1.3 - i * .7))], stiff = w0 * w0 * (1 - .12 * i); if (dt) { v = v.map((q, a) => q + dt * (stiff * (goal[a] - x[a]) - damp * (q - wind[a]))); const old = x; x = add(x, v, dt); let held = false;
          for (const h of c.hits[i]) { const a = put(h.bone, h.a), b = put(h.bone, h.b), p = lerp3(from, x, h.f), o = near(p, a, b), d = vsub(p, o), m = hypot(...d); if (h.leg) { const q = depth(c, n, d, h.r) - h.slack; if (q > 0) { x = add(x, n, q / h.f); held = true; } } else if (m < h.r) x = add(x, m > 1e-4 ? d.map(q => q / m) : [0, 0, -1], (h.r - m) / h.f); }
          const low = c.K.floor || .06; if (x[1] < low) x = [x[0], low, x[2]]; let u = norm(vsub(x, from)); const a = Math.acos(clamp(dot(u, dir), -1, 1)), lim = held ? 1.9 : .95; if (a > lim) u = norm(lerp3(dir, u, lim / a)); x = add(from, u, L); v = vsub(x, old).map(q => q / dt); const vm = hypot(...v); if (vm > 60) v = v.map(q => q * 60 / vm); }
        S.x[i] = x; S.v[i] = v; const turn = Q.mul(between(carried, vsub(x, from)), G); if (into) into[c.own[i].name] = nl(Q.mul(Q.inv(G), turn), ID, 0); G = turn; from = x; } }); };
    const F0 = frame(0); for (let i = 0; i < 270; i++) move(F0, step, loop ? i * step - 1.5 : 0); // settle in the first pose
    for (let r = 0; r <= warm; r++) { let t = 0; const last = r === warm; if (last) move(F0, 0, 0, poses[0].turns); for (let i = 1; i < times.length; i++) { const n = max(1, Math.ceil((times[i] - times[i - 1]) / step)); for (let j = 1; j <= n; j++) { t = mix(times[i - 1], times[i], j / n); move(frame(t), (times[i] - times[i - 1]) / n, t); } if (last) move(frame(t), 0, t, poses[i].turns); } }
    if (loop) for (const c of made) for (const n of c.bones) poses[poses.length - 1].turns[n] = poses[0].turns[n].slice();
  };
}
// a loop for a standing body: only wind. Runs together with poses
function breezeClip(swing, chains) {
  if (!swing) return []; const n = 24, T = 4.8, times = Array.from({ length: n + 1 }, (_, i) => T * i / n), poses = times.map(() => ({ turns: {}, hips: [0, 0, 0] })); swing(poses, times, { loop: true, breeze: 1.8 });
  return [{ name: 'swing|breeze', extras: { loop: true }, tracks: chains.flatMap(c => c.bones.map(b => ({ bone: b, times, values: poses.flatMap(p => p.turns[b]) }))) }];
}
// stills: hair and cloth hang as the pose asks for
function withPoses(swing, clips) {
  if (swing) for (const c of clips) { const p = { turns: {}, hips: [0, 0, 0] }; for (const t of c.tracks) if (t.path === 'move') p.hips = t.values.slice(-3); else p.turns[t.bone] = t.values.slice(-4); const had = new Set(Object.keys(p.turns)); if (![...had].some(b => /^(hips|spine|chest|neck|head|thigh|shin)/.test(b))) continue;
    swing([p], [0], { breeze: 0 }); for (const [bone, q] of Object.entries(p.turns)) if (!had.has(bone)) c.tracks.push({ bone, times: [0], values: q }); }
  return clips;
}
module.exports = { withPoses, attach, swinger, breezeClip, settings, SET };
