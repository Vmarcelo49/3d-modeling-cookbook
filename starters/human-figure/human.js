/* Parametric mannequin that turns the ring tables of the human/*.md guides into a mesh.
 * It is a test bed and one possible starting point. Change the numbers, or ignore it and use another tool.
 * Unit: 1 = head height (crown to chin). +y up, +z front, feet on y=0, the character's left side is +x. */
const K = require('../../scripts/sdfkit.js');
const { clamp, mix, smooth, noise, add, vsub, norm, cross, ell, cap, box, uni, sub, loft, tube, project, rgb } = K;
const { abs, hypot, sqrt, sin, cos, PI, max, min } = Math;

const DEFAULTS = {
  heads: 7.5,        // total height in heads: 7-8 realistic, 8-9 heroic, 5-7 stylized, 2-4 chibi
  f: 0,              // 0 = male-average frame, 1 = female-average frame, anything between is valid
  build: 1,          // limb and torso thickness
  bust: 1,           // only used when f > 0
  arm: 42,           // arm angle away from the body, degrees (90 = T-pose)
  eye: 1, nose: 1, mouth: 1, jaw: 1, // facial feature scale, for stylizing
  hand: 1, foot: 1,
  hair: 'short',     // short | long | none
  shoes: true,
  skin: '#e2ab88', hairColor: '#4a2f22', iris: '#4a7a8c', top: '#59636e', shorts: '#39414b', shoe: '#c9ced4', sole: '#f1efe9',
};

