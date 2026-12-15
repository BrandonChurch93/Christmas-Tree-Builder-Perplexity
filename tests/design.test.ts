import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import {
  MAX_HANG_POINT,
  SAVE_KEY,
  SHARE_VERSION,
  canHang,
  codeFromHash,
  colourHex,
  decodeDesign,
  defaultOrnament,
  designFromTheme,
  encodeDesign,
  familyOf,
  firstDesign,
  hangOrnament,
  hashFromCode,
  lampLevel,
  lampName,
  listsOf,
  loadSavedDesign,
  ornamentAt,
  removeOrnament,
  repairDesign,
  sameDesign,
  saveDesign,
  shareCodeFits,
  startingDesign,
  themeOrnamentCount,
  type Design,
  type DesignStorage,
  type HangLookup,
  type Ornament,
} from '../src/app/design';
import { Rng, stream } from '../src/core/random';

const cat = config.catalogue;
const defaults = config.defaults;
const L = listsOf(cat);

const repair = (raw: unknown, hang?: HangLookup): Design => repairDesign(raw, cat, defaults, hang);
const decode = (code: string, hang?: HangLookup): Design | null => decodeDesign(code, cat, defaults, hang);
const encode = (design: Design): string => encodeDesign(design, cat);

/** A valid design chosen at random from the whole catalogue, the same for the same generator. */
function randomDesign(rng: Rng, ornamentCount = rng.int(cat.ornamentMax + 1)): Design {
  const hex = (): string => `#${rng.int(0x1000000).toString(16).padStart(6, '0').toUpperCase()}`;
  const used = new Set<number>();
  const ornaments: Ornament[] = [];
  while (ornaments.length < ornamentCount) {
    const at = rng.int(2400);
    if (used.has(at)) continue;
    used.add(at);
    ornaments.push({
      at,
      design: rng.pick(L.designs),
      finish: rng.pick(L.finishes),
      colour: rng.next() < 0.2 ? hex() : rng.pick(L.colours),
      size: rng.pick(L.sizes),
    });
  }
  ornaments.sort((a, b) => a.at - b.at);
  return {
    species: rng.pick(L.species),
    heightFt: rng.pick(L.heights),
    snow: rng.pick(L.snow),
    bulb: rng.pick(L.bulbs),
    lightColour: rng.pick(L.lightColours),
    customLight: hex(),
    lights: rng.int(cat.lightAmount.max + 1),
    motion: rng.pick(L.motions),
    ornaments,
    garland: rng.next() < 0.2 ? null : rng.pick(L.garlands),
    drape: rng.pick(L.drapes),
    rows: cat.garlandRows.min + rng.int(cat.garlandRows.max - cat.garlandRows.min + 1),
    topper: rng.pick(L.toppers),
    topperSize: rng.pick(L.topperSizes),
    topperGlow: rng.next() < 0.5,
    base: rng.pick(L.bases),
    gifts: cat.gifts.min + rng.int(cat.gifts.max - cat.gifts.min + 1),
    paper: rng.pick(L.papers),
    room: rng.pick(L.rooms),
    switches: [rng.next() < 0.5, rng.next() < 0.5],
    lamps: rng.int(101),
  };
}

function memoryStorage(): DesignStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

const blockedStorage: DesignStorage = {
  getItem: () => {
    throw new Error('storage is blocked');
  },
  setItem: () => {
    throw new Error('storage is blocked');
  },
};

// Share codes written by version 1 on the day it was made. The first was read back field by field by a separate
// reader that shares no code with the app (Dec 10, 2026): all 23 fields hold what the first design holds.
// Since Dec 13, 2026 the first design carries 600 lights (decision (100)), 400 before, so its code is another. The
// two codes of the day version 1 was made stay here as links written before that change: they must still read as
// the same trees, with 400 lights. The two new codes differ from them in the amount's bits alone (the fourth to
// the sixth sign); they were not read back by the separate reader.
// Since Dec 15, 2026 the first design carries 800 lights (row 161), so its code is another once more. The two codes
// of the 600 stay here beside those of the 400, as links written before: they must still read as the same trees.
const GOLDEN_FIRST = 'AQgAMgyaJLJUGCAb4AA';
const GOLDEN_TWO = 'AQgAMgyaJLJUGCAb4CABgAQAqiqvGis8';
const LINK_FIRST_600 = 'AQgAJYyaJLJUGCAb4AA';
const LINK_TWO_600 = 'AQgAJYyaJLJUGCAb4CABgAQAqiqvGis8';
const LINK_FIRST_400 = 'AQgAGQyaJLJUGCAb4AA';
const LINK_TWO_400 = 'AQgAGQyaJLJUGCAb4CABgAQAqiqvGis8';

