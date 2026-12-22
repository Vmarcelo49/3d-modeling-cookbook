/* Anime hair: a thin cap plus large tapered locks with a ridge. Locks are described by the points they pass through (head space);
 * drape() then keeps them outside the head and body, so points can be rough. */
const K = require('../../scripts/sdfkit.js');
const { clamp, mix, smooth, add, norm, cross, S2, tube, rgb, lerp3, hash } = K;
const { abs, hypot, sin, cos, sqrt, PI, max, min } = Math;
const RIDGE = [[1, 0], [.62, .5], [0, 1], [-.62, .5], [-1, 0], [0, -.55]]; // cross-section: crest outside, flatter inside

function drape(field, pts, lift, N = 18) { // resample the curve and push every point to at least lift(t) from the surface
  const c = K.curve(pts), e = .004;
  let out = Array.from({ length: N + 1 }, (_, i) => c(i / N));
  const push = (p, i) => {
    const L = lift(i / N);
    for (let k = 0; k < 4; k++) { const d = field(...p); if (d >= L) break; const g = norm([field(p[0] + e, p[1], p[2]) - d, field(p[0], p[1] + e, p[2]) - d, field(p[0], p[1], p[2] + e) - d]); p = add(p, g, L - d); }
    return p;
  };
  for (let k = 0; k < 3; k++) { out = out.map(push); if (k < 2) out = out.map((p, i) => i && i < N ? lerp3(p, lerp3(out[i - 1], out[i + 1], .5), .6) : p); } // smooth between pushes: no kinks at the shoulder
  return out;
}
const flipX = p => [-p[0], p[1], p[2]];
// profile of a lock: narrow root, full belly, long point
const lockShape = (root = .55, belly = .4) => t => t < belly ? mix(root, 1, smooth(0, belly, t)) : 1 - ((t - belly) / (1 - belly)) ** 1.75;

