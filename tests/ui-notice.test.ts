// The short notice ("Link copied") stands for its time counted from the frame that drew it (Phase 4, item b). On the
// build machine a frame at 1920 by 1080 can take longer than 3.2 s: a clock started at the press took the notice
// away before it was drawn. No browser: a stand-in clock whose frames and waits are run by hand.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NOTICE_FRAMES, NOTICE_LINK_MS, NOTICE_MS, standThenGo, type NoticeClock } from '../src/ui/notice';
import { NOTICE_WAIT_MS } from '../src/ui/notice';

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

// A notice that two frames did not draw. In a browser that is behind, the notice's fade may be held back long after
// the two frames, and its time then ran out on a notice nobody saw (the mouse's "No branch right here" line at 1024
// by 768 and 1280 by 720 on the build machine's software card). So when the time is up the clock is asked whether
// the notice reads drawn. A machine that keeps up answers yes, and nothing about its notice changes.

/** The stand-in clock with the page's answer added, and every asking of the clock counted. */
function asked(reads: () => boolean) {
  const k = clock();
  const n = { frame: 0, later: [] as number[], drawn: 0 };
  const c: NoticeClock = {
    frame: (run) => {
      n.frame += 1;
      return k.c.frame(run);
    },
    dropFrame: (id) => k.c.dropFrame(id),
    later: (run, ms) => {
      n.later.push(ms);
      return k.c.later(run, ms);
    },
    dropLater: (id) => k.c.dropLater(id),
    drawn: () => {
      n.drawn += 1;
      return reads();
    },
  };
  return { ...k, c, n };
}

