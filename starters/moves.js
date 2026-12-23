/* Movements of a rigged person as clips, calculated for the body they belong to: feet stay where they stand, knees and hips follow.
 *   moves: { weight: 1.3, posture: -.5, walk: { arms: .6 } }        in the character file. Without it: normal movements. moves: false = none
 * Clips: "move|idle walk run jump-start jump-air jump-land attack hurt death". idle, walk, run, jump-air are loops.
 * Settings, for all movements or for one (see SET). 1 = normal, except posture (0) and side.
 * walk and run stay in place; the clip carries `speed` in meters per second (extras), the game moves the character with it.
 * Only body bones move, never fingers, so hand clips run at the same time.
 * Inside: trunk and arms follow measured curves (moves-data.js), the feet of walk and run are calculated. Every movement is a function time -> state (see REST); solve() turns a state into bone turns, so a new movement needs only states. */
const K = require('../scripts/sdfkit.js'), { Q } = require('./hands.js'), { quat } = require('./poses.js'), DATA = require('./moves-data.js');
const { add, vsub, dot, cross, norm, clamp, mix, smooth } = K, { sin, cos, PI, max, min, abs, sqrt, hypot, acos } = Math;

const SET = { speed: [.4, 2, 'faster steps and longer strides'], weight: [.5, 2.5, 'heavy: slow, wide, rocking; light: quick, narrow, springy. Starts from the body'], posture: [-1, 1, '-1 bent forward, 0 upright, 1 chest out'], arms: [0, 2, 'swing of the arms'], sway: [0, 2.5, 'hips from side to side'], bounce: [0, 2.5, 'up and down'], stride: [.5, 1.4, 'length of the steps'], width: [.3, 2.5, 'distance between the feet'] };
const NAMES = ['idle', 'walk', 'run', 'jump-start', 'jump-air', 'jump-land', 'attack', 'hurt', 'death'], LOOPS = ['idle', 'walk', 'run', 'jump-air'], STYLES = ['slash', 'punch'];

/* state. Lengths in leg lengths, angles in degrees.
 * px py pz: hips moved. h* u* g*: hips, trunk above the hips, head above the trunk turned (x forward bend, y to the left, z tilt)
 * Lq Rq: turn of the upper arm from hanging straight down, Lb Rb: elbow bent, Lh Rh: turn of the hand on the forearm
 * l and r + x: foot outward, z: forward, u: lifted, p: heel up (+) or toes up (-), w: toes outward */
const REST = { px: 0, py: -.012, pz: 0, hx: 0, hy: 0, hz: 0, ux: 0, uy: 0, uz: 0, gx: 0, gy: 0, gz: 0, Lb: 14, Rb: 14, lx: 0, lz: 0, lu: 0, lp: 0, lw: 5, rx: 0, rz: 0, ru: 0, rp: 0, rw: 5, Lq: [0, 0, 0, 1], Rq: [0, 0, 0, 1], Lh: [0, 0, 0, 1], Rh: [0, 0, 0, 1] };

const fromAxes = (x, y, z) => { const [a, b, c, d, e, f, g, h, i] = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t = a + e + i; let q; // columns -> turn
  if (t > 0) { const s = sqrt(t + 1) * 2; q = [(h - f) / s, (c - g) / s, (d - b) / s, s / 4]; } else if (a > e && a > i) { const s = sqrt(1 + a - e - i) * 2; q = [s / 4, (b + d) / s, (c + g) / s, (h - f) / s]; } else if (e > i) { const s = sqrt(1 + e - a - i) * 2; q = [(b + d) / s, s / 4, (f + h) / s, (c - g) / s]; } else { const s = sqrt(1 + i - a - e) * 2; q = [(c + g) / s, (f + h) / s, s / 4, (d - b) / s]; } return q; };
