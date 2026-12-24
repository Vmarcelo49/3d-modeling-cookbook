/* Moving faces: every piece of the head gets shape keys (morph targets), named as in the VRM standard, so engines and avatar tools know them.
 *   eyes: blink blinkLeft blinkRight    feelings: happy angry sad relaxed surprised    speech: aa ih ou ee oh    look: lookUp lookDown lookLeft lookRight
 * A key at .5 is half the expression; keys of different groups add up. The closed eye is a real lid of skin that slides over the eye, the mouth is drawn in layers that lie on one line while it is shut.
 * A new expression: one entry in FEEL (lids, brows, mouth, jaw). Local coordinates as in head.js: eye center or middle of the mouth is 0, +x outward, head = 1 high. */
const K = require('../../scripts/sdfkit.js'), { clamp, mix, smooth, curve, sheet, lerp3 } = K, { abs, sin, PI, max, min } = Math;

// mouth: upper edge, lower edge; the corners are shared. x is mirrored: half of the points from the corner to the middle
const M = (corner, up, low) => { const f = l => [corner, ...l, ...l.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [-corner[0], corner[1]]]; return { top: f(up), low: f(low) }; };
const shut = (corner, l) => M(corner, l, l);
const REST = { // the mouth the face is built with
  calm: shut([-.047, .0005], [[-.02, -.0005], [0, .001]]), smile: shut([-.062, .012], [[-.03, -.001], [0, -.003]]), frown: shut([-.056, -.012], [[-.028, .001], [0, .004]]),
  smirk: { top: [[-.05, -.001], [-.02, -.003], [0, -.002], [.04, .004], [.064, .016]] }, open: M([-.06, .014], [[-.02, .008], [0, .008]], [[-.036, -.026], [0, -.038]]) };
REST.smirk.low = REST.smirk.top;
const MOUTH = {
  aa: M([-.044, .003], [[-.024, .014], [0, .016]], [[-.032, -.044], [0, -.06]]), ih: M([-.05, .006], [[-.026, .008], [0, .008]], [[-.03, -.016], [0, -.02]]), ou: M([-.02, -.005], [[-.012, .007], [0, .011]], [[-.012, -.019], [0, -.024]]),
  ee: M([-.062, .01], [[-.034, .009], [0, .008]], [[-.042, -.013], [0, -.018]]), oh: M([-.029, -.01], [[-.018, .008], [0, .014]], [[-.018, -.036], [0, -.044]]),
  happy: M([-.066, .018], [[-.03, .009], [0, .007]], [[-.042, -.017], [0, -.032]]), angry: shut([-.046, -.015], [[-.022, .002], [0, .005]]), sad: shut([-.038, -.012], [[-.017, .001], [0, .004]]),
  relaxed: shut([-.056, .01], [[-.028, -.001], [0, -.004]]), surprised: M([-.022, -.01], [[-.013, .006], [0, .011]], [[-.013, -.028], [0, -.034]]) };
/* up, low: edges of the lids. (t: 0 inner to 1 outer corner, u: upper edge, l: lower edge, h: height of the eye, a, b: height of the corners) -> new height
 * brow: how much inner and outer end rise. jaw: how far the chin drops. iris: size. teeth, tongue: drawn in the open mouth */
const lid = k => (t, u, l) => mix(u, l, k), rise = k => (t, u, l) => mix(l, u, k), arc = (t, u, l, h, a, b) => mix(a, b, t) + (.044 * sin(PI * t) ** .8 - .016) * h; // closed and bent upward: a laughing eye
const FEEL = {
  blink: { up: lid(.86), low: rise(.14), brow: [-.004, -.002] }, blinkLeft: { up: lid(.86), low: rise(.14), side: 1 }, blinkRight: { up: lid(.86), low: rise(.14), side: -1 },
  happy: { up: arc, low: arc, brow: [.01, .014], mouth: 'happy', teeth: 1, tongue: 1, jaw: .35 },
  angry: { up: (t, u, l, h) => max(u - (.034 * (1 - t) + .004) * h * sin(PI * clamp(t * .8 + .2)), mix(l, u, .3)), low: rise(.1), brow: [-.05, .026], in: .01, mouth: 'angry' },
  sad: { up: (t, u, l, h) => max(u - .03 * t * h * sin(PI * clamp(t * .8)), mix(l, u, .35)), low: rise(.06), brow: [.034, -.012], mouth: 'sad' },
  relaxed: { up: lid(.42), low: rise(.1), brow: [.006, -.004], mouth: 'relaxed' },
  surprised: { up: (t, u, l, h) => u + .015 * h * sin(PI * t) ** .7, low: (t, u, l, h) => l - .008 * h * sin(PI * t) ** .7, brow: [.034, .032], iris: .84, mouth: 'surprised', jaw: .45 },
  aa: { mouth: 'aa', jaw: 1, teeth: 1, tongue: 1 }, ih: { mouth: 'ih', jaw: .25, teeth: 1 }, ou: { mouth: 'ou', jaw: .2 }, ee: { mouth: 'ee', jaw: .15, teeth: 1 }, oh: { mouth: 'oh', jaw: .7, tongue: 1 },
  lookUp: { look: [0, .017], up: (t, u, l, h) => u + .004 * h * sin(PI * t) }, lookDown: { look: [0, -.02], up: lid(.16) }, lookLeft: { look: [.022, 0] }, lookRight: { look: [-.022, 0] },
};
const NAMES = Object.keys(FEEL);

