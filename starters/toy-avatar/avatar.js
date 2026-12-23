/* Toy avatar: big smooth head, drawn face, slab hair, tiny body. Parts are swappable options, characters are data (cast.js).
 * Unit: 1 = head height, chin to crown. +y up, +z front, feet on y = 0, the character's left is +x. */
const K = require('../../scripts/sdfkit.js');
const { solid: solidOf, moved } = require('../parts.js'), ITEMS = require('./items.js'), MOVES = require('../moves.js');
const { clamp, mix, smooth, add, norm, cross, ell, cap, uni, sub, int, loft, tube, S2, decal, paint, outline, rgb, lerp3 } = K;
const { abs, hypot, sin, cos, sqrt, PI, max, min } = Math;
const INK = [.09, .07, .09], WHITE = [1, 1, 1];
const X = [1, 0, 0], O = [0, 0, 0], DOWN = [-1, 0, 0];

// ---------- head: origin at mid height, chin -.5, crown +.5 ----------
const HEADS = { // half width, height of the widest level, fullness below it (chin) and above it
  round: [.465, .03, 2.5, 2.4], oval: [.43, .04, 2.15, 2.3], square: [.455, .02, 3.6, 2.6], heart: [.465, .1, 1.95, 2.4], pear: [.47, -.09, 2.9, 2.05] };
function head(P) {
  const [c, yc, pd, pu] = HEADS[P.head || 'round'], b = c; // one continuous egg: no bumps, so the shadow stays clean
  const skull = K.egg({ lo: -.5, hi: .5, mid: yc, w: c, f: c * .92, k: c * .96, down: pd, up: pu });
  const bump = P.noseBump ?? .5, ears = P.ears !== false && !(P.hair && HAIRS[P.hair] && HAIRS[P.hair](P).ears === false), ny = P.noseY ?? -.135;
  const base = (x, y, z) => skull(x, y, z);
  const sdf = (px, y, z) => {
    const x = abs(px); let v = skull(px, y, z);
    if (bump) v = uni(v, ell(px, y, z, 0, ny + .01, b * .93, .045, .06, .035 + .05 * bump), .05);
    if (ears) { const e = sub(ell(x, y, z, c * .985, -.07, -.03, .062, .1, .062), ell(x, y, z, c * .985 + .05, -.065, .0, .035, .058, .04), .02); v = uni(v, e, .025); }
    return v;
  };
  return { sdf, base, w: c, ears };
}

