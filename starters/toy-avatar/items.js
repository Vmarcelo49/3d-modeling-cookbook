/* Four worked examples for `add`, one for each way an object meets the body: { item: 'basket', colors: [...] } plus on, at, turn, scale. Lists of simple shapes (starters/parts.js), so each is also an example to copy into `parts`.
 * Unit: one head height. On `head` the origin is the middle of the head: chin -.5, crown +.5, hair surface about .55 up, .5 to the sides, +z front.
 * On `carry` (pose: 'carry') the origin lies between both hands; on `hand.L/.R` it is the middle of the mitten, +y up. */
const box = (size, at, color, x = {}) => ({ shape: 'box', size, at, color, ...x }), ball = (size, at, color, x = {}) => ({ shape: 'ball', size, at, color, ...x }), cyl = (d, h, at, color, x = {}) => ({ shape: 'cylinder', size: [d, h], at, color, sides: 24, ...x });
const lathe = (points, at, color, x = {}) => ({ shape: 'lathe', points, at, color, sides: 28, ...x }), ring = (d, t, at, color, x = {}) => ({ shape: 'ring', size: [d, t], at, color, ...x }), tube = (points, size, color, x = {}) => ({ shape: 'tube', points, size, color, ...x });
module.exports = {
  // a hat that sits on the hair
  'straw-hat': { on: 'head', colors: ['#e8c778', '#d9604a'], make: (c, d) => [lathe([[.82, -.03], [.83, .0], [.52, .05], [.49, .24], [.36, .36], [0, .4]], [0, .24, -.03], c), lathe([[.52, .045], [.535, .06], [.515, .14], [.5, .15]], [0, .24, -.03], d)] },
  // carried with both hands: pose: 'carry'
  basket: { on: 'carry', colors: ['#b98147', '#e8505b'], make: (c, d) => [lathe([[.13, -.1], [.15, -.09], [.19, .06], [.205, .08], [.18, .09]], [0, 0, 0], c), tube([[.18, .06, 0], [.16, .26, 0], [0, .33, 0], [-.16, .26, 0], [-.18, .06, 0]], [.035], c), ...[[-.07, .04], [.07, .05], [0, -.07]].map(([x, z]) => ball([.15, .14, .15], [x, .1, z], d))] },
  // in one hand: pose: 'hold' (right) or 'hold.L'
  net: { on: 'hand.R', colors: ['#8a5a3c', '#d8f0ea'], make: (c, d) => [cyl(.035, .8, [0, .25, 0], c), ring(.32, .035, [0, .8, 0], c, { turn: [90, 0, 0] }), ball([.28, .28, .22], [0, .8, -.06], d)] },
  // straps that lie on the body
  backpack: { on: 'chest', colors: ['#f6a445', '#8a5a3c'], make: (c, d) => [box([.32, .36, .18], [0, -.07, -.2], c, { round: .06 }), box([.24, .15, .06], [0, -.13, -.3], d, { round: .025 }), ...[1, -1].map(s => tube([[s * .1, .13, -.14], [s * .11, .19, .0], [s * .115, .08, .14], [s * .125, -.1, .13], [s * .15, -.2, -.05]], [.035], d))] },
};
