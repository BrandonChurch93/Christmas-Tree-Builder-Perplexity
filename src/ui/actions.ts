// What a control of the interface does to the design. Every change of anything but a single ornament is handed to
// `editDesign` (src/scenes/edits.ts), so what hangs on the tree is hung by the rule after every edit; a single ornament
// goes through the placing rule (src/scenes/placing.ts); a theme comes in whole. Nothing here reads the page: the
// functions are pure, and tests/ui-actions.test.ts holds every control to them.
import { lightStops } from './amount';
import { copy } from './copy';
import { LAMP_LEVELS, designFromTheme, familyOf, lampLevel, lampName, openingDesign, removeOrnament, sameDesign, type Catalogue, type Defaults, type Design } from '../app/design';
import { hash01 } from '../core/random';
import { editDesign, type Edit } from '../scenes/edits';
import { roomLeft } from '../scenes/landing';
import { copyOrnament, fillDesign, moveOrnament, placeOrnament, type Kind } from '../scenes/placing';
import { themeDesign } from '../scenes/themes';
import { aroundFor, strandBulbs, treeOf } from '../scenes/trees';
import { ornamentCentre, ornamentWidth } from '../world/ornaments/standin';
import { hangPoint } from '../world/tree/grow';

export interface Ctx {
  cat: Catalogue;
  defaults: Defaults;
  seed: number;
  /**
   * Row 173 of kit/REQUESTS.md: the tap's question of a place outside the part of the window left free, for a hang
   * that follows no tap (the keys). The page hands the scene's answer (host.outside, src/ui/mount.ts); left out,
   * nothing is called outside. Where a ball goes stays the scene's to say (src/scenes/placing.ts).
   */
  out?: NonNullable<Parameters<typeof placeOrnament>[7]>;
}

/** What the scene is told caused a change: a theme plays one way, anything else another (src/scenes/transitions.ts). */
export type Cause = 'theme' | 'edit';

export interface Outcome {
  design: Design;
  cause: Cause;
  /** Ornaments the placing rule moved, made a size smaller, or left off. */
  moved: number;
  shrunk: number;
  left: number;
  /** Ornaments this change hung. */
  added: number;
  /** The hang point of the ornament a change hung or copied, or -1. */
  at: number;
}

const outcome = (design: Design, cause: Cause, more: Partial<Outcome> = {}): Outcome => ({ design, cause, moved: 0, shrunk: 0, left: 0, added: 0, at: -1, ...more });

/** Any field of a design but its ornaments, set by a control. */
export function applyEdit(design: Design, edit: Edit, ctx: Ctx): Outcome {
  const { design: next, moved, shrunk, left } = editDesign(design, edit, ctx.cat, ctx.defaults, ctx.seed);
  return outcome(next, 'edit', { moved, shrunk, left });
}

/** A theme: every part set and the tree filled by rule with the theme's ornaments. */
export function applyTheme(id: string, ctx: Ctx): Outcome {
  return outcome(themeDesign(id, ctx.cat, ctx.defaults, ctx.seed), 'theme');
}

/** Fill tree: one batch more of the chosen ornament, hung by the fill rule. */
export function applyFill(design: Design, kind: Kind, ctx: Ctx): Outcome {
  const tree = treeOf(design.species, design.heightFt, ctx.seed);
  const next = fillDesign(design, tree, aroundFor(design, ctx.seed), ctx.cat, kind, ctx.seed);
  return outcome(next, 'edit', { added: next.ornaments.length - design.ornaments.length });
}

/** One ornament hung on the hang point nearest to `at` where it fits. */
export function applyHang(design: Design, at: number, kind: Kind, ctx: Ctx): Outcome {
  const tree = treeOf(design.species, design.heightFt, ctx.seed);
  const placed = placeOrnament(design, tree, aroundFor(design, ctx.seed), ctx.cat, at, kind, true, ctx.out);
  return outcome(placed.design, 'edit', { added: placed.at >= 0 ? 1 : 0, at: placed.at });
}

