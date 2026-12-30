// A LOST PICTURE (the mend of Dec 29). A browser may take the picture's graphics context away: its graphics process
// fell over, the device ran short of memory, a driver was reset. The canvas then shows nothing the page drew, in some
// browsers a white sheet, and a context the browser gives back holds none of what the page built: the fir's needles
// and the ornaments are not three.js's to bring back, so a page that went on drawing showed the room round bare
// boughs. The rule, for the visitor's page alone (the live page with its interface):
//   1. At the loss the canvas is hidden, so the page's own dark ground shows and never a white sheet. The frame loop
//      ends for good, the preloader is never opened onto a lost picture, and a context that comes back is never
//      drawn on as it stands.
//   2. The page is then loaded again, clean: at once when the browser says the context is back, else after
//      RESTART_AFTER_MS, and by either road never while the page is out of sight: it then waits until it is looked
//      at (a browser may hold a hidden page's context back until then, and a page loaded again unseen would spend
//      one of the visit's few loadings where nobody looks). The design is in the browser's own store and a link
//      stays in the address, so the tree comes back as it was left.
//   3. Never without end: RESTARTS_A_VISIT times in a visit at most. The count is kept in the tab's own store, as
//      the page's first lines keep theirs (index.html); where it cannot be kept the page is not loaded again at all.
//      With none left the page's one line stands that it did not load, alone on the dark ground.
//   4. A page that comes after a loss starts lighter, by that same count and never by a word in the address: one
//      level down for each time, with no sharp start and no finer make at rest (src/main.ts). The meter still steps
//      it further down where it is slow.
import type { LevelName } from '../core/config';

/** The tab's own store keeps here how many times this visit's page was loaded again after a lost picture. */
export const LOST_KEY = 'ctb-lost';
/** A visit's page is loaded again after a lost picture this many times at most. */
export const RESTARTS_A_VISIT = 2;
/** With no word from the browser that the context is back, the page is loaded again this long after the loss. */
export const RESTART_AFTER_MS = 4000;
/** The page's one line that it did not load; index.html says the same of a file that did not come (tests/lost.test.ts holds the two equal). */
export const PAGE_DID_NOT_LOAD = 'The page did not load. Please load it again.';

/** The little of `sessionStorage` the rule uses. Either call may throw in a browser that blocks storage. */
export interface LostStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The tab's own store, or null where the browser keeps none. */
export function tabStore(win: { sessionStorage?: LostStore } = window): LostStore | null {
  try {
    return win.sessionStorage ?? null;
  } catch {
    return null;
  }
}

/** How many times this visit's page was loaded again after a lost picture: 0 to RESTARTS_A_VISIT. Nothing kept, or nothing readable: 0. */
export function lostBefore(store: LostStore | null): number {
  if (!store) return 0;
  try {
    const n = Number(store.getItem(LOST_KEY) ?? 0);
    return Number.isInteger(n) && n > 0 ? Math.min(n, RESTARTS_A_VISIT) : 0;
  } catch {
    return 0;
  }
}

/** Counts one more loading again. False where none is left in this visit, or where the count cannot be kept: then the page is not loaded again. */
export function keepRestart(store: LostStore | null): boolean {
  if (!store) return false;
  try {
    const raw = Number(store.getItem(LOST_KEY) ?? 0);
    const n = Number.isInteger(raw) && raw > 0 ? raw : 0;
    if (n >= RESTARTS_A_VISIT) return false;
    store.setItem(LOST_KEY, String(n + 1));
    return store.getItem(LOST_KEY) === String(n + 1);
  } catch {
    return false;
  }
}

const DOWN: readonly LevelName[] = ['high', 'medium', 'low'];

/** The level `by` steps under `level`; the lowest stays the lowest. */
export function lighterLevel(level: LevelName, by: number): LevelName {
  const at = DOWN.indexOf(level);
  const steps = Number.isFinite(by) && by > 0 ? Math.floor(by) : 0;
  return DOWN[Math.min(DOWN.length - 1, Math.max(0, at) + steps)]!;
}

/** What the watch needs of the page; handed in, so the rule runs the same in a test. */
export interface LostHost {
  /** The picture's canvas: it tells of a context lost and of one come back, and is hidden at the loss. */
  canvas: { addEventListener(type: string, heard: () => void): void; style: { visibility: string } };
  /** Whether the context is lost now, by the context's own word. */
  isLost(): boolean;
  /** The tab's own store; null where there is none. */
  store: LostStore | null;
  /** Whether the page is out of sight. */
  hidden(): boolean;
  /** Calls `heard` once, when the page is next in sight. */
  onSeen(heard: () => void): void;
  /** Calls `run` once, `ms` milliseconds from now. */
  after(ms: number, run: () => void): void;
  /** Loads the page again. */
  reload(): void;
  /** Tells the page's one line that it did not load, with nothing of the interface left. */
  tell(): void;
}

export interface LostWatch {
  /** True from the loss on, for good: nothing more is drawn and the preloader does not open. Asks the context too, so a loss is heard in the very frame it shows in. */
  gone(): boolean;
}

/** Sets the watch on the picture's canvas (the rule at the head of the file). */
export function watchLost(host: LostHost): LostWatch {
  let lost = false;
  let settled = false;
  let waits = false;
  const again = (): void => {
    if (settled) return;
    settled = true;
    if (keepRestart(host.store)) host.reload();
    else host.tell();
  };
  // Both roads to a loading again (the browser's word that the context is back, the clock) come through here: in
  // sight at once, out of sight when the page is next looked at, and one wait however often it is asked.
  const whenSeen = (): void => {
    if (settled) return;
    if (!host.hidden()) {
      again();
      return;
    }
    if (waits) return;
    waits = true;
    host.onSeen(again);
  };
  const heardLost = (): void => {
    if (lost) return;
    lost = true;
    host.canvas.style.visibility = 'hidden';
    if (lostBefore(host.store) >= RESTARTS_A_VISIT || !host.store) {
      settled = true;
      host.tell();
      return;
    }
    host.after(RESTART_AFTER_MS, whenSeen);
  };
  host.canvas.addEventListener('webglcontextlost', heardLost);
  host.canvas.addEventListener('webglcontextrestored', () => {
    if (lost) whenSeen();
  });
  return {
    gone(): boolean {
      if (!lost && host.isLost()) heardLost();
      return lost;
    },
  };
}

/** The little of a node the telling needs. */
interface ToldNode {
  remove(): void;
  setAttribute(name: string, value: string): void;
  textContent: string | null;
}

/**
 * Tells the page's one line that it did not load, as the page's first lines tell it (index.html): told to the
 * window, the interface and the preloader gone, the note marked (so it stands in the middle of the window on the
 * page's own ground and no other note writes over it) and spoken at once.
 */
export function tellDidNotLoad(
  doc: { getElementById(id: string): ToldNode | null } = document,
  win: { __ctbTold?: boolean } = window,
): void {
  win.__ctbTold = true;
  doc.getElementById('app')?.remove();
  const note = doc.getElementById('note');
  if (!note) return;
  note.setAttribute('data-told', '');
  note.setAttribute('role', 'alert');
  note.textContent = PAGE_DID_NOT_LOAD;
}