const R = [.03, .54, -.06]; // whorl
const flip = l => ({ ...l, p: l.p.map(flipX) });
const BACKS = {
  /* tied back: hair combed to one or two points, then a tail or a bun. P.tie: high | low | top | twin ; P.tail: false for a bun */
  tied: P => {
    const kind = P.tie || 'high', at = { high: [0, .36, -.42], low: [0, -.16, -.46], top: [0, .62, -.1], twin: [.42, .24, -.2] }[kind], L = P.hairLength || 1.35, back = [], balls = [], rings = [];
    if (!at) throw new Error('tie: high | low | top | twin');
    const roots = [[.13, .34, .32], [.25, .28, .24], [.33, .17, .15], [.37, .07, .03], [.36, -.08, -.15], [.31, -.22, -.21], [.2, -.3, -.3], [.07, -.33, -.34]], ends = kind === 'twin' ? [at, flipX(at)] : [at];
    for (const s of [1, -1]) for (const [i, r] of roots.entries()) { const e = kind === 'twin' && s < 0 ? ends[1] : ends[0], a = s > 0 ? r : flipX(r), m = norm(lerp3(a, e, .5)); back.push({ p: [a, lerp3(a, m.map(v => v * .5), .6), m.map(v => v * .5), e], w: .12, th: .045, over: .012 * (i % 2), back: true, belly: .5, root: .3, tuck: true, plain: true }); }
    if (kind === 'high' || kind === 'low') for (const x of [0, .11, -.11]) { const e = ends[0], a = [x, .5, .1], y = kind === 'high' ? .5 : .42; back.push({ p: [a, [x * 1.5, y + .02, -.16], [x * 1.3, mix(y, e[1], .55), -.4], e], w: .1, th: .045, over: .01, back: true, belly: .4, root: .6, plain: true }); } // over the crown
    if (kind === 'twin') for (const s of [1, -1]) for (const [y, z] of [[.5, .05], [.47, -.14], [.38, -.29], [.25, -.38], [.12, -.42], [-.02, -.42], [-.18, -.38]]) { const a = [.01 * s, y, z], e = s > 0 ? at : flipX(at), m = norm(lerp3(a, e, .5)); back.push({ p: [a, m.map(v => v * .5), e], w: .13, th: .045, over: .008, back: true, belly: .4, root: .75, plain: true }); }
    for (const e of ends) {
      const d = norm([e[0], e[1] * (kind === 'top' ? 1 : .5), e[2]]), side = norm(cross(abs(d[1]) > .9 ? [0, 0, 1] : [0, 1, 0], d)), o = add(e, d, .06); rings.push([o, d]);
      if (P.tail === false) { balls.push([add(o, d, P.bun ?? .13), P.bun ?? .17, d]); continue; }
      const n = 9; for (let i = 0; i < n; i++) { // tail: rises from the tie, then falls. Locks differ in length and swing, so it has volume from every side
        const a = i / n * 2 * PI, r = i ? 1 : 0, j = hash(i, 4, 2), sx = cos(a) * r, sd = sin(a) * r, len = L * mix(.78, 1.05, j), up = kind === 'low' ? 0 : .07, q = (out, y, sp) => add(add([o[0], o[1] + y, o[2]], [d[0], 0, d[2]].map(v => v * (kind === 'top' ? 0 : 1)), out + sd * sp * .7), side, sx * sp);
        const z = kind === 'top' ? -1 : 0, back0 = p => z ? [p[0], p[1], p[2] - .25] : p;
        back.push({ p: [e, add(q(.09, up, .05), [0, 0, 0]), back0(q(.2, up * .4, .12)), back0(q(.28, -.28 * len, .19)), back0(q(.25 + .03 * j, -.62 * len, .2)), back0(q(.2 + .1 * j, -len, .13))], w: .115, th: .07, back: true, belly: .42, root: .4, free: true });
      }
    }
    return { back, balls, rings };
  },
  /* chin to neck length, tips turning in. P.hairLength .55 to .8 */
  bob: P => {
    const L = P.hairLength || .66, back = [], n = 10; for (let layer = 0; layer < 2; layer++) for (let i = 0; i < n + layer; i++) { const a = mix(-2.0, 2.0, i / (n - 1 + layer)), j = hash(i, layer, 8), sx = sin(a), cz = -cos(a), q = (r, y) => [sx * r, y, -.04 + cz * r], end = -L + .07 * j - .1 * layer; back.push({ p: [R, q(.34, .33), q(.46, .02), q(.5, end * .55), q(.42, end)], w: [.17, .15][layer], th: .055, over: (1 - layer) * .03, back: true, belly: .6, root: .35 }); }
    return { back, side: [1, -1].map(s => ({ p: [[.03 * s, .5, .0], [.33 * s, .28, .16], [.41 * s, .0, .15], [.42 * s, -.25, .17], [.34 * s, -.5, .22]], w: .1 })) };
  },
};
const STYLES = {
  /* long: center-swept bangs, face-framing side locks, a wide back to the waist */
  long: P => {
    const L = P.hairLength || 1.9, front = [
      { p: [[.04, .5, .05], [.0, .4, .36], [-.045, .2, .42], [-.03, -.035, .405]], w: .078 },
      { p: [[.05, .5, .05], [.12, .39, .33], [.17, .2, .38], [.125, .0, .385]], w: .1 },
      { p: [[.06, .5, .03], [.24, .34, .25], [.3, .14, .29], [.255, -.06, .325]], w: .1 },
      { p: [[.02, .5, .05], [-.11, .39, .33], [-.175, .2, .375], [-.16, -.015, .375]], w: .1 },
      { p: [[.0, .5, .03], [-.23, .34, .25], [-.3, .13, .29], [-.27, -.08, .315]], w: .105 },
      { p: [[.045, .5, .05], [.05, .4, .37], [.07, .2, .43], [.045, .07, .42]], w: .036, over: .02 },
      { p: [[.0, .5, .04], [-.17, .37, .33], [-.24, .18, .37], [-.225, .03, .37]], w: .034, over: .02 },
    ], side = [1, -1].flatMap(s => [
      { p: [[.03 * s, .5, .0], [.31 * s, .3, .18], [.385 * s, .02, .19], [.365 * s, -.28, .215], [.33 * s, -.62 - .06 * s, .2]], w: .092 },
      { p: [[.03 * s, .5, -.04], [.36 * s, .24, .05], [.425 * s, -.08, .06], [.43 * s, -.45, .08], [.36 * s, -.95 + .07 * s, .14]], w: .1 },
      { p: [[.03 * s, .5, 0], [.33 * s, .28, .14], [.41 * s, .0, .135], [.41 * s, -.22, .15], [.45 * s, -.42, .19]], w: .036, over: .025 }]), back = [];
    const n = 9; for (let layer = 0; layer < 3; layer++) for (let i = 0; i < n + layer; i++) {
      const a = mix(-1.95, 1.95, (i + .0) / (n - 1 + layer)), j = hash(i, layer, 5), sx = sin(a), cz = -cos(a), len = L * mix(.86, 1.04, j) * (1 - .14 * abs(sx)) * [.84, .72, 1][layer];
      const wv = i % 2 ? 1 : -1, q = (r, y, zf = 1) => [sx * r, y, -.04 + cz * r * zf];
      back.push({ p: [R, q(.34, .33), q(.45, .0), q(.46, -.4), q(.49 + .03 * wv, -.4 - (len - .4) * .35), q(.56 - .05 * wv, -.4 - (len - .4) * .7), q(.5 + .16 * j, -len)].map((p, k) => [p[0] + (k > 2 ? .03 * wv * (k % 2 ? 1 : -1) : 0), p[1], p[2]]), w: [.2, .15, .17][layer], th: .05, over: layer * .045, back: true, belly: .5, root: .35 });
    }
    return { front, side, back };
  },
  /* short: layered, tips turning outward */
  short: P => {
    const front = [
      { p: [[-.04, .5, .04], [.03, .41, .36], [.085, .22, .42], [.05, -.02, .41]], w: .088 }, { p: [[-.06, .5, .04], [-.07, .4, .36], [-.07, .2, .425], [-.12, -.045, .4]], w: .095 },
      { p: [[-.02, .5, .03], [.17, .38, .31], [.235, .18, .355], [.19, -.03, .37]], w: .1 }, { p: [[-.07, .5, .03], [-.2, .37, .3], [-.265, .16, .335], [-.27, -.07, .33]], w: .1 },
      { p: [[.0, .5, .02], [.29, .31, .2], [.355, .09, .23], [.32, -.14, .275]], w: .09 }, { p: [[-.08, .5, .02], [-.3, .3, .2], [-.36, .07, .22], [-.335, -.17, .26]], w: .09 },
      { p: [[-.05, .5, .04], [-.01, .42, .38], [.0, .23, .44], [-.035, .08, .43]], w: .04, over: .025 }, { p: [[-.03, .5, .04], [.12, .41, .35], [.17, .24, .41], [.13, .1, .42]], w: .036, over: .025 }], side = [], back = [];
    const rows = [[.12, 8, .19, .16, .1], [-.06, 9, .4, .15, .085], [-.2, 9, .56, .14, .06]]; // tip height, count, hash seed, width, flick
    rows.forEach(([y, n, seed, w, fl], r) => { for (let i = 0; i < n; i++) {
      const a = mix(-2.05, 2.05, (i + (r % 2) * .35) / (n - .65)), j = hash(i, seed), sx = sin(a), cz = -cos(a), q = (rad, h) => [sx * rad, h, -.04 + cz * rad], yy = y - .1 * j - .1 * max(0, cz);
      back.push({ p: [R, q(.25, .44), q(.4, .26), q(.45, mix(.2, yy, .55)), q(.45 + fl + .05 * j, yy)], w, th: .05, over: (2 - r) * .028, back: true, belly: .5, root: .4 });
    } });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .3; back.push({ p: [R, [R[0] + sin(a) * .12, .53, R[2] + cos(a) * .12], [R[0] + sin(a) * .27, .47, R[2] + cos(a) * .27], [R[0] + sin(a) * .4, .4 + .03 * hash(i, 2), R[2] + cos(a) * .38]], w: .1, over: .07, belly: .5, root: .3, back: true }); }
    return { front, side, back };
  },
};

