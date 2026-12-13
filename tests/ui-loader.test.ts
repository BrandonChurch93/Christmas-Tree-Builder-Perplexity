// The preloader's one value (src/ui/loader.ts): the number says only what has happened. A mark is reached when its
// own step and every step before it are done; the value travels there a bulb at a time and never goes back; a step
// that failed never gives 100 or Ready; and the bulbs, the number, the line and the star are drawn from one value.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { copy } from '../src/ui/copy';
import {
  BULB_MS, LOAD_MARKS, LOAD_STEPS, createLoaderRun, litBulbs, loaderStage, nextStop, reachedMark, shownPercent,
  type LoadStep, type LoaderClock,
} from '../src/ui/loader';

/** A clock by hand: the waits asked for stand in a row and are run one at a time, each `late` ms after it was due. */
function handClock(late = 0) {
  const row: { id: number; run: () => void; ms: number }[] = [];
  let ids = 0;
  let time = 1000;
  const clock: LoaderClock = {
    now: () => time,
    later(run, ms) {
      row.push({ id: ++ids, run, ms });
      return ids;
    },
    drop(id) {
      const i = row.findIndex((w) => w.id === id);
      if (i >= 0) row.splice(i, 1);
    },
  };
  const tick = (): boolean => {
    const w = row.shift();
    if (w) time += w.ms + late;
    w?.run();
    return !!w;
  };
  return { clock, row, tick, now: () => time };
}

/** The preloader's nodes as far as the drawing reads them: a strand of bulbs with a star, the number and the line. */
function nodes(bulbs: number) {
  const mark = () => {
    const on = new Set<string>();
    return { classList: { toggle: (n: string, put: boolean) => (put ? on.add(n) : on.delete(n)), contains: (n: string) => on.has(n) } };
  };
  const all = Array.from({ length: bulbs }, mark);
  const star = mark();
  const pct = { textContent: '0' };
  const status = { textContent: copy.loader.stages[0].text as string };
  const strand = { querySelectorAll: () => all, querySelector: () => star };
  const root = {
    querySelector: (sel: string) => (sel === '#strand' ? strand : sel === '#pct' ? pct : sel === '#status' ? status : null),
    querySelectorAll: () => all,
  } as unknown as HTMLElement;
  const drawn = () => ({
    lit: all.filter((b) => b.classList.contains('on')).length,
    number: Number(pct.textContent),
    line: status.textContent,
    star: star.classList.contains('on'),
  });
  return { root, drawn };
}

/** The rule, written out apart from the code under test. */
const MARK_OF: Record<LoadStep, number> = { script: 22, built: 48, faces: 74, light: 92, frames: 100 };
const ORDER: LoadStep[] = ['script', 'built', 'faces', 'light', 'frames'];
const ruled = (done: Set<LoadStep>): number => {
  let mark = 0;
  for (const s of ORDER) {
    if (!done.has(s)) return mark;
    mark = MARK_OF[s];
  }
  return mark;
};
const orders = (list: LoadStep[]): LoadStep[][] =>
  list.length <= 1 ? [list] : list.flatMap((s, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [s, ...rest]));

describe('the marks of the preloader', () => {
  it('are the numbers at which the line under the number changes, and 100', () => {
    expect([...LOAD_STEPS]).toEqual(ORDER);
    expect(LOAD_STEPS.map((s) => LOAD_MARKS[s])).toEqual([...copy.loader.stages.slice(1).map((s) => s.from), 100]);
    expect(LOAD_MARKS).toEqual(MARK_OF);
    expect(copy.loader.stages[0].from).toBe(0);
  });
  it('are reached only with every step before them done', () => {
    expect(reachedMark(new Set())).toBe(0);
    expect(reachedMark(new Set<LoadStep>(['built', 'faces', 'light', 'frames']))).toBe(0);
    expect(reachedMark(new Set<LoadStep>(['script', 'faces']))).toBe(22);
    expect(reachedMark(new Set<LoadStep>(['script', 'built', 'light', 'frames']))).toBe(48);
    expect(reachedMark(new Set<LoadStep>(['script', 'built', 'faces', 'frames']))).toBe(74);
    expect(reachedMark(new Set<LoadStep>(ORDER))).toBe(100);
  });
});

