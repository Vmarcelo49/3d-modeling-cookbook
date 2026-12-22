/* Neutral base animals. A character file names one as `species` and overrides what it wants; nested groups are merged.
 * body, neck, tail.path: [z, y, half width, half height up, half height down], from the rump forward / up to the skull / to the tip.
 * legs.path: [x, y, z, half width, half depth front, half depth back] from shoulder or hip to the ankle; `joints` are the indexes where it bends. */
const cat = {
  meters: .3, body: [[-.56, .74, .14, .13, .14], [-.42, .755, .185, .175, .19], [-.12, .74, .18, .165, .19], [.18, .75, .185, .17, .2], [.4, .78, .16, .15, .19]],
  neck: [[.34, .84, .15, .15, .17], [.46, .98, .135, .13, .14], [.53, 1.1, .14, .13, .13]],
  head: { at: [0, 1.17, .58], scale: 1.12, skull: [.265, .22, .225], cheek: true, muzzle: { y: -.075, w: .105, h: .062, len: .235, tip: .07 }, pads: true, blend: .06 },
  legs: {
    front: { path: [[.115, .74, .32, .08, .11, .12], [.115, .5, .28, .07, .08, .08], [.105, .24, .33, .054, .055, .055], [.105, .08, .335, .055, .055, .055]], joints: [0, 1, 2, 3], size: .082 },
    hind: { path: [[.115, .72, -.38, .1, .19, .15], [.125, .48, -.3, .075, .12, .11], [.115, .25, -.5, .05, .055, .055], [.115, .08, -.45, .054, .055, .055]], joints: [0, 1, 2, 3], size: .084 } },
  tail: { path: [[-.6, .78, .06, .06], [-.76, .72, .052, .052], [-.93, .76, .05, .05], [-1.0, .96, .05, .05], [-.94, 1.17, .046, .046], [-.98, 1.3, .035, .035]] },
  eyes: { at: [.12, .015], size: .074, yaw: 17, pitch: 4, style: 'round', iris: '#8fbf3f', pupil: 'wide' }, ears: { type: 'point', at: [.155, .14, -.01], length: .24, width: .105, lean: .22, face: [.22, 0, 1], inner: '#f0b0a4' },
  nose: { w: .024, h: .016, color: '#d9807c' }, whiskers: true, coat: { color: '#e8a050', marks: [] } };
const dog = {
  meters: .55, body: [[-.52, .76, .135, .13, .13], [-.4, .775, .17, .155, .17], [-.12, .77, .165, .15, .165], [.16, .75, .195, .175, .25], [.38, .77, .17, .16, .23]],
  neck: [[.32, .86, .155, .15, .18], [.47, 1.02, .13, .125, .135], [.55, 1.14, .13, .12, .12]],
  head: { at: [0, 1.23, .59], scale: 1.05, skull: [.21, .19, .2], cheek: true, muzzle: { y: -.055, w: .098, h: .078, len: .32, tip: .075, tipH: .062 }, blend: .07 },
  legs: {
    front: { path: [[.125, .74, .31, .085, .12, .12], [.12, .5, .27, .068, .08, .08], [.112, .25, .32, .053, .055, .055], [.112, .09, .325, .055, .055, .055]], joints: [0, 1, 2, 3], size: .082 },
    hind: { path: [[.115, .73, -.36, .1, .18, .15], [.125, .5, -.27, .072, .115, .1], [.115, .28, -.5, .046, .052, .052], [.115, .09, -.45, .053, .054, .054]], joints: [0, 1, 2, 3], size: .084 } },
  tail: { path: [[-.55, .82, .055, .055], [-.7, .88, .07, .075], [-.84, 1.02, .075, .09], [-.88, 1.2, .06, .075], [-.8, 1.33, .02, .025]] },
  eyes: { at: [.098, .035], size: .05, yaw: 22, pitch: 6, style: 'round', iris: '#7a4a24', pupil: 'wide' }, ears: { type: 'flop', at: [.125, .13, -.02], length: .25, width: .085 },
  nose: { w: .042, h: .03, color: '#2c2224' }, coat: { color: '#d99a4e', marks: [] } };
const bear = {
  meters: .9, body: [[-.5, .66, .19, .17, .19], [-.34, .7, .25, .21, .24], [-.05, .7, .255, .2, .25], [.2, .72, .25, .22, .26], [.38, .75, .2, .19, .22]],
  neck: [[.32, .84, .2, .18, .2], [.44, .95, .18, .16, .17], [.5, 1.02, .17, .14, .15]],
  head: { at: [0, 1.09, .56], scale: 1.12, skull: [.245, .215, .21], cheek: true, muzzle: { y: -.07, w: .105, h: .08, len: .285, tip: .078, tipH: .066 }, blend: .07 },
  legs: {
    front: { path: [[.15, .7, .31, .115, .14, .14], [.155, .45, .28, .1, .105, .105], [.145, .22, .31, .085, .085, .085], [.145, .09, .315, .085, .08, .08]], joints: [0, 1, 2, 3], size: .112 },
    hind: { path: [[.145, .68, -.34, .13, .19, .16], [.155, .45, -.27, .11, .13, .125], [.145, .24, -.43, .08, .085, .085], [.145, .09, -.38, .085, .08, .08]], joints: [0, 1, 2, 3], size: .114 } },
  tail: { path: [[-.6, .74, .06, .06], [-.67, .77, .058, .058], [-.71, .78, .04, .04]] },
  eyes: { at: [.1, .03], size: .046, yaw: 22, pitch: 5, style: 'round', iris: '#4a2f1c', pupil: 'wide' }, ears: { type: 'round', at: [.17, .15, -.02], length: .125, width: .09, lean: .3, inner: '#c99a72' },
  nose: { w: .05, h: .034, color: '#2a2022' }, coat: { color: '#8a5a3a', marks: [['muzzle', '#d9b48a']] } };
