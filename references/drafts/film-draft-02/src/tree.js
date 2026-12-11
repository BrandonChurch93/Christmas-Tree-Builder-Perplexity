// Christmas Tree Builder, film draft 02. The stand-in tree: four species, 400 bulbs, 110 ornaments,
// garland, star, skirt, presents, and the close-up twigs, bulbs and balls. Real metres, tree is 2.1 m.
import * as THREE from '../lib/three.module.min.js';
import { rng, clamp, lerp, pop, smooth, shade } from './util.js';

export const YB = 0.36, YT = 2.04, R0 = 0.74;
export const env = (y) => R0 * Math.pow(clamp((YT - y) / (YT - YB)), 0.9);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);

export const SPECIES = {
  fraser:   { name: 'Fraser Fir', tex: 'fir', whorls: 24, n: [12, 5], len: 0.27, tilt: [-0.2, 0.55], a: [0.09, 0.27, 0.15], b: [0.19, 0.43, 0.23], scale: 1.0, pole: [0.30, 0.2, 0.13] },
  noble:    { name: 'Noble Fir', tex: 'fir', whorls: 10, n: [13, 6], len: 0.33, tilt: [0.02, 0.4], a: [0.13, 0.33, 0.27], b: [0.27, 0.5, 0.42], scale: 0.96, pole: [0.32, 0.22, 0.15] },
  spruce:   { name: 'Blue Spruce', tex: 'spruce', whorls: 26, n: [13, 5], len: 0.25, tilt: [-0.1, 0.5], a: [0.27, 0.41, 0.43], b: [0.5, 0.66, 0.66], scale: 1.07, pole: [0.3, 0.2, 0.13] },
  aluminum: { name: 'Aluminum 1965', tex: 'foil', whorls: 15, n: [9, 5], len: 0.3, tilt: [0.62, 0.8], a: [0.5, 0.52, 0.58], b: [0.95, 0.96, 1.0], scale: 0.9, pole: [0.75, 0.76, 0.8], foil: true },
};
export const THEMES = {
  classic: { name: 'Classic Red and Gold', orn: [[0.8, 0.07, 0.09], [0.88, 0.64, 0.22], [0.55, 0.04, 0.07], [0.95, 0.84, 0.6], [0.8, 0.09, 0.1], [0.9, 0.68, 0.25]], lights: 'warm', garland: [0.9, 0.68, 0.26], star: [1.0, 0.8, 0.36], skirt: [0.92, 0.89, 0.82], snow: 0 },
  winter:  { name: 'Winter White', orn: [[0.96, 0.97, 1], [0.72, 0.78, 0.88], [0.55, 0.76, 0.96], [0.92, 0.92, 0.88], [0.8, 0.86, 0.95], [1, 1, 1]], lights: 'cool', garland: [0.84, 0.9, 1.0], star: [0.9, 0.95, 1], skirt: [0.95, 0.96, 1], snow: 0.8 },
  rustic:  { name: 'Rustic Lodge', orn: [[0.74, 0.35, 0.12], [0.46, 0.26, 0.13], [0.86, 0.78, 0.6], [0.6, 0.1, 0.08], [0.3, 0.4, 0.2], [0.7, 0.5, 0.3]], lights: 'amber', garland: [0.62, 0.18, 0.13], star: [0.82, 0.62, 0.34], skirt: [0.5, 0.13, 0.1], snow: 0 },
  retro:   { name: 'Retro Rainbow', orn: [[1, 0.22, 0.58], [0.08, 0.8, 0.8], [0.58, 0.9, 0.14], [1, 0.52, 0.08], [0.98, 0.85, 0.14], [0.56, 0.3, 0.92]], lights: 'multi', garland: [0.9, 0.92, 0.96], star: [1, 0.36, 0.62], skirt: [0.12, 0.58, 0.6], snow: 0 },
};
export const PALETTES = {
  warm:  [[1, 0.74, 0.42], [1, 0.74, 0.42], [1, 0.78, 0.46], [1, 0.72, 0.4], [1, 0.76, 0.44]],
  cool:  [[0.78, 0.88, 1], [0.8, 0.9, 1], [0.74, 0.86, 1], [0.84, 0.92, 1], [0.78, 0.88, 1]],
  multi: [[1, 0.16, 0.12], [0.16, 0.9, 0.3], [0.22, 0.42, 1], [1, 0.74, 0.12], [1, 0.28, 0.8]],
  candy: [[1, 0.12, 0.12], [1, 0.96, 0.92], [1, 0.12, 0.12], [1, 0.96, 0.92], [1, 0.12, 0.12]],
  amber: [[1, 0.6, 0.22], [1, 0.62, 0.24], [1, 0.56, 0.2], [1, 0.64, 0.26], [1, 0.6, 0.22]],
  off:   [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
};
export const ANCH = {
  A: { az: -0.5, y: 1.22, r0: 0.2, el: -0.1 },
  B: { az: 0.42, y: 1.04, r0: 0.3, el: -0.06 },
  C: { az: 0.1, y: 1.36, r0: 0.18, el: 0.02 },
};

export function makeU() {
  return { amb: { value: new THREE.Color(1, 1, 1) }, glowCol: { value: new THREE.Color(1, 0.74, 0.42) }, chase: { value: 0 }, master: { value: 0 }, snow: { value: 0 },
    hero: { value: V3(0, -9, 0) }, heroR: { value: 0 }, time: { value: 0 }, size: { value: 0.022 }, focus: { value: 3 }, aperture: { value: 0 }, twinkle: { value: 0.25 }, boost: { value: 1 },
    pal: { value: [0, 1, 2, 3, 4].map(() => new THREE.Color(1, 0.74, 0.42)) }, zero: { value: 0 }, halo: { value: 3 },
    // Draft 02 lighting: a second colour set and a front that swaps one for the other, a flare on bulbs that have just lit,
    // a band of light that travels along the string, random sparkle, and a soft haze around the lights.
    pal2: { value: [0, 1, 2, 3, 4].map(() => new THREE.Color(1, 0.74, 0.42)) }, glowCol2: { value: new THREE.Color(1, 0.74, 0.42) }, swap: { value: 1.2 }, ign: { value: 1 },
    wave: { value: 0 }, waveK: { value: 31.4 }, waveP: { value: 0 }, spark: { value: 0 }, shift: { value: 0 }, glowK: { value: 1 }, haze: { value: 0.5 } };
}

const FOL_V = `attribute vec3 aTint; attribute vec4 aInfo; uniform vec3 uHero; uniform float uHeroR;
varying vec2 vUv; varying vec3 vTint; varying vec4 vInfo;
void main(){ vUv = uv; vTint = aTint; vInfo = aInfo; mat4 m = modelMatrix * instanceMatrix; vec4 wp = m * vec4(position, 1.0);
  vec3 c = (m * vec4(0.0, 0.0, 0.0, 1.0)).xyz; if (distance(c, uHero) < uHeroR) wp.xyz = c;
  gl_Position = projectionMatrix * viewMatrix * wp; }`;
const FOL_F = `uniform sampler2D map; uniform vec3 uAmb; uniform vec3 uGlowCol; uniform vec3 uGlowCol2; uniform float uChase; uniform float uMaster; uniform float uSnow; uniform float uDim;
uniform float uSwap; uniform float uGlowK; uniform float uWave; uniform float uWaveK; uniform float uWaveP; uniform float uIgn;
varying vec2 vUv; varying vec3 vTint; varying vec4 vInfo;
void main(){ vec4 t = texture2D(map, vUv); if (t.a < 0.35) discard;
  float on = uMaster * smoothstep(vInfo.y - 0.03, vInfo.y + 0.03, uChase);
  vec3 gc = mix(uGlowCol2, uGlowCol, smoothstep(vInfo.y - 0.03, vInfo.y + 0.03, uSwap));
  float wv = mix(1.0, 0.3 + 1.25 * pow(0.5 + 0.5 * sin(vInfo.y * uWaveK - uWaveP), 3.0), uWave);
  float hd = max(clamp(1.0 - (uChase - vInfo.y) / 0.09, 0.0, 1.0), clamp(1.0 - (uSwap - vInfo.y) / 0.09, 0.0, 1.0) * step(vInfo.y, uSwap));
  vec3 base = vTint * t.rgb; base = mix(base, vec3(0.86, 0.9, 0.97) * (0.62 + 0.38 * t.r), clamp(uSnow * vInfo.z, 0.0, 1.0));
  vec3 c = base * (uAmb * vInfo.w + gc * vInfo.x * on * uGlowK * wv * (1.0 + 0.9 * uIgn * hd)) * uDim;
  float m = max(c.r, max(c.g, c.b)); c *= 1.0 / (1.0 + 0.8 * max(0.0, m - 0.7));
  gl_FragColor = vec4(c, 1.0); }`;
function folMat(map, U, hero) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: FOL_V, fragmentShader: FOL_F,
    uniforms: { map: { value: map }, uAmb: U.amb, uGlowCol: U.glowCol, uGlowCol2: U.glowCol2, uChase: U.chase, uMaster: U.master, uSnow: U.snow, uHero: U.hero, uHeroR: hero ? U.zero : U.heroR, uDim: { value: 1 },
      uSwap: U.swap, uGlowK: U.glowK, uWave: U.wave, uWaveK: U.waveK, uWaveP: U.waveP, uIgn: hero ? U.zero : U.ign } });
}
function cardGeo() { const g = new THREE.PlaneGeometry(1, 1); g.translate(0.5, 0, 0); return g; }

