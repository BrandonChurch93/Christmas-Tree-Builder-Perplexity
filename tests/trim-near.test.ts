import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { ornamentSpace } from '../src/world/ornaments/standin';
import { growTree } from '../src/world/tree/grow';
import {
  GARLAND_FLOATS,
  baseEdge,
  baseNear,
  baseProfile,
  baseSwept,
  buildStandInBase,
  buildStandInGifts,
  garlandNear,
  garlandPiece,
  giftNear,
  giftSwept,
  giftsNear,
  giftsSwept,
  layNamedGarland,
  packGifts,
  ringOf,
  type GarlandRun,
  type Gift,
} from '../src/world/trim/standin';

const config = raw as unknown as Config;
const cat = config.catalogue;
const tree = growTree('fraser', 7.5, config.seed);
const C = 0.006;
const E = 1e-5;
const room = (x: number, z: number, bottom: number, top: number, radius: number) => ({ x, z, top, bottom, radius });
/** A room no larger than a grain, at a point. */
const dot = (x: number, y: number, z: number) => room(x, z, y - 1e-4, y + 1e-4, 1e-4);
const one = (x: number, y: number, z: number, dx: number, dy: number, dz: number): Pick<GarlandRun, 'pieces' | 'count'> => ({
  pieces: new Float32Array([x, y, z, dx, dy, dz]),
  count: 1,
});

describe('how near a base comes to an ornament', () => {
  it('takes every drawn point of every base as near, and a point 8 mm outside it as clear', () => {
    for (const base of cat.bases) {
      const p = baseProfile(base, tree);
      const part = buildStandInBase(tree, base);
      part.group.updateMatrixWorld(true);
      let points = 0;
      part.group.traverse((m) => {
        if (!(m instanceof THREE.Mesh)) return;
        const pos = m.geometry.getAttribute('position');
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i += 1) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
          points += 1;
          expect(baseNear(p, dot(v.x, v.y, v.z), 1e-3), `${base}, drawn point ${i}`).toBe(true);
          const out = Math.hypot(v.x, v.z);
          if (out < 1e-6) continue;
          const k = (out + 0.008) / out;
          expect(baseNear(p, dot(v.x * k, v.y, v.z * k), 1e-3), `${base}, outside point ${i}`).toBe(false);
        }
      });
      expect(points).toBeGreaterThan(20);
    }
  });

  it('follows the slope of a skirt and stops at its top', () => {
    const p = baseProfile('Linen Skirt', tree);
    expect(p.kind).toBe('round');
    expect(p.bottom).toBeGreaterThan(p.top);
    const y = p.height / 2;
    const wide = (p.bottom + p.top) / 2;
    expect(baseNear(p, room(wide + 0.045 + C - E, 0, y + C, y + 0.1, 0.045), C)).toBe(true);
    expect(baseNear(p, room(wide + 0.045 + C + E, 0, y + C, y + 0.1, 0.045), C)).toBe(false);
    expect(baseNear(p, room(0, 0, p.height + C - E, 1, 0.045), C)).toBe(true);
    expect(baseNear(p, room(0, 0, p.height + C + E, 1, 0.045), C)).toBe(false);
  });

  it('rounds the corner of the crate', () => {
    const p = baseProfile('Wood Crate', tree);
    expect(p.kind).toBe('box');
    const d = (0.045 + C) / Math.SQRT2;
    expect(baseNear(p, room(p.bottom + d - E, p.bottom + d - E, 0.01, 0.1, 0.045), C)).toBe(true);
    expect(baseNear(p, room(p.bottom + d + E, p.bottom + d + E, 0.01, 0.1, 0.045), C)).toBe(false);
    // Beside a flat side the full air is asked, not the corner's.
    expect(baseNear(p, room(p.bottom + 0.045 + C - E, 0, 0.01, 0.1, 0.045), C)).toBe(true);
    expect(baseNear(p, room(p.bottom + 0.045 + C + E, 0, 0.01, 0.1, 0.045), C)).toBe(false);
  });
});

