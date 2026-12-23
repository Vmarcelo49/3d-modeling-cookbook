/* Summer girl: red bikini, straw hat with turquoise band, satchel, phone in hand.
 * Design: cheerful swimmer, 1.60 m. Main red (bikini) / second straw (hat) / accent turquoise. */
module.exports = {
  // body
  body: { base: 'female', type: 'athletic', shoulders: .95, legLength: 1.04 },
  meters: 1.6,
  skin: '#e5ac86',
  // head
  eyes: 'round',
  iris: '#2fa89e',
  mouth: 'smile',
  face: { eyeH: 1.05, taper: 1.9, point: .62 },
  // hair: chestnut low ponytail, side-swept bangs, turquoise tie
  hair: 'tied',
  tie: 'low',
  bangs: 'side',
  hairLength: 1.15,
  hairColor: '#6b4a2f',
  hairTip: '#8a6a45',
  tieColor: '#17b3a3',
  // bikini: red high-cut bottom as the required trousers layer, bandeau top in `extra`;
  // the required torso base is skin-colored
  wear: { top: { color: '#e5ac86' }, trousers: { color: '#d92b2b', to: 3.4 } },
  add: [
    { item: 'straw-hat', colors: ['#e3c078', '#17b3a3'] },
    { on: 'hips', at: [.6, -.12, -.02], turn: [0, 80, 0], parts: [ // straw bag on the hip
      { shape: 'box', size: [.5, .42, .2], color: '#d9b36a', round: .06 },
      { shape: 'box', size: [.53, .24, .23], at: [0, .11, .005], color: '#b98d4f', round: .05 },
      { shape: 'box', size: [.08, .1, .04], at: [0, 0, .125], color: '#17b3a3', metal: true } ] },
    // phone in the right hand: dark body, unlit screen
    { on: 'hand.R', parts: [
      { shape: 'box', size: [.3, .62, .05], at: [0, .31, 0], color: '#20242c' },
      { shape: 'box', size: [.24, .5, .012], at: [0, .31, .03], color: '#9fd4f2', flat: true } ] },
  ],
  extra: ({ B, put, cloth }) => {
    const red = '#d92b2b';
    // bandeau top around the chest
    // .022: outside the skin-colored base layer (.016) so the two surfaces do not z-fight
    put('bikiniTop', cloth((x, y, z) => B.clothed(x, y, z) - .022, {
      lo: [-.75, 4.7, -.5], hi: [.75, 5.5, .55], h: .034,
      keep: (x, y) => Math.min(y - 4.95, 5.35 - y), color: red, thick: .02,
    }));
  },
};