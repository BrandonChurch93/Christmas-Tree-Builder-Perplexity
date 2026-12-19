// Row 173 of kit/REQUESTS.md, the page's side (rulings (1693), (1694) 4 and (1698) 3). The scene offers two calls
// (origin agent/film-lens-quick, b37addff): host.outside(at, would?), and `out`, the eighth word of placeOrnament.
// The page's lines, and no more:
//   the keys' marker stands on no free place the scene calls outside (seenPoints, src/ui/mount.ts);
//   the hang hands the scene's answer to the rule (Ctx.out, applyHang, src/ui/actions.ts);
//   where the hang then takes no place, the toast says the line of no free spot (onPoint, src/ui/mount.ts).
// The scene is not built here: the question is a made one, so the rows hold the page's lines alone. What the scene's
// own question answers on a real window is counted in tests/scene-keys-box.test.ts (the film builder's).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { defaultOrnament, hangOrnament, sameDesign } from '../src/app/design';
import { fitKind } from '../src/app/release';
import { placeOrnament } from '../src/scenes/placing';
import { firstView } from '../src/scenes/themes';
import { aroundFor, treeOf } from '../src/scenes/trees';
import { applyHang, noPlaceWords, type Ctx } from '../src/ui/actions';
import { copy } from '../src/ui/copy';

const config = raw as unknown as Config;
const cat = config.catalogue;
const plain: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const design = firstView(cat, config.defaults, config.seed);
const tree = treeOf(design.species, design.heightFt, config.seed);
const around = aroundFor(design, config.seed);
const kind = fitKind(defaultOrnament(cat), cat);
const free: number[] = [];
for (let at = 0; at < tree.hangCount; at += 1) if (!design.ornaments.some((o) => o.at === at)) free.push(at);
// Every seventh free place: enough to tell, and quick.
const markers = free.filter((_, i) => i % 7 === 0);
const read = (file: string): string => readFileSync(new URL('../src/ui/' + file, import.meta.url), 'utf8');

describe('row 173, the hang: the page hands the scene\'s question to the rule', () => {
  it('has free places to ask from', () => {
    expect(free.length).toBeGreaterThan(100);
    expect(markers.length).toBeGreaterThanOrEqual(20);
    expect(design.ornaments.length).toBeLessThan(cat.ornamentMax);
  });

  it('with the question left out the hang answers as the rule did with seven words', () => {
    for (const at of markers) {
      const mine = applyHang(design, at, kind, plain);
      const rule = placeOrnament(design, tree, around, cat, at, kind, true);
      expect(mine.at).toBe(rule.at);
      expect(sameDesign(mine.design, rule.design, cat)).toBe(true);
    }
  });

  it('a question that calls nothing outside answers as with it left out', () => {
    for (const at of markers) {
      const mine = applyHang(design, at, kind, { ...plain, out: () => false });
      expect(mine.at).toBe(applyHang(design, at, kind, plain).at);
    }
  });

  it('the hang takes no place the question calls outside, and asks with the ball that would hang', () => {
    // A made question: two places of three are outside. No scene, no window: the page's line alone is held.
    const outside = (place: number): boolean => place % 3 !== 0;
    const asked: Array<{ place: number; would: { family: string; size: string } }> = [];
    const ctx: Ctx = { ...plain, out: (place, would) => { asked.push({ place, would }); return outside(place); } };
    let hung = 0, other = 0;
    for (const at of markers) {
      const was = applyHang(design, at, kind, plain);
      const now = applyHang(design, at, kind, ctx);
      if (now.at < 0) continue;
      hung += 1;
      expect(outside(now.at), `from ${at}: ${now.at}`).toBe(false);
      expect(now.added).toBe(1);
      expect(now.design.ornaments.length).toBe(design.ornaments.length + 1);
      if (now.at !== was.at) other += 1;
    }
    expect(hung).toBeGreaterThan(0);
    // The old rule landed on places this question calls outside; with it they are passed over.
    expect(other).toBeGreaterThan(0);
    expect(asked.length).toBeGreaterThan(0);
    for (const a of asked) {
      expect(Number.isInteger(a.place)).toBe(true);
      expect(typeof a.would.family).toBe('string');
      expect(a.would.size).toBe(kind.size);
    }
  });

  it('where the question calls every place outside nothing is hung, and the line said is the one of no free spot here', () => {
    const ctx: Ctx = { ...plain, out: () => true };
    for (const at of markers.slice(0, 12)) {
      const o = applyHang(design, at, kind, ctx);
      expect(o.at).toBe(-1);
      expect(o.added).toBe(0);
      expect(o.design).toBe(design);
      // What onPoint then says (src/ui/mount.ts): the tree has room, in sight or out of it, so the visitor is told to
      // tap elsewhere or turn the tree, and takes nothing off.
      expect(noPlaceWords(design, kind, -1, ctx)).toBe(copy.added.noneHere);
    }
    expect(copy.added.noneHere.length).toBeGreaterThan(0);
  });

  it('a full tree is told as full, with the question or without it', () => {
    let full = design;
    const small = { ...kind, size: cat.ornamentSizes[0]! };
    for (const at of free) {
      if (full.ornaments.length >= cat.ornamentMax) break;
      full = hangOrnament(full, { ...small, at }, cat);
    }
    expect(full.ornaments.length).toBe(cat.ornamentMax);
    const ctx: Ctx = { ...plain, out: () => true };
    expect(applyHang(full, markers[0]!, kind, ctx).at).toBe(-1);
    expect(noPlaceWords(full, kind, -1, ctx)).toBe(noPlaceWords(full, kind, -1, plain));
  });
});

