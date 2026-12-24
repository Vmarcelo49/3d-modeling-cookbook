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
/* Hairline: height over the angle from the front (0 = middle of the forehead, 1.5 = ear). High in the middle, a soft corner at the temple, never a straight cut. */
const LINE = [[0, .262], [.22, .276], [.45, .268], [.68, .225], [.88, .13], [1.06, .035], [1.2, 0], [4, 0]];
const hairline = a => { a = abs(a); const i = max(1, LINE.findIndex(q => q[0] >= a)), [a0, y0] = LINE[i - 1], [a1, y1] = LINE[i]; return mix(y0, y1, clamp((a - a0) / (a1 - a0))); };
// hair tucked behind the ear on side s: a fan of locks from the whorl that meets behind the ear, the front one on top, and one thin strand beside the face
const tucked = s => [...[[1.6, 1.75], [1.3, 1.5], [1.02, 1.28], [.76, 1.06]].map(([hi, lo], i) => ({
  p: [R, [sin(hi) * .3 * s, .43, -.03 + cos(hi) * .3], [sin(lo) * .385 * s, .2, -.03 + cos(lo) * .385], [.4 * s, .05 + .012 * i, -.1], [.395 * s, -.12, -.19], [.37 * s, -.32, -.22]].slice(0, 5), w: .1, th: .032, over: -.012 + .014 * i, back: true, belly: .5, root: .5, plain: true })),
  { p: [[.03 * s, .5, 0], [.33 * s, .27, .17], [.39 * s, .02, .145], [.375 * s, -.24, .16], [.34 * s, -.46, .19]], w: .032, over: -.01 }];
