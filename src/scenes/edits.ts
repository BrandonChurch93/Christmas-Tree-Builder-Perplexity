// A visitor's edit of anything but a single ornament (kit/05-ARCHITECTURE.md, The state; kit/02-SUBJECT.md, Heights
// and Fit rules). A control of the app hands its change here and passes what comes back to the one function that
// records undo and redo and saves (src/app/history.ts), so what is on the tree is hung by the rule after every edit:
//   another tree (species, height or both): each ornament goes to where it hung, by `changeTree`;
//   the same tree with other lights, base, gifts or garland: the ornaments are passed through the rule again;
//   anything else: the ornaments are left exactly as they hang.
import { repairDesign, type Catalogue, type Defaults, type Design } from '../app/design';
import { changeTree, settleDesign, type Settled } from './placing';
import { aroundFor, aroundKey, treeOf } from './trees';

/** What an edit may change: any field of a design but what hangs on the tree. */
export type Edit = Partial<Omit<Design, 'ornaments'>>;

/** The fields of a design that are counts: one out of range is clamped, where a name the catalogue does not know is not taken. */
const COUNTS: readonly string[] = ['lights', 'rows', 'gifts', 'lamps'];

/**
 * The design after an edit, with what became of its ornaments. A field the catalogue does not know is left as the
 * design has it; a count is clamped as everywhere else. Ornaments handed in with an edit are not read: the single
 * ornament has its own functions (./placing), and a whole new set comes in as a design, not as an edit.
 */
export function editDesign(design: Design, edit: Edit, cat: Catalogue, defaults: Defaults, seed: number): Settled {
  const given = { ...(edit as Record<string, unknown>) };
  delete given.ornaments;
  // The edit laid over the design and repaired as any design is, with the ornaments set aside: their hang points
  // are the old tree's, and the repair would read them as the new tree's.
  const read = repairDesign({ ...design, ...given, ornaments: [] }, cat, defaults) as unknown as Record<string, unknown>;
  const draft: Record<string, unknown> = { ...design };
  for (const key of Object.keys(given)) {
    if (!(key in read)) continue;
    const asked = given[key];
    const got = read[key];
    // A count is clamped, a colour is read in either case, the switches are read one by one; any other field is a
    // name, taken only when the catalogue knows it.
    const taken = Array.isArray(asked)
      ? true
      : COUNTS.includes(key)
        ? typeof asked === 'number' && Number.isFinite(asked)
        : key === 'customLight'
          ? got === String(asked).toUpperCase()
          : got === asked;
    if (taken) draft[key] = got;
  }
  const next = draft as unknown as Design;
  const from = treeOf(design.species, design.heightFt, seed);
  const to = treeOf(next.species, next.heightFt, seed);
  if (to !== from) return changeTree(next, from, to, aroundFor(next, seed), cat);
  if (aroundKey(next, seed) !== aroundKey(design, seed)) return settleDesign(next, to, aroundFor(next, seed), cat);
  return { design: next, moved: 0, shrunk: 0, left: 0 };
}
