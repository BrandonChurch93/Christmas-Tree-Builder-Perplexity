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
    // The count and its stage line alone are the part that speaks as it changes. The why and the thanks stand under
    // it outside that part, so a screen reader meets them once in reading the page and not again at every number.
    `<div id="loader" data-v="tree"><div class="bg"></div><div class="veil"></div><div class="ld">` +
    `<p class="ov">${copy.loader.overline}</p><h1>${copy.loader.heading}</h1><div class="strand" id="strand" aria-hidden="true"></div>` +
    `<div class="now" role="status" aria-live="polite"><p class="pct"><span id="pct">0</span><small>${copy.loader.percentSign}</small></p>` +
    `<p class="st" id="status">${copy.loader.stages[0].text}</p></div>` +
    `<p class="why">${copy.loader.why} <span>${copy.loader.thanks}</span></p></div>` +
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

/** Float dust: a value that should be a whole number of bulbs or of per cent is not read one short. */
const DUST = 1e-6;

/** How many of `bulbs` are lit at a share of the loading: the whole bulbs of that share, so no bulb is lit early. */
export function litBulbs(percent: number, bulbs: number): number {
  return Math.floor((Math.min(100, Math.max(0, percent)) / 100) * bulbs + DUST);
}

/** The number drawn at a share of the loading: its whole per cent, never one above. */
export function shownPercent(percent: number): number {
  return Math.floor(Math.min(100, Math.max(0, percent)) + DUST);
}

/**
 * The steps of the loading in their order in time, and the mark each one gives. A mark is reached when its own step
 * and every step before it are done, so the number never says more than has happened. The marks are the numbers at
 * which the line under the number changes (copy.loader.stages), and 100.
 */
export const LOAD_STEPS = ['script', 'built', 'faces', 'light', 'frames'] as const;
export type LoadStep = (typeof LOAD_STEPS)[number];
export const LOAD_MARKS: Readonly<Record<LoadStep, number>> = { script: 22, built: 48, faces: 74, light: 92, frames: 100 };

/** The mark reached with these steps done: that of the last step in an unbroken row from the first. */
export function reachedMark(done: ReadonlySet<LoadStep>): number {
  let mark = 0;
  for (const step of LOAD_STEPS) {
    if (!done.has(step)) break;
    mark = LOAD_MARKS[step];
  }
  return mark;
}

/**
 * Decision (819): the room tells of its loads by this event on window. Its detail holds two whole numbers, `done`
 * and `of`: sent once as the loads begin (done 0) and once more as each file settles, loaded or failed.
 */
export const ROOM_LOADING = 'ctb:room-loading';

/** The count an event of the room tells, or null where it tells none that can be shown: only whole, true numbers. */
export function roomCount(detail: unknown): { done: number; of: number } | null {
  if (typeof detail !== 'object' || detail === null) return null;
  const { done, of } = detail as { done?: unknown; of?: unknown };
  if (typeof done !== 'number' || typeof of !== 'number') return null;
  if (!Number.isInteger(done) || !Number.isInteger(of) || of < 1 || done < 0 || done > of) return null;
  return { done, of };
}

/**
 * Where the value may go with these steps done: the mark reached, and from it toward the next mark by the share the
 * next step has told of itself (0 where it told none). A count of things done, never a clock. A whole count stands
 * one under the next mark (decision (827), 1): the mark itself, and the line that goes with it, are the step's own
 * to give when it is done, so the line never runs ahead of its step.
 */
export function goalOf(done: ReadonlySet<LoadStep>, shares: ReadonlyMap<LoadStep, number>): number {
  const mark = reachedMark(done);
  const next = LOAD_STEPS.find((step) => !done.has(step));
  if (next === undefined) return mark;
  return mark + (LOAD_MARKS[next] - 1 - mark) * (shares.get(next) ?? 0);
}

/**
 * How long the value takes to light one more bulb on its way to a reached mark, in milliseconds. The time is the
 * clock's, not a count of turns: on a page whose frames are long the bulbs due by then are lit together, so the
 * travel never lasts longer than a bulb's time for each bulb.
 */