const twoOrnaments: Design = {
  ...firstDesign(cat, defaults),
  ornaments: [
    { at: 12, design: 'Mercury', finish: 'Mirror', colour: 'Red', size: 'Medium' },
    { at: 340, design: 'Robin', finish: 'Glitter', colour: '#1A2B3C', size: 'Large' },
  ],
};

describe('the catalogue as lists', () => {
  it('has 40 ornament designs, each with its own name', () => {
    expect(L.designs).toHaveLength(40);
    expect(new Set(L.designs).size).toBe(40);
  });

  it('fits a share code, with room to grow', () => {
    expect(shareCodeFits(cat)).toEqual([]);
  });

  it('says what no longer fits when a list outgrows its place', () => {
    const grown = { ...cat, ornamentMax: 400, finishes: [...cat.finishes, 'Hammered'] };
    const problems = shareCodeFits(grown);
    expect(problems).toHaveLength(2);
    expect(problems.join(' ')).toMatch(/finishes: 9 items/);
    expect(problems.join(' ')).toMatch(/most ornaments: 400/);
  });

  it('gives every colour its hex value and every design its family', () => {
    expect(colourHex('Red', cat)).toBe('#B3121E');
    expect(colourHex('#abcdef', cat)).toBe('#ABCDEF');
    expect(colourHex('no such colour', cat)).toBe('#B3121E');
    expect(familyOf('Mercury', cat)).toBe('glass');
    expect(familyOf('Robin', cat)).toBe('figures');
    expect(familyOf('Monogram', cat)).toBe('personal');
  });
});

describe('themes', () => {
  it('name only things the catalogue has', () => {
    for (const theme of cat.themes) {
      expect(L.species, theme.id).toContain(theme.species);
      expect(L.heights, theme.id).toContain(theme.heightFt);
      expect(L.snow, theme.id).toContain(theme.snow);
      expect(L.rooms, theme.id).toContain(theme.room);
      expect(L.bulbs, theme.id).toContain(theme.bulb);
      expect(L.lightColours, theme.id).toContain(theme.colour);
      expect(L.motions, theme.id).toContain(theme.motion);
      expect(L.toppers, theme.id).toContain(theme.topper);
      expect(L.bases, theme.id).toContain(theme.base);
      if (theme.garland !== null) {
        expect(L.garlands, theme.id).toContain(theme.garland);
        expect(L.drapes, theme.id).toContain(theme.drape);
      }
      expect(theme.lights, theme.id).toBeGreaterThanOrEqual(0);
      expect(theme.lights, theme.id).toBeLessThanOrEqual(cat.lightAmount.max);
      expect(theme.ornaments, theme.id).toBeGreaterThan(0);
      expect(theme.ornaments, theme.id).toBeLessThanOrEqual(cat.ornamentMax);
    }
  });

  it('each make a design that needs no repair', () => {
    for (const id of L.themes) {
      const design = designFromTheme(id, cat, defaults);
      expect(repair(design), id).toEqual(design);
      expect(design.ornaments, id).toEqual([]);
      expect(themeOrnamentCount(id, cat), id).toBeGreaterThan(0);
    }
  });

  it('keep the amounts a theme asks for, even off the slider steps', () => {
    expect(designFromTheme('scandi', cat, defaults).lights).toBe(24);
    const vintage = designFromTheme('vintage', cat, defaults);
    expect(vintage.lights).toBe(0);
    expect(vintage.garland).toBeNull();
    expect(L.drapes).toContain(vintage.drape);
    expect(vintage.lamps).toBe(lampLevel('Dark'));
  });

  it('fall back to the default theme for a name nobody knows', () => {
    expect(designFromTheme('no such theme', cat, defaults)).toEqual(firstDesign(cat, defaults));
  });

  it('agree with the defaults on the first view', () => {
    const first = firstDesign(cat, defaults);
    expect(first.species).toBe(defaults.species);
    expect(first.heightFt).toBe(defaults.heightFt);
    expect(first.snow).toBe(defaults.snow);
    expect(first.room).toBe(defaults.room);
    expect(first).toMatchObject({
      bulb: 'micro',
      lightColour: 'warm',
      lights: 800,
      motion: 'steady',
      garland: 'Crystal Beads',
      drape: 'Swag',
      rows: 5,
      topper: 'Gold Star',
      topperSize: 'Medium',
      topperGlow: true,
      base: 'Linen Skirt',
      gifts: 4,
      switches: [true, true],
      lamps: 62,
    });
  });
});

