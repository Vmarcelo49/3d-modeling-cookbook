/* Anime game character: slim smooth body, layered garments with crisp borders, inset-eye head, lock hair, skeleton.
 * Unit 1 = head height. Feet on y = 0, +z front, the character's left is +x. Characters are data in cast.js. */
const K = require('../../scripts/sdfkit.js');
const { makeHead, headMeshes, faceLine } = require('./head.js');
const { makeHair, makeBeard, drape } = require('./hair.js');
const { makeHand } = require('../human-figure/human.js');
const ITEMS = require('./items.js');
const { lathe, solid, moved } = require('../parts.js');
const { clamp, mix, smooth, add, vsub, dot, cross, norm, ell, cap, uni, sub, int, loft, rgb, lerp3, S2, sheet, thicken } = K;
const { abs, hypot, sin, cos, sqrt, PI, max, min } = Math;
const HEAD = 6.5; // head center; total height 7 before hair and soles

// ---------- body as separate fields, so every garment can be grown from the part it covers ----------
function makeBody(P) {
  const f = P.frame ?? 1, m = (a, b) => mix(a, b, f); // 0 broad frame, 1 slender frame
  const T = [ // height, half width, front, back, center z: long legs, high waist, small rib cage
    [3.5, m(.4, .43), m(.23, .24), m(.27, .29), -.02], [3.82, m(.425, .47), .25, m(.29, .31), -.02], [4.18, m(.4, .385), .24, .25, 0], [4.5, m(.385, .3), m(.25, .21), m(.23, .19), .02],
    [4.85, m(.44, .345), m(.285, .235), m(.26, .22), .01], [5.15, m(.5, .39), m(.3, .25), m(.3, .25), 0], [5.45, m(.53, .41), m(.265, .22), m(.31, .25), -.035], [5.68, m(.45, .35), .17, m(.22, .19), -.06], [5.84, m(.23, .18), .12, .15, -.07]];
  const core = loft({ a: [0, 0, 0], b: [0, 1, 0], side: [1, 0, 0], dome: .6, rings: T.map(([t, w, F, k, z]) => ({ t, w, f: F, k, z, n: 2.15 })) });
  const A = (P.arm ?? 36) * PI / 180, ad = [sin(A), -cos(A), 0], sh = [m(.64, .5), m(5.58, 5.6), -.05], el = add(sh, ad, 1.16), wr = add(add(el, ad, 1.06), [0, 0, .1]), ar = m(1.22, 1), nr = m(.165, .125);
  const torso = (px, y, z) => {
    const x = abs(px); let d = core(x, y, z);
    if (f > .2) d = uni(d, ell(x, y, z, .185, 5.1, .16, .165 * f, .175 * f, .155 * f), .1);
    d = uni(d, cap(x, y, z, .08, 5.8, -.08, sh[0] * .82, sh[1] + .04, -.06, .08, .1 * ar), .13);
    return uni(d, cap(x, y, z, 0, 5.72, -.09, 0, 6.28, -.03, nr * 1.08, nr), .1);
  };
  const armF = (px, y, z) => { const x = abs(px); return uni(cap(x, y, z, ...sh, ...el, .122 * ar, .088 * ar), uni(cap(x, y, z, ...el, ...add(el, ad, .3), .088 * ar, .094 * ar), cap(x, y, z, ...add(el, ad, .3), ...wr, .094 * ar, .062 * ar), .05), .04); };
  const hip = [m(.23, .235), 3.68, -.02], kn = [m(.245, .215), 1.98, .02], an = [m(.25, .2), .4, -.06], lg = m(1.06, 1);
  const thigh = loft({ a: hip, b: kn, side: [-1, 0, 0], rings: [[-.05, .235, .23, .25], [.12, .245, .235, .25], [.5, .205, .205, .195], [.88, .155, .165, .155], [1.04, .148, .155, .145]].map(([t, w, F, k]) => ({ t, w: w * lg, f: F * lg, k: k * lg })) });
  const shin = loft({ a: kn, b: an, side: [-1, 0, 0], rings: [[-.05, .148, .155, .145], [.1, .138, .14, .15], [.28, .145, .118, .185], [.55, .115, .095, .135], [.88, .082, .078, .09], [1, .082, .08, .09]].map(([t, w, F, k]) => ({ t, w: w * lg, f: F * lg, k: k * lg })) });
  const legF = (px, y, z) => { const x = abs(px); return uni(thigh(x, y, z), shin(x, y, z), .06); };
  const hs = m(.72, .62), hand = makeHand(f), fist = P.hold ? makeHand(f, 1) : hand, hy = norm(vsub(wr, el)), h0 = norm(cross([0, 0, 1], hy)), hz = h0[0] < 0 ? h0.map(v => -v) : h0, hx = cross(hy, hz);
  const handF = (px, y, z) => { const q = [abs(px) - wr[0], y - wr[1], z - wr[2]], hand1 = P.hold && (P.hold === 'both' || (P.hold === 'L') === (px > 0)) ? fist : hand; return hand1(dot(q, hx) / hs, dot(q, hy) / hs, dot(q, hz) / hs) * hs; };
  // position along the arm: 0 shoulder, 1 elbow, 2 wrist
  const along = (px, y, z) => { const x = abs(px), a = dot(vsub([x, y, z], sh), ad) / 1.16; return a < 1 ? a : 1 + dot(vsub([x, y, z], el), hy) / 1.065; };
  const upper = (x, y, z) => uni(torso(x, y, z), armF(x, y, z), .1);
  // the legs never touch: without this gap both sides mesh into one piece and tear as soon as the character walks
  const apart = (x, y, gap = .014) => y < 3.5 ? gap - abs(x) - .3 * smooth(3.36, 3.5, y) : -9;
  const lower = (x, y, z, g = 0) => max(uni(core(x, y, z), legF(x, y, z), .06) - g, apart(x, y));
  // frame of a hand for things it holds: y along the handle (forward when the arm hangs), z toward the fingertips
  const grip = side => { const M = v => side === 'L' ? v : [-v[0], v[1], v[2]], Y = M(hx), Z = M(hy); return { o: M(add(add(wr, hy, .6 * hs), hz, -.13 * hs)), X: cross(Y, Z), Y, Z }; };
  return { f, m, T, grip, hx, hz, apart, core, torso, armF, legF, handF, along, upper, lower, sh, el, wr, hy, hs, hip, kn, an, ad, nr };
}

