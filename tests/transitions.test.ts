// How a change of design is played (src/scenes/transitions.ts): the kit's transition rules as pure functions of the app clock.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { firstDesign, type Design } from '../src/app/design';
import {
  COLOUR_RACE_S,
  CROSS_FADE_S,
  DRESSING,
  LAMPS_FADE_S,
  ROOM_DIP_S,
  THEME_BEGINS,
  THEME_LEAD_S,
  THEME_S,
  TREE_TURN_S,
  changeBetween,
  changeLength,
  lampsBetween,
  lampsCome,
  showing,
  smooth,
  type Change,
  type Showing,
} from '../src/scenes/transitions';

const config = raw as unknown as Config;
const cat = config.catalogue;
const first: Design = firstDesign(cat, config.defaults);
const SETTLED: Showing = { done: true, tree: 'new', room: 'new', come: { lights: 1, ornaments: 1, garland: 1, topper: 1, base: 1 }, old: false, turn: 0, dark: 0, fade: null };

const TREE: Change = { kind: 'tree', tree: true, room: false };
const ROOM: Change = { kind: 'room', tree: false, room: true };
const THEMES: Change[] = [
  { kind: 'theme', tree: false, room: false },
  { kind: 'theme', tree: true, room: false },
  { kind: 'theme', tree: false, room: true },
  { kind: 'theme', tree: true, room: true },
];
const COLOUR: Change = { kind: 'colour', tree: false, room: false };
const PLAYED: Change[] = [COLOUR, TREE, ROOM, ...THEMES];
/** Every 240th of a second from the start of a change to a little past its end. */
const moments = (change: Change, reduced = false): number[] => {
  const n = Math.round(changeLength(change, reduced) * 240);
  return Array.from({ length: n + 12 }, (_, i) => i / 240);
};
const rises = (values: number[]): boolean => values.every((v, i) => i === 0 || v >= values[i - 1]!);

describe('the kind of a change', () => {
  it('names what one control changes: nothing, the tree, the room, or something that shows at once', () => {
    expect(changeBetween(first, first, 'edit', cat)).toEqual({ kind: 'none', tree: false, room: false });
    expect(changeBetween(first, { ...first }, 'theme', cat).kind).toBe('none');
    const species = cat.species.find((s) => s.id !== first.species)!.id;
    const height = cat.heightsFt.find((h) => h !== first.heightFt)!;
    const room = cat.rooms.find((r) => r.id !== first.room)!.id;
    expect(changeBetween(first, { ...first, species }, 'edit', cat)).toEqual({ kind: 'tree', tree: true, room: false });
    expect(changeBetween(first, { ...first, heightFt: height }, 'edit', cat)).toEqual({ kind: 'tree', tree: true, room: false });
    expect(changeBetween(first, { ...first, room }, 'edit', cat)).toEqual({ kind: 'room', tree: false, room: true });
    expect(changeBetween(first, { ...first, lamps: first.lamps === 40 ? 41 : 40 }, 'edit', cat)).toEqual({ kind: 'plain', tree: false, room: false });
    expect(changeBetween(first, { ...first, topperGlow: !first.topperGlow }, 'edit', cat).kind).toBe('plain');
    const colour = cat.lightColours.find((c) => c.id !== first.lightColour && c.id !== 'custom')!.id;
    expect(first.lights).toBeGreaterThan(0);
    expect(changeBetween(first, { ...first, lightColour: colour }, 'edit', cat)).toEqual({ kind: 'colour', tree: false, room: false });
    expect(changeBetween(first, { ...first, lightColour: 'custom' }, 'edit', cat).kind).toBe('colour');
    // The custom colour's own value shows at once, and so does a colour set on a tree with no lights.
    expect(changeBetween({ ...first, lightColour: 'custom' }, { ...first, lightColour: 'custom', customLight: '#123456' }, 'edit', cat).kind).toBe('plain');
    expect(changeBetween(first, { ...first, customLight: '#123456' }, 'edit', cat).kind).toBe('plain');
    expect(changeBetween({ ...first, lights: 0 }, { ...first, lights: 0, lightColour: colour }, 'edit', cat).kind).toBe('plain');
    // The tree's turn and the room's dip come before the race.
    expect(changeBetween(first, { ...first, species, lightColour: colour }, 'edit', cat).kind).toBe('tree');
    expect(changeBetween(first, { ...first, room, lightColour: colour }, 'edit', cat).kind).toBe('room');
  });

  it('plays a theme part by part, and a change of tree and room together as a theme', () => {
    const species = cat.species.find((s) => s.id !== first.species)!.id;
    const room = cat.rooms.find((r) => r.id !== first.room)!.id;
    expect(changeBetween(first, { ...first, topperGlow: !first.topperGlow }, 'theme', cat)).toEqual({ kind: 'theme', tree: false, room: false });
    expect(changeBetween(first, { ...first, species }, 'theme', cat)).toEqual({ kind: 'theme', tree: true, room: false });
    expect(changeBetween(first, { ...first, species, room }, 'theme', cat)).toEqual({ kind: 'theme', tree: true, room: true });
    expect(changeBetween(first, { ...first, species, room }, 'edit', cat)).toEqual({ kind: 'theme', tree: true, room: true });
  });
});

