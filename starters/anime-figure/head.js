/* Anime head: smooth sculpted face, inset eyes, drawn iris and lines, edited normals.
 * Unit: 1 = chin to crown (no hair). Origin at mid height: chin -.5, crown +.5. +z front, the character's left is +x. */
const K = require('../../scripts/sdfkit.js');
const { clamp, mix, smooth, add, norm, ell, cap, uni, sub, loft, S2, decal, paint, rgb, lerp3 } = K;
const { abs, hypot, sin, cos, sqrt, PI, max, min } = Math, FACES = require('./expressions.js');
const WHITE = [1, 1, 1];

// ---------- form ----------
/* Outline of the head without nose and lips: [height, half width, front, back, where it is widest (z)].
 * Round skull that overhangs the face, dip at the eyes, full cheeks that come forward again, one even curve to a small round chin. */
const FORM = [
  [.5, .004, -.02, -.04, -.02], [.41, .243, .24, -.315, -.02], [.3, .333, .342, -.425, -.02], [.2, .373, .384, -.472, -.02], [.1, .385, .397, -.486, -.02],
  [0, .377, .376, -.482, -.01], [-.05, .366, .35, -.466, 0], [-.1, .353, .325, -.443, .0], [-.15, .339, .311, -.412, .005], [-.2, .324, .308, -.374, .01], [-.25, .307, .312, -.326, .02], [-.3, .286, .32, -.262, .035], [-.34, .261, .33, -.2, .055], [-.38, .226, .334, -.125, .085],
  [-.42, .178, .326, -.035, .13], [-.455, .126, .308, .05, .175], [-.482, .079, .29, .125, .205], [-.4965, .034, .268, .18, .222], [-.5, .008, .25, .2, .226]];
const formAt = (() => { // smooth curves through the table, looked up in steps
  const n = 400, l = [], a = y => Math.acos(clamp(2 * y, -1, 1)) / PI; for (let i = 0; i <= n; i++) { const y = .5 * cos(PI * i / n) - 1e-9; let k = FORM.findIndex(q => q[0] <= y); k = max(1, k < 0 ? FORM.length - 1 : k); const p = FORM[max(0, k - 2)], q = FORM[k - 1], r = FORM[k], t = FORM[min(FORM.length - 1, k + 1)], h = a(r[0]) - a(q[0]), u = clamp((a(y) - a(q[0])) / h), m = (e, b, c) => (b[c] - e[c]) / (a(b[0]) - a(e[0]) || 1) * h;
    l.push([1, 2, 3, 4].map(c => { const m0 = p === q ? m(q, r, c) : m(p, r, c), m1 = r === t ? m(q, r, c) : m(q, t, c); return (1 + 2 * u) * (1 - u) ** 2 * q[c] + u * (1 - u) ** 2 * m0 + u * u * (3 - 2 * u) * r[c] + u * u * (u - 1) * m1; })); }
  return y => { const v = clamp(a(y) * n, 0, n - .001), i = Math.floor(v); return [0, 1, 2, 3].map(c => mix(l[i][c], l[i + 1][c], v - i)); };
})();
/* what nose and lips add in front of FORM along the middle: [height, forward, half width] */
const NOSE = -.272, LIPS = -.376, RIDGE = [[-.03, 0, .06], [-.07, .012, .055], [-.1, .008, .046], [-.13, .013, .036], [-.16, .022, .03], [-.2, .046, .026], [-.235, .082, .025], [-.255, .107, .027], [-.27, .112, .028], [-.285, .096, .031], [-.302, .078, .04], [-.325, .06, .052], [-.352, .056, .06], [-.376, .036, .06], [-.398, .032, .055], [-.425, .01, .05], [-.45, 0, .05]];
const PROFILE = y => { const c = RIDGE; if (y >= c[0][0] || y <= c[c.length - 1][0]) return [0, .05]; const i = c.findIndex(q => q[0] < y), p = c[i - 1], q = c[i], t = (p[0] - y) / (p[0] - q[0]), S = (k) => { const a = c[max(0, i - 2)][k], d = c[min(c.length - 1, i + 1)][k]; return .5 * (2 * p[k] + (q[k] - a) * t + (2 * a - 5 * p[k] + 4 * q[k] - d) * t * t + (3 * p[k] - a - 3 * q[k] + d) * t ** 3); }; return [max(0, S(1)), S(2)]; };
const EAR = { y: -.178, z: -.1 };

