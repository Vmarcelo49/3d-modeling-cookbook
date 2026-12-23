/* Neutral base animals. A character file names one as `species` and overrides what it wants; nested groups are merged.
 * body, neck, tail.path: [z, y, half width, half height up, half height down], from the rump forward / up to the skull / to the tip.
 * legs.path: [x, y, z, half width, half depth front, half depth back] from shoulder or hip to the ankle; `joints` are the indexes where it bends.
 * Side view of every hind leg here: hip above, knee forward at the belly line, heel back below the end of the rump, foot under the heel.
 * Move a joint and checkLegs() below tells you when that order is broken. `foot: 'flat'` walks on the whole sole (bear), the others on their toes. */
const cat = {
  gait: { spine: 1.6, weight: .9, lift: .8 }, meters: .3, body: [[-.41, .755, .12, .115, .125], [-.28, .765, .155, .145, .165], [-.06, .745, .16, .15, .175], [.18, .745, .17, .165, .195], [.38, .775, .15, .145, .18]],
  neck: [[.34, .84, .15, .15, .17], [.46, .98, .135, .13, .14], [.53, 1.1, .14, .13, .13]],
  head: { at: [0, 1.17, .58], scale: 1.12, skull: [.265, .22, .225], cheek: true, muzzle: { y: -.075, w: .105, h: .062, len: .235, tip: .07 }, pads: true, blend: .06 },
  legs: {
    front: { path: [[.105, .77, .31, .075, .12, .12], [.12, .63, .315, .08, .115, .11], [.118, .49, .27, .062, .074, .076], [.11, .36, .275, .053, .057, .057], [.106, .22, .29, .048, .05, .05], [.106, .08, .305, .052, .053, .053]], joints: [0, 2, 4, 5], size: .082 },
    hind: { blend: .1, path: [[.095, .735, -.365, .09, .15, .13], [.12, .61, -.355, .1, .165, .15], [.128, .47, -.3, .078, .115, .115], [.118, .345, -.42, .056, .068, .066], [.11, .235, -.525, .044, .05, .05], [.108, .15, -.535, .044, .046, .046], [.108, .08, -.52, .052, .053, .053]], joints: [0, 2, 4, 6], size: .084 } },
  tail: { path: [[-.46, .82, .06, .06], [-.64, .76, .052, .052], [-.82, .77, .05, .05], [-.9, .95, .05, .05], [-.85, 1.15, .046, .046], [-.89, 1.28, .035, .035]] },
  eyes: { at: [.12, .015], size: .074, yaw: 17, pitch: 4, style: 'round', iris: '#8fbf3f', pupil: 'wide' }, ears: { type: 'point', at: [.155, .14, -.01], length: .24, width: .105, lean: .22, face: [.5, 0, 1], inner: '#f0b0a4' },
  nose: { w: .024, h: .016, color: '#d9807c' }, whiskers: true, coat: { color: '#e8a050', marks: [] } };
const dog = {
  gait: { spine: 1.2 }, meters: .55, body: [[-.41, .785, .12, .115, .125], [-.28, .79, .15, .14, .155], [-.08, .78, .152, .14, .165], [.15, .755, .185, .17, .235], [.36, .77, .165, .155, .22]],
  neck: [[.32, .86, .155, .15, .18], [.47, 1.02, .13, .125, .135], [.55, 1.14, .13, .12, .12]],
  head: { at: [0, 1.23, .59], scale: 1.05, skull: [.21, .19, .2], cheek: true, muzzle: { y: -.055, w: .098, h: .078, len: .32, tip: .075, tipH: .062 }, blend: .07 },
  legs: {
    front: { path: [[.115, .78, .31, .08, .125, .125], [.13, .64, .32, .084, .115, .115], [.124, .5, .265, .062, .075, .078], [.115, .37, .272, .052, .056, .056], [.11, .235, .285, .046, .049, .048], [.11, .15, .292, .044, .046, .046], [.11, .085, .305, .052, .053, .053]], joints: [0, 2, 4, 6], size: .082 },
    hind: { blend: .09, path: [[.1, .76, -.36, .088, .145, .128], [.128, .64, -.36, .1, .16, .15], [.134, .48, -.305, .074, .105, .11], [.122, .365, -.425, .053, .064, .062], [.113, .265, -.525, .042, .05, .048], [.11, .16, -.54, .042, .044, .044], [.11, .085, -.525, .051, .052, .052]], joints: [0, 2, 4, 6], size: .084 } },
  tail: { path: [[-.46, .86, .055, .055], [-.6, .92, .066, .07], [-.73, 1.05, .072, .084], [-.77, 1.22, .058, .072], [-.7, 1.35, .02, .025]] },
  eyes: { at: [.098, .035], size: .05, yaw: 22, pitch: 6, style: 'round', iris: '#7a4a24', pupil: 'wide' }, ears: { type: 'flop', at: [.125, .13, -.02], length: .25, width: .085 },
  nose: { w: .042, h: .03, color: '#2c2224' }, coat: { color: '#d99a4e', marks: [] } };
