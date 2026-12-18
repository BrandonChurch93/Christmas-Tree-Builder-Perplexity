// THE NEAR CARD SEEN AT A SLANT (decision (1422), point 3): under fraser.needleFromDetail no shoot rides in a needle
// make, so the shoots nearest the lens are far cards, two crossed to a shoot, and the lens sees one of them at a
// slant: its picture was read from a smaller copy and the needles ran into one soft grey. At Medium the fir's two
// pictures take more reads along the slant (lookSettings.ts; fraser.card.slant). Held here, in the one number every
// frame gives the pictures (nearCardSlant): at High it is 1, the plain read, so no pixel of High, of a kept frame or
// of the PC's draw can change; at Low it is 1 too (a phone's page is not changed); at Medium it is the setting;
// where the trial word needlelow gives the needle makes back it is 1 again.
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { nearCardSlant } from '../src/world/tree/fraser';

const F = lookSettings.fraser;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;

afterEach(() => {
  setLook('needlelow', false);
});

describe('the near card seen at a slant: the number every frame gives the pictures', () => {
  it('is the plain read at High, and from the setting that parts Medium from High on', () => {
    expect(nearCardSlant(1)).toBe(1);
    expect(nearCardSlant(F.needleFromDetail)).toBe(1);
  });

  it('is the setting at Medium: more than one read, and no more than a card can take', () => {
    expect(F.card.slant.fromDetail).toBeLessThanOrEqual(MEDIUM);
    expect(MEDIUM).toBeLessThan(F.needleFromDetail);
    expect(nearCardSlant(MEDIUM)).toBe(F.card.slant.reads);
    expect(F.card.slant.reads).toBeGreaterThan(1);
    expect(F.card.slant.reads).toBeLessThanOrEqual(16);
  });

  it('is the plain read at Low: a phone\'s page is as it was', () => {
    expect(LOW).toBeLessThan(F.card.slant.fromDetail);
    expect(nearCardSlant(LOW)).toBe(1);
  });

  it('is the plain read at every level where the word needlelow gives the needle makes back', () => {
    setLook('needlelow', true);
    for (const detail of [LOW, MEDIUM, 1]) expect(nearCardSlant(detail)).toBe(1);
  });
});