function buildCards(sp, T, U, seed, bulbs) {
  const r = rng(seed), M = [], tint = [], info = [], cen = [], W = sp.whorls, m4 = new THREE.Matrix4();
  const add = (base, X, len, wid, roll, s, k) => {
    const side = V3().crossVectors(X, UP); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); const up = V3().crossVectors(side, X);
    const Y = side.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll)), Z = V3().crossVectors(X, Y);
    m4.makeBasis(X.clone().multiplyScalar(len), Y.clone().multiplyScalar(wid), Z).setPosition(base); M.push(m4.clone());
    const q = r(); tint.push(lerp(sp.a[0], sp.b[0], q) * (0.72 + 0.28 * s), lerp(sp.a[1], sp.b[1], q) * (0.72 + 0.28 * s), lerp(sp.a[2], sp.b[2], q) * (0.72 + 0.28 * s));
    const c = base.clone().addScaledVector(X, len * 0.6); cen.push(c);
    const fire = 0.86 + 0.3 * clamp(-c.x / 0.7, -0.4, 1);
    info.push(0, 0, clamp(0.3 + 0.7 * s) * (0.45 + 0.55 * r()) * (0.55 + 0.45 * Math.abs(Math.cos(roll))), lerp(0.4, 1.0, s) * lerp(0.86, 1.06, k) * (0.84 + 0.3 * r()) * fire);
  };
  for (let i = 0; i < W; i++) {
    const k = i / (W - 1), y = YB + 0.05 + (YT - YB - 0.13) * k, R = env(y), n = Math.round(lerp(sp.n[0], sp.n[1], k)), off = r();
    for (let j = 0; j < n; j++) {
      const az = (j + off) / n * Math.PI * 2 + (r() - 0.5) * 0.25, reach = R * (0.9 + 0.2 * r()); let e = lerp(sp.tilt[0], sp.tilt[1], k) + (r() - 0.5) * 0.16;
      let yb = y - reach * Math.tan(e); if (yb < 0.24) { yb = 0.24; e = Math.atan2(y - yb, reach); }
      const dir = V3(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)), L = reach / Math.cos(e), base0 = V3(0, yb, 0);
      const side = V3().crossVectors(dir, UP).normalize(), st = Math.max(2, Math.round(L / (sp.len * 0.42)));
      for (let q = 0; q < st; q++) {
        const s = lerp(0.16, 0.84, st === 1 ? 1 : q / (st - 1)), p = base0.clone().addScaledVector(dir, s * L), len = sp.len * (0.72 + 0.5 * r()) * lerp(1, 0.62, k), wid = len * (sp.foil ? 0.42 : 0.5);
        if (sp.foil) { const ro = r() * 3; add(p, dir.clone(), len, wid, ro, s, k); add(p, dir.clone(), len, wid, ro + 1.57, s, k); }
        else for (const yw of [-0.5, 0.5]) { const X = dir.clone().multiplyScalar(Math.cos(yw)).addScaledVector(side, Math.sin(yw + (r() - 0.5) * 0.3)).normalize(); add(p, X, len, wid, (r() - 0.5) * 2.4, s, k); }
      }
      const pt = base0.clone().addScaledVector(dir, 0.9 * L), lt = sp.len * 0.8 * lerp(1, 0.62, k);
      if (sp.foil) for (let q = 0; q < 3; q++) { const X = dir.clone().add(V3(r() - 0.5, r() - 0.3, r() - 0.5).multiplyScalar(0.9)).normalize(); add(pt, X, lt * 0.7, lt * 0.36, r() * 3, 1, k); }
      else add(pt, dir.clone(), lt, lt * 0.5, (r() - 0.5) * 2.4, 1, k);
    }
  }
  for (let q = 0; q < 5; q++) add(V3(0, 1.86, 0), V3((r() - 0.5) * 0.5, 1, (r() - 0.5) * 0.5).normalize(), 0.24, 0.11, r() * 3, 1, 1);
  // Bake how much string-light glow reaches each card, and when the chase gets to it.
  const N = M.length, bp = bulbs.pos, bd = bulbs.data;
  for (let i = 0; i < N; i++) { let g = 0, gu = 0; const c = cen[i];
    for (let b = 0; b < bulbs.N; b++) { const dx = c.x - bp[b * 3] * sp.scale, dy = c.y - bp[b * 3 + 1], dz = c.z - bp[b * 3 + 2] * sp.scale, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 0.16) continue; const w = 1 / (1 + d2 / 0.0064); g += w; gu += w * bd[b * 4]; }
    info[i * 4] = Math.min(1.7, g * 0.62); info[i * 4 + 1] = g > 0 ? gu / g : clamp((c.y - YB) / (YT - YB)); }
  const geo = cardGeo(); geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(tint), 3)); geo.setAttribute('aInfo', new THREE.InstancedBufferAttribute(new Float32Array(info), 4));
  const mesh = new THREE.InstancedMesh(geo, folMat(T[sp.tex], U, false), N); M.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.frustumCulled = false; return mesh;
}