function makeHead(P) {
  const F = { cheek: 1, nose: 1, eyeX: .181, eyeY: -.15, eyeW: 1, eyeH: 1, tilt: 0, browY: .155, browTilt: 0, brow: 1, mouthY: -.376, mouthW: 1, chin: 1, ...P.face }, c = F.cheek;
  const taper = F.taper ?? 2, S = F.point ?? .66; // taper: 1.6 slim cheeks, 2 full, 2.6 sturdy jaw. point: .5 round chin, .75 sharp V
  const shape = y => { const f = formAt(y), u = clamp((-.1 - y) / .4), low = smooth(.1, -.1, y); f[0] *= mix(1, c, low) * (1 + (taper - 2) * (taper > 2 ? .12 : .36) * sin(PI * u ** 1.5) + (.66 - S) * 2.2 * smooth(.45, .85, u)); return f; };
  const level = (x, y, z) => { const Y = max(y, -.499), [w, f, b, m] = shape(Y), e = z > m ? f - m : m - b, p = 2 + .7 * smooth(.02, -.12, Y) * smooth(-.46, -.34, Y) * smooth(m, m + .05, z); return (abs(x / max(.004, w)) ** p + abs((z - m) / max(.004, e)) ** p) ** (1 / p) - 1 + (Y === y ? 0 : 1 + abs(y - Y) * 20); };
  const skull = (x, y, z) => hypot(x / .385, (z + .02) / (z > -.02 ? .417 : .466), (y - .1) / .4) - 1; // the round top; below it the levels of FORM
  const raw = (x, y, z) => y > .14 ? skull(x, y, z) : y < .06 ? level(x, y, z) : mix(level(x, y, z), skull(x, y, z), smooth(.06, .14, y));
  const base = (x, y, z) => { const v = raw(x, y, z), e = .003; return v / max(1.2, hypot(raw(x + e, y, z) - v, raw(x, y + e, z) - v, raw(x, y, z + e) - v) / e); }; // no features: normals and eyes refer to it
  /* true distance outside the head, for hair that hangs beside it: nearest of many levels. `base` is exact only close to the skin */
  const LEVELS = Array.from({ length: 91 }, (_, i) => { const y = .5 * cos(PI * i / 90); return [y, ...shape(y)]; });
  const away = (x, y, z) => { const b = base(x, y, z); if (b < .012 && y > -.44) return b; let far = 9; for (const [Y, w, f, k, m] of LEVELS) { const e = max(.004, z > m ? f - m : m - k), q = hypot(x / max(.004, w), (z - m) / e), r = hypot(x, z - m); far = min(far, hypot(y - Y, q > 1 ? r * (1 - 1 / q) : 0)); } return b < 0 ? b : y < -.44 ? far : mix(b, far, smooth(.012, .05, b)); };
  const eye = opening(F, P.eyes), ny = (F.eyeY + F.mouthY) / 2 - .009; // the nose sits between eyes and mouth
  /* The profile: hollow bridge, small raised tip well in front of the face, soft lips behind it. It moves only along z near the middle, so the front view keeps its outline. */
  const ridge = y => { const up = y - ny + NOSE, t = smooth(NOSE - .025, NOSE - .06, up), a = PROFILE(up), b = PROFILE(y - F.mouthY + LIPS); return [mix(a[0] * F.nose, b[0], t) + max(0, .03 * (F.chin - 1) * smooth(-.4, -.45, y)), mix(a[1], b[1], t) * mix(1, F.mouthW, t)]; };
  const sdf = (px, y, z) => {
    const x = abs(px); let d = base(x, y, z);
    if (z > .1) {
      const N = ridge(y); d = base(x, y, z - N[0] * Math.exp(-((x / N[1]) ** 2))) / (1 + 5 * N[0]);
    }
    if (P.ears !== false && x > .22 && y < .05) { // ear: plate, rim, bowl; it stands off toward the back
      const a = .3, Y = (y - EAR.y) / 1.06, Z = (z - EAR.z) / 1.06, ry = Y * cos(a) - Z * sin(a), rz = Y * sin(a) + Z * cos(a), X = (x - .316 - .62 * max(0, -rz + .045) - .12 * Y) / 1.06;
      let q = ell(X, ry, rz, 0, .005, 0, .028, .098, .064); q = sub(q, ell(X, ry, rz, .026, .012, .004, .02, .07, .04), .012); q = uni(q, ell(X, ry, rz, .004, -.02, .042, .012, .02, .012), .012); d = uni(d, q, .012);
    }
    return d;
  };
  return { sdf, base, away, F, eye, ny, EAR };
}