// ---------- garment: a field, cut by keep() >= 0, edged, thinned, given real thickness ----------
function cloth(field, { lo, hi, h = .035, keep, color, edge, edgeW = .035, paint = [], thick = .02, lining, tol = .006 }) {
  const c = rgb(color); let m = K.surfaceNets(field, { lo, hi, h, color: () => c });
  if (keep) m = K.trim(m, keep);
  m = K.simplify(m, { tol, sdf: field });
  // broad color areas after simplifying: [value(x,y,z), from, to, color]. Two half-space cuts, so each edge is cut once per pass
  for (const [fn, a, b, col] of paint) { m = K.paint(m, (x, y, z) => a - fn(x, y, z), rgb(col)); if (b != null) m = K.paint(m, (x, y, z) => b - fn(x, y, z), c); }
  if (edge) m = K.paint(m, (x, y, z) => keep(x, y, z) - edgeW, rgb(edge));
  if (thick) m = thicken(m, thick, { lining: rgb(lining || color).map(v => v * (lining ? 1 : .6)), rim: edge && rgb(edge), near: keep && ((x, y, z) => keep(x, y, z) < .3) });
  m.cover = { field, keep: keep || (() => 1) }; return m;
}
// piece of fabric from a grid function, edged on the chosen sides
function panel(fn, { nu = 16, nv = 16, color, lining, edge, edgeW = .05, sides = 'uvV', thick = .016, bands = [] }) {
  const c = rgb(color), e = edge && rgb(edge); let UV = [];
  let m = sheet(fn, nu, nv, c); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) UV.push([i / nu, j / nv]);
  if (e || bands.length) { // color by grid lines: rows and columns placed exactly on the border keep it crisp
    const snap = (n, a) => { const g = [0]; if (a[0]) g.push(a[0]); for (let i = 1; i < n; i++) { const v = i / n; if (v > (a[0] || 0) + .4 / n && v < 1 - (a[1] || 0) - .4 / n) g.push(v); } if (a[1]) g.push(1 - a[1]); g.push(1); return g; };
    const gu = snap(nu, [e && /u/.test(sides) ? edgeW : 0, e && /U|u/.test(sides) ? edgeW : 0]), cuts = [...new Set([...(e && /v/.test(sides) ? [edgeW] : []), ...(e && /V/.test(sides) ? [1 - edgeW] : []), ...bands.flatMap(b => [b[0], b[1]])])];
    const gv = [...new Set([...snap(nv, [0, 0]).filter(v => cuts.every(q => abs(q - v) > .35 / nv)), ...cuts])].sort((a, b) => a - b), cells = [];
    const base = sheet((u, v) => fn(gu[Math.round(u * (gu.length - 1))], gv[Math.round(v * (gv.length - 1))]), gu.length - 1, gv.length - 1, c), W = gu.length, o = { pos: [], nor: [], col: [], idx: [] }, ids = new Map();
    for (let j = 0; j < gv.length - 1; j++) for (let i = 0; i < W - 1; i++) {
      const u = (gu[i] + gu[i + 1]) / 2, v = (gv[j] + gv[j + 1]) / 2, on = e && ((/u/.test(sides) && (u < edgeW || u > 1 - edgeW)) || (/v/.test(sides) && v < edgeW) || (/V/.test(sides) && v > 1 - edgeW)), b = bands.find(q => v > q[0] && v < q[1]), col = on ? e : b ? rgb(b[2]) : c, tag = col.join();
      const id = k => { const key = k + tag; if (!ids.has(key)) { ids.set(key, o.pos.length / 3); for (const a of ['pos', 'nor']) o[a].push(...base[a].slice(3 * k, 3 * k + 3)); o.col.push(...col); } return ids.get(key); };
      const a = j * W + i, B = a + W; o.idx.push(id(a), id(a + 1), id(B + 1), id(a), id(B + 1), id(B));
    }
    m = o;
  }
  return thicken(m, thick, { lining: rgb(lining || color).map(v => v * (lining ? 1 : .6)) });
}
// flat strap that lies on a body or garment surface. points may be rough: they are moved onto the surface, lift above it
function band(field, pts, { w = .05, th = .014, lift = 0, color = '#7a4a3a', N = 28 } = {}) {
  const e = .004, grad = p => { const d = field(...p); return norm([field(p[0] + e, p[1], p[2]) - d, field(p[0], p[1] + e, p[2]) - d, field(p[0], p[1], p[2] + e) - d]); }, c = K.curve(pts);
  let P = Array.from({ length: N + 1 }, (_, i) => c(i / N)); for (let k = 0; k < 4; k++) { P = P.map(p => add(p, grad(p), lift + th - field(...p))); if (k < 3) P = P.map((p, i) => i && i < N ? lerp3(p, lerp3(P[i - 1], P[i + 1], .5), .6) : p); }
  return K.tube(P, { w, th, N, out: grad, section: [[1, -1], [1, .4], [.86, 1], [-.86, 1], [-1, .4], [-1, -1]], color: rgb(color) });
}
// distance from the vertical body axis to a field, in direction a (0 = front), at height y; and the same for cloth that hangs from y0 without falling back inward
const ring = (F, a, y) => { let r = 1.15; for (let i = 0; i < 26; i++) { const d = F(sin(a) * r, y, cos(a) * r); if (d < 1e-3) break; r -= d * .9; } return max(r, 0); };
const hangs = (F, a, y0, y, low = 3.8, n = 8) => { let r = 0; for (let i = 0; i <= n; i++) r = max(r, ring(F, a, max(low, mix(y0, y, i / n)))); return r; };
const mirrored = m => Object.assign(K.merge([m, K.mirrorX(m)]), m.shell && { shell: [...m.shell, ...K.mirrorX({ ...m, idx: m.shell }).idx.map(i => i + m.pos.length / 3)] });

