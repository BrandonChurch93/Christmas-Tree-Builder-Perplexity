// Christmas Tree Builder, film draft 02. Three stand-in rooms: Fireside Living Room, Dark Studio, Blue Hour Cabin.
// Flat colours with drawn textures. Lamps, fire and tree glow are multipliers so "lights out" is one number.
import * as THREE from '../lib/three.module.min.js';
import { noise, shade, rng, clamp, lerp } from './util.js';

const FIRE = new THREE.Vector3(-2.25, 0.5, -0.9), TREE = new THREE.Vector3(0, 1, 0);

function room() { return { group: new THREE.Group(), items: [], pools: [], extra: {} }; }
function reg(R, mesh, base, o = {}) {
  const p = mesh.position, dF = p.distanceTo(FIRE), dT = p.distanceTo(TREE);
  R.items.push({ mat: mesh.material, base, kL: o.kL ?? 1, kF: o.kF ?? 0.9 / (1 + (dF / 1.5) ** 2), kT: o.kT ?? 0.45 / (1 + (dT / 1.3) ** 2), self: o.self ?? 0 });
  R.group.add(mesh); return mesh;
}
function box(R, w, h, d, x, y, z, base, o = {}) {
  const m = new THREE.Mesh(shade(new THREE.BoxGeometry(w, h, d)), new THREE.MeshBasicMaterial({ vertexColors: true, map: o.map || null }));
  m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; return reg(R, m, base, o);
}
function plane(R, w, h, x, y, z, base, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: o.map || null, side: THREE.DoubleSide }));
  m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; return reg(R, m, base, o);
}
function pool(R, T, w, h, x, y, z, kind, k, o = {}) {       // additive light pool: kind = fire | tree | lamp | wheel | const
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T.glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; m.renderOrder = 2; R.group.add(m); R.pools.push({ mat: m.material, kind, k, col: o.col || [1, 1, 1] }); return m;
}
function glow(R, T, s, x, y, z, kind, k, col) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); sp.scale.setScalar(s); sp.position.set(x, y, z);
  R.group.add(sp); R.pools.push({ mat: sp.material, kind, k, col: col || [1, 1, 1] }); return sp;
}
// Draft 02 lighting. A shaft is a few see-through sheets of light running from a window into the room; a beam is a cone of light.
let _shaftTex = null;
function shaftTex() {
  if (_shaftTex) return _shaftTex; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), im = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const u = x / 63, v = y / 63, a = Math.pow(1 - u, 1.25) * Math.pow(Math.sin(Math.PI * v), 0.7) * (0.75 + 0.25 * Math.sin(v * 37.0) * Math.sin(v * 11.0));
    im.data.set([255, 255, 255, Math.round(255 * clamp(a))], (y * 64 + x) * 4); }
  g.putImageData(im, 0, 0); _shaftTex = new THREE.CanvasTexture(c); return _shaftTex;
}
function shaft(R, x, y0, y1, z, d, L, k, col, seed) {       // one sheet: from a vertical line at the window, along direction d
  const g = new THREE.BufferGeometry(), e = [x + d[0] * L, d[1] * L, z + d[2] * L];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x, y0, z, x, y1, z, e[0], y0 + e[1], e[2], e[0], y1 + e[1], e[2]]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 1, 0, 1, 1]), 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: shaftTex(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = 2; R.group.add(m); R.pools.push({ mat: m.material, kind: 'shaft', k, col, seed }); return m;
}
function beam(R, from, to, r1, k, kind, col) {              // a cone of light from a lamp to what it lights
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), L = a.distanceTo(b), g = new THREE.CylinderGeometry(0.03, r1, L, 28, 6, true); g.translate(0, -L / 2, 0);
  const pos = g.attributes.position, colr = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { const f = Math.pow(1 - clamp(-pos.getY(i) / L), 1.6); colr.set([f, f, f], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), b.clone().sub(a).normalize()); m.frustumCulled = false; m.renderOrder = 2; R.group.add(m);
  R.pools.push({ mat: m.material, kind, k, col: col || [1, 1, 1] }); return m;
}
export function snowPoints(n, x0, x1, y0, y1, z, seed, size) {
  const r = rng(seed), pos = new Float32Array(n * 3), dat = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { pos.set([x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), z], i * 3); dat.set([0.12 + r() * 0.25, r() * 6.28], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.BufferAttribute(dat, 2));
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uY: { value: new THREE.Vector2(y0, y1) }, uS: { value: size }, uV: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 aD; uniform float uT; uniform vec2 uY; uniform float uS; uniform float uV; void main(){ vec3 p = position; p.y = uY.x + mod(p.y - uY.x - uT * aD.x * uV, uY.y - uY.x); p.x += 0.04 * sin(uT * 0.8 + aD.y);
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uS / -mv.z; }`,
    fragmentShader: `void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.2, length(d)); gl_FragColor = vec4(0.92, 0.95, 1.0, a * 0.85); }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; return pts;
}