// ---------- head: origin at mid height, crown +.5, chin -.5 ----------
function makeHead(P) {
  const f = P.f, E = P.eye, N = P.nose, J = P.jaw * mix(1, .93, f), M = P.mouth;
  const eye = { x: .135 * mix(1, E, .35), y: 0, z: .3 - .055 * (E - 1), r: .053 * E, w: .064 * E, h: .0215 * mix(1, E, 1.5) * mix(1, 1.12, f) };
  const face = loft({ dome: .35, a: [0, -.5, .08], b: [0, .5, .08], side: [1, 0, 0], rings: [
    { t: .05, w: .115 * J, f: .27, k: .1 }, { t: .11, w: .165 * J, f: .305, k: .15 }, { t: .2, w: .222 * J, f: .315, k: .2 },
    { t: .32, w: .268 * mix(J, 1, .5), f: .305, k: .25 }, { t: .43, w: .292, f: .29, k: .28 }, { t: .5, w: .297, f: .28, k: .3 },
    { t: .61, w: .3, f: .3, k: .3 }, { t: .75, w: .28, f: .285, k: .3 }] });
  const opening = (ex, ey) => (hypot(ex / eye.w, (ey - .1 * ex + 1.5 * ex * ex) / (ey > 0 ? eye.h : eye.h * 1.05)) - 1) * eye.h;
  const sdf = (px, y, z) => {
    const x = abs(px);
    let d = ell(x, y, z, 0, .13, -.045, .325, .37, .415);
    d = uni(d, face(x, y, z), .08);
    d = uni(d, cap(x, y, z, .222 * J, -.27, -.03, .085 * J, -.435, .29, .04, .038), .11);              // jaw line
    d = uni(d, ell(x, y, z, 0, -.44, .345, .075 * J, .055, .055), .06);                                // chin
    d = uni(d, ell(x, y, z, .16, -.22, .19, .11, .15, .13), .09);                                     // cheek
    d = uni(d, ell(x, y, z, .205, -.095, .215, .08, .05, .09), .1);                                    // cheekbone
    d = uni(d, cap(x, y, z, .05, .095, .355, .21, .1, .285, mix(.034, .022, f), .025), .06);         // brow ridge
    d = sub(d, ell(x, y, z, eye.x - .012, .012, .43, .085 * mix(1, E, .8), .058 * mix(1, E, .9), .085), .06); // socket
    d = uni(d, ell(x, y, z, 0, -.3, .33, .115, .1, .075), .07);                                       // muzzle
    // eyelids: thin shell around the eyeball with an almond opening
    const ex = x - eye.x, ey = y - eye.y, ez = z - eye.z, er = hypot(ex, ey, ez), op = opening(ex, ey);
    d = uni(d, max(er - eye.r * 1.2, -ez), .02);
    if (ez > 0) d = sub(d, max(er - eye.r * 1.6, op), .006);
    d = max(d, -(er - eye.r * .93));
    // nose
    d = uni(d, cap(x, y, z, 0, .06, .35, 0, -.145, mix(.39, .432, N), .024, .036 * N), .045);
    d = uni(d, ell(x, y, z, 0, -.16, mix(.4, .447, N), .036 * N, .031 * N, .034 * N), .03);
    d = uni(d, ell(x, y, z, .042 * N, -.172, mix(.37, .392, N), .026 * N, .025 * N, .04 * N), .03);
    d = sub(d, ell(x, y, z, .022 * N, -.2, mix(.38, .425, N), .012 * N, .012, .018 * N), .012);
    // mouth: two lip volumes, then the line between them
    const full = mix(1, 1.18, f);
    d = uni(d, cap(x, y, z, .018, -.281, .397, .085 * M, -.298, .355, .0145 * full, .006), .018);
    d = uni(d, cap(x, y, z, 0, -.327, .39, .07 * M, -.314, .356, .02 * full, .008), .02);
    if (z > .25) d += .011 * Math.exp(-(((y + .303 - .25 * x * x) / .0075) ** 2)) * (1 - smooth(.08 * M, .108 * M, x)); // engraved line: follows any surface
    d = sub(d, cap(x, y, z, 0, -.215, .43, 0, -.262, .428, .008, .01), .015);                          // philtrum
    // ear: tilted plate, rim, bowl, lobe
    const a = .2, c = cos(a), s = sin(a), Y = y + .035, Z = z + .035, ry = Y * c - Z * s, rz = Y * s + Z * c, X = x - .325 - .28 * max(0, -rz + .03);
    let q = ell(X, ry, rz, 0, .012, 0, .021, .12, .07);
    q = uni(q, ell(X, ry, rz, 0, -.105, .022, .017, .035, .03), .03);
    q = sub(q, ell(X, ry, rz, .03, .028, .008, .026, .078, .04), .015);
    q = uni(q, cap(X, ry, rz, .004, .06, .0, .004, -.05, -.022, .009), .012);
    q = uni(q, ell(X, ry, rz, .004, -.012, .05, .012, .02, .012), .012);
    return uni(d, q, .018);
  };
  return { sdf, eye, opening };
}
// hairline: 1 inside the hair region
function scalp(x, y, z) {
  const ax = abs(x), line = z > .02 ? mix(.02, .36, smooth(.03, .3, z)) - .03 * smooth(.14, .24, ax) : mix(.02, -.2, smooth(0, .28, .02 - z));
  const ear = 1 - smooth(.1, .15, hypot(y + .035, (z + .035) * 1.3));
  return smooth(line - .015, line + .02, y + (noise(x * 28 + 9, y * 28, z * 28) - .5) * .03) * (1 - ear * smooth(.26, .3, ax));
}

// ---------- hand: 1 = wrist to middle fingertip. +y fingers, +z back of hand, +x thumb ----------
const FINGERS = [ // knuckle x, y ; length from knuckle ; radius ; spread (deg) ; curl
  [.128, .475, .455, .047, 5, .8], [.038, .49, .51, .049, 1, 1], [-.052, .47, .475, .046, -3, 1.2], [-.136, .425, .375, .04, -8, 1.45]];
