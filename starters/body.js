/* One body for every style. Two bases, male and female, and the sliders of a character editor.
 * There is no anime torso or realistic torso: a style only changes the frame (heads tall, slimness, amount of anatomy), see STYLE.
 *
 *   body: { base: 'female', type: 'athletic', hips: 1.1, bust: .8 }
 *
 * Every slider is a multiplier: 1 = the base as it is, .8 clearly less, 1.2 clearly more. A slider you give wins over the type.
 * Unit: 1 = head height. +y up, +z front, feet on y = 0, the character's left is +x. */
const K = require('../scripts/sdfkit.js');
const { clamp, mix, smooth, add, vsub, dot, cross, norm, ell, cap, uni, loft } = K;
const { abs, hypot, sqrt, sin, cos, exp, PI, max, min } = Math;

// name: [smallest, largest, meaning]. Beyond these limits parts break or fold into each other
const SLIDERS = {
  weight: [.6, 2, 'fat: belly, waist, hips, thighs, upper arms'],
  muscle: [.4, 2.2, 'chest, back, shoulders, arms, thighs, calves'],
  shoulders: [.75, 1.4, 'shoulder width'],
  chest: [.8, 1.35, 'rib cage width and depth'],
  bust: [0, 2, 'breast size; 0 = flat. Base male starts at 0'],
  waist: [.75, 1.6, 'waist width'],
  belly: [.6, 2, 'belly forward and down'],
  hips: [.8, 1.35, 'hip width'],
  glutes: [.5, 1.8, 'volume of the buttocks'],
  thighs: [.75, 1.5, 'thickness of the thighs'],
  calves: [.75, 1.4, 'thickness of the lower legs'],
  arms: [.75, 1.6, 'thickness of the arms'],
  neck: [.75, 1.5, 'thickness of the neck'],
  handSize: [.8, 1.4, 'size of the hands'],
  footSize: [.8, 1.4, 'size of the feet'],
  torsoLength: [.85, 1.2, 'length of the trunk'],
  legLength: [.7, 1.2, 'length of the legs'],
  armLength: [.8, 1.2, 'length of the arms'],
};
// ready combinations, each only a set of sliders. Copy one and change it: they are starting points
const TYPES = {
  average: {},
  slim: { weight: .78, muscle: .75, shoulders: .96, bust: .75, glutes: .85 },
  athletic: { muscle: 1.35, weight: .92, shoulders: 1.05, waist: .96, glutes: 1.1 },
  muscular: { muscle: 1.9, shoulders: 1.12, chest: 1.1, neck: 1.2, arms: 1.08 },
  curvy: { weight: 1.1, bust: 1.4, waist: .95, hips: 1.12, glutes: 1.3, thighs: 1.12 },
  heavy: { weight: 1.7, belly: 1.4, neck: 1.15, bust: 1.3 },
  stocky: { shoulders: 1.15, chest: 1.12, muscle: 1.4, weight: 1.2, legLength: .84, armLength: .93, handSize: 1.15, footSize: 1.12, neck: 1.2 },
  lanky: { weight: .75, muscle: .7, shoulders: .95, legLength: 1.07, armLength: 1.07, torsoLength: .97, handSize: 1.06 },
  elder: { muscle: .6, shoulders: .93, chest: .96, belly: 1.2, bust: .85, glutes: .7, calves: .9 },
  teen: { weight: .85, muscle: .75, shoulders: .92, chest: .92, arms: .94 },
  child: { weight: 1, muscle: .5, shoulders: .84, chest: .88, waist: 1.1, belly: 1.1, legLength: .88, torsoLength: .92, armLength: .92, arms: .96, neck: .85 },
};
const YOUNG = { teen: { bust: 0, hips: .92, glutes: .75 }, child: { bust: 0, hips: .85, glutes: .6 } }; // fixed, neutral trunk without adult curves
// what a style changes. width: thickness of the whole body; crotch, chin: heights that set the proportions; detail: 1 anatomy .. 0 smooth
const STYLE = {
  realistic: { crotch: 3.52, chin: 6.5, width: { male: 1, female: 1 }, ankle: .3, upperArm: 1.36, foreArm: 1.1, stance: 0, detail: 1, hand: .8, arm: 42 },
  anime: { crotch: 3.5, chin: 6, width: { male: .76, female: .69 }, ankle: .4, upperArm: 1.16, foreArm: 1.06, stance: .022, full: 1, detail: .15, hand: .7, arm: 36 },
};

