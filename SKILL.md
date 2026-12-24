---
name: 3d-modeling
description: Model good-looking 3D assets and effects for games and the web in any tool (Blender, code, three.js, engines) and any style (realistic, anime, low poly, chibi). One decision map to focused guides and ready builders for humans and their parts, chibi and anime characters, animals (cat, dog, bear, horse, bird, dragon), hybrids (mermaid, centaur, tentacles), vehicles, weapons, modular buildings, environment effects (realistic or anime water, wind, grass, rain) and auras (burning, frozen, electric, poison, power-up). Use whenever someone wants to create, fix or improve a 3D model, character, creature, vehicle, weapon, prop, house, level or tileset, needs a water, weather, fire or status-effect shader or particles, says a model looks wrong or ugly, or needs one ready for a game, even if they never say "modeling". Also in Portuguese, such as "modelar personagem", "modelo 3D", "bonequinho", "rosto", "cabelo", "animal", "carro", "espada", "casa", "cenário", "água", "chuva", "vento", "aura", "efeito de fogo", "shader".
---
# 3D modeling

This file decides **which guide to read**. Read only the ones the task needs, then build.
The guides give proportions, forms and decisions, not a fixed character. Every number is a neutral starting
point to bend toward the brief. If the user has references, those win over the tables.

**Ready parts are the base, never the design.** Three layers, in every model:
1. **Base:** skeleton, joints, meshing, body, hands. Take it as it is; do not rebuild it.
2. **Sliders and options:** body, animal `build`, face, colors, garments, outlines. Decide *every* one from the request.
3. **Own:** at least one thing no list contains, made for this request from simple shapes (`add`, `extra`, own parts, own floor plan).

**When a builder covers only part of the request, keep it for that part.** A mermaid, an octopus witch or a centaur is an anime person with other legs: head, hair, arms, hands, clothes, skeleton and clips still come from the builder, and only the piece that does not fit is replaced (`human/hybrids.md`).
Never write a head, hands or a body of your own because one thing is missing: those are the parts that take longest and look worst when built anew.

The builders compare your file with the examples and print `MUST FIX design` with the values nobody has decided yet. Treat it like a hole in the mesh.

## 1. Settle the brief
Take what the request already says, choose sensible defaults for the rest, and say what you chose. Ask only when
a wrong guess would waste the work.

| Decide | Default | Why it matters |
|---|---|---|
| Subject and use | playable character, seen at mid distance | sets where detail is worth spending |
| Style | the project's existing style; otherwise clean stylized | changes proportions, not just the shader |
| Tool | what the project uses; otherwise code (see `core/techniques.md`) | same forms, different steps |
| Engine and budget | glTF/GLB, 15k-80k triangles for a main character, a contour mesh not counted | drives mesh density and splits |
| **Final size** | woman 1.60 m, man 1.75, chibi 1.2; doors, cars, animals from `core/scale.md` | files are in meters and must fit together in the game |
| Moves? | yes: A-pose, rigged | joints need loops and clean weights |

## 2. Fast path: working in code
Building a model in code from basic shapes takes hours and usually ends as tubes and boxes. **Start from a builder** and spend the effort on design, rounds of looking, and the
special items of the request. The builders are neutral parts lists, not fixed characters.

**Before opening a template, read `core/design.md` (one page) and write its short plan (vague request: draw a starting point first, `scripts/spark.mjs`):** who or what it is; the outline in three words; the colors; the one thing people will remember; what no ready part covers. Change every line that would fit any other request too. Then fill in the file from the plan, not from the values that stand in it.