const horse = {
  meters: 1.55, body: [[-.5, .86, .15, .13, .15], [-.36, .87, .195, .165, .2], [-.08, .82, .205, .165, .21], [.2, .82, .19, .17, .22], [.4, .84, .155, .15, .2]],
  neck: [[.3, .92, .135, .19, .2], [.46, 1.1, .1, .14, .15], [.57, 1.3, .08, .115, .115], [.62, 1.42, .078, .1, .1]],
  head: { at: [0, 1.44, .67], pitch: 48, scale: 1.05, skull: [.115, .14, .16], cheek: true, muzzle: { y: -.01, drop: .005, w: .078, h: .1, len: .37, tip: .068, tipH: .072 }, blend: .07, nostril: [.05, .035, .405], mouthLine: { y: -.03, rise: 0, from: .3, depth: .014 } },
  legs: {
    front: { path: [[.115, .84, .32, .085, .13, .13], [.11, .6, .29, .062, .078, .08], [.1, .37, .31, .042, .046, .046], [.1, .2, .305, .032, .034, .034], [.1, .11, .31, .038, .04, .044]], joints: [0, 1, 2, 4], foot: 'hoof', size: .072, blend: .08, color: '#4a3a34' },
    hind: { path: [[.115, .84, -.36, .12, .2, .17], [.12, .62, -.3, .085, .13, .12], [.1, .41, -.47, .044, .056, .056], [.1, .22, -.45, .034, .036, .036], [.1, .11, -.43, .038, .04, .044]], joints: [0, 1, 2, 4], foot: 'hoof', size: .073, blend: .08, color: '#4a3a34' } },
  tail: { hair: { at: [-.555, .945], length: .62, color: '#3a2622' } }, mane: { color: '#3a2622', length: .24, n: 14, w: .05 },
  eyes: { at: [.075, .03], size: .036, yaw: 62, pitch: 6, style: 'round', iris: '#5a3420', pupil: 'wide' }, ears: { type: 'point', at: [.05, .085, -.09], length: .16, width: .038, lean: .1, face: [.3, -.3, 1], inner: '#8a5a4a' },
  mouth: false, coat: { color: '#a5623a', marks: [] } };
const bird = {
  meters: .3, body: [[-.42, .5, .1, .08, .09], [-.22, .52, .2, .17, .2], [.05, .56, .255, .22, .27], [.24, .66, .22, .19, .24]],
  neck: [[.18, .76, .19, .18, .2], [.25, .9, .18, .17, .18]], neckBlend: .14, headBlend: .1,
  head: { at: [0, .98, .28], skull: [.2, .19, .2], blend: .05 }, beak: { length: .17, w: .06, color: '#f0a63a', hook: .15 },
  legs: { hind: { path: [[.1, .42, .0, .08, .1, .1], [.1, .3, .01, .035, .04, .04], [.1, .2, .0, .018, .02, .02], [.1, .06, .02, .017, .018, .018]], joints: [0, 1, 2, 3], foot: 'talon', size: .1, blend: .05, color: '#e0903a', claw: '#5a3a2a' } },
  tail: { fan: { at: [-.4, .52], length: .42, n: 7, w: .06, spread: .4, drop: .18 } }, wings: { type: 'feather', pose: 'spread', at: [.19, .74, .14], span: 1.15, chord: .42, rise: .3, fold: .62 },
  eyes: { at: [.11, .03], size: .056, yaw: 38, pitch: 4, style: 'bead', ring: '#fff6e6' }, mouth: false, coat: { color: '#4a90c8', marks: [['under', '#fbe6c4']] } };
