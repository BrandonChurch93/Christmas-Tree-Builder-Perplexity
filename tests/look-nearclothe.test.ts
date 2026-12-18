// THE NEAR SHOOT CLOTHED (decision (1446), points 4 and 5; a TRIAL). The cards cured the bare stems at Medium and
// left the nearest shoots broad, pale and soft. With the trial word `nearclothe`, off and outside the word all, at
// Medium alone and on the fir alone, the nearest shoots ride in the full and the lighter make again by the caps
// that stand, and their stem's wood colours are turned toward the needle's green (lookSettings.ts, THE NEAR SHOOT
// CLOTHED; fraser.nearClothe). Held here, in the rule and in the sort that every frame's makes come from: the
// word is a trial; it acts at Medium and on the fir alone; without it Medium is every shoot a far card as before;
// with it Medium's lists are the lists the word needlelow gives, shoot for shoot; High and Low are not moved.
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import * as THREE from 'three';
import { LEVEL_CARD, LEVEL_FULL, LEVEL_MID, LEVEL_THIN, nearClothed, nearTwigged, sortTwigs } from '../src/world/tree/fraser';
import { growTree, LIMB_FLOATS, TWIG_FLOATS } from '../src/world/tree/grow';
import { limbGeometry, splitLimbs } from '../src/world/tree/standin';

const F = lookSettings.fraser;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;
const keep = (detail: number): number => F.detailLeast + (1 - F.detailLeast) * detail;
// Medium's pictures as drawn Dec 18 (the fir's measure): a laptop's 768 rows, a phone's sharp picture, a tablet's 2,388 rows.
const MEDIUM_MEASURES = [1236, 1307, 3845] as const;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'liftlow', 'needlelow', 'nearclothe', 'nearunder', 'neartwig'] as const) setLook(word, false);
});

describe('the near shoot clothed: the trial word nearclothe', () => {
  const tree = growTree('fraser', 7.5, config.seed);
  const count = tree.twigs.length / TWIG_FLOATS;
  const eye = [0, 1.25, 0.9] as const;
  const levelsOf = (detail: number, px: number, clothed: boolean, needlelow = false): Uint8Array => {
    setLook('needlelow', needlelow);
    const out = new Uint8Array(count);
    sortTwigs(tree.twigs, count, eye, px, out, detail, undefined, [1e9, 1e9], true, F.cardBelowPx, null, null, clothed);
    return out;
  };
  const number = (levels: Uint8Array, level: number): number => levels.filter((l) => l === level).length;

  it('is a trial, off and outside the word all, and its numbers stand between Low and High', () => {
    expect(LOOK_TRIALS).toContain('nearclothe');
    expect(LOOK_WITH_ALL).not.toContain('nearclothe');
    expect(LOOK_KEPT).not.toContain('nearclothe');
    lookFromAddress('?look=all');
    expect(lookOn('nearclothe')).toBe(false);
    lookFromAddress('?look=all,nearclothe');
    expect(lookOn('nearclothe')).toBe(true);
    expect(LOW).toBeLessThan(F.nearClothe.fromDetail);
    expect(MEDIUM).toBeGreaterThan(F.nearClothe.fromDetail);
    expect(MEDIUM).toBeLessThan(F.needleFromDetail);
    expect(F.nearClothe.paint).toBeGreaterThan(0);
    expect(F.nearClothe.paint).toBeLessThanOrEqual(1);
  });

  it('acts at Medium alone and on the fir alone, and only with the word', () => {
    for (const detail of [LOW, MEDIUM, 1]) for (const fir of [true, false]) expect(nearClothed(detail, fir)).toBe(false);
    setLook('nearclothe', true);
    expect(nearClothed(MEDIUM, true)).toBe(true);
    // Never a room's greens, never Low, never High (and so no kept frame: a kept frame asks High's detail).
    expect(nearClothed(MEDIUM, false)).toBe(false);
    expect(nearClothed(LOW, true)).toBe(false);
    expect(nearClothed(LOW, false)).toBe(false);
    expect(nearClothed(1, true)).toBe(false);
    expect(nearClothed(1, false)).toBe(false);
    expect(nearClothed(F.needleFromDetail, true)).toBe(false);
  });

  it('leaves Medium every shoot a far card where it does not act', () => {
    for (const px of MEDIUM_MEASURES) expect(number(levelsOf(MEDIUM, px, false), LEVEL_CARD)).toBe(count);
  }, 240000);

  it('gives Medium the full and the lighter make by the caps that stand, the lists of the word needlelow shoot for shoot, and no thin make', () => {
    for (const px of MEDIUM_MEASURES) {
      const on = levelsOf(MEDIUM, px, true);
      const full = number(on, LEVEL_FULL);
      const mid = number(on, LEVEL_MID);
      expect(full <= Math.round(F.fullMost * keep(MEDIUM))).toBe(true);
      expect(full + mid <= Math.round(F.midMost * keep(MEDIUM))).toBe(true);
      expect(number(on, LEVEL_THIN)).toBe(0);
      const asBefore = levelsOf(MEDIUM, px, false, true);
      for (let i = 0; i < count; i += 1) expect(on[i]).toBe(asBefore[i]);
    }
  }, 240000);

  it('moves no shoot at High', () => {
    for (const px of [1236, 2318]) {
      const off = levelsOf(1, px, false);
      const on = levelsOf(1, px, true);
      for (let i = 0; i < count; i += 1) expect(on[i]).toBe(off[i]);
    }
  }, 240000);
});