| Wanted | Start with | Read |
|---|---|---|
| Anime or stylized game character | `starters/anime-figure/build.mjs` + your copy of `template.js` | only `starters/anime-figure/GUIDE.md`; `human/anime.md` if time allows |
| **Person with other legs or extra limbs**: mermaid, naga, octopus, centaur, spider, ghost, tail, antennae, robot on wheels | the same anime builder with `legs: false`, `limbs`, `poses` | `starters/anime-figure/GUIDE.md` + `human/hybrids.md` |
| Chibi, toy avatar, cute or very simple person | `starters/toy-avatar/build.mjs` + your copy of its `template.js` | only `starters/toy-avatar/GUIDE.md` |
| Animal or creature, on legs or with wings | `starters/creature/build.mjs` + your copy of its `template.js` | only `starters/creature/GUIDE.md` |
| Vehicle: car, truck, boat, plane, spaceship | `starters/machine/build.mjs`, begin with `--copy car my.js` (also `pickup`, `boat`, `spaceship`) | only `starters/machine/GUIDE.md` |
| Weapon or tool: sword, axe, hammer, cartoon firearm; hard objects in general | `starters/machine/build.mjs`, begin with `--copy sword my.js` (also `greatsword`, `axe`, `pistol`, `blaster`) | only `starters/machine/GUIDE.md` |
| Building, room, castle, level pieces, tileset | `starters/building-kit/build.mjs`, begin with `--copy cottage my.js` (also `cabin`, `townhouse`, `keep`, `outpost`) | only `starters/building-kit/GUIDE.md` |
| **Water, wind, grass, rain; aura or status effect on any model** (burning, frozen, electric, poison) | `starters/effects/build.mjs`: `my.html fire --model hero.glb`, or `--copy anime-beach my.js` (also `real-lake`, `storm-sea`, `toxic-swamp`, `lava-lake`, `snow-field`, `windy-meadow`, `rainy-yard`) | only `starters/effects/GUIDE.md` |
| Realistic or neutral body, any body type | `starters/human-figure/build.mjs out.glb --base female --type athletic --hips 1.1 --hands fist` (`--help` lists all) | `human/torso.md` section 0, then `human/overview.md` |
| **Body type** for any person: broad, curvy, heavy, old, child | `body: { base: 'male' or 'female', type, sliders }` in both person builders | `human/torso.md` section 0 |
| **Garment from scratch**, swimwear, bare chest, base mesh | the anime builder: `--bare 1` gives only the body, `dress` grows a garment on it | `starters/anime-figure/GUIDE.md`, "Body without clothes" and "Own shapes" |
| **A scene with posed people**: beach, meadow, yard | `starters/effects/build.mjs`, begin with `--copy beach-day my.js`; people are actors with `clip` | `starters/effects/GUIDE.md`, "People and things in a scene" |
| **Hand poses and hand animation** | `hands: { R: 'fist' }`; every rigged person carries 16 poses per hand as clips | `human/hands.md` section 7 |
| **Walk, run, jump, attack, hurt, death** | in every rigged person as clips; `moves: { weight, posture ... }` makes them fit the person | `human/movement.md` |
| **Blinking, talking, happy, angry, sad, surprised** | in every anime person as shape keys and clips (`face\|happy`) | `starters/anime-figure/GUIDE.md`, Moving face |
| **Hair, skirts, capes that swing** | bones and movement in every anime person; `swing: { hair, cloth }`; ready for spring bones | `core/game-ready.md`, Swinging bones |
| **Animal walks, gallops, flies** | in every animal of the builder as clips; `moves: { weight, head, run: { gait } }` | `starters/creature/GUIDE.md`, Movements |
| Single part or object: hair, cloth, strap, eye, limb | functions in `starters/cookbook.mjs` (each one runs) | the matching guide in section 3 |

Run the builders from any folder with their full path; they write only where you tell them. Then repeat: build, open the review picture `<name>-review.png` (buildings: `building-review.png` in the output folder; effects also write a moving `.html`) (the builders write it themselves; for other files `node scripts/review.mjs model.glb review.png`), fix the largest fault. Plan three rounds, at least one after the first look; the first version is never the final one.
Seeing a fault and leaving it is the most common reason for poor results: fix it, or name it to the user.
The routes in section 3 are for work without a builder, or for questions the builder's guide leaves open. Skip this path when the user works in Blender or another tool by hand, or when no builder covers even a part of the request; then the guides below lead.

## 3. Decision map

**What is being modeled?**