describe('how near the gifts come to an ornament', () => {
  const turned: Gift = { x: 0.9, z: 0.2, turn: 0.6, width: 0.4, depth: 0.1, height: 0.2 };
  const gifts: Gift[] = [...packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), cat.gifts.max, config.seed), turned];

  it('takes every drawn corner of every gift as near it, and a point 20 mm outside it as clear', () => {
    expect(gifts.length).toBe(cat.gifts.max + 1);
    const part = buildStandInGifts(gifts, [0xaa0000, 0xffffff]);
    part.group.updateMatrixWorld(true);
    const boxes = part.group.children.find((c) => c.name === 'gift boxes (stand-in)') as THREE.InstancedMesh;
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    gifts.forEach((g, i) => {
      boxes.getMatrixAt(i, m);
      m.premultiply(boxes.matrixWorld);
      for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) {
        v.set(sx, sy, sz).applyMatrix4(m);
        expect(giftNear(g, dot(v.x, v.y, v.z), 1e-3), `gift ${i}, drawn corner`).toBe(true);
        const out = Math.hypot(v.x - g.x, v.z - g.z);
        const k = (out + 0.02) / out;
        expect(giftNear(g, dot(g.x + (v.x - g.x) * k, v.y, g.z + (v.z - g.z) * k), 1e-3), `gift ${i}, outside corner`).toBe(false);
      }
    });
  });

  it('counts the ribbon on top, and answers for the whole set', () => {
    for (const g of gifts) {
      expect(giftNear(g, dot(g.x, g.height + 0.0045, g.z), 1e-3)).toBe(true);
      expect(giftNear(g, dot(g.x, g.height + 0.006, g.z), 1e-3)).toBe(false);
      expect(giftsNear(gifts, dot(g.x, g.height / 2, g.z), 1e-3)).toBe(true);
    }
    expect(giftsNear(gifts, room(0, -2, 0, 1, 0.045), C)).toBe(false);
    expect(giftsNear([], room(0, 0, 0, 1, 0.045), C)).toBe(false);
  });
});