export const BULB_MS = 30;

/** The next stop of a value on its way to `mark`: the next whole bulb of a strand of `bulbs`, or the mark if nearer. */
export function nextStop(value: number, mark: number, bulbs: number): number {
  if (value >= mark) return value;
  if (bulbs <= 0) return mark;
  return Math.min(mark, ((litBulbs(value, bulbs) + 1) * 100) / bulbs);
}

/** The time now in milliseconds, a wait and its way to be called off; the page's own by default. */
export interface LoaderClock {
  now(): number;
  later(run: () => void, ms: number): number;
  drop(id: number): void;
}

export interface LoaderRun {
  /** The nodes the value is drawn on (the element that holds #strand, #pct and #status), or null for none. */
  bind(root: HTMLElement | null): void;
  /** A step is done. The value travels to the mark reached, a bulb every BULB_MS; with reduced motion it jumps. */
  reach(step: LoadStep): void;
  /** A step could not be done: its mark and every mark after it are never reached, whatever is done later. */
  fail(step: LoadStep): void;
  /**
   * A step tells how much of itself is done: `done` things of `of`. Once the step before it is done the value
   * travels from the mark reached toward this step's mark by that share, and stands one under it at the whole
   * count. It never goes back, and a step that told
   * nothing stands on the mark reached, as before.
   */
  share(step: LoadStep, done: number, of: number): void;
  /** For review: the value is put at this share at once and stays, whatever is reached after. */
  hold(percent: number): void;
  /** A stage's own line under the number in place of the stage line, until the value is whole; null gives the stage line back. */
  line(text: string | null): void;
  /** The value now, from 0 to 100. Bulbs, number, line and star are all drawn from it. */
  value(): number;
  /** The mark reached now. */
  mark(): number;
  /** Where the value travels to now: the mark reached and the told share of the step after it. */
  goal(): number;
  /** The step that failed, or null. */
  failed(): LoadStep | null;
  /** Calls `then` once the value is at rest on its mark: at once when it is there already. */
  settled(then: () => void): void;
  /** Draws the value again (the strand was built again for another window). */
  draw(): void;
  /** Calls off the travel. Nothing waits after this. */
  stop(): void;
}

/**
 * One value for the whole preloader. The steps of the loading are told to it as they are done; it travels to the mark
 * they reach and never goes back, and what is drawn (bulbs lit, number, line, star) is read from that one value.
 */
