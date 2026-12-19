// Move and Duplicate stay armed when their placing tap finds no room (named to the lead Dec 18, 09:43, fault B).
// Before, the tool let go before the outcome was known: on "no room" the visitor had to find the bar and arm the
// tool again for a second try a finger's width away.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { staysArmed } from '../src/ui/first';

const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const onPoint = ((): string => {
  const a = mount.indexOf('  function onPoint(at: number)');
  return mount.slice(a, mount.indexOf('\n  }\n', a));
})();

describe('whether Move or Duplicate stays armed after its placing tap', () => {
  it('a tap that placed the ball lets the tool go', () => {
    expect(staysArmed('move', 40, false)).toBe(false);
    expect(staysArmed('copy', 0, false)).toBe(false);
    expect(staysArmed('copy', 40, true)).toBe(false);
  });
  it('a tap that found no room there leaves it armed, for a tap beside it', () => {
    expect(staysArmed('move', -1, false)).toBe(true);
    expect(staysArmed('copy', -1, false)).toBe(true);
  });
  it('a move stays armed on a full tree too: it adds no ball', () => {
    expect(staysArmed('move', -1, true)).toBe(true);
  });
  it('a copy on a tree that carries all it may lets go: no tap could place it', () => {
    expect(staysArmed('copy', -1, true)).toBe(false);
  });
});

describe('the page keeps the rule', () => {
  it('neither tool is let go before its outcome is known', () => {
    // Ruling (1779), 6: the page's guard stands between the move's answer and the tool, as for the hang: a move it
    // refuses is a tap that found no room, so Move stays armed (tests/ui-hang-guard.test.ts).
    expect(onPoint).toContain("      let o = applyMove(d, armed.from, at, ctx);\n");
    expect(onPoint).toContain("      if (o.at >= 0 && carried && !mayHang(o.at, carried, pointed)) o = { ...o, at: -1 };\n      // No room there: the tool stays armed for a tap beside it (src/ui/first.ts, staysArmed).\n      if (!staysArmed('move', o.at, false)) armed = null;");
    // Row 175, ruling (1771), 5: the page's guard stands between the hang's answer and the tool: a hang it refuses
    // is a tap that found no room, so the tool stays armed (tests/ui-hang-guard.test.ts).
    expect(onPoint).toContain("      let o = applyHang(d, at, armed ? armed.like : brush, ctx);\n");
    expect(onPoint).toContain("      if (o.at >= 0 && !mayHang(o.at, kind, pointed)) o = { ...o, at: -1 };\n      if (!armed || !staysArmed('copy', o.at, d.ornaments.length >= cat.ornamentMax)) armed = null;");
    expect(onPoint).not.toContain('ctx);\n      armed = null;');
  });
  it('a placed ball is still let go of before the design changes, so the tool is not said to be off', () => {
    for (const made of ['applyMove(d, armed.from, at, ctx);', 'applyHang(d, at, armed ? armed.like : brush, ctx);']) {
      const at = onPoint.indexOf(made);
      expect(at).toBeGreaterThan(0);
      expect(onPoint.slice(at, onPoint.indexOf('commit(o)', at))).toContain('armed = null;');
    }
  });
  it('a press on a hung ball and a tap beside the tree let go as before', () => {
    expect(onPoint).toContain('      armed = null;\n      fresh = null;\n      selectHung(at);');
    const a = mount.indexOf('  function onTree(x: number, y: number)');
    expect(mount.slice(a, mount.indexOf('\n  }\n', a))).toContain('      if (armed) armed = null;');
  });
  it('Escape lets go as before', () => {
    expect(mount).toContain("      else if (armed) {\n        armed = null;\n        drawBars();\n      } else if (host.view().selected !== null) host.changeView({ selected: null });");
  });
  it('the visitor is told in the page\'s own words why nothing was placed', () => {
    // Since decision (1509), 7 the words say which it is: room elsewhere on the tree, or none (tests/ui-none-here.test.ts).
    expect(onPoint).toContain('        say(noPlaceWords(d, null, from, ctx));');
    expect(onPoint).toContain('        say(noPlaceWords(d, kind, -1, ctx));');
  });
});
