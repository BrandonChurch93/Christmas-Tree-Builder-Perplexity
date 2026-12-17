// The door of the preloader waits for the fir's finest needles as its last stage (decisions (880) point 2, the
// second way; (892) point 3; (894) point 7; (895) point 6). Behind a rule that is off.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DOOR_CEILING_S, DOOR_LINE_FRAMES, DOOR_WAITS_FINEST, createDoor, doorFromAddress, doorHolds } from '../src/app/rest';
import { copy } from '../src/ui/copy';
import { createLoaderRun, type LoaderClock } from '../src/ui/loader';

const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');

/** The preloader's nodes as far as the drawing reads them. */
function nodes(bulbs: number) {
  const mark = () => {
    const on = new Set<string>();
    return { classList: { toggle: (n: string, put: boolean) => (put ? on.add(n) : on.delete(n)), contains: (n: string) => on.has(n) } };
  };
  const all = Array.from({ length: bulbs }, mark);
  const star = mark();
  const pct = { textContent: '0' };
  const status = { textContent: '' };
  const strand = { querySelectorAll: () => all, querySelector: () => star };
  const root = {
    querySelector: (sel: string) => (sel === '#strand' ? strand : sel === '#pct' ? pct : sel === '#status' ? status : null),
    querySelectorAll: () => all,
  } as unknown as HTMLElement;
  return { root, drawn: () => ({ number: Number(pct.textContent), line: status.textContent, star: star.classList.contains('on') }) };
}
/** A clock by hand: every wait runs at once when asked. */
function handClock() {
  const row: (() => void)[] = [];
  let time = 0;
  const clock: LoaderClock = { now: () => time, later: (run, ms) => { time += ms; return row.push(run); }, drop: () => undefined };
  return { clock, all: () => { for (let n = 0; n < 500 && row.length; n += 1) row.shift()!(); } };
}

describe('the door: the rule and its words', () => {
  it('is off, and its ceiling is 30 seconds', () => {
    expect(DOOR_WAITS_FINEST).toBe(false);
    expect(DOOR_CEILING_S).toBe(30);
  });

  it('holds only while the fir has answered that it is at work, by the one value false', () => {
    expect(doorHolds(true, true, false, 0)).toBe(true);
    expect(doorHolds(true, true, false, 29999)).toBe(true);
    // Ready opens it; so does the ceiling.
    expect(doorHolds(true, true, true, 0)).toBe(false);
    expect(doorHolds(true, true, false, 30000)).toBe(false);
    // A fir that never heard the word leaves it unwritten: for that fir the door does not wait at all.
    for (const never of [undefined, null, 0, '', 'false']) expect(doorHolds(true, true, never, 0)).toBe(false);
    // The rule off, or a visit that never asked the fir: no wait.
    expect(doorHolds(false, true, false, 0)).toBe(false);
    for (const unasked of [undefined, false, 1, 'true']) expect(doorHolds(true, unasked, false, 0)).toBe(false);
  });

  it('reads the address word: open skips the wait, wait asks for it, anything else is the rule as it is', () => {
    expect(doorFromAddress('?door=open')).toBe('open');
    expect(doorFromAddress('?look=room&door=wait')).toBe('wait');
    for (const other of ['', '?door', '?door=', '?door=shut', '?door=OPEN', '?finest=wait']) expect(doorFromAddress(other)).toBeNull();
  });
});

describe('the door: the line of the last stage', () => {
  it('is line B at its first sentence, with no thanks of its own, under the copy rule', () => {
    expect(copy.loader.finest).toBe('One last pass, so the tree holds up when you lean in.');
    expect(copy.loader.finest).not.toMatch(/[!\u2014\u2013]/);
    expect(copy.loader.finest.toLowerCase()).not.toContain('thank');
    expect(copy.loader.thanks).toBe('Thank you for your patience.');
  });

  it('stands under the number in place of the stage line while the door waits, and the number is not whole', () => {
    const hand = handClock();
    const page = nodes(22);
    const run = createLoaderRun(hand.clock, () => false);
    run.bind(page.root);
    for (const step of ['script', 'built', 'faces', 'light'] as const) run.reach(step);
    hand.all();
    expect(page.drawn()).toEqual({ number: 92, line: copy.loader.stages[4].text, star: false });
    run.line(copy.loader.finest);
    expect(page.drawn()).toEqual({ number: 92, line: copy.loader.finest, star: false });
    // The stage line comes back when the wait is over, and at 100 the line is the ready word whatever was kept.
    run.line(null);
    expect(page.drawn().line).toBe(copy.loader.stages[4].text);
    run.line(copy.loader.finest);
    run.reach('frames');
    hand.all();
    expect(page.drawn()).toEqual({ number: 100, line: copy.loader.ready, star: true });
  });
});

