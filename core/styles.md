# Styles

Style is mostly **shape**. Changing only the shader gives a realistic mannequin with outlines.

| Dial | Realistic | Stylized | Anime | Chibi | Low poly |
|---|---|---|---|---|---|
| Height in heads | 7-8 | 5.5-7 | 6-7.5 | 2-4 | any |
| Eye size against realistic | 1 | 1.2-1.6 | 1.5-2 | drawn, see below | flat or texture |
| Nose | full, with nostrils | simplified wedge | small tip, no nostrils | dot or none | one wedge |
| Mouth | modeled lips | soft lips or line | line | line | line or texture |
| Hands and feet | 1 | 1.1-1.3 | 0.95-1 | 1.1-1.3, mitten allowed | mitten allowed |
| Hair | cards or strands | sculpted clumps | large pointed locks | one or two masses | faceted mass |
| Muscle and bone detail | visible | grouped into big planes | minimal | none | planes only |

Anime characters for games have their own guides: `../human/anime.md`, `../human/anime-face.md`, `anime-shading.md`.
Chibi and toy avatars follow their own logic, forms reduced to one per part and a drawn face: `../human/chibi.md`.

Columns are starting points. Mix them, then keep the same choices across every character in the game.

**Stylize on purpose.** Pick two or three features to exaggerate and simplify the others. Contrast big against small, straight
against curved: one side of a limb straighter, the other rounder. Even spacing and equal sizes look generic.

**Imperfections.** Realistic shading exposes each modeling flaw, so it needs the most work. Flat or toon shading
forgives surfaces but makes the silhouette and shadow shapes matter more.

## Lighting for judging and showing
Warm key from the front side, weak cool fill, brighter rim from behind, low ambient. Judge form under this, not
under flat light. For PBR, author colors in sRGB, light in linear, tone map at the end.

## Realistic surface
- Skin: roughness .45-.6, less on lips, nose and forehead; redder on nose, ears, cheeks, knuckles; subsurface if available.
- Vary color and roughness slightly at large scale. Pure flat color reads as plastic.
- Pores and fabric weave belong in normal maps, not in geometry.

## Toon surface
- **Two tones:** `lit = smoothstep(-.015, .015, dot(N, L) - threshold)`; tint shadows toward a hue (warm pink for skin, cool for
  cloth), because gray shadows look dirty.
- **Outline:** draw the mesh again, back faces only, pushed along the normals by about .2-.4% of the character height. Skip eyes, brows, lashes
  and mouth. Split normals open gaps at hard edges: use smooth normals for the outline.
- **Rim light:** narrow, only on the side away from the key. If it floods shallow forms such as collarbones, raise its threshold.
- **Face shadows** get messy fast. Smooth the face normals toward a simpler shape, or shade the face separately.
- **Hair:** base tone, shadow tone, and one highlight band that follows the head.
- **Anime eyes:** white with a shaded top, iris gradient dark to light downward, dark ring, pupil, one large and one small highlight. A flat or gently curved eye surface works better than a big sphere,
  which pokes out at the temples.

## Low poly
Spend triangles on the silhouette. Use flat shading or clean hard edges consistently, a small shared palette, and
joints with enough loops to bend (three for knees and elbows). Avoid long thin triangles.

## Checks
- Recognizable in the `silhouette` preview, and at the size it will have on screen.
- Next to the game's other assets it shares proportions, edge softness, palette and detail density.
