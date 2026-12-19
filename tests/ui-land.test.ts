// Decision (1483). On the 68th at 1440 by 900 a ball hangs where it can be seen, yet 8 clicks of 26 land it more
// than two ball widths from the click: it reads as a miss. Now a visitor with a mouse is shown where the ball will
// go before the click: a ring at the hang point the click would take (src/scenes/landing.ts names it), with a thin
// line from the pointer when that point is far. Mouse only; hidden while the tree is dragged, off the tree, over a
// panel or a button, in photo mode and when no ball is chosen; never in the film.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LAND_FAR_BALLS, LAND_LINE_GAP, LAND_PROBES, landAsks, landKey, landLook, type LandAsk } from '../src/ui/land';

// The sheet without its comments: a comment before a row is no part of the row's selector.
const css = readFileSync(new URL('../src/ui/ui.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const body = (from: string, to = '\n  }\n'): string => {
  const a = mount.indexOf(from);
  expect(a).toBeGreaterThan(-1);
  return mount.slice(a, mount.indexOf(to, a));
};
/** Every declaration block of the sheet whose selector list holds `sel` whole. */
const rules = (sel: string): string[] => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1]!.split(',').some((s) => s.trim() === sel)).map((m) => m[2]!);

/** A mouse resting over the tree in the Ornaments step, nothing in the way: the ring is asked for. */
const over: LandAsk = { pointer: 'mouse', buttons: 0, onPicture: true, clear: true, film: false, step: 'Ornaments', armed: null };

describe('when the page asks where a click would hang', () => {
  it('asks for a mouse over the picture in the Ornaments step', () => {
    expect(landAsks(over)).toBe(true);
  });
  it('does not ask for a finger or a pen', () => {
    expect(landAsks({ ...over, pointer: 'touch' })).toBe(false);
    expect(landAsks({ ...over, pointer: 'pen' })).toBe(false);
    expect(landAsks({ ...over, pointer: '' })).toBe(false);
  });
  it('does not ask while a button is held: the tree is dragged', () => {
    expect(landAsks({ ...over, buttons: 1 })).toBe(false);
    expect(landAsks({ ...over, buttons: 2 })).toBe(false);
    expect(landAsks({ ...over, buttons: 4 })).toBe(false);
  });
  it('does not ask over a panel or a button, nor off the picture', () => {
    expect(landAsks({ ...over, onPicture: false })).toBe(false);
  });
  it('does not ask in photo mode, while loading or under a question', () => {
    expect(landAsks({ ...over, clear: false })).toBe(false);
  });
  it('does not ask when no ball is chosen to hang: another step with nothing armed', () => {
    for (const step of ['Tree', 'Lights', 'Garland', 'Topper', 'Base', 'Room']) expect(landAsks({ ...over, step })).toBe(false);
  });
  it('asks in any step while Move or Copy is armed: the click hangs there too', () => {
    for (const step of ['Tree', 'Lights', 'Ornaments', 'Room']) {
      expect(landAsks({ ...over, step, armed: 'move' })).toBe(true);
      expect(landAsks({ ...over, step, armed: 'copy' })).toBe(true);
    }
  });
  it('never asks in the film, armed or not', () => {
    expect(landAsks({ ...over, film: true })).toBe(false);
    expect(landAsks({ ...over, film: true, armed: 'copy' })).toBe(false);
  });
});

