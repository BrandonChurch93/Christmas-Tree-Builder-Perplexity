// Christmas Tree Builder, film draft 02. Shot timeline, cameras, lighting effects and the frame renderer.
// window.renderFrame(n) draws film frame n (30 fps) and returns it as a JPEG data URL. Every frame is a pure function of n.
import * as THREE from '../lib/three.module.min.js';
import { makeTextures, clamp, lerp, smooth, easeOut, easeIn, easeInOut, noise, hash } from './util.js';
import { buildTree, updateTree, makeU, placeHero, setHeroSnow, garlandPoint, env, ANCH, THEMES, PALETTES, SPECIES, YB, YT } from './tree.js';
import { buildRooms, updateRooms, snowPoints } from './rooms.js';
import { drawPanel, drawTop, drawPhoto, drawCard, drawLabels } from './ui.js';
import { glow, streak, rays, glint, band, flare } from './fx.js';

THREE.ColorManagement.enabled = false;
const W = 960, H = 540, FPS = 30, Q = new URLSearchParams(location.search);
const glc = document.getElementById('gl'), out = document.getElementById('out'), ctx = out.getContext('2d');
const pic = document.createElement('canvas'); pic.width = W; pic.height = H; const pctx = pic.getContext('2d');      // the 3D picture plus its flat light layer
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: Q.get('aa') !== '0', preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.setClearColor(0x000000, 1);

const PLAN = await (await fetch('../shots.json')).json(), SH = PLAN.shots, BEAT = PLAN.beat_s;
const tb = (bar, beat = 1) => ((bar - 1) * 4 + (beat - 1)) * BEAT;
const shotAt = (t) => SH.find((s) => t >= s.t0 - 1e-6 && t < s.t1 - 1e-6) || SH[SH.length - 1];
const byCode = Object.fromEntries(SH.map((s) => [s.code, s]));

const T = makeTextures(), U = makeU(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, W / H, 0.05, 60);
const tr = buildTree(T, U), rooms = buildRooms(T);
scene.add(tr.tree, tr.floor, tr.heroFir, tr.heroFoil, tr.redBall, tr.goldBall, tr.cubeCam, ...tr.heroBulbs);
Object.values(rooms).forEach((r) => scene.add(r.group));
const al = tr.cards.aluminum, mm = al.material.clone();
Object.assign(mm.uniforms, { map: al.material.uniforms.map, uAmb: U.amb, uGlowCol: U.glowCol, uChase: U.chase, uMaster: U.master, uSnow: U.snow, uHero: U.hero, uHeroR: U.zero, uDim: { value: 0.75 },
  uGlowCol2: U.glowCol2, uSwap: U.swap, uGlowK: U.glowK, uWave: U.wave, uWaveK: U.waveK, uWaveP: U.waveP, uIgn: U.ign });
const mirror = new THREE.InstancedMesh(al.geometry, mm, al.count); mirror.instanceMatrix = al.instanceMatrix; mirror.scale.y = -1; mirror.frustumCulled = false; mirror.visible = false; tr.tree.add(mirror);
const flakes = new THREE.Group(); [[-0.035, 81], [0.03, 82], [0.09, 83]].forEach(([z, sd]) => { const p = snowPoints(46, -0.1, 0.5, -0.16, 0.2, z, sd, 0.75); p.material.uniforms.uV.value = 0.16; p.layers.set(1); flakes.add(p); }); flakes.visible = false; scene.add(flakes);

