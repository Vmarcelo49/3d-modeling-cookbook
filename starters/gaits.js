/* Movements of animals as clips, calculated for the body they belong to: paws stay where they stand, knee, heel and elbow bend the right way.
 *   moves: { weight: 1.4, head: -.6, run: { gait: 'trot' } }        in the animal's file. Without it: normal movements. moves: false = none
 * Clips: "move|idle walk run", with open wings also "move|fly glide". All are loops.
 * walk and run stay in place; the clip carries `speed` in meters per second (extras), the game moves the animal with it. fly and glide: the game carries the animal through the air.
 * Order of the legs, trunk, head and wing beat follow measurements on animated animals by Quaternius (CC0): horse (walk, gallop), cat (walk), eagle (flight).
 * Inside: a gait is a function phase -> state; solve() turns a state into bone turns. */
const K = require('../scripts/sdfkit.js'), { Q } = require('./hands.js'), { quat } = require('./poses.js'), { between } = require('./moves.js');
const { add, vsub, cross, norm, dot, clamp, mix, smooth } = K, { sin, cos, PI, max, min, abs, sqrt, hypot, atan2, asin } = Math, DEG = 180 / PI;

const SET = { speed: [.4, 2, 'faster steps and longer strides'], weight: [.5, 2.5, 'heavy: slow, long contact with the ground, low paws; light: quick, springy'], stride: [.5, 1.4, 'length of the steps'], lift: [.3, 2.5, 'how high the paws are lifted'], bounce: [0, 2.5, 'up and down of the trunk'], spine: [0, 2.5, 'bending of the back in the gallop: cat 1.6, horse .5'], head: [-1, 1, '-1 low and stalking, 0 as built, 1 carried high'], tail: [0, 2.5, 'swing of the tail'], beat: [.3, 1.6, 'size of the wing beat'] };
// when each paw touches the ground (share of the cycle), stand: share of the time a paw is on the ground
const GAITS = {
  walk: { LH: 0, LF: .2, RH: .5, RF: .7, stand: .62, travel: .6, time: 1.17, lift: [.12, .15] },
  trot: { LH: 0, RF: .02, RH: .5, LF: .52, stand: .43, travel: .55, time: .78, lift: [.17, .2] },
  gallop: { RH: 0, LH: .14, RF: .37, LF: .5, stand: .3, travel: .6, time: .58, lift: [.17, .22] },
  bound: { RH: 0, LH: .03, RF: .45, LF: .52, stand: .28, travel: .55, time: .6, lift: [.16, .18] },
  hop: { RH: 0, LH: 0, RF: .5, LF: .5, stand: .45, travel: .5, time: .62, lift: [.1, .1] },
};
const NAMES = ['idle', 'walk', 'run', 'fly', 'glide'];

// a foot tips over its toes without sliding: height of the joint and its way forward for each angle, from the outline of the sole [[y, z], ...] around the joint
function rolling(sole) { const t = []; let z = 0, last = 0; for (let a = 0; a <= 90; a += 2) { let h = -9; for (const [y, d] of sole) h = max(h, d * sin(a / DEG) - y * cos(a / DEG)); if (a) z += (h + last) / DEG; last = h; t.push([h, z]); } return p => { const x = clamp(p / 2, 0, 44.99), i = Math.floor(x); return [mix(t[i][0], t[i + 1][0], x - i), mix(t[i][1], t[i + 1][1], x - i)]; }; }
function rigOf(bones, soles = {}) {
  const b = Object.fromEntries(bones.map(q => [q.name, q])), at = n => b[n] && b[n].head, legs = {};
  for (const [id, n] of [['H', ['thigh', 'shin', 'hindpaw', 'hindtoe']], ['F', ['shoulder', 'foreleg', 'forepaw', 'foretoe']]]) for (const s of ['L', 'R']) { const names = n.map(q => q + '.' + s); if (!at(names[0])) continue; const J = names.map(at); legs[s + id] = { names, J, up: b[names[0]].parent, front: id === 'F', len: J[0][1] - J[3][1], roll: rolling(soles[names[3]] || [[-J[3][1], -.05], [-J[3][1], .1]]), slim: hypot(...vsub(J[3], J[2])) / (hypot(...vsub(J[1], J[0])) + hypot(...vsub(J[2], J[1]))) > .5, A: hypot(...vsub(J[1], J[0])), B: hypot(...vsub(J[2], J[1])) }; }
  const l = Object.values(legs); return { bones, b, at, legs, L: l.length ? max(...l.map(q => q.len)) / .69 : 1, wings: !!at('wing1.L'), two: l.length === 2 };
}
const turn = (a, b, c) => (b[2] - a[2]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[2] - b[2]); // side to which a joint bends, seen from the side
const pitch = (p, a) => Q.rot(quat(a, 0, 0), p);