describe('the ring and its line', () => {
  const rem = 16;
  it('draws the ring round the place, as wide as the ball and a hair', () => {
    const look = landLook({ x: 400, y: 300, r: 10.5 }, { x: 402, y: 301 }, rem);
    expect(look.size).toBeCloseTo(24, 5);
    expect(look.left + look.size / 2).toBeCloseTo(400, 5);
    expect(look.top + look.size / 2).toBeCloseTo(300, 5);
  });
  it('is smaller than the keys\' ring on the same ball, so the two are told apart by size as well as by line', () => {
    const p = { x: 0, y: 0, r: 10.5 };
    const keys = 2 * (Math.max(p.r * 1.4, 0.7 * rem) + 4);
    expect(landLook(p, { x: 0, y: 0 }, rem).size).toBeLessThan(keys - 8);
  });
  it('keeps a ring that can be seen on a ball drawn very small', () => {
    expect(landLook({ x: 0, y: 0, r: 1 }, { x: 0, y: 0 }, rem).size).toBeCloseTo(2 * (0.3 * rem + 1.5), 5);
  });
  it('says a place is far beyond two ball widths from the pointer, and not within them', () => {
    // A ball 21 px wide: 42 px is the bound at 1440 by 900 (decision (1483), 3). The word is kept for the walks;
    // since ruling (1590), point 4, the line no longer waits for it (tests/ui-land-line.test.ts).
    expect(LAND_FAR_BALLS).toBe(2);
    expect(landLook({ x: 400, y: 300, r: 10.5 }, { x: 400 + 42, y: 300 }, rem).far).toBe(false);
    expect(landLook({ x: 400, y: 300, r: 10.5 }, { x: 400 + 42.5, y: 300 }, rem).far).toBe(true);
  });
  it('draws no line while the pointer is on the ring or inside it', () => {
    expect(landLook({ x: 400, y: 300, r: 10.5 }, { x: 400, y: 300 }, rem).line).toBeNull();
    expect(landLook({ x: 400, y: 300, r: 10.5 }, { x: 400 + 12, y: 300 }, rem).line).toBeNull();
  });
  it('draws a line from just off the pointer to the rim of the ring when the place is far', () => {
    const p = { x: 400, y: 300, r: 10.5 };
    const look = landLook(p, { x: 400 - 60, y: 300 - 80 }, rem); // 100 px away
    expect(look.far).toBe(true);
    const line = look.line!;
    // It begins LAND_LINE_GAP from the pointer, on the way to the place.
    expect(Math.hypot(line.x - 340, line.y - 220)).toBeCloseTo(LAND_LINE_GAP, 5);
    // It ends on the ring's rim, not inside the ring.
    const endX = line.x + Math.cos(line.turn) * line.length;
    const endY = line.y + Math.sin(line.turn) * line.length;
    expect(Math.hypot(endX - p.x, endY - p.y)).toBeCloseTo(look.size / 2, 5);
    expect(line.turn).toBeCloseTo(Math.atan2(80, 60), 8);
  });
  it('the line follows the pointer: another pointer, another line, the same ring', () => {
    const p = { x: 400, y: 300, r: 10.5 };
    const a = landLook(p, { x: 300, y: 300 }, rem);
    const b = landLook(p, { x: 400, y: 180 }, rem);
    expect(a.left).toBe(b.left);
    expect(a.line!.turn).toBeCloseTo(0, 8);
    expect(b.line!.turn).toBeCloseTo(Math.PI / 2, 8);
  });
});

describe('when the scene is asked again', () => {
  const probes = [{ x: 10, y: 20 }, null, { x: 30.04, y: 40 }];
  const key = landKey(probes, 3, 'Ornaments', '');
  it('is the same key while nothing moved and nothing changed', () => {
    expect(landKey([{ x: 10, y: 20 }, null, { x: 30.04, y: 40 }], 3, 'Ornaments', '')).toBe(key);
  });
  it('changes after a turn or a zoom: a probe moved, went behind the tree or came round', () => {
    expect(landKey([{ x: 10.2, y: 20 }, null, { x: 30.04, y: 40 }], 3, 'Ornaments', '')).not.toBe(key);
    expect(landKey([null, null, { x: 30.04, y: 40 }], 3, 'Ornaments', '')).not.toBe(key);
    expect(landKey([{ x: 10, y: 20 }, { x: 1, y: 1 }, { x: 30.04, y: 40 }], 3, 'Ornaments', '')).not.toBe(key);
  });
  it('changes after a hang, a move, a remove or an undo, and with another tile', () => {
    expect(landKey(probes, 4, 'Ornaments', '')).not.toBe(key);
  });
  it('changes with the step and with Move or Copy armed or let go', () => {
    expect(landKey(probes, 3, 'Room', '')).not.toBe(key);
    expect(landKey(probes, 3, 'Ornaments', 'move12')).not.toBe(key);
    expect(landKey(probes, 3, 'Ornaments', 'copy')).not.toBe(key);
    expect(landKey(probes, 3, 'Ornaments', 'move12')).not.toBe(landKey(probes, 3, 'Ornaments', 'move13'));
  });
  it('watches a few hang points, not the whole tree', () => {
    expect(LAND_PROBES.length).toBeGreaterThanOrEqual(3);
    expect(LAND_PROBES.length).toBeLessThanOrEqual(8);
  });
});