describe('row 173, the page\'s lines as written', () => {
  const mount = read('mount.ts');
  const actions = read('actions.ts');

  it('the host names the scene\'s call, with the ball that would hang', () => {
    expect(mount).toContain('outside?(at: number, would?: { family: string; size: string; design?: string | null; finish?: string }): boolean;');
  });

  it('the keys\' marker: seenPoints leaves out a place the scene calls outside, after it counted as placed', () => {
    const from = mount.indexOf('function seenPoints(): Seen[] {');
    const body = mount.slice(from, mount.indexOf('function wordsAt(', from));
    expect(from).toBeGreaterThan(0);
    expect(body).toContain('if (host.outside?.(at)) continue;');
    // The run of places not placed ends at a placed one, outside or not: the count of the tree's places is not cut short.
    expect(body.indexOf('gap = 0;')).toBeLessThan(body.indexOf('if (host.outside?.(at)) continue;'));
    expect(body.indexOf('if (host.outside?.(at)) continue;')).toBeLessThan(body.indexOf('out.push({ at, x: p.x, y: p.y });'));
    // The keys ask the places anew at each key, so a panel opened or a tree turned is heeded at the next key.
    expect(mount).toContain('const points = seenPoints();');
  });

  it('the hang: the page\'s ctx carries the scene\'s answer, and applyHang hands it to the rule as the eighth word', () => {
    expect(mount).toContain('out: (place, would) => host.outside?.(place, would) ?? false };');
    expect(actions).toContain('out?: NonNullable<Parameters<typeof placeOrnament>[7]>;');
    expect(actions).toContain('const placed = placeOrnament(design, tree, aroundFor(design, ctx.seed), ctx.cat, at, kind, true, ctx.out);');
    // One place hands it: a restyle keeps its own place and asks nothing.
    expect(actions.split('ctx.out').length - 1).toBe(1);
  });

  it('the line of no free spot is reached from the keys\' hang: Enter asks onPoint, and onPoint says it where the hang takes no place', () => {
    const on = mount.indexOf('function onPoint(at: number)');
    const asked = mount.indexOf('let o = applyHang(d, at, armed ? armed.like : brush, ctx);', on);
    // Row 175, ruling (1771), 5: the page's guard of a hang stands right after the ask (tests/ui-hang-guard.test.ts).
    const hang = mount.indexOf('if (o.at >= 0 && !mayHang(o.at, kind, pointed)) o = { ...o, at: -1 };', asked);
    const said = mount.indexOf('say(noPlaceWords(d, kind, -1, ctx));', hang);
    expect(on).toBeGreaterThan(0);
    expect(asked).toBeGreaterThan(on);
    expect(hang).toBeGreaterThan(asked);
    expect(hang - asked).toBeLessThan(400);
    expect(said).toBeGreaterThan(hang);
    // Nothing but the hang's own outcome stands between the guarded hang and the line.
    expect(mount.slice(hang, said)).toContain('} else if (o.at < 0) {');
    expect(said - hang).toBeLessThan(500);
    // Enter with the marker on a place asks the same onPoint a click asks.
    expect(mount).toContain('const did = onPoint(here.at);');
    // The toast is read out: it is a status.
    expect(mount).toMatch(/id="toast"[^>]*role="status"|role="status"[^>]*id="toast"/);
  });

  it('where a ball goes stays the scene\'s to say: no rule of it stands in src/ui/land.ts', () => {
    const land = read('land.ts');
    expect(land.includes('outside?.(')).toBe(false);
    expect(land.includes('host.outside')).toBe(false);
    expect(land.includes('ctx.out')).toBe(false);
    expect(land.includes('placeOrnament')).toBe(false);
  });
});