// state -> { turns, hips: offset, tops: offsets of the shoulders }. S.legs: { LH: { z, u: lift, p: heel up +, phi: turn of the part between heel and toes } }
function solve(R, S) {
  const turns = {}, G = {}, P = {}, moved = {}, own = S.turns || {}, T = { hips: quat(S.hx, S.hy, S.hz), spine: quat((S.cx - S.hx) / 2, S.uy / 2, -S.hz * .5), chest: quat((S.cx - S.hx) / 2, S.uy / 2, -S.hz * .5), ...own }, legBone = new Map(); let worst = 0;
  for (const [id, l] of Object.entries(R.legs)) l.names.forEach((n, i) => legBone.set(n, [id, i]));
  for (const b of R.bones) { const p = b.parent, hit = legBone.get(b.name); if (hit && hit[1]) continue; // the whole leg is solved at its first bone
    P[b.name] = p ? add(P[p], Q.rot(G[p], vsub(b.head, R.at(p)))) : add(b.head, [S.px, S.py, S.pz]);
    if (!hit) { G[b.name] = T[b.name] ? (p ? Q.mul(G[p], T[b.name]) : T[b.name]) : p ? G[p] : [0, 0, 0, 1]; if (T[b.name]) turns[b.name] = T[b.name]; continue; }
    const l = R.legs[hit[0]], s = S.legs[hit[0]], inv = Q.inv(G[p]); // the shoulder blade glides on the ribs
    if (l.front) { const o = [0, -.05 * abs(s.z), .3 * s.z]; P[b.name] = add(P[b.name], o); moved[b.name] = Q.rot(inv, o); }
    const [j0, j1, j2, j3] = l.J, [high, way] = l.roll(s.p), toe = [j3[0], (s.free ? j3[1] : high) + s.u, j3[2] + s.z + (s.air ? 0 : way)], low2 = sub => vsub(toe, pitch(vsub(j3, j2), sub));
    const h = P[b.name], most = l.A + l.B, X = [1, 0, 0], rest = vsub(j2, j0), sgn = turn(j0, j1, j2) > 0 ? 1 : -1; let phi = s.phi, knee, heel2;
    for (let k = 0; k < 40; k++) { const d = vsub(low2(phi), h); let D = hypot(...d); const need = D / most;
      D = clamp(D, max(abs(l.A - l.B) + .12 * l.A, s.air ? (l.slim ? .5 : .66) * hypot(...rest) * smooth(0, .08 * R.L, s.u) : 0), most * .9995); const u = norm(d), n = norm(cross(X, u)).map(v => v * sgn), c = clamp((l.A ** 2 + D * D - l.B ** 2) / (2 * l.A * D), -1, 1); knee = add(add(h, u, l.A * c), n, l.A * sqrt(1 - c * c)); heel2 = add(h, u, D);
      if (l.front || turn(knee, heel2, vsub(heel2, pitch(vsub(j2, j3), phi))) * -sgn > (l.slim ? .002 : .004) * R.L ** 2 || k === 39) { if (!s.air) worst = max(worst, need); break; } phi -= 3; } // the heel never bends forward
    const g1 = between(vsub(j1, j0), X, vsub(knee, h), X), g2 = between(vsub(j2, j1), X, vsub(heel2, knee), X), g3 = quat(phi, 0, 0), g4 = quat(s.p, 0, 0);
    turns[l.names[0]] = Q.mul(inv, g1); turns[l.names[1]] = Q.mul(Q.inv(g1), g2); turns[l.names[2]] = Q.mul(Q.inv(g2), g3); turns[l.names[3]] = Q.mul(Q.inv(g3), g4); }
  return { turns, hips: [S.px, S.py, S.pz], moved, worst };
}
const STILL = { px: 0, py: 0, pz: 0, hx: 0, hy: 0, hz: 0, cx: 0, uy: 0 };
const flat = R => Object.fromEntries(Object.keys(R.legs).map(k => [k, { z: 0, u: 0, p: 0, phi: 0 }]));
// neck, head and tail in degrees. neck > 0: down. tail: list of [up, to the left] per bone
function ends(R, o, { neck = 0, look = 0, head = 0, tail }) { const t = {}, carry = -o.head * 26, two = R.at('neck2') ? 2 : 1; t.neck = quat((neck + carry) / two, look / 2, 0); if (two === 2) t.neck2 = quat((neck + carry) / 2, look / 2, 0); t.head = quat(head - carry, look, 0); for (let i = 1; i <= 3 && R.at('tail' + i); i++) { const [a, y] = tail(i); t['tail' + i] = quat(a, y, 0); } return t; }

