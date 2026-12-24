/* Four worked examples for `add`, one for each way an object meets the body: { item: 'lantern', colors: ['#..', ...] } plus on, at, turn, scale if they should sit elsewhere.
 * Each one is only a list of simple shapes, so it doubles as a worked example: copy the list into `parts` and change it.
 * Axes of an object: +y up, +z front, unit one head height. In a hand the origin is the grip and +y leaves the fist on the thumb side.
 * colors: the defaults in order of use. on: the bone it normally follows. */
const cyl = (d, h, at, color, x = {}) => ({ shape: 'cylinder', size: [d, h], at, color, ...x }), box = (size, at, color, x = {}) => ({ shape: 'box', size, at, color, ...x });
const ball = (d, at, color, x = {}) => ({ shape: 'ball', size: [d, d, d], at, color, ...x }), ring = (d, t, at, color, x = {}) => ({ shape: 'ring', size: [d, t], at, color, ...x }), lathe = (points, at, color, x = {}) => ({ shape: 'lathe', points, at, color, ...x }), M = { metal: true };
const lantern = (frame, light) => [ // hangs from its top ring; origin at the ring
  ring(.12, .025, [0, -.05, 0], frame, { turn: [90, 0, 0], ...M }), { shape: 'cone', size: [.42, .16], at: [0, -.18, 0], color: frame, sides: 8, ...M }, { shape: 'ball', size: [.25, .34, .25], at: [0, -.43, 0], color: light, glow: true },
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => cyl(.028, .42, [x * .125, -.44, z * .125], frame, M)), cyl(.38, .06, [0, -.65, 0], frame, { sides: 8, ...M })];

module.exports = {
  // held: also set hold: 'L' or 'R' in the character. The grip lies in the fist
  longbow: { on: 'hand.L', colors: ['#7a4a2a', '#d9a441', '#f3ead6'], make: (wood, metal, string) => [{ shape: 'tube', points: [[0, -.42, .0], [0, -.95, .12], [0, -1.35, -.16], [0, -1.5, -.12]], size: [.1, .045], color: wood }, { shape: 'tube', points: [[0, .42, 0], [0, .95, .12], [0, 1.35, -.16], [0, 1.5, -.12]], size: [.1, .045], color: wood },
    cyl(.09, .9, [0, 0, 0], wood), ...[1, -1].flatMap(s => [cyl(.12, .07, [0, s * .24, 0], metal, M), cyl(.075, .12, [0, s * 1.4, -.15], metal, M)]), cyl(.022, 2.84, [0, 0, -.16], string)] },
  // a group inside an object, and a part that glows
  lantern: { on: 'hand.R', colors: ['#4a4038', '#ffd98a'], make: (metal, light) => [{ parts: lantern(metal, light), turn: [90, 0, 0], at: [0, .02, .02] }] },
  // a hat that sits on the hair
  'straw-hat': { on: 'head', colors: ['#dcb86a', '#a8443a'], make: (straw, band) => [lathe([[.98, -.06], [.99, -.035], [.7, .03], [.48, .07], [.45, .26], [.32, .36], [0, .39]], [0, .36, -.065], straw, { turn: [-4, 0, 0] }), lathe([[.48, .06], [.495, .08], [.475, .18], [.45, .19]], [0, .36, -.065], band, { turn: [-4, 0, 0] })] },
  // something that follows the face
  glasses: { on: 'head', colors: ['#3a2c2c'], make: c => [...[1, -1].flatMap(s => [ring(.25, .018, [s * .181, -.15, .375], c, { turn: [90, s * 12, 0] }), cyl(.018, .42, [s * .345, -.13, .155], c, { turn: [90, s * -12, 0] })]), cyl(.018, .1, [0, -.14, .385], c, { turn: [0, 0, 90] })] },
};
