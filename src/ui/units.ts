// A REVIEW CONTROL (row 94 of kit/REQUESTS.md): the "Real units" switch of the live page. It leaves with the last
// stand-in. Off as the page opens with no look word; a press loads the page again in its own frame with look=all
// added, a second press with it taken off (src/app/realUnits.ts). Once the flip is turned (LOOK_OPENS_REAL of
// src/core/lookSettings.ts) it is on as the page opens with no look word, and off loads the page with look=plain.
// The preloader stands while the units load, as on any load of the page.
//
// It is mounted by the live page alone (src/main.ts), never by the film's interface (src/ui/film.ts) and never on a
// capture page, so no film frame and no capture can hold it. It keeps no state and touches no saved copy.
//
// A SECOND REVIEW CONTROL (row 144): "Measure this device", beside the switch in the same holder, at its left, so
// the switch keeps its place. A press loads the probe page in the page's own frame with every real unit on
// (probeAddress in src/app/realUnits.ts); the probe's last screen offers the way back. It leaves with the switch.
//
// A THIRD REVIEW LINE (row 157, point 3): what the page draws at, under the two controls: the level, the canvas's
// real pixels, the real pixels to a CSS pixel, and after the meter stepped, that it stepped and at how many frames a
// second. Text only: it takes no press and no room of the holder. It leaves with the switch.
import { probeAddress, unitsAddress, unitsOn } from '../app/realUnits';
import { copy } from './copy';

/** The little of the page's address the switch needs: where the page is, and the call that loads another address. */
export interface UnitsAddress {
  href: string;
  search: string;
  assign(address: string): void;
}

/** A box in the pixels of the interface's root. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The room kept between a notice and the switch under it, in pixels: the finger's room over the switch (7) and 1. */
export const UNDER_GAP = 8;

/**
 * How far down the switch steps so that no notice lies over it: 0 with no notice, or with one that stands beside
 * it; else far enough that its top is UNDER_GAP under the notice's foot. Whatever the notice's length.
 */
export function stepUnder(notice: Box | null, pill: Box): number {
  if (!notice) return 0;
  const beside = notice.right <= pill.left || pill.right <= notice.left;
  const apart = notice.bottom + UNDER_GAP <= pill.top || pill.bottom + UNDER_GAP <= notice.top;
  return beside || apart ? 0 : notice.bottom + UNDER_GAP - pill.top;
}

const boxOf = (e: HTMLElement): Box => ({ left: e.offsetLeft, top: e.offsetTop, right: e.offsetLeft + e.offsetWidth, bottom: e.offsetTop + e.offsetHeight });

/** Puts the two review controls into the interface's root, under the bar of the top right corner. Returns the switch. */
export function mountRealUnits(root: HTMLElement, at: UnitsAddress): HTMLButtonElement {
  const on = unitsOn(at.search);
  const holder = root.ownerDocument.createElement('div');
  holder.className = 'hud';
  holder.id = 'hud-review';
  const button = root.ownerDocument.createElement('button');
  button.type = 'button';
  button.className = 'pill review';
  button.setAttribute('role', 'switch');
  button.setAttribute('aria-checked', String(on));
  button.dataset.review = 'units';
  button.append(root.ownerDocument.createElement('i'));
  const words = root.ownerDocument.createElement('span');
  words.textContent = copy.added.review.realUnits;
  button.append(words);
  // One press, one load: a second press of either control while the page is on its way out does nothing.
  let gone = false;
  button.addEventListener('click', () => {
    if (gone) return;
    gone = true;
    at.assign(unitsAddress(at.href, !on));
  });
  // Row 144: Measure this device. A plain button, not a switch: it leaves the page for the probe's.
  const measure = root.ownerDocument.createElement('button');
  measure.type = 'button';
  measure.className = 'pill review';
  measure.dataset.review = 'measure';
  const says = root.ownerDocument.createElement('span');
  says.textContent = copy.added.review.measure;
  measure.append(says);
  measure.addEventListener('click', () => {
    if (gone) return;
    gone = true;
    at.assign(probeAddress(at.href));
  });
  holder.append(measure);
  holder.append(button);
  root.append(holder);
  // A notice that would lie over the switch (the phone, where both stand under the top bar): the switch steps down
  // under it while it stands and comes back after. Read where each is laid out, so the step itself changes nothing.
  const notice = typeof root.querySelector === 'function' ? root.querySelector<HTMLElement>('#toast') : null;
  if (notice && typeof MutationObserver === 'function') {
    const look = (): void => {
      const step = stepUnder(notice.classList.contains('show') ? boxOf(notice) : null, boxOf(holder));
      if (step > 0) {
        holder.style.setProperty('--under', `${step}px`);
        holder.dataset.under = 'notice';
      } else delete holder.dataset.under;
    };
    new MutationObserver(look).observe(notice, { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true });
    look();
  }
  return button;
}

/** What the page draws at, for the review line. */
export interface DrawnAt {
  level: string;
  /** The canvas's real pixels. */
  width: number;
  height: number;
  /** The real pixels to a CSS pixel. */
  ratio: number;
  /** The frames a second that caused the meter's newest step; null while it has not stepped. */
  stepped: number | null;
}

/**
 * Puts the review line under the review controls (in their holder where it stands, else in the root). Returns the
 * call that writes what the page draws at; the page calls it at every fit of its canvas, so it follows a step.
 */
export function mountDrawnAt(root: HTMLElement): (at: DrawnAt) => void {
  const line = root.ownerDocument.createElement('span');
  line.id = 'hud-drawn';
  line.dataset.review = 'drawn';
  const holder = typeof root.querySelector === 'function' ? root.querySelector<HTMLElement>('#hud-review') : null;
  (holder ?? root).append(line);
  return (at) => {
    line.textContent = copy.added.review.drawnAt(at.level, at.width, at.height, at.ratio, at.stepped);
    line.dataset.level = at.level;
    line.dataset.canvas = `${at.width}x${at.height}`;
    line.dataset.ratio = String(at.ratio);
    if (at.stepped === null) delete line.dataset.stepped;
    else line.dataset.stepped = String(at.stepped);
  };
}
