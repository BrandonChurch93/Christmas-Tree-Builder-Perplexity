import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { roomPlan } from '../src/world/rooms/plan';
import { buildLivingRoom, roomLoads, ROOM_FILE_WAITS, ROOM_LOADING_EVENT, type RoomLoading } from '../src/world/rooms/living';

// The room tells the page of its loads (Decision (820)): an event on window named ctb:room-loading, whose detail
// holds two whole numbers, done and of. Once when the loads start, with done 0, and once more as each file
// settles, come or failed. No file is read here: the loader and the window are stood in for.

describe('the count of the room\'s loads', () => {
  const heard = (): { said: RoomLoading[]; loads: ReturnType<typeof roomLoads> } => {
    const said: RoomLoading[] = [];
    return { said, loads: roomLoads((word) => { said.push(word); }) };
  };

  it('tells done 0 once at the start and then one higher for each file, with of the same throughout', () => {
    const { said, loads } = heard();
    loads.add(4);
    loads.add(2);
    loads.add(1);
    expect(said).toEqual([]);
    loads.begin();
    expect(said).toEqual([{ done: 0, of: 7 }]);
    for (let i = 0; i < 7; i += 1) loads.settle();
    expect(said.map((w) => w.done)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(said.every((w) => w.of === 7)).toBe(true);
    expect(said.every((w) => Number.isInteger(w.done) && Number.isInteger(w.of) && Object.isFrozen(w))).toBe(true);
  });

  it('does not change of after the first word, and never tells more done than of', () => {
    const { said, loads } = heard();
    loads.add(3);
    loads.begin();
    loads.add(5);
    loads.begin();
    for (let i = 0; i < 6; i += 1) loads.settle();
    expect(said).toEqual([{ done: 0, of: 3 }, { done: 1, of: 3 }, { done: 2, of: 3 }, { done: 3, of: 3 }]);
  });

  it('a file that settles before the start is told right after the first word, not before it', () => {
    const { said, loads } = heard();
    loads.add(4);
    loads.settle();
    loads.settle();
    expect(said).toEqual([]);
    loads.begin();
    expect(said).toEqual([{ done: 0, of: 4 }, { done: 1, of: 4 }, { done: 2, of: 4 }]);
  });

  it('tells nothing once the room is gone, and nothing at all where no file is waited for', () => {
    const gone = heard();
    gone.loads.add(4);
    gone.loads.begin();
    gone.loads.settle();
    gone.loads.end();
    gone.loads.settle();
    expect(gone.said).toEqual([{ done: 0, of: 4 }, { done: 1, of: 4 }]);
    const early = heard();
    early.loads.add(4);
    early.loads.end();
    early.loads.begin();
    early.loads.settle();
    expect(early.said).toEqual([]);
    const none = heard();
    none.loads.begin();
    none.loads.settle();
    expect(none.said).toEqual([]);
  });

  it('where there is no window, telling is no fault', () => {
    expect(typeof window).toBe('undefined');
    const loads = roomLoads();
    loads.add(2);
    expect(() => { loads.begin(); loads.settle(); loads.settle(); }).not.toThrow();
  });
});

describe('the living room tells the page of its loads', () => {
  type Page = { __CTB_ROOM_LIGHT?: { pending: number }; __CTB_ROOM_UNIFORMS?: unknown };
  /** A page with a window that keeps what it was sent, and a loader that answers only when the test says so. */
  const onPage = async (run: (page: {
    asked: string[];
    sent: { type: string; detail: RoomLoading }[];
    answer: (pick: string, how: 'come' | 'fail') => number;
  }) => Promise<void>, withWindow = true): Promise<void> => {
    const page = globalThis as Page;
    const asked: string[] = [];
    const sent: { type: string; detail: RoomLoading }[] = [];
    const late: { url: string; come: () => void; fail: () => void }[] = [];
    vi.stubGlobal('document', {});
    if (withWindow) {
      vi.stubGlobal('CustomEvent', class { type: string; detail: unknown; constructor(type: string, init?: { detail?: unknown }) { this.type = type; this.detail = init?.detail; } });
      vi.stubGlobal('window', { dispatchEvent: (e: { type: string; detail: RoomLoading }) => { sent.push({ type: e.type, detail: e.detail }); return true; } });
    }
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const load = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((url, onLoad, _onProgress, onError) => {
      asked.push(url);
      const sheet = new THREE.Texture() as THREE.Texture<HTMLImageElement>;
      late.push({ url, come: () => onLoad?.(sheet), fail: () => onError?.(new Error(`no such file: ${url}`)) });
      return sheet;
    });
    try {
      await run({
        asked,
        sent,
        answer: (pick, how) => {
          const mine = late.filter((e) => e.url.includes(pick));
          for (const e of mine) late.splice(late.indexOf(e), 1);
          for (const e of mine) e[how]();
          return mine.length;
        },
      });
    } finally {
      vi.useRealTimers();
      load.mockRestore();
      vi.unstubAllGlobals();
      delete page.__CTB_ROOM_LIGHT;
      delete page.__CTB_ROOM_UNIFORMS;
    }
    expect(typeof document).toBe('undefined');
    expect(typeof window).toBe('undefined');
  };
  const dones = (sent: { detail: RoomLoading }[]): number[] => sent.map((e) => e.detail.done);

  it('names the event once, as the interface listens for it', () => {
    expect(ROOM_LOADING_EVENT).toBe('ctb:room-loading');
  });

  // Sixteen files where no level is told and at High, as tests/room-file-retry.test.ts counts them: the four
  // sheets, the stone's two, the boards' two, the leather's two, the rug's one, the bark's two, the sawn end's
  // one, the spines' one and the hearth stone's one sheet, read at High since Decision (993) point 3 (restated
  // then: fifteen before). Medium and Low ask for fifteen still.
  it('says 0 of 16 when every file is asked for, then one more as each comes, and ready says what it said before', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      expect(p.sent).toEqual([]);
      await Promise.resolve();
      expect(p.asked.length).toBe(16);
      expect(p.sent).toEqual([{ type: 'ctb:room-loading', detail: { done: 0, of: 16 } }]);
      expect(p.answer('living-light', 'come')).toBe(4);
      expect(dones(p.sent)).toEqual([0, 1, 2, 3, 4]);
      expect(p.answer('living-stone', 'come')).toBe(2);
      expect(dones(p.sent)).toEqual([0, 1, 2, 3, 4, 5, 6]);
      expect(p.answer('.', 'come')).toBe(10);
      expect(dones(p.sent)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
      expect(p.sent.every((e) => e.type === 'ctb:room-loading' && e.detail.of === 16 && Object.keys(e.detail).sort().join() === 'done,of')).toBe(true);
      await expect(room.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(p.sent.length).toBe(17);
      room.dispose();
    });
  });

  it('a file that fails counts as done, once, when its last ask has failed: the count still ends at 16 of 16', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      await Promise.resolve();
      expect(p.answer('-fire.png', 'fail')).toBe(1);
      expect(p.answer('living-bark-form', 'fail')).toBe(1);
      // Asked for again after the wait: not yet settled, so not yet told.
      expect(dones(p.sent)).toEqual([0]);
      expect(p.answer('.', 'come')).toBe(14);
      expect(dones(p.sent).at(-1)).toBe(14);
      await vi.advanceTimersByTimeAsync(ROOM_FILE_WAITS[0]!);
      expect(p.answer('.', 'fail')).toBe(2);
      expect(dones(p.sent).at(-1)).toBe(14);
      await vi.advanceTimersByTimeAsync(ROOM_FILE_WAITS[1]!);
      expect(p.answer('-fire.png', 'fail')).toBe(1);
      expect(dones(p.sent).at(-1)).toBe(15);
      expect(p.answer('living-bark-form', 'come')).toBe(1);
      expect(dones(p.sent)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
      expect(p.sent.every((e) => e.detail.of === 16)).toBe(true);
      await expect(room.ready()).resolves.toEqual({ asked: 4, came: 3, failed: 1 });
      expect(p.asked.length).toBe(16 + 2 + 2);
      room.dispose();
    });
  });

  it('a level told right after building: the files of that level are the ones counted, 15 at Low', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      room.setQuality('low');
      await Promise.resolve();
      expect(p.asked.length).toBe(15);
      expect(p.asked.some((url) => url.includes('living-bark-colour-512'))).toBe(true);
      expect(p.sent).toEqual([{ type: 'ctb:room-loading', detail: { done: 0, of: 15 } }]);
      expect(p.answer('.', 'come')).toBe(15);
      expect(dones(p.sent).at(-1)).toBe(15);
      room.dispose();
    });
  });

  it('a level changed later asks for other files and tells nothing of them: of stays 16 and done ends at 16', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      room.setQuality('high');
      await Promise.resolve();
      expect(p.answer('living-light', 'come')).toBe(4);
      room.setQuality('low');
      const more = p.asked.length - 16;
      expect(more).toBeGreaterThan(0);
      // The first asks still answer, each once; the later ones are not in the count.
      expect(p.answer('.', 'come')).toBe(12 + more);
      expect(dones(p.sent)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
      expect(p.sent.every((e) => e.detail.of === 16)).toBe(true);
      await room.ready();
      expect(p.sent.length).toBe(17);
      room.dispose();
    });
  });

  it('a room taken down tells nothing more, though its files still answer', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      await Promise.resolve();
      expect(p.answer('-tree.png', 'come')).toBe(1);
      expect(dones(p.sent)).toEqual([0, 1]);
      room.dispose();
      p.answer('.', 'come');
      await vi.advanceTimersByTimeAsync(10000);
      expect(dones(p.sent)).toEqual([0, 1]);
    });
  });

  it('a page with a document and no window: the room loads as before and tells nothing', async () => {
    await onPage(async (p) => {
      const room = buildLivingRoom(roomPlan('living'));
      await Promise.resolve();
      expect(p.answer('.', 'come')).toBe(16);
      await expect(room.ready()).resolves.toEqual({ asked: 4, came: 4, failed: 0 });
      expect(p.sent).toEqual([]);
      room.dispose();
    }, false);
  });

  it('in Node, with no document: no file is asked for and nothing is told', async () => {
    const sent: unknown[] = [];
    vi.stubGlobal('window', { dispatchEvent: (e: unknown) => { sent.push(e); return true; } });
    try {
      const room = buildLivingRoom(roomPlan('living'));
      await room.ready();
      expect(sent).toEqual([]);
      room.dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