describe('how near the base and the gifts come at any turn of the tree', () => {
  type Room = ReturnType<typeof room>;
  /** A room after the tree has turned on its stand, as the scene turns what hangs on it: a turn about the upright. */
  const turnedBy = (r: Room, turn: number): Room => {
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    return { ...r, x: r.x * c + r.z * s, z: r.z * c - r.x * s };
  };
  /** How far a gift's ribbon stands proud of it. */
  const PROUD = 0.004;
  const reach = 0.045 + C;

  it('takes a round base as it is at one turn, and a crate out to its corners', () => {
    for (const base of cat.bases) {
      const p = baseProfile(base, tree);
      if (p.kind === 'box') continue;
      for (let at = 0; at < tree.hangCount; at += 1) {
        const r = ornamentSpace(tree, { at, family: 'glass', size: 'Large' });
        expect(baseSwept(p, r, C), `${base}, place ${at}`).toBe(baseNear(p, r, C));
      }
    }
    const p = baseProfile('Wood Crate', tree);
    expect(p.kind).toBe('box');
    const corner = p.bottom * Math.SQRT2;
    // Straight out from a face and 20 mm clear of it: clear as the tree stands, and in the crate an eighth of a turn on.
    const face = room(p.bottom + reach + 0.02, 0, 0.01, 0.1, 0.045);
    expect(baseNear(p, face, C)).toBe(false);
    expect(baseNear(p, turnedBy(face, Math.PI / 4), C)).toBe(true);
    expect(baseSwept(p, face, C)).toBe(true);
    for (const turn of [0, 0.3, 1.7, 4]) {
      expect(baseSwept(p, turnedBy(room(corner + reach - E, 0, 0.01, 0.1, 0.045), turn), C), `inside, turn ${turn}`).toBe(true);
      expect(baseSwept(p, turnedBy(room(corner + reach + E, 0, 0.01, 0.1, 0.045), turn), C), `outside, turn ${turn}`).toBe(false);
    }
    // Above the crate it asks for the gap as the crate does at one turn.
    expect(baseSwept(p, room(0.1, 0.1, p.height + C - E, 1, 0.045), C)).toBe(true);
    expect(baseSwept(p, room(0.1, 0.1, p.height + C + E, 1, 0.045), C)).toBe(false);
    expect(baseSwept({ ...p, height: 0 }, room(0, 0, 0, 1, 0.045), C)).toBe(false);
  });

  it('finds a gift in the way of a room on the far side of the tree, and knows the ring the gift takes', () => {
    const g: Gift = { x: 0, z: 0.7, turn: 0, width: 0.3, depth: 0.2, height: 0.25 };
    const nearest = 0.6 - PROUD;
    const farthest = Math.hypot(0.15 + PROUD, 0.8 + PROUD);
    const behind = room(0, -0.7, 0.05, 0.15, 0.045);
    expect(ringOf(behind)).toBeCloseTo(0.7, 12);
    expect(giftNear(g, behind, C)).toBe(false);
    expect(giftNear(g, turnedBy(behind, Math.PI), C)).toBe(true);
    expect(giftSwept(g, behind, C)).toBe(true);
    expect(giftsSwept([g], behind, C)).toBe(true);
    expect(giftsSwept([], behind, C)).toBe(false);
    // The same gift set anywhere round the tree, facing the trunk the same way, takes the same ring.
    const round: Gift = { ...g, x: 0.7 * Math.sin(1.1), z: 0.7 * Math.cos(1.1), turn: 1.1 };
    for (const gift of [g, round]) for (const turn of [0, 0.3, 1.7, 4]) {
      const at = (out: number): Room => turnedBy(room(out, 0, 0.05, 0.15, 0.045), turn);
      // Nearer the trunk than the gift's near face, and farther out than its far corners.
      expect(giftSwept(gift, at(nearest - reach + E), C), `inner edge, turn ${turn}`).toBe(true);
      expect(giftSwept(gift, at(nearest - reach - E), C), `inside it, turn ${turn}`).toBe(false);
      expect(giftSwept(gift, at(farthest + reach - E), C), `outer edge, turn ${turn}`).toBe(true);
      expect(giftSwept(gift, at(farthest + reach + E), C), `outside it, turn ${turn}`).toBe(false);
    }
    // The ribbon on top counts, as at one turn.
    expect(giftSwept(g, room(0, -0.7, 0.25 + PROUD + C - E, 0.5, 0.045), C)).toBe(true);
    expect(giftSwept(g, room(0, -0.7, 0.25 + PROUD + C + E, 0.5, 0.045), C)).toBe(false);
  });

  it('agrees with a walk round the tree, turn by turn, from every hang point', () => {
    const gifts: Gift[] = [
      ...packGifts(tree, baseEdge(baseProfile('Linen Skirt', tree)), cat.gifts.max, config.seed),
      { x: 0.9, z: 0.2, turn: 0.6, width: 0.4, depth: 0.1, height: 0.2 },
    ];
    const crate = baseProfile('Wood Crate', tree);
    const STEPS = 720;
    let giftOnlyTurned = 0;
    let crateOnlyTurned = 0;
    for (const size of cat.ornamentSizes) for (let at = 0; at < tree.hangCount; at += 1) {
      const r = ornamentSpace(tree, { at, family: 'glass', size });
      let gift = false;
      let base = false;
      for (let k = 0; k < STEPS && !(gift && base); k += 1) {
        const t = turnedBy(r, (k * 2 * Math.PI) / STEPS);
        if (!gift && giftsNear(gifts, t, C)) gift = true;
        if (!base && baseNear(crate, t, C)) base = true;
      }
      // What the walk finds, the closed form finds: it misses no turn.
      if (gift) expect(giftsSwept(gifts, r, C), `gifts, ${size} at ${at}`).toBe(true);
      if (base) expect(baseSwept(crate, r, C), `crate, ${size} at ${at}`).toBe(true);
      // And it closes no more than the walk would: the turn that brings a room nearest lies less than `arc` from a step.
      const arc = (ringOf(r) * Math.PI) / STEPS + 1e-9;
      if (giftsSwept(gifts, r, C - arc)) expect(gift, `gifts, ${size} at ${at}, with a step to spare`).toBe(true);
      if (baseSwept(crate, r, C - arc)) expect(base, `crate, ${size} at ${at}, with a step to spare`).toBe(true);
      if (gift && !giftsNear(gifts, r, C)) giftOnlyTurned += 1;
      if (base && !baseNear(crate, r, C)) crateOnlyTurned += 1;
    }
    expect(giftOnlyTurned).toBeGreaterThan(0);
    expect(crateOnlyTurned).toBeGreaterThan(0);
  });
});

