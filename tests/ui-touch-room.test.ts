// Decision (337): on a phone a visitor reaches a free place by the page's own gestures. With a full tree the phone's
// first view shows few free hang points, so the touch walk and the carry check by touch tell what lies free at rest
// and do not judge it; they come closer by the pinch and must find their free points there. The bars stay: 5 or more
// for the touch walk, 3 or more for the carry check, 4 of 4 for the walk with the pointer. This file holds that as
// written in tools/ui-check.mjs; the tool holds it as drawn (node tools/ui-check.mjs --touch phone, --carry touch).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const tool = readFileSync(new URL('../tools/ui-check.mjs', import.meta.url), 'utf8');
const between = (from: string, to: string): string => {
  const a = tool.indexOf(from);
  const b = tool.indexOf(to, a);
  expect(a, from).toBeGreaterThan(-1);
  expect(b, to).toBeGreaterThan(a);
  return tool.slice(a, b);
};

describe('the free hang points a touch check wants, with a full tree (decision 337)', () => {
  it('prints a told line in its place and keeps it out of the count', () => {
    expect(tool).toContain("const tell = (name, detail = '') => results.push({ name, ok: true, told: true, detail: String(detail) });");
    const finish = between('function finish() {', '\n}\n');
    expect(finish).toContain("r.told ? 'told   ' : r.ok ? 'ok     ' : 'FAILED '");
    expect(finish).toContain('const judged = results.filter((r) => !r.told);');
    expect(finish).toContain('`uicheck: ${judged.length - failed} of ${judged.length} checks hold`');
    expect(finish).toContain('process.exit(failed ? 1 : 0);');
  });

  it('has the touch walk tell the free points at rest, come closer by the pinch, and judge its 5 or more there', () => {
    const walk = between('async function touchWalk(', "// 1. A tap on a free place hangs the chosen ornament.");
    const rest = walk.indexOf('const rest = await freeSpots(8, apart);');
    const told = walk.indexOf('tell(`${size}, by touch: free hang points in sight at rest`');
    const pinch = walk.indexOf('await pinch(room, 70, 110);');
    const spots = walk.indexOf('const spots = await freeSpots(8, apart);');
    const judged = walk.indexOf("/^sheet/.test(layout) && spots.length >= 5,");
    const stop = walk.indexOf('if (spots.length < 5) return;');
    expect(rest).toBeGreaterThan(-1);
    expect(told).toBeGreaterThan(rest);
    expect(pinch).toBeGreaterThan(told);
    expect(spots).toBeGreaterThan(pinch);
    expect(judged).toBeGreaterThan(spots);
    expect(stop).toBeGreaterThan(judged);
    // The count at rest is judged nowhere, and a free point keeps its 30 px from what hangs.
    expect(walk).not.toMatch(/rest\.length\s*[<>]=?\s*\d/);
    expect(walk).toContain('< 30 * 30)) continue;');
    expect(walk).toContain("const apart = size === 'phone' ? 26 : 46;");
  });

  it('has the carry check by touch do the same and keep its 3 or more; the pointer is left as it was', () => {
    const carry = between('async function carrySeen(how) {', '// 1. Move, then a press on a branch.');
    const rest = carry.indexOf('const rest = await freeSpots(6, byTouch ? 30 : 90);');
    const pinch = carry.indexOf("type: 'touchStart', touchPoints: two(70)");
    const spots = carry.indexOf('const spots = byTouch ? await freeSpots(6, 30) : rest;');
    const told = carry.indexOf('tell(`${name}: free hang points in sight`');
    const bar = carry.indexOf('if (spots.length < 3) throw new Error(');
    expect(rest).toBeGreaterThan(-1);
    expect(pinch).toBeGreaterThan(rest);
    expect(spots).toBeGreaterThan(pinch);
    expect(told).toBeGreaterThan(spots);
    expect(bar).toBeGreaterThan(told);
    expect(carry.slice(rest, spots)).toContain('if (byTouch) {');
    expect(carry).toContain('< 32 * 32)) continue;');
    // An ornament is pressed where the scene picks it: its hang point first, the ornament itself when a neighbour covers that.
    expect(carry).toContain('if (mine(p.x, p.y)) return { x: p.x, y: p.y, by: 0 };');
  });

  it('keeps the bar of the walk with the pointer: 4 free points of 4', () => {
    const pointing = between('async function pointing() {', 'const [a, b, c, e] = spots;');
    expect(pointing).toContain('const spots = await freeSpots(4);');
    expect(pointing).toContain("check('the scene gives free hang points in sight to click on', spots.length === 4,");
  });
});