// ---------- eyes ----------
const near = x => .005 * smooth(.0, -.085, x);
/* Outline of the opening for the character's left eye, local coordinates (0,0 = eye center, +x outward).
 * upper and lower are heights along the lid from inner to outer corner. */
const LIDS = {
  round: { up: [-.012, .036, .062, .066, .048, .004], low: [-.012, -.05, -.066, -.065, -.047, .004] },
  sharp: { up: [-.026, .008, .027, .033, .03, .016], low: [-.026, -.044, -.046, -.041, -.02, .016] },
  gentle: { up: [-.014, .014, .028, .028, .019, -.002], low: [-.014, -.039, -.049, -.049, -.037, -.002] },
};
const LX = [-.084, -.055, -.012, .03, .069, .098];
function opening(F, kind = 'round') {
  const L = LIDS[kind], c = cos(F.tilt * PI / 180), s = sin(F.tilt * PI / 180), T = ([x, y]) => { x *= F.eyeW; y *= F.eyeH; return [x * c - y * s, x * s + y * c]; };
  const up = LX.map((x, i) => T([x, L.up[i]])), low = LX.map((x, i) => T([x, L.low[i]]));
  return { up, low, shape: S2.poly([...up, ...low.slice(1, -1).reverse()], { smooth: true, N: 8 }), T };
}

