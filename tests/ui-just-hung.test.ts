// The ball just hung is not carried by the next drag (decision (1413), which changes (1185), A.1 by one clause):
// after a hang the pointer or the finger rests on the new ball, and the visitor's next drag turns the tree.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { justHung, mayCarry } from '../src/ui/first';

const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');
const between = (from: string, to: string): string => {
  const a = mount.indexOf(from);
  expect(a).toBeGreaterThan(-1);
  return mount.slice(a, mount.indexOf(to, a));
};

describe('which ball is just hung (decision (1413), 2 and 3)', () => {
  it('the ball a hang left selected, in the Ornaments step', () => {
    expect(justHung(7, 'Ornaments', 7)).toBe(7);
  });
  it('none when nothing was hung, when the selection has passed to another ball or to none, and outside the step', () => {
    expect(justHung(null, 'Ornaments', 7)).toBe(null);
    expect(justHung(7, 'Ornaments', 8)).toBe(null);
    expect(justHung(7, 'Ornaments', null)).toBe(null);
    for (const step of ['Themes', 'Tree', 'Lights', 'Garland', 'Topper', 'Base', 'Room']) expect(justHung(7, step, 7)).toBe(null);
  });
  it('is the very ball rule (1185), A.1 would let a finger and a mouse carry: the clause is needed', () => {
    expect(mayCarry('Ornaments', 'touch', 7, 7)).toBe(true);
    expect(mayCarry('Ornaments', 'mouse', 7, 7)).toBe(true);
  });
});

describe('the page keeps the rule (decision (1413))', () => {
  it('a drag begun on the ball just hung takes hold of nothing, by mouse or by finger: it is asked before the old rule', () => {
    const grab = between('    grab(x, y) {', '\n    },');
    expect(grab).toContain('if (at === justHung(fresh, host.view().step, host.view().selected)) return false;');
    expect(grab.indexOf('justHung(')).toBeLessThan(grab.indexOf('mayCarry('));
    expect(grab.indexOf('justHung(')).toBeLessThan(grab.indexOf('carried = {'));
  });
  it('a hang names the new ball after it has selected it, and so does a move by the bar (decision (1426), 3)', () => {
    const point = between('  function onPoint(at: number)', '\n  }\n');
    expect(point).toContain("        selectHung(o.at);\n        fresh = o.at;\n        did = 'hung';");
    // Move's placing tap leaves the finger on the moved ball as a hang does: the first drag begun there turns the tree.
    expect(point).toContain("        selectHung(o.at);\n        fresh = o.at;\n        did = 'moved';");
    expect(point.split('fresh = o.at;').length).toBe(3);
  });
  it('a ball carried by a drag is not just hung: its drop names none, and a press on a hung ball still ends it', () => {
    const drop = between('    drop(x, y) {', '\n    },\n');
    expect(drop).not.toContain('fresh =');
    const point = between('  function onPoint(at: number)', '\n  }\n');
    expect(point).toContain("      armed = null;\n      fresh = null;\n      selectHung(at);");
  });
  it('the ball a move has placed is just hung where it stands now, not where it hung before', () => {
    // Moved from 12 to 40: the page names 40, and the selection is 40.
    expect(justHung(40, 'Ornaments', 40)).toBe(40);
    expect(justHung(40, 'Ornaments', 12)).toBeNull();
  });
  it('a press of its own on a hung ball ends it; so do another selection and another step, when the view is drawn', () => {
    const point = between('  function onPoint(at: number)', '\n  }\n');
    expect(point).toContain('      armed = null;\n      fresh = null;\n      selectHung(at);');
    expect(between('  function drawView(', '\n  }\n')).toContain('    seen = mark;\n    fresh = justHung(fresh, v.step, v.selected);');
  });
  it('over the ball just hung the mouse shows the hand, not the arrows (decision (1191), B.2 follows the rule)', () => {
    const shape = between('  const shapeNow = (): void => {', '\n  };');
    expect(shape).toContain("if (at !== null && at === justHung(fresh, v.step, v.selected)) over = '';");
    expect(shape.indexOf('justHung(')).toBeGreaterThan(shape.indexOf('over = mouseOver('));
  });
});
