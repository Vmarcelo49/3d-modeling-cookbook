# Starters

Working code to build on. Choose by the wanted style, copy the data file, change it for the brief. `cookbook.mjs` holds short, runnable recipes (limb, garment, skirt, ponytail, eyes, strap) and the mistakes that cost the most time.
Every starter uses the same kit, unit and bone names, so parts can be combined.

## human-figure
Parametric full body in code, built from the ring tables in `../human/`. Neutral test body, deliberately plain.
```
node build.mjs out.glb                                          # adult, 7.5 heads
node build.mjs out.glb --f 1 --hair long                        # average female frame (0..1 is continuous)
node build.mjs out.glb --heads 3 --eye 1.7 --nose .6            # chibi proportions
node build.mjs out.glb --part hand                              # hand, foot, shoe or head alone
node build.mjs out.glb --rig 1 --quality .55                    # lighter mesh with skeleton and first-pass weights
node ../../scripts/preview.mjs out.glb out.png --style color
```
All options: `DEFAULTS` in `human.js`. Known limits: garment borders are vertex colors and look ragged; eyelid rims and lips need
`--quality 1.4` for close-ups; hair is one simple recipe; fingers and toes have no bones; the mesh is evenly triangulated, not animation topology.

## anime-figure
Character builder, about seven heads tall: inset eyes, lock hair, layered garments, props, skeleton. **Read `anime-figure/GUIDE.md`**; start from `template.js`. `cast.js` shows two finished characters as data;
`head.js`, `hair.js`, `figure.js` hold the parts: 3 eye shapes, 4 mouths, 4 hairstyles (tied in 4 ways, or a bun), 15 garments.
```
node build.mjs hero.glb my-character.js         # builds, checks, writes hero-review.png
```
```
node build.mjs lume.glb lume                    # one character with skeleton
node build.mjs pair.glb all                     # both, without skeleton
node build.mjs test.glb caio --hair long --hairColor "#a03a3a" --iris "#d0a030"
```
Known limits: 40-65k triangles plus contour (`--line 0` removes it); triangle meshes without animation loops; the face does not animate; hair and skirt follow the body without physics bones.

## toy-avatar
Toy characters about two heads tall: drawn faces, slab hair, simple clothes, apron, carried objects, skeleton. **Read `toy-avatar/GUIDE.md`**; start from `template.js`. `cast.js` shows six finished characters, `items.js` the ready objects, `avatar.js` holds the parts.
```
node build.mjs hero.glb my-character.js                         # builds with skeleton, checks, writes hero-review.png
node build.mjs all.glb all                                      # the whole cast, posed
node build.mjs one.glb bo --eyes sparkle --mouth o --hair curly # one character with changes
node ../../scripts/preview.mjs all.glb all.html --style toon    # page to rotate
```
Known limits: patterned clothes and curly hair cost the most triangles (20k-40k per character, doubled by the contour; `--line 0` removes it);
expressions are chosen when building, not animated.

## anime-bust
`character-editor.html`: one anime style bust with sliders, colors and five hairstyles, in a single page (three.js from a CDN). Useful to see an editor's structure
(`../core/character-editor.md`), toon shader and outline (`../core/styles.md`). It uses its own head units (about 2 per head), not HU.

## creature
Four-legged animals, birds and dragons from one engine: body plan of a species plus coat, ears, eyes, tail, mane, horns, wings. Rigged (legs of three bones, tail, wings).
`node creature/build.mjs fox.glb fox.js`. Examples in `cast.js`: `mimo` cat, `tobi` dog, `brisa` horse, `azul` bird, `verdan` dragon. Details: `creature/GUIDE.md`.

## machine
Vehicles, weapons and other hard objects: solids carved from side, top and front outlines, ground blades, wheels, painted panels, separate moving parts.
`node machine/build.mjs --copy car my-car.js`, then `node machine/build.mjs my-car.glb my-car.js`. Examples: `car`, `boat`, `spaceship`, `sword`, `greatsword`, `axe`, `pistol`, `blaster`. Details: `machine/GUIDE.md`.

## building-kit
Modular buildings from a floor plan drawn as text. Grid positions only; every piece is checked for equal joints. Writes single pieces, the assembled building and a placement list.
`node building-kit/build.mjs --copy keep my-castle.js`, then `node building-kit/build.mjs my-castle my-castle.js`. Examples: `cottage`, `townhouse`, `keep`, `cabin`, `outpost`. Details: `building-kit/GUIDE.md`.

## effects
Moving effects for three.js in one file, `fx.js`: anime and realistic water, sky, grass, wind lines, leaves, rain with splashes and wet ground, and auras that follow the skeleton (`fire`, `ice`, `electric`, `poison`, `power`, `heal`, `shadow`, or your own recipe).
`node effects/build.mjs hero-fire.html fire --model hero.glb`, or `--copy rainy-yard my-scene.js`. Test stage with six pictures, visibility check and cost measurement. Details: `effects/GUIDE.md`.

## parts.js
Simple shapes (box, ball, cylinder, cone, ring, lathe, tube) used by all builders for added objects.
