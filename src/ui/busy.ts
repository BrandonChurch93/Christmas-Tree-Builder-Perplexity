// The loading state of a card (kit/02-SUBJECT.md, The app: "a change that needs loading shows progress on the control,
// never a frozen picture"; other species, rooms and ornament families load when first chosen, "with progress on the
// card"). The page keeps which cards wait and how far each has come; a card is named as it is in the panel, by its
// action and its value (species and noble, room and cabin, family and vintage). Nothing here touches the page.

/**
 * How far a load is: the share loaded, from 0 to 1, or the word `unmeasured` for a load that cannot say (a room's
 * wait tells only when it is over). 0 is a true nothing of a load that is measured; the word is drawn with no width.
 */
export type Share = number | 'unmeasured';

/** The cards that wait on a load, each with how far it is. */
export type Busy = ReadonlyMap<string, Share>;

export const busyKey = (action: string, value: string): string => `${action}:${value}`;

/** A share kept between 0 and 1; anything that is not a number counts as nothing loaded yet. */
export function busyShare(share: number): number {
  if (!Number.isFinite(share)) return 0;
  return share < 0 ? 0 : share > 1 ? 1 : share;
}

/** The cards with this one set to a share, or taken off the list when the share is null: the load is over. */
export function withBusy(busy: Busy, action: string, value: string, share: Share | null): Busy {
  const next = new Map(busy);
  if (share === null) next.delete(busyKey(action, value));
  else next.set(busyKey(action, value), share === 'unmeasured' ? share : busyShare(share));
  return next;
}

/** How far a card is, or null when it does not wait. */
export function busyOf(busy: Busy, action: string | undefined, value: string | undefined): Share | null {
  if (action === undefined || value === undefined) return null;
  return busy.get(busyKey(action, value)) ?? null;
}

/**
 * What is said aloud: once when a card starts to load and once when it is there, never for every step between.
 * `still`: the design still holds this card's value. The scene ends a load also when it lets the part go (another
 * card was pressed before this one came); that end is not said, since the card is not there. A load that failed is
 * ended the same way by the scene and cannot be told from one that came: it is still said ready (row 76).
 */
export function busySaid(before: Share | null, after: Share | null, still = true): 'start' | 'end' | null {
  if (before === null && after !== null) return 'start';
  if (before !== null && after === null) return still ? 'end' : null;
  return null;
}

/** What the design holds now for each part it keeps one choice of (its species, its room). */
export type BusyHeld = Readonly<Record<string, string | null | undefined>>;

/** True when the design still holds this value for this part, or keeps no single choice of the part at all. */
export function busyStill(held: BusyHeld, action: string, value: string): boolean {
  const now = held[action];
  return now === undefined || now === value;
}

/** The lists a card's name is read from: for each action, its values with the name the panel draws. */
export type BusyNames = Readonly<Record<string, readonly { readonly id: string; readonly name: string }[]>>;

/**
 * The name a waiting card is said by, read from the lists of the panel and never from the page, so the words are said
 * whichever step is open (a theme can start the load of a tree whose card is on another step). Nothing for a card the
 * lists do not know.
 */
export function busyName(names: BusyNames, action: string, value: string): string {
  return names[action]?.find((x) => x.id === value)?.name ?? '';
}

/**
 * The review address `busy=species:noble:40` (a card held as loading at 40 per cent, to be pictured), or
 * `busy=room:cabin:unmeasured` (held as a load with no measure), or null.
 */
export function busyFromAddress(text: string | null): { action: string; value: string; share: Share } | null {
  if (!text) return null;
  const parts = text.split(':');
  if (parts.length !== 3) return null;
  const [action, value, percent] = parts as [string, string, string];
  if (action && value && percent === 'unmeasured') return { action, value, share: 'unmeasured' };
  const n = Number(percent);
  if (!action || !value || percent.trim() === '' || !Number.isFinite(n)) return null;
  return { action, value, share: busyShare(n / 100) };
}