export function buildRooms(T) {
  const rep = (t, x, y) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(x, y); return c; };
  // ---------- Fireside Living Room ----------
  const F = room();
  plane(F, 9.2, 9.2, -0.8, 0, 2.2, [0.62, 0.46, 0.33], { rx: -Math.PI / 2, map: rep(T.planks, 4, 4), kF: 0.12, kT: 0.1 });
  plane(F, 7.4, 2.8, -0.8, 1.4, -1.4, [0.6, 0.53, 0.44], { map: T.wallGrad, kF: 0.25, kT: 0.12 });
  plane(F, 8.2, 2.8, -4.4, 1.4, 2.6, [0.56, 0.5, 0.42], { ry: Math.PI / 2, map: T.wallGrad, kF: 0.3, kT: 0.05 });
  plane(F, 8.2, 2.8, 2.9, 1.4, 2.6, [0.58, 0.52, 0.44], { ry: -Math.PI / 2, map: T.wallGrad, kF: 0.08, kT: 0.1 });
  plane(F, 7.4, 2.8, -0.8, 1.4, 6.7, [0.56, 0.5, 0.42], { map: T.wallGrad, kF: 0.1, kT: 0.06 });
  plane(F, 7.4, 8.2, -0.8, 2.8, 2.6, [0.5, 0.45, 0.39], { rx: Math.PI / 2, kF: 0.12, kT: 0.1 });
  box(F, 2.1, 2.8, 0.42, -2.25, 1.4, -1.2, [0.78, 0.72, 0.66], { map: rep(T.stone, 2, 2.6), kF: 0.5 });
  box(F, 1.0, 0.75, 0.1, -2.25, 0.5, -0.985, [0.06, 0.035, 0.025], { kL: 0.3, kF: 0.2 });
  box(F, 2.4, 0.12, 0.75, -2.25, 0.06, -0.68, [0.5, 0.46, 0.42], { map: rep(T.stone, 2, 0.6), kF: 0.9 });
  box(F, 2.4, 0.12, 0.5, -2.25, 1.22, -1.02, [0.4, 0.27, 0.17], { kF: 0.5 });
  for (let i = 0; i < 7; i++) box(F, 0.3, 0.1, 0.16, -3.15 + i * 0.3, 1.32, -0.95, [0.1, 0.26, 0.14], { ry: (i % 2) * 0.5 });
  for (const x of [-2.95, -2.25, -1.55]) { box(F, 0.06, 0.16, 0.06, x, 1.4, -0.92, [0.9, 0.86, 0.78], { self: 0.3 }); glow(F, T, 0.34, x, 1.52, -0.9, 'const', 0.8, [1, 0.72, 0.36]); }
  for (const [x, c] of [[-2.8, [0.7, 0.1, 0.1]], [-2.25, [0.9, 0.88, 0.82]], [-1.7, [0.7, 0.1, 0.1]]]) box(F, 0.16, 0.34, 0.05, x, 0.98, -0.75, c);
  for (const [x, z, ry] of [[-2.4, -0.93, 0.3], [-2.1, -0.9, -0.4]]) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 7), new THREE.MeshBasicMaterial()); lg.rotation.z = Math.PI / 2; lg.rotation.y = ry; lg.position.set(x, 0.19, z); reg(F, lg, [0.2, 0.11, 0.06], { kF: 1.2 }); }
  F.extra.flames = [0, 1, 2, 3, 4].map((i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.flame, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); sp.userData.x = -2.25 + (i - 2) * 0.13; sp.layers.set(0); F.group.add(sp); return sp; });
  box(F, 1.5, 2.5, 0.4, -0.2, 1.25, -1.2, [0.5, 0.46, 0.42], { map: T.books, kT: 0.25 });
  plane(F, 1.5, 1.7, 1.75, 1.45, -1.385, [1, 1, 1], { map: T.window, self: 0.85, kL: 0.08, kF: 0, kT: 0 });
  for (const x of [0.86, 2.66]) box(F, 0.3, 2.35, 0.09, x, 1.35, -1.33, [0.62, 0.56, 0.48]);
  F.group.add(F.extra.snow = snowPoints(70, 1.05, 2.45, 0.62, 2.28, -1.38, 71, 16));
  for (const [w, h, d, x, y, z] of [[0.8, 0.42, 0.8, 2.05, 0.21, 1.15], [0.2, 0.72, 0.8, 2.45, 0.62, 1.15], [0.8, 0.22, 0.15, 2.05, 0.52, 0.76], [0.8, 0.22, 0.15, 2.05, 0.52, 1.54]]) box(F, w, h, d, x, y, z, [0.44, 0.23, 0.13]);
  plane(F, 2.7, 1.9, -0.95, 0.004, 1.95, [0.8, 0.7, 0.62], { rx: -Math.PI / 2, map: T.rug, kF: 0.25, kT: 0.2 });
  box(F, 0.46, 0.5, 0.46, 2.4, 0.25, 0.1, [0.3, 0.2, 0.13]);
  { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.2, 12, 1, true), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); sh.position.set(2.4, 0.82, 0.1); F.group.add(sh); F.items.push({ mat: sh.material, base: [1, 0.86, 0.6], kL: 1.5, kF: 0, kT: 0.05, self: 0.06 });
    box(F, 0.03, 0.24, 0.03, 2.4, 0.62, 0.1, [0.3, 0.25, 0.2]); glow(F, T, 1.5, 2.4, 0.84, 0.12, 'lamp', 0.75, [1, 0.78, 0.48]); }
  box(F, 0.9, 2.1, 0.05, -2.9, 1.05, 6.66, [1, 0.8, 0.55], { self: 0.25, kL: 0.5, kF: 0, kT: 0 });
  box(F, 1.3, 0.75, 0.4, 0.6, 0.38, 6.4, [0.3, 0.2, 0.13]); box(F, 0.7, 0.9, 0.04, 0.6, 1.7, 6.66, [0.75, 0.62, 0.4]); box(F, 0.5, 0.7, 0.04, 1.7, 1.6, 6.66, [0.4, 0.5, 0.55]);
  plane(F, 1.3, 1.5, -4.385, 1.5, 3.2, [1, 1, 1], { ry: Math.PI / 2, map: T.window, self: 0.8, kL: 0.08, kF: 0, kT: 0 });
  pool(F, T, 3.4, 2.8, -2.25, 0.012, 0.25, 'fire', 0.55, { rx: -Math.PI / 2, col: [1, 0.5, 0.18] });
  pool(F, T, 2.6, 2.0, -2.25, 0.62, -0.975, 'fire', 0.5, { col: [1, 0.5, 0.18] });
  pool(F, T, 3.6, 3.6, 0, 0.014, 0.25, 'tree', 0.42, { rx: -Math.PI / 2 });
  pool(F, T, 3.4, 3.4, 0, 1.25, -1.375, 'tree', 0.3);
  pool(F, T, 2.6, 2.6, 2.3, 0.016, 0.5, 'lamp', 0.35, { rx: -Math.PI / 2, col: [1, 0.8, 0.5] });
  pool(F, T, 2.8, 2.8, 2.88, 1.1, 0.2, 'lamp', 0.3, { ry: -Math.PI / 2, col: [1, 0.8, 0.5] });
  { const d = [-0.36, -0.72, 0.6]; [1.12, 1.4, 1.68, 1.96, 2.24].forEach((x, i) => shaft(F, x, 0.66, 2.24, -1.36, d, 2.3, 0.13, [0.6, 0.76, 1.0], 31 + i));
    pool(F, T, 1.9, 2.3, 1.02, 0.017, 0.0, 'shaft', 0.34, { rx: -Math.PI / 2, col: [0.55, 0.72, 1.0] }); }
  F.extra.aura = glow(F, T, 4.6, 0, 1.15, 0.05, 'aura', 0.2);
  F.amb = [0.085, 0.085, 0.11]; F.lampCol = [0.92, 0.82, 0.68]; F.fireCol = [1.0, 0.55, 0.25]; F.treeAmb = [[0.93, 0.8, 0.62], [0.2, 0.17, 0.2]];

  // ---------- Dark Studio ----------
  const S = room();
  S.extra.floor = plane(S, 16, 16, 0, 0, 1, [0.05, 0.05, 0.065], { rx: -Math.PI / 2, kF: 0, kT: 0 }); S.extra.floor.material.transparent = true; S.extra.floor.material.opacity = 0.55; S.extra.floor.material.depthWrite = false;
  plane(S, 16, 6, 0, 3, -3.6, [0.035, 0.035, 0.05], { kF: 0, kT: 0 });
  for (const sx of [-1, 1]) { box(S, 0.2, 1.7, 0.08, sx * 2.9, 1.55, -1.6, [0.62, 0.68, 0.86], { self: 0.9, kL: 0, kF: 0, kT: 0, ry: -sx * 0.6 }); glow(S, T, 2.2, sx * 2.9, 1.55, -1.5, 'const', 0.3, [0.7, 0.8, 1]); }
  pool(S, T, 5.4, 5.4, 0, 0.012, 0.2, 'wheel', 0.42, { rx: -Math.PI / 2 });
  pool(S, T, 7, 5, 0, 1.6, -3.58, 'const', 0.2, { col: [0.5, 0.6, 0.9] });
  box(S, 0.24, 0.2, 0.3, 1.25, 0.1, 1.35, [0.3, 0.3, 0.33], { kF: 0, kT: 0, ry: -0.75 });
  { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); ['#ff3020', '#ffb020', '#28d050', '#2860ff'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 62, i * Math.PI / 2, (i + 1) * Math.PI / 2); g.fill(); });
    const tx = new THREE.CanvasTexture(cv), disc = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); disc.position.set(1.14, 0.28, 1.22); disc.lookAt(0, 1.0, 0); S.group.add(disc); S.extra.disc = disc;
    S.extra.wheelGlow = glow(S, T, 0.9, 1.12, 0.3, 1.2, 'wheel', 0.9); }
  beam(S, [1.14, 0.3, 1.22], [0, 1.25, 0], 1.0, 0.2, 'wheel');
  pool(S, T, 10, 6, 0, 2.2, -3.57, 'wheel', 0.2);
  for (const sx of [-1, 1]) beam(S, [sx * 2.2, 4.6, 1.2], [sx * 0.15, 0.2, 0.1], 0.95, 0.075, 'spot', [0.72, 0.8, 1]);
  S.extra.aura = glow(S, T, 4.4, 0, 1.1, 0.05, 'wheel', 0.14);
  S.amb = [0.1, 0.1, 0.13]; S.lampCol = [0.5, 0.52, 0.6]; S.fireCol = [0, 0, 0]; S.treeAmb = [[0.3, 0.32, 0.4], [0.3, 0.32, 0.4]];

  // ---------- Blue Hour Cabin ----------
  const C = room();
  plane(C, 9, 9, 0, 0, 2.2, [0.6, 0.5, 0.4], { rx: -Math.PI / 2, map: rep(T.planks, 3, 3), kF: 0, kT: 0.1 });
  plane(C, 8.4, 3, 0, 1.5, -1.7, [0.62, 0.48, 0.36], { map: rep(T.logs, 1, 2), kF: 0, kT: 0.1 });
  plane(C, 8.4, 3, -4.2, 1.5, 2.5, [0.56, 0.44, 0.33], { ry: Math.PI / 2, map: rep(T.logs, 1, 2), kF: 0, kT: 0.05 });
  plane(C, 8.4, 3, 4.2, 1.5, 2.5, [0.56, 0.44, 0.33], { ry: -Math.PI / 2, map: rep(T.logs, 1, 2), kF: 0, kT: 0.05 });
  plane(C, 8.4, 8.4, 0, 3, 2.5, [0.4, 0.31, 0.24], { rx: Math.PI / 2, kF: 0, kT: 0.05 });
  for (const z of [-0.6, 1.2, 3]) box(C, 8.4, 0.2, 0.22, 0, 2.86, z, [0.3, 0.22, 0.16], { kF: 0, kT: 0.05 });
  plane(C, 4.6, 2.1, 0.2, 1.5, -1.69, [1, 1, 1], { map: T.windowCabin, self: 0.9, kL: 0.1, kF: 0, kT: 0 });
  C.group.add(C.extra.snow = snowPoints(170, -2.05, 2.45, 0.5, 2.5, -1.68, 72, 20));
  box(C, 0.62, 0.8, 0.5, -3.0, 0.4, -1.1, [0.09, 0.09, 0.1], { kF: 0, kT: 0 }); box(C, 0.14, 2.2, 0.14, -3.0, 1.9, -1.2, [0.09, 0.09, 0.1], { kF: 0, kT: 0 });
  box(C, 0.3, 0.22, 0.02, -3.0, 0.45, -0.84, [1, 0.55, 0.2], { self: 0.9, kL: 0, kF: 0, kT: 0 }); glow(C, T, 1.6, -3.0, 0.45, -0.75, 'ember', 0.6, [1, 0.5, 0.2]);
  pool(C, T, 2.6, 2.2, -3.0, 0.014, -0.2, 'ember', 0.4, { rx: -Math.PI / 2, col: [1, 0.5, 0.2] });
  box(C, 1.5, 0.09, 0.42, 2.7, 0.44, -1.25, [0.5, 0.36, 0.25], { kF: 0 }); for (const x of [2.05, 3.35]) box(C, 0.08, 0.42, 0.38, x, 0.21, -1.25, [0.4, 0.29, 0.2], { kF: 0 });
  box(C, 0.6, 0.1, 0.44, 2.5, 0.53, -1.25, [0.7, 0.14, 0.12], { kF: 0 });
  { const rg = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial()); rg.rotation.x = -Math.PI / 2; rg.scale.set(1.25, 0.8, 1); rg.position.set(0.9, 0.006, 1.6); reg(C, rg, [0.86, 0.84, 0.8], { kF: 0, kT: 0.2 }); }
  for (const x of [-1.75, 2.15]) { box(C, 0.14, 0.26, 0.14, x, 0.13, -1.2, [0.16, 0.14, 0.13], { kF: 0 }); glow(C, T, 0.9, x, 0.2, -1.1, 'const', 0.7, [1, 0.7, 0.35]); }
  pool(C, T, 3.6, 3.6, 0, 0.016, 0.25, 'tree', 0.4, { rx: -Math.PI / 2 });
  pool(C, T, 5.4, 3.4, 0.2, 0.02, -0.4, 'const', 0.3, { rx: -Math.PI / 2, col: [0.45, 0.62, 1] });
  { const d = [-0.16, -0.62, 0.77]; [-1.85, -1.25, -0.65, -0.05, 0.55, 1.15, 1.75, 2.3].forEach((x, i) => shaft(C, x, 0.5, 2.5, -1.66, d, 2.9, 0.12, [0.5, 0.68, 1.0], 51 + i)); }
  C.extra.aura = glow(C, T, 4.6, 0, 1.15, 0.05, 'aura', 0.2);
  C.amb = [0.1, 0.13, 0.2]; C.lampCol = [0.42, 0.55, 0.82]; C.fireCol = [0, 0, 0]; C.treeAmb = [[0.46, 0.6, 0.9], [0.46, 0.6, 0.9]];

  return { fireside: F, studio: S, cabin: C };
}

