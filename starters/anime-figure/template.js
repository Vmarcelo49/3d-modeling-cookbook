/* Copy this file into your work folder, rename it, and rewrite EVERY value for your character. It is a form, not a design.
 * Build: node <skill>/starters/anime-figure/build.mjs out.glb my-character.js      Options and defaults: GUIDE.md */
module.exports = {
  // body
  frame: .6,               // 0 broad shoulders .. 1 slender with hips. Any value between
  meters: 1.6,             // final height, soles to top of the head without hair. Woman 1.6, man 1.75, teenager 1.5, child 1.2. Doors are 2.15
  skin: '#e9b796',
  hold: 'R',               // hand closed around a handle: 'L', 'R', 'both', or leave out
  // head
  eyes: 'round',           // round | sharp | gentle
  iris: '#4a90c0',
  mouth: 'smile',          // calm | smile | smirk | open | frown
  face: { eyeH: 1, taper: 2, point: .64 }, // taper: 1.6 slim .. 2.6 sturdy jaw. point: .5 round .. .75 sharp chin
  // hair
  hair: 'tied',            // long | short | bob | tied | none
  tie: 'low',              // for tied: high | low | top | twin. tail: false makes a bun
  bangs: 'center',         // center | side | none
  hairLength: 1.1, hairColor: '#4a3b36', hairTip: '#7a5a48', tieColor: '#c9a24a',
  // clothes, from the inside out. Leave out what the character does not wear
  wear: {
    top: { color: '#f1ece2', sleeve: 1.1 },
    trousers: { color: '#4b5568', to: 1.4 },
    belt: { color: '#5d3b27', buckle: '#c9a24a' },
    boots: { color: '#3c2f2a', edge: '#c9a24a', top: 1.6 },
  },
  // objects: ready ones (`item`, see items.js) or your own from simple shapes. Sizes in head heights
  add: [
    { item: 'satchel', colors: ['#7a5233', '#5d3b27', '#c9a24a'] },
    { on: 'hand.R', parts: [ // a torch: +y runs out of the fist, forward while the arm hangs, up when the elbow bends
      { shape: 'cylinder', size: [.08, 1.2], at: [0, .2, 0], color: '#7a5233' },
      { shape: 'ball', size: [.22, .4, .22], at: [0, .92, 0], color: '#ffb04a', glow: true } ] },
  ],
};
