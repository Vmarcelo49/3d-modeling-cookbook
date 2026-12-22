/* Anime head: smooth sculpted face, inset eyes, drawn iris and lines, edited normals.
 * Unit: 1 = chin to crown (no hair). Origin at mid height: chin -.5, crown +.5. +z front, the character's left is +x. */
const K = require('../../scripts/sdfkit.js');
const { clamp, mix, smooth, add, norm, ell, cap, uni, sub, loft, S2, decal, paint, rgb, lerp3 } = K;
const { abs, hypot, sin, cos, sqrt, PI, max, min } = Math;
const WHITE = [1, 1, 1];

// ---------- form ----------
function makeHead(P) {
  const F = { cheek: 1, nose: 1, eyeX: .165, eyeY: -.1, eyeW: 1, eyeH: 1, tilt: 0, browY: .108, browTilt: 0, brow: 1, mouthY: -.33, mouthW: 1, ...P.face }, c = F.cheek;
  /* One continuous form from cheek to chin, with no separate chin or jaw volume. taper: 1.6 slim cheeks, 2 full, 2.6 sturdy jaw.
   * Each level is an ellipse; levels slide forward as they narrow, so the profile stays nearly straight and the jaw rises to the neck. */
  const W = .334 * c, D = .335, B = .24, mid = -.05, hi = .42, taper = F.taper ?? 2, S = F.point ?? .66; // point: .5 round chin, .75 sharp V
  const raw = (x, y, z) => {
    const u = y < mid ? (mid - y) / (mid + .5) : (y - mid) / (hi - mid), p = y < mid ? taper : 2.4, s = y < mid ? S : 1 / 2.1, r = max(0, 1 - u ** p) ** s, zc = y < mid ? D * .9 * (1 - r) : 0;
    const e = z > zc ? D : B, q = hypot(x / W, (z - zc) / e);
    return (q ** (1 / s) + u ** p) ** s - 1;
  };
  const face = (x, y, z) => { const v = raw(x, y, z), e = .003; return v / max(1.2, hypot(raw(x + e, y, z) - v, raw(x, y + e, z) - v, raw(x, y, z + e) - v) / e); };
  const base = (x, y, z) => uni(ell(x, y, z, 0, .115, -.03, .366, .385, .39), face(x, y, z), .07); // no features: normals and eyes refer to it
  const eye = opening(F, P.eyes);
  const sdf = (px, y, z) => {
    const x = abs(px); let d = base(x, y, z);
    if (z > .1) {
      d = sub(d, ell(x, y, z, F.eyeX - .005, F.eyeY + .005, .385, .125, .085, .075), .045);          // shallow bed for the eye, deepest at the nose
      const n = F.nose; // small wedge: soft bridge, one clear tip, flat underside
      d = uni(d, cap(x, y, z, 0, -.03, .33, 0, -.182, .352 + .03 * n, .012, .009), .05);
      d = uni(d, cap(x, y, z, 0, -.05, .3, 0, -.19, .325, .02, .024), .04);                             // fills the wedge down to the face
      d = uni(d, ell(x, y, z, 0, -.194, .345 + .012 * n, .022, .012, .024), .035);
      d = uni(d, ell(x, y, z, 0, F.mouthY + .022, .322, .06, .018, .024), .03);                      // upper lip lifts slightly
      d = uni(d, ell(x, y, z, 0, F.mouthY - .032, .318, .045, .016, .024), .025);                      // lower lip: only a hint
    }
    if (P.ears !== false && x > .24) { // ear: plate, rim, bowl
      const a = .25, Y = y + .09, Z = z + .035, ry = Y * cos(a) - Z * sin(a), rz = Y * sin(a) + Z * cos(a), X = x - .338 - .3 * max(0, -rz + .02);
      let q = ell(X, ry, rz, 0, .01, 0, .03, .1, .058); q = sub(q, ell(X, ry, rz, .026, .02, .006, .02, .068, .034), .012); q = uni(q, ell(X, ry, rz, .004, -.02, .038, .012, .02, .012), .012); d = uni(d, q, .015);
    }
    return d;
  };
  return { sdf, base, F, eye };
}

// ---------- eyes ----------
/* Outline of the opening for the character's left eye, local coordinates (0,0 = eye center, +x outward).
 * upper and lower are heights along the lid from inner to outer corner. */