const along = (d, hinge) => { const y = norm(d), x = norm(add(hinge, y, -dot(hinge, y))); return fromAxes(x, y, cross(x, y)); }; // turn that points y along d, x near the hinge
const between = (d0, h0, d1, h1) => Q.mul(along(d1, h1), Q.inv(along(d0, h0)));

function rigOf(bones, { soles, wide = 0, points } = {}, still) {
  const b = Object.fromEntries(bones.map(q => [q.name, q])), at = n => b[n] && b[n].head, legs = !!(at('thigh.L') && at('shin.L') && at('foot.L')), top = q => q.w.reduce((a, b) => b[1] > a[1] ? b : a)[0], R = { bones, at, legs, still, soft: (points || []).filter(q => q.soft), points: points && points.filter(q => !q.soft && top(q) !== 'head'), heads: (points || []).filter(q => !q.soft && top(q) === 'head') };
  if (legs) { R.leg = hypot(...vsub(at('shin.L'), at('thigh.L'))) + hypot(...vsub(at('foot.L'), at('shin.L'))); const y = at('foot.L')[1]; R.sole = soles || [-.35 * y, b['foot.L'].tail[2] - at('foot.L')[2]]; } else R.leg = at('hips')[1] * .85;
  const S = at('upperarm.L'), len = hypot(...vsub(at('forearm.L'), S)) + hypot(...vsub(at('hand.L'), at('forearm.L'))); R.out = clamp(Math.asin(clamp((wide + .1 - S[0]) / len, -.3, .8)) * 180 / PI - 12, -8, 32); return R; // hanging arms clear the hips; the measured arms hang 12 degrees out
}

// foot on the ground: from the place of the flat foot to the ankle. Toes or heel stay where they are while the foot tips over them
function ankle(R, side, S, lock = true) {
  const k = side === 'L' ? 'l' : 'r', sx = side === 'L' ? 1 : -1, a = R.at('foot.' + side), G = Q.mul(quat(0, S[k + 'w'] * sx, 0), quat(S[k + 'p'], 0, 0)), P = R.sole.map(z => [0, -a[1], z]), T = P.map(p => Q.rot(G, p)), low = min(T[0][1], T[1][1]), i = S[k + 'p'] > 0 ? 1 : 0, flat = Q.rot(quat(0, S[k + 'w'] * sx, 0), P[i]);
  return { G, at: [a[0] + S[k + 'x'] * sx * R.leg + (lock ? flat[0] - T[i][0] : 0), S[k + 'u'] * R.leg - low, a[2] + S[k + 'z'] * R.leg + (lock ? flat[2] - T[i][2] : 0)] };
}
const hipsOf = (R, S) => ({ P: add(R.at('hips'), [S.px * R.leg, S.py * R.leg, S.pz * R.leg]), G: quat(S.hx, S.hy, S.hz) });
const hipJoint = (R, side, H) => add(H.P, Q.rot(H.G, vsub(R.at('thigh.' + side), R.at('hips'))));

