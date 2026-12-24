/* Anime game character: the shared body of ../body.js in slim proportions, layered garments with crisp borders, inset-eye head, lock hair, skeleton with fingers.
 * Unit 1 = head height. Feet on y = 0, +z front, the character's left is +x. Characters are data in cast.js. */
const K = require('../../scripts/sdfkit.js');
const { makeHead, headMeshes, faceLine } = require('./head.js');
const { makeHair, makeBeard, drape } = require('./hair.js');
const BODY = require('../body.js'), HANDS = require('../hands.js');
const { makeFoot } = require('../human-figure/human.js');
const ITEMS = require('./items.js'), MOVES = require('../moves.js'), FACES = require('./expressions.js'), SWING = require('../swing.js');
const LIMBS = require('../limbs.js'), POSES = require('../poses.js');
const { lathe, solid, moved } = require('../parts.js');
const { clamp, mix, smooth, add, vsub, dot, cross, norm, ell, cap, uni, sub, int, loft, rgb, lerp3, S2, sheet, thicken } = K;
const { abs, hypot, sin, cos, sqrt, PI, max, min } = Math;
const HEAD = 6.5; // head center; total height 7 before hair and soles

// ---------- the shared body plus what garments need ----------
function makeBody(P) {
  const full = BODY.resolve(P.body), { base, type, ...sliders } = full; // lengths are applied to the finished figure (see stretch), so every garment height keeps its meaning
  const B = BODY.makeBody({ base, ...sliders, legLength: 1, torsoLength: 1 }, { ...BODY.STYLE.anime, arm: P.arm ?? 36, young: /^(teen|child)$/.test(type) }), { wr, hy, hz, hs } = B, hx = B.hx, slim = B.m(1, .92), hand = HANDS.makeHand(slim);
  B.full = full; B.rigs = ['L', 'R'].map(s => HANDS.handRig({ o: wr, X: hx, Y: hy, Z: hz, s: hs, slim }, s));
  B.handF = (px, y, z) => { const q = [abs(px) - wr[0], y - wr[1], z - wr[2]]; return hand(dot(q, hx) / hs, dot(q, hy) / hs, dot(q, hz) / hs) * hs; };
  // frame of a hand for things it holds: y along the handle (forward when the arm hangs), z toward the fingertips
  B.grip = side => { const M = v => side === 'L' ? v : [-v[0], v[1], v[2]], Y = M(hx), Z = M(hy); return { o: M(add(add(wr, hy, .455 * hs), hz, -.15 * hs)), X: cross(Y, Z), Y, Z }; };
  // room the trunk needs to the side, front and back: bounds for meshing
  const far = (F, a, ys) => max(...ys.map(y => ring(F, a, y))), up = [4.1, 4.4, 4.7, 5, 5.2, 5.5, 5.75], low = [3.55, 3.75, 4, 4.25];
  B.lim = { x: max(far(B.clothed, PI / 2, up), B.sh[0] + .1) + .16, f: far(B.clothed, 0, up.concat(low)) + .2, k: far(B.clothed, PI, up.concat(low)) + .2, hip: max(far(B.core, PI / 2, low), ...[2.6, 3, 3.3].map(y => ring(B.legF, PI / 2, y)), .42) + .15 };
  B.collar = max(.2, B.neckR + .05);
  // the whole bare body as one field, and the box around it: what `dress` and close-fitting garments grow from
  B.skin = (x, y, z) => min(B.upper(x, y, z), B.lower(x, y, z, 0)); B.close = (x, y, z) => min(uni(B.clothed(x, y, z), B.armF(x, y, z), .1), B.lower(x, y, z, 0));
  B.box = { lo: [-B.wr[0] - .3, .3, -B.lim.k - .1], hi: [B.wr[0] + .3, 6.1, B.lim.f + .1] };
  B.onArm = (x, y, z) => { const t = B.along(x, y, z); return t > .12 && B.armF(x, y, z) < B.torso(x, y, z) ? t : 0; }; // 0 on trunk and legs, else the place along the arm: 1 elbow, 2 wrist
  return B;
}
/* longer or shorter legs and trunk: heights are stretched piece by piece; hands, head and objects only move along */
function stretch(B) {
  const { legLength: L, torsoLength: T } = B.full, c = .4 + 3.1 * L, n = c + 2.4 * T, Y = y => y < .4 ? y : y < 3.5 ? .4 + (y - .4) * L : y < 5.9 ? c + (y - 3.5) * T : n + y - 5.9, k = y => y < .4 || y > 5.9 ? 1 : y < 3.5 ? L : T, dw = Y(B.wr[1]) - B.wr[1];
  const inHand = p => { const q = vsub([abs(p[0]), p[1], p[2]], B.wr); return hypot(...q) < 1.5 * B.hs ? smooth(-.05, .05, dot(q, B.hy)) : 0; };
  return L === 1 && T === 1 ? null : { extra: n - 5.9, point: (p, limb) => { const h = limb ? inHand(p) : 0; return [p[0], mix(Y(p[1]), p[1] + dw, h), p[2]]; }, mesh(m, anchor, limb) { const pos = m.pos.slice(), nor = m.nor.slice(); for (let i = 0; i < pos.length; i += 3) { if (anchor) { pos[i + 1] += Y(anchor[1]) - anchor[1]; continue; } const y = pos[i + 1], h = limb ? inHand(pos.slice(i, i + 3)) : 0; pos[i + 1] = mix(Y(y), y + dw, h); const q = norm([nor[i], nor[i + 1] / mix(k(y), 1, h), nor[i + 2]]); for (let j = 0; j < 3; j++) nor[i + j] = q[j]; } return { ...m, pos, nor }; } };
}

