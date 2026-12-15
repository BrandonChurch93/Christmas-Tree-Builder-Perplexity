import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { familyOf, firstDesign, type Design, type Ornament } from '../src/app/design';
import { hangPoint, type GrownTree } from '../src/world/tree/grow';
import { wireNear, windStrand, WIRE_WIDTH } from '../src/world/lights/strand';
import { ornamentSpace } from '../src/world/ornaments/standin';
import { changeTree, copyOrnament, fillCount, fillDesign, fillTree, fitsAt, hangAll, moveOrnament, nearestFit, onTrunk, onWire, ORNAMENT_GAP, placeOrnament, settleDesign, touchingPairs, WIRE_CLEAR, wireCrossings, type Kind, strandOnly } from '../src/scenes/placing';
import { themeDesign } from '../src/scenes/themes';
import { STRANDS_KEPT, strandBulbs, strandFor, strandOf, treeOf } from '../src/scenes/trees';

const config = raw as unknown as Config;
const cat = config.catalogue;
const defaults = config.defaults;
const seed = config.seed;
const NO_STRAND = 'aluminum';
const greenTrees: GrownTree[] = cat.species.filter((s) => s.id !== NO_STRAND).flatMap((s) => cat.heightsFt.map((h) => treeOf(s.id, h, seed)));
const name = (t: GrownTree, bulbs: number): string => `${t.species} ${t.heightFt} ft, ${bulbs} bulbs`;
const fraser = treeOf('fraser', 7.5, seed);
const strand400 = strandOf('fraser', 7.5, 400, seed);
const ball = (size: string): Kind => ({ design: 'Mercury', finish: 'Mirror', colour: 'Red', size });
const largeBall = ball('Large');
const teardrop: Kind = { design: 'Teardrop', finish: 'Glitter', colour: 'Silver', size: 'Large' };
const mixed: Kind[] = [
  { design: 'Nutcracker', finish: 'Satin', colour: 'Gold', size: 'Large' },
  { design: 'Teardrop', finish: 'Glitter', colour: 'Silver', size: 'Small' },
  { design: 'Reflector', finish: 'Mirror', colour: 'Red', size: 'Medium' },
];
/** The first design on the 7.5 ft Fraser with its 800 bulbs (row 161: the classic theme's amount; 600 before by decision (100), 400 before that) and a bare tree. */
const bare: Design = { ...firstDesign(cat, defaults), ornaments: [] };
/** Every amount the slider gives, and every amount a theme carries. */
const sliderAmounts: number[] = [];
for (let n = cat.lightAmount.min; n <= cat.lightAmount.max; n += cat.lightAmount.step) sliderAmounts.push(n);
const themeAmounts = cat.themes.map((t) => themeDesign(t.id, cat, defaults, seed).lights).filter((n) => n > 0);
const everyAmount = [...new Set([...sliderAmounts, ...themeAmounts])].sort((a, b) => a - b);
/** Judged afresh from the strand's own measure, not through the answers the placing rule keeps. */
const inWiresWay = (tree: GrownTree, strand: Parameters<typeof wireNear>[0], o: Pick<Ornament, 'at' | 'design' | 'size'>): boolean =>
  wireNear(strand, ornamentSpace(tree, { at: o.at, family: familyOf(o.design, cat), size: o.size }), WIRE_CLEAR);
/** A place where the trunk, not the wire, refuses a Large ball: the placing rule keeps clear of both (tests/trunk-rule.test.ts). */
const inTrunk = (tree: GrownTree, at: number): boolean => onTrunk(tree, cat, { ...largeBall, at });
const blockedPlaces = (tree: GrownTree, strand: Parameters<typeof wireNear>[0], kind: Kind): number[] => {
  const out: number[] = [];
  for (let at = 0; at < tree.hangCount; at += 1) if (inWiresWay(tree, strand, { ...kind, at })) out.push(at);
  return out;
};
const apart = (tree: GrownTree, a: number, b: number): number => {
  const p = hangPoint(tree, a);
  const q = hangPoint(tree, b);
  return Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y) + (p.z - q.z) * (p.z - q.z));
};

