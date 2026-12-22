#!/usr/bin/env node
/* Short recipes for sdfkit.js, all in one runnable file: node cookbook.mjs cookbook.glb && node ../scripts/preview.mjs cookbook.glb cookbook.png --style toon --views front,q,back
 * Every recipe stands in its own spot. Copy the function you need and change the numbers. Unit here: 1 = one head height.
 *
 * Mistakes that cost the most time:
 *  - A field returns a distance: negative inside, positive outside. Join with uni(a, b, softness) or Math.min. Math.max keeps only the overlap: left and right leg joined with max give NOTHING.
 *  - surfaceNets(field, { lo, hi, h }) takes an object. lo and hi must enclose the whole part with a little air, or it gets cut open. h: about a third of the thinnest part.
 *  - tube(points, { out }) needs an outward direction that is not parallel to the path. A lock hanging down: out points away from the head, never up or down.
 *  - Two parts that should be joined must overlap by about .02. Touching or nearly touching looks broken in motion.
 *  - Never use a box for cloth, hair, limbs or shoes. */
import { writeFileSync } from 'node:fs';
import K from '../scripts/sdfkit.js';
const { cap, ell, uni, sub, loft, rgb, S2, sheet, thicken, tube, norm, mix, smooth } = K, { sin, cos, PI, abs, max, min, hypot } = Math;

// 1. Limb: a tapered shape from rings (t along the axis, half width w, front f, back k). Offset axis points give a natural bend. Mirror for the other side
function limb() {
  const f = loft({ a: [.22, 1.9, 0], b: [.2, .15, -.06], side: [-1, 0, 0], rings: [{ t: 0, w: .19, f: .19, k: .2 }, { t: .4, w: .15, f: .16, k: .15 }, { t: .5, w: .12, f: .14, k: .12 }, { t: .66, w: .125, f: .1, k: .17 }, { t: 1, w: .07, f: .07, k: .08 }] });
  const one = K.simplify(K.surfaceNets(f, { lo: [-.05, 0, -.35], hi: [.5, 2.15, .3], h: .03, color: () => rgb('#e8b491') }), { tol: .003, sdf: f }); // sdf keeps the shading smooth
  return K.merge([one, K.mirrorX(one)]);
}

// 2. Garment: the body field made thicker, cut along a line, painted at the edge, given real thickness. keep(x, y, z) >= 0 stays
function garment() {
  const body = (x, y, z) => uni(ell(x, y, z, 0, 1.3, 0, .42, .5, .28), ell(x, y, z, 0, .6, 0, .4, .4, .3), .2), f = (x, y, z) => body(x, y, z) - .04;
  const keep = (x, y, z) => min(y - .5, 1.55 - y + .3 * abs(x), z > 0 ? abs(x) - .06 - .12 * (y - .5) : 1), c = rgb('#3a5a8c'); // hem, neckline, front opening
  let m = K.simplify(K.trim(K.surfaceNets(f, { lo: [-.6, .1, -.5], hi: [.6, 2, .5], h: .035, color: () => c }), keep), { tol: .004, sdf: f });
  m = K.paint(m, (x, y, z) => keep(x, y, z) - .04, rgb('#e2b04a')); // negative = painted: a band along every cut
  return K.merge([K.simplify(K.surfaceNets(body, { lo: [-.6, .1, -.5], hi: [.6, 2, .5], h: .04, color: () => rgb('#f0e8da') }), { tol: .004, sdf: body }), thicken(m, .025, { lining: rgb('#c9583a') })]);
}

// 3. Hanging cloth (skirt, cape, apron, flag): a grid from (u, v) to a point. u runs so that the OUTSIDE is dP/du x dP/dv: seen from outside, u goes left to right and v goes down would be INSIDE out, so u goes right to left
function skirt() {
  const n = 14, f = (u, v) => { const a = -u * 2 * PI, pleat = .11 * (abs(((u * n) % 1) - .5) * 2 - .5) * (.3 + v), r = mix(.3, .68, v ** .8) + pleat; return [sin(a) * r, mix(1.6, .5, v), cos(a) * r * .85]; };
  return thicken(sheet(f, n * 4, 10, (u, v) => rgb(v > .88 ? '#e2b04a' : '#5b3a7a')), .02, { lining: rgb('#c04a8a') });
}