function buildBulbs(T, U, seed) {
  const N = 400, r = rng(seed), pos = new Float32Array(N * 3), data = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const u = i / (N - 1), q = 1 - Math.sqrt(1 - u * 0.985), y = lerp(0.42, 1.98, q) + (r() - 0.5) * 0.05, th = q * 10.5 * Math.PI * 2 + (r() - 0.5) * 0.3, rad = env(y) * (0.8 + 0.24 * r()) + 0.015;
    pos.set([Math.sin(th) * rad, y, Math.cos(th) * rad], i * 3); data.set([u, i % 5, r(), r()], i * 4); }
  const quad = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position);
  g.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 3)); g.setAttribute('aData', new THREE.InstancedBufferAttribute(data, 4)); g.instanceCount = N;
  const mk = (hz) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uChase: U.chase, uMaster: U.master, uTime: U.time, uSize: U.size, uFocus: U.focus, uAperture: U.aperture, uTwinkle: U.twinkle, uBoost: U.boost, uPal: U.pal, uPal2: U.pal2, tGlow: { value: T.glow }, tDisc: { value: T.disc }, uMirror: { value: 1 }, uHalo: U.halo,
      uSwap: U.swap, uIgn: U.ign, uWave: U.wave, uWaveK: U.waveK, uWaveP: U.waveP, uSpark: U.spark, uShift: U.shift, uHaze: U.haze, uHz: { value: hz } },
    vertexShader: `attribute vec3 aPos; attribute vec4 aData; uniform float uChase, uMaster, uTime, uSize, uFocus, uAperture, uTwinkle, uBoost, uMirror, uHalo, uSwap, uIgn, uWave, uWaveK, uWaveP, uSpark, uShift, uHaze, uHz; uniform vec3 uPal[5]; uniform vec3 uPal2[5];
      varying vec2 vUv; varying vec3 vCol; varying float vDisc; varying float vHalo; varying float vHz;
      void main(){ vec4 mv = modelViewMatrix * vec4(aPos, 1.0); float d = -mv.z; float coc = uAperture * abs(d - uFocus) / max(d, 0.02);
        float on = uMaster * step(aData.x, uChase); float tw = 1.0 - uTwinkle * (0.5 + 0.5 * sin(uTime * (2.0 + aData.w * 3.0) + aData.z * 6.283));
        float wv = mix(1.0, 0.1 + 1.7 * pow(0.5 + 0.5 * sin(aData.x * uWaveK - uWaveP), 3.0), uWave);
        float hc = clamp(1.0 - (uChase - aData.x) / 0.07, 0.0, 1.0);                          // just lit by the chase
        float hs = clamp(1.0 - (uSwap - aData.x) / 0.07, 0.0, 1.0) * step(aData.x, uSwap);    // just reached by a colour change
        float ig = uIgn * max(hc, hs);
        float sp = uSpark * pow(max(0.0, sin(uTime * (3.0 + aData.w * 5.0) + aData.z * 37.0)), 30.0);
        int ci = int(mod(aData.y + floor(uShift + 0.001), 5.0)); vec3 base = aData.x <= uSwap ? uPal[ci] : uPal2[ci];
        vec3 col = base * tw * wv * (1.0 + 2.2 * ig) + vec3(1.0, 0.94, 0.84) * (sp * 1.8 + ig * 0.7) * step(0.02, base.r + base.g + base.b);
        float r0 = uSize * uHalo * (1.0 + 0.7 * ig + 0.8 * sp) * (1.0 + 0.4 * max(0.0, uBoost - 1.0)); float r = r0 + coc; vHalo = uHalo; vHz = uHz;
        vCol = col * on * (0.16 + 0.84 * pow(r0 / r, 1.15)) * uBoost * uMirror; vDisc = clamp(coc / uSize - 0.4, 0.0, 1.0);
        if (uHz > 0.5) { r = min(uSize * 14.0 * (1.0 + 0.5 * ig), 0.105 * d); vCol = col * on * uBoost * uMirror * uHaze * 0.16 * smoothstep(0.12, 0.7, d); vDisc = 0.0; }
        vUv = position.xy * 0.5 + 0.5; mv.xy += position.xy * r; gl_Position = projectionMatrix * mv; if (on < 0.001 || d < 0.02 || (uHz > 0.5 && uHaze < 0.004)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform sampler2D tGlow; uniform sampler2D tDisc; varying vec2 vUv; varying vec3 vCol; varying float vDisc; varying float vHalo; varying float vHz;
      void main(){ float d = length(vUv - 0.5) * 2.0; float sharp = vHalo > 1.5 ? smoothstep(0.3, 0.15, d) * 1.1 + pow(max(0.0, 1.0 - d), 2.6) * 0.42 : texture2D(tGlow, vUv).a;
        float a = mix(sharp, texture2D(tDisc, vUv).a * 0.6, vDisc); if (vHz > 0.5) a = pow(max(0.0, 1.0 - d), 2.0); gl_FragColor = vec4(vCol * a, 1.0); }` });
  const mat = mk(0);
  // Haze: one large soft glow on every fourth bulb, so the lit tree throws light into the air around it.
  const HN = Math.floor(N / 4), hp = new Float32Array(HN * 3), hd = new Float32Array(HN * 4);
  for (let i = 0; i < HN; i++) { hp.set(pos.subarray((i * 4 + 2) * 3, (i * 4 + 2) * 3 + 3), i * 3); hd.set(data.subarray((i * 4 + 2) * 4, (i * 4 + 2) * 4 + 4), i * 4); }
  const hg = new THREE.InstancedBufferGeometry(); hg.index = quad.index; hg.setAttribute('position', quad.attributes.position);
  hg.setAttribute('aPos', new THREE.InstancedBufferAttribute(hp, 3)); hg.setAttribute('aData', new THREE.InstancedBufferAttribute(hd, 4)); hg.instanceCount = HN;
  const haze = new THREE.Mesh(hg, mk(1)); haze.frustumCulled = false; haze.renderOrder = 3;
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; return { mesh, haze, pos, data, N, mat };
}

