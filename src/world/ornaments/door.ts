// The door for one ornament alone (kit/REQUESTS.md row 99): what the page's address asks for, and what the
// ornaments' unit answers. Nothing is drawn here; ./study.ts draws what this file says may be drawn.
//
//   ?mode=capture&scene=study&study=one&design=Ribbed&finish=Mirror&colour=Red&size=Small&ground=1C1C1F
//
// Every word is spelled as config/showcase.json spells it. design: a design's name; left out, the plain ball of
// the glass family. finish, colour: named, always, for the plain ball; for a named design a word left out is
// taken from the design's show look (ornamentSettings.show) and told back. size: left out, the show look's for a
// named design, else Medium. ground: six digits of a colour, the plain ground behind the ornament; left out, the
// door's own (ornamentSettings.door.ground).
// The door draws what the list ornamentSettings.built holds and refuses every other word, saying which word and
// why: an ornament that is not built yet is never drawn as another one.
import { ornamentSettings } from './ornamentSettings';

/** The address words of the door, in the order they are read and refused in. */
export const DOOR_WORDS = ['design', 'finish', 'colour', 'size', 'ground'] as const;
export type DoorWord = (typeof DOOR_WORDS)[number];

/** What the address asks for: each word as written, null where it is left out. */
export type DoorAsk = Record<DoorWord, string | null>;

/** The part of the catalogue the door reads (config/showcase.json, `catalogue`). */
export interface DoorCatalogue {
  ornamentFamilies: readonly { id: string; designs: readonly string[] }[];
  finishes: readonly string[];
  colours: readonly (readonly [string, string])[];
  ornamentSizes: readonly string[];
}

/** What was drawn: the words as the catalogue spells them, the design's family, the colour's number, the ground. */
export interface DoorDrew {
  design: string | null;
  family: string;
  finish: string;
  colour: string;
  hex: string;
  size: string;
  ground: string;
}

/** The door's answer: what it drew, or the word it refuses and why. */
export type DoorAnswer = { built: true; drew: DoorDrew } | { built: false; word: DoorWord; why: string };

/** The reasons a word is refused for. */
export const DOOR_WHY = {
  none: 'the catalogue has none of this name',
  notBuilt: 'not built yet',
  missing: 'the door needs this word',
  ground: 'a ground is six digits of a colour, as 1C1C1F',
} as const;

/** The words of an address. A word with nothing after it is a word left out. */
export function doorAsk(search: string): DoorAsk {
  const params = new URLSearchParams(search);
  const read = (word: DoorWord): string | null => {
    const v = params.get(word);
    return v === null || v === '' ? null : v;
  };
  return { design: read('design'), finish: read('finish'), colour: read('colour'), size: read('size'), ground: read('ground') };
}

/** The show look of a design (ornamentSettings.show): its finish, colour and size; none for the plain ball or a name the list does not hold. */
export function showLook(design: string | null): { finish: string; colour: string; size: string } | null {
  const row = design === null ? undefined : ornamentSettings.show.find((r) => r.design === design);
  return row ? { finish: row.finish, colour: row.colour, size: row.size } : null;
}

/**
 * The number the marks of the door's ball are laid by: the door's one number; in the finish Mercury the own
 * number of a design whose approved picture is not worn (ornamentSettings.door.shown); in the finish Glitter the
 * Glitter's own, whose drifts leave no dark mark above the ball's middle (ornamentSettings.door.glitter).
 */
export function doorSeed(drew: { design: string | null; finish: string }): number {
  const D = ornamentSettings.door;
  if (drew.finish === 'Glitter') return D.glitter;
  return (drew.finish === 'Mercury' && drew.design !== null ? D.shown[drew.design] : undefined) ?? D.seed;
}

/**
 * How far a drift tilts the Glitter's flakes at the door (ornamentSettings.door.tilt), or nothing where the door
 * names none: the ball then keeps the tilt it has in the room (ornamentSettings.glitter.drift.tilt).
 */
export function doorTilt(door: { tilt?: number } = ornamentSettings.door): number | undefined {
  return typeof door.tilt === 'number' && Number.isFinite(door.tilt) ? door.tilt : undefined;
}

/**
 * How far a flake of the Glitter leans at the door and how many halvings down its copy of the studio is read
 * (ornamentSettings.door.lean and .copy), each alone, or nothing where the door names none: the ball then keeps
 * what it has in the room (ornamentSettings.glitter.lean and .copy).
 */
export function doorLean(door: { lean?: number; copy?: number } = ornamentSettings.door): { glitterLean?: number; glitterCopy?: number } {
  const is = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  return { ...(is(door.lean) ? { glitterLean: door.lean } : {}), ...(is(door.copy) ? { glitterCopy: door.copy } : {}) };
}

/** What the door answers to what is asked, by the catalogue and the list of what is built (the settings' own list when none is handed). */
export function doorAnswer(ask: DoorAsk, cat: DoorCatalogue, built: typeof ornamentSettings.built = ornamentSettings.built): DoorAnswer {
  const D = ornamentSettings.door;
  const no = (word: DoorWord, why: string): DoorAnswer => ({ built: false, word, why });
  // The design: a name of the catalogue, or none for the plain ball.
  let family: string = D.plain;
  if (ask.design !== null) {
    const of = cat.ornamentFamilies.find((f) => f.designs.includes(ask.design!));
    if (!of) return no('design', DOOR_WHY.none);
    family = of.id;
  }
  const row = built.find((b) => b.family === family && b.design === ask.design);
  if (!row) return no('design', DOOR_WHY.notBuilt);
  // A named design shows in its show look where the address leaves a word out; the plain ball has none.
  const show = showLook(ask.design);
  const finish = ask.finish ?? show?.finish ?? null;
  if (finish === null) return no('finish', DOOR_WHY.missing);
  if (!cat.finishes.includes(finish)) return no('finish', DOOR_WHY.none);
  if (!row.finishes.includes(finish)) return no('finish', DOOR_WHY.notBuilt);
  const named = ask.colour ?? show?.colour ?? null;
  if (named === null) return no('colour', DOOR_WHY.missing);
  const colour = cat.colours.find((c) => c[0] === named);
  if (!colour) return no('colour', DOOR_WHY.none);
  const size = ask.size ?? show?.size ?? D.size;
  if (!cat.ornamentSizes.includes(size)) return no('size', DOOR_WHY.none);
  const ground = ask.ground ?? D.ground;
  if (!/^[0-9A-Fa-f]{6}$/.test(ground)) return no('ground', DOOR_WHY.ground);
  return { built: true, drew: { design: ask.design, family, finish, colour: colour[0], hex: colour[1], size, ground: ground.toUpperCase() } };
}
