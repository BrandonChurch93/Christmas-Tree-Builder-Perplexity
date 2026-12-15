import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import { LIGHT_SET, STRAND_BULBS, bulbArt, strandArt, themeArt } from '../src/ui/art';

const cat = loadConfig().catalogue;
const allDiffer = (pictures: readonly string[]): boolean => new Set(pictures).size === pictures.length;
/** A picture is shapes written out: it names no file and fetches nothing. */
const plain = (picture: string): boolean => picture.startsWith('<svg') && !/url\(|href|https?:|<image|<use|data:/.test(picture);

describe('the stand-in pictures on the theme cards', () => {
  it('draws each of the themes of the catalogue as a picture of its own, from its own row', () => {
    const pictures = cat.themes.map((t) => themeArt(t));
    expect(pictures.length).toBe(6);
    expect(allDiffer(pictures)).toBe(true);
    for (const p of pictures) expect(plain(p)).toBe(true);
    // The name and the id are not what tells them apart: neither is in the picture.
    for (const [i, t] of cat.themes.entries()) {
      expect(pictures[i]).not.toContain(t.name);
      expect(pictures[i]).not.toContain(`"${t.id}"`);
    }
  });

  it('shows the room, the tree, the lights and the garland of the row', () => {
    const classic = cat.themes.find((t) => t.id === 'classic')!;
    const base = themeArt(classic);
    expect(themeArt({ ...classic, room: 'studio' })).not.toBe(base);
    expect(themeArt({ ...classic, species: 'aluminum' })).not.toBe(base);
    expect(themeArt({ ...classic, snow: 'light' })).not.toBe(base);
    expect(themeArt({ ...classic, snow: 'heavy' })).not.toBe(base);
    expect(themeArt({ ...classic, colour: 'multi' })).not.toBe(base);
    expect(themeArt({ ...classic, garland: null, drape: null })).not.toBe(base);
    expect(themeArt({ ...classic, topper: 'Snowflake' })).not.toBe(base);
    // A tree with no lights shows none.
    expect(themeArt({ ...classic, lights: 0 })).not.toContain('<circle');
    // The same row gives the same picture every time.
    expect(themeArt({ ...classic })).toBe(base);
  });
});

describe('the stand-in pictures on the bulb tiles', () => {
  it('draws each bulb of the catalogue as a shape of its own', () => {
    const pictures = cat.bulbs.map((b) => bulbArt(b.id));
    expect(pictures.length).toBe(6);
    expect(allDiffer(pictures)).toBe(true);
    for (const p of pictures) expect(plain(p)).toBe(true);
    for (const [i, b] of cat.bulbs.entries()) expect(pictures[i]).not.toContain(b.name);
  });

  it('gives a bulb it does not know no picture, so the tile keeps its plain glow', () => {
    expect(bulbArt('no-such-bulb')).toBe('');
  });
});

describe('the colours of a strand', () => {
  const bulbs = (art: string): string[] => [...art.matchAll(/<ellipse class="strand-bulb"[^>]* fill="(#[0-9A-F]{6})"/g)].map((m) => m[1] as string);

  it('has a set for every light colour of the catalogue but Custom, and the colour tiles are drawn from it', () => {
    for (const c of cat.lightColours) {
      if (c.id === 'custom') continue;
      expect(LIGHT_SET[c.id]?.length).toBeGreaterThan(0);
      expect(strandArt(c.id).startsWith('<svg class="art pic"')).toBe(true);
    }
    expect(strandArt('custom')).toBe('');
    expect(strandArt('no-such-colour')).toBe('');
  });

  it('draws a colour tile as four bulbs on one wire, each bulb in the next colour of its own set', () => {
    expect(STRAND_BULBS).toBe(4);
    const seen = new Set<string>();
    for (const c of cat.lightColours) {
      if (c.id === 'custom') continue;
      const art = strandArt(c.id);
      const set = LIGHT_SET[c.id] as readonly string[];
      expect(art.match(/<path class="strand-wire"/g)?.length).toBe(1);
      expect(bulbs(art)).toEqual([0, 1, 2, 3].map((i) => set[i % set.length]));
      seen.add(art);
    }
    expect(seen.size).toBe(cat.lightColours.filter((c) => c.id !== 'custom').length);
    expect(bulbs(strandArt('multi'))).toEqual(['#E0342B', '#2E9D52', '#2F6FD8', '#F0A630']);
    expect(bulbs(strandArt('warm'))).toEqual(['#FFD9A0', '#FFD9A0', '#FFD9A0', '#FFD9A0']);
  });

  it('gives its shapes names no rule of the page styles: the preloader moves anything named bulb', () => {
    const css = readFileSync('src/ui/ui.css', 'utf8');
    const art = strandArt('multi');
    const names = new Set([...art.matchAll(/class="([^"]+)"/g)].flatMap((m) => (m[1] as string).split(' ')));
    names.delete('art');
    names.delete('pic');
    expect([...names].sort()).toEqual(['strand-bulb', 'strand-wire']);
    for (const name of names) expect(css.includes(`.${name}`)).toBe(false);
  });

  it('lies on the dark ground the tiles had before row 144, and the slate stays for the tiles that hold a real picture (decision (600) 3)', () => {
    const css = readFileSync('src/ui/ui.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    // Every rule of the sheet that gives exactly this selector a ground: where it stands and what it gives.
    const grounds = (selector: string): { at: number; ground: string }[] =>
      [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter((m) => (m[1] as string).split(',').some((s) => s.trim() === selector))
        .map((m) => ({ at: m.index as number, ground: /(?:^|;)background:([^;]+)/.exec(m[2] as string)?.[1] ?? '' }))
        .filter((r) => r.ground !== '');
    const every = grounds('.tile .ph');
    const strip = grounds('.tiles.strip .ph');
    const custom = grounds('.tile.custom .ph');
    expect(every.map((r) => r.ground)).toEqual(['#363638']);
    expect(strip.map((r) => r.ground)).toEqual(['#1A1612']);
    // Custom's own ground is a rule of the same weight as the strip's: it stays only while it stands below it.
    expect(custom.length).toBe(1);
    expect((custom[0] as { at: number }).at).toBeGreaterThan((strip[0] as { at: number }).at);
    // The strip is the list of the strand's colours and no other, so the dark ground reaches those tiles alone.
    const steps = readFileSync('src/ui/steps.ts', 'utf8');
    expect(steps.match(/'strip'/g)?.length).toBe(1);
    const list = steps.slice(steps.indexOf("a: 'lightColour'"), steps.indexOf("'strip'"));
    expect(list.length).toBeGreaterThan(0);
    expect(list.includes('tiles(')).toBe(false);
    expect(list.includes('pic: strandArt(c.id)')).toBe(true);
  });

  it('spaces the four bulbs evenly across the tile, the wire under them', () => {
    const xs = [...strandArt('multi').matchAll(/<ellipse class="strand-bulb" cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
    expect(xs.map(([x]) => x)).toEqual([11.75, 35.25, 58.75, 82.25]);
    expect(xs.every(([, y]) => (y as number) < 25)).toBe(true);
  });
});