const LIDS = {
  round: { up: [-.012, .038, .062, .066, .047, .004], low: [-.012, -.05, -.064, -.063, -.045, .004] },
  sharp: { up: [-.026, .022, .044, .05, .04, .014], low: [-.026, -.047, -.05, -.046, -.026, .014] },
  gentle: { up: [-.008, .036, .054, .054, .032, -.014], low: [-.008, -.046, -.058, -.058, -.046, -.014] },
};
const LX = [-.086, -.056, -.016, .028, .07, .102];
function opening(F, kind = 'round') {
  const L = LIDS[kind], c = cos(F.tilt * PI / 180), s = sin(F.tilt * PI / 180), T = ([x, y]) => { x *= F.eyeW; y *= F.eyeH; return [x * c - y * s, x * s + y * c]; };
  const up = LX.map((x, i) => T([x, L.up[i]])), low = LX.map((x, i) => T([x, L.low[i]]));
  return { up, low, shape: S2.poly([...up, ...low.slice(1, -1).reverse()], { smooth: true, N: 8 }), T };
}

function eyes(P, H, skin) { // returns meshes: { plate (unlit), lines (unlit), rim }
  const { F, eye } = H, iris = rgb(P.iris), ink = P.lash ? rgb(P.lash) : lerp3(rgb(P.hairColor), [.1, .06, .1], .8), plate = [], lines = [], q = [], hair = rgb(P.hairColor);
  const lay = (list, sdf, f, color, lift, s, r = [.15, .11], h = .005) => list.push(K.simplify(decal(sdf, (x, y) => f(s * x - F.eyeX, y - F.eyeY), { lo: [s * F.eyeX - r[0], F.eyeY - r[1]], hi: [s * F.eyeX + r[0], F.eyeY + r[1]], h, lift, color: typeof color === 'function' ? (x, y) => color(s * x - F.eyeX, y - F.eyeY) : color }), { tol: .0005 }));
  const wide = (x, y) => eye.shape(x, y) - .009;                                                           // the plate continues behind the lids
  const cx = .004, ir = .054 * mix(1, F.eyeW, .6), ih = .068 * mix(1, F.eyeH, .7), I = S2.ellipse(cx, -.002, ir, ih), D = lerp3(iris, [.07, .04, .14], .72), B = lerp3(iris, [1, .97, .85], .5);
  const irisColor = (x, y) => { const t = clamp((y + ih) / (2 * ih)), r = hypot((x - cx) / ir, (y + .002) / ih); let c = lerp3(lerp3(B, iris, smooth(.0, .42, t)), D, smooth(.42, .95, t)); return lerp3(c, D, smooth(.8, .93, r) * .8); };
  for (const s of [1, -1]) {
    lay(plate, H.base, wide, [.97, .965, .98], -.03, s);
    // shadow of the upper lid across the white: without it the eye stares
    lay(plate, H.base, S2.all(wide, (x, y) => -(eye.shape(x, y + .026))), [.74, .73, .86], -.0285, s);
    lay(plate, H.base, S2.all(I, wide), irisColor, -.027, s, undefined, .004);
    lay(plate, H.base, S2.ellipse(cx, .002, ir * .4, ih * .42), lerp3(D, [.04, .02, .07], .65), -.0255, s, undefined, .004);
    lay(plate, H.base, S2.all(S2.ellipse(cx, -.028, ir * .66, ih * .42), S2.cut(I, S2.ellipse(cx, .012, ir * .8, ih * .72))), lerp3(B, WHITE, .35), -.0245, s, undefined, .004); // light gathers below
    const hx = -s * .02; // highlights stay on the light side in both eyes: not mirrored
    lay(plate, H.base, S2.any(S2.ellipse(cx + hx, .026, .0155, .0185), S2.ellipse(cx - hx * 1.05, -.03, .0075, .009)), WHITE, -.016, s, undefined, .0035);
    // upper lash: one tapered band, thick outside, with a flick; crease above it; short lower lash
    const [a, b, c2, d, e, g] = eye.up, tip = add([...g, 0], [.024, F.lashUp ?? .014, 0]), lash = S2.stroke([[a[0], a[1] + .002], [b[0], b[1] + .005], [c2[0], c2[1] + .009], [d[0], d[1] + .0105], [e[0] + .003, e[1] + .0095], [g[0] + .002, g[1] + .009], tip], .0118, t => t < .75 ? mix(.3, 1, smooth(0, .55, t)) : mix(1, .12, ((t - .75) / .25) ** 1.4), 36);
    const flick = S2.poly([[e[0] + .002, e[1] + .012], [g[0] + .016, g[1] + .042], [g[0] + .002, g[1] + .012]]), lo = eye.low;
    lay(lines, H.sdf, P.lashes === false ? lash : S2.any(lash, flick), ink, .0045, s, [.17, .13], .0045);
    lay(lines, H.sdf, S2.stroke([[b[0] + .006, b[1] + .032], [c2[0], c2[1] + .04], [d[0], d[1] + .042], [e[0] + .012, e[1] + .038]], .0034, t => .6 + .4 * sin(PI * t)), lerp3(skin, [.45, .15, .15], .55), .003, s, [.15, .13], .0045);
    lay(lines, H.sdf, S2.stroke([[lo[3][0] - .01, lo[3][1] - .003], [lo[4][0], lo[4][1] - .003], [lo[5][0] + .002, lo[5][1] - .006]], .0045, t => .25 + .75 * t), ink, .0035, s, undefined, .0045);
    const by = F.browY + .012 * (F.brow - 1), bt = F.browTilt * 1.6, bw = F.brow; // brow: tapered outward
    lay(lines, H.sdf, S2.poly([[-.078, by + .008 - .02 * bw - bt], [-.074, by + .008 - bt], [-.01, by + .026], [.06, by + .02 + bt * .6], [.108, by - .008 + bt], [.055, by + .02 - .014 * bw + bt * .6], [-.01, by + .026 - .018 * bw]], { smooth: true }), lerp3(hair, [.12, .05, .08], .45), .004, s, [.17, .17], .005);
    // rim: the thickness of the lid between skin and eye
    const loop = [...eye.up, ...eye.low.slice(1, -1).reverse()].map(([x, y]) => [x, y, 0]), cl = K.curve([...loop, loop[0]]), at = u => { const p = cl(u); return [s * (p[0] + F.eyeX), p[1] + F.eyeY]; };
    const hit = (f, [x, y], deep) => { let z = .6; for (let i = 0; i < 60; i++) { const v = f(x, y, z); if (v < 1e-4) break; z -= v * .8; } return [x, y, z - deep]; };
    const rim = K.sheet((u, v) => { const p = at(s > 0 ? 1 - u : u); return v ? hit(H.base, p, 0.036) : hit(H.sdf, p, .0); }, 40, 1, u => lerp3(skin, [.55, .22, .22], .5)); q.push(rim);
  }
  return { plate: K.merge(plate), lines: K.merge(lines), rim: K.merge(q) };
}