describe('the one value of the preloader', () => {
  it('lights whole bulbs only, and shows the whole per cent only', () => {
    for (const bulbs of [22, 17, 9]) {
      for (let v = 0; v <= 100; v += 0.25) {
        expect(litBulbs(v, bulbs)).toBeLessThanOrEqual((v / 100) * bulbs + 1e-6);
        expect(shownPercent(v)).toBeLessThanOrEqual(v + 1e-6);
      }
      expect(litBulbs(100, bulbs)).toBe(bulbs);
      for (let k = 0; k <= bulbs; k++) expect(litBulbs((k * 100) / bulbs, bulbs)).toBe(k);
    }
    expect(shownPercent(99.999)).toBe(99);
    expect(shownPercent(100)).toBe(100);
  });
  it('goes one bulb at a time to a mark and stops on it', () => {
    expect(nextStop(0, 22, 22)).toBeCloseTo(100 / 22, 9);
    expect(nextStop((4 * 100) / 22, 22, 22)).toBe(22);
    expect(nextStop(22, 22, 22)).toBe(22);
    expect(nextStop(22, 48, 22)).toBeCloseTo(500 / 22, 9);
    expect(nextStop(50, 22, 22)).toBe(50);
  });
  it('travels to the first mark a bulb every 30 ms, and bulbs, number and line are that one value', () => {
    expect(BULB_MS).toBe(30);
    const hand = handClock();
    const page = nodes(22);
    const run = createLoaderRun(hand.clock, () => false);
    run.bind(page.root);
    expect(page.drawn()).toEqual({ lit: 0, number: 0, line: copy.loader.stages[0].text, star: false });
    run.reach('script');
    const seen = [page.drawn()];
    while (hand.row.length) {
      expect(hand.row.length).toBe(1);
      expect(hand.row[0]!.ms).toBe(30);
      hand.tick();
      seen.push(page.drawn());
    }
    expect(seen.map((s) => s.lit)).toEqual([1, 2, 3, 4, 4]);
    expect(seen.map((s) => s.number)).toEqual([4, 9, 13, 18, 22]);
    expect(seen[seen.length - 1]!.line).toBe(copy.loader.stages[1].text);
    expect(run.value()).toBe(22);
  });
  it('draws no number past a reached mark, in every order the five steps can end in, on both strands', () => {
    for (const bulbs of [22, 17]) {
      for (const order of orders([...ORDER])) {
        const hand = handClock();
        const page = nodes(bulbs);
        const run = createLoaderRun(hand.clock, () => false);
        run.bind(page.root);
        const done = new Set<LoadStep>();
        let high = 0;
        const read = (): void => {
          const d = page.drawn();
          const v = run.value();
          expect(v).toBeLessThanOrEqual(ruled(done));
          expect(v).toBeGreaterThanOrEqual(high);
          high = v;
          expect(d.number).toBe(Math.floor(v + 1e-6));
          expect(d.lit).toBe(Math.floor((v / 100) * bulbs + 1e-6));
          expect(d.line).toBe(loaderStage(d.number));
          expect(d.star).toBe(v >= 100);
          expect(d.line === copy.loader.ready).toBe(v >= 100);
        };
        order.forEach((s, i) => {
          done.add(s);
          run.reach(s);
          read();
          // Some steps end while the value still travels, some after it has come to rest.
          for (let k = 0; k < (i % 2 ? 2 : 99) && hand.tick(); k++) read();
        });
        while (hand.tick()) read();
        expect(page.drawn()).toEqual({ lit: bulbs, number: 100, line: copy.loader.ready, star: true });
      }
    }
  });
  it('never gives 100 or Ready after a step that failed, whatever is done after it', () => {
    for (const lost of ORDER) {
      for (const order of orders([...ORDER])) {
        const hand = handClock();
        const page = nodes(22);
        const run = createLoaderRun(hand.clock, () => false);
        run.bind(page.root);
        const done = new Set<LoadStep>();
        const read = (): void => {
          const d = page.drawn();
          expect(run.value()).toBeLessThanOrEqual(ruled(done));
          expect(d.number).toBeLessThan(100);
          expect(d.line).not.toBe(copy.loader.ready);
          expect(d.star).toBe(false);
        };
        for (const s of order) {
          if (s === lost) run.fail(s);
          else {
            done.add(s);
            run.reach(s);
          }
          read();
          while (hand.tick()) read();
        }
        // Told again as done after it failed: it stays failed.
        run.reach(lost);
        run.reach('frames');
        while (hand.tick()) read();
        read();
        expect(run.failed()).toBe(lost);
        const before = ORDER.indexOf(lost);
        expect(run.value()).toBe(before === 0 ? 0 : MARK_OF[ORDER[before - 1]!]);
      }
    }
  });
  it('goes from 74 when the light of the room fails: the fire is stoked, the star is never found', () => {
    const hand = handClock();
    const page = nodes(22);
    const run = createLoaderRun(hand.clock, () => false);
    run.bind(page.root);
    run.reach('script');
    run.reach('built');
    run.reach('faces');
    run.fail('light');
    let rested = 0;
    run.settled(() => (rested += 1));
    expect(rested).toBe(0);
    while (hand.tick()) expect(page.drawn().number).toBeLessThanOrEqual(74);
    expect(rested).toBe(1);
    expect(page.drawn()).toEqual({ lit: 16, number: 74, line: copy.loader.stages[3].text, star: false });
    expect(copy.loader.lightFailed).toBe("The room's light did not load. Reload the page to try again.");
  });
  it('tells whoever waits only once the value is at rest, and at once when it is', () => {
    const hand = handClock();
    const page = nodes(22);
    const run = createLoaderRun(hand.clock, () => false);
    run.bind(page.root);
    const said: number[] = [];
    run.settled(() => said.push(run.value()));
    expect(said).toEqual([0]);
    for (const s of ORDER) run.reach(s);
    run.settled(() => said.push(run.value()));
    let ticks = 0;
    while (hand.tick()) ticks += 1;
    expect(said).toEqual([0, 100]);
    // 22 bulbs and the five marks between them: the first was lit at the reach, in no time.
    expect(ticks).toBeGreaterThanOrEqual(21);
    expect(ticks).toBeLessThanOrEqual(26);
  });
  it('goes by the clock: on a page busy for 400 ms at a time the bulbs due are lit together, and the travel is no longer', () => {
    for (const late of [0, 5, 45, 400]) {
      const hand = handClock(late);
      const page = nodes(31);
      const run = createLoaderRun(hand.clock, () => false);
      run.bind(page.root);
      const from = hand.now();
      for (const s of ORDER) run.reach(s);
      expect(page.drawn().lit).toBe(1);
      let before = 1;
      let last = from;
      while (hand.tick()) {
        const lit = page.drawn().lit;
        // Never more bulbs than the time since the travel began allows, and never fewer than one a turn.
        expect(lit).toBeLessThanOrEqual(Math.floor((hand.now() - from) / 30) + 1);
        if (lit < 31) expect(lit).toBeGreaterThan(before);
        expect(lit - before).toBeLessThanOrEqual(Math.floor((hand.now() - last) / 30) + 1);
        before = lit;
        last = hand.now();
      }
      expect(page.drawn()).toEqual({ lit: 31, number: 100, line: copy.loader.ready, star: true });
      // 31 bulbs and four marks between them at 30 ms each, and one late turn at most past that.
      expect(hand.now() - from).toBeLessThanOrEqual(35 * 30 + 30 + late);
    }
  });
  it('jumps with reduced motion, and where no preloader is drawn: no wait is asked for', () => {
    for (const drawnOn of [true, false]) {
      const hand = handClock();
      const page = nodes(22);
      const run = createLoaderRun(hand.clock, () => drawnOn);
      if (drawnOn) run.bind(page.root);
      for (const s of ORDER) {
        run.reach(s);
        expect(hand.row.length).toBe(0);
        expect(run.value()).toBe(MARK_OF[s]);
      }
      if (drawnOn) expect(page.drawn()).toEqual({ lit: 22, number: 100, line: copy.loader.ready, star: true });
    }
  });
  it('is held for review at the share asked for, at once, and stays there', () => {
    const hand = handClock();
    const page = nodes(22);
    const run = createLoaderRun(hand.clock, () => false);
    run.bind(page.root);
    run.reach('script');
    run.hold(78);
    expect(hand.row.length).toBe(0);
    expect(page.drawn()).toEqual({ lit: 17, number: 78, line: copy.loader.stages[3].text, star: false });
    for (const s of ORDER) run.reach(s);
    expect(hand.row.length).toBe(0);
    expect(page.drawn().number).toBe(78);
    run.hold(100);
    expect(page.drawn()).toEqual({ lit: 22, number: 100, line: copy.loader.ready, star: true });
  });
});

describe('the page and its preloader', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  const mount = readFileSync('src/ui/mount.ts', 'utf8');
  it('names steps, never a number of its own: the only share the page sets is the one held for review', () => {
    expect(main.match(/\.progress\(/g)?.length).toBe(1);
    expect(main).toContain('ui?.progress(share)');
    expect(main).not.toMatch(/progress\(\d/);
    for (const step of ['script', 'built', 'faces', 'light', 'frames']) expect(main).toContain(`reach('${step}'`);
    // The last mark is told only where the light came.
    expect(main).toContain("if (ok) ui?.reach('frames');");
  });
  it('opens only once the value has come to rest, and says a failed light once the preloader has gone', () => {
    expect(mount).toContain('run.settled(');
    expect(mount).toContain("if (run.failed() === 'light') say(copy.loader.lightFailed);");
    expect(mount).not.toContain('showProgress(');
  });
});