// readable values: base, type and sliders resolved to one flat list
function resolve(spec = {}) {
  if (typeof spec === 'string') spec = { base: spec };
  const { base = 'female', type = 'average', ...own } = spec, list = o => Object.keys(o).join(', ');
  if (!/^(male|female)$/.test(base)) throw new Error(`body.base must be 'male' or 'female', got "${base}"`);
  if (!TYPES[type]) throw new Error(`body.type "${type}" does not exist. Available: ${list(TYPES)}`);
  const out = { base, type }, young = YOUNG[type];
  for (const k of Object.keys(own)) {
    if (!SLIDERS[k]) throw new Error(`body: "${k}" does not exist. Available: base, type, ${list(SLIDERS)}`);
    if (typeof own[k] !== 'number' || !isFinite(own[k])) throw new Error(`body.${k} must be a number, 1 = normal, got ${JSON.stringify(own[k])}`);
    if (young && k in young) throw new Error(`body.${k} cannot be combined with type '${type}': it keeps a neutral trunk. Remove it`);
  }
  for (const [k, [lo, hi]] of Object.entries(SLIDERS)) {
    let v = own[k] ?? (young && young[k]) ?? (k === 'bust' && base === 'male' ? 0 : TYPES[type][k] ?? 1);
    if (v < lo || v > hi) { console.log(`NOTE: body.${k} ${v} is outside ${lo} .. ${hi} and was limited (${SLIDERS[k][2]}).`); v = clamp(v, lo, hi); }
    out[k] = v;
  }
  return out;
}

// cross-sections of the trunk: height, then half width, front, back, center z as [male, female], roundness. Same table as human/torso.md
const RINGS = [
  [3.52, [.5, .54], [.2, .2], [.24, .24], [-.05, -.05], 2], [3.72, [.69, .73], [.3, .3], [.43, .45], [-.03, -.03], 2.2], [3.98, [.68, .7], [.34, .33], [.4, .43], [-.02, -.02], 2.2],
  [4.3, [.62, .6], [.34, .32], [.31, .31], [0, 0], 2.2], [4.68, [.55, .47], [.34, .3], [.27, .24], [.01, .01], 2.2], [5.08, [.63, .53], [.41, .35], [.35, .3], [-.01, -.01], 2.3],
  [5.48, [.71, .58], [.44, .38], [.41, .35], [-.03, -.03], 2.3], [5.78, [.7, .58], [.37, .32], [.38, .33], [-.06, -.06], 2.2], [6.0, [.58, .48], [.26, .26], [.29, .29], [-.09, -.09], 2], [6.18, [.4, .33], [.18, .18], [.22, .22], [-.11, -.11], 2]];
/* The anime trunk: slim limbs, but a full trunk. With a trunk as thin as the limbs a person looks like a board from the side.
 * Same heights; half width, front, back in body units, [male, female]. The belly lies forward, the small of the back is hollow, chest and seat go back. */