const bear = {
  gait: { spine: .8, weight: 1.6, lift: .8 }, meters: .9, body: [[-.31, .675, .175, .175, .19], [-.17, .71, .235, .195, .235], [.02, .705, .245, .195, .255], [.2, .725, .24, .235, .26], [.36, .75, .19, .195, .215]],
  neck: [[.32, .84, .2, .18, .2], [.44, .95, .18, .16, .17], [.5, 1.02, .17, .14, .15]],
  head: { at: [0, 1.09, .56], scale: 1.12, skull: [.245, .215, .21], cheek: true, muzzle: { y: -.07, w: .105, h: .08, len: .285, tip: .078, tipH: .066 }, blend: .07 },
  legs: {
    front: { path: [[.145, .75, .3, .12, .16, .16], [.17, .59, .31, .125, .15, .145], [.165, .43, .27, .1, .105, .108], [.152, .28, .28, .088, .09, .09], [.148, .16, .29, .08, .08, .08], [.148, .09, .3, .084, .08, .08]], joints: [0, 2, 4, 5], size: .112 },
    hind: { blend: .11, path: [[.13, .665, -.29, .125, .175, .16], [.165, .52, -.295, .135, .175, .17], [.168, .38, -.25, .108, .125, .13], [.157, .24, -.345, .09, .095, .1], [.15, .125, -.42, .078, .078, .082], [.15, .08, -.4, .078, .07, .07]], joints: [0, 2, 4, 5], foot: 'flat', size: .108 } },
  tail: { path: [[-.43, .77, .05, .05], [-.5, .765, .048, .046], [-.53, .745, .03, .03]] },
  eyes: { at: [.1, .03], size: .046, yaw: 22, pitch: 5, style: 'round', iris: '#4a2f1c', pupil: 'wide' }, ears: { type: 'round', at: [.17, .15, -.02], length: .125, width: .09, lean: .3, inner: '#c99a72' },
  nose: { w: .05, h: .034, color: '#2a2022' }, coat: { color: '#8a5a3a', marks: [['muzzle', '#d9b48a']] } };
