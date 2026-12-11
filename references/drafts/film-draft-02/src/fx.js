// Christmas Tree Builder, film draft 02. Flat 2D light: glows, lens streaks, star rays, glints and sweeping bands.
// Everything here is drawn on top of the 3D picture with additive ("lighter") blending, so it can only add light.
import { clamp, hash } from './util.js';

const c255 = (v) => Math.round(255 * clamp(v));
export const rgba = (c, a) => `rgba(${c255(c[0])},${c255(c[1])},${c255(c[2])},${clamp(a).toFixed(4)})`;

// Soft round glow.
export function glow(g, x, y, r, col, a) {
  if (a <= 0.003 || r <= 0.3) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.3, rgba(col, a * 0.42)); gr.addColorStop(0.65, rgba(col, a * 0.1)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
// Long thin streak, like the flare a wide lens throws across a bright light. ang 0 = level.
export function streak(g, x, y, len, th, col, a, ang = 0) {
  if (a <= 0.003) return;
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(len / th, 1); glow(g, 0, 0, th, col, a); g.restore();
}
// n rays out of a point. jitter makes the rays uneven in length. inner > 0 keeps the rays off the middle, so many rays do not pile up into a white blob.
export function rays(g, x, y, n, len, w, col, a, rot = 0, jitter = 0, inner = 0) {
  if (a <= 0.003) return;
  for (let i = 0; i < n; i++) {
    const li = len * (1 - jitter * hash(i * 7.13 + n)), ai = a * (1 - 0.5 * jitter * hash(i * 3.7 + 1));
    g.save(); g.translate(x, y); g.rotate(rot + (i / n) * Math.PI * 2 + jitter * 0.25 * (hash(i * 1.9 + 5) - 0.5));
    const gr = g.createLinearGradient(0, 0, li, 0); if (inner > 0) { gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(inner, rgba(col, ai)); } else gr.addColorStop(0, rgba(col, ai)); gr.addColorStop(Math.max(0.35, inner + 0.2), rgba(col, ai * 0.4)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -w); g.lineTo(li, 0); g.lineTo(0, w); g.closePath(); g.fill(); g.restore();
  }
}
// A four-point sparkle.
export function glint(g, x, y, r, col, a, rot = 0) {
  if (a <= 0.003 || r <= 0.5) return;
  glow(g, x, y, r * 0.5, col, a); rays(g, x, y, 4, r, Math.max(0.7, r * 0.075), col, a, rot);
}
// A soft band of light crossing the frame at x, leaning by ang.
export function band(g, x, y, ang, w, col, a) {
  if (a <= 0.003) return;
  g.save(); g.translate(x, y); g.rotate(ang);
  const gr = g.createLinearGradient(-w, 0, w, 0); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.5, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(-w, -1200, 2 * w, 2400); g.restore();
}
// A lens flare: glow, streak and two faint ghosts on the line through the middle of the frame.
export function flare(g, x, y, W, H, col, a, size = 1) {
  if (a <= 0.003) return;
  glow(g, x, y, 150 * size, col, a * 0.3); streak(g, x, y, 420 * size, 10 * size, col, a * 0.46);
  const cx = W / 2, cy = H / 2;
  glow(g, cx + (cx - x) * 0.42, cy + (cy - y) * 0.42, 22 * size, [col[0], col[1] * 0.8, col[2] * 1.3], a * 0.07);
  glow(g, cx + (cx - x) * 0.8, cy + (cy - y) * 0.8, 44 * size, [col[0] * 0.6, col[1] * 0.9, col[2] * 1.6], a * 0.045);
}