// Depth of field stand-in: the background is drawn small and blurred, the close-up pieces are drawn sharp on top.
const rt = new THREE.WebGLRenderTarget(W / 4, H / 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const qMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tex: { value: rt.texture }, uPx: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D tex; uniform vec2 uPx; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); float w = 0.0;
    for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float k = 1.0 / (1.0 + float(i * i + j * j) * 0.3); c += texture2D(tex, vUv + vec2(float(i), float(j)) * uPx).rgb * k; w += k; }
    gl_FragColor = vec4(c / w, 1.0); }` });
const qScene = new THREE.Scene(), qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), qMat); m.frustumCulled = false; qScene.add(m); }

// ---------- helpers ----------
const mix3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const HERO_P = [-1.1, 1.3, 4.6], HERO_T = [-1.0, 1.1, 0];
function orbit(az, r, y, ty, shift = 0) { return { pos: [r * Math.sin(az), y, r * Math.cos(az)], tgt: [-shift * Math.cos(az), ty, shift * Math.sin(az)] }; }
function hp(key, x, y, z) {               // a point given in the close-up twig's own axes: x along the twig, y up, z across
  const a = ANCH[key], e = a.el, X = [Math.sin(a.az) * Math.cos(e), Math.sin(e), Math.cos(a.az) * Math.cos(e)], zl = Math.hypot(X[2], X[0]), Z = [-X[2] / zl, 0, X[0] / zl];
  const Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]], O = [Math.sin(a.az) * a.r0, a.y, Math.cos(a.az) * a.r0];
  return [O[0] + X[0] * x + Y[0] * y + Z[0] * z, O[1] + X[1] * x + Y[1] * y + Z[1] * z, O[2] + X[2] * x + Y[2] * y + Z[2] * z];
}
const WH = [[1, 0.22, 0.16], [1, 0.68, 0.16], [0.2, 1, 0.38], [0.25, 0.42, 1]];
function wheelCol(t) { const p = t / 0.5 + 1e-4, i = Math.floor(p), k = smooth(clamp((p - i - 0.72) / 0.28)); return mix3(WH[i % 4], WH[(i + 1) % 4], k); }
function whipIn(st, lt) { const k = clamp(lt / 0.233); if (k < 1) { st.yaw = 1.25 * (1 - easeOut(k)); st.smear = 120 * (1 - smooth(k)); } }
function whipOut(st, lt, dur) { const k = clamp((lt - (dur - 0.167)) / 0.167); if (k > 0) { st.yaw = -1.25 * easeIn(k); st.smear = 120 * smooth(k); } }
const T11 = tb(11), T12 = tb(12), RESTYLE = [tb(21, 3), tb(22), tb(22, 3), tb(23), tb(23, 3), tb(24), tb(24, 3)];
const ornAppear = (o) => o.order < 24 ? T11 + Math.floor(o.order / 3) * 0.25 : T12 + Math.floor((o.order - 24) * 16 / 86) * 0.125;
function ornTau(o, t) { if (t < T11) return -1; let t0 = ornAppear(o); for (const ts of RESTYLE) if (t >= ts) t0 = ts + (1 - clamp((o.p.y - 0.5) / 1.4)) * 0.16; return t - t0; }
const TAU = Math.PI * 2;
const hit = (x, x0, k = 8) => x < x0 - 1e-9 ? 0 : Math.exp(-(x - x0) * k);                  // 1 at x0, then dies away
const avg = (name) => { const p = PALETTES[name]; return [0, 1, 2].map((k) => p.reduce((a, c) => a + c[k], 0) / 5); };
const breath = (t) => 1 + 0.16 * Math.cos(TAU * (t - tb(30, 3)) / 2) * smooth((t - tb(29, 3)) / 1.5);   // Fade motion: one swell a bar, full on beat 3
const SUB = { S04: ['Micro', 'C9', 'Globe', 'Bubble'], S05: ['Warm White', 'Cool White', 'Multicolor', 'Candy Cane'], S13: ['Classic Red and Gold', 'Winter White', 'Rustic Lodge', 'Retro Rainbow'], S14: ['Fraser Fir', 'Noble Fir', 'Blue Spruce', 'Aluminum 1965'], S12: ['Lights: Chase', 'Lights: Twinkle'], S19: ['Lights: Fade', 'Lights: Fade'], S20: ['Lights: Fade', 'Lights: Fade'], S18: ['No snow', 'A dusting', 'Heavy snow', 'Heavy snow'] };

// ---------- the film: what the world and the camera are doing at time t ----------
function state(t) {
  const s = shotAt(t), dur = s.t1 - s.t0, lt = t - s.t0, u = lt / dur;
  const st = { s, lt, u, room: 'fireside', species: 'fraser', theme: 'classic', palette: 'warm', lamp: 1, master: 0, chase: 1.2, size: 0.022, twinkle: 0.28, boost: 1, halo: 3, garland: 0, starY: null, starLit: 0, starBurst: 0, starSpin: 0, starTilt: 0,
    floor: t >= tb(17), ornT: (o) => ornTau(o, t), ornDim: 1, snow: 0, turn: 0, wheel: [1, 1, 1], dof: null, blur: 0, smear: 0, yaw: 0, fade: 1, flash: 0, hero: null, heroR: 0, aperture: 0, focus: 3, ui: null, sub: null, subI: 0,
    pal2: null, swap: 1.2, ign: 1, wave: 0, waveK: 31.4, waveP: 0, spark: 0, shift: 0, glowK: 1, spill: 1, fireK: 1, shaft: 1, aura: 0.5, haze: 0.5, beam: 1, bulbPop: 1, fx: {} };
  if (t >= tb(5)) { st.master = 1; st.chase = t < tb(6) ? (t - tb(5)) / 2 * 1.06 : 1.2; }
  st.garland = t < tb(13) ? 0 : t < tb(14) ? easeInOut((t - tb(13)) / 1.85) : 1;
  if (t >= tb(14)) { const tau = t - tb(14, 3); st.starY = tau < 0 ? 0.55 * (1 - (1 + tau) * (1 + tau)) : -0.03 * Math.exp(-7 * tau) * Math.sin(tau * 28); st.starLit = tau < 0 ? 0 : smooth(tau / 0.1); st.starBurst = tau < 0 ? 0 : 1.5 * Math.exp(-5 * tau); }
  let c;
  switch (s.code) {
    case 'S01': { st.hero = { cluster: 'fir', anchor: 'A' }; st.heroR = 0.34; st.dof = { div: 8, spread: 1.6 }; const x = lerp(0.07, 0.27, easeInOut(u));
      c = { pos: hp('A', x - 0.012, 0.03, -0.15), tgt: hp('A', x + 0.012, 0.004, 0), fov: 30, near: 0.01 }; st.fade = smooth(lt / 1.6); st.blur = 12 * (1 - smooth(lt / 2.0)); st.fireK = 1.3;
      st.fx = { leak: [[-60, 450, 560, [1, 0.55, 0.22], 0.27]], dust: 1.7, sweep: { u: (lt - 1.5) / 2.1, col: [1, 0.78, 0.5], a: 0.26 } }; break; }
    case 'S02': { const e = easeInOut(u); c = { pos: mix3([-1.7, 0.28, 3.2], HERO_P, e), tgt: mix3([-0.35, 0.7, 0], HERO_T, e), fov: 35 }; st.shaft = 1.3; st.fireK = 1.2; st.fx = { fire: 0.9, dust: 0.5 }; break; }
    case 'S03': { const e = smooth(u); c = { ...orbit(lerp(-0.45, 0.3, e), lerp(3.7, 3.4, e), lerp(0.75, 1.6, e), lerp(1.0, 1.15, e), 0.35), fov: 35 };
      const k61 = hit(t, tb(6), 4.5), tp = t - tb(6, 3), pass = tp < 0 ? 0 : smooth(tp / 0.12) * (1 - smooth((tp - 0.6) / 0.4));     // 6.1 every bulb is on: a pulse. 6.3: a sparkle pass.
      st.boost = 1 + 0.9 * k61 + 0.25 * pass; st.glowK = 1 + 0.35 * k61; st.spill = 1.15 + 1.0 * k61; st.haze = 0.6 + 1.0 * k61; st.aura = 0.6 + 0.8 * k61; st.spark = 1.4 * pass; st.twinkle = 0.28 + 0.4 * pass;
      st.fx = { head: t < tb(6) ? 'chase' : null, fire: 0.6 }; break; }
    case 'S04': { const i = Math.min(3, Math.floor(lt / 0.5)), k = (lt - i * 0.5) / 0.5, d = [0.075, 0.2, 0.15, 0.3][i] * (1 - 0.08 * k), sg = i % 2 ? 1 : -1, cy = [0.022, 0.05, 0.038, 0.075][i];
      st.hero = { cluster: 'fir', anchor: 'A', bulb: i }; st.heroR = 0.34; st.dof = { div: 8, spread: 1.5 }; st.palette = ['warm', 'multi', 'warm', 'multi'][i]; st.size = [0.02, 0.034, 0.03, 0.026][i];
      c = { pos: hp('A', 0.3 + sg * d * 0.45, cy + d * 0.12, -d * 0.9), tgt: hp('A', 0.3, cy, 0), fov: 30, near: 0.008 }; st.aperture = 0.03; st.focus = d; st.subI = i;
      st.bulbPop = 1 + 1.0 * Math.exp(-k * 0.5 * 8); st.boost = 1 + 0.3 * Math.exp(-k * 0.5 * 7); st.twinkle = 0.45; st.fx = { bulbStar: { a: Math.exp(-k * 0.5 * 7), col: [[1, 0.8, 0.5], [1, 0.3, 0.2], [1, 0.84, 0.56], [1, 0.66, 0.26]][i], r: [70, 120, 110, 120][i] } }; break; }
    case 'S05': { const i = Math.min(3, Math.floor(lt / 0.5)), k = lt - i * 0.5, P5 = ['warm', 'cool', 'multi', 'candy'], kk = Math.exp(-k * 7); st.palette = P5[i]; st.pal2 = P5[Math.max(0, i - 1)]; st.subI = i;
      st.swap = i === 0 ? 1.2 : 1.2 * clamp(k / 0.3); st.boost = 1 + 0.4 * kk; st.glowK = 1 + 0.2 * kk; st.spill = 1.3 + 0.8 * kk; st.haze = 0.7 + 0.5 * kk; st.aura = 0.7 + 0.5 * kk; st.fx = { fire: 0.4 };
      c = { pos: mix3([-1.15, 1.27, 4.4], [-1.1, 1.24, 4.05], u), tgt: [-1.0, 1.08, 0], fov: 35 }; st.ui = { panel: 'lights', idx: i, click: lt - i * 0.5 }; break; }
    case 'S06': { const tau = lt - 1.0, a = lerp(-0.22, 0.24, smooth(u)), d = lerp(0.37, 0.28, smooth(u));
      st.hero = { cluster: 'fir', anchor: 'A', red: true }; st.heroR = 0.34; st.dof = { div: 8, spread: 1.4 };
      st.red = { drop: tau < 0 ? 0.22 * (1 - (1 + tau) * (1 + tau)) : 0, swing: tau < 0 ? 0.05 * Math.sin(lt * 5) : 0.34 * Math.exp(-1.25 * tau) * Math.sin(tau * 7.85), dip: tau < 0 ? 0 : -0.055 * Math.exp(-5 * tau) * Math.cos(tau * 16) };
      c = { pos: hp('A', 0.2 + Math.sin(a) * d, -0.06, -Math.cos(a) * d), tgt: hp('A', 0.2, -0.078, 0), fov: 30, near: 0.01 }; st.aperture = 0.032; st.focus = d;
      { const seat = hit(lt, 1.0, 4.5); st.twinkle = 0.5; st.spark = 0.22; st.boost = 1 + 0.12 * hit(lt, 0, 6) + 0.22 * seat + 0.1 * hit(lt, 2.0, 6) + 0.08 * hit(lt, 3.0, 6);
        st.fx = { ballGlint: { a: 0.3 + 0.9 * seat, r: 20 + 46 * seat }, leak: [[1040, 60, 460, [1, 0.68, 0.38], 0.1 + 0.1 * seat]] }; } break; }
    case 'S07': { c = { ...orbit(lerp(-0.32, 0.22, smooth(u)), 4.4, 1.27, 1.08, 0.95), fov: 35 };
      const pi = t < T12 ? Math.floor((t - T11) / 0.25) : 8 + Math.floor((t - T12) / 0.125), last = t < T12 ? T11 + pi * 0.25 : T12 + (pi - 8) * 0.125;
      st.ui = { panel: 'ornaments', idx: pi * 4 + 3, click: t - last, count: tr.orn.list.filter((o) => ornAppear(o) <= t).length };
      { const kk = Math.exp(-(t - last) * (t < T12 ? 9 : 14)); st.boost = 1 + (t < T12 ? 0.24 : 0.12) * kk; st.spill = 1.1 + 0.45 * kk; st.haze = 0.6; st.fx = { pops: 1, fire: 0.5 }; } break; }
    case 'S08': { const e = smooth(u); c = { ...orbit(lerp(0.55, -0.7, e), lerp(2.75, 2.35, e), lerp(2.5, 1.7, e), lerp(1.4, 0.95, e)), fov: 40 };
      { const kk = hit(lt, 0, 6) + hit(lt, 1.0, 6); st.boost = 1 + 0.3 * kk; st.spill = 1.1 + 0.4 * kk; st.haze = 0.6; st.fx = { head: 'garland', glints: 0.5 }; } break; }
    case 'S09': { c = { pos: [0.62, lerp(0.5, 0.62, u), 1.75], tgt: [0, lerp(1.86, 2.0, u), 0], fov: 38 }; { const tau = t - tb(14, 3); st.starSpin = 0.34 + (tau < 0 ? tau * tau * 9 : 0); st.starTilt = 0.62;
        const bk = tau < 0 ? 0 : Math.exp(-tau * 4.5); st.boost = 1 + 0.2 * hit(lt, 0, 6) + 0.9 * bk; st.glowK = 1 + 0.3 * bk; st.spill = 1.1 + 1.1 * bk; st.haze = 0.6 + 0.9 * bk; st.aura = 0.6 + 0.8 * bk; st.fx = { star: 1.5 }; }
      st.flash = 0.85 * easeIn((lt - (dur - 0.14)) / 0.14); break; }
    case 'S10': { st.hero = { cluster: 'fir', anchor: 'B', gold: true }; st.heroR = 0.3; st.dof = { div: 4, spread: 1.6 };
      const C = hp('B', 0.2, -0.096, 0), e = easeInOut(clamp(lt / 3.5)), d = 0.62 * Math.pow(0.072 / 0.62, e), az = 0.74;
      c = { pos: [C[0] + Math.sin(az) * d, C[1] + 0.07 * d, C[2] + Math.cos(az) * d], tgt: C, fov: 32, near: 0.004 }; st.aperture = 0.03; st.focus = d; st.cube = C;
      st.flash = 0.85 * (1 - smooth(lt / 0.14));
      { const sk = clamp((t - tb(16)) / 1.5), s2 = sk * sk; st.twinkle = 0.5 + 0.3 * sk; st.spark = 0.5 + 1.5 * sk; st.boost = 1 + 1.1 * s2; st.glowK = 1 + 0.35 * s2; st.spill = 1.1 + 0.9 * s2; st.aura = 0.6 + 0.8 * s2;      // bar 16: the lights surge with the riser
        const fl = 0.9 + 0.1 * Math.sin(t * 31); st.fx = { leak: [[480, 290, 820, [1, 0.8, 0.5], 0.3 * s2 * fl]], streaks: [[480, 300, 300 + 760 * s2, 7 + 9 * s2, [1, 0.86, 0.6], 0.5 * s2 * fl]] }; }
      if (lt >= 3.5 - 2 / 30 - 1e-6) { const k = clamp((lt - 3.5 + 2 / 30 + 1e-6) / (2 / 30)); st.master = 1 - k; st.lamp = 1 - k; st.fade = lerp(1, 0.22, k); st.fireK = 1 - k; st.shaft = 1 - k; st.aura *= 1 - k;
        st.fx.leak[0][4] *= 1 - k; st.fx.streaks[0][5] *= 1 - k; } break; }
    case 'S11': { c = { pos: mix3([-1.15, 1.34, 5.3], [-1.1, 1.29, 4.5], 0.85 * easeOut(u) + 0.15 * u), tgt: HERO_T, fov: 35 }; { const bi = Math.floor(lt / BEAT + 1e-6), pu = bi === 0 ? 0 : (bi % 2 === 0 ? 0.55 : 0.26) * Math.exp(-(lt - bi * BEAT) * 7), d0 = Math.exp(-lt * 3.5);    // the drop, then a pulse of light on every beat
        st.flash = 0.9 * Math.exp(-lt * 8); st.boost = 1 + 1.3 * d0 + pu; st.glowK = 1 + 0.45 * d0 + 0.4 * pu; st.spill = 1.25 + 1.7 * d0 + 1.4 * pu; st.haze = 0.8 + 1.1 * d0 + 0.7 * pu; st.aura = 0.8 + 1.3 * d0 + 0.7 * pu; st.spark = 0.7; st.fireK = 1.15 + 0.5 * d0; st.shaft = 1.2;
        st.fx = { burst: { a: 0.6 * Math.exp(-lt * 2.3) + 0.14 * pu, rot: 0.2 + lt * 0.1 }, star: 1 + 1.2 * d0 + pu, fire: 1.1, glints: 0.7 }; } break; }
    case 'S12': { c = { ...orbit(lerp(-0.55, 0.5, 0.6 * smooth(u) + 0.4 * u), 3.0, 0.4, 1.3, 0), fov: 37 };
      { const e1 = smooth(lt / 0.15) * (1 - smooth((lt - 1.85) / 0.15)), e2 = smooth((lt - 2.0) / 0.2), pk = Math.exp(-((lt / BEAT + 1e-6) % 1) * BEAT * 7);     // bar 19 Chase: a band of light climbs the string every beat. bar 20 Twinkle.
        st.wave = 0.92 * e1; st.waveK = TAU * 5; st.waveP = TAU * lt / BEAT; st.spark = 1.6 * e2; st.twinkle = 0.28 + 0.4 * e2; st.boost = 1.15 + 0.3 * pk; st.glowK = 1.05 + 0.15 * pk; st.spill = 1.3 + 0.6 * pk; st.haze = 0.9 + 0.3 * pk; st.aura = 0.9; st.fireK = 1.2; st.shaft = 1.2; st.subI = lt < 2.0 ? 0 : 1;
        st.fx = { star: 1.1 + 0.4 * pk, fire: 1.3, glints: 1 }; } break; }
    case 'S13': { const i = Math.min(3, Math.floor(lt)), k = lt - i, TH = ['classic', 'winter', 'rustic', 'retro'], kk = Math.exp(-k * 6); st.theme = TH[i]; st.palette = THEMES[st.theme].lights; st.pal2 = THEMES[TH[Math.max(0, i - 1)]].lights; st.snow = THEMES[st.theme].snow; st.subI = i;
      st.swap = i === 0 ? 1.2 : 1.2 * clamp(k / 0.36); st.boost = 1 + 0.3 * kk; st.glowK = 1 + 0.1 * kk; st.spill = 1.3 + 1.0 * kk; st.haze = 0.7 + 0.3 * kk; st.aura = 0.7 + 0.6 * kk; st.flash = i > 0 ? 0.07 * Math.exp(-k * 12) : 0;
      st.fx = { wipe: i > 0 ? { u: k / 0.45, a: 0.26 } : null, pops: 0.38, glints: 0.4, star: 0.8 + 0.8 * kk, fire: 0.5 };
      c = { pos: [-1.12, 1.26, 4.3], tgt: [-1.0, 1.08, 0], fov: 35 - 0.8 * Math.exp(-(lt - i) * 9) }; st.ui = { panel: 'themes', idx: i, click: lt - i }; break; }
    case 'S14': { const turnAt = (x) => { const i = Math.min(3, Math.floor(x)), tau = x - i, nx = i + 1 - x; return 0.3 * x + i * Math.PI + (Math.PI - 0.6) * (easeOut(tau / 0.35) - 1) + (i < 3 && nx < 0.14 ? 0.6 * Math.pow(1 - nx / 0.14, 2) : 0); };
      const i = Math.min(3, Math.floor(lt)); st.species = ['fraser', 'noble', 'spruce', 'aluminum'][i]; st.theme = ['classic', 'classic', 'winter', 'retro'][i]; st.palette = ['warm', 'warm', 'cool', 'off'][i]; st.snow = i === 2 ? 0.35 : 0; st.subI = i;
      if (i === 3) { st.master = 0; st.wheel = wheelCol(t); st.wheelAmb = 0.55; st.silver = 0.25; }
      { const k = lt - i, kk = i > 0 && i < 3 ? hit(k, 0.5, 6) : 0; if (i > 0 && i < 3) st.chase = 1.2 * clamp(k / 0.5);       // after each swap the lights race back up the new tree
        st.boost = 1 + 0.5 * kk; st.glowK = 1 + 0.2 * kk; st.spill = 1.3 + 0.8 * kk; st.haze = 0.7 + 0.5 * kk; st.aura = 0.7; st.fx = { glints: i === 3 ? 0 : 0.4, foil: i === 3 ? 1 : 0, star: 0.8, fire: 0.5 }; }
      st.turn = turnAt(lt); st.smear = clamp((Math.abs(turnAt(lt + 1 / 60) - turnAt(lt - 1 / 60)) * 30 - 0.3) * 3.2, 0, 64);
      c = { pos: [-1.12, 1.26, 4.3], tgt: [-1.0, 1.08, 0], fov: 35 }; st.ui = { panel: 'tree', idx: i, click: lt - i, enter: 9, exit: (lt - (dur - 0.5)) / 0.3, sub: `${SUB.S14[i].toUpperCase()}  ·  7.5 FT  ·  FIRESIDE LIVING ROOM` }; whipOut(st, lt, dur); break; }
    case 'S15': { st.room = 'studio'; st.species = 'aluminum'; st.theme = 'retro'; st.palette = 'off'; st.master = 0; st.wheel = wheelCol(t); st.wheelAmb = 0.6; st.silver = 0.55;
      c = { ...orbit(lerp(0.2, 0.5, u), 4.1, 1.5, 0.93, 0), fov: 40 }; whipIn(st, lt);
      st.beam = 1 + 0.9 * hit(lt, 0.2, 4); st.fx = { foil: 1.4, star: 1, wheelFlare: 1 }; break; }
    case 'S16': { st.room = 'studio'; st.species = 'aluminum'; st.theme = 'retro'; st.wheel = wheelCol(t); st.wheelAmb = 0.6; st.silver = 0.7; st.palette = 'wheel'; st.master = 1; st.size = 0.015; st.twinkle = 0.85;
      st.hero = { cluster: 'foil', anchor: 'A' }; st.heroR = 0.34; st.dof = { div: 8, spread: 1.5 }; const x = lerp(0.1, 0.21, u);
      c = { pos: hp('A', x, 0.035, -0.17), tgt: hp('A', x + 0.02, 0.0, 0), fov: 30, near: 0.01 }; st.aperture = 0.03; st.focus = 0.17; whipOut(st, lt, dur);
      st.spark = 1.0; st.fx = { foilMacro: 1 }; break; }
    case 'S17': { st.room = 'cabin'; st.species = 'spruce'; st.theme = 'winter'; st.palette = 'cool'; st.snow = 0.5;
      c = { pos: [lerp(-1.75, -0.55, 0.5 * smooth(u) + 0.5 * u), 1.25, 4.2], tgt: [lerp(-0.8, -0.6, u), 1.1, 0], fov: 35 }; whipIn(st, lt);
      { const kk = hit(lt, 0.2, 4); st.shaft = 1.4; st.twinkle = 0.45; st.spark = 1.0; st.boost = 1.1 + 0.6 * kk; st.glowK = 1.05 + 0.2 * kk; st.spill = 1.5 + 0.8 * kk; st.haze = 0.9 + 0.4 * kk; st.aura = 0.9; st.fx = { star: 1 + 0.6 * kk, stove: 0.8, glints: 0.6 }; } break; }
    case 'S18': { st.room = 'cabin'; st.species = 'spruce'; st.theme = 'winter'; st.palette = 'cool'; st.subI = Math.min(3, Math.floor(lt / 0.5));
      const lv = lt < 0.5 ? 0 : lt < 1.0 ? 0.45 * smooth((lt - 0.5) / 0.1) : lerp(0.45, 1, smooth((lt - 1.0) / 0.1));
      st.hero = { cluster: 'fir', anchor: 'A', snow: lv, flakes: lv > 0 }; st.snow = lv * 0.9; st.heroR = 0.34; st.dof = { div: 8, spread: 1.5 };
      c = { pos: hp('A', 0.165, 0.03, -0.2), tgt: hp('A', 0.175, 0.006, 0), fov: 30 * (1 - 0.015 * u), near: 0.01 }; st.aperture = 0.03; st.focus = 0.2;
      st.shaft = 1.3; st.twinkle = 0.45; st.spark = lt < 1.5 ? 0.8 : 0.2; st.fx = { snow: { level: lv, burst: hit(lt, 0.5, 5) + hit(lt, 1.0, 5), rate: lt < 1.5 ? 1 : 0.3 } }; break; }
    case 'S19': { st.lamp = 1 - 0.97 * smooth(lt / 1.3); st.ornDim = lerp(0.62, 1, st.lamp); st.halo = lerp(3.9, 3, st.lamp); st.boost = lerp(1.35, 1, st.lamp); st.hero = { cluster: 'fir', anchor: 'C', red: true, redX: 0.24 }; st.heroR = 0.16;
      const tip = hp('C', 0.3, 0, 0), e = u * u; c = { pos: mix3([tip[0] + 0.1, tip[1] + 0.02, tip[2] + 0.42], [-0.9, 1.3, 3.7], e), tgt: mix3([tip[0], tip[1] - 0.05, tip[2]], [-0.85, 1.1, 0], smooth(u)), fov: 35 };
      st.ui = { top: 'lightsout', click: lt };
      { const D = 1 - st.lamp, br = breath(t); st.spill = lerp(1.1, 1.45, D) * br; st.fireK = lerp(1.1, 1.0, D); st.shaft = lerp(1.1, 1.6, D); st.haze = lerp(0.6, 1.1, D) * br; st.aura = lerp(0.6, 1.0, D) * br; st.boost *= br; st.glowK = lerp(1, 1.06, D) * br; st.twinkle = 0.2;
        st.fx = { star: lerp(0.8, 1.5, D) * br, fire: 0.5 + 0.8 * D, ballGlint: { a: 0.45 * (1 - smooth(u / 0.45)), r: 30 } }; } break; }
    case 'S20': { st.lamp = 0.03; st.ornDim = 0.62; st.halo = 3.9; st.boost = 1.35; const e = easeOut(Math.min(lt, 3.0) / 3.4);
      c = { pos: mix3([-0.9, 1.3, 3.7], [-1.3, 2.05, 5.7], e), tgt: mix3([-0.85, 1.1, 0], [-0.95, 1.0, 0], e), fov: 35 }; st.ui = { top: 'camera', click: lt - 3.0, lightsOut: true };
      { const br = breath(t); st.spill = 1.45 * br; st.fireK = 1.0; st.shaft = 1.6; st.haze = 1.1 * br; st.aura = 1.0 * br; st.boost *= br; st.glowK = 1.06 * br; st.twinkle = 0.2; st.fx = { star: 1.5 * br, fire: 1.3 }; } break; }
    default: { st.lamp = 0.03; c = { pos: HERO_P, tgt: HERO_T, fov: 35 }; }
  }
  if (SUB[s.code]) st.sub = SUB[s.code][st.subI];
  st.cam = c; return st;
}

const _v = new THREE.Vector3();
function apply(st, t) {
  if (st.palette === 'wheel') PALETTES.wheel = [st.wheel, st.wheel, st.wheel, st.wheel, st.wheel];
  U.master.value = st.master; U.chase.value = st.chase; U.size.value = st.size; U.halo.value = st.aperture > 0 ? 1 : st.halo; U.twinkle.value = st.twinkle; U.boost.value = st.boost; U.time.value = t; U.snow.value = st.snow; U.focus.value = st.focus; U.aperture.value = st.aperture;
  U.swap.value = st.swap; U.ign.value = st.ign; U.wave.value = st.wave; U.waveK.value = st.waveK; U.waveP.value = st.waveP; U.spark.value = st.spark; U.shift.value = st.shift; U.glowK.value = st.glowK; U.haze.value = st.haze;
  const g = mix3(avg(st.pal2 || st.palette), avg(st.palette), clamp(st.swap));          // the room takes the colour of the string, and follows a colour change up the tree
  const rr = updateRooms(rooms, { room: st.room, lamp: st.lamp, lights: st.master * clamp(st.chase), glowCol: g, wheel: st.wheel, spill: st.spill * (0.7 + 0.3 * st.boost), fireK: st.fireK, shaft: st.shaft, aura: st.aura, beam: st.beam }, t), a = rr.treeAmb, wa = st.wheelAmb || 0, si = st.silver || 0;
  st.fire = rr.fire || 0; st.glowAvg = g;
  U.amb.value.setRGB(a[0] + si + st.wheel[0] * wa, a[1] + si + st.wheel[1] * wa, a[2] + si * 1.05 + st.wheel[2] * wa);
  { const lit = st.master * clamp(st.chase) * 0.3 * st.spill, k = st.room === 'studio' ? 0.5 : 1; st.floorDim = [0, 1, 2].map((i) => k * clamp(0.16 + a[i] * 0.95 + g[i] * lit + st.wheel[i] * wa * 0.5, 0, 1.15)); }
  updateTree(tr, st, t); mirror.visible = st.room === 'studio' && st.species === 'aluminum';
  const h = st.hero || {}, hg = h.cluster === 'fir' ? tr.heroFir : h.cluster === 'foil' ? tr.heroFoil : null;
  tr.heroFir.visible = h.cluster === 'fir'; tr.heroFoil.visible = h.cluster === 'foil';
  if (hg) { placeHero(hg, ANCH[h.anchor]); if (st.red && st.red.dip) { hg.rotateZ(st.red.dip); hg.updateMatrixWorld(true); } setHeroSnow(hg, h.snow || 0); U.hero.value.fromArray(hp(h.anchor, 0.2, 0, 0)); }
  U.heroR.value = hg ? st.heroR : 0;
  const c = st.cam; tr.redBall.visible = !!h.red;
  if (h.red) { const p = hp(h.anchor, h.redX ?? 0.2, 0, 0); tr.redBall.position.set(p[0], p[1] + (st.red ? st.red.drop : 0), p[2]); tr.redBall.rotation.set(0, Math.atan2(c.pos[0] - p[0], c.pos[2] - p[2]), st.red ? st.red.swing : 0.02 * Math.sin(t * 1.7)); }
  tr.goldBall.visible = !!h.gold; if (h.gold) { const p = hp(h.anchor, 0.2, 0, 0); tr.goldBall.position.set(p[0], p[1], p[2]); }
  tr.heroBulbs.forEach((b, i) => { b.visible = h.bulb === i; if (b.visible) { const p = hp(h.anchor, 0.3, 0.004, 0); b.position.set(p[0], p[1], p[2]); b.rotation.set(0.12, 0, i % 2 ? 0.18 : -0.18);
    b.userData.glow.scale.setScalar(b.userData.s0 * (0.6 + 0.4 * st.bulbPop)); b.userData.glow.material.color.copy(b.userData.c0).multiplyScalar(0.55 + 0.45 * st.bulbPop);
    if (b.userData.bub) b.userData.bub.forEach((m, k) => m.position.set(0, 0.046 + ((t * 0.9 + k / 3) % 1) * 0.066, 0.0035)); } });
  flakes.visible = !!h.flakes; if (h.flakes) { flakes.position.copy(tr.heroFir.position); flakes.quaternion.copy(tr.heroFir.quaternion); flakes.children.forEach((p) => { p.material.uniforms.uT.value = t; }); }
  cam.fov = c.fov; cam.near = c.near || 0.05; cam.far = 60; cam.position.fromArray(c.pos); cam.up.set(0, 1, 0); cam.lookAt(_v.fromArray(c.tgt)); if (st.yaw) cam.rotateY(st.yaw); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
}

function drawGL(st) {
  if (st.cube) { const ap = U.aperture.value; U.aperture.value = 0; renderer.autoClear = true; const hid = [tr.goldBall, tr.garland, ...tr.orn.meshes].filter((o) => o.visible); hid.forEach((o) => { o.visible = false; }); tr.cubeCam.position.fromArray(st.cube); tr.cubeCam.update(renderer, scene); hid.forEach((o) => { o.visible = true; }); renderer.autoClear = false; U.aperture.value = ap; }
  if (st.dof) { const w = Math.round(W / st.dof.div), h = Math.round(H / st.dof.div); if (rt.width !== w) rt.setSize(w, h); qMat.uniforms.uPx.value.set(st.dof.spread / w, st.dof.spread / h);
    cam.layers.set(0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(qScene, qCam); renderer.clearDepth();
    cam.layers.set(1); cam.layers.enable(2); renderer.render(scene, cam);
  } else { cam.layers.enableAll(); renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, cam); }
}

// ---------- flat light on top of the 3D picture: flares, rays, glints, sweeps. Drawn into the picture before whips, blur and the photo. ----------
const _p = new THREE.Vector3(), _q = new THREE.Vector3();
function proj(x, y, z) {                    // world point -> screen. d is the distance in front of the camera, k is pixels per metre there.
  _q.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const d = -_q.z; _p.set(x, y, z).project(cam);
  return { x: (_p.x * 0.5 + 0.5) * W, y: (0.5 - _p.y * 0.5) * H, d, k: (H / 2) / Math.tan(cam.fov * Math.PI / 360) / Math.max(d, 0.01), ok: d > 0.05 };
}
const inView = (q, m = 120) => q.ok && q.x > -m && q.x < W + m && q.y > -m && q.y < H + m;
function treeW(st, x, y, z, sc = 1) { const a = st.turn || 0, c = Math.cos(a), s = Math.sin(a); return [(x * c + z * s) * sc, y, (-x * s + z * c) * sc]; }     // a point on the tree -> the room
function facing(w) { const n = Math.hypot(w[0], w[2]) || 1, vx = cam.position.x - w[0], vy = cam.position.y - w[1], vz = cam.position.z - w[2], vl = Math.hypot(vx, vy, vz) || 1; return (w[0] * vx + w[2] * vz) / (n * vl); }
function treeClear(pt) {                     // 1 = the camera can see pt past the tree, 0 = the tree is in the way
  let m = 1; const c = cam.position; for (let i = 1; i < 16; i++) { const u = i / 16, y = lerp(c.y, pt[1], u); if (y < YB || y > YT) continue; m = Math.min(m, clamp((Math.hypot(lerp(c.x, pt[0], u), lerp(c.z, pt[2], u)) - env(y) * 0.78) / 0.2)); } return m;
}
const HERO_AX = [[[0, 0, 0], [1, 0, 0], 0.36], [[0.11, 0, 0], [0.74, 0.04, 0.67], 0.17], [[0.19, 0, 0], [0.76, 0.02, -0.65], 0.15], [[0.05, 0, 0], [0.8, -0.05, -0.6], 0.1]];
function drawFx(g, st, t) {
  const fx = st.fx || {}, sp = SPECIES[st.species], th = THEMES[st.theme], macro = !!st.dof, lit = st.master * clamp(st.chase);
  if (fx.leak) for (const [x, y, r, col, a] of fx.leak) glow(g, x, y, r, col, a * (0.85 + 0.15 * (st.fire || 1)));
  if (fx.streaks) for (const [x, y, len, thk, col, a] of fx.streaks) streak(g, x, y, len, thk, col, a);
  if (fx.sweep) { const u = clamp(fx.sweep.u); band(g, lerp(-220, 1180, u), 270, 0.42, 190, fx.sweep.col, fx.sweep.a * Math.sin(Math.PI * u)); }
  if (fx.dust) for (let i = 0; i < 22; i++) { const x = (hash(i * 3.1) * W + t * (5 + 9 * hash(i * 1.7))) % W, y = (hash(i * 7.7) * H + H - t * (2 + 5 * hash(i * 2.3))) % H, a = fx.dust * 0.16 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.9 + hash(i) * 1.6) + i * 2.4), 2);
    glow(g, x, y, 3 + 9 * hash(i * 5.3), [1, 0.82, 0.56], a); }
  // The fire, the lamp and the stove throw a streak across the lens when they are in shot.
  if (fx.fire && st.room === 'fireside') { const q = proj(-2.25, 0.42, -0.9); if (inView(q, 200)) flare(g, q.x, q.y, W, H, [1, 0.56, 0.24], fx.fire * (st.fire || 0) * treeClear([-2.25, 0.42, -0.9]), clamp(q.k / 190, 0.5, 1.6)); }
  if (fx.stove && st.room === 'cabin') { const q = proj(-3.0, 0.45, -0.84); if (inView(q, 200)) flare(g, q.x, q.y, W, H, [1, 0.52, 0.22], fx.stove * (0.72 + 0.28 * noise(t * 6.1, 11)), 0.7); }
  if (fx.wheelFlare) { const q = proj(1.14, 0.3, 1.22); if (inView(q, 200)) { glow(g, q.x, q.y, 90, st.wheel, 0.5 * fx.wheelFlare); streak(g, q.x, q.y, 330, 9, st.wheel, 0.42 * fx.wheelFlare); }
    for (const sx of [-1, 1]) { const b = proj(sx * 2.9, 1.55, -1.6); if (inView(b, 200)) streak(g, b.x, b.y, 250, 8, [0.7, 0.8, 1], 0.24); } }
  if (macro || st.room === 'none') { /* close-ups get their own light below */ }
  // The drop: rays of light break out from the tree.
  if (fx.burst) { const q = proj(0, 1.2, 0); glow(g, q.x, q.y, 430, [1, 0.84, 0.58], fx.burst.a * 0.34); rays(g, q.x, q.y, 20, 640, 16, [1, 0.86, 0.6], fx.burst.a * 0.6, fx.burst.rot, 0.55, 0.16); }
  // A band of light crosses the tree when a theme is picked.
  if (fx.wipe) { const u = clamp(fx.wipe.u); if (u < 1) { const top = proj(0, 2.22, 0), bl = proj(-0.86, 0.3, 0), br = proj(0.86, 0.3, 0), col = st.glowAvg.map((v) => 0.45 + 0.55 * v);
      g.save(); g.beginPath(); g.moveTo(top.x, top.y - 10); g.lineTo(br.x, br.y); g.lineTo(bl.x, bl.y); g.closePath(); g.clip();
      band(g, lerp(bl.x - 60, br.x + 60, u), (top.y + bl.y) / 2, 0.3, 80, col, fx.wipe.a * Math.sin(Math.PI * u)); g.restore(); } }
  // The first bulb of the chase carries a spark up the tree.
  if (fx.head === 'chase' && lit > 0 && st.chase < 1.05) { const N = tr.bulbs.N, hi = Math.floor(clamp(st.chase) * (N - 1));
    for (let j = 0; j < 5; j++) { const i = hi - j * 3; if (i < 0) break; const w = treeW(st, tr.bulbs.pos[i * 3], tr.bulbs.pos[i * 3 + 1], tr.bulbs.pos[i * 3 + 2], sp.scale), q = proj(w[0], w[1], w[2]), f = clamp(0.35 + facing(w) * 1.6, 0.2, 1) / (1 + j * 0.9);
      if (inView(q)) { glint(g, q.x, q.y, (j ? 16 : 34) * clamp(q.k / 190, 0.6, 2), [1, 0.9, 0.7], 0.95 * f, 0.4); if (!j) glow(g, q.x, q.y, 70 * clamp(q.k / 190, 0.6, 2), [1, 0.78, 0.46], 0.4 * f); } } }
  // The garland draws on with a spark at its tip, and a shimmer runs along what is already there.
  if (fx.head === 'garland' && st.garland > 0.002) { const gp = clamp(st.garland);
    if (gp < 0.999) for (let j = 0; j < 7; j++) { const pt = garlandPoint(Math.max(0, gp - j * 0.007), _q), w = treeW(st, pt.x, pt.y, pt.z, sp.scale), q = proj(w[0], w[1], w[2]), f = clamp(0.3 + facing(w) * 1.6, 0.15, 1) / (1 + j * 0.8);
      if (inView(q)) { glint(g, q.x, q.y, (j ? 13 : 30) * clamp(q.k / 220, 0.6, 2), [1, 0.92, 0.72], f, 0.3 + j); if (!j) glow(g, q.x, q.y, 60, [1, 0.8, 0.5], 0.4 * f); } }
    for (let j = 0; j < 70; j++) { const uu = (j + 0.5) / 70 * gp, I = Math.pow(Math.max(0, Math.sin(uu * 150 - t * 15)), 10); if (I < 0.05) continue; const pt = garlandPoint(uu, _q), w = treeW(st, pt.x, pt.y, pt.z, sp.scale), f = facing(w); if (f < 0.1) continue;
      const q = proj(w[0], w[1], w[2]); if (inView(q)) glint(g, q.x, q.y, 9 * clamp(q.k / 220, 0.6, 2), [1, 0.94, 0.8], 0.75 * I * clamp(f * 2), 0.5); } }
  // Ornaments: a sparkle as each one lands, and glints that come and go as the camera or the tree moves.
  if ((fx.pops || fx.glints) && !macro) { const az = Math.atan2(cam.position.x, cam.position.z) - (st.turn || 0);
    for (const o of tr.orn.list) { const tau = st.ornT(o); if (tau < 0) continue; const w = treeW(st, o.p.x, o.p.y - o.drop - o.size, o.p.z, sp.scale), f = facing(w); if (f < 0.12) continue;
      const q = proj(w[0], w[1], w[2]); if (!inView(q, 20)) continue; const r = o.size * q.k, gx = q.x - r * 0.32, gy = q.y - r * 0.36;
      if (fx.pops && tau < 0.36) { if (o.rnd < fx.pops) { const e = 1 - tau / 0.36; glint(g, gx, gy, (5 + 15 * e) * clamp(q.k / 190, 0.7, 2), [1, 0.96, 0.86], 0.9 * e * clamp(f * 2.5), 0.2); } }
      else if (fx.glints) { const I = Math.pow(Math.max(0, Math.sin(o.phase * 3 + az * 11 + t * 1.1 + o.rnd * 20)), 16); if (I > 0.04) glint(g, gx, gy, (5 + 11 * I) * clamp(q.k / 190, 0.7, 2.2), [1, 0.96, 0.88], 0.85 * I * fx.glints * clamp(f * 2.5) * (0.35 + 0.65 * clamp(st.lamp + lit)), 0.2); } } }
  // Foil sparkle on the aluminum tree.
  if (fx.foil && !macro) for (let j = 0; j < 90; j++) { const y = lerp(0.5, 1.96, hash(j * 1.7)), a = hash(j * 5.3) * TAU, rad = env(y) * (0.7 + 0.3 * hash(j * 9.1)), I = Math.pow(noise(t * 5.5 + j * 3.3, j), 5); if (I < 0.05) continue;
    const w = treeW(st, Math.sin(a) * rad, y, Math.cos(a) * rad, sp.scale), f = facing(w); if (f < 0.05) continue; const q = proj(w[0], w[1], w[2]); if (!inView(q, 20)) continue;
    glint(g, q.x, q.y, (6 + 17 * I) * clamp(q.k / 150, 0.7, 2), mix3([1, 1, 1], st.wheel, 0.55), Math.min(1, 1.5 * I) * fx.foil * clamp(f * 3), 0.2 + hash(j) * 0.5); }
  // The star throws rays and a streak once it is lit.
  if (fx.star && st.starY != null && st.starLit > 0 && !macro) { const q = proj(0, 2.2 + st.starY, 0); if (inView(q, 160)) { const sc = clamp(q.k / 190, 0.6, 3.2), col = th.star.map((v) => 0.4 + 0.6 * v), b = st.starBurst || 0, a = st.starLit * fx.star, tw = 0.86 + 0.14 * Math.sin(t * 5.3);
      glow(g, q.x, q.y, (40 + 80 * b) * sc, col, 0.3 * a); rays(g, q.x, q.y, 6, (42 + 150 * b) * sc * tw, 2.3 * sc, col, clamp(0.55 * a + 0.3 * b), 0.26 + t * 0.22);
      rays(g, q.x, q.y, 6, (22 + 60 * b) * sc, 1.6 * sc, col, clamp(0.3 * a), 0.26 + t * 0.22 + Math.PI / 6); streak(g, q.x, q.y, (150 + 380 * b) * sc, 4.5 * sc, col, clamp(0.26 * a + 0.3 * b)); } }
  // Close-ups.
  if (fx.bulbStar) { const b = tr.heroBulbs.find((x) => x.visible); if (b) { b.userData.glow.getWorldPosition(_q); const q = proj(_q.x, _q.y, _q.z), a = fx.bulbStar.a;
      glint(g, q.x, q.y, fx.bulbStar.r * (0.45 + 0.85 * a), fx.bulbStar.col, 0.2 + 0.7 * a, 0.35); streak(g, q.x, q.y, 520, 10, fx.bulbStar.col, 0.12 + 0.45 * a); } }
  if (fx.ballGlint && tr.redBall.visible) { tr.redBall.updateMatrixWorld(true); tr.redBall.userData.sphere.getWorldPosition(_q); const q = proj(_q.x, _q.y, _q.z), r = 0.04 * q.k;
    if (inView(q)) { glint(g, q.x - r * 0.36, q.y - r * 0.42, fx.ballGlint.r, [1, 0.95, 0.9], fx.ballGlint.a, 0.3); streak(g, q.x - r * 0.36, q.y - r * 0.42, fx.ballGlint.r * 5, 3.5, [1, 0.9, 0.8], fx.ballGlint.a * 0.5); } }
  if (fx.foilMacro) { tr.heroFoil.updateMatrixWorld(true); for (let j = 0; j < 46; j++) { const [o, d, L] = HERO_AX[j % 4], s2 = hash(j * 2.9) * L, I = Math.pow(noise(t * 6 + j * 2.1, j + 40), 4); if (I < 0.04) continue;
      _q.set(o[0] + d[0] * s2 + (hash(j * 4.1) - 0.5) * 0.03, o[1] + d[1] * s2 + (hash(j * 6.7) - 0.3) * 0.03, o[2] + d[2] * s2 + (hash(j * 8.3) - 0.5) * 0.03).applyMatrix4(tr.heroFoil.matrixWorld); const q = proj(_q.x, _q.y, _q.z);
      if (inView(q, 30)) glint(g, q.x, q.y, 10 + 40 * I, mix3([1, 1, 1], st.wheel, 0.5), Math.min(1, 1.4 * I), 0.3 + hash(j) * 0.6); } }
  if (fx.snow && fx.snow.level > 0.02) { tr.heroFir.updateMatrixWorld(true); const pts = tr.heroFir.userData.snowPts, lv = fx.snow.level;
    for (let i = 0; i < pts.length; i += 2) { const sv = pts[i]; if (smooth((lv - sv.thr * 0.8) / 0.25) < 0.4) continue; const I = Math.pow(noise(t * 4.2 * fx.snow.rate + i * 1.9, i), 4) * 1.3 + fx.snow.burst * hash(i * 3.3) * 0.9; if (I < 0.08) continue;
      _q.copy(sv.p).applyMatrix4(tr.heroFir.matrixWorld); const q = proj(_q.x, _q.y, _q.z); if (inView(q, 20)) { const m = Math.min(1, I); glint(g, q.x, q.y - 2, 9 + 26 * m, [0.8, 0.9, 1], m, 0.4 + hash(i) * 0.5); } } }
}

const thumbs = {}; const S20 = byCode.S20, SNAP = S20.t0 + 3.0;
async function loadThumbs() { const codes = [...new Set(SH.flatMap((s) => s.look))]; await Promise.all(codes.map((c) => new Promise((res) => { const im = new Image(); im.onload = () => { thumbs[c] = im; res(); }; im.onerror = () => res(); im.src = `targets/${c}.jpg`; }))); }

function frame(f, opts = {}) {
  const t = f / FPS, s = shotAt(t), lt = t - s.t0; let tg = t, photo = -1, card = 0, fadeOut = 1;
  if (s.code === 'S20' && t >= SNAP) { tg = SNAP; photo = t - SNAP; }
  if (s.code === 'S21') { tg = SNAP; photo = 2; card = smooth(lt / 0.7); fadeOut = 1 - smooth((lt - 2.0) / 1.9); }
  const st = state(tg), needGL = card < 1;
  if (needGL) { apply(st, tg); drawGL(st); pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.globalAlpha = 1; pctx.globalCompositeOperation = 'source-over'; pctx.drawImage(glc, 0, 0); pctx.globalCompositeOperation = 'lighter'; drawFx(pctx, st, tg); pctx.globalCompositeOperation = 'source-over'; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (needGL) {
    if (photo >= 0) drawPhoto(ctx, pic, photo);
    else if (st.smear > 1.5) { const n = 16, sm = st.smear; for (let i = 0; i < n; i++) { ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(pic, -sm + (i / (n - 1) - 0.5) * sm, 0, W + 2 * sm, H); } ctx.globalAlpha = 1; }
    else if (st.blur > 0.3) { ctx.filter = `blur(${st.blur.toFixed(1)}px)`; ctx.drawImage(pic, -24, -13.5, W + 48, H + 27); ctx.filter = 'none'; }
    else ctx.drawImage(pic, 0, 0);
  }
  if (st.ui && photo < 0 && !opts.clean) { if (st.ui.panel) drawPanel(ctx, st.ui, lt); if (st.ui.panel || st.ui.top) drawTop(ctx, st.ui, lt); }
  const fl = photo >= 0 ? Math.exp(-photo * 9) : st.flash; if (fl > 0.004) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = photo >= 0 ? `rgba(255,255,255,${fl})` : `rgba(255,236,200,${clamp(fl)})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  if (st.fade < 0.999 && photo < 0) { ctx.fillStyle = `rgba(0,0,0,${1 - st.fade})`; ctx.fillRect(0, 0, W, H); }
  if (card > 0) drawCard(ctx, card, lt);
  if (fadeOut < 0.999) { ctx.fillStyle = `rgba(0,0,0,${1 - fadeOut})`; ctx.fillRect(0, 0, W, H); }
  if (!opts.clean) { const bi = Math.floor(t / BEAT + 1e-6), look = s.look.length ? s.look[Math.min(s.look.length - 1, s.look.length === 4 ? st.subI : 0)] : null;
    drawLabels(ctx, { shot: s, sec: PLAN.sections.find((x) => x.id === s.section), t, bar: Math.floor(bi / 4) + 1, beat: bi % 4 + 1, sub: s.code === 'S21' ? null : state(t).sub, left: !!(st.ui && st.ui.panel) && photo < 0, thumb: look ? thumbs[look] : null, look, plan: PLAN }); }
}

await loadThumbs();
await Promise.all(['400 12px Satoshi', '500 12px Satoshi', '700 12px Satoshi', '400 60px Boska'].map((f) => document.fonts.load(f)));
window.PLAN = PLAN;
window.renderFrame = (f, clean) => { frame(f, { clean: !!clean }); return out.toDataURL('image/jpeg', 0.92); };
window.shotFrame = (code, u, clean) => { const s = byCode[code]; return window.renderFrame(Math.min(s.f1 - 1, Math.round(s.f0 + u * (s.f1 - s.f0))), clean); };
window.timeFrames = (f0, n) => { const a = performance.now(); for (let i = 0; i < n; i++) frame(f0 + i); renderer.getContext().finish(); return (performance.now() - a) / n; };
window.info = { tris: () => renderer.info.render.triangles, calls: () => renderer.info.render.calls, cards: Object.fromEntries(Object.entries(tr.cards).map(([k, m]) => [k, m.count])), ornaments: tr.orn.list.length, bulbs: tr.bulbs.N };
window.ready = true;