const isTucked = (P, s) => P.tuck === 'both' || P.tuck === (s > 0 ? 'L' : 'R');
const BACKS = {
  /* tied back: hair combed to one or two points, then a tail or a bun. P.tie: high | low | top | twin ; P.tail: false for a bun */
  tied: (P, fit) => { // fit(point, lift): the point moved to that distance from the skull
    const kind = P.tie || 'high', spot = { high: [0, .35, -.4], low: [0, -.2, -.38], top: [0, .54, -.1], twin: [.42, .24, -.2] }[kind], L = P.hairLength || 1.35, back = [], balls = [], rings = [];
    if (!spot) throw new Error('tie: high | low | top | twin');
    const at = fit(spot, kind === 'top' ? .05 : .03), ends = kind === 'twin' ? [at, flipX(at)] : [at], mid = [0, .1, -.04], bare = P.bangs === 'none';
    // combed: from the hairline over the round of the skull to the tie. Hair from the forehead first rises over the crown
    const comb = (a, e, o = {}) => { const u = norm(K.vsub(a, mid)), v = norm(K.vsub(e, mid)), m = norm(add(add(u, v), [0, 1, 0], 2 * max(0, u[2] - .35) * (kind === 'low' ? 1 : .5) + (kind === 'low' && a[1] > 0 ? .55 * abs(u[0]) : 0))), go = (d, l) => fit(add(mid, d, .45), l);
      back.push({ p: [fit(a, -.006), go(norm(add(add([0, 0, 0], u, .6), m, .5)), .035), go(m, .04), go(norm(add(m, v)), .04), e], w: .11, th: .036, over: 0, back: true, belly: .5, root: .3, tuck: true, plain: true, lie: .03, ...o }); };
    const front = [0, .24, .47, .7, .92].map(f => { const y = hairline(f) + .004; return [sin(f) * .42, y, -.05 + cos(f) * .42]; }), side = [[.37, .06, .04], [.36, -.04, -.15], [.3, -.14, -.22], [.19, -.2, -.27], [.065, -.215, -.3]];
    for (const s of [1, -1]) for (const [i, r] of [...(bare ? front.slice(1) : [[.2, .44, .1], [.29, .32, .1], [.35, .19, .1]]), ...side].entries()) comb(s > 0 ? r : flipX(r), kind === 'twin' && s < 0 ? ends[1] : ends[0], { over: .014 * (i % 2), ...(r[1] < -.1 && { w: .075, over: 0 }) }); // narrow at the nape, or a roll forms there
    if (kind !== 'twin') { if (bare) comb(front[0], ends[0], { over: .02, w: .1 }); else if (kind !== 'top') for (const x of [0, .11, -.11]) comb([x, .5, .1], ends[0], { over: .01, w: .1, tuck: false, root: .6 }); } // over the crown
    else for (const s of [1, -1]) for (const [y, z] of [...(bare ? [[.28, .34], [.42, .22]] : []), [.5, .05], [.47, -.14], [.38, -.29], [.25, -.38], [.12, -.42], [-.02, -.42], [-.18, -.38]]) { const a = fit([.01 * s, y, z], .02), e = s > 0 ? at : flipX(at); back.push({ p: [a, fit(lerp3(a, e, .5), .055), e], w: .13, th: .045, over: .008, back: true, belly: .4, root: .75, plain: true }); }
    for (const e of ends) {
      const d = norm(kind === 'low' ? [0, -.45, -1] : [e[0], e[1] * (kind === 'top' ? 1 : .5), e[2]]), side = norm(cross(abs(d[1]) > .9 ? [0, 0, 1] : [0, 1, 0], d)), o = add(e, d, .045); rings.push([o, d]);
      if (P.tail === false) { balls.push([add(o, d, P.bun ?? .13), P.bun ?? .17, d]); continue; }
      const n = 9; for (let i = 0; i < n; i++) { // tail: rises from the tie, then falls. Locks differ in length and swing, so it has volume from every side
        const a = i / n * 2 * PI, r = i ? 1 : 0, j = hash(i, 4, 2), sx = cos(a) * r, sd = sin(a) * r, len = L * mix(.78, 1.05, j), up = kind === 'low' ? 0 : .07, near = kind === 'low' ? .6 : 1, q = (out, y, sp) => add(add([o[0], o[1] + y, o[2]], [d[0], 0, d[2]].map(v => v * (kind === 'top' ? 0 : 1)), out * near + sd * sp * .7), side, sx * sp);
        const z = kind === 'top' ? -1 : 0, back0 = p => z ? [p[0], p[1], p[2] - .25] : p;
        back.push({ p: [e, add(q(.09, up, .05), [0, 0, 0]), back0(q(.2, up * .4, .12)), back0(q(.28, -.28 * len, .19)), back0(q(.25 + .03 * j, -.62 * len, .2)), back0(q(.2 + .1 * j, -len, .13))], w: .115, th: .07, back: true, belly: .42, root: .4, axis: q(.24, 0, 0) });
      }
    }
    return { back, balls, rings };
  },
  /* chin to neck length, tips turning in. P.hairLength .5 to .7, longer ones would fold on the shoulders */
  bob: P => {
    const L = min(P.hairLength || .66, .7), back = [], n = 10; for (let layer = 0; layer < 2; layer++) for (let i = 0; i < n + layer; i++) { const a = mix(-1.65, 1.65, i / (n - 1 + layer)), j = hash(i, layer, 8), sx = sin(a), b = isTucked(P, sx) ? clamp(a, -1, 1) : a, q = (r, y, g = a) => [sin(g) * r, y, -.04 - cos(g) * r], end = -L + .07 * j - .1 * layer; back.push({ p: [R, q(.34, .33, b), q(.46, .02, b), q(.5, end * .55, (a + b) / 2), q(.42, end)], w: [.17, .15][layer], th: .055, over: (1 - layer) * .045 + .02 * (i % 2), back: true, belly: .6, root: .35 }); }
    return { back, side: [1, -1].flatMap(s => isTucked(P, s) ? tucked(s) : [{ p: [[.03 * s, .5, .0], [.34 * s, .28, .1], [.415 * s, .0, .085], [.42 * s, -.25, .12], [.34 * s, -.5, .19]], w: .085 }]) };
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
    ], side = [1, -1].flatMap(s => isTucked(P, s) ? tucked(s) : [
      // side locks end behind the outer corner of the eye (z below .17 at eye height), or the profile loses its eye
      { p: [[.03 * s, .5, .0], [.32 * s, .3, .1], [.39 * s, .02, .085], [.375 * s, -.28, .12], [.335 * s, -.62 - .06 * s, .16]], w: .08 },
      { p: [[.03 * s, .5, -.04], [.365 * s, .24, -.03], [.43 * s, -.08, -.03], [.435 * s, -.45, .02], [.365 * s, -.95 + .07 * s, .1]], w: .1 },
      { p: [[.03 * s, .5, 0], [.34 * s, .28, .1], [.415 * s, .0, .1], [.41 * s, -.22, .13], [.45 * s, -.42, .18]], w: .034, over: .025 }]), back = [];
    const n = 9; for (let layer = 0; layer < 3; layer++) for (let i = 0; i < n + layer; i++) {
      const a = mix(-1.62, 1.62, i / (n - 1 + layer)), // no lock of the back reaches past the ear, so the eye stays free from the side
        j = hash(i, layer, 5), sx = sin(a), len = L * mix(.86, 1.04, j) * (1 - .14 * abs(sx)) * [.84, .72, 1][layer], b = isTucked(P, sx) ? clamp(a, -1, 1) : a;
      // neighbors swing together (a slow wave over the angle) and every second lock lies clearly higher: then their order never changes on the way down and the borders stay clean lines
      const top = i % 2, fall = k => a * mix(1, [1, .8, .66, .6][k], smooth(.8, 1.6, abs(a))), /* below the shoulder the outer locks hang behind the arm, not through the sleeve */ sway = k => .035 * sin(k * 2.1 + a * 1.3 + layer), q = (r, y, k = 0, g = a) => [sin(g) * (r + sway(k + 1) * .6 * (k > 0)) + (k > 0 ? sway(k) : 0), y, -.04 - cos(g) * (r + sway(k + 1) * .6 * (k > 0))];
      back.push({ p: [R, q(.34, .33, 0, b), q(.45, .0, 0, b), q(.46, -.4, 0, (a + b) / 2), q(.49, -.4 - (len - .4) * .35, 1, fall(1)), q(.55, -.4 - (len - .4) * .7, 2, fall(2)), q(.5 + .16 * j, -len, 3, fall(3))], w: [.2, .16, .18][layer] * (top ? .78 : 1.08), th: top ? .055 : .045, over: layer * .05 + .036 * top, back: true, belly: .5, root: .35 });
    }
    return { front, side, back };
  },
  /* short: layered, tips turning outward */
  short: P => {
    const front = [
      { p: [[-.04, .5, .04], [.03, .41, .36], [.085, .22, .42], [.05, -.02, .41]], w: .088 }, { p: [[-.06, .5, .04], [-.07, .4, .36], [-.07, .2, .425], [-.12, -.045, .4]], w: .095 },
      { p: [[-.02, .5, .03], [.17, .38, .31], [.235, .18, .355], [.19, -.03, .37]], w: .1 }, { p: [[-.07, .5, .03], [-.2, .37, .3], [-.265, .16, .335], [-.27, -.07, .33]], w: .1 },
      { p: [[.0, .5, .02], [.3, .31, .15], [.375, .09, .13], [.365, -.14, .13]], w: .08 }, { p: [[-.08, .5, .02], [-.31, .3, .15], [-.38, .07, .13], [-.37, -.17, .125]], w: .08 }, // beside the eye: hangs at the temple, behind the outer corner, or it covers the eye from the side
      { p: [[-.05, .5, .04], [-.01, .42, .38], [.0, .23, .44], [-.035, .08, .43]], w: .04, over: .025 }, { p: [[-.03, .5, .04], [.12, .41, .35], [.17, .24, .41], [.13, .1, .42]], w: .036, over: .025 }], side = [], back = [];
    const rows = [[.12, 8, .19, .16, .1], [-.06, 9, .4, .15, .085], [-.2, 9, .56, .14, .06]]; // tip height, count, hash seed, width, flick
    rows.forEach(([y, n, seed, w, fl], r) => { for (let i = 0; i < n; i++) {
      const a = mix(-1.8, 1.8, (i + (r % 2) * .35) / (n - .65)), j = hash(i, seed), sx = sin(a), cz = -cos(a), q = (rad, h) => [sx * rad, h, -.04 + cz * rad], yy = y - .1 * j - .1 * max(0, cz);
      back.push({ p: [R, q(.25, .44), q(.4, .26), q(.45, mix(.2, yy, .55)), q(.45 + fl + .05 * j, yy)], w, th: .05, over: (2 - r) * .028, back: true, belly: .5, root: .4 });
    } });
    for (let i = 0; i < 7; i++) { const a = mix(-1.15, 1.15, i / 6), sx = sin(a), cz = -cos(a), q = (rad, h) => [sx * rad, h, -.04 + cz * rad]; back.push({ p: [q(.4, .1), q(.4, -.12), q(.34, -.26), q(.3, -.4 - .05 * hash(i, .7))], w: .1, th: .035, over: -.02, back: true, belly: .35, root: .7 }); } // nape: short locks that end on the neck
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .3; back.push({ p: [R, [R[0] + sin(a) * .12, .53, R[2] + cos(a) * .12], [R[0] + sin(a) * .27, .47, R[2] + cos(a) * .27], [R[0] + sin(a) * .4, .4 + .03 * hash(i, 2), R[2] + cos(a) * .38]], w: .1, over: .07, belly: .5, root: .3, back: true }); }
    return { front, side, back };
  },
};