const FULL = [
  [3.42, [.16, .17], [.1, .1], [.13, .13], 2], [3.7, [.42, .45], [.235, .235], [.29, .29], 2.1], [3.98, [.555, .595], [.33, .34], [.36, .36], 2.2],
  [4.3, [.525, .525], [.36, .37], [.31, .295], 2.2], [4.68, [.47, .395], [.365, .36], [.25, .19], 2.2], [5.08, [.505, .41], [.385, .345], [.31, .245], 2.3],
  [5.48, [.565, .455], [.4, .33], [.395, .335], 2.4], [5.78, [.56, .45], [.36, .285], [.41, .355], 2.3], [6.02, [.46, .37], [.26, .2], [.37, .32], 2.1], [6.2, [.31, .25], [.14, .11], [.31, .27], 2], [6.36, [.16, .13], [.04, .03], [.24, .21], 2]];
/* Anime legs in body units: along the segment, half width, front, back. Hip and thigh are one line that is widest at the top of the thigh;
 * from the side the thigh swells forward, the calf back, so the leg is a long S and not a post. */
const LEGS = {
  hip: [.315, .34], knee: [.315, .33, -.05], ankle: [.31, .325, -.12],
  thigh: [[[0, .262, .295, .31], [.17, .268, .305, .3], [.42, .238, .285, .262], [.61, .208, .25, .23], [.8, .178, .215, .2], [1, .166, .175, .2], [1.12, .168, .155, .215]],
    [[0, .28, .295, .31], [.17, .292, .312, .305], [.42, .243, .285, .262], [.61, .203, .245, .226], [.8, .169, .208, .196], [1, .154, .166, .194], [1.12, .157, .146, .208]]],
  shin: [[[-.12, .172, .198, .2], [0, .166, .175, .2], [.08, .168, .16, .215], [.28, .188, .14, .275], [.45, .172, .11, .258], [.65, .134, .1, .185], [1, .108, .115, .125]],
    [[-.12, .16, .188, .196], [0, .154, .166, .194], [.08, .157, .148, .208], [.28, .177, .13, .262], [.45, .162, .1, .245], [.65, .124, .09, .172], [1, .098, .108, .116]]],
};
const near = (y, c, w) => exp(-(((y - c) / w) ** 2));

/* spec: base, type, sliders. style: a name from STYLE or an object with the same keys.
 * Returns distance fields (torso, core, armF, legF, upper, lower, clothed) and the joints for the skeleton. */