const horse = {
  gait: { spine: .5 }, meters: 1.55, body: [[-.38, .87, .125, .12, .14], [-.26, .87, .175, .155, .19], [-.06, .82, .19, .16, .215], [.18, .815, .185, .175, .225], [.38, .84, .15, .15, .2]],
  neck: [[.3, .92, .135, .19, .2], [.46, 1.1, .1, .14, .15], [.57, 1.3, .08, .115, .115], [.62, 1.42, .078, .1, .1]],
  head: { at: [0, 1.44, .67], pitch: 48, scale: 1.05, skull: [.115, .14, .16], cheek: true, muzzle: { y: -.01, drop: .005, w: .078, h: .1, len: .37, tip: .068, tipH: .072 }, blend: .07, nostril: [.05, .035, .405], mouthLine: { y: -.03, rise: 0, from: .3, depth: .014 } },
  legs: {
    front: { path: [[.105, .87, .33, .08, .14, .13], [.125, .73, .335, .088, .13, .12], [.115, .58, .265, .062, .08, .086], [.106, .47, .272, .049, .055, .056], [.1, .365, .282, .042, .046, .044], [.1, .26, .283, .031, .034, .034], [.1, .19, .284, .031, .034, .034], [.1, .135, .287, .037, .041, .043], [.1, .095, .305, .036, .038, .04]], joints: [0, 2, 4, 8], foot: 'hoof', size: .072, blend: .08, color: '#4a3a34' },
    hind: { path: [[.105, .87, -.34, .1, .16, .135], [.135, .74, -.335, .118, .175, .165], [.13, .6, -.265, .084, .11, .12], [.115, .49, -.375, .058, .074, .074], [.102, .4, -.475, .043, .052, .05], [.1, .3, -.49, .033, .036, .036], [.1, .2, -.49, .032, .034, .034], [.1, .135, -.485, .038, .041, .044], [.1, .095, -.465, .036, .038, .04]], joints: [0, 2, 4, 8], foot: 'hoof', size: .073, blend: .08, color: '#4a3a34' } },
  tail: { hair: { at: [-.475, .945], length: .62, color: '#3a2622' } }, mane: { color: '#3a2622', length: .24, n: 14, w: .05 },
  eyes: { at: [.075, .03], size: .036, yaw: 62, pitch: 6, style: 'round', iris: '#5a3420', pupil: 'wide' }, ears: { type: 'point', at: [.05, .085, -.09], length: .16, width: .038, lean: .1, face: [.3, -.3, 1], inner: '#8a5a4a' },
  mouth: false, coat: { color: '#a5623a', marks: [] } };
const bird = {
  gait: {}, meters: .3, body: [[-.42, .5, .1, .08, .09], [-.22, .52, .2, .17, .2], [.05, .56, .255, .22, .27], [.24, .66, .22, .19, .24]],
  neck: [[.18, .76, .19, .18, .2], [.25, .9, .18, .17, .18]], neckBlend: .14, headBlend: .1,
  head: { at: [0, .98, .28], skull: [.2, .19, .2], blend: .05 }, beak: { length: .17, w: .06, color: '#f0a63a', hook: .15 },
  legs: { hind: { path: [[.1, .42, .0, .08, .1, .1], [.1, .3, .01, .035, .04, .04], [.1, .2, .0, .018, .02, .02], [.1, .06, .02, .017, .018, .018]], joints: [0, 1, 2, 3], foot: 'talon', size: .1, blend: .05, color: '#e0903a', claw: '#5a3a2a' } },
  tail: { fan: { at: [-.4, .52], length: .42, n: 7, w: .06, spread: .4, drop: .18 } }, wings: { type: 'feather', pose: 'spread', at: [.19, .74, .14], span: 1.15, chord: .42, rise: .3, fold: .62 },
  eyes: { at: [.11, .03], size: .056, yaw: 38, pitch: 4, style: 'bead', ring: '#fff6e6' }, mouth: false, coat: { color: '#4a90c8', marks: [['under', '#fbe6c4']] } };