const FACIAL = { // beard: [length below the chin, width of the row, locks reach up the cheeks, mustache]
  mustache: [0, 0, 0, 1], goatee: [.22, .3, 0, 1], short: [.13, 1, 1, 1], full: [.42, 1, 1, 1], long: [1.05, 1, 1, 1],
};
function beardLocks(kind, field, mouth) {
  if (!FACIAL[kind]) throw new Error('beard: ' + Object.keys(FACIAL).join(' | '));
  const [L, wide, up, mus] = FACIAL[kind], out = [], on = (x, y) => { const p = K.project(field, [x, y, 1.5], [0, 0, -1]); return p ? p[2] : .2; };
  if (L) for (let layer = 0; layer < 2; layer++) { const n = layer ? 7 : 8; for (let i = 0; i < n; i++) { // rows from ear to ear; tips gather toward the middle
    const s = (i / (n - 1) * 2 - 1) * (layer ? .8 : 1) * (wide < 1 ? wide : 1), a = abs(s), x = s * .3, y = up ? mix(-.425, -.25, a ** 2.2) : -.42, z = a > .8 ? .13 - .1 * (a - .8) : on(x, y), len = L * (1 - .55 * a ** 1.5) * (layer ? 1 : .8) * mix(.85, 1.1, hash(i, layer, 6)) + .1;
    out.push({ p: [[x, y + .035, z - .02], [x * 1.0, y - .08, z + .03], [x * mix(1, .75, L), y - .1 - len * .5, z + .06 - .03 * L], [x * mix(.9, .3, min(1, L)) + .03 * (hash(i, 3) - .5), y - .1 - len, z + .05 - .08 * L]], w: wide < 1 ? .06 : .085, th: .045, over: layer * .02 - .012 * smooth(.5, 1, a), belly: .5, root: .12 }); } }
  if (mus) for (const s of [1, -1]) out.push({ p: [[.0, mouth + .052, on(0, mouth + .052) + .03], [.05 * s, mouth + .044, on(.05, mouth + .044) + .035], [.11 * s, mouth + .005, on(.11, mouth) + .03], [.15 * s, L > .3 ? mouth - .14 : mouth - .035, on(.14, mouth - .03) + .03]], w: .034, th: .03, belly: .35, root: .6 });
  return out;
}

