// Preloader A: a strand of lights wound into a tree that lights bulb by bulb as the page loads, with the star lit when
// it is ready (references/approved/PL-A1 to PL-A5; the mock's buildTreeLights and setProgress, ported).
import { hypot } from '../core/exact';
import { copy } from './copy';
import type { Layout } from './layout';

// The room behind the strand is drawn with gradients until the picture of the room exists.
export const STAND_IN_FOR = ['ui-preloader'] as const;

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

/** The two strands: the phone's is narrower and shorter and has fewer bulbs. */
export type StrandKind = 'full' | 'phone';

export function strandKind(layout: Pick<Layout, 'layout' | 'size'>): StrandKind {
  return layout.layout === 'sheet' && layout.size === 'phone' ? 'phone' : 'full';
}

const r4 = (v: number): string => String(Number(v.toFixed(4)));

/**
 * The strand of one kind: its width and height and what stands inside it, every measure in rem. So one piece of
 * markup is the strand at every window size, and it can stand in index.html before the script is in (stoodHtml).
 */
export function strandHtml(kind: StrandKind): { width: string; height: string; html: string } {
  const phone = kind === 'phone';
  const HW = phone ? 5.8 : 7.6;
  const HH = phone ? 13 : 16.5;
  const top = 2.7;
  const n = 5;
  const W = HW * 2 + 2;
  const cx = W / 2;
  const Ht = top + HH + 2.2;
  const pts: [number, number][] = [[cx, top]];
  for (let k = 1; k <= n; k++) pts.push([cx + ((k % 2 ? -1 : 1) * HW * k) / n, top + (HH * k) / n]);
  const poly: [number, number][] = [];
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const len = hypot(b[0] - a[0], b[1] - a[1]);
    const c: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + len * 0.1];
    d += (i ? '' : `M${r4(a[0])},${r4(a[1])}`) + ` Q${r4(c[0])},${r4(c[1])} ${r4(b[0])},${r4(b[1])}`;
    for (let t = i ? 1 : 0; t <= 24; t++) {
      const u = t / 24;
      const v = 1 - u;
      poly.push([v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]);
    }
  }
  const cum = [0];
  for (let i = 1; i < poly.length; i++) cum.push(cum[i - 1]! + hypot(poly[i]![0] - poly[i - 1]![0], poly[i]![1] - poly[i - 1]![1]));
  const total = cum[cum.length - 1]!;
  const gap = phone ? 1.16 : 1.34;
  const count = Math.floor((total - gap * 0.5) / gap);
  const at = (L: number): [number, number] => {
    let i = 1;
    while (i < cum.length - 1 && cum[i]! < L) i++;
    const f = (L - cum[i - 1]!) / (cum[i]! - cum[i - 1]! || 1);
    return [poly[i - 1]![0] + (poly[i]![0] - poly[i - 1]![0]) * f, poly[i - 1]![1] + (poly[i]![1] - poly[i - 1]![1]) * f];
  };
  // The wire is drawn in rem and keeps its 1.5 px at every size of a rem.
  let h =
    `<svg style="width:${r4(W)}rem;height:${r4(Ht)}rem" viewBox="0 0 ${r4(W)} ${r4(Ht)}" aria-hidden="true">` +
    `<path d="${d}" fill="none" stroke="#1D3A29" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  for (let i = count; i >= 1; i--) {
    const [x, y] = at(i * gap - gap * 0.1);
    const rot = (((i * 37) % 11) - 5) * 2.6;
    h += `<span class="bulb" style="left:${r4(x)}rem;top:${r4(y)}rem;--rot:${rot.toFixed(1)}deg"><i></i></span>`;
  }
  h += `<svg class="star" style="left:${r4(cx)}rem;top:${r4(top - 0.55)}rem" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`;
  return { width: r4(W), height: r4(Ht), html: h };
}

/**
 * Draws the strand for a layout. Call again when the window changes: a strand of the right kind that already stands,
 * as the one of index.html does, is left as it is, node for node.
 */
export function buildStrand(el: HTMLElement, layout: Layout): void {
  const kind = strandKind(layout);
  if (el.dataset.strand === kind && el.firstChild) return;
  const s = strandHtml(kind);
  el.dataset.strand = kind;
  el.style.width = `${s.width}rem`;
  el.style.height = `${s.height}rem`;
  el.innerHTML = s.html;
}

/**
 * The preloader as it stands in index.html from the first paint, before the script is in: the same markup the script
 * would make, at 0 with the first line, and the two strands as templates of which the page's first lines put one in
 * place. tools/ui-stood.mjs writes it into index.html; mountUi takes these very nodes over (src/ui/mount.ts).
 */
export function stoodHtml(): string {
  const kept = (kind: StrandKind): string => {
    const s = strandHtml(kind);
    return `<template id="strand-${kind}" data-w="${s.width}" data-h="${s.height}">${s.html}</template>`;
  };
  // No state yet: the style sheet draws the preloader only in the state "loading", which the page's first lines set once
  // they have laid it out. So no frame is drawn of a preloader that is not laid out for its window.
  return `<div id="app">${loaderHtml()}${kept('full')}${kept('phone')}</div>`;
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
