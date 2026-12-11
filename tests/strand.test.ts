import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { growTree, reachAt, type GrownTree } from '../src/world/tree/grow';
import { BULB_FLOATS, bulbAt, STRAND_INSET, strandReach, WIRE_FLOATS, WIRE_WIDTH, wireNear, wirePoint, windStrand } from '../src/world/lights/strand';
import { ornamentSpace } from '../src/world/ornaments/standin';

const SEED = config.seed;
const cat = config.catalogue;
const trees: GrownTree[] = [];
for (const s of cat.species) for (const h of cat.heightsFt) trees.push(growTree(s.id, h, SEED));
const tall = trees.find((t) => t.species === 'fraser' && t.heightFt === 7.5)!;
const amounts = [1, 24, cat.lightAmount.min, cat.lightAmount.default, cat.lightAmount.max];

describe('the strand of lights', () => {
  it('carries exactly the bulbs asked for, on every tree', () => {
    for (const tree of trees) {
      for (const n of amounts) {
        const strand = windStrand(tree, n, SEED);
        expect(strand.count, `${tree.species} ${tree.heightFt} ${n}`).toBe(n);
        expect(strand.bulbs.length).toBe(n * BULB_FLOATS);
        expect(strand.standIn).toBe(true);
        for (const v of strand.bulbs) expect(Number.isFinite(v)).toBe(true);
      }
    }
  });

  it('is empty for no bulbs and for a count that is not a number', () => {
    for (const n of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const strand = windStrand(tall, n, SEED);
      expect(strand.count).toBe(0);
      expect(strand.bulbs.length).toBe(0);
      expect(strand.length).toBe(0);
    }
    expect(windStrand(tall, 12.9, SEED).count).toBe(12);
  });

  it('gives the same strand twice, and another one from another seed', () => {
    const a = windStrand(tall, 400, SEED);
    const b = windStrand(tall, 400, SEED);
    expect(Array.from(b.bulbs)).toEqual(Array.from(a.bulbs));
    const c = windStrand(tall, 400, SEED + 1);
    expect(Array.from(c.bulbs)).not.toEqual(Array.from(a.bulbs));
  });

  it('keeps every bulb inside the tips of the branches, between the lowest and the highest whorl', () => {
    // Pushed a little way into the tree: more than a bulb's width, less than a hand's.
    expect(STRAND_INSET).toBeGreaterThanOrEqual(0.02);
    expect(STRAND_INSET).toBeLessThanOrEqual(0.1);
    for (const tree of trees) {
      const strand = windStrand(tree, cat.lightAmount.max, SEED);
      for (let i = 0; i < strand.count; i += 1) {
        const p = bulbAt(strand, i);
        const from = Math.hypot(p.x, p.z);
        expect(p.y, `${tree.species} ${tree.heightFt} #${i}`).toBeGreaterThanOrEqual(tree.lowest - 0.01);
        expect(p.y, `${tree.species} ${tree.heightFt} #${i}`).toBeLessThanOrEqual(tree.highest + 0.01);
        // Inside the outline at its own height, by about the inset. Near the tip the wire hugs the leader.
        expect(from, `${tree.species} ${tree.heightFt} #${i}`).toBeLessThanOrEqual(Math.max(0.045, reachAt(tree, p.y - 0.01) - STRAND_INSET + 0.02));
        // And inside the outline itself, whatever the inset is set to.
        expect(from, `${tree.species} ${tree.heightFt} #${i}`).toBeLessThanOrEqual(Math.max(0.045, reachAt(tree, p.y - 0.01) - 0.01));
        expect(from).toBeGreaterThan(0.015);
      }
    }
  });

  it('climbs from the bottom to the top, and goes all the way round', () => {
    const strand = windStrand(tall, 400, SEED);
    const quarters = [0, 0, 0, 0];
    for (let i = 0; i < strand.count; i += 1) {
      const p = bulbAt(strand, i);
      expect(p.along).toBeCloseTo((i + 0.5) / strand.count, 6);
      if (i > 0) expect(p.y).toBeGreaterThan(bulbAt(strand, i - 1).y - 0.02);
      quarters[Math.floor(((Math.atan2(p.z, p.x) + Math.PI) / (Math.PI * 2)) * 4) % 4]! += 1;
    }
    expect(bulbAt(strand, 0).y).toBeLessThan(tall.lowest + 0.05);
    expect(bulbAt(strand, strand.count - 1).y).toBeGreaterThan(tall.highest - 0.1);
    for (const q of quarters) expect(q).toBeGreaterThan(strand.count * 0.18);
  });

  it('puts a bulb every few inches at the default amount, evenly along the wire', () => {
    const strand = windStrand(tall, cat.lightAmount.default, SEED);
    // Four to five inches on the tall Fraser fir.
    expect(strand.spacing).toBeGreaterThan(0.08);
    expect(strand.spacing).toBeLessThan(0.14);
    expect(strand.length / strand.count).toBeGreaterThan(strand.spacing * 0.9);
    expect(strand.length / strand.count).toBeLessThan(strand.spacing * 1.15);
    for (let i = 1; i < strand.count; i += 1) {
      const a = bulbAt(strand, i - 1);
      const b = bulbAt(strand, i);
      const gap = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      // A straight line between two bulbs is shorter than the curved wire, most of all near the tip.
      expect(gap, `bulbs ${i - 1} and ${i}`).toBeLessThan(strand.spacing * 1.3);
      expect(gap, `bulbs ${i - 1} and ${i}`).toBeGreaterThan(strand.spacing * 0.25);
    }
  });

  it('winds more turns and closer bulbs as the amount goes up', () => {
    let lastTurns = 0;
    let lastSpacing = Infinity;
    for (let n = cat.lightAmount.min; n <= cat.lightAmount.max; n += cat.lightAmount.step) {
      const strand = windStrand(tall, n, SEED);
      expect(strand.turns).toBeGreaterThan(lastTurns);
      expect(strand.spacing).toBeLessThan(lastSpacing);
      lastTurns = strand.turns;
      lastSpacing = strand.spacing;
    }
    // Sparse is a few turns, lavish is many.
    expect(windStrand(tall, cat.lightAmount.min, SEED).turns).toBeGreaterThan(2);
    expect(windStrand(tall, cat.lightAmount.max, SEED).turns).toBeLessThan(40);
  });

  it('keeps bulbs on neighbouring turns about as far apart as bulbs along the wire', () => {
    // No bulb has another one much closer than the spacing, anywhere but at the tip.
    const strand = windStrand(tall, cat.lightAmount.default, SEED);
    let tooClose = 0;
    for (let i = 0; i < strand.count; i += 1) {
      const a = bulbAt(strand, i);
      if (a.along > 0.97) continue;
      for (let j = i + 2; j < strand.count; j += 1) {
        const b = bulbAt(strand, j);
        if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < strand.spacing * 0.5) tooClose += 1;
      }
    }
    expect(tooClose).toBe(0);
  });
});

