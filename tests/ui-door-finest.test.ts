// The door of the preloader waits for the fir's finest needles as its last stage (decisions (880) point 2, the
// second way; (892) point 3; (894) point 7; (895) point 6). Behind a rule that is off.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DOOR_CEILING_S, DOOR_WAITS_FINEST, doorFromAddress, doorHolds } from '../src/app/rest';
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

describe('the door: the lines of src/main.ts', () => {
  it('waits before the last mark and never past the fir or the ceiling', () => {
    expect(main).toContain("const doorWaits = doorWord !== 'open' && (DOOR_WAITS_FINEST || (REVIEW_BUILD && doorWord === 'wait'));");
    expect(main).toContain('if (doorHolds(true, told.finestWanted, told.finestReady, performance.now() - doorSince)) {');
    // The wait stands before the last mark is reached: the number does not come to 100 while the door holds.
    const holds = main.indexOf('if (doorHolds(');
    const reach = main.indexOf("if (ok) ui?.reach('frames');");
    expect(holds).toBeGreaterThan(0);
    expect(reach).toBeGreaterThan(holds);
    expect(main.slice(holds, reach)).toContain('ui?.waiting(true);');
    expect(main.slice(holds, reach)).toContain('return;');
    // A failed light opens the page from the mark it stands on, with no wait.
    expect(main).toContain('if (ok && doorWaits) {');
  });
});