describe('how near a garland comes to an ornament', () => {
  const bead = { shape: 'bead', size: [0.02, 0.02, 0.02] } as const;
  const strip = { shape: 'strip', size: [0.04, 0.03, 0.002] } as const;
  const thick = Math.hypot(0.03, 0.002) / 2;

  it('asks the air beside, above and below a bead', () => {
    const run = one(0, 1, 0, 1, 0, 0);
    expect(garlandNear(run, bead, room(0.01 + 0.03 + C - E, 0, 0.95, 1.05, 0.03), C)).toBe(true);
    expect(garlandNear(run, bead, room(0.01 + 0.03 + C + E, 0, 0.95, 1.05, 0.03), C)).toBe(false);
    expect(garlandNear(run, bead, room(0, 0, 1 + 0.01 + C - E, 1.2, 0.03), C)).toBe(true);
    expect(garlandNear(run, bead, room(0, 0, 1 + 0.01 + C + E, 1.2, 0.03), C)).toBe(false);
    expect(garlandNear(run, bead, room(0, 0, 0.8, 1 - 0.01 - C - E, 0.03), C)).toBe(false);
  });

  it('takes a strip as long as it is along its run, and no longer', () => {
    const run = one(0, 1, 0, 1, 0, 0);
    expect(garlandNear(run, strip, room(0.02 + thick + 0.03 + C - E, 0, 0.95, 1.05, 0.03), C)).toBe(true);
    expect(garlandNear(run, strip, room(0.02 + thick + 0.03 + C + E, 0, 0.95, 1.05, 0.03), C)).toBe(false);
    expect(garlandNear(run, strip, room(0.01, thick + 0.03 + C - E, 0.95, 1.05, 0.03), C)).toBe(true);
    expect(garlandNear(run, strip, room(0.01, thick + 0.03 + C + E, 0.95, 1.05, 0.03), C)).toBe(false);
  });

  it('counts only the part of a sloping strip that is level with the room', () => {
    const run = one(0, 1, 0, 0.6, 0.8, 0); // from (-0.012, 0.984) up to (0.012, 1.016)
    const reach = 0.03 + C + thick;
    // The room's air begins at 1.012, where the strip's middle line is at x = 0.009.
    expect(garlandNear(run, strip, room(0.009 - reach + E, 0, 1.012 + C + thick, 1.2, 0.03), C)).toBe(true);
    expect(garlandNear(run, strip, room(0.009 - reach - E, 0, 1.012 + C + thick, 1.2, 0.03), C)).toBe(false);
  });

  it('agrees with the pieces of the laid garlands on every hang point of the tree', () => {
    for (const garland of ['Crystal Beads', 'Tinsel', 'Plaid Ribbon']) for (const drape of cat.garlandDrapes) {
      const run = layNamedGarland(tree, garland, drape, cat.garlandRows.default);
      const piece = garlandPiece(garland);
      // The capsule a piece is taken as reaches no farther from its middle than half the sum of its three sides.
      const span = (piece.size[0] + piece.size[1] + piece.size[2]) / 2;
      expect(run.count).toBeGreaterThan(20);
      for (let i = 0; i < run.count; i += 9) {
        const o = i * GARLAND_FLOATS;
        expect(garlandNear(run, piece, dot(run.pieces[o]!, run.pieces[o + 1]!, run.pieces[o + 2]!), 1e-3), `${garland} ${drape} piece ${i}`).toBe(true);
      }
      expect(garlandNear(run, piece, room(3, 0, 0, 2.5, 0.05), C)).toBe(false);
      let near = 0;
      for (let at = 0; at < tree.hangCount; at += 1) {
        const r = ornamentSpace(tree, { at, family: 'glass', size: 'Large' });
        const within = (grow: number): boolean => {
          for (let i = 0; i < run.count; i += 1) {
            const o = i * GARLAND_FLOATS;
            const y = run.pieces[o + 1]!;
            if (y < r.bottom - C - grow || y > r.top + C + grow) continue;
            if (Math.hypot(run.pieces[o]! - r.x, run.pieces[o + 2]! - r.z) < r.radius + C + grow) return true;
          }
          return false;
        };
        const answer = garlandNear(run, piece, r, C);
        if (within(0)) expect(answer, `${garland} ${drape}, a piece's middle is in the room of hang point ${at}`).toBe(true);
        if (answer) expect(within(span + 1e-9), `${garland} ${drape}, no piece reaches hang point ${at}`).toBe(true);
        if (answer) near += 1;
      }
      expect(near).toBeGreaterThan(0);
      expect(near).toBeLessThan(tree.hangCount / 4);
    }
  });
});