function gait(R, o, name, meters) {
  const g = GAITS[name], w = o.weight, fast = !/walk/.test(name), stand = clamp(g.stand * w ** .12 * (R.two && name === 'trot' ? .95 : 1), .2, .72), travel = g.travel * (R.two ? .75 : 1) * R.L * o.stride * o.speed ** .5 * w ** -.08, T = g.time * (meters / 1.55) ** .35 * w ** .22 / o.speed ** .5, lift = o.lift * R.L * w ** -.35, lean = R.two ? .35 : .95, reach = R.two ? .93 : .985; // birds walk on bent legs
  const step = (l, q) => { q = (q % 1 + 1) % 1; const f = l.front, back = f ? .02 : name === 'gallop' || name === 'bound' ? .06 : .03, z0 = travel / 2 + back * R.L, off = f ? 34 : l.slim ? 16 : 40, tilt = z => -atan2(z, l.len) * DEG * lean, h = g.lift[f ? 1 : 0] * lift;
    if (q <= stand) { const k = q / stand, z = z0 - travel * k; return { z, u: 0, p: off * smooth(.72, 1.02, k) ** 1.3, phi: tilt(z) + (f ? 0 : 6 * smooth(.6, 1, k)) }; }
    const u = (q - stand) / (1 - stand), v = -travel / stand * (1 - stand), a = z0 - travel, z = (2 * u ** 3 - 3 * u * u + 1) * a + (u ** 3 - 2 * u * u + u) * v + (3 * u * u - 2 * u ** 3) * z0 + (u ** 3 - u * u) * v, up = sin(PI * u ** .85), peak = f ? (fast ? 84 : 76) : l.slim ? 30 : 48, p0 = off * smooth(.72, 1.02, 1) ** 1.3, p = u < .35 ? mix(p0, peak, smooth(0, .35, u)) : peak * (1 - smooth(.4, .96, u));
    const e = l.roll(p0)[1];
    return { z: z + e * (1 - smooth(0, .5, u)), air: true, u: h * up ** 1.1 + .035 * R.L * sin(PI * u) ** .5, p, phi: tilt(z) * mix(1, .7, up) + (f ? (fast ? 72 : 58) : (l.slim ? -40 : fast ? 34 : 22)) * sin(PI * clamp(u / .9)) ** 1.4 + (f ? 0 : 6 * (1 - smooth(0, .3, u))) }; };
  const c1 = (p, a) => cos(2 * PI * (p - a)), c2 = (p, a) => cos(4 * PI * (p - a)), b = o.bounce * R.L * w ** -.25, sp = o.spine;
  const body = { // y, trunk pitch (+ nose down), bend of the back, neck and head (degrees), swing to the side
    walk: p => ({ y: .016 * b * c2(p, .32), x: -.018 * c1(p, .3), t: -1.4 * c2(p, .5), f: 0, neck: 2.6 * c2(p, -.02), head: 2 * c2(p, 0), roll: 2.4 * c1(p, .3), yaw: 3 * sp * c1(p, .05), tail: i => [0, 7 * c1(p, .1 + .12 * i)] }),
    trot: p => ({ y: -.03 * b * c2(p, .21), x: 0, t: 0, f: 0, neck: -4 + 1.5 * c2(p, .3), head: 2, roll: 1.5 * c1(p, .2), yaw: 1.5 * sp * c1(p, .05), tail: i => [8 + 3 * c2(p, .1 * i), 4 * c1(p, .1 * i)] }),
    gallop: p => ({ y: .05 * b * c1(p, .585), x: 0, t: -5.5 * c1(p, .12), f: c1(p, .87), neck: 13 - 10 * c1(p, .05), head: -15 + 8 * c1(p, .3), roll: 0, yaw: 0, tail: i => [(i === 1 ? 14 : 3) + 7 * c1(p, .55 + .1 * i), 0] }),
    bound: p => ({ y: .1 * b * c1(p, .62), x: 0, t: -9 * c1(p, .15), f: 1.5 * c1(p, .85), neck: 6 - 6 * c1(p, .05), head: -4 + 5 * c1(p, .3), roll: 0, yaw: 0, tail: i => [8 + 6 * c1(p, .55 + .1 * i), 0] }),
    hop: p => { const a = (p - stand) / (1 - stand); return { y: b * (p < stand ? -.06 * sin(PI * p / stand) : .5 * a * (1 - a)), x: 0, t: p < stand ? 5 * sin(PI * p / stand) : -5 * sin(PI * a), f: 0, neck: 0, head: p < stand ? -4 * sin(PI * p / stand) : 4 * sin(PI * a), roll: 0, yaw: 0, tail: i => [-6 * c1(p, .7), 0] }; },
  }[name], air = name === 'hop' ? p => max(0, body(p).y) : () => 0;
  let base = 0; const at = p => { p = (p % 1 + 1) % 1; const m = body(p), two = R.two, legs = Object.fromEntries(Object.entries(R.legs).map(([k, l]) => { const s = step(l, p - g[k]); if (s.air) s.u += .7 * air(p); return [k, s]; })), bob = two && name !== 'hop' ? 9 * c2(p, .1) : 0;
    return { ...STILL, px: m.x * R.L * (two ? 1.6 : 1), py: base + m.y * (two ? .8 : 1), hx: m.t - 8 * sp * m.f, cx: m.t + 7 * sp * m.f, hz: m.roll * (two ? 1.8 : 1), hy: m.yaw * .6, uy: -m.yaw * 1.2, legs, turns: ends(R, o, { neck: m.neck * (two ? .3 : 1) - m.t + bob - 5 * sp * m.f, head: (two ? 0 : m.head) - bob, tail: i => m.tail(i).map(v => v * o.tail) }) }; };
  for (let k = 0; k < 120; k++) { let bad = 0; for (let i = 0; i < 32; i++) bad = max(bad, solve(R, at(i / 32)).worst); if (bad < reach) break; base -= .004 * R.L; }
  return { time: T, n: fast ? 28 : 36, at, move: travel / stand / T };
}
const idle = (R, o, meters) => ({ time: 4 * (meters / 1.55) ** .2 * o.weight ** .15 / o.speed ** .3, n: 32, at: p => { const a = 2 * PI * p; return { ...STILL, px: .012 * R.L * sin(a), py: -(R.two ? .035 : .012) * R.L + .005 * R.L * cos(2 * a), hz: .8 * sin(a), cx: .7 * cos(2 * a), legs: flat(R), turns: ends(R, o, { neck: 1.5 * cos(2 * a + .6), look: 5 * sin(a - .4), head: 1.5 * cos(2 * a), tail: i => [2 * o.tail * cos(a - i * .5), 7 * o.tail * sin(2 * a - i * .8)] }) }; } });

