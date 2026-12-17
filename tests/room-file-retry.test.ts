import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { askRoomFile, buildLivingRoom, ROOM_FILE_WAITS, type RoomFileTimer } from '../src/world/rooms/living';
import { roomSettings } from '../src/world/rooms/roomSettings';
import livingText from '../src/world/rooms/living.ts?raw';

// A file of the room's that fails is asked for again: three asks in all, with a short wait before the second
// and a longer one before the third. Only when the last ask has failed does the room go the way it went before:
// the sheet counted as failed, the material marked failed. No file is read here and no clock runs: the asker and
// the timer are stood in for.

/** An asker that answers only when told, and a timer whose waits run out only when told. */
function standIns() {
  const asks: { come: (file?: string) => void; fail: () => void }[] = [];
  const waits: { ms: number; run: () => void; cleared: boolean; ran: boolean }[] = [];
  const timer: RoomFileTimer = {
    set(run, ms) {
      const wait = { ms, run, cleared: false, ran: false };
      waits.push(wait);
      return wait;
    },
    clear(wait) {
      (wait as { cleared: boolean }).cleared = true;
    },
  };
  const told = { came: [] as string[], failed: 0 };
  let stopped = false;
  const end = askRoomFile<string>(
    (came, failed) => { asks.push({ come: (file = 'the file') => came(file), fail: failed }); },
    (file) => { told.came.push(file); },
    () => { told.failed += 1; },
    () => stopped,
    timer,
  );
  /** Runs a wait out, as the clock would: a wait that was ended before its time never runs. */
  const runOut = (at: number): void => {
    const wait = waits[at]!;
    if (wait.cleared || wait.ran) return;
    wait.ran = true;
    wait.run();
  };
  return { asks, waits, told, end, runOut, stop: () => { stopped = true; } };
}