/**
 * A ball of this design and size hung on point `at`, as the world hangs it (src/world/ornaments/standin.ts): how far
 * its middle lies below the hang point and how wide it is, in metres. The ring under the mouse is drawn by it
 * (src/ui/land.ts, landBall), so the ring lies on the ball the click will hang and is as wide as that ball. It only
 * reads the world's rule: where the ball goes is the scene's to say (src/scenes/landing.ts).
 */
export function hangDrop(design: Design, at: number, kind: Pick<Kind, 'design' | 'size'>, ctx: Ctx): { drop: number; width: number } {
  const tree = treeOf(design.species, design.heightFt, ctx.seed);
  const middle = ornamentCentre(tree, { at, family: familyOf(kind.design, ctx.cat), size: kind.size });
  return { drop: hangPoint(tree, at).y - middle[1], width: ornamentWidth(kind.size) };
}

/**
 * The ball a click would hang, as the scene's place takes it (row 167 of kit/REQUESTS.md): its family and its size
 * by name. The ring under the mouse asks the scene with it (src/ui/land.ts, landRing).
 */
export function wouldHang(kind: Pick<Kind, 'design' | 'size'>, ctx: Ctx): { family: string; size: string } {
  return { family: familyOf(kind.design, ctx.cat), size: kind.size };
}

/**
 * The same ball as the scene's placeDrawn takes it (row 169 of kit/REQUESTS.md): with its design and its finish,
 * which tell a ball that is drawn real from a stand-in. The ring under the mouse asks with it where the host
 * answers the drawn place (src/ui/land.ts, drawnPlace).
 */
export function wouldDraw(kind: Pick<Kind, 'design' | 'size' | 'finish'>, ctx: Ctx): { family: string; size: string; design: string; finish: string } {
  return { ...wouldHang(kind, ctx), design: kind.design, finish: kind.finish };
}

/**
 * The words for a hang, a move or a copy that found no place: the tree carries all it may, or no free hang point is
 * left where this piece fits. Nothing was hung either way.
 */
export function noRoomWords(design: Design, cat: Catalogue): string {
  return design.ornaments.length >= cat.ornamentMax ? copy.added.treeFull : copy.added.noRoom;
}

/**
 * The true line after a tap that hung or moved nothing (decision (1509), point 7). The scene says whether the tree
 * has a place for this piece at all, in sight or out of it (src/scenes/landing.ts, roomLeft). It has: "No free spot
 * here", so the visitor taps elsewhere or turns the tree and takes nothing off. It has not: the old lines, the tree
 * is full or no room is left for this one. `from` is the hang point of the ball a Move carries, -1 for a hang or a
 * copy of `kind`.
 */
export function noPlaceWords(design: Design, kind: Kind | null, from: number, ctx: Ctx): string {
  if (roomLeft(design, kind, from, ctx.cat, ctx.seed)) return copy.added.noneHere;
  return from >= 0 ? copy.added.noRoom : noRoomWords(design, ctx.cat);
}

/** The ornament on a hang point given another design, finish, colour or size. One that no longer fits there is left as it was. */
export function applyRestyle(design: Design, at: number, change: Partial<Kind>, ctx: Ctx): Outcome {
  const now = design.ornaments.find((o) => o.at === at);
  if (!now) return outcome(design, 'edit');
  const { at: _at, ...kind } = now;
  const without = removeOrnament(design, at);
  const tree = treeOf(design.species, design.heightFt, ctx.seed);
  const placed = placeOrnament(without, tree, aroundFor(design, ctx.seed), ctx.cat, at, { ...kind, ...change });
  return placed.at === at ? outcome(placed.design, 'edit', { at }) : outcome(design, 'edit', { at });
}

export function applyRemove(design: Design, at: number): Outcome {
  return outcome(removeOrnament(design, at), 'edit');
}