// ---------- drawn face: every feature is a list of [2D shape, color] layers, back to front ----------
const arc = (cx, cy, w, h, n = 5) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1) * 2 - 1; return [cx + t * w, cy + h * (1 - t * t)]; });
const ends = t => sqrt(clamp(sin(PI * clamp(.04 + t * .92)) * 2.2)); // round, quickly full line ends
const star = (cx, cy, r) => S2.poly(Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4 + PI / 2, q = i % 2 ? r * .3 : r; return [cx + cos(a) * q, cy + sin(a) * q]; }));
const EYES = { // drawn for the character's left eye around (0,0); +x is outward
  happy: () => [[S2.stroke(arc(0, -.03, .075, .062), .0135, ends), INK]],
  sleepy: () => [[S2.stroke(arc(0, .015, .072, -.04), .0135, ends), INK]],
  dot: () => [[S2.ellipse(0, 0, .034, .046), INK], [S2.circle(-.01, .017, .011), WHITE]],
  line: () => [[S2.stroke([[-.06, 0], [.06, .004]], .0135, ends), INK]],
  bright: c => {
    const almond = S2.poly([[-.082, -.012], [-.045, .034], [.01, .05], [.062, .034], [.086, .006], [.05, -.034], [-.01, -.044], [-.055, -.034]], { smooth: true }), iris = S2.ellipse(-.002, .003, .038, .046);
    return [[almond, WHITE], [S2.all(iris, almond), (x, y) => lerp3(c, lerp3(c, WHITE, .45), clamp((.03 - y) / .07))], [S2.all(S2.ellipse(-.002, .005, .019, .025), almond), INK],
      [S2.all(S2.circle(-.015, .022, .0115), almond), WHITE], [S2.stroke([[-.088, -.012], [-.046, .038], [.01, .054], [.062, .038], [.096, .012]], .0125, t => .55 + .45 * smooth(0, .5, t)), INK],
      [S2.any(S2.stroke([[.078, .026], [.112, .044]], .006), S2.stroke([[.062, .038], [.088, .066]], .006)), INK]];
  },
  sparkle: () => {
    const e = S2.ellipse(0, 0, .062, .076);
    return [[e, INK], [S2.any(star(-.014, .026, .034), star(.022, -.018, .02)), WHITE], [S2.any(...[[.05, .036, .098, .052], [.057, .016, .105, .02], [.036, .056, .076, .084]].map(q => S2.stroke([[q[0], q[1]], [q[2], q[3]]], .0065))), INK]];
  },
};
const BROWS = {
  worried: () => S2.stroke([[-.072, .034], [-.005, .022], [.072, -.014]], .0125, t => .8 + .4 * sin(PI * t)),
  soft: () => S2.stroke([[-.07, .0], [-.01, .022], [.075, .004]], .0135, t => .75 + .5 * sin(PI * t) - .35 * t),
  thick: () => S2.stroke([[-.078, .006], [-.01, .026], [.08, -.004]], .024, t => .8 + .35 * sin(PI * t) - .2 * t),
  flat: () => S2.poly([[-.082, -.016], [-.078, .02], [.07, .026], [.09, .0]]),
  angry: () => S2.poly([[-.08, -.04], [-.074, .0], [.07, .046], [.088, .018]]),
  thin: () => S2.stroke(arc(0, 0, .065, .022), .0065, ends),
};
const NOSES = {
  hook: () => S2.stroke([[.012, .055], [.004, .02], [-.022, -.026], [-.012, -.04], [.02, -.04]], .0095, ends),
  u: () => S2.stroke([[-.05, .012], [-.036, -.016], [0, -.03], [.036, -.016], [.05, .012]], .0095, ends),
  dot: () => S2.ellipse(0, -.01, .014, .009),
};
const MOUTHS = {
  smile: () => [[S2.stroke(arc(0, .012, .105, -.045), .0115, ends), INK]],
  frown: () => [[S2.stroke(arc(0, -.02, .07, .034), .0115, ends), INK]],
  small: () => [[S2.stroke(arc(0, .006, .05, -.022), .0105, ends), INK]],
  smirk: () => [[S2.stroke([[-.075, -.006], [-.01, -.018], [.06, .004], [.085, .028]], .0115, ends), INK]],
  cat: () => [[S2.any(S2.stroke(arc(-.036, .006, .036, -.026), .01, ends), S2.stroke(arc(.036, .006, .036, -.026), .01, ends)), INK]],
  o: () => [[S2.ellipse(0, -.01, .034, .04), [.45, .12, .14]], [S2.all(S2.ellipse(0, -.04, .026, .022), S2.ellipse(0, -.01, .034, .04)), [.93, .45, .45]]],
  open: () => {
    const m = S2.poly([[-.12, .03], [-.115, .008], [-.07, -.058], [0, -.082], [.07, -.058], [.115, .008], [.12, .03], [.06, .016], [0, .011], [-.06, .016]]), in2 = (x, y) => m(x, y) + .010;
    return [[m, INK], [in2, [.55, .13, .15]], [S2.all(in2, (x, y) => -.012 - y + .08 * x * x), WHITE], [S2.all(in2, S2.ellipse(0, -.082, .062, .036)), [.95, .47, .46]]];
  },
};
// a full beard wraps around the jaw, so it is painted on the head: a front projection would fray at the sides
const BEARD = my => S2.cut(S2.poly([[-.7, -.06], [-.40, -.08], [-.33, -.17], [-.22, -.215], [-.12, -.195], [0, -.205], [.12, -.195], [.22, -.215], [.33, -.17], [.40, -.08], [.7, -.06], [.7, -.7], [-.7, -.7]]), S2.ellipse(.0, my, .11, .03));
function face(P, H) {
  const F = { eyeX: .165, eyeY: -.03, eyeS: 1, browY: .115, noseY: -.135, mouthY: -.265, mouthS: 1, ...P.face }, parts = [], hair = rgb(P.hairColor), skin = rgb(P.skin); let lift = .0025;
  const lay = (f, color, [cx, cy], s, flip, r = .2, h = .0075, sdf = H.sdf) => { // place a shape and drape it over the head
    const sh = (x, y) => f((flip ? -1 : 1) * (x - cx) / s, (y - cy) / s) * s;
    parts.push(K.simplify(decal(sdf, sh, { lo: [cx - r * s, cy - r * s], hi: [cx + r * s, cy + r * s], h, lift, color: typeof color === 'function' ? (x, y) => color((flip ? -1 : 1) * (x - cx) / s, (y - cy) / s) : color }), { tol: .0006 }));
  };
  const up = () => { lift += .0016; };
  if (P.blush !== false) { for (const s of [1, -1]) lay(S2.ellipse(0, 0, .062, .046), lerp3(skin, rgb(P.blush || '#f0605a'), .42), [s * (F.eyeX + .085), F.eyeY - .13], 1, false); up(); }
  if (P.freckles) for (const s of [1, -1]) lay(S2.any(S2.circle(-.03, .008, .0085), S2.circle(.004, -.012, .0085), S2.circle(.034, .012, .0085)), lerp3(skin, [.55, .22, .1], .5), [s * .098, F.eyeY - .1], 1, false);
  if (P.beard === 'goatee') {
    const B = S2.poly([[-.11, -.3], [-.085, -.36], [-.09, -.5], [.09, -.5], [.085, -.36], [.11, -.3], [.13, -.21], [.09, -.19], [.0, -.2], [-.09, -.19], [-.13, -.21]], { smooth: true });
    lay(S2.cut(B, S2.ellipse(.006, F.mouthY, .092, .024)), hair, [0, 0], 1, false, .5, .009); up();
  }
  const eyes = EYES[P.eyes || 'dot'](rgb(P.iris || '#5a4032')), other = P.wink ? EYES.happy() : eyes, n = max(eyes.length, other.length);
  for (let i = 0; i < n; i++) { if (eyes[i]) lay(...eyes[i], [F.eyeX, F.eyeY], F.eyeS, false, .13, .0055); if (other[i]) lay(...other[i], [-F.eyeX, F.eyeY], F.eyeS, true, .13, .0055); up(); }
  if (P.brows !== 'none') for (const s of [1, -1]) lay(BROWS[P.brows || 'soft'](), lerp3(hair, INK, .35), [s * F.eyeX, F.eyeY + F.browY], F.browS || 1, s < 0, .13, .006);
  if (P.nose !== 'none') lay(NOSES[P.nose || 'hook'](), INK, [0, F.noseY], F.noseS || 1, false, .09, .005);
  for (const [f, c] of MOUTHS[P.mouth || 'smile']()) { lay(f, c, [0, F.mouthY], F.mouthS, false, .16, .006); up(); }
  return K.merge(parts);
}

