/* sdfkit: style-neutral modeling helpers. No dependencies, no character baked in.
 * Browser: <script src="sdfkit.js"></script> -> window.SDFKit    Node: require('./sdfkit.js')
 * Distances are negative inside. Units and axes are up to you (these docs use +y up, +z front). */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.SDFKit = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const { abs, min, max, sqrt, hypot, sin, floor, ceil, pow } = Math;

  // ---------- scalars ----------
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (x, y = 0, z = 0) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - floor(s); };
  function noise(x, y, z) {
    const i = floor(x), j = floor(y), k = floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), w = smooth(0, 1, z - k);
    const l = (b, c) => mix(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
    return mix(mix(l(0, 0), l(1, 0), v), mix(l(0, 1), l(1, 1), v), w);
  }

  // ---------- vectors ([x,y,z]) ----------
  const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const vsub = (a, b) => add(a, b, -1);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

  // ---------- primitives ----------
  function ell(x, y, z, cx, cy, cz, a, b, c) { // ellipsoid (approximate distance)
    x -= cx; y -= cy; z -= cz;
    const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / (a * a), y / (b * b), z / (c * c));
    return k1 ? k0 * (k0 - 1) / k1 : -min(a, b, c);
  }
  function cap(x, y, z, ax, ay, az, bx, by, bz, r1, r2 = r1) { // capsule, one radius per end
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz));
    return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - mix(r1, r2, t);
  }
  /* egg: one smooth closed form for stylized heads, bodies, animals. Centered on x = z = 0.
   *   lo, hi  bottom and top height   mid  height of the widest level   w half width   f / k depth to front / back
   *   down, up  fullness below / above the middle: 1.8 pointed, 2 round, 3-4 boxy.   Safe to offset (hair, helmets). */
  const egg = ({ lo, hi, mid = (lo + hi) / 2, w, f = w, k = f, down = 2, up = 2 }) => (x, y, z) => {
    const e = z > 0 ? f : k, r = hypot(x / w, z / e), L = y < mid ? mid - lo : hi - mid, u = abs(y - mid) / L, p = y < mid ? down : up;
    const g = r ** 2.1 + u ** p; if (g < 1e-6) return -min(w, e, L);
    const q = g ** (1 / 2.1), c = q / (2.1 * g), gr = r > 1e-6 ? 2.1 * r ** 1.1 * hypot(x / (w * w), z / (e * e)) / r : 0, gu = p * u ** (p - 1) / L;
    return max((q - 1) / max(1e-6, c * hypot(gr, gu)), -min(w, e, L));
  };
  function box(x, y, z, cx, cy, cz, a, b, c, r = 0) { // rounded box, half sizes a,b,c
    const X = abs(x - cx) - a + r, Y = abs(y - cy) - b + r, Z = abs(z - cz) - c + r;
    return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r;
  }

  // rod: chain of capsules through points, r(t) its radius along the way. For curtains of hair, tails, bent limbs
  const rod = (pts, r, N = 12) => {
    const c = curve(pts), q = Array.from({ length: N + 1 }, (_, i) => c(i / N)), R = q.map((_, i) => r(i / N));
    return (x, y, z) => { let d = 1e9; for (let i = 0; i < N; i++) d = min(d, cap(x, y, z, ...q[i], ...q[i + 1], R[i], R[i + 1])); return d; };
  };

  // ---------- combine ----------
  const uni = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); };
  const sub = (d, c, k) => -uni(-d, c, k);   // carve c out of d
  const int = (a, b, k) => -uni(-a, -b, k);

  /* loft: a solid described by cross-section rings along an axis. The workhorse for torso, limbs, feet, shoes.
   *   a, b   axis start and end        side  direction of the ring's "width" (made perpendicular to the axis)
   *   rings  [{t, w, f, k, x, z, n}]   t position 0..1 (may exceed it), w half width,
   *          f / k = extent toward front / back, front = side x axis,
   *          x / z = offset of the ring center (side / front), n = roundness (2 ellipse, 2.5-4 boxier)
   *   dome   how far the closed ends bulge past the first/last ring, as a fraction of that ring's smaller radius
   *          (1 = hemisphere, good for joints; .3 = nearly flat, good for heels and toe boxes)
   * Values are interpolated smoothly between rings, without overshoot, and flatten out at the end rings so the
   * dome joins without a crease.
   * It assumes radii change slowly along the axis: shape strong flares with an extra blended mass instead. */
  function loft({ a, b, side, rings, dome = 1 }) {
    const len = hypot(...vsub(b, a)), T = norm(vsub(b, a));
    const S = norm(add(side, T, -dot(side, T))), F = cross(S, T);
    const R = rings.map(r => ({ x: 0, z: 0, n: 2, k: r.f, ...r })).sort((p, q) => p.t - q.t);
    const keys = ['w', 'f', 'k', 'x', 'z', 'n'], m = R.length;
    const slope = {};
    for (const q of keys) { // monotone cubic (Fritsch-Carlson)
      const d = [], s = [];
      for (let i = 0; i < m - 1; i++) d.push((R[i + 1][q] - R[i][q]) / (R[i + 1].t - R[i].t));
      for (let i = 0; i < m; i++) s.push(i === 0 || i === m - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
      slope[q] = s;
    }
    const t0 = R[0].t, t1 = R[m - 1].t, v = {};
    return (x, y, z) => {
      const px = x - a[0], py = y - a[1], pz = z - a[2];
      const h = (px * T[0] + py * T[1] + pz * T[2]) / len, t = clamp(h, t0, t1);
      let i = 0; while (i < m - 2 && t > R[i + 1].t) i++;
      const A = R[i], B = R[i + 1], g = B.t - A.t, u = (t - A.t) / g, u2 = u * u, u3 = u2 * u;
      for (const q of keys) v[q] = (2 * u3 - 3 * u2 + 1) * A[q] + (u3 - 2 * u2 + u) * g * slope[q][i] + (3 * u2 - 2 * u3) * B[q] + (u3 - u2) * g * slope[q][i + 1];
      const X = abs(px * S[0] + py * S[1] + pz * S[2] - v.x), Zs = px * F[0] + py * F[1] + pz * F[2] - v.z, Z = abs(Zs);
      const w = v.w, e = Zs > 0 ? v.f : v.k, n = v.n;
      const qx = X / w, qz = Z / e, s = pow(qx, n) + pow(qz, n), k0 = pow(s, 1 / n);
      const r = min(w, e), over = (h < t0 ? t0 - h : h > t1 ? h - t1 : 0) * len, o = over / (r * dome), q = hypot(k0, o);
      if (q < 1e-4) return -r;
      // value / gradient length, with the dome as a third axis, so the distance is continuous across the end rings
      const c = k0 < 1e-4 ? 0 : pow(s, 1 / n - 1), gx = c * pow(qx, n - 1) / w, gz = c * pow(qz, n - 1) / e;
      return max((q - 1) * q / hypot(k0 * gx, k0 * gz, o / (r * dome)), -r);
    };
  }

  // ---------- meshing ----------
  /* surfaceNets(sdf, {lo, hi, h, color, eps}) -> {pos, nor, col, idx}
   * If the solid crosses the box, the mesh is left open there: use that to mesh a head or hand finer than the body. */
  function surfaceNets(sdf, { lo, hi, h, color, eps = h * .5, band = 8 }) {
    const [nx, ny, nz] = [0, 1, 2].map(i => ceil((hi[i] - lo[i]) / h) + 1);
    const st = [1, nx, nx * ny], f = new Float32Array(nx * ny * nz), Q = 5;
    for (let K = 0; K < nz; K += Q) for (let J = 0; J < ny; J += Q) for (let I = 0; I < nx; I += Q) {
      const far = sdf(lo[0] + (I + 2) * h, lo[1] + (J + 2) * h, lo[2] + (K + 2) * h), skip = abs(far) > band * h;
      for (let k = K; k < min(K + Q, nz); k++) for (let j = J; j < min(J + Q, ny); j++) for (let i = I; i < min(I + Q, nx); i++)
        f[i + nx * (j + ny * k)] = skip ? far : sdf(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
    }
    const id = new Int32Array(f.length).fill(-1), pos = [], idx = [];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const p = i + nx * (j + ny * k); let sx = 0, sy = 0, sz = 0, c = 0;
      for (let a = 0; a < 3; a++) for (let e = 0; e < 4; e++) {
        const o = [0, 0, 0]; o[(a + 1) % 3] = e & 1; o[(a + 2) % 3] = e >> 1;
        const q = p + o[0] + o[1] * nx + o[2] * nx * ny, A = f[q], B = f[q + st[a]];
        if ((A < 0) !== (B < 0)) { o[a] = A / (A - B); sx += o[0]; sy += o[1]; sz += o[2]; c++; }
      }
      if (c) { id[p] = pos.length / 3; pos.push(lo[0] + (i + sx / c) * h, lo[1] + (j + sy / c) * h, lo[2] + (k + sz / c) * h); }
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const p = i + nx * (j + ny * k);
      for (let a = 0; a < 3; a++) {
        const inside = f[p] < 0; if (inside === (f[p + st[a]] < 0)) continue;
        const u = st[(a + 1) % 3], v = st[(a + 2) % 3], q = [id[p - u - v], id[p - v], id[p], id[p - u]];
        if (!inside) q.reverse();
        idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      }
    }
    const nor = [], col = [];
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2];
      nor.push(...norm([sdf(x + eps, y, z) - sdf(x - eps, y, z), sdf(x, y + eps, z) - sdf(x, y - eps, z), sdf(x, y, z + eps) - sdf(x, y, z - eps)]));
      if (color) col.push(...color(x, y, z));
    }
    return { pos, nor, col: color ? col : null, idx };
  }

  // walk from `from` along `dir` until the surface; null when nothing is hit
  function project(sdf, from, dir, { reach = 5, step = .005, lift = 0 } = {}) {
    const d = norm(dir);
    for (let s = 0; s < reach; s += step) {
      const p = add(from, d, s);
      if (sdf(p[0], p[1], p[2]) < 0) return add(from, d, s - lift);
    }
    return null;
  }

  function curve(pts) { // Catmull-Rom through points, t in 0..1
    return t => {
      const m = pts.length - 1, s = clamp(t) * m, i = min(floor(s), m - 1), u = s - i;
      const p1 = pts[i], p2 = pts[i + 1], p0 = pts[i - 1] || add(p1, vsub(p1, p2)), p3 = pts[i + 2] || add(p2, vsub(p2, p1));
      return [0, 1, 2].map(c => .5 * (2 * p1[c] + (p2[c] - p0[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u * u + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * u * u * u));
    };
  }

  /* tube along points, with elliptical, tapering section. For locks, brows, lashes, laces, straps, horns.
   * out: point -> outward direction (thickness axis). w / th half width and half thickness. shape(t) profile.
   * section: [[u, v], ...] counterclockwise unit outline instead of an ellipse, e.g. a ridged lock of hair. */
  function tube(pts, { w, th = w, out = () => [0, 0, 1], shape = () => 1, color = [1, 1, 1], N = 16, M = 8, section, ease = t => t }) { // ease: spacing of the rings, t => sin(t * PI / 2) puts more of them near a round tip
    const ring = section || Array.from({ length: M }, (_, j) => [Math.cos(j / M * Math.PI * 2), sin(j / M * Math.PI * 2)]); M = ring.length;
    const c = curve(pts), pos = [], col = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = ease(i / N), q = c(t), T = norm(vsub(c(min(1, t + .01)), c(max(0, t - .01)))), S = norm(cross(T, norm(out(q)))), U = cross(S, T), f = max(shape(t), .001);
      const rgb = typeof color === 'function' ? color(t) : color;
      for (let j = 0; j < M; j++) {
        pos.push(...add(add(q, S, ring[j][0] * w * f), U, ring[j][1] * th * f)); col.push(...rgb);
        if (i < N) { const o = i * M + j, r = i * M + (j + 1) % M; idx.push(o, o + M, r, r, o + M, r + M); }
      }
    }
    for (let j = 1; j < M - 1; j++) idx.push(0, j, j + 1, N * M, N * M + j + 1, N * M + j);
    return { pos, nor: vertexNormals(pos, idx), col, idx };
  }

  // ---------- drawing on surfaces ----------
  /* 2D shapes for decals and cut-outs: functions (x, y) -> distance, negative inside. */
  const seg2 = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)); return [hypot(x - a[0] - dx * t, y - a[1] - dy * t), t]; };
  const S2 = {
    circle: (cx, cy, r) => (x, y) => hypot(x - cx, y - cy) - r,
    ellipse: (cx, cy, a, b) => (x, y) => { x -= cx; y -= cy; const k = hypot(x / a, y / b), g = hypot(x / (a * a), y / (b * b)); return g ? k * (k - 1) / g : -min(a, b); },
    // line through points; w = half width, taper(t) scales it from start to end
    stroke: (pts, w, taper = () => 1, N = 24) => {
      const c = curve(pts.map(p => [p[0], p[1], 0])), q = Array.from({ length: N + 1 }, (_, i) => c(i / N));
      return (x, y) => { let d = 1e9; for (let i = 0; i < N; i++) { const [r, t] = seg2(x, y, q[i], q[i + 1]); d = min(d, r - w * taper((i + t) / N)); } return d; };
    },
    // closed outline. Plain points make corners; smooth: true rounds it through the points
    poly: (pts, { smooth: sm = false, N = 6 } = {}) => {
      let P = pts;
      if (sm) { P = []; const m = pts.length, g = i => pts[(i + m) % m]; for (let i = 0; i < m; i++) for (let j = 0; j < N; j++) { const u = j / N, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; P.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u))); } }
      return (x, y) => { let d = 1e9, s = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { d = min(d, seg2(x, y, P[j], P[i])[0]); if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) s = -s; } return s * d; };
    },
    any: (...f) => (x, y) => min(...f.map(g => g(x, y))),
    all: (...f) => (x, y) => max(...f.map(g => g(x, y))),
    cut: (f, g) => (x, y) => max(f(x, y), -g(x, y)),
    flip: f => (x, y) => f(-x, y),
  };

  /* decal: a flat 2D shape laid on a surface as its own thin mesh, with an edge that stays crisp at any distance.
   *   shape   2D function; lo, hi its bounds; h cell size     at  (x, y) -> { from, dir }: ray toward the surface
   *   lift    gap above the surface, negative for below it: stack layers with growing lifts so they do not flicker. May be a function (x, y) */
  function decal(sdf, shape, { lo, hi, h = .01, at = (x, y) => ({ from: [x, y, 2], dir: [0, 0, -1] }), lift = .004, color = [0, 0, 0], reach = 4, depth }) { // depth: leave out points that much further away than the middle one
    const nx = ceil((hi[0] - lo[0]) / h), ny = ceil((hi[1] - lo[1]) / h), flat = [], idx = [], ids = new Map();
    const val = new Float64Array((nx + 1) * (ny + 1)), P = (i, j) => [lo[0] + i * h, lo[1] + j * h];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) val[i + j * (nx + 1)] = shape(...P(i, j));
    const vert = (key, p) => { if (!ids.has(key)) { ids.set(key, flat.length); flat.push(p()); } return ids.get(key); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], out = [];
      for (let k = 0; k < 4; k++) {
        const a = c[k], b = c[(k + 1) % 4], ia = a[0] + a[1] * (nx + 1), ib = b[0] + b[1] * (nx + 1), A = val[ia], B = val[ib];
        if (A < 0) out.push(vert('v' + ia, () => P(...a)));
        if ((A < 0) !== (B < 0)) { const t = ia < ib ? A / (A - B) : B / (B - A), [p, q] = ia < ib ? [a, b] : [b, a]; out.push(vert('e' + min(ia, ib) + '_' + max(ia, ib), () => { const u = P(...p), v = P(...q); return [mix(u[0], v[0], t), mix(u[1], v[1], t)]; })); }
      }
      for (let k = 1; k < out.length - 1; k++) idx.push(out[0], out[k], out[k + 1]);
    }
    const pos = [], col = [], far = []; const trace = (x, y) => { const { from, dir } = at(x, y), d = norm(dir); let s = 0; while (s < reach) { const v = sdf(...add(from, d, s)); if (v < 1e-4) break; s += max(v * .6, 5e-4); } return s; }, limit = depth ? trace((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2) + depth : 1e9;
    for (const [x, y] of flat) {
      const { from, dir } = at(x, y), d = norm(dir); let s = 0, p = from; // sphere tracing, then a short bisection
      while (s < reach) { const v = sdf(...p); if (v < 1e-4) break; s += max(v * .6, 5e-4); p = add(from, d, s); }
      far.push(s > limit); pos.push(...add(from, d, s - (typeof lift === 'function' ? lift(x, y) : lift))); col.push(...(typeof color === 'function' ? color(x, y) : color));
    }
    const used = []; // drop pieces that missed the surface
    for (let i = 0; i < idx.length; i += 3) { const t = idx.slice(i, i + 3); if (t.every(v => { if (far[v]) return false; const p = [pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]]; return sdf(...p) < (typeof lift === 'function' ? .02 : max(lift, 0)) * 3 + h; })) used.push(...t); }
    return cull({ pos, nor: vertexNormals(pos, used), col, idx: used }, () => false); // without the points that missed
  }

  /* paint: recolor where fn(x, y, z, nx, ny, nz) < 0, cutting triangles along the border so it is clean, not ragged.
   * Each triangle is cut once, so the pattern must be coarser than the mesh: paint before simplify. */
  function paint(m, fn, color) {
    const o = { pos: m.pos.slice(), nor: m.nor.slice(), col: m.col ? m.col.slice() : m.pos.map(() => 1), idx: [] }, n = m.pos.length / 3;
    const g = a => i => [a[3 * i], a[3 * i + 1], a[3 * i + 2]], P = g(m.pos), N = g(m.nor), C = g(o.col), v = [], inner = new Map(), cuts = new Map();
    for (let i = 0; i < n; i++) v.push(fn(...P(i), ...N(i)) || 1e-9);
    const push = (p, q, c) => { o.pos.push(...p); o.nor.push(...norm(q)); o.col.push(...c); return o.pos.length / 3 - 1; };
    const tint = p => typeof color === 'function' ? color(...p) : color;
    const inn = i => { if (!inner.has(i)) inner.set(i, push(P(i), N(i), tint(P(i)))); return inner.get(i); };
    const cut = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!cuts.has(k)) { const [i, j] = a < b ? [a, b] : [b, a], t = v[i] / (v[i] - v[j]), p = lerp3(P(i), P(j), t), q = lerp3(N(i), N(j), t); cuts.set(k, [push(p, q, tint(p)), push(p, q, lerp3(C(i), C(j), t))]); } return cuts.get(k); };
    for (let i = 0; i < m.idx.length; i += 3) {
      const t = [m.idx[i], m.idx[i + 1], m.idx[i + 2]], s = t.map(q => v[q] < 0), k = s.filter(Boolean).length;
      if (k === 0) o.idx.push(...t); else if (k === 3) o.idx.push(...t.map(inn));
      else {
        const lone = s.indexOf(k === 1), a = t[lone], b = t[(lone + 1) % 3], c = t[(lone + 2) % 3], ab = cut(a, b), ac = cut(a, c), x = k === 1 ? 0 : 1, f = k === 1 ? inn : q => q, r = k === 1 ? q => q : inn;
        o.idx.push(f(a), ab[x], ac[x], ab[1 - x], r(b), r(c), ab[1 - x], r(c), ac[1 - x]);
      }
    }
    return o;
  }

  // trim: delete the part where fn(x, y, z) < 0, leaving a clean cut edge. Garment borders, eye openings, removing hidden skin
  function trim(m, fn) {
    const n = m.pos.length / 3, C = m.col, o = { pos: [], nor: [], col: C ? [] : null, idx: [] }, g = (a, i) => [a[3 * i], a[3 * i + 1], a[3 * i + 2]], ids = new Map(), v = [];
    for (let i = 0; i < n; i++) v.push(fn(...g(m.pos, i)) || 1e-9);
    const push = (k, p, q, c) => { if (!ids.has(k)) { ids.set(k, o.pos.length / 3); o.pos.push(...p); o.nor.push(...norm(q)); if (C) o.col.push(...c); } return ids.get(k); };
    const own = i => push(i, g(m.pos, i), g(m.nor, i), C && g(C, i));
    const cut = (a, b) => { const [i, j] = a < b ? [a, b] : [b, a], t = v[i] / (v[i] - v[j]); return push(i + '_' + j, lerp3(g(m.pos, i), g(m.pos, j), t), lerp3(g(m.nor, i), g(m.nor, j), t), C && lerp3(g(C, i), g(C, j), t)); };
    for (let i = 0; i < m.idx.length; i += 3) {
      const poly = []; for (let k = 0; k < 3; k++) { const a = m.idx[i + k], b = m.idx[i + (k + 1) % 3]; if (v[a] >= 0) poly.push(own(a)); if ((v[a] < 0) !== (v[b] < 0)) poly.push(cut(a, b)); }
      for (let k = 1; k < poly.length - 1; k++) o.idx.push(poly[0], poly[k], poly[k + 1]);
    }
    return o;
  }

  /* thicken: turn an open sheet into a solid by adding an inner side t below it and a rim along the open border.
   * lining: color of the inner side. near(x, y, z): keep the lining only there, since deep inside a sleeve nobody sees it. The result remembers its outer shell, so outline() skips the lining. */
  function thicken(m, t, { lining, rim, near = () => true } = {}) {
    const n = m.pos.length / 3, o = { pos: m.pos.slice(), nor: m.nor.slice(), col: m.col ? m.col.slice() : m.pos.map(() => 1), idx: m.idx.slice() }, key = i => [0, 1, 2].map(k => Math.round(m.pos[3 * i + k] * 1e5)).join(), id = Array.from({ length: n }, (_, i) => key(i)), e = new Map(); let skipped = 0;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { o.pos.push(m.pos[3 * i + k] - m.nor[3 * i + k] * t); }
    for (const v of m.nor) o.nor.push(-v); for (let i = 0; i < n; i++) o.col.push(...(lining || o.col.slice(3 * i, 3 * i + 3)));
    for (let i = 0; i < m.idx.length; i += 3) {
      const f = [m.idx[i], m.idx[i + 1], m.idx[i + 2]]; if (f.some(j => near(m.pos[3 * j], m.pos[3 * j + 1], m.pos[3 * j + 2]))) o.idx.push(f[0] + n, f[2] + n, f[1] + n); else skipped++;
      for (let k = 0; k < 3; k++) { const a = f[k], b = f[(k + 1) % 3], q = id[a] < id[b] ? id[a] + '|' + id[b] : id[b] + '|' + id[a]; if (e.has(q)) e.set(q, null); else e.set(q, [a, b]); }
    }
    const g = (a, i) => [a[3 * i], a[3 * i + 1], a[3 * i + 2]];
    for (const v of e.values()) if (v) { // rim, with its own normals so the edge stays crisp
      const [a, b] = v, d = norm(cross(vsub(g(m.pos, b), g(m.pos, a)), g(m.nor, a))), s = o.pos.length / 3;
      for (const i of [a, b, a + n, b + n]) { o.pos.push(...g(o.pos, i)); o.nor.push(...d); o.col.push(...(rim || g(o.col, i % n))); }
      o.idx.push(s, s + 2, s + 1, s + 1, s + 2, s + 3);
    }
    o.shell = [...m.idx, ...o.idx.slice(m.idx.length * 2 - skipped * 3)]; return o;
  }

  // drop triangles whose three corners all satisfy hidden(x, y, z): skin under clothes, scalp under hair. Unused points go too
  function cull(m, hidden) {
    const n = m.pos.length / 3, h = new Uint8Array(n), id = new Int32Array(n).fill(-1), o = { pos: [], nor: [], col: m.col ? [] : null, idx: [] };
    for (let i = 0; i < n; i++) h[i] = hidden(m.pos[3 * i], m.pos[3 * i + 1], m.pos[3 * i + 2]) ? 1 : 0;
    const v = i => { if (id[i] < 0) { id[i] = o.pos.length / 3; for (let k = 0; k < 3; k++) { o.pos.push(m.pos[3 * i + k]); o.nor.push(m.nor[3 * i + k]); if (m.col) o.col.push(m.col[3 * i + k]); } } return id[i]; };
    const run = f => { const r = []; for (let i = 0; i < f.length; i += 3) if (!(h[f[i]] && h[f[i + 1]] && h[f[i + 2]])) r.push(v(f[i]), v(f[i + 1]), v(f[i + 2])); return r; };
    o.idx = run(m.idx); if (m.shell) o.shell = run(m.shell); return o;
  }

  // sheet: grid from fn(u, v) -> [x, y, z], u and v in 0..1. Skirts, capes, ribbons, coat tails. Front side = dP/du x dP/dv
  function sheet(fn, nu, nv, color = [1, 1, 1]) {
    const pos = [], col = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      pos.push(...fn(i / nu, j / nv)); col.push(...(typeof color === 'function' ? color(i / nu, j / nv) : color));
      if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
    }
    const nor = vertexNormals(pos, idx), at = (i, j) => 3 * (j * (nu + 1) + i);
    for (let j = 0; j <= nv; j++) { const a = at(0, j), b = at(nu, j); if (hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]) < 1e-6) { const s = norm([0, 1, 2].map(k => nor[a + k] + nor[b + k])); for (let k = 0; k < 3; k++) nor[a + k] = nor[b + k] = s[k]; } } // closed around u
    return { pos, nor, col, idx };
  }

  /* bendNormals: replace shading normals without touching the shape. fn(x, y, z, normal) -> [direction, amount 0..1].
   * Lean a face or hair toward a simple ball or egg so toon shadows fall in one clean shape. */
  function bendNormals(m, fn) {
    const nor = []; for (let i = 0; i < m.pos.length; i += 3) { const n = m.nor.slice(i, i + 3), [d, a] = fn(m.pos[i], m.pos[i + 1], m.pos[i + 2], n); nor.push(...norm(lerp3(n, norm(d), a))); }
    return { ...m, nor };
  }

  /* outline: the mesh pushed outward and turned inside out. Export it single-sided and unlit next to the original and any
   * engine that culls back faces shows a contour line. color may be a function of the vertex color, width of (x, y, z).
   * Pushes along the true surface direction, averaged over coincident vertices, so edited normals and hard edges leave no gaps. */
  function outline(m, width, color = [.1, .08, .1]) {
    const g = vertexNormals(m.pos, m.idx), sum = new Map(), on = [], key = i => Math.round(m.pos[i] * 1e5) + ',' + Math.round(m.pos[i + 1] * 1e5) + ',' + Math.round(m.pos[i + 2] * 1e5), idx = [], pos = [], col = [];
    for (let i = 0; i < m.pos.length; i += 3) { const k = key(i), s = sum.get(k) || [0, 0, 0]; for (let q = 0; q < 3; q++) s[q] += g[i + q]; sum.set(k, s); }
    for (let i = 0; i < m.pos.length; i += 3) { const p = m.pos.slice(i, i + 3), w = typeof width === 'function' ? width(...p) : width; on.push(w > 0); pos.push(...add(p, norm(sum.get(key(i))), w)); }
    const F = m.shell || m.idx, side = (a, i) => { const q = [0, 1, 2].map(k => a.slice(3 * F[i + k], 3 * F[i + k] + 3)); return cross(vsub(q[1], q[0]), vsub(q[2], q[0])); };
    for (let i = 0; i < F.length; i += 3) if ((on[F[i]] || on[F[i + 1]] || on[F[i + 2]]) && dot(side(m.pos, i), side(pos, i)) > 0) idx.push(F[i], F[i + 2], F[i + 1]); // width 0: no line there. Slivers that turn over when pushed would show as dark specks
    for (let i = 0; i < m.pos.length; i += 3) col.push(...(typeof color === 'function' ? color(m.col ? m.col.slice(i, i + 3) : [1, 1, 1]) : color));
    return { pos, nor: m.nor.slice(), col, idx, ...(m.morph && { morph: m.morph }) };
  }

  function vertexNormals(pos, idx) {
    const n = new Float64Array(pos.length), P = i => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]];
    for (let i = 0; i < idx.length; i += 3) {
      const a = P(idx[i]), c = cross(vsub(P(idx[i + 1]), a), vsub(P(idx[i + 2]), a));
      for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) n[3 * idx[i + k] + q] += c[q];
    }
    const out = []; for (let i = 0; i < n.length; i += 3) out.push(...norm([n[i], n[i + 1], n[i + 2]]));
    return out;
  }

  // ---------- mesh utilities ----------
  function merge(list) {
    const o = { pos: [], nor: [], col: [], idx: [] };
    for (const m of list) {
      const b = o.pos.length / 3;
      for (const v of m.pos) o.pos.push(v); for (const v of m.nor) o.nor.push(v);
      if (m.col) for (const v of m.col) o.col.push(v); else for (let i = 0; i < m.pos.length; i++) o.col.push(1);
      for (const i of m.idx) o.idx.push(i + b);
    }
    const keys = [...new Set(list.flatMap(m => Object.keys(m.morph || {})))]; // shape keys: { name: moves of all points }
    if (keys.length) o.morph = Object.fromEntries(keys.map(k => { const d = new Float32Array(o.pos.length); let at = 0; for (const m of list) { if (m.morph && m.morph[k]) d.set(m.morph[k], at); at += m.pos.length; } return [k, d]; }));
    return o;
  }
  function mirrorX(m) {
    const f = a => a.map((v, i) => i % 3 ? v : -v), idx = [];
    for (let i = 0; i < m.idx.length; i += 3) idx.push(m.idx[i], m.idx[i + 2], m.idx[i + 1]);
    return { pos: f(m.pos), nor: f(m.nor), col: m.col && m.col.slice(), idx };
  }
  // p -> p*s + t (uniform scale, so normals are unchanged)
  const place = (m, s, t) => ({ ...m, pos: m.pos.map((v, i) => v * s + t[i % 3]), ...(m.morph && { morph: Object.fromEntries(Object.entries(m.morph).map(([k, d]) => [k, d.map(v => v * s)])) }) });

  function stats(m) {
    const e = new Map(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let vol = 0;
    m.pos.forEach((v, i) => { lo[i % 3] = min(lo[i % 3], v); hi[i % 3] = max(hi[i % 3], v); });
    for (let i = 0; i < m.idx.length; i += 3) {
      const t = [m.idx[i], m.idx[i + 1], m.idx[i + 2]], P = t.map(j => [m.pos[3 * j], m.pos[3 * j + 1], m.pos[3 * j + 2]]);
      vol += dot(P[0], cross(P[1], P[2])) / 6;
      for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], q = a < b ? a + '_' + b : b + '_' + a; e.set(q, (e.get(q) || 0) + 1); }
    }
    let open = 0; for (const c of e.values()) if (c === 1) open++;
    return { verts: m.pos.length / 3, tris: m.idx.length / 3, lo, hi, openEdges: open, volume: vol, insideOut: open === 0 && vol < 0 };
  }

  /* simplify: merge triangles where the surface is flat (quadric edge collapse).
   *   tol     largest allowed deviation, in your units     target  stop at this many triangles (optional)
   *   sdf     when given, vertices snap back to the true surface and get exact normals, so shading stays smooth
   * Open borders keep their line but lose needless points; painted borders are kept point by point, so no gaps open.
   * Order: mesh, trim, fine patterns with paint, simplify, broad bands with paint, thicken, outline. */
  function simplify(m, { tol = .002, target = 0, sdf, eps = .004 } = {}) {
    const n = m.pos.length / 3, X = Float64Array.from(m.pos), Q = new Float64Array(n * 10), F = [], vf = Array.from({ length: n }, () => new Set()), at = i => [X[3 * i], X[3 * i + 1], X[3 * i + 2]];
    const edge = new Map(), lock = new Uint8Array(n), stamp = new Uint32Array(n), alive = new Uint8Array(n).fill(1), C = m.col && Float64Array.from(m.col), NN = Float64Array.from(m.nor);
    for (let i = 0; i < m.idx.length; i += 3) {
      const f = [m.idx[i], m.idx[i + 1], m.idx[i + 2]], a = at(f[0]), c = cross(vsub(at(f[1]), a), vsub(at(f[2]), a)), l = hypot(...c), id = F.length;
      F.push(f); f.forEach(v => vf[v].add(id));
      for (let k = 0; k < 3; k++) { const p = f[k], q = f[(k + 1) % 3], key = min(p, q) * n + max(p, q); edge.set(key, (edge.get(key) || 0) + 1); }
      if (l < 1e-14) continue;
      const [A, B, D] = c.map(v => v / l), E = -(A * a[0] + B * a[1] + D * a[2]), q = [A * A, A * B, A * D, A * E, B * B, B * D, B * E, D * D, D * E, E * E];
      for (const v of f) for (let k = 0; k < 10; k++) Q[v * 10 + k] += q[k];
    }
    const pk = i => Math.round(X[3 * i] * 1e5) + ',' + Math.round(X[3 * i + 1] * 1e5) + ',' + Math.round(X[3 * i + 2] * 1e5), rim = new Map(), rims = []; // 1: painted seam, fixed. 2: true border, may slide along itself
    for (const [k, c] of edge) if (c === 1) { const a = floor(k / n), b = k % n, p = pk(a), q = pk(b), s = p < q ? p + p.length + q : q + q.length + p; rims.push([a, b, s]); rim.set(s, (rim.get(s) || 0) + 1); }
    for (const [a, b, s] of rims) if (rim.get(s) > 1) lock[a] = lock[b] = 1;
    for (const [a, b, s] of rims) if (rim.get(s) === 1) {
      for (const v of [a, b]) lock[v] = lock[v] || 2;
      const d = vsub(at(b), at(a)), w = norm(cross(d, [NN[3 * a], NN[3 * a + 1], NN[3 * a + 2]])), E = -dot(w, at(a)), [A, B, D] = w, q = [A * A, A * B, A * D, A * E, B * B, B * D, B * E, D * D, D * E, E * E];
      for (const v of [a, b]) for (let k = 0; k < 10; k++) Q[v * 10 + k] += q[k] * 2;
    }
    const onRim = (a, b) => { let c = 0; for (const f of vf[a]) if (vf[b].has(f)) c++; return c === 1; };
    const err = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
    const heap = [], up = i => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
    const lim = tol * tol, tiny = lim * 1e-3;
    const add2 = (a, b) => {
      const slide = lock[a] === 2 && lock[b] === 2; if (slide ? !onRim(a, b) : lock[a] && lock[b]) return;
      const q = new Float64Array(10); for (let k = 0; k < 10; k++) q[k] = Q[a * 10 + k] + Q[b * 10 + k];
      const pa = at(a), pb = at(b), L2 = dot(vsub(pa, pb), vsub(pa, pb)); let p;
      if (slide) { const s = [pa, pb, lerp3(pa, pb, .5)].map(o => [err(q, o), o]).sort((u, v) => u[0] - v[0]); p = s[0][1]; } else if (lock[a]) p = pa; else if (lock[b]) p = pb; else {
        p = lerp3(pa, pb, .5); const [A, B, D, E, G, H, I, J, K] = q, det = A * (G * J - H * H) - B * (B * J - H * D) + D * (B * H - G * D);
        if (abs(det) > 1e-9) { const o = [-(E * (G * J - H * H) - B * (I * J - H * K) + D * (I * H - G * K)) / det, -(A * (I * J - H * K) - E * (B * J - H * D) + D * (B * K - I * D)) / det, -(A * (G * K - I * H) - B * (B * K - I * D) + E * (B * H - G * D)) / det]; if (dot(vsub(o, p), vsub(o, p)) < L2) p = o; }
      }
      const e = max(0, err(q, p)); if (e > lim) return;
      heap.push([e + tiny * L2 / (lim * 400 + L2), a, b, stamp[a], stamp[b], p]); up(heap.length - 1);
    };
    for (const k of edge.keys()) add2(floor(k / n), k % n);
    let live = F.length;
    while (heap.length && live > target) {
      const [, a, b, sa, sb, p] = pop(); if (!alive[a] || !alive[b] || stamp[a] !== sa || stamp[b] !== sb) continue;
      const ring = v => { const s = new Set(); for (const f of vf[v]) for (const w of F[f]) if (w !== v) s.add(w); return s; }, ra = ring(a), rb = ring(b); let common = 0; for (const v of ra) if (rb.has(v)) common++;
      if (common !== (lock[a] === 2 && lock[b] === 2 ? 1 : 2)) continue; // would pinch the surface
      let ok = true;
      for (const v of [a, b]) { for (const f of vf[v]) { const t = F[f]; if (t.includes(a) && t.includes(b)) continue; const o = t.map(at), w = t.map((u, i) => u === v ? p : o[i]), n0 = cross(vsub(o[1], o[0]), vsub(o[2], o[0])), n1 = cross(vsub(w[1], w[0]), vsub(w[2], w[0])); if (dot(n0, n1) < .35 * hypot(...n0) * hypot(...n1) || hypot(...n1) < 1e-12) { ok = false; break; } } if (!ok) break; }
      if (!ok) continue;
      for (let k = 0; k < 10; k++) Q[a * 10 + k] += Q[b * 10 + k];
      for (let k = 0; k < 3; k++) { X[3 * a + k] = p[k]; NN[3 * a + k] += NN[3 * b + k]; if (C && lock[a] !== 1) C[3 * a + k] = lock[b] ? C[3 * b + k] : (C[3 * a + k] + C[3 * b + k]) / 2; }
      if (lock[b]) lock[a] = lock[a] === 1 ? 1 : lock[b];
      for (const f of vf[b]) { const t = F[f]; if (t.includes(a)) { for (const v of t) if (v !== b) vf[v].delete(f); F[f] = null; live--; } else { t[t.indexOf(b)] = a; vf[a].add(f); } }
      alive[b] = 0; vf[b].clear(); stamp[a]++; for (const v of ring(a)) { stamp[v]++; }
      for (const v of ring(a)) { add2(a, v); for (const w of ring(v)) if (w !== a) add2(v, w); }
    }
    const map = new Map(), out = { pos: [], nor: [], col: C ? [] : null, idx: [] };
    for (const f of F) if (f) for (const v of f) {
      if (!map.has(v)) {
        map.set(v, out.pos.length / 3); let p = at(v), nr = norm([NN[3 * v], NN[3 * v + 1], NN[3 * v + 2]]);
        if (sdf) { const g = q => [0, 1, 2].map(k => { const u = q.slice(), w = q.slice(); u[k] += eps; w[k] -= eps; return (sdf(...u) - sdf(...w)) / (2 * eps); }); const G = g(p), l = dot(G, G); if (l > 1e-6) { if (!lock[v]) { const s = sdf(...p) / l; if (abs(s) * sqrt(l) < tol * 3) p = add(p, G, -s); } nr = norm(G); } }
        out.pos.push(...p); out.nor.push(...nr); if (C) out.col.push(C[3 * v], C[3 * v + 1], C[3 * v + 2]);
      }
      out.idx.push(map.get(v));
    }
    return out;
  }

  /* skin weights from bones [{name, parent, head:[x,y,z], tail:[x,y,z], r}] ; r = typical flesh radius around the bone.
   * mask(bone, x, y, z) -> 0..1 limits a bone's reach; use it to stop one leg from pulling the other.
   * A starting point to be cleaned up by hand, not a finished bind. */
  function autoWeights(m, bones, { power = 4, mask = () => 1 } = {}) {
    const joints = [], weights = [];
    for (let i = 0; i < m.pos.length; i += 3) {
      const w = bones.map((b, j) => [j, pow(1 / max(1e-3, cap(m.pos[i], m.pos[i + 1], m.pos[i + 2], ...b.head, ...b.tail, 0) / (b.r || .2)), power) * mask(b, m.pos[i], m.pos[i + 1], m.pos[i + 2])])
        .sort((p, q) => q[1] - p[1]).slice(0, 4);
      while (w.length < 4) w.push([0, 0]);
      const s = w.reduce((q, p) => q + p[1], 0) || 1;
      for (const [j, v] of w) { joints.push(j); weights.push(v / s); }
    }
    return { joints, weights };
  }

  // skin for a piece that follows one bone completely. bones: the list given to toGLB, name: of the bone
  function rigid(m, bones, name) {
    const j = bones.findIndex(b => b.name === name), n = m.pos.length / 3; if (j < 0) throw new Error(`no bone "${name}". Bones: ${bones.map(b => b.name).join(', ')}`);
    return { joints: Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : j), weights: Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : 1) };
  }

  // ---------- GLB export ----------
  /* toGLB([{name, mesh, material:{color,roughness,metallic,doubleSided,unlit}, skin:{joints,weights}}], {bones, scale, clips}) -> Uint8Array
   * Vertex colors are taken as sRGB 0..1 and stored linear, as glTF requires. scale converts your units to meters.
   * clips: [{name, tracks: [{bone, times: [seconds], values: [x, y, z, w, ...]}]}] bone turns, relative to the parent. All bones rest unturned.
   * Shape keys: mesh.morph = { name: Float32Array of moves, x y z per point }. Parts with the same `one: 'face'` become one mesh with several materials, so an engine sets a key once.
   * A clip may drive them: morphs: { times, values: { name: [0..1 per time] } }.
   * A track with path: 'move' holds [x, y, z, ...] instead: how far the bone is moved from its rest place, in your units. clip.extras is stored with the clip. */
  function toGLB(parts, { bones, scale = 1, clips = [] } = {}) {
    const views = [], acc = [], chunks = []; let size = 0;
    const put = (arr, type, comp, target, mm) => {
      const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - b.length % 4) % 4;
      views.push({ buffer: 0, byteOffset: size, byteLength: b.length, ...(target && { target }) });
      chunks.push(b, new Uint8Array(pad)); size += b.length + pad;
      acc.push({ bufferView: views.length - 1, componentType: comp, count: arr.length / { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[type], type, ...mm });
      return acc.length - 1;
    };
    const lin = v => v <= .04045 ? v / 12.92 : pow((v + .055) / 1.055, 2.4);
    const g = { asset: { version: '2.0', generator: 'sdfkit' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [] };
    if (bones) {
      const at = g.nodes.length;
      bones.forEach((b, i) => {
        const p = b.parent == null ? -1 : bones.findIndex(q => q.name === b.parent);
        if (b.parent != null && p < 0) throw new Error('unknown parent bone: ' + b.parent);
        g.nodes.push({ name: b.name, translation: vsub(b.head, p < 0 ? [0, 0, 0] : bones[p].head).map(v => v * scale) });
        if (p < 0) g.scenes[0].nodes.push(at + i); else (g.nodes[at + p].children ||= []).push(at + i);
      });
      const ibm = new Float32Array(bones.flatMap(b => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...b.head.map(v => -v * scale), 1]));
      g.skins = [{ joints: bones.map((_, i) => at + i), inverseBindMatrices: put(ibm, 'MAT4', 5126) }];
    }
    const shared = {}, keysOf = one => [...new Set(parts.filter(p => p.one === one).flatMap(p => Object.keys(p.mesh.morph || {})))], live = [];
    const groups = {}; // parts with `group` and `pivot` hang on a named node there, so an engine can turn or move them (wheels, turrets, triggers)
    for (const { name: label, mesh: m, material: q = {}, skin, group, one, pivot = [0, 0, 0] } of parts) {
      // engines look bones up by name, so a mesh must never share a bone's name
      const name = bones && bones.some(b => b.name === label) ? label + '-mesh' : label;
      const pos = new Float32Array(m.pos.map((v, i) => (group ? v - pivot[i % 3] : v) * scale)), s = stats({ pos: Array.from(pos), idx: [] });
      const at = { POSITION: put(pos, 'VEC3', 5126, 34962, { min: s.lo, max: s.hi }), NORMAL: put(new Float32Array(m.nor), 'VEC3', 5126, 34962) };
      if (m.col) at.COLOR_0 = put(new Float32Array(m.col.map(lin)), 'VEC3', 5126, 34962);
      if (bones && skin) { at.JOINTS_0 = put(new Uint16Array(skin.joints), 'VEC4', 5123, 34962); at.WEIGHTS_0 = put(new Float32Array(skin.weights), 'VEC4', 5126, 34962); }
      g.materials.push({ name, doubleSided: !!q.doubleSided, pbrMetallicRoughness: { baseColorFactor: [...(q.color || [1, 1, 1]).map(lin), 1], roughnessFactor: q.roughness ?? .8, metallicFactor: q.metallic ?? 0 }, ...(q.unlit && { extensions: { KHR_materials_unlit: {} } }), ...(q.emissive && { emissiveFactor: [0, 1, 2].map(k => m.col ? m.col.reduce((t, v, i) => i % 3 === k ? t + lin(v) : t, 0) / (m.col.length / 3) : 1), extensions: { KHR_materials_emissive_strength: { emissiveStrength: q.emissive * 2 } } }) });
      for (const [on, n] of [[q.unlit, 'KHR_materials_unlit'], [q.emissive, 'KHR_materials_emissive_strength']]) if (on && !(g.extensionsUsed ||= []).includes(n)) g.extensionsUsed.push(n);
      const keys = one ? keysOf(one) : Object.keys(m.morph || {}), prim = { attributes: at, indices: put(new Uint32Array(m.idx), 'SCALAR', 5125, 34963), material: g.materials.length - 1 };
      if (keys.length) prim.targets = keys.map(k => { const d = m.morph && m.morph[k]; const on = [], a = [], q = [[0, 0, 0], [0, 0, 0]]; for (let i = 0; i < pos.length; i += 3) if (d && (d[i] || d[i + 1] || d[i + 2])) { on.push(i / 3); for (let c = 0; c < 3; c++) { const v = Math.fround(d[i + c] * scale); a.push(v); q[0][c] = min(q[0][c], v); q[1][c] = max(q[1][c], v); } } if (!on.length) { on.push(0); a.push(0, 0, 0); } // only the points that move are stored (sparse accessor)
        const raw = (arr, comp) => { put(arr, 'SCALAR', comp); acc.pop(); return views.length - 1; }; acc.push({ componentType: 5126, count: pos.length / 3, type: 'VEC3', min: q[0], max: q[1], sparse: { count: on.length, indices: { bufferView: raw(new Uint32Array(on), 5125), componentType: 5125 }, values: { bufferView: raw(new Float32Array(a), 5126) } } }); return { POSITION: acc.length - 1 }; });
      if (one && shared[one] != null) { g.meshes[shared[one]].primitives.push(prim); continue; } if (one) shared[one] = g.meshes.length;
      if (keys.length) live.push([g.nodes.length, keys]);
      g.meshes.push({ name, primitives: [prim], ...(keys.length && { weights: keys.map(() => 0), extras: { targetNames: keys } }) });
      if (group && groups[group] == null) { groups[group] = g.nodes.length; g.scenes[0].nodes.push(g.nodes.length); g.nodes.push({ name: group, translation: pivot.map(v => v * scale), children: [] }); }
      (group ? g.nodes[groups[group]].children : g.scenes[0].nodes).push(g.nodes.length);
      g.nodes.push({ name, mesh: g.meshes.length - 1, ...(bones && skin && { skin: 0 }) });
    }
    if (bones && clips.length) { // equal time lists and equal values are stored once: pose libraries repeat a lot
      const seen = new Map(), once = (a, type) => { const k = type + a.map(v => v.toFixed(5)).join(); if (!seen.has(k)) seen.set(k, put(new Float32Array(a), type, 5126, 0, type === 'SCALAR' ? { min: [min(...a)], max: [max(...a)] } : {})); return seen.get(k); };
      g.animations = clips.map(c => { const an = { name: c.name, samplers: [], channels: [], ...(c.extras && { extras: { ...c.extras, ...Object.fromEntries(['speed', 'soft'].filter(k => c.extras[k]).map(k => [k, +(c.extras[k] * scale).toFixed(3)])) } }) }; for (const t of c.tracks) { const node = bones.findIndex(b => b.name === t.bone); if (node < 0) throw new Error('clip ' + c.name + ': unknown bone ' + t.bone); an.channels.push({ sampler: an.samplers.length, target: { node, path: t.path === 'move' ? 'translation' : 'rotation' } }); an.samplers.push({ input: once(t.times, 'SCALAR'), output: t.path === 'move' ? once(t.values.map((v, i) => g.nodes[node].translation[i % 3] + v * scale), 'VEC3') : once(t.values, 'VEC4'), interpolation: 'LINEAR' }); } if (c.morphs) for (const [node, keys] of live) { an.channels.push({ sampler: an.samplers.length, target: { node, path: 'weights' } }); an.samplers.push({ input: once(c.morphs.times, 'SCALAR'), output: once(c.morphs.times.flatMap((_, i) => keys.map(k => c.morphs.values[k] ? c.morphs.values[k][i] : 0)), 'SCALAR'), interpolation: 'LINEAR' }); } return an; });
    }
    g.accessors = acc; g.bufferViews = views; g.buffers = [{ byteLength: size }];
    let j = new TextEncoder().encode(JSON.stringify(g)); const jp = (4 - j.length % 4) % 4;
    const out = new Uint8Array(12 + 8 + j.length + jp + 8 + size), dv = new DataView(out.buffer);
    [0x46546C67, 2, out.length, j.length + jp, 0x4E4F534A].forEach((v, i) => dv.setUint32(i * 4, v, true));
    out.set(j, 20); out.fill(32, 20 + j.length, 20 + j.length + jp);
    let o = 20 + j.length + jp; dv.setUint32(o, size, true); dv.setUint32(o + 4, 0x004E4942, true); o += 8;
    for (const c of chunks) { out.set(c, o); o += c.length; }
    return out;
  }

  const rgb = h => { if (typeof h !== 'string' || !/^#[0-9a-f]{6}$/i.test(h)) throw new Error(`a color must look like '#e8a050', but got ${JSON.stringify(h)}`); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
  return { clamp, mix, smooth, hash, noise, add, vsub, dot, cross, norm, lerp3, ell, cap, egg, box, rod, uni, sub, int, loft, surfaceNets, project, curve, tube, S2, decal, paint, trim, cull, thicken, sheet, bendNormals, outline, vertexNormals, merge, mirrorX, place, stats, simplify, autoWeights, rigid, toGLB, rgb };
});