function buildOrnaments(T, seed) {
  const r = rng(seed), list = []; let tries = 0, md = 0.15;
  while (list.length < 110 && tries++ < 40000) {
    if (tries === 12000) md = 0.12;
    const q = 1 - Math.sqrt(1 - r() * 0.96), y = lerp(0.5, 1.88, q), az = r() * Math.PI * 2, rad = env(y) * (0.97 + 0.08 * r()) + 0.02, p = V3(Math.sin(az) * rad, y, Math.cos(az) * rad);
    if (list.some((o) => o.p.distanceTo(p) < md)) continue;
    const sh = r(), shape = sh < 0.6 ? 0 : sh < 0.75 ? 1 : sh < 0.87 ? 2 : 3;
    list.push({ p, az, size: (0.032 + r() * 0.016) * (shape === 3 ? 0.8 : 1), shape, ci: Math.floor(r() * 6), phase: r() * 6.28, amp: 0.14 + r() * 0.2, drop: 0.03, rnd: r() });
  }
  const order = list.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  order.forEach((idx, o) => { list[idx].order = o; });
  const P = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.55 : 1.3; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } star.closePath();
  const sg = new THREE.ExtrudeGeometry(star, { depth: 0.3, bevelEnabled: false }); sg.translate(0, -0.3, -0.15);
  const geos = [new THREE.SphereGeometry(1, 10, 7), new THREE.LatheGeometry(P([[0, -1.5], [0.35, -1.1], [0.8, -0.4], [0.9, 0.2], [0.6, 0.75], [0.01, 1]]), 8), new THREE.LatheGeometry(P([[0, -2.6], [0.22, -1.2], [0.34, 0], [0.22, 0.7], [0.01, 1]]), 6), sg];
  const mat = new THREE.MeshMatcapMaterial({ matcap: T.matcap }), meshes = geos.map((g, s) => { const n = list.filter((o) => o.shape === s).length, m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; return m; });
  const slot = [0, 0, 0, 0]; list.forEach((o) => { o.slot = slot[o.shape]++; });
  return { list, meshes, mat };
}

