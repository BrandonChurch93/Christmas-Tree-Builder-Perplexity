import { describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { growTree, reachAt, type GrownTree } from '../src/world/tree/grow';
import { BULB_FLOATS, bulbAt, STRAND_INSET, windStrand } from '../src/world/lights/strand';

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