describe('a change on the app clock', () => {
  it('shows a plain change, or none, at once', () => {
    for (const kind of ['none', 'plain'] as const)
      for (const reduced of [false, true]) {
        const change: Change = { kind, tree: false, room: false };
        expect(changeLength(change, reduced)).toBe(0);
        expect(showing(change, 0, reduced)).toEqual(SETTLED);
      }
  });

  it('begins with nothing new come on and ends on the new design, whatever is played', () => {
    for (const change of PLAYED) {
      const start = showing(change, 0, false);
      expect(start.done).toBe(false);
      // A theme in the same room swaps its tree at the first moment and a colour race keeps its tree; every other change
      // begins on the old picture.
      const atOnce = (change.kind === 'theme' && !change.room) || change.kind === 'colour';
      expect([start.tree, start.room, start.old]).toEqual(atOnce ? ['new', 'new', !change.tree] : ['old', 'old', true]);
      expect([start.turn, start.dark, start.fade]).toEqual([0, 0, null]);
      expect(Object.values(start.come)).toEqual(change.kind === 'colour' ? [0, 1, 1, 1, 1] : [0, 0, 0, 0, 0]);
      expect(showing(change, -3, false)).toEqual(start);
      const length = changeLength(change, false);
      for (const t of [length, length + 0.001, length + 60, Infinity, NaN]) expect(showing(change, t, false)).toEqual(SETTLED);
      expect(showing(change, length - 1e-9, false).done).toBe(false);
    }
  });

  it('is a function of the time alone: the same moment is the same whatever was asked before', () => {
    for (const change of PLAYED) {
      const forward = moments(change).map((t) => showing(change, t, false));
      const backward = moments(change).reverse().map((t) => showing(change, t, false)).reverse();
      expect(backward).toEqual(forward);
    }
  });

  it('never shows a tree that is half one and half the other, or dressing with no tree of its own', () => {
    for (const change of PLAYED)
      for (const t of moments(change)) {
        const s = showing(change, t, false);
        expect(['old', 'new']).toContain(s.tree);
        expect(['old', 'new']).toContain(s.room);
        for (const part of DRESSING) expect(s.come[part]).toBeGreaterThanOrEqual(0), expect(s.come[part]).toBeLessThanOrEqual(1);
        // The new dressing cannot hang on the old tree, and the old dressing cannot hang on the new one.
        if (change.tree && s.tree === 'old') expect(Object.values(s.come)).toEqual([0, 0, 0, 0, 0]);
        if (change.tree && s.tree === 'new') expect(s.old).toBe(false);
        // The old room never stands behind the new tree, nor the new room behind the old one.
        expect(s.room).toBe(s.tree);
        expect(s.turn).toBeGreaterThanOrEqual(0);
        expect(s.turn).toBeLessThan(360);
        expect(s.dark).toBeGreaterThanOrEqual(0);
        expect(s.dark).toBeLessThanOrEqual(1);
      }
  });
});

describe('a change of colour set', () => {
  it('sends the new colours racing up the strand from the bottom, the old ones lit above them', () => {
    expect(changeLength(COLOUR, false)).toBe(COLOUR_RACE_S);
    expect(COLOUR_RACE_S).toBeLessThanOrEqual(1);
    const all = moments(COLOUR).filter((t) => t < COLOUR_RACE_S).map((t) => showing(COLOUR, t, false));
    expect(rises(all.map((s) => s.come.lights))).toBe(true);
    expect(all[0]!.come.lights).toBe(0);
    expect(all[all.length - 1]!.come.lights).toBeGreaterThan(0.99);
    // A race: the same speed all the way up the strand.
    expect(showing(COLOUR, COLOUR_RACE_S / 4, false).come.lights).toBeCloseTo(0.25, 9);
    expect(showing(COLOUR, COLOUR_RACE_S / 2, false).come.lights).toBeCloseTo(0.5, 9);
    // Nothing else moves: the same tree in the same room, all that hangs on it in place, no turn, no dip, no fade.
    for (const s of all) expect({ ...s, come: { ...s.come, lights: 1 }, old: false, done: true }).toEqual(SETTLED);
    expect(all.every((s) => s.old && !s.done)).toBe(true);
  });
});

