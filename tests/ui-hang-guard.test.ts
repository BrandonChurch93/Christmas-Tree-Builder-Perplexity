// Row 175 (kit/REQUESTS.md), the lead's ruling (1771), 5: B, the page's own guard of a hang. Before the commit the
// page asks the scene where the named ball would be drawn, and refuses the hang where that ball lies farther from
// the pointed place than its own radius and the band, where the window does not show it, or where it is not whole
// in the free part. Then nothing hangs and the page says its line; the ring under the mouse takes the same answer.
//
// This file holds the rule by itself (src/ui/first.ts, hangNear and hangWhole) on stand-ins, and pins where the
// page calls it (src/ui/mount.ts). The rule against the scene itself is tests/ui-hang-near.test.ts.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { outOfFree } from '../src/scenes/pointing';
import { hangNear, hangWhole, type HangAsk } from '../src/ui/first';
import { freeArea } from '../src/ui/layout';

const config = raw as unknown as Config;
const BAND = config.screens.minTouchPx;
const ask = (over: Partial<HangAsk> = {}): HangAsk => ({ film: false, pointed: { x: 500, y: 400 }, ball: { x: 500, y: 400, r: 20 }, band: BAND, outside: false, whole: true, ...over });

describe('the guard of a hang: near the pointed place and whole in the free part, else refused', () => {
  it('takes its band from the one place, the least touch size of the config', () => {
    expect(BAND).toBe(44);
  });
  it('lets a ball hang on the pointed place, and anywhere within its radius and the band of it', () => {
    expect(hangNear(ask())).toBe(true);
    expect(hangNear(ask({ ball: { x: 500 + 20 + BAND, y: 400, r: 20 } }))).toBe(true);
    expect(hangNear(ask({ ball: { x: 500, y: 400 - 20 - BAND, r: 20 } }))).toBe(true);
    // Aslant: 3, 4, 5 on the reach of 64.
    expect(hangNear(ask({ ball: { x: 500 + 38.4, y: 400 + 51.2, r: 20 } }))).toBe(true);
  });
  it('refuses a ball one pixel past its radius and the band, to every side', () => {
    expect(hangNear(ask({ ball: { x: 500 + 20 + BAND + 1, y: 400, r: 20 } }))).toBe(false);
    expect(hangNear(ask({ ball: { x: 500 - 20 - BAND - 1, y: 400, r: 20 } }))).toBe(false);
    expect(hangNear(ask({ ball: { x: 500, y: 400 + 20 + BAND + 1, r: 20 } }))).toBe(false);
    expect(hangNear(ask({ ball: { x: 500 + 46, y: 400 + 46, r: 20 } }))).toBe(false);
  });
  it('adds the radius of the ball as it is drawn: a larger ball may lie farther by as much', () => {
    expect(hangNear(ask({ ball: { x: 600, y: 400, r: 20 } }))).toBe(false);
    expect(hangNear(ask({ ball: { x: 600, y: 400, r: 56 } }))).toBe(true);
  });
  it('refuses the far hang of the row: 424 px from the click at the nearest view', () => {
    expect(hangNear(ask({ ball: { x: 500 + 424, y: 400, r: 61 } }))).toBe(false);
  });
  it('refuses a ball the window does not show, one the scene calls outside, and one not whole in the free part', () => {
    expect(hangNear(ask({ ball: null }))).toBe(false);
    expect(hangNear(ask({ outside: true }))).toBe(false);
    expect(hangNear(ask({ whole: false }))).toBe(false);
  });
  it('holds nothing in the film, where nothing was pointed at, and where the host cannot say where a ball is drawn', () => {
    const far = { x: 5000, y: 5000, r: 1 };
    expect(hangNear(ask({ film: true, ball: far, outside: true, whole: false }))).toBe(true);
    expect(hangNear(ask({ film: true, ball: null }))).toBe(true);
    expect(hangNear(ask({ pointed: null, ball: far }))).toBe(true);
    expect(hangNear(ask({ ball: undefined, outside: true, whole: false }))).toBe(true);
  });
  it('takes a band that is no number, or below nothing, as none: the radius alone', () => {
    expect(hangNear(ask({ band: Number.NaN, ball: { x: 520, y: 400, r: 20 } }))).toBe(true);
    expect(hangNear(ask({ band: Number.NaN, ball: { x: 521, y: 400, r: 20 } }))).toBe(false);
    expect(hangNear(ask({ band: -9, ball: { x: 521, y: 400, r: 20 } }))).toBe(false);
  });
});

describe('whole in the free part: the scene\'s own question of the box, at the four outermost places of the ball', () => {
  const window = { width: 1440, height: 900 };
  const free = freeArea(window.width, window.height);
  const out = (x: number, y: number): boolean => outOfFree({ free, window }, x, y);
  const left = free.left * window.width;
  it('a ball in the middle of the free part is whole', () => {
    expect(hangWhole({ x: (left + window.width) / 2, y: 450, r: 30 }, out)).toBe(true);
  });
  it('a ball whose middle is free but whose rim runs under the panel is not whole', () => {
    expect(out(left + 10, 450)).toBe(false);
    expect(hangWhole({ x: left + 10, y: 450, r: 30 }, out)).toBe(false);
    expect(hangWhole({ x: left + 31, y: 450, r: 30 }, out)).toBe(true);
  });
  it('a ball cut by the window\'s right edge or its foot is not whole', () => {
    expect(hangWhole({ x: window.width - 10, y: 450, r: 30 }, out)).toBe(false);
    expect(hangWhole({ x: (left + window.width) / 2, y: free.bottom * window.height - 10, r: 30 }, out)).toBe(false);
  });
  it('asks the four outermost places and no box of its own', () => {
    const asked: string[] = [];
    hangWhole({ x: 100, y: 200, r: 10 }, (x, y) => { asked.push(`${x},${y}`); return false; });
    expect(asked.sort()).toEqual(['100,190', '100,210', '110,200', '90,200']);
  });
});

