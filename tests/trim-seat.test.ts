// The cloth drawn out under the gifts (decision (812), point 5 (b); the word seat=cloth, off with no word): the
// word, the cloth as it was without it, every gift whole on the cloth with it, as many triangles, the cloth's own
// sheet not stretched, and the drawn out cloth clear of what stands or lies in the rooms.
import * as THREE from 'three';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import * as exact from '../src/core/exact';
import { setLook } from '../src/core/lookSettings';
import { ROOM_PLANS, inPlan } from '../src/world/rooms/plan';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { growTree, type GrownTree } from '../src/world/tree/grow';
import { giftsOf, type PackedGift } from '../src/world/trim/packing';
import { freeAt, freeFloor, roomAbout } from '../src/world/trim/seatRoom';
import { clothAt, drawsOf, rimAt, skirtRule, skirtShape } from '../src/world/trim/skirt';
import { baseEdge, baseProfile, type Gift } from '../src/world/trim/standin';
import { SEAT_CLOTH_ON, seatBoardsFromAddress, seatCloth, seatClothFromAddress, setSeatCloth, setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

const config = raw as unknown as Config;
const cat = config.catalogue;
const S = trimSettings.skirt;
const TAU = 2 * Math.PI;
let firs: GrownTree[] = [];
const profileOf = (tree: GrownTree) => baseProfile('Linen Skirt', tree);
const standingOf = (tree: GrownTree, count: number): Gift[] =>
  (giftsOf(tree, baseEdge(profileOf(tree)), count, config.seed) as PackedGift[]).filter((g) => !(g.foot! > 0));
const sum = (list: Float32Array): number => {
  let h = 2166136261;
  const bytes = new Uint8Array(list.buffer, list.byteOffset, list.byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
};
/** Places round a gift's footprint and inside it: the corners, the sides and a grid. */
const placesOf = (g: Gift): [number, number][] => {
  const c = exact.cos(g.turn);
  const s = exact.sin(g.turn);
  const out: [number, number][] = [];
  for (let a = 0; a <= 8; a += 1) {
    for (let b = 0; b <= 8; b += 1) {
      const u = (a / 8 - 0.5) * g.width;
      const v = (b / 8 - 0.5) * g.depth;
      out.push([g.x + u * c + v * s, g.z - u * s + v * c]);
    }
  }
  return out;
};

beforeAll(() => {
  setLook('fraser', true);
  setTrimLook(true);
  firs = cat.heightsFt.map((ft) => growTree('fraser', ft, config.seed));
});
afterEach(() => setSeatCloth(null));
afterAll(() => {
  setLook('fraser', false);
  setTrimLook(null);
});

describe('the cloth drawn out under the gifts', () => {
  it('is on with no word, off by seat=boards alone, and a hand goes before the address', () => {
    expect(SEAT_CLOTH_ON).toBe(true);
    expect(seatCloth()).toBe(true);
    try {
      for (const [search, on] of [['', true], ['?seat=cloth', true], ['?look=all', true], ['?seat=boards', false], ['?look=all&seat=boards', false]] as const) {
        vi.stubGlobal('location', { search });
        expect([search, seatCloth()]).toEqual([search, on]);
      }
    } finally {
      vi.unstubAllGlobals();
    }
    expect(seatClothFromAddress('?seat=cloth')).toBe(true);
    expect(seatClothFromAddress('?seat=boards')).toBe(false);
    expect(seatClothFromAddress('?look=all')).toBe(false);
    expect(seatBoardsFromAddress('?seat=boards')).toBe(true);
    setSeatCloth(true);
    expect(seatCloth()).toBe(true);
    setSeatCloth(false);
    expect(seatCloth()).toBe(false);
  });

  it('draws nothing with the word off, and with it nothing where no gift stands: the cloth as it was, to the byte', () => {
    for (const tree of firs) {
      const gifts = standingOf(tree, cat.gifts.max);
      setSeatCloth(false);
      expect(skirtRule(profileOf(tree), gifts).draws.length).toBe(0);
      const bare = skirtShape(skirtRule(profileOf(tree)), 0);
      setSeatCloth(true);
      const drawnBare = skirtShape(skirtRule(profileOf(tree)), 0);
      expect(sum(drawnBare.positions)).toBe(sum(bare.positions));
      expect(sum(drawnBare.normals)).toBe(sum(bare.normals));
      expect(sum(drawnBare.cloth)).toBe(sum(bare.cloth));
    }
  });

  it('stands every gift whole on the cloth, the rim before its farthest corner, the cloth flat under it', () => {
    setSeatCloth(true);
    for (const tree of firs) {
      for (let count = 1; count <= cat.gifts.max; count += 1) {
        const gifts = standingOf(tree, count);
        const rule = skirtRule(profileOf(tree), gifts);
        expect(rule.draws.length).toBe(gifts.length * 4);
        let far = 0;
        let farAt = 0;
        for (const g of gifts) {
          for (const [x, z] of placesOf(g)) {
            const r = exact.hypot(x, z);
            const angle = exact.atan2(x, z);
            // Before every corner the rim lies `before`, less at most the rim's own wave there.
            expect(rimAt(rule, angle) - r).toBeGreaterThanOrEqual(S.seat.before - S.rim.in - 1e-9);
            if (r > far) [far, farAt] = [r, angle];
            expect(rimAt(rule, angle) - r).toBeLessThan(1);
            expect(clothAt(rule, r, angle)).toBeCloseTo(S.thick, 9);
          }
          // Before a gift's farthest corner the bow stands no farther than `before` and half as much again.
          expect(rimAt(rule, farAt) - far).toBeLessThan(1.5 * S.seat.before);
          far = 0;
        }
      }
    }
  });

  it('has as many corners and triangles as the cloth as it was, the same cloth behind the tree, and no ring past the next', () => {
    for (const tree of firs) {
      const gifts = standingOf(tree, cat.gifts.max);
      for (const level of [0, 1, 2] as const) {
        setSeatCloth(false);
        const was = skirtShape(skirtRule(profileOf(tree), gifts), level);
        setSeatCloth(true);
        const rule = skirtRule(profileOf(tree), gifts);
        const now = skirtShape(rule, level);
        expect(now.triangles).toBe(was.triangles);
        expect(now.positions.length).toBe(was.positions.length);
        expect(sum(now.index as unknown as Float32Array)).toBe(sum(was.index as unknown as Float32Array));
        const { rings, spokes } = S.shapes[level];
        let moved = 0;
        for (let j = 0; j <= spokes; j += 1) {
          let last = 0;
          for (let i = 0; i <= rings; i += 1) {
            const o = (i * (spokes + 1) + j) * 3;
            const r = Math.hypot(now.positions[o]!, now.positions[o + 2]!);
            expect(r).toBeGreaterThan(last);
            last = r;
            const same = now.positions[o] === was.positions[o] && now.positions[o + 1] === was.positions[o + 1] && now.positions[o + 2] === was.positions[o + 2];
            if (!same) moved += 1;
            // Behind the tree, more than 2.2 radians from the front, nothing moves.
            if (Math.abs(Math.atan2(was.positions[o]!, was.positions[o + 2]!)) > 2.2) expect(same).toBe(true);
          }
        }
        expect(moved).toBeGreaterThan(0);
      }
    }
  });

  it('does not stretch the cloth\'s own sheet where it lies: a step along a spoke is as long in the sheet as on the floor', () => {
    setSeatCloth(true);
    for (const tree of firs) {
      const gifts = standingOf(tree, 4);
      const s = skirtShape(skirtRule(profileOf(tree), gifts), 0);
      const { rings, spokes } = S.shapes[0];
      let read = 0;
      for (let j = 0; j <= spokes; j += 1) {
        for (let i = 1; i <= rings; i += 1) {
          const a = ((i - 1) * (spokes + 1) + j) * 3;
          const b = (i * (spokes + 1) + j) * 3;
          const ra = Math.hypot(s.positions[a]!, s.positions[a + 2]!);
          const rb = Math.hypot(s.positions[b]!, s.positions[b + 2]!);
          // Past the foot of the part that stands up the cloth lies and its sheet runs as the floor does.
          if (ra < S.foot + 0.01) continue;
          const sheet = Math.hypot(s.cloth[b]!, s.cloth[b + 1]!) - Math.hypot(s.cloth[a]!, s.cloth[a + 1]!);
          expect(Math.abs(sheet - (rb - ra))).toBeLessThan(2e-5);
          read += 1;
        }
      }
      expect(read).toBeGreaterThan(1000);
    }
  });

  it('keeps the drawn out cloth 0.01 m off everything that stands on a room\'s floor, and under the upper face of everything that lies there', () => {
    setSeatCloth(true);
    let most = 0;
    let deepest = 0;
    // What standing thing the cloth comes within 0.01 m of, how deep it lies on a lying thing, and how high there.
    const near = new Map<string, string>();
    let highest = 0;
    const through = new Map<string, string>();
    for (const tree of firs) {
      for (let count = 1; count <= cat.gifts.max; count += 1) {
        const gifts = standingOf(tree, count);
        for (const plan of Object.values(ROOM_PLANS)) {
          // The cloth as the room's own skirt makes it: told the room's free floor (src/world/trim/seatRoom.ts).
          const rule = skirtRule(profileOf(tree), gifts, undefined, freeFloor(plan.id));
          for (let k = 0; k < 1000; k += 1) {
            const angle = (k / 1000) * TAU - Math.PI;
            const rim = rimAt(rule, angle);
            most = Math.max(most, rim);
            if (rim <= S.reach) continue;
            // Only what is drawn out past the reach is read: inside it the cloth lies where it lay.
            for (let r = S.reach; r <= rim + 1e-9; r += 0.005) {
              const x = exact.sin(angle) * r;
              const z = exact.cos(angle) * r;
              const [px, , pz] = inPlan(plan, [x, 0, z]);
              const [tx, , tz] = inPlan(plan, [0, 0, 0]);
              for (const b of plan.boxes) {
                if (b.name === 'snowfall') continue;
                // Things on the floor alone: what begins over the cloth's highest wave hangs clear of it.
                if (b.at[1] - b.size[1] / 2 > 0.05) continue;
                // What the trunk itself stands on (a floor, a rug under the tree) carries the cloth as it carries the tree.
                if (Math.abs(tx - b.at[0]) < b.size[0] / 2 && Math.abs(tz - b.at[2]) < b.size[2] / 2) continue;
                // The living room's rug lies turned about its middle, with a fringe past each short end (living.ts).
                const rug = plan.id === 'living' && b.name === 'rug' ? roomSettings.living.rug : null;
                const turn = rug ? (-rug.turn * Math.PI) / 180 : 0;
                const dx = px - b.at[0];
                const dz = pz - b.at[2];
                const across = Math.abs(dx * Math.cos(turn) + dz * Math.sin(turn)) - b.size[0] / 2 - (rug ? rug.fringe : 0);
                const deep = Math.abs(dz * Math.cos(turn) - dx * Math.sin(turn)) - b.size[2] / 2;
                const gap = Math.max(across, deep);
                const what = `${plan.id}, ${b.name}`;
                const where = `${cat.heightsFt[firs.indexOf(tree)]} ft, ${count} gifts, bearing ${angle.toFixed(2)}, ${r.toFixed(2)} m`;
                if (!b.flat) {
                  if (gap < 0.01 && !near.has(what)) near.set(what, where);
                  continue;
                }
                // A thing that lies flat (a rug): the cloth may lie under it.
                if (gap >= 0) continue;
                deepest = Math.max(deepest, -gap);
                // The cloth lies under the thing's upper face by 0.003 m or more: the thing is drawn over it.
                const tall = clothAt(rule, r, angle);
                highest = Math.max(highest, tall);
                if (tall > b.at[1] + b.size[1] / 2 - 0.003 && !through.has(what)) through.set(what, `${where}, ${tall.toFixed(4)} m high`);
              }
            }
          }
        }
      }
    }
    expect([...near].map(([a, b]) => `${a}: ${b}`)).toEqual([]);
    expect([...through].map(([a, b]) => `${a}: ${b}`)).toEqual([]);
    // It does lie on a lying thing (the living room's rug), and nowhere there higher than 0.009 m.
    expect(deepest).toBeGreaterThan(0);
    expect(highest).toBeLessThan(0.009);
    // The farthest the rim is drawn: past the reach, and under 1.6 m.
    expect(most).toBeGreaterThan(S.reach);
    expect(most).toBeLessThan(1.6);
  });

  it('reads each corner of a gift: its bearing and how far past the reach the rim is asked there', () => {
    const gift = { x: 0, z: 1, width: 0.4, depth: 0.2, height: 0.1, turn: 0 } as Gift;
    const draws = drawsOf([gift]);
    expect(draws.length).toBe(4);
    expect(Math.max(...draws.map((d) => d.rise))).toBeCloseTo(Math.hypot(0.2, 1.1) + S.seat.before - S.reach, 12);
    expect(Math.max(...draws.map((d) => d.at))).toBeCloseTo(Math.atan2(0.2, 0.9), 12);
    // With the cloth turned off nothing is drawn; with it on the rim stands before the far corners.
    setSeatCloth(false);
    expect(skirtRule(profileOf(firs[0]!), [gift]).draws.length).toBe(0);
    setSeatCloth(true);
    const drawn = skirtRule(profileOf(firs[0]!), [gift]);
    expect(rimAt(drawn, Math.atan2(0.2, 1.1)) - Math.hypot(0.2, 1.1)).toBeGreaterThanOrEqual(S.seat.before - S.rim.in - 1e-9);
    expect(rimAt(drawn, Math.PI)).toBeLessThanOrEqual(S.reach);
  });

  it('pins the first view\'s cloth with no word: the living room, 7.5 ft, four gifts, at each of its three shapes', () => {
    // The sums of the places, the normals and the cloth's own sheet, read on Dec 17 at the head that turned the cloth on.
    const FIRST = [
      [1312537052, 1160616908, 2228334112],
      [349652498, 1556723030, 2500830430],
      [2147716264, 3043032575, 824824187],
    ];
    const tree = firs[cat.heightsFt.indexOf(7.5)]!;
    const rule = skirtRule(profileOf(tree), standingOf(tree, 4), undefined, freeFloor('living'));
    expect(rule.draws.length).toBe(12);
    expect(
      ([0, 1, 2] as const).map((level) => {
        const s = skirtShape(rule, level);
        return [sum(s.positions), sum(s.normals), sum(s.cloth)];
      }),
    ).toEqual(FIRST);
  });

  it('reads the room it stands in from the scene, and keeps the bow off what stands there and as asked where the floor is free', () => {
    const scene = new THREE.Group();
    const room = new THREE.Group();
    room.userData = { part: 'room', room: 'cabin' };
    const holder = new THREE.Group();
    const piece = new THREE.Group();
    holder.add(piece);
    scene.add(room, holder);
    expect(roomAbout(piece)).toBe('cabin');
    expect(roomAbout(new THREE.Group())).toBe('');
    expect(freeFloor('')).toBeNull();
    expect(freeFloor('no such room')).toBeNull();
    // The living room: free straight before the tree, and the armchair to the right of it.
    const living = freeFloor('living')!;
    expect(freeAt(living, 0)).toBeCloseTo(S.seat.room.far, 9);
    expect(freeAt(living, 0.85)).toBeGreaterThan(1.1);
    expect(freeAt(living, 0.85)).toBeLessThan(1.21 - S.seat.room.off);
    setSeatCloth(true);
    const tree = firs[cat.heightsFt.indexOf(7.5)]!;
    const gifts = standingOf(tree, 4);
    const asked = skirtRule(profileOf(tree), gifts);
    const kept = skirtRule(profileOf(tree), gifts, undefined, living);
    expect(asked.free).toBeNull();
    expect(Math.abs(rimAt(kept, 0) - rimAt(asked, 0))).toBeLessThan(0.002);
    for (let k = 0; k < 360; k += 1) {
      const angle = (k / 360) * TAU - Math.PI;
      expect(rimAt(kept, angle)).toBeLessThanOrEqual(rimAt(asked, angle));
      expect(rimAt(kept, angle)).toBeLessThanOrEqual(Math.max(S.reach, freeAt(living, angle)));
    }
    expect(rimAt(kept, 0.85)).toBeLessThan(rimAt(asked, 0.85) - 0.01);
    // With no gift nothing is drawn, and no room is kept.
    expect(skirtRule(profileOf(tree), [], undefined, living).free).toBeNull();
  });
});