describe('a notice that is not drawn when its time is up', () => {
  it('goes in the very call that took it away before, where it reads drawn: a machine that keeps up', () => {
    for (const ms of [NOTICE_MS, NOTICE_LINK_MS]) {
      const k = asked(() => true);
      let gone = 0;
      standThenGo(k.c, ms, () => (gone += 1));
      k.draw();
      k.draw();
      // Not asked before the time is up: no style is read while the notice stands.
      k.pass(ms - 1);
      expect(k.n.drawn).toBe(0);
      expect(gone).toBe(0);
      k.pass(1);
      expect(gone).toBe(1);
      // The clock was asked for the two frames and the one wait it was asked for before, and for nothing more.
      expect(k.n).toEqual({ frame: NOTICE_FRAMES, later: [ms], drawn: 1 });
      expect(k.waiting()).toEqual({ frames: 0, waits: 0 });
      k.draw();
      k.pass(60000);
      expect(gone).toBe(1);
      expect(k.n).toEqual({ frame: NOTICE_FRAMES, later: [ms], drawn: 1 });
    }
  });

  it('stays where it does not read drawn, and stands its whole time from the frame at which it first does', () => {
    // Drawn 2 s late, and drawn 14 s late: the second goes after the bound's time, for the bound was called off.
    for (const late of [2000, 14000]) {
      let reads = false;
      const k = asked(() => reads);
      let gone = 0;
      standThenGo(k.c, NOTICE_MS, () => (gone += 1));
      k.draw();
      k.draw();
      k.pass(NOTICE_MS);
      expect(gone).toBe(0);
      // It waits on the next frame, and on the bound.
      expect(k.waiting()).toEqual({ frames: 1, waits: 1 });
      k.draw();
      k.pass(late);
      expect(gone).toBe(0);
      expect(k.waiting()).toEqual({ frames: 1, waits: 1 });
      reads = true;
      k.draw();
      // The bound is gone; the one wait left is the notice's own time, whole.
      expect(k.waiting()).toEqual({ frames: 0, waits: 1 });
      expect(k.n.later).toEqual([NOTICE_MS, NOTICE_WAIT_MS, NOTICE_MS]);
      k.pass(NOTICE_MS - 1);
      expect(gone).toBe(0);
      k.pass(1);
      expect(gone).toBe(1);
      k.draw();
      k.pass(60000);
      expect(gone).toBe(1);
      expect(k.waiting()).toEqual({ frames: 0, waits: 0 });
    }
  });

  it('goes at the bound where it never reads drawn, once, on a page that draws no further frame and on one that does', () => {
    expect(NOTICE_WAIT_MS).toBe(15000);
    for (const frames of [false, true]) {
      const k = asked(() => false);
      let gone = 0;
      standThenGo(k.c, NOTICE_MS, () => (gone += 1));
      k.draw();
      k.draw();
      k.pass(NOTICE_MS);
      // The bound is a wait of the clock, counted from the end of the notice's time: no frame is needed for it.
      expect(k.n.later).toEqual([NOTICE_MS, NOTICE_WAIT_MS]);
      for (let i = 0; i < 14; i++) {
        if (frames) k.draw();
        k.pass(1000);
      }
      if (frames) k.draw();
      k.pass(999);
      expect(gone).toBe(0);
      k.pass(1);
      expect(gone).toBe(1);
      // Nothing is left running: the frame it waited on was called off with it.
      expect(k.waiting()).toEqual({ frames: 0, waits: 0 });
      k.draw();
      k.draw();
      k.pass(60000);
      expect(gone).toBe(1);
      expect(k.n.later).toEqual([NOTICE_MS, NOTICE_WAIT_MS]);
    }
  });

  it('is called off whole by the next notice in each of its waits: its time, the asking, its second time', () => {
    for (const at of ['time', 'asking', 'second']) {
      let reads = false;
      const k = asked(() => reads);
      let gone = 0;
      const off = standThenGo(k.c, NOTICE_MS, () => (gone += 1));
      k.draw();
      k.draw();
      if (at !== 'time') k.pass(NOTICE_MS);
      if (at === 'asking') expect(k.waiting()).toEqual({ frames: 1, waits: 1 });
      if (at === 'second') {
        reads = true;
        k.draw();
        expect(k.waiting()).toEqual({ frames: 0, waits: 1 });
      }
      off();
      expect(k.waiting()).toEqual({ frames: 0, waits: 0 });
      reads = true;
      k.draw();
      k.draw();
      k.pass(60000);
      expect(gone).toBe(0);
      // Called off twice does no harm.
      off();
      expect(k.waiting()).toEqual({ frames: 0, waits: 0 });
    }
  });

  it('goes as it always did by a clock that has no such answer', () => {
    const k = clock();
    expect(k.c.drawn).toBeUndefined();
    let gone = 0;
    standThenGo(k.c, NOTICE_MS, () => (gone += 1));
    k.draw();
    k.draw();
    k.pass(NOTICE_MS - 1);
    expect(gone).toBe(0);
    k.pass(1);
    expect(gone).toBe(1);
    expect(k.waiting()).toEqual({ frames: 0, waits: 0 });
    k.draw();
    k.pass(60000);
    expect(gone).toBe(1);
  });

  it('is asked of the notice itself by the page, and never of the film, whose notice has no fade and is not drawn', () => {
    const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
    const from = mount.indexOf('const noticeClock: NoticeClock = {');
    expect(from).toBeGreaterThan(0);
    const made = mount.slice(from, mount.indexOf('\n  };\n', from));
    expect(made).toContain('drawn: () => !!host.film || Number(getComputedStyle(toast).opacity) >= 0.99,');
    // The one place the page reads that style, and the one place the answer is asked for.
    expect(mount.split('getComputedStyle(toast)').length - 1).toBe(1);
    const notice = readFileSync(new URL('../src/ui/notice.ts', import.meta.url), 'utf8');
    expect(notice.split('clock.drawn').length - 1).toBe(3);
    expect(notice).not.toMatch(/document|window|getComputedStyle/);
    // The film, by the style sheet as well: nothing of it fades, and its notice is never drawn.
    const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
    expect(css).toContain('#app.film,#app.film *,#app.film *::before,#app.film *::after{transition:none !important;');
    expect(css).toMatch(/#app\.film #toast,[^{]*\{display:none !important\}/);
    // The fade a visitor sees is as it was.
    expect(css).toContain('opacity:0;transition:opacity .2s ease,transform .2s ease;');
    expect(css).toContain('#toast.show{opacity:1;transform:translate(0,0)}');
  });
});
