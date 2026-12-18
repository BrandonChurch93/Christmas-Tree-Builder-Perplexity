// The disc's count off the tap (the lead's decision (1453) of Dec 18, 2026; ./seenDisc.ts holds the count and
// ./seenPlace.ts the rule). The scene calls `frame` once in each picture of its own (never in a frame of the film
// or under a still's camera), and the count goes on there by these bounds:
// (a) it begins after the tree stands and its first picture is drawn: the first call for a tree counts nothing;
// (b) a budget by time: it stops in a frame once SEEN_COUNT_MS are spent there, with one place at least;
// (c) it rests while a pointer is down and goes on when every pointer is up;
// (d) the size last asked for and not found kept is counted first (the size the visitor holds, once a tap has asked
//     for it; the smallest before that, which the pick reads), then the other sizes; when the tree changes, the
//     answers kept for the old tree are dropped and the count starts again;
// (e) a tap counts nothing (seenPlace.buriedAt reads the kept answers alone).
// And one thing before all of it ((1455) 2): the first counts a page makes cost many times a later one (3 to 14 ms
// of CPU each against 0.2 to 1, measured in Node on Dec 18; why is not known), so `warm` spends SEEN_WARM_PLACES of
// them when the scene is made, before the preloader lifts and before any picture.
// It runs only under the disc's reading and only on a tree that keeps hangBefore (the real Fraser fir).
import type { GrownTree } from '../world/tree/grow';
import { discCount, discDrop } from './seenDisc';
import type { SeenRule } from './seenPlace';

/** The most time the count takes of one frame, in milliseconds (the lead's bound (1453) 3 (b)). */
export const SEEN_COUNT_MS = 2;

/** How many places are counted when the scene is made, before its first picture. */
export const SEEN_WARM_PLACES = 24;

/** What tells of the pointers: the page's window, or a stand-in for it. */
export interface PointerSource {
  addEventListener(type: string, heard: (e: { pointerId?: number }) => void, how?: { capture?: boolean; passive?: boolean }): void;
  removeEventListener(type: string, heard: (e: { pointerId?: number }) => void, how?: { capture?: boolean }): void;
}

export interface SeenCount {
  /** Before the first picture: counts the first SEEN_WARM_PLACES places of the tree, whatever time they take. */
  warm(tree: GrownTree): void;
  /** One picture of the scene's own: counts a little for the tree that stands. True when nothing is left to count. */
  frame(tree: GrownTree): boolean;
  /** Stops hearing the pointers. */
  dispose(): void;
}

const pageWindow = (): PointerSource | null => {
  const w = (globalThis as { window?: Partial<PointerSource> }).window;
  return w && typeof w.addEventListener === 'function' && typeof w.removeEventListener === 'function' ? (w as PointerSource) : null;
};

export function seenCount(
  rule: SeenRule | null,
  pointers: PointerSource | null = pageWindow(),
  clock: () => number = () => performance.now(),
): SeenCount {
  const on = rule !== null && rule.reading === 'disc';
  const down = new Set<number>();
  const press = (e: { pointerId?: number }): void => void down.add(e.pointerId ?? 0);
  const lift = (e: { pointerId?: number }): void => void down.delete(e.pointerId ?? 0);
  const away = (): void => down.clear();
  const how = { capture: true, passive: true };
  if (on && pointers) {
    pointers.addEventListener('pointerdown', press, how);
    pointers.addEventListener('pointerup', lift, how);
    pointers.addEventListener('pointercancel', lift, how);
    // A pointer let go outside the page is not told to it: the page losing the visitor's eye ends every press.
    pointers.addEventListener('blur', away, how);
  }
  let stands: GrownTree | null = null;
  let pictures = 0;
  return {
    warm(tree: GrownTree): void {
      if (!on || !tree.hangBefore) return;
      // A call with no time to spend lays the tree's pieces, or counts one place.
      for (let n = 0; n <= SEEN_WARM_PLACES; n += 1) if (discCount(tree, 0, clock)) return;
    },
    frame(tree: GrownTree): boolean {
      if (!on || !tree.hangBefore) return true;
      if (tree !== stands) {
        if (stands) discDrop(stands);
        stands = tree;
        pictures = 0;
      }
      pictures += 1;
      if (pictures < 2 || down.size > 0) return false;
      return discCount(tree, SEEN_COUNT_MS, clock);
    },
    dispose(): void {
      if (on && pointers) {
        pointers.removeEventListener('pointerdown', press, how);
        pointers.removeEventListener('pointerup', lift, how);
        pointers.removeEventListener('pointercancel', lift, how);
        pointers.removeEventListener('blur', away, how);
      }
      down.clear();
    },
  };
}