function buildHero(kind, T, U, seed) {
  const r = rng(seed), g = new THREE.Group(), foil = kind === 'foil';
  const axes = [[V3(0, 0, 0), V3(1, 0, 0), 0.36], [V3(0.11, 0, 0), V3(0.74, 0.04, 0.67).normalize(), 0.17], [V3(0.19, 0, 0), V3(0.76, 0.02, -0.65).normalize(), 0.15], [V3(0.05, 0, 0), V3(0.8, -0.05, -0.6).normalize(), 0.1]];
  const M = [], tint = [], info = [], m4 = new THREE.Matrix4(), snowPts = [];
  for (const [o, d, L] of axes) {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.003, L, 5), new THREE.MeshBasicMaterial({ color: foil ? 0x8a8c92 : 0x5a4030 }));
    tw.position.copy(o).addScaledVector(d, L / 2); tw.quaternion.setFromUnitVectors(UP, d); g.add(tw);
    const sd = V3().crossVectors(d, UP).normalize(), up = V3().crossVectors(sd, d), n = Math.round(L * (foil ? 1500 : 2100));
    for (let i = 0; i < n; i++) {
      const s = (i + r()) / n * L, be = foil ? r() * 6.283 : (r() < 0.72 ? (r() - 0.5) * 2.9 : Math.PI + (r() - 0.5) * 2.2), al = foil ? 0.5 + r() * 0.75 : 0.95 + (r() - 0.5) * 0.4;
      const rad = up.clone().multiplyScalar(Math.cos(be)).addScaledVector(sd, Math.sin(be)), nd = d.clone().multiplyScalar(Math.cos(al)).addScaledVector(rad, Math.sin(al)).normalize();
      const len = (foil ? 0.03 + r() * 0.018 : 0.0165 + r() * 0.006) * (1 - 0.5 * Math.pow(s / L, 4)), wid = foil ? 0.0024 : 0.0019, ro = (r() - 0.5) * 1.4;
      const w0 = V3().crossVectors(nd, d).normalize(), w1 = V3().crossVectors(nd, w0), Y = w0.multiplyScalar(Math.cos(ro)).addScaledVector(w1, Math.sin(ro));
      m4.makeBasis(nd.clone().multiplyScalar(len), Y.clone().multiplyScalar(wid), V3().crossVectors(nd, Y)).setPosition(o.clone().addScaledVector(d, s)); M.push(m4.clone());
      const q = r(), v = foil ? 0.5 + 0.5 * r() : 1; if (foil) tint.push(v * 0.94, v * 0.95, v); else tint.push(lerp(0.12, 0.24, q), lerp(0.34, 0.52, q), lerp(0.16, 0.26, q));
      info.push(foil ? 0.2 : 0.55, 0, clamp(nd.y * 0.9 + 0.35), (0.55 + 0.45 * clamp(nd.y * 0.5 + 0.5)) * (0.8 + 0.3 * r()));
    }
    for (let i = 0; i < Math.round(L * 260); i++) snowPts.push({ p: o.clone().addScaledVector(d, (i + r()) / (L * 260) * L).add(V3((r() - 0.5) * 0.012, 0.004 + r() * 0.004, (r() - 0.5) * 0.012)), thr: r(), s: 0.007 + r() * 0.008, rx: 1.2 + r(), rz: 1 + r() * 0.8 });
  }
  const geo = cardGeo(); geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(tint), 3)); geo.setAttribute('aInfo', new THREE.InstancedBufferAttribute(new Float32Array(info), 4));
  const needles = new THREE.InstancedMesh(geo, folMat(T.needle, U, true), M.length); M.forEach((m, i) => needles.setMatrixAt(i, m)); needles.frustumCulled = false; g.add(needles);
  const snow = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshMatcapMaterial({ matcap: T.matte, color: new THREE.Color(1.15, 1.2, 1.3) }), snowPts.length); snow.frustumCulled = false; g.add(snow);
  g.userData = { snowPts, snow, needles, level: -1 };
  g.traverse((o) => o.layers.set(1)); return g;
}
// Where the garland is at u (0 at the top, 1 at the bottom), in the tree's own space.
export function garlandPoint(u, t = V3()) { const y = lerp(1.84, 0.5, Math.pow(u, 0.8)), th = u * 6.5 * Math.PI * 2 + 0.6, sag = 0.035 * Math.abs(Math.sin(th * 3.5)); const rr = env(y) * 1.03 + 0.012; return t.set(Math.sin(th) * rr, y - sag, Math.cos(th) * rr); }
export function setHeroSnow(g, level) {
  const d = g.userData; if (d.level === level) return; d.level = level; const m4 = new THREE.Matrix4();
  d.snowPts.forEach((s, i) => { const k = smooth((level - s.thr * 0.8) / 0.25) * s.s * (0.2 + 0.8 * Math.pow(level, 1.6)); m4.makeScale(k * s.rx, k * 0.5, k * s.rz).setPosition(s.p); d.snow.setMatrixAt(i, m4); });
  d.snow.instanceMatrix.needsUpdate = true; d.snow.visible = level > 0.01;
}
export function placeHero(g, a) {
  const e = a.el, X = V3(Math.sin(a.az) * Math.cos(e), Math.sin(e), Math.cos(a.az) * Math.cos(e)), Z = V3().crossVectors(X, UP).normalize(), Y = V3().crossVectors(Z, X);
  g.position.set(Math.sin(a.az) * a.r0, a.y, Math.cos(a.az) * a.r0); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); g.updateMatrixWorld(true);
}

