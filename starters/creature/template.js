// Copy this file, change everything. Unknown names stop the build with a list. Meaning: GUIDE.md
module.exports = {
  species: 'dog',                                  // body plan: cat | dog | bear | horse | bird | dragon
  meters: .5,                                      // height at the shoulder
  build: { legs: .85, body: 1, chest: 1.1, belly: 1, haunch: 1.05, neck: .9, head: 1.12, paws: 1.1 },   // 1 = as in the species
  coat: { color: '#8b93a3', marks: [['belly', '#f2efe8'], ['chest', '#f2efe8'], ['muzzle', '#f2efe8'], ['socks', '#f2efe8']] },   // [where, color, amount 1]
  ears: { type: 'point', at: [.115, .13, -.02], length: .19, width: .08, lean: .2, inner: '#e8b8a8' },
  eyes: { style: 'round', iris: '#4a90b8', size: .056 },
  tail: { path: [[-.46, .86, .05, .05], [-.6, 1, .1, .1], [-.58, 1.17, .11, .11], [-.43, 1.21, .08, .08], [-.36, 1.12, .02, .02]] },   // curled: [z, y, half width, half height]
  moves: { weight: 1, head: 0 },                   // how it walks and runs: weight .5 light .. 2.5 heavy, head -1 low .. 1 high, run: { gait: 'trot' }
  collar: { color: '#d9604a', tag: '#f0c050' },
  tufts: [{ at: [0, .86, .55], dir: [0, -1, .35], n: 5, length: .15, color: '#f2efe8', spread: .1 }],
};
