// Small anime beach: calm warm sea, breeze, foam at shore. Round 2: no grass wall, fewer wind lines.
module.exports = {
  stage: 'shore',
  look: 'anime',
  sky: 'day',
  wind: { angle: 20, strength: .4 },
  water: { look: 'anime', clear: 1.6, waves: .22, ripple: .35, foam: .5 },
  windLines: { count: 8 },
  // camera close to the duo: 'hero' is the page's opening view and the first review shot
  views: { hero: [1.3, 1.5, 1.3, .65, 1.0, -2.3, 38] },
  shots: [['hero', 3], ['hero', 4.2], ['eye', 6], ['three-quarter', 7.5], ['low', 8.5], ['close', 9.7]],
  // the duo on the sand, right of the jetty so the jetty does not block them
  actors: [
    // girl: phone in the raised right hand, left hand holding her hat; boy relaxed, head to the sea
    { model: 'girl.glb', at: [-.2, -2.0], turn: 14,
      pose: 'upperarm.R:-40,0,8;forearm.R:-70,0,0;upperarm.L:-85,0,-20;forearm.L:-115,0,0;head:0,-6,0' },
    { model: 'boy.glb', at: [1.1, -3.1], turn: -10,
      pose: 'upperarm.L:6,0,-24;forearm.L:-16,0,0;upperarm.R:6,0,24;forearm.R:-16,0,0;head:-6,6,0' },
  ],
};