const dragon = {
  meters: 2.6, body: [[-.56, .76, .14, .13, .14], [-.38, .78, .19, .17, .2], [-.08, .78, .2, .17, .22], [.2, .81, .21, .19, .25], [.42, .88, .17, .16, .2]],
  neck: [[.36, .96, .14, .15, .17], [.52, 1.16, .11, .115, .12], [.58, 1.4, .1, .1, .1], [.64, 1.58, .1, .1, .1]],
  head: { at: [0, 1.66, .74], pitch: 14, scale: 1.12, skull: [.16, .14, .18], brow: true, muzzle: { y: -.035, w: .1, h: .075, len: .37, tip: .078, tipH: .056 }, blend: .06, nostril: [.045, .02, .42], mouthLine: { y: -.03, rise: .06, from: .02, depth: .016 } },
  legs: {
    front: { path: [[.16, .82, .32, .09, .13, .13], [.17, .54, .25, .072, .085, .09], [.155, .27, .33, .055, .06, .06], [.155, .09, .335, .062, .062, .062]], joints: [0, 1, 2, 3], size: .1, claws: true, claw: '#f0e6d0' },
    hind: { path: [[.15, .76, -.34, .12, .2, .17], [.17, .5, -.24, .085, .13, .12], [.155, .28, -.48, .054, .06, .06], [.155, .09, -.42, .062, .062, .062]], joints: [0, 1, 2, 3], size: .104, claws: true, claw: '#f0e6d0' } },
  tail: { path: [[-.58, .78, .13, .13], [-.86, .62, .1, .1], [-1.15, .5, .075, .075], [-1.45, .52, .05, .05], [-1.68, .66, .03, .03]], spade: { length: .3, w: .13 } },
  wings: { type: 'skin', at: [.14, 1.0, .24], span: 1.5, rise: .5, fingers: 4, root: [.15, .86, -.3] }, horns: [{ path: [[.09, .1, -.08], [.13, .2, -.2], [.13, .24, -.38], [.1, .34, -.5]], w: .04, color: '#f0e6d0' }], spikes: { n: 17, size: .13, color: '#f0c070' },
  eyes: { at: [.098, .05], size: .045, yaw: 33, pitch: 8, style: 'fierce', iris: '#f0c030', pupil: 'slit', tilt: .1 }, ears: { type: 'point', at: [.13, .02, -.08], length: .2, width: .06, lean: 1.0, face: [.2, 0, 1] },
  mouth: false, coat: { color: '#3f9a7a', marks: [['belly', '#f0dca0'], ['chest', '#f0dca0']], plates: '#d9bd78' } };

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const merged = (a, b) => { const o = { ...a }; for (const k of Object.keys(b)) o[k] = isObj(a[k]) && isObj(b[k]) ? merged(a[k], b[k]) : b[k]; return o; };
/* build: simple proportions, 1 = as in the species. legs (length), body (length), width, neck (length), head (size), tail (length) */
const BUILD = ['legs', 'body', 'width', 'neck', 'head', 'tail'];
function tune(P, t = {}) {
  for (const k of Object.keys(t)) if (!BUILD.includes(k)) throw new Error(`build: "${k}" does not exist. Available: ${BUILD.join(', ')}`);
  const { legs: L = 1, body: Z = 1, width: W = 1, neck: N = 1, head: H = 1, tail: T = 1 } = t, y0 = .5, up = (L - 1) * y0, z = v => v * Z, nb = P.neck[0], o = { ...P };
  const n = p => [z(nb[0]) + (p[0] - nb[0]) * N, nb[1] + up + (p[1] - nb[1]) * N], shift = (p, i, q) => { const r = p.slice(); r[i[0]] = q[0]; r[i[1]] = q[1]; return r; };
  o.body = P.body.map(p => [z(p[0]), p[1] + up, p[2] * W, p[3] * mix(W), p[4] * mix(W)]); o.neck = P.neck.map(p => [...n(p), p[2] * W, ...p.slice(3)]);
  const h = n([P.head.at[2], P.head.at[1]]); o.head = { ...P.head, at: [0, h[1] + P.head.skull[1] * (H - 1) * .6, h[0] + P.head.skull[2] * (H - 1) * .4], scale: (P.head.scale || 1) * H };
  o.legs = Object.fromEntries(Object.entries(P.legs).filter(([, l]) => l).map(([k, l]) => [k, { ...l, path: l.path.map(p => [p[0] * (1 + (W - 1) * .8), p[1] < y0 ? p[1] * L : p[1] + up, p[2] + z(l.path[0][2]) - l.path[0][2], ...p.slice(3).map(v => v * (1 + (W - 1) * .5))]) }]));
  const e = P.body[0], back = (a, b) => [z(e[0]) + (a - e[0]) * T, e[1] + up + (b - e[1]) * T];
  if (P.tail) { o.tail = { ...P.tail }; if (P.tail.path) o.tail.path = P.tail.path.map(p => [...back(p[0], p[1]), ...p.slice(2)]); for (const k of ['hair', 'fan']) if (P.tail[k]) o.tail[k] = { ...P.tail[k], at: [z(P.tail[k].at[0]), P.tail[k].at[1] + up], length: P.tail[k].length * T }; }
  if (P.wings) { const m = p => p && [p[0] * W, p[1] + up, z(p[2])]; o.wings = { ...P.wings, at: m(P.wings.at), ...(P.wings.root && { root: m(P.wings.root) }) }; }
  return o;
}
const mix = w => 1 + (w - 1) * .6;
module.exports = { SPECIES: { cat, dog, bear, horse, bird, dragon }, merged, tune, BUILD };
