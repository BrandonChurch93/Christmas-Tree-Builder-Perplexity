// Decision (1509), point 7, for the 72nd cut. A tap that hung or moved nothing said "No room left for this one. Take
// one off, or pick a smaller size." even when the tree had room: since the landing follows the tap, a tap with no
// free place in sight within its reach hangs nothing (src/scenes/placing.ts). The scene now says whether the tree
// has a place for the piece at all (src/scenes/landing.ts, roomLeft), and the page says the true line: room is
// left, "No free spot here. Try another branch, or turn the tree."; none is left, the old lines.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { defaultOrnament, type Catalogue, type Design, type Ornament } from '../src/app/design';
import type { Config } from '../src/core/config';
import { fitsAt } from '../src/scenes/placing';
import { firstView } from '../src/scenes/themes';
import { aroundFor, treeOf } from '../src/scenes/trees';
import { noPlaceWords, noRoomWords, type Ctx } from '../src/ui/actions';
import { copy } from '../src/ui/copy';

const config = raw as unknown as Config;
const cat = config.catalogue;
const ctx: Ctx = { cat, defaults: config.defaults, seed: config.seed };
const design = firstView(cat, config.defaults, config.seed);
const tree = treeOf(design.species, design.heightFt, config.seed);
const kind = defaultOrnament(cat);
const large = { ...kind, size: 'Large' };

/** The tree with a Large ball on every place that takes one, under a catalogue that lets it carry that many. */
function filledWithLarge(): { filled: Design; wide: Ctx; hung: Ornament[] } {
  const wideCat = { ...cat, ornamentMax: tree.hangCount + 1 } as Catalogue;
  const around = aroundFor(design, config.seed);
  const hung: Ornament[] = [...design.ornaments];
  for (let i = 0; i < tree.hangCount; i += 1) if (fitsAt(tree, around, wideCat, hung, { ...large, at: i })) hung.push({ ...large, at: i });
  return { filled: { ...design, ornaments: hung } as Design, wide: { ...ctx, cat: wideCat }, hung };
}

describe('the words after a tap that hung or moved nothing', () => {
  it('say there is no free spot here while the tree has room for the piece', () => {
    expect(design.ornaments.length).toBeLessThan(cat.ornamentMax);
    expect(noPlaceWords(design, kind, -1, ctx)).toBe(copy.added.noneHere);
    expect(noPlaceWords(design, large, -1, ctx)).toBe(copy.added.noneHere);
  });
  it('say so for a move of a ball that hangs: its own place is room', () => {
    expect(noPlaceWords(design, null, design.ornaments[0]!.at, ctx)).toBe(copy.added.noneHere);
  });
  it('say the tree is full when it carries all it may', () => {
    const most = { ...design, ornaments: Array.from({ length: cat.ornamentMax }, (_, i) => ({ ...kind, at: i })) } as Design;
    expect(noPlaceWords(most, kind, -1, ctx)).toBe(copy.added.treeFull);
    expect(noPlaceWords(most, kind, -1, ctx)).toBe(noRoomWords(most, cat));
  });
  it('say no room is left for this one when no place on the tree takes a ball of its size', () => {
    const { filled, wide, hung } = filledWithLarge();
    expect(hung.length).toBeGreaterThan(design.ornaments.length);
    expect(hung.length).toBeLessThan(wide.cat.ornamentMax);
    expect(noPlaceWords(filled, large, -1, wide)).toBe(copy.added.noRoom);
    // The move of a ball that hangs there still has its own place.
    expect(noPlaceWords(filled, null, hung[hung.length - 1]!.at, wide)).toBe(copy.added.noneHere);
  });
  it('say no room for a move of a ball that does not hang, and never "the tree is full" for a move', () => {
    const taken = new Set(design.ornaments.map((o) => o.at));
    const free = [...Array(tree.hangCount).keys()].find((i) => !taken.has(i))!;
    expect(noPlaceWords(design, null, free, ctx)).toBe(copy.added.noRoom);
  });
});

describe('the new line', () => {
  it('tells the visitor what to do, and asks for nothing to come off', () => {
    expect(copy.added.noneHere).toBe('No free spot here. Try another branch, or turn the tree.');
    expect(copy.added.noneHere).not.toMatch(/take one off|smaller/i);
    expect(copy.added.noneHere).not.toBe(copy.added.noRoom);
    expect(copy.added.noneHere).not.toBe(copy.added.treeFull);
  });
  it('is no longer than the line it stands in for, so it fits where that one fits', () => {
    expect(copy.added.noneHere.length).toBeLessThanOrEqual(copy.added.noRoom.length);
  });
});

// Decision (1586), for the 74th cut: at 390 wide the line stood in two rows with the word "tree." alone on the
// second. The notice breaks a line of two rows into rows of like length (src/ui/ui.css, #toast).
describe('the line in two rows', () => {
  const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8');
  const rule = /(?:^|\n)#toast\{([^}]*)\}/.exec(css)?.[1] ?? '';
  it('is broken into rows of like length, in the middle, in a box no wider than before', () => {
    expect(rule).toContain('text-wrap:balance');
    expect(rule).toContain('text-align:center');
    expect(rule).toContain('width:fit-content');
    expect(rule).toContain('max-width:calc(100% - 2rem)');
  });
  it('keeps its words as they were: the break is the page\'s, no mark is written into the line', () => {
    expect(copy.added.noneHere).toBe('No free spot here. Try another branch, or turn the tree.');
    expect(copy.added.noneHere).not.toMatch(/[\u00a0\u2011\u200b\n]/);
  });
  it('never shows in the film: the film hides the notice whole', () => {
    const hidden = css.split('\n').find((row) => row.includes('#app.film #toast') && row.includes('display:none !important'));
    expect(hidden).toBeDefined();
  });
});

describe('the page says it', () => {
  const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
  const a = mount.indexOf('  function onPoint(');
  const onPoint = mount.slice(a, mount.indexOf('\n  }\n', a));
  it('after a move that found no place, for the ball that was carried', () => {
    expect(a).toBeGreaterThan(-1);
    expect(onPoint).toContain('      const from = armed.from;\n      const o = applyMove(d, armed.from, at, ctx);');
    expect(onPoint).toContain('        say(noPlaceWords(d, null, from, ctx));');
  });
  it('after a hang or a copy that found no place, for the ball that was to hang', () => {
    expect(onPoint).toContain('      const kind = armed ? armed.like : brush;\n      const o = applyHang(d, at, armed ? armed.like : brush, ctx);');
    expect(onPoint).toContain('        say(noPlaceWords(d, kind, -1, ctx));');
  });
  it('and nowhere says the old line without asking the scene first', () => {
    expect(mount).not.toContain('say(copy.added.noRoom)');
    expect(mount).not.toContain('say(noRoomWords(');
  });
});