// ---------- hair: a thick shell over the skull with the face cut out by a 2D shape ----------
const mirror = pts => [...pts, ...pts.slice().reverse().filter(p => p[0] !== 0).map(([x, y]) => [-x, y])];
const WINDOWS = { // opening for the face, seen from the front
  swept: S2.poly([[-.36, -.8], [-.375, -.1], [-.35, .06], [-.26, .11], [-.1, .19], [.03, .28], [.09, .345], [.13, .28], [.24, .17], [.345, .04], [.375, -.12], [.36, -.8]]),
  bangs: S2.poly([[-.7, -.8], [-.7, -.02], [-.43, -.02], [-.4, .1], [-.3, .085], [-.275, .125], [-.25, .08], [-.12, .07], [-.095, .12], [-.07, .07], [.07, .07], [.1, .125], [.13, .07], [.26, .08], [.285, .125], [.31, .085], [.4, .1], [.43, -.02], [.7, -.02], [.7, -.8]]),
  center: S2.poly(mirror([[-.7, -.8], [-.7, -.06], [-.42, -.06], [-.4, .08], [-.28, .16], [-.12, .25], [0, .35]])),
  high: S2.poly(mirror([[-.7, -.8], [-.7, .0], [-.42, .0], [-.41, .16], [-.35, .27], [-.2, .315], [0, .3]])),
  round: S2.poly([[-.7, -.8], [-.7, -.02], [-.43, -.02], [-.38, .14], [-.22, .27], [0, .31], [.22, .27], [.38, .14], [.43, -.02], [.7, -.02], [.7, -.8]], { smooth: false }),
  frame: S2.poly([[-.33, -.8], [-.4, -.4], [-.43, -.12], [-.4, .12], [-.25, .27], [0, .315], [.25, .27], [.4, .12], [.43, -.12], [.4, -.4], [.33, -.8]], { smooth: true }),
  bald: S2.poly(mirror([[-.7, -.8], [-.7, .02], [-.44, .02], [-.42, .1], [-.42, .9]])),
};
const HATTED = P => (P.add || []).some(a => a.hat || /hat/.test(a.item || ''));
const HAIRS = {
  // each returns { sdf, window, z: how far back the opening reaches, extra: separate pieces }
  bowl: P => ({ window: 'bangs', th: .06, nape: -.24, ears: false, z: -.06, slant: .5 }),
  short: P => ({ window: 'round', th: .05, nape: -.2 }),
  part: P => ({ window: 'center', th: .055, nape: -.3 }),
  long: P => ({ window: 'swept', th: .062, nape: -.75, z: -.02, slant: 0, ears: false, more: (x, y, z, d) => {
    return uni(uni(d, BACK(x, y, z), .08), CURTAIN(abs(x), y, z), .05); // wavy side curtains in front of the shoulders, and a back panel
  } }),
  curly: P => ({ window: 'high', th: .02, nape: -.16, more: (x, y, z, d) => { let c = 1e9; for (const [a, b, e, r] of CURLS) c = uni(c, hypot(x - a, y - b, z - e) - r, .012); return uni(d, c, .02); } }),
  afro: P => ({ window: 'frame', th: .05, nape: -.36, z: .1, slant: 0, ears: false, more: (x, y, z, d) => uni(d, ell(x, y, z, 0, .16, -.1, .72, .64, .52) + .012 * sin(x * 21) * sin(y * 21 + 1) * sin(z * 21), .05) }),
  buns: P => { const low = P.bunsAt === 'low' || (P.bunsAt !== 'high' && HATTED(P)), c = s => low ? [s * .56, -.1, -.16] : [s * .36, .5, -.06], r = s => low ? [s * .44, -.06, -.12] : [s * .3, .4, -.05]; // under a hat the buns sit at ear height
    return { window: 'center', th: .045, nape: -.22, extra: [1, -1].map(s => (x, y, z) => uni(hypot(x - c(s)[0], y - c(s)[1], z - c(s)[2]) - .165, cap(x, y, z, ...r(s), ...c(s), .1), .03)), tie: [1, -1].map(s => low ? [s * .47, -.07, -.13] : [s * .315, .425, -.05]) }; },
  bun: P => ({ window: 'high', th: .05, nape: -.22, extra: [(x, y, z) => ell(x, y, z, 0, .56, -.14, .2, .165, .19)] }),
  ponytail: P => ({ window: 'swept', th: .05, nape: -.2, earGap: true, extra: [(x, y, z) => PONY(x, y + (HATTED(P) ? .3 : 0), z + (HATTED(P) ? .02 : 0))], tie: [[0, HATTED(P) ? .0 : .3, -.47]] }),
  sides: P => ({ window: 'bald', th: .05, nape: -.2, top: .16 }),
};
const CURTAIN = (() => { const r = K.rod([[.40, .14, .0], [.455, -.12, .03], [.43, -.38, .05], [.485, -.62, .05], [.43, -.84, .06]], t => .095 * sqrt(max(0, 1 - (t * .97) ** 5)) + .012); return (x, y, z) => r(x, y, z / 1.75) * 1.1; })();
const BACK = (x, y, z) => ell(x, y, z, 0, -.2, -.25, .46, .56, .2);
const PONY = K.rod([[0, .3, -.44], [0, .4, -.64], [0, .16, -.8], [0, -.2, -.76], [0, -.42, -.66]], t => .045 + .11 * sin(PI * min(1, .12 + t * .86)));
const CURLS = [[-.34, .3, .2, .13], [-.2, .4, .3, .15], [.0, .43, .33, .155], [.2, .4, .29, .145], [.34, .3, .18, .13], [-.28, .47, .06, .16], [-.02, .54, .1, .17], [.26, .48, .05, .16], [-.2, .47, -.2, .16], [.16, .49, -.2, .16], [0, .4, -.36, .15]];

