/* Original characters as data. Copy one, change shapes, colors and wardrobe; nothing here is needed by the guides. */
module.exports = {
  lume: { // courier: light, airy, long hair
    body: { base: 'female', type: 'slim' }, meters: 1.6, skin: '#ffe3d3', hairColor: '#cfc6ee', hairTip: '#7f9fe0', iris: '#e39a2d', eyes: 'round', mouth: 'smile', hair: 'long', tuck: 'L', face: { eyeW: 1.06, eyeH: 1.1 },
    wear: {
      tights: { color: '#3a3560' }, top: { color: '#2e2f55', neck: 6.02, edge: '#e2b04a' },
      skirt: { color: '#39407a', lining: '#e8705f', hem: 3.22, pleats: 18, flare: .27, bands: [[.8, .87, '#f4f1ff']] },
      tails: { color: '#f6f3fb', lining: '#e8705f', edge: '#e2b04a', list: [[2.4, .2, 4.4, 2.1, .46], [-2.4, .2, 4.4, 2.1, .46]] },
      jacket: { color: '#f6f3fb', lining: '#e8705f', edge: '#e2b04a', hem: 4.72, open: [.2, .26], sleeve: 1.62, flare: .1, sleeveBand: [1.39, 1.45, '#39407a'] },
      collar: { color: '#f6f3fb', lining: '#e8705f', edge: '#e2b04a', height: .22, spread: .16, gap: .75 },
      belt: { color: '#7a4a3a', buckle: '#e2b04a', tilt: .12, pouch: [[1.25, 1]], pouchColor: '#a86a4c', y: 4.36, over: .1 },
      bow: { color: '#e8705f', edge: '#f4f1ff', y: 5.6, length: .62 },
      boots: { color: '#f6f3fb', edge: '#e2b04a', lining: '#39407a', cap: '#39407a', top: 1.72, heel: .13, straps: [.62], strapColor: '#7a4a3a' },
    },
    accessories: [{ kind: 'clip', at: [.405, .2, .275], face: [.85, .15, .6], size: .1, color: '#e2b04a' }],
  },
  caio: { // ranger: darker, longer lines, asymmetric metal
    body: { base: 'male', type: 'athletic' }, meters: 1.76, skin: '#f0c4a6', hairColor: '#2f5560', iris: '#3fae8c', eyes: 'sharp', mouth: 'calm', lashes: false, hair: 'short', shineAmount: .24, face: { taper: 2.5, point: .62, eyeH: .94, nose: 1.2, browY: .09, mouthW: 1.1, browTilt: .008 },
    wear: {
      trousers: { color: '#4a4a55', to: 1.3 }, top: { color: '#e9e4da', neck: 5.86, stripe: '#cfc6b6' },
      skirt: { color: '#24404a', lining: '#e0803a', edge: '#c9ced8', open: .42, hem: 2.0, flare: .42, tail: .45, edgeW: .03, top: 4.45 },
      jacket: { color: '#24404a', lining: '#e0803a', edge: '#c9ced8', hem: 4.4, open: [.17, .3], sleeve: 1.72, flare: .05, sleeveBand: [1.43, 1.57, '#e0803a'] },
      collar: { color: '#24404a', lining: '#e0803a', edge: '#c9ced8', height: .4, spread: .13, gap: .85 },
      belt: { color: '#6b4432', buckle: '#c9ced8', y: 4.45, over: .1, width: .06 }, strap: { color: '#6b4432' },
      gloves: { color: '#2c2c36', from: 1.6, fingers: false }, pauldron: { color: '#c9ced8', edge: '#e0803a' },
      boots: { color: '#33313c', edge: '#c9ced8', top: 1.6, heel: .06, loose: .06, straps: [.6, 1.2], strapColor: '#6b4432' },
    },
  },
};