function makeHand(f, grip = 0) { // grip 0 relaxed .. 1 closed around a handle
  const slim = mix(1, .9, f);
  const palm = loft({ a: [0, 0, 0], b: [0, 1, 0], side: [1, 0, 0], rings: [
    { t: -.08, w: .145, f: .095, k: .1 }, { t: .03, w: .15, f: .088, k: .1 }, { t: .15, w: .172, f: .075, k: .1 }, { t: .32, w: .196, f: .064, k: .085, n: 2.5 },
    { t: .45, w: .192, f: .05, k: .066, n: 2.6, x: -.004 }, { t: .5, w: .165, f: .032, k: .05, n: 2.4 }] });
  const bones = [];
  for (const [x, y, L, r, sp, cu] of FINGERS) {
    let p = [x, y, .004], a = (9 * cu + 62 * grip) * PI / 180; const s = sp * PI / 180, seg = [];
    [.46, .3, .24].forEach((q, i) => {
      const d = [sin(s) * cos(a), cos(s) * cos(a), -sin(a)], e = add(p, d, L * q - (i === 2 ? r * .8 : 0));
      seg.push([p, e, r * slim * [1.03, .95, .9][i], r * slim * [.95, .9, .8][i], d]); p = e; a += ([17, 12, 0][i] * cu + [78, 52, 0][i] * grip) * PI / 180;
    });
    bones.push(seg);
  }
  const th = [[.085, .1, -.045], [.2, .265, -.075], [.268, .41, -.09], [.306, .505, -.095]], tr = [.068, .054, .05, .04];
  return (x, y, z) => {
    x /= slim; let d = palm(x, y, z);
    d = uni(d, ell(x, y, z, .105, .17, -.06, .075, .14, .055), .05);   // thumb pad
    d = uni(d, ell(x, y, z, -.115, .2, -.045, .055, .17, .05), .05);   // little finger pad
    let fg = 1e9;
    for (const seg of bones) {
      let e = 1e9;
      seg.forEach(([a, b, r1, r2], i) => { e = uni(e, cap(x, y, z, ...a, ...b, r1, r2), .008); if (i) e = uni(e, hypot(x - a[0], y - a[1], z - a[2] - r1 * .16) - r1 * .96, .012); });
      const [a, b, , r2, n] = seg[2], u = norm(cross([1, 0, 0], n)), q = vsub([x, y, z], add(add(b, n, -r2 * .05), u, r2 * .78)); // nail
      e = uni(e, ell(q[0], K.dot(q, n), K.dot(q, u), 0, 0, 0, r2 * .7, r2 * .85, r2 * .24), .004);
      e = uni(e, hypot(x - seg[0][0][0], y - seg[0][0][1] + .01, z - .008) - .043, .05); // knuckle
      fg = min(fg, e);
    }
    d = uni(d, fg, .04);
    let t = cap(x, y, z, ...th[0], ...th[1], tr[0], tr[1]);
    t = uni(t, cap(x, y, z, ...th[1], ...th[2], tr[1], tr[2]), .02); t = uni(t, cap(x, y, z, ...th[2], ...th[3], tr[2], tr[3]), .02);
    d = uni(d, t, .045);
    return d * .95;
  };
}

// ---------- foot: 1 = heel to longest toe. origin under the heel's back edge, +z toes, +x outer side ----------
const footOutline = z => [ // half width, center x (outer +)
  z < .12 ? mix(.085, .125, smooth(-.02, .12, z)) : z < .42 ? mix(.125, .148, smooth(.12, .42, z)) : mix(.148, .19, smooth(.42, .7, z)), .0];
function makeFoot() {
  const body = loft({ dome: .45, a: [0, 0, 0], b: [0, 0, 1], side: [-1, 0, 0], rings: [
    { t: .035, w: .085, f: .09, k: .09, z: .1 }, { t: .11, w: .12, f: .15, k: .1, z: .1 }, { t: .24, w: .13, f: .24, k: .1, z: .1 },
    { t: .4, w: .145, f: .165, k: .09, z: .09, x: 0 }, { t: .56, w: .17, f: .105, k: .075, z: .075 }, { t: .7, w: .188, f: .07, k: .065, z: .06, x: .004 }, { t: .79, w: .165, f: .045, k: .05, z: .05 }] });
  const toes = [[-.115, .99, .056, -.112], [-.028, .985, .04, -.02], [.043, .945, .037, .046], [.105, .895, .034, .103], [.158, .835, .032, .15]];
  return (x, y, z) => {
    let d = body(x, y, z);
    d = uni(d, cap(x, y, z, 0, .27, .235, 0, .6, .215, .125, .125), .1);                // ankle
    d = uni(d, hypot(x + .092, y - .31, z - .26) - .042, .07);                            // inner ankle bone, higher and further forward
    d = uni(d, hypot(x - .096, y - .27, z - .215) - .04, .07);                         // outer ankle bone
    d = uni(d, cap(x, y, z, 0, .14, .06, 0, .55, .13, .05, .045), .06);                 // Achilles tendon
    d = uni(d, ell(x, y, z, -.125, .065, .72, .07, .062, .1), .05);                     // ball of the big toe
    d = sub(d, ell(x, y, z, -.17, -.02, .44, .11, .085, .2), .06);                      // inner arch
    let t = 1e9;
    for (const [tx, tz, r, bx] of toes) t = min(t, uni(cap(x, y, z, bx, r + .03, tz - .24, tx, r + .012, tz - .1, r * .9, r * .88), ell(x, y, z, tx, r * .92, tz - r * 1.1, r, r * .92, r * 1.1), .02));
    d = uni(d, t, .035);
    return max(d, -y);
  };
}