function hairParts(P, H) {
  if (!P.hair || P.hair === 'none') return null;
  const S = HAIRS[P.hair](P), win = typeof P.window === 'function' ? P.window : WINDOWS[P.window || S.window], zc = S.z ?? -.015, r = .026;
  const nape = (y, z) => S.nape - y;
  const full = (x, y, z) => { let d = H.base(x, y, z) - S.th * (1 + .25 * smooth(.0, .4, y)); d = int(d, S.nape - y, .03); if (S.more) d = S.more(x, y, z, d); return d; };
  const slant = S.slant ?? .9; // the opening runs forward from z = zc; below the sideburn it slants back toward the nape
  const open = (x, y, z) => max(win(x, y), (zc - slant * max(0, -.03 - y) - z) * .75);
  const inside = (x, y, z) => H.base(x, y, z) + .012;                          // hollow, so the head stays the visible skin
  const lobe = H.ears && S.ears !== false; // leave room around the ear
  const sdf = (x, y, z) => { let d = sub(full(x, y, z), open(x, y, z), r); if (lobe) d = sub(d, ell(abs(x), y, z, H.w, -.09, -.005, .3, .125, .085), .02); if (S.top != null) d = int(d, y - S.top, .03); return max(d, -inside(x, y, z)); };
  return { S, sdf, open, full };
}
function hairMeshes(P, H, q) {
  const h = hairParts(P, H); if (!h) return [];
  const base = rgb(P.hairColor), tip = P.hairTip && rgb(P.hairTip), dark = c => c.map((v, i) => v * [.42, .36, .4][i]);
  const col = (x, y) => tip ? lerp3(base, tip, smooth(...(P.tipRange || [.35, -.1]), y)) : base, big = P.hair === 'afro' ? .8 : .62;
  const slim = (m, f) => K.simplify(m, { tol: tip ? .0025 : .003, sdf: f }), net = (f, o) => K.surfaceNets(f, { ...o, color: col });
  let m = net(h.sdf, { lo: [-big, -.95, -.72], hi: [big, .9, .62], h: .0145 / q });
  m = paint(m, (x, y, z) => h.open(x, y, z) - .011, (x, y) => dark(col(x, y))); // dark cut edge: reads as thickness
  const out = [['hair', slim(m, h.sdf)]];
  (h.S.extra || []).forEach(f => out.push(['hair', slim(net(f, { lo: [-.8, -.95, -1.1], hi: [.8, .85, .3], h: .02 / q }), f)]));
  for (const t of h.S.tie || []) { const ax = norm(t.map((v, i) => v - [0, .05, 0][i])), u = norm(cross(ax, [0, .3, 1])), v = cross(ax, u), rr = P.hair === 'ponytail' ? .065 : .115; out.push(['tie', tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * PI; return add(add(t, u, cos(a) * rr), v, sin(a) * rr); }), { w: .026, th: .026, out: p => norm(K.vsub(p, t)), color: rgb(P.accent || '#ff7a59'), N: 32, M: 8 })]); }
  if (P.shine !== false && P.hair !== 'afro') { // groups of short streaks on the light side
    const sh = S2.any(...[[-.3, .032, .1], [-.245, .02, .075], [-.075, .036, .11], [-.012, .018, .085], [.15, .03, .09]].map(([x, w, l]) => S2.poly([[x - w * .5, -l * .5 + .02 * abs(x)], [x - w * .62, l * .5], [x + w * .62, l * .55], [x + w * .5, -l * .42]])));
    const up = norm([0, .72, 1]), v = norm(add([0, 1, 0], up, -up[1])), c = /curly|bun$|short/.test(P.hair) ? .1 : .0;
    const at = (x, y) => ({ from: add(add([x, .1 + c, 0], v, y), up, 1.6), dir: up.map(k => -k) });
    out.push(['shine', decal(h.sdf, (x, y) => sh(x, y + .35 * x * x), { lo: [-.4, -.14], hi: [.3, .14], h: .01, at, lift: .004, color: (x, y) => lerp3(col(x, .4), WHITE, .16 + 1.6 * clamp(y + .05, 0, .13)) })]);
  }
  return out;
}