// ---------- wardrobe: each entry adds parts. put(name, mesh, kind) ; kind: cloth | metal | flat | skin ----------
const WEAR = {
  // tight layer over legs and hips
  tights: (B, c, put) => put('legs', cloth((x, y, z) => B.lower(x, y, z, .012), { lo: [-.6, .3, -.5], hi: [.6, 4.45, .45], h: .036, keep: (x, y) => min(y - .5, 4.36 - y), color: c.color, thick: 0, paint: c.band ? [[(x, y) => y, ...c.band]] : [] })),
  trousers: (B, c, put) => { const fl = c.loose ?? .05, bt = B.wear && B.wear.boots, to = c.to ?? (bt ? (bt.top ?? 1.7) - .25 : 1.0); put('legs', cloth((x, y, z) => B.lower(x, y, z, fl * smooth(to - .05, to + .55, y) * (1 - .75 * smooth(3.5, 4.1, y)) + .012) + .008 * sin(y * 24 + x * 9) * smooth(2.5, 2, y) * smooth(.06, .16, abs(x)), { lo: [-.7, .7, -.55], hi: [.7, 4.5, .5], keep: (x, y) => min(y - to, 4.4 - y), color: c.color, thick: 0 })); },
  top: (B, c, put) => c.sleeve ? put('sleeves', cloth((x, y, z) => uni(B.torso(x, y, z) - .016, B.armF(x, y, z) - (c.loose ?? .03) - (c.flare ?? .03) * smooth(c.sleeve - .5, c.sleeve, B.along(x, y, z)), .08), { lo: [-B.wr[0] - .3, 3.6, -.55], hi: [B.wr[0] + .3, 6.3, .55], h: .035, color: c.color, edge: c.edge, edgeW: .04, thick: .02,
    keep: (x, y, z) => { const t = B.along(x, y, z); return min(t > .2 && B.armF(x, y, z) < B.torso(x, y, z) ? (c.sleeve - t) * 1.1 : y - 4.3, (c.neck ?? 6.0) + .25 * z - y); }, paint: c.stripe ? [[x => x, -.05, .05, c.stripe]] : [] })) : put('top', cloth((x, y, z) => B.torso(x, y, z) - .016, { lo: [-.75, 4.1, -.5], hi: [.75, 6.3, .55], h: .034, keep: (x, y, z) => min(y - 4.3, (c.neck ?? 6.0) + .25 * z - y), color: c.color, edge: c.edge, edgeW: .04, thick: .02, paint: c.stripe ? [[x => x, -.05, .05, c.stripe]] : [] })),
  // jacket or upper half of a coat. open: half width of the front gap at hem and collar; hem: height; sleeve: 0..2 along the arm
  jacket: (B, c, put) => {
    const g = c.loose ?? .055, sl = c.sleeve ?? 1.8, fl = c.flare ?? .06, [o0, o1] = c.open || [.1, .3];
    const field = (x, y, z) => { const t = B.along(x, y, z), a = B.armF(x, y, z) - g - fl * smooth(1.0, sl, t) + .007 * sin(t * 30 + z * 8) * smooth(.6, .9, t) * smooth(1.4, 1.1, t); return uni(B.torso(x, y, z) - g, a, .09); };
    const keep = (x, y, z) => { const t = B.along(x, y, z), arm = t > .2 && B.armF(x, y, z) < B.torso(x, y, z), gap = mix(o0, o1, clamp((y - c.hem) / (5.75 - c.hem)) ** 1.3); return min(arm ? (sl - t) * 1.1 : y - c.hem, z > 0 && !arm ? (abs(x) - gap) * .9 : 1, hypot(x, (z + .08) * .95) - .2 + 4 * max(0, 5.62 - y)); };
    const r = B.wr[0] + .35; put('jacket', cloth(field, { lo: [-r, 3.6, -.62], hi: [r, 6.05, .62], h: .036, keep, color: c.color, edge: c.edge, edgeW: .04, thick: .03, lining: c.lining, paint: c.sleeveBand ? [[(x, y, z) => B.along(x, y, z) - 5 * max(0, B.sh[0] + .15 - abs(x)), ...c.sleeveBand]] : [] }));
  },
  collar: (B, c, put) => { const h = c.height ?? .3, gap = c.gap ?? .5; put('collar', panel((u, v) => { const a = mix(gap, 2 * PI - gap, u), fr = (1 + cos(a)) / 2, r = .2 + (c.spread ?? .1) * v * (1 - .3 * fr); return [sin(a) * r * 1.12, 5.72 + h * v * (.3 + .7 * sqrt(sin(PI * clamp(u, .002, .998)))) - .1 * fr, cos(a) * r - .08]; }, { nu: 26, nv: 5, color: c.color, lining: c.lining, edge: c.edge, edgeW: .05, sides: 'uV', thick: .03 })); },
  // cone with pleats, or a coat skirt when open > 0 (radians left free at the front) and slit at the back
  skirt: (B, c, put) => {
    const n = c.pleats || 0, o = c.open || 0, y0 = c.top ?? 4.42, y1 = c.hem, w0 = c.waist || [B.m(.46, .375), B.m(.33, .285)], fl = c.flare ?? .3, tail = c.tail || 0;
    const fn = (u, v) => { const a = o ? mix(o, 2 * PI - o, u) : 2 * PI * u, k = (u * n) % 1, pl = n ? (k < .75 ? k / .75 : (1 - k) / .25) - .5 : .16 * sin(u * 2 * PI * 5) * v, bk = (1 - cos(a)) / 2, e = v ** .8, wv = c.wave ? .05 * sin(a * 6) * v : 0;
      return [sin(a) * (w0[0] + fl * e + pl * .07 * (n ? .25 + v : 1) + wv), mix(y0, y1 - tail * bk ** 2 + (c.point ? .28 * abs(((u * c.point) % 1) - .5) * 2 : 0), v), cos(a) * (w0[1] + fl * .9 * e + pl * .07 * (n ? .25 + v : 1) + wv) - .01]; };
    put('skirt', panel((u, v) => fn(1 - u, v), { nu: n ? n * 4 : 48, nv: 10, color: c.color, lining: c.lining, edge: c.edge, edgeW: c.edgeW ?? .05, sides: o ? 'uV' : 'V', bands: c.bands, thick: .02 }));
  },
  // hanging panels: [center angle, half width, top height, length, spread]
  tails: (B, c, put) => { for (const [a0, w, y0, L, out] of c.list) put('tails', panel((u, v) => { const s = (1 - u) * 2 - 1, a = a0 + s * w / .42 * (1 + .25 * v), r = .44 + out * v ** .85 + .03 * sin(v * 7 + a0 * 3) * v, x = sin(a) * r * 1.02, z = cos(a) * r * .86, tip = v * L - (c.point ?? .35) * abs(s) ** 1.2 * smooth(.6, 1, v); return [x, y0 - tip, z]; }, { nu: 10, nv: 16, color: c.color, lining: c.lining, edge: c.edge, edgeW: .09, sides: 'uV', thick: .02, bands: c.bands })); },
  belt: (B, c, put) => { const y0 = c.y ?? 4.42, t = c.tilt || 0, w = c.width ?? .055, g = c.over ?? .05, F = (x, y, z) => B.core(abs(x), y, z) - g; put('belt', cloth(F, { lo: [-.75, y0 - .4, -.6], hi: [.75, y0 + .4, .6], h: .034, keep: (x, y) => w - abs(y - y0 - t * x), color: c.color, thick: .03 }));
    if (c.buckle) { const p = K.project(F, [0, y0, 1.5], [0, 0, -1], { lift: .01 }); put('buckle', K.surfaceNets((x, y, z) => sub(K.box(x, y, z, 0, y0, p[2], .085, .075, .025, .02), K.box(x, y, z, 0, y0, p[2] + .02, .045, .038, .04, .01), .006), { lo: [-.12, y0 - .12, p[2] - .06], hi: [.12, y0 + .12, p[2] + .06], h: .014, color: () => rgb(c.buckle) }), 'metal'); }
    for (const [a, s] of c.pouch || []) { const q = [sin(a) * .5, y0 - .14 + t * sin(a) * .5, cos(a) * .42], C = cos(a), Z = sin(a), G = (x, y, z) => { const X = x - q[0], Y = y - q[1], W = z - q[2]; return K.box(X * C - W * Z, Y, X * Z + W * C, 0, 0, 0, .12 * s, .13 * s, .06 * s, .035); }; put('pouch', K.simplify(K.paint(K.surfaceNets(G, { lo: q.map(v => v - .25), hi: q.map(v => v + .25), h: .022, color: () => rgb(c.pouchColor || c.color) }), (x, y) => q[1] + .03 - y, rgb(c.color)), { tol: .003, sdf: G })); } },
  // strap across the chest, from the character's right shoulder to the left hip
  strap: (B, c, put) => { const n = norm([.62, .78, 0]), k0 = 4.98 * n[1], F = (x, y, z) => B.torso(x, y, z) - (c.over ?? .085); put('strap', cloth(F, { lo: [-.75, 4.3, -.6], hi: [.75, 5.95, .6], h: .034, keep: (x, y, z) => min(.05 - abs(x * n[0] + y * n[1] - k0), y - 4.4), color: c.color, thick: .03 })); },
  boots: (B, c, put) => {
    const top = c.top ?? 1.7, a = B.an, hl = c.heel ?? .1, k = B.m(1.12, 1), rise = z => .06 + hl * smooth(.12, -.08, z - a[2]) ;
    const foot = (X, y, z) => { const Z = z - a[2]; let d = uni(ell(X, y, Z, .0, .13, .36 * k, .105 * k, .09, .22 * k), cap(X, y, Z, 0, .2 + hl * .5, .02, 0, .42, .0, .11 * k, .105 * k), .16); return uni(d, ell(X, y, Z, 0, .15 + hl * .7, -.03, .1 * k, .11, .13), .06); };
    const F = (px, y, z) => { const x = abs(px), X = x - a[0] - .06 * (z - a[2]); let d = foot(X, y, z); const s = B.legF(x, y, z) - .032 - (c.loose ?? .03) * smooth(top - .7, top, y); d = max(uni(d, max(s, .3 - y), .08), B.apart(x, y)); return int(d, rise(z) - .012 - y, .01); };
    put('boots', cloth(F, { lo: [-.6, 0, -.42], hi: [.6, top + .15, .62], h: .03, keep: (x, y, z) => top + (c.dip ?? .12) * (z - a[2]) / .2 - y, color: c.color, edge: c.edge, edgeW: .05, thick: .025, lining: c.lining, tol: .005, paint: [...(c.cap ? [[(x, y, z) => min(.2 - y, z - a[2] - .3), 0, null, c.cap]] : []), ...(c.straps || []).map(q => [(x, y, z) => y - .1 * z, q - .028, q + .028, c.strapColor])] }));
    const plan = S2.poly([[-.085, -.13], [-.105, .05], [-.09, .2], [-.12, .4], [-.075, .57], [.0, .605], [.085, .55], [.125, .38], [.1, .18], [.1, .04], [.08, -.13], [0, -.16]].map(([x, z]) => [x * k, z * k]), { smooth: true });
    const sole = (px, y, z) => { const X = abs(px) - a[0] - .06 * (z - a[2]), Z = z - a[2], p = plan(X, Z); return max(p, y - rise(z) - .01, -y, Z > .1 && Z < .2 ? .035 - y : Z <= .1 ? -1 : -1); };
    put('soles', K.simplify(K.surfaceNets(sole, { lo: [-.5, -.04, -.32], hi: [.5, .26, .66], h: .024, color: () => rgb(c.sole || '#3a3440') }), { tol: .003 }));
  },
  // side: L, R or both; size: extra thickness (.012 tight, .05 work glove); cuff: widening toward the opening
  gloves: (B, c, put) => { const g = c.size ?? .012, from = c.from ?? 1.72, s = c.side || 'both', one = s === 'R' ? K.mirrorX : m => m, sg = s === 'R' ? -1 : 1; put('gloves', (s === 'both' ? mirrored : one)(cloth((x, y, z) => uni(B.handF(sg * abs(x), y, z), B.armF(x, y, z), .02) - g - (c.cuff ?? 0) * smooth(from + .35, from, B.along(x, y, z)), { ...((b, q) => ({ lo: b.lo.map((v, i) => min(v, q[i] - .3)), hi: b.hi.map((v, i) => max(v, q[i] + .3)) }))(B.handBox(.3), from > 1 ? lerp3(B.el, B.wr, from - 1) : lerp3(B.sh, B.el, from)), h: (g > .03 ? .016 : .0125) * B.hs / .7, keep: (x, y, z) => min(B.along(x, y, z) - (c.from ?? 1.72), c.fingers === false ? .42 * B.hs - dot(vsub([abs(x), y, z], B.wr), B.hy) : 1), color: c.color, edge: c.edge, edgeW: .03, thick: g > .03 ? .02 : .012, lining: c.lining, tol: .005 }))); },
  // neck bow with ribbons and a gem
  bow: (B, c, put) => {
    const y = c.y ?? 5.66, F = (x, yy, z) => B.torso(x, yy, z) - .075, z0 = K.project(F, [0, y, 1.5], [0, 0, -1])[2] + .02;
    for (const s of [1, -1]) {
      put('bow', panel((u, v) => { const o = s * (1 - u * 2), open = .09 * sin(PI * clamp(v * .92 + .04)) + .02; return [s * (.02 + .22 * v), y + o * open * 1.1 + .03 * v, z0 + .05 * sin(PI * v) + .05 * (1 - o * o) * sin(PI * v) - .07 * v]; }, { nu: 8, nv: 8, color: c.color, thick: .014 }));
      put('bow', panel((u, v) => { const o = (1 - u * 2) * (.035 + .045 * v), yy = y - .02 - (c.length ?? .55) * v + .07 * abs(u * 2 - 1) * smooth(.8, 1, v), x = s * (.03 + .13 * v + .02 * sin(v * 6)) + o, zz = (K.project(F, [x, yy, 1.5], [0, 0, -1]) || [0, 0, z0])[2]; return [x, yy, max(zz, z0 - .08 * v) + .025 + .015 * sin(v * 8)]; }, { nu: 4, nv: 12, color: c.color, edge: c.edge, edgeW: .12, sides: 'V', thick: .012 }));
    }
    const gem = (r, e, col) => K.surfaceNets((x, yy, z) => ell(x, yy, z, 0, y, z0 + .05 + e, r, r, r * .55), { lo: [-.1, y - .1, z0 - .06], hi: [.1, y + .1, z0 + .17], h: .011, color: () => rgb(col) });
    put('brooch', gem(.062, 0, c.metal || '#e2b04a'), 'metal'); put('gem', gem(.04, .03, c.gem || '#38c6c0'), 'flat');
  },
  /* front cloth from the waist down, optional bib with shoulder straps, pockets. width: half angle around the body in radians
   * (1.1 front only, 1.8 wraps the sides). over: distance from the body; raise it above a thick skirt or jacket */
  apron: (B, c, put) => {
    const g = c.over ?? .09, yw = c.y ?? 4.42, hem = c.hem ?? 2.6, W = c.width ?? 1.15, bt = c.bibTop ?? 5.36, bw = c.bibWidth ?? .25, F = (x, y, z) => B.torso(x, y, z) - g, tieC = c.tie || c.edge || c.color;
    const hang = (a, y) => { return hangs(F, a, yw, y) + (c.flare ?? .1) * (yw - y) / (yw - hem); };
    const low = (s, v, add0 = 0) => { const a = s * W, y = mix(yw + .03, hem + (c.round ?? .22) * abs(s) ** 4, v), r = hang(a, y) + add0; return [sin(a) * r, y, cos(a) * r]; };
    put('apron', panel((u, v) => low(1 - 2 * u, v), { nu: 22, nv: 16, color: c.color, lining: c.lining, edge: c.edge, edgeW: .05, sides: 'uUV', thick: .028 }));
    put('apron', cloth(F, { lo: [-.8, yw - .3, -.7], hi: [.8, yw + .3, .7], h: .034, keep: (x, y) => .055 - abs(y - yw), color: tieC, thick: .03 }));
    if (c.bib !== false) {
      const zAt = (x, y) => { const p = K.project(F, [x, y, 1.5], [0, 0, -1]); return p ? p[2] : .3; }, bib = (u, v) => { const x = (1 - 2 * u) * mix(bw, bw * 1.25, v), y = mix(bt, yw, v); let z = zAt(x, y); for (let i = 1; i < 6; i++) z = max(z, mix(zAt(x, mix(bt, y, i / 6)), z, .45)); return [x, y, z + .012]; };
      put('apron', panel(bib, { nu: 10, nv: 14, color: c.color, lining: c.lining, edge: c.edge, edgeW: .09, sides: 'uUv', thick: .028 }));
      for (const s of [1, -1]) put('apron', band((x, y, z) => B.torso(x, y, z) - (c.strapOver ?? g - .045), [[s * bw * .82, bt - .1, .4], [s * (bw + .02), 5.62, .28], [s * (bw + .03), 5.86, -.06], [s * bw * .8, 5.5, -.35], [-s * .12, 4.9, -.35], [-s * .24, yw, -.3]], { w: .042, color: tieC }));
    }
    for (const [s, v, w = .2, h = .15] of c.pockets || []) put('apron', panel((u, q) => low(s + (.5 - u) * w * 2, v + q * h, .03), { nu: 5, nv: 4, color: c.pocketColor || c.color, edge: c.edge, edgeW: .16, sides: 'v', thick: .02 }));
  },
  // scarf wrapped around the neck with hanging ends. side: 1 left, -1 right, 0 ends hang down the back
  scarf: (B, c, put) => {
    const F = (x, y, z) => B.torso(x, y, z) - (c.over ?? .03), color = c.color, side = c.side ?? 1, len = c.length ?? 1;
    for (const [dy, tilt, w, g] of [[5.8, .07, .1, .05], [5.9, .03, .085, .035]]) { const P = Array.from({ length: 29 }, (_, i) => { const a = -i / 28 * 2 * PI, y = dy - tilt * cos(a), r = max(ring(F, a, y - .04), .15) + g + .012 * sin(a * 5 + dy); return [sin(a) * r, y, cos(a) * r]; });
      put('scarf', K.tube(P, { w: .062, th: w, out: p => [0, 1, 0], N: 44, M: 10, color: rgb(color) }), 'cloth', 'neck'); }
    const front = side !== 0, end = (x0, l, k) => put('scarf', panel((u, v) => { const x = x0 + (.1 + .035 * v) * (front ? 1 - 2 * u : 2 * u - 1) + .05 * k * v, y = 5.86 - l * v, p = K.project(F, [x, max(y, 4), front ? 1.5 : -1.5], [0, 0, front ? -1 : 1]), z = p ? p[2] : 0; return [x, y, z + (front ? 1 : -1) * (.05 + .07 * sin(PI * min(1, v * 3 + .15)) * (1 - v) + .012 * sin(v * 9 + k))]; }, { nu: 6, nv: 16, color, edge: c.edge, lining: c.lining, edgeW: .05, sides: 'V', thick: .03 }), 'cloth', 'chest');
    end(.13 * side, len, side || 1); if (!front || c.ends === 2) end(front ? -.02 * side : -.12, len * .78, -(side || 1));
  },
  /* cloth lying on the shoulders and hanging down the back, closed at the front by a cord with a clasp.
   * gap: angle left open at the front (1.75 back only, 1.3 also covers the upper arms). over: distance from the body, more above a jacket */
  cape: (B, c, put) => {
    const g = c.gap ?? 1.75, hem = c.hem ?? 2.2, y0 = c.y ?? 5.92, o = c.over ?? .07, wide = g < 1.6, F = (x, y, z) => (wide ? uni(B.torso(x, y, z), B.armF(x, y, z) + .25 * smooth(5.3, 4.9, y), .15) : B.torso(x, y, z)) - o;
    put('cape', panel((u, v) => { const a = mix(2 * PI - g, g, u), y = y0 - (y0 - hem) * v ** 1.25 + (c.point || 0) * abs(u * 2 - 1) * v, k = smooth(.12, 1, v), r = hangs(F, a, y0, y, 3.8, 12) + (c.flare ?? .22) * k + .045 * sin(u * PI * 9) * k; return [sin(a) * r, y, cos(a) * r]; }, { nu: 44, nv: 22, color: c.color, lining: c.lining, edge: c.edge, edgeW: .04, sides: 'uUV', thick: .025, bands: c.bands }));
    const G = (x, y, z) => B.torso(x, y, z) - o + .02, cg = max(g - .12, .8), yc = 5.7, at = s => { const r = ring(G, s * cg, yc); return [sin(s * cg) * r, yc, cos(s * cg) * r]; };
    if (c.clasp !== false) { put('cape', band(G, [at(-1), [-.2, 5.62, .2], [0, 5.56, .3], [.2, 5.62, .2], at(1)], { w: .028, th: .016, color: c.edge || c.color })); const p = K.project(G, [0, 5.56, 1.5], [0, 0, -1]); put('clasp', K.surfaceNets((x, y, z) => ell(x, y, z, p[0], p[1], p[2] + .03, .06, .06, .035), { lo: p.map(v => v - .1), hi: p.map(v => v + .12), h: .014, color: () => rgb(c.clasp || c.edge || '#c9a24a') }), 'metal'); }
  },
  // half shell of metal over the left shoulder
  pauldron: (B, c, put) => { const s = B.sh, G = (x, y, z) => ell(x, y, z, s[0] + .05, s[1] + .02, s[2], .27, .24, .27), keep = (x, y, z) => { const t = dot(vsub([x, y, z], s), B.ad); return min(.17 - t, .8 * (x - s[0] + .2)); };
    put('pauldron', cloth(G, { lo: [0, 5, -.5], hi: [1.2, 6, .5], h: .026, keep, color: c.color, edge: c.edge, edgeW: .035, thick: .03 }), 'metal'); },
};

