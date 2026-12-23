/* Worked examples of harder things for a scene, placed by name: actors: [{ prop: 'palm', at: [-3, .5], turn: 20, scale: .8, colors: ['#..'] }].
 * Names and default colors: node build.mjs --help. Not a catalog: simple objects are built in the project and used as `model`.
 * Every entry is a short recipe from ../../scripts/sdfkit.js and ../parts.js, so it is also a worked example: copy it, change it, add your own.
 * Meters, +y up, +z front (toward the camera), origin on the ground. actor: options of the scene that this thing always needs. far: background, drawn without light. */
const K = require('../../scripts/sdfkit.js'), { solid } = require('../parts.js');
const { sin, cos, PI, max, min, abs, hypot, floor } = Math, { rgb, mix, smooth, sheet, thicken, merge, norm, add } = K;

// turn around y, lean around x, then move
const put = (m, at = [0, 0, 0], turn = 0, lean = 0) => { const c = cos(turn), s = sin(turn), k = cos(lean), l = sin(lean), f = (A, t) => { const r = []; for (let i = 0; i < A.length; i += 3) { let [x, y, z] = [A[i], A[i + 1], A[i + 2]]; [y, z] = [y * k - z * l, y * l + z * k]; [x, z] = [x * c + z * s, -x * s + z * c]; r.push(x + (t ? at[0] : 0), y + (t ? at[1] : 0), z + (t ? at[2] : 0)); } return r; }; return { ...m, pos: f(m.pos, 1), nor: f(m.nor, 0) }; };
const shapes = parts => solid({ parts }).map(([m]) => m), rod = (points, r, color, N = 8) => K.tube(points, { w: r, th: r, N, M: 7, out: () => [0, .6, .8], color: rgb(color) }), dark = (c, k) => rgb(c).map(v => v * k);
const flip = m => ({ ...m, idx: m.idx.flatMap((v, i, A) => i % 3 ? [] : [A[i], A[i + 2], A[i + 1]]), nor: m.nor.map(v => -v) });
const petals = (r, t = 0) => (x, y) => { const a = Math.atan2(y, x) + t, k = abs(cos(a * 2.5)); return hypot(x, y) - r * (.5 + .5 * k ** .55); };
// three flat tones instead of light, for things far away
const tones = (m, C, d = norm([.5, .75, .6])) => { const c = C.map(rgb), on = (a, x, y, z) => a - (x * d[0] + y * d[1] + z * d[2]); let o = { ...m, col: m.pos.map((_, i) => c[2][i % 3]) }; o = K.paint(o, (x, y, z, a, b, e) => on(.05, a, b, e), c[1]); return K.paint(o, (x, y, z, a, b, e) => on(.5, a, b, e), c[0]); };