export function buildTree(T, U) {
  const tree = new THREE.Group(), decor = new THREE.Group(), out = { tree, decor, U };
  const bulbs = buildBulbs(T, U, 301); out.bulbs = bulbs; bulbs.mesh.layers.set(2); decor.add(bulbs.mesh); bulbs.haze.layers.set(2); decor.add(bulbs.haze);
  out.cards = {}; let seed = 101;
  for (const key of Object.keys(SPECIES)) { const m = buildCards(SPECIES[key], T, U, seed++, bulbs); m.visible = false; out.cards[key] = m; tree.add(m); }
  out.trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.05, 1.86, 6), new THREE.MeshBasicMaterial({ color: 0x4a3323 })); out.trunk.position.y = 1.05; tree.add(out.trunk);
  out.stand = new THREE.Mesh(shade(new THREE.CylinderGeometry(0.15, 0.2, 0.17, 14)), new THREE.MeshBasicMaterial({ color: 0x3a2a22, vertexColors: true })); out.stand.position.y = 0.085; tree.add(out.stand);
  // Ornaments
  out.orn = buildOrnaments(T, 401); out.orn.meshes.forEach((m) => decor.add(m));
  // Garland: a bead string winding down the tree.
  class Helix extends THREE.Curve { getPoint(u, t = V3()) { return garlandPoint(u, t); } }
  const gg = new THREE.TubeGeometry(new Helix(), 340, 0.013, 5, false); out.garlandSegs = 340;
  const bc = document.createElement('canvas'); bc.width = 16; bc.height = 4; const bx = bc.getContext('2d'), gr = bx.createLinearGradient(0, 0, 16, 0); gr.addColorStop(0, '#555'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, '#555'); bx.fillStyle = gr; bx.fillRect(0, 0, 16, 4);
  const bt = new THREE.CanvasTexture(bc); bt.wrapS = THREE.RepeatWrapping; bt.repeat.set(300, 1);
  out.garland = new THREE.Mesh(gg, new THREE.MeshMatcapMaterial({ matcap: T.matcap, map: bt })); out.garland.frustumCulled = false; decor.add(out.garland);
  tree.add(decor);
  // Star topper with its glow.
  const ss = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.048 : 0.125; ss[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } ss.closePath();
  const sg = new THREE.ExtrudeGeometry(ss, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 1 }); sg.translate(0, 0, -0.008);
  out.star = new THREE.Group(); out.starMesh = new THREE.Mesh(sg, new THREE.MeshMatcapMaterial({ matcap: T.matcap })); out.star.add(out.starMesh);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.1, 6), new THREE.MeshMatcapMaterial({ matcap: T.matcap, color: 0xc9a050 })); stem.position.y = -0.12; out.star.add(stem);
  out.starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0xffc070 })); out.starGlow.scale.setScalar(0.7); out.starGlow.layers.set(2); out.star.add(out.starGlow);
  out.star.position.set(0, 2.2, 0); tree.add(out.star);
  // Skirt and presents (they stay on the floor when the tree turns).
  out.floor = new THREE.Group();
  out.skirt = new THREE.Mesh(shade(new THREE.CylinderGeometry(0.12, 0.8, 0.075, 30, 1, true), 1, 0.9, 0.9), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); out.skirt.position.y = 0.04; out.floor.add(out.skirt);
  const trim = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.84, 30), new THREE.MeshBasicMaterial({ color: 0xf2efe8, side: THREE.DoubleSide })); trim.rotation.x = -Math.PI / 2; trim.position.y = 0.006; out.floor.add(trim); out.trim = trim;
  out.gifts = []; const GF = [[-0.52, 0.5, 0.3, 0.2, 0.26, 0.3, 0], [-0.1, 0.72, 0.36, 0.16, 0.24, -0.2, 1], [0.42, 0.56, 0.26, 0.3, 0.26, 0.5, 0], [0.72, 0.2, 0.3, 0.18, 0.22, 1.1, 1], [-0.78, 0.12, 0.24, 0.24, 0.2, -0.8, 1], [0.12, 0.47, 0.18, 0.12, 0.18, 0.9, 0]];
  for (const [x, z, w, h, d, ry, ci] of GF) { const gp = new THREE.Group(); const box = new THREE.Mesh(shade(new THREE.BoxGeometry(w, h, d)), new THREE.MeshBasicMaterial({ vertexColors: true })); box.position.y = h / 2; gp.add(box);
    const r1 = new THREE.Mesh(shade(new THREE.BoxGeometry(w * 1.02, h * 1.02, d * 0.16)), new THREE.MeshBasicMaterial({ vertexColors: true })), r2 = new THREE.Mesh(shade(new THREE.BoxGeometry(w * 0.16, h * 1.02, d * 1.02)), r1.material); r1.position.y = r2.position.y = h / 2; gp.add(r1, r2);
    const bow = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), r1.material); bow.position.y = h + 0.02; bow.scale.set(1.6, 0.7, 1); gp.add(bow);
    gp.position.set(x, 0, z); gp.rotation.y = ry; out.floor.add(gp); out.gifts.push({ box, ribbon: r1, ci }); }
  // Close-up pieces.
  out.heroFir = buildHero('fir', T, U, 501); out.heroFoil = buildHero('foil', T, U, 502);
  const mm = (c, mc = T.matcap) => new THREE.MeshMatcapMaterial({ matcap: mc, color: new THREE.Color(c[0], c[1], c[2]) });
  const ball = (rad, col, env) => { const g = new THREE.Group(), m = env ? new THREE.MeshBasicMaterial({ envMap: env, color: new THREE.Color(col[0], col[1], col[2]) }) : mm(col);
    const sp = new THREE.Mesh(new THREE.SphereGeometry(rad, 40, 26), m); sp.position.y = -(0.05 + rad); g.add(sp);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.24, rad * 0.28, rad * 0.3, 14), mm([0.95, 0.76, 0.36])); cap.position.y = -0.05 + rad * 0.1; g.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.13, rad * 0.03, 6, 14), mm([0.95, 0.8, 0.45])); ring.position.y = -0.05 + rad * 0.36; g.add(ring);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 0.05 - rad * 0.4, 4), new THREE.MeshBasicMaterial({ color: 0xd8c08a })); str.position.y = -(0.05 - rad * 0.4) / 2; g.add(str);
    g.traverse((o) => o.layers.set(1)); g.userData.sphere = sp; g.visible = false; return g; };
  out.redBall = ball(0.04, [0.92, 0.06, 0.09]);
  out.cubeRT = new THREE.WebGLCubeRenderTarget(256); out.cubeCam = new THREE.CubeCamera(0.03, 40, out.cubeRT); out.cubeCam.children.forEach((c) => { c.layers.enable(2); });
  out.goldBall = ball(0.046, [1.0, 0.8, 0.42], out.cubeRT.texture);
  // Four bulb styles for the close-ups, built pointing up from the socket.
  const P = (a) => a.map(([x, y]) => new THREE.Vector2(x, y)), glass = (c) => mm(c, T.matte), sock = (rr, h) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * 1.1, h, 8), mm([0.12, 0.3, 0.16], T.matte)); s.position.y = h / 2; return s; };
  const glowS = (c, s, y) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: new THREE.Color(c[0], c[1], c[2]) })); sp.scale.setScalar(s); sp.position.y = y; return sp; };
  const B = [0, 1, 2, 3].map(() => new THREE.Group());
  { const l = new THREE.Mesh(new THREE.LatheGeometry(P([[0.0028, 0], [0.0033, 0.006], [0.0024, 0.011], [0.0002, 0.0135]]), 8), glass([2.4, 1.7, 0.9])); l.position.y = 0.01; B[0].add(sock(0.0034, 0.01), l, glowS([1, 0.7, 0.36], 0.07, 0.016)); }
  { const l = new THREE.Mesh(new THREE.LatheGeometry(P([[0.008, 0], [0.0145, 0.013], [0.0135, 0.03], [0.007, 0.05], [0.0003, 0.06]]), 7), glass([2.2, 0.22, 0.16])); l.position.y = 0.02; B[1].add(sock(0.009, 0.02), l, glowS([1, 0.2, 0.12], 0.2, 0.05)); }
  { const l = new THREE.Mesh(new THREE.SphereGeometry(0.02, 20, 14), glass([2.1, 1.75, 1.2])); l.position.y = 0.034; B[2].add(sock(0.007, 0.016), l, glowS([1, 0.8, 0.5], 0.2, 0.034)); }
  { const base = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 10), glass([1.5, 0.16, 0.12])); base.scale.y = 0.72; base.position.y = 0.024; const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.006, 12), glass([0.2, 0.9, 0.3])); band.position.y = 0.036;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0045, 0.078, 8), glass([2.2, 1.35, 0.35])); tube.position.y = 0.078; B[3].add(sock(0.008, 0.014), base, band, tube, glowS([1, 0.6, 0.2], 0.2, 0.06));
    B[3].userData.bub = [0, 1, 2].map(() => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0017, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff6d8 })); B[3].add(b); return b; }); }
  B.forEach((b) => { b.traverse((o) => o.layers.set(1)); b.visible = false; const gl = b.children.find((c) => c.isSprite); b.userData.glow = gl; b.userData.s0 = gl.scale.x; b.userData.c0 = gl.material.color.clone(); }); out.heroBulbs = B;
  out.seenSpecies = null; out.seenTheme = null;
  return out;
}