// state -> { turns: { bone: [x, y, z, w] }, hips: offset }
function solve(R, S) {
  const out = {}, H = hipsOf(R, S), I = Q.inv; out.hips = H.G;
  const half = (x, y, z) => { const q = quat(x, y, z), k = q[3] < 0 ? -1 : 1; return norm4([q[0] * k, q[1] * k, q[2] * k, q[3] * k + 1]); }; // trunk and neck bend in two joints
  out.chest = R.at('spine') ? out.spine = half(S.ux, S.uy, S.uz) : quat(S.ux, S.uy, S.uz); out.head = R.at('neck') ? out.neck = half(S.gx, S.gy, S.gz) : quat(S.gx, S.gy, S.gz);
  if (!R.still) for (const side of ['L', 'R']) { const sx = side === 'L' ? 1 : -1, a = R.at('upperarm.' + side), e = R.at('forearm.' + side), w = R.at('hand.' + side), u = vsub(e, a), hinge = cross(u, [0, 0, 1]), q = S[side + 'q'], low = max(0, -Q.rot(q, [0, -1, 0])[1]);
    const B = between(u, hinge, [0, -1, 0], [-1, 0, 0]), now = acos(clamp(dot(norm(u), norm(vsub(w, e))), -1, 1)) * 180 / PI, F0 = Q.mul(Q.axis([-1, 0, 0], -now), B), own = t => Q.mul(Q.mul(I(F0), t), F0), h = S[side + 'h'], tw = norm4([0, h[1], 0, h[3]]), half2 = norm4([0, tw[1] * (tw[3] < 0 ? -1 : 1), 0, abs(tw[3]) + 1]); // the forearm takes half of the twist of the hand
    out['upperarm.' + side] = Q.mul(Q.mul(quat(0, 0, R.out * low * sx), q), B); out['forearm.' + side] = Q.mul(Q.axis(norm(hinge), max(0, S[side + 'b'] - now)), own(half2)); out['hand.' + side] = own(Q.mul(I(half2), h)); }
  if (R.legs) for (const side of ['L', 'R']) { const k = side === 'L' ? 'l' : 'r', F = S[k + 'free'] || ankle(R, side, S), h = hipJoint(R, side, H), t0 = R.at('thigh.' + side), k0 = R.at('shin.' + side), f0 = R.at('foot.' + side), A = hypot(...vsub(k0, t0)), B = hypot(...vsub(f0, k0));
    const d = vsub(F.at, h), D = clamp(hypot(...d), abs(A - B) + .25 * A, (A + B) * .9995), u = norm(d), pole = Q.rot(Q.mul(H.G, quat(0, S[k + 'w'] * (side === 'L' ? 1 : -1), 0)), [0, 0, 1]), n = norm(add(pole, u, -dot(pole, u))), c = clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1), x = norm(cross(u, n));
    const kn = add(add(h, u, A * c), n, A * sqrt(1 - c * c)), an = add(h, u, D), x0 = cross(vsub(f0, t0), [0, 0, 1]), Gt = between(vsub(k0, t0), x0, vsub(kn, h), x), Gn = between(vsub(f0, k0), x0, vsub(an, kn), x);
    out['thigh.' + side] = Q.mul(I(H.G), Gt); out['shin.' + side] = Q.mul(I(Gt), Gn); out['foot.' + side] = Q.mul(I(Gn), F.G); }
  return { turns: out, hips: vsub(H.P, R.at('hips')) };
}
const norm4 = q => { const l = hypot(...q) || 1; return q.map(v => v / l); };

// lowest point of the body in a state, from sample points of the mesh
function lowest(R, pose, points = R.points) {
  const G = {}, P = {}; for (const b of R.bones) { const p = b.parent, g = p ? G[p] : [0, 0, 0, 1], q = pose.turns[b.name]; P[b.name] = p ? add(P[p], Q.rot(g, vsub(b.head, R.at(p)))) : add(b.head, pose.hips); G[b.name] = q ? Q.mul(g, q) : g; }
  let y = 1e9; for (const { p, w } of points) { let s = 0; for (const [n, k] of w) s += k * (P[n][1] + Q.rot(G[n], vsub(p, R.at(n)))[1]); y = min(y, s); } return y;
}
// how far both standing feet can be reached; the hips sink until they can
// a foot that stays on the ground keeps its place: what the turning foot would slide is taken out, and given back while it is in the air
function plant(R, states) {
  if (!R.legs) return states; const out = states.map(S => ({ ...S })); for (const [side, k, sx] of [['L', 'l', 1], ['R', 'r', -1]]) { let dx = 0, dz = 0;
    for (let i = 1; i < out.length; i++) { const A = states[i - 1], B = states[i], spot = S => { const f = ankle(R, side, S), z = R.sole[max(A[k + 'p'], B[k + 'p']) > 1 ? 1 : 0]; return add(f.at, Q.rot(f.G, [0, -R.at('foot.' + side)[1], z])); };
      if (A[k + 'u'] < .01 && B[k + 'u'] < .01) { const a = spot(A), b = spot(B); dx += (a[0] - b[0]) * sx / R.leg; dz += (a[2] - b[2]) / R.leg; } else { dx *= .8; dz *= .8; } out[i][k + 'x'] += dx; out[i][k + 'z'] += dz; } }
  return out;
}
const strain = (R, S) => { const H = hipsOf(R, S); return max(...['L', 'R'].map(s => { const k = s === 'L' ? 'l' : 'r'; if (S[k + 'u'] > .004 || S[k + 'air']) return 0; return hypot(...vsub((S[k + 'free'] || ankle(R, s, S)).at, hipJoint(R, s, H))) / R.leg; })); };
const settle = (R, S, most = .994) => { const o = { ...S }; for (let i = 0; i < 120 && strain(R, o) > most; i++) o.py -= .004; return o; };