const PROPS = {
  // ---------- beach
  palm: { colors: ['#4fa552', '#a57a4e', '#7a4f2c'], line: .012, actor: { sway: { amount: .1 } }, make: (leaf, bark, nut) => {
    const path = K.curve([[0, -.3, 0], [.12, 1.1, 0], [.5, 2.5, .05], [1.12, 3.75, .1], [1.75, 4.6, .1]]), list = [], top = path(1), n = 26;
    for (let i = 0; i < n; i++) { const r = mix(.2, .115, i / n) * (i < 2 ? 1.25 - .1 * i : 1); list.push(K.tube([path(i / n), path(min(1, (i + 1.12) / n))], { w: r, th: r, out: () => [0, 0, 1], N: 2, M: 12, shape: t => mix(.92, 1.1, t), color: dark(bark, i % 2 ? 1 : .9) })); }
    const frond = (az, len, lift, droop, k) => { const o = [cos(az), 0, sin(az)], s = [-sin(az), 0, cos(az)], rib = v => add(add(top, o, len * (v - .22 * v ** 3)), [0, 1, 0], len * (lift * v - droop * v * v)); // a folded leaf, cut into leaflets
      for (const side of [1, -1]) list.push(thicken(sheet((u, v) => { const e = side > 0 ? u : 1 - u, f = (v * 11) % 1, w = .46 * sin(PI * min(1, .06 + v * .94) ** .62) ** .8 * (1 - .62 * f * smooth(.02, .1, v)); return add(add(rib(min(1, v + .1 * e * (1 - v))), s, side * w * e), [0, 1, 0], -w * e * (.55 + .5 * v)); }, 3, 44, dark(leaf, side > 0 ? k : k * .87)), .014));
      list.push(K.tube([0, .3, .6, .95].map(rib), { w: .03, th: .03, out: () => [0, 1, 0], N: 12, M: 6, shape: t => 1 - .8 * t, color: rgb('#b9c75a') })); };
    for (let i = 0; i < 9; i++) frond(i * 2 * PI / 9 + .2 * sin(i * 5), 2.25 + .25 * sin(i * 3.1), .5 + .12 * sin(i * 2.3), .82 + .14 * cos(i * 1.7), [1, 1.15, .9][i % 3]); for (let i = 0; i < 4; i++) frond(i * PI / 2 + .5, 1.7, .95, .75, [1.15, .9, 1][i % 3]);
    for (const d of [[.16, -.14, .12], [-.12, -.17, .14], [.05, -.18, -.16], [.2, -.2, -.05]]) list.push(shapes([{ shape: 'ball', size: [.25, .27, .25], at: add(top, d), color: nut }])[0]); return list; } },
  umbrella: { colors: ['#ff6a50', '#fff1cf', '#d9a866', '#ffc24a'], make: (a, b, wood, knob) => { // eight gores with a short valance
    const list = [], R = 1.35, h = 2.15, n = 8; for (let i = 0; i < n; i++) { const a0 = i / n * 2 * PI, a1 = (i + 1) / n * 2 * PI, f = (u, v) => { const q = mix(a0, a1, u), sag = sin(PI * u), k = min(1, v / .88), r = R * k * (1 - .035 * sag * k); return [sin(q) * r, h - .62 * k ** 1.7 - .03 * sag * k - (v > .88 ? (v - .88) / .12 * (.1 + .05 * sag) : 0), cos(q) * r]; }; list.push(thicken(sheet((u, v) => f(u, 1 - v), 6, 14, rgb(i % 2 ? b : a)), .014, { lining: dark(i % 2 ? b : a, .85) })); list.push(rod([[0, h - .22, 0], [sin(a0) * R * .55, h - .28, cos(a0) * R * .55], [sin(a0) * R * .96, h - .62, cos(a0) * R * .96]], .009, '#c9b48a')); }
    return [...list, rod([[0, -.35, 0], [0, h + .1, 0]], .024, wood, 2), ...shapes([{ shape: 'ball', size: [.09, .11, .09], at: [0, h + .12, 0], color: knob }])].map(m => put(m, [0, 0, 0], .5, .16)); } },
  surfboard: { colors: ['#fff4dc', '#ff6a50', '#ffc24a', '#1fa9a3'], line: .008, make: (base, a, b, c) => { // stands in the sand, deck to the front
    const H = 2.05, half = y => .285 * max(0, sin(PI * clamp1((y + .28) / (H + .28)) ** .92)) ** .62, F = (x, y, z) => { const w = half(y); return max(hypot(max(0, abs(x) - w + .035), z - .1 * (y / H) ** 4) - .038, abs(x) - w); }, s = (y, x) => y - .55 * x;
    let m = K.surfaceNets(F, { lo: [-.36, -.3, -.1], hi: [.36, H + .05, .24], h: .02, color: () => rgb(base) }); for (const [y, w, k] of [[1.18, .13, a], [.95, .045, b], [1.4, .035, c]]) m = K.paint(m, (x, q) => abs(s(q, x) - y) - w, rgb(k)); m = K.paint(m, (x, y) => s(y, -x) - .28, rgb(c));
    const lay = (f, k, lift, lo, hi) => K.decal(F, f, { lo, hi, h: .008, lift, color: rgb(k) }), q = .12; return [K.simplify(m, { tol: .0025 }), lay((x, y) => max(abs(x) - .006, abs(y - .94) - .92), '#c9a06a', .002, [-.02, 0], [.02, 1.9]), lay((x, y) => petals(.105, .3)(x, y - 1.72), a, .003, [-q, 1.72 - q], [q, 1.72 + q]), lay((x, y) => hypot(x, y - 1.72) - .024, b, .005, [-.04, 1.68], [.04, 1.76])]; } },
  sailboat: { colors: ['#fffaf0', '#ff6a50', '#ffc24a'], line: .025, actor: { floats: true, y: -.25 }, make: (hull, keel, jib) => { const F = (x, y, z) => { const w = .85 * max(.02, 1 - (abs(z + .3) / 2.9) ** 2.4) ** .6; return max(hypot(x / w, y - .75) - 1, y - .75 - .05 * z) * .5; }; let m = K.surfaceNets(F, { lo: [-1, -.5, -3.3], hi: [1, 1.1, 2.8], h: .09, color: () => rgb(hull) }); m = K.simplify(K.paint(m, (x, y) => y - .28, rgb(keel)), { tol: .012 });
    const sail = (P, c, bulge) => thicken(sheet((u, v) => { const a = add(P[0].map(q => q * (1 - v)), P[2], v), b = add(P[1].map(q => q * (1 - v)), P[2], v), p = [0, 1, 2].map(i => mix(a[i], b[i], u)); p[0] += bulge * sin(PI * u) * (1 - v); return p; }, 8, 10, rgb(c)), .03);
    return [m, rod([[0, .5, .3], [0, 6.6, .3]], .05, '#a5713f', 2), rod([[0, 1.35, .3], [0, 1.3, -2.5]], .04, '#a5713f', 2), sail([[0, 1.45, .2], [0, 1.45, -2.45], [0, 6.4, .2]], '#fffdf5', .3), sail([[0, 1, 2.5], [0, 1.2, .5], [0, 5.7, .42]], jib, .22)]; } },
  // ---------- background, far behind the scene (z -20 and more)
  clouds: { colors: ['#ffffff', '#e4f1fb', '#bfdcf2'], far: true, make: (...c) => [[-95, 4, -250, 1.75, 11, 1], [120, 3, -260, 1.25, 77, 1.3], [-10, 5, -300, .8, 5, 1.6]].map(([X, Y, Z, k, seed, wide]) => { let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647, B = []; for (let i = 0; i < 26; i++) { const t = r() * 2 - 1, h = (1 - abs(t) ** 1.4) * r(); B.push([t * 26 * wide, 3 + h * 24, (r() - .5) * 9, 4.5 + 5 * r() * (1 - .5 * abs(t))]); }
    const F = (x, y, z) => { let d = 1e9; for (const [a, b, e, q] of B) d = K.uni(d, hypot(x - a, y - b, z - e) - q, .7); return K.int(d, -y, 1.2); }; return K.place(tones(K.surfaceNets(F, { lo: [-38 * wide, -1, -16], hi: [38 * wide, 40, 16], h: 1.15, color: () => [1, 1, 1] }), c), k, [X, Y, Z]); }) },
  island: { colors: ['#7cc08d', '#5aa583', '#468f7e', '#f3e3b4'], far: true, make: (a, b, c, sand) => { const hills = [[0, 0, 15, 12], [15, 3, 11, 7.5], [-14, 2, 10, 6]], H = (x, z) => { let y = -1.2; for (const [p, q, r, h] of hills) y = max(y, h * max(0, 1 - (hypot(x - p, z - q) / r) ** 2) - 1.2 + .5 * sin(x * .9 + z) * smooth(r, r * .5, hypot(x - p, z - q))); return y; }; return [K.place(K.paint(tones(sheet((u, v) => { const x = (u - .5) * 60, z = (.5 - v) * 36; return [x, H(x, z), z]; }, 70, 44), [a, b, c]), (x, y) => y - .55, rgb(sand)), 1, [-7, 0, -150])]; } },
  gulls: { colors: ['#ffffff', '#59636e'], far: true, make: (white, tip) => [[-1.2, 6.9, -17, .62, -1.1, 1], [-.2, 7.7, -21, .6, -1.3, .3], [6.4, 8.6, -21, .6, .9, .8]].flatMap(([x, y, z, k, a, f]) => [...[1, -1].map(s => put(K.place(thicken(sheet((u, v) => { const t = s > 0 ? u : 1 - u; return [s * t * 1.05, f * sin(t * PI * .8) * .42 - .12 * t * t, (v - .5) * -.36 * (1 - .85 * t) + .22 * t * t]; }, 8, 2, u => rgb((s > 0 ? u : 1 - u) > .84 ? tip : white)), .03), k, [0, 0, 0]), [x, y, z], a)), put(shapes([{ shape: 'ball', size: [.24 * k, .22 * k, .85 * k], color: white }])[0], [x, y, z], a)]) },
};
function clamp1(v) { return max(0, min(1, v)); }

// one thing as the bytes of a .glb
function prop(name, colors = []) {
  const p = PROPS[name]; if (!p) throw new Error(`prop "${name}" does not exist. Available: ${Object.keys(PROPS).join(', ')}. Anything else: build a .glb (machine, creature, building-kit) and use model`);
  const list = p.make(...p.colors.map((c, i) => colors[i] || c)), ink = c => c.map((v, i) => v * [.42, .34, .4][i]);
  return K.toGLB([{ name: 'solid', mesh: merge(list), material: p.far ? { unlit: true } : { roughness: .85 } }, ...(p.far ? [] : [{ name: 'outline', mesh: merge(list.map(m => K.outline(m, p.line || .006, ink))), material: { unlit: true } }])]);
}
module.exports = { PROPS, prop };