function figure(P, { quality: q = 1, line = .0075, rig = true } = {}) {
  const B = makeBody(P), parts = [], put = (name, mesh, kind = 'cloth', follow) => parts.push({ name, mesh, kind, follow }), skin = rgb(P.skin), hs = P.head ?? 1.06, up = [0, HEAD - .5 + .5 * hs, 0];
  B.handBox = pad => { const t = add(B.wr, B.hy, B.hs); return { lo: [0, 1, 2].map(i => min(B.wr[i], t[i]) - pad), hi: [0, 1, 2].map(i => max(B.wr[i], t[i]) + pad) }; };
  checkSpec(P); const wear = P.wear, W0 = k => Object.entries(wear).filter(([n]) => n.replace(/\d$/, '') === k).map(v => v[1]);
  B.wear = wear; for (const [k, c] of Object.entries(wear)) WEAR[k.replace(/\d$/, '')](B, c, put);
  // visible skin only: neck, hands, forearms and whatever the wardrobe leaves open
  const neckTop = HEAD - .24, show = P.show || {};
  put('neck', K.simplify(K.trim(K.surfaceNets(B.torso, { lo: [-.6, 5.3, -.4], hi: [.6, neckTop + .06, .4], h: .03, color: () => skin }), (x, y, z) => min(neckTop - y, y - (show.neck ?? 5.55))), { tol: .003, sdf: B.torso }), 'skin');
  const sleeve = max(...W0('jacket').map(c => c.sleeve ?? 1.8), ...W0('top').map(c => c.sleeve || 0), 0), from = show.arm ?? (sleeve > 1.6 ? 1.25 : sleeve ? max(0, sleeve - .5) : -.2), gl = W0('gloves')[0], cover = gl && gl.fingers !== false && (gl.side || 'both');
  const legTo = W0('tights').length ? 9 : min(...W0('trousers').map(c => c.to ?? 1), 9); // bare legs wherever tights and trousers leave them open
  { const t = W0('trousers')[0], b = wear.boots, bt = b && (b.top ?? 1.7); if (b && t && t.to > bt - .05 && t.to < bt + 1) console.log(`NOTE: trousers.to ${t.to} ends above boots.top ${bt}, so a band of skin shows. Leave out "to" to tuck them into the boots.`); }
  if (!W0('tights').length && legTo > 1.2) put('legs', K.simplify(K.trim(K.surfaceNets(B.lower, { lo: [-.65, .3, -.5], hi: [.65, 4.3, .45], h: .034, color: () => skin }), (x, y) => min(y - (wear.boots ? max(.45, (wear.boots.top ?? 1.7) - .3) : .45), min(legTo + .35, 4.2) - y)), { tol: .004, sdf: B.lower }), 'skin');
  // bare arms and hands. Below a glove only the piece between sleeve and glove remains, so no gap opens
  { const G = (x, y, z) => uni(B.handF(x, y, z), B.armF(x, y, z), .02), S = from < 1 ? add(B.sh, [-.2, .25, 0]) : null, bx = B.handBox(.55), lo = S ? [0, 1, 2].map(i => min(bx.lo[i], S[i])) : bx.lo, hi = S ? [0, 1, 2].map(i => max(bx.hi[i], S[i] + .2)) : bx.hi, list = [];
    for (const s of [1, -1]) { const gloved = cover === 'both' || cover === (s > 0 ? 'L' : 'R'), to = gloved ? (gl.from ?? 1.72) + .12 : 9; if (to <= from + .05) continue; const f = (x, y, z) => G(s * x, y, z), m = K.simplify(K.trim(K.surfaceNets(f, { lo, hi, h: (gloved ? .03 : S ? .017 : .014) * B.hs / .7, color: () => skin }), (x, y, z) => min(B.along(x, y, z) - from, to - B.along(x, y, z))), { tol: .0045, sdf: f }); list.push(s > 0 ? m : K.mirrorX(m)); }
    if (list.length) put('hands', K.merge(list), 'skin'); }
  // layers: drop what lies well inside another garment. A margin near its border stays, so poses do not open holes
  const covers = parts.filter(p => p.mesh.cover).map(p => [p.name, p.mesh.cover]);
  for (const p of parts) { const over = covers.filter(c => c[0] !== p.name && !/gloves|belt|strap|apron/.test(c[0])); if (/legs|top|sleeves|jacket|neck|hands|gloves|boots/.test(p.name)) p.mesh = K.cull(p.mesh, (x, y, z) => over.some(([, c]) => c.field(x, y, z) < -.034 && c.keep(x, y, z) > .16)); }
  // head and hair, built in head space and lifted
  const H = makeHead(P), dress = (x, y, z) => y > -.35 ? 9 : min(B.torso(x * hs, y * hs + up[1], z * hs) - (P.hairClear ?? .1), y < -1.9 ? B.core(abs(x), y * hs + up[1], z * hs) - .3 : 9), hr = P.hair && P.hair !== 'none' ? makeHair(P, H, dress, q) : null, hd = headMeshes(P, q, hr && hr.shadow);
  put('face', K.place(hd.face, hs, up), 'face'); put('rim', K.place(hd.rim, hs, up), 'flat2'); put('eyes', K.place(hd.flat, hs, up), 'flat');
  if (hr) { put('hair', K.place(hr.mesh, hs, up), 'hair'); if (hr.shine) put('shine', K.place(hr.shine, hs, up), 'hair2'); if (hr.ties) put('tie', K.place(hr.ties, hs, up), 'cloth', 'head'); }
  for (const a of P.add || []) { const [l, bone] = prop(a, B, hs, up); for (const [m, kind] of l) put('prop', m, kind, bone); }
  if (P.beard) put('beard', K.place(makeBeard(P, H, dress), hs, up), 'hair', 'head');
  if (P.extra) P.extra({ B, P, K, put, cloth, panel, band, lathe, HEAD: up, headScale: hs });
  for (const a of P.accessories || []) if (ACCESSORY[a.kind]) for (const [m, kind] of ACCESSORY[a.kind](a, H)) put('accessory', K.place(m, hs, up), kind);
  // contour: darker tone of each part's color; thin on hair, none around the nose
  const ink = c => c.map((v, i) => v * [.42, .32, .4][i]), fl = faceLine(line * .75), W = { face: (x, y, z) => fl(x / hs, (y - up[1]) / hs, z / hs), hair: line * .8, cloth: line, metal: line, skin: line * .8 };
  const out = [], groups = { skin: ['skin', 'face'], hair: ['hair', 'hair2'], cloth: ['cloth'], metal: ['metal'], drawn: ['flat'], rim: ['flat2'], glow: ['glow'] }, mat = { skin: { roughness: .8 }, hair: { roughness: .6 }, cloth: { roughness: .85 }, metal: { metallic: 1, roughness: .35 }, drawn: { unlit: true }, glow: { emissive: 1 }, rim: { unlit: true, doubleSided: true } };
  const bones = rig ? skeleton(B) : null, skinOf = l => { const s = l.map(p => weights(p, bones, B)); return { joints: s.flatMap(v => v.joints), weights: s.flatMap(v => v.weights) }; };
  for (const [g, kinds] of Object.entries(groups)) { const l = parts.filter(p => kinds.includes(p.kind)); if (l.length) out.push({ name: g, mesh: K.merge(l.map(p => p.mesh)), material: mat[g], skin: rig && skinOf(l) }); }
  const lined = parts.filter(p => W[p.kind]); if (line) out.push({ name: 'outline', mesh: K.merge(lined.map(p => K.outline(p.mesh, W[p.kind], ink))), material: { unlit: true }, skin: rig && skinOf(lined) });
  out.bones = bones; out.count = parts.map(p => [p.name, K.stats(p.mesh).tris]); return out;
}