| Topic | Read |
|---|---|
| Whole person, body proportions, "a character" | `human/overview.md` first, then the parts below as you reach them |
| **Chibi, toy avatar, cute or very simple person**, about 4 heads or less | `human/chibi.md` + `human/drawn-face.md`; they replace the anatomy guides |
| **Anime game character** (style of Genshin Impact, Wuthering Waves, ZZZ, arena fighters) | `human/anime.md` + `human/anime-face.md`, then `core/anime-shading.md` |
| **Half person, half something else**; tails, tentacles, extra legs | `human/hybrids.md` |
| Face, head, eyes, nose, mouth, ears (sculpted) | `human/face.md` |
| Flat, graphic face; cartoon expressions | `human/drawn-face.md` |
| Hair, beard, eyebrows, ponytail, braids | `human/hair.md` |
| Chest, back, waist, hips, neck, shoulders, **any body type** | `human/torso.md`. There are two torsos, male and female, for every style; sliders make the rest |
| Female torso | the same, then `human/torso-female.md` (it only holds the differences) |
| Arms, legs, elbows, knees | `human/arms-legs.md` |
| Hands, fingers, gloves; hand poses and clips | `human/hands.md` |
| Movements: walk cycle, attack, how a person carries itself | `human/movement.md` |
| Bare feet, toes | `human/feet.md` |
| Shoes, boots, sandals, sneakers | `human/shoes.md` (skip feet.md if they are never seen bare) |
| **Four-legged animals** (cat, dog, bear, horse and relatives) | `creatures/quadrupeds.md` |
| **Birds, dragons**, anything with wings | `creatures/flying.md`; dragon bodies also `creatures/quadrupeds.md` |
| **Vehicles** on land, water, in air and space | `objects/vehicles.md` |
| **Weapons**: blades, axes, hammers, cartoon firearms | `objects/weapons.md` |
| **Buildings and environment**: walls, floors, roofs, modular sets | `environment/architecture.md`. Always modular: grid and joints before beauty |
| **Water**: sea, lake, river, pool, realistic or anime | `environment/water.md` |
| **Wind, grass, leaves, rain**, wet ground | `environment/wind-rain.md` |
| **Auras and status effects**: fire, ice, electricity, poison, power, heal, curse; a shader on top of a model | `effects/auras.md` |
| Something else (furniture, food, plants, robots) | no guide: section 5; in code the shapes of `starters/machine/GUIDE.md` cover most hard objects |

**What else does the task involve?**

| Need | Read |
|---|---|
| Choosing or using a technique (SDF, box modeling, sculpt, tubes, cards) | `core/techniques.md` |
| **What it should be**: vague request, generic result, looks like every other one | `core/design.md` |
| Picking a look: realistic, anime/toon, low poly, chibi | `core/styles.md` |
| Real sizes, several models that must fit together, a chibi world | `core/scale.md` |
| Rig, weights, polycount, LOD, UV, export to an engine | `core/game-ready.md` |
| Character creator with sliders and options | `core/character-editor.md` |

**Is it a complaint about an existing model?** Look at it first (section 6), find the symptom in the "Failures"
table of the matching guide, and fix the cause. Change only what was asked.

**Typical routes**
- "Make me a hero for my game": overview, styles, torso, arms-legs, face, hair, hands, shoes, game-ready.
- "This hand looks like a sausage": hands.
- "My character needs to grab, point, make a fist": hands section 7; the clips are already in every rigged person.
- "A sea witch with tentacles", "a centaur archer": anime builder, then hybrids. Only the legs are new.
- "She should point forward, he raises his sword": `poses` in the character file; the result is a clip.
- "I need a walk and an attack animation": movement; the clips are already in every rigged person, set `moves`.
- "A couple posing at the beach": two characters with `poses`, then the effects builder with stage `beach`.
- "Make him fatter, broader, give her wider hips": `body` sliders, `human/torso.md` section 0.
- "The hind legs look wrong": quadrupeds, table of tested joints.
- "Anime girl bust": styles, face, hair, torso, torso-female.
- "A character like in Genshin": in code the anime builder of section 2; otherwise anime, anime-face, anime-shading, then game-ready. Make an original design in the style, not a copy of an existing character.
- "Cute simple characters for my game": chibi, drawn-face, then game-ready.
- "A horse the hero can ride": creature builder, `saddle`; then game-ready.
- "A village for my game": building kit, one look, three different plans from the same pieces.
- "My hero is on fire", "a poisoned enemy": effects builder with their model; the result is a page and `fx.js`, not a new `.glb`.
- "A lake with rain": effects builder, one scene file with `water`, `rain` and `wind`.
- "Low poly villager": styles, overview, then only the parts seen up close.