// wing beat: height of upper arm, forearm and hand in degrees above level, 20 moments, measured on the eagle
const BEAT = [[5, 3, -5], [6, 4, -4], [13, 13, 5], [27, 31, 22], [37, 46, 37], [38, 51, 41], [34, 49, 37], [22, 38, 26], [7, 22, 9], [-8, 4, -10], [-19, -14, -29], [-24, -27, -43], [-25, -33, -50], [-22, -34, -51], [-19, -31, -47], [-14, -25, -40], [-9, -18, -31], [-3, -11, -22], [0, -5, -14], [2, -1, -9]];
function wingTurns(R, high, sweep, twist) { // turns of the three wing bones from heights in degrees; sweep > 0: back
  const S = R.at('wing1.L'), tip = R.b['wing3.L'].tail, built = atan2(tip[1] - S[1], tip[0] - S[0]) * DEG * .75, t = {}; for (const [s, x] of [['L', 1], ['R', -1]]) { let up = [0, 0, 0, 1]; for (let i = 0; i < 3; i++) { const g = Q.mul(quat(0, 0, (high[i] - built) * x), quat(twist * (i + 1) / 3, sweep[i] * x, 0)); t[`wing${i + 1}.${s}`] = Q.mul(Q.inv(up), g); up = g; } } return t; }
