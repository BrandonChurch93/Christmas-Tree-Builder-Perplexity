// Row 77 of kit/REQUESTS.md: the scene's word for a load and the panel's card for it are two things that only the
// app joins (src/main.ts), and the interface takes plain strings, so no type holds the two together. Held here:
// every part and value the scene can tell is one the panel can find a card for and name. The test reads three
// things and changes none: the three words of SceneLoad, the cards the panel draws (their data-a and data-v), and
// the catalogue's ids. It also holds that the app's line passes the part and the value on as they are. How the
// share is passed, and what the interface does with it, is not held here.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import { defaultOrnament, familyOf } from '../src/app/design';
import type { Config } from '../src/core/config';
import { createBlockout } from '../src/scenes/blockout';
import type { SceneLoad } from '../src/scenes/scene';
import { firstView } from '../src/scenes/themes';
import type { Ctx } from '../src/ui/actions';
import { busyKey, busyName, busyOf, withBusy, type BusyNames } from '../src/ui/busy';
import { esc, stepHtml, type PanelState } from '../src/ui/steps';

// Every room is given a wait that ends when the test says so, so that each is a load and the scene tells of it.
const seen = vi.hoisted(() => ({ arrive: [] as (() => void)[] }));
vi.mock('../src/world/rooms/standin', async (original) => {
  const real = await original<typeof import('../src/world/rooms/standin')>();
  return {
    ...real,
    buildStandInRoom: (...args: Parameters<typeof real.buildStandInRoom>) => {
      const room = real.buildStandInRoom(...args);
      const light = new Promise<void>((arrive) => seen.arrive.push(arrive));
      return Object.assign(room, { ready: () => light });
    },
  };
});

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const first = firstView(cat, config.defaults, config.seed);

/**
 * The three words of SceneLoad, as a list the test can walk. The compiler holds it to the type (npm run typecheck
 * reads the tests): a word of the type that is missing here does not compile, nor does a word here the type has not.
 */
const WORDS: Record<SceneLoad['part'], true> = { species: true, room: true, family: true };
const parts = Object.keys(WORDS) as SceneLoad['part'][];

/** For each part, the ids the design can have it under: SceneLoad's value is "the id the design has it under". */
const ids: Record<SceneLoad['part'], readonly string[]> = {
  species: cat.species.map((x) => x.id),
  room: cat.rooms.map((x) => x.id),
  family: cat.ornamentFamilies.map((x) => x.id),
};

/** Every control with an action and a value in a piece of the panel's markup, as the page finds them: [data-a][data-v]. */
function cardsIn(html: string): { a: string; v: string }[] {
  const found: { a: string; v: string }[] = [];
  for (const tag of html.match(/<[a-z][^>]*>/g) ?? []) {
    const a = / data-a="([^"]*)"/.exec(tag);
    const v = / data-v="([^"]*)"/.exec(tag);
    if (a && v) found.push({ a: a[1]!, v: v[1]! });
  }
  return found;
}

/** The cards of all the steps of the catalogue, each step drawn open on the first view, with the step it stands in. */
const brush = defaultOrnament(cat);
const at = (step: string): PanelState => ({ design: first, step, family: familyOf(brush.design, cat), brush, selected: null });
const drawn = cat.steps.map((step) => ({ step, html: stepHtml(at(step), ctx) }));
const cards = drawn.flatMap((d) => cardsIn(d.html).map((c) => ({ ...c, step: d.step })));
/** The page writes a value into the markup through esc(); a card is looked for by the value written so. */
const cardFor = (part: string, value: string): { a: string; v: string; step: string }[] => cards.filter((c) => c.a === part && c.v === esc(value));