// THE CARD UNDER AND THE TWIG PAINTED (decision (1465), points 4 to 7; two TRIALS more: lookSettings.ts). Held
// here: both words are trials, off and outside the word all; the twig's paint acts at Medium alone and with its
// own word alone; the limbs' two meshes draw between them the whole mesh's triangles, each once, from the whole
// mesh's own corners, and a painted tube is one a shoot begins on.
describe('the card under and the twig painted: the trial words nearunder and neartwig', () => {
  it('are trials, off and outside the word all', () => {
    for (const word of ['nearunder', 'neartwig'] as const) {
      expect(LOOK_TRIALS).toContain(word);
      expect(LOOK_WITH_ALL).not.toContain(word);
      expect(LOOK_KEPT).not.toContain(word);
      lookFromAddress('?look=all');
      expect(lookOn(word)).toBe(false);
    }
    lookFromAddress('?look=all,nearclothe,nearunder,neartwig');
    expect(lookOn('nearunder')).toBe(true);
    expect(lookOn('neartwig')).toBe(true);
  });

  it('paints the twig at Medium alone and with its own word alone', () => {
    for (const detail of [LOW, MEDIUM, 1]) expect(nearTwigged(detail)).toBe(false);
    setLook('nearclothe', true);
    expect(nearTwigged(MEDIUM)).toBe(false);
    setLook('neartwig', true);
    expect(nearTwigged(MEDIUM)).toBe(true);
    expect(nearTwigged(LOW)).toBe(false);
    expect(nearTwigged(1)).toBe(false);
    expect(nearTwigged(F.needleFromDetail)).toBe(false);
    expect(F.nearTwig.paint).toBeGreaterThan(0);
    expect(F.nearTwig.paint).toBeLessThanOrEqual(1);
  });

  it('draws the limbs as two meshes that hold the whole mesh\'s triangles between them, each once, and paints only a tube a shoot begins on', () => {
    // The page's tree: with the look on, a limb's tube of one year's wood and its shoot begin at one point.
    lookFromAddress('?look=all');
    const tree = growTree('fraser', 7.5, config.seed);
    const whole = new THREE.Mesh(limbGeometry(tree), new THREE.MeshBasicMaterial());
    const paint = new THREE.MeshBasicMaterial();
    const { old, shoot } = splitLimbs(tree, whole, paint);
    const all = whole.geometry.index!.array;
    const a = old.geometry.index!.array;
    const b = shoot.geometry.index!.array;
    expect(a.length + b.length).toBe(all.length);
    expect(b.length).toBeGreaterThan(0);
    expect(a.length).toBeGreaterThan(0);
    expect(old.material).toBe(whole.material);
    expect(shoot.material).toBe(paint);
    expect(old.visible).toBe(false);
    expect(shoot.visible).toBe(false);
    for (const name of ['position', 'normal', 'color']) {
      expect(old.geometry.getAttribute(name)).toBe(whole.geometry.getAttribute(name));
      expect(shoot.geometry.getAttribute(name)).toBe(whole.geometry.getAttribute(name));
    }
    // Each tube's triangles go whole to one list, in the whole mesh's order.
    const each = all.length / tree.limbCount;
    const begins = new Set<string>();
    for (let i = 0; i < tree.twigCount; i += 1) begins.add(`${tree.twigs[i * TWIG_FLOATS]},${tree.twigs[i * TWIG_FLOATS + 1]},${tree.twigs[i * TWIG_FLOATS + 2]}`);
    let ia = 0;
    let ib = 0;
    for (let i = 0; i < tree.limbCount; i += 1) {
      const o = i * LIMB_FLOATS;
      const painted = begins.has(`${tree.limbs[o]},${tree.limbs[o + 1]},${tree.limbs[o + 2]}`);
      for (let k = 0; k < each; k += 1) {
        if (painted) {
          expect(b[ib]).toBe(all[i * each + k]);
          ib += 1;
        } else {
          expect(a[ia]).toBe(all[i * each + k]);
          ia += 1;
        }
      }
    }
    expect(ia).toBe(a.length);
    expect(ib).toBe(b.length);
    // The trunk is the first limb and no shoot begins on it.
    expect(a[0]).toBe(all[0]);
  }, 240000);
});