// ---------- body ----------
const STRIPE = (step, w, f = 1) => (x, y) => abs(((y * f) % step + step) % step - step / 2) - w / 2;
function body(P, q) {
  let last; const parts = [], C = k => rgb(P[k]), skin = C('skin'), h = .0125 / q, top = C('top'), bot = rgb(P.bottom || P.top), shoe = C('shoes');
  const wd = P.width || 1, kind = P.legs || 'pants', hipY = .47;
  const put = (n, m, f) => parts.push([n, f ? K.simplify(m, { tol: .0025, sdf: f }) : m]), net = (f, lo, hi, color, hh = h) => (last = f, K.surfaceNets(f, { lo, hi, h: hh, color: () => color }));
  // torso: a soft bell, narrow shoulders, slightly wider hem
  const flare = P.flare || 0, hem = P.dress ? .3 : hipY - .02;
  const torso = loft({ a: O, b: [0, 1, 0], side: X, dome: .35, rings: [
    { t: hem, w: (.185 + .11 * flare) * wd, f: (.15 + .1 * flare) * wd, k: (.14 + .1 * flare) * wd, n: 2.4 }, { t: .62, w: .178 * wd, f: .15 * wd, k: .135 * wd, n: 2.4 }, { t: .86, w: .162 * wd, f: .135, k: .125, n: 2.4 }, { t: 1.03, w: .13 * wd, f: .1, k: .1, n: 2.2 }, { t: 1.1, w: .075, f: .07, k: .07 }] });
  const arms = [1, -1].map((s, i) => { const two = P.pose === 'carry', one = P.pose === (s > 0 ? 'hold.L' : 'hold') || P.pose === 'hold.R' && s < 0; if (two || one) { // hands in front of the body: both together, or one raised
      const sh = [s * .125 * wd, 1.0, 0], el = two ? [s * (.2 * wd + .03), .84, .09] : [s * (.21 * wd + .04), .84, .07], wr = two ? [s * .185, .76, .235] : [s * (.23 * wd + .05), .86, .25]; return { sh, el, wr, d: norm(two ? [-s * .25, 0, 1] : K.vsub(wr, el)), s }; } // arm angle from hanging down, in degrees; bend is the elbow
    const [ang, bend] = (Array.isArray(P.pose) ? P.pose : [[28, 14], [28, 14]])[i], a = ang * PI / 180, b = (ang + bend) * PI / 180, sh = [s * .125 * wd, 1.0, 0];
    const el = add(sh, [s * sin(a), -cos(a), .05], .2), wr = add(el, [s * sin(b), -cos(b), .12], .2); return { sh, el, wr, d: norm(K.vsub(wr, el)), s }; });
  const sleeve = P.sleeve ?? 1;
  let g = (x, y, z) => { let d = torso(x, y, z); for (const A of arms) { const end = sleeve >= 1 ? A.wr : lerp3(A.sh, A.el, sleeve); let e = cap(x, y, z, ...A.sh, ...(sleeve >= 1 ? A.el : end), .072, sleeve >= 1 ? .064 : .08); if (sleeve >= 1) e = uni(e, cap(x, y, z, ...A.el, ...A.wr, .064, .066), .03); d = uni(d, e, .045); } return d; };
  let m = net(g, [-.72, .2, -.32], [.72, 1.55, .32], top);
  if (P.stripes) { const cols = P.stripes.map(rgb), n = cols.length, step = P.stripeStep || .05; cols.forEach((c, i) => { if (P.stripes[i] === P.top) return; m = paint(m, (x, y, z) => { // stripes ring the torso, and the arms along their own axis
    const t = max(0, ...arms.map(A => { const u = K.dot([x - A.sh[0], y - A.sh[1], z], norm(K.vsub(A.el, A.sh))); return abs(x) > .15 * wd && A.s * x > 0 ? u : 0; })), v = t > .06 ? t : y; const k = ((v % (step * n)) + step * n) % (step * n); return abs(k - (i + .5) * step) - step / 2; }, c); }); }
  if (P.rib) m = paint(m, (x, y) => y - hem - .035, lerp3(top, INK, .16));
  if (P.dots) { const c = rgb(P.dots); m = paint(m, (x, y, z) => { const a = Math.atan2(x, z) / .52, b = y / .095, r = Math.round(b), o = r % 2 ? .5 : 0; return hypot((a - o - Math.round(a - o)) * .52 * .24, (b - r) * .095) - .017; }, c); }
  put('top', m, g);
  // collar, buttons or a simple emblem drawn on the front
  const front = [], drawOn = (f, color, r, lift = .004) => front.push(decal(g, f, { lo: [-r, .3], hi: [r, 1.12], h: .008, lift, color }));
  if (P.buttons) drawOn(S2.any(...[.58, .7, .82, .94].map(y => S2.circle(0, y, .014))), rgb(P.buttons), .06, .006);
  if (P.placket) drawOn(S2.poly([[-.028, .3], [-.028, 1.1], [.028, 1.1], [.028, .3]]), rgb(P.placket), .05, .003);
  if (P.emblem) drawOn(star(0, .76, .085), rgb(P.emblem), .12);
  if (P.pocket) drawOn(S2.cut(S2.poly([[-.1, .54], [-.1, .6], [-.065, .69], [.065, .69], [.1, .6], [.1, .54]]), S2.poly([[-.09, .55], [-.09, .598], [-.058, .68], [.058, .68], [.09, .598], [.09, .55]])), lerp3(top, INK, .4), .13);
  if (front.length) put('drawn', K.merge(front));
  if (P.collar) { const c = rgb(P.collar); put('collar', tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 2 * PI + PI / 2; return [cos(a) * .098, 1.075 - .03 * sin(a), sin(a) * .088]; }), { w: .03, th: .02, out: p => norm([p[0], .5, p[2]]), color: c, N: 40, M: 8 })); }
  if (P.apron) { // cloth laid on the front of the body: bib, skirt, waist band with a bow at the back, neck strap
    const c = typeof P.apron === 'string' ? { color: P.apron } : P.apron, color = rgb(c.color || '#ffffff'), tie = rgb(c.tie || c.color || '#ffffff'), y1 = c.top ?? .95, y0 = c.hem ?? max(hem + .06, .3), wy = .62;
    const cx = (a, y) => { let r = .5; for (let i = 0; i < 24; i++) { const d = torso(sin(a) * r, y, cos(a) * r); if (d < 1e-3) break; r -= d * .9; } return r; }, at = (a, y, l) => { const r = cx(a, max(y, hem)) + l; return [sin(a) * r, y, cos(a) * r]; };
    const sheet = K.sheet((u, v) => { const y = mix(y1, y0, v), w = y > wy ? mix(.52, .62, smooth(y1, wy, y)) : mix(.95, 1.1, smooth(wy, y0, y)), e = min(1, v * 9, (1 - v) * 7), a = (1 - 2 * u) * w * (.86 + .14 * sqrt(e)); return at(-a, y, .02 + .012 * smooth(wy, y0, y)); }, 22, 26, color);
    put('top', K.thicken(sheet, .014)); const loop = (y, l, w, N = 44) => tube(Array.from({ length: 25 }, (_, i) => at(-i / 24 * 2 * PI, y, l)), { w, th: .011, out: p => [p[0], 0, p[2]], color: tie, N, M: 6 });
    put('top', loop(wy, .026, .02)); const b = at(PI, wy, .03); for (const s of [1, -1]) { put('top', tube([b, add(b, [s * .07, .035, -.02]), add(b, [s * .1, -.0, -.02]), add(b, [s * .05, -.02, -.012]), b], { w: .02, th: .012, out: () => [0, 0, -1], color: tie, N: 18, M: 6 })); put('top', tube([b, add(b, [s * .03, -.07, -.015]), add(b, [s * .05, -.15, -.02])], { w: .02, th: .01, out: () => [0, 0, -1], color: tie, N: 8, M: 6 })); }
    for (const s of [1, -1]) put('top', tube([at(s * .46, y1 - .02, .02), at(s * .5, 1.03, .022), at(s * 1.3, 1.09, .02), at(s * 2.4, 1.08, .02), at(PI * s, 1.07, .02)], { w: .02, th: .011, out: p => [p[0], .4, p[2]], color: tie, N: 16, M: 6 }));
    if (c.pocket !== false) { const f = (x, y, z) => torso(x, y, z) - .03, p = S2.poly([[-.075, .5], [-.075, .4], [-.055, .375], [.055, .375], [.075, .4], [.075, .5]]); parts.push(['drawn', decal(f, S2.cut(p, (x, y) => p(x, y) + .009), { lo: [-.1, .35], hi: [.1, .52], h: .006, lift: .005, color: c.pocket ? rgb(c.pocket) : lerp3(color, INK, .3) })]); }
  }
  // skin: neck, arms below the sleeve, mitten hands
  const hands = arms.map(A => { const c = add(A.wr, A.d, .055), th = norm(add([0, .25, 1], A.d, .3)); return (x, y, z) => uni(uni(hypot(x - c[0], y - c[1], z - c[2]) - .064, cap(x, y, z, ...A.wr, ...add(c, A.d, .03), .046, .052), .02), cap(x, y, z, ...add(c, th, .03), ...add(add(c, th, .072), A.d, .015), .025, .022), .02); });
  put('skin', net((x, y, z) => { let d = cap(x, y, z, 0, 1.07, 0, 0, 1.2, 0, .048); arms.forEach((A, i) => { d = min(d, hands[i](x, y, z)); if (sleeve < 1) d = min(d, uni(uni(cap(x, y, z, ...A.sh, ...A.el, .05, .047), cap(x, y, z, ...A.el, ...A.wr, .047, .043), .02), hands[i](x, y, z), .02)); }); return d; }, [-.8, .4, -.3], [.8, 1.65, .36], skin), last);
  // legs
  const lx = .088 * wd, fl = P.legFlare || 0, cuff = P.cuff ?? .085;
  const leg = s => loft({ a: [s * lx * .95, hipY, 0], b: [s * (lx + .012), 0, 0], side: DOWN, dome: .2, rings: [{ t: 0, w: .092 * wd, f: .115 * wd, k: .11 * wd, n: 2.3 }, { t: .4, w: .086 * wd, f: .095, k: .095, n: 2.3 }, { t: 1 - cuff / hipY, w: .08 + .03 * fl, f: .085 + .035 * fl, k: .085 + .035 * fl, n: 2.3 }] });
  const L = [leg(1), leg(-1)];
  if (kind === 'pants') { let p = net((x, y, z) => uni(uni(L[0](x, y, z), L[1](x, y, z), .012), ell(x, y, z, 0, hipY, 0, .172 * wd, .075, .135 * wd), .02), [-.34, .03, -.26], [.34, .62, .26], bot); if (P.bottomStripe) p = paint(p, (x, y, z) => { const a = Math.atan2(z, x - (x > 0 ? 1 : -1) * lx) / (2 * PI) * 9; return abs(a - Math.round(a)) - .17; }, rgb(P.bottomStripe)); put('bottom', p, last); }
  else { // bare legs with socks, under a dress, skirt or shorts
    const bare = s => (x, y, z) => cap(x, y, z, s * lx, hipY, 0, s * lx, .06, 0, .062, .05); let b = net((x, y, z) => min(bare(1)(x, y, z), bare(-1)(x, y, z)), [-.25, .0, -.2], [.25, .56, .2], skin); if (P.socks) b = paint(b, (x, y) => y - .17, rgb(P.socks)); put('skin', b, last);
    if (kind === 'skirt') put('bottom', net(loft({ a: O, b: [0, 1, 0], side: X, dome: .15, rings: [{ t: .25, w: .27 * wd, f: .24 * wd, k: .23 * wd, n: 2.2 }, { t: .4, w: .215 * wd, f: .18 * wd, k: .17 * wd, n: 2.3 }, { t: .53, w: .17 * wd, f: .135 * wd, k: .125 * wd, n: 2.4 }] }), [-.38, .15, -.34], [.38, .62, .34], bot), last);
    if (kind === 'shorts') { const sh = s => loft({ a: [s * lx, hipY, 0], b: [s * lx, 0, 0], side: DOWN, dome: .15, rings: [{ t: 0, w: .092 * wd, f: .115, k: .11, n: 2.3 }, { t: .5, w: .094 * wd, f: .11, k: .11, n: 2.4 }] }), a = sh(1), c = sh(-1); put('bottom', net((x, y, z) => uni(uni(a(x, y, z), c(x, y, z), .012), ell(x, y, z, 0, hipY, 0, .172 * wd, .075, .135 * wd), .02), [-.34, .1, -.26], [.34, .62, .26], bot), last); }
  }
  // shoes: one rounded bean each, with a painted sole
  let sh = net((x, y, z) => { const X1 = abs(x) - lx - .014; let d = uni(ell(X1, y, z, .008, .05, .075, .076, .066, .125), ell(X1, y, z, 0, .055, -.02, .066, .07, .085), .05); if (P.boots) d = uni(d, cap(X1, y, z, 0, .07, -.02, 0, .17, -.02, .072, .078), .03); return int(d, -y, .012); }, [-.26, -.03, -.16], [.26, .32, .27], shoe);
  if (P.sole) sh = paint(sh, (x, y) => y - .03, rgb(P.sole)); put('shoes', sh, last);
  parts.arms = arms; parts.lx = lx; parts.hands = arms.map(A => add(A.wr, A.d, .055));
  return parts;
}