/** The lists the page reads a waiting card's name from, read out of the page's own source: `<action>: cat.<list>`. */
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
function listOf(source: string, action: string): string | null {
  const from = source.indexOf('const busyNames');
  if (from < 0) return null;
  const body = source.slice(from, source.indexOf('}', from));
  return new RegExp(`\\b${action}:\\s*cat\\.(\\w+)`).exec(body)?.[1] ?? null;
}
const names: BusyNames = Object.fromEntries(
  parts.map((part) => {
    const list = listOf(mount, part);
    const rows = list ? (cat as unknown as Record<string, unknown>)[list] : null;
    return [part, Array.isArray(rows) ? (rows as { id: string; name: string }[]) : []];
  }),
);

beforeEach(() => {
  seen.arrive.length = 0;
});

describe('what the test reads', () => {
  it('is not empty: three words, a catalogue with ids under each, and a panel that draws cards', () => {
    expect(parts.length).toBe(3);
    for (const part of parts) {
      expect(ids[part].length, part).toBeGreaterThan(0);
      // No id twice, and none empty: each names one card.
      expect(new Set(ids[part]).size, part).toBe(ids[part].length);
      for (const id of ids[part]) expect(id.length, part).toBeGreaterThan(0);
    }
    expect(drawn.length).toBe(cat.steps.length);
    expect(cards.length).toBeGreaterThan(0);
  });

  it('finds a card by its action and value as the page does, on markup written here', () => {
    const html = '<div><button class="tile on" type="button" data-a="room" data-v="cabin"><b>Cabin</b></button><button data-a="next">On</button><input data-a="height" value="7"><i data-v="lost"></i></div>';
    // One of the four has both; an action alone, or a value alone, is no card.
    expect(cardsIn(html)).toEqual([{ a: 'room', v: 'cabin' }]);
  });

  it('reads the list of a card\'s name out of the page\'s source, on lines written here', () => {
    const source = 'const busyNames: BusyNames = {\n  theme: cat.themes,\n  room: cat.rooms,\n  garland: plain(cat.garlands),\n};\nconst later = { species: cat.species };';
    expect(listOf(source, 'room')).toBe('rooms');
    // A list wrapped by the page is not one with ids of its own, and a line after the lists is not read.
    expect(listOf(source, 'garland')).toBeNull();
    expect(listOf(source, 'species')).toBeNull();
    expect(listOf('nothing of the kind', 'room')).toBeNull();
  });
});

describe('every part and value the scene can tell', () => {
  it('has one card in the panel, with that action and that value', () => {
    for (const part of parts) {
      for (const id of ids[part]) {
        const found = cardFor(part, id);
        expect(found.length, `${part} ${id}`).toBe(1);
      }
      // And the panel has no card of that action for a value the catalogue has not: the two lists are one.
      const drawnIds = cards.filter((c) => c.a === part).map((c) => c.v);
      expect([...drawnIds].sort(), part).toEqual(ids[part].map((id) => esc(id)).sort());
    }
  });

  it('has a name the page can say, from the list the page reads for that action, and the card shows that name', () => {
    for (const part of parts) {
      // The page's list for the action is one of the catalogue's, with the same ids.
      expect(listOf(mount, part), part).not.toBeNull();
      expect(names[part]!.map((x) => x.id), part).toEqual(ids[part]);
      for (const id of ids[part]) {
        const name = busyName(names, part, id);
        expect(name.length, `${part} ${id}`).toBeGreaterThan(0);
        const [card] = cardFor(part, id);
        const html = drawn.find((d) => d.step === card!.step)!.html;
        // The words after the card's own tag, up to the end of that button, hold the name.
        const tag = html.indexOf(` data-a="${part}" data-v="${esc(id)}"`);
        expect(tag, `${part} ${id}`).toBeGreaterThan(-1);
        expect(html.slice(tag, html.indexOf('</button>', tag)), `${part} ${id}`).toContain(esc(name));
      }
    }
  });

  it('is found again by the page\'s own key once it waits, and by no other card', () => {
    for (const part of parts) {
      for (const id of ids[part]) {
        // The page keeps a waiting card under busyKey(action, value) and asks each card drawn by its data-a and data-v.
        const busy = withBusy(new Map(), part, id, 0);
        const waiting = cards.filter((c) => busyOf(busy, c.a, c.v) !== null);
        // esc() leaves these ids as they are, so the value in the markup is the id itself.
        expect(esc(id), `${part} ${id}`).toBe(id);
        expect(waiting.map((c) => busyKey(c.a, c.v)), `${part} ${id}`).toEqual([busyKey(part, id)]);
      }
    }
  });
});

