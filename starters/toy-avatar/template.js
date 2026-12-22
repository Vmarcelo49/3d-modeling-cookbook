// Copy this file, change everything. Options and names: GUIDE.md or `node build.mjs --help`. Unknown names stop the build with a list.
module.exports = {
  meters: 1.2,              // final height, soles to top of the head without hair or hat. The same for all grown-ups of one game; child .95
  head: 'round',            // round | oval | square | heart | pear
  skin: '#f3c39a', eyes: 'bright', iris: '#4a7a5a', brows: 'soft', nose: 'u', mouth: 'smile',
  hair: 'ponytail', hairColor: '#7a4630', accent: '#ffce3d',
  top: '#6fb7a8', collar: '#fff3dc', sleeve: .7,         // sleeve 1 = to the wrist
  legs: 'shorts', bottom: '#e2a44a', socks: '#fff3dc', shoes: '#7a4b3a', sole: '#fff3dc',
  // apron: { color: '#ffffff', tie: '#e8505b' },
  pose: 'hold',             // carry (both hands) | hold (right) | hold.L | leave out for relaxed arms
  add: [
    { item: 'straw-hat' },
    { on: 'hand.R', parts: [ // own object from simple shapes: a watering can
      { shape: 'cylinder', size: [.2, .2], at: [0, -.02, .1], color: '#7ac7ea' },
      { shape: 'tube', points: [[0, -.06, .18], [0, .0, .28], [0, .1, .34]], size: [.05, .035], color: '#7ac7ea' },
      { shape: 'tube', points: [[0, .06, .16], [0, .16, .1], [0, .08, .0], [0, -.04, .02]], size: [.035], color: '#4a9cc2' } ] },
  ],
};