function glasses(P, H, F) { // rings laid on the face plane, resting on nose and ears
  const c = rgb(P.glassesColor || '#2b2b33'), out = [], [rx, ry] = P.glasses === 'big' ? [.125, .115] : [.105, .09], ex = F.eyeX + .005, z0 = H.w * .9 + .02, N = 28, wrap = x => z0 - .55 * x * x;
  for (const s of [1, -1]) {
    out.push(tube(Array.from({ length: N + 1 }, (_, i) => { const a = i / N * 2 * PI, x = s * ex + cos(a) * rx; return [x, F.eyeY + sin(a) * ry, wrap(x)]; }), { w: .011, th: .011, color: c, N: 48, M: 6 }));
    out.push(tube([[s * (ex + rx), F.eyeY + .02, wrap(ex + rx)], [s * (H.w + .035), F.eyeY + .02, .16], [s * (H.w + .03), F.eyeY + .01, -.03]], { w: .01, th: .01, out: () => X, color: c, N: 10, M: 6 }));
  }
  out.push(tube([[-(ex - rx), F.eyeY + .01, wrap(ex - rx)], [0, F.eyeY + .035, z0 + .012], [ex - rx, F.eyeY + .01, wrap(ex - rx)]], { w: .01, th: .01, out: () => [0, 1, 0], color: c, N: 10, M: 6 }));
  return K.merge(out);
}

