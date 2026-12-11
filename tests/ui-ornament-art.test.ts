import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/core/config';
import { finishArt, ornamentArt } from '../src/ui/ornament-art';

const cat = loadConfig().catalogue;
const RED = '#B3121E';
const allDiffer = (pictures: readonly string[]): boolean => new Set(pictures).size === pictures.length;
/** A picture is shapes written out: it names no file and fetches nothing. */
const plain = (picture: string): boolean => picture.startsWith('<svg') && !/url\(|href|https?:|<image|<use|data:/.test(picture);

describe('the stand-in pictures on the ornament tiles', () => {
  const designs = cat.ornamentFamilies.flatMap((f) => f.designs.map((d) => ({ family: f.id, design: d })));

  it('draws every design of the catalogue, and no two of them alike', () => {
    const pictures = designs.map((d) => ornamentArt(d.family, d.design, RED));
    expect(pictures.length).toBe(40);
    for (const p of pictures) expect(plain(p)).toBe(true);
    expect(allDiffer(pictures)).toBe(true);
  });

  it('draws the designs of each family apart from each other', () => {
    for (const f of cat.ornamentFamilies) expect(allDiffer(f.designs.map((d) => ornamentArt(f.id, d, RED)))).toBe(true);
  });

  it('is drawn in the brush colour, and holds neither the name of the design nor the name of its family', () => {
    for (const d of designs) {
      const picture = ornamentArt(d.family, d.design, RED);
      expect(picture).toContain(RED);
      expect(ornamentArt(d.family, d.design, '#1B2A52')).not.toBe(picture);
      expect(picture).not.toContain(d.design);
      expect(picture).not.toContain(`"${d.family}"`);
    }
  });

  it('gives a design it does not know no picture, so the tile keeps its plain glow', () => {
    expect(ornamentArt('glass', 'No Such Design', RED)).toBe('');
    expect(ornamentArt('no-such-family', 'Mercury', RED)).toBe('');
    // A design is drawn by its own family: the same name under another family is not that design.
    expect(ornamentArt('shaped', 'Mercury', RED)).toBe('');
  });

  it('draws in a colour of its own where the brush colour is not a colour', () => {
    expect(ornamentArt('glass', 'Matte', '"><script>')).not.toContain('script');
  });
});

describe('the stand-in pictures on the finish swatches', () => {
  it('draws every finish of the catalogue, and no two of them alike', () => {
    const pictures = cat.finishes.map((n) => finishArt(n, RED));
    expect(pictures.length).toBe(8);
    for (const p of pictures) expect(plain(p)).toBe(true);
    expect(allDiffer(pictures)).toBe(true);
    for (const [i, n] of cat.finishes.entries()) expect(pictures[i]).not.toContain(n);
  });

  it('is one ball in the brush colour, and differs by more than the colour', () => {
    for (const n of cat.finishes) {
      expect(finishArt(n, RED)).toContain(RED);
      expect(finishArt(n, '#1B2A52')).not.toBe(finishArt(n, RED));
    }
    // With the colour taken out, the marks of the finishes still differ.
    expect(allDiffer(cat.finishes.map((n) => finishArt(n, RED).split(RED).join('')))).toBe(true);
  });

  it('gives a finish it does not know no picture, so the swatch keeps its plain ball', () => {
    expect(finishArt('No Such Finish', RED)).toBe('');
  });
});
