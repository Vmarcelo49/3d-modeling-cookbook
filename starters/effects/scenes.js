/* Finished examples. Copy one: node build.mjs --copy poison my-scene.js. Every option is explained in GUIDE.md. */
module.exports = {
  // water
  'anime-beach': { stage: 'shore', look: 'anime', sky: 'day', wind: { angle: 200, strength: .35 }, water: { look: 'anime' }, grass: { area: [40, 14], at: [0, -9], count: 16000, height: .3 } },
  'beach-day': { stage: 'beach', look: 'anime', wind: { angle: 20, strength: .35 }, actors: [{ prop: 'palm', at: [-3.2, -.9], turn: -8, scale: .7 }, { prop: 'umbrella', at: [2.9, -1.9] }, { prop: 'towel', at: [2.5, -.9], turn: 24 }, { prop: 'beach-ball', at: [2.1, -.05] }, { prop: 'sandcastle', at: [-1.75, .1], turn: 14 }, { prop: 'sailboat', at: [-18, -52], turn: -108 }] }, // people: { model: 'hero.glb', clip: 'hello', at: [-.6, 0] } first in actors
  'real-lake': { stage: 'shore', look: 'real', sky: 'sunset', wind: { angle: 200, strength: .4 }, water: { look: 'real', waves: .06 }, grass: { area: [40, 14], at: [0, -9], count: 16000, height: .3, root: '#2f4a24', tip: '#7d9348' } },
  'mirror-pond': { stage: 'shore', look: 'real', sky: 'day', wind: { angle: 200, strength: .1 }, water: { look: 'real', waves: .01, ripple: .08, mirror: true, foam: .3 } },
  // wind and rain
  'windy-meadow': { stage: 'meadow', look: 'anime', sky: 'day', wind: { angle: 15, strength: .6 }, grass: { area: [46, 46], count: 28000 }, windLines: true, leaves: { kind: 'petal' } },
  'storm-sea': { stage: 'sea', look: 'real', sky: 'overcast', wind: { angle: 200, strength: .9, gusts: 1 }, water: { look: 'real', waves: 1.6, clear: 3, light: .1 }, rain: { amount: .9 } }, // a boat: actors: [{ model: 'boat.glb', turn: 60, y: -.45, floats: true }]
  'toxic-swamp': { stage: 'swamp', look: 'anime', sky: ['#07130f', '#2f5a3c', '#b9f5c0', [-.35, .6, -.4]], fog: [6, 32], wind: { angle: 30, strength: .12 }, ground: '#1c2618', trees: '#1d1a1c', water: { shallow: '#9be83a', deep: '#1f6a2a', clear: .7, waves: .008, ripple: .06, foam: .25, glow: .8 }, grass: { area: [44, 44], count: 9000, height: .55, root: '#1c2618', tip: '#5d7a35', gustColor: '#a8d85a', above: .05 }, rain: { amount: .25, color: '#cfeed0' } },
  'lava-lake': { stage: 'swamp', look: 'anime', sky: ['#1d0705', '#8a2a0c', '#ffb070', [-.35, .5, -.4]], fog: [14, 60], wind: { angle: 60, strength: .5 }, ground: '#4a2a22', trees: '#2a1a18', water: { shallow: '#ffb020', deep: '#e03a08', clear: 1.4, waves: .02, ripple: .08, foam: .5, foamColor: '#ffe08a', glow: 1, crust: .55 }, leaves: { kind: 'ember', count: 1100, box: [18, 7, 18] } },
  'snow-field': { stage: 'meadow', look: 'anime', sky: ['#6f93c4', '#dfeaf5', '#fff0dc', [.5, .5, .4]], fog: [10, 55], wind: { angle: 25, strength: .35 }, ground: '#dfe9f4', trees: ['#c9d8e6', '#b4c8da'], leaves: { kind: 'snow', count: 1400, box: [18, 7, 18] } },
  'rainy-yard': { stage: 'yard', look: 'anime', sky: 'overcast', fog: [14, 60], wind: { angle: 15, strength: .4 }, rain: { amount: .8 }, wet: { puddles: .5 } },
  // auras: put your own .glb in "model", or add --model hero.glb to the command
  fire: { stage: 'plain', sky: 'night', actors: [{ model: 'model.glb', aura: 'fire' }] },
  ice: { stage: 'plain', sky: 'day', actors: [{ model: 'model.glb', aura: 'ice' }] },
  electric: { stage: 'plain', sky: 'night', actors: [{ model: 'model.glb', aura: 'electric' }] },
  poison: { stage: 'plain', sky: 'day', actors: [{ model: 'model.glb', aura: 'poison' }] },
};