function makeBody(spec, style = 'realistic') {
  const s = resolve(spec), st = typeof style === 'string' ? STYLE[style] : style, i = s.base === 'female' ? 1 : 0, m = (a, b) => i ? b : a;
  const T = typeof st.width === 'number' ? st.width : st.width[s.base], crotch = st.crotch * s.legLength, chin = crotch + (st.chin - st.crotch) * s.torsoLength;
  const W = v => v * T, H = v => v < 3.52 ? v * crotch / 3.52 : crotch + (v - 3.52) * (chin - crotch) / 2.98, sy = (chin - crotch) / 2.98; // heights of the 7.5 head table in this figure
  const fat = s.weight - 1, mu = s.muscle - 1, fatP = max(0, fat), muP = max(0, mu), D = clamp(st.detail + muP * .5);

  // ---------- trunk ----------
  const A0 = !!st.full, fatW = A0 && fat > 0 ? fat * 1.45 : fat, kid = !!YOUNG[s.type], j = kid ? 0 : i, n0 = kid ? .9 : 1, fz = A0 ? m(.12, .13) : 0; // how much further forward the front of the full trunk lies
  const rings = (st.full ? FULL.map(([y, w, f, k, n]) => [y, ...[w, f, k].map(l => l.map(() => l[j] * n0 / T)), [0, 0], n]) : RINGS).map(([y, w, f, k, z, n]) => {
    const up = smooth(5.3, 5.9, y) * smooth(6.25, 6.1, y), ch = near(y, 5.45, .5), wa = near(y, 4.66, .42), hi = near(y, 3.82, .48);
    return { t: H(y), n, z: W(z[i]),
      w: W(w[i]) * (1 + (s.shoulders - 1) * .75 * up + (s.chest - 1) * ch + (s.waist - 1) * wa + (s.hips - 1) * hi + fatW * (.2 * ch + .52 * wa + .28 * hi) + mu * (.1 * ch + .07 * up)),
      f: W(f[i]) * (1 + (s.chest - 1) * ch + (s.waist - 1) * .7 * wa + fatW * (.2 * ch + .36 * wa + .14 * hi) + mu * .1 * ch + min(0, s.belly - 1) * .4 * wa),
      k: W(k[i]) * (1 + (s.chest - 1) * .8 * ch + (s.waist - 1) * .6 * wa + (s.glutes - 1) * .22 * hi + fatW * (.22 * ch + .4 * wa + .18 * hi) + mu * .14 * ch) };
  });
  const trunk = loft({ a: [0, 0, 0], b: [0, 1, 0], side: [1, 0, 0], dome: .6, rings });
  const bl = max(0, s.belly - 1) + fatP * .55, g = s.glutes ** .55, gz = (A0 ? -.265 : -.24) - .07 * (s.glutes - 1);
  const core = (px, y, z) => { // rib cage to pelvis, without arms, chest and neck
    const x = abs(px); let d = trunk(x, y, z);
    if (bl > .02) d = uni(d, ell(x, y, z, 0, H(4.32 - .06 * bl), W(.1 + .1 * bl) + fz, W(.42 + .16 * bl), sy * (.46 + .04 * bl), W(.24 + .3 * bl)), W(.22));
    return uni(d, ell(x, y, z, W(.31) * mix(1, s.hips, .7), H(3.72), W(gz), W(m(.31, .33)) * mix(g, 1, .4), sy * .33 * mix(g, 1, .3), W(.27) * g), W(mix(.16, .1, D)));
  };
  const sh = [W(m(.8, .69)) * s.shoulders * (1 + .05 * mu + .04 * fat), H(5.93) + (A0 ? .075 * sy : 0), A0 ? -.05 : W(-.08)], big = (1 + .17 * mu + .08 * fat) * mix(1, s.arms, .6);
  const neckR = min(W(m(.25, A0 ? .212 : .2)) * s.neck * (1 + .22 * mu + .16 * fat), .32), nTop = chin + .28, nz = mix(-.045, -.07, D);
  const b = s.bust, r = W(A0 ? .25 : .215) * b ** .45, bc = [W((A0 ? .29 : .27) + .025 * (b - 1)), H(A0 ? 5.47 : 5.42) - W(.05) * (b - 1), W((A0 ? .36 : .235) + .05 * (b - 1)) + W(m(.05, 0))];
  const bust = b > .05 ? (x, y, z) => uni(ell(x, y, z, ...bc, r, r * .97, r * .95), cap(x, y, z, W(.33), H(A0 ? 5.86 : 5.78), W(A0 ? .17 : .12), ...bc, W(.08), r * (A0 ? .88 : .8)), W(.12)) : null; // teardrop: full below, fading up into the chest
  const chestM = 1 + .3 * mu, young = !!YOUNG[s.type] || !!st.young; // young: smooth trunk, no chest plates
  const torsoOf = cloth => (px, y, z) => {
    const x = abs(px); let d = core(x, y, z);
    d = uni(d, cap(x, y, z, W(.14), H(A0 ? 6.3 : 6.34), W(-.16), sh[0] * .77, H(6.05) + (A0 ? .06 : 0), W(-.12), W(m(.13, .08)) * (1 + .5 * mu), W(.12)), W(.16));                                                // trapezius slope
    if (!young && (m(1, 0) || D > .1)) d = uni(d, ell(x, y, z, W(.3), H(A0 ? 5.6 : 5.55), W(m(.17, .1) + fz), W(m(.37, .3)), sy * m(.25, .2), W(m(.23, .18)) * chestM), W(A0 ? .26 : .16));                                     // chest plates
    if (D > .3) d = uni(d, ell(x, y, z, W(.3), H(5.62), W(-.2), W(m(.27, .22)), sy * .36, W(m(.2, .16)) * (1 + .2 * mu)), W(.14));                                                    // shoulder blade
    if (muP > .15) d = uni(d, ell(x, y, z, W(m(.5, .4)), H(5.3), W(-.12), W(.16) * (1 + .5 * muP), sy * .42, W(.2)), W(.16));                                                          // latissimus: the V shape
    if (bust) { d = uni(d, bust(x, y, z), W(A0 ? .17 : mix(.1, .07, D))); if (cloth) d = uni(d, cap(x, y, z, 0, bc[1] + r * .1, bc[2] - r * .1, bc[0], bc[1], bc[2], r * .86, r * .92), W(.1)); } // cloth bridges the gap between high points
    if (D > .5) d = uni(d, cap(x, y, z, W(.07), H(6.13), W(.09), sh[0] * .83, H(6.12), W(-.02), W(.026)), W(.07));                                                                    // collarbone
    d = uni(d, cap(x, y, z, 0, H(6.02), W(-.15), 0, nTop, nz, neckR * 1.05, neckR), W(.14));                                                                                         // neck
    if (D > .5) d = uni(d, cap(x, y, z, .24, chin + .3, -.09, W(.07), H(6.14), W(.06), .035, W(.04)), .06);                                                                           // neck muscle, ear to pit of the neck
    return uni(d, ell(x, y, z, sh[0] - W(.04), sh[1] - sy * .09, sh[2], W(m(.235, .185)) * big, sy * m(.25, .21) * mix(1, big, .5), W(m(.24, .19) * (A0 ? 1.2 : 1)) * big), W(A0 ? .24 : .16));                // cap of the shoulder
  };
  const torso = torsoOf(false), clothed = bust ? torsoOf(true) : torso;

  // ---------- limbs: axis points, then rings measured along each segment ----------
  const A = st.arm * PI / 180, ad = [sin(A), -cos(A), 0], La = st.upperArm * s.armLength, Lf = st.foreArm * s.armLength, el = add(sh, ad, La), wr = add(add(el, ad, Lf), [0, 0, .095 * Lf]), side = [ad[1], -ad[0], 0];
  const ag = m(1, .82) * s.arms * (A0 ? 1.12 : 1), up = 1 + .34 * fat + .2 * mu, fo = 1 + .18 * fat + .13 * mu; // joints hardly change with fat or muscle
  const R = (list, k) => list.map(([t, w, f, q = f, e = 1]) => ({ t, w: W(w) * k(e), f: W(f) * k(e), k: W(q) * k(e) }));
  const upperArm = loft({ a: sh, b: el, side, rings: R([[-.02, .19, .2, .2, 1], [.16, .222, .22, .22, 1], [.36, .19, .2, .2, 1], [.6, .172, .2, .18, 1], [.85, .15, .15, .15, .4], [1, .142, .135, .15, .2]], e => ag * mix(1, up, e)) });
  const foreArm = loft({ a: el, b: wr, side, rings: R([[-.04, .14, .135, .145, .2], [.2, .175, .165, .15, 1], [.45, .155, .14, .13, .8], [.75, .117, .1, .1, .3], [1.02, .115, .082, .082, .1]], e => ag * mix(1, fo, e)) });
  const armF = (px, y, z) => { const x = abs(px); return uni(upperArm(x, y, z), foreArm(x, y, z), W(.08)); };
  const hx = mix(1, s.hips, .7), leg = l => l[j].map(([t, w, f, q], n) => ({ t, w: w * n0, f: f * n0, k: q * n0 })), hip = A0 ? [LEGS.hip[j] * hx * n0, H(3.72), 0] : [W(m(.36, .37)) * hx + st.stance, H(3.72), W(-.04)], kn = A0 ? [LEGS.knee[j] * mix(1, hx, .5) * n0, H(2.08), LEGS.knee[2]] : [W(m(.3, .27)) * mix(1, hx, .5) + st.stance, H(2.08), 0], an = A0 ? [LEGS.ankle[j] * n0, st.ankle, LEGS.ankle[2]] : [W(.26) + st.stance, st.ankle, W(-.08)];
  const tg = s.thighs, tm = 1 + .3 * fatW + .1 * mu, cg = s.calves, cm = 1 + .2 * fatW + .15 * mu;
  const grow = (l, a, b) => leg(l).map((r, n) => { const v = mix(1, b, a[n]); return { t: r.t, w: r.w * v, f: r.f * v, k: r.k * v }; }); // how much each ring follows fat, muscle and its slider
  const thigh = loft({ a: hip, b: kn, side: [-1, 0, 0], rings: A0 ? grow(LEGS.thigh, [1, 1, 1, .8, .5, .15, .1], tm * tg) : R([[0, .35, .33, .36, 1], [.16, .35, .35, .35, 1], [.45, .3, .33, .29, 1], [.75, .235, .25, .23, .6], [.95, .222, .225, .2, .15], [1.05, .21, .215, .19, .1]], e => m(1, .98) * mix(1, tm * tg, e)) });
  const shin = loft({ a: kn, b: an, side: [-1, 0, 0], rings: A0 ? grow(LEGS.shin, [.2, .15, .4, 1, 1, .4, .1], cm * cg) : R([[-.05, .215, .22, .19, .1], [.08, .2, .2, .2, .4], [.3, .222, .165, .275, 1], [.5, .19, .15, .225, 1], [.8, .125, .12, .13, .3], [1, .12, .125, .13, .1]], e => m(1, .95) * mix(1, cm * cg, e)) });
  const legF = (px, y, z) => { const x = abs(px); return A0 ? mix(thigh(x, y, z), shin(x, y, z), smooth(kn[1] + .17, kn[1] - .17, y)) : uni(thigh(x, y, z), shin(x, y, z), W(.1)); };

  // ---------- helpers for clothes and rigs ----------
  // position along the arm: 0 shoulder, 1 elbow, 2 wrist
  const hy = norm(vsub(wr, el)), Lw = hypot(...vsub(wr, el)), along = (px, y, z) => { const p = [abs(px), y, z], a = dot(vsub(p, sh), ad) / La; return a < 1 ? a : 1 + dot(vsub(p, el), hy) / Lw; };
  const cy = crotch, apart = (x, y, gap = .014) => y < cy ? gap - abs(x) - .3 * smooth(cy - .14, cy, y) : -9; // legs never touch: otherwise both sides mesh into one piece and tear as soon as the character walks
  const upper = (x, y, z) => uni(torso(x, y, z), armF(x, y, z), W(.12));
  const lower = (x, y, z, grow = 0) => max(uni(core(x, y, z), legF(x, y, z), A0 ? .2 : W(.08)) - grow, apart(x, y));
  // frame of the hand: hy to the fingers, hz back of the hand (outward), hx thumb side (forward)
  const h0 = norm(cross([0, 0, 1], hy)), hz = h0[0] < 0 ? h0.map(v => -v) : h0, hxv = cross(hy, hz);
  return { shape: s, female: !!i, m, T, W, H, crotch, chin, core, torso, clothed, armF, legF, upper, lower, apart, along, sh, el, wr, hip, kn, an, ad, hy, hz, hx: hxv, neckR, hs: st.hand * m(1, .91) * s.handSize * (st.handScale ?? 1), bust: b > .05 ? { c: bc, r } : null };
}

const help = () => `body: { base: 'male' | 'female', type, sliders }\n  types: ${Object.keys(TYPES).join(', ')}\n` + Object.entries(SLIDERS).map(([k, [lo, hi, t]]) => `  ${k.padEnd(12)} ${lo} .. ${hi}   ${t}`).join('\n');
module.exports = { makeBody, resolve, SLIDERS, TYPES, STYLE, help };