describe('what the scene does tell today', () => {
  it('is a room by the id of the catalogue, for each room of the catalogue, and each has its card and its name', async () => {
    const turn = async (): Promise<void> => {
      for (let i = 0; i < 20; i++) await Promise.resolve();
    };
    const scene = createBlockout(config, first);
    const told: SceneLoad[] = [];
    scene.loads = (load) => told.push(load);
    // The room the first view opens in, then every other room of the catalogue, each left to come.
    const order = [first.room, ...ids.room.filter((id) => id !== first.room)];
    for (const [i, id] of order.entries()) {
      if (i > 0) scene.setDesign({ ...first, room: id });
      await turn();
      seen.arrive[i]!();
      await turn();
    }
    scene.dispose();
    // A start and an end for each room, and nothing else.
    expect(told.length).toBe(2 * ids.room.length);
    expect(new Set(told.map((l) => l.part))).toEqual(new Set(['room']));
    expect([...new Set(told.map((l) => l.value))].sort()).toEqual([...ids.room].sort());
    for (const load of told) {
      expect(cardFor(load.part, load.value).length, `${load.part} ${load.value}`).toBe(1);
      expect(busyName(names, load.part, load.value).length, `${load.part} ${load.value}`).toBeGreaterThan(0);
    }
  });
});

describe('the app\'s line between the two', () => {
  /** The first two things handed to the interface's loading by the call given to scene.loads, and the name of the load. */
  function passed(source: string): { load: string; first: string; second: string } | null {
    const call = /\bscene\.loads\s*=\s*\(?\s*(\w+)\s*\)?\s*=>/.exec(source);
    if (!call) return null;
    const open = source.indexOf('.loading(', call.index);
    if (open < 0) return null;
    // The things handed over, split at the commas that stand inside no bracket.
    const things: string[] = [];
    let depth = 0;
    let now = '';
    for (const ch of source.slice(open + '.loading('.length)) {
      if (ch === ')' && depth === 0) break;
      if (ch === '(' || ch === '[' || ch === '{') depth += 1;
      if (ch === ')' || ch === ']' || ch === '}') depth -= 1;
      if (ch === ',' && depth === 0) {
        things.push(now.trim());
        now = '';
      } else now += ch;
    }
    things.push(now.trim());
    return things.length < 2 ? null : { load: call[1]!, first: things[0]!, second: things[1]! };
  }

  it('passes the part and the value on as they are', () => {
    const got = passed(readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8'));
    expect(got).not.toBeNull();
    expect(got!.first).toBe(`${got!.load}.part`);
    expect(got!.second).toBe(`${got!.load}.value`);
  });

  it('would be caught if it changed either, by the same reading on lines written here', () => {
    const good = passed('scene.loads = (load) => ui?.loading(load.part, load.value, share(load.done, load.share));');
    expect(good).toEqual({ load: 'load', first: 'load.part', second: 'load.value' });
    // Another name for the load is the same line; a part renamed, a value changed and the two swapped are not.
    expect(passed('scene.loads = l => ui.loading(l.part, l.value, null);')).toEqual({ load: 'l', first: 'l.part', second: 'l.value' });
    expect(passed("scene.loads = (load) => ui?.loading('rooms', load.value, 0);")!.first).not.toBe('load.part');
    expect(passed('scene.loads = (load) => ui?.loading(load.part, nameOf(load.value, 1), 0);')!.second).toBe('nameOf(load.value, 1)');
    expect(passed('scene.loads = (load) => ui?.loading(load.value, load.part, 0);')).toEqual({ load: 'load', first: 'load.value', second: 'load.part' });
    expect(passed('scene.loads = null;')).toBeNull();
  });
});