// height of a surface over the front of the face, looked up in a grid
function relief(sdf) {
  const h = .005, X = 76, Y = 170, y0 = -.6, z = new Float64Array((X + 1) * (Y + 1)); for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { let q = .55; for (let k = 0; k < 70 && q > -.3; k++) { const v = sdf(i * h, y0 + j * h, q); if (v < 1e-4) break; q -= v * .8; } z[i + j * (X + 1)] = q; }
  return (x, y) => { const a = clamp(abs(x) / h, 0, X - .001), b = clamp((y - y0) / h, 0, Y - .001), i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, v = (p, q) => z[p + q * (X + 1)]; return mix(mix(v(i, j), v(i + 1, j), f), mix(v(i, j + 1), v(i + 1, j + 1), f), g); };
}
// y over x of a lid edge
function edge(pts) { const c = curve(pts.map(p => [...p, 0])), n = 60, l = Array.from({ length: n + 1 }, (_, i) => c(i / n)); return x => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i <= n; i++) if (x <= l[i][0]) return mix(l[i - 1][1], l[i][1], (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0] || 1)); return l[n][1]; }; }

/* face: skin mesh, rim: mesh, pieces: [{ mesh, kind, s }] drawn on the eyes. Adds the lids and the mouth, returns everything with shape keys */
function moving(H, { face, rim, pieces, mouth = 'calm', skin, tint = c => c, warm, near, bend, line }) {
  const { F, eye } = H, zs = relief(H.sdf), zb = relief(H.base), up = edge(eye.up), low = edge(eye.low), x0 = eye.up[0][0], x1 = eye.up[eye.up.length - 1][0], T = x => clamp((x - x0) / (x1 - x0)), hh = F.eyeH, my = F.mouthY, mw = F.mouthW;
  const shift = (f, which, x) => { const e = f[which]; if (!e) return 0; const u = up(x), l = low(x); return e(T(x), u, l, hh, eye.up[0][1], eye.up[eye.up.length - 1][1]) - (which === 'up' ? u : l); }, sides = f => f.side ? [f.side] : [1, -1];
  const jaw = (f, y, z) => f.jaw ? f.jaw * smooth(my + .015, my - .06, y) * smooth(-.05, .15, z) : 0, DROP = [-.032, -.012];
  // z just in front of all layers of the eye, on the skin where there is skin
  const front = (x, y) => max(zs(x, y), zb(x, y) - .011 + near(x - F.eyeX) * .9);
  const keyed = (mesh, fn) => { const morph = {}; for (const n of NAMES) { const f = FEEL[n], d = new Float32Array(mesh.pos.length); let any = false; for (let i = 0; i < d.length; i += 3) { const v = fn(f, mesh.pos[i], mesh.pos[i + 1], mesh.pos[i + 2], i / 3); if (v) { d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; any = true; } } if (any) morph[n] = d; } return { ...mesh, morph }; };
  // how the skin itself moves: edges of the lids when the eye widens, chin when the mouth opens
  const flesh = (f, x, y, z) => { if (z < -.05) return null; let dx = 0, dy = 0, dz = 0; const s = x > 0 ? 1 : -1, X = abs(x) - F.eyeX, Y = y - F.eyeY;
    if (z > .1 && X > x0 - .03 && X < x1 + .03 && abs(Y) < .17 && sides(f).includes(s)) { const win = smooth(x0 - .03, x0, X) * smooth(x1 + .03, x1, X), a = max(0, shift(f, 'up', X)), b = min(0, shift(f, 'low', X)), mid = (up(X) + low(X)) / 2; dy = win * (Y > mid ? a * smooth(.07, 0, Y - up(X)) : b * smooth(.06, 0, low(X) - Y)); if (dy) dz = zs(x, y + dy) - zs(x, y); }
    const j = jaw(f, y, z); if (j) { dy += DROP[0] * j; dz += DROP[1] * j; } return dy || dz ? [dx, dy, dz] : null; };
  const skinned = m => keyed(m, flesh), wallOf = m => keyed(m, (f, x, y, z) => { const s = x > 0 ? 1 : -1; if (!sides(f).includes(s)) return null; const X = abs(x) - F.eyeX, Y = y - F.eyeY, hi = abs(Y - up(X)) < abs(Y - low(X)), d = hi ? max(0, shift(f, 'up', X)) : min(0, shift(f, 'low', X)); return d ? [0, d, zs(x, y + d) - zs(x, y)] : null; });

  const drawn = pieces.map(({ mesh, kind, s, at }) => keyed(mesh, (f, x, y, z) => { if (!sides(f).includes(s)) return null; const X = s * x - F.eyeX, Y = y - F.eyeY; let nx = x, ny = y;
    if (kind === 'iris') { if (!f.look && !f.iris) return null; const k = f.iris || 1, c = .004; nx = s * (F.eyeX + c + (X - c) * k) + (f.look ? f.look[0] : 0); ny = F.eyeY - .002 + (Y + .002) * k + (f.look ? f.look[1] * hh : 0); return [nx - x, ny - y, zb(nx, ny) + near(s * nx - F.eyeX) - zb(x, y) - near(X)]; }
    if (kind === 'shade') { ny += shift(f, 'up', X); return ny === y ? null : [0, ny - y, zb(x, ny) - zb(x, y)]; }
    if (kind === 'flick') { ny += shift(f, 'up', at); return ny === y ? null : [0, ny - y, front(x, ny) - zs(x, y)]; } // points of the lash keep their shape
    if (kind === 'lash' || kind === 'crease') { const d = shift(f, 'up', X); ny += kind === 'lash' || d > 0 ? d : d * .3; return ny === y ? null : [0, ny - y, front(x, ny) - zs(x, y)]; }
    if (kind === 'lower') { ny += shift(f, 'low', X); return ny === y ? null : [0, ny - y, front(x, ny) - zs(x, y)]; }
    if (kind === 'brow') { if (!f.brow) return null; const t = clamp((X + .088) / .202); ny += mix(f.brow[0], f.brow[1], t); nx -= s * (f.in || 0) * (1 - t); return [nx - x, ny - y, zs(nx, ny) - zs(x, y)]; }
    return null; }));

  // lids: folded away at the edge of the eye, drawn over it by the key
  const lids = []; for (const s of [1, -1]) for (const which of ['up', 'low']) { const E = which === 'up' ? up : low, nu = 28, nv = 5, X = u => mix(x0, x1, u), at = (u, v) => { const x = s * (F.eyeX + X(s > 0 === (which === 'low') ? u : 1 - u)); return x; };
    const m = sheet((u, v) => { const x = at(u, v), y = F.eyeY + E(s * x - F.eyeX); return [x, y, zs(x, y) - .0015]; }, nu, nv, skin), n = nu + 1;
    const shut = m.pos.slice(); for (let i = 0; i < shut.length; i += 3) { shut[i + 1] += shift(FEEL[which === 'up' ? 'blink' : 'happy'], which, s * shut[i] - F.eyeX) * Math.floor(i / 3 / n) / nv; shut[i + 2] = front(shut[i], shut[i + 1]); } // color and light as on the closed eye
    m.col = shut.flatMap((_, i) => i % 3 ? [] : tint(skin, shut[i], shut[i + 1], shut[i + 2])); m.nor = bend(shut); lids.push(keyed(m, (f, x, y, z, i) => { if (!sides(f).includes(s)) return null; const v = Math.floor(i / n) / nv, d = shift(f, which, s * x - F.eyeX); if (!d) return null; const opens = which === 'up' ? d > 0 : d < 0, over = opens || v ? 0 : (which === 'up' ? 1 : -1) * (.004 + .012 * abs(2 * T(s * x - F.eyeX) - 1) ** 4), // the fixed edge laps onto the skin, more in the steep corners: no gap to the white
        ny = y + (opens ? d : d * v) + over; return [0, ny - y, (opens ? zs(x, ny) : v ? mix(zs(x, y), front(x, ny), smooth(0, .3, v)) : zs(x, ny) + .001) - z]; })); }

  // mouth
  const curves = m => ({ top: curve(m.top.map(p => [p[0] * mw, p[1], 0])), low: curve(m.low.map(p => [p[0] * mw, p[1], 0])) }), R0 = curves(REST[mouth]), to = Object.fromEntries(Object.entries(MOUTH).map(([k, v]) => [k, curves(v)])), open0 = mouth === 'open' ? { teeth: 1, tongue: 1 } : {};
  const layer = (place, nu, nv, color, lift) => { const pos = (C, f) => { const l = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y] = place(C, i / nu, j / nv, f), Y = my + y, k = jaw(f, Y, .3); l.push(x, Y, zs(x, Y) + lift + DROP[1] * k); } return l; }, base = pos(R0, open0), m = sheet((u, v) => { const i = Math.round(u * nu) + Math.round(v * nv) * (nu + 1); return base.slice(3 * i, 3 * i + 3); }, nu, nv, color); m.nor = m.pos.map((_, i) => i % 3 === 2 ? 1 : 0); for (let i = 0; i < m.idx.length; i += 3) [m.idx[i], m.idx[i + 1]] = [m.idx[i + 1], m.idx[i]]; // v runs down: face the front
    const morph = {}; for (const n of NAMES) { const f = FEEL[n]; if (!f.mouth) continue; const p = pos(to[f.mouth], f); morph[n] = Float32Array.from(p, (v, i) => v - base[i]); } return { ...m, morph }; };
  const dark = [.52, .15, .2], ink = line, inner = (C, u, v) => { const a = C.top(u), b = C.low(u); return [mix(a[0], b[0], v), mix(a[1], b[1], v)]; };
  const stroke = (which, w) => layer((C, u, v) => { const e = 1e-3, c = C[which], p = c(u), a = c(max(0, u - e)), b = c(min(1, u + e)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, r = w * (.5 + .6 * sin(PI * u)) * (1 - 2 * v); return [p[0] - dy / l * r, p[1] + dx / l * r]; }, 28, 1, ink, .0085);
  const mouthParts = [layer(inner, 28, 5, (u, v) => lerp3(dark.map(q => q * .72), dark, v), .004),
    layer((C, u, v, f) => { const q = mix(.3, .7, u), a = C.top(q), b = C.low(q), k = f.tongue ? .5 * sin(PI * clamp(u, .04, .96)) ** .6 : 0; return [mix(b[0], a[0], k * (1 - v)), mix(b[1], a[1], k * (1 - v))]; }, 16, 3, [.93, .5, .5], .0055),
    layer((C, u, v, f) => { const q = mix(.1, .9, u), a = C.top(q), b = C.low(q), gap = max(0, a[1] - b[1]), d = f.teeth ? min(.0125, gap * .5) : 0; return [a[0], a[1] - d * v]; }, 20, 1, [1, 1, 1], .007),
    stroke('low', .0036), stroke('top', .004)];
  return { face: K.merge([skinned(face), ...lids]), rim: wallOf(rim), drawn, mouth: mouthParts, flesh: m => keyed(m, flesh) };
}

/* clips for use without engine code: a loop with blinks, a loop of speech, and every feeling as a still */
function clips() {
  const still = n => ({ name: 'face|' + n, tracks: [], morphs: { times: [0], values: { [n]: [1] } } }), t = [0, 2.6, 2.67, 2.71, 2.82, 4.4, 4.47, 4.51, 4.62, 4.72, 4.79, 4.83, 4.94, 6.5], b = [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0];
  const say = ['', 'aa', 'ih', 'oh', '', 'ee', 'aa', 'ou', 'ih', '', 'oh', 'aa', 'ee', ''], st = say.map((_, i) => +(i * .13).toFixed(2)), vis = {}; for (const n of ['aa', 'ih', 'ou', 'ee', 'oh']) vis[n] = say.map(s => s === n ? .75 : 0);
  return [{ name: 'face|blink', tracks: [], extras: { loop: true }, morphs: { times: t, values: { blink: b } } }, { name: 'face|talk', tracks: [], extras: { loop: true }, morphs: { times: st, values: vis } }, ...['happy', 'angry', 'sad', 'relaxed', 'surprised'].map(still)];
}
module.exports = { moving, clips, NAMES, FEEL, MOUTH, REST };
