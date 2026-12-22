// Finished examples: each is a species plus a design. Read one or two, then write your own; do not ship them.
module.exports = {
  mimo: { species: 'cat', coat: { color: '#f0a24c', marks: [['belly', '#fff1dc'], ['muzzle', '#fff1dc'], ['socks', '#fff1dc', .8], ['tail', '#fff1dc', .6]], stripes: { color: '#c9702c' } }, eyes: { iris: '#6fae4a' }, collar: { color: '#3f8fb0', bell: true }, tufts: [{ at: [0, .84, .53], dir: [0, -1, .4], n: 5, length: .13, color: '#fff1dc', spread: .08 }] },
  tobi: { species: 'dog', build: { head: 1.08 }, coat: { color: '#c98242', marks: [['belly', '#fbeedb'], ['muzzle', '#fbeedb', 1.1], ['blaze', '#fbeedb'], ['socks', '#fbeedb'], ['tail', '#fbeedb', .7]] }, ears: { color: '#8a4f2a' }, collar: { color: '#c8443c' }, tufts: [{ at: [0, .86, .56], dir: [0, -1, .35], n: 5, length: .16, color: '#fbeedb', spread: .1 }] },
  brisa: { species: 'horse', coat: { color: '#b0693c', marks: [['blaze', '#fff3e2'], ['socks', '#fff3e2', 1.3]] }, mane: { color: '#f0d9ae' }, tail: { hair: { color: '#f0d9ae' } }, saddle: { color: '#6b3f2a', blanket: '#2f6f8c' } },
  azul: { species: 'bird', coat: { color: '#3f86c8', marks: [['under', '#fbe6c4']] }, wings: { cover: '#5fa8e0', tip: '#26406e' }, tail: { fan: { tip: '#26406e' } }, crest: { color: '#26406e', n: 4, length: .16 } },
  verdan: { species: 'dragon', coat: { color: '#2f8f7c', marks: [['belly', '#f3dc9c'], ['chest', '#f3dc9c']] }, wings: { skin: '#e07a4a', lining: '#f0a05c' }, spikes: { color: '#f0a05c' }, tail: { spade: { color: '#e07a4a' } } },
};
