/* Marina and Kai at the beach. From this folder:
 *   node ../../starters/anime-figure/build.mjs marina.glb marina.js      (the same for kai)
 *   node ../../starters/effects/build.mjs beach.html beach.js            writes beach.html and beach-review.png */
module.exports = {
  stage: 'beach', look: 'anime', wind: { angle: 20, strength: .35 },
  actors: [
    { model: 'marina.glb', clip: 'hello', at: [-.62, 0], turn: 4 },
    { model: 'kai.glb', clip: 'shaka', at: [.5, -.15], turn: -6 },
    { prop: 'surfboard', at: [1.2, -.2], turn: -4 },
    { prop: 'palm', at: [-3.2, -.9], turn: -8, scale: .7 }, { prop: 'umbrella', at: [2.9, -1.9] },
    { prop: 'sailboat', at: [-18, -52], turn: -108 },
  ],
};
