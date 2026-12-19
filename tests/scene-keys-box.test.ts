// Row 173: a hang by the keys can land outside the part of the window the interface leaves free. The scene's side
// of the cure, two calls and no second telling of the box:
//   `outside(at, would?)` on the scene, handed to the page by src/main.ts: whether a free place lies outside the box,
//       by outsideFree of src/scenes/pointing.ts (the pick's question with no ball named, the tap's with one);
//   `out`, the last word of placeOrnament (and of landingOf): the question the rule asks of each place a hang that
//       follows no tap would take, so a neighbour outside the box is passed over.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { setLook } from '../src/core/lookSettings';
import { defaultOrnament, familyOf, hangOrnament, type Design, type Ornament } from '../src/app/design';
import { fitKind } from '../src/app/release';
import { openingView } from '../src/app/view';
import { createBlockout } from '../src/scenes/blockout';
import { landingOf } from '../src/scenes/landing';
import { placeOrnament } from '../src/scenes/placing';
import { discOutOfFree, outOfFree } from '../src/scenes/pointing';
import type { OutAsk } from '../src/scenes/seenTap';
import { firstView } from '../src/scenes/themes';
import { aroundFor, treeOf } from '../src/scenes/trees';
import { noPlaceWords } from '../src/ui/actions';
import { copy } from '../src/ui/copy';
import { freeArea, type FreeArea } from '../src/ui/layout';
import { SHEET_MOST, sheetFree } from '../src/ui/sheet';
import { setOrnamentLook } from '../src/world/ornaments/ornamentSettings';
import type { GrownTree } from '../src/world/tree/grow';

const config = raw as unknown as Config;
const cat = config.catalogue;
const figures: string[] = [];

/** Row 175: the band of the hang's bound in the window, from the one place. */
const BAND = (raw as unknown as { screens: { minTouchPx: number } }).screens.minTouchPx;

