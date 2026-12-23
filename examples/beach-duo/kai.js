/* Kai, adult, 1.78 m: easygoing surfer. Navy board shorts with a hibiscus print, sunglasses pushed into sun-bleached hair, shell necklace.
 * Silhouette: broad shoulders, spiky hair, wide shorts. Navy / coral and cream / sand. */
const coral = '#ff6a50', cream = '#fff1cf', { sin, cos, max, PI } = Math;
module.exports = {
  body: { base: 'male', type: 'athletic', shoulders: 1.08, chest: 1.1, muscle: 1.2, hips: .92, waist: 1.04, arms: 1.05, legLength: 1.03 },
  meters: 1.78, skin: '#e2a578',
  eyes: 'sharp', iris: '#2f86b8', mouth: 'open', lashes: false, face: { taper: 2.45, point: .62, eyeH: .95, chin: 1.25, brow: 1.3, mouthW: 1.3 },
  hair: 'short', bangs: 'side', hairColor: '#c79346', hairTip: '#f3d68a',
  wear: { shorts: { color: '#1d3f73', lining: '#14305a', waist: cream, hem: cream, cord: coral, print: { colors: [coral, cream, '#ffc24a'], leaves: '#4fa59a' } } },
  add: [
    { on: 'head', at: [0, .4, .2], turn: [-52, 0, 0], parts: [ // sunglasses pushed up
      ...[1, -1].flatMap(s => [{ shape: 'ball', size: [.27, .2, .05], at: [s * .16, 0, .17], turn: [0, s * 12, 0], color: '#1c2433' }, { shape: 'ball', size: [.22, .15, .05], at: [s * .165, 0, .181], turn: [0, s * 12, 0], color: '#ff9a4a' }, { shape: 'tube', points: [[s * .29, .02, .14], [s * .385, .02, -.06], [s * .4, -.02, -.3]], size: [.03, .022], color: '#1c2433' }]),
      { shape: 'tube', points: [[-.06, .03, .19], [0, .045, .2], [.06, .03, .19]], size: [.03, .03], color: '#1c2433' }] },
    { on: 'forearm.R', at: [-.5, -.7, .09], turn: [0, 0, -37], parts: [{ shape: 'ring', size: [.27, .05], color: coral }] },
  ],
  poses: { shaka: { L: { arm: [1.62, 5.2, .28], hand: 'relaxed' }, 'hand.L': [-46, 49, 24], R: { arm: [-1.12, 5.45, .75], hand: 'call' },
    hips: [0, 0, -4], spine: [0, 0, 4], chest: [0, -5, 3], neck: [0, 0, -2], head: [-2, -5, -4], 'thigh.L': [0, 6, 9], 'foot.L': [0, 0, -5], 'thigh.R': [-9, -10, -4], 'shin.R': [12, 0, 0], 'foot.R': [-3, -4, 8] } },
  extra: ({ B, K, put }) => { // necklace: a cord around the base of the neck, lowest in front, with five shells
    const n = 44, hang = a => { const y = 5.9 - .37 * max(0, cos(a)) ** 1.5, d = [sin(a), 0, cos(a)], p = K.project(B.torso, [d[0] * 1.5, y, d[2] * 1.5 - .06], [-d[0], 0, -d[2]]); return [p[0] + d[0] * .008, p[1], p[2] + d[2] * .008]; };
    put('necklace', K.tube(Array.from({ length: n + 1 }, (_, i) => hang(PI - i / n * 2 * PI)), { w: .013, th: .013, N: n, M: 7, out: p => K.norm([p[0], .4, p[2] + .06]), color: K.rgb('#5a3a28') }), 'cloth', 'chest');
    for (const a of [0, .26, -.26, .5, -.5]) { const p = hang(a), c = [p[0], p[1] - .012, p[2] + .018], r = a ? [.028, .04, .024] : [.038, .07, .026];
      put('necklace', K.simplify(K.surfaceNets((x, y, z) => K.ell(x, y, z, ...c, ...r), { lo: c.map(v => v - .09), hi: c.map(v => v + .09), h: .012, color: () => K.rgb('#fff6e2') }), { tol: .002 }), 'cloth', 'chest'); }
  },
};