// ---------- assembly ----------
const LINE = c => c.map((v, i) => v * [.4, .3, .32][i]); // contour in a darker tone of each color, softer than black
function avatar(P, { quality: q = 1, line = .0085, rig = false } = {}) {
  const H = head(P), F = { eyeX: .165, eyeY: -.03, ...P.face }, up = m => K.place(m, 1, [0, 1.6, 0]), solid = [], flat = [];
  let raw = K.surfaceNets(H.sdf, { lo: [-.62, -.62, -.56], hi: [.62, .62, .62], h: (P.beard === 'full' ? .015 : .02) / q, color: () => rgb(P.skin) });
  if (P.beard === 'full') { const b = BEARD((P.face || {}).mouthY ?? -.265); raw = paint(raw, (x, y, z) => max(b(x, y), .02 - .5 * max(0, -y - .14) - z), rgb(P.hairColor)); }
  const hd = K.simplify(raw, { tol: .002, sdf: H.sdf });
  // the face is a drawing: lean its normals toward a ball so shadows stay in one simple shape
  for (let i = 0; i < hd.pos.length; i += 3) { const p = hd.pos.slice(i, i + 3), n = norm(lerp3(hd.nor.slice(i, i + 3), norm([p[0], p[1] * .8 + .06, p[2]]), .65 * smooth(.05, .25, p[2]))); for (let k = 0; k < 3; k++) hd.nor[i + k] = n[k]; }
  solid.push(['head', up(hd)]); flat.push(['face', up(face(P, H))]);
  for (const [n, m] of hairMeshes(P, H, q)) (n === 'shine' ? flat : solid).push([n, up(m)]);
  if (P.glasses) solid.push(['glasses', up(glasses(P, H, F))]);
  if (P.earrings) for (const s of [1, -1]) solid.push(['earring', up(K.place(tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 2 * PI; return [cos(a) * .055 + s * .02, sin(a) * .06 - .06, 0]; }), { w: .011, th: .011, color: rgb(P.earrings), N: 28, M: 6 }), 1, [s * (H.w - .005), -.135, .02]))]);
  if (P.clip) flat.push(['clip', up(decal(hairParts(P, H).sdf, S2.any(star(-.25, .24, .07)), { lo: [-.36, .12], hi: [-.12, .36], h: .008, lift: .012, color: rgb(P.clip) }))]);
  const B = body(P, q); for (const [n, m] of B) (n === 'drawn' ? flat : solid).push([n, m]);
  const base = new Set([...solid, ...flat]), glow = []; // objects: everything on the head is rigid, on the body it follows one bone
  for (const a of P.add || []) { const it = a.item && ITEMS[a.item]; if (a.item && !it) throw new Error(`add: item "${a.item}" unknown. Available: ${Object.keys(ITEMS).join(', ')}. Or build it from shapes with "parts"`);
    const on = a.on || (it && it.on), O2 = { head: [0, 1.6, 0], chest: [0, .85, 0], hips: [0, .5, 0], carry: add([0, 0, 0], lerp3(B.hands[0], B.hands[1], .5)), 'hand.L': B.hands[0], 'hand.R': B.hands[1] }; if (!O2[on]) throw new Error(`add: "on" must be ${Object.keys(O2).join(', ')}, got "${on}"`);
    if (on === 'carry' && P.pose !== 'carry') throw new Error("add: an object on 'carry' needs pose: 'carry'"); const o = on === 'carry' ? add(O2.carry, [0, .02, .05]) : O2[on], bone = on === 'carry' ? 'chest' : on;
    const { hat, ...thing } = a; for (const [m, kind] of solidOf({ ...thing, on: undefined }, ITEMS)) { const e = ['@' + bone, moved(m, v => v, o)]; (kind === 'glow' ? glow : kind === 'flat' ? flat : solid).push(e); } }
  const join = l => K.merge(l.map(v => v[1])), parts = [];
  parts.push({ name: 'solid', mesh: join(solid), material: { roughness: .75 } }, { name: 'drawn', mesh: join(flat), material: { unlit: true } });
  if (line) parts.push({ name: 'outline', mesh: K.merge(solid.map(v => outline(v[1], line, LINE))), material: { unlit: true } });
  if (glow.length) parts.push({ name: 'glow', mesh: join(glow), material: { emissive: 1 } });
  const s = P.size || 1; let bones;
  if (rig) { // the head group is rigid, shoes follow the foot, the rest gets soft weights. Pose keeps arms low for a clean bind.
    const M = p => [-p[0], p[1], p[2]], [L, Q] = B.arms, l = B.lx, arm = (n, par, f, r) => [[n + '.L', par, ...f(L), r], [n + '.R', par, ...f(Q), r]], side = (n, par, a, b, r) => [[n + '.L', par, a, b, r], [n + '.R', par, M(a), M(b), r]];
    bones = [['hips', null, [0, .46, 0], [0, .6, 0], .17], ['chest', 'hips', [0, .64, 0], [0, 1.02, 0], .17], ['head', 'chest', [0, 1.12, 0], [0, 2.1, 0], .4],
      ...arm('upperarm', 'chest', A => [A.sh, A.el], .07), ...arm('forearm', 'upperarm', A => [A.el, A.wr], .06), ...arm('hand', 'forearm', A => [A.wr, add(A.wr, A.d, .12)], .06),
      ...side('thigh', 'hips', [l, .43, 0], [l, .25, .01], .09), ...side('shin', 'thigh', [l, .25, .01], [l, .08, 0], .08), ...side('foot', 'shin', [l, .08, 0], [l, .04, .14], .07)]
      .map(([name, p, a, b, r]) => ({ name, parent: p && !/hips|chest/.test(p) ? p + name.slice(-2) : p, head: a, tail: b, r }));
    const at = n => bones.findIndex(b => b.name === n), mask = (b, x) => b.name.endsWith('.L') ? smooth(-.03, .03, x) : b.name.endsWith('.R') ? smooth(.03, -.03, x) : b.name === 'head' ? 0 : 1;
    const skinOf = ([n, m]) => {
      if (n[0] !== '@' && /top|skin|bottom|drawn|collar/.test(n)) return K.autoWeights(m, bones, { mask });
      const joints = [], weights = []; for (let i = 0; i < m.pos.length; i += 3) { joints.push(n[0] === '@' ? at(n.slice(1)) : at(n !== 'shoes' ? 'head' : m.pos[i] > 0 ? 'foot.L' : 'foot.R'), 0, 0, 0); weights.push(1, 0, 0, 0); }
      return { joints, weights };
    };
    const all = l => { const k = l.map(skinOf); return { joints: k.flatMap(v => v.joints), weights: k.flatMap(v => v.weights) }; }, a = all(solid), f = all(flat);
    for (const p of parts) p.skin = p.name === 'drawn' ? f : p.name === 'glow' ? all(glow) : a;
    bones = bones.map(b => ({ ...b, head: b.head.map(v => v * s), tail: b.tail.map(v => v * s) }));
  }
  delete parts.arms; const out = parts.map(p => ({ ...p, mesh: K.place(p.mesh, s, O) })); out.bones = bones;
  if (rig) out.clips = MOVES.moveClips(bones, P.moves, { sway: 1.1, held: /^hold/.test(P.pose) ? P.pose === 'hold.L' ? 'L' : 'R' : '', still: P.pose === 'carry' }, MOVES.shapeOf(bones, out.filter(p => p.name === 'solid')));
  return out;
}
// option names, so a typing mistake is reported instead of ignored
const OPTIONS = { size: 0, width: 0, head: HEADS, skin: 0, ears: 0, noseBump: 0, noseY: 0, face: 0, eyes: EYES, iris: 0, wink: 0, brows: { ...BROWS, none: 0 }, nose: { ...NOSES, none: 0 }, mouth: MOUTHS, blush: 0, freckles: 0, beard: { goatee: 0, full: 0 }, hair: { ...HAIRS, none: 0 }, hairColor: 0, hairTip: 0, tipRange: 0, window: WINDOWS, bunsAt: { low: 0, high: 0 }, shine: 0, accent: 0, clip: 0, glasses: { round: 0, big: 0 }, glassesColor: 0, earrings: 0,
  top: 0, rib: 0, stripes: 0, stripeStep: 0, dots: 0, sleeve: 0, collar: 0, buttons: 0, placket: 0, emblem: 0, pocket: 0, dress: 0, flare: 0, legs: { pants: 0, shorts: 0, skirt: 0, bare: 0 }, legFlare: 0, cuff: 0, bottom: 0, bottomStripe: 0, socks: 0, shoes: 0, sole: 0, boots: 0, apron: 0, pose: 0, moves: 0, add: 0, name: 0 };
const POSES = ['carry', 'hold', 'hold.R', 'hold.L'];
function check(P) {
  for (const k of Object.keys(P)) { if (!(k in OPTIONS)) throw new Error(`option "${k}" does not exist. Available: ${Object.keys(OPTIONS).join(', ')}`); const o = OPTIONS[k]; if (o && typeof P[k] === 'string' && !(P[k] in o)) throw new Error(`${k}: "${P[k]}" unknown. Available: ${Object.keys(o).join(', ')}`); }
  for (const k of ['skin', 'top', 'shoes', ...(P.hair && P.hair !== 'none' ? ['hairColor'] : [])]) if (!P[k]) throw new Error(`"${k}" is missing (a color such as "#e8505b")`);
  if (typeof P.pose === 'string' && !POSES.includes(P.pose)) throw new Error(`pose: "${P.pose}" unknown. Available: ${POSES.join(', ')}, or [[angle, bend], [angle, bend]] for left and right arm`);
}
module.exports = { OPTIONS, POSES, ITEMS, check, avatar, HEADS, EYES, BROWS, NOSES, MOUTHS, HAIRS, WINDOWS };
