// THE NEAR SHOOT CLOTHED (decision (1446), points 4 and 5; a TRIAL). The cards cured the bare stems at Medium and
// left the nearest shoots broad, pale and soft. With the trial word `nearclothe`, off and outside the word all, at
// Medium alone and on the fir alone, the nearest shoots ride in the full and the lighter make again by the caps
// that stand, and their stem's wood colours are turned toward the needle's green (lookSettings.ts, THE NEAR SHOOT
// CLOTHED; fraser.nearClothe). Held here, in the rule and in the sort that every frame's makes come from: the
// word is a trial; it acts at Medium and on the fir alone; without it Medium is every shoot a far card as before;
// with it Medium's lists are the lists the word needlelow gives, shoot for shoot; High and Low are not moved.
// ON WITH THE WORD ALL from decision (1536): nearclothe, neartwig and twigslim are words of all; -nearclothe alone
// turns the whole make off. The tests that said "off and outside the word all" are restated for the on state below.
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import * as THREE from 'three';
import { LEVEL_CARD, LEVEL_FULL, LEVEL_MID, LEVEL_THIN, nearClothed, nearTwigged, sortTwigs } from '../src/world/tree/fraser';
import { growTree, LIMB_FLOATS, TWIG_FLOATS } from '../src/world/tree/grow';
import { limbGeometry, ownShoots, splitLimbs } from '../src/world/tree/standin';