// a measured movement at p (0 to 1): smooth between the samples
function measured(name, p, loop) {
  const D = DATA[name], S = {}; for (const [k, v] of Object.entries(D)) { if (k === 'time') continue; const four = /[qh]$/.test(k) && Array.isArray(REST[k]), n = v.length / (four ? 4 : 1); if (n === 1) { S[k] = v[0]; continue; }
    const x = loop ? (p % 1 + 1) % 1 * n : clamp(p) * (n - 1), i = min(Math.floor(x), loop ? n - 1 : n - 2), f = x - i, id = j => loop ? (j + n) % n : clamp(j, 0, n - 1), g = (c, w) => { const [a, b, d, e] = [-1, 0, 1, 2].map(j => c(id(i + j))); return w[0] * a + w[1] * b + w[2] * d + w[3] * e; }, w = [-.5 * f + f * f - .5 * f ** 3, 1 - 2.5 * f * f + 1.5 * f ** 3, .5 * f + 2 * f * f - 1.5 * f ** 3, -.5 * f * f + .5 * f ** 3];
    if (!four) S[k] = g(j => v[j], w); else { const c = v.slice(4 * i, 4 * i + 4), same = j => { const q = v.slice(4 * j, 4 * j + 4); return q.reduce((s, e, t) => s + e * c[t], 0) < 0 ? q.map(e => -e) : q; }; S[k] = norm4([0, 1, 2, 3].map(t => g(j => same(j)[t], w))); } }
  return { ...REST, ...S };
}
const MEAN = {}, mean = name => MEAN[name] ||= (() => { const l = Array.from({ length: 20 }, (_, i) => measured(name, i / 20, true)), o = {}; for (const k of Object.keys(REST)) o[k] = Array.isArray(REST[k]) ? norm4(l.reduce((s, q) => s.map((v, i) => v + q[k][i] * (q[k].reduce((t, e, j) => t + e * l[0][k][j], 0) < 0 ? -1 : 1)), [0, 0, 0, 0])) : l.reduce((s, q) => s + q[k], 0) / 20; return o; })();
const toward = (a, b, t) => { const s = a.reduce((u, v, i) => u + v * b[i], 0) < 0 ? -1 : 1; return norm4(a.map((v, i) => v * (1 - t) + s * b[i] * t)); }; // turn between a and b, t may pass 1
// the settings on top of a measured state
function styled(S, M, o, held = 1) {
  const bent = -min(0, o.posture), proud = max(0, o.posture), r = { ...S }, more = (k, f) => { r[k] = M[k] + (S[k] - M[k]) * f; };
  for (const k of ['px', 'hz', 'uz', 'gz']) more(k, o.sway); more('py', o.bounce); for (const k of ['uy', 'gy']) more(k, .4 + .6 * o.arms);
  for (const s of 'LR') { const f = o.arms * (o.held.includes(s) ? held : 1); r[s + 'q'] = Q.mul(quat(-16 * bent + 6 * proud, 0, 0), toward(M[s + 'q'], S[s + 'q'], f)); more(s + 'b', f); }
  r.ux += 24 * bent - 8 * proud; r.gx -= 15 * bent - 5 * proud; return r;
}