// ---------- simple shapes placed relative to a bone: tools, hats, glasses, horns, tail, badges ----------
const ANCHORS = { head: [0, HEAD, 0], neck: [0, 5.95, -.06], chest: [0, 5.2, 0], spine: [0, 4.6, 0], hips: [0, 4, 0] };
function prop(a, B, hs, up) { // attach to a bone: returns [[mesh, kind], ...], bone
  const on = a.on || (a.item && ITEMS[a.item] && ITEMS[a.item].on), side = /\.R$/.test(on || '') ? -1 : 1, part = (on || '').replace(/\.[LR]$/, ''), LIMB = { hand: 1, upperarm: B.sh, forearm: B.el, thigh: B.hip, shin: B.kn, foot: B.an };
  if (!ANCHORS[part] && !(LIMB[part] && /\.[LR]$/.test(on))) throw new Error(`add: "on" must be ${Object.keys(ANCHORS).join(', ')} or ${Object.keys(LIMB).map(k => k + '.L/.R').join(', ')}, got "${on}"`);
  const G = part === 'hand' ? B.grip(side > 0 ? 'L' : 'R') : null, o = G ? G.o : part === 'head' ? up : ANCHORS[part] || [LIMB[part][0] * side, LIMB[part][1], LIMB[part][2]];
  let l = solid({ ...a, on: undefined }, ITEMS).map(([m, q]) => [moved(m, G && !a.upright ? v => add(add(G.X.map(e => e * v[0]), G.Y, v[1]), G.Z, v[2]) : v => v, o, part === 'head' ? hs : 1), q]);
  if (a.mirror) { if (side < 0 || LIMB[part]) throw new Error('add: mirror works on head, neck, chest, spine, hips. For limbs write one entry per side'); l = l.map(([m, q]) => [K.merge([m, K.mirrorX(m)]), q]); }
  return [l, on];
}