const dragon = {
  gait: { spine: .9, weight: 1.3 }, meters: 2.6, body: [[-.44, .77, .135, .125, .135], [-.28, .785, .175, .16, .19], [-.06, .78, .185, .165, .215], [.2, .81, .205, .19, .25], [.42, .88, .17, .16, .2]],
  neck: [[.36, .96, .14, .15, .17], [.52, 1.16, .11, .115, .12], [.58, 1.4, .1, .1, .1], [.64, 1.58, .1, .1, .1]],
  head: { at: [0, 1.66, .74], pitch: 14, scale: 1.12, skull: [.16, .14, .18], brow: true, muzzle: { y: -.035, w: .1, h: .075, len: .37, tip: .078, tipH: .056 }, blend: .06, nostril: [.058, .02, .4], mouthLine: { y: -.03, rise: .06, from: .02, depth: .016 } },
  legs: {
    front: { path: [[.14, .85, .33, .085, .14, .14], [.175, .7, .335, .092, .13, .13], [.17, .53, .255, .07, .084, .09], [.158, .39, .27, .06, .064, .066], [.152, .26, .295, .053, .056, .056], [.152, .09, .32, .06, .06, .06]], joints: [0, 2, 4, 5], size: .1, claws: true, claw: '#f0e6d0' },
    hind: { path: [[.125, .8, -.36, .1, .17, .15], [.17, .66, -.36, .12, .19, .175], [.18, .5, -.28, .09, .125, .125], [.165, .375, -.42, .064, .076, .076], [.153, .27, -.54, .052, .06, .058], [.15, .16, -.555, .05, .052, .052], [.15, .09, -.535, .06, .06, .06]], joints: [0, 2, 4, 6], size: .104, claws: true, claw: '#f0e6d0' } },
  tail: { path: [[-.5, .79, .125, .125], [-.8, .64, .1, .1], [-1.15, .5, .075, .075], [-1.45, .52, .05, .05], [-1.68, .66, .03, .03]], spade: { length: .3, w: .13 } },
  wings: { type: 'skin', at: [.14, 1.0, .24], span: 1.5, rise: .5, fingers: 4, root: [.15, .86, -.3] }, horns: [{ path: [[.09, .1, -.08], [.13, .2, -.2], [.13, .24, -.38], [.1, .34, -.5]], w: .04, color: '#f0e6d0' }], spikes: { n: 17, size: .13, color: '#f0c070' },
  eyes: { at: [.098, .05], size: .045, yaw: 33, pitch: 8, style: 'fierce', iris: '#f0c030', pupil: 'slit', tilt: .1 }, ears: { type: 'point', at: [.13, .02, -.08], length: .2, width: .06, lean: 1.0, face: [.2, 0, 1] },
  mouth: false, coat: { color: '#3f9a7a', marks: [['belly', '#f0dca0'], ['chest', '#f0dca0']], plates: '#d9bd78' } };

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const merged = (a, b) => { const o = { ...a }; for (const k of Object.keys(b)) o[k] = isObj(a[k]) && isObj(b[k]) ? merged(a[k], b[k]) : b[k]; return o; };
/* build: simple proportions, 1 = as in the species, so one body plan covers many animals without touching a path.
 * lengths: legs, body, neck, tail. sizes: width (whole trunk), chest (rib cage), belly, haunch (thighs and rump), head, paws */
