# 3D Modeling Cookbook

Guides and ready-made builders for good-looking 3D assets for games and the web — any tool
(Blender, code, three.js, engines), any style (realistic, anime, low poly, chibi). Half
decision-map guide, half copy-paste kit: focused guides for humans and their parts, chibi and
anime characters, animals, vehicles, weapons, modular buildings, water/wind/grass/rain and auras,
plus working builders that turn a short description file into a finished `.glb`.

![Beach scene with two characters](previews/beach-print.png)

## What is in the box

| Path | What it is |
|---|---|
| `SKILL.md` | the decision map: reads which guide a task needs, then builds |
| `core/` | techniques, styles, scale, game-ready pass, character editor, anime shading |
| `human/` `creatures/` `objects/` `environment/` `effects/` | focused guides: bodies and parts, animals, vehicles/weapons, architecture/water/weather, auras |
| `starters/` | working builders: anime figure, toy avatar, creature, machine (vehicles/weapons), building kit, effects, human figure, cookbook recipes |
| `scripts/` | `preview.mjs` (contact sheets, any GLB), `review.mjs` (checks + one picture), `check.mjs`, `sdfkit.js` (shapes, lofts, meshing, GLB export) |
| `examples/` | filled-in character and scene files you can copy and rewrite |
| `previews/` | renders made with the builders |

## Use it as an agent skill

Point your agent at this folder (or clone it into a skills directory, e.g.
`~/.dsh/skills/3d-modeling`). The agent reads `SKILL.md`, follows the decision map and runs the
builders; you ask in plain language, including Portuguese ("modelo 3D", "água", "aura de fogo").

## Quick start

```bash
# a character: copy a starter template, rewrite it, build
node starters/anime-figure/build.mjs hero.glb my-character.js     # writes hero.glb + hero-review.png

# a scene: water, wind, rain, auras — plus any .glb as an actor
node starters/effects/build.mjs --copy anime-beach my-scene.js
node starters/effects/build.mjs scene.html my-scene.js            # moving page + review picture

# inspect any GLB you have
node scripts/review.mjs model.glb review.png
```

Builders are plain Node, no dependencies. Reviews are rendered headless; any Chromium works
(`--browser <path>` or `CHROME_PATH`). A browser without GPU/WebGL (Brave with GPU acceleration
off, for instance) will not render the pictures.

## The loop that decides quality

Build, open the review picture, name the largest fault, fix it, rebuild. The first version is
never the final one; seeing a fault and leaving it is the most common reason for poor results.

## Notes

- Effects (water, weather, auras) are shaders and particles: they live in code
  (`starters/effects/fx.js`), not in the `.glb`. The page the builder writes moves; the game gets
  `fx.js` plus the few lines in the effects guide.
- Models are exported rigged (A-pose, skeleton, weights) in meters at the height you set
  (woman 1.60 m, man 1.75 m by default).
- Designs are original: a style reference is never a request to copy an existing character.

![Anime cast](previews/anime-dupla.png) ![Chibi cast](previews/elenco-chibi.png)

Made by agents from this kit: ![agent-made renders](previews/feitos-por-agentes.png)

---

Authored with Opus 5.6.