/** A copy of the ornament on a hang point, hung as near to it as it fits. */
export function applyDuplicate(design: Design, at: number, ctx: Ctx): Outcome {
  const tree = treeOf(design.species, design.heightFt, ctx.seed);
  const placed = copyOrnament(design, tree, aroundFor(design, ctx.seed), ctx.cat, at);
  return outcome(placed.design, 'edit', { added: placed.at >= 0 ? 1 : 0, at: placed.at });
}

/**
 * The ornament on hang point `from` moved to hang point `to`, or to the nearest one to it where it fits. `at` is
 * where it hangs after; the design comes back unchanged, with `at` -1, when there is none on `from` or no room.
 */
export function applyMove(design: Design, from: number, to: number, ctx: Ctx): Outcome {
  const tree = treeOf(design.species, design.heightFt, ctx.seed);
  const placed = moveOrnament(design, tree, aroundFor(design, ctx.seed), ctx.cat, from, to);
  return outcome(placed.design, 'edit', { at: placed.at });
}

/** Start over: the tree, lights, trimmings and room the page opens on, with nothing hung and no garland (decision (332), point 4). */
export function applyStartOver(ctx: Ctx): Outcome {
  return outcome(openingDesign(ctx.cat, ctx.defaults), 'theme');
}

const pickOf = <T>(list: readonly T[], seed: number, turn: number, salt: number, not?: T): T => {
  const others = list.length > 1 && not !== undefined ? list.filter((x) => x !== not) : list;
  return others[Math.min(others.length - 1, Math.floor(hash01(seed, turn, salt) * others.length))]!;
};

/**
 * Surprise me, for the open step: another pick of that step's parts. `turn` counts the presses, so the same press on
 * the same page gives the same pick and nothing depends on the clock.
 *
 * A press does not leave the design as it stood while the list in hand holds another pick for the step (the lead's
 * decision (573), point 4). The press's own pick is taken first. Where it lands on the design as it stands, it is made
 * once more with the present value of every part of the step set aside: each part that has another pick then moves.
 * On the release list the Tree step has one species and one snow, so only the height can move, and the first press
 * on a fresh page picked the height the tree already had: a visitor's first press did nothing. The Room step with one
 * room on the list has its own pick, of the lamps (the lead's decision (581), point 2).
 */
export function applySurprise(design: Design, step: string, turn: number, ctx: Ctx): Outcome {
  const first = surpriseOf(design, step, turn, ctx, false);
  if (!sameDesign(first.design, design, ctx.cat)) return first;
  return surpriseOf(design, step, turn, ctx, true);
}

