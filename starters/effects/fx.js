/* fx.js: water, wind, rain and status auras for three.js (r128 up to today). One file, no other dependency, no image files.
 *
 *   import * as THREE from 'three';  import { createFX } from './fx.js';
 *   const fx = createFX(THREE, { sky: 'day', wind: { angle: 20, strength: .5 } });
 *   scene.add(fx.water({ look: 'anime', size: [60, 60], level: 0 }));
 *   const aura = fx.aura(hero, 'poison');            // hero = any loaded model, with or without skeleton
 *   every frame, before renderer.render:  fx.update(seconds, camera, renderer, scene);
 *
 * How it stays cheap: noise is baked once into two small textures; every effect is one instanced draw call that lives entirely
 * in the vertex shader (no per-particle work in JavaScript); the ground is scanned once from above, and that single picture
 * gives water its depth and foam, keeps rain out from under roofs, and puts splashes and grass on the ground.
 * After moving scenery (not characters): fx.rescan(). Unknown options throw an error with the list of valid ones. */
export function createFX(THREE, options = {}) {
  const REV = parseInt(THREE.REVISION), V3 = THREE.Vector3, V4 = THREE.Vector4;
  const OUT = '\n#include <tonemapping_fragment>\n#include <' + (REV >= 154 ? 'colorspace_fragment' : 'encodings_fragment') + '>\n';
  const lin = c => { if (c && c.isVector3) return c; if (typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c)) throw Error(`color "${c}" must look like "#33aaff"`); return new V3(...[1, 3, 5].map(i => Math.pow(parseInt(c.slice(i, i + 2), 16) / 255, 2.2))); };
  const opts = (what, given, base) => { for (const k of Object.keys(given || {})) if (!(k in base)) throw Error(`${what}: option "${k}" does not exist. Available: ${Object.keys(base).join(', ')}`); return { ...base, ...given }; };
  const one = (what, v, list) => { if (!list.includes(v)) throw Error(`${what} "${v}" does not exist. Available: ${list.join(', ')}`); return v; };
  const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const u = value => ({ value });

  // ---------- baked noise: r soft clouds, g distance to a cell center, b distance to a cell border (0 on the border), a finer clouds
  function noiseTexture(n = 256) {
    const r = rng(77), d = new Uint8Array(n * n * 4), smooth = t => t * t * (3 - 2 * t);
    const layer = c => { const g = Float32Array.from({ length: c * c }, r); return (x, y) => { x *= c; y *= c; const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), at = (p, q) => g[(q % c) * c + p % c]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
    const sum = list => { const f = list.map(([c, w]) => [layer(c), w]); return (x, y) => f.reduce((s, [g, w]) => s + g(x, y) * w, 0); };
    const A = sum([[4, .5], [8, .28], [16, .14], [32, .08]]), B = sum([[12, .5], [24, .3], [48, .2]]), C = 8, px = Array.from({ length: C * C }, () => [r(), r()]);
    const va = [], vb = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { va.push(A(x / n, y / n)); vb.push(B(x / n, y / n)); }
    const fit = v => { let lo = 1e9, hi = -1e9; for (const q of v) { lo = Math.min(lo, q); hi = Math.max(hi, q); } return v.map(q => (q - lo) / (hi - lo) * 255); }, a = fit(va), b = fit(vb);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const gx = x / n * C, gy = y / n * C, i = Math.floor(gx), j = Math.floor(gy); let f1 = 9, f2 = 9;
      for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const [ox, oy] = px[((j + q + C) % C) * C + (i + p + C) % C], l = Math.hypot(i + p + ox - gx, j + q + oy - gy); if (l < f1) { f2 = f1; f1 = l; } else if (l < f2) f2 = l; }
      const o = (y * n + x) * 4; d[o] = a[y * n + x]; d[o + 1] = Math.min(1, f1) * 255; d[o + 2] = Math.min(1, f2 - f1) * 255; d[o + 3] = b[y * n + x];
    }
    return texture(d, n);
  }
  // slopes of small water waves, tileable: rg
  function slopeTexture(n = 256) {
    const r = rng(5), d = new Uint8Array(n * n * 4), W = Array.from({ length: 44 }, () => { const a = r() * 6.283, k = 3 + 30 * r() ** 1.7, x = Math.round(k * Math.cos(a)), y = Math.round(k * Math.sin(a)), l = Math.hypot(x, y) || 1; return [x, y, r() * 6.283, x / l * l ** -.15, y / l * l ** -.15]; });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0, b = 0; for (const w of W) { const c = Math.cos((w[0] * x + w[1] * y) / n * 6.283185 + w[2]); a += c * w[3]; b += c * w[4]; } const o = (y * n + x) * 4; d[o] = 128 + Math.max(-1, Math.min(1, a / 9)) * 127; d[o + 1] = 128 + Math.max(-1, Math.min(1, b / 9)) * 127; d[o + 2] = 0; d[o + 3] = 255; }
    return texture(d, n);
  }
  function texture(d, n) { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }

  // ---------- values shared by all effects
  const SKIES = { day: ['#3f8fe0', '#cfe9f7', '#fff3d8', [.45, .75, .35]], sunset: ['#5b6bb5', '#ffc08a', '#ffc793', [.75, .28, -.55]], overcast: ['#7f8d9c', '#b9c4cc', '#dfe6ea', [.3, .9, .3]], night: ['#0d1a3d', '#2c4372', '#a9c4ff', [-.4, .7, .3]] };
  const o = opts('createFX', options, { sky: 'day', wind: {} }), S = { uTime: u(0), uNoise: u(noiseTexture()), uSlope: u(slopeTexture()), uWind: u(new V4(1, 0, .4, .7)), uSun: u(new V3()), uSunCol: u(new V3()), uSkyHi: u(new V3()), uSkyLo: u(new V3()), uRain: u(0), uTop: u(null), uTopBox: u(new V4(0, 0, 1, 1)), uEye: u(new V3()) };
  const setSky = s => { const k = Array.isArray(s) ? s : SKIES[one('sky', s, Object.keys(SKIES))]; S.uSkyHi.value.copy(lin(k[0])); S.uSkyLo.value.copy(lin(k[1])); S.uSunCol.value.copy(lin(k[2])); S.uSun.value.set(...k[3]).normalize(); };
  const setWind = w => { const k = opts('wind', w, { angle: 20, strength: .4, gusts: .7 }), a = k.angle * Math.PI / 180; S.uWind.value.set(Math.cos(a), Math.sin(a), k.strength, k.gusts); };
  setSky(o.sky); setWind(o.wind);

  const COMMON = `
  uniform float uTime, uRain; uniform sampler2D uNoise, uSlope, uTop; uniform vec4 uWind, uTopBox; uniform vec3 uSun, uSunCol, uSkyHi, uSkyLo, uEye;
  float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
  vec3 hash3(float n){ return vec3(hash(n), hash(n + 17.3), hash(n + 41.9)); }
  vec3 skyColor(vec3 d){ return mix(uSkyLo, uSkyHi, 1. - exp(-max(d.y, 0.) * 2.6)); }
  // x: how far things lean right now, y: 0..1 inside a gust. Gusts are big soft patches that travel with the wind, so neighbors move together
  vec2 windAt(vec2 p){ float g = smoothstep(.42, .75, texture2D(uNoise, p * .022 - uWind.xy * uTime * (.03 + .06 * uWind.z)).r); return vec2(uWind.z * (.3 + .9 * g * uWind.w), g * uWind.w * min(1., uWind.z * 2.)); }
  // height of whatever is highest at this place
  float topAt(vec2 p){ vec2 q = (p - uTopBox.xy) / uTopBox.zw; return q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1. ? -1e3 : texture2D(uTop, q).r; }
  // slopes of the rings that raindrops leave on water
  vec2 rainRings(vec2 p){ vec2 s = vec2(0.); if (uRain <= 0.) return s; for (int i = 0; i < 2; i++) { float f = float(i); vec2 q = p * (2.1 + f * 1.3) + f * 7.3, c = floor(q); float h = hash(c.x + c.y * 57. + f * 113.), t = uTime * (.8 + .6 * h) + h * 9., n = floor(t), life = t - n;
    vec2 d = q - c - .3 - .4 * vec2(hash(h * 91. + n), hash(h * 37. + n * 1.7)); float r = length(d), w = r - life * .3; s += d / max(r, .01) * sin(w * 70.) * smoothstep(.07, 0., abs(w)) * (1. - life) * step(h, .3 + uRain); } return s; }`;
  const shader = (name, vs, fs, uniforms = {}, extra = {}) => {
    const { defines = {}, fog = false, skin = false, ...rest } = extra, m = new THREE.ShaderMaterial({ name: 'fx-' + name, defines, uniforms: { ...(fog ? THREE.UniformsUtils.clone(THREE.UniformsLib.fog) : {}), ...S, ...uniforms }, vertexShader: (fog ? '#include <fog_pars_vertex>\n' : '') + COMMON + vs, fragmentShader: (fog ? '#include <fog_pars_fragment>\n' : '') + COMMON + fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...rest });
    m.fog = fog; if (skin && REV < 129) m.skinning = true; return m;
  };
  // colors are written already multiplied by alpha: alpha 1 covers, alpha 0 only adds light. One blend mode does both
  const GLOW = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true };
  const mark = m => { m.userData.fx = true; m.frustumCulled = false; m.raycast = () => {}; if (m.isSkinnedMesh) { m.boundingSphere = new THREE.Sphere(new V3(), 1); m.computeBoundingSphere = m.computeBoundingBox = () => {}; } m.castShadow = m.receiveShadow = false; return m; };
  const instanced = (base, count, attrs) => { const g = new THREE.InstancedBufferGeometry(); if (base.index) g.setIndex(base.index.clone()); for (const k of ['position', 'normal']) if (base.attributes[k]) g.setAttribute(k, base.attributes[k].clone()); /* own copies: removing one effect must not take buffers from another */ for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), n)); g.instanceCount = count; return g; };
  const seeds = (n, s = 3) => { const r = rng(s); return Array.from({ length: n * 4 }, r); };
  const strip = n => { const p = [], i = []; for (let k = 0; k <= n; k++) { p.push(-1, k / n, 0, 1, k / n, 0); if (k < n) i.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); return g; };
  const tuft = () => { const g = strip(2), p = Array.from(g.attributes.position.array), i = Array.from(g.index.array), P = [], I = []; for (let b = 0; b < 3; b++) { for (let k = 0; k < p.length; k += 3) P.push(p[k], p[k + 1], b); I.push(...i.map(v => v + b * 6)); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); return q; }; // three blades per instance
  const quad = strip(1), tick = [], scans = [];

  // ---------- picture of the ground from above: r height, g distance to the nearest shore in meters (only when level is given)
  const heightMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uCut: u(1e9) }, vertexShader: 'varying float vY; void main(){ vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\np = modelMatrix * p; vY = p.y; gl_Position = projectionMatrix * viewMatrix * p; gl_Position.x *= -1.; }', fragmentShader: 'varying float vY; uniform float uCut; void main(){ gl_FragColor = vec4(!gl_FrontFacing || uCut > 1e8 ? vY : uCut, 0., 0., 1.); }' }); // x is mirrored so that the picture matches the world, which also swaps front and back; seen from inside = a solid thing is cut here
  const shoreMat = new THREE.ShaderMaterial({ uniforms: { uMap: u(null), uLevel: u(0), uSize: u(new THREE.Vector2()), uReach: u(2) }, vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', depthTest: false,
    fragmentShader: 'varying vec2 vUv; uniform sampler2D uMap; uniform float uLevel, uReach; uniform vec2 uSize; void main(){ float h = texture2D(uMap, vUv).r, best = uReach; if (h >= uLevel) best = 0.; else for (int a = 0; a < 24; a++) { float t = float(a) * .2618; for (int i = 1; i <= 20; i++) { float r = uReach * float(i) / 20.; if (r >= best) break; vec2 q = vUv + vec2(cos(t), sin(t)) * r / uSize; if (q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1. && texture2D(uMap, q).r >= uLevel) { float lo = r - uReach / 20., hi = r; for (int k = 0; k < 5; k++) { float mid = (lo + hi) * .5; if (texture2D(uMap, vUv + vec2(cos(t), sin(t)) * mid / uSize).r >= uLevel) hi = mid; else lo = mid; } best = min(best, hi); break; } } } gl_FragColor = vec4(h, best, 0., 1.); }' });
  const target = n => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  function scan(renderer, scene, s) {
    const [x, z, w, d] = s.box, n = s.pixels || 512, cut = s.level !== undefined, top = cut ? s.level + .12 : 500, cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 0, top + 200), hidden = [], old = [renderer.getRenderTarget(), scene.overrideMaterial, scene.background, renderer.autoClear, renderer.getClearColor(new THREE.Color()), renderer.getClearAlpha(), renderer.shadowMap.autoUpdate], fog = scene.fog;
    cam.position.set(x + w / 2, top, z + d / 2); cam.up.set(0, 0, 1); cam.lookAt(x + w / 2, top - 1, z + d / 2); cam.updateMatrixWorld();
    scene.updateMatrixWorld(true); const keep = s.only && new Set(); if (keep) for (const r of [].concat(s.only)) r.traverse(m => keep.add(m));
    scene.traverse(m => { if (m.visible && (m.isMesh || m.isPoints || m.isLine || m.isSprite) && (m.userData.fx || m.isSkinnedMesh || !m.isMesh || m.userData.noScan || (keep && !keep.has(m)) || (m.material && m.material.transparent))) { hidden.push([m, m.layers.mask]); m.layers.mask = 0; } });
    s.target = s.target || target(n); heightMat.uniforms.uCut.value = cut ? s.level + .12 : 1e9; scene.overrideMaterial = heightMat; scene.background = null; scene.fog = null; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true;
    renderer.setClearColor(new THREE.Color(-1e3, 0, 0), 1); let raw = cut ? target(n) : s.target; renderer.setRenderTarget(raw); renderer.clear(); renderer.render(scene, cam);
    for (const [m, k] of hidden) m.layers.mask = k; scene.overrideMaterial = old[1]; scene.background = old[2]; scene.fog = fog;
    if (cut) { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shoreMat), sc = new THREE.Scene(); q.frustumCulled = false; sc.add(q); shoreMat.uniforms.uMap.value = raw.texture; shoreMat.uniforms.uLevel.value = s.level; shoreMat.uniforms.uSize.value.set(w, d); shoreMat.uniforms.uReach.value = s.reach; renderer.setRenderTarget(s.target); renderer.render(sc, cam); raw.dispose(); q.geometry.dispose(); }
    renderer.setRenderTarget(old[0]); renderer.autoClear = old[3]; renderer.setClearColor(old[4], old[5]); renderer.shadowMap.autoUpdate = old[6]; s.uniform.value = s.target.texture; s.done = true;
  }
  let topScan = null; // shared by rain, leaves and grass; the box is x, z of the corner with the smallest values, then width and depth
  const needTop = box => { if (!topScan) { topScan = { box: box || null, uniform: S.uTop }; scans.push(topScan); } };

  // ---------- water
  const WATER_V = `
  uniform vec4 uWaves[4], uBox; uniform sampler2D uBed; uniform float uLevel; varying vec3 vW, vN; varying float vCrest;
  #include <common>
  void main(){ vec3 w = (modelMatrix * vec4(position, 1.)).xyz, p = w, n = vec3(0., 1., 0.); float calm = smoothstep(.05, 1.2, uLevel - texture2D(uBed, (w.xz - uBox.xy) / uBox.zw).r); vCrest = 0.;
    for (int i = 0; i < 4; i++) { vec4 q = uWaves[i]; float k = 6.28318 / q.z, a = q.w * mix(.25, 1., calm), f = k * dot(q.xy, w.xz) - sqrt(9.8 * k) * uTime, c = cos(f), s = sin(f), sharp = .8 / max(k * uWaves[0].w * 4., .8);
      p += vec3(q.x * a * sharp * c, a * s, q.y * a * sharp * c); n -= vec3(q.x * k * a * c, sharp * k * a * s, q.y * k * a * c); vCrest += a * s; }
    vW = p; vN = n; vec4 mvPosition = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
  const WATER_F = `
  uniform sampler2D uBed, uBehind, uMirror; uniform vec4 uBox, uView; uniform mat4 uMirrorM; uniform float uLevel, uGamma, uClear, uFoam, uRipple, uCells, uLight, uGlow, uCrust, uWaveH; uniform vec2 uFlow; uniform vec3 uShallow, uDeep, uFoamCol, uCrustCol; varying vec3 vW, vN; varying float vCrest;
  #include <common>
  vec2 slope(vec2 p){ return texture2D(uSlope, p).rg * 2. - 1.; }
  float web(vec2 p, float t){ vec2 q = p + (texture2D(uNoise, p * .7 + t * .02).ra - .5) * .16; return min(texture2D(uNoise, q + vec2(t, t * .6) * .03).b, texture2D(uNoise, q * .83 + .37 - vec2(t * .7, -t) * .026).b); }
  vec4 plates(vec2 p){ float k = web(p * .028, uTime * .12), big = texture2D(uNoise, p * .013 + uTime * .0015).r, fine = texture2D(uNoise, p * .21).a, on = smoothstep(0., .02, k - .055 - (1. - uCrust) * .3 * smoothstep(.75, .25, big)); return vec4(uCrustCol * (.7 + .7 * step(.5, fine)) + uShallow * .5 * smoothstep(.05, .0, k - .055 - (1. - uCrust) * .3 * smoothstep(.75, .25, big)), on * step(.001, uCrust)); } // cooled skin on lava, ice floes, algae
  void main(){
    vec2 xz = vW.xz, run = uFlow * uTime; vec3 V = normalize(cameraPosition - vW); float far = length(cameraPosition - vW);
    vec4 bed = texture2D(uBed, (xz - uBox.xy) / uBox.zw); float depth = max(uLevel - bed.r, 0.), shore = bed.g, fine = 1. / (1. + far * .035);
    vec2 s = slope((xz - run) * .11 + uWind.xy * uTime * -.018) * .6 + slope((xz - run) * .27 + vec2(uWind.y, -uWind.x) * uTime * .03) * .5 * fine; s = s * uRipple + rainRings(xz) * .55 * fine;
    vec3 N = normalize(vec3(vN.x - s.x, vN.y, vN.z - s.y)); float F = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.);
    vec2 scr = (gl_FragCoord.xy - uView.xy) / uView.zw; vec2 push = -N.xz * min(depth, 1.) * .09 / (1. + far * .12);
    vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 refl = skyColor(R);
    #ifdef MIRROR
    { vec4 m = uMirrorM * vec4(vW.x, uLevel, vW.z, 1.); vec4 t = texture2D(uMirror, m.xy / m.w + N.xz * vec2(.09, .16)); refl = t.rgb; }
    #endif
    vec2 floorAt = xz - V.xz / max(V.y, .3) * min(depth, 1.5) * .6; // where the look ray meets the bottom
    float lit = web(floorAt * uCells * .16 + N.xz * .02, uTime);
    vec3 col; float a = 1.;
    #ifdef ANIME
      float d1 = 1. - exp(-depth / uClear * 1.5), band = mix(d1, floor(d1 * 5. + .5) / 5., .35); vec3 body = mix(uShallow, uDeep, smoothstep(.05, .95, band)); float seen = exp(-depth / uClear * 2.2);
      #ifdef BEHIND
        vec3 back = pow(texture2D(uBehind, scr + push).rgb, vec3(uGamma)); col = mix(body, back * mix(vec3(1.), uShallow * 1.7, .55), seen * .85);
      #else
        col = body; a = mix(.94, .3, seen);
      #endif
      col += uSunCol * smoothstep(.10, .03, lit) * .45 * uLight * exp(-depth / uClear * 2.4) * smoothstep(.0, .2, depth); // light net on the bottom
      float patches = smoothstep(.5, .68, texture2D(uNoise, (xz - run) * .017 + uTime * .004).r);
      float net = web((xz - run) * uCells * .085, uTime * .7); col = mix(col, uFoamCol, smoothstep(.055, .025, net) * patches * .42 * uLight / (1. + far * .04)); // lazy white lines on the surface
      vec3 own = body * (.75 + .35 * texture2D(uNoise, (xz - run) * .03 + uTime * .006).r) + uShallow * (smoothstep(.10, .03, lit) * .5 + smoothstep(.055, .025, net) * patches * .4); col = mix(col, max(col, own * 1.25), uGlow); // light of its own: toxic, magic, lava
      col = mix(col, refl, smoothstep(.12, .7, F) * .75 * (1. - .75 * uGlow));
      float crest = smoothstep(.55, .75, vCrest / max(uWaveH, .02) + (texture2D(uNoise, xz * .09).a - .5)) * step(.15, uWaveH); col = mix(col, uFoamCol, crest * .55 * step(.4, texture2D(uNoise, (xz - run) * .11).g));
      vec2 gl = slope(xz * .31 + uTime * .021) + slope(xz * .23 - uTime * .017); vec3 gn = normalize(vec3(gl.x * .5, 1., gl.y * .5)); col += uSunCol * step(.9975, dot(reflect(-V, gn), uSun)) * 1.6 * uLight; // hard glints toward the sun
      float br = texture2D(uNoise, (xz - run) * .13 + uTime * .01).r, fb = texture2D(uNoise, (xz - run) * .31 - uTime * .013).a;
      float edge = step(shore, .10 + .30 * br * (.75 + .25 * sin(uTime * 1.1 + br * 9.))); // white rim that breathes
      float ph = fract(uTime * .16 + br * .25), at = mix(1.7, .25, ph), ring = smoothstep(.10, .05, abs(shore - at) * (1.2 + ph)) * smoothstep(0., .25, ph) * smoothstep(1., .75, ph) * step(.42, fb + ph * .25); // line that rolls in
      col = mix(col, uFoamCol, clamp(edge + ring * .85, 0., 1.) * uFoam); a = max(a, clamp(edge + ring, 0., 1.) * uFoam);
    #else
      float path = depth / max(V.y, .3); vec3 eat = exp(-path / uClear * (1.15 - uShallow) * 1.6), scat = mix(uDeep, uShallow, exp(-depth / uClear)) * (.35 + .65 * max(uSun.y, 0.)) * mix(vec3(1.), uSunCol, .5);
      float ca = pow(1. - smoothstep(0., .22, lit), 3.) * uLight * smoothstep(0., .25, depth) * exp(-depth / uClear * 1.3);
      #ifdef BEHIND
        vec3 back = pow(texture2D(uBehind, scr + push).rgb, vec3(uGamma)); col = back * (1. + uSunCol * ca * 1.3) * eat + scat * (1. - eat);
      #else
        a = clamp(1. - dot(eat, vec3(.333)) + F, 0., 1.); col = scat + uSunCol * ca * .3;
      #endif
      col = mix(col, refl, F * (1. - .6 * uGlow)); col = max(col, mix(uDeep, uShallow, exp(-depth / uClear)) * (.7 + .6 * ca) * uGlow);
      float sp = max(dot(R, uSun), 0.); col += uSunCol * uLight * (pow(sp, 900.) * 9. + pow(sp, 90.) * .25);
      float bub = texture2D(uNoise, (xz - run) * .23 + s * .05).g * .6 + texture2D(uNoise, (xz - run) * .71 - uTime * .01).a * .55; // clumps with holes
      float wash = .55 + .45 * sin(uTime * .9 + texture2D(uNoise, xz * .05).r * 12.), f = smoothstep(.9 * wash, 0., shore) * 1.05, rough = uWind.z * smoothstep(.1, .6, uWaveH), low = texture2D(uNoise, xz * .021 - uWind.xy * uTime * .006).r;
      f += smoothstep(1.15 - .85 * rough, 1.75 - .85 * rough, vCrest / max(uWaveH, .02) + low * .9 + s.x * .3) * step(.12, uWaveH) * .85; // white crests, more with wind
      vec2 along = vec2(dot(xz, uWind.xy) * .012, dot(xz, vec2(-uWind.y, uWind.x)) * .11); f += smoothstep(.58, .8, texture2D(uNoise, along - vec2(uTime * .008, 0.)).a) * rough * rough * .55; // foam streaks along the wind
      f = smoothstep(bub, bub + .35, f * .95) * uFoam; col = mix(col, uFoamCol * (.55 + .5 * max(dot(N, uSun), 0.)) * mix(vec3(1.), uSunCol, .4), f * .9); a = max(a, f);
      a *= smoothstep(0., .05, depth + f * .05); // no hard cut where water meets land
    #endif
    if (uCrust > 0.) { vec4 cr = plates(xz - run); col = mix(col, cr.rgb, cr.a); a = max(a, cr.a * smoothstep(0., .04, depth)); }
    gl_FragColor = vec4(col, a);
    ${OUT}
    #include <fog_fragment>
  }`;
  function water(given) {
    const o = opts('water', given, { look: 'anime', size: [60, 60], at: [0, 0], level: 0, waves: null, ripple: null, shallow: null, deep: null, foamColor: '#ffffff', clear: null, foam: 1, cells: 1, light: 1, glow: 0, crust: 0, crustColor: '#2a1210', flow: [0, 0], see: true, mirror: false, detail: null });
    const anime = one('water look', o.look, ['anime', 'real']) === 'anime', [w, d] = o.size, H = o.waves ?? (anime ? .05 : .12), dir = Math.atan2(S.uWind.value.y, S.uWind.value.x);
    const W = [[.0, 1, .42], [.7, .62, .28], [-.55, .41, .18], [1.5, .27, .12]].map(([a, l, k]) => new V4(Math.cos(dir + a), Math.sin(dir + a), Math.max(1.2, 3 + H * 15) * l, H * k));
    const box = new V4(o.at[0] - w / 2, o.at[1] - d / 2, w, d), un = { uWaves: u(W), uBox: u(box), uBed: u(null), uLevel: u(o.level), uBehind: u(null), uMirror: u(null), uMirrorM: u(new THREE.Matrix4()), uView: u(new V4(0, 0, 1, 1)), uGamma: u(2.2), uClear: u(o.clear ?? (anime ? 1.6 : 2.5)), uFoam: u(o.foam), uRipple: u(o.ripple ?? (anime ? .16 : .3)), uCells: u(o.cells), uLight: u(o.light), uGlow: u(o.glow), uCrust: u(o.crust), uCrustCol: u(lin(o.crustColor)), uWaveH: u(H), uFlow: u(new THREE.Vector2(...o.flow)),
      uShallow: u(lin(o.shallow || (anime ? '#4fd8d6' : '#3f9a8f'))), uDeep: u(lin(o.deep || (anime ? '#1766b8' : '#0b3a4a'))), uFoamCol: u(lin(o.foamColor)) };
    const seg = o.detail ?? Math.min(200, Math.max(24, Math.round(Math.max(w, d) / (H > .08 ? .45 : 1.2)))), geo = new THREE.PlaneGeometry(w, d, seg, seg); geo.rotateX(-Math.PI / 2);
    const mat = shader('water-' + o.look, WATER_V, WATER_F, un, { defines: { ...(anime ? { ANIME: 1 } : {}), ...(o.see ? { BEHIND: 1 } : {}), ...(o.mirror ? { MIRROR: 1 } : {}) }, fog: true, side: THREE.FrontSide, depthWrite: true }), m = mark(new THREE.Mesh(geo, mat));
    m.position.set(o.at[0], o.level, o.at[1]); m.name = 'water'; scans.push({ box: [box.x, box.y, w, d], level: o.level, reach: 2, pixels: 1024, uniform: un.uBed });
    if (o.see) { let tex = null, busy = false; const v = new V4(), at = new THREE.Vector2(); // copy what was already drawn: bending it costs one copy, not a second drawing of the scene
      m.onBeforeRender = r => { if (r.getCurrentViewport) r.getCurrentViewport(v); else r.getViewport(v); if (!tex || tex.image.width !== v.z || tex.image.height !== v.w) { if (tex) tex.dispose(); tex = THREE.FramebufferTexture && REV >= 152 ? new THREE.FramebufferTexture(v.z, v.w) : new THREE.DataTexture(null, v.z, v.w, THREE.RGBFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; }
        un.uView.value.copy(v); un.uGamma.value = r.getRenderTarget() ? 1 : 2.2; at.set(v.x, v.y); REV >= 165 ? r.copyFramebufferToTexture(tex, at) : r.copyFramebufferToTexture(at, tex); un.uBehind.value = tex; }; }
    if (o.mirror) mirrorOf(m, un, o.level);
    m.heightAt = (x, z) => { let px = x, pz = z, y = 0; const t = S.uTime.value; for (let k = 0; k < 3; k++) { let dx = 0, dz = 0; y = 0; for (const q of W) { const f = 6.28318 / q.z, a = q.w, p = f * (q.x * px + q.y * pz) - Math.sqrt(9.8 * f) * t, sh = .8 / Math.max(f * W[0].w * 4, .8); dx += q.x * a * sh * Math.cos(p); dz += q.y * a * sh * Math.cos(p); y += a * Math.sin(p); } px = x - dx; pz = z - dz; } return o.level + y; }; // for boats and floating things
    m.float = (obj, { draft = 0, turn = obj.userData.turn ?? obj.rotation.y } = {}) => { // rides and leans with the waves; draft = meters of hull below the surface, turn = heading in radians
      if (!obj.userData.floatSize) { const s = new THREE.Box3().setFromObject(obj).getSize(new V3()); obj.userData.floatSize = Math.max(.2, Math.min(s.x, s.z) * .5); obj.userData.turn = turn; }
      const d = obj.userData.floatSize, { x, z } = obj.position, l = m.heightAt(x - d, z), r = m.heightAt(x + d, z), b = m.heightAt(x, z - d), f = m.heightAt(x, z + d); obj.position.y = (l + r + b + f + 2 * m.heightAt(x, z)) / 6 - draft;
      obj.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(l - r, 2 * d, b - f).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), turn)); return obj; };
    return m;
  }
  // true reflection: draws the scene a second time, mirrored, at half size. Only for calm water that is the center of attention
  function mirrorOf(mesh, un, level) {
    let rt = null; const cam = new THREE.PerspectiveCamera(), size = new THREE.Vector2(), P = new THREE.Plane(), N = new V3(0, 1, 0), at = new V3(0, level, 0), pos = new V3(), aim = new V3(), clip = new V4(), q = new V4();
    tick.push((camera, renderer, scene) => { if (!renderer || !scene || !mesh.visible) return; renderer.getSize(size); const w = Math.max(64, size.x >> 1), h = Math.max(64, size.y >> 1); if (!rt || rt.width !== w || rt.height !== h) { if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); un.uMirror.value = rt.texture; }
      camera.updateMatrixWorld(); pos.setFromMatrixPosition(camera.matrixWorld); if (pos.y <= level) return; camera.getWorldDirection(aim).add(pos); cam.position.set(pos.x, 2 * level - pos.y, pos.z); cam.up.set(0, 1, 0).transformDirection(camera.matrixWorld); cam.up.y *= -1; cam.up.negate(); cam.lookAt(aim.x, 2 * level - aim.y, aim.z); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.projectionMatrix.copy(camera.projectionMatrix);
      un.uMirrorM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      P.setFromNormalAndCoplanarPoint(N, at).applyMatrix4(cam.matrixWorldInverse); clip.set(P.normal.x, P.normal.y, P.normal.z, P.constant); const e = cam.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - .003; e[14] = clip.w;
      const old = [renderer.getRenderTarget(), renderer.shadowMap.autoUpdate], enc = renderer.outputEncoding; mesh.visible = false; renderer.shadowMap.autoUpdate = false; if (REV < 152) renderer.outputEncoding = THREE.LinearEncoding; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(old[0]); renderer.shadowMap.autoUpdate = old[1]; if (REV < 152) renderer.outputEncoding = enc; mesh.visible = true; });
  }

  // ---------- sky dome, cheap: two colors, sun, soft clouds
  function sky(given) {
    const o = opts('sky', given, { clouds: .5, radius: 400, look: 'anime' }), m = mark(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), shader('sky', 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position * 10., 1.); gl_Position = p.xyww; }', `varying vec3 vD; uniform float uClouds, uHard; void main(){ vec3 d = normalize(vD), c = skyColor(d); float s = dot(d, uSun); c += uSunCol * (smoothstep(.9988, .9992, s) + pow(max(s, 0.), 24.) * .25);
      vec2 q = d.xz / (max(d.y, 0.) + .22); float n = texture2D(uNoise, q * .09 + uWind.xy * uTime * .0012).r * .72 + texture2D(uNoise, q * .23 + uWind.xy * uTime * .002).a * .28, k = 1. - uClouds * .75, e = mix(.22, .05, uHard), f = smoothstep(k, k + e, n) * smoothstep(.02, .18, d.y); c = mix(c, mix(uSkyLo * .92, mix(uSkyLo * 2.4 + .01, vec3(1.) * max(uSunCol.r, .15), smoothstep(.04, .3, dot(uSkyLo, vec3(.3, .5, .2)))), smoothstep(k, k + .3, n)), f * .9); gl_FragColor = vec4(c, 1.); ${OUT} }`, { uClouds: u(o.clouds), uHard: u(o.look === 'anime' ? 1 : 0) }, { transparent: false, side: THREE.BackSide, depthTest: true }))); m.name = 'sky'; m.renderOrder = -10; return m;
  }

  // ---------- grass
  function grass(given) {
    const o = opts('grass', given, { area: [40, 40], at: [0, 0], count: 24000, height: .34, width: .045, root: '#478a3a', tip: '#a8d65c', gustColor: '#eaffb0', ground: null, above: null, follow: false, near: 9, look: 'anime' });
    for (const g of [].concat(o.ground || [])) if (!g.isObject3D) throw Error('grass: ground must be the 3D object the grass grows on, not ' + JSON.stringify(g) + '. The color of the blades at the bottom is root; the color of the test stage is ground at the top level of the scene file');
    const [w, d] = o.area, un = { uArea: u(new V4(o.at[0], o.at[1], w, d)), uGround: u(null), uGBox: u(new V4()), uSizeB: u(new THREE.Vector2(o.height, o.width)), uRoot: u(lin(o.root)), uTip: u(lin(o.tip)), uGust: u(lin(o.gustColor)), uAbove: u(o.above ?? -1e3), uPush: u([0, 1, 2, 3].map(() => new V4(0, -1e3, 0, 0))) };
    const b = o.follow ? null : [o.at[0] - w / 2, o.at[1] - d / 2, w, d];
    if (o.ground) { const s = { box: b || o.groundBox || [-100, -100, 200, 200], only: o.ground, uniform: un.uGround }; un.uGBox.value.set(...s.box); scans.push(s); }
    needTop(); const mat = shader('grass', `
    attribute vec4 aSeed; uniform vec4 uArea, uGBox, uPush[4]; uniform sampler2D uGround; uniform vec2 uSizeB; uniform float uAbove; varying vec4 vK; varying float vShade;
    void main(){ vec2 g = uArea.xy + (aSeed.xy - .5) * uArea.zw;
      #ifdef FOLLOW
      g = uEye.xz + (fract(aSeed.xy - uEye.xz / uArea.zw) - .5) * uArea.zw;
      #endif
      float top = topAt(g), y = top; float ok = step(-900., y);
      #ifdef GROUND
      vec2 q = (g - uGBox.xy) / uGBox.zw; y = texture2D(uGround, q).r; ok = step(-900., y) * step(top - y, .06); // something stands here
      #endif
      ok *= step(uAbove, y); vec4 nz = texture2D(uNoise, g * .045); float far = distance(uEye.xz, g), size = ok * (.6 + .7 * hash(aSeed.z * 71. + position.z)) * (.6 + .7 * nz.r) * smoothstep(.25, 1.1, distance(uEye, vec3(g.x, y, g.y))); // nothing right in front of the lens
      #ifdef FOLLOW
      size *= smoothstep(.5, .4, far / uArea.z);
      #endif
      vec2 wi = windAt(g); float t = position.y, ang = aSeed.w * 6.283 + position.z * 2.1; vec2 own = vec2(cos(ang), sin(ang)) * .28; vec2 lean = own + uWind.xy * (wi.x * 1.1 + .12 * sin(uTime * (3. + 2. * aSeed.z) + aSeed.w * 40.) * (.3 + wi.x)); vShade = 1.;
      for (int i = 0; i < 4; i++) { vec2 e = g - uPush[i].xz; float l = length(e), k = uPush[i].w > 0. ? smoothstep(uPush[i].w, uPush[i].w * .3, l) * step(abs(y - uPush[i].y), 1.) : 0.; lean += e / max(l, .01) * k * 1.6; vShade *= 1. - k * .35; }
      float L = length(lean), th = min(L, 1.45) * pow(t, 1.4); vec2 dir = lean / max(L, .001); vec3 p = vec3(g.x, y, g.y) + vec3(cos(ang), 0., sin(ang)) * .09 + vec3(dir.x * sin(th), cos(th), dir.y * sin(th)) * uSizeB.x * size * t;
      vec2 face = normalize(uEye.xz - g), sd = normalize(mix(vec2(-sin(ang), cos(ang)), vec2(-face.y, face.x), .65)); p.xz += sd * position.x * uSizeB.y * .5 * (1. - t * t) * (1. + far * .075) * step(.001, size);
      vK = vec4(t, wi.y, nz.a, aSeed.z); vec4 mvPosition = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`, `uniform vec3 uRoot, uTip, uGust; varying vec4 vK; varying float vShade; void main(){ vec3 c = mix(uRoot, uTip, vK.x * (.75 + .5 * vK.z)) * (.86 + .28 * vK.w); c = mix(c, uGust, vK.y * vK.x * .62); c *= mix(vec3(1.), uSunCol, .5) * (.35 + .75 * max(uSun.y, 0.)) * vShade * (.72 + .28 * smoothstep(0., .5, vK.x)); gl_FragColor = vec4(c, 1.); ${OUT}
      #include <fog_fragment>
    }`, un, { defines: { ...(o.follow ? { FOLLOW: 1 } : {}), ...(o.ground ? { GROUND: 1 } : {}) }, fog: true, transparent: false, depthWrite: true });
    // the field is cut into tiles: tiles behind the camera are skipped, far tiles draw only the first part of their (random) list with wider blades
    const m = new THREE.Group(), nx = o.follow ? 1 : Math.max(1, Math.round(w / 9)), nz = o.follow ? 1 : Math.max(1, Math.round(d / 9)), each = Math.ceil(o.count / nx / nz), base = tuft(), tiles = []; m.name = 'grass'; m.userData.fx = true;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const t = mat.clone(); t.uniforms = { ...mat.uniforms, uArea: u(new V4(o.at[0] - w / 2 + (i + .5) * w / nx, o.at[1] - d / 2 + (j + .5) * d / nz, w / nx, d / nz)) }; const q = mark(new THREE.Mesh(instanced(base, each, { aSeed: [seeds(each, 11 + i * 31 + j * 7), 4] }), t)), a = t.uniforms.uArea.value; q.name = 'grass-tile'; m.add(q); tiles.push([q, new THREE.Sphere(new V3(a.x, 0, a.y), Math.hypot(a.z, a.w) / 2 + o.height + 3)]); }
    const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), e = S.uEye.value; if (!o.follow) tick.push(cam => { if (!cam) return; fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert())); for (const [q, s] of tiles) { s.center.y = Math.max(-60, Math.min(60, e.y - 2)); q.visible = fr.intersectsSphere(s); const far = Math.max(0, Math.hypot(e.x - s.center.x, e.z - s.center.z) - 6.4); q.renderOrder = far * .001; q.geometry.instanceCount = Math.ceil(each * Math.min(1, Math.max(.16, o.near / Math.max(far, .1) * .8))); } });
    m.push = (i, p, radius = .5) => un.uPush.value[i % 4].set(p.x, p.y, p.z, radius); // up to 4 characters bend the grass where they stand
    return m;
  }

  // ---------- wind that can be seen: long curling lines (anime) and drifting leaves, petals or dust. Both travel in a box around the camera
  function windLines(given) {
    const o = opts('windLines', given, { count: 16, box: [26, 4, 26], low: .7, length: 9, width: .05, curl: .7, color: '#ffffff', opacity: .75 });
    const m = mark(new THREE.Mesh(instanced(strip(60), o.count, { aSeed: [seeds(o.count, 23), 4] }), shader('wind-lines', `
    attribute vec4 aSeed; uniform vec3 uBoxS; uniform vec4 uK; uniform float uWide; varying vec2 vA;
    vec3 path(float t, vec4 s, float n){ float r = uK.z * (.6 + .8 * hash(s.w * 7. + n)) * step(.35, hash(s.z * 5. + n)); r *= step(uK.y * .055, r); float a = smoothstep(.45, .72, t) * 6.28318; vec2 al = vec2(uK.y * (t - .5) + sin(a) * r, 0.); float up = (1. - cos(a)) * r + sin(t * 5. + s.x * 9.) * .22, si = sin(t * 4. + s.y * 9.) * .5 + a * .05; return vec3(uWind.x * al.x - uWind.y * si, up, uWind.y * al.x + uWind.x * si); }
    void main(){ float c = uTime * (.16 + .14 * uWind.z) * (.7 + .6 * aSeed.z) + aSeed.w * 7., n = floor(c), ph = c - n, t = position.y; vec3 h = hash3(n * 3.7 + aSeed.w * 91.); vec3 base = vec3(h.x - .5, h.y, h.z - .5) * uBoxS; base.xz += uEye.xz; base.xz += uWind.xy * ph * 2.; base.y += max(uK.x, topAt(base.xz) + uK.x);
      vec3 p = base + path(t, aSeed, n), q = base + path(t + .01, aSeed, n), tan = normalize(q - p), side = normalize(cross(tan, uEye - p)); float head = ph * 1.6 - .1, w = smoothstep(head - .5, head - .12, t) * smoothstep(head, head - .06, t); vA = vec2(position.x, w * step(.02, uWind.z)); gl_Position = projectionMatrix * viewMatrix * vec4(p + side * position.x * min(uWide, distance(p, uEye) * .008) * (.15 + w), 1.); }`,
      `uniform vec4 uCol; varying vec2 vA; void main(){ float a = vA.y * smoothstep(1., .55, abs(vA.x)) * uCol.a; if (a < .01) discard; gl_FragColor = vec4(uCol.rgb, a); ${OUT} }`, { uBoxS: u(new V3(...o.box)), uK: u(new V4(o.low, o.length, o.curl, 0)), uWide: u(o.width), uCol: u(new V4(...lin(o.color).toArray(), o.opacity)) }))); needTop(); m.name = 'wind-lines'; return m;
  }
  function leaves(given) {
    const o = opts('leaves', given, { kind: 'leaf', count: 220, box: [22, 7, 22], size: null, colors: null, fall: null }), K = { leaf: [.11, ['#d9822b', '#c4512d', '#e0b13c'], .5, 0], petal: [.065, ['#ffc4d9', '#ff9fc0', '#ffe3ee'], .4, 1], dust: [.03, ['#fff3cf', '#ffffff', '#ffe9b0'], .05, 2], ember: [.045, ['#ff5a10', '#ff9a2a', '#ffe08a'], -.7, 3], snow: [.03, ['#ffffff', '#f2f8ff', '#e2eefc'], .9, 2] }, k = K[one('leaves kind', o.kind, Object.keys(K))], c = (o.colors || k[1]).map(lin);
    const m = mark(new THREE.Mesh(instanced(quad, o.count, { aSeed: [seeds(o.count, 31), 4] }), shader('leaves', `
    attribute vec4 aSeed; uniform vec3 uBoxS, uCols[3]; uniform vec2 uK; varying vec2 vU; varying vec3 vC;
    void main(){ vec3 v = vec3(uWind.x, 0., uWind.y) * (.4 + 5. * uWind.z) * (.7 + .6 * aSeed.w); v.y = -uK.y * (.6 + .8 * aSeed.z); vec3 s = aSeed.xyz * uBoxS + v * uTime; float w = uTime * (1. + aSeed.w) + aSeed.x * 40.; s += vec3(sin(w), sin(w * 1.7) * .5, cos(w * .8)) * .35;
      vec3 lo = vec3(uEye.x, uEye.y + uBoxS.y * .2, uEye.z) - uBoxS * .5, p = lo + mod(s - lo, uBoxS); float k = step(topAt(p.xz), p.y) * uK.x * (.6 + .8 * aSeed.w); k = min(k, distance(p, uEye) * .035); vec3 f = abs((p - lo) / uBoxS - .5) * 2.; /* never huge in front of the lens */ k *= smoothstep(1., .85, max(f.x, max(f.y, f.z)));
      float a = w * 1.9, b = w * 1.3 + aSeed.y * 9.; vec3 X = vec3(cos(a), sin(a) * sin(b), sin(a) * cos(b)), Y = vec3(0., cos(b), -sin(b)); vec2 q = vec2(position.x, position.y * 2. - 1.); vU = q; float i = floor(aSeed.w * 2.99); vC = (i < .5 ? uCols[0] : i < 1.5 ? uCols[1] : uCols[2]) * (KIND > 1 ? 1. : .75 + .35 * abs(X.y)); gl_Position = projectionMatrix * viewMatrix * vec4(p + (X * q.x * .6 + Y * q.y) * k, 1.); }`,
      `varying vec2 vU; varying vec3 vC; void main(){ float d; vec3 c = vC;
      #if KIND == 0
        d = abs(vU.x) - (1. - vU.y * vU.y) * .85; c *= 1. - .25 * smoothstep(.09, .03, abs(vU.x));
      #elif KIND == 1
        d = length(vU * vec2(1., .9)) - .85 + .35 * smoothstep(.3, 0., abs(vU.x)) * smoothstep(.2, 1., vU.y); c = mix(c, vec3(1.), .25 * vU.y);
      #elif KIND == 3
        d = length(vU) - .8; c = mix(vec3(1., .95, .75), c * 1.2, smoothstep(.0, .75, length(vU)));
      #else
        d = length(vU) - .8;
      #endif
      if (d > 0.) discard; gl_FragColor = vec4(c, 1.); ${OUT} }`, { uBoxS: u(new V3(...o.box)), uK: u(new THREE.Vector2(o.size ?? k[0], o.fall ?? k[2])), uCols: u([0, 1, 2].map(i => c[i % c.length])) }, { defines: { KIND: k[3] }, transparent: false, depthWrite: true }))); needTop(); m.name = 'leaves'; return m;
  }

  // things already in the scene that bend with the same wind: trees, bushes, flags, ropes. Works on the material the model has
  const patch = (mat, key, edit, un) => { mat = mat.clone(); const before = mat.onBeforeCompile, k0 = mat.userData.fxKey || ''; mat.userData = { ...mat.userData, fxKey: k0 + key }; mat.onBeforeCompile = (sh, r) => { if (before) before.call(mat, sh, r); for (const [k, v] of Object.entries({ ...S, ...un })) sh.uniforms[k] = v; edit(sh); }; mat.customProgramCacheKey = () => 'fx' + k0 + key; mat.needsUpdate = true; return mat; };
  const swap = (root, f, ok = () => true) => root.traverse(m => { if (m.isMesh && !m.userData.fx && ok(m)) m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material, m); });
  const addCommon = src => /float uTime, uRain/.test(src) ? src : src.replace('#include <common>', '#include <common>\n' + COMMON);
  function sway(root, given) {
    let bones = false; root.traverse(m => { bones = bones || m.isSkinnedMesh; }); if (bones) throw Error('sway: this model has a skeleton. sway is for trees, bushes, flags and ropes without one; move hair, tail and cape of a character with its bones');
    const o = opts('sway', given, { amount: .25, flutter: .3, axis: 'y', from: null, to: null }), ax = 'xyz'.indexOf(one('sway axis', o.axis, ['x', 'y', 'z'])); root.updateMatrixWorld(true);
    swap(root, (mat, m) => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, a = o.from ?? b.min.getComponent(ax), z = o.to ?? b.max.getComponent(ax);
      return patch(mat, 'sway' + ax, sh => { sh.vertexShader = addCommon(sh.vertexShader).replace('void main() {', 'uniform vec4 uSway;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      { mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
      M = M * instanceMatrix;
      #endif
      vec3 pv = M[3].xyz, wp = (M * vec4(transformed, 1.)).xyz; float k = clamp((transformed.${'xyz'[ax]} - uSway.x) / uSway.y, 0., 1.); k *= k; vec2 wi = windAt(pv.xz); float fl = sin(uTime * 4.2 + dot(wp, vec3(1.7, 1.1, 1.9))) * uSway.w * (.25 + wi.x);
      vec3 d = vec3(uWind.x, -.25 * wi.x, uWind.y) * k * uSway.z * wi.x + vec3(-uWind.y, .35, uWind.x) * fl * k * uSway.z; transformed += (vec4(d, 0.) * M).xyz / max(dot(M[0].xyz, M[0].xyz), 1e-6); }`); }, { uSway: u(new V4(a, z - a || 1, o.amount * (z - a) * m.getWorldScale(new V3()).x, o.flutter)) }); }, m => m.material && !m.material.isShaderMaterial); return root;
  }

  // ---------- rain
  function rain(given) {
    const o = opts('rain', given, { amount: .6, box: [16, 11, 16], count: null, color: '#cfe0ee', width: .01, length: .55, speed: 13, splashes: null, look: 'anime' }), n = o.count ?? Math.round(800 + 6500 * o.amount), g = new THREE.Group(); S.uRain.value = o.amount;
    const drops = mark(new THREE.Mesh(instanced(quad, n, { aSeed: [seeds(n, 41), 4] }), shader('rain', `
    attribute vec4 aSeed; uniform vec3 uBoxS; uniform vec4 uK; varying vec2 vU; varying float vA;
    void main(){ vec3 dir = normalize(vec3(uWind.x * uWind.z * .55, -1., uWind.y * uWind.z * .55)); float ring = step(.6, aSeed.w); vec3 B = uBoxS * mix(1., 2.4, ring); vec3 s = aSeed.xyz * B + dir * uK.x * (.85 + .3 * aSeed.w) * uTime, lo = uEye - B * vec3(.5, .45, .5), p = lo + mod(s - lo, B);
      float dist = distance(p, uEye), y = position.y - .5; vec3 q = p - dir * y * uK.y * mix(1., 1.8, ring), side = normalize(cross(dir, uEye - p)); vA = smoothstep(.6, 2.5, dist) * smoothstep(B.x * .52, B.x * .3, dist) * step(topAt(p.xz), p.y - .1); vU = vec2(position.x, position.y);
      gl_Position = vA < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(q + side * position.x * uK.z * max(1., dist * .17), 1.); }`, `uniform vec4 uCol; varying vec2 vU; varying float vA; void main(){ float a = vA * uCol.a * (1. - vU.x * vU.x) * smoothstep(0., .25, vU.y) * smoothstep(1., .5, vU.y); gl_FragColor = vec4(uCol.rgb, a); ${OUT} }`, { uBoxS: u(new V3(...o.box)), uK: u(new V4(o.speed, o.length, o.width, 0)), uCol: u(new V4(...lin(o.color).toArray(), o.look === 'anime' ? .6 : .38)) }))); drops.name = 'rain'; g.add(drops);
    const k = o.splashes ?? Math.round(120 + 420 * o.amount); if (k) { const m = mark(new THREE.Mesh(instanced(quad, k, { aSeed: [seeds(k, 43), 4] }), shader('splashes', `
    attribute vec4 aSeed; uniform vec3 uBoxS; varying vec2 vU; varying float vL;
    void main(){ float c = uTime * (2.2 + aSeed.z) + aSeed.w * 9., n = floor(c); vL = c - n; vec2 B = uBoxS.xz * .85, h = vec2(hash(n * 1.3 + aSeed.x * 97.), hash(n * 2.1 + aSeed.y * 57.)) * B, lo = uEye.xz - B * .5, g = lo + mod(h - lo, B); float y = topAt(g), s = (.05 + .06 * aSeed.z) * (.5 + .7 * vL) * step(-900., y); vec3 to = normalize(vec3(uEye.x - g.x, 0., uEye.z - g.y)); vU = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(vec3(g.x, y + .01, g.y) + vec3(to.z, 0., -to.x) * position.x * s + vec3(0., position.y * s * 1.1, 0.) + to * .02, 1.); }`,
      `uniform vec4 uCol; varying vec2 vU; varying float vL; void main(){ vec2 p = vU; float ring = smoothstep(.16, .05, abs(length(vec2(p.x, (p.y - .12) * 4.5)) - .35 - .6 * vL)) * step(p.y, .4); float d = 9.; for (int i = 0; i < 4; i++) { float x = (float(i) - 1.5) * .55, t = vL; d = min(d, length(p - vec2(x * (.35 + t), .12 + (1.1 - abs(x) * .5) * t * (1.5 - 1.35 * t) * 1.3)) - .09 * (1.2 - t)); } float a = max(ring * .7, smoothstep(.04, 0., d)) * (1. - vL * vL) * uCol.a; if (a < .01) discard; gl_FragColor = vec4(uCol.rgb, a); ${OUT} }`, { uBoxS: u(new V3(...o.box)), uCol: u(new V4(...lin('#eaf4fb').toArray(), .8)) }))); m.name = 'splashes'; g.add(m); }
    needTop(); g.userData.fx = true; g.setAmount = a => { S.uRain.value = a; g.visible = a > 0; drops.geometry.instanceCount = Math.round(n * Math.min(1, a / (o.amount || 1))); }; return g;
  }
  // wet ground and walls: darker, smoother, puddles with rings on flat places that the sky can see. Changes the materials the scene has
  const wetness = u(0);
  function wet(root, given) {
    const o = opts('wet', given, { amount: 1, puddles: .5, scale: 1 }); wetness.value = o.amount; needTop();
    swap(root, mat => patch(mat, 'wet', sh => { sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vWetP;\nvoid main() {').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
      q = instanceMatrix * q;
      #endif
      vWetP = (modelMatrix * q).xyz; }`); sh.fragmentShader = addCommon(sh.fragmentShader).replace('void main() {', 'varying vec3 vWetP; uniform float uWet; uniform vec2 uPud;\nvoid main() {').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 wn = inverseTransformDirection(normal, viewMatrix), wv = normalize(cameraPosition - vWetP); float open = smoothstep(.5, .1, topAt(vWetP.xz) - vWetP.y), flatUp = smoothstep(.9, .985, wn.y), w = uWet * open;
        float pn = texture2D(uNoise, vWetP.xz * .07 * uPud.y).r * .8 + texture2D(uNoise, vWetP.xz * .31 * uPud.y).a * .2, pud = flatUp * smoothstep(1. - uPud.x, 1. - uPud.x + .07, pn) * w; diffuseColor.rgb *= mix(1., .62, w * (.4 + .6 * flatUp)) * mix(1., .72, pud);
        vec2 rr = rainRings(vWetP.xz) * pud + (texture2D(uSlope, vWetP.xz * .4 + uTime * .02).rg - .5) * .05 * pud; vec3 n2 = normalize(wn + vec3(rr.x, 0., rr.y) * .6); float fr = .04 + .96 * pow(1. - max(dot(n2, wv), 0.), 5.); vec3 rf = reflect(-wv, n2); rf.y = abs(rf.y);
        totalEmissiveRadiance += (skyColor(rf) * .9 + uSunCol * pow(max(dot(rf, uSun), 0.), 200.) * 2.) * (fr * (pud * .95 + w * .12 * (1. - pud)) + pud * length(rr) * .10);
        #ifdef STANDARD
        roughnessFactor = mix(roughnessFactor, mix(.45, .08, pud), w);
        #endif
      }`); }, { uWet: wetness, uPud: u(new THREE.Vector2(o.puddles, 1 / o.scale)) }), m => m.material && !m.isSkinnedMesh && [].concat(m.material).every(q => !q.isShaderMaterial && !q.isMeshBasicMaterial && !q.transparent)); return root;
  }

  // ---------- auras: a second skin over the model + small things that ride on its surface. Each one is a recipe:
  // colors [main, second, bright], skin (pattern drawn over the body), parts [[type, options], ...]. Sizes are shares of the model's height
  const AURAS = {
    fire: { colors: ['#ff4a12', '#ff9a1f', '#fff0a0'], skin: { pattern: 'ember' }, parts: [['floor', { style: 'glow', size: .55 }], ['flame', { count: 105, size: .14, rise: .15, rate: 1.5 }], ['spark', { count: 30, size: .008, reach: .3, fall: -.35, rate: .8 }]] },
    ice: { colors: ['#6cc4f2', '#bfeaff', '#ffffff'], skin: { pattern: 'frost' }, parts: [['floor', { style: 'frost', size: .5 }], ['crystal', { count: 22, size: .26, where: 'ground' }], ['crystal', { count: 16, size: .08, where: 'all' }], ['mist', { count: 12, size: .13, rise: .04, rate: .25, where: 'low' }], ['glint', { count: 16, size: .045 }]] },
    electric: { colors: ['#2f8bff', '#7fd6ff', '#ffffff'], skin: { pattern: 'shock' }, parts: [['floor', { style: 'crackle', size: .5 }], ['arc', { count: 34, size: .010, reach: .4 }], ['orbit', { count: 7, size: .010, rate: 1.1, jag: 1 }], ['spark', { count: 30, size: .006, reach: .34, fall: .5, rate: 1.7 }]] },
    poison: { colors: ['#7a22c9', '#5fd63a', '#d7ff8a'], skin: { pattern: 'ooze' }, parts: [['floor', { style: 'puddle', size: .5 }], ['mist', { count: 14, size: .13, rise: .14, rate: .3 }], ['bubble', { count: 34, size: .028, rise: .32, rate: .45 }]] },
    power: { colors: ['#ffb21f', '#ffe15c', '#ffffff'], skin: { pattern: 'glow' }, parts: [['floor', { style: 'glow', size: .6 }], ['flame', { count: 90, size: .2, rise: .28, rate: 2.1, thin: .55 }], ['spark', { count: 22, size: .01, reach: .2, fall: -.9, rate: 1 }]] },
    heal: { colors: ['#34c97a', '#a8f5b8', '#fffbd0'], skin: { pattern: 'glow' }, parts: [['floor', { style: 'glow', size: .5 }], ['orbit', { count: 5, size: .012, rate: .45, jag: 0 }], ['glint', { count: 26, size: .05, rise: .35 }]] },
    holy: { colors: ['#e2a92c', '#ffe9a0', '#ffffff'], skin: { pattern: 'glow', tint: .35 }, parts: [['floor', { style: 'glow', size: .65 }], ['orbit', { count: 4, size: .012, rate: .4 }], ['glint', { count: 34, size: .05, rise: .3, rate: .8 }], ['spark', { count: 30, size: .006, reach: .2, fall: -.7, rate: .8 }]] },
    blood: { colors: ['#7a0716', '#d8142e', '#ff8a78'], skin: { pattern: 'ooze', pulse: .4 }, parts: [['floor', { style: 'puddle', size: .55 }], ['bubble', { count: 26, size: .02, rise: -.3, rate: .5 }], ['mist', { count: 14, size: .15, rise: .1, rate: .3 }]] },
    stone: { colors: ['#6a665e', '#77736a', '#8a867d'], skin: { pattern: 'frost', tint: .95 }, parts: [['floor', { style: 'crackle', size: .5 }], ['mist', { count: 4, size: .14, where: 'ground', rise: .04 }]] },
    wind: { colors: ['#2a9fb8', '#b6eef6', '#ffffff'], skin: { pattern: 'glow', tint: .1 }, parts: [['orbit', { count: 9, size: .013, rate: .8 }], ['mist', { count: 7, size: .1, rise: .15 }], ['glint', { count: 10, size: .035, rise: .3 }]] },
    shadow: { colors: ['#1b0f2b', '#4a1d6e', '#c04bff'], skin: { pattern: 'ooze' }, parts: [['floor', { style: 'puddle', size: .55 }], ['flame', { count: 90, size: .16, rise: .2, rate: 1, dark: 1 }], ['mist', { count: 14, size: .2, rise: .1, rate: .3 }]] },
  };
  const ANCHOR = `
  attribute vec3 aPos, aNor; attribute vec4 aSeed; attribute float aH; uniform float uAmount, uTall, uRate, uSizeP, uRise; uniform vec3 uA, uB, uC, uCenter, uLag, uFoot, uWide; varying vec2 vU; varying vec4 vK;
  #include <common>
  #include <skinning_pars_vertex>
  void anchor(out vec3 wp, out vec3 wn){ vec3 transformed = aPos, objectNormal = aNor;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    wp = (modelMatrix * vec4(transformed, 1.)).xyz; wn = normalize(mat3(modelMatrix) * objectNormal); }
  float reached(){ return smoothstep(aH - .02, aH + .1, uAmount * 1.12); }
  void put(vec3 p){ gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }
  void main(){ vec3 wp, wn; anchor(wp, wn); vec3 to = normalize(uEye - wp), right = normalize(vec3(to.z, 0., -to.x) + 1e-4), up = cross(to, right); float k = reached(), S = uTall, c = uTime * uRate * (.75 + .5 * aSeed.x) + aSeed.y * 9., n = floor(c), life = c - n; vU = position.xy;`;
  const HEADF = `uniform float uAmount, uGain; uniform vec3 uA, uB, uC; varying vec2 vU; varying vec4 vK; float hard(float d){ return ANIME == 1 ? smoothstep(0., .03, d) : smoothstep(0., .28, d); }\n`, OUTG = `c *= uGain; float full = max(a, max(c.r, max(c.g, c.b))); if (full < .004) discard; gl_FragColor = vec4(c / full, a); ${OUT} gl_FragColor.rgb *= min(full, 1.3);`; // screen encoding is for the color itself, not for color times opacity
  // every part: vertex code after "anchor", fragment code that sets c (color, already times its opacity) and a (how much it covers)
  const PARTS = {
    flame: { base: () => quad, passes: g => g.dark ? 1 : 3, v: `wp += vec3(0., life * uRise * S, 0.) + wn * S * .012 - uLag * life + vec3(uWind.x, 0., uWind.y) * uWind.z * life * S * .16; float s = S * uSizeP * (.55 + .75 * aSeed.z) * smoothstep(0., .18, life) * (1. - life * life * .75) * k * mix(1., aH > .8 ? .0 : .3, smoothstep(.1, .7, dot(wn, to))); vK = vec4(life, aSeed.w * 7. + n, aSeed.z, 0.); put(wp + right * position.x * s * .55 * THIN + vec3(0., 1., 0.) * (position.y - .18) * s * 1.7 + to * s * .2); }`,
      f: `float y = vU.y, x = vU.x + sin(y * 5. - uTime * 9. + vK.y) * .22 * y; float n = texture2D(uNoise, vec2(vU.x * .13 + vK.y * .37, y * .22 - uTime * .55)).r; float w = .8 * sqrt(max(1. - y, 0.)) * smoothstep(-.12, .22, y), d = w - abs(x) + (n - .55) * .75 * (.3 + y) - vK.x * .22; float h = ANIME == 1 ? step(.2, d) * .5 + step(.42, d) * .5 : smoothstep(.05, .6, d);
        vec3 col = DARK == 1 ? mix(uC, uA, smoothstep(.02, .14, d)) : h < .5 ? mix(uA, uB, h * 2.) : mix(uB, uC, h * 2. - 1.);
      #if PASS > 0
        d -= PASS == 1 ? .2 : .44; col = PASS == 1 ? uB : uC;
      #elif ANIME == 1
        col = DARK == 1 ? mix(uC, uA, smoothstep(.02, .10, d)) : uA;
      #endif
        float o = hard(d) * smoothstep(1., .8, vK.x); vec3 c = col * o * (ANIME == 1 ? 1. : 1.3); float a = o * (ANIME == 1 ? .92 : DARK == 1 ? .7 : .25);` },
    mist: { base: () => quad, v: `float s = S * uSizeP * (.6 + .8 * aSeed.z) * (.5 + life) * k; wp += vec3(0., life * uRise * S, 0.) + wn * S * .03 - uLag * life + vec3(uWind.x, 0., uWind.y) * uWind.z * life * S * .15; vK = vec4(life, aSeed.w * 7. + n, 0., 0.); vU.y = vU.y * 2. - 1.; put(wp + (right * vU.x + up * vU.y) * s); }`,
      f: `float r = length(vU), m = texture2D(uNoise, vU * .16 + vK.y * .31 + vec2(0., -uTime * .03)).r; float d = 1. - r - (1. - m) * .8, o = (ANIME == 1 ? smoothstep(.0, .06, d) * .6 + smoothstep(.22, .28, d) * .4 : smoothstep(0., .6, d)) * sin(vK.x * 3.1416) * .34; vec3 c = mix(uA, uB, smoothstep(0., .5, d)) * o; float a = o * .8;` },
    bubble: { base: () => quad, v: `float pop = smoothstep(.9, 1., life), s = S * uSizeP * (.35 + 1.1 * aSeed.z) * smoothstep(0., .15, life) * (1. + pop * .6) * k; wp += wn * S * .015 + vec3(sin(uTime * 2.3 + aSeed.w * 40.), 0., cos(uTime * 1.9 + aSeed.x * 40.)) * S * .012 * life - uLag * life; wp.y += life * life * uRise * S; vK = vec4(life, pop, aSeed.w, 0.); vU.y = vU.y * 2. - 1.; put(wp + (right * vU.x + up * vU.y) * s + to * s); }`,
      f: `float r = length(vU), ring = smoothstep(.22, .10, abs(r - .84)), in1 = step(r, .84), hi = smoothstep(.2, .14, length(vU - vec2(-.32, .36))); float live = 1. - vK.y; vec3 base = vK.z > .45 ? uB : uA; float dots = step(.55, texture2D(uNoise, vU * .5 + vK.z).r) * ring; float o = mix(dots, max(ring, in1 * .45), step(vK.y, .01)); vec3 c = (base * o * 1.05 + uC * (hi + ring * smoothstep(.2, .9, -vU.y) * .3) * live) * (1. - vK.y); float a = o * .8 * (1. - vK.y);` },
    glint: { base: () => quad, v: `float s = S * uSizeP * (.5 + .9 * aSeed.z) * pow(sin(life * 3.1416), 3.) * k; wp += wn * S * .03; wp.y += life * uRise * S; vK = vec4(life, 0., 0., 0.); vU.y = vU.y * 2. - 1.; put(wp + (right * vU.x + up * vU.y) * s + to * S * .02); }`,
      f: `vec2 q = abs(vU); float star = smoothstep(.02, .0, q.x * q.y - .012 * (1. - max(q.x, q.y))) * step(max(q.x, q.y), .97), core = smoothstep(.5, 0., length(vU)); float o = max(star, core * .5); vec3 c = mix(uB, uC, star) * o * 1.3; float a = star * .7;` },
    spark: { base: () => quad, v: `vec3 r3 = hash3(aSeed.w * 77. + n) - .5, vel = wn * (.5 + r3.x) + r3 * 1.1 + vec3(0., .35, 0.); vec3 p = wp + (vel * life - vec3(0., uFall * life * life, 0.)) * S * uReach - uLag * life, dir = normalize(vel - vec3(0., 2. * uFall * life, 0.) + 1e-4), sd = normalize(cross(dir, uEye - p) + 1e-5); float s = S * uSizeP * (.5 + .8 * aSeed.z) * (1. - life * life) * k; vK = vec4(life, 0., 0., 0.); put(p + sd * position.x * s + dir * (position.y - .5) * s * 11.); }`,
      f: `float d = 1. - abs(vU.x) - pow(abs(vU.y * 2. - 1.), 2.); float o = smoothstep(0., .25, d); vec3 c = mix(uB, uC, smoothstep(.25, .7, d)) * o * 1.5; float a = o * .55;` },
    orbit: { base: () => strip(22), v: `float t0 = uTime - position.y * .32 / uRate, dirn = aSeed.x > .5 ? 1. : -1., b = t0 * uRate * (.8 + .5 * aSeed.z); vec3 P[2]; for (int i = 0; i < 2; i++) { float tt = b - float(i) * .012, an = aSeed.y * 6.283 + tt * 5.2 * dirn, hh = .5 + .42 * sin(tt * 1.7 + aSeed.w * 20.); vec3 j = JAG == 1 ? (hash3(floor(tt * 46.) + aSeed.w * 31.) - .5) * S * .10 : vec3(0.); P[i] = uCenter + vec3(cos(an), 0., sin(an)) * uRadius * (1. + .25 * sin(tt * 3.1 + aSeed.z * 9.)) + vec3(0., hh * S * uAmount, 0.) + j; }
      vec3 sd = normalize(cross(P[0] - P[1] + 1e-5, uEye - P[0])); float s = S * uSizeP * (1. - position.y) * smoothstep(.0, .3, uAmount); vK = vec4(position.y, JAG == 1 ? step(.25, hash(floor(uTime * 14.) + aSeed.w * 13.)) : 1., 0., 0.); put(P[0] + sd * position.x * s); }`,
      f: `float d = 1. - abs(vU.x), o = smoothstep(0., .5, d) * vK.y * smoothstep(1., .6, vK.x); vec3 c = mix(uA, uC, smoothstep(.35, .75, d)) * o * 1.4; float a = o * .5;` },
    arc: { base: () => strip(10), pair: true, v: `vec3 wq, wm; anchorB(wq, wm); float tickN = floor(uTime * 13. + aSeed.x * 7.), on = step(hash(tickN * 1.31 + aSeed.w * 53.), .42) * k; vec3 P[2]; float len = distance(wp, wq); for (int i = 0; i < 2; i++) { float t = clamp(position.y + float(i) * .1, 0., 1.1), e = sin(min(t, 1.) * 3.1416); vec3 j = hash3(floor(t * 10. + .5) * 3.7 + tickN + aSeed.y * 91.) - .5; P[i] = mix(wp, wq, t) + normalize(wn + wm + 1e-3) * e * (len * .45 + S * .02) + j * step(.05, e) * (len * .17 + S * .03); }
      vec3 sd = normalize(cross(P[1] - P[0] + 1e-5, uEye - P[0])); float s = S * uSizeP * on * (.5 + .8 * hash(tickN + aSeed.z * 9.)) * smoothstep(.02, .3, len / S); vK = vec4(position.y, 0., 0., 0.); put(P[0] + sd * position.x * s * 2.8 + to * S * .01); }`,
      f: `float d = 1. - abs(vU.x), core = smoothstep(.74, .84, d), glow = d * d * .6; vec3 c = mix(uA, uB, d) * glow * 1.6 + uC * core * 1.2; float a = core * .9;` },
    crystal: { base: () => { const p = [], N = 6, ring = (r, y) => Array.from({ length: N }, (_, i) => [r * Math.cos(i / N * 6.2832), y, r * Math.sin(i / N * 6.2832)]), a = ring(.13, 0), b = ring(.2, .62); for (let i = 0; i < N; i++) { const j = (i + 1) % N; p.push(...a[i], ...b[i], ...b[j], ...a[i], ...b[j], ...a[j], ...b[i], 0, 1, 0, ...b[j]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }, solid: true, normal: true, v: `vec3 ax = normalize(wn * 1.1 + vec3(0., .55, 0.) + (hash3(aSeed.w * 33.) - .5) * 1.1), sx = normalize(cross(ax, vec3(.3, .1, 1.))), sz = cross(sx, ax); float s = S * uSizeP * (.35 + 1.05 * aSeed.z * aSeed.z) * k; vec3 q = sx * position.x + ax * position.y + sz * position.z, nn = sx * normal.x + ax * normal.y + sz * normal.z; vK = vec4(nn, position.y); vU = vec2(dot(nn, to), aSeed.x); put(wp - ax * s * .12 + q * s); }`,
      f: `vec3 N = normalize(vK.xyz); float l = dot(N, uSun) * .5 + .5, fr = 1. - abs(vU.x); float st = ANIME == 1 ? floor(l * 3. + .3) / 3. : l; vec3 c = mix(uA * .75, uB, st) + uC * (smoothstep(.55, 1., fr) * .5 + smoothstep(.75, 1., vK.w) * .35); float a = .9; c *= a;` },
    floor: { base: () => { const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); return g; }, single: true, v: `vU = position.xz; vK = vec4(smoothstep(0., .5, uAmount)); put((modelMatrix * vec4(uFoot + vec3(position.x * (uWide.x + uWide.z * uSizeP * .8), uWide.z * .008, position.z * (uWide.y + uWide.z * uSizeP * .8)) * vec3(.3 + .7 * smoothstep(0., .6, uAmount), 1., .3 + .7 * smoothstep(0., .6, uAmount)), 1.)).xyz); }`,
      f: `float r = length(vU), n = texture2D(uNoise, vU * .22 + .5).r, an = atan(vU.y, vU.x); vec3 c = vec3(0.); float a = 0.;
      #if FLOOR == 0
        float o = pow(max(1. - r, 0.), 1.6) * (.75 + .25 * sin(uTime * 7. + n * 9.)) * .8; c = mix(uA, uB, o) * o; a = o * .15;
      #elif FLOOR == 1
        float e = .78 - r + (texture2D(uNoise, vec2(an * .32, r * .08)).r - .5) * .75, o = hard(e); float cr = smoothstep(.09, .02, texture2D(uNoise, vU * .3).b); vec3 q = mix(uB, uC, max(cr * .8, smoothstep(.12, .02, e))); a = o * .8; c = mix(q, uA, smoothstep(.2, .9, n) * .45) * a;
      #elif FLOOR == 2
        float e = .74 - r + (n - .5) * .5 + .02 * sin(uTime * 2. + an * 5.), o = hard(e); float bl = texture2D(uNoise, vU * .42 + vec2(uTime * .012)).g, rim = smoothstep(.10, .04, e), dots = smoothstep(.13, .10, bl) ; float pu = .5 + .5 * sin(uTime * 3. - r * 6.); a = o * .85; c = (mix(uA * .55, uA, pu) + uB * (rim * .8 + dots * .55 * pu)) * a;
      #else
        float tk = floor(uTime * 12.), l = abs(texture2D(uNoise, vU * .25 + hash(tk) * 3.).r - .5), o = smoothstep(.022, .006, l) * smoothstep(1., .35, r) * step(.3, hash(tk + 3.)), g = pow(max(1. - r, 0.), 2.) * (.35 + .3 * hash(tk + 9.)); c = uA * g + mix(uB, uC, .5) * o; a = o * .5;
      #endif
      c *= vK.x; a *= vK.x;` },
  };
  const PART_OPT = { count: 40, size: .05, rise: 0, rate: 1, reach: .3, fall: 0, where: 'all', style: 'glow', thin: 1, dark: 0, jag: 0 }, STYLES = ['glow', 'frost', 'puddle', 'crackle'], PATTERNS = ['ember', 'frost', 'shock', 'ooze', 'glow'], WHERE = { all: () => true, low: h => h < .3, ground: () => true, high: h => h > .6, up: (h, ny) => ny > .45 && h > .35 };
  const SKIN_V = `uniform mat4 uToRoot; uniform vec4 uFit; uniform float uPuff; varying vec3 vP, vB, vNw, vWp;
  #include <common>
  #include <skinning_pars_vertex>
  void main(){ vP = ((uToRoot * vec4(position, 1.)).xyz - uFit.xyz) / uFit.w; vB = mat3(uToRoot) * normal;
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    transformed += objectNormal * 0.;
    #include <skinning_vertex>
    vNw = normalize(mat3(modelMatrix) * objectNormal); vec4 w = modelMatrix * vec4(transformed, 1.); w.xyz += vNw * uPuff; vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const SKIN_F = `uniform float uAmount, uCover, uGain, uTint; uniform vec3 uA, uB, uC; varying vec3 vP, vB, vNw, vWp;
  vec4 tri(vec3 p){ float w = abs(vB.z) / (abs(vB.x) + abs(vB.z) + .001); return mix(texture2D(uNoise, p.zy), texture2D(uNoise, p.xy + .37), smoothstep(.3, .7, w)); }
  float cut(float e, float x){ return ANIME == 1 ? smoothstep(e - .025, e + .025, x) : smoothstep(e - .18, e + .18, x); }
  void main(){ vec3 N = normalize(vNw), V = normalize(uEye - vWp); if (!gl_FrontFacing) N = -N; float f = 1. - max(dot(N, V), 0.), h = vP.y, t = uTime; vec4 n = tri(vP * .8);
    float reach = uAmount * 1.3 - h - .02 - n.r * .28, m = smoothstep(0., .03, reach), front = smoothstep(.09, 0., abs(reach - .02)) * step(uAmount, .995); vec3 c = vec3(0.); float a = 0.;
    #if PATTERN == 0
      float heat = tri(vP * .55 - vec3(0., t * .16, 0.)).a, cr = smoothstep(.13, .03, tri(vP * 1.0).b); float char1 = cut(.55, n.a) * .5; a = char1 * uCover; c = mix(uA, uB, cut(.5, heat)) * cr * (.35 + heat) * uCover * 1.2 + mix(uA, uB, cut(.72, f)) * cut(.5, f + heat * .25 - .1) * .85 * (.8 + .2 * sin(t * 11. + h * 9.)) + uA * .28 * (1. - h) * heat;
    #elif PATTERN == 1
      float snow = cut(.52, N.y * .6 + n.r * .6), cell = tri(vP * 1.25).g, cr = smoothstep(.075, .03, tri(vP * 1.25).b); a = (.60 + .3 * snow) * uCover; vec3 q = mix(uA, uB, cut(.45, cell * .7 + f * .3)); q = mix(q, uC, max(snow * .9, cr * .75)); c = q * a * (.72 + .33 * smoothstep(-.4, .8, dot(N, uSun))) + uC * cut(.72, f) * .4;
    #elif PATTERN == 2
      float tk = floor(t * 11.), l = abs(tri(vP * .9 + hash(tk) * 5.).r - .5), l2 = abs(tri(vP * 1.5 + hash(tk + 5.) * 5.).a - .5), li = max(smoothstep(.02, .006, l), smoothstep(.02, .006, l2) * .7) * step(.25, hash(tk + 2.)); c = mix(uB, uC, .5) * li * uCover * 1.3 + uB * cut(.62, f) * (.35 + .55 * hash(tk + 8.)) + uA * .12; a = li * .5;
    #elif PATTERN == 3
      vec4 q = tri(vP * .75 + vec3(0., t * .05, 0.)); float pu = .5 + .5 * sin(t * 3.2 - h * 7.), bl = cut(.5 - .07 * pu, q.r * .7 + q.a * .3), ed = smoothstep(.09, .0, abs(q.r * .7 + q.a * .3 - .5 + .07 * pu)); a = (bl * (.5 + .3 * pu) + .24) * uCover; c = mix(uA * .75, mix(uA, uB, .22) * 1.15, pu) * a + uB * (ed * bl * .7 + cut(.6, f) * (.25 + .6 * pu)) + uC * smoothstep(.13, .09, tri(vP * 1.6 + vec3(0., t * .05, 0.)).g) * bl * .35 * pu;
    #else
      float w = tri(vP * .5 - vec3(0., t * .3, 0.)).r; c = mix(uA, uB, f) * (cut(.55, f) * .8 + .16 + cut(.62, w) * .22) * (.85 + .15 * sin(t * 4.)); a = .10;
    #endif
    { float ti = uTint * (1. - a); c += uA * (.45 + .75 * smoothstep(-.3, .9, dot(N, uSun)) + .25 * f) * ti; a += ti; } c = c * m + mix(uB, uC, .2) * front * f * .6; a = clamp(a * m + front * .35, 0., 1.); ${OUTG} }`;
  function aura(root, name, given) {
    const o = opts('aura', given, { colors: null, look: 'anime', skin: true, cover: 1, tint: null, pulse: null, beat: .9, density: 1, size: 1, height: null, parts: null }), R = typeof name === 'object' ? name : AURAS[one('aura', name, Object.keys(AURAS))], cols = [0, 1, 2].map(i => lin((o.colors || [])[i] || R.colors[i])), look = { ANIME: one('aura look', o.look, ['anime', 'real']) === 'anime' ? 1 : 0 };
    if (typeof name === 'object') { opts('aura recipe', R, { colors: 0, skin: 0, parts: 0 }); if (!R.colors || R.colors.length < 3 || !Array.isArray(R.parts)) throw Error('aura recipe: needs colors: [main, second, bright], skin: { pattern } and parts: [[type, { ... }], ...]. Strength (cover, tint, pulse, density, size) belongs in options, next to aura'); }
    R.skin = opts('aura skin', R.skin, { pattern: 'glow', tint: 0, pulse: 0 }); const tint = o.tint ?? R.skin.tint, pulse = o.pulse ?? R.skin.pulse; one('skin pattern', R.skin.pattern, PATTERNS); root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), list = []; root.traverse(m => { if (m.isMesh && m.visible && !m.userData.fx && !/outline/i.test(m.name) && m.geometry.attributes.normal) list.push(m); }); if (!list.length) throw Error('aura: this model has no meshes with normals');
    const box = new THREE.Box3(), q = new V3(), rel = m => inv.clone().multiply(m.matrixWorld); for (const m of list) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(rel(m))); }
    const tall = box.max.y - box.min.y || 1, scale = root.getWorldScale(new V3()).y, S0 = Math.max(o.height || tall * scale, .6 * scale * Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * .8), slim = Math.max(.45, Math.min(1, Math.sqrt((box.max.x - box.min.x) * (box.max.z - box.min.z)) / tall / .24)), fit = new V4((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2, tall);
    const un = { uAmount: u(1), uA: u(cols[0]), uB: u(cols[1]), uC: u(cols[2]), uTall: u(S0), uCenter: u(new V3()), uLag: u(new V3()), uFoot: u(new V3()), uWide: u(new V3()), uRadius: u(Math.min(.5, Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / tall * .42) * S0), uFit: u(fit), uPuff: u(S0 * .0022), uCover: u(o.cover), uTint: u(tint), uGain: u(1) }, made = [], hang = (parent, m) => { mark(m); parent.add(m); made.push(m); return m; };
    if (o.skin) for (const m of list) { const mat = shader('skin-' + R.skin.pattern, SKIN_V, SKIN_F, { ...un, uToRoot: u(rel(m)) }, { defines: { ...look, PATTERN: PATTERNS.indexOf(R.skin.pattern) }, skin: m.isSkinnedMesh, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, ...GLOW }); let s; if (m.isSkinnedMesh) { s = new THREE.SkinnedMesh(m.geometry, mat); s.bind(m.skeleton, m.bindMatrix); } else s = new THREE.Mesh(m.geometry, mat); s.renderOrder = 1; hang(m, s); }
    // points on the surface, spread evenly by area; with a skeleton they keep the bones of the nearest vertex, so the card moves them
    const groups = new Map(); for (const m of list) { const k = m.isSkinnedMesh ? m.skeleton : 'static'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
    const pools = [...groups].map(([sk, ms]) => { const tri = []; let area = 0; const a = new V3(), b = new V3(), c = new V3(), n = new V3(); for (const m of ms) { const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, M = rel(m), I = g.index, L = I ? I.count : P.count, step = 3 * Math.max(1, Math.floor(L / 3 / 9000)); for (let i = 0; i + 2 < L; i += step) { const [x, y, z] = [0, 1, 2].map(j => I ? I.getX(i + j) : i + j); a.fromBufferAttribute(P, x).applyMatrix4(M); b.fromBufferAttribute(P, y).applyMatrix4(M); c.fromBufferAttribute(P, z).applyMatrix4(M); n.fromBufferAttribute(N, x).transformDirection(M); const s = b.clone().sub(a).cross(c.clone().sub(a)).length() * step; area += s; tri.push([area, m, x, (a.y - box.min.y) / tall, n.y, a.x, a.y, a.z]); } } return { skeleton: sk === 'static' ? null : sk, host: sk === 'static' ? root : ms[0], tri, area }; }), total = pools.reduce((s, p) => s + p.area, 0);
    const low = new THREE.Box3(); for (const p of pools) for (const t of p.tri) if (t[3] < .2) low.expandByPoint(q.set(t[5], t[6], t[7])); if (low.isEmpty()) low.copy(box); const wide = [(low.max.x - low.min.x) / 2, (low.max.z - low.min.z) / 2], foot = new V3((low.min.x + low.max.x) / 2, box.min.y, (low.min.z + low.max.z) / 2); un.uFoot.value.set(foot.x, foot.y, foot.z); un.uWide.value.set(wide[0], wide[1], S0 / scale); // where it stands: rings and puddles follow that shape
    const pick = (pool, count, where, r) => { if (where === 'ground') return Array.from({ length: count }, (_, i) => { const a = (i + r() * .8) / count * 6.2832, d = (.05 + .15 * r()) * S0 / scale; return [0, null, 0, 0, 1, foot.x + Math.cos(a) * (wide[0] + d), box.min.y, foot.z + Math.sin(a) * (wide[1] + d), Math.cos(a), Math.sin(a)]; }); // a ring on the floor around the feet
      const ok = pool.tri.filter(t => WHERE[where](t[3], t[4])), sum = []; let s = 0, last = 0; for (const t of pool.tri) { if (WHERE[where](t[3], t[4])) { s += t[0] - last; sum.push(s); } last = t[0]; } if (!ok.length) return []; const one = () => { const x = r() * s; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = lo + hi >> 1; sum[m] < x ? lo = m + 1 : hi = m; } return ok[lo]; }, out = [];
      for (let i = 0; i < count; i++) { let best = null, bd = -1; for (let k = 0; k < 7; k++) { const e = one(); let d = 1e9; for (const t of out) d = Math.min(d, (t[5] - e[5]) ** 2 + (t[6] - e[6]) ** 2 + (t[7] - e[7]) ** 2); if (d > bd) { bd = d; best = e; } } out.push(best); } return out; }; // of seven random points take the loneliest: hair with many hidden layers does not swallow the effect
    const attrs = (pool, picks, pre) => { const A = { [pre + 'Pos']: [[], 3], [pre + 'Nor']: [[], 3] }, sk = pool.skeleton; if (sk) { A[pre === 'a' ? 'skinIndex' : 'bIdx'] = [[], 4]; A[pre === 'a' ? 'skinWeight' : 'bWgt'] = [[], 4]; } for (const [, m, i, , , x, y, z, dx, dz] of picks) { if (!m) { A[pre + 'Pos'][0].push(x, y, z); A[pre + 'Nor'][0].push(dx * .4, .9, dz * .4); continue; } const g = m.geometry.attributes, M = sk ? null : rel(m), p = new V3().fromBufferAttribute(g.position, i), n = new V3().fromBufferAttribute(g.normal, i); if (M) { p.applyMatrix4(M); n.transformDirection(M); } A[pre + 'Pos'][0].push(p.x, p.y, p.z); A[pre + 'Nor'][0].push(n.x, n.y, n.z); if (sk) for (const [k, s] of [[pre === 'a' ? 'skinIndex' : 'bIdx', g.skinIndex], [pre === 'a' ? 'skinWeight' : 'bWgt', g.skinWeight]]) A[k][0].push(s.getX(i), s.getY(i), s.getZ(i), s.getW(i)); } return A; };
    const PAIR = 'attribute vec3 bPos, bNor;\n#ifdef USE_SKINNING\nattribute vec4 bIdx, bWgt;\n#endif\nvoid anchorB(out vec3 wp, out vec3 wn){ vec4 p = vec4(bPos, 1.); vec3 n = bNor;\n#ifdef USE_SKINNING\nmat4 M = getBoneMatrix(bIdx.x) * bWgt.x + getBoneMatrix(bIdx.y) * bWgt.y + getBoneMatrix(bIdx.z) * bWgt.z + getBoneMatrix(bIdx.w) * bWgt.w; M = bindMatrixInverse * M * bindMatrix; p = M * p; n = mat3(M) * n;\n#endif\nwp = (modelMatrix * p).xyz; wn = normalize(mat3(modelMatrix) * n); }\n';
    (o.parts || R.parts).forEach(([type, g], idx) => { const T = PARTS[one('aura part', type, Object.keys(PARTS))], c = opts('aura part ' + type, g, PART_OPT), r = rng(101 + idx * 17); one('where', c.where, Object.keys(WHERE)); one('floor style', c.style, STYLES);
      for (const pool of T.single || type === 'orbit' || c.where === 'ground' ? pools.slice(0, 1) : pools) { const flat = T.single || type === 'orbit', ring = c.where === 'ground', n = T.single ? 1 : Math.round(c.count * o.density * slim * (flat || ring ? 1 : pool.area / total)); if (!n) continue; const P0 = flat || ring ? { ...pool, skeleton: null, host: root } : pool, picks = pick(pool, n, c.where, r); if (!picks.length) continue; const A = flat ? { aPos: [Array(n * 3).fill(0), 3], aNor: [Array(n * 3).fill(.577), 3] } : attrs(P0, picks, 'a');
        A.aSeed = [Array.from({ length: n * 4 }, r), 4]; A.aH = [picks.map(t => flat ? 0 : Math.max(0, t[3])), 1];
        if (T.pair) { const cand = pick(pool, 400, 'all', r); Object.assign(A, attrs(P0, picks.map(t => { let best = cand[0], bd = 1e9; const want = (.35 + r()) * c.reach * tall * .7; for (let k = 0; k < 40; k++) { const e = cand[Math.floor(r() * cand.length)], d = Math.abs(Math.hypot(e[5] - t[5], e[6] - t[6], e[7] - t[7]) - want); if (d < bd) { bd = d; best = e; } } return best; }), 'b')); }
        const geo = instanced(T.base(), n, A); if (!T.normal) geo.deleteAttribute('normal'); let vs = 'uniform float uFall, uReach, uRadius;\n' + ANCHOR; if (T.pair) vs = vs.replace('  float reached()', PAIR + '  float reached()');
        const mat = shader('aura-' + type, vs + T.v, HEADF + 'void main(){ ' + T.f + OUTG + ' }', { ...un, uRate: u(c.rate), uSizeP: u(c.size * (T.single ? 1 : o.size * (type === 'flame' || type === 'mist' ? slim : 1))), uRise: u(c.rise), uFall: u(c.fall), uReach: u(c.reach) }, { defines: { ...look, THIN: c.thin.toFixed(2), DARK: c.dark ? 1 : 0, PASS: 0, JAG: c.jag ? 1 : 0, FLOOR: STYLES.indexOf(c.style) }, skin: !!P0.skeleton, depthWrite: !!T.solid, ...GLOW });
        const times = T.passes && look.ANIME ? T.passes(c) : 1; for (let p = 0; p < times; p++) { let mt = mat, m; if (p) { mt = shader('aura-' + type, mat.vertexShader.slice(COMMON.length), mat.fragmentShader.slice(COMMON.length), mat.uniforms, { defines: { ...mat.defines, PASS: p }, skin: !!P0.skeleton, ...GLOW }); mt.uniforms = mat.uniforms; } // all outer colors first, then all inner ones: single flames melt into one fire
          if (P0.skeleton) { m = new THREE.SkinnedMesh(geo, mt); m.bind(P0.skeleton, P0.host.bindMatrix); } else m = new THREE.Mesh(geo, mt); m.name = 'aura-' + type; m.renderOrder = T.single ? 0 : T.solid ? 2 : 3 + idx + p * .2; hang(P0.host, m); } } });
    const now = new V3(), was = new V3(), vel = new V3(); let last = null, goal = null, pace = 1;
    const beat = (cam, r, sc, t) => { un.uGain.value = 1 + pulse * (Math.max(0, Math.sin(t * o.beat * 6.2832)) * 1.4 - .5); // heartbeat: short bright, long dim
      now.copy(foot).applyMatrix4(root.matrixWorld); if (last !== null && t > last) { const dt = Math.min(.1, t - last); vel.copy(now).sub(was).divideScalar(dt); if (vel.length() > 30) vel.set(0, 0, 0); un.uLag.value.lerp(vel.multiplyScalar(.22), Math.min(1, dt * 8)); if (goal !== null) { const d = goal - un.uAmount.value, st = dt / pace; un.uAmount.value += Math.abs(d) <= st ? d : Math.sign(d) * st; if (un.uAmount.value === goal) { goal = null; if (api.after) { const f = api.after; api.after = null; f(); } } show(); } } was.copy(now); last = t; un.uCenter.value.copy(now); };
    let vis = true; const show = () => { for (const m of made) m.visible = vis && un.uAmount.value > .001; };
    tick.push(beat); const api = { get amount() { return un.uAmount.value; }, set amount(v) { un.uAmount.value = v; goal = null; show(); }, get visible() { return vis; }, set visible(v) { vis = v; show(); }, after: null,
      to(v, seconds = .8, after = null) { goal = v; pace = Math.max(.01, seconds / Math.max(.001, Math.abs(v - un.uAmount.value))); api.after = after; return api; }, // grow or fade over time
      setColors(...c) { c.forEach((x, i) => un[['uA', 'uB', 'uC'][i]].value.copy(lin(x))); return api; },
      remove() { for (const m of made.splice(0)) { m.parent.remove(m); if (/^aura-/.test(m.name)) m.geometry.dispose(); m.material.dispose(); } const i = tick.indexOf(beat); if (i >= 0) tick.splice(i, 1); } };
    return api;
  }

  function update(time, camera, renderer, scene) {
    S.uTime.value = time; if (camera) { camera.updateMatrixWorld(); S.uEye.value.setFromMatrixPosition(camera.matrixWorld); }
    if (renderer && scene) for (const s of scans) if (!s.done) { if (!s.box) { const b = new THREE.Box3(), t = new THREE.Box3(); scene.updateMatrixWorld(true); scene.traverse(m => { if (m.isMesh && !m.userData.fx && !m.isSkinnedMesh) { t.setFromObject(m); if (isFinite(t.min.x)) b.union(t); } }); if (b.isEmpty()) b.set(new V3(-20, 0, -20), new V3(20, 0, 20)); const lim = v => Math.max(-150, Math.min(150, v)), x = lim(b.min.x), z = lim(b.min.z); s.box = [x, z, Math.max(1, lim(b.max.x) - x), Math.max(1, lim(b.max.z) - z)]; } if (s === topScan) S.uTopBox.value.set(...s.box); scan(renderer, scene, s); }
    for (const f of tick) f(camera, renderer, scene, time);
  }
  // one status at a time on a character: a new one replaces the old one, clear() lets it fade
  const status = root => { let now = null; const drop = (a, s) => a.to(0, s, () => a.remove()); return {
    name: null,
    set(name, options = {}, seconds = .5) { if (name === this.name && now) { now.to(1, seconds); return now; } const next = aura(root, name, options); if (now) drop(now, seconds * .6); now = next; this.name = name; now.amount = 0; return now.to(1, seconds); },
    clear(seconds = 1.2) { if (now) drop(now, seconds); now = null; this.name = null; } }; };
  const ignore = root => { root.traverse(m => { m.userData.noScan = true; }); return root; }; // floating and moving things are not part of the ground
  return { status, ignore, water, sky, grass, windLines, leaves, sway, rain, wet, aura, AURAS, setSky, setWind, setWet: a => { wetness.value = a; }, update, rescan: () => { for (const s of scans) s.done = false; }, shared: S };
}