describe('the share code', () => {
  it('brings every theme back unchanged', () => {
    for (const id of L.themes) {
      const design = designFromTheme(id, cat, defaults);
      expect(decode(encode(design)), id).toEqual(design);
    }
  });

  it('brings 300 random designs back unchanged, and writes the same code again', () => {
    const rng = stream(config.seed, 'design-test');
    for (let i = 0; i < 300; i += 1) {
      const design = randomDesign(rng);
      const code = encode(design);
      expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
      const back = decode(code);
      expect(back).toEqual(design);
      expect(encode(back as Design)).toBe(code);
    }
  });

  it('stays short enough for an address, even for a full tree of custom colours', () => {
    const rng = stream(config.seed, 'design-size');
    const full = randomDesign(rng, cat.ornamentMax);
    const custom: Design = { ...full, ornaments: full.ornaments.map((o) => ({ ...o, colour: '#123456' })) };
    expect(encode({ ...full, ornaments: [] }).length).toBe(19);
    expect(encode(custom).length).toBeLessThanOrEqual(1500);
    expect(decode(encode(custom))).toEqual(custom);
  });

  it('has not changed: codes written today still mean the same tree', () => {
    // If one of these fails, old links have changed meaning. Give the code a new version instead.
    expect(SHARE_VERSION).toBe(1);
    expect(encode(firstDesign(cat, defaults))).toBe(GOLDEN_FIRST);
    expect(encode(twoOrnaments)).toBe(GOLDEN_TWO);
    expect(decode(GOLDEN_TWO)).toEqual(twoOrnaments);
  });

  it('still reads a link written before the first design took 600 lights as the same tree, with 400', () => {
    const before = { ...firstDesign(cat, defaults), lights: 400 };
    expect(decode(LINK_FIRST_400)).toEqual(before);
    expect(encode(before)).toBe(LINK_FIRST_400);
    expect(decode(LINK_TWO_400)).toEqual({ ...twoOrnaments, lights: 400 });
    expect(encode({ ...twoOrnaments, lights: 400 })).toBe(LINK_TWO_400);
  });

  it('still reads a link written while the first design took 600 lights as the same tree, with 600', () => {
    const before = { ...firstDesign(cat, defaults), lights: 600 };
    expect(decode(LINK_FIRST_600)).toEqual(before);
    expect(encode(before)).toBe(LINK_FIRST_600);
    expect(decode(LINK_TWO_600)).toEqual({ ...twoOrnaments, lights: 600 });
    expect(encode({ ...twoOrnaments, lights: 600 })).toBe(LINK_TWO_600);
  });

  it('is not read when it is not a share code', () => {
    const good = encode(twoOrnaments);
    expect(decode('')).toBeNull();
    expect(decode('not a code!')).toBeNull();
    expect(decode('A')).toBeNull();
    expect(decode(`${good}=`)).toBeNull();
    expect(decode(`Ag${good.slice(2)}`)).toBeNull(); // version 2
    expect(decode(good.slice(0, 12))).toBeNull(); // cut short before its ornaments begin
    expect(decode('A'.repeat(5000))).toBeNull();
    expect(decode(undefined as unknown as string)).toBeNull();
  });

  it('keeps the ornaments it still holds when it is cut short among them', () => {
    const rng = stream(config.seed, 'design-cut');
    const design = randomDesign(rng, 40);
    const code = encode(design);
    const cut = decode(code.slice(0, Math.floor(code.length / 2)));
    expect(cut).not.toBeNull();
    const kept = (cut as Design).ornaments;
    expect(kept.length).toBeGreaterThan(5);
    expect(kept.length).toBeLessThan(40);
    expect(kept).toEqual(design.ornaments.slice(0, kept.length));
    expect({ ...(cut as Design), ornaments: [] }).toEqual({ ...design, ornaments: [] });
  });

  it('never throws on junk, and whatever it reads is a valid design', () => {
    const rng = stream(config.seed, 'design-junk');
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    let read = 0;
    for (let i = 0; i < 400; i += 1) {
      let text = i % 2 === 0 ? 'AQ' : '';
      const length = 1 + rng.int(120);
      for (let k = 0; k < length; k += 1) text += letters[rng.int(letters.length)];
      const design = decode(text);
      if (design === null) continue;
      read += 1;
      expect(repair(design)).toEqual(design);
      expect(decode(encode(design))).toEqual(design);
    }
    expect(read).toBeGreaterThan(50);
  });

  it('tells two designs apart', () => {
    const first = firstDesign(cat, defaults);
    expect(sameDesign(first, { ...first }, cat)).toBe(true);
    expect(sameDesign(first, { ...first, lights: 350 }, cat)).toBe(false);
    expect(sameDesign(first, twoOrnaments, cat)).toBe(false);
  });
});