// ---------- readable errors: option names are taken from the code itself, so this list cannot go stale ----------
const used = (f, v) => [...new Set([...String(f).matchAll(new RegExp('\\b' + v + '\\.(\\w+)', 'g'))].map(m => m[1]))].sort();
const TOP = ['frame', 'meters', 'arm', 'head', 'hold', 'skin', 'hair', 'bangs', 'tie', 'tail', 'bun', 'tieColor', 'hairLength', 'hairColor', 'hairTip', 'hairClear', 'locks', 'beard', 'beardColor', 'age', 'shine', 'shineY', 'shineAmount', 'iris', 'eyes', 'mouth', 'lash', 'lashes', 'blush', 'ears', 'face', 'wear', 'show', 'accessories', 'add', 'extra', 'name'];
const FACE = ['cheek', 'nose', 'eyeX', 'eyeY', 'eyeW', 'eyeH', 'tilt', 'browY', 'browTilt', 'brow', 'mouthY', 'mouthW', 'taper', 'point', 'lashUp'];
function checkSpec(P) {
  const no = (list, allowed, what) => { for (const k of list) if (!allowed.includes(k)) throw new Error(`${what}: "${k}" does not exist. Available: ${allowed.join(', ')}`); };
  no(Object.keys(P), TOP, 'character'); no(Object.keys(P.face || {}), FACE, 'face'); if (!P.wear) throw new Error('character needs "wear"');
  for (const k of ['skin', 'hairColor', 'iris']) if (!/^#[0-9a-f]{6}$/i.test(P[k] || '')) throw new Error(`${k} must be a color like "#aabbcc", got ${P[k]}`);
  no(Object.keys(P.wear).map(k => k.replace(/\d$/, '')), Object.keys(WEAR), 'wear');
  for (const [k, c] of Object.entries(P.wear)) { no(Object.keys(c), used(WEAR[k.replace(/\d$/, '')], 'c'), 'wear.' + k); if (!c.color) throw new Error(`wear.${k} needs a color`); }
  if (!Object.keys(P.wear).some(k => /^top/.test(k))) throw new Error('wear needs a "top": it covers the torso even below a jacket');
  if (!Object.keys(P.wear).some(k => /^(tights|trousers|skirt)/.test(k))) throw new Error('wear needs tights, trousers or a skirt');
}

const ACCESSORY = {
  clip: (a, H) => { const [x, y, z] = a.at, s = a.size || .07, d = norm(a.face || [x, .1, z]), sx = norm(cross([0, 1, 0], d)), sy = cross(d, sx); // four-point star, slightly domed
    const m = sheet((u, v) => { const t = -u * 2 * PI, r = s * v * (.42 + .58 * abs(cos(t * 2)) ** 3); return add(add(add(a.at, sx, cos(t) * r), sy, sin(t) * r), d, .025 * (1 - v)); }, 32, 3, rgb(a.color)); return [[thicken(K.bendNormals(m, () => [d, .5]), .02), 'metal']]; },
  earring: (a, H) => [1, -1].map(s => [K.place(K.surfaceNets((x, y, z) => ell(x, y, z, 0, 0, 0, .014, .045, .014), { lo: [-.03, -.06, -.03], hi: [.03, .06, .03], h: .008, color: () => rgb(a.color) }), 1, [s * .35, -.24, .0]), 'metal']),
};

// ---------- skeleton ----------
function skeleton(B) {
  const M = p => [-p[0], p[1], p[2]], two = (n, par, a, b, r) => [[n + '.L', par + (/^(chest|hips)$/.test(par) ? '' : '.L'), a, b, r], [n + '.R', par + (/^(chest|hips)$/.test(par) ? '' : '.R'), M(a), M(b), r]];
  return [['hips', null, [0, 3.85, 0], [0, 4.2, 0], .4], ['spine', 'hips', [0, 4.4, 0], [0, 4.8, 0], .33], ['chest', 'spine', [0, 5.0, 0], [0, 5.55, -.03], .4], ['neck', 'chest', [0, 5.8, -.07], [0, 6.1, -.05], .13], ['head', 'neck', [0, 6.18, -.03], [0, 7, 0], .4],
    ...two('upperarm', 'chest', B.sh, B.el, .13), ...two('forearm', 'upperarm', B.el, B.wr, .1), ...two('hand', 'forearm', B.wr, add(B.wr, B.hy, B.hs), .1),
    ...two('thigh', 'hips', B.hip, B.kn, .23), ...two('shin', 'thigh', B.kn, B.an, .14), ...two('foot', 'shin', B.an, [B.an[0], .1, B.an[2] + .45], .1)].map(([name, parent, head, tail, r]) => ({ name, parent, head, tail, r }));
}
function weights(p, bones, B) {
  const n = p.mesh.pos.length / 3, at = k => bones.findIndex(b => b.name === k), rigid = k => ({ joints: Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : typeof k === 'function' ? at(k(3 * (i / 4))) : at(k)), weights: Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : 1) });
  if (p.follow) { if (at(p.follow) < 0) throw new Error(`no bone "${p.follow}". Bones: ${bones.map(b => b.name).join(', ')}`); return rigid(p.follow); }
  if (/face|rim|eyes|hair|shine|accessory/.test(p.name)) return rigid('head');
  if (/bow|brooch|gem|collar|clasp/.test(p.name)) return rigid('chest'); if (/belt|buckle|pouch/.test(p.name)) return rigid('hips'); if (p.name === 'pauldron') return rigid('upperarm.L');
  if (p.name === 'soles') return rigid(i => p.mesh.pos[i] > 0 ? 'foot.L' : 'foot.R');
  const arms = /jacket|sleeves|hands|gloves/.test(p.name), legs = /legs|boots|skirt|tails|apron|cape/.test(p.name);
  return K.autoWeights(p.mesh, bones, { power: 5, mask: (b, x, y, z) => {
    const e = /skirt|tails|apron|cape/.test(p.name) ? .28 : .05, s = b.name.endsWith('.L') ? smooth(-e, e, x) : b.name.endsWith('.R') ? smooth(e, -e, x) : 1; // hanging cloth blends softly between the legs
    if (/upperarm|forearm|hand/.test(b.name)) return arms ? s * smooth(B.sh[0] * .55, B.sh[0] * .95, abs(x)) * (/jacket|sleeves/.test(p.name) ? smooth(-.12, .03, B.torso(x, y, z) - B.armF(x, y, z)) : 1) : 0;
    if (/thigh|shin|foot/.test(b.name)) return legs ? s * (/skirt|tails|apron|cape/.test(p.name) ? b.name.startsWith('shin') ? 0 : p.name === 'apron' ? .9 : .55 : 1) : 0;
    if (b.name === 'head') return p.name === 'neck' ? smooth(6.0, 6.2, y) : 0;
    if (/hands|gloves/.test(p.name)) return 0;
    return arms && B.along(x, y, z) > .5 && B.armF(x, y, z) < B.torso(x, y, z) ? 0 : 1; } });
}
module.exports = { figure, makeBody, WEAR, ACCESSORY, cloth, panel, band, lathe, ITEMS, options: k => used(WEAR[k], 'c'), TOP, FACE };