// ---------- shoe: same frame as the foot. Built around the foot shape, never by inflating toes ----------
function makeShoe({ collar = .36 } = {}) {
  const R = [ // t, half width, height, offset toward the inner side
    [-.03, .1, .3], [.06, .142, .35], [.2, .152, .39], [.34, .155, .34], [.5, .172, .245], [.68, .2, .185, .004], [.84, .19, .162, .012], [.96, .155, .15, .024], [1.05, .105, .125, .034]];
  const upper = loft({ dome: .25, a: [0, 0, 0], b: [0, 0, 1], side: [-1, 0, 0], rings: R.map(([t, w, h, x = 0]) => ({ t, w, f: h - .06, k: .06, z: .06, x, n: 2.3 })) });
  const plan = loft({ dome: .25, a: [0, 0, 0], b: [0, 0, 1], side: [-1, 0, 0], rings: R.map(([t, w, , x = 0]) => ({ t: t < 0 ? t - .015 : t > 1 ? t + .012 : t, w: w + .016, f: 1, k: 1, x, n: 8 })) });
  const top = z => .06 + .03 * (1 - smooth(.1, .5, z)) + .025 * smooth(.85, 1.08, z);
  const sole = (x, y, z) => { const lift = .035 * smooth(.78, 1.08, z) ** 2; return K.int(K.int(plan(x, 0, z), y - top(z), .02), lift - y, .02); };
  const sdf = (x, y, z) => {
    let u = upper(x, y, z);
    u = uni(u, cap(x, y, z, 0, .28, .17, 0, collar + .12, .165, .14, .142), .07);
    u = uni(u, ell(x, y, z, 0, .3, .37, .07, .1, .1), .08);                        // tongue bulge
    u = max(u, y - collar + .16 * smooth(.02, .16, z) * (1 - smooth(.2, .34, z)) * smooth(.05, .14, abs(x)) * .35 - .07 * smooth(.24, .36, z) - .02 * (1 - smooth(-.02, .05, z)));
    u = K.sub(u, cap(x, y, z, 0, collar - .1, .175, 0, collar + .3, .165, .108, .115), .02); // opening
    return min(K.int(u, .03 + .035 * smooth(.78, 1.08, z) ** 2 - y, .01), sole(x, y, z));
  };
  const laces = [0, 1, 2, 3].map(i => {
    const z = .4 + i * .062, pts = [-1, -.5, 0, .5, 1].map(q => project(sdf, [q * (.072 + i * .004), .8, z + abs(q) * .012], [0, -1, 0], { lift: .006 })).filter(Boolean);
    return pts.length === 5 ? tube(pts, { w: .013, th: .008, out: () => [0, 1, 0], color: [.95, .95, .95], N: 10, M: 6 }) : null;
  }).filter(Boolean);
  return { sdf, top, laces };
}

