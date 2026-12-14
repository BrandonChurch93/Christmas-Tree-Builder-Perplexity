// The rests made ahead (src/world/trim/beadAhead.ts, decision (102) point 6): once a garland of beads is built, the
// rests of its other drapes and of a row more and a row less are made a part at a time and laid in the store
// restedBeads reads. Made ahead, half made and then asked for, or never made ahead: the same places to the bit.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { setLook } from '../src/core/lookSettings';
import { drawnTwigs } from '../src/world/tree/fraser';
import { growTree, reachAt, type GrownTree } from '../src/world/tree/grow';
import { aheadLeft, aheadNone, aheadStep, setAheadClock, setAheadTimer } from '../src/world/trim/beadAhead';
import { dipLine, dipLineSteps } from '../src/world/trim/beadDip';
import { beadRest, beadRestSteps, laidAsked, restedBeads, restedBeadsStep } from '../src/world/trim/beadRest';
import { beadKinds, beadRuns } from '../src/world/trim/beadShape';
import { buildGarland } from '../src/world/trim/build';
import { garlandPiece, layGarland } from '../src/world/trim/standin';
import { setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

const PIECE = garlandPiece('Crystal Beads');
const STEP = PIECE.size[0] + PIECE.gap;
const A = trimSettings.beads.ahead;

afterEach(() => {
  setTrimLook(null);
  setLook('fraser', false);
  setAheadTimer(null);
  setAheadClock(null);
  aheadNone();
});

function sum(a: Float32Array | Float64Array): number {
  let h = 2166136261;
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  for (let i = 0; i < bytes.length; i += 1) h = Math.imul(h ^ bytes[i]!, 16777619) >>> 0;
  return h;
}

/** The places of a tree's beads as restedBeads hands them. */
const places = (tree: GrownTree, drape: string, rows: number): number => sum(restedBeads(tree, laidAsked(tree, 'Crystal Beads', drape, rows), STEP).rest.places);

/** The rests made ahead of a garland: the other drapes with its rows, then its drape with a row less and a row more. */
const ahead = (drape: string, rows: number): [string, number][] => [...A.drapes.filter((d) => d !== drape).map((d): [string, number] => [d, rows]), ...A.rows.filter((by) => rows + by >= 1).map((by): [string, number] => [drape, rows + by])];

describe('the work in parts', () => {
  it('beadRest is beadRestSteps run to its end, and dipLine is dipLineSteps: the same places, in many parts', () => {
    setLook('fraser', true);
    const tree = growTree('fraser', 7.5, 20261210);
    const twigs = drawnTwigs(tree);
    const crown = { reach: (y: number) => reachAt(tree, y), floor: tree.lowest };
    for (const drape of ['Spiral', 'Swag', 'Cascade']) {
      const hung = drape === 'Swag';
      const run = hung ? layGarland(tree, 'Spiral', 5, STEP) : laidAsked(tree, 'Crystal Beads', drape, 5);
      const runs = beadRuns(run, STEP);
      const kinds = beadKinds(runs, run.count);
      const whole = beadRest(run, runs, kinds, twigs, crown, false, hung, true);
      const steps = beadRestSteps(run, runs, kinds, twigs, crown, false, hung, true);
      let parts = 1;
      let last = steps.next();
      while (!last.done) {
        parts += 1;
        last = steps.next();
      }
      expect(sum(last.value.places), drape).toBe(sum(whole.places));
      expect(sum(last.value.off), drape).toBe(sum(whole.off));
      expect([last.value.most, last.value.moved, last.value.were, last.value.inside, last.value.rests, last.value.held, last.value.sag], drape).toEqual([whole.most, whole.moved, whole.were, whole.inside, whole.rests, whole.held, whole.sag]);
      // In parts: no fewer than twenty, so that no part is a large share of the whole; and not thousands of empty ones.
      expect(parts, drape).toBeGreaterThanOrEqual(20);
      expect(parts, drape).toBeLessThan(400);
    }
    const run = layGarland(tree, 'Spiral', 5, STEP);
    const laid = new Float32Array(run.count * 3);
    for (let i = 0; i < run.count; i += 1) for (let k = 0; k < 3; k += 1) laid[i * 3 + k] = run.pieces[i * (run.pieces.length / run.count) + k]!;
    const whole = dipLine(laid, 0, run.count, crown, twigs)!;
    const steps = dipLineSteps(laid, 0, run.count, crown, twigs);
    let last = steps.next();
    while (!last.done) last = steps.next();
    expect(sum(last.value!.places)).toBe(sum(whole.places));
    expect([last.value!.rests, last.value!.sag, last.value!.share]).toEqual([whole.rests, whole.sag, whole.share]);
  });
});

describe('the rests made ahead', () => {
  it('are asked for when a garland of beads is built, and for no other garland; nothing runs by itself without a page', () => {
    setTrimLook(true);
    setLook('fraser', true);
    const tree = growTree('fraser', 7.5, 20261210);
    buildGarland(tree, 'Crystal Beads', 'Swag', 5).dispose();
    expect(aheadLeft()).toBe(ahead('Swag', 5).length);
    expect(ahead('Swag', 5)).toEqual([['Spiral', 5], ['Cascade', 5], ['Swag', 4], ['Swag', 6]]);
    // A new garland lets go what was still to make for the one before.
    buildGarland(tree, 'Crystal Beads', 'Cascade', 1).dispose();
    expect(aheadLeft()).toBe(3);
    expect(ahead('Cascade', 1)).toEqual([['Spiral', 1], ['Swag', 1], ['Cascade', 2]]);
    while (aheadStep());
    expect(aheadLeft()).toBe(0);
    buildGarland(tree, 'Wood Beads', 'Swag', 5).dispose();
    expect(aheadLeft()).toBe(0);
    setTrimLook(false);
    buildGarland(tree, 'Crystal Beads', 'Swag', 5).dispose();
    expect(aheadLeft()).toBe(0);
  });

  it('lay in the store the places a tree hands that never made one ahead, to the bit, on the fir with its own shoots and on a stand-in tree', () => {
    setTrimLook(true);
    for (const [species, real] of [['fraser', true], ['spruce', false]] as const) {
      setLook('fraser', real);
      const tree = growTree(species, 7.5, 20261210);
      const fresh = growTree(species, 7.5, 20261210);
      buildGarland(tree, 'Crystal Beads', 'Swag', 5).dispose();
      let parts = 0;
      while (aheadStep()) parts += 1;
      expect(parts, species).toBeGreaterThan(40);
      for (const [drape, rows] of ahead('Swag', 5)) {
        const laid = laidAsked(tree, 'Crystal Beads', drape, rows);
        // Made already: a step finds nothing left to do, and the answer is the store's own.
        expect(restedBeadsStep(tree, laid, STEP), `${species} ${drape} ${rows}`).toBe(true);
        expect(restedBeads(tree, laid, STEP), `${species} ${drape} ${rows}`).toBe(restedBeads(tree, laidAsked(tree, 'Crystal Beads', drape, rows), STEP));
        expect(places(tree, drape, rows), `${species} ${drape} ${rows}`).toBe(places(fresh, drape, rows));
      }
      expect(places(tree, 'Swag', 5), species).toBe(places(fresh, 'Swag', 5));
    }
  });

  it('a rest asked for while it is half made is finished at once, the same to the bit, and the work ahead goes on past it', () => {
    setTrimLook(true);
    setLook('fraser', true);
    const fresh = growTree('fraser', 7.5, 20261210);
    for (const stopAt of [1, 2, 9, 30]) {
      const tree = growTree('fraser', 7.5, 20261210);
      buildGarland(tree, 'Crystal Beads', 'Spiral', 5).dispose();
      // The first rest ahead is Swag's with five rows: stopped after so many parts, then asked for.
      for (let k = 0; k < stopAt; k += 1) expect(aheadStep()).toBe(true);
      expect(aheadLeft()).toBe(4);
      expect(places(tree, 'Swag', 5), `stopped at ${stopAt}`).toBe(places(fresh, 'Swag', 5));
      // The next part finds that rest made and goes on to the next.
      expect(aheadStep()).toBe(true);
      expect(aheadLeft()).toBe(3);
      while (aheadStep());
      for (const [drape, rows] of ahead('Spiral', 5)) expect(places(tree, drape, rows), `stopped at ${stopAt}: ${drape} ${rows}`).toBe(places(fresh, drape, rows));
    }
  });

  it('with a page: one call later at a time, a part a call, until none is left; a new garland asks no second call beside one that waits', () => {
    setTrimLook(true);
    const tree = growTree('spruce', 7.5, 20261210);
    const calls: (() => void)[] = [];
    setAheadTimer((run) => void calls.push(run));
    buildGarland(tree, 'Crystal Beads', 'Swag', 5).dispose();
    expect(calls.length).toBe(1);
    buildGarland(tree, 'Crystal Beads', 'Cascade', 5).dispose();
    expect(calls.length).toBe(1);
    let ran = 0;
    while (calls.length > 0) {
      const run = calls.shift()!;
      run();
      ran += 1;
      expect(calls.length).toBeLessThanOrEqual(1);
    }
    expect(aheadLeft()).toBe(0);
    expect(ran).toBeGreaterThan(40);
    const fresh = growTree('spruce', 7.5, 20261210);
    for (const [drape, rows] of ahead('Cascade', 5)) expect(places(tree, drape, rows), `${drape} ${rows}`).toBe(places(fresh, drape, rows));
    // With the setting off nothing is asked for.
    const was = A.on;
    (A as { on: boolean }).on = false;
    try {
      buildGarland(tree, 'Crystal Beads', 'Swag', 7).dispose();
      expect(aheadLeft()).toBe(0);
      expect(calls.length).toBe(0);
    } finally {
      (A as { on: boolean }).on = was;
    }
  });

  it('with a clock a turn takes up part after part until its time is spent: fewer turns, the same parts, the same places', () => {
    setTrimLook(true);
    const turnsOf = (clock: (() => number) | null): { turns: number; parts: number[]; tree: GrownTree } => {
      const tree = growTree('spruce', 7.5, 20261210);
      const calls: (() => void)[] = [];
      setAheadTimer((run) => void calls.push(run));
      setAheadClock(clock);
      buildGarland(tree, 'Crystal Beads', 'Swag', 5).dispose();
      const parts: number[] = [];
      while (calls.length > 0) {
        const run = calls.shift()!;
        const before = read;
        run();
        parts.push(read - before);
        expect(calls.length).toBeLessThanOrEqual(1);
      }
      expect(aheadLeft()).toBe(0);
      return { turns: parts.length, parts, tree };
    };
    // A clock that goes on half a millisecond each time it is read: once at a turn's start, once after each part.
    let read = 0;
    const one = turnsOf(null);
    const many = turnsOf(() => (read += 1) * 0.5);
    // With no clock a turn is one part. With it, a turn of 2 ms holds four parts (the last turn what is left).
    expect(A.turn).toBe(2);
    expect(many.turns).toBe(Math.ceil(one.turns / 4));
    for (const n of many.parts.slice(0, -1)) expect(n).toBe(5);
    // A clock that stands still never ends a turn early: all the parts in the one turn.
    const still = turnsOf(() => 0);
    expect(still.turns).toBe(1);
    // A part that takes longer than the turn's time is alone in its turn.
    let late = 0;
    const slow = turnsOf(() => (late += 1) * 5);
    expect(slow.turns).toBe(one.turns);
    const fresh = growTree('spruce', 7.5, 20261210);
    for (const made of [one, many, still, slow]) for (const [drape, rows] of ahead('Swag', 5)) expect(places(made.tree, drape, rows), `${drape} ${rows}`).toBe(places(fresh, drape, rows));
  });

  it('reads the clock in one place only, to end a turn, and takes no other number from the page; the work itself reads none', () => {
    const code = (file: string): string => readFileSync(new URL(`../src/world/trim/${file}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    const src = code('beadAhead.ts');
    for (const word of ['Date', 'setInterval', 'requestAnimationFrame', 'requestIdleCallback', 'Math.random']) expect(src.includes(word), word).toBe(false);
    expect(src.match(/window\.\w+/g)).toEqual(['window.setTimeout', 'window.setTimeout']);
    // The one clock (decision (132)): read at a turn's start and after each part, never by the work.
    expect(src.match(/performance\.\w+/g)).toEqual(['performance.now']);
    expect(src.match(/\bclock\(\)/g)?.length).toBe(2);
    // The work whose parts the turns run reads no clock and no chance: its places cannot follow a turn's length.
    for (const file of ['beadRest.ts', 'beadDip.ts']) for (const word of ['Date', 'performance', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'requestIdleCallback', 'Math.random']) expect(code(file).includes(word), `${file} ${word}`).toBe(false);
  });
});
