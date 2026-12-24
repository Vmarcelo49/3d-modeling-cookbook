/* Marina, adult, 1.66 m: cheerful, waves at the camera. Coral bikini, turquoise sarong knotted on the left hip, flower behind the ear.
 * Silhouette: long loose hair and the slanting sarong. Coral / turquoise / warm yellow. Asymmetry: flower, sarong, bracelets. */
const coral = '#ff5f4a', cream = '#fff1cf', sea = '#1fa9a3', { sin, cos } = Math;
module.exports = {
  body: { base: 'female', type: 'athletic', hips: 1.1, waist: .96, legLength: 1.05, shoulders: .97 },
  meters: 1.66, skin: '#c98a62',
  eyes: 'round', iris: '#a5672a', mouth: 'open', face: { eyeH: 1.04, taper: 1.85, cheek: 1.05, mouthW: 1.4 },
  hair: 'long', bangs: 'side', tuck: 'L', hairLength: 1.55, hairColor: '#4a2a22', hairTip: '#9a5a34',
  wear: {
    bikini: { color: coral, edge: cream, strap: coral },
    briefs: { color: coral },
    sarong: { color: sea, lining: '#127a78', edge: cream, bands: [[.8, .86, coral], [.72, .745, cream]] },
  },
  add: [
    { on: 'head', at: [.485, .15, .08], scale: 1.2, turn: [0, 62, -12], parts: [ // hibiscus: five petals around a heart
      ...[0, 1, 2, 3, 4].map(i => ({ shape: 'ball', size: [.15, .2, .045], at: [sin(i * 1.2566) * .095, cos(i * 1.2566) * .095, .012 * (i % 2)], turn: [0, 0, -i * 72], color: i % 2 ? '#ffd45a' : '#ffc93a' })),
      { shape: 'ball', size: [.075, .075, .06], at: [0, 0, .03], color: coral }] },
    { on: 'forearm.R', at: [-.5, -.72, .09], turn: [0, 0, -37], parts: [{ shape: 'ring', size: [.235, .035], color: '#ffd45a', metal: true }, { shape: 'ring', size: [.235, .03], at: [0, .055, 0], color: sea }] },
  ],
  poses: { hello: { R: { arm: 'raise', hand: 'open' }, L: { arm: 'hip', hand: 'flat' },
    // weight on the right leg, left knee forward, trunk swings back over the standing foot
    hips: [0, 0, 5], spine: [0, 0, -5], chest: [0, 6, -4], neck: [0, 0, 3], head: [-3, 4, 5], 'thigh.R': [0, 0, -7], 'foot.R': [0, 0, 2], 'thigh.L': [-20, 8, 3], 'shin.L': [34, 0, 0], 'foot.L': [10, 6, -4] } },
};
