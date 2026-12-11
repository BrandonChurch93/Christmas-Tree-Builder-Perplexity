import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import { LIGHT_SET, bulbArt, strandArt, themeArt } from '../src/ui/art';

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
  it('has a set for every light colour of the catalogue but Custom, and the colour tiles are drawn from it', () => {
    for (const c of cat.lightColours) {
      if (c.id === 'custom') continue;
      expect(LIGHT_SET[c.id]?.length).toBeGreaterThan(0);
      expect(strandArt(c.id).startsWith('band;--a:#')).toBe(true);
    }
    expect(strandArt('multi')).toBe('band;--a:#E0342B;--b:#2E9D52;--c:#2F6FD8;--d:#F0A630');
    expect(strandArt('custom')).toBe('');
  });
});