function eyes(P, H, skin) { // returns meshes: { plate (unlit), lines (unlit), rim }
  const { F, eye } = H, iris = rgb(P.iris), ink = P.lash ? rgb(P.lash) : lerp3(rgb(P.hairColor), [.1, .06, .1], .8), pieces = [], plate = 'plate', q = [], hair = rgb(P.hairColor);
  const lay = (kind, sdf, f, color, lift, s, r = [.15, .11], h = .005, tol = .0005) => pieces.push({ kind, s, mesh: (tol ? K.simplify : m => m)(decal(sdf, (x, y) => f(s * x - F.eyeX, y - F.eyeY), { lo: [s * F.eyeX - r[0], F.eyeY - r[1]], hi: [s * F.eyeX + r[0], F.eyeY + r[1]], h, lift, color: typeof color === 'function' ? (x, y) => color(s * x - F.eyeX, y - F.eyeY) : color }), { tol }) });
  const deep = (l, s) => (x, y) => l + near(s * x - F.eyeX);          // shallower toward the nose: from the side the eye starts right behind the lid
  const wide = (x, y) => eye.shape(x, y) - .009 - (y > 0 ? .013 : .006) * smooth(-.07, -.03, x) * smooth(.09, .05, x);                                                           // the plate continues behind the lids
  /* Iris: almost black under the lid, the color in the middle, light at the bottom. Large enough that the lid always cuts its top. */
  const low = (eye.low[2][1] + eye.low[3][1]) / 2, top = (eye.up[2][1] + eye.up[3][1]) / 2, cx = -.002, ir = .061 * mix(1, F.eyeW, .6), ih = max((top - low) * .57, .056 * mix(1, F.eyeH, .7)), cy = low + ih - .004, I = S2.ellipse(cx, cy, ir, ih);
  const I2 = lerp3(iris, iris.map(v => v / max(...iris)), .2), D = lerp3(iris.map(v => v * .16), [.05, .03, .08], .4), B = lerp3(I2, [1, .99, .95], .5), py = min(cy + ih * .04, top - ih * .42);
  const irisColor = (x, y) => { const X = (x - cx) / ir, Y = (y - cy) / ih, r = hypot(X, Y), c = lerp3(I2, D, smooth(-.3, .62, Y)), glow = Math.exp(-((X / .62) ** 2) - (((Y + .74) / .38) ** 2)); return lerp3(lerp3(c, B, .95 * glow), D, smooth(.84, .97, r) * .85); };
  for (const s of [1, -1]) {
    lay(plate, H.base, wide, [.97, .965, .98], deep(-.02, s), s);
    // shadow of the upper lid across the white: without it the eye stares
    lay('shade', H.base, S2.all(wide, (x, y) => -(eye.shape(x, y + .02))), [.78, .77, .88], deep(-.0185, s), s);
    lay('iris', H.base, S2.all(I, wide), irisColor, deep(-.017, s), s, undefined, .0055, 0); // keeps all its points: they carry the gradient
    lay('iris', H.base, S2.all(S2.ellipse(cx, py, ir * .34, ih * .36), wide), lerp3(D, [.02, .01, .04], .6), deep(-.0155, s), s, undefined, .003);
    const hx = -s; // lights stay on the same side in both eyes: not mirrored. One large under the lid, one small opposite
    lay('iris', H.base, S2.any(S2.ellipse(cx + hx * ir * .46, min(cy + ih * .5, top - .013 - .07 * (top - low)), .0085 + .07 * (top - low), .0085 + .095 * (top - low)), S2.ellipse(cx - hx * ir * .5, cy - ih * .3, .0075, .009)), WHITE, deep(-.013, s), s, undefined, .003);
    /* Upper lash: one band with a pointed inner tip, thickest over the iris, that runs on behind the outer corner. Three slim points grow out of its outer third. */
    const [a, b, c2, d, e, g] = eye.up, up = (F.lashUp ?? .014) - .004, girl = P.lashes !== false, thick = girl ? 1 : .8;
    const edge = [[a[0] - .013, a[1] - .013], [a[0] + .004, a[1] + .012 * thick], [b[0] + .002, b[1] + .02 * thick], [c2[0], c2[1] + .023 * thick], [d[0], d[1] + .024 * thick], [e[0], e[1] + .024 * thick], [g[0] + .004, g[1] + .017]];
    const back = [[g[0] - .001, g[1] - .006], [e[0], e[1] - .003], [d[0], d[1] - .003], [c2[0], c2[1] - .003], [b[0], b[1] - .003], [a[0] + .003, a[1] - .004]];
    const band = S2.poly([...edge, [g[0] + (girl ? .028 : .016), g[1] + up + .002], ...back], { smooth: true, N: 6 });
    if (girl && P.liner) lay('corner', H.sdf, S2.poly([[g[0] - .01, g[1] + .008], [g[0] + .034, g[1] + up - .002], [g[0] + .01, g[1] - .013], [eye.low[4][0] + .012, eye.low[4][1] + .002], [g[0] - .004, g[1] - .002]], { smooth: true, N: 5 }), P.liner === true ? lerp3(skin, [.6, .13, .1], .7) : rgb(P.liner), .003, s, [.19, .13], .004); // colored corner
    lay('lash', H.sdf, band, ink, .0045, s, [.19, .13], .004);
    const slim = (x, y, dx, dy, w) => S2.stroke([[x, y], [x + dx * .55, y + dy * .3], [x + dx, y + dy]], w, t => 1 - t ** 1.4, 10); // bends upward
    if (girl) for (const [x, y, dx, dy, w] of [[mix(d[0], e[0], .75), mix(d[1], e[1], .75) + .019, .026, .015, .0075], [e[0] + .012, mix(e[1], g[1], .35) + .017, .034, .015, .0085], [g[0] + .002, g[1] + .006, .042, .012 + up, .0095]]) { lay('flick', H.sdf, slim(x, y, dx, dy, w), ink, .0047, s, [.19, .13], .003); pieces[pieces.length - 1].at = x; }
    lay('crease', H.sdf, S2.stroke([[b[0] - .01, b[1] + .036], [c2[0] - .012, c2[1] + .046], [d[0], d[1] + .047], [e[0] + .008, e[1] + .042]], .0032, t => .4 + .6 * sin(PI * t)), lerp3(skin, [.45, .15, .15], .5), .003, s, [.15, .13], .0032);
    // lower lash: a hairline from under the iris that grows into the outer corner and closes the eye there
    const lo = eye.low; lay('lower', H.sdf, S2.any(S2.stroke([[lo[2][0] - .004, lo[2][1] - .002], [lo[3][0], lo[3][1] - .002], [lo[4][0], lo[4][1] - .002], [lo[5][0] + .003, lo[5][1] - .001]], .006, t => .18 + .82 * t ** 1.6), ...(girl ? [[.35, .012], [.75, .014]].map(([t, l]) => { const x = mix(lo[3][0], lo[4][0], t), y = mix(lo[3][1], lo[4][1], t) - .004; return S2.stroke([[x, y], [x + l * .8, y - l * .75]], .0036, t => 1 - t); }) : [])), ink, .0035, s, undefined, .0035);
    const by = F.browY, bt = F.browTilt * 1.6; // brow: one thin arc, highest near the nose, falling outward
    lay('brow', H.sdf, S2.stroke([[-.088, by - .001 - bt], [-.045, by + .009 - bt * .4], [.015, by + .01 + bt * .3], [.068, by + .001 + bt * .7], [.114, by - .013 + bt]], .0078 * F.brow, t => (.45 + .55 * smooth(0, .3, t)) * (1 - .8 * smooth(.45, 1, t)), 30), lerp3(hair, [.12, .05, .08], .45), .004, s, [.17, .19], .0035);
    // rim: the thickness of the lid between skin and eye
    const loop = [...eye.up, ...eye.low.slice(1, -1).reverse()].map(([x, y]) => [x, y, 0]), cl = K.curve([...loop, loop[0]]), at = u => { const p = cl(u); return [s * (p[0] + F.eyeX), p[1] + F.eyeY]; };
    const hit = (f, [x, y], deep) => { let z = .6; for (let i = 0; i < 60; i++) { const v = f(x, y, z); if (v < 1e-4) break; z -= v * .8; } return [x, y, z - deep]; };
    const rim = K.sheet((u, v) => { const p = at(s > 0 ? 1 - u : u); return v ? hit(H.base, p, .036 - near(s * p[0] - F.eyeX)) : hit(H.sdf, p, .0); }, 40, 1, u => { const p = at(s > 0 ? 1 - u : u); return lerp3(skin, [.55, .22, .22], mix(.16, .5, smooth(-.06, .03, s * p[0] - F.eyeX) * smooth(F.eyeY - .05, F.eyeY + .01, p[1]) + .001)); }); q.push(rim);
  }
  return { pieces, rim: K.merge(q) };
}

