import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { roomPlan } from '../src/world/rooms/plan';
import { bakedLight, bakedLightSmall, buildLivingRoom, ROOM_FILE_WAITS } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';
import { LIVING_LIGHT, LIVING_LIGHT_KEY, LIVING_LIGHT_SIZE } from '../src/world/rooms/livingLight';
import { LIVING_LIGHT_NEAR, LIVING_LIGHT_NEAR_KEY, LIVING_LIGHT_NEAR_SIZE } from '../src/world/rooms/livingLightNear';
import { LIVING_LIGHT_SMALL, LIVING_LIGHT_SMALL_KEY, LIVING_LIGHT_SMALL_SIZE } from '../src/world/rooms/livingLightSmall';
import { LIVING_LIGHT_NEARSMALL, LIVING_LIGHT_NEARSMALL_KEY, LIVING_LIGHT_NEARSMALL_SIZE } from '../src/world/rooms/livingLightNearSmall';

// At low the room reads a smaller copy of its light sheets (Decision (826)): the same bake packed at half the
// side, a quarter of the memory a card holds for them. High and medium, and so the film, read the full sheets.

const NAMES = ['fire', 'tree', 'lamps', 'window'] as const;
/** The side of a PNG, read from its header. */
const sideOf = (file: string): [number, number] => {
  const bytes = readFileSync(`public/world/rooms/${file}`);
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
};

describe('the smaller copies of the light sheets', () => {
  it('are of the very plans the full sets were baked from, at half the side', () => {
    expect(LIVING_LIGHT_SMALL_KEY).toBe(LIVING_LIGHT_KEY);
    expect(LIVING_LIGHT_NEARSMALL_KEY).toBe(LIVING_LIGHT_NEAR_KEY);
    expect(LIVING_LIGHT_SIZE).toBe(1024);
    expect(LIVING_LIGHT_NEAR_SIZE).toBe(1024);
    expect(LIVING_LIGHT_SMALL_SIZE).toBe(512);
    expect(LIVING_LIGHT_NEARSMALL_SIZE).toBe(512);
    expect(roomSettings.living.baked.sheetAtLow).toBe(512);
  });

  it('lie in the page\'s folder at 512 a side, beside the full ones at 1024', () => {
    for (const name of NAMES) {
      expect(sideOf(LIVING_LIGHT[name].file)).toEqual([1024, 1024]);
      expect(sideOf(LIVING_LIGHT_NEAR[name].file)).toEqual([1024, 1024]);
      expect(sideOf(LIVING_LIGHT_SMALL[name].file)).toEqual([512, 512]);
      expect(sideOf(LIVING_LIGHT_NEARSMALL[name].file)).toEqual([512, 512]);
    }
  });

  it('stand for the same light: each range within one part in a hundred of the full sheet\'s', () => {
    for (const name of NAMES) {
      expect(Math.abs(LIVING_LIGHT_SMALL[name].range / LIVING_LIGHT[name].range - 1)).toBeLessThan(0.01);
      expect(Math.abs(LIVING_LIGHT_NEARSMALL[name].range / LIVING_LIGHT_NEAR[name].range - 1)).toBeLessThan(0.01);
    }
  });

  it('are the room\'s smaller set: the second set\'s with the window nearer the tree, the first\'s with the word off', () => {
    const near = roomSettings.living.windowNearer as { on: boolean };
    const was = near.on;
    try {
      near.on = true;
      expect(bakedLight(roomPlan('living')).files).toBe(LIVING_LIGHT_NEAR);
      expect(bakedLightSmall()).toBe(LIVING_LIGHT_NEARSMALL);
      near.on = false;
      expect(bakedLight(roomPlan('living')).files).toBe(LIVING_LIGHT);
      expect(bakedLightSmall()).toBe(LIVING_LIGHT_SMALL);
    } finally {
      near.on = was;
    }
  });

  it('are not read where the settings name no smaller side', () => {
    const baked = roomSettings.living.baked as { sheetAtLow: number };
    const was = baked.sheetAtLow;
    try {
      baked.sheetAtLow = 0;
      expect(bakedLightSmall()).toBeNull();
    } finally {
      baked.sheetAtLow = was;
    }
  });
});