const F = lookSettings.fraser;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;
const keep = (detail: number): number => F.detailLeast + (1 - F.detailLeast) * detail;
// Medium's pictures as drawn Dec 18 (the fir's measure): a laptop's 768 rows, a phone's sharp picture, a tablet's 2,388 rows.
const MEDIUM_MEASURES = [1236, 1307, 3845] as const;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_WITH_ALL, 'liftlow', 'needlelow', 'nearclothe', 'nearunder', 'neartwig', 'twigslim'] as const) setLook(word, false);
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

  // RESTATED for the on state (decision (1536), point 5): the word is a word of all from here; one word turns it off.
  it('is on with the word all, off by its own name with a minus, and its numbers stand between Low and High', () => {
    expect(LOOK_TRIALS).toContain('nearclothe');
    expect(LOOK_WITH_ALL).toContain('nearclothe');
    expect(LOOK_KEPT).not.toContain('nearclothe');
    expect(lookOn('nearclothe')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('nearclothe')).toBe(true);
    lookFromAddress('?look=all,-nearclothe');
    expect(lookOn('nearclothe')).toBe(false);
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
  // RESTATED for the on state (decision (1536), point 5): neartwig is a word of all; nearunder stays a trial, off.
  it('has neartwig on with the word all, and nearunder a trial, off and outside it', () => {
    for (const word of ['nearunder', 'neartwig'] as const) {
      expect(LOOK_TRIALS).toContain(word);
      expect(LOOK_KEPT).not.toContain(word);
      expect(lookOn(word)).toBe(false);
    }
    expect(LOOK_WITH_ALL).toContain('neartwig');
    expect(LOOK_WITH_ALL).not.toContain('nearunder');
    lookFromAddress('?look=all');
    expect(lookOn('neartwig')).toBe(true);
    expect(lookOn('nearunder')).toBe(false);
    lookFromAddress('?look=all,nearunder');
    expect(lookOn('nearunder')).toBe(true);
  });

  it('turns the whole make off with the one word -nearclothe: no shoot clothed, no twig painted, at any level', () => {
    lookFromAddress('?look=all');
    expect(nearClothed(MEDIUM, true)).toBe(true);
    expect(nearTwigged(MEDIUM)).toBe(true);
    for (const detail of [LOW, 1]) {
      expect(nearClothed(detail, true)).toBe(false);
      expect(nearTwigged(detail)).toBe(false);
    }
    lookFromAddress('?look=all,-nearclothe');
    expect(lookOn('neartwig')).toBe(true);
    for (const detail of [LOW, MEDIUM, 1]) {
      expect(nearClothed(detail, true)).toBe(false);
      expect(nearTwigged(detail)).toBe(false);
    }
  });

  // RESTATED for the on state (decision (1536), point 5): the twig is painted only where nearclothe is on too.
  it('paints the twig at Medium alone, with its own word, and only where nearclothe is on', () => {
    for (const detail of [LOW, MEDIUM, 1]) expect(nearTwigged(detail)).toBe(false);
    setLook('nearclothe', true);
    expect(nearTwigged(MEDIUM)).toBe(false);
    setLook('neartwig', true);
    expect(nearTwigged(MEDIUM)).toBe(true);
    setLook('nearclothe', false);
    expect(nearTwigged(MEDIUM)).toBe(false);
    setLook('nearclothe', true);
    expect(nearTwigged(LOW)).toBe(false);
    expect(nearTwigged(1)).toBe(false);
    expect(nearTwigged(F.needleFromDetail)).toBe(false);
    expect(F.nearTwig.paint).toBeGreaterThan(0);
    expect(F.nearTwig.paint).toBeLessThanOrEqual(1);
  });

  it('draws the limbs as two meshes that hold the whole mesh\'s triangles between them, each once, and paints only a tube a shoot of its own lies along', () => {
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
    // A tube's own shoot begins where the tube begins and runs the tube's way (decision (1479), point 4: old wood
    // with only a side shoot at its node is not painted). Told here apart from ownShoots, shoot by shoot.
    const begins = new Map<string, number[]>();
    for (let i = 0; i < tree.twigCount; i += 1) {
      const key = `${tree.twigs[i * TWIG_FLOATS]},${tree.twigs[i * TWIG_FLOATS + 1]},${tree.twigs[i * TWIG_FLOATS + 2]}`;
      begins.set(key, [...(begins.get(key) ?? []), i * TWIG_FLOATS]);
    }
    const own = ownShoots(tree);
    let owned = 0;
    let ia = 0;
    let ib = 0;
    for (let i = 0; i < tree.limbCount; i += 1) {
      const o = i * LIMB_FLOATS;
      const way = [tree.limbs[o + 3]! - tree.limbs[o]!, tree.limbs[o + 4]! - tree.limbs[o + 1]!, tree.limbs[o + 5]! - tree.limbs[o + 2]!];
      const long = Math.hypot(way[0]!, way[1]!, way[2]!);
      const painted = (begins.get(`${tree.limbs[o]},${tree.limbs[o + 1]},${tree.limbs[o + 2]}`) ?? []).some((q) => (tree.twigs[q + 3]! * way[0]! + tree.twigs[q + 4]! * way[1]! + tree.twigs[q + 5]! * way[2]!) / long > 0.9999);
      expect(own[i]).toBe(painted ? 1 : 0);
      if (painted) owned += 1;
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
    // Counted Dec 18 on the page's 7.5 ft fir: 3,325 of 3,676 tubes carry their own shoot.
    expect(tree.limbCount).toBe(3676);
    expect(owned).toBe(3325);
  }, 240000);
});

// THE TWIG THINNER THAN A NEEDLE (decision (1479), points 3 and 4; a TRIAL, the word twigslim). The rod that stood
// bare under the make is a limb tube whose own shoot is still a flat far card. With the word, where the twig is
// painted, a painted tube is drawn thinner than a needle is wide. Held here: the word is a trial; without
// it the painted tubes read the whole mesh's corners (above); with it they read as many corners of their own, the
// same triangles, each corner on its own normal's line, no tube thicker than the measure and none made thicker,
// and the old wood's mesh is not moved.
describe('the twig thinner than a needle: the trial word twigslim', () => {
  // RESTATED for the on state (decision (1536), point 5): the word is a word of all from here.
  it('is on with the word all, and its measure is under the needle make\'s stem and under a needle\'s width', () => {
    expect(LOOK_TRIALS).toContain('twigslim');
    expect(LOOK_WITH_ALL).toContain('twigslim');
    expect(LOOK_KEPT).not.toContain('twigslim');
    expect(lookOn('twigslim')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('twigslim')).toBe(true);
    lookFromAddress('?look=all,-twigslim');
    expect(lookOn('twigslim')).toBe(false);
    expect(F.twigSlim.widest).toBe(0.0006);
    expect(F.twigSlim.widest).toBeLessThan(F.stemRadius[1]);
    expect(F.twigSlim.widest * 2).toBeLessThan(F.needleWidth);
  });

  it('draws a painted tube no thicker than its measure from corners of its own, and moves no triangle and no old wood', () => {
    lookFromAddress('?look=all');
    const tree = growTree('fraser', 7.5, config.seed);
    const whole = new THREE.Mesh(limbGeometry(tree), new THREE.MeshBasicMaterial());
    const paint = new THREE.MeshBasicMaterial();
    const plain = splitLimbs(tree, whole, paint);
    const widest = F.twigSlim.widest;
    const { old, shoot } = splitLimbs(tree, whole, paint, widest);
    expect(Array.from(old.geometry.index!.array)).toEqual(Array.from(plain.old.geometry.index!.array));
    expect(Array.from(shoot.geometry.index!.array)).toEqual(Array.from(plain.shoot.geometry.index!.array));
    for (const name of ['position', 'normal', 'color']) expect(old.geometry.getAttribute(name)).toBe(whole.geometry.getAttribute(name));
    for (const name of ['normal', 'color']) expect(shoot.geometry.getAttribute(name)).toBe(whole.geometry.getAttribute(name));
    const was = whole.geometry.getAttribute('position').array;
    const now = shoot.geometry.getAttribute('position').array;
    expect(now).not.toBe(was);
    expect(now.length).toBe(was.length);
    const own = ownShoots(tree);
    const corners = was.length / 3 / tree.limbCount / 2;
    let cut = 0;
    let worst = 0;
    for (let i = 0; i < tree.limbCount; i += 1) {
      const o = i * LIMB_FLOATS;
      for (let end = 0; end < 2; end += 1) {
        const radius = tree.limbs[o + 6 + end]!;
        const axis = [tree.limbs[o + end * 3]!, tree.limbs[o + end * 3 + 1]!, tree.limbs[o + end * 3 + 2]!];
        for (let side = 0; side < corners; side += 1) {
          const p = ((i * corners + side) * 2 + end) * 3;
          const off = Math.hypot(now[p]! - axis[0]!, now[p + 1]! - axis[1]!, now[p + 2]! - axis[2]!);
          const want = own[i] ? Math.min(radius, widest) : radius;
          worst = Math.max(worst, Math.abs(off - want));
          if (own[i] && radius > widest) cut += 1;
        }
      }
    }
    // A corner stands off its tube's axis by the tube's radius, or by the measure where the tube was thicker.
    expect(worst).toBeLessThan(1e-5);
    expect(cut).toBeGreaterThan(0);
  }, 240000);
});