/* walk and run. p: phase of the left leg, 0 = heel touches the ground. The foot stands for `stand` of the cycle and travels back at the speed of the ground */
function gait(R, o, run) {
  const w = o.weight, L = (run ? 2.6 : 1.42) * o.stride * o.speed ** .55 * w ** -.12, T = (run ? .7 : 1.1) * w ** .3 / o.speed ** .45, stand = run ? clamp(.34 * w ** .2, .28, .46) : clamp(.6 * w ** .06, .56, .68), name = run ? 'run' : 'walk';
  const hit = run ? -14 : -24 * w ** -.4, push = run ? 48 : 38 * w ** -.3, down = run ? .05 : .11, rise = run ? .4 : .5, lift = run ? .2 : .075 * w ** -.4, kick = run ? 58 : 34 * w ** -.5, Wx = (run ? -.4 : -.14) + .28 * (o.width * w ** .5 - 1), foot = R.at('foot.L')[0] / R.leg, back = run ? -.13 : -.04, toes = run ? 1 : 4 + 6 * max(0, w - 1);
  const place = { ...REST, lx: foot * Wx, lw: toes }, stood = q => { const S = { ...place, lz: L * (stand / 2 - q) + back, lp: q < down ? hit * (1 - smooth(0, down, q)) : push * smooth(0, 1, max(0, (q - rise * stand) / (stand * (1 - rise)))) ** 1.25 }; return { S, f: ankle(R, 'L', S) }; };
  const e = .004, a0 = stood(stand).f.at[2], a1 = stood(0).f.at[2], v0 = (a0 - stood(stand - e).f.at[2]) / e, v1 = (stood(e).f.at[2] - a1) / e, D = 1 - stand;
  const leg = q => { q = (q % 1 + 1) % 1; if (q <= stand) return { u: 0, free: stood(q).f };
    const u = (q - stand) / D, z = (2 * u ** 3 - 3 * u * u + 1) * a0 + (u ** 3 - 2 * u * u + u) * v0 * D + (3 * u * u - 2 * u ** 3) * a1 + (u ** 3 - u * u) * v1 * D, up = run ? lift * sin(PI * u) ** .8 + .16 * sin(PI * clamp(u / .8)) ** 2 : lift * sin(PI * clamp(u / .85)) ** 2 + .045 * sin(PI * u) ** .6, S = { ...place, lp: push * (1 - smooth(0, .6, u)) + kick * sin(PI * clamp(u / .75)) ** 2 + hit * smooth(.5, 1, u), lu: up }, f = ankle(R, 'L', S, false); f.at[2] = z; return { u: up, free: f, air: true }; };
  const mirror = f => ({ G: [f.G[0], -f.G[1], -f.G[2], f.G[3]], at: [-f.at[0], f.at[1], f.at[2]] }), M = mean(name), calm = { ...o, bounce: o.bounce * (run ? .5 : .8) * w ** -.3, sway: o.sway * w ** .4 * (run ? .8 : .9) };
  const at = p => { const l = leg(p), r = leg(p + .5), S = styled(measured(name, p + (run ? .05 : .01), true), M, calm, .35); return { ...S, py: S.py + base, lfree: l.free, rfree: mirror(r.free), lair: l.air, rair: r.air, lu: l.u, ru: r.u, lw: toes, rw: toes }; };
  let base = -M.py; for (let k = 0; k < 200; k++) { let bad = 0; for (let i = 0; i < 40; i++) bad = max(bad, strain(R, at(i / 40))); if (bad <= (run ? .985 : .995)) break; base -= .0025; } if (w > 1) base -= .02 * (w - 1);
  return { time: T, at: t => at(t / T), move: L / T * R.leg, loop: true, n: run ? 28 : 36 };
}
function idle(R, o) { const M = mean('idle'), k = .5 * o.width * o.weight ** .5; return { time: 2 * DATA.idle.time * o.weight ** .15 / o.speed ** .3, loop: true, n: 32, at: t => { // two breaths, the weight moves once from side to side
  const p = t / (2 * DATA.idle.time * o.weight ** .15 / o.speed ** .3), S = styled(measured('idle', 2 * p, true), M, { ...o, sway: 1 }), a = 2 * PI * p; return { ...S, px: S.px + .012 * o.sway * sin(a), hz: S.hz + 1.1 * o.sway * sin(a), uz: S.uz - 1.2 * o.sway * sin(a), gy: S.gy + 3 * sin(a - .5), lx: S.lx * k, rx: S.rx * k, lz: S.lz * .6, rz: S.rz * .6, rw: 28 }; } }; }

