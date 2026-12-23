/* Summer guy: shirtless, Hawaiian floral board shorts, straw hat with red band.
 * Design: relaxed surfer, 1.75 m. Main deep teal (shorts) / second straw (hat) / accent hibiscus red. */
module.exports = {
  // body
  body: { base: 'male', type: 'athletic', shoulders: 1.06, legLength: 1.03 },
  meters: 1.75,
  skin: '#d9a077',
  // head
  eyes: 'sharp',
  iris: '#7a5230',
  mouth: 'smile',
  lashes: false,
  face: { taper: 2.4, point: .62, eyeH: .95, browTilt: .006 },
  // hair: dark short, side bangs
  hair: 'short',
  bangs: 'side',
  hairColor: '#2e2b33',
  hairTip: '#4a4550',
  shineAmount: .2,
  // shirtless: the required torso base layer is skin-colored, so it reads as bare skin.
  // The shorts satisfy the validator as solid teal; `extra` paints the hibiscus print on an
  // outer layer a few mm above, so the print lands on the visible surface.
  wear: { top: { color: '#d9a077' }, trousers: { color: '#0f5c58', to: 2.5, loose: .08 } },
  add: [
    { item: 'straw-hat', colors: ['#d9b36a', '#d92b2b'] },
  ],
  // Hawaiian floral board shorts: same cloth as the builder's trousers, painted with hibiscus blobs
  extra: ({ B, put, cloth }) => {
    const smooth = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
    const fl = .08, to = 2.5;
    // .018 = .012 (the trousers layer) + .006: this cloth sits just outside the solid one
    const field = (x, y, z) => B.lower(x, y, z, fl * smooth(to - .05, to + .55, y) * (1 - .75 * smooth(3.5, 4.1, y)) + .018)
      + .008 * Math.sin(y * 24 + x * 9) * smooth(2.5, 2, y) * smooth(.06, .16, Math.abs(x));
    const flowers = [
      [.30, 4.15, .20, '#ff5470'], [-.35, 4.00, .18, '#ffffff'], [.10, 3.70, .17, '#ffd23f'],
      [-.15, 3.45, .20, '#ff5470'], [.45, 3.30, .16, '#ffffff'], [-.50, 3.00, .20, '#ffd23f'],
      [.20, 2.90, .18, '#ff5470'], [-.25, 2.70, .16, '#ffffff'], [.00, 4.30, .15, '#ffd23f'],
      [-.20, 4.10, .07, '#2f9e44'], [.25, 3.62, .06, '#2f9e44'], [-.05, 3.05, .06, '#2f9e44'],
    ].map(([cx, cy, r, col]) => [(x, y, z) => r - Math.hypot(x - cx, y - cy), 0, null, col]);
    put('legs', cloth(field, {
      lo: [-.7, .7, -.55], hi: [.7, 4.5, .5],
      keep: (x, y) => Math.min(y - to, 4.4 - y),
      color: '#0f5c58', thick: 0, paint: flowers,
    }));
  },
};