describe('the page', () => {
  it('asks the scene by the two calls of the click: the pick, then landingOf with the chosen ball or the armed tool', () => {
    const draw = body('function drawLand(');
    expect(draw).toMatch(/host\.pick\(landPointer\.x, landPointer\.y\)/);
    expect(draw).toMatch(/landingOf\(d, at, kind, armed\?\.kind === 'move' \? armed\.from : -1, cat, config\.seed\)/);
    expect(draw).toMatch(/const kind = armed\?\.kind === 'move' \? null : armed \? armed\.like : brush;/);
    expect(draw).toMatch(/landAsks\(\{ pointer: 'mouse', buttons: 0, onPicture: true, clear: clear\(\), film: !!host\.film, step: v\.step, armed: armed\?\.kind \?\? null \}\)/);
  });
  it('asks the scene again only when the mouse moved or the key changed: one answer a frame at most', () => {
    const draw = body('function drawLand(');
    expect(draw).toMatch(/if \(moved \|\| key !== landSeen\) \{/);
    expect(draw.match(/landingOf\(/g)).toHaveLength(1);
    // Two callers: the mouse's own frame and the view's frame.
    expect(mount.match(/drawLand\(true\);/g)).toHaveLength(1);
    expect(mount.match(/if \(landPointer\) drawLand\(\);/g)).toHaveLength(1);
    expect(body('const shapeNow = ', '\n  };\n')).toMatch(/drawLand\(true\);/);
  });
  it('takes the pointer only from a mouse over the picture with no button down', () => {
    const move = body('const onAnyMove = ', '\n  };\n');
    expect(move).toMatch(/if \(e\.pointerType === 'mouse' && e\.buttons === 0 && onPicture\(e\)\) \{[\s\S]*?landPointer = \{ x: e\.clientX, y: e\.clientY \};/);
    expect(move).toMatch(/\} else if \(landPointer\) landOff\(\);/);
    // Nowhere else but the mouse let go over the picture.
    expect(mount.match(/landPointer = \{/g)).toHaveLength(2);
    expect(body('const onAnyUp = ', '\n  };\n')).toMatch(/if \(e\.type === 'pointerup' && e\.pointerType === 'mouse' && e\.buttons === 0 && onPicture\(e\)\) \{/);
  });
  it('hides the ring at any press (a drag may begin; a finger has no ring) and as the mouse leaves the picture', () => {
    expect(body('const onAnyDown = ', '\n  };\n')).toMatch(/lastPointer = e\.pointerType \|\| 'mouse';\n[^\n]*\n    landOff\(\);/);
    expect(body('const onAnyOut = ', '\n  };\n')).toMatch(/if \(e\.pointerType === 'mouse' && onPicture\(e\)\) landOff\(\);/);
    expect(mount).toMatch(/window\.addEventListener\('pointerout', onAnyOut, \{ capture: true, passive: true \}\);/);
    expect(mount).toMatch(/window\.removeEventListener\('pointerout', onAnyOut, \{ capture: true \}\);/);
  });
  it('makes the ring only when it is first shown: the page of a visit without a mouse, and the film\'s, never holds it', () => {
    expect(mount).not.toMatch(/id="land/);
    const draw = body('function drawLand(');
    expect(draw.indexOf('if (!p) {')).toBeGreaterThan(-1);
    expect(draw.indexOf('if (!p) {')).toBeLessThan(draw.indexOf("document.createElement('div')"));
  });
  it('draws the ring apart from the ring of a chosen ball and from the keys\' ring, and takes no pointer', () => {
    const [ring] = rules('#land');
    expect(ring).toBeDefined();
    expect(ring).toMatch(/pointer-events:none/);
    expect(ring).toMatch(/border:1\.5px solid rgba\(255,250,240/);
    expect(ring).not.toMatch(/gold/);
    expect(rules('#marker .ring')[0]).toMatch(/var\(--gold-hi\)/);
    expect(rules('#cursor')[0]).toMatch(/dashed var\(--gold-hi\)/);
    expect(rules('#land-line')[0]).toMatch(/pointer-events:none/);
    expect(rules('#land[hidden]')[0]).toMatch(/display:none/);
    expect(rules('#land-line[hidden]')[0]).toMatch(/display:none/);
  });
  it('draws the line to a far ring as the ring\'s own stroke in dashes: white on dark, and no thicker than the ring (decision (1505), 2)', () => {
    const [ring] = rules('#land');
    const [line] = rules('#land-line');
    const white = /border:([\d.]+)px solid (rgba\(255,250,240,[\d.]+\))/.exec(ring)!;
    const dark = /box-shadow:0 0 0 ([\d.]+)px (rgba\(13,11,9,[\d.]+\))/.exec(ring)!;
    // The white is the ring's, as wide as the ring's border; the line lies on its own middle.
    const high = /(^|;)height:([\d.]+)px/.exec(line)!;
    expect(Number(high[2])).toBe(Number(white[1]));
    expect(line).toContain(`margin-top:-${String(Number(high[2]) / 2).replace(/^0/, '')}px`);
    expect(line).toMatch(/transform-origin:0 50%/);
    // Dashes of the ring's white with the ring's dark between them: seen on the pale wall and on the fir alike.
    const dashes = /background:repeating-linear-gradient\(90deg,(rgba\([^)]+\)) 0 (\d+)px,(rgba\([^)]+\)) \2px (\d+)px\)/.exec(line)!;
    expect(dashes[1]).toBe(white[2]);
    expect(dashes[3]).toBe(dark[2]);
    expect(Number(dashes[2])).toBeGreaterThanOrEqual(3);
    expect(Number(dashes[4]) - Number(dashes[2])).toBeLessThan(Number(dashes[2]));
    // The dark hairline round it is the ring's dark; the whole is no thicker than the ring's stroke.
    const hair = /box-shadow:0 0 0 ([\d.]+)px (rgba\(13,11,9,[\d.]+\))/.exec(line)!;
    expect(hair[2]).toBe(dark[2]);
    expect(Number(high[2]) + 2 * Number(hair[1])).toBeLessThanOrEqual(Number(white[1]) + Number(dark[1]));
    expect(line).not.toMatch(/dotted|filter:/);
  });
  it('eases nowhere, with reduced motion or without: the ring and its line are out of the .01 ms transition every element has there', () => {
    // MEASURED at 1440 by 900 with reduced motion: after a move of 240 px the ring's style named the new place and
    // its box was still the old one at the first reading. The sheet's own row for reduced motion gives every
    // element a transition of .01 ms on all its properties.
    expect(css).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{transition-duration:\.01ms !important/);
    for (const sel of ['#land', '#land-line']) expect(rules(sel)[0]).toMatch(/(^|;)transition:none(;|$)/);
    for (const sel of ['#land', '#land::before', '#land-line']) for (const r of rules(sel)) expect(r.replace('transition:none', '')).not.toMatch(/transition|animation/);
  });
  it('takes the keys\' ring and the chosen ball\'s ring, bar, name and word out of that transition too: none has one of its own (decision (1505), 4)', () => {
    const placed = ['#cursor', '#marker .ring', '#marker .mk-bar', '#marker .mk-tag', '#marker .mk-word'];
    expect(css).toContain(`${placed.join(',')}{transition:none}`);
    // None of the five names a transition or an animation in a row of its own: the row above takes nothing away
    // from a visit with motion.
    for (const sel of placed) for (const r of rules(sel).filter((x) => x !== 'transition:none')) expect(r).not.toMatch(/transition|animation/);
    // Each is placed by its style, frame by frame.
    expect(mount).toMatch(/\$\('\.ring'\)\.style\.cssText = `left:/);
    expect(mount).toMatch(/cursor\.style\.cssText = `left:/);
    expect(mount).toMatch(/bar\.style\.left = /);
    expect(mount).toMatch(/tag\.style\.left = /);
    expect(mount).toMatch(/word\.style\.left = /);
  });
  it('has no row under the film', () => {
    expect(css).not.toMatch(/\.film[^{]*#land/);
    expect(css).not.toMatch(/#land[^{]*\.film/);
  });
});