const swap = S => { const r = { ...S }, flip = q => [q[0], -q[1], -q[2], q[3]]; for (const k of Object.keys(S)) { if (/^(px|[hug][yz])$/.test(k)) r[k] = -S[k]; else if (/^[LRlr]/.test(k)) { const c = { L: 'R', R: 'L', l: 'r', r: 'l' }[k[0]] + k.slice(1); r[c] = Array.isArray(REST[k]) ? flip(S[k]) : S[k]; } } return r; }; // left and right exchanged
// a movement that is played once
const once = (name, o, { pace = 1, from = 0, to = 1, still = {} } = {}) => { const T = DATA[name].time * (to - from) * o.weight ** .25 / o.speed ** .6 / pace; return { time: T, n: max(8, Math.round(T * (name === 'jump-land' ? 96 : 48))), at: t => { const S = measured(name, from + (to - from) * t / T); return { ...styled(S, S, { ...o, arms: 1, sway: 1, bounce: 1 }), ...still }; } }; };

const MOVES = {
  idle, walk: (R, o) => gait(R, o, false), run: (R, o) => gait(R, o, true),
  'jump-start': (R, o) => { const m = once('jump-start', o), s = idle(R, o).at(0), c = m.at(0), k = .16 * o.weight ** .3 / o.speed ** .5, T = m.time + k; return { time: T, n: 24, leave: k + .35 * m.time, at: t => t >= k ? m.at(t - k) : blend(s, { ...c, lx: s.lx, rx: s.rx, lz: s.lz, rz: s.rz, lw: s.lw, rw: s.rw }, smooth(0, 1, t / k)) }; },
  'jump-air': (R, o) => { const M = mean('jump-air'); return { time: DATA['jump-air'].time / 2, loop: true, n: 24, at: t => styled(measured('jump-air', 2 * t / DATA['jump-air'].time, true), M, { ...o, arms: 1, sway: 1, bounce: 1 }) }; },
  'jump-land': (R, o) => once('jump-land', o, { pace: 1.35 }),
  // the hand that holds something strikes, otherwise the right one. With an empty hand it is a punch
  attack: (R, o) => { const style = o.style || (o.held ? 'slash' : 'punch'), m = once(style, o, { pace: style === 'slash' ? 1.25 : 1.2 }), left = o.held === 'L'; const at = t => { if (style !== 'slash') return m.at(t); // from guard the rear foot steps past the front one, the body goes with the blow and comes back
      const p = t / m.time, k = p < .5 ? smooth(.17, .33, p) : 1 - smooth(.62, .88, p), air = p < .5 ? clamp((p - .17) / .16) : clamp((p - .62) / .26), S = m.at(t), reach = .42 * o.stride; return { ...S, py: -.09 + (S.py + .09) * .6, pz: S.pz + reach * smooth(0, 1, k), lx: .06, lz: .2, lp: 26 * k, lw: 6, rx: .07, rz: -.28 + (reach + .72) * k, ru: .1 * sin(PI * air), rp: 0, rw: 40 * (1 - k) }; };
    return { ...m, at: t => left ? swap(at(t)) : at(t), hit: m.time * (style === 'slash' ? .33 : .3) }; },
  hurt: (R, o) => { const m = once('hurt', o, { pace: .75 }), s = idle(R, o).at(0); return { ...m, at: t => { const S = m.at(t), q = 1 - smooth(0, 1, t / m.time); return { ...S, pz: S.pz - .05 * q, py: S.py - .03 * q, lx: s.lx, rx: s.rx, lz: s.lz, rz: s.rz, rw: s.rw }; } }; }, // the blow itself is the first moment
  death: (R, o) => ({ ...once('death', o), body: true }), // falls backward and lies. The last moment is the resting pose
};
const blend = (a, b, t) => Object.fromEntries(Object.keys(REST).map(k => [k, Array.isArray(REST[k]) ? toward(a[k], b[k], t) : mix(a[k], b[k], t)]));