// ---------- whole figure ----------
function figure(opts = {}) {
  const P = { ...DEFAULTS, ...opts }, f = P.f, m = (a, b) => mix(a, b, f);
  const S = (P.heads - 1) / 6.5, T = S ** .62 * P.build;    // S scales heights, T thickness: short figures keep readable limbs
  const H = v => v * S, W = v => v * T;
  const headY = P.heads - .5, head = makeHead(P), neckR = min(W(m(.25, .2)), .3);
  const rings = [ // height, half width, front, back, center z, roundness
    [3.52, m(.5, .54), .2, .24, -.05], [3.72, m(.69, .73), .3, m(.43, .47), -.03, 2.2], [3.98, m(.68, .71), .34, m(.4, .44), -.02, 2.2], [4.3, m(.62, .6), .34, .31, 0, 2.2],
    [4.68, m(.55, .47), m(.34, .3), m(.27, .24), .01, 2.2], [5.08, m(.63, .53), m(.41, .35), m(.35, .3), -.01, 2.3], [5.48, m(.71, .58), m(.44, .38), m(.41, .35), -.03, 2.3],
    [5.78, m(.7, .58), m(.37, .32), m(.38, .33), -.06, 2.2], [6.0, m(.58, .48), .26, .29, -.09, 2], [6.18, m(.4, .33), .18, .22, -.11, 2]];
  const torso = loft({ a: [0, 0, 0], b: [0, H(1), 0], side: [1, 0, 0], dome: .6, rings: rings.map(([t, w, F, k, z, n = 2]) => ({ t, w: W(w), f: W(F), k: W(k), z: W(z), n })) });
  // limbs: axis points, then rings measured along each segment
  const A = P.arm * PI / 180, ad = [sin(A), -cos(A), 0], sh = [W(m(.8, .69)), H(5.93), W(-.08)], L = S ** .95;
  const el = add(sh, ad, 1.36 * L), wr = add(add(el, ad, 1.1 * L), [0, 0, .1 * L]);
  const side = [-ad[1], ad[0], 0].map(v => -v), g = m(1, .82);
  const R = (list, s) => list.map(([t, w, F, k = F, z = 0, x = 0]) => ({ t, w: W(w * s), f: W(F * s), k: W(k * s), z: W(z * s), x: W(x * s) }));
  const upper = loft({ a: sh, b: el, side, rings: R([[-.02, .19, .2, .2], [.16, .222, .22, .22], [.36, .19, .2, .2], [.6, .172, .2, .18], [.85, .15, .15, .15], [1, .142, .135, .15]], g) });
  const fore = loft({ a: el, b: wr, side, rings: R([[-.04, .14, .135, .145], [.2, .175, .165, .15], [.45, .155, .14, .13], [.75, .117, .1, .1], [1.02, .115, .082, .082]], g) });
  const hip = [W(m(.36, .37)), H(3.72), W(-.04)], kn = [W(m(.3, .27)), H(2.08), W(.0)], an = [W(.26), H(.3), W(-.08)], lg = m(1, .98);
  const thigh = loft({ a: hip, b: kn, side: [-1, 0, 0], rings: R([[0, .35, .33, .36], [.16, .35, .35, .35], [.45, .3, .33, .29], [.75, .235, .25, .23], [.95, .222, .225, .2], [1.05, .21, .215, .19]], lg) });
  const shin = loft({ a: kn, b: an, side: [-1, 0, 0], rings: R([[-.05, .215, .22, .19], [.08, .2, .2, .2], [.3, .222, .165, .275], [.5, .19, .15, .225], [.8, .125, .12, .13], [1, .12, .125, .13]], m(1, .95)) });
  const hs = .8 * P.hand * T / P.build * m(1, .93), hand = makeHand(f);
  const hy = norm(vsub(wr, el)), hz0 = norm(cross([0, 0, 1], hy)), hz = hz0[0] < 0 ? hz0.map(v => -v) : hz0, hx = cross(hy, hz); // thumb forward, back of hand outward
  const toHand = (x, y, z) => { const q = [x - wr[0], y - wr[1], z - wr[2]]; return [K.dot(q, hx) / hs, K.dot(q, hy) / hs, K.dot(q, hz) / hs]; };
  const fs = 1.12 * P.foot * T / P.build * m(1, .93), foot = makeFoot(), shoe = makeShoe(), fo = [an[0], 0, an[2] - .24 * fs], out = 7 * PI / 180, soleY = P.shoes ? .055 * fs : 0;
  const toFoot = (x, y, z) => { const X = x - fo[0], Z = z - fo[2]; return [(X * cos(out) - Z * sin(out)) / fs, y / fs, (X * sin(out) + Z * cos(out)) / fs]; };
  const bust = f * P.bust;
  const body = (px, y, z) => {
    const x = abs(px);
    let d = torso(x, y, z);
    d = uni(d, cap(x, y, z, W(.14), H(6.34), W(-.16), W(m(.62, .52)), H(6.05), W(-.12), W(m(.13, .08)), W(.12)), W(.16));  // trapezius slope
    d = uni(d, ell(x, y, z, W(.3), H(5.55), W(m(.17, .1)), W(m(.37, .3)), H(m(.25, .2)), W(m(.23, .18))), W(.16));           // chest mass
    d = uni(d, ell(x, y, z, W(.3), H(5.62), W(-.2), W(m(.27, .22)), H(.36), W(m(.2, .16))), W(.14));                         // shoulder blade
    if (bust > 0) { // teardrop: fuller below, fading up into the chest
      const c = [W(.27), H(5.42), W(.235)], r = W(.215) * sqrt(bust);
      d = uni(d, uni(ell(x, y, z, ...c, r, r * .96, r * .95), cap(x, y, z, W(.33), H(5.78), W(.12), c[0], c[1], c[2], W(.08), r * .8), W(.12)), W(.07));
    }
    d = uni(d, cap(x, y, z, W(.07), H(6.13), W(.09), W(m(.66, .56)), H(6.12), W(-.02), W(.026)), W(.07));                    // clavicle
    d = uni(d, ell(x, y, z, W(.31), H(3.72), W(-.24), W(m(.31, .33)), H(.33), W(.27)), W(.1));                              // glutes
    d = uni(d, cap(x, y, z, 0, H(6.02), W(-.15), 0, headY - .22, -.075, neckR * 1.05, neckR), W(.14));                      // neck
    d = uni(d, cap(x, y, z, .24, headY - .2, -.09, W(.07), H(6.14), W(.06), .035, W(.04)), .06);                            // sternomastoid
    let ar = uni(upper(x, y, z), fore(x, y, z), W(.08));
    const h = toHand(x, y, z); if (h[1] > -.3) ar = uni(ar, hand(...h) * hs, .1 * hs * smooth(.25, 0, h[1]) + .004);
    d = uni(d, ell(x, y, z, sh[0] - W(.04), sh[1] - H(.09), sh[2], W(m(.235, .185)), H(m(.25, .21)), W(m(.24, .19))), W(.16)); // deltoid cap
    d = uni(d, ar, W(.12));
    let le = uni(thigh(x, y, z), shin(x, y, z), W(.1));
    if (!P.shoes) { const q = toFoot(x, y, z); if (q[1] < .9) le = uni(le, foot(...q) * fs, .05 * fs); }
    else le = max(le, H(.2) - y);
    return uni(d, le, W(.06));
  };
  const hp = (x, y, z) => head.sdf(x, y - headY, z);
  const sdf = (x, y, z) => y > headY - 1.2 ? uni(body(x, y, z), hp(x, y, z), .06) : body(x, y, z);
  return { P, S, T, H, W, headY, head, sdf, sh, el, wr, hy, hs, hip, kn, an, fs, fo, out, shoe, toHand, toFoot, hand, foot };
}

