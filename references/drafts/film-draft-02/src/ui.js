// Christmas Tree Builder, film draft 02. Flat 2D stand-ins: the app panel, the review labels, the photo print and the end card.
import { clamp, lerp, smooth, easeOut, easeIn, rng } from './util.js';
import { glow, glint, rays } from './fx.js';
const INK = '#F4ECDD', GOLD = '#D9AE6A', BG = '#0B0907', W = 960, H = 540;
const ink = (a) => `rgba(244,236,221,${a})`;
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function txt(g, s, x, y, o = {}) {
  g.font = `${o.w || 500} ${o.size || 10}px ${o.font || 'Satoshi'}`; g.fillStyle = o.col || INK; g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic';
  g.letterSpacing = (o.ls || 0) + 'px'; g.fillText(s, x, y); const w = g.measureText(s).width; g.letterSpacing = '0px'; return w;
}
const RAIL = ['Themes', 'Tree', 'Lights', 'Ornaments', 'Garland', 'Topper', 'Base', 'Room'];
const SETS = [['Warm White', ['#ffc878']], ['Cool White', ['#cfe2ff']], ['Multicolor', ['#ff3a2a', '#2fd65a', '#3d6dff', '#ffc02a', '#ff4fd0']], ['Candy Cane', ['#ff2a2a', '#fff4ea']], ['Frost', ['#9fd0ff', '#eaf4ff']]];
const TH = [['Classic Red and Gold', ['#c8121a', '#e0a83c', '#f2d79a']], ['Scandinavian', ['#d9d2c4', '#b5332c', '#8a6a48']], ['1950s Vintage', ['#e2577a', '#3fb6a8', '#f2c14e']], ['Winter White', ['#f5f8ff', '#b9c8e0', '#8cc2f5']], ['Rustic Lodge', ['#bd5a1f', '#75432a', '#dbc79a']], ['Retro Rainbow', ['#ff3894', '#14cccc', '#94e624']]];
const SP = [['Fraser Fir', '#2f6e3d'], ['Noble Fir', '#3f7d68'], ['Blue Spruce', '#7fa8a8'], ['Aluminum 1965', '#dfe3ea']];
const ORN = ['#d9a83c', '#1f8a55', '#2a3f8a', '#f0e6d2', '#c9ced6', '#bfd6e6', '#c8121a', '#d9a83c', '#3fa08a'];