describe('a change of species or height', () => {
  it('turns the tree once, at rest at both ends, and swaps at the moment it faces away', () => {
    const half = TREE_TURN_S / 2;
    const turns = moments(TREE).filter((t) => t < TREE_TURN_S).map((t) => showing(TREE, t, false).turn);
    expect(rises(turns)).toBe(true);
    expect(turns[0]).toBe(0);
    expect(turns[1]!).toBeLessThan(0.1);
    expect(turns[turns.length - 1]!).toBeGreaterThan(359.9);
    expect(showing(TREE, half, false).turn).toBeCloseTo(180, 9);
    expect(showing(TREE, half - 1e-9, false).tree).toBe('old');
    expect(showing(TREE, half, false).tree).toBe('new');
    // Before the swap the old tree turns as it was, lights and all; no dip and no fade at any moment.
    for (const t of moments(TREE)) {
      const s = showing(TREE, t, false);
      expect([s.dark, s.fade]).toEqual([0, null]);
      if (t < half) expect([s.old, ...Object.values(s.come)]).toEqual([true, 0, 0, 0, 0, 0]);
    }
  });

  it('brings the new tree round dressed, its lights racing back up it', () => {
    const half = TREE_TURN_S / 2;
    const after = moments(TREE).filter((t) => t >= half && t < TREE_TURN_S).map((t) => showing(TREE, t, false));
    expect(after[0]!.come.lights).toBe(0);
    expect(rises(after.map((s) => s.come.lights))).toBe(true);
    expect(after[after.length - 1]!.come.lights).toBeGreaterThan(0.99);
    // A race: the same speed all the way up the strand.
    expect(showing(TREE, half + half / 4, false).come.lights).toBeCloseTo(0.25, 9);
    expect(showing(TREE, half + half / 2, false).come.lights).toBeCloseTo(0.5, 9);
    for (const s of after) expect([s.come.ornaments, s.come.garland, s.come.topper, s.come.base]).toEqual([1, 1, 1, 1]);
  });
});

describe('a change of room', () => {
  it('is a short dip through dark, with the room swapped at the darkest', () => {
    const half = ROOM_DIP_S / 2;
    expect(ROOM_DIP_S).toBeLessThanOrEqual(0.75);
    const down = moments(ROOM).filter((t) => t < half).map((t) => showing(ROOM, t, false));
    const up = moments(ROOM).filter((t) => t >= half && t < ROOM_DIP_S).map((t) => showing(ROOM, t, false));
    expect(rises(down.map((s) => s.dark))).toBe(true);
    expect(rises(up.map((s) => -s.dark))).toBe(true);
    expect(down.every((s) => s.room === 'old')).toBe(true);
    expect(up.every((s) => s.room === 'new')).toBe(true);
    expect(up[0]!.dark).toBe(1);
    expect(showing(ROOM, half - 1e-9, false).dark).toBeGreaterThan(0.999999);
    // The same way down as up, and the tree does not turn.
    expect(showing(ROOM, half / 2, false).dark).toBeCloseTo(showing(ROOM, half + half / 2, false).dark, 9);
    for (const s of [...down, ...up]) expect([s.turn, s.fade]).toEqual([0, null]);
  });
});

