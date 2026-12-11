// Christmas Tree Builder, film draft 01. Helpers: seeded numbers, easing, drawn textures.
// Every value here is a pure function of its inputs so any frame can be re-rendered alone.
import * as THREE from '../lib/three.module.min.js';

export function rng(seed) {            // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(t, seed = 0) {   // smooth value noise, 0..1
  const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
  return hash(i + seed * 57.3) * (1 - u) + hash(i + 1 + seed * 57.3) * u;
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
export const easeIn = (u) => Math.pow(clamp(u), 3);
export const easeInOut = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const pop = (x) => x <= 0 ? 0 : x < 1 ? 1.18 * (1 - Math.pow(1 - x, 3)) : 1 + 0.18 * Math.exp(-4 * (x - 1)) * Math.cos(9 * (x - 1));

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, opts = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = opts.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.minFilter = opts.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = opts.mip !== false; t.anisotropy = 2; t.needsUpdate = true; return t;
}

export function makeTextures() {
  const T = {};
  // Fir frond card: a stem with needles both sides. White on clear, tinted per card in the shader.
  const frond = (kind) => {
    const [c, g] = canvas(256, 128); const r = rng(kind === 'fir' ? 11 : kind === 'spruce' ? 12 : 13);
    g.clearRect(0, 0, 256, 128); g.lineCap = 'round';
    const stem = (x0, y0, x1, y1, len, w, dens) => {
      const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      for (let s = 0; s < L; s += dens) {
        const k = s / L, px = x0 + ux * s, py = y0 + uy * s, ln = len * (1 - 0.55 * k) * (0.8 + 0.4 * r());
        for (const side of [-1, 1]) {
          const ang = (kind === 'foil' ? 0.5 + r() * 0.5 : kind === 'spruce' ? 0.75 + r() * 0.5 : 0.95 + r() * 0.25) * side;
          const ca = Math.cos(ang), sa = Math.sin(ang), ex = px + (ux * ca - uy * sa) * ln, ey = py + (ux * sa + uy * ca) * ln;
          const v = kind === 'foil' ? 150 + r() * 105 : 120 + r() * 135;
          g.strokeStyle = `rgba(${v},${v},${v},1)`; g.lineWidth = w * (0.8 + 0.5 * r());
          g.beginPath(); g.moveTo(px, py); g.lineTo(ex, ey); g.stroke();
        }
      }
      g.strokeStyle = kind === 'foil' ? 'rgba(200,200,200,1)' : 'rgba(110,84,60,1)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    };
    if (kind === 'foil') { stem(4, 64, 250, 64, 50, 2.4, 3.2); }
    else {
      stem(4, 64, 250, 64, kind === 'spruce' ? 26 : 30, kind === 'spruce' ? 3.0 : 3.4, kind === 'spruce' ? 3.2 : 3.8);
      stem(70, 64, 150, 14, 20, 3.0, 4.2); stem(70, 64, 150, 114, 20, 3.0, 4.2);
      stem(140, 64, 205, 28, 16, 2.8, 4.4); stem(140, 64, 205, 100, 16, 2.8, 4.4);
    }
    return tex(c);
  };
  T.fir = frond('fir'); T.spruce = frond('spruce'); T.foil = frond('foil');
  // One needle for the close-up twigs: pointed, with a pale centre line.
  { const [c, g] = canvas(64, 8); const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, '#8a8a8a'); gr.addColorStop(0.7, '#e6e6e6'); gr.addColorStop(1, '#ffffff');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 1); g.lineTo(46, 0.5); g.lineTo(63, 4); g.lineTo(46, 7.5); g.lineTo(0, 7); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(2, 3.4, 52, 1.2); T.needle = tex(c, { mip: false }); }
  { const [c, g] = canvas(4, 4); g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); T.white = tex(c, { mip: false }); }
  // Soft glow and a lens disc for out of focus lights.
  { const [c, g] = canvas(128, 128); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.3)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); T.glow = tex(c); }
  { const [c, g] = canvas(128, 128); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 60);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.8, 'rgba(255,255,255,0.62)'); gr.addColorStop(0.93, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.985, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); T.disc = tex(c); }
  // Glossy glass look for ornaments (lit sphere picture, tinted per ornament).
  { const [c, g] = canvas(256, 256); let gr = g.createRadialGradient(108, 96, 6, 128, 128, 128);
    gr.addColorStop(0, '#f2f2f2'); gr.addColorStop(0.45, '#9c9c9c'); gr.addColorStop(0.82, '#4a4a4a'); gr.addColorStop(1, '#1c1c1c'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    gr = g.createRadialGradient(200, 196, 0, 200, 196, 70); gr.addColorStop(0, 'rgba(255,190,120,0.65)'); gr.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.ellipse(84, 70, 22, 13, -0.6, 0, 7); g.fill();
    g.fillStyle = 'rgba(210,225,255,0.5)'; g.save(); g.translate(168, 84); g.rotate(0.35); g.fillRect(-12, -22, 24, 44); g.restore();
    const r = rng(5); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = 60 + r() * 56, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; g.fillStyle = `rgba(255,${205 + r() * 40},${150 + r() * 60},${0.5 + r() * 0.5})`; g.beginPath(); g.arc(x, y, 1.6 + r() * 2.4, 0, 7); g.fill(); }
    T.matcap = tex(c); }
  { const [c, g] = canvas(256, 256); const gr = g.createRadialGradient(96, 84, 4, 128, 128, 128);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#b4b4b4'); gr.addColorStop(1, '#3a3a3a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); T.matte = tex(c); }
  // Room surfaces.
  { const [c, g] = canvas(512, 512); const r = rng(21); g.fillStyle = '#6b4a30'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) { const v = 0.82 + r() * 0.36; g.fillStyle = `rgb(${107 * v | 0},${74 * v | 0},${48 * v | 0})`; g.fillRect(i * 64, 0, 62, 512);
      for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(30,18,10,0.7)'; g.fillRect(i * 64, (r() * 512) | 0, 62, 2); } }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(30,18,8,${r() * 0.12})`; g.fillRect(r() * 512, r() * 512, 1.5, 30 + r() * 80); } T.planks = tex(c, { repeat: true }); }
  { const [c, g] = canvas(512, 512); const r = rng(22); g.fillStyle = '#3a342e'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 58) { let x = -r() * 60; while (x < 512) { const w = 60 + r() * 90, v = 0.75 + r() * 0.5; g.fillStyle = `rgb(${128 * v | 0},${116 * v | 0},${102 * v | 0})`;
      g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, 50, 12); g.fill(); x += w; } } T.stone = tex(c, { repeat: true }); }
  { const [c, g] = canvas(256, 512); const r = rng(23); g.fillStyle = '#17120e'; g.fillRect(0, 0, 256, 512);
    const cols = ['#7a2f26', '#2f4a3a', '#b08a4a', '#2e3a55', '#5a3b28', '#8a7a62', '#3c2a2a'];
    for (let row = 0; row < 5; row++) { let x = 10; const y0 = 14 + row * 100; while (x < 240) { const w = 8 + r() * 14, h = 60 + r() * 24; g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(x, y0 + 84 - h, w - 1.5, h); x += w; }
      g.fillStyle = '#2a211a'; g.fillRect(0, y0 + 84, 256, 12); } T.books = tex(c); }
  const windowTex = (cabin) => { const [c, g] = canvas(512, 512); const r = rng(cabin ? 31 : 24);
    const gr = g.createLinearGradient(0, 0, 0, 512); if (cabin) { gr.addColorStop(0, '#16284f'); gr.addColorStop(0.55, '#3a5c96'); gr.addColorStop(1, '#9db8dd'); } else { gr.addColorStop(0, '#0d1a3c'); gr.addColorStop(1, '#27437e'); }
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    if (cabin) { for (let i = 0; i < 16; i++) { const x = r() * 512, h = 120 + r() * 170, w = 30 + r() * 34, y = 400 + r() * 60; g.fillStyle = `rgba(${14 + r() * 14},${30 + r() * 20},${52 + r() * 26},1)`; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x - w, y); g.closePath(); g.fill(); }
      g.fillStyle = '#c9d8ee'; g.beginPath(); g.moveTo(0, 440); g.bezierCurveTo(140, 410, 330, 470, 512, 430); g.lineTo(512, 512); g.lineTo(0, 512); g.fill(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`; g.beginPath(); g.arc(r() * 512, r() * 512, 0.8 + r() * 2.2, 0, 7); g.fill(); }
    g.strokeStyle = cabin ? '#3b2a1e' : '#15110e'; g.lineWidth = 10; const nx = cabin ? 3 : 2, ny = cabin ? 1 : 3;
    for (let i = 0; i <= nx; i++) { g.beginPath(); g.moveTo(i * 512 / nx, 0); g.lineTo(i * 512 / nx, 512); g.stroke(); }
    for (let j = 0; j <= ny; j++) { g.beginPath(); g.moveTo(0, j * 512 / ny); g.lineTo(512, j * 512 / ny); g.stroke(); }
    return tex(c); };
  T.window = windowTex(false); T.windowCabin = windowTex(true);
  { const [c, g] = canvas(256, 256); const r = rng(25); g.fillStyle = '#5a2a26'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#c8a878'; g.lineWidth = 6; g.strokeRect(14, 14, 228, 228); g.strokeStyle = '#2a3552'; g.lineWidth = 10; g.strokeRect(30, 30, 196, 196);
    for (let i = 0; i < 40; i++) { g.fillStyle = ['#c8a878', '#2a3552', '#7d3a30'][i % 3]; g.beginPath(); g.arc(50 + r() * 156, 50 + r() * 156, 5 + r() * 9, 0, 7); g.fill(); } T.rug = tex(c); }
  { const [c, g] = canvas(256, 256); const r = rng(26); g.fillStyle = '#6a4a32'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6; i++) { const v = 0.8 + r() * 0.4; g.fillStyle = `rgb(${120 * v | 0},${84 * v | 0},${56 * v | 0})`; g.fillRect(0, i * 43, 256, 40); g.fillStyle = 'rgba(20,12,6,0.8)'; g.fillRect(0, i * 43 + 40, 256, 3); } T.logs = tex(c, { repeat: true }); }
  { const [c, g] = canvas(64, 128); const gr = g.createRadialGradient(32, 96, 2, 32, 80, 60);
    gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,190,80,0.9)'); gr.addColorStop(0.6, 'rgba(255,90,20,0.45)'); gr.addColorStop(1, 'rgba(255,60,0,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(60, 50, 62, 100, 32, 126); g.bezierCurveTo(2, 100, 4, 50, 32, 2); g.fill(); T.flame = tex(c, { mip: false }); }
  { const [c, g] = canvas(64, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#8c8c8c'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); T.wallGrad = tex(c, { mip: false }); }
  return T;
}

// Fake shading for flat-coloured boxes: top faces light, sides darker.
export function shade(geo, top = 1, front = 0.8, side = 0.62, bottom = 0.4) {
  const n = geo.attributes.normal, c = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) { const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    const v = top * Math.max(0, ny) + bottom * Math.max(0, -ny) + front * Math.abs(nz) + side * Math.abs(nx); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = Math.min(1, v); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