function settings(spec = {}, body = {}) {
  const base = { speed: 1, weight: clamp(body.weight ?? 1, .7, 1.8), posture: 0, arms: 1, sway: body.sway ?? 1, bounce: 1, stride: 1, width: 1, held: body.held || '' }, no = (o, more, where) => { for (const [k, v] of Object.entries(o)) { if (more.includes(k)) continue; if (!SET[k]) throw new Error(`${where}: "${k}" does not exist. Settings: ${Object.keys(SET).join(', ')}${more.length ? '. For one movement: ' + more.join(', ') : ''}`); if (typeof v !== 'number' || v < SET[k][0] || v > SET[k][1]) throw new Error(`${where}.${k} must be a number from ${SET[k][0]} to ${SET[k][1]} (${SET[k][2]})`); } };
  no(spec, [...NAMES, 'jump'], 'moves'); const all = Object.fromEntries(Object.entries(spec).filter(([k]) => SET[k]));
  return Object.fromEntries(NAMES.map(n => { const own = spec[n] ?? (n.startsWith('jump') ? spec.jump : undefined); if (own === false) return [n, null]; if (own != null && own !== true && typeof own !== 'object') throw new Error(`moves.${n} must be false or { settings }`); const q = own && own !== true ? own : {}; no(q, n === 'attack' ? ['style'] : [], 'moves.' + n); if (q.style && !STYLES.includes(q.style)) throw new Error(`moves.attack.style must be ${STYLES.join(' or ')}`); return [n, { ...base, ...all, ...q }]; }));
}

/* bones: rest pose. spec: `moves` of the character. body: { weight, sway, held: 'L' | 'R' | 'LR', still: true = arms keep the rest pose (they carry something) }
 * shape: { soles: [heel z, toe z] from the ankle, wide: half width at the hands, points: [{ p, w: [[bone, weight], ...] }] } */