function makeHair(P, H, body, q = 1) { // body: distance field of the clothed body in head space, so long hair rests on it
  if (P.tuck && !/^(L|R|both)$/.test(P.tuck)) throw new Error('tuck: L | R | both (hair behind the ear)');
  const fit = (p, l) => { const e = .004, f = H.away; for (let k = 0; k < 8; k++) { const d = f(...p), g = norm([f(p[0] + e, p[1], p[2]) - d, f(p[0], p[1] + e, p[2]) - d, f(p[0], p[1], p[2] + e) - d]); p = add(p, g, l - d); } return p; };
  const shines = [], hi = P.shineY ?? .3, own = STYLES[P.hair] && STYLES[P.hair](P), back = own || (BACKS[P.hair] && BACKS[P.hair](P, fit));
  if (!back) throw new Error(`hair "${P.hair}": use ${[...Object.keys(STYLES), ...Object.keys(BACKS)].join(', ')} or none`);
  const bangs = P.bangs ? { center: 'long', side: 'short' }[P.bangs] : own ? P.hair : 'long'; if (!bangs && P.bangs !== 'none') throw new Error('bangs: center | side | none');
  const loose = [1, -1].map(s => ({ p: [[.03 * s, .5, 0], [.34 * s, .28, .13], [.405 * s, .02, .115], [.39 * s, -.3 + .05 * s, .15]], w: .055 })); // thin strands in front of the ears
  const st = { front: bangs ? (own && bangs === P.hair ? own.front : STYLES[bangs](P).front) : [], side: P.bangs === 'none' ? [] : back.side || loose, back: [...back.back, ...(P.bangs === 'none' && P.hair !== 'tied' ? [0, .22, -.22, .45, -.45, .68, -.68, .9, -.9].map((f, i) => { const x = sin(f), c = cos(f), y = hairline(f) + .004; return { p: [fit([x * .42, y, -.05 + c * .42], -.006), fit([x * .4, y + .13, -.05 + c * .3], .035), fit([x * .36, .5 - .1 * x * x, -.05], .05), fit([x * .4, .3, -.34], .05)], w: .11, th: .036, over: .014 * (Math.ceil(i / 2) % 2), back: true, belly: .5, root: .3, tuck: true, plain: true }; }) : []), ...(P.locks || [])], balls: back.balls || [], rings: back.rings || [] };
  const base = rgb(P.hairColor), tip = rgb(P.hairTip || P.hairColor), field = (x, y, z) => min(H.away(x, y, z), body ? body(x, y, z) : 1e9), out = p => norm([p[0], (p[1] - .05) * smooth(-.35, .2, p[1]), p[2] + .04]);
  /* streak: { color, at, width } or a list: whole locks in another color. at: degrees from the middle of the forehead, + = the character's left, 180 = back; mirror: true for both sides */
  const every = [...st.back, ...st.side, ...st.front], streaks = [].concat(P.streak || []).flatMap(s => { const no = Object.keys(s).find(k => !['color', 'at', 'width', 'mirror'].includes(k)); if (no) throw new Error(`streak: "${no}" does not exist. Available: color, at, width, mirror`); if (!/^#[0-9a-f]{6}$/i.test(s.color || '')) throw new Error('streak needs a color like "#aabbcc"'); if (typeof s.at !== 'number') throw new Error('streak needs "at": degrees around the head, 0 middle of the forehead, + the left of the character, - the right, 180 the back'); const a = s.at; return s.mirror ? [{ ...s, at: a }, { ...s, at: -a }] : [{ ...s, at: a }]; });
  const where = every.map(l => { const p = K.curve(l.p)(.55); return Math.atan2(p[0], p[2] + .05) * 180 / PI; }), dyed = every.map(() => null);
  for (const s of streaks) { const gap = where.map(a => abs(((a - s.at) % 360 + 540) % 360 - 180)), in_ = gap.map((g, i) => i).filter(i => gap[i] <= (s.width ?? 24) / 2); for (const i of in_.length ? in_ : [gap.indexOf(min(...gap))]) dyed[i] = rgb(s.color); } // at least the nearest lock
  const locks = every.map((l, i) => {
    const over = l.over || 0, long = l.p.length > 5, N = max(9, Math.round((long ? 26 : 14) * min(1, q))), pts = drape(l.tuck ? H.away : field, l.p, t => l.tuck ? mix(-.03, (l.lie ?? .045) + over, smooth(0, .45, t)) - (.02 + over) * smooth(.65, 1, t) : .05 + over * (l.back ? smooth(0, .3, t) : 1), N), tone = 1 + .07 * (hash(i, 7) - .5);
    const W = l.w, TH = l.th || .034, f = lockShape(l.root, l.belly);
    if (P.shine !== false && W > .06) { // shine: a lens on the crest of each lock, all at about the same height, so together they form a broken ring
      const c = K.curve(pts), h0 = hi + .05 * (hash(i, 3) - .5); let t0 = -1; for (let t = .06; t < .8; t += .01) if (c(t)[1] > h0 && c(t + .01)[1] <= h0) t0 = t;
      const len = .03 + .03 * hash(i, 9), sp = hypot(...K.vsub(c(min(1, t0 + .05)), c(t0))) / .05;
      if (t0 > 0) shines.push(K.sheet((u, v) => { const s = (u * 2 - 1) * .74, e = 1 - abs(s / .74), t = t0 + (v - .3) * len * 1.7 * (v < .3 ? e ** .5 : e ** .8 * (.8 + .2 * Math.cos(s * 8.5))) / sp, q = c(t), T = norm(K.vsub(c(t + .01), c(t - .01))), S = norm(K.cross(T, norm(out(q)))), U = K.cross(S, T); return add(add(q, S, s * W * f(t)), U, (1 - .806 * abs(s)) * TH * f(t) + .003); }, 8, 3, lerp3(dyed[i] || base, [1, .97, 1], P.shineAmount ?? .5)));
    }
    const lock = tube(pts, { w: l.w, th: l.th || .034, out, section: RIDGE, N, shape: l.tuck ? t => t < .3 ? mix(.04, 1, sqrt(t / .3)) : lockShape(l.root, .3)(t) : lockShape(l.root, l.belly), // combed-back hair starts as a wisp at the hairline
      color: t => dyed[i] ? dyed[i].map(v => clamp(v * tone)) : lerp3(base, tip, smooth(.45, 1, t) * (P.hairTip && !l.plain ? 1 : 0)).map(v => clamp(v * tone)) });
    if (dyed[i]) lock.dyed = true; return l.axis ? Object.assign(K.bendNormals(lock, (x, y, z) => [[x - l.axis[0], .1, z - l.axis[2]], .6]), { tail: true, root: l.axis }) : lock; // a tail is shaded around its own middle, not around the head
  });
  // cap: closes every gap between locks; its edge stays hidden below them
  const up = P.hair === 'tied' ? .05 : 0, line = (x, z) => up * smooth(-.3, 0, z) * smooth(.25, .1, z) + (z > .1 ? hairline(Math.atan2(x, z + .05)) : mix(.0, P.hair === 'short' ? -.2 : P.hair === 'tied' ? -.29 : -.34, smooth(.1, -.25, z))), dark = base.map((v, i) => v * (P.hair === 'tied' || P.bangs === 'none' ? [.9, .87, .9] : base[0] + base[1] + base[2] > 2.1 ? [.84, .82, .87] : [.72, .68, .76])[i]), cf = (x, y, z) => H.base(x, y, z) - .022;
  let cap = K.surfaceNets(cf, { lo: [-.46, -.42, -.54], hi: [.46, .58, .51], h: .03 / q, color: () => dark }); const ear = (x, y, z) => P.hair === 'tied' || isTucked(P, x) ? (hypot((y - H.EAR.y) / .135, (z - H.EAR.z - .01) / .085) - 1) * .1 : 1; cap = K.trim(cap, (x, y, z) => min(y - line(x, z), ear(x, y, z))); // tied hair leaves the ears free
  cap = K.simplify(cap, { tol: .003, sdf: cf });
  const knots = st.balls.map(([o, r, d]) => { const f = (x, y, z) => { const p = K.vsub([x, y, z], o), a = K.dot(p, d), t = Math.atan2(K.dot(p, norm(K.cross([.2, .9, .3], d))), K.dot(p, norm(K.cross(d, norm(K.cross([.2, .9, .3], d)))))); return hypot(...p) - r + .016 * abs(sin(t * 2 + a / r * 2.4)); }; return K.simplify(K.surfaceNets(f, { lo: o.map(v => v - r - .05), hi: o.map(v => v + r + .05), h: .022, color: () => base }), { tol: .003, sdf: f }); });
  let m = K.merge([cap, ...locks.filter(l => !l.tail && !l.dyed), ...knots]);
  if (P.hair === 'long') { const tone = c => c.map((v, i) => v * (base[0] + base[1] + base[2] > 2.1 ? [.85, .82, .88] : [.66, .6, .74])[i]); m = K.paint(m, (x, y, z, nx, ny, nz) => max((nx * x + nz * (z + .1)) / hypot(x, z + .1, .05) + .45, (y - .35) * 5), // continuous, or the cut leaves ragged patches
    (x, y) => tone(lerp3(base, tip, P.hairTip ? smooth(-.35, -(P.hairLength || 1.9) * .9, y) : 0))); } // the side facing the body is darker
  m = K.merge([m, ...locks.filter(l => l.dyed && !l.tail)]);
  m = K.bendNormals(m, (x, y, z) => [[x, (y - .05) * smooth(-.5, .1, y) + .12, z + .04], .5]);
  const tails = []; { let n = m.pos.length / 3; for (const l of locks) if (l.tail) tails.push({ from: n, to: n += l.pos.length / 3, root: l.root }); } // for the bones: which points belong to which tail
  m = K.merge([m, ...locks.filter(l => l.tail)]);
  // the same locks seen from the front, moved down: painted on the forehead as their shadow
  const sh = [...st.front, ...st.side].map(l => { const c = drape(field, l.p, () => .03, 10); return S2.stroke(c.map(p => [p[0] + .012, p[1] - .035]), l.w * .95, lockShape(l.root, l.belly), 10); });
  const ball = (x, y, z) => [[x, (y - .05) * smooth(-.5, .1, y) + .12, z + .04], .5];
  const ties = st.rings.map(([o, d]) => { const f = (x, y, z) => { const p = K.vsub([x, y, z], o), a = K.dot(p, d); return hypot(max(0, sqrt(max(0, K.dot(p, p) - a * a)) - .062), max(0, abs(a) - .02)) - .018; }; return K.simplify(K.surfaceNets(f, { lo: o.map(v => v - .13), hi: o.map(v => v + .13), h: .013, color: () => rgb(P.tieColor || '#c8443c') }), { tol: .002, sdf: f }); });
  return { mesh: m, tails, ties: ties.length ? K.merge(ties) : null, shine: shines.length ? K.bendNormals(K.merge(shines), ball) : null, shadow: S2.any(...sh) };
}
// beard and mustache, separate from the hair so a bald head can have one
function makeBeard(P, H, body) {
  const base = rgb(P.beardColor || P.hairColor), field = (x, y, z) => min(H.away(x, y, z), body ? body(x, y, z) : 1e9), out = p => norm([p[0], .1 * p[1], p[2] - .02]);
  const [L, wide] = FACIAL[P.beard], my = H.F.mouthY, near = [];
  if (L) { // a thin layer on the jaw closes every gap between the locks, like the cap below the hair
    const f = (x, y, z) => H.away(x, y, z) - .016, edge = (x, y, z) => { const a = abs(x); return min((wide < 1 ? my - .05 : mix(my - .045, -.215, smooth(.07, .25, a))) - y, z - .005 - .4 * max(0, -.215 - y), wide < 1 ? .1 - a : 1); };
    near.push(K.simplify(K.trim(K.surfaceNets(f, { lo: [-.4, -.58, -.1], hi: [.4, -.15, .45], h: .02, color: () => base.map(v => v * .8) }), edge), { tol: .002, sdf: f }));
  }
  const m = K.merge([...near, ...beardLocks(P.beard, H.base, my).map((l, i) => tube(drape(field, l.p, t => t < .1 ? .0 : .03 + l.over * 1 || .03, 14), { w: l.w, th: l.th, out, section: RIDGE, N: 14, shape: lockShape(l.root, l.belly), color: base.map(v => clamp(v * (1 + .08 * (hash(i, 7) - .5)))) }))]);
  return K.bendNormals(m, (x, y, z) => [[x, .1, z + .1], .4]);
}
module.exports = { makeBeard, FACIAL, makeHair, STYLES, BACKS, drape, lockShape, RIDGE };