describe('a file of the room\'s that fails is asked for again', () => {
  it('names its waits once: about half a second, then about one and a half, so three asks in all', () => {
    expect(ROOM_FILE_WAITS).toEqual([500, 1500]);
    expect(Object.isFrozen(ROOM_FILE_WAITS)).toBe(true);
    // The numbers stand in one place in the room's code and nowhere else in it.
    expect(livingText.match(/\[500, 1500\]/g)).toHaveLength(1);
    // The page's own clock is asked in one place: the timer the asks are given by default. Nothing the room
    // draws by reads it (tests/room-living.test.ts holds the surfaces to the app's clock).
    expect(livingText.match(/setTimeout\(/g)).toHaveLength(1);
    expect(livingText.match(/clearTimeout\(/g)).toHaveLength(1);
    expect(livingText.indexOf('setTimeout(')).toBeLessThan(livingText.indexOf('const SURFACE'));
  });

  it('a file that comes at the first ask: one ask, no wait, told once', () => {
    const s = standIns();
    expect(s.asks.length).toBe(1);
    s.asks[0]!.come('first');
    expect(s.told).toEqual({ came: ['first'], failed: 0 });
    expect(s.waits.length).toBe(0);
    expect(s.asks.length).toBe(1);
    // A second answer to the same ask, of either kind, changes nothing; nor does ending it.
    s.asks[0]!.come('again');
    s.asks[0]!.fail();
    s.end();
    expect(s.told).toEqual({ came: ['first'], failed: 0 });
    expect(s.waits.length).toBe(0);
    expect(s.asks.length).toBe(1);
  });

  it('a file that fails once and then comes: two asks, the short wait between, came', () => {
    const s = standIns();
    s.asks[0]!.fail();
    // Nothing is told while the wait runs: the file has neither come nor failed for good.
    expect(s.told).toEqual({ came: [], failed: 0 });
    expect(s.asks.length).toBe(1);
    expect(s.waits.map((w) => w.ms)).toEqual([ROOM_FILE_WAITS[0]]);
    s.runOut(0);
    expect(s.asks.length).toBe(2);
    expect(s.told).toEqual({ came: [], failed: 0 });
    s.asks[1]!.come('second');
    expect(s.told).toEqual({ came: ['second'], failed: 0 });
    expect(s.waits.length).toBe(1);
    // The first ask answering late is not heard.
    s.asks[0]!.come('late');
    expect(s.told).toEqual({ came: ['second'], failed: 0 });
  });

  it('a file that fails twice and comes at the third ask: three asks, both waits, came', () => {
    const s = standIns();
    s.asks[0]!.fail();
    s.runOut(0);
    s.asks[1]!.fail();
    expect(s.waits.map((w) => w.ms)).toEqual([...ROOM_FILE_WAITS]);
    s.runOut(1);
    expect(s.asks.length).toBe(3);
    s.asks[2]!.come('third');
    expect(s.told).toEqual({ came: ['third'], failed: 0 });
  });

  it('a file that fails three times: three asks, failed told once and only after the last', () => {
    const s = standIns();
    s.asks[0]!.fail();
    expect(s.told.failed).toBe(0);
    s.runOut(0);
    s.asks[1]!.fail();
    expect(s.told.failed).toBe(0);
    s.runOut(1);
    expect(s.asks.length).toBe(3);
    s.asks[2]!.fail();
    expect(s.told).toEqual({ came: [], failed: 1 });
    // No fourth ask and no third wait; failing again or ending it tells nothing more.
    expect(s.waits.map((w) => w.ms)).toEqual([...ROOM_FILE_WAITS]);
    s.asks[2]!.fail();
    s.end();
    expect(s.asks.length).toBe(3);
    expect(s.told).toEqual({ came: [], failed: 1 });
  });

  it('the room gone between two asks: the wait is ended, failed is told at once, no further ask', () => {
    const s = standIns();
    s.asks[0]!.fail();
    expect(s.waits.length).toBe(1);
    s.stop();
    s.end();
    expect(s.waits[0]!.cleared).toBe(true);
    expect(s.told).toEqual({ came: [], failed: 1 });
    // The clock's wait was taken back; were it to run all the same it would ask for nothing.
    s.waits[0]!.run();
    expect(s.asks.length).toBe(1);
    expect(s.told).toEqual({ came: [], failed: 1 });
  });

  it('the room gone and the wait left to run out by itself: no further ask, failed told once', () => {
    const s = standIns();
    s.asks[0]!.fail();
    s.stop();
    s.runOut(0);
    expect(s.asks.length).toBe(1);
    expect(s.told).toEqual({ came: [], failed: 1 });
  });

  it('the room gone while an ask is on its way: its answer is still told, and a failure then is the last', () => {
    const gone = standIns();
    gone.stop();
    // Ending does nothing while an ask is out: the ask's own answer ends it, so the count of what is on its
    // way falls once and not twice.
    gone.end();
    expect(gone.told).toEqual({ came: [], failed: 0 });
    gone.asks[0]!.fail();
    expect(gone.told).toEqual({ came: [], failed: 1 });
    expect(gone.waits.length).toBe(0);
    expect(gone.asks.length).toBe(1);
    // A file that comes after the room is gone is handed over all the same, for the room to let go.
    const late = standIns();
    late.stop();
    late.end();
    late.asks[0]!.come('late');
    expect(late.told).toEqual({ came: ['late'], failed: 0 });
  });
});

describe('the living room asks again for a sheet or a file of a material that failed', () => {
  type Page = { __CTB_ROOM_LIGHT?: { pending: number }; __CTB_ROOM_UNIFORMS?: unknown };
  /** A page whose loader answers only when the test says so, and whose clock is in the test's hand. */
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
  const saidAfter = async (wait: Promise<unknown>): Promise<boolean> => {
    let said = false;
    void wait.then(() => { said = true; });
    for (let i = 0; i < 12; i += 1) await Promise.resolve();
    return said;
  };
  const count = (asked: string[], pick: string): number => asked.filter((url) => url.includes(pick)).length;

  // Sixteen files: the four sheets, the stone's two, the boards' two, the leather's two, the rug's one (its
  // colour, since the rug is read from a file), the heap's bark's two, its sawn end's one the spines' one sheet and the
  // hearth stone's one sheet, read at High since Decision (993) point 3 (restated then: fifteen before; Medium
  // and Low ask for fifteen still).
  it('every file at the first ask: sixteen asks, no wait set, the word and the baked light as before', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      await Promise.resolve();
      expect(p.asked.length).toBe(16);
      expect(p.pending()).toBe(16);
      expect(p.answer('.', 'come')).toBe(16);
      expect(vi.getTimerCount()).toBe(0);
      await expect(room.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(uniformOf(room, 'uBaked')).toBe(1);
      expect(uniformOf(room, 'uStoneOn')).toBe(1);
      expect(uniformOf(room, 'uBoardsOn')).toBe(1);
      expect(uniformOf(room, 'uRugOn')).toBe(1);
      expect(uniformOf(room, 'uHideOn')).toBe(1);
      expect(uniformOf(room, 'uBarkOn')).toBe(1);
      expect(uniformOf(room, 'uEndOn')).toBe(1);
      expect(uniformOf(room, 'uSpinesOn')).toBe(1);
      expect(p.pending()).toBe(0);
      expect(p.asked.length).toBe(16);
      room.dispose();
    });
  });

  it('one sheet fails its first ask and comes at the second: asked 4, came 4, the baked light on; what is on its way stays counted meanwhile', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      await Promise.resolve();
      expect(p.answer('fire', 'fail')).toBe(1);
      for (const pick of ['tree', 'lamps', 'window', 'assets/rooms']) p.answer(pick, 'come');
      // The failing sheet is neither come nor failed: the count the picture tools wait on stays up, the room
      // says no word yet and draws by its plain light.
      expect(p.pending()).toBe(1);
      expect(vi.getTimerCount()).toBe(1);
      expect(await saidAfter(room.ready())).toBe(false);
      expect(uniformOf(room, 'uBaked')).toBe(0);
      // Not before its wait has run out is it asked for again.
      await vi.advanceTimersByTimeAsync(ROOM_FILE_WAITS[0]! - 1);
      expect(count(p.asked, 'fire')).toBe(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(count(p.asked, 'fire')).toBe(2);
      expect(p.pending()).toBe(1);
      expect(p.answer('fire', 'come')).toBe(1);
      await expect(room.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(uniformOf(room, 'uBaked')).toBe(1);
      expect(p.pending()).toBe(0);
      expect(p.asked.length).toBe(17);
      expect(vi.getTimerCount()).toBe(0);
      room.dispose();
    });
  });

  it('one sheet fails three asks: counted once as failed, by its last outcome, and the room keeps its plain light', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      await Promise.resolve();
      for (const pick of ['tree', 'lamps', 'fire', 'assets/rooms']) p.answer(pick, 'come');
      p.answer('window', 'fail');
      await vi.advanceTimersByTimeAsync(ROOM_FILE_WAITS[0]!);
      p.answer('window', 'fail');
      expect(await saidAfter(room.ready())).toBe(false);
      expect(p.pending()).toBe(1);
      await vi.advanceTimersByTimeAsync(ROOM_FILE_WAITS[1]! - 1);
      expect(count(p.asked, 'window')).toBe(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(count(p.asked, 'window')).toBe(3);
      p.answer('window', 'fail');
      const word = await room.ready();
      expect(word).toEqual({ asked: 4, came: 3, failed: 1 });
      expect(word.came + word.failed).toBe(word.asked);
      expect(uniformOf(room, 'uBaked')).toBe(0);
      expect(p.pending()).toBe(0);
      expect(vi.getTimerCount()).toBe(0);
      await vi.advanceTimersByTimeAsync(10000);
      expect(count(p.asked, 'window')).toBe(3);
      room.dispose();
    });
  });

  it('the room gone between two asks of a sheet: no further ask, nothing left counted or waiting', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      await Promise.resolve();
      p.answer('fire', 'fail');
      for (const pick of ['tree', 'lamps', 'window', 'assets/rooms']) p.answer(pick, 'come');
      expect(p.pending()).toBe(1);
      expect(vi.getTimerCount()).toBe(1);
      room.dispose();
      // The wait is ended with the room: the sheet on its way is counted as failed, as a room taken down early
      // always counted it, and the tools wait on nothing.
      await expect(room.ready()).resolves.toEqual({ asked: 4, came: 3, failed: 1 });
      expect(vi.getTimerCount()).toBe(0);
      expect(p.pending()).toBe(0);
      await vi.advanceTimersByTimeAsync(10000);
      expect(count(p.asked, 'fire')).toBe(1);
      expect(p.asked.length).toBe(16);
      expect(uniformOf(room, 'uBaked')).toBe(0);
    });
  });

  it('a file of a material fails once and comes: the material is drawn; fails three asks: marked failed and drawn by rule', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      await Promise.resolve();
      p.answer('world/rooms', 'come');
      p.answer('stone-colour', 'come');
      p.answer('stone-form', 'fail');
      p.answer('boards-colour', 'fail');
      p.answer('boards-form', 'come');
      p.answer('rug-colour', 'come');
      p.answer('leather', 'come');
      p.answer('bark', 'come');
      p.answer('logend', 'come');
      p.answer('spines', 'come');
      p.answer('flag', 'come');
      // The sheets all came, yet ready() waits for the materials too, and two files are still counted.
      expect(await saidAfter(room.ready())).toBe(false);
      expect(p.pending()).toBe(2);
      expect(uniformOf(room, 'uStoneOn')).toBe(0);
      await vi.advanceTimersByTimeAsync(ROOM_FILE_WAITS[0]!);
      expect(count(p.asked, 'stone-form')).toBe(2);
      expect(count(p.asked, 'boards-colour')).toBe(2);
      // A file that came is not asked for again.
      expect(count(p.asked, 'stone-colour')).toBe(1);
      expect(count(p.asked, 'boards-form')).toBe(1);
      p.answer('stone-form', 'come');
      expect(uniformOf(room, 'uStoneOn')).toBe(1);
      p.answer('boards-colour', 'fail');
      await vi.advanceTimersByTimeAsync(ROOM_FILE_WAITS[1]!);
      expect(count(p.asked, 'boards-colour')).toBe(3);
      expect(await saidAfter(room.ready())).toBe(false);
      p.answer('boards-colour', 'fail');
      await expect(room.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(uniformOf(room, 'uBaked')).toBe(1);
      expect(uniformOf(room, 'uStoneOn')).toBe(1);
      expect(uniformOf(room, 'uBoardsOn')).toBe(0);
      expect(p.pending()).toBe(0);
      // The boards' file that came was let go with the set that failed, and no fourth ask goes out.
      expect(p.let()).toBe(1);
      expect(vi.getTimerCount()).toBe(0);
      await vi.advanceTimersByTimeAsync(10000);
      expect(count(p.asked, 'boards-colour')).toBe(3);
      expect(p.asked.length).toBe(16 + 3);
      room.dispose();
    });
  });

  it('the heap\'s measured wood: the bark is drawn with both its files and the sawn end with its one; a file that fails three asks leaves that face drawn by rule', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      await Promise.resolve();
      // The bark asks for its colour and its form, the sawn end for its colour alone, each once.
      expect(count(p.asked, 'living-bark-colour')).toBe(1);
      expect(count(p.asked, 'living-bark-form')).toBe(1);
      expect(count(p.asked, 'living-logend-colour')).toBe(1);
      expect(count(p.asked, 'living-logend-form')).toBe(0);
      for (const pick of ['world/rooms', 'stone', 'boards', 'rug', 'leather', 'spines', 'flag']) p.answer(pick, 'come');
      p.answer('bark-colour', 'come');
      // With one of its two files still on its way the bark is not drawn from the scan.
      expect(uniformOf(room, 'uBarkOn')).toBe(0);
      p.answer('bark-form', 'fail');
      p.answer('logend', 'fail');
      expect(p.pending()).toBe(2);
      await vi.advanceTimersByTimeAsync(ROOM_FILE_WAITS[0]!);
      expect(count(p.asked, 'bark-form')).toBe(2);
      expect(count(p.asked, 'logend')).toBe(2);
      // The bark's form comes at the second ask: the bark is drawn. The end's file fails all three.
      p.answer('bark-form', 'come');
      expect(uniformOf(room, 'uBarkOn')).toBe(1);
      p.answer('logend', 'fail');
      await vi.advanceTimersByTimeAsync(ROOM_FILE_WAITS[1]!);
      expect(count(p.asked, 'logend')).toBe(3);
      expect(await saidAfter(room.ready())).toBe(false);
      p.answer('logend', 'fail');
      await expect(room.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      // The sawn ends stay drawn by rule, the bark by its scan, and nothing waits.
      expect(uniformOf(room, 'uEndOn')).toBe(0);
      expect(uniformOf(room, 'uBarkOn')).toBe(1);
      expect(uniformOf(room, 'uHideOn')).toBe(1);
      expect(p.pending()).toBe(0);
      expect(vi.getTimerCount()).toBe(0);
      expect(p.asked.length).toBe(16 + 1 + 2);
      room.dispose();
    });
  });

  it('a material\'s turn dropped between two asks: no further ask of that turn, and the new turn is asked afresh', async () => {
    // The materials' turns alone: the smaller light sheets of low are set off for this test's length, so a change
    // of level asks for the materials' files and no sheet. The sheets' own turns: tests/room-light-small.test.ts.
    const sheetsSet = roomSettings.living.baked as { sheetAtLow: number };
    const sheetsWas = sheetsSet.sheetAtLow;
    sheetsSet.sheetAtLow = 0;
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      room.setQuality('high');
      await Promise.resolve();
      p.answer('world/rooms', 'come');
      const high = p.asked.filter((url) => url.startsWith('./assets/rooms/'));
      expect(high.length).toBe(12);
      p.answer('stone-form', 'fail');
      p.answer('stone-colour', 'come');
      p.answer('boards', 'come');
      p.answer('rug', 'come');
      p.answer('leather', 'come');
      p.answer('bark', 'come');
      p.answer('logend', 'come');
      p.answer('spines', 'come');
      p.answer('flag', 'come');
      expect(p.pending()).toBe(1);
      expect(vi.getTimerCount()).toBe(1);
      // The level changes while the stone's form waits to be asked again: that turn is dropped, its wait ended,
      // its file that came let go, and the other size asked for.
      const before = p.asked.length;
      room.setQuality('low');
      expect(vi.getTimerCount()).toBe(0);
      expect(p.let()).toBe(1);
      const low = p.asked.slice(before);
      expect(low.length).toBe(11);
      expect(low.every((url) => url.startsWith('./assets/rooms/') && !high.includes(url))).toBe(true);
      expect(p.pending()).toBe(11);
      await vi.advanceTimersByTimeAsync(10000);
      expect(p.asked.length).toBe(before + 11);
      p.answer('assets/rooms', 'come');
      await expect(room.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(uniformOf(room, 'uStoneOn')).toBe(1);
      expect(p.pending()).toBe(0);
      // The room gone while a file of a material waits: no further ask.
      room.setQuality('high');
      const again = p.asked.length;
      p.answer('boards-form', 'fail');
      expect(vi.getTimerCount()).toBe(1);
      room.dispose();
      expect(vi.getTimerCount()).toBe(0);
      p.answer('assets/rooms', 'come');
      expect(p.pending()).toBe(0);
      await vi.advanceTimersByTimeAsync(10000);
      expect(p.asked.length).toBe(again);
    }).finally(() => { sheetsSet.sheetAtLow = sheetsWas; });
  });
});