// 4. Hair: a dark cap plus big locks. Each lock: flat section with a ridge, narrow root, full belly, long point, lying OUTSIDE the skull. A ponytail is 7 to 9 locks around a center line, not one strip
const RIDGE = [[1, 0], [.62, .5], [0, 1], [-.62, .5], [-1, 0], [0, -.55]], LOCK = t => t < .4 ? mix(.5, 1, smooth(0, .4, t)) : 1 - ((t - .4) / .6) ** 1.75;
function hair() {
  const o = [0, 1.4, 0], skull = (x, y, z) => ell(x, y, z, ...o, .36, .42, .4), out = p => [p[0], .15, p[2] + .02], parts = [], col = i => rgb('#b5452c').map(v => v * (.94 + .12 * K.hash(i)));
  parts.push(K.surfaceNets(skull, { lo: [-.5, .9, -.5], hi: [.5, 1.9, .5], h: .04, color: (x, y, z) => rgb(z > .12 && y < 1.6 ? '#ffe0cc' : '#7a2c20') }));
  for (let i = 0; i < 6; i++) { const a = mix(-.95, .95, i / 5); parts.push(tube([[.05 * a, 1.84, .02], [sin(a) * .3, 1.74, cos(a) * .33], [sin(a) * .42, 1.52, cos(a) * .46], [sin(a) * .4, 1.3 - .06 * (i % 2), cos(a) * .45]], { w: .13, th: .04, out, section: RIDGE, shape: LOCK, color: col(i) })); } // bangs: unequal ends
  for (let i = 0; i < 11; i++) { const a = mix(1.2, 2 * PI - 1.2, i / 10); parts.push(tube([[sin(a) * .35, 1.2, cos(a) * .37], [sin(a) * .42, 1.45, cos(a) * .44], [sin(a) * .26, 1.76, cos(a) * .32 - .1], [0, 1.74, -.42]], { w: .13, th: .045, out, section: RIDGE, shape: LOCK, color: col(i + 9) })); } // combed back to the tie
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, s = cos(a), d = sin(a), L = 1.0 + .2 * K.hash(i, 3); parts.push(tube([[0, 1.74, -.42], [s * .06, 1.8, -.55 + d * .05], [s * .17, 1.72 - .3 * L, -.68 + d * .12], [s * .17, 1.72 - .65 * L, -.64 + d * .12], [s * .06, 1.72 - L, -.56 + d * .06]], { w: .11, th: .07, out: p => [s, 0, d - .3], section: RIDGE, shape: LOCK, color: col(i + 20) })); }
  return K.merge(parts);
}

// 5. Drawn eye on a curved face: flat 2D shapes projected onto the surface, each a little higher. at(x, y) gives the ray: start in front (z = 2), look back (-z)
function eyes() {
  const face = (x, y, z) => ell(x, y, z, 0, 1.2, 0, .36, .45, .36), parts = [K.surfaceNets(face, { lo: [-.5, .7, -.5], hi: [.5, 1.7, .5], h: .03, color: () => rgb('#ffe0cc') })];
  for (const s of [1, -1]) { const X = s * .15, Y = 1.12, put = (f, c, lift) => parts.push(K.decal(face, f, { lo: [X - .16, Y - .16], hi: [X + .16, Y + .18], h: .008, lift, color: c }));
    const open = S2.ellipse(X, Y, .085, .1); put(open, [.96, .96, .98], .004); put(S2.all(S2.ellipse(X, Y, .056, .085), open), (x, y) => K.lerp3(rgb('#7fd0e8'), rgb('#1f3f7a'), smooth(Y - .06, Y + .07, y)), .007); // iris light below, dark above
    put(S2.ellipse(X, Y, .022, .036), rgb('#10142a'), .010); put(S2.circle(X - .025, Y + .035, .018), [1, 1, 1], .013); // highlight on the same side in both eyes
    put(S2.stroke([[X - s * .085, Y + .04], [X - s * .03, Y + .1], [X + s * .04, Y + .1], [X + s * .1, Y + .035]], .016, t => .4 + .6 * t), rgb('#3a1c1c'), .016); } // lash thicker outside
  return K.merge(parts);
}

// 6. Strap that really lies on the surface: walk every point onto field = lift
function strap() {
  const f = (x, y, z) => ell(x, y, z, 0, 1.2, 0, .45, .6, .3), g = p => { const e = .004, d = f(...p); return norm([f(p[0] + e, p[1], p[2]) - d, f(p[0], p[1] + e, p[2]) - d, f(p[0], p[1], p[2] + e) - d]); };
  const c = K.curve([[-.3, 1.7, .1], [-.1, 1.4, .3], [.15, 1.0, .3], [.4, .8, .1]]), pts = Array.from({ length: 21 }, (_, i) => { let p = c(i / 20); for (let k = 0; k < 6; k++) p = K.add(p, g(p), .015 - f(...p)); return p; });
  return K.merge([K.surfaceNets(f, { lo: [-.6, .5, -.5], hi: [.6, 1.95, .5], h: .04, color: () => rgb('#4f8f86') }), tube(pts, { w: .05, th: .015, out: g, N: 40, section: [[1, -1], [1, .4], [.86, 1], [-.86, 1], [-1, .4], [-1, -1]], color: rgb('#6b4432') })]);
}

// Export: name + mesh + material. Add skin and bones for a skeleton: see K.autoWeights in anime-figure/figure.js. Contour: K.outline(mesh, .008), unlit
const items = { limb, garment, skirt, hair, eyes, strap }, parts = [], line = [];
Object.entries(items).forEach(([name, make], i) => { const m = K.place(make(), 1, [(i - 2.5) * 1.35, 0, 0]); parts.push({ name, mesh: m, material: { roughness: .8 } }); line.push(K.outline(m, .008, c => c.map(v => v * .35))); });
parts.push({ name: 'outline', mesh: K.merge(line), material: { unlit: true } });
writeFileSync(process.argv[2] || 'cookbook.glb', K.toGLB(parts, { scale: .23 })); console.log(parts.map(p => p.name + ' ' + K.stats(p.mesh).tris).join(', '));