function moveClips(bones, spec, body, shape) {
  if (spec === false) return []; const R = rigOf(bones, shape, body.still), out = [], set = settings(spec, body);
  for (const [name, o] of Object.entries(set)) { if (!o || (!R.legs && !['idle', 'attack', 'hurt'].includes(name))) continue; let flat = 0; const m = MOVES[name](R, o), n = m.n, times = [], poses = [];
    let states = Array.from({ length: n + 1 }, (_, i) => m.at(m.loop && i === n ? 0 : m.time * i / n)); if (/jump-land|attack|hurt/.test(name)) states = plant(R, states);
    for (let i = 0; i <= n; i++) { const t = m.time * i / n; let S = states[i]; if (!R.legs) S = { ...S, px: 0, py: 0, pz: 0, hx: 0, hy: 0, hz: 0 }; else if (!/walk|run|jump-air|death/.test(name)) S = settle(R, S, name === 'jump-land' ? .975 : .994);
      const p = solve(R, S); if (m.body && R.points) { const y = lowest(R, p), down = smooth(-.6, -.93, S.py), up = y < 0 ? y : y * down; if (up) { p.hips[1] -= up; const S2 = { ...S, py: p.hips[1] / R.leg }, p2 = solve(R, S2); p2.hips[1] -= min(0, lowest(R, p2)); p.turns = p2.turns; p.hips = p2.hips; } // the head rests on the ground: first the neck bends, for large heads and hats also the trunk rises
        const T = { ...S, py: p.hips[1] / R.leg }; for (let k = 0; k < 44 && R.heads.length && lowest(R, p, R.heads) < -.03; k++) { if (k < 14) T.gx += 3; else T.ux += 2; const q = solve(R, T); q.hips[1] -= min(0, lowest(R, q)); p.turns = q.turns; p.hips = q.hips; } if (R.soft.length) flat = max(flat, -lowest(R, p, R.soft)); } times.push(t); poses.push(p); }
    if (body.swing) body.swing(poses, times, { loop: m.loop, speed: m.move || 0, breeze: name === 'idle' ? 1 : .4 });
    const names = Object.keys(poses[0].turns).filter(b => R.at(b) && !(/^hand/.test(b) && poses.every(p => abs(p.turns[b][3]) > .99999))), tracks = names.map(b => { let last; return { bone: b, times, values: poses.flatMap(p => { let q = p.turns[b]; if (last && q.reduce((s, v, i) => s + v * last[i], 0) < 0) q = q.map(v => -v); return last = q; }) }; });
    if (R.legs) tracks.push({ bone: 'hips', path: 'move', times, values: poses.flatMap(p => p.hips) });
    out.push({ name: 'move|' + name, tracks, extras: { loop: !!m.loop, ...(m.move && { speed: m.move }), ...(m.hit && { hit: +m.hit.toFixed(3) }), ...(flat > .02 && { soft: flat }), ...(m.leave && { leave: +m.leave.toFixed(3) }) } }); }
  return out;
}
// what the movements need to know about the finished body. parts: [{ mesh, skin, hair: true for hair, soft: true for hanging cloth and hats, which do not hold the body up }] in the rest pose
function shapeOf(bones, parts) {
  const id = n => bones.findIndex(b => b.name === n), foot = id('foot.L'), arms = new Set(bones.map((b, i) => /arm|hand/.test(b.name) || b.finger ? i : -1)), S = bones.find(b => b.name === 'upperarm.L').head, W = bones.find(b => b.name === 'hand.L').head, E = bones.find(b => b.name === 'forearm.L').head, y = S[1] - hypot(...vsub(E, S)) - hypot(...vsub(W, E)), points = []; let lo = 9, hi = -9, wide = 0, total = 0;
  for (const p of parts) total += p.mesh.pos.length / 3; const step = max(1, Math.floor(total / 1400)); let c = 0;
  for (const { mesh: { pos }, skin, hair, soft } of parts) for (let i = 0; i < pos.length / 3; i++) { const p = [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]], j = skin.joints[4 * i]; let top = j, best = skin.weights[4 * i]; for (let k = 1; k < 4; k++) if (skin.weights[4 * i + k] > best) { best = skin.weights[4 * i + k]; top = skin.joints[4 * i + k]; }
    if (hair && (bones[top].name !== 'head' || p[1] < bones[top].head[1])) continue; // long hair may lie on the ground
    if (top === foot && p[1] < .09) { lo = min(lo, p[2]); hi = max(hi, p[2]); } if (!hair && !soft && !arms.has(top) && abs(p[1] - y) < .4) wide = max(wide, abs(p[0]));
    if ((soft ? i % max(1, Math.floor(pos.length / 450)) : c++ % step) === 0) points.push({ p, soft, w: [0, 1, 2, 3].filter(k => skin.weights[4 * i + k] > .02).map(k => [bones[skin.joints[4 * i + k]].name, skin.weights[4 * i + k]]) }); }
  return { points, wide, ...(foot >= 0 && hi > lo && { soles: [lo, hi].map(v => v - bones[foot].head[2]) }) };
}
module.exports = { between, moveClips, shapeOf, solve, rigOf, measured, blend, settings, SET, NAMES, LOOPS, REST };
