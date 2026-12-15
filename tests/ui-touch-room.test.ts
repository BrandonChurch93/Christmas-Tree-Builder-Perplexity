// Decision (337): on a phone a visitor reaches a free place by the page's own gestures. With a full tree the phone's
// first view shows few free hang points, so the touch walk and the carry check by touch tell what lies free at rest
// and do not judge it; they come closer by the pinch and must find their free points there. The bars stay: 5 or more
// for the touch walk, 3 or more for the carry check, 4 of 4 for the walk with the pointer. This file holds that as
// written in tools/ui-check.mjs; the tool holds it as drawn (node tools/ui-check.mjs --touch phone, --carry touch).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pressSaid, STEADY_DEG, STEADY_FRAMES, steadyAt, steadyFailed } from '../tools/ui-review-lib.mjs';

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
    // An ornament is pressed where the scene picks it: the shared press, held in the last block of this file.
    expect(carry).toContain('const got = await pressWhere(page, at);');
  });

  it('keeps the bar of the walk with the pointer: 4 free points of 4', () => {
    const pointing = between('async function pointing() {', 'const [a, b, c, e] = spots;');
    expect(pointing).toContain('const spots = await freeSpots(4);');
    expect(pointing).toContain("check('the scene gives free hang points in sight to click on', spots.length === 4,");
  });
});

describe('a press on a hung ornament (decisions (348), point 3, and (399))', () => {
  it('goes where the scene picks the ornament, by one rule for the carry check and the touch walk', () => {
    const press = between('const pressWhere = (page, at) =>', '\n\n');
    // Its hang point first; then the ornament itself, in steps of 4 px out to 48; then the hang point, told as such.
    expect(press).toContain("const mine = (x, y) => window.__CTB.pick(x, y) === a && document.elementFromPoint(x, y)?.id === 'view';");
    expect(press).toContain('if (mine(p.x, p.y)) return { x: p.x, y: p.y, by: 0 };');
    expect(press).toContain('for (let r = 4; r <= 48; r += 4) {');
    expect(press).toContain('return { x: p.x, y: p.y, by: -1 };');
    expect(tool.match(/window\.__CTB\.pick\(x, y\) === a && /g)).toHaveLength(1);
    const carry = between('async function carrySeen(how) {', '\nasync function noticeSeen(');
    expect(carry.match(/await press\(await bodyOf\(/g)).toHaveLength(4);
    const walk = between('async function touchWalk(', '\nasync function touchSeen(');
    expect(walk.match(/await pressWhere\(page, /g)).toHaveLength(3);
    // The touch walk presses no hung ornament at its hang point's place unasked any more.
    expect(walk).not.toContain('placeOf(');
  });

  it('is told in the line\'s detail: where the press went and how far from the hang point', () => {
    expect(pressSaid(110, { x: 195.4, y: 402.2, by: 0 })).toBe('the ornament on 110 pressed at 195, 402, its hang point');
    expect(pressSaid(110, { x: 195.4, y: 406.2, by: 4 })).toBe('the ornament on 110 pressed at 195, 406, 4 px from its hang point, which a neighbour covers');
    expect(pressSaid(110, { x: 195, y: 402, by: -1 })).toBe('the ornament on 110 pressed at 195, 402, its hang point: the scene picks it nowhere within 48 px');
    expect(pressSaid(110, null)).toBe('the ornament on 110 has no place on the picture');
    const carry = between('async function carrySeen(how) {', '\nasync function noticeSeen(');
    expect(carry).toContain('where.set(at, pressSaid(at, got));');
    expect(carry).toContain('`${where.get(hung)}; Move pressed (aria-pressed ${armed1.move});');
    expect(carry).toContain('`${where.get(moved)}; Move pressed (${armed2.move});');
    const walk = between('async function touchWalk(', '\nasync function touchSeen(');
    expect(walk).toContain('${pressSaid(hung, ph)} (the view stood on its turn of ${v1.turn.toFixed(3)} degrees for two frames in a row after ${rested.frames}), selected ${m1.selected}');
    expect(walk).toContain('again2 = `${pressSaid(moved, pm)}, to select it again; `;');
    expect(walk).toContain('again3 = `${pressSaid(dup.at, pd)}, to select it; `;');
  });

  it('waits for the sway to be out by the page\'s frames: the asked turn on two frames in a row', () => {
    // Two in a row, not one: a turn that crosses the asked one on its way is not at rest on it.
    expect(steadyAt([1.2, 0.6, 0, 0], 0, STEADY_DEG)).toBe(4);
    expect(steadyAt([0, 0], 0, STEADY_DEG)).toBe(2);
    expect(steadyAt([0], 0, STEADY_DEG)).toBe(0);
    expect(steadyAt([0.8, 0, -0.8, 0, 0.8], 0, STEADY_DEG)).toBe(0);
    expect(steadyAt([], 0, STEADY_DEG)).toBe(0);
    // Round the circle, and by the float's room only.
    expect(steadyAt([359.9995, 0.0005], 0, STEADY_DEG)).toBe(2);
    expect(steadyAt([350.2, 350.2], -9.8, STEADY_DEG)).toBe(2);
    expect(steadyAt([0.002, 0.002], 0, STEADY_DEG)).toBe(0);
    // The sway itself (src/app/easing.ts: 2 degrees each way, once round in 24 s) never passes for rest at 60 frames a second.
    const sway = Array.from({ length: STEADY_FRAMES }, (_, k) => 30 + 2 * Math.sin((2 * Math.PI * (k + 7)) / (24 * 60)));
    expect(steadyAt(sway, 30, STEADY_DEG)).toBe(0);
    expect(STEADY_FRAMES).toBe(240);
    expect(STEADY_DEG).toBe(0.001);
    expect(steadyFailed(30, 31.4123, 240, 'the tap on the hung ornament')).toBe(
      'THE VIEW DID NOT REST ON THE ASKED TURN: asked 30.000 degrees, read 31.412 after 240 frames, during the tap on the hung ornament. A live page left alone sways (src/app/easing.ts); no place was read and nothing was pressed.',
    );
  });

  it('has the touch walk wait so before each of its three presses, on frames and not on the wall, and stop loudly', () => {
    const steady = between('const steadyTurn = async (page, asked, doing) => {', '\n};\n');
    expect(steady).toContain('const at = ${steadyAt.toString()};');
    expect(steady).toContain('requestAnimationFrame(step)');
    expect(steady).toContain('turns.length >= ${STEADY_FRAMES}');
    expect(steady).not.toMatch(/waitForTimeout|setTimeout|Date\.now/);
    expect(steady).toContain('if (!(got.at > 0)) throw new Error(steadyFailed(asked, got.read, got.frames, doing));');
    // The rule run in the page names nothing outside itself.
    expect(steadyAt.toString()).not.toMatch(/STEADY_/);
    const walk = between('async function touchWalk(', '\nasync function touchSeen(');
    const waits = [...walk.matchAll(/await steadyTurn\(page, v1\.turn, '[^']+'\);\n\s+const (\w+) = await pressWhere\(page, /g)].map((m) => m[1]);
    expect(waits).toEqual(['ph', 'pm', 'pd']);
    // The asked turn is the one the view came to rest on after the walk's pinch.
    expect(walk).toContain('await pinch(room, 70, 110);\n  const v1 = await calm();');
  });
});

