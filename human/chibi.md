# Chibi and toy avatars

Small body, large head, very few shapes. The charm comes from **leaving things out**: a clean form with a well-drawn face beats
a detailed form shrunk down. This guide replaces the anatomy guides for such characters; do not shrink a realistic body to get here.
Unit: 1 HU = chin to crown, without hair.

## 1. Choose the kind
| Kind | Heads tall | Face | Hands | Good for |
|---|---|---|---|---|
| **Toy avatar** | 2-2.3 | drawn, flat | mitten + thumb | life sims, party games, player avatars |
| Super simple | 1.6-2 | dots and a line | ball | mobile, crowds, icons |
| Classic chibi | 2.5-3 | drawn, big anime eyes | mitten or simple fingers | RPG, anime |
| Tall chibi | 3-4 | drawn or half modeled | simple fingers | action games that need clear poses |

Shorter means cuter but less able to act: below 2 heads arms cannot reach the top of the head. Default to the toy avatar.

## 2. Five rules
1. **One form per part.** Head = one egg. Torso = one bell. Arm = one tapered tube. If a part needs a second form, ask whether it reads at game size.
2. **Draw, do not sculpt, the face.** See `drawn-face.md`. No sockets, lids, lips or cheekbones.
3. **Big against small.** Huge head, tiny shoes; thick hair, thin lines. Similar sizes look bland.
4. **Color separates parts,** not detail: one flat color per part, one pattern at most per outfit.
5. **Identity in three things:** hair silhouette, one face feature, one clothing accent. Test it with the black silhouette.

## 3. Head
One continuous egg, wider than an anatomical head: width .86-.94, depth .82-.88. Any bump or dent makes dirty shadows across the drawn face.

| Shape | Half width | Widest at y | Chin | Reads as |
|---|---|---|---|---|
| Round | .465 | +.03 | full | friendly, neutral |
| Oval | .43 | +.04 | soft | calm, adult |
| Square | .455 | +.02 | boxy | sturdy |
| Heart | .465 | +.10 | narrow | delicate, mischievous |
| Pear | .47 | -.09 | wide | child, chubby |

- Ears: small discs at eye level, half sunk. Drop them if hair covers the area.
- Nose: a tiny bump in the profile at most; the drawing does the rest.
- **Lean the face normals toward a ball** (about 65%), so shading falls as one simple curve.
- No visible neck: the head sits almost directly on the collar.

## 4. Hair: a slab with the face cut out
This is the trick behind the look. Do not build locks.
1. **Shell:** the head form enlarged by .05-.06.
2. **Cut the face opening** with a 2D outline seen from the front. That outline *is* the hairstyle: side-swept, straight bangs with small notches, center part, high forehead, round.
3. The opening runs back to just in front of the ear, then slants to the nape. Leave a gap around visible ears. Round its rim slightly.
4. **Paint the cut edge dark** (about 40% of the hair color). It reads as thickness and separates hair from skin.
5. **Add at most one or two masses:** bun, ponytail, side curtains, row of curls, afro. Rounded and overlapping the shell.
6. **Shine:** two or three groups of short streaks on the light side, lighter than the hair. Skip them on very curly or matte hair.

| Style | Opening | Extra mass |
|---|---|---|
| Bowl, bangs | straight edge at y .07 with 3-5 notches | - |
| Short | arc at about y .3 | - |
| Center part | inverted V up to .35 | buns or curtains |
| Long | swept V, open down to the chin | two wavy curtains in front of the shoulders, one back panel |
| Curly top | high forehead | 9-12 overlapping balls of .13-.17 |
| Afro | round frame around the face | one big soft ball, a color gradient works well |
| Bun, elder | high forehead | flattened ball on top |
| Bald on top | open to the crown | only sides and back remain |

## 5. Body (toy avatar, HU)
| Part | Size |
|---|---|
| Total height / head center | 2.1 / 1.6 |
| Torso | y .45 to 1.1; half width .13 at the shoulder, .185 at the hem; depth about 80% of that |
| Arm | .4 long, radius .07 to .06, starts at (.125, 1.0) |
| Hand | ball of .064 with a thumb stub; no fingers |
| Leg | .47 long, tube of .09, pants cover almost all of it |
| Shoe | rounded bean, .25 long, .13 high, slightly pointing outward |

- Shoulders about 30% of head width. Wide shoulders kill the effect.
- Belly and hem are the widest part of the torso; no waist, no chest or muscle modeling. **Gender, age and role come from hair, face, clothes and pose.**
- Arms and legs bend as soft curves, with elbows and knees only implied.
- Variation: `size` .8-.9 for children, `width` .9-1.15 for build. Change little; the cast should look like one family.

## 6. Clothes
- Garments are the body: thick, smooth volumes, not cloth over skin. Hide the skin below.
- Show type through silhouette: straight pants, flared pants, shorts, skirt bell, dress, puffy jacket.
- One or two drawn details suffice: hem band, collar ring, button strip, pocket outline, emblem.
- Patterns (stripes, dots, checks) are large: 5-8 stripes on a torso. Use crisp borders: texture, separate material, or `paint` in the kit.
- Glasses, earrings, hats: thick enough to read (tube radius at least .01), exaggerated by 20%.

## 7. Color and shading
- Bright, slightly warm palette: skin, hair, top, bottom, shoes, one accent. Hair and top must differ clearly in value.
- Two-tone shading with a soft step. Shadow is a **more saturated, darker version of the same color** (skin toward orange-red), never gray.
- Contour: thin (.007-.01 HU), in a dark tone of each part's color. Skip it on drawn features.
- Drawn features are unlit, so eyes and mouth stay clear in shadow.
- Dark skin needs the same care: lines still darker than the skin, blush redder rather than pinker, shadows not crushed to black.

## 8. Rig and game
- Bones: hips, chest, head; upper arm, forearm, hand; thigh, shin, foot. Face, hair, glasses follow the head at weight 1.
- Animate with big poses, squash and stretch, head tilts and jumps. Small movements vanish.
- Budget: 5k-15k triangles, plus as many for an exported contour mesh. A shader contour avoids that cost.
- Move face drawings into a texture atlas for many characters on screen; swap frames for expressions.
- Make parts swappable (`core/character-editor.md`): 5 heads x 6 eyes x 10 hairstyles already gives 300 combinations.

## 9. Order
Egg head and bell body as a silhouette; hair opening and mass; face; clothes and colors; accent; contour; pose. Check at 100 pixels high: if the character is not recognizable
there, simplify further.

## 10. Failures
| Symptom | Cause and fix |
|---|---|
| Creepy doll | realistic eyes, lips or nostrils on a chibi head: draw the face |
| Shrunken adult | shoulders too wide, neck visible, waist or muscles: use the table |
| Dirty shadows on the face | bumps in the head or unmodified normals |
| Hair looks like a helmet | no dark cut edge, no notch or asymmetry, no shine |
| Brim or shelf around the top of the hair | shell made by offsetting an imprecise shape: use one egg formula |
| Features swim apart | face too spread out: keep eyes, nose, mouth in the middle 60% |
| Everyone looks alike | vary head shape, hair silhouette and eye type before colors |
| Ragged stripes | pattern finer than the mesh, or simplified before painting |

Demonstration: `../starters/toy-avatar/`, six characters defined only by data.