// ---------- meshes ----------
function build(opts = {}, q = {}) {
  const F = figure(opts), { P, H, W, headY, sdf, head, fs } = F, quality = q.quality || 1;
  const skin = rgb(P.skin), hair = rgb(P.hairColor), top = rgb(P.top), sh = rgb(P.shorts), lip = K.lerp3(skin, [.62, .25, .24], .5);
  const bodyColor = (x, y, z) => {
    const ax = abs(x);
    if (y > H(4.35) && y < H(6.2) && hypot(ax - F.sh[0], y - F.sh[1], z - F.sh[2]) > W(.33) && ax < W(.8) && hypot(ax, (H(6.32) - y) * .9) > W(.42)) return top; // plain base garment
    if (y > H(2.95) && y <= H(4.35) && ax < W(.8)) return sh;
    return skin;
  };
  const headColor = (x, y, z) => {
    const Y = y - headY, ax = abs(x);
    if (Y < -.52) return bodyColor(x, y, z);
    const h = P.hair === 'none' ? 0 : smooth(.3, .7, scalp(x, Y, z)); if (h > 0) return K.lerp3(skin, hair, h);
    const M = P.mouth, u = ax / (.095 * M), up = -.302 + .03 * (1 - u * u) * (1 - .25 * smooth(.02, 0, ax)), lo = -.302 - .042 * (1 - u * u);
    return z > .3 && u < 1.1 ? K.lerp3(skin, lip, smooth(-.004, .005, min(up - Y, Y - lo))) : skin;
  };
  const parts = [], put = (name, mesh, material) => parts.push({ name, mesh, material });
  const cut = headY - .62, rx = F.wr[0] + F.hs * 1.05, split = F.wr;
  const isHand = p => { const q = vsub([abs(p[0]), p[1], p[2]], F.wr); return hypot(...q) > F.hs * 1.4 ? -9 : K.dot(q, F.hy); };
  // drop triangles for which test() is false, keeping a small overlap between regions of the same field
  const keep = (m, test) => { const idx = []; for (let i = 0; i < m.idx.length; i += 3) { if ([0, 1, 2].every(k => { const j = 3 * m.idx[i + k]; return test([m.pos[j], m.pos[j + 1], m.pos[j + 2]]); })) idx.push(m.idx[i], m.idx[i + 1], m.idx[i + 2]); } return compact({ ...m, idx }); };
  const hb = .036 / quality * min(1, F.T), hh = .0115 / quality, hn = .0125 / quality * F.hs / .8;
  put('body', keep(K.surfaceNets(sdf, { lo: [-rx, -.05, -W(.85)], hi: [rx, cut + hb * 2, W(.85)], h: hb, color: bodyColor }), p => p[1] < cut + hb && isHand(p) < hb));
  put('head', K.surfaceNets(sdf, { lo: [-.5, cut - hh * 2, -.62], hi: [.5, headY + .56, .62], h: hh, color: headColor }));
  const tip = add(F.wr, F.hy, F.hs), lo = [0, 1, 2].map(i => min(F.wr[i], tip[i]) - .42 * F.hs), hi = [0, 1, 2].map(i => max(F.wr[i], tip[i]) + .42 * F.hs);
  const hnd = keep(K.surfaceNets(sdf, { lo, hi, h: hn, color: () => skin }), p => isHand(p) > -hb * .6);
  put('hand.L', hnd); put('hand.R', K.mirrorX(hnd));
  // eyes
  const e = head.eye, iris = rgb(P.iris);
  for (const s of [1, -1]) {
    const ball = sphere(e.r, 40, 28, (x, y, z) => { const r = hypot(x, y) / e.r; return z < 0 ? [1, 1, 1] : r < .2 ? [.03, .03, .04] : r < .47 ? K.lerp3(iris, [.05, .08, .1], smooth(.36, .47, r)) : [.95, .94, .92]; });
    put(s > 0 ? 'eye.L' : 'eye.R', K.place(ball, 1, [e.x * s, headY + e.y, e.z]), { roughness: .15 });
  }
  // brows and upper lashes follow the finished surface
  const lines = [], hs = (x, y, z) => head.sdf(x, y, z);
  const face = (x, y, lift = .004) => project(hs, [x, y, .7], [0, 0, -1], { reach: .9, step: .002, lift }) || [x, y, .3];
  const dark = K.lerp3(hair, [.06, .04, .04], .45);
  for (const s of [1, -1]) {
    const by = .072 + e.h * 1.1, brow = [[-.062, 0], [-.02, .014], [.03, .02], [.078, .002]].map(([dx, dy]) => face((e.x + dx * mix(1, P.eye, .5)) * s, by + dy));
    lines.push(tube(brow, { w: .011, th: .006, out: p => p, color: dark, shape: t => .45 + .55 * sin(PI * (.12 + t * .8)) }));
    const lash = [-1, -.7, -.35, 0, .35, .7, 1].map(t => { const ex = t * e.w, ey = e.h * 1.1 * sqrt(max(0, 1 - t * t)) + .1 * ex - 1.5 * ex * ex, R = e.r * 1.2; return [s * (e.x + ex), e.y + ey, e.z + sqrt(max(0, R * R - ex * ex - ey * ey))]; });
    lines.push(tube(lash, { w: .0045, th: .006, out: p => [p[0] - s * e.x, p[1], p[2] - e.z], color: [.09, .06, .06], shape: t => .35 + .65 * smooth(0, .7, t) }));
  }
  put('brows-lashes', K.place(K.merge(lines), 1, [0, headY, 0]));
  if (P.hair !== 'none') put('hair', K.place(makeHair(P, head.sdf, hair), 1, [0, headY, 0]));
  if (P.shoes) {
    const so = rgb(P.sole), sc = rgb(P.shoe), c = cos(F.out), s = sin(F.out);
    const one = K.merge([K.surfaceNets(F.shoe.sdf, { lo: [-.32, -.06, -.16], hi: [.32, .62, 1.2], h: .0145 / quality, color: (x, y, z) => y < F.shoe.top(z) + .004 ? so : sc }), ...F.shoe.laces]);
    const turn = a => { const o = []; for (let i = 0; i < a.length; i += 3) o.push(a[i] * c + a[i + 2] * s, a[i + 1], -a[i] * s + a[i + 2] * c); return o; };
    const L = K.place({ ...one, pos: turn(one.pos), nor: turn(one.nor) }, fs, F.fo);
    put('shoe.L', L); put('shoe.R', K.mirrorX(L));
  }
  return { parts, F };
}

