// The first visit's hint, and who may carry a ball (decisions (1171), C and (1185), A.1).
// Pure rules and one small memory; src/ui/mount.ts draws by them.

/** The key the page remembers a visitor's first gesture under. One short word, nothing of the visitor. */
export const FIRST_KEY = 'ctb.gestured';

/**
 * Whether a drag that begins on a hung ornament carries it. Outside the Ornaments step it never does: the drag
 * turns the tree, as a drag beside it would. In the Ornaments step a mouse or a pen carries the ball it begins on;
 * a finger carries it only where that ball is the selected one (a tap selects), so that a finger put down to turn
 * the tree does not move what it happened to land on.
 */
export function mayCarry(step: string, pointer: string, selected: number | null, at: number): boolean {
  if (step !== 'Ornaments') return false;
  if (pointer === 'touch') return selected === at;
  return true;
}

/**
 * What a mouse stands over on the picture (decision (1191), B.2): `ball` where a drag begun there would carry a hung
 * ornament, nothing where it would turn the tree. The pointer's shape tells the visitor which it will be.
 */
export function mouseOver(step: string, at: number | null, hung: boolean, selected: number | null): 'ball' | '' {
  return at !== null && hung && mayCarry(step, 'mouse', selected, at) ? 'ball' : '';
}

/** The words of the hint until the visitor's first gesture: what a drag and two fingers, or the wheel, do. */
export function firstWords(coarse: boolean, words: { firstTouch: string; firstMouse: string }): string {
  return coarse ? words.firstTouch : words.firstMouse;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

const storeOf = (): Store | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // A frame of another site, or a browser that keeps nothing: the hint then shows once a visit.
    return null;
  }
};

/** Whether this browser has seen a gesture on the tree before. False where nothing can be remembered. */
export function gesturedBefore(store: Store | null = storeOf()): boolean {
  try {
    return store?.getItem(FIRST_KEY) === '1';
  } catch {
    return false;
  }
}

/** Remembers that a gesture was made, so the hint does not come back on the next visit. */
export function rememberGesture(store: Store | null = storeOf()): void {
  try {
    store?.setItem(FIRST_KEY, '1');
  } catch {
    /* nothing is kept, and that is no fault */
  }
}