const FACIAL = { // beard: [length below the chin, width of the row, locks reach up the cheeks, mustache]
  mustache: [0, 0, 0, 1], goatee: [.22, .3, 0, 1], short: [.13, 1, 1, 1], full: [.42, 1, 1, 1], long: [1.05, 1, 1, 1],
};
function beardLocks(kind, field) {
  if (!FACIAL[kind]) throw new Error('beard: ' + Object.keys(FACIAL).join(' | '));
  const [L, wide, up, mus] = FACIAL[kind], out = [], on = (x, y) => { const p = K.project(field, [x, y, 1.5], [0, 0, -1]); return p ? p[2] : .2; };
  if (L) for (let layer = 0; layer < 2; layer++) { const n = layer ? 7 : 8; for (let i = 0; i < n; i++) { // rows from ear to ear; tips gather toward the middle
    const s = (i / (n - 1) * 2 - 1) * (layer ? .8 : 1) * (wide < 1 ? wide : 1), a = abs(s), x = s * .325, y = up ? mix(-.405, -.2, a ** 2.2) : -.4, z = a > .8 ? .13 - .1 * (a - .8) : on(x, y), len = L * (1 - .55 * a ** 1.5) * (layer ? 1 : .8) * mix(.85, 1.1, hash(i, layer, 6)) + .1;
    out.push({ p: [[x, y + .03, z - .02], [x * 1.02, y - .1, z + .035], [x * mix(1, .75, L), y - .1 - len * .5, z + .06 - .03 * L], [x * mix(.9, .3, min(1, L)) + .03 * (hash(i, 3) - .5), y - .1 - len, z + .05 - .08 * L]], w: wide < 1 ? .06 : .085, th: .045, over: layer * .03, belly: .4, root: .55 }); } }
  if (mus) for (const s of [1, -1]) out.push({ p: [[.0, -.232, on(0, -.24) + .0], [.05 * s, -.245, on(.05, -.25) + .03], [.12 * s, -.3, on(.12, -.3) + .03], [.175 * s, L > .3 ? -.47 : -.34, on(.17, -.34) + .03]], w: .038, th: .03, belly: .35, root: .6 });
  return out;
}