describe('the door\'s order (decision (917))', () => {
  // One animation frame of the page: the door reads the fir's word and may tell the fir; then the scene is drawn,
  // and a fir that has been told compiles inside that one drawing and says true.
  const run = (door: ReturnType<typeof createDoor>, fir: { wanted?: boolean; ready?: boolean }, frames: number, stepMs = 16): string[] => {
    const seen: string[] = [];
    for (let frame = 0; frame < frames; frame += 1) {
      const at = door.frame(fir.ready, frame * stepMs);
      if (at.ask) fir.wanted = true;
      seen.push([at.line ? 'line' : '', at.ask ? 'ask' : '', at.open ? 'open' : ''].filter(Boolean).join(' '));
      if (fir.wanted && fir.ready === false) fir.ready = true;
    }
    return seen;
  };

  it('paints its line before the fir is told, and opens after the fir says true and not before', () => {
    // The fir says false from its own making, and true one frame after the word is set.
    const fir: { wanted?: boolean; ready?: boolean } = { ready: false };
    const seen = run(createDoor(true, true), fir, 6);
    expect(DOOR_LINE_FRAMES).toBe(2);
    expect(seen).toEqual(['line', 'line', 'line ask', 'open', 'open', 'open']);
    expect(seen.indexOf('line')).toBeLessThan(seen.indexOf('line ask'));
    expect(seen.filter((f) => f.includes('ask')).length).toBe(1);
    expect(fir).toEqual({ wanted: true, ready: true });
  });

  it('does not wait for a fir that never answered, and still tells it once', () => {
    for (const never of [undefined, null, true, 0]) {
      const door = createDoor(true, true);
      expect(door.frame(never, 0)).toEqual({ line: false, ask: true, open: true });
      expect(door.frame(false, 16)).toEqual({ line: false, ask: false, open: true });
    }
  });

  it('opens at the ceiling on a fir that stays at work, with no second telling', () => {
    const door = createDoor(true, true);
    const at = [0, 16, 32, 15000, DOOR_CEILING_S * 1000 - 1].map((now) => door.frame(false, now));
    expect(at.map((f) => f.open)).toEqual([false, false, false, false, false]);
    expect(at.map((f) => f.ask)).toEqual([false, false, true, false, false]);
    expect(at.every((f) => f.line)).toBe(true);
    expect(door.frame(false, DOOR_CEILING_S * 1000)).toEqual({ line: false, ask: false, open: true });
    // A ceiling that passes before the word went out: the door opens and the word goes with it.
    const slow = createDoor(true, true);
    expect(slow.frame(false, 0)).toEqual({ line: true, ask: false, open: false });
    expect(slow.frame(false, DOOR_CEILING_S * 1000)).toEqual({ line: false, ask: true, open: true });
  });

  it('a door that does not wait, or a visit that may not rest under finest, opens at once and tells nothing', () => {
    for (const [waits, wants] of [[false, true], [true, false], [false, false]] as const) expect(createDoor(waits, wants).frame(false, 0)).toEqual({ line: false, ask: false, open: true });
  });
});

describe('the door: the lines of src/main.ts', () => {
  it('waits before the last mark, tells the fir itself, and never waits past the fir or the ceiling', () => {
    expect(main).toContain("const doorWaits = doorWord !== 'open' && (DOOR_WAITS_FINEST || (REVIEW_BUILD && doorWord === 'wait'));");
    expect(main).toContain('door ??= createDoor(true, finestWants);');
    // A failed light is read as a fir that never answered: no wait.
    expect(main).toContain('const at = door.frame(ok ? told.finestReady : undefined, performance.now());');
    // The wait stands before the last mark is reached: the number does not come to 100 while the door holds.
    const holds = main.indexOf('const at = door.frame(');
    const reach = main.indexOf("if (ok) ui?.reach('frames');");
    expect(holds).toBeGreaterThan(0);
    expect(reach).toBeGreaterThan(holds);
    const between = main.slice(holds, reach);
    expect(between).toContain('if (at.ask) told.finestWanted = true;');
    expect(between).toContain('ui?.waiting(at.line);');
    expect(between).toContain('return;');
    // Where the door stands and waits, the line before the loop leaves the telling to it.
    expect(main).toContain('doorAsks = doorWaits;');
    expect(main).toContain('if (finestWants && !doorAsks) scene.scene.userData.finestWanted = true;');
  });
});