// ---------- garment: a field, cut by keep() >= 0, edged, thinned, given real thickness ----------
function cloth(field, { lo, hi, h = .035, keep, color, edge, edgeW = .035, edgeBy = keep, // edgeBy: another cut for the border color, when a part of the edge lies hidden
   paint = [], thick = .02, lining, tol = .006, even }) { // even: the border keeps its width where the cut runs almost along the surface
  const c = rgb(color); let m = K.surfaceNets(field, { lo, hi, h, color: () => c });
  if (keep) m = K.trim(m, keep);
  m = K.simplify(m, { tol, sdf: field });
  // broad color areas after simplifying: [value(x,y,z), from, to, color]. Two half-space cuts, so each edge is cut once per pass
  for (const [fn, a, b, col] of paint) { m = K.paint(m, (x, y, z) => a - fn(x, y, z), rgb(col)); if (b != null) m = K.paint(m, (x, y, z) => b - fn(x, y, z), c); }
  const flat = (x, y, z, nx, ny, nz) => { const e = .01, v = edgeBy(x, y, z), g = [edgeBy(x + e, y, z) - edgeBy(x - e, y, z), edgeBy(x, y + e, z) - edgeBy(x, y - e, z), edgeBy(x, y, z + e) - edgeBy(x, y, z - e)].map(q => q / (2 * e)), n = norm([nx, ny, nz]), a = dot(g, n); return v / clamp(hypot(...g.map((q, k) => q - a * n[k])), .22, 1.1) - edgeW; };
  if (edge) m = K.paint(m, even ? flat : (x, y, z) => edgeBy(x, y, z) - edgeW, rgb(edge));
  if (thick) m = thicken(m, thick, { lining: rgb(lining || color).map(v => v * (lining ? 1 : .6)), rim: edge && rgb(edge), near: keep && ((x, y, z) => keep(x, y, z) < .3) });
  m.cover = { field, keep: keep || (() => 1) }; return m;
}
// piece of fabric from a grid function, edged on the chosen sides
function panel(fn, { nu = 16, nv = 16, color, lining, edge, edgeW = .05, sides = 'uvV', thick = .016, bands = [], shade }) { // shade(u, v): lightness, for example darker in the folds
  const c = rgb(color), e = edge && rgb(edge); let UV = [];
  let m = sheet(fn, nu, nv, shade ? u => c.map(q => q * shade(u)) : c); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) UV.push([i / nu, j / nv]);
  if (e || bands.length) { // color by grid lines: rows and columns placed exactly on the border keep it crisp
    const snap = (n, a) => { const g = [0]; if (a[0]) g.push(a[0]); for (let i = 1; i < n; i++) { const v = i / n; if (v > (a[0] || 0) + .4 / n && v < 1 - (a[1] || 0) - .4 / n) g.push(v); } if (a[1]) g.push(1 - a[1]); g.push(1); return g; };
    const gu = snap(nu, [e && /u/.test(sides) ? edgeW : 0, e && /U|u/.test(sides) ? edgeW : 0]), cuts = [...new Set([...(e && /v/.test(sides) ? [edgeW] : []), ...(e && /V/.test(sides) ? [1 - edgeW] : []), ...bands.flatMap(b => [b[0], b[1]])])];
    const gv = [...new Set([...snap(nv, [0, 0]).filter(v => cuts.every(q => abs(q - v) > .35 / nv)), ...cuts])].sort((a, b) => a - b), cells = [];
    const base = sheet((u, v) => fn(gu[Math.round(u * (gu.length - 1))], gv[Math.round(v * (gv.length - 1))]), gu.length - 1, gv.length - 1, c), W = gu.length, o = { pos: [], nor: [], col: [], idx: [] }, ids = new Map();
    for (let j = 0; j < gv.length - 1; j++) for (let i = 0; i < W - 1; i++) {
      const u = (gu[i] + gu[i + 1]) / 2, v = (gv[j] + gv[j + 1]) / 2, on = e && ((/u/.test(sides) && (u < edgeW || u > 1 - edgeW)) || (/v/.test(sides) && v < edgeW) || (/V/.test(sides) && v > 1 - edgeW)), b = bands.find(q => v > q[0] && v < q[1]), col = on ? e : b ? rgb(b[2]) : c, tag = col.join();
      const id = k => { const key = k + tag; if (!ids.has(key)) { ids.set(key, o.pos.length / 3); for (const a of ['pos', 'nor']) o[a].push(...base[a].slice(3 * k, 3 * k + 3)); o.col.push(...(shade ? col.map(q => q * shade(gu[k % W])) : col)); } return ids.get(key); };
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

const tight = (F, d) => (x, y, z) => F(x, y, z) - d, close = m => { m.cover.close = true; return m; }; // close-fitting: moves exactly like the skin, so the skin below may go

/* pattern on a garment, as thin flat pieces that keep a crisp edge. field: surface of the garment
 * list: [x of the axis it wraps, angle around that axis (0 front, 90 left side), height, radius, number of the color] */
const slit = (x, y) => min(.035, .09 * (3.36 - y)) - abs(x); // keeps the two legs of a garment apart, or walking stretches a web between them
const SHAPE = { flower: (r, t) => (x, y) => { const a = Math.atan2(y, x) + t, k = abs(cos(a * 2.5)); return hypot(x, y) - r * (.5 + .5 * k ** .55 + .035 * cos(a * 15)); }, dot: r => (x, y) => hypot(x, y) - r * .8, star: (r, t) => S2.poly(Array.from({ length: 10 }, (_, i) => [cos(t + i * PI / 5) * r * (i % 2 ? .45 : 1), sin(t + i * PI / 5) * r * (i % 2 ? .45 : 1)])),
  leaf: (r, t) => (x, y) => { const u = x * cos(t) + y * sin(t), v = -x * sin(t) + y * cos(t), q = u / r; return q < 0 || q > 1 ? hypot(x - r / 2 * cos(t), y - r / 2 * sin(t)) : abs(v) - r * .3 * sin(PI * q) ** .8; } };
const SPOTS = [[1, 5, 3.62, .19], [1, 40, 3.12, .19], [1, 88, 3.68, .2], [1, 100, 3.02, .16], [1, -12, 2.93, .12], [-1, -30, 3.88, .17], [-1, -8, 3.2, .2], [-1, -62, 2.96, .17], [-1, -78, 3.5, .2], [1, 48, 4.0, .13], [1, 178, 3.72, .2], [1, 165, 3.02, .18], [-1, 182, 3.35, .2], [-1, -150, 2.92, .15], [-1, -128, 3.95, .15]];
function printed(put, name, field, list, { colors = ['#ffffff'], leaves, kind = 'flower', heart } = {}) {
  if (!SHAPE[kind]) throw new Error(`print.kind "${kind}" does not exist. Available: ${Object.keys(SHAPE).join(', ')}`);
  list.forEach(([cx, deg, y0, r, n = 0], i) => { const a = deg * PI / 180, o = [sin(a), 0, cos(a)], at = (x, y) => ({ from: [cx + o[0] * 1.2 + o[2] * x, y0 + y, o[2] * 1.2 - o[0] * x], dir: [-o[0], 0, -o[2]] });
    const lay = (f, c, lift, q) => put(name, K.decal(field, f, { lo: [-q, -q], hi: [q, q], h: .02, at, lift, color: rgb(c), depth: .16, reach: 2 })), c = colors[n % colors.length];
    if (leaves) for (const [l, t] of [[1.6, .5], [1.5, 2.9]]) lay(SHAPE.leaf(r * l, i * 1.9 + t), leaves, .007, r * 1.7);
    lay(SHAPE[kind](r, i * .8), c, .012, r * 1.1); if (kind === 'flower') lay((x, y) => hypot(x, y) - r * .2, heart || colors[(n + 1) % colors.length], .017, r * .3); });
}

// a sleeve below a jacket is as tight as the jacket needs it, as far as the sleeve of the jacket reaches
const underJacket = (B, t, off) => { const j = B.wear && B.wear.jacket; if (!j) return off; const e = j.sleeve ?? 1.8, room = (j.loose ?? .055) + (j.flare ?? .06) * smooth(1.0, e, t) - .042; return mix(min(off, room), off, smooth(e - .02, e + .2, t)); };
/* distance to the outside of a closed skirt below its waist, so that a longer jacket hangs over it instead of cutting through it */
function aroundSkirt(B, hem) {
  const c = Object.entries(B.wear || {}).filter(([k]) => /^skirt\d?$/.test(k)).map(v => v[1]).find(q => !q.open && hem < (q.top ?? 4.42) - .1); if (!c) return null;
  const fn = WEAR.skirt(B, c), y0 = c.top ?? 4.42, y1 = c.hem ?? 2.2, low = max(y1, hem - .3), A = 48, N = 14, R = Array.from({ length: N + 1 }, () => new Float64Array(A)), far = v => Math.floor((v / (2 * PI) + 1) * A) % A;
  for (let j = 0; j <= N; j++) for (let i = 0; i < 288; i++) { const p = fn(i / 288, (y0 - mix(y0, low, j / N)) / (y0 - y1)), k = far(Math.atan2(p[0], p[2])); R[j][k] = max(R[j][k], hypot(p[0], p[2])); }
  const S = R.map(r => r.map((_, i) => max(r[(i + A - 1) % A], r[i], r[(i + 1) % A]))), reach = max(...S.flatMap(r => [...r]));
  return { reach, at: (x, y, z) => { const v = clamp((y0 - y) / (y0 - low)) * N, j = min(N - 1, Math.floor(v)), a = (Math.atan2(x, z) / (2 * PI) + 1) * A - .5, i = Math.floor(a), g = q => mix(q[(i + A) % A], q[(i + 1) % A], a - i); return max(hypot(x, z) - mix(g(S[j]), g(S[j + 1]), v - j), y - y0 - .03); } };
}

// ---------- wardrobe: each entry adds parts. put(name, mesh, kind) ; kind: cloth | metal | flat | skin ----------
const WEAR = {
  // ---- close to the skin: swimwear, sportswear, underlayers. They follow the bare body, so nothing has to lie below them
  // style: halter (tied behind the neck), band (no straps), sport (wide straps)
  bikini: (B, c, put) => {
    const S = S2, k = ring(B.clothed, PI / 2, 5.1) / .43, style = c.style || 'halter', P = l => S.poly(l.map(([x, y]) => [x * k, y])), G = tight(B.clothed, .024), at = [-.05, .7];
    const front = { halter: P([[at[0], 4.86], [at[1], 4.86], [at[1], 4.985], [.44, 5.0], [.345, 5.22], [.245, 5.5], [.175, 5.5], [.1, 5.24], [0, 5.04], [at[0], 5.04]]), band: P([[at[0], 4.92], [at[1], 4.92], [at[1], 5.3], [.3, 5.36], [at[0], 5.3]]), sport: P([[at[0], 4.8], [at[1], 4.8], [at[1], 5.02], [.45, 5.14], [.39, 5.4], [.385, 6], [.2, 6], [.19, 5.6], [.13, 5.42], [0, 5.36], [at[0], 5.36]]) }[style]; if (!front) throw new Error(`wear.bikini.style "${style}" does not exist. Available: halter, band, sport`);
    const back = style === 'sport' ? P([[at[0], 4.8], [at[1], 4.8], [at[1], 5.02], [.42, 5.16], [.385, 5.4], [.385, 6], [.2, 6], [.18, 5.66], [at[0], 5.5]]) : style === 'band' ? (x, y) => abs(y - 5.09) - .17 : (x, y) => abs(y - 4.9225) - .0625, keep = (x, y, z) => z > (style === 'sport' ? -.03 : .02) ? -front(abs(x), y) : -back(abs(x), y);
    put('bikini', close(cloth(G, { lo: [-B.lim.x, 4.7, -B.lim.k], hi: [B.lim.x, style === 'sport' ? 6.0 : 5.62, B.lim.f], h: .025, keep, color: c.color, edge: c.edge, edgeW: .028, edgeBy: style === 'halter' ? (x, y, z) => z > .02 ? keep(x, y, z) : 1 : keep, thick: .022, tol: .004 })));
    if (style === 'halter') for (const s of [1, -1]) put('bikini', band((x, y, z) => B.upper(x, y, z) - .004, [[s * .21 * k, 5.46, .3], [s * (.02 + B.neckR * 1.2), 5.62, .24], [s * (.02 + B.neckR), 5.76, .12], [s * B.neckR, 5.86, -.04], [s * B.neckR * .5, 5.9, -.17], [0, 5.9, -.21]], { w: .019, th: .013, color: c.strap || c.edge || c.color }), 'cloth', 'chest');
  },
  // high: how far the leg opening rises at the side, 0 short legs, 1 normal, 1.3 high. top: upper border
  briefs: (B, c, put) => { const k = max(.4, ring(B.lower, PI / 2, 3.8)) / .55, H = c.high ?? (B.female ? 1 : .55), top = c.top ?? (B.female ? 4.36 : 4.2); put('briefs', close(cloth(tight(B.close, .022), { lo: [-B.lim.hip, 3.1, -B.lim.k], hi: [B.lim.hip, top + .14, B.lim.f], h: .028, keep: (x, y, z) => min(top - y, y - 3.34 - (z > 0 ? 1.02 : .74) * H * abs(x) / k), color: c.color, edge: c.edge, edgeW: .03, thick: .02, paint: c.stripe ? [[(x, y) => abs(x), .36 * k, null, c.stripe]] : [] }))); },
  // one piece: swimsuit, leotard, wetsuit, hero suit. neck: height of the front neckline; sleeve: none, .5, 1.8; leg: height where the legs end, none = cut like briefs
  suit: (B, c, put) => { const neck = c.neck ?? 5.45, k = max(.4, ring(B.lower, PI / 2, 3.8)) / .55, G = tight(B.close, .022), wide = B.sh[0] * .92, scoop = (x, y, z) => { const n = (z > 0 ? neck : c.back ?? max(neck, 5.4)); return n >= 5.8 ? n + .25 * z - y : max(n - y, .9 * (abs(x) - (.2 - .04 * smooth(5.2, 5.7, neck)))); };
    put('suit', close(cloth(G, { lo: [c.sleeve ? B.box.lo[0] : -B.lim.x - .1, c.leg ? max(.3, c.leg - .15) : 3.1, -B.lim.k - .05], hi: [c.sleeve ? B.box.hi[0] : B.lim.x + .1, 6.2, B.lim.f + .05], h: .032, color: c.color, edge: c.edge, edgeW: .035, thick: .02, paint: c.stripe ? [[x => abs(x), ring(B.clothed, PI / 2, 4.6) * .72, null, c.stripe]] : [],
      keep: (x, y, z) => { const t = B.onArm(x, y, z), arm = c.sleeve ? (t ? (c.sleeve - t) * 1.1 : 1) : t || y > 5 && abs(x) > wide ? -.05 : y > 5 ? wide * mix(1.12, .86, smooth(5.05, 5.4, y)) - abs(x) : 1; return min(arm, t > .3 ? 1 : scoop(x, y, z), c.leg ? y - c.leg : y - 3.34 - (z > 0 ? 1.02 : .74) * (c.high ?? 1) * abs(x) / k); } }))); },
  /* wide shorts with waistband, hem and cord. to: height where they end (2.72 above the knee, 3.1 short, 2.1 below the knee)
   * print: list of colors for flowers all around, or { colors, leaves, kind: 'flower' | 'dot' | 'star' } */
  shorts: (B, c, put) => {
    const to = c.to ?? 2.72, wide = c.loose ?? .1, F = (x, y, z) => max(B.lower(x, y, z, .02 + .035 * smooth(4.2, 3.7, y) + wide * smooth(3.6, min(to, 3.2), y)) + .07 * wide * sin(Math.atan2(z, abs(x) - .28) * 5) * smooth(3.5, min(to, 3.2), y), .09 * (3.36 - y) - abs(x)), G = (x, y, z) => min(F(x, y, z), B.clothed(x, y, z) - .02), hip = B.lim.hip + wide + .1;
    const body = cloth(G, { lo: [-hip, to - .12, -B.lim.k - .15], hi: [hip, 4.5, B.lim.f + .15], h: .03, keep: (x, y) => min(y - to, 4.4 - y), color: c.color, lining: c.lining, thick: .02, tol: .004 }); body.cover.keep = (x, y) => min(y - max(to + .22, 3.5), 4.3 - y); /* the thighs stay joined below the cloth */ put('shorts', body);
    if (c.waist !== false) put('belt', cloth((x, y, z) => G(x, y, z) - .014, { lo: [-hip, 4.1, -B.lim.k - .1], hi: [hip, 4.55, B.lim.f + .1], h: .03, keep: (x, y) => min(y - 4.27, 4.43 - y), color: c.waist || c.color, thick: .02 }));
    if (c.hem) put('shorts', cloth((x, y, z) => F(x, y, z) - .012, { lo: [-hip, to - .2, -B.lim.k - .15], hi: [hip, to + .25, B.lim.f + .15], h: .03, keep: (x, y) => min(y - to + .015, to + .085 - y), color: c.hem, thick: .035, lining: c.lining || c.color }));
    if (c.cord) { const z0 = K.project(G, [0, 4.35, 2], [0, 0, -1])[2] + .03; for (const s of [1, -1]) put('belt', K.tube([[0, 4.35, z0], [s * .1, 4.42, z0 + .03], [s * .13, 4.33, z0 + .03], [s * .02, 4.33, z0 + .02], [s * .07, 4.12, z0 + .03], [s * .08, 3.98, z0 + .03]], { w: .014, th: .014, N: 26, M: 6, out: () => [0, 0, 1], color: rgb(c.cord) })); }
    if (c.print) { const o = Array.isArray(c.print) ? { colors: c.print } : c.print, y = v => mix(to + .1 + .19, 3.95, clamp((v - 2.83) / 1.12)), few = to > 3 ? 1 : 0; printed(put, 'shorts', F, SPOTS.filter((s, i) => !few || i % 3).map(([s, a, v, r], i) => [s * .28, a, y(v), r * (few ? .8 : 1), i]), o); }
  },
  // cloth wrapped around the hips and knotted at one side: long at the back, open over one thigh. hem: lowest point, side: of the knot
  sarong: (B, c, put) => {
    const s = c.side === 'R' ? -1 : 1, F = (x, y, z) => min(B.lower(s * x, y, z, .02), B.clothed(s * x, y, z) - .02), a0 = .5, way = 2 * PI * 1.03, top = c.top ?? 4.17, low = c.hem ?? 2.12, flip = m => s > 0 ? m : K.mirrorX(m), sh = m => s > 0 || !m.shell ? m : { ...K.mirrorX(m), shell: K.mirrorX({ ...m, idx: m.shell }).idx };
    const yTop = a => top + .05 * sin(a), hem = u => low + min((top - low) * .61, max(.12, 3.3 - low)) * (1 - smooth(0, .34, u)) + (top - low) * .27 * smooth(.72, 1, u) ** 2;
    put('skirt', sh(panel((u, v) => { const a = a0 - way * u, y0 = yTop(a), y = mix(y0, hem(u), v); let r = 0; for (let i = 0; i <= 7; i++) r = max(r, ring(F, a, max(3.7, mix(y0, y, i / 7)))); r += .022 + .02 * smooth(.9, 1, u) + ((c.flare ?? .1) * v + .035 * sin(u * 34) * smooth(.1, 1, v)); return [sin(a) * r, y, cos(a) * r]; }, { nu: 72, nv: 20, color: c.color, lining: c.lining, edge: c.edge, edgeW: .025, sides: 'uUV', thick: .02, bands: c.bands })));
    const kr = ring(F, a0, top - .03) + .05, k = [sin(a0) * kr, top - .05, cos(a0) * kr]; put('knot', flip(K.simplify(K.surfaceNets((x, y, z) => ell(x, y, z, ...k, .085, .07, .065), { lo: k.map(v => v - .12), hi: k.map(v => v + .12), h: .018, color: () => rgb(c.color) }), { tol: .003 })), 'cloth', 'hips');
    for (const [dx, len, w] of [[.1, .5, .07], [-.06, .4, .06]]) put('knot', sh(panel((u, v) => { const o = (1 - u * 2) * w * (.35 + v), y = k[1] - len * v, x = k[0] + dx * v + o, a = Math.atan2(x, k[2]), r = ring(F, a, max(3.7, y)) + .07 + .05 * v; return [sin(a) * r, y + .04 * abs(u * 2 - 1) * v, cos(a) * r]; }, { nu: 4, nv: 8, color: c.color, lining: c.lining, edge: c.edge, edgeW: .1, sides: 'V', thick: .018 })), 'cloth', 'hips');
  },
  // tight layer over legs and hips
  tights: (B, c, put) => put('legs', cloth((x, y, z) => max(B.lower(x, y, z, .012), slit(x, y)), { lo: [-B.lim.hip, .3, -B.lim.k], hi: [B.lim.hip, 4.45, B.lim.f], h: .036, keep: (x, y) => min(y - .5, 4.36 - y), color: c.color, thick: 0, paint: c.band ? [[(x, y) => y, ...c.band]] : [] })),
  trousers: (B, c, put) => { const fl = c.loose ?? .05, bt = B.wear && B.wear.boots, to = c.to ?? (bt ? (bt.top ?? 1.7) - .25 : 1.0); put('legs', cloth((x, y, z) => max(B.lower(x, y, z, fl * smooth(to - .05, to + .55, y) * (1 - .75 * smooth(3.5, 4.1, y)) + .012), slit(x, y)) + .008 * sin(y * 24 + x * 9) * smooth(2.5, 2, y) * smooth(.06, .16, abs(x)), { lo: [-B.lim.hip - .1, .7, -B.lim.k - .05], hi: [B.lim.hip + .1, 4.5, B.lim.f + .05], keep: (x, y) => min(y - to, 4.4 - y), color: c.color, thick: 0 })); },
  top: (B, c, put) => c.sleeve ? put('sleeves', cloth((x, y, z) => { const t = B.along(x, y, z); return uni(B.clothed(x, y, z) - .016, B.armF(x, y, z) - underJacket(B, t, (c.loose ?? .03) + (c.flare ?? .03) * smooth(c.sleeve - .5, c.sleeve, t)), .08); }, { lo: [-B.wr[0] - .3, 3.6, -B.lim.k], hi: [B.wr[0] + .3, 6.3, B.lim.f], h: .035, color: c.color, edge: c.edge, edgeW: .04, thick: .02,
    keep: (x, y, z) => { const t = B.along(x, y, z); return min(t > .2 && B.armF(x, y, z) < B.clothed(x, y, z) ? (c.sleeve - t) * 1.1 : y - 4.3, (c.neck ?? 6.0) + .25 * z - y); }, paint: c.stripe ? [[x => x, -.05, .05, c.stripe]] : [] })) : put('top', cloth((x, y, z) => uni(B.clothed(x, y, z) - .016, B.armF(x, y, z) - .018, .04), { lo: [-B.lim.x - .1, 4.1, -B.lim.k], hi: [B.lim.x + .1, 6.3, B.lim.f], h: .034, keep: (x, y, z) => min(y - 4.3, (c.neck ?? 6.0) + .25 * z - y, max(B.armF(x, y, z) - B.clothed(x, y, z), (.08 - B.along(x, y, z)) * 1.2)) /* armhole around the shoulder */, color: c.color, edge: c.edge, edgeW: .04, thick: .02, paint: c.stripe ? [[x => x, -.05, .05, c.stripe]] : [] })),
  // jacket or upper half of a coat. open: half width of the front gap at hem and collar; hem: height; sleeve: 0..2 along the arm
  jacket: (B, c, put) => {
    const g = c.loose ?? .055, sl = c.sleeve ?? 1.8, fl = c.flare ?? .06, [o0, o1] = c.open || [.1, .3];
    const over = aroundSkirt(B, c.hem), body = over ? (x, y, z) => y > 4.7 ? B.clothed(x, y, z) - g : uni(B.clothed(x, y, z) - g, over.at(x, y, z) - .05 - .05 * smooth(4.45, 4.1, y), .16) : (x, y, z) => B.clothed(x, y, z) - g, side = over ? over.reach + .15 : 0;
    const field = (x, y, z) => { const t = B.along(x, y, z), a = B.armF(x, y, z) - g - fl * smooth(1.0, sl, t) + .007 * sin(t * 30 + z * 8) * smooth(.6, .9, t) * smooth(1.4, 1.1, t); return uni(body(x, y, z), a, .09); };
    const covered = B.wear && B.wear.collar, cut = (x, y, z) => { const t = B.along(x, y, z), arm = t > .2 && B.armF(x, y, z) < B.clothed(x, y, z), gap = mix(o0, o1, clamp((y - c.hem) / (5.75 - c.hem)) ** 1.3); return min(arm ? (sl - t) * 1.1 : y - c.hem, z > 0 && !arm ? (abs(x) - gap) * .9 : 1); };
    // neck hole. Below a collar it follows the wall of the collar and ends there, instead of climbing the neck inside it
    const hole = (x, y, z) => covered ? hypot(x / 1.12, z + .08) - B.collar + .045 - .7 * clamp(y - 5.72, 0, .16) + 4 * max(0, 5.7 - y) : min(5.82 - .5 * max(0, z) - y, hypot(x, (z + .08) * .95) - B.collar + .07 + 4 * max(0, (z > 0 ? 5.62 : 5.71) - y)), /* a level cut at the base of the neck: a border that runs along the neck would tear */ keep = (x, y, z) => min(cut(x, y, z), hole(x, y, z));
    const r = B.wr[0] + .35; put('jacket', cloth(field, { even: true, lo: [-r, min(3.6, c.hem - .15), -max(B.lim.k + .1, side)], hi: [r, 6.05, max(B.lim.f + .1, side)], h: .036, keep, color: c.color, edge: c.edge, edgeW: .04, edgeBy: covered ? cut : keep, thick: .03, lining: c.lining, paint: c.sleeveBand ? [[(x, y, z) => B.along(x, y, z) - 5 * max(0, B.sh[0] + .15 - abs(x)), ...c.sleeveBand]] : [] }));
  },
  collar: (B, c, put) => { const h = c.height ?? .3, gap = c.gap ?? .5; put('collar', panel((u, v) => { const a = mix(gap, 2 * PI - gap, u), fr = (1 + cos(a)) / 2, r = B.collar + (c.spread ?? .1) * v * (1 - .3 * fr), x = sin(a) * r * 1.12, z = cos(a) * r - .08, y0 = 5.72 - .1 * fr, top = y0 + h * (.3 + .7 * sqrt(sin(PI * clamp(u, .002, .998)))); let y = y0; if (v < .01) while (y > 5.4 && B.clothed(x, y, z) > .02) y -= .02; return [x, mix(y, top, v), z]; }, { nu: 26, nv: 5, color: c.color, lining: c.lining, edge: c.edge, edgeW: .05, sides: 'uV', thick: .03 })); },
  // cone with pleats, or a coat skirt when open > 0 (radians left free at the front) and slit at the back
  skirt: (B, c, put) => {
    c = { hem: 2.2, ...c };
    const n = c.pleats || 0, o = c.open || 0, y0 = c.top ?? 4.42, y1 = c.hem, w0 = c.waist || [ring(B.core, PI / 2, y0) + .065, ring(B.core, 0, y0) + .06, ring(B.core, PI, y0) + .06], deep = a => cos(a) < 0 ? w0[2] ?? w0[1] : w0[1], fl = (c.flare ?? .3) + (o ? 0 : .1), fold = n ? .06 + .09 / max(1, n / 16) : .07, tail = c.tail || 0;
    const fn = (u, v) => { const a = o ? mix(o, 2 * PI - o, u) : 2 * PI * u, k = (u * n) % 1, pl = n ? (k < .75 ? k / .75 : (1 - k) / .25) - .5 : .16 * sin(u * 2 * PI * 5) * v, bk = (1 - cos(a)) / 2, e = v ** .8, wv = c.wave ? .05 * sin(a * 6) * v : 0, X = sin(a) * (w0[0] + fl * e + pl * fold * (n ? .2 + v : 1) + wv), Z = cos(a) * (deep(a) + fl * .9 * e + pl * fold * (n ? .2 + v : 1) + wv) - .01, need = hangs(B.hips, Math.atan2(X, Z), y0, mix(y0, y1, min(1, v + .04)), 3.5) + .035 + B.under * smooth(0, .3, v) + (n ? (pl + .5) * fold * (.2 + .8 * v) : 0), g = max(1, need / hypot(X, Z)); // never inside hips or glutes
      return B.cinch([X * g, mix(y0, y1 - tail * bk ** 2 + (c.point ? .28 * abs(((u * c.point) % 1) - .5) * 2 : 0), v), Z * g], .04); };
    if (!put) return fn; // only the shape, for what lies above it
    put('skirt', panel((u, v) => fn(1 - u, v), { shade: n && (u => { const k = (u * n) % 1; return 1 - .3 * (1 - smooth(0, .2, min(k, 1 - k))); }), nu: n ? n * 4 : 48, nv: 16, color: c.color, lining: c.lining, edge: c.edge, edgeW: c.edgeW ?? .05, sides: o ? 'uV' : 'V', bands: c.bands, thick: .02 }));
  },
  // hanging panels: [center angle, half width, top height, length, spread]
  tails: (B, c, put) => { for (const [a0, w, y0, L, out] of c.list) put('tails', panel((u, v) => { const s = (1 - u) * 2 - 1, a = a0 + s * w / .42 * (1 + .25 * v), r0 = max(.44 * smooth(0, .25, v), hangs(B.hips, a, y0, y0 - v * L, 3.5) + .02 + .08 * smooth(0, .12, v) + B.under * smooth(0, .3, v)), r = r0 + out * v ** .85 + .03 * sin(v * 7 + a0 * 3) * v, x = sin(a) * r * 1.02, z = cos(a) * r, tip = v * L - (c.point ?? .35) * abs(s) ** 1.2 * smooth(.6, 1, v); return B.cinch([x, y0 - tip, z]); }, { nu: 10, nv: 16, color: c.color, lining: c.lining, edge: c.edge, edgeW: .09, sides: 'uV', thick: .02, bands: c.bands })); },
  belt: (B, c, put) => { const y0 = c.y ?? 4.42, t = c.tilt || 0, w = c.width ?? .055, g = c.over ?? .05, F = (x, y, z) => B.core(abs(x), y, z) - g; put('belt', cloth(F, { lo: [-B.lim.x - .1, y0 - .4, -B.lim.k - .1], hi: [B.lim.x + .1, y0 + .4, B.lim.f + .1], h: .034, keep: (x, y) => w - abs(y - y0 - t * x), color: c.color, thick: .03 }));
    if (c.buckle) { const p = K.project(F, [0, y0, 1.5], [0, 0, -1], { lift: .01 }); put('buckle', K.surfaceNets((x, y, z) => sub(K.box(x, y, z, 0, y0, p[2], .085, .075, .025, .02), K.box(x, y, z, 0, y0, p[2] + .02, .045, .038, .04, .01), .006), { lo: [-.12, y0 - .12, p[2] - .06], hi: [.12, y0 + .12, p[2] + .06], h: .014, color: () => rgb(c.buckle) }), 'metal'); }
    for (const [a, s] of c.pouch || []) { const pr = ring(F, a, y0 - .1) + .045, q = [sin(a) * pr, y0 - .14 + t * sin(a) * pr, cos(a) * pr], C = cos(a), Z = sin(a), G = (x, y, z) => { const X = x - q[0], Y = y - q[1], W = z - q[2]; return K.box(X * C - W * Z, Y, X * Z + W * C, 0, 0, 0, .12 * s, .13 * s, .06 * s, .035); }; put('pouch', K.simplify(K.paint(K.surfaceNets(G, { lo: q.map(v => v - .25), hi: q.map(v => v + .25), h: .022, color: () => rgb(c.pouchColor || c.color) }), (x, y) => q[1] + .03 - y, rgb(c.color)), { tol: .003, sdf: G })); } },
  // strap across the chest, from the character's right shoulder to the left hip
  strap: (B, c, put) => { const X = -.56 * B.sh[0], n = norm([5.74 - 4.45, .43 - X, 0]), k0 = X * n[0] + 5.74 * n[1], F = (x, y, z) => B.clothed(x, y, z) - (c.over ?? .085); put('strap', cloth(F, { lo: [-B.lim.x, 4.3, -B.lim.k - .1], hi: [B.lim.x, 5.95, B.lim.f + .1], h: .034, keep: (x, y, z) => min(.05 - abs(x * n[0] + y * n[1] - k0), y - 4.4), color: c.color, thick: .03 })); },
  boots: (B, c, put) => {
    const top = c.top ?? 1.7, a = B.an, hl = c.heel ?? .1, k = B.m(1.12, 1) * B.full.footSize, rise = z => .06 + hl * smooth(.12, -.08, z - a[2]) ;
    const foot = (X, y, z) => { const Z = z - a[2]; let d = uni(ell(X, y, Z, .0, .13, .36 * k, .105 * k, .09, .22 * k), cap(X, y, Z, 0, .2 + hl * .5, .02, 0, .42, .0, .11 * k, .105 * k), .16); return uni(d, ell(X, y, Z, 0, .15 + hl * .7, -.03, .1 * k, .11, .13), .06); };
    const F = (px, y, z) => { const x = abs(px), X = x - a[0] - .06 * (z - a[2]); let d = foot(X, y, z); const s = B.legF(x, y, z) - .032 - (c.loose ?? .03) * smooth(top - .7, top, y); d = max(uni(d, max(s, .3 - y), .08), B.apart(x, y)); return int(d, rise(z) - .012 - y, .01); };
    put('boots', cloth(F, { lo: [-max(.6, B.lim.hip), 0, -.42 * k], hi: [max(.6, B.lim.hip), top + .15, .64 * k], h: .03, keep: (x, y, z) => top + (c.dip ?? .12) * (z - a[2]) / .2 - y, color: c.color, edge: c.edge, edgeW: .05, thick: .025, lining: c.lining, tol: .005, paint: [...(c.cap ? [[(x, y, z) => min(.2 - y, z - a[2] - .3), 0, null, c.cap]] : []), ...(c.straps || []).map(q => [(x, y, z) => y - .1 * z, q - .028, q + .028, c.strapColor || '#6b4432'])] }));
    const plan = S2.poly([[-.085, -.13], [-.105, .05], [-.09, .2], [-.12, .4], [-.075, .57], [.0, .605], [.085, .55], [.125, .38], [.1, .18], [.1, .04], [.08, -.13], [0, -.16]].map(([x, z]) => [x * k, z * k]), { smooth: true });
    const sole = (px, y, z) => { const X = abs(px) - a[0] - .06 * (z - a[2]), Z = z - a[2], p = plan(X, Z); return max(p, y - rise(z) - .01, -y, Z > .1 && Z < .2 ? .035 - y : Z <= .1 ? -1 : -1); };
    put('soles', K.simplify(K.surfaceNets(sole, { lo: [-.36 - .16 * k, -.04, -.32 * k], hi: [.36 + .16 * k, .26, .68 * k], h: .024, color: () => rgb(c.sole || '#3a3440') }), { tol: .003 }));
  },
  // side: L, R or both; size: extra thickness (.012 tight, .05 work glove); cuff: widening toward the opening
  gloves: (B, c, put) => { const g = c.size ?? .012, from = c.from ?? 1.72, s = c.side || 'both', one = s === 'R' ? K.mirrorX : m => m; put('gloves', (s === 'both' ? mirrored : one)(cloth((x, y, z) => uni(B.handF(x, y, z), B.armF(x, y, z), .02) - g - (c.cuff ?? 0) * smooth(from + .35, from, B.along(x, y, z)), { ...((b, q) => ({ lo: b.lo.map((v, i) => min(v, q[i] - .3)), hi: b.hi.map((v, i) => max(v, q[i] + .3)) }))(B.handBox(.3), from > 1 ? lerp3(B.el, B.wr, from - 1) : lerp3(B.sh, B.el, from)), h: (g > .03 ? .016 : .0125) * B.hs / .7, keep: (x, y, z) => min(B.along(x, y, z) - (c.from ?? 1.72), c.fingers === false ? .42 * B.hs - dot(vsub([abs(x), y, z], B.wr), B.hy) : 1), color: c.color, edge: c.edge, edgeW: .03, thick: g > .03 ? .02 : .012, lining: c.lining, tol: .005 }))); },
  // neck bow with ribbons and a gem
  bow: (B, c, put) => {
    const y = c.y ?? 5.66, F = (x, yy, z) => B.clothed(x, yy, z) - .075, z0 = K.project(F, [0, y, 1.5], [0, 0, -1])[2] + .02;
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
    const g = c.over ?? .09, yw = c.y ?? 4.42, hem = c.hem ?? 2.6, W = c.width ?? 1.15, bt = c.bibTop ?? 5.36, bw = c.bibWidth ?? .25, F = (x, y, z) => B.clothed(x, y, z) - g, tieC = c.tie || c.edge || c.color;
    const hang = (a, y) => { return hangs(F, a, yw, y) + (c.flare ?? .1) * (yw - y) / (yw - hem); };
    const low = (s, v, add0 = 0) => { const a = s * W, y = mix(yw + .03, hem + (c.round ?? .22) * abs(s) ** 4, v), r = hang(a, y) + add0; return [sin(a) * r, y, cos(a) * r]; };
    put('apron', panel((u, v) => low(1 - 2 * u, v), { nu: 22, nv: 16, color: c.color, lining: c.lining, edge: c.edge, edgeW: .05, sides: 'uUV', thick: .028 }));
    put('apron', cloth(F, { lo: [-B.lim.x - .15, yw - .3, -B.lim.k - .15], hi: [B.lim.x + .15, yw + .3, B.lim.f + .15], h: .034, keep: (x, y) => .055 - abs(y - yw), color: tieC, thick: .03 }));
    if (c.bib !== false) {
      const zAt = (x, y) => { const p = K.project(F, [x, y, 1.5], [0, 0, -1]); return p ? p[2] : .3; }, bib = (u, v) => { const x = (1 - 2 * u) * mix(bw, bw * 1.25, v), y = mix(bt, yw, v); let z = zAt(x, y); for (let i = 1; i < 6; i++) z = max(z, mix(zAt(x, mix(bt, y, i / 6)), z, .45)); return [x, y, z + .012]; };
      put('apron', panel(bib, { nu: 10, nv: 14, color: c.color, lining: c.lining, edge: c.edge, edgeW: .09, sides: 'uUv', thick: .028 }));
      for (const s of [1, -1]) put('apron', band((x, y, z) => B.clothed(x, y, z) - (c.strapOver ?? g - .045), [[s * bw * .82, bt - .1, .4], [s * (bw + .02), 5.62, .28], [s * (bw + .03), 5.86, -.06], [s * bw * .8, 5.5, -.35], [-s * .12, 4.9, -.35], [-s * .24, yw, -.3]], { w: .042, color: tieC }));
    }
    for (const [s, v, w = .2, h = .15] of c.pockets || []) put('apron', panel((u, q) => low(s + (.5 - u) * w * 2, v + q * h, .03), { nu: 5, nv: 4, color: c.pocketColor || c.color, edge: c.edge, edgeW: .16, sides: 'v', thick: .02 }));
  },
  // scarf wrapped around the neck with hanging ends. side: 1 left, -1 right, 0 ends hang down the back
  scarf: (B, c, put) => {
    const F = (x, y, z) => B.clothed(x, y, z) - (c.over ?? .03), color = c.color, side = c.side ?? 1, len = c.length ?? 1;
    for (const [dy, tilt, w, g] of [[5.8, .07, .1, .05], [5.9, .03, .085, .035]]) { const P = Array.from({ length: 29 }, (_, i) => { const a = -i / 28 * 2 * PI, y = dy - tilt * cos(a), r = max(ring(F, a, y - .04), .15) + g + .012 * sin(a * 5 + dy); return [sin(a) * r, y, cos(a) * r]; });
      put('scarf', K.tube(P, { w: .062, th: w, out: p => [0, 1, 0], N: 44, M: 10, color: rgb(color) }), 'cloth', 'neck'); }
    const front = side !== 0, end = (x0, l, k) => put('scarf', panel((u, v) => { const x = x0 + (.1 + .035 * v) * (front ? 1 - 2 * u : 2 * u - 1) + .05 * k * v, y = 5.86 - l * v, p = K.project(F, [x, max(y, 4), front ? 1.5 : -1.5], [0, 0, front ? -1 : 1]), z = p ? p[2] : 0; return [x, y, z + (front ? 1 : -1) * (.05 + .07 * sin(PI * min(1, v * 3 + .15)) * (1 - v) + .012 * sin(v * 9 + k))]; }, { nu: 6, nv: 16, color, edge: c.edge, lining: c.lining, edgeW: .05, sides: 'V', thick: .03 }), 'cloth', 'chest');
    end(.13 * side, len, side || 1); if (!front || c.ends === 2) end(front ? -.02 * side : -.12, len * .78, -(side || 1));
  },
  /* cloth lying on the shoulders and hanging down the back, closed at the front by a cord with a clasp.
   * gap: angle left open at the front (1.75 back only, 1.3 also covers the upper arms). over: distance from the body, more above a jacket */
  cape: (B, c, put) => {
    const g = c.gap ?? 1.75, hem = c.hem ?? 2.2, y0 = c.y ?? 5.92, o = c.over ?? .07, wide = g < 1.6, F = (x, y, z) => (wide ? uni(B.clothed(x, y, z), B.armF(x, y, z) + .25 * smooth(5.3, 4.9, y), .15) : B.clothed(x, y, z)) - o;
    put('cape', panel((u, v) => { const a = mix(2 * PI - g, g, u), y = y0 - (y0 - hem) * v ** 1.25 + (c.point || 0) * abs(u * 2 - 1) * v, k = smooth(.12, 1, v), r = hangs(F, a, y0, y, 3.8, 12) + (c.flare ?? .22) * k + .045 * sin(u * PI * 9) * k; return [sin(a) * r, y, cos(a) * r]; }, { nu: 44, nv: 22, color: c.color, lining: c.lining, edge: c.edge, edgeW: .04, sides: 'uUV', thick: .025, bands: c.bands }));
    const G = (x, y, z) => F(x, y, z) + .02, yc = min(5.72, y0 - .1), at = s => { const v = ((y0 - yc) / (y0 - hem)) ** .8, a = g + .05, r = hangs(F, a, y0, yc, 3.8, 12) + (c.flare ?? .22) * smooth(.12, 1, v) - .012; return [s * sin(a) * r, yc, cos(a) * r]; }; // the cord starts under the edge of the cape
    if (c.clasp !== false) { put('cape', band(G, [at(-1), [-.2, 5.62, .2], [0, 5.56, .3], [.2, 5.62, .2], at(1)], { w: .028, th: .016, color: c.edge || c.color })); const p = K.project(G, [0, 5.56, 1.5], [0, 0, -1]); put('clasp', K.surfaceNets((x, y, z) => ell(x, y, z, p[0], p[1], p[2] + .03, .06, .06, .035), { lo: p.map(v => v - .1), hi: p.map(v => v + .12), h: .014, color: () => rgb(c.clasp || c.edge || '#c9a24a') }), 'metal'); }
  },
  // half shell of metal over the left shoulder
  pauldron: (B, c, put) => { const s = B.sh, k = max(1, (.155 - B.upper(...s)) / .27), G = (x, y, z) => ell(x, y, z, s[0] + .05, s[1] + .02, s[2], .27 * k, .24 * k, .27 * k), keep = (x, y, z) => { const t = dot(vsub([x, y, z], s), B.ad); return min(.17 * k - t, .8 * (x - s[0] + .2 * k)); }; // k: as large as the shoulder below it
    put('pauldron', cloth(G, { lo: [0, 4.9, -.6], hi: [1.4, 6.1, .6], h: .026, keep, color: c.color, edge: c.edge, edgeW: .035, thick: .03 }), 'metal'); },
};

// a few drawn lines on a bare trunk, a little darker than the skin: collarbones and navel, chest and belly for the male base
function bodyLines(B, P, put) {
  const k = ring(B.torso, PI / 2, 5.1) / (B.female ? .43 : .6), dark = rgb(P.skin).map((v, i) => v * [.84, .74, .67][i]), fat = B.full.weight > 1.25, line = (pts, w) => put('bare', K.decal(B.upper, S2.stroke(pts.map(([x, y]) => [x * k, y]), w, t => sin(PI * min(1, .12 + t * .88)) ** .6), { lo: [-.7 * k, 4.3], hi: [.7 * k, 5.75], h: .011, at: (x, y) => ({ from: [x, y, 1.8], dir: [0, 0, -1] }), lift: .004, color: dark }), 'flat');
  for (const s of [1, -1]) { line([[s * .05, 5.56], [s * .17, 5.6], [s * .33, 5.66]], .007); if (!B.female) { line([[s * .4, 5.12], [s * .27, 5.02], [s * .1, 5.03], [s * .03, 5.09]], .009); if (!fat) line([[s * .3, 4.62], [s * .24, 4.48], [s * .2, 4.42]], .007); } }
  if (!B.female && !fat) line([[0, 4.98], [.004, 4.8], [0, 4.62]], .006); line([[-.02, 4.5], [0, 4.485], [.02, 4.5]], .008);
}

// slivers that culling leaves completely inside another garment
/* What the pictures hide from a hasty eye: a garment that is partly above and partly below another one, and neighbors of nearly the same color. */
const NEXT = [['jacket', 'top'], ['jacket', 'skirt'], ['jacket', 'trousers'], ['jacket', 'tights'], ['top', 'skirt'], ['top', 'trousers'], ['top', 'shorts'], ['scarf', 'jacket'], ['scarf', 'top'], ['skirt', 'tights'], ['skirt', 'boots'], ['tights', 'boots'], ['trousers', 'boots'], ['apron', 'skirt'], ['apron', 'top'], ['cape', 'jacket'], ['apron', 'trousers']];
const LAB = hex => { const [x, y, z] = [[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]].map((r, i) => { const v = rgb(hex).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((t, c, k) => t + c * r[k], 0) / [.9505, 1, 1.089][i]; return v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116; }); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
function layerNotes(parts, wear) {
  const out = [], l = parts.filter(p => p.mesh.cover && !p.mesh.cover.close && p.kind === 'cloth' && !/^(gloves|belt|strap|scarf)/.test(p.name)), size = (m, i) => { const v = [0, 1, 2].map(k => { const a = 3 * m.idx[i + k]; return [m.pos[a], m.pos[a + 1], m.pos[a + 2]]; }); return [hypot(...cross(vsub(v[1], v[0]), vsub(v[2], v[0]))) / 2, [0, 1, 2].map(k => (v[0][k] + v[1][k] + v[2][k]) / 3)]; };
  for (const a of l) for (const b of l) { if (a.name === b.name || (/^(top|sleeves)$/.test(b.name) && /^(legs|shorts|briefs)$/.test(a.name))) continue; /* a shirt is tucked in */ let below = 0, above = 0, at = [0, 0, 0]; const m = a.mesh, { field, keep } = b.mesh.cover, skin = new Set(m.shell || []);
    for (let i = 0; i < m.idx.length; i += 3) { const [s, p] = size(m, i); if (keep(...p) < .06) continue; const d = field(...p); if (d < -.004) below += s; else if (d > .001 && d < .08) { above += s; at = at.map((v, k) => v + p[k] * s); } }
    if (above > .02 && above < below) out.push({ a: a.name, b: b.name, above, below, at: at.map(v => v / above) }); }
  const text = out.map(o => `MUST FIX layer: "${o.a}" comes through "${o.b}" near height ${o.at[1].toFixed(1)}. Raise "loose" (dress: over) of ${o.b}, lower "loose", "flare" or "over" of ${o.a}, or end one of them earlier.`), color = k => (wear[k] || {}).color;
  for (const [a, b] of NEXT) { const p = color(a), q = color(b); if (!p || !q || p.toLowerCase() === q.toLowerCase()) continue; const d = hypot(...vsub(LAB(p), LAB(q))); if (d < 9.5) text.push(`CONSIDER color: ${a} ${p} and ${b} ${q} are almost equal, so they read as one piece. Make one clearly lighter, or give both exactly the same color if they belong together.`); }
  const a = wear.apron; if (a && a.color) { const same = ['trousers', 'skirt', 'top', 'jacket'].filter(k => (color(k) || '').toLowerCase() === a.color.toLowerCase()); if (same.length && !(a.edge && hypot(...vsub(LAB(a.edge), LAB(a.color))) > 9.5)) text.push(`CONSIDER color: the apron has the color of ${same.join(' and ')} (${a.color}), so it disappears. Make it clearly lighter or darker, or give it an "edge" in another color.`); }
  return Object.assign(text, { raw: out });
}
// how much of an object stays hidden behind clothes, hair or body even from the best side: rays toward twelve cameras around the figure
function hiddenShare(m, parts) {
  const near = [], box = [0, 1, 2].map(k => { let a = 9, b = -9; for (let i = k; i < m.pos.length; i += 3) { a = min(a, m.pos[i]); b = max(b, m.pos[i]); } return k === 1 ? [a - .2, b + .6] : [-3, 3]; }); /* the whole width: rays may leave on the far side of the body */
  for (const { mesh: q } of parts) for (let i = 0; i < q.idx.length; i += 3) { const v = [0, 1, 2].map(k => { const a = 3 * q.idx[i + k]; return [q.pos[a], q.pos[a + 1], q.pos[a + 2]]; }); if (box.every(([a, b], k) => v[0][k] > a && v[0][k] < b)) near.push([v[0], vsub(v[1], v[0]), vsub(v[2], v[0])]); }
  const hits = (o, d) => near.some(([a, e1, e2]) => { const p = cross(d, e2), k = dot(e1, p); if (abs(k) < 1e-9) return false; const s = vsub(o, a), u = dot(s, p) / k; if (u < 0 || u > 1) return false; const q = cross(s, e1), w = dot(d, q) / k; return w >= 0 && u + w <= 1 && dot(e2, q) / k > .002; });
  const n = m.idx.length / 3, area = Array.from({ length: n }, (_, i) => { const v = [0, 1, 2].map(k => { const a = 3 * m.idx[3 * i + k]; return [m.pos[a], m.pos[a + 1], m.pos[a + 2]]; }), c = cross(vsub(v[1], v[0]), vsub(v[2], v[0])); return { s: hypot(...c), n: c, p: [0, 1, 2].map(k => (v[0][k] + v[1][k] + v[2][k]) / 3) }; }), all = area.reduce((t, a) => t + a.s, 0);
  let sum = 0; const step = all / 80, pts = []; for (const a of area) { sum += a.s; if (sum < step) continue; const w = Math.floor(sum / step); sum -= w * step; const o = norm(a.n); pts.push([add(a.p, o, .004), o, w]); }
  return 1 - max(...Array.from({ length: 12 }, (_, i) => { const d = norm([sin(i * PI / 6), .12, cos(i * PI / 6)]); let seen = 0, whole = 0; for (const [p, o, w] of pts) { const c = dot(d, o) * w; if (c <= 0) continue; whole += c; if (!hits(p, d)) seen += c; } return whole ? seen / whole : 0; }));
}
function dropBuried(m, inside, gone) { // gone: may vanish completely
  const n = m.pos.length / 3, up = Array.from({ length: n }, (_, i) => i), top = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, all = [...m.idx, ...(m.shell || [])], out = new Set(), seen = new Set();
  for (let i = 0; i < all.length; i += 3) { up[top(all[i])] = top(all[i + 1]); up[top(all[i + 1])] = top(all[i + 2]); }
  for (const v of new Set(all)) { seen.add(top(v)); if (!inside(m.pos[3 * v], m.pos[3 * v + 1], m.pos[3 * v + 2])) out.add(top(v)); }
  if (!out.size && gone) return { pos: [], nor: [], col: [], idx: [] }; if (out.size === seen.size || !out.size) return m; const keep = f => { const r = []; for (let i = 0; i < f.length; i += 3) if (out.has(top(f[i]))) r.push(f[i], f[i + 1], f[i + 2]); return r; };
  return { ...m, idx: keep(m.idx), ...(m.shell && { shell: keep(m.shell) }) };
}

function figure(spec, { quality = 1, line = .0075, rig = true } = {}) {
  const q = quality, P = { ...spec }; if (P.frame != null) { if (!P.body) P.body = { base: P.frame >= .5 ? 'female' : 'male' }; console.log(`NOTE: "frame" was replaced by body: { base: 'male' | 'female', ... }. Using base '${BODY.resolve(P.body).base}'.`); delete P.frame; }
  const B = makeBody(P), parts = [], put = (name, mesh, kind = 'cloth', follow) => parts.push({ name, mesh, kind, follow }), skin = rgb(P.skin), hs = P.head ?? 1.06, up = [0, HEAD - .5 + .5 * hs, 0];
  B.handBox = pad => { const t = add(B.wr, B.hy, B.hs); return { lo: [0, 1, 2].map(i => min(B.wr[i], t[i]) - pad), hi: [0, 1, 2].map(i => max(B.wr[i], t[i]) + pad) }; };
  P.wear = P.wear || {}; checkSpec(P); const wear = P.wear, W0 = k => Object.entries(wear).filter(([n]) => n.replace(/\d$/, '') === k).map(v => v[1]);
  const bare = P.legs === false; if (bare) { B.legF = () => 9; B.lower = (x, y, z, grow = 0) => B.core(x, y, z) - grow; } // other limbs take the place of the legs
  B.wear = wear; { const t = W0('trousers')[0], q = W0('shorts')[0]; B.under = max(t ? (t.loose ?? .05) + .025 : .015, q ? (q.loose ?? .1) * 1.07 + .06 : 0); B.hips = (x, y, z) => min(B.core(x, y, z), B.lower(x, y, z, 0)); } // hanging cloth clears trunk and thighs, and leaves room for trousers or shorts
  // a belt holds the cloth together: hanging pieces stay inside it, or they cover it from behind
  const belts = W0('belt'); B.cinch = ([x, y, z], under = 0) => { let r = hypot(x, z); const r0 = r, a = Math.atan2(x, z); for (const c of belts) { const e = (c.y ?? 4.42) + (c.tilt || 0) * x - (c.width ?? .055), q = smooth(e - .16, e - .01, y); if (q > 0) r = mix(r, min(r, ring(B.core, a, y) + max(.03, (c.over ?? .05) - .03) - under), q); } return [x * r / r0, y, z * r / r0]; };
  for (const [k, c] of Object.entries(wear)) WEAR[k.replace(/\d$/, '')](B, c, put);
  // bare body: one closed skin over trunk, hips, legs and upper arms, wherever no top or no trousers are worn.
  const noTop = !W0('top').length, full = W0('trousers').length || W0('tights').length, canvas = noTop || !(full || W0('skirt').length);
  if (canvas) {
    const y0 = bare ? 4.49 : full ? 4.1 : wear.boots ? max(.45, (wear.boots.top ?? 1.7) - .3) : .45, y1 = noTop ? 5.86 : 4.46, G = bare ? B.upper : (x, y, z) => uni(B.upper(x, y, z), B.lower(x, y, z, 0), .03);
    const m = K.trim(K.surfaceNets(G, { lo: [noTop ? -B.el[0] - .25 : -B.lim.x, max(.3, y0 - .1), B.box.lo[2]], hi: [noTop ? B.el[0] + .25 : B.lim.x, y1 + .1, B.box.hi[2]], h: .028, color: () => skin }), (x, y, z) => { const t = B.onArm(x, y, z); return min(y1 - y, t > .25 ? .74 - t : y - y0); });
    put('bare', K.simplify(m, { tol: .0048, sdf: G }), 'skin'); if (noTop && (P.bodyLines ?? Object.keys(wear).length > 0)) bodyLines(B, P, put); // without clothes it stays plain
  }
  // visible skin only: neck, hands, forearms and whatever the wardrobe leaves open
  const neckTop = HEAD - .24, show = P.show || {};
  put('neck', K.simplify(K.trim(K.surfaceNets(B.torso, { lo: [-B.lim.x, 5.3, -.5], hi: [B.lim.x, neckTop + .06, .5], h: .03, color: () => skin }), (x, y, z) => min(neckTop - y, y - (show.neck ?? (noTop ? 5.72 : 5.55)))), { tol: .003, sdf: B.torso }), 'skin');
  const sleeve = max(...W0('jacket').map(c => c.sleeve ?? 1.8), ...W0('top').map(c => c.sleeve || 0), 0), from = show.arm ?? (sleeve > 1.6 ? 1.25 : noTop ? .6 : sleeve ? max(0, sleeve - .32) : -.2), gl = W0('gloves')[0], cover = gl && gl.fingers !== false && (gl.side || 'both');
  const legTo = W0('tights').length ? 9 : min(...W0('trousers').map(c => c.to ?? 1), 9); // bare legs wherever tights and trousers leave them open
  { const t = W0('trousers')[0], b = wear.boots, bt = b && (b.top ?? 1.7); if (b && t && t.to > bt - .05 && t.to < bt + 1) console.log(`NOTE: trousers.to ${t.to} ends above boots.top ${bt}, so a band of skin shows. Leave out "to" to tuck them into the boots.`); }
  // hips without legs: closed below, in the color of the first limb that grows there
  const lims = P.limbs || [], hipC = P.hipColor || (lims.find(l => !l.on || l.on === 'hips') || {}).color || P.skin;
  if (bare) put('pelvis', K.simplify(K.trim(K.surfaceNets(B.core, { lo: [-B.lim.hip, 2.9, -B.lim.k], hi: [B.lim.hip, 4.6, B.lim.f], h: .032, color: () => rgb(hipC) }), (x, y) => min(4.5 - y, y - (lims.some(l => [].concat(l.size)[0] === 'body') ? 4.1 : 0))), { tol: .003, sdf: B.core }));
  lims.forEach((l, i) => { let q = l, fit; const s = [].concat(l.size ?? []), side = y => [ring(B.core, PI / 2, y), ring(B.core, 0, y), ring(B.core, PI, y)]; // 'body': the limb continues the trunk, at least as wide and deep as the hips it surrounds
    if (s[0] === 'body' && Array.isArray(l.points)) { const y0 = l.points[0][1], [w, f, k] = side(y0); if (!(w > .1)) throw new Error(`limbs[${i}]: size 'body' needs a first point between 3.8 and 4.6 high, 4.4 is the belt`); s[0] = [w + .03, (f + k) / 2 + .03]; q = { ...l, size: s }; fit = y => { if (y < 3.3) return null; const [a, b, c] = side(y); return a > .1 ? [a + .03, (b + c) / 2 + .03, (b - c) / 2] : null; }; }
    for (const g of LIMBS.limb(q, i, fit, quality)) { put('limb', g.mesh, g.metal ? 'metal' : 'cloth'); parts[parts.length - 1].limb = { g, t: g.t }; if (g.cups) { put('suckers', g.cups.mesh); Object.assign(parts[parts.length - 1], { limb: { g, t: g.cups.t }, plain: true }); } } });
  if (!bare && !(canvas && !full) && !W0('tights').length && legTo > (wear.boots ? 1.2 : .5)) put('legs', K.simplify(K.trim(K.surfaceNets(B.lower, { lo: [-B.lim.hip, .3, -B.lim.k], hi: [B.lim.hip, 4.3, B.lim.f], h: .034, color: () => skin }), (x, y) => min(y - (wear.boots ? max(.45, (wear.boots.top ?? 1.7) - .3) : .45), min(legTo + .35, 4.2) - y)), { tol: .0055, sdf: B.lower }), 'skin');
  if (!bare && !wear.boots) { // bare feet, with leggings, trousers or bare legs
    const k = .72 * B.full.footSize, foot = makeFoot(), o = [B.an[0], 0, B.an[2] - .235 * k], t = 6 * PI / 180, F = (x, y, z) => { const X = x - o[0], Z = z - o[2]; return uni(B.legF(x, y, z), foot((X * cos(t) - Z * sin(t)) / k / .9, y / k, (X * sin(t) + Z * cos(t)) / k) * k * .9, .04); };
    put('feet', mirrored(K.simplify(K.trim(K.surfaceNets(F, { lo: [o[0] - .24, -.03, o[2] - .1], hi: [o[0] + .3, .66, o[2] + .8], h: .0125, color: () => skin }), (x, y) => .56 - y), { tol: .003, sdf: F })), 'skin'); }
  // bare arms and hands. Below a glove only the piece between sleeve and glove remains, so no gap opens
  { const G = (x, y, z) => uni(B.handF(x, y, z), B.armF(x, y, z), .02), S = from < 1 ? add(B.sh, [-.24, .3, -.25 * B.full.arms]) : null, bx = B.handBox(.55), lo = S ? [0, 1, 2].map(i => min(bx.lo[i], S[i])) : bx.lo, hi = S ? [0, 1, 2].map(i => max(bx.hi[i], S[i] + (i === 2 ? .55 * B.full.arms : .2))) : bx.hi, list = [];
    for (const s of [1, -1]) { const gloved = cover === 'both' || cover === (s > 0 ? 'L' : 'R'), to = gloved ? (gl.from ?? 1.72) + .12 : 9; if (to <= from + .05) continue; const f = (x, y, z) => G(s * x, y, z), m = K.simplify(K.trim(K.surfaceNets(f, { lo, hi, h: (gloved ? .03 : S ? .017 : .014) * B.hs / .7, color: () => skin }), (x, y, z) => min(B.along(x, y, z) - from, to - B.along(x, y, z))), { tol: .0045, sdf: f }); list.push(s > 0 ? m : K.mirrorX(m)); }
    if (list.length) put('hands', K.merge(list), 'skin'); }
  for (const p of parts) p.whole = p.mesh; // before hidden faces go
  // layers: drop what lies well inside another garment. A margin near its border stays, so poses do not open holes
  const covers = parts.filter(p => p.mesh.cover).map(p => [p.name, p.mesh.cover]);
  for (const p of parts) { const over = covers.filter(c => c[0] !== p.name && !/gloves|belt|strap|apron/.test(c[0])); if (/legs|top|sleeves|jacket|neck|hands|gloves|boots|bare|bikini|briefs|suit|shorts/.test(p.name)) p.mesh = K.cull(p.mesh, (x, y, z) => over.some(([, c]) => c.close ? p.name === 'bare' && c.field(x, y, z) < -.012 && c.keep(x, y, z) > .07 : c.field(x, y, z) < -.034 && c.keep(x, y, z) > .16)); if (over.length) p.mesh = dropBuried(p.mesh, (x, y, z) => over.some(([, c]) => c.field(x, y, z) < 0 && c.keep(x, y, z) > 0), p.name === 'bare'); }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].name === 'bare' && !parts[i].mesh.idx.length) parts.splice(i, 1); // a full suit hides all of it
  // head and hair, built in head space and lifted
  const H = makeHead(P), dress = (x, y, z) => y > -.35 ? 9 : min(B.torso(x * hs, y * hs + up[1], z * hs) - (P.hairClear ?? .1), y < -1.9 ? B.core(abs(x), y * hs + up[1], z * hs) - .3 : 9), hr = P.hair && P.hair !== 'none' ? makeHair(P, H, dress, q) : null, hd = headMeshes(P, q, hr && hr.shadow);
  put('face', K.place(hd.face, hs, up), 'face'); put('rim', K.place(hd.rim, hs, up), 'face-rim'); put('eyes', K.place(hd.flat, hs, up), 'face-drawn');
  if (hr) { put('hair', K.place(hr.mesh, hs, up), 'hair'); parts[parts.length - 1].tails = hr.tails.map(l => ({ ...l, root: add(up, l.root, hs) })); if (hr.shine) put('shine', K.place(hr.shine, hs, up), 'hair2'); if (hr.ties) put('tie', K.place(hr.ties, hs, up), 'cloth', 'head'); }
  const things = [].concat(P.add || []).map((a, i) => { const [l, bone] = prop(a, B, hs, up); for (const [m, kind] of l) put('prop', m, kind, bone); return { mesh: K.merge(l.map(q => q[0])), bone, name: a.item || `add[${i}]` }; });
  if (P.beard) put('beard', K.place(makeBeard(P, H, dress), hs, up), 'hair', 'head');
  // dress: a piece grown from the bare body. keep(x, y, z, arm) >= 0 says where it is; arm: 0 on trunk and legs, 1 elbow, 2 wrist. over: distance from the skin
  const grow = (name, { over = .022, low = B.box.lo[1], high = B.box.hi[1], keep = () => 1, kind = 'cloth', follow = 'body', ...c }) => { const k = (x, y, z) => keep(x, y, z, B.onArm(x, y, z)); put(name, cloth(typeof over === 'function' ? (x, y, z) => B.close(x, y, z) - over(x, y, z) : tight(B.close, over), { lo: [B.box.lo[0], low, B.box.lo[2]], hi: [B.box.hi[0], high, B.box.hi[2]], ...c, keep: k }), kind, follow); };
  if (P.extra) P.extra({ B, P, K, put, cloth, panel, band, lathe, dress: grow, print: (field, list, o = {}) => printed((n, m, k) => put(n, m, k, 'body'), o.name || 'print', field, list, o), HEAD: up, headScale: hs });
  const notes = layerNotes(parts.map(p => ({ ...p, mesh: p.whole || p.mesh })), wear);
  if (P.hair === 'bob' && P.hairLength > .7) notes.push(`CONSIDER hairLength: a bob ends at the neck, so ${P.hairLength} was shortened to .7. For hair on or below the shoulders use hair: 'long' with hairLength 1.1 or more.`);
  for (const t of things) { const h = /^hand/.test(t.bone) ? 0 : hiddenShare(t.mesh, parts.filter(p => p.name !== 'prop')); if (h > .4) notes.push(`MUST FIX hidden: the object ${t.name} on "${t.bone}" is ${Math.round(h * 100)}% hidden by clothes, hair or body even from its best side. Move "at" outward until it only sinks in a little, or make it larger.`); }
  for (const a of P.accessories || []) if (ACCESSORY[a.kind]) for (const [m, kind] of ACCESSORY[a.kind](a, H)) put('accessory', K.place(m, hs, up), kind);
  // contour: darker tone of each part's color; thin on hair, none around the nose
  const ink = c => c.map((v, i) => v * [.42, .32, .4][i]), fl = faceLine(line * .75), W = { face: (x, y, z) => fl(x / hs, (y - up[1]) / hs, z / hs), hair: line * .8, cloth: line, metal: line, skin: line * .8 };
  // skeleton and weights in the rest pose, then the wanted hand poses, then longer or shorter legs and trunk
  const pose = HANDS.readHands(P.hands, P.hold), rest = skeleton(B).filter(b => !bare || !/^(thigh|shin|foot)/.test(b.name)), grown = parts.filter(p => p.name === 'limb').map(p => p.limb.g); let bones = [...rest, ...B.rigs.flatMap(g => g.bones('relaxed')), ...grown.flatMap(g => g.bones)];
  { const names = bones.map(b => b.name), twice = names.find((n, i) => names.indexOf(n) !== i); if (twice) throw new Error(`limbs: two bones are called "${twice}". Give every entry its own name`); for (const g of grown) if (!names.includes(g.on)) throw new Error(`limbs: "on" of ${g.name} is "${g.on}", which is no bone. Bones: ${bones.filter(b => !b.finger).map(b => b.name).join(', ')}`); }
  for (const p of parts) { p.skin = weights(p, bones, rest, B); if (/hands|gloves/.test(p.name)) HANDS.addFingers(p.mesh, p.skin, bones, B.rigs); }
  const chains = rig ? SWING.attach(parts, bones, P.swing, { head: up, size: hs }) : [];
  for (const g of B.rigs) { if (pose[g.side] === 'relaxed') continue; for (const p of parts) if (/hands|gloves/.test(p.name)) p.mesh = g.bake(p.mesh, p.skin, bones, pose[g.side]); const posed = g.bones(pose[g.side]); bones = bones.map(b => posed.find(k => k.name === b.name) || b); }
  const S = stretch(B); if (S) { const at = Object.fromEntries(bones.map(b => [b.name, b.head])); for (const p of parts) p.mesh = S.mesh(p.mesh, p.name === 'prop' && at[p.follow], /hands|gloves|jacket|sleeves|bare|suit/.test(p.name) || p.follow === 'body'); bones = bones.map(b => { const f = b.finger || /^hand\./.test(b.name); return { ...b, head: S.point(b.head, f), tail: S.point(b.tail, f) }; }); }
  const out = [], groups = { skin: ['skin'], face: ['face'], 'face-drawn': ['face-drawn'], 'face-rim': ['face-rim'], hair: ['hair', 'hair2'], cloth: ['cloth'], metal: ['metal'], drawn: ['flat'], rim: ['flat2'], glow: ['glow'] }, mat = { skin: { roughness: .8 }, face: { roughness: .8 }, 'face-drawn': { unlit: true }, 'face-rim': { unlit: true, doubleSided: true }, hair: { roughness: .6 }, cloth: { roughness: .85 }, metal: { metallic: 1, roughness: .35 }, drawn: { unlit: true }, glow: { emissive: 1 }, rim: { unlit: true, doubleSided: true } };
  const skinOf = l => ({ joints: l.flatMap(p => p.skin.joints), weights: l.flatMap(p => p.skin.weights) }), dy = S ? S.extra : 0;
  if (dy) { const f = W.face; W.face = (x, y, z) => f(x, y - dy, z); }
  for (const [g, kinds] of Object.entries(groups)) { const l = parts.filter(p => kinds.includes(p.kind)); if (l.length) out.push({ name: g, mesh: K.merge(l.map(p => p.mesh)), material: mat[g], skin: rig && skinOf(l), ...(/^face/.test(g) && { one: 'face' }) }); }
  const lined = parts.filter(p => W[p.kind] && !p.plain && p.kind !== 'face'); if (line) { const l = parts.filter(p => p.kind === 'face'); out.push({ name: 'face-outline', mesh: K.merge(l.map(p => K.outline(p.mesh, W.face, ink))), material: { unlit: true }, skin: rig && skinOf(l) }); }
  if (line) out.push({ name: 'outline', mesh: K.merge(lined.map(p => K.outline(p.mesh, W[p.kind], ink))), material: { unlit: true }, skin: rig && skinOf(lined) });
  const swing = rig && SWING.swinger(bones, chains, parts.filter(p => p.skin && (!p.follow || p.follow === 'body') && !/skirt|tails|cape|apron|scarf|hair|shine|limb|sarong/.test(p.name)), P.swing);
  out.notes = notes; out.height = 7 + dy; const held = s => P.hold === s || P.hold === 'both'; out.clips = rig ? [...FACES.clips(), ...HANDS.handClips(B.rigs, pose), ...SWING.withPoses(swing, POSES.poseClips(P.poses, bones, { rigs: B.rigs, built: pose, shafts: Object.fromEntries(['L', 'R'].filter(held).map(s => [s, B.grip(s).Y])) })), ...(grown.length ? [LIMBS.sway(grown)] : []), ...SWING.breezeClip(swing, chains), ...MOVES.moveClips(bones, P.moves, { weight: B.full.weight, sway: B.female ? 1.25 : .8, held: P.hold === 'both' ? 'LR' : P.hold || '', swing }, MOVES.shapeOf(bones, parts.filter(p => p.skin && !/outline/.test(p.name) && !/limb|suckers/.test(p.name) && !/hand|forearm/.test(p.name === 'prop' ? p.follow : '')).map(p => ({ mesh: p.mesh, skin: p.skin, hair: /hair/.test(p.name), soft: /skirt|tails|cape|apron|tie|beard|knot|scarf|sarong/.test(p.name) || (p.name === 'prop' && p.follow === 'head') }))))] : [];
  out.bones = rig ? bones : null; out.count = parts.map(p => [p.name, K.stats(p.mesh).tris]); return out;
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
const TOP = ['body', 'hands', 'meters', 'arm', 'head', 'hold', 'skin', 'hair', 'bangs', 'tie', 'tail', 'bun', 'tieColor', 'hairLength', 'hairColor', 'hairTip', 'streak', 'hairClear', 'locks', 'tuck', 'beard', 'beardColor', 'age', 'shine', 'shineY', 'shineAmount', 'iris', 'eyes', 'mouth', 'lash', 'lashes', 'liner', 'blush', 'ears', 'face', 'wear', 'legs', 'hipColor', 'limbs', 'poses', 'moves', 'swing', 'bodyLines', 'show', 'accessories', 'add', 'extra', 'name'];
const FACE = ['cheek', 'nose', 'eyeX', 'eyeY', 'eyeW', 'eyeH', 'tilt', 'browY', 'browTilt', 'brow', 'mouthY', 'mouthW', 'chin', 'taper', 'point', 'lashUp'];
function checkSpec(P) {
  const no = (list, allowed, what) => { for (const k of list) if (!allowed.includes(k)) throw new Error(`${what}: "${k}" does not exist. Available: ${allowed.join(', ')}`); };
  no(Object.keys(P), TOP, 'character'); no(Object.keys(P.face || {}), FACE, 'face'); if (!P.wear) throw new Error('character needs "wear"');
  for (const k of ['skin', 'hairColor', 'iris']) if (!/^#[0-9a-f]{6}$/i.test(P[k] || '')) throw new Error(`${k} must be a color like "#aabbcc", got ${P[k]}`);
  no(Object.keys(P.wear).map(k => k.replace(/\d$/, '')), Object.keys(WEAR), 'wear');
  for (const [k, c] of Object.entries(P.wear)) { no(Object.keys(c), used(WEAR[k.replace(/\d$/, '')], 'c'), 'wear.' + k); if (!c.color) throw new Error(`wear.${k} needs a color`); }
  const has = q => Object.keys(P.wear).some(k => q.test(k)), type = (P.body || {}).type;
  if (P.bodyLines != null && typeof P.bodyLines !== 'boolean') throw new Error('bodyLines is true or false');
  if (/^(teen|child)$/.test(type)) { // young people are always dressed, there is no bare body for them
    if (!has(/^top/) || !(has(/^(tights|trousers|skirt|shorts)/) || P.legs === false)) throw new Error(`body type "${type}" always wears a top and trousers, tights, shorts or a skirt. The bare body is for adult types only`);
    if (has(/^(bikini|briefs|suit|sarong)/)) throw new Error(`bikini, briefs, suit and sarong are for adult types. For "${type}" use top and shorts`); }
  if (P.legs != null && typeof P.legs !== 'boolean') throw new Error('legs is true or false. Other limbs go into "limbs"');
  if (P.legs === false) { const w = Object.keys(P.wear).filter(k => /^(tights|trousers|boots|briefs|shorts|suit|sarong)/.test(k)); if (w.length) throw new Error(`legs: false, so nobody can wear ${w.join(', ')}. Leave them out`); }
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
function weights(p, bones, rest, B) { // fingers come later: only the bones of `rest` compete here
  const n = p.mesh.pos.length / 3, at = k => bones.findIndex(b => b.name === k), rigid = k => ({ joints: Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : typeof k === 'function' ? at(k(3 * (i / 4))) : at(k)), weights: Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : 1) });
  if (p.limb) return LIMBS.skin(p.limb.g, bones, p.limb.t);
  if (p.follow && p.follow !== 'body') { if (at(p.follow) < 0) throw new Error(`no bone "${p.follow}". Bones: ${bones.map(b => b.name).join(', ')}`); return rigid(p.follow); }
  if (/face|rim|eyes|hair|shine|accessory/.test(p.name)) return rigid('head');
  if (/bow|brooch|gem|collar|clasp/.test(p.name)) return rigid('chest'); if (/belt|buckle|pouch/.test(p.name)) return rigid('hips'); if (p.name === 'pauldron') return rigid('upperarm.L');
  if (p.name === 'soles') return rigid(i => p.mesh.pos[i] > 0 ? 'foot.L' : 'foot.R');
  const whole = p.follow === 'body' || /^(bare|suit)$/.test(p.name), arms = whole || /jacket|sleeves|hands|gloves|bikini/.test(p.name), legs = whole || /legs|feet|boots|skirt|tails|apron|cape|briefs|shorts/.test(p.name);
  return K.autoWeights(p.mesh, rest, { power: 5, mask: (b, x, y, z) => {
    const e = /skirt|tails|apron|cape|jacket/.test(p.name) ? .28 : .05, s = b.name.endsWith('.L') ? smooth(-e, e, x) : b.name.endsWith('.R') ? smooth(e, -e, x) : 1; // hanging cloth blends softly between the legs
    if (/upperarm|forearm|hand/.test(b.name)) return arms ? s * smooth(B.sh[0] * .55, B.sh[0] * .95, abs(x)) * (whole || /jacket|sleeves|bikini/.test(p.name) ? smooth(-.12, .03, B.torso(x, y, z) - B.armF(x, y, z)) : 1) : 0;
    if (/thigh|shin|foot/.test(b.name)) return legs ? s * (/skirt|tails|apron|cape/.test(p.name) ? b.name.startsWith('shin') ? 0 : p.name === 'apron' ? .9 : .55 : 1) : 0;
    if (b.name === 'head') return p.name === 'neck' ? smooth(6.0, 6.2, y) : 0;
    if (/hands|gloves/.test(p.name)) return 0;
    return arms && B.along(x, y, z) > .5 && B.armF(x, y, z) < B.torso(x, y, z) ? 0 : 1; } });
}
module.exports = { figure, makeBody, printed, SPOTS, WEAR, ACCESSORY, cloth, panel, band, lathe, ITEMS, options: k => used(WEAR[k], 'c'), TOP, FACE };
