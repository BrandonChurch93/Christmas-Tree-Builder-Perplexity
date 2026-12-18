// THE NEAR CARD'S UPPER FACE (decision (1394)): under fraser.needleFromDetail (Medium and Low) no shoot rides in a
// needle make, so the shoots nearest the lens are far cards; such a card is painted by its upper face, as the near
// needle it stands for is (lookSettings.ts; fraser.card.nearTop). Held here, in the one number every frame gives
// the needles' shader (nearCardTop): at High it is 0, so no pixel of High, of a kept frame or of the PC's draw can
// change; at Medium and at Low it is the setting; where the trial word needlelow gives the needle makes back it
// is 0 again.
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { nearCardTop } from '../src/world/tree/fraser';

const F = lookSettings.fraser;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;

afterEach(() => {
  setLook('needlelow', false);
});

describe('the near card\'s upper face: the number every frame gives the shader', () => {
  it('is 0 at High, and from the setting that parts Medium from High on', () => {
    expect(nearCardTop(1)).toBe(0);
    expect(nearCardTop(F.needleFromDetail)).toBe(0);
  });

  it('is the setting at Medium and at Low, a share over 0 and no more than 1', () => {
    expect(MEDIUM).toBeLessThan(F.needleFromDetail);
    expect(LOW).toBeLessThan(MEDIUM);
    expect(nearCardTop(MEDIUM)).toBe(F.card.nearTop);
    expect(nearCardTop(LOW)).toBe(F.card.nearTop);
    expect(F.card.nearTop).toBeGreaterThan(0);
    expect(F.card.nearTop).toBeLessThanOrEqual(1);
  });

  it('is 0 at every level where the word needlelow gives the needle makes back', () => {
    setLook('needlelow', true);
    for (const detail of [LOW, MEDIUM, 1]) expect(nearCardTop(detail)).toBe(0);
  });
});