function cursor(g, x, y, click) {
  const k = clamp(click / 0.28); if (click >= 0 && k < 1) { g.strokeStyle = `rgba(217,174,106,${1 - k})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5 + 20 * k, 0, 7); g.stroke(); }
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 13); g.lineTo(x + 3.6, y + 9.6); g.lineTo(x + 9.5, y + 9.6); g.closePath(); g.fill(); g.stroke();
}
function treePic(g, x, y, s, col, dots) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.62, y + s * 0.8); g.lineTo(x - s * 0.62, y + s * 0.8); g.closePath(); g.fill(); g.fillStyle = '#5a4030'; g.fillRect(x - s * 0.07, y + s * 0.8, s * 0.14, s * 0.18);
  if (dots) dots.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x + [-0.12, 0.2, -0.28, 0.08, 0.32, -0.02][i % 6] * s, y + [-0.35, -0.02, 0.3, 0.42, 0.6, 0.1][i % 6] * s, s * 0.075, 0, 7); g.fill(); });
}

export function drawPanel(g, ui, lt) {
  const ox = -330 * (1 - easeOut(clamp((ui.enter ?? lt) / 0.27))) - 330 * easeIn(clamp(ui.exit || 0)); g.save(); g.translate(ox, 0);
  rr(g, 12, 12, 296, 516, 10); g.fillStyle = 'rgba(11,9,7,0.9)'; g.fill(); g.strokeStyle = ink(0.14); g.lineWidth = 1; g.stroke();
  txt(g, 'DECORATE YOUR TREE', 161, 41, { size: 13, align: 'center', ls: 3, w: 400 });
  txt(g, ui.sub || 'FRASER FIR  ·  7.5 FT  ·  FIRESIDE LIVING ROOM', 161, 56, { size: 6.5, align: 'center', ls: 1.2, col: GOLD });
  g.fillStyle = ink(0.1); g.fillRect(12, 68, 296, 1); g.fillRect(104, 68, 1, 460);
  const act = { themes: 0, tree: 1, lights: 2, ornaments: 3 }[ui.panel];
  RAIL.forEach((n, i) => { const y = 78 + i * 28; if (i === act) { g.fillStyle = 'rgba(217,174,106,0.16)'; g.fillRect(12, y, 92, 24); g.fillStyle = GOLD; g.fillRect(12, y, 2, 24); }
    g.strokeStyle = i === act ? GOLD : ink(0.6); g.lineWidth = 1; g.beginPath(); g.arc(30, y + 12, 4.5, 0, 7); g.stroke(); txt(g, n, 43, y + 15.5, { size: 9.5, col: i === act ? INK : ink(0.72) }); });
  txt(g, ui.panel.toUpperCase(), 114, 91, { size: 9, ls: 2 }); let cx = 200, cy = 200;
  const btn = (label) => { rr(g, 114, 492, 86, 26, 3); g.strokeStyle = ink(0.7); g.stroke(); txt(g, ui.panel === 'ornaments' ? 'FILL TREE' : 'SURPRISE ME', 157, 508.5, { size: 7.5, ls: 1.4, align: 'center' });
    rr(g, 206, 492, 92, 26, 3); g.fillStyle = GOLD; g.fill(); txt(g, label, 252, 508.5, { size: 7.5, ls: 1.2, align: 'center', col: BG, w: 700 }); };
  if (ui.panel === 'lights') {
    txt(g, '400 on tree', 298, 91, { size: 8, align: 'right', col: ink(0.6) }); txt(g, 'BULB', 114, 112, { size: 7, ls: 1.6, col: ink(0.6) });
    for (let i = 0; i < 6; i++) { rr(g, 114 + i * 31, 118, 27, 27, 4); g.fillStyle = ink(0.06); g.fill(); if (i === 0) { g.strokeStyle = GOLD; g.lineWidth = 1.5; g.stroke(); } g.fillStyle = '#ffd08a'; g.beginPath(); g.arc(127.5 + i * 31, 131.5, 3 + (i % 3) * 1.5, 0, 7); g.fill(); }
    txt(g, 'COLOUR SET', 114, 166, { size: 7, ls: 1.6, col: ink(0.6) });
    SETS.forEach(([n, cs], j) => { const y = 172 + j * 31; rr(g, 114, y, 184, 26, 4); g.fillStyle = ink(j === ui.idx ? 0.12 : 0.05); g.fill(); if (j === ui.idx) { g.strokeStyle = GOLD; g.lineWidth = 1.5; g.stroke(); cx = 250; cy = y + 13; }
      txt(g, n, 122, y + 16.5, { size: 8.5, col: j === ui.idx ? INK : ink(0.75) }); for (let k = 0; k < 7; k++) { g.fillStyle = cs[k % cs.length]; g.beginPath(); g.arc(196 + k * 14, y + 13, 3.6, 0, 7); g.fill(); } });
    txt(g, 'AMOUNT', 114, 346, { size: 7, ls: 1.6, col: ink(0.6) }); g.fillStyle = ink(0.2); g.fillRect(114, 358, 184, 2); g.fillStyle = GOLD; g.fillRect(114, 358, 122, 2); g.beginPath(); g.arc(236, 359, 5, 0, 7); g.fill();
    txt(g, 'MOTION', 114, 388, { size: 7, ls: 1.6, col: ink(0.6) }); ['Steady', 'Twinkle', 'Fade', 'Chase'].forEach((n, i) => { rr(g, 114 + i * 47, 396, 43, 20, 10); g.fillStyle = i === 1 ? 'rgba(217,174,106,0.2)' : 'transparent'; g.fill(); g.strokeStyle = i === 1 ? GOLD : ink(0.3); g.lineWidth = 1; g.stroke(); txt(g, n, 135.5 + i * 47, 409.5, { size: 7.5, align: 'center' }); });
    btn('NEXT: ORNAMENTS');
  } else if (ui.panel === 'ornaments') {
    txt(g, `${ui.count ?? 0} on tree`, 298, 91, { size: 8, align: 'right', col: ink(0.6) });
    ['Glass', 'Shaped', 'Figures', 'Natural', 'Vintage', 'Personal'].forEach((n, i) => { const x = 114 + (i % 3) * 62.5, y = 102 + Math.floor(i / 3) * 24; rr(g, x, y, 58, 19, 9.5); g.fillStyle = i === 0 ? 'rgba(217,174,106,0.2)' : 'transparent'; g.fill(); g.strokeStyle = i === 0 ? GOLD : ink(0.3); g.lineWidth = 1; g.stroke(); txt(g, n, x + 29, y + 12.5, { size: 7.5, align: 'center' }); });
    for (let i = 0; i < 9; i++) { const x = 114 + (i % 3) * 62.5, y = 158 + Math.floor(i / 3) * 64, on = i === ui.idx % 9; rr(g, x, y, 58, 58, 5); g.fillStyle = ink(0.06); g.fill(); if (on) { g.strokeStyle = GOLD; g.lineWidth = 1.6; g.stroke(); cx = x + 40; cy = y + 38; }
      const gr = g.createRadialGradient(x + 24, y + 26, 2, x + 29, y + 32, 18); gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, ORN[i]); gr.addColorStop(1, '#120c08'); g.fillStyle = gr; g.beginPath(); g.arc(x + 29, y + 32, 16, 0, 7); g.fill(); g.fillStyle = '#d9b46a'; g.fillRect(x + 26, y + 11, 6, 6); }
    txt(g, 'COLOR', 114, 366, { size: 7, ls: 1.6, col: ink(0.6) }); ['#c8121a', '#7a1026', '#d9a83c', '#f0e6d2', '#c9ced6', '#ffffff', '#1f6e3f', '#1f2f6e', '#8cc2f5', '#f29ab8'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(121 + i * 18.6, 380, 6, 0, 7); g.fill(); if (i === 2) { g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.arc(121 + i * 18.6, 380, 8, 0, 7); g.stroke(); } });
    txt(g, 'SIZE', 114, 412, { size: 7, ls: 1.6, col: ink(0.6) }); ['Small', 'Medium', 'Large'].forEach((n, i) => { rr(g, 114 + i * 61.3, 420, 61.3, 22, 2); g.fillStyle = i === 1 ? 'rgba(217,174,106,0.2)' : 'transparent'; g.fill(); g.strokeStyle = i === 1 ? GOLD : ink(0.25); g.lineWidth = 1; g.stroke(); txt(g, n, 144.6 + i * 61.3, 434.5, { size: 7.5, align: 'center' }); });
    btn('NEXT: GARLAND');
  } else if (ui.panel === 'themes') {
    txt(g, 'One click restyles everything', 298, 91, { size: 7.5, align: 'right', col: ink(0.6) }); const map = [0, 3, 4, 5];
    TH.forEach(([n, cs], i) => { const x = 114 + (i % 2) * 95, y = 102 + Math.floor(i / 2) * 126, on = i === map[ui.idx]; rr(g, x, y, 89, 118, 6); g.fillStyle = ink(on ? 0.12 : 0.05); g.fill(); if (on) { g.strokeStyle = GOLD; g.lineWidth = 1.8; g.stroke(); cx = x + 60; cy = y + 70; }
      treePic(g, x + 44.5, y + 46, 36, i === 3 ? '#8fb5a8' : '#2f6e3d', [cs[0], cs[1], cs[2], cs[0], cs[1], cs[2]]); txt(g, n, x + 44.5, y + 106, { size: 7.6, align: 'center', col: on ? INK : ink(0.78) }); });
    btn('NEXT: TREE');
  } else if (ui.panel === 'tree') {
    txt(g, '4 trees, 3 snow levels', 298, 91, { size: 7.5, align: 'right', col: ink(0.6) });
    SP.forEach(([n, c], i) => { const x = 114 + (i % 2) * 95, y = 102 + Math.floor(i / 2) * 150, on = i === ui.idx; rr(g, x, y, 89, 142, 6); g.fillStyle = ink(on ? 0.12 : 0.05); g.fill(); if (on) { g.strokeStyle = GOLD; g.lineWidth = 1.8; g.stroke(); cx = x + 60; cy = y + 84; }
      treePic(g, x + 44.5, y + 58, 46, c); txt(g, n, x + 44.5, y + 130, { size: 8, align: 'center', col: on ? INK : ink(0.78) }); });
    txt(g, 'HEIGHT', 114, 420, { size: 7, ls: 1.6, col: ink(0.6) }); ['6 ft', '7.5 ft', '9 ft'].forEach((n, i) => { rr(g, 114 + i * 61.3, 428, 61.3, 22, 2); g.fillStyle = i === 1 ? 'rgba(217,174,106,0.2)' : 'transparent'; g.fill(); g.strokeStyle = i === 1 ? GOLD : ink(0.25); g.lineWidth = 1; g.stroke(); txt(g, n, 144.6 + i * 61.3, 442.5, { size: 7.5, align: 'center' }); });
    btn('NEXT: LIGHTS');
  }
  cursor(g, cx, cy, ui.click); g.restore();
}

export function drawTop(g, ui, lt) {       // top right controls. ui.top = 'lightsout' | 'camera' | undefined
  g.save(); g.translate(0, -52 * easeIn(clamp(ui.exit || 0)) - 52 * (1 - easeOut(clamp((ui.enter ?? 9) / 0.27))));
  const pill = (x, w) => { rr(g, x, 14, w, 24, 12); g.fillStyle = 'rgba(11,9,7,0.82)'; g.fill(); g.strokeStyle = ink(0.16); g.lineWidth = 1; g.stroke(); };
  pill(728, 46); g.strokeStyle = ink(0.8); g.lineWidth = 1.2; for (const x of [743, 760]) { g.beginPath(); g.arc(x, 26, 4, 0.6, 5.2); g.stroke(); }
  pill(780, 104); const on = ui.top === 'lightsout' ? smooth(clamp(ui.click / 0.16)) : (ui.lightsOut ? 1 : 0);
  g.fillStyle = INK; g.beginPath(); g.arc(794, 26, 4, 0, 7); g.fill(); g.fillStyle = 'rgba(11,9,7,1)'; g.beginPath(); g.arc(796.5, 24.5, 3.6, 0, 7); g.fill();
  txt(g, 'LIGHTS OUT', 804, 29, { size: 7.2, ls: 1.3 }); rr(g, 853, 20, 24, 12, 6); g.fillStyle = on > 0.5 ? GOLD : ink(0.25); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(859 + 12 * on, 26, 4.6, 0, 7); g.fill();
  pill(890, 58); const cam = ui.top === 'camera' && ui.click >= 0 && ui.click < 0.5;
  if (cam) { g.fillStyle = 'rgba(217,174,106,0.35)'; g.beginPath(); g.arc(903, 26, 9, 0, 7); g.fill(); }
  g.strokeStyle = ink(0.85); g.lineWidth = 1.2; g.strokeRect(897.5, 21.5, 11, 9); g.beginPath(); g.arc(903, 26, 2.3, 0, 7); g.stroke(); g.beginPath(); g.arc(921, 26, 4, 0, 7); g.stroke(); g.strokeRect(933.5, 21.5, 9, 9);
  if (ui.top === 'lightsout') cursor(g, 866, 28, ui.click); if (ui.top === 'camera') cursor(g, 904, 28, ui.click);
  g.restore();
}

export function drawPhoto(g, src, tau) {     // the frame freezes and becomes a print
  const k = easeOut(clamp(tau / 0.45)), sc = lerp(1, 0.84, k), bd = 14 * k;
  g.fillStyle = `rgba(11,9,7,${k})`; g.fillRect(0, 0, W, H);
  g.save(); g.translate(480, 270 - 8 * k); g.rotate(-0.035 * k); g.scale(sc, sc);
  if (k > 0.01) { g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 34 * k; g.shadowOffsetY = 10 * k; g.fillStyle = '#F4ECDD'; g.fillRect(-480 - bd, -270 - bd, 960 + 2 * bd, 540 + 2 * bd + 30 * k); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; }
  g.drawImage(src, -480, -270);
  const u = clamp((tau - 0.5) / 1.1); if (u > 0 && u < 1) { g.save(); g.beginPath(); g.rect(-480 - bd, -270 - bd, 960 + 2 * bd, 540 + 2 * bd + 30 * k); g.clip(); g.globalCompositeOperation = 'lighter';
    g.translate(lerp(-760, 760, u), 0); g.rotate(0.38); const gr = g.createLinearGradient(-130, 0, 130, 0), a = 0.2 * Math.sin(Math.PI * u);
    gr.addColorStop(0, 'rgba(255,244,224,0)'); gr.addColorStop(0.42, `rgba(255,244,224,${(a * 0.5).toFixed(3)})`); gr.addColorStop(0.5, `rgba(255,250,240,${a.toFixed(3)})`); gr.addColorStop(0.58, `rgba(255,244,224,${(a * 0.5).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,244,224,0)');
    g.fillStyle = gr; g.fillRect(-130, -900, 260, 1800); g.restore(); }
  g.restore();
}

let _tc = null;
export function drawCard(g, a, lt) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const swell = 0.85 + 0.15 * Math.sin(lt * 1.6);
  let gr = g.createRadialGradient(480, 280, 10, 480, 280, 440); gr.addColorStop(0, `rgba(217,174,106,${(0.2 * swell).toFixed(3)})`); gr.addColorStop(1, 'rgba(217,174,106,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // Out-of-focus tree lights behind the title: they drift, twinkle and a few flare.
  g.globalCompositeOperation = 'lighter'; const r = rng(77), COL = [[1, 0.78, 0.47], [1, 0.47, 0.35], [0.78, 0.86, 1], [1, 0.86, 0.6]];
  for (let i = 0; i < 44; i++) { const x0 = r() * W, y0 = r() * H, s = 9 + r() * 38, ph = r() * 6.28, sp = 0.7 + r() * 1.6, c = COL[i % 4], near = Math.abs(y0 - 280) < 105 && Math.abs(x0 - 480) < 330 ? 0.35 : 1;
    const al = (0.05 + r() * 0.1) * near * (0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(lt * sp + ph), 2)), x = x0 + 7 * Math.sin(lt * 0.4 + i), y = y0 - lt * (1.5 + 3 * r());
    g.fillStyle = `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${al.toFixed(3)})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
    g.strokeStyle = `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${(al * 0.7).toFixed(3)})`; g.lineWidth = 1; g.stroke();
    if (i % 9 === 4) glint(g, x, y, 12 + 10 * Math.sin(lt * sp + ph), c, al * 3.2, 0.3); }
  g.globalCompositeOperation = 'source-over';
  txt(g, 'CHRISTMAS TREE BUILDER', 480, 214, { size: 9.5, ls: 4.5, align: 'center', col: GOLD });
  txt(g, 'Decorate Your Tree', 480, 290, { size: 66, align: 'center', font: 'Boska', w: 400 });
  // A glint runs through the title once, left to right.
  const u = clamp((lt - 0.55) / 1.25); if (u > 0 && u < 1) { if (!_tc) { _tc = document.createElement('canvas'); _tc.width = W; _tc.height = H; } const tg = _tc.getContext('2d');
    tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, W, H); txt(tg, 'Decorate Your Tree', 480, 290, { size: 66, align: 'center', font: 'Boska', w: 400, col: '#fff' });
    tg.globalCompositeOperation = 'source-in'; tg.translate(lerp(150, 810, u), 270); tg.rotate(0.35); const lg = tg.createLinearGradient(-70, 0, 70, 0); lg.addColorStop(0, 'rgba(255,214,150,0)'); lg.addColorStop(0.5, 'rgba(255,236,200,0.95)'); lg.addColorStop(1, 'rgba(255,214,150,0)'); tg.fillStyle = lg; tg.fillRect(-70, -300, 140, 600);
    tg.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(_tc, 0, 0); glow(g, lerp(150, 810, u), 268, 70, [1, 0.84, 0.56], 0.2 * Math.sin(Math.PI * u)); g.globalCompositeOperation = 'source-over'; }
  const rule = smooth((lt - 0.35) / 0.8); g.fillStyle = GOLD; g.fillRect(480 - 30 * rule, 316, 60 * rule, 1.5);
  if (rule > 0.02 && rule < 0.999) { g.globalCompositeOperation = 'lighter'; glint(g, 480 + 30 * rule, 316.7, 13, [1, 0.86, 0.6], 0.9, 0.2); glint(g, 480 - 30 * rule, 316.7, 13, [1, 0.86, 0.6], 0.9, 0.2); g.globalCompositeOperation = 'source-over'; }
  txt(g, 'Pick a tree. Dress it. Turn the lights out.', 480, 348, { size: 13, align: 'center', col: ink(0.82), w: 400 });
  g.restore();
}

// Review-only labels. These are for reading the draft and never appear on a finished film.
export function drawLabels(g, L) {
  const s = L.shot, x0 = L.left ? 322 : 14, y0 = 14;
  g.font = '700 12.5px Satoshi'; const wName = g.measureText(s.name).width; g.font = '500 9px Satoshi';
  const lh = s.light ? 13 : 0;      // draft 02: a third line says what the light does in this shot
  const wide = Math.min(600, Math.max(wName + 150, g.measureText('Camera  ' + s.camera).width + 22, g.measureText('In  ' + s.transition).width + 22, s.light ? g.measureText('Light  ' + s.light).width + 22 : 0));
  rr(g, x0, y0, wide, 52 + lh, 6); g.fillStyle = 'rgba(11,9,7,0.66)'; g.fill();
  rr(g, x0 + 8, y0 + 7, 31, 15, 3); g.fillStyle = GOLD; g.fill(); txt(g, s.code, x0 + 23.5, y0 + 18, { size: 9, w: 700, col: BG, align: 'center' });
  const w1 = txt(g, s.name, x0 + 46, y0 + 19, { size: 12.5, w: 700 }); txt(g, `${L.sec.id}  ${L.sec.name}`, x0 + 54 + w1, y0 + 19, { size: 8.5, col: ink(0.6) });
  txt(g, 'Camera', x0 + 9, y0 + 33, { size: 9, col: ink(0.55) }); txt(g, s.camera, x0 + 46, y0 + 33, { size: 9, col: ink(0.92) });
  txt(g, 'In', x0 + 9, y0 + 46, { size: 9, col: ink(0.55) }); txt(g, s.transition, x0 + 46, y0 + 46, { size: 9, col: GOLD });
  if (s.light) { txt(g, 'Light', x0 + 9, y0 + 59, { size: 9, col: ink(0.55) }); txt(g, s.light, x0 + 46, y0 + 59, { size: 9, col: '#ffd9a0' }); }
  if (L.sub) { g.font = '700 11px Satoshi'; const w = g.measureText(L.sub).width + 20; rr(g, x0, y0 + 58 + lh, w, 22, 11); g.fillStyle = 'rgba(11,9,7,0.72)'; g.fill(); g.strokeStyle = GOLD; g.lineWidth = 1.2; g.stroke(); txt(g, L.sub, x0 + 10, y0 + 73 + lh, { size: 11, w: 700 }); }
  const gr = g.createLinearGradient(0, 470, 0, 540); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.78)'); g.fillStyle = gr; g.fillRect(0, 470, W, 70);
  const w2 = txt(g, `Bar ${L.bar}.${L.beat}`, 16, 507, { size: 11.5, w: 700 }); txt(g, `${L.t.toFixed(1)} s`, 24 + w2, 507, { size: 10, col: ink(0.8) });
  for (let i = 0; i < 4; i++) { g.fillStyle = i + 1 === L.beat ? GOLD : ink(0.25); g.beginPath(); g.arc(118 + i * 13, 503, i + 1 === L.beat ? (i === 0 ? 5 : 4) : 2.6, 0, 7); g.fill(); }
  txt(g, 'ROUGH DRAFT 02  ·  STAND-IN SHAPES  ·  GUIDE CLICK, NOT THE MUSIC', 182, 506.5, { size: 7.2, ls: 1.2, col: ink(0.55) });
  const X0 = 16, XW = 790, total = L.plan.seconds; L.plan.sections.forEach((c, i) => { const a = X0 + c.t0 / total * XW, b = X0 + c.t1 / total * XW; g.fillStyle = ink(i % 2 ? 0.16 : 0.27); g.fillRect(a, 516, b - a - 1, 9); txt(g, c.id, a + 3, 523.6, { size: 7, w: 700, col: 'rgba(11,9,7,0.9)' }); });
  g.fillStyle = 'rgba(217,174,106,0.6)'; g.fillRect(X0, 516, L.t / total * XW, 9); g.fillStyle = 'rgba(11,9,7,0.85)'; L.plan.shots.forEach((q) => g.fillRect(X0 + q.t0 / total * XW, 516, 1, 9));
  g.fillStyle = INK; g.fillRect(X0 + L.t / total * XW - 1, 512, 2, 16);
  if (L.thumb) { rr(g, 824, 444, 122, 12, 2); g.fillStyle = 'rgba(11,9,7,0.7)'; g.fill(); txt(g, `LOOK TARGET  ${L.look}`, 827, 453, { size: 6.8, ls: 1, col: ink(0.9) });
    g.drawImage(L.thumb, 824, 458, 122, 68.6); g.strokeStyle = ink(0.5); g.lineWidth = 1; g.strokeRect(824.5, 458.5, 121, 67.6); }
}