describe('the living room reads the smaller sheets at low', () => {
  type Page = { __CTB_ROOM_LIGHT?: { pending: number }; __CTB_ROOM_UNIFORMS?: unknown };
  const onPage = async (run: (page: {
    asked: string[];
    answer: (pick: string, how: 'come' | 'fail') => number;
    pending: () => number;
    let: () => number;
  }) => Promise<void>): Promise<void> => {
    const page = globalThis as Page;
    const asked: string[] = [];
    let letGo = 0;
    const late: { url: string; come: () => void; fail: () => void }[] = [];
    vi.stubGlobal('document', {});
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const load = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((url, onLoad, _onProgress, onError) => {
      asked.push(url);
      const sheet = new THREE.Texture() as THREE.Texture<HTMLImageElement>;
      sheet.name = url;
      sheet.addEventListener('dispose', () => { letGo += 1; });
      late.push({ url, come: () => onLoad?.(sheet), fail: () => onError?.(new Error(`no such file: ${url}`)) });
      return sheet;
    });
    try {
      await run({
        asked,
        answer: (pick, how) => {
          const mine = late.filter((e) => e.url.includes(pick));
          for (const e of mine) late.splice(late.indexOf(e), 1);
          for (const e of mine) e[how]();
          return mine.length;
        },
        pending: () => page.__CTB_ROOM_LIGHT?.pending ?? 0,
        let: () => letGo,
      });
    } finally {
      vi.useRealTimers();
      load.mockRestore();
      vi.unstubAllGlobals();
      delete page.__CTB_ROOM_LIGHT;
      delete page.__CTB_ROOM_UNIFORMS;
    }
    expect(typeof document).toBe('undefined');
  };
  const uniformOf = (room: ReturnType<typeof buildLivingRoom>, name: string): unknown =>
    ((room.group.getObjectByName('floor (stand-in)')!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms[name]!.value;
  const sheetOf = (room: ReturnType<typeof buildLivingRoom>, name: string): string => (uniformOf(room, name) as THREE.Texture).name;
  const rangeOf = (room: ReturnType<typeof buildLivingRoom>): number[] => (uniformOf(room, 'uSheetRange') as THREE.Vector4).toArray();
  const ranges = (files: Record<(typeof NAMES)[number], { range: number }>): number[] => NAMES.map((name) => files[name].range);
  const sheets = (asked: string[]): string[] => asked.filter((url) => url.includes('living-light'));
  const full = bakedLight(roomPlan('living')).files;
  const small = bakedLightSmall()!;

  it('the pending count stands at once, before any file is asked for, and the asks go out one step on', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      expect(p.asked.length).toBe(0);
      expect(p.pending()).toBe(4);
      await Promise.resolve();
      // Restated when the hearth stone's sheet went on by default at High (Decision (993) point 3): no level told
      // and High ask for sixteen files, the fifteen of before and that one; Medium and Low ask for fifteen.
      expect(p.asked.length).toBe(16);
      expect(p.pending()).toBe(16);
      room.dispose();
      p.answer('.', 'come');
      expect(p.pending()).toBe(0);
    });
  });

  it('a room taken down before its sheets were asked for leaves nothing counted and asks for nothing', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      room.dispose();
      await Promise.resolve();
      expect(p.asked.length).toBe(0);
      expect(p.pending()).toBe(0);
      await expect(room.ready()).resolves.toEqual({ asked: 4, came: 0, failed: 4 });
    });
  });

  it('no level told, high and medium: the four full sheets and their ranges', async () => {
    for (const level of [null, 'high', 'medium'] as const) {
      await onPage(async (p) => {
        const room = buildLivingRoom(roomPlan('living'));
        if (level) room.setQuality(level);
        await Promise.resolve();
        expect(sheets(p.asked).sort()).toEqual(NAMES.map((name) => `./world/rooms/${full[name].file}`).sort());
        expect(p.answer('.', 'come')).toBe(level === 'medium' ? 15 : 16);
        await expect(room.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
        expect(uniformOf(room, 'uBaked')).toBe(1);
        expect(rangeOf(room)).toEqual(ranges(full));
        room.dispose();
      });
    }
  });

  it('low told right after building: the four smaller sheets and their own ranges, and no full sheet asked for', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      room.setQuality('low');
      await Promise.resolve();
      expect(sheets(p.asked).sort()).toEqual(NAMES.map((name) => `./world/rooms/${small[name].file}`).sort());
      expect(p.asked.length).toBe(15);
      expect(p.answer('.', 'come')).toBe(15);
      await expect(room.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(uniformOf(room, 'uBaked')).toBe(1);
      expect(sheetOf(room, 'uSheetFire')).toContain(small.fire.file);
      expect(rangeOf(room)).toEqual(ranges(small));
      expect(p.pending()).toBe(0);
      room.dispose();
    });
  });

  it('a level that goes to low later: the full set stays drawn until all four smaller ones are there, then they swap and the old are let go', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      room.setQuality('high');
      await Promise.resolve();
      expect(p.answer('.', 'come')).toBe(16);
      await room.ready();
      const before = p.asked.length;
      room.setQuality('low');
      expect(sheets(p.asked.slice(before)).sort()).toEqual(NAMES.map((name) => `./world/rooms/${small[name].file}`).sort());
      expect(p.answer(small.fire.file, 'come')).toBe(1);
      expect(p.answer(small.tree.file, 'come')).toBe(1);
      expect(p.answer(small.lamps.file, 'come')).toBe(1);
      expect(sheetOf(room, 'uSheetFire')).toContain(full.fire.file);
      expect(rangeOf(room)).toEqual(ranges(full));
      expect(uniformOf(room, 'uBaked')).toBe(1);
      const let0 = p.let();
      p.answer('.', 'come');
      await room.ready();
      for (const [uniform, name] of [['uSheetFire', 'fire'], ['uSheetTree', 'tree'], ['uSheetLamps', 'lamps'], ['uSheetWindow', 'window']] as const) {
        expect(sheetOf(room, uniform)).toContain(small[name].file);
      }
      expect(rangeOf(room)).toEqual(ranges(small));
      expect(uniformOf(room, 'uBaked')).toBe(1);
      // The four full sheets are among what was let go.
      expect(p.let() - let0).toBeGreaterThanOrEqual(4);
      expect(p.pending()).toBe(0);
      // And back: the full set is asked for anew and swapped in.
      const again = p.asked.length;
      room.setQuality('medium');
      expect(sheets(p.asked.slice(again)).sort()).toEqual(NAMES.map((name) => `./world/rooms/${full[name].file}`).sort());
      p.answer('.', 'come');
      await room.ready();
      expect(sheetOf(room, 'uSheetWindow')).toContain(full.window.file);
      expect(rangeOf(room)).toEqual(ranges(full));
      expect(p.pending()).toBe(0);
      room.dispose();
    });
  });

  it('a smaller sheet that fails its three asks: the full set stays drawn, and that set is not asked for again', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      room.setQuality('medium');
      await Promise.resolve();
      p.answer('.', 'come');
      await room.ready();
      room.setQuality('low');
      expect(p.answer(small.tree.file, 'fail')).toBe(1);
      p.answer('.', 'come');
      await vi.advanceTimersByTimeAsync(ROOM_FILE_WAITS[0]!);
      expect(p.answer(small.tree.file, 'fail')).toBe(1);
      await vi.advanceTimersByTimeAsync(ROOM_FILE_WAITS[1]!);
      expect(p.answer(small.tree.file, 'fail')).toBe(1);
      await room.ready();
      expect(sheetOf(room, 'uSheetTree')).toContain(full.tree.file);
      expect(rangeOf(room)).toEqual(ranges(full));
      expect(uniformOf(room, 'uBaked')).toBe(1);
      expect(p.pending()).toBe(0);
      const before = p.asked.length;
      room.setQuality('medium');
      room.setQuality('low');
      expect(sheets(p.asked.slice(before))).toEqual([]);
      room.dispose();
    });
  });

  it('a change taken back before the four came: they are let go as they come and the set in hand stays', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      room.setQuality('high');
      await Promise.resolve();
      p.answer('.', 'come');
      await room.ready();
      room.setQuality('low');
      expect(p.answer(small.fire.file, 'come')).toBe(1);
      room.setQuality('high');
      const let0 = p.let();
      expect(p.answer('living-light', 'come')).toBe(3);
      // All four: the three that came after the change was taken back, and the one that had come before it.
      expect(p.let() - let0).toBe(4);
      p.answer('.', 'come');
      await room.ready();
      expect(sheetOf(room, 'uSheetFire')).toContain(full.fire.file);
      expect(rangeOf(room)).toEqual(ranges(full));
      expect(p.pending()).toBe(0);
      room.dispose();
    });
  });

  it('low told while the full sheets were on their way: they come, then the smaller set is asked for and ready waits for it', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      await Promise.resolve();
      room.setQuality('low');
      expect(sheets(p.asked).length).toBe(4);
      p.answer('.', 'come');
      expect(sheets(p.asked).length).toBe(8);
      let said = false;
      void room.ready().then(() => { said = true; });
      for (let i = 0; i < 12; i += 1) await Promise.resolve();
      expect(said).toBe(false);
      p.answer('.', 'come');
      await room.ready();
      expect(sheetOf(room, 'uSheetLamps')).toContain(small.lamps.file);
      expect(rangeOf(room)).toEqual(ranges(small));
      room.dispose();
    });
  });
});