## 4. Shared conventions
- **Unit for people:** 1 HU = one head height, crown to chin. Scale to meters at export (1 HU is about 0.23 m for an adult). Animals: shoulder height = 1. Vehicles, weapons, buildings: meters.
- **Axes:** +y up, +z front, feet on y = 0, the character's left is +x. Blender is z-up: map (x, y, z) to (x, -z, y).
- **Ring table:** a part described as cross-sections along its axis: `t` position, `w` half width, `f` / `k` depth
  to the front / back. It is an SDF loft in code, edge loops in Blender, a lathe or curve bevel elsewhere.
- **Symmetry:** model one half and mirror; add asymmetry last.

## 5. Order of work, for any subject
1. **Silhouette.** Big masses only. It should be recognizable as a flat black shape from front and side.
2. **Proportions.** Compare landmarks with the guide or reference. Mistakes here cannot be hidden later.
3. **Secondary forms.** Planes, muscles, folds, where one mass overlaps another.
4. **Features and accents.** Eyelids, nails, seams. Add these only once 1-3 hold up.
5. **Surface.** Color, materials, line work, in the chosen style.
6. **Game pass.** Budget, splits, rig, export.

Detail placed on a wrong shape makes it look worse, so go back a step when something feels off.

## 6. Look at it
Numbers cannot tell you whether a model looks good. After each stage, export a GLB and render a contact sheet:
```
node scripts/review.mjs model.glb review.png            # checks + all views of a .glb you made (effects have their own review picture). --kind person|creature|vehicle|weapon|prop picks the questions
node scripts/preview.mjs model.glb sheet.png --style clay --views front,side,q@hand.R,front@head@pose
```
An output ending in `.html` is a page the user can rotate. Styles: `clay` for form, `silhouette` for shape, `wire` for density, `toon`, `color`. `view@bone` zooms in on a bone, `--focus x,y,z,size` on a point in file units (meters)
and `--pose "forearm.L:-90,0,0"` tests deformation. It reads any GLB, including Blender exports. Open the image, name what is
wrong, fix the largest problem, render again. Always include profile, back and below: they hide the most mistakes. A view can show a clip: `front@hand.R@hand.R|fist`, `front@head@face|happy`.
If nothing can be rendered, say the visuals were not checked and ask the user for a screenshot.

## 7. Finish
Say what was built, its final size in meters, triangle count, file, style and pose choices, and anything not verified. Create original
designs: a style reference is not a request to copy an existing character.

## Bundled files
- `scripts/sdfkit.js`: neutral code helpers (shapes, lofts, meshing, drawing on surfaces,
  simplifying, contours, weights, GLB export).
- `scripts/preview.mjs`: the contact sheet tool above. Needs Node and Chrome, Edge or Chromium.
- `scripts/spark.mjs`: draws random starting points when the request leaves the subject open (`core/design.md`).
- `scripts/fresh.mjs`: compares a data file with the examples, used by the builders.
- `starters/body.js`: the body for all persons, two bases and 18 sliders. `starters/hands.js`: hand shape, finger bones, poses, clips.
- `starters/limbs.js`: tentacles, tails, animal legs as tubes with bones. `starters/poses.js`: arm poses as clips, by name or by the point the hand reaches. `starters/moves.js`: walk, run, attack ... for any person; `starters/gaits.js`: walk, gallop, flight for any animal.
- `starters/swing.js`: chains of bones for hanging hair and cloth, and their movement in every clip.
- `starters/anime-figure/expressions.js`: lids, mouth shapes and feelings of the anime face as shape keys.
- `scripts/check.mjs`: finds loose pieces, missing skeleton, empty meshes, wrong height; for persons also a trunk that stretches with the arm, hands without fingers, a face without profile, a missing neck; for movements loops that jump, feet that slide, bodies that sink. `scripts/review.mjs`: check plus one picture with all views, a walking pose and head close-ups.
- `starters/effects/props.js`: worked examples of scene things (palm, umbrella, surfboard, sailboat) for the beach stage.
- `starters/effects/fx.js`: water, sky, grass, wind, rain and auras for three.js, in one file to copy into a game.
- `scripts/preview.mjs a.glb out.png --with b.glb,c.glb`: several models side by side in true size, to see whether they fit together.
- `starters/`: builders and recipes from section 2, described in `starters/README.md`. Always change silhouette, wardrobe and colors: the result must be the user's character, not the demonstration.
