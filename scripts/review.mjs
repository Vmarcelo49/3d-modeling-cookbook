#!/usr/bin/env node
/* One command after every build: checks the file and draws one picture with everything worth looking at.
 *   node review.mjs model.glb [review.png] [--style toon|clay|color] [--static 1] [--extra q@hand.R,front@foot.L] [--mitten 1: hands without fingers are wanted]
 * Rows: whole body, body in a walking pose, close-ups of the head, for people also the hands (the last one as a fist, from the clip in the file) and moments of the movements. A clip "pose|..." in the file is shown too; a person without legs gets views from above and below. Then open the picture and answer the questions printed below it. */
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const pos = [], o = { style: 'toon' }; for (let i = 2, a = process.argv; i < a.length; i++) a[i].startsWith('--') ? o[a[i].slice(2)] = a[++i] : pos.push(a[i]);
if (!pos[0]) { console.error('usage: node review.mjs model.glb [review.png]'); process.exit(2); }
const here = dirname(fileURLToPath(import.meta.url)), out = pos[1] || pos[0].replace(/\.glb$/i, '') + '-review.png', b = readFileSync(pos[0]), g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), rig = !!g.skins, clips = (g.animations || []).map(a => a.name), bone = n => (g.nodes || []).some(k => k.name === n), hands = bone('index1.L') && bone('index1.R'), person = (g.nodes || []).some(n => n.name === 'head'), beast = (g.nodes || []).some(n => /^(hindpaw|forepaw)/.test(n.name || ''));
const first = o.built && !existsSync(out); // a builder made this file for the first time
const kind = o.kind || (beast ? 'creature' : person ? 'person' : 'prop');
const poses = clips.filter(c => c.startsWith('pose|')), legless = person && !beast && rig && !bone('thigh.L') && !bone('shin.L');
const swings = clips.includes('move|walk') && (g.nodes || []).some(n => /^(skirt-front|cape|panel)1/.test(n.name || '')); // cloth on its own bones is only right in a clip
const MOVES = ['side@move|walk~0', 'side@move|walk~.25', 'side@move|run~0', 'q@move|jump-start~1', 'q@move|attack~.2', 'q@move|attack~.36', 'q@move|hurt~.05', 'side@move|death~1'];
const FACE = ['front@head@face|happy', 'q@head@face|angry', 'front@head@face|surprised', 'side@head@face|happy'];
const BEAST = ['side@move|walk~.12', 'side@move|walk~.37', 'side@move|run~0', 'side@move|run~.25', 'side@move|run~.5', 'back@move|walk~.1', 'front@move|fly~.25', 'q@move|fly~.6'];
const views = kind === 'weapon' ? ['q', 'side', 'front', 'qback', 'back', 'top', 'below', 'scale'] : ['front', 'q', 'side', 'back', ...(rig && person ? [...(poses[0] ? ['front@' + poses[0], legless ? 'q@' + poses[0] : swings ? 'q@move|walk~.12' : 'q@pose'] : legless ? ['q@head', 'qback'] : swings ? ['front@move|walk~.12', 'q@move|walk~.62'] : ['front@pose', 'q@pose']), 'scale', 'qback@head'] : ['qback', 'top', 'below', 'scale']), ...(person ? ['front@head', 'q@head', 'side@head', 'back@head'] : []), ...(person && !beast && hands ? ['front@hand.R', 'back@hand.R', 'front@hand.L', clips.includes('hand.L|fist') ? 'front@hand.L@hand.L|fist' : 'back@hand.L'] : []), ...(legless ? ['top', 'below', 'qback', poses[1] ? 'q@' + poses[1] : 'side@hand.R'] : []), ...((beast ? BEAST : person ? [...FACE, ...MOVES] : []).filter(v => clips.includes(v.split('@').find(t => t.includes('|')).split('~')[0]))), ...(o.extra ? o.extra.split(',') : [])];
const run = (f, a) => spawnSync(process.execPath, [join(here, f), ...a], { encoding: 'utf8' });
const c = run('check.mjs', [pos[0], ...(o.static || /weapon|vehicle|prop|building/.test(kind) ? ['--static', '1'] : []), '--kind', kind, ...(kind === 'weapon' ? ['--held', '1'] : []), ...(o.max ? ['--max', o.max] : []), ...(o.mitten ? ['--mitten', '1'] : [])]); process.stdout.write(c.stdout + c.stderr);
const p = run('preview.mjs', [pos[0], out, '--style', o.style, '--views', views.join(), '--cols', '4', '--size', o.size || '430', '--person', o.person || '1.65']); if (p.status) { process.stdout.write(p.stdout + p.stderr); process.exit(p.status); }
const last = 'Colors. YES if you can name one main, one second, one accent, and light and dark parts lie next to each other.', words = 'Go through the request word by word. YES if each named item is visible in the first row without zooming.';
const size = 'Size, view "scale". YES if the model has a believable size next to the gray person and the door (table: core/scale.md).';
const ASK = {
  person: `1. Cover the head row and squint at "front". YES if you could name the role from the outline alone and one shape clearly leaves the body outline.
2. Go through the request word by word. YES if each named item is visible in "front" or "back" without zooming; small items should be about as large as a fist.
3. Straps, belts, handles, hems. YES if both ends meet something and no lower layer shows through as a patch.
4. Hair or top, "side" and "back". YES if there are separate large shapes with volume; NO for a smooth helmet or a flat strip.
5. Arms, legs, torso. YES if each gets thicker and thinner along its length; NO for tubes or boxes.
6. Pose row. YES if clothes and objects moved with the body and held objects stay in the hand.
7. Head row. YES if nose, lips and chin make a clear profile in "side", at least one eye shows there, brows and ears (or hair over them) are present, and a neck clearly narrower than the head carries it; NO for an egg with painted eyes, hair over the eyes, or a head sunk into the shoulders.
8. Hands. YES if five separate fingers and a thumb on the inner side are visible, held objects lie inside the fist, and the fist closes. An empty stiff hand on an acting character is a NO: choose a pose (human/hands.md).
9. Colors. YES if you can name one main, one second, one accent, and the accent appears in at least three places.
10. ${size}`,
  creature: `1. Squint at "side". YES if a stranger would name this animal from the outline alone; NO if it could be another one (then: muzzle length, ears, neck, tail).
2. ${words}
3. Legs in "side". YES if front and hind legs bend differently, the hind knee points forward, its heel lies straight below the end of the rump and the foot under the heel; NO if the rump hangs over the legs like a shelf.
4. Head row. YES if eyes sit symmetrically on the surface, nothing floats, and the expression fits the request.
5. Markings. YES if their borders are smooth and continue over chest, belly and legs without torn patches.
6. Ears, horns, wings, hair. YES if each grows out of the body at a thick root.
7. Rows with movements. YES if knee, heel and elbow bend like those of the real animal, no knee or paw sticks through the trunk, the way it moves fits its weight and character (moves), and wings beat without tearing.
8. ${last}
9. ${size}`,
  vehicle: `1. Squint at "side". YES if a stranger would name this vehicle from the outline alone, with one exaggerated feature (wheels, nose, wings, cabin).
2. ${words}
3. Stance. YES if wheels, legs or keel touch the ground line and look large enough to carry the body.
4. "front", "back" and "top". YES if every side has something to look at (lights, windows, grille, exhaust, rails); NO for an empty wall.
5. Surfaces. YES if edges catch light and no wheel, floor or inner part pokes through the body ("top" and "below" show it best).
6. Sizes. YES if there are a few large, some medium and some small shapes; NO if everything is equally large.
7. Attached parts. YES if each is held by something (foot, arm, axle, bracket).
8. ${last}
9. ${size}`,
  weapon: `1. Squint at "side". YES if a stranger would name this weapon from the outline alone and one feature is clearly exaggerated.
2. ${words}
3. Grip. YES if a fist (.09 wide) fits on it and nothing is in its way.
4. "front". YES if blades thin out to the edge and bodies have real width; NO for a cardboard cutout.
5. Joints. YES if blade, guard, grip, barrel visibly run into each other, with no gap.
6. Sizes. YES if there is one large shape, two or three medium ones and few small ones.
7. ${last}
8. ${size}`,
  prop: `1. Squint at "q". YES if a stranger would name the object from the outline alone.
2. ${words}
3. YES if parts visibly rest on or run into each other.
4. YES if edges catch light and there are large, medium and small shapes.
5. ${last}
6. ${size}` };
if (legless) ASK.person = ASK.person.replace('5. Arms, legs, torso.', '5. Arms, torso, limbs.').replace('6. Pose row.', '6. Views with a pose.') + `
11. Limbs instead of legs, "top" and "below". YES if each leaves the body at a thick root without a gap or a step, gets thinner toward the end, rests on the ground (or floats on purpose) and does not pass through its neighbor.`;
if (clips.some(c => c.startsWith('move|'))) ASK.person += `\n${legless ? 12 : 11}. Movements. YES if they fit who this person is (heavy, proud, tired: moves, human/movement.md) and no cloth tears, stretches between the legs or lets legs through.`;
if (clips.includes('face|happy')) ASK.person += `\n${legless ? 13 : 12}. Expressions. YES if happy, angry and surprised can be told apart at once, nothing shows through the closed eyes, and hair or glasses do not hide the mouth.`;
if (!ASK[kind]) { console.error(`--kind ${kind} unknown. Available: ${Object.keys(ASK).join(', ')}`); process.exit(2); }
console.log(`\nLOOK at ${out} and answer honestly, then fix every "no" (largest first) and build again:\n${ASK[kind]}\nOne "no" means: not finished. Fix it, build, look again. Hand over with an open "no" only after five rounds, and then name each one to the user.`);
if (first) console.log(`\nDRAFT: this is the first build. It is never the one to deliver. Look at the picture and write down its three weakest points: one about the outline or the idea (core/design.md), one about parts that hide, collide or look unfinished, one about color. Change the file for all three, build again, and compare.`);
process.exit(c.status);