describe('repair', () => {
  it('gives the first view for anything that is not a design', () => {
    const first = firstDesign(cat, defaults);
    for (const raw of [null, undefined, 7, 'tree', [], true]) expect(repair(raw)).toEqual(first);
    expect(repair({})).toEqual(first);
  });

  it('leaves a valid design as it is', () => {
    const rng = stream(config.seed, 'design-valid');
    for (let i = 0; i < 50; i += 1) {
      const design = randomDesign(rng);
      expect(repair(design)).toEqual(design);
    }
  });

  it('swaps names it does not know for the default', () => {
    const first = firstDesign(cat, defaults);
    const fixed = repair({
      ...first,
      species: 'palm',
      heightFt: 12,
      snow: 'blizzard',
      bulb: 'laser',
      lightColour: 'ultraviolet',
      customLight: 'red',
      motion: 'strobe',
      garland: 'Barbed Wire',
      drape: 'Knot',
      topper: 'Traffic Cone',
      topperSize: 'Huge',
      topperGlow: 'yes',
      base: 'Bucket',
      paper: 'Newsprint',
      room: 'garage',
      switches: 'on',
    });
    expect(fixed).toEqual(first);
  });

  it('keeps no garland as no garland', () => {
    expect(repair({ ...firstDesign(cat, defaults), garland: null }).garland).toBeNull();
  });

  it('clamps every count to what the catalogue allows', () => {
    const first = firstDesign(cat, defaults);
    const high = repair({ ...first, lights: 5000, rows: 99, gifts: 20, lamps: 150 });
    expect([high.lights, high.rows, high.gifts, high.lamps]).toEqual([cat.lightAmount.max, cat.garlandRows.max, cat.gifts.max, 100]);
    const low = repair({ ...first, lights: -5, rows: 0, gifts: -1, lamps: -20 });
    expect([low.lights, low.rows, low.gifts, low.lamps]).toEqual([0, cat.garlandRows.min, cat.gifts.min, 0]);
    const odd = repair({ ...first, lights: 123.6, rows: Number.NaN, gifts: Infinity, lamps: '50' });
    expect([odd.lights, odd.rows, odd.gifts, odd.lamps]).toEqual([124, first.rows, first.gifts, first.lamps]);
  });

  it('sets the lamps to the room when the lamps are missing', () => {
    const { lamps: _lamps, ...rest } = firstDesign(cat, defaults);
    expect(repair({ ...rest, room: 'studio' }).lamps).toBe(lampLevel('Dark'));
    expect(repair({ ...rest, room: 'cabin' }).lamps).toBe(lampLevel('Evening'));
  });

  it('writes colours one way', () => {
    const fixed = repair({ ...twoOrnaments, customLight: '#aabbcc', ornaments: [{ ...twoOrnaments.ornaments[0], colour: '#00ff7f' }] });
    expect(fixed.customLight).toBe('#AABBCC');
    expect(fixed.ornaments[0]?.colour).toBe('#00FF7F');
  });

  it('mends an ornament with parts it does not know', () => {
    const fixed = repair({ ...twoOrnaments, ornaments: [{ at: 3, design: 'Anvil', finish: 'Rust', colour: 'Mud', size: 'Giant' }, 'bauble', null, [1, 2]] });
    expect(fixed.ornaments).toEqual([{ at: 3, ...defaultOrnament(cat) }]);
  });

  it('carries no more ornaments than the tree may', () => {
    const many = Array.from({ length: 400 }, (_, i) => ({ at: i * 2, ...defaultOrnament(cat) }));
    const fixed = repair({ ...firstDesign(cat, defaults), ornaments: many });
    expect(fixed.ornaments).toHaveLength(cat.ornamentMax);
    expect(fixed.ornaments.map((o) => o.at)).toEqual(many.slice(0, cat.ornamentMax).map((o) => o.at));
  });

  it('keeps ornaments in order of hang point', () => {
    const a = { ...defaultOrnament(cat) };
    const fixed = repair({ ...firstDesign(cat, defaults), ornaments: [{ at: 90, ...a }, { at: 4, ...a }, { at: 31, ...a }] });
    expect(fixed.ornaments.map((o) => o.at)).toEqual([4, 31, 90]);
  });

  it('moves a second ornament off a taken hang point to the nearest free one', () => {
    const a = { ...defaultOrnament(cat) };
    const fixed = repair({
      ...firstDesign(cat, defaults),
      ornaments: [
        { at: 10, ...a, design: 'Mercury' },
        { at: 10, ...a, design: 'Matte' },
        { at: 10, ...a, design: 'Ribbed' },
        { at: 0, ...a, design: 'Bell' },
        { at: 0, ...a, design: 'Acorn' },
      ],
    });
    expect(fixed.ornaments.map((o) => [o.at, o.design])).toEqual([
      [0, 'Bell'],
      [1, 'Acorn'],
      [9, 'Matte'],
      [10, 'Mercury'],
      [11, 'Ribbed'],
    ]);
  });

  it('moves ornaments from hang points the tree does not have', () => {
    const a = { ...defaultOrnament(cat) };
    const small: HangLookup = () => ({ count: 20 });
    const fixed = repair(
      { ...firstDesign(cat, defaults), ornaments: [{ at: 19, ...a }, { at: 500, ...a }, { at: -3, ...a }, { at: 2.5, ...a }, { at: MAX_HANG_POINT + 9, ...a }] },
      small,
    );
    expect(fixed.ornaments.map((o) => o.at)).toEqual([0, 3, 17, 18, 19]);
  });

  it('asks the tree itself which free hang point is nearest', () => {
    const a = { ...defaultOrnament(cat) };
    const asked: [string, number][] = [];
    const trees: HangLookup = (species, heightFt) => {
      asked.push([species, heightFt]);
      return {
        count: 100,
        // On this tree, the nearest hang point is the one across: 0 with 50, 1 with 51 and so on.
        nearestFree: (at, taken) => {
          const across = (at + 50) % 100;
          return taken.has(across) ? -1 : across;
        },
      };
    };
    const fixed = repair({ ...firstDesign(cat, defaults), species: 'noble', heightFt: 6, ornaments: [{ at: 7, ...a }, { at: 7, ...a }, { at: 7, ...a }] }, trees);
    expect(asked).toEqual([['noble', 6]]);
    // The third finds its nearest place taken and nothing else offered, so it comes off the tree.
    expect(fixed.ornaments.map((o) => o.at)).toEqual([7, 57]);
  });

  it('fills a small tree and no further', () => {
    const a = { ...defaultOrnament(cat) };
    const tiny: HangLookup = () => ({ count: 3 });
    const fixed = repair({ ...firstDesign(cat, defaults), ornaments: Array.from({ length: 10 }, () => ({ at: 1, ...a })) }, tiny);
    expect(fixed.ornaments.map((o) => o.at)).toEqual([0, 1, 2]);
    const none: HangLookup = () => ({ count: 0 });
    expect(repair({ ...firstDesign(cat, defaults), ornaments: [{ at: 1, ...a }] }, none).ornaments).toEqual([]);
  });
});