describe('the wire of the strand', () => {
  const green = trees.filter((t) => t.species !== 'aluminum');

  it('is a line from the lowest whorl to the highest, 5 cm inside the tips, in pieces short enough to be straight', () => {
    for (const tree of trees) {
      for (const n of amounts) {
        const strand = windStrand(tree, n, SEED);
        const label = `${tree.species} ${tree.heightFt} ${n}`;
        expect(strand.wirePoints, label).toBeGreaterThan(1000);
        expect(strand.wire.length, label).toBe(strand.wirePoints * WIRE_FLOATS);
        expect(wirePoint(strand, 0).y, label).toBeCloseTo(tree.lowest, 5);
        expect(wirePoint(strand, strand.wirePoints - 1).y, label).toBeCloseTo(tree.highest, 5);
        let length = 0;
        let longest = 0;
        for (let i = 0; i < strand.wirePoints; i += 1) {
          const p = wirePoint(strand, i);
          expect(Math.abs(Math.hypot(p.x, p.z) - strandReach(tree, p.y)), `${label} point ${i}`).toBeLessThan(1e-5);
          if (i > 0) {
            const q = wirePoint(strand, i - 1);
            expect(p.y, `${label} point ${i}`).toBeGreaterThan(q.y);
            const piece = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
            length += piece;
            longest = Math.max(longest, piece);
          }
        }
        expect(longest, label).toBeLessThan(0.03);
        expect(Math.abs(length - strand.length) / strand.length, label).toBeLessThan(0.01);
      }
    }
  });

  it('carries the bulbs: each sits on it, a few millimetres off', () => {
    for (const tree of trees) {
      for (const n of [24, cat.lightAmount.default, cat.lightAmount.max]) {
        const strand = windStrand(tree, n, SEED);
        let i = 0;
        let worst = 0;
        for (let b = 0; b < n; b += 1) {
          const bulb = bulbAt(strand, b);
          const far = (k: number): number => {
            const p = wirePoint(strand, k);
            return Math.hypot(p.x - bulb.x, p.y - bulb.y, p.z - bulb.z);
          };
          // Bulbs follow one another up the wire, so the nearest point is never before the last one's.
          while (i + 1 < strand.wirePoints && far(i + 1) <= far(i)) i += 1;
          worst = Math.max(worst, far(i));
        }
        expect(worst, `${tree.species} ${tree.heightFt} ${n}`).toBeLessThan(0.025);
      }
    }
  });

  it('has no wire when it has no bulbs', () => {
    const none = windStrand(tall, 0, SEED);
    expect(none.wirePoints).toBe(0);
    expect(none.wire.length).toBe(0);
    expect(wireNear(none, { x: 0, z: 0, top: 3, bottom: 0, radius: 2 }, 0.01)).toBe(false);
  });

  it('is thin, and a first number', () => {
    expect(WIRE_WIDTH).toBeGreaterThan(0.002);
    expect(WIRE_WIDTH).toBeLessThan(0.008);
  });

  it('measures how near it comes to a room from the side, from above and from below', () => {
    const strand = windStrand(tall, cat.lightAmount.default, SEED);
    const radius = 0.03;
    const clear = 0.008;
    for (const share of [0.2, 0.5, 0.7]) {
      const p = wirePoint(strand, Math.round((strand.wirePoints - 1) * share));
      const r = Math.hypot(p.x, p.z);
      const at = (d: number, top: number, bottom: number, wide = radius) => ({ x: (p.x / r) * (r + d), z: (p.z / r) * (r + d), top, bottom, radius: wide });
      // From the side, outside the wire and inside it: 2 mm more air than asked is clear, 2 mm less is not.
      for (const side of [1, -1]) {
        expect(wireNear(strand, at(side * (radius + clear + 0.002), p.y + 0.03, p.y - 0.03), clear), `side ${side} at ${share}`).toBe(false);
        expect(wireNear(strand, at(side * (radius + clear - 0.002), p.y + 0.03, p.y - 0.03), clear), `side ${side} at ${share}`).toBe(true);
      }
      // A room right under the wire, and one right over it. The room is a thin one, because the wire climbs as
      // it goes round: a wide room under one point of it is beside the piece that comes before.
      const thin = 0.002;
      expect(wireNear(strand, at(0, p.y - clear - 0.002, p.y - 0.06, thin), clear), `under at ${share}`).toBe(false);
      expect(wireNear(strand, at(0, p.y - clear + 0.002, p.y - 0.06, thin), clear), `under at ${share}`).toBe(true);
      expect(wireNear(strand, at(0, p.y + 0.06, p.y + clear + 0.002, thin), clear), `over at ${share}`).toBe(false);
      expect(wireNear(strand, at(0, p.y + 0.06, p.y + clear - 0.002, thin), clear), `over at ${share}`).toBe(true);
      // The wire through the middle of a room, and a room out in the room.
      expect(wireNear(strand, at(0, p.y + 0.03, p.y - 0.03), 0)).toBe(true);
      expect(wireNear(strand, at(3, p.y + 0.03, p.y - 0.03), clear)).toBe(false);
    }
  });

  it('measures a wire made by hand, piece by piece', () => {
    const wire = (...points: [number, number, number][]) => ({ wire: new Float32Array(points.flat()), wirePoints: points.length });
    const room = { x: 0, z: 0, top: 0.6, bottom: 0.4, radius: 0.05 };
    // One upright piece that runs through the whole room, beside its axis: it crosses both edges of the room's height.
    expect(wireNear(wire([0.04, 0, 0], [0.04, 1, 0]), room, 0)).toBe(true);
    expect(wireNear(wire([0.06, 0, 0], [0.06, 1, 0]), room, 0)).toBe(false);
    expect(wireNear(wire([0.06, 0, 0], [0.06, 1, 0]), room, 0.02)).toBe(true);
    // A piece that only comes up into the room, and one that only goes up out of it.
    expect(wireNear(wire([0, 0.3, 0.04], [0, 0.5, 0.04]), room, 0)).toBe(true);
    expect(wireNear(wire([0, 0.5, 0.04], [0, 0.7, 0.04]), room, 0)).toBe(true);
    // A piece that ends just under the room, and one that starts just over it: only the air asked for reaches them.
    expect(wireNear(wire([0, 0.1, 0], [0, 0.39, 0]), room, 0)).toBe(false);
    expect(wireNear(wire([0, 0.1, 0], [0, 0.39, 0]), room, 0.02)).toBe(true);
    expect(wireNear(wire([0, 0.61, 0], [0, 0.9, 0]), room, 0)).toBe(false);
    expect(wireNear(wire([0, 0.61, 0], [0, 0.9, 0]), room, 0.02)).toBe(true);
    // A level piece that passes the axis in its middle: neither of its ends is near.
    expect(wireNear(wire([-1, 0.5, 0.04], [1, 0.5, 0.04]), room, 0)).toBe(true);
    expect(wireNear(wire([-1, 0.5, 0.06], [1, 0.5, 0.06]), room, 0)).toBe(false);
    // A level piece whose line passes the axis, but which stops a metre short of it.
    expect(wireNear(wire([1, 0.5, 0], [2, 0.5, 0]), room, 0)).toBe(false);
    expect(wireNear(wire([-2, 0.5, 0], [-1, 0.5, 0]), room, 0)).toBe(false);
    // A leaning piece that reaches the axis only above the room: where it is level with the room it is far off.
    expect(wireNear(wire([1, 0, 0], [0, 1, 0]), room, 0)).toBe(false);
    expect(wireNear(wire([1, 0, 0], [0, 1, 0]), { ...room, top: 1, bottom: 0.97 }, 0)).toBe(true);
    // Two pieces: the second one is the near one. And a single point is no wire.
    expect(wireNear(wire([1, 0, 0], [1, 0.45, 0], [0, 0.55, 0]), room, 0)).toBe(true);
    expect(wireNear(wire([0, 0.5, 0]), room, 0)).toBe(false);
  });

  it('agrees with a plain search along the wire for every room an ornament can take', () => {
    const clear = 0.008;
    for (const tree of [tall, green.find((t) => t.species === 'noble' && t.heightFt === 6)!]) {
      for (const n of [cat.lightAmount.min, cat.lightAmount.default, cat.lightAmount.max]) {
        const strand = windStrand(tree, n, SEED);
        // Every piece of the wire cut into ten: the points a slow search would walk.
        const dots: number[] = [];
        for (let i = 0; i + 1 < strand.wirePoints; i += 1) {
          const a = wirePoint(strand, i);
          const b = wirePoint(strand, i + 1);
          for (let k = 0; k < 10; k += 1) dots.push(a.x + ((b.x - a.x) * k) / 10, a.y + ((b.y - a.y) * k) / 10, a.z + ((b.z - a.z) * k) / 10);
        }
        let met = 0;
        let judged = 0;
        for (const size of ['Small', 'Large']) {
          for (let at = 0; at < tree.hangCount; at += 1) {
            const room = ornamentSpace(tree, { at, family: 'glass', size });
            // How near the wire comes, by the slow search, with 1 mm of doubt for the gaps between its points.
            let nearest = Infinity;
            for (let d = 0; d < dots.length; d += 3) {
              const y = dots[d + 1]!;
              if (y < room.bottom - clear || y > room.top + clear) continue;
              nearest = Math.min(nearest, Math.hypot(dots[d]! - room.x, dots[d + 2]! - room.z));
            }
            const edge = room.radius + clear;
            if (Math.abs(nearest - edge) < 0.001) continue;
            judged += 1;
            const near = wireNear(strand, room, clear);
            if (near) met += 1;
            expect(near, `${tree.species} ${tree.heightFt}, ${n} bulbs, ${size} at ${at}`).toBe(nearest < edge);
          }
        }
        // Some rooms meet the wire and most do not: the reason the placing rule has to look.
        expect(judged).toBeGreaterThan(tree.hangCount * 1.8);
        expect(met).toBeGreaterThan(judged * 0.03);
        expect(met).toBeLessThan(judged * 0.5);
      }
    }
  });
});
