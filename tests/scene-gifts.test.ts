// Rows 115, 119 and 123: the scene's one call that packs the gifts and what each of its readers takes of it; the
// rule of what stands near a hang place asked of the garland's door; the garland built by its door.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { setLook } from '../src/core/lookSettings';
import { packGifts } from '../src/scenes/gifts';
import { themeDesign } from '../src/scenes/themes';
import { aroundFor, aroundKey, treeOf } from '../src/scenes/trees';
import { photoWholeOf, wholeRings } from '../src/scenes/whole';
import type { GrownTree } from '../src/world/tree/grow';
import { familyOf, themeOrnamentCount } from '../src/app/design';
import { ornamentCentre, ornamentWidth } from '../src/world/ornaments/standin';
import { laidAsked, restedBeads } from '../src/world/trim/beadRest';
import { giftsStanding } from '../src/world/trim/build';
import { BOW_RISE } from '../src/world/trim/giftBow';
import { giftsOf, type PackedGift } from '../src/world/trim/packing';
import { baseEdge, baseProfile, layNamedGarland, packGifts as packStandIn } from '../src/world/trim/standin';
import { setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const seed = config.seed;
const text = (name: string): string => readFileSync(new URL(`../src/scenes/${name}`, import.meta.url), 'utf8');
/** A file's lines of code: its comments are no call. */
const code = (name: string): string => text(name).split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join('\n');
const edgeOf = (tree: GrownTree): number => baseEdge(baseProfile('Linen Skirt', tree));
let fir: GrownTree;

beforeAll(() => {
  setLook('fraser', true);
  fir = treeOf('fraser', 7.5, seed);
});
afterAll(() => {
  setLook('fraser', false);
  setTrimLook(null);
});

describe('the scene\'s one call that packs the gifts (row 115)', () => {
  it('with the trimmings\' word off hands the stand-in\'s packing, and as they stand the same list', () => {
    setTrimLook(false);
    for (let n = cat.gifts.min; n <= cat.gifts.max; n += 1) {
      const held = packGifts(fir, edgeOf(fir), n, seed);
      expect(held.boxes).toEqual(packStandIn(fir, edgeOf(fir), n, seed));
      expect(held.standing).toBe(held.boxes);
    }
  });

  it('with the word on hands the real packing: the boxes with their true tops, and as they stand each with its bow\'s rise but the ones that carry another', () => {
    setTrimLook(true);
    let raised = 0;
    let carrying = 0;
    for (let n = cat.gifts.min; n <= cat.gifts.max; n += 1) {
      const held = packGifts(fir, edgeOf(fir), n, seed);
      const real = giftsOf(fir, edgeOf(fir), n, seed);
      expect(held.boxes).toEqual(real);
      expect(held.standing).toEqual(giftsStanding(real));
      expect(held.standing.length).toBe(held.boxes.length);
      held.boxes.forEach((g, i) => {
        const s = held.standing[i]!;
        expect([s.x, s.z, s.turn, s.width, s.depth]).toEqual([g.x, g.z, g.turn, g.width, g.depth]);
        const rise = (g as PackedGift).carries ? 0 : BOW_RISE;
        expect(s.height).toBeCloseTo(g.height + rise, 12);
        if (rise > 0) raised += 1;
        else carrying += 1;
      });
    }
    // Both kinds are met over the catalogue's counts: a gift with a bow, and one that carries another.
    expect(raised).toBeGreaterThan(0);
    expect(carrying).toBeGreaterThan(0);
    expect(BOW_RISE).toBeGreaterThan(0);
  });

  it('is the one place the scene packs: the six lines that pack call it, the builder is handed the boxes and every reader the gifts as they stand', () => {
    const files = ['blockout.ts', 'clearance.ts', 'fingerprint.ts', 'trees.ts', 'whole.ts'];
    const calls: string[] = [];
    for (const name of files) {
      const body = code(name);
      // No scene file but the one call's own reads a packer, and none adds a rise of its own.
      expect(body, name).toContain("import { packGifts } from './gifts';");
      expect(body, name).not.toMatch(/packGifts[^;]*from '\.\.\/world\/trim\/standin'/);
      expect(body, name).not.toMatch(/\bgiftsOf\b|\bBOW_RISE\b|\bgiftsStanding\b/);
      // Each call, to the bracket that closes it, and the one list read off it there.
      for (let at = body.indexOf('packGifts('); at >= 0; at = body.indexOf('packGifts(', at + 1)) {
        let deep = 0;
        let end = at + 'packGifts'.length;
        for (; end < body.length; end += 1) {
          if (body[end] === '(') deep += 1;
          else if (body[end] === ')' && (deep -= 1) === 0) break;
        }
        calls.push(`${name}: ${/^\.[a-z]+/.exec(body.slice(end + 1))?.[0] ?? 'the whole answer'}`);
      }
    }
    expect(calls).toEqual(['blockout.ts: .boxes', 'clearance.ts: .standing', 'fingerprint.ts: .standing', 'trees.ts: .standing', 'whole.ts: .standing', 'whole.ts: .standing']);
    // The builder draws what the call packed on the same tree and base as the skirt.
    expect(code('blockout.ts')).toContain('buildGifts(tree, packGifts(tree, baseEdge(baseProfile(bs.base, tree)), bs.gifts, config.seed).boxes, [paper[1], paper[2]])');
    const own = code('gifts.ts');
    expect(own).toContain('giftsAreReal() ? giftsOf(tree, edge, count, seed) : packStandIn(tree, edge, count, seed)');
    expect(own).toContain('return { boxes, standing: giftsStanding(boxes) };');
  });

  it('reaches the readers: the placing rule\'s bundle, the photograph\'s whole and the rings take the gifts as they stand', () => {
    const d = themeDesign(config.defaults.theme, cat, config.defaults, seed);
    const tree = treeOf(d.species, d.heightFt, seed);
    const edge = baseEdge(baseProfile(d.base, tree));
    for (const on of [false, true]) {
      setTrimLook(on);
      const held = packGifts(tree, edge, d.gifts, seed);
      expect(aroundFor(d, seed).gifts).toEqual(held.standing);
      const tall = Math.max(0, ...held.standing.map((g) => g.height));
      const rings = wholeRings(tree, null, { base: d.base, gifts: d.gifts }, seed);
      if (d.gifts > 0) expect(rings.some((r) => r.y === tall)).toBe(true);
      const reach = Math.max(0, ...held.standing.map((g) => Math.hypot(g.x, g.z) + Math.hypot(g.width, g.depth) / 2));
      expect(photoWholeOf(tree, null, { base: d.base, gifts: d.gifts }, seed).floor).toBeGreaterThanOrEqual(reach - 1e-12);
    }
    // A bundle made under the word is not the one made without it; with the word off its name is the one it was.
    setTrimLook(false);
    const plain = aroundKey(d, seed);
    expect(plain.endsWith('|trim')).toBe(false);
    setTrimLook(true);
    expect(aroundKey(d, seed)).toBe(`${plain}|trim`);
    expect(aroundFor(d, seed)).not.toBe((setTrimLook(false), aroundFor(d, seed)));
  });
});

describe('the garland in the scene (rows 119 and 123)', () => {
  it('is built by its door, and the rule of what stands near a hang place asks the door, with the tree and the run as it is laid', () => {
    const scene = code('blockout.ts');
    expect(scene).toContain('buildGarland(tree, g.garland, g.drape, g.rows)');
    expect(scene).not.toContain('buildStandInGarland');
    const placing = code('placing.ts');
    expect(placing).toContain('garlandNearOf(tree, garland.run, garland.piece, room, ORNAMENT_GAP)');
    expect(placing).not.toMatch(/\bgarlandNear\(/);
    // The run the bundle holds is the trimmings' laidAsked: the laying with its drape and its rows beside it.
    expect(code('trees.ts')).toContain('{ run: laidAsked(tree, design.garland, design.drape, design.rows), piece: garlandPiece(design.garland) }');
    expect(code('trees.ts')).not.toContain('layNamedGarland');
  });

  it('asks the beads where they are drawn: the rest the hang rule is handed is the builder\'s own, and no ball of the first theme stands in a big bead', () => {
    setTrimLook(true);
    const d = themeDesign(config.defaults.theme, cat, config.defaults, seed);
    expect(d.species).toBe('fraser');
    expect([d.garland, d.drape]).toEqual(['Crystal Beads', 'Swag']);
    const tree = treeOf(d.species, d.heightFt, seed);
    const held = aroundFor(d, seed).garland!;
    expect([held.run.drape, held.run.rows]).toEqual([d.drape, d.rows]);
    // One rest for one asking: what the hang rule reads is the very rest buildGarland draws (realBeads.ts asks
    // restedBeads of laidAsked with the piece's step), not a second one of a laying that says no drape.
    const step = held.piece.size[0] + held.piece.gap;
    const drawn = restedBeads(tree, laidAsked(tree, d.garland!, d.drape, d.rows), step);
    expect(restedBeads(tree, held.run, step)).toBe(drawn);
    const bare = restedBeads(tree, layNamedGarland(tree, d.garland!, d.drape, d.rows), step);
    expect(bare).not.toBe(drawn);
    // The test's own sum, not the rule's: each ball's glass against each big bead as it rests.
    const B = trimSettings.beads;
    // The theme's own count (decision (301): read from the design's theme, not written here).
    expect(d.ornaments.length).toBeGreaterThan(0);
    expect(d.ornaments.length).toBe(themeOrnamentCount(config.defaults.theme, cat));
    let big = 0;
    let nearest = Infinity;
    for (const o of d.ornaments) {
      const c = ornamentCentre(tree, { at: o.at, family: familyOf(o.design, cat), size: o.size });
      const r = ornamentWidth(o.size) / 2;
      let hit = false;
      for (let i = 0; i < drawn.kinds.length; i += 1) {
        if (drawn.kinds[i] !== 1) continue;
        const p = drawn.rest.places;
        const gap = Math.hypot(p[i * 3]! - c[0], p[i * 3 + 1]! - c[1], p[i * 3 + 2]! - c[2]) - r - B.big / 2;
        nearest = Math.min(nearest, gap);
        if (gap < 0) hit = true;
      }
      if (hit) big += 1;
    }
    expect(big).toBe(0);
    expect(nearest).toBeGreaterThan(0);
  }, 240000);
});
