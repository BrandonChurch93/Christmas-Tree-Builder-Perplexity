// The design store: the one place the design changes (kit/05-ARCHITECTURE.md, The state).
// Every change goes through `change`, which repairs it, remembers the design before it for undo,
// forgets what could have been redone, saves a copy in the browser and tells whoever listens.
// The store knows nothing of the page: storage is handed in, so it runs the same in a test.
import {
  encodeDesign,
  repairDesign,
  saveDesign,
  type Catalogue,
  type Defaults,
  type Design,
  type DesignStorage,
  type HangLookup,
} from './design';

export type ChangeKind = 'change' | 'undo' | 'redo' | 'reset';

export type Listener = (design: Design, kind: ChangeKind) => void;

export interface StoreOptions {
  catalogue: Catalogue;
  defaults: Defaults;
  /**
   * The catalogue the share code and the saved copy are written against, where it is not `catalogue`: the whole
   * catalogue under a page that offers a cut of it (src/app/release.ts), so a code made before the cut still opens
   * and a code made under it still opens when the cut grows. Left out: `catalogue`.
   */
  codes?: Catalogue;
  /**
   * What is done to every design on its way in, before it is repaired against `catalogue`: under a cut catalogue,
   * the fall of what is off the list (src/app/release.ts, `releaseFall`). Every door goes through it, because every
   * design the store takes does: the first one, a change, a reset. Left out: nothing.
   */
  before?: (raw: unknown) => unknown;
  /** The hang points of each tree, once trees exist. Ornaments are kept inside the tree they hang on. */
  hang?: HangLookup;
  /** Where the design is saved after every change. Leave out for no saving. */
  storage?: DesignStorage | null;
  /** Most steps that can be undone. Older steps are forgotten. */
  limit?: number;
}

export interface ChangeOptions {
  /**
   * Changes that carry the same merge name and follow one another count as one step,
   * so one drag of a slider is one undo. Call `commit` when the drag ends.
   */
  merge?: string;
}

export interface DesignStore {
  /** The design as it is now. It is frozen: an edit makes a new design and passes it to `change`. */
  get(): Design;
  /** Makes a change. False when the design it leads to is the one already there. */
  change(next: Design | ((design: Design) => Design), options?: ChangeOptions): boolean;
  /** Ends a run of merged changes, so the next one starts a new step. */
  commit(): void;
  undo(): boolean;
  redo(): boolean;
  canUndo(): boolean;
  canRedo(): boolean;
  /** Starts again from a design, with nothing to undo or redo. */
  reset(design: unknown): void;
  /** Calls the listener after every change. Returns the way to stop listening. */
  subscribe(listener: Listener): () => void;
  /** How many steps can be undone and redone. */
  depth(): { undo: number; redo: number };
  /** False when the last save did not reach the browser's storage, or there is none. */
  saved(): boolean;
  /** The share code of the design as it is now. */
  code(): string;
}

export const DEFAULT_UNDO_LIMIT = 200;

function freeze(design: Design): Design {
  for (const ornament of design.ornaments) Object.freeze(ornament);
  Object.freeze(design.ornaments);
  Object.freeze(design.switches);
  return Object.freeze(design);
}

interface Step {
  design: Design;
  code: string;
}

export function createDesignStore(initial: unknown, options: StoreOptions): DesignStore {
  const { catalogue, defaults, hang, before } = options;
  const codes = options.codes ?? catalogue;
  const storage = options.storage ?? null;
  const limit = Math.max(1, Math.floor(options.limit ?? DEFAULT_UNDO_LIMIT));
  const listeners = new Set<Listener>();

  const step = (raw: unknown): Step => {
    // repairDesign builds a new object every time, so freezing it never freezes something the caller still holds.
    const design = freeze(repairDesign(before ? before(raw) : raw, catalogue, defaults, hang));
    return { design, code: encodeDesign(design, codes) };
  };

  let present = step(initial);
  let past: Step[] = [];
  let future: Step[] = [];
  /** The merge name of the newest step in `past`, while its run of changes is still open. */
  let open: string | null = null;
  let lastSaveWorked = false;

  const settle = (kind: ChangeKind): void => {
    lastSaveWorked = saveDesign(storage, present.design, codes);
    // Everyone hears about the change, even when one listener fails. The first failure is then passed on.
    let failure: unknown;
    let failed = false;
    for (const listener of [...listeners]) {
      try {
        listener(present.design, kind);
      } catch (error) {
        if (!failed) failure = error;
        failed = true;
      }
    }
    if (failed) throw failure;
  };

  return {
    get: () => present.design,
    code: () => present.code,

    change(next, changeOptions = {}) {
      const candidate = typeof next === 'function' ? next(present.design) : next;
      const after = step(candidate);
      if (after.code === present.code) return false;
      const merge = changeOptions.merge ?? null;
      const before = past[past.length - 1];
      if (merge !== null && open === merge && before) {
        // The same drag, still going: the step that began it stands, and only the present moves.
        present = after;
        if (after.code === before.code) {
          // The drag came back to where it began. There is nothing left to undo from it.
          past.pop();
          open = null;
        }
      } else {
        past.push(present);
        if (past.length > limit) past = past.slice(past.length - limit);
        future = [];
        present = after;
        open = merge;
      }
      settle('change');
      return true;
    },

    commit() {
      open = null;
    },

    undo() {
      const before = past.pop();
      if (!before) return false;
      future.push(present);
      present = before;
      open = null;
      settle('undo');
      return true;
    },

    redo() {
      const after = future.pop();
      if (!after) return false;
      past.push(present);
      present = after;
      open = null;
      settle('redo');
      return true;
    },

    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    depth: () => ({ undo: past.length, redo: future.length }),
    saved: () => lastSaveWorked,

    reset(design) {
      present = step(design);
      past = [];
      future = [];
      open = null;
      settle('reset');
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
