// Preloader A: a strand of lights wound into a tree that lights bulb by bulb as the page loads, with the star lit when
// it is ready (references/approved/PL-A1 to PL-A5; the mock's buildTreeLights and setProgress, ported).
import { hypot } from '../core/exact';
import { copy } from './copy';
import type { Layout } from './layout';

// The room behind the strand is drawn with gradients until the picture of the room exists.
// The flag for the part ui-preloader is added once the register lists this file (asked of the lead).

const STAR = 'M12 1.6l3.1 6.6 7.2 .9-5.3 5 1.4 7.1-6.4-3.5-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z';

export function loaderHtml(): string {
  return (
    `<div id="loader" data-v="tree" role="status" aria-live="polite"><div class="bg"></div><div class="veil"></div><div class="ld">` +
    `<p class="ov">${copy.loader.overline}</p><h1>${copy.loader.heading}</h1><div class="strand" id="strand" aria-hidden="true"></div>` +
    `<p class="pct"><span id="pct">0</span><small>${copy.loader.percentSign}</small></p><p class="st" id="status">${copy.loader.stages[0].text}</p></div>` +
    `<p class="tip">${copy.loader.tip}</p></div>`
  );
}

/** The line under the percentage at a share of the loading, from 0 to 100. */
export function loaderStage(percent: number): string {
  if (percent >= 100) return copy.loader.ready;
  let text: string = copy.loader.stages[0].text;
  for (const s of copy.loader.stages) if (percent >= s.from) text = s.text;
  return text;
}

/** How many of `bulbs` are lit at a share of the loading. */
export function litBulbs(percent: number, bulbs: number): number {
  return Math.round((Math.min(100, Math.max(0, percent)) / 100) * bulbs);
}

/** Draws the strand for a layout. Call again when the window changes. */
export function buildStrand(el: HTMLElement, layout: Layout): void {
  const rem = layout.remPx;
  const phone = layout.layout === 'sheet' && layout.size === 'phone';
  const HW = (phone ? 5.8 : 7.6) * rem;
  const HH = (phone ? 13 : 16.5) * rem;
  const top = 2.7 * rem;
  const n = 5;
  const W = HW * 2 + 2 * rem;
  const cx = W / 2;
  const Ht = top + HH + 2.2 * rem;
  const pts: [number, number][] = [[cx, top]];
  for (let k = 1; k <= n; k++) pts.push([cx + ((k % 2 ? -1 : 1) * HW * k) / n, top + (HH * k) / n]);
  const poly: [number, number][] = [];
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const len = hypot(b[0] - a[0], b[1] - a[1]);
    const c: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + len * 0.1];
    d += (i ? '' : `M${a[0].toFixed(1)},${a[1].toFixed(1)}`) + ` Q${c[0].toFixed(1)},${c[1].toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
    for (let t = i ? 1 : 0; t <= 24; t++) {
      const u = t / 24;
      const v = 1 - u;
      poly.push([v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]);
    }
  }
  const cum = [0];
  for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1]! + hypot(poly[i]![0] - poly[i - 1]![0], poly[i]![1] - poly[i - 1]![1]));
  const total = cum[cum.length - 1]!;
  const gap = (phone ? 1.16 : 1.34) * rem;
  const count = Math.floor((total - gap * 0.5) / gap);
  const at = (L: number): [number, number] => {
    let i = 1;
    while (i < cum.length - 1 && cum[i]! < L) i++;
    const f = (L - cum[i - 1]!) / (cum[i]! - cum[i - 1]! || 1);
    return [poly[i - 1]![0] + (poly[i]![0] - poly[i - 1]![0]) * f, poly[i - 1]![1] + (poly[i]![1] - poly[i - 1]![1]) * f];
  };
  el.style.width = `${W}px`;
  el.style.height = `${Ht}px`;
  let h = `<svg width="${W}" height="${Ht}" viewBox="0 0 ${W} ${Ht}" aria-hidden="true"><path d="${d}" fill="none" stroke="#1D3A29" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  for (let i = count; i >= 1; i--) {
    const [x, y] = at(i * gap - gap * 0.1);
    const rot = (((i * 37) % 11) - 5) * 2.6;
    h += `<span class="bulb" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--rot:${rot.toFixed(1)}deg"><i></i></span>`;
  }
  h += `<svg class="star" style="left:${cx}px;top:${top - 0.55 * rem}px" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`;
  el.innerHTML = h;
}

/** Shows a share of the loading on the strand, the number and the line under it. */
export function showProgress(root: HTMLElement, percent: number): void {
  const strand = root.querySelector<HTMLElement>('#strand');
  if (!strand) return;
  const bulbs = [...strand.querySelectorAll<HTMLElement>('.bulb')];
  const lit = litBulbs(percent, bulbs.length);
  bulbs.forEach((b, i) => {
    b.classList.toggle('on', i < lit);
    b.classList.toggle('head', i === lit - 1 && percent < 100);
  });
  strand.querySelector('.star')?.classList.toggle('on', percent >= 100);
  const pct = root.querySelector('#pct');
  if (pct) pct.textContent = String(Math.round(percent));
  const status = root.querySelector('#status');
  if (status) status.textContent = loaderStage(percent);
}