describe('the strand a design carries', () => {
  it('is none on the Aluminum 1965 tree and with no lights, and the design keeps its count', () => {
    expect(cat.species.some((s) => s.id === NO_STRAND)).toBe(true);
    expect(bare.species).toBe('fraser');
    expect(bare.lights).toBe(800);
    for (const h of cat.heightsFt) expect(strandFor({ ...bare, species: NO_STRAND, heightFt: h }, seed)).toBeNull();
    expect(strandBulbs({ species: NO_STRAND, lights: 400 })).toBe(0);
    for (const lights of [0, -5, 0.9, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(strandBulbs({ species: 'fraser', lights }), String(lights)).toBe(0);
      expect(strandFor({ ...bare, lights }, seed), String(lights)).toBeNull();
    }
    expect(strandBulbs({ species: 'fraser', lights: 24.9 })).toBe(24);
    for (const tree of greenTrees) {
      for (const lights of [1, 24, 400]) {
        const strand = strandFor({ species: tree.species, heightFt: tree.heightFt, lights }, seed);
        expect(strand?.count, name(tree, lights)).toBe(lights);
      }
    }
  });

  it('is wound once and kept, and is the strand a fresh winding gives', () => {
    expect(strandOf('fraser', 7.5, 400, seed)).toBe(strand400);
    expect(strandFor(bare, seed)).toBe(strandOf('fraser', 7.5, 800, seed));
    expect(strandFor({ ...bare, lights: 400 }, seed)).toBe(strand400);
    const fresh = windStrand(fraser, 400, seed);
    expect(fresh).not.toBe(strand400);
    expect(strand400.bulbs).toEqual(fresh.bulbs);
    expect(strand400.wire).toEqual(fresh.wire);
    const others = [strandOf('fraser', 7.5, 350, seed), strandOf('fraser', 6, 400, seed), strandOf('noble', 7.5, 400, seed), strandOf('fraser', 7.5, 400, seed + 1)];
    expect(others.map((s) => s.count)).toEqual([350, 400, 400, 400]);
    for (const other of others) {
      expect(other).not.toBe(strand400);
      expect(other.wire).not.toEqual(strand400.wire);
    }
    expect(others[1]!.wire).toEqual(windStrand(treeOf('fraser', 6, seed), 400, seed).wire);
  });

  it('keeps a bounded number: the oldest is let go, and one asked for again counts as new', () => {
    const first = strandOf('noble', 6, 31, seed);
    for (let i = 1; i < STRANDS_KEPT; i += 1) strandOf('noble', 6, 31 + i, seed);
    expect(strandOf('noble', 6, 31, seed)).toBe(first);
    // One more than are kept: the oldest goes, and that is no longer the first, which was just asked for again.
    strandOf('noble', 6, 31 + STRANDS_KEPT, seed);
    expect(strandOf('noble', 6, 31, seed)).toBe(first);
    for (let i = 1; i <= STRANDS_KEPT; i += 1) strandOf('noble', 6, 200 + i, seed);
    const again = strandOf('noble', 6, 31, seed);
    expect(again).not.toBe(first);
    expect(again.bulbs).toEqual(first.bulbs);
    expect(again.wire).toEqual(first.wire);
  });
});

describe('ornaments keep clear of the wire', () => {
  it('asks the strand its own measure, with the gap between ornaments plus half the wire', () => {
    expect(WIRE_CLEAR).toBe(ORNAMENT_GAP + WIRE_WIDTH / 2);
    // MEASURED Dec 10, 2026 on the 7.5 ft Fraser with 400 bulbs: the places where the wire is in the way.
    const counts: [Kind, number][] = [
      [ball('Small'), 45],
      [ball('Medium'), 63],
      [largeBall, 100],
      [teardrop, 107],
      [{ design: 'Reflector', finish: 'Mirror', colour: 'Red', size: 'Small' }, 38],
    ];
    for (const [kind, count] of counts) {
      const blocked = new Set(blockedPlaces(fraser, strand400, kind));
      expect(blocked.size, `${kind.design} ${kind.size}`).toBe(count);
      for (let pass = 0; pass < 2; pass += 1) {
        for (let at = 0; at < fraser.hangCount; at += 1) {
          if (onWire(fraser, strand400, cat, { ...kind, at }) !== blocked.has(at)) throw new Error(`${kind.design} ${kind.size} at ${at}, pass ${pass}`);
        }
      }
      expect(wireCrossings(fraser, strand400, cat, [...blocked].map((at) => ({ ...kind, at })))).toEqual([...blocked].map((_, i) => i));
    }
    const at = blockedPlaces(fraser, strand400, largeBall)[0]!;
    expect(onWire(fraser, null, cat, { ...largeBall, at })).toBe(false);
    expect(wireCrossings(fraser, null, cat, [{ ...largeBall, at }])).toEqual([]);
    for (const off of [-1, fraser.hangCount, 1.5, Number.NaN]) expect(onWire(fraser, strand400, cat, { ...largeBall, at: off }), String(off)).toBe(false);
    // An ornament is judged against the strand it is asked about, not against one asked about before.
    const strand800 = strandOf('fraser', 7.5, 800, seed);
    const blocked800 = blockedPlaces(fraser, strand800, largeBall);
    expect(blocked800).not.toEqual(blockedPlaces(fraser, strand400, largeBall));
    expect(wireCrossings(fraser, strand800, cat, blocked800.map((b) => ({ ...largeBall, at: b }))).length).toBe(blocked800.length);
  });

  it('refuses a place in the way of the wire and takes the nearest one that is clear', () => {
    const blocked = blockedPlaces(fraser, strand400, largeBall);
    for (const at of blocked) {
      expect(fitsAt(fraser, strandOnly(null), cat, [], { ...largeBall, at }), String(at)).toBe(!inTrunk(fraser, at));
      expect(fitsAt(fraser, strandOnly(strand400), cat, [], { ...largeBall, at }), String(at)).toBe(false);
      if (!inTrunk(fraser, at)) expect(nearestFit(fraser, strandOnly(null), cat, [], at, largeBall), String(at)).toBe(at);
      const near = nearestFit(fraser, strandOnly(strand400), cat, [], at, largeBall);
      expect(near, String(at)).toBeGreaterThanOrEqual(0);
      expect(blocked.includes(near), String(at)).toBe(false);
      for (let i = 0; i < fraser.hangCount; i += 1) {
        if (!blocked.includes(i) && apart(fraser, at, i) < apart(fraser, at, near) - 1e-9) throw new Error(`${i} is clear and nearer to ${at} than ${near}`);
      }
    }
  });

  it('places, moves and copies an ornament clear of the wire, and leaves it where it was asked when that is clear', () => {
    const blocked = new Set(blockedPlaces(fraser, strand400, largeBall));
    for (let at = 0; at < fraser.hangCount; at += 1) {
      const placed = placeOrnament(bare, fraser, strandOnly(strand400), cat, at, largeBall);
      expect(placed.design.ornaments.map((o) => o.at), String(at)).toEqual([placed.at]);
      expect(blocked.has(placed.at), String(at)).toBe(false);
      expect(placed.at === at, String(at)).toBe(!blocked.has(at) && !inTrunk(fraser, at));
      if (!inTrunk(fraser, at)) expect(placeOrnament(bare, fraser, strandOnly(null), cat, at, largeBall).at, String(at)).toBe(at);
    }
    const clear = [...Array(fraser.hangCount).keys()].filter((at) => !blocked.has(at));
    const one = placeOrnament(bare, fraser, strandOnly(strand400), cat, clear[0]!, largeBall).design;
    for (const to of blocked) {
      const moved = moveOrnament(one, fraser, strandOnly(strand400), cat, clear[0]!, to);
      expect(moved.design.ornaments.map((o) => o.at), String(to)).toEqual([moved.at]);
      expect(blocked.has(moved.at), String(to)).toBe(false);
      if (!inTrunk(fraser, to)) expect(moveOrnament(one, fraser, strandOnly(null), cat, clear[0]!, to).at, String(to)).toBe(to);
    }
    // An ornament that an older design left on the wire moves off it even when it is moved to its own place.
    const onIt: Design = { ...bare, ornaments: [{ ...largeBall, at: [...blocked][0]! }] };
    const off = moveOrnament(onIt, fraser, strandOnly(strand400), cat, onIt.ornaments[0]!.at, onIt.ornaments[0]!.at);
    expect(off.at).toBeGreaterThanOrEqual(0);
    expect(blocked.has(off.at)).toBe(false);
    // A copy: taken from every clear place whose copy would land on the wire if the wire were not asked.
    let tried = 0;
    for (const at of clear) {
      const design: Design = { ...bare, ornaments: [{ ...largeBall, at }] };
      if (!blocked.has(copyOrnament(design, fraser, strandOnly(null), cat, at).at)) continue;
      tried += 1;
      const copied = copyOrnament(design, fraser, strandOnly(strand400), cat, at);
      expect(copied.design.ornaments.length, String(at)).toBe(2);
      expect(blocked.has(copied.at), String(at)).toBe(false);
      expect(touchingPairs(fraser, cat, copied.design.ornaments), String(at)).toEqual([]);
    }
    expect(tried).toBeGreaterThan(5);
  });

  it('fills every green tree clear of the wire at every amount of the slider and of the themes', () => {
    expect(sliderAmounts.length).toBe(16);
    expect(everyAmount).toEqual(expect.arrayContaining([24, 50, 300, 350, 400, 800]));
    let saved = 0;
    for (const tree of greenTrees) {
      const batch = fillCount(tree, [], cat);
      for (const bulbs of everyAmount) {
        const strand = strandOf(tree.species, tree.heightFt, bulbs, seed);
        const hung = fillTree(tree, strandOnly(strand), cat, [], mixed, batch, seed);
        expect(hung.length, name(tree, bulbs)).toBe(batch);
        expect(hung.filter((o) => inWiresWay(tree, strand, o)), name(tree, bulbs)).toEqual([]);
        expect(wireCrossings(tree, strand, cat, hung), name(tree, bulbs)).toEqual([]);
        expect(touchingPairs(tree, cat, hung), name(tree, bulbs)).toEqual([]);
        // The same fill with no wire asked: where it would have hung something on the wire, the rule made a difference.
        saved += fillTree(tree, strandOnly(null), cat, [], mixed, batch, seed).filter((o) => inWiresWay(tree, strand, o)).length;
      }
    }
    expect(saved).toBeGreaterThan(greenTrees.length * everyAmount.length);
  });

  it('fills press after press clear of the wire, on the design itself', () => {
    let design = bare;
    for (let press = 0; press < 4; press += 1) design = fillDesign(design, fraser, strandOnly(strand400), cat, largeBall, seed);
    expect(design.ornaments.length).toBeGreaterThan(fillCount(fraser, [], cat));
    expect(design.ornaments.filter((o) => inWiresWay(fraser, strand400, o))).toEqual([]);
    expect(touchingPairs(fraser, cat, design.ornaments)).toEqual([]);
    let loose = bare;
    for (let press = 0; press < 4; press += 1) loose = fillDesign(loose, fraser, strandOnly(null), cat, largeBall, seed);
    expect(loose.ornaments.filter((o) => inWiresWay(fraser, strand400, o)).length).toBeGreaterThan(0);
  });

  it('settles a design off the wire by moving it, and keeps every ornament and its size while there is room', () => {
    const blocked = blockedPlaces(fraser, strand400, largeBall);
    const onIt = hangAll(fraser, strandOnly(null), cat, blocked.slice(0, 40).map((at) => ({ kind: largeBall, at }))).ornaments.filter((o) => blocked.includes(o.at));
    expect(onIt.length).toBeGreaterThan(15);
    const design: Design = { ...bare, ornaments: onIt };
    expect(settleDesign(design, fraser, strandOnly(null), cat).design).toBe(design);
    const settled = settleDesign(design, fraser, strandOnly(strand400), cat);
    expect(settled.design).not.toBe(design);
    expect([settled.moved, settled.shrunk, settled.left]).toEqual([onIt.length, 0, 0]);
    expect(settled.design.ornaments.length).toBe(onIt.length);
    expect(settled.design.ornaments.every((o) => o.size === 'Large')).toBe(true);
    expect(settled.design.ornaments.filter((o) => inWiresWay(fraser, strand400, o))).toEqual([]);
    expect(touchingPairs(fraser, cat, settled.design.ornaments)).toEqual([]);
    // Settled once, it is well hung: asked again it comes back as it is.
    expect(settleDesign(settled.design, fraser, strandOnly(strand400), cat).design).toBe(settled.design);
  });

  it('makes an ornament smaller when the wire leaves its size no room, and counts what finds none at all', () => {
    const noble = treeOf('noble', 6, seed);
    const strand = strandOf('noble', 6, 800, seed);
    // More large ornaments than the wire leaves large places for: some go a size down, none is hung on the wire.
    const many: Design = { ...bare, species: 'noble', heightFt: 6, lights: 800, ornaments: [...Array(cat.ornamentMax).keys()].map((at) => ({ ...teardrop, at })) };
    const settled = settleDesign(many, noble, strandOnly(strand), cat);
    expect(settled.shrunk).toBeGreaterThan(0);
    // The wire is asked for the size that is tried, not the size that was wished: a smaller ornament may hang where
    // the wire leaves a Large one no room.
    const whereLargeCannot = settled.design.ornaments.filter((o) => o.size !== 'Large' && inWiresWay(noble, strand, { ...o, size: 'Large' }));
    expect(whereLargeCannot.length).toBeGreaterThan(0);
    expect(settled.design.ornaments.length + settled.left).toBe(cat.ornamentMax);
    expect(settled.design.ornaments.filter((o) => inWiresWay(noble, strand, o))).toEqual([]);
    expect(touchingPairs(noble, cat, settled.design.ornaments)).toEqual([]);
    // A small ornament asked for on every hang point: all hang with no wire; with it, exactly the places in the
    // wire's way stay empty and their ornaments are counted as left off.
    const small = ball('Small');
    const wishes = [...Array(noble.hangCount).keys()].map((at) => ({ kind: small, at }));
    const free = hangAll(noble, strandOnly(null), cat, wishes);
    expect([free.ornaments.length, free.moved, free.shrunk, free.left]).toEqual([noble.hangCount, 0, 0, 0]);
    const blocked = blockedPlaces(noble, strand, small);
    expect(blocked.length).toBeGreaterThan(0);
    const hung = hangAll(noble, strandOnly(strand), cat, wishes);
    expect(hung.left).toBe(blocked.length);
    expect(hung.ornaments.length).toBe(noble.hangCount - blocked.length);
    expect(hung.ornaments.filter((o) => blocked.includes(o.at))).toEqual([]);
    expect(touchingPairs(noble, cat, hung.ornaments)).toEqual([]);
  });

  it('settles a design again when its amount of lights changes, and leaves it alone when no wire is in its way', () => {
    const classic = themeDesign('classic', cat, defaults, seed);
    expect(classic.lights).toBe(800);
    expect(settleDesign(classic, fraser, strandOnly(strandFor(classic, seed)), cat).design).toBe(classic);
    const dark: Design = { ...classic, lights: 0 };
    expect(settleDesign(dark, fraser, strandOnly(strandFor(dark, seed)), cat).design).toBe(dark);
    let met = 0;
    for (const lights of sliderAmounts) {
      if (lights === classic.lights) continue;
      const next: Design = { ...classic, lights };
      const strand = strandFor(next, seed)!;
      const inWay = next.ornaments.filter((o) => inWiresWay(fraser, strand, o)).length;
      met += inWay;
      const settled = settleDesign(next, fraser, strandOnly(strand), cat);
      expect(settled.design === next, String(lights)).toBe(inWay === 0);
      expect(settled.moved + settled.shrunk + settled.left, String(lights)).toBeGreaterThanOrEqual(inWay);
      expect(settled.design.ornaments.length + settled.left, String(lights)).toBe(classic.ornaments.length);
      expect(settled.design.lights, String(lights)).toBe(lights);
      expect(settled.design.ornaments.filter((o) => inWiresWay(fraser, strand, o)), String(lights)).toEqual([]);
      expect(touchingPairs(fraser, cat, settled.design.ornaments), String(lights)).toEqual([]);
    }
    expect(met).toBeGreaterThan(sliderAmounts.length);
  });

  it('moves a design to another tree clear of the wire it carries there', () => {
    const first = themeDesign(defaults.theme, cat, defaults, seed);
    const from = treeOf(first.species, first.heightFt, seed);
    let saved = 0;
    for (const s of cat.species) {
      for (const h of cat.heightsFt) {
        if (s.id === first.species && h === first.heightFt) continue;
        const to = treeOf(s.id, h, seed);
        const strand = strandFor({ ...first, species: s.id, heightFt: h }, seed);
        expect(strand === null, `${s.id} ${h}`).toBe(s.id === NO_STRAND);
        const moved = changeTree(first, from, to, strandOnly(strand), cat);
        expect([moved.design.species, moved.design.heightFt, moved.design.lights], `${s.id} ${h}`).toEqual([s.id, h, first.lights]);
        expect(moved.design.ornaments.length + moved.left, `${s.id} ${h}`).toBe(first.ornaments.length);
        expect(touchingPairs(to, cat, moved.design.ornaments), `${s.id} ${h}`).toEqual([]);
        if (!strand) continue;
        expect(moved.design.ornaments.filter((o) => inWiresWay(to, strand, o)), `${s.id} ${h}`).toEqual([]);
        saved += changeTree(first, from, to, strandOnly(null), cat).design.ornaments.filter((o) => inWiresWay(to, strand, o)).length;
      }
    }
    expect(saved).toBeGreaterThan(0);
  });
});