describe('row 173: the keys\' marker and the keys\' hang keep to the part of the window left free', () => {
  let design: Design;
  let kind: Omit<Ornament, 'at'>;
  let scene: ReturnType<typeof createBlockout>;
  let tree: GrownTree;
  let would: { family: string; size: string; design: string | null; finish: string };

  beforeAll(() => {
    setOrnamentLook(true);
    setLook('fraser', true);
    design = firstView(cat, config.defaults, config.seed);
    kind = fitKind(defaultOrnament(cat), cat);
    would = { family: familyOf(kind.design, cat), size: kind.size, design: kind.design, finish: kind.finish };
    scene = createBlockout(config, design);
    tree = treeOf(design.species, design.heightFt, config.seed);
  }, 120_000);

  afterAll(() => {
    scene?.dispose();
    setOrnamentLook(null);
    setLook('fraser', false);
    console.log(figures.map((l) => 'ROW173 ' + l).join('\n'));
  });

  const show = (width: number, height: number, closer: number, turn: number): { free: ReturnType<typeof freeArea>; window: { width: number; height: number } } => {
    scene.setWindow({ width, height });
    scene.setView({ ...openingView(cat), closer, turn });
    return { free: freeArea(width, height), window: { width, height } };
  };

  it('the scene\'s `outside`: a free place the window shows is outside where its own point lies outside the box, a taken place never is, and with a ball named the ball\'s whole drawn disc is asked (row 175)', () => {
    const taken = new Set(design.ornaments.map((o) => o.at));
    let shown = 0, out = 0, hungShown = 0, hungUnder = 0, byBall = 0, unlikeByBall = 0;
    for (const [width, height] of [[1440, 900], [1024, 640]] as const) for (const turn of [0, 72, 144, 216, 288]) {
      const box = show(width, height, 1, turn);
      for (let at = 0; at < tree.hangCount; at += 1) {
        const p = scene.place!(at);
        if (taken.has(at)) {
          expect(scene.outside!(at), `taken place ${at}`).toBe(false);
          expect(scene.outside!(at, would), `taken place ${at}, a ball named`).toBe(false);
          if (p) { hungShown += 1; if (outOfFree(box, p.x, p.y)) hungUnder += 1; }
          continue;
        }
        // A free place the window does not show is outside as well: the marker never stood there.
        expect(scene.outside!(at), `free place ${at} at ${width} by ${height}, turn ${turn}`).toBe(p === null || outOfFree(box, p.x, p.y));
        const d = scene.placeDrawn!(at, would);
        const ball = d === null || discOutOfFree(box, d);
        expect(scene.outside!(at, would), `free place ${at}, the ball named`).toBe(ball);
        if (!p) continue;
        shown += 1;
        if (outOfFree(box, p.x, p.y)) out += 1;
        byBall += 1;
        if (ball !== outOfFree(box, p.x, p.y)) unlikeByBall += 1;
      }
    }
    figures.push(`outside: two windows, the nearest view, five turns: ${shown} free places shown, ${out} of them outside the box (the marker leaves them out); ${hungShown} hung balls shown, ${hungUnder} of them under the panel and none called outside; at ${unlikeByBall} of ${byBall} free places the ball's drawn middle answers otherwise than the point`);
    expect(out).toBeGreaterThanOrEqual(100);
    expect(shown - out).toBeGreaterThanOrEqual(100);
  }, 300_000);

  it('and so at the whole tree: a free place shown is outside where its point is, and not else', () => {
    const box = show(1440, 900, 0, 0);
    let shown = 0, out = 0;
    for (let at = 0; at < tree.hangCount; at += 1) {
      const p = scene.place!(at);
      if (!p || design.ornaments.some((o) => o.at === at)) continue;
      shown += 1;
      if (scene.outside!(at)) out += 1;
      expect(scene.outside!(at)).toBe(outOfFree(box, p.x, p.y));
    }
    figures.push(`outside: 1440 by 900, the whole tree: ${shown} free places shown, ${out} outside the box`);
    expect(shown).toBeGreaterThanOrEqual(100);
  }, 120_000);

  it('the keys\' hang: from every free place inside the box, the place the rule takes with the question handed in is never outside and its ball lies within its radius and the band of the marker\'s own ball (row 175); the old rule did land outside', () => {
    const around = aroundFor(design, config.seed);
    let asks = 0, wasOut = 0, same = 0, moved = 0, none = 0;
    // Where the old answer lay, of those the question calls outside.
    const where = { 'on a place the window does not show': 0, 'under the panel': 0, 'behind the top': 0, 'elsewhere outside': 0 };
    const box = { free: freeArea(1440, 900), window: { width: 1440, height: 900 } };
    for (const turn of [0, 72, 144, 216, 288]) {
      show(1440, 900, 1, turn);
      const out: OutAsk = (place, ball) => scene.outside!(place, ball);
      for (let at = 0; at < tree.hangCount; at += 1) {
        // Where the marker may stand on a free place: shown, and not outside.
        if (design.ornaments.some((o) => o.at === at) || !scene.place!(at) || scene.outside!(at)) continue;
        asks += 1;
        const was = landingOf(design, at, kind, -1, cat, config.seed);
        const now = landingOf(design, at, kind, -1, cat, config.seed, out);
        // The hang itself is the same call (src/ui/actions.ts, applyHang): its place is the mark's.
        expect(placeOrnament(design, tree, around, cat, at, kind, true, out).at, `place ${at}, turn ${turn}`).toBe(now ?? -1);
        if (now !== null) {
          expect(out(now, would), `place ${at}, turn ${turn}: lands on ${now}`).toBe(false);
          // Row 175: the one rule of the window answers the keys too, from the ball on the marker's own place.
          const own = scene.placeDrawn!(at, would) ?? scene.place!(at)!;
          const b = scene.placeDrawn!(now, would)!;
          expect(Math.hypot(b.x - own.x, b.y - own.y), `place ${at}, turn ${turn}: lands on ${now}`).toBeLessThanOrEqual(b.r + BAND);
        }
        if (was !== null && !out(was, would)) { if (now === was) same += 1; else if (now === null) none += 1; else moved += 1; continue; }
        if (was !== null) {
          wasOut += 1;
          const d = scene.placeDrawn!(was, would);
          where[d === null ? 'on a place the window does not show' : d.x < box.free.left * box.window.width ? 'under the panel' : d.y < box.free.top * box.window.height ? 'behind the top' : 'elsewhere outside'] += 1;
        }
        if (now === null) none += 1; else moved += 1;
      }
    }
    figures.push(`the keys' hang: 1440 by 900, the nearest view, five turns: ${asks} asks from a free place inside the box; ${same} answer as before; ${wasOut} landed outside the box before (${Object.entries(where).map(([k, v]) => `${v} ${k}`).join(', ')}); of those and the ones with no place before, ${moved} now take a place inside and ${none} hang nothing; none lands outside`);
    expect(asks).toBeGreaterThanOrEqual(200);
    // The fault of the row is met: the old rule did land under the panel.
    expect(where['under the panel']).toBeGreaterThanOrEqual(10);
  }, 300_000);

  it('with no question handed in the hang asks no window: a hang that follows no tap answers alike whatever the scene shows (row 175: the question makes it the keys\' hang)', () => {
    const picks: number[] = [];
    for (let at = 0; at < tree.hangCount; at += 3) if (!design.ornaments.some((o) => o.at === at)) picks.push(at);
    show(1440, 900, 1, 0);
    const near = picks.map((at) => landingOf(design, at, kind, -1, cat, config.seed));
    show(1440, 900, 0, 144);
    const far = picks.map((at) => landingOf(design, at, kind, -1, cat, config.seed));
    expect(far).toEqual(near);
    figures.push(`no question: ${picks.length} asks answer alike at the nearest view and at the whole tree turned 144`);
  }, 120_000);

  /** The keys' hangs of a window and a view at five turns: from every free place the marker may stand on, with the question handed in and without. */
  const keysHangs = (width: number, height: number, closer: number, box: FreeArea): { asks: number; same: number; notShown: number; underBox: number; inside: number; none: number } => {
    const sight = { free: box, window: { width, height } };
    const n = { asks: 0, same: 0, notShown: 0, underBox: 0, inside: 0, none: 0 };
    for (const turn of [0, 72, 144, 216, 288]) {
      scene.setView({ ...openingView(cat), closer, turn });
      const out: OutAsk = (place, ball) => scene.outside!(place, ball);
      for (let at = 0; at < tree.hangCount; at += 1) {
        if (design.ornaments.some((o) => o.at === at) || !scene.place!(at) || scene.outside!(at)) continue;
        n.asks += 1;
        const was = landingOf(design, at, kind, -1, cat, config.seed);
        const now = landingOf(design, at, kind, -1, cat, config.seed, out);
        if (now !== null) {
          const d = scene.placeDrawn!(now, would);
          expect(d !== null && !outOfFree(sight, d.x, d.y), `${width} by ${height}, closer ${closer}, turn ${turn}, place ${at}: lands on ${now}`).toBe(true);
          n.inside += 1;
        } else n.none += 1;
        if (was === now) { n.same += 1; continue; }
        const d = was === null ? null : scene.placeDrawn!(was, would);
        if (was !== null && d === null) n.notShown += 1; else if (was !== null) n.underBox += 1;
      }
    }
    return n;
  };
  const told = (name: string, n: ReturnType<typeof keysHangs>): string =>
    `${name}, five turns: ${n.asks} hangs by the keys from a free place inside the box; ${n.inside} land inside the box, ${n.none} hang nothing; ${n.same} answer as before the row; before, ${n.notShown} landed on a place the window does not show and ${n.underBox} on one shown outside the box`;

  it('the count of (1693) 3a: the first view at 1440 by 900, and a phone of 390 by 844 with the sheet as high as it goes, at the first view and the nearest', () => {
    scene.setWindow({ width: 1440, height: 900 });
    const wide = keysHangs(1440, 900, 0, freeArea(1440, 900));
    figures.push(told('1440 by 900, the first view (1.0x)', wide));
    const win = { width: 390, height: 844 };
    scene.setWindow(win);
    const box = sheetFree(freeArea(win.width, win.height), win.height * (1 - SHEET_MOST), win.height);
    scene.setFree!(box);
    // The frame glides to its new place over a part of a second: the clock is moved past it.
    scene.setTime(2);
    try {
      const first = keysHangs(win.width, win.height, 0, box), near = keysHangs(win.width, win.height, 1, box);
      figures.push(told(`390 by 844, the sheet up (the box ends at ${(box.bottom * win.height).toFixed(0)} px), the first view (1.0x)`, first));
      figures.push(told('390 by 844, the sheet up, the nearest view', near));
      expect(wide.asks + first.asks + near.asks).toBeGreaterThanOrEqual(300);
    } finally {
      scene.setFree!(null);
      scene.setTime(4);
    }
  }, 300_000);

  it('(1693) 3b: where every other place the window shows is taken, the keys\' hang takes the marker\'s own place or hangs nothing, never a place not shown; and where it hangs nothing the visitor is told the line of the interface', () => {
    scene.setWindow({ width: 1440, height: 900 });
    scene.setView({ ...openingView(cat), closer: 1, turn: 0 });
    const out: OutAsk = (place, ball) => scene.outside!(place, ball);
    // The scene shows the design of the file: a place free there and taken below is never asked (it does not fit),
    // so the scene's word of the free places is the word of the fuller design too.
    const free: number[] = [];
    for (let at = 0; at < tree.hangCount; at += 1) if (!design.ornaments.some((o) => o.at === at) && scene.place!(at)) free.push(at);
    const small = { ...kind, size: cat.ornamentSizes[0]! };
    let asks = 0, own = 0, none = 0, wasNotShown = 0, wasOwn = 0, wasNone = 0, said = 0;
    for (const marker of free) {
      if (scene.outside!(marker)) continue;
      // Every place the window shows is taken, save the one the marker stands on.
      let full = design;
      for (const at of free) if (at !== marker) full = hangOrnament(full, { ...small, at }, cat);
      expect(full.ornaments.length).toBe(design.ornaments.length + free.length - 1);
      expect(full.ornaments.length).toBeLessThan(cat.ornamentMax);
      asks += 1;
      const was = landingOf(full, marker, kind, -1, cat, config.seed);
      const now = landingOf(full, marker, kind, -1, cat, config.seed, out);
      if (was === marker) wasOwn += 1; else if (was === null) wasNone += 1; else { expect(scene.place!(was), `marker ${marker}: the old rule's ${was}`).toBeNull(); wasNotShown += 1; }
      expect(now === null || now === marker, `marker ${marker}: ${now}`).toBe(true);
      if (now === marker) { own += 1; continue; }
      none += 1;
      // What the page then says (src/ui/mount.ts, onPoint: say(noPlaceWords(...)) where the hang answers no place).
      const words = noPlaceWords(full, kind, -1, { cat, defaults: config.defaults, seed: config.seed });
      expect(words).toBe(copy.added.noneHere);
      said += 1;
    }
    figures.push(`every other shown place taken (1440 by 900, the nearest view, ${free.length} free places shown, ${asks} markers tried): with the question the hang takes the marker's own place ${own} times and hangs nothing ${none} times, never a place not shown; without it: own place ${wasOwn}, a place not shown ${wasNotShown}, nothing ${wasNone}; where nothing is hung the interface's line is "${copy.added.noneHere}" (${said} of ${none})`);
    expect(asks).toBeGreaterThanOrEqual(20);
  }, 300_000);

  it('the page is handed the scene\'s call by src/main.ts, and the scene tells the box in one place', () => {
    const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
    expect(main).toContain('scene.outside?.(at, would) ?? false');
    const scenes = ['blockout.ts', 'placing.ts', 'landing.ts', 'seenTap.ts'].map((f) => readFileSync(new URL('../src/scenes/' + f, import.meta.url), 'utf8')).join('\n');
    // The box is read by outOfFree in src/scenes/pointing.ts and nowhere else in these files.
    expect(scenes.includes('outOfFree(')).toBe(false);
  });
});