describe('the address and the saved copy', () => {
  it('finds the share code in the address', () => {
    expect(codeFromHash('#d=AbC-_9')).toBe('AbC-_9');
    expect(codeFromHash('d=AbC')).toBe('AbC');
    expect(codeFromHash('#view=photo&d=AbC')).toBe('AbC');
    expect(codeFromHash('#d=')).toBeNull();
    expect(codeFromHash('#design=AbC')).toBeNull();
    expect(codeFromHash('')).toBeNull();
    expect(codeFromHash(hashFromCode('AbC'))).toBe('AbC');
  });

  it('saves a design and loads it back unchanged', () => {
    const storage = memoryStorage();
    const rng = stream(config.seed, 'design-save');
    for (let i = 0; i < 20; i += 1) {
      const design = randomDesign(rng);
      expect(saveDesign(storage, design, cat)).toBe(true);
      expect(loadSavedDesign(storage, cat, defaults)).toEqual(design);
    }
    expect([...storage.data.keys()]).toEqual([SAVE_KEY]);
  });

  it('carries on when the browser blocks storage', () => {
    expect(saveDesign(blockedStorage, twoOrnaments, cat)).toBe(false);
    expect(loadSavedDesign(blockedStorage, cat, defaults)).toBeNull();
    expect(saveDesign(null, twoOrnaments, cat)).toBe(false);
    expect(loadSavedDesign(undefined, cat, defaults)).toBeNull();
    expect(startingDesign({ hash: '', storage: blockedStorage }, cat, defaults).source).toBe('first');
  });

  it('ignores a saved copy it cannot read', () => {
    const storage = memoryStorage();
    storage.data.set(SAVE_KEY, '{"species":"fraser"}');
    expect(loadSavedDesign(storage, cat, defaults)).toBeNull();
  });

  it('starts from the link, then the saved copy, then the first view', () => {
    const storage = memoryStorage();
    const saved = designFromTheme('retro', cat, defaults);
    const linked = designFromTheme('white', cat, defaults);
    const first = firstDesign(cat, defaults);

    expect(startingDesign({}, cat, defaults)).toEqual({ design: first, source: 'first' });
    expect(startingDesign({ hash: '', storage }, cat, defaults)).toEqual({ design: first, source: 'first' });

    saveDesign(storage, saved, cat);
    expect(startingDesign({ hash: '', storage }, cat, defaults)).toEqual({ design: saved, source: 'saved' });
    expect(startingDesign({ hash: hashFromCode(encode(linked)), storage }, cat, defaults)).toEqual({ design: linked, source: 'link' });
    // A link that cannot be read is not an error. The visit carries on with the saved copy.
    expect(startingDesign({ hash: '#d=!!!', storage }, cat, defaults)).toEqual({ design: saved, source: 'saved' });
    expect(startingDesign({ hash: '#d=!!!' }, cat, defaults)).toEqual({ design: first, source: 'first' });
  });
});