export function createLoaderRun(clock?: LoaderClock, calm?: () => boolean): LoaderRun {
  const wait: LoaderClock = clock ?? { now: () => performance.now(), later: (run, ms) => window.setTimeout(run, ms), drop: (id) => window.clearTimeout(id) };
  const still = calm ?? ((): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const done = new Set<LoadStep>();
  let failed: LoadStep | null = null;
  let root: HTMLElement | null = null;
  let value = 0;
  let held = false;
  let own: string | null = null;
  let timer = 0;
  let waits = false;
  // The time the bulb lit last was due.
  let due = 0;
  let after: (() => void)[] = [];
  const shares = new Map<LoadStep, number>();
  const mark = (): number => reachedMark(done);
  // A failed step's share is never counted: the value stays on the mark before it.
  const goal = (): number => {
    const next = LOAD_STEPS.find((s) => !done.has(s));
    if (failed !== null && next !== undefined && LOAD_STEPS.indexOf(next) >= LOAD_STEPS.indexOf(failed)) return mark();
    return goalOf(done, shares);
  };
  const bulbs = (): number => root?.querySelectorAll('#strand .bulb').length ?? 0;
  const draw = (): void => {
    if (root) showProgress(root, value, own);
  };
  const rest = (): void => {
    const calls = after;
    after = [];
    for (const call of calls) call();
  };
  const step = (first: boolean): void => {
    waits = false;
    if (held) return;
    if (root && !still()) {
      // One bulb as the travel begins, then as many as the clock says are due: one where the wait was kept, more
      // where the page was busy for longer than a bulb's time.
      const now = wait.now();
      const bulbsDue = first ? 1 : Math.max(1, Math.floor((now - due) / BULB_MS + DUST));
      due = first ? now : due + bulbsDue * BULB_MS;
      for (let k = 0; k < bulbsDue && value < goal(); k++) value = nextStop(value, goal(), bulbs());
    } else {
      // With nothing to draw on, or with reduced motion, there is no travel: the value is the mark.
      value = Math.max(value, goal());
    }
    draw();
    if (value < goal()) {
      waits = true;
      timer = wait.later(() => step(false), BULB_MS);
    } else rest();
  };
  const go = (): void => {
    if (held || waits) return;
    if (value < goal()) step(true);
    else rest();
  };
  return {
    bind(to) {
      root = to;
      draw();
    },
    reach(s) {
      // A step after a failed one is never counted, so a failed step never gives the marks past it.
      if (failed !== null && LOAD_STEPS.indexOf(s) >= LOAD_STEPS.indexOf(failed)) return;
      done.add(s);
      go();
    },
    fail(s) {
      if (failed === null || LOAD_STEPS.indexOf(s) < LOAD_STEPS.indexOf(failed)) failed = s;
      for (const later of LOAD_STEPS.slice(LOAD_STEPS.indexOf(failed))) done.delete(later);
    },
    share(s, count, of) {
      if (!Number.isInteger(count) || !Number.isInteger(of) || of < 1 || count < 0) return;
      const told = Math.min(1, count / of);
      if (told <= (shares.get(s) ?? 0)) return;
      shares.set(s, told);
      go();
    },
    hold(percent) {
      held = true;
      if (waits) wait.drop(timer);
      waits = false;
      value = Math.min(100, Math.max(0, percent));
      draw();
      rest();
    },
    line(text) {
      if (text === own) return;
      own = text;
      draw();
    },
    value: () => value,
    mark,
    goal,
    failed: () => failed,
    settled(then) {
      if (!waits) then();
      else after.push(then);
    },
    draw,
    stop() {
      if (waits) wait.drop(timer);
      waits = false;
      after = [];
    },
  };
}

/** The run of each preloader that stands in a page, by its own node: the one begun before the interface is mounted. */
const RUNS = new WeakMap<Element, LoaderRun>();

/**
 * The run of the preloader that stands in the page from the first paint (stoodHtml), made at the first call and bound
 * to its nodes. Null where no preloader stands: the capture, autopilot and probe pages and the test scene.
 */
export function standingRun(doc: Document): LoaderRun | null {
  const loader = doc.querySelector('#app > #loader');
  if (!loader) return null;
  let run = RUNS.get(loader);
  if (!run) {
    run = createLoaderRun();
    run.bind(loader as HTMLElement);
    RUNS.set(loader, run);
  }
  return run;
}

/** The run of a preloader's node if one was begun on it, or a new one. */
export function runOf(loader: Element | null): LoaderRun {
  return (loader && RUNS.get(loader)) || createLoaderRun();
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
export function showProgress(root: HTMLElement, percent: number, own: string | null = null): void {
  const strand = root.querySelector<HTMLElement>('#strand');
  if (!strand) return;
  const bulbs = [...strand.querySelectorAll<HTMLElement>('.bulb')];
  const lit = litBulbs(percent, bulbs.length);
  bulbs.forEach((b, i) => {
    b.classList.toggle('on', i < lit);
    b.classList.toggle('head', i === lit - 1 && percent < 100);
  });
  strand.querySelector('.star')?.classList.toggle('on', percent >= 100);
  // The number is the value's whole per cent and the line is that number's, so the three never disagree.
  const shown = shownPercent(percent);
  const pct = root.querySelector('#pct');
  if (pct && pct.textContent !== String(shown)) pct.textContent = String(shown);
  const status = root.querySelector('#status');
  // A stage's own line stands only while the value is not whole: at 100 the line is the ready word, as ever.
  const line = own !== null && shown < 100 ? own : loaderStage(shown);
  if (status && status.textContent !== line) status.textContent = line;
}
