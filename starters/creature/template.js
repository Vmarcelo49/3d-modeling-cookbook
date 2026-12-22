// Copy this file, change everything. Unknown names stop the build with a list. Meaning: GUIDE.md
module.exports = {
  species: 'dog',                                  // body plan: cat | dog | bear | horse | bird | dragon
  meters: .5,                                      // height at the shoulder
  build: { legs: .85, body: 1, width: 1.1, neck: .9, head: 1.12, tail: 1 },   // 1 = as in the species
  coat: { color: '#8b93a3', marks: [['belly', '#f2efe8'], ['chest', '#f2efe8'], ['muzzle', '#f2efe8'], ['socks', '#f2efe8']] },   // [where, color, amount 1]
  ears: { type: 'point', at: [.115, .13, -.02], length: .19, width: .08, lean: .2, inner: '#e8b8a8' },
  eyes: { style: 'round', iris: '#4a90b8', size: .056 },
  tail: { path: [[-.55, .84, .05, .05], [-.7, .98, .1, .1], [-.68, 1.16, .11, .11], [-.52, 1.2, .08, .08], [-.44, 1.1, .02, .02]] },   // curled: [z, y, half width, half height]
  collar: { color: '#d9604a', tag: '#f0c050' },
  tufts: [{ at: [0, .86, .55], dir: [0, -1, .35], n: 5, length: .15, color: '#f2efe8', spread: .1 }],
};
