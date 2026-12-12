// The living room's baked light: the sheet's layout holds every piece apart, and the sheets that ship were baked
// from the plan the page draws and stay inside the size the lead gave them.
import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOM_PLANS, ROOM_SIZE } from '../src/world/rooms/plan';
import { LIGHT_REGIONS, SHEET_GAP, lightKey, lightSheet } from '../src/world/rooms/lightSheet';
import { LIVING_LIGHT, LIVING_LIGHT_KEY, LIVING_LIGHT_SIZE } from '../src/world/rooms/livingLight';

/** The lead's number for the living room's light sheets, all together, bytes (brief 3, ruled again at the first load's measure). */
const LIGHT_BUDGET = 4_000_000;

describe('the living room light sheet', () => {
  const sheet = lightSheet(ROOM_PLANS.living!);
  const long = (a: readonly number[]): number => Math.sqrt(a.reduce((s, c) => s + c * c, 0));

  it('lays every piece inside the sheet and a gap apart from every other', () => {
    expect(sheet.regions.map((g) => g.name)).toEqual([...LIGHT_REGIONS]);
    const rects = sheet.regions.map((g) => ({ name: g.name, x0: g.sheet[0], y0: g.sheet[1], x1: g.sheet[0] + long(g.u), y1: g.sheet[1] + long(g.v) }));
    for (const r of rects) {
      expect(r.x0, r.name).toBeGreaterThanOrEqual(SHEET_GAP - 1e-9);
      expect(r.y0, r.name).toBeGreaterThanOrEqual(SHEET_GAP - 1e-9);
      expect(r.x1, r.name).toBeLessThanOrEqual(sheet.side - SHEET_GAP + 1e-9);
      expect(r.y1, r.name).toBeLessThanOrEqual(sheet.side - SHEET_GAP + 1e-9);
      for (const o of rects) {
        if (o === r) continue;
        const apart = r.x1 + SHEET_GAP <= o.x0 + 1e-9 || o.x1 + SHEET_GAP <= r.x0 + 1e-9 || r.y1 + SHEET_GAP <= o.y0 + 1e-9 || o.y1 + SHEET_GAP <= r.y0 + 1e-9;
        expect(apart, `${r.name} and ${o.name}`).toBe(true);
      }
    }
  });

  it('gives each drape three places of its own: a face turned into the room and a flank at each end', () => {
    const mid = [ROOM_SIZE.width / 2, ROOM_SIZE.height / 2, ROOM_SIZE.depth / 2];
    for (const drape of ['drape 1', 'drape 2']) {
      const [face, before, after] = ['face', 'before', 'after'].map((part) => sheet.regions[LIGHT_REGIONS.indexOf(`${drape} ${part}` as (typeof LIGHT_REGIONS)[number])]!);
      // The face looks toward the middle of the room, and stands inside it.
      const toMid = mid.map((c, i) => c - face!.at[i]!);
      expect(face!.facing[0]! * toMid[0]! + face!.facing[2]! * toMid[2]!, drape).toBeGreaterThan(0);
      for (const g of [face!, before!, after!]) {
        expect(long(g.facing), g.name).toBeCloseTo(1, 6);
        expect(long(g.u), g.name).toBeGreaterThan(0.01);
        expect(long(g.v), g.name).toBeGreaterThan(2);
        for (const [i, most] of [ROOM_SIZE.width, ROOM_SIZE.height, ROOM_SIZE.depth].entries()) {
          expect(g.at[i]!, g.name).toBeGreaterThanOrEqual(0);
          expect(g.at[i]! + g.u[i]! + g.v[i]!, g.name).toBeLessThanOrEqual(most);
        }
      }
      // The two flanks look opposite ways along the wall.
      expect(before!.facing[0]! * after!.facing[0]! + before!.facing[1]! * after!.facing[1]! + before!.facing[2]! * after!.facing[2]!, drape).toBeCloseTo(-1, 6);
    }
  });

  it('ships sheets baked from the plan the page draws, inside their size', () => {
    expect(LIVING_LIGHT_KEY).toBe(lightKey(ROOM_PLANS.living!));
    expect(LIVING_LIGHT_SIZE).toBeGreaterThanOrEqual(256);
    let bytes = 0;
    for (const layer of Object.values(LIVING_LIGHT)) {
      const file = join(__dirname, '..', 'public', 'world', 'rooms', layer.file);
      expect(existsSync(file), layer.file).toBe(true);
      expect(layer.range).toBeGreaterThan(0);
      bytes += statSync(file).size;
    }
    expect(bytes).toBeLessThanOrEqual(LIGHT_BUDGET);
  });
});
