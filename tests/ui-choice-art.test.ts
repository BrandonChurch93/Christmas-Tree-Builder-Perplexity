import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import { baseArt, garlandArt, roomArt, snowArt, speciesArt, topperArt } from '../src/ui/choice-art';

const cat = loadConfig().catalogue;
const allDiffer = (pictures: readonly string[]): boolean => new Set(pictures).size === pictures.length;
/** A picture is shapes written out: it names no file, fetches nothing and holds no words. */
const plain = (picture: string): boolean => picture.startsWith('<svg') && !/url\(|href|https?:|<image|<use|data:|<text|<title|<desc/.test(picture);

describe('the stand-in pictures on the tiles a visitor picks by name', () => {
  const groups: readonly (readonly [string, readonly string[], (name: string) => string, number])[] = [
    ['toppers', cat.toppers, topperArt, 8],
    ['garlands', cat.garlands, garlandArt, 6],
    ['bases', cat.bases, baseArt, 6],
  ];

  for (const [group, rows, art, count] of groups) {
    it(`draws every one of the ${group}, and no two of them alike`, () => {
      const pictures = rows.map((n) => art(n));
      expect(pictures.length).toBe(count);
      for (const p of pictures) expect(plain(p)).toBe(true);
      expect(allDiffer(pictures)).toBe(true);
    });

    it(`draws the ${group} from what the row holds, and writes no name in the picture`, () => {
      for (const n of rows) {
        expect(art(n)).not.toContain(n);
        // A row that holds something else is another picture, or none: the tile then keeps its plain glow.
        expect(art(`${n} Two`)).toBe('');
        expect(art(n.toLowerCase())).not.toBe(art(n));
      }
      expect(art('')).toBe('');
    });
  }

  it('draws a topper, a garland and a base apart, so one step is not taken for another', () => {
    expect(allDiffer([...cat.toppers.map(topperArt), ...cat.garlands.map(garlandArt), ...cat.bases.map(baseArt)])).toBe(true);
    // The same word in two lists is two things: the Angel on the tip is not drawn where a garland is asked for.
    expect(garlandArt(cat.toppers[0] ?? '')).toBe('');
    expect(baseArt(cat.garlands[0] ?? '')).toBe('');
  });
});

describe('the stand-in pictures on the tiles of the tree and the room', () => {
  const groups: readonly (readonly [string, readonly { id: string; name: string }[], (id: string) => string, number])[] = [
    ['species', cat.species, speciesArt, 4],
    ['snow levels', cat.snow, snowArt, 3],
    ['rooms', cat.rooms, roomArt, 3],
  ];

  for (const [group, rows, art, count] of groups) {
    it(`draws every one of the ${group}, and no two of them alike`, () => {
      const pictures = rows.map((r) => art(r.id));
      expect(pictures.length).toBe(count);
      for (const p of pictures) expect(plain(p)).toBe(true);
      expect(allDiffer(pictures)).toBe(true);
    });

    it(`draws the ${group} from the id of the row, and writes neither id nor name in the picture`, () => {
      for (const r of rows) {
        const picture = art(r.id);
        expect(picture).not.toContain(r.name);
        expect(picture).not.toContain(`"${r.id}"`);
        expect(picture).not.toContain(`>${r.id}<`);
        // The picture follows the id, not the name the visitor reads.
        expect(art(r.name === r.id ? `${r.name} ` : r.name)).toBe('');
        expect(art(`${r.id}-two`)).toBe('');
      }
      expect(art('')).toBe('');
    });
  }

  it('draws the tree under more snow as a picture with more white in it', () => {
    const white = (picture: string): number => picture.split('#EEF2F6').length - 1;
    const [none, light, heavy] = cat.snow.map((x) => white(snowArt(x.id)));
    expect(none).toBe(0);
    expect(light ?? 0).toBeGreaterThan(0);
    expect(heavy ?? 0).toBeGreaterThan(light ?? 0);
  });
});