const MOUTHS = { // local coordinates, drawn at the mouth line
  calm: w => [[S2.stroke([[-.052 * w, .004], [-.02 * w, -.002], [0, .0015], [.02 * w, -.002], [.052 * w, .004]], .0036, t => .55 + .6 * sin(PI * t)), 'line']],
  smile: w => [[S2.stroke([[-.062 * w, .012], [-.03 * w, -.001], [0, -.003], [.03 * w, -.001], [.062 * w, .012]], .0038, t => .6 + .55 * sin(PI * t)), 'line']],
  smirk: w => [[S2.stroke([[-.05 * w, -.001], [0, -.003], [.04 * w, .004], [.064 * w, .016]], .0038, t => .55 + .55 * sin(PI * t)), 'line']],
  frown: w => [[S2.stroke([[-.056 * w, -.012], [-.028 * w, .001], [0, .004], [.028 * w, .001], [.056 * w, -.012]], .004, t => .6 + .55 * sin(PI * t)), 'line']],
  open: w => { const m = S2.poly([[-.06 * w, .014], [-.02 * w, .008], [.02 * w, .008], [.06 * w, .014], [.036 * w, -.026], [0, -.038], [-.036 * w, -.026]], { smooth: true }); return [[(x, y) => m(x, y) - .003, 'line'], [m, [.6, .2, .24]], [S2.all(m, (x, y) => .001 - y), WHITE], [S2.all(m, S2.ellipse(0, -.036, .03 * w, .018)), [.93, .5, .5]]]; },
};