function air(R, o, beating, meters) {
  const S = R.b['wing1.L'], span = 2 * (R.b['wing3.L'].tail[0]) * meters, T = beating ? .55 * span ** .6 * o.weight ** .25 / o.speed ** .5 : 3, amp = o.beat * (beating ? 1 : 0), two = R.two, level = two ? 24 : 0;
  const high = p => [0, 1, 2].map(k => { const x = ((p - k * .015) % 1 + 1) % 1 * 20, i = Math.floor(x), f = smooth(0, 1, x - i); return mix(BEAT[i % 20][k], BEAT[(i + 1) % 20][k], x - i) * amp; });
  return { time: T, n: 30, fly: true, at: p => { const a = 2 * PI * p, h = beating ? high(p) : [9 + 1.5 * sin(a), 6 + 2 * sin(a), 2 + 3 * sin(a - .5)], rise = beating ? max(0, sin(2 * PI * (p + .32))) : 0, y = beating ? -.05 * amp * sin(2 * PI * (p - .02)) * R.L : .01 * sin(a);
    const legs = Object.fromEntries(Object.entries(R.legs).map(([k, l]) => { const L = l.len, w = 3 * sin(a - .8); return [k, l.front ? { z: -.12 * L, u: .42 * L, p: 78, phi: 95 + w, air: true, free: true } : { z: -(two ? .75 : .62) * L, u: (two ? .62 : .38) * L, p: 84 + w, phi: 62 + w, air: true, free: true }]; }));
    return { ...STILL, py: y, hx: level + (beating ? 2 * sin(a) : 0), cx: level + (beating ? -2 * sin(a) : 0), hz: beating ? 0 : 3 * sin(a), legs, turns: { ...ends(R, o, { neck: (two ? -level * .6 : 16) - 2 * sin(a), head: (two ? -level * .4 : -12) + 2 * sin(a), tail: i => [(two ? -4 : i === 1 ? 8 : 4) + (beating ? 5 : 2) * sin(a - i * .9) * o.tail, 0] }), ...wingTurns(R, h, [4 * rise, -8 * rise, 26 * rise], beating ? 9 * cos(2 * PI * (p - .02)) * amp : 0) } }; } };
}

function settings(spec = {}, body = {}) {
  const base = { speed: 1, weight: 1, stride: 1, lift: 1, bounce: 1, spine: 1, head: 0, tail: 1, beat: 1, ...body }, no = (o, more, where) => { for (const [k, v] of Object.entries(o)) { if (more.includes(k)) continue; if (!SET[k]) throw new Error(`${where}: "${k}" does not exist. Settings: ${Object.keys(SET).join(', ')}${more.length ? '. For one movement: ' + more.join(', ') : ''}`); if (typeof v !== 'number' || v < SET[k][0] || v > SET[k][1]) throw new Error(`${where}.${k} must be a number from ${SET[k][0]} to ${SET[k][1]} (${SET[k][2]})`); } };
  no(spec, NAMES, 'moves'); const all = Object.fromEntries(Object.entries(spec).filter(([k]) => SET[k]));
  return Object.fromEntries(NAMES.map(n => { const own = spec[n]; if (own === false) return [n, null]; if (own != null && own !== true && typeof own !== 'object') throw new Error(`moves.${n} must be false or { settings }`); const q = own && own !== true ? own : {}; no(q, /walk|run/.test(n) ? ['gait'] : [], 'moves.' + n); if (q.gait && !GAITS[q.gait]) throw new Error(`moves.${n}.gait must be ${Object.keys(GAITS).join(', ')}`); return [n, { ...base, ...all, ...q }]; }));
}
/* bones: rest pose in shoulder heights. spec: `moves` of the animal. body: normal settings of the species. soles: { 'hindtoe.L': [[y, z], ...] outline of the foot from the joint }. open: wings are spread */
function animalClips(bones, spec, { body, soles, meters = 1, open } = {}) {
  if (spec === false) return []; const R = rigOf(bones, soles), out = [];
  for (const [name, o] of Object.entries(settings(spec, body))) { const flying = /fly|glide/.test(name); if (!o || (flying && !(R.wings && open)) || (/walk|run/.test(name) && !Object.keys(R.legs).length)) continue;
    const m = name === 'idle' ? idle(R, o, meters) : flying ? air(R, o, name === 'fly', meters) : gait(R, o, o.gait || (name === 'walk' ? 'walk' : R.two ? 'trot' : 'gallop'), meters), n = m.n, times = Array.from({ length: n + 1 }, (_, i) => m.time * i / n), poses = times.map((_, i) => solve(R, m.at(i === n ? 0 : i / n))), tracks = [];
    for (const b of Object.keys(poses[0].turns)) { let last; tracks.push({ bone: b, times, values: poses.flatMap(p => { let q = p.turns[b]; if (last && q.reduce((s, v, i) => s + v * last[i], 0) < 0) q = q.map(v => -v); return last = q; }) }); }
    tracks.push({ bone: 'hips', path: 'move', times, values: poses.flatMap(p => p.hips) }); for (const b of Object.keys(poses[0].moved)) tracks.push({ bone: b, path: 'move', times, values: poses.flatMap(p => p.moved[b]) });
    out.push({ name: 'move|' + name, tracks, extras: { loop: true, ...(m.move && { speed: m.move }), ...(m.fly && { fly: true }) } }); }
  return out;
}
module.exports = { animalClips, solve, rigOf, settings, GAITS, SET, NAMES };