function makeHair(P, H, body, q = 1) { // body: distance field of the clothed body in head space, so long hair rests on it
  const shines = [], hi = P.shineY ?? .3, own = STYLES[P.hair] && STYLES[P.hair](P), back = own || (BACKS[P.hair] && BACKS[P.hair](P));
  if (!back) throw new Error(`hair "${P.hair}": use ${[...Object.keys(STYLES), ...Object.keys(BACKS)].join(', ')} or none`);
  const bangs = P.bangs ? { center: 'long', side: 'short' }[P.bangs] : own ? P.hair : 'long'; if (!bangs && P.bangs !== 'none') throw new Error('bangs: center | side | none');
  const loose = [1, -1].map(s => ({ p: [[.03 * s, .5, 0], [.33 * s, .28, .16], [.4 * s, .02, .17], [.385 * s, -.3 + .05 * s, .2]], w: .06 })); // thin strands in front of the ears
  const st = { front: bangs ? (own && bangs === P.hair ? own.front : STYLES[bangs](P).front) : [], side: P.bangs === 'none' ? [] : back.side || loose, back: [...back.back, ...(P.bangs === 'none' && P.hair !== 'tied' ? [0, .11, -.11, .21, -.21, .29, -.29, .35, -.35].map((x, i) => ({ p: [[x, .33 - .55 * x * x * 2, .33 - 1.1 * x * x], [x * 1.12, .47 - .5 * x * x, .2 - .5 * x * x], [x * 1.2, .5 - .9 * x * x, -.05], [x * 1.15, .3, -.36]], w: .1, th: .045, over: .05 + .012 * (i % 2), back: true, tuck: true })) : []), ...(P.locks || [])], balls: back.balls || [], rings: back.rings || [] };
  const base = rgb(P.hairColor), tip = rgb(P.hairTip || P.hairColor), field = (x, y, z) => min(H.base(x, y, z), body ? body(x, y, z) : 1e9), out = p => norm([p[0], (p[1] - .05) * smooth(-.35, .2, p[1]), p[2] + .04]);
  const locks = [...st.back, ...st.side, ...st.front].map((l, i) => {
    const over = l.over || 0, long = l.p.length > 5, N = long ? 17 : 12, pts = drape(field, l.p, t => l.tuck ? mix(-.03, .05 + over, smooth(0, .5, t)) : .05 + over, N), tone = 1 + .07 * (hash(i, 7) - .5);
    const W = l.w, TH = l.th || .034, f = lockShape(l.root, l.belly);
    if (P.shine !== false && W > .06) { // shine: a lens on the crest of each lock, all at about the same height, so together they form a broken ring
      const c = K.curve(pts), h0 = hi + .05 * (hash(i, 3) - .5); let t0 = -1; for (let t = .06; t < .8; t += .01) if (c(t)[1] > h0 && c(t + .01)[1] <= h0) t0 = t;
      const len = .03 + .03 * hash(i, 9), sp = hypot(...K.vsub(c(min(1, t0 + .05)), c(t0))) / .05;
      if (t0 > 0) shines.push(K.sheet((u, v) => { const s = (u * 2 - 1) * .74, e = 1 - abs(s / .74), t = t0 + (v - .3) * len * 1.7 * (v < .3 ? e ** .5 : e ** .8 * (.8 + .2 * Math.cos(s * 8.5))) / sp, q = c(t), T = norm(K.vsub(c(t + .01), c(t - .01))), S = norm(K.cross(T, norm(out(q)))), U = K.cross(S, T); return add(add(q, S, s * W * f(t)), U, (1 - .806 * abs(s)) * TH * f(t) + .003); }, 8, 3, lerp3(base, [1, .97, 1], P.shineAmount ?? .5)));
    }
    return tube(pts, { w: l.w, th: l.th || .034, out, section: RIDGE, N, shape: l.tuck ? t => t < .3 ? mix(.04, 1, sqrt(t / .3)) : lockShape(l.root, .3)(t) : lockShape(l.root, l.belly), // combed-back hair starts as a wisp at the hairline
      color: t => lerp3(base, tip, smooth(.45, 1, t) * (P.hairTip && !l.plain ? 1 : 0)).map(v => clamp(v * tone)) });
  });
  // cap: closes every gap between locks; its edge stays hidden below them
  const line = z => z > .1 ? mix(.0, .24, smooth(.1, .3, z)) : mix(.0, P.hair === 'short' ? -.25 : -.34, smooth(.1, -.25, z)), dark = base.map((v, i) => v * (P.hair === 'tied' || P.bangs === 'none' ? [.9, .87, .9] : base[0] + base[1] + base[2] > 2.1 ? [.84, .82, .87] : [.72, .68, .76])[i]), cf = (x, y, z) => H.base(x, y, z) - .022;
  let cap = K.surfaceNets(cf, { lo: [-.44, -.42, -.48], hi: [.44, .56, .42], h: .03 / q, color: () => dark }); const ear = P.hair === 'tied' ? (x, y, z) => (hypot((y + .09) / .135, (z + .025) / .085) - 1) * .1 : () => 1; cap = K.trim(cap, (x, y, z) => min(y - line(z), ear(x, y, z))); // tied hair leaves the ears free
  cap = K.simplify(cap, { tol: .003, sdf: cf });
  const knots = st.balls.map(([o, r, d]) => { const f = (x, y, z) => { const p = K.vsub([x, y, z], o), a = K.dot(p, d), t = Math.atan2(K.dot(p, norm(K.cross([.2, .9, .3], d))), K.dot(p, norm(K.cross(d, norm(K.cross([.2, .9, .3], d)))))); return hypot(...p) - r + .016 * abs(sin(t * 2 + a / r * 2.4)); }; return K.simplify(K.surfaceNets(f, { lo: o.map(v => v - r - .05), hi: o.map(v => v + r + .05), h: .022, color: () => base }), { tol: .003, sdf: f }); });
  let m = K.merge([cap, ...locks, ...knots]);
  if (P.hair === 'long') { const tone = c => c.map((v, i) => v * (base[0] + base[1] + base[2] > 2.1 ? [.85, .82, .88] : [.66, .6, .74])[i]); m = K.paint(m, (x, y, z, nx, ny, nz) => y < -.2 ? (nx * x + nz * (z + .1)) / hypot(x, z + .1, .05) + .25 : 1, (x, y) => tone(lerp3(base, tip, P.hairTip ? smooth(-.35, -(P.hairLength || 1.9) * .9, y) : 0))); } // the side facing the body is darker
  m = K.bendNormals(m, (x, y, z) => [[x, (y - .05) * smooth(-.5, .1, y) + .12, z + .04], .5]);
  // the same locks seen from the front, moved down: painted on the forehead as their shadow
  const sh = [...st.front, ...st.side].map(l => { const c = drape(field, l.p, () => .03, 10); return S2.stroke(c.map(p => [p[0] + .012, p[1] - .035]), l.w * .95, lockShape(l.root, l.belly), 10); });
  const ball = (x, y, z) => [[x, (y - .05) * smooth(-.5, .1, y) + .12, z + .04], .5];
  const ties = st.rings.map(([o, d]) => { const f = (x, y, z) => { const p = K.vsub([x, y, z], o), a = K.dot(p, d); return hypot(max(0, sqrt(max(0, K.dot(p, p) - a * a)) - .062), max(0, abs(a) - .02)) - .018; }; return K.simplify(K.surfaceNets(f, { lo: o.map(v => v - .13), hi: o.map(v => v + .13), h: .013, color: () => rgb(P.tieColor || '#c8443c') }), { tol: .002, sdf: f }); });
  return { mesh: m, ties: ties.length ? K.merge(ties) : null, shine: shines.length ? K.bendNormals(K.merge(shines), ball) : null, shadow: S2.any(...sh) };
}
// beard and mustache, separate from the hair so a bald head can have one
function makeBeard(P, H, body) {
  const base = rgb(P.beardColor || P.hairColor), field = (x, y, z) => min(H.base(x, y, z), body ? body(x, y, z) : 1e9), out = p => norm([p[0], .1 * p[1], p[2] - .02]);
  const m = K.merge(beardLocks(P.beard, H.base).map((l, i) => tube(drape(field, l.p, t => t < .1 ? .0 : .03 + l.over * 1 || .03, 14), { w: l.w, th: l.th, out, section: RIDGE, N: 14, shape: lockShape(l.root, l.belly), color: base.map(v => clamp(v * (1 + .08 * (hash(i, 7) - .5)))) })));
  return K.bendNormals(m, (x, y, z) => [[x, .1, z + .1], .4]);
}
module.exports = { makeBeard, FACIAL, makeHair, STYLES, BACKS, drape, lockShape, RIDGE };