describe('where the page calls the guard (src/ui/mount.ts)', () => {
  const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
  const part = (from: string, to: string): string => mount.slice(mount.indexOf(from), mount.indexOf(to, mount.indexOf(from) + from.length));
  it('before the commit of a hang: refused, nothing hangs and the page says its line', () => {
    const point = part('  function onPoint(at: number)', '  // ---------- hanging by keys alone');
    const refused = point.indexOf('if (o.at >= 0 && !mayHang(o.at, kind, pointed)) o = { ...o, at: -1 };');
    expect(refused).toBeGreaterThan(point.indexOf('let o = applyHang(d, at, armed ? armed.like : brush, ctx);'));
    expect(point.indexOf('if (o.at >= 0 && commit(o)) {', refused)).toBeGreaterThan(refused);
    expect(point.slice(refused)).toContain('say(noPlaceWords(d, kind, -1, ctx));');
  });
  it('with the pointed place of the press: the click or the tap, and by the keys the ball on the marker\'s own place', () => {
    expect(part('  function onTree(', '  function selectHung(')).toContain("    pointedAt = { x, y };\n    return onPoint(at) !== 'idle';");
    // The ball asked for is the one the press would hang or move: the armed copy's, the carried ball's, else the brush.
    expect(mount).toContain("const mover = armed?.kind === 'move' ? armed.from : -1;\n    const drawn = armed?.kind === 'copy' ? armed.like : (before.ornaments.find((o) => o.at === mover) ?? brush);\n    pointedAt = host.placeDrawn?.(here.at, wouldDraw(drawn, ctx)) ?? host.place?.(here.at) ?? null;\n    const did = onPoint(here.at);");
    // Taken at once, so it serves one press alone.
    expect(part('  function onPoint(at: number)', '  // ---------- hanging by keys alone')).toContain('const pointed = pointedAt;\n    pointedAt = null;');
  });
  it('at the ring under the mouse: where a click would be refused no ring stands; a hung ball is no hang', () => {
    const draw = part('  function drawLand(', "    } else landSeen = '';");
    const held = draw.indexOf('if (p && kind && landAt !== null && !d.ornaments.some((o) => o.at === landAt) && !mayHang(landAt, kind, landPointer)) p = null;');
    // After the ring's place is worked out, whichever way: the last word before it is drawn.
    expect(held).toBeGreaterThan(draw.indexOf('} else p = free && landAt !== null ? drawnPlace(host, landAt) : free;'));
    // Ruling (1779), 6: and for a ball that Move carries, right after, by the same rule.
    expect(draw.indexOf('if (p && !kind && will && landAt !== null && !d.ornaments.some((o) => o.at === landAt) && !mayHang(landAt, will, landPointer)) p = null;')).toBeGreaterThan(held);
    expect(draw.split('mayHang(').length - 1).toBe(2);
  });
  it('asks the scene for the ball and the box, takes the band of the config, and is off in the film', () => {
    const may = part('  function mayHang(', '  let pointedAt');
    expect(may).toContain('if (host.film || !host.placeDrawn) return true;');
    expect(may).toContain('const ball = host.placeDrawn(place, would);');
    expect(may).toContain('const sight = { free: handedFree ?? freeArea(w.width, w.height), window: w };');
    expect(may).toContain('band: config.screens.minTouchPx');
    expect(may).toContain('outside: host.outside?.(place, would) ?? false');
    expect(may).toContain('hangWhole(ball, (x, y) => outOfFree(sight, x, y))');
    // The box is the one handed to the scene, kept where it is handed.
    expect(mount).toContain('    handedFree = free;\n    host.setFree(free);');
  });
  it('holds a Move by the same rule (ruling (1779), 6): refused, nothing moves, Move stays armed, the page says the same line', () => {
    const point = part('  function onPoint(at: number)', '  // ---------- hanging by keys alone');
    expect(point.split('mayHang(').length - 1).toBe(2);
    const asked = point.indexOf('let o = applyMove(d, armed.from, at, ctx);');
    const refused = point.indexOf('if (o.at >= 0 && carried && !mayHang(o.at, carried, pointed)) o = { ...o, at: -1 };');
    expect(asked).toBeGreaterThan(0);
    expect(refused).toBeGreaterThan(asked);
    // The ball asked for is the one that moves.
    expect(point.slice(asked, refused)).toContain('const carried = d.ornaments.find((x) => x.at === from);');
    // Before the tool is let go and before the commit; then the line of the move.
    const let_go = point.indexOf("if (!staysArmed('move', o.at, false)) armed = null;", refused);
    expect(let_go).toBeGreaterThan(refused);
    expect(point.indexOf('if (o.at >= 0 && commit(o)) {', refused)).toBeGreaterThan(let_go);
    expect(point.slice(refused)).toContain('say(noPlaceWords(d, null, from, ctx));');
  });
  it('a ball carried by the keys lands on the marker\'s own place or not at all: no far landing to guard there', () => {
    expect(mount).toContain('applyMove(store.get(), from, next.at, ctx);\n          if (o && o.at === next.at) {');
  });
});