function headMeshes(P, q = 1, shadow) {
  const H = makeHead(P), { F, eye } = H, skin = rgb(P.skin), warm = lerp3(skin, [.62, .22, .2], .62), shade = skin.map((v, i) => v ** 1.25 * [.95, .8, .82][i]);
  const inEye = (x, y, z) => z > 0 ? eye.shape(abs(x) - F.eyeX, y - F.eyeY) : 1;
  let m = K.surfaceNets(H.sdf, { lo: [-.46, -.56, -.5], hi: [.46, .56, .46], h: .0125 / q, color: () => skin });
  m = K.trim(m, inEye);
  if (shadow) m = paint(m, (x, y, z) => z > .05 && y > -.2 ? shadow(x, y) : 1, shade); // hair shadow on the forehead
  if (P.hair && P.hair !== 'none') m = K.cull(m, (x, y, z) => z < .1 && y > mix(.02, -.2, smooth(0, -.2, z)) && abs(x) < .335 || y > .3); // scalp under the hair
  m = K.simplify(m, { tol: .0016, sdf: H.sdf });
  // normals: the face follows a simple egg, so light and shadow meet in one clean curve
  m = K.bendNormals(m, (x, y, z) => [[x * 1.05, (y + .02) * .62, z + .05], .88 * smooth(.02, .2, z) * smooth(-.5, -.42, y) * smooth(.36, .33, abs(x))]);
  const E = eyes(P, H, skin), flat = [E.plate, E.lines]; let lift = .003;
  const lay = (f, c, r, o = [0, 0], h = .005) => { flat.push(K.simplify(decal(H.sdf, (x, y) => f(x - o[0], y - o[1]), { lo: [o[0] - r[0], o[1] - r[1]], hi: [o[0] + r[0], o[1] + r[1]], h, lift, color: c }), { tol: .0005 })); lift += .0012; };
  for (const [f, c] of MOUTHS[P.mouth || 'calm'](F.mouthW)) lay(f, c === 'line' ? lerp3(warm, [.25, .05, .08], .45) : c, [.09, .06], [0, F.mouthY], .004);
  lay(S2.ellipse(0, 0, .026 * F.mouthW, .0035), lerp3(skin, warm, .45), [.05, .02], [0, F.mouthY - .038], .003);
  lay(S2.any(S2.ellipse(.0, 0, .009, .0045)), warm, [.03, .02], [0, -.203], .0025); // nose: one small mark under the tip
  if (P.age) { const a = clamp(P.age), c = lerp3(skin, warm, .35 + .4 * a); for (const s of [1, -1]) { // age 0..1: a few drawn lines, never a wrinkle texture
    lay((x, y) => S2.stroke([[.0, .05], [.028, .012], [.034, -.035]], .0042, t => sin(PI * clamp(t * .9 + .08)))(s * x, y), c, [.07, .08], [s * .075, F.mouthY + .065], .004);                  // nose to mouth
    lay((x, y) => S2.stroke([[-.055, .008], [-.01, -.008], [.045, .0]], .0036, t => sin(PI * clamp(t * .9 + .05)))(s * x, y), c, [.08, .03], [s * F.eyeX, F.eyeY - .083 * F.eyeH], .004);      // below the eye
    if (a > .5) lay((x, y) => S2.any(S2.stroke([[0, 0], [.022, .012]], .003), S2.stroke([[0, -.012], [.024, -.012]], .003))(s * x, y), c, [.04, .03], [s * (F.eyeX + .118), F.eyeY + .005], .004); }
    if (a > .3) { const n = a > .6 ? 2 : 1; for (let i = 0; i < n; i++) lay(S2.stroke([[-.1, -.004], [-.04, .006], [.04, .006], [.1, -.004]], .0036, t => sin(PI * clamp(t * .94 + .03))), c, [.13, .02], [0, .13 + i * .045], .004); } }
  if (P.blush !== false && !P.age) for (const s of [1, -1]) lay(S2.any(...[-.018, 0, .018].map(d => S2.stroke([[d + .008, .012], [d - .008, -.012]], .0022))), lerp3(skin, [.95, .35, .35], .5), [.05, .03], [s * (F.eyeX + .055), F.eyeY - .105], .004);
  return { H, face: m, rim: E.rim, flat: K.merge(flat) };
}
// contour width over the face: none around the nose and mouth, thin at the chin, so no stray lines appear inside the face
const faceLine = w => (x, y, z) => w * (1 - smooth(.09, .04, hypot(x, (y + .17) * .55)) * (z > .25 ? 1 : 0));
module.exports = { faceLine, makeHead, headMeshes, LIDS, MOUTHS };