/** One pick for the open step. With `other` the present value of every part of the step is set aside. */
function surpriseOf(design: Design, step: string, turn: number, ctx: Ctx, other: boolean): Outcome {
  const { cat, seed } = ctx;
  const p = <T>(list: readonly T[], salt: number, not?: T): T => pickOf(list, seed, turn, salt, not);
  /** The present value of a part, to be set aside in the second pick; nothing in the first. */
  const now = <T>(value: T): T | undefined => (other ? value : undefined);
  const amount = (range: { min: number; max: number; step?: number }, salt: number, not?: number): number => {
    const step = range.step ?? 1;
    const steps = Math.floor((range.max - range.min) / step);
    return p(Array.from({ length: steps + 1 }, (_, i) => range.min + step * i), salt, not);
  };
  switch (step) {
    case 'Themes':
      return applyTheme(p(cat.themes.map((t) => t.id), 1, themeOf(design, ctx)), ctx);
    case 'Tree':
      return applyEdit(design, { species: p(cat.species.map((s) => s.id), 2, design.species), heightFt: p(cat.heightsFt, 3, now(design.heightFt)), snow: p(cat.snow.map((s) => s.id), 4, now(design.snow)) }, ctx);
    case 'Lights': {
      // The amount is a stop of the slider for the bulb that came up, and never the stop that is no lights.
      const bulb = p(cat.bulbs.map((b) => b.id), 5, design.bulb);
      return applyEdit(
        design,
        {
          bulb,
          lightColour: p(cat.lightColours.map((c) => c.id).filter((id) => id !== 'custom'), 6, now(design.lightColour)),
          lights: p(lightStops(cat, bulb).filter((n) => n > 0), 7, now(design.lights)),
          motion: p(cat.lightMotions.map((m) => m.id), 8, now(design.motion)),
        },
        ctx,
      );
    }
    case 'Garland':
      return applyEdit(design, { garland: p(cat.garlands, 9, design.garland ?? undefined), drape: p(cat.garlandDrapes, 10, now(design.drape)), rows: amount(cat.garlandRows, 11, now(design.rows)) }, ctx);
    case 'Topper':
      return applyEdit(design, { topper: p(cat.toppers, 12, design.topper), topperSize: p(cat.topperSizes, 13, now(design.topperSize)) }, ctx);
    case 'Base':
      return applyEdit(design, { base: p(cat.bases, 14, design.base), gifts: amount(cat.gifts, 15, now(design.gifts)), paper: p(cat.papers.map((x) => x[0]!), 16, now(design.paper)) }, ctx);
    case 'Room': {
      const room = p(cat.rooms.map((r) => r.id), 17, design.room);
      if (cat.rooms.length > 1) return applyRoom(design, room, ctx);
      // One room on the list (the lead's decision (581), point 2): another room cannot be picked, and the room's own
      // lamps are what a fresh page has. The press picks one of the two other lamp levels the page names (Dark,
      // Evening, Bright), never the one whose name stands, so the room and the name beside the slider both change.
      // The switches go on, as a press sets them with any room.
      const named = Object.keys(LAMP_LEVELS).filter((name) => name !== lampName(design.lamps));
      return applyEdit(design, { room, lamps: lampLevel(p(named, 18)), switches: [true, true] }, ctx);
    }
    default:
      return outcome(design, 'edit');
  }
}

/** Another room: its own lamp level comes with it, and both of its switches on. */
export function applyRoom(design: Design, roomId: string, ctx: Ctx): Outcome {
  const themed = designFromTheme(ctx.cat.themes.find((t) => t.room === roomId)?.id ?? ctx.defaults.theme, ctx.cat, ctx.defaults);
  const known = ctx.cat.rooms.some((r) => r.id === roomId);
  return applyEdit(design, known && themed.room === roomId ? { room: roomId, lamps: themed.lamps, switches: [true, true] } : { room: roomId }, ctx);
}

const THEME_FIELDS = ['species', 'heightFt', 'snow', 'bulb', 'lightColour', 'lights', 'motion', 'garland', 'topper', 'base', 'room'] as const;

/**
 * The theme a design still wears: the one whose tree, lights, trimmings and room it has. Undefined once any of them
 * was changed. A design with no garland still wears its theme when the other ten are the theme's (the lead's
 * decision (352), point 2): the page opens with the garland off, and its card's name does not change when the
 * visitor puts the garland on. Another garland than the theme's is a change like any other.
 */
export function themeOf(design: Design, ctx: Ctx): string | undefined {
  for (const t of ctx.cat.themes) {
    const d = designFromTheme(t.id, ctx.cat, ctx.defaults);
    if (THEME_FIELDS.every((f) => d[f] === design[f] || (f === 'garland' && design.garland === null))) return t.id;
  }
  return undefined;
}

/** What the counts at the foot of the picture say: the ornaments, and the lights by what they are on this tree. */
export function countsOf(design: Design): { ornaments: number; lights: number; unit: 'lights' | 'candles' | 'colourWheel' } {
  const bulbs = strandBulbs(design);
  // A tree that carries no strand whatever its light count is lit by the color wheel, as the approved studio screen says.
  if (noStrand(design)) return { ornaments: design.ornaments.length, lights: 1, unit: 'colourWheel' };
  return { ornaments: design.ornaments.length, lights: bulbs, unit: design.bulb === 'candle' ? 'candles' : 'lights' };
}

/** True on a tree that carries no strand, however many lights the design asks for. */
export function noStrand(design: Pick<Design, 'species'>): boolean {
  return strandBulbs({ species: design.species, lights: 1 }) === 0;
}