describe('a change of theme', () => {
  it('runs its parts in order over under a second: tree, lights, ornaments, garland, topper, base', () => {
    expect(DRESSING).toEqual(['lights', 'ornaments', 'garland', 'topper', 'base']);
    const begins = DRESSING.map((part) => THEME_BEGINS[part]);
    expect(begins[0]!).toBeGreaterThan(0);
    expect(begins.every((b, i) => i === 0 || b > begins[i - 1]!)).toBe(true);
    expect(begins[begins.length - 1]!).toBeLessThan(THEME_S);
    for (const change of THEMES) {
      const length = changeLength(change, false);
      expect(length).toBeLessThan(1);
      const lead = change.room ? THEME_LEAD_S : 0;
      const all = moments(change).filter((t) => t < length);
      // The first moment each part shows anything new, the tree first.
      const firstNew = (pick: (s: Showing) => boolean): number => all.find((t) => pick(showing(change, t, false)))!;
      const order = [firstNew((s) => s.tree === 'new'), ...DRESSING.map((part) => firstNew((s) => s.come[part] > 0))];
      expect(order.every((t, i) => i === 0 || t > order[i - 1]!)).toBe(true);
      expect(order[0]!).toBeCloseTo(lead, 9);
      for (const part of DRESSING) {
        expect(rises(all.map((t) => showing(change, t, false).come[part]))).toBe(true);
        expect(showing(change, lead + THEME_BEGINS[part], false).come[part]).toBe(0);
      }
      // Each part is wholly on before the next begins, and the last one at the end.
      DRESSING.forEach((part, i) => {
        const next = DRESSING[i + 1];
        if (next) expect(showing(change, lead + THEME_BEGINS[next], false).come[part]).toBe(1);
        else expect(showing(change, length - 1e-9, false).come[part]).toBeGreaterThan(0.999999);
      });
      for (const t of all) expect([showing(change, t, false).turn, showing(change, t, false).fade]).toEqual([0, null]);
    }
  });

  it('keeps the old dressing on a tree that stays, and takes it off with a tree that goes', () => {
    for (const change of THEMES) {
      const length = changeLength(change, false);
      const lead = change.room ? THEME_LEAD_S : 0;
      for (const t of moments(change).filter((m) => m < length)) {
        const s = showing(change, t, false);
        expect(s.old).toBe(!change.tree || t < lead);
      }
    }
  });

  it('swaps a new room in at the darkest of a short dip, and stays lit when the room stays', () => {
    for (const change of THEMES) {
      const length = changeLength(change, false);
      const darks = moments(change).filter((t) => t < length).map((t) => showing(change, t, false).dark);
      if (!change.room) {
        expect(darks.every((d) => d === 0)).toBe(true);
        expect(showing(change, 0, false).tree).toBe('new');
        continue;
      }
      expect(showing(change, THEME_LEAD_S, false).dark).toBe(1);
      expect(showing(change, THEME_LEAD_S, false).room).toBe('new');
      expect(showing(change, THEME_LEAD_S - 1e-9, false).room).toBe('old');
      expect(Math.max(...darks)).toBe(1);
      // Light again before the ornaments begin.
      expect(showing(change, THEME_LEAD_S + THEME_BEGINS.ornaments, false).dark).toBe(0);
    }
  });
});

describe('reduced motion', () => {
  it('cross-fades every played change: no turn, no race, no pop, no dip', () => {
    for (const change of PLAYED) {
      expect(changeLength(change, true)).toBe(CROSS_FADE_S);
      const all = moments(change, true).filter((t) => t < CROSS_FADE_S).map((t) => showing(change, t, true));
      for (const s of all) {
        expect({ ...s, fade: null, done: true }).toEqual(SETTLED);
        expect(s.done).toBe(false);
      }
      const fades = all.map((s) => s.fade!);
      expect(fades[0]).toBe(0);
      expect(rises(fades)).toBe(true);
      // At rest when it begins: a fade, not a jump.
      expect(fades[1]!).toBeLessThan(0.001);
      expect(fades[fades.length - 1]!).toBeGreaterThan(0.99);
      expect(showing(change, CROSS_FADE_S / 2, true).fade).toBeCloseTo(0.5, 9);
      expect(showing(change, CROSS_FADE_S, true)).toEqual(SETTLED);
    }
  });
});

describe('lights out', () => {
  it('fades the room lamps from where they were to where they go, at rest at both ends', () => {
    expect(lampsCome(-1)).toBe(0);
    expect(lampsCome(0)).toBe(0);
    expect(lampsCome(LAMPS_FADE_S / 2)).toBeCloseTo(0.5, 9);
    expect(lampsCome(LAMPS_FADE_S)).toBe(1);
    expect(lampsCome(LAMPS_FADE_S + 5)).toBe(1);
    expect(lampsCome(NaN)).toBe(0);
    const steps = Array.from({ length: 241 }, (_, i) => lampsCome((i / 240) * LAMPS_FADE_S));
    expect(rises(steps)).toBe(true);
    expect(steps[1]!).toBeLessThan(0.001);
    expect(lampsBetween(62, 0, 0)).toBe(62);
    expect(lampsBetween(62, 0, LAMPS_FADE_S)).toBe(0);
    expect(lampsBetween(0, 62, LAMPS_FADE_S / 2)).toBeCloseTo(31, 9);
    expect(smooth(0.25) + smooth(0.75)).toBeCloseTo(1, 12);
  });
});