const MOUTHS = FACES.REST; // shapes: expressions.js

function headMeshes(P, q = 1, shadow) {
  const H = makeHead(P), { F, eye } = H, skin = rgb(P.skin), warm = lerp3(skin, [.62, .22, .2], .62), shade = skin.map((v, i) => v ** 1.25 * [.95, .8, .82][i]);
  const inEye = (x, y, z) => z > 0 ? eye.shape(abs(x) - F.eyeX, y - F.eyeY) : 1;
  let m = K.surfaceNets(H.sdf, { lo: [-.46, -.56, -.5], hi: [.46, .56, .5], h: .0105 / q, color: () => skin });
  m = K.trim(m, inEye);
  if (shadow) m = paint(m, (x, y, z) => max(shadow(x, y), .06 - z, -.2 - y), shade); // hair shadow on the forehead
  if (P.hair && P.hair !== 'none') m = K.cull(m, (x, y, z) => z < .1 && y > mix(.09, -.2, smooth(.04, -.2, z)) && abs(x) < mix(.31, .4, smooth(-.08, 0, y)) || y > .3); // scalp under the hair
  m = K.simplify(m, { tol: .0016, sdf: H.sdf });
  // normals: the face follows a simple egg, so light and shadow meet in one clean curve
  const egg = (x, y, z) => [[x * 1.05, (y + .02) * .62, z + .05], .88 * smooth(.02, .2, z) * smooth(.36, .33, abs(x))]; m = K.bendNormals(m, egg);
  const E = eyes(P, H, skin), flat = []; let lift = .003;
  const lay = (f, c, r, o = [0, 0], h = .005) => { flat.push(K.simplify(decal(H.sdf, (x, y) => f(x - o[0], y - o[1]), { lo: [o[0] - r[0], o[1] - r[1]], hi: [o[0] + r[0], o[1] + r[1]], h, lift, color: c }), { tol: .0005 })); lift += .0012; };
  lay(S2.ellipse(0, 0, .026 * F.mouthW, .0035), lerp3(skin, warm, .45), [.05, .02], [0, F.mouthY - .038], .003);
  lay(S2.poly([[-.001, .017], [.011, .003], [.002, -.017], [-.011, -.002]], { smooth: true }), lerp3(skin, warm, .42), [.03, .04], [0, H.ny - .016], .003); // nose: one soft shade under the tip
  if (P.age) { const a = clamp(P.age), c = lerp3(skin, warm, .35 + .4 * a); for (const s of [1, -1]) { // age 0..1: a few drawn lines, never a wrinkle texture
    lay((x, y) => S2.stroke([[.0, .05], [.028, .012], [.034, -.035]], .0042, t => sin(PI * clamp(t * .9 + .08)))(s * x, y), c, [.07, .08], [s * .075, F.mouthY + .065], .004);                  // nose to mouth
    lay((x, y) => S2.stroke([[-.055, .008], [-.01, -.008], [.045, .0]], .0036, t => sin(PI * clamp(t * .9 + .05)))(s * x, y), c, [.08, .03], [s * F.eyeX, F.eyeY - .083 * F.eyeH], .004);      // below the eye
    if (a > .5) lay((x, y) => S2.any(S2.stroke([[0, 0], [.022, .012]], .003), S2.stroke([[0, -.012], [.024, -.012]], .003))(s * x, y), c, [.04, .03], [s * (F.eyeX + .118), F.eyeY + .005], .004); }
    if (a > .3) { const n = a > .6 ? 2 : 1; for (let i = 0; i < n; i++) lay(S2.stroke([[-.1, -.004], [-.04, .006], [.04, .006], [.1, -.004]], .0036, t => sin(PI * clamp(t * .94 + .03))), c, [.13, .02], [0, .13 + i * .045], .004); } }
  if (P.ears !== false) for (const s of [1, -1]) { // ear: inner fold and bowl drawn from the side, in the tilted axes of the ear
    const c = Math.cos(.3), k = Math.sin(.3), f = S2.any(S2.stroke([[.026, .07], [.002, .088], [-.024, .066], [-.028, .02], [-.014, -.03]], .0042, t => .35 + .65 * sin(PI * t)), S2.stroke([[.016, .034], [-.006, .026], [-.004, -.004], [.014, -.024]], .005, t => .3 + .7 * sin(PI * t)));
    flat.push(K.simplify(decal(H.sdf, (r, y) => f(-s * r, y), { lo: [-.06, -.07], hi: [.06, .11], h: .005, lift: .003, reach: 2, depth: .07, color: lerp3(skin, warm, .75), at: (r, y) => { const q = -s * r; return { from: [s * 1.2, y * c + q * k + EAR.y, -y * k + q * c + EAR.z], dir: [-s, 0, 0] }; } }), { tol: .0005 })); }
  if (P.blush === 'lines') for (const s of [1, -1]) lay(S2.any(...[-.018, 0, .018].map(d => S2.stroke([[d + .008, .012], [d - .008, -.012]], .0022))), lerp3(skin, [.95, .35, .35], .5), [.05, .03], [s * (F.eyeX + .055), F.eyeY - .105], .004);
  // soft color of cheeks and lids; the moving lids get the same
  const red = typeof P.blush === 'string' && P.blush !== 'lines' ? rgb(P.blush) : lerp3(skin, [.98, .45, .42], .6), flush = P.blush === false || P.age ? 0 : P.lashes === false ? .4 : 1;
  const tint = (c, x, y, z) => { if (!flush || z < .02) return c; const X = abs(x) - F.eyeX, Y = y - F.eyeY; return lerp3(c, red, clamp((Math.exp(-(((X - .035) / .085) ** 2) - (((Y + .09) / .058) ** 2)) * .4 + smooth(.05, .0, abs(inEye(x, y, z))) * .34) * flush, 0, .62)); };
  m = { ...m, col: m.col.slice() }; for (let i = 0; i < m.pos.length; i += 3) { const c = tint(m.col.slice(i, i + 3), ...m.pos.slice(i, i + 3)); for (let q = 0; q < 3; q++) m.col[i + q] = c[q]; }
  const V = FACES.moving(H, { face: m, rim: E.rim, pieces: E.pieces, mouth: P.mouth || 'calm', skin, tint, warm, near, line: lerp3(warm, [.25, .05, .08], .45), bend: pos => { const n = []; for (let i = 0; i < pos.length; i += 3) n.push(...norm(egg(pos[i], pos[i + 1], pos[i + 2])[0])); return n; } });
  return { H, face: V.face, rim: V.rim, flat: K.merge([...V.drawn, V.flesh(K.merge(flat)), ...V.mouth]) };
}
// contour width over the face: along the middle it stays, so nose, lips and chin have a line in profile; beside it there is none, so the front stays clean
const faceLine = w => (x, y, z) => w * (z > .25 ? max(1 - smooth(.09, .04, hypot(x * .6, (y + .22) * .45)), .85 * smooth(.02, .008, abs(x)) * (y < -.285 && y > -.33 ? .35 : 1)) : 1);
module.exports = { faceLine, makeHead, headMeshes, LIDS, MOUTHS };
