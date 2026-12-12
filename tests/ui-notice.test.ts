// The short notice ("Link copied") stands for its time counted from the frame that drew it (Phase 4, item b). On the
// build machine a frame at 1920 by 1080 can take longer than 3.2 s: a clock started at the press took the notice
// away before it was drawn. No browser: a stand-in clock whose frames and waits are run by hand.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NOTICE_FRAMES, NOTICE_LINK_MS, NOTICE_MS, standThenGo, type NoticeClock } from '../src/ui/notice';

function clock() {
  let id = 0;
  let now = 0;
  const frames = new Map<number, () => void>();
  const waits = new Map<number, { at: number; run: () => void }>();
  const c: NoticeClock = {
    frame: (run) => {
      id += 1;
      frames.set(id, run);
      return id;
    },
    dropFrame: (n) => void frames.delete(n),
    later: (run, ms) => {
      id += 1;
      waits.set(id, { at: now + ms, run });
      return id;
    },
    dropLater: (n) => void waits.delete(n),
  };
  return {
    c,
    /** The page's clock goes on by this much with no frame drawn: a wait whose time has come runs. */
    pass(ms: number): void {
      now += ms;
      for (const [n, w] of [...waits]) {
        if (w.at <= now) {
          waits.delete(n);
          w.run();
        }
      }
    },
    /** One frame begins: every callback asked for before it runs. */
    draw(): void {
      const due = [...frames];
      frames.clear();
      for (const [, run] of due) run();
    },
    waiting: () => ({ frames: frames.size, waits: waits.size }),
  };
}

describe('how long the short notice stands', () => {
  it('stands 3.2 s, and 12 s with a link to copy by hand', () => {
    expect(NOTICE_MS).toBe(3200);
    expect(NOTICE_LINK_MS).toBe(12000);
    expect(NOTICE_FRAMES).toBe(2);
  });

  it('does not go while no frame has drawn it, however long that takes', () => {
    const k = clock();
    let gone = 0;
    standThenGo(k.c, NOTICE_MS, () => (gone += 1));
    k.pass(60000);
    expect(gone).toBe(0);
    expect(k.waiting()).toEqual({ frames: 1, waits: 0 });
    // The first frame begins before the notice is drawn: its time still does not count.
    k.draw();
    k.pass(60000);
    expect(gone).toBe(0);
    expect(k.waiting()).toEqual({ frames: 1, waits: 0 });
  });

  it('stands its whole time after the frame that drew it, then goes once', () => {
    const k = clock();
    let gone = 0;
    standThenGo(k.c, NOTICE_MS, () => (gone += 1));
    k.draw();
    k.pass(5000);
    k.draw();
    expect(k.waiting()).toEqual({ frames: 0, waits: 1 });
    k.pass(NOTICE_MS - 1);
    expect(gone).toBe(0);
    k.pass(1);
    expect(gone).toBe(1);
    k.draw();
    k.pass(60000);
    expect(gone).toBe(1);
    expect(k.waiting()).toEqual({ frames: 0, waits: 0 });
  });

  it('is called off whole by the next notice, before a frame and after one', () => {
    for (const drawn of [0, 1, 2]) {
      const k = clock();
      let gone = 0;
      const off = standThenGo(k.c, NOTICE_MS, () => (gone += 1));
      for (let i = 0; i < drawn; i++) k.draw();
      off();
      expect(k.waiting()).toEqual({ frames: 0, waits: 0 });
      k.draw();
      k.draw();
      k.pass(60000);
      expect(gone).toBe(0);
      // Called off twice does no harm.
      off();
    }
  });

  it('is the one way the page takes its notice away', () => {
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    const from = mount.indexOf('function say(text: string, link = \'\'): void {');
    expect(from).toBeGreaterThan(0);
    const say = mount.slice(from, mount.indexOf('\n  }\n', from));
    expect(say).toContain('noticeOff();');
    expect(say).toContain("noticeOff = standThenGo(noticeClock, link ? NOTICE_LINK_MS : NOTICE_MS, () => toast.classList.remove('show'));");
    expect(say).not.toContain('setTimeout');
    // The page's clock is the browser's own frame and its own wait.
    expect(mount).toMatch(/frame: \(run\) => requestAnimationFrame\(run\)/);
    expect(mount).toMatch(/later: \(run, ms\) => window\.setTimeout\(run, ms\)/);
    expect(mount).not.toContain('toastTimer');
  });
});