function makeHair(P, sdf, color) {
  const C = [0, .12, -.05], out = p => norm(vsub(p, C)), locks = [], long = P.hair === 'long';
  const whorl = norm([.12, 1, -.38]), dir = (el, az) => [cos(el) * sin(az), sin(el), cos(el) * cos(az)]; // locks leave from a point high on the back
  const on = (d, lift) => { d = norm(d); return project(sdf, add(C, d, 1), d.map(v => -v), { reach: 1, step: .004, lift }) || add(C, d, .4); };
  const n = 26;
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < n; i++) {
    const az = (i + layer * .37) / n * 2 * PI - PI, a = abs(az), j = K.hash(i, layer, 3), hang = long && a > 1.0;
    // lowest elevation each lock reaches: above the brows in front, over the ear, down to the nape
    let end = (a < .9 ? .47 : a < 1.7 ? mix(.47, .12, smooth(.9, 1.6, a)) : mix(.12, -.62, smooth(1.7, 2.6, a))) + (j - .5) * .14 + layer * .26;
    if (hang) end = -.05 + layer * .1;
    const tw = .5 * (j - .3), lift = .028 + layer * .012;
    const pts = [0, .2, .4, .6, .8, 1].map(t => on(K.lerp3(add(whorl, dir(0, az), .12), dir(end, az + (t * t - .2) * tw + .1), t), lift * (.8 + .2 * smooth(0, .4, t)) + .022 * sin(PI * t) - (hang ? 0 : .012 * t ** 4)));
    if (hang) { const q = pts[5]; for (const t of [.35, .7, 1]) pts.push([q[0] * (1 + .1 * sin(t * 3)), mix(q[1], -.95 + j * .12 + layer * .06, t), q[2] - .1 * t * smooth(1, 2, a) - (a < 1.6 ? .1 * t : 0)]); }
    const tone = .88 + .24 * K.hash(i, layer, 8);
    locks.push(tube(pts, { w: .066 + j * .02, th: .02, out, color: color.map(v => clamp(v * tone)), N: hang ? 20 : 14, M: 8, shape: t => (.55 + .45 * smooth(0, .3, t)) * sqrt(max(0, 1 - t ** 3)) }));
  }
  return K.merge(locks);
}

function sphere(r, U, V, color) {
  const pos = [], nor = [], col = [], idx = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const a = i / U * 2 * PI, b = j / V * PI, n = [sin(b) * cos(a), sin(b) * sin(a), cos(b)]; // pole on +z, so the iris gets dense rings
    pos.push(...n.map(v => v * r)); nor.push(...n); col.push(...color(n[0] * r, n[1] * r, n[2] * r));
    if (i < U && j < V) { const o = j * (U + 1) + i, p = o + U + 1; if (j) idx.push(o, p, o + 1); if (j < V - 1) idx.push(o + 1, p, p + 1); }
  }
  return { pos, nor, col, idx };
}
function compact(m) {
  const map = new Map(), pos = [], nor = [], col = [], idx = m.idx.map(i => {
    if (!map.has(i)) { map.set(i, pos.length / 3); for (let k = 0; k < 3; k++) { pos.push(m.pos[3 * i + k]); nor.push(m.nor[3 * i + k]); if (m.col) col.push(m.col[3 * i + k]); } }
    return map.get(i);
  });
  return { pos, nor, col: m.col ? col : null, idx };
}

module.exports = { DEFAULTS, figure, build, makeHead, makeHand, makeFoot, makeShoe, makeHair, scalp };