// st = { room, lamp 0..1, lights 0..1, glowCol:[r,g,b], wheel:[r,g,b], spill, fireK, shaft, aura }
//   spill: how hard the tree's light lands on the room. fireK: fire strength. shaft: window light. aura: glow in the air round the tree.
export function updateRooms(rooms, st, t) {
  for (const key of Object.keys(rooms)) rooms[key].group.visible = key === st.room;
  const R = rooms[st.room]; if (!R) return { treeAmb: [0, 0, 0] };
  const flick = (0.66 + 0.34 * noise(t * 7.3, 3)) * (0.92 + 0.16 * noise(t * 17.0, 5));
  const fire = st.room === 'fireside' ? flick * (st.fireK ?? 1) : 0, L = st.lamp, tl = st.lights * (st.spill ?? 1), g = st.glowCol, ember = 0.72 + 0.28 * noise(t * 6.1, 11);
  for (const it of R.items) { const b = it.base; it.mat.color.setRGB(
    b[0] * (R.amb[0] + R.lampCol[0] * L * it.kL + R.fireCol[0] * fire * it.kF + g[0] * tl * it.kT + it.self),
    b[1] * (R.amb[1] + R.lampCol[1] * L * it.kL + R.fireCol[1] * fire * it.kF + g[1] * tl * it.kT + it.self),
    b[2] * (R.amb[2] + R.lampCol[2] * L * it.kL + R.fireCol[2] * fire * it.kF + g[2] * tl * it.kT + it.self)); }
  for (const p of R.pools) { const kd = p.kind;
    const k = p.k * (kd === 'fire' ? fire : kd === 'tree' ? tl : kd === 'lamp' ? L : kd === 'ember' ? ember : kd === 'aura' ? st.lights * (st.aura ?? 0.5)
      : kd === 'shaft' ? (st.shaft ?? 1) * lerp(1.0, 0.8, L) * (0.8 + 0.2 * noise(t * 0.9, p.seed || 7)) : kd === 'wheel' ? (st.beam ?? 1) : 1);
    const c = kd === 'tree' || kd === 'aura' ? g : kd === 'wheel' ? st.wheel : p.col; p.mat.color.setRGB(c[0] * k, c[1] * k, c[2] * k); }
  if (R.extra.flames) R.extra.flames.forEach((sp, i) => { const h = (0.34 + 0.26 * noise(t * 8.5 + i * 3.7, i)) * (0.8 + 0.2 * (st.fireK ?? 1)), w = 0.2 + 0.07 * noise(t * 6.1 + i * 1.9, i + 9); sp.scale.set(w, h, 1); sp.position.set(sp.userData.x + 0.03 * (noise(t * 5 + i, i + 20) - 0.5), 0.2 + h / 2, -0.9); });
  if (R.extra.snow) R.extra.snow.material.uniforms.uT.value = t;
  if (R.extra.disc) R.extra.disc.rotation.z = t * Math.PI;
  const a = R.treeAmb[0], b = R.treeAmb[1];
  return { treeAmb: [a[0] * L + b[0] * (1 - L) + R.fireCol[0] * fire * 0.16, a[1] * L + b[1] * (1 - L) + R.fireCol[1] * fire * 0.16, a[2] * L + b[2] * (1 - L) + R.fireCol[2] * fire * 0.16], fire };
}
