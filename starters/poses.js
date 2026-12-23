/* Body poses as clips of a rigged person: arms by name or by the place the hand should reach, other bones by angles.
 *   poses: { command: { L: 'staff', R: { arm: 'forward', hand: 'point' }, head: [0, -15, 0] } }   ->  clip "pose|command"
 * L, R        'forward' ... (see ARM), or a point [x, y, z] for the wrist in the axes of the figure, or { arm: name or point, hand: a pose of hands.js }
 * other keys  bones: degrees around x, y, z, added to the rest pose
 * A hand that holds something keeps the object upright. The mesh itself stays in the rest pose, as a game expects it. */
const K = require('../scripts/sdfkit.js'), { Q } = require('./hands.js');
const { add, vsub, dot, cross, norm, clamp } = K, { hypot, acos, sqrt, PI, max, min, sin, cos } = Math;

// wrist seen from the shoulder, as a share of the arm length: [outward, up, forward]
const ARM = { forward: [-.05, .02, .96], up: [.18, .95, .1], side: [.95, .05, .1], staff: [.32, -.5, .52], hip: [.12, -.68, .1], chest: [-.42, -.2, .42], raise: [.5, .45, .5], down: [.2, -.96, .1] };

const quat = (x, y, z) => { // degrees around x, y, z in the order of three.js, like --pose of the preview
  const [cx, cy, cz] = [x, y, z].map(v => cos(v * PI / 360)), [sx, sy, sz] = [x, y, z].map(v => sin(v * PI / 360));
  return [sx * cy * cz + cx * sy * sz, cx * sy * cz - sx * cy * sz, cx * cy * sz + sx * sy * cz, cx * cy * cz - sx * sy * sz];
};
const turn = (a, b, limit = 180) => { // shortest turn from direction a to direction b
  a = norm(a); b = norm(b); let n = cross(a, b); if (hypot(...n) < 1e-6) n = Math.abs(a[0]) < .9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]); return Q.axis(n, min(limit, acos(clamp(dot(a, b), -1, 1)) * 180 / PI));
};

/* two-bone reach. bones: rest pose; to: place of the wrist; shaft: direction of a held handle in the rest pose */
function reach(bones, side, to, shaft) {
  const at = n => { const b = bones.find(q => q.name === `${n}.${side}`); if (!b) throw new Error(`poses: no bone ${n}.${side}`); return b.head; }, S = at('upperarm'), E = at('forearm'), W = at('hand'), a = hypot(...vsub(E, S)), b = hypot(...vsub(W, E)), sx = side === 'L' ? 1 : -1;
  if (typeof to === 'string') { const v = ARM[to]; if (!v) throw new Error(`poses: arm "${to}" does not exist. Available: ${Object.keys(ARM).join(', ')}, or a point [x, y, z]`); to = add(S, [v[0] * sx, v[1], v[2]], a + b); }
  if (!Array.isArray(to) || to.length !== 3 || to.some(v => !isFinite(v))) throw new Error('poses: an arm needs a name or a point [x, y, z]');
  const u = norm(vsub(to, S)), D = clamp(hypot(...vsub(to, S)), Math.abs(a - b) + .15 * a, (a + b) * .995), c = clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1);
  let h = [.55 * sx, -1, -.35]; h = add(h, u, -dot(h, u)); if (hypot(...h) < .05) h = add([sx, 0, 0], u, -dot([sx, 0, 0], u)); h = norm(h); // the elbow points down, a little out and back
  const E2 = add(add(S, u, a * c), h, a * sqrt(max(0, 1 - c * c))), W2 = add(S, u, D), q1 = turn(vsub(E, S), vsub(E2, S)), g2 = turn(Q.rot(q1, vsub(W, E)), vsub(W2, E2)), G = Q.mul(g2, q1);
  const inside = (g, q) => Q.mul(Q.mul(Q.inv(q), g), q), out = [{ bone: `upperarm.${side}`, q: q1 }, { bone: `forearm.${side}`, q: inside(g2, q1) }];
  if (shaft) out.push({ bone: `hand.${side}`, q: inside(turn(Q.rot(G, shaft), [0, 1, 0], 60), G) });
  return out;
}

/* rigs, built: from hands.js, for `hand`; shafts: { L: direction } of held objects */
function poseClips(poses, bones, { rigs = [], built = {}, shafts = {} } = {}) {
  return Object.entries(poses || {}).map(([name, set]) => { const list = [], where = `poses.${name}`;
    for (const [k, v] of Object.entries(set)) {
      if (k === 'L' || k === 'R') { const o = typeof v === 'string' || Array.isArray(v) ? { arm: v } : v; for (const e of Object.keys(o)) if (!['arm', 'hand'].includes(e)) throw new Error(`${where}.${k}: "${e}" does not exist. Available: arm, hand`);
        if (o.arm) list.push(...reach(bones, k, o.arm, shafts[k])); if (o.hand) { const r = rigs.find(g => g.side === k); if (r) list.push(...r.clip(built[k], o.hand).map(t => ({ bone: t.bone, q: t.turn }))); } continue; }
      if (!bones.some(b => b.name === k)) throw new Error(`${where}: no bone "${k}". Use L, R (arms) or one of: ${bones.filter(b => !b.finger).map(b => b.name).join(', ')}`);
      if (!Array.isArray(v) || v.length !== 3) throw new Error(`${where}['${k}'] must be [x, y, z] in degrees`); list.push({ bone: k, q: quat(...v) });
    }
    return { name: 'pose|' + name, tracks: list.map(t => ({ bone: t.bone, times: [0, .1], values: [...t.q, ...t.q] })) }; });
}
module.exports = { ARM, reach, poseClips, quat, turn };
