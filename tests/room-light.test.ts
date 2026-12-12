// The living room's baked light: the sheet's layout holds every piece apart, and the sheets that ship were baked
// from the plan the page draws and stay inside the size the lead gave them.
import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOM_PLANS } from '../src/world/rooms/plan';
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