const _m = new THREE.Matrix4(), _a = new THREE.Matrix4(), _c = new THREE.Color();
// Per frame: st = { species, theme, palette, garland 0..1, starY, starLit, ornT(o) -> seconds since that ornament appeared (or <0 for hidden), ornDim, turn }
export function updateTree(tr, st, t) {
  for (const k of Object.keys(tr.cards)) tr.cards[k].visible = k === st.species;
  const sp = SPECIES[st.species], th = THEMES[st.theme];
  tr.decor.scale.set(sp.scale, 1, sp.scale); tr.trunk.material.color.setRGB(sp.pole[0], sp.pole[1], sp.pole[2]); tr.tree.rotation.y = st.turn || 0;
  const pal = PALETTES[st.palette]; let ar = 0, ag = 0, ab = 0; pal.forEach((p, i) => { tr.U.pal.value[i].setRGB(p[0], p[1], p[2]); ar += p[0] / 5; ag += p[1] / 5; ab += p[2] / 5; }); tr.U.glowCol.value.setRGB(ar, ag, ab);
  { const p2 = PALETTES[st.pal2 || st.palette]; let r2 = 0, g2 = 0, b2 = 0; p2.forEach((p, i) => { tr.U.pal2.value[i].setRGB(p[0], p[1], p[2]); r2 += p[0] / 5; g2 += p[1] / 5; b2 += p[2] / 5; }); tr.U.glowCol2.value.setRGB(r2, g2, b2); }
  tr.bulbs.haze.visible = !st.dof;
  // Ornaments
  const O = tr.orn; let any = false;
  for (const o of O.list) {
    const tau = st.ornT ? st.ornT(o) : -1, s = tau < 0 ? 0 : pop(tau / 0.2) * o.size, ang = tau < 0 ? 0 : o.amp * Math.exp(-2.4 * tau) * Math.sin(tau * 10 + o.phase) + 0.012 * Math.sin(t * 1.3 + o.phase);
    _m.makeTranslation(o.p.x, o.p.y, o.p.z); _a.makeRotationY(o.az); _m.multiply(_a); _a.makeRotationZ(ang); _m.multiply(_a); _a.makeTranslation(0, -(o.drop + o.size), 0); _m.multiply(_a); _a.makeScale(s, s, s); _m.multiply(_a);
    O.meshes[o.shape].setMatrixAt(o.slot, _m); if (s > 0) any = true;
    if (tr.seenTheme !== st.theme) { const c = th.orn[o.ci % th.orn.length]; _c.setRGB(c[0], c[1], c[2]); O.meshes[o.shape].setColorAt(o.slot, _c); }
  }
  O.meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = any; });
  O.mat.color.setScalar(st.ornDim ?? 1);
  if (tr.seenTheme !== st.theme) { tr.seenTheme = st.theme;
    tr.garland.material.color.setRGB(th.garland[0], th.garland[1], th.garland[2]); tr.starMesh.material.color.setRGB(th.star[0], th.star[1], th.star[2]);
    tr.wraps = st.theme === 'winter' ? [[0.9, 0.93, 1], [0.6, 0.72, 0.9]] : st.theme === 'rustic' ? [[0.62, 0.45, 0.3], [0.3, 0.36, 0.2]] : st.theme === 'retro' ? [[0.95, 0.3, 0.6], [0.1, 0.72, 0.75]] : [[0.74, 0.58, 0.4], [0.2, 0.36, 0.22]];
    tr.rib = st.theme === 'winter' ? [0.75, 0.82, 0.95] : st.theme === 'retro' ? [0.98, 0.85, 0.14] : [0.78, 0.08, 0.1]; }
  { const fd = st.floorDim || [1, 1, 1], set = (m, c) => m.color.setRGB(c[0] * fd[0], c[1] * fd[1], c[2] * fd[2]);   // the skirt and presents take the room's light
    set(tr.skirt.material, th.skirt); set(tr.trim.material, [0.95, 0.94, 0.91]); tr.gifts.forEach((g) => { set(g.box.material, tr.wraps[g.ci]); set(g.ribbon.material, tr.rib); }); }
  const gp = clamp(st.garland ?? 0); tr.garland.visible = gp > 0.001; tr.garland.geometry.setDrawRange(0, Math.floor(gp * tr.garlandSegs) * 30);
  tr.garland.material.color.multiplyScalar(1);
  tr.star.visible = st.starY != null; if (tr.star.visible) { tr.star.position.y = 2.2 + st.starY; tr.star.rotation.order = 'YXZ'; tr.star.rotation.y = st.starSpin || 0; tr.star.rotation.x = st.starTilt || 0; tr.starGlow.material.opacity = st.starLit ?? 0; tr.starGlow.scale.setScalar(0.5 + 0.5 * (st.starLit ?? 0) + (st.starBurst || 0)); }
  tr.floor.visible = !!st.floor;
}