const BUILD = ['legs', 'body', 'width', 'chest', 'belly', 'haunch', 'neck', 'head', 'tail', 'paws'];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, half = w => 1 + (w - 1) * .6;
function tune(P, t = {}) {
  for (const k of Object.keys(t)) { if (!BUILD.includes(k)) throw new Error(`build: "${k}" does not exist. Available: ${BUILD.join(', ')}`); if (!(t[k] >= .4 && t[k] <= 2.5)) throw new Error(`build.${k}: ${t[k]} is outside .4 to 2.5 (1 = unchanged)`); }
  const { legs: L = 1, body: Z = 1, width: W = 1, chest: C = 1, belly: Y = 1, haunch: Q = 1, neck: N = 1, head: H = 1, tail: T = 1, paws: F = 1 } = t, y0 = .5, up = (L - 1) * y0, nb = P.neck[0], o = { ...P };
  // a longer body grows mostly between the legs: rump and hind leg, chest and front leg keep their places relative to each other
  const z = v => v * (1 + (Z - 1) * .3) + .35 * (Z - 1) * clamp(v / .26, -1, 1);
  const n = p => [z(nb[0]) + (p[0] - nb[0]) * N, nb[1] + up + (p[1] - nb[1]) * N];
  o.body = P.body.map(p => { const c = 1 + (C - 1) * ramp(-.02, .16, p[0]), b = 1 + (Y - 1) * ramp(-.42, -.14, p[0]) * ramp(.34, .1, p[0]), q = 1 + (Q - 1) * .7 * ramp(-.12, -.3, p[0]); return [z(p[0]), p[1] + up, p[2] * W * half(c) * half(b) * q, p[3] * half(W) * half(half(c)) * half(q), p[4] * half(W) * c * b]; }); o.neck = P.neck.map(p => [...n(p), p[2] * W, ...p.slice(3)]);
  const h = n([P.head.at[2], P.head.at[1]]); o.head = { ...P.head, at: [0, h[1] + P.head.skull[1] * (H - 1) * .6, h[0] + P.head.skull[2] * (H - 1) * .4], scale: (P.head.scale || 1) * H };
  o.legs = Object.fromEntries(Object.entries(P.legs).filter(([, l]) => l).map(([k, l]) => { const knee = (l.joints || [0, 1])[1], last = l.path.length - 1, end = l.path[last][1], dz = z(l.path[0][2]) - l.path[0][2], wide = (W * (/^h/.test(k) ? half(Q) : half(C)) - 1) * .8;
    return [k, { ...l, size: (l.size ?? .1) * F, path: l.path.map((p, i) => { const m = 1 + (W - 1) * .5, g = /^h/.test(k) ? 1 + (Q - 1) * (i < knee ? 1 : i === knee ? .7 : i === knee + 1 ? .3 : 0) : 1 + (C - 1) * (i < knee ? .5 : 0), e = i === last ? half(F) : 1; return [p[0] * (1 + wide), p[1] < y0 ? end + (p[1] - end) * (y0 * L - end) / (y0 - end) : p[1] + up, p[2] + dz, ...p.slice(3).map(v => v * m * g * e)]; }) }]; }));
  const e = P.body[0], back = (a, b) => [z(e[0]) + (a - e[0]) * T, e[1] + up + (b - e[1]) * T];
  if (P.tail) { o.tail = { ...P.tail }; if (P.tail.path) o.tail.path = P.tail.path.map(p => [...back(p[0], p[1]), ...p.slice(2)]); for (const k of ['hair', 'fan']) if (P.tail[k]) o.tail[k] = { ...P.tail[k], at: [z(P.tail[k].at[0]), P.tail[k].at[1] + up], length: P.tail[k].length * T }; }
  if (o.tail && o.tail.path) { const b = o.body[0], q = o.tail.path[0]; if (q[0] < b[0] - Math.min(b[2], b[3]) * .6) o.tail.path = [[b[0], Math.min(q[1], b[1] + b[3] * .6), ...q.slice(2)], ...o.tail.path]; } // the root always starts inside the rump
  if (P.wings) { const m = p => p && [p[0] * W, p[1] + up, z(p[2])]; o.wings = { ...P.wings, at: m(P.wings.at), ...(P.wings.root && { root: m(P.wings.root) }) }; }
  return o;
}
/* Order of the joints seen from the side. Returns one sentence per mistake: wrong hind legs are the most common fault of an animal */
function checkLegs(P) {
  const bad = [], r = P.body[0], rump = r[0] - Math.min(r[2], r[3], r[4]), f = v => v.toFixed(2);
  for (const [k, l] of Object.entries(P.legs)) { if (l.foot === 'talon') continue; const J = (l.joints || [0, 1, 2, l.path.length - 1]).map(i => l.path[i]), [a, b, c, d] = J.map(p => p[2]), n = `legs.${k}`;
    if (!(J[0][1] > J[1][1] && J[1][1] > J[2][1] && J[2][1] > J[3][1])) bad.push(`${n}: the joints must go down from one to the next`);
    if (/^h/.test(k)) {
      if (b < a + .02) bad.push(`${n}: the knee (z ${f(b)}) must lie in front of the hip (z ${f(a)})`);
      if (c > b - .06) bad.push(`${n}: the heel (z ${f(c)}) must lie behind the knee (z ${f(b)})`);
      if (l.foot !== 'flat' && c > rump + .1) bad.push(`${n}: the heel (z ${f(c)}) stands under the belly, move it back below the end of the rump (z ${f(rump)})`);
      if (c < rump - .16) bad.push(`${n}: the heel (z ${f(c)}) trails far behind the rump (z ${f(rump)})`);
      if (l.foot !== 'flat' && Math.abs(d - c) > .12) bad.push(`${n}: the foot (z ${f(d)}) must stand under the heel (z ${f(c)})`);
    } else { if (b > a) bad.push(`${n}: the elbow (z ${f(b)}) must lie behind the shoulder (z ${f(a)})`); if (Math.abs(d - b) > .16) bad.push(`${n}: the foot (z ${f(d)}) must stand below the elbow (z ${f(b)})`); }
  }
  return bad;
}
module.exports = { SPECIES: { cat, dog, bear, horse, bird, dragon }, merged, tune, checkLegs, BUILD };