describe('edits', () => {
  const plain = { ...defaultOrnament(cat) };

  it('hang an ornament without touching the design they were given', () => {
    const before = firstDesign(cat, defaults);
    const after = hangOrnament(before, { at: 40, ...plain }, cat);
    expect(before.ornaments).toEqual([]);
    expect(after.ornaments).toEqual([{ at: 40, ...plain }]);
    expect(ornamentAt(after, 40)).toEqual({ at: 40, ...plain });
    expect(ornamentAt(after, 41)).toBeUndefined();
    expect(repair(after)).toEqual(after);
  });

  it('keep hang point order and swap the ornament on a taken point', () => {
    let design = firstDesign(cat, defaults);
    for (const at of [40, 3, 88]) design = hangOrnament(design, { at, ...plain }, cat);
    expect(design.ornaments.map((o) => o.at)).toEqual([3, 40, 88]);
    design = hangOrnament(design, { at: 40, ...plain, design: 'Robin' }, cat);
    expect(design.ornaments.map((o) => [o.at, o.design])).toEqual([
      [3, plain.design],
      [40, 'Robin'],
      [88, plain.design],
    ]);
  });

  it('stop at a full tree, but still swap on it', () => {
    let design = firstDesign(cat, defaults);
    for (let at = 0; at < cat.ornamentMax; at += 1) design = hangOrnament(design, { at, ...plain }, cat);
    expect(design.ornaments).toHaveLength(cat.ornamentMax);
    expect(canHang(design, cat)).toBe(false);
    expect(hangOrnament(design, { at: 999, ...plain }, cat)).toBe(design);
    const swapped = hangOrnament(design, { at: 5, ...plain, design: 'Bell' }, cat);
    expect(swapped.ornaments).toHaveLength(cat.ornamentMax);
    expect(ornamentAt(swapped, 5)?.design).toBe('Bell');
  });

  it('take an ornament down', () => {
    const design = hangOrnament(hangOrnament(firstDesign(cat, defaults), { at: 1, ...plain }, cat), { at: 2, ...plain }, cat);
    expect(canHang(design, cat)).toBe(true);
    expect(removeOrnament(design, 1).ornaments.map((o) => o.at)).toEqual([2]);
    expect(removeOrnament(design, 77)).toBe(design);
  });
});

describe('the lamps', () => {
  it('have a level for each name the rooms use', () => {
    for (const room of cat.rooms) expect(lampName(lampLevel(room.lamps)), room.id).toBe(room.lamps);
    expect(lampLevel('Dark')).toBe(8);
    expect(lampLevel('Evening')).toBe(62);
    expect(lampName(0)).toBe('Dark');
    expect(lampName(100)).toBe('Bright');
  });
});
