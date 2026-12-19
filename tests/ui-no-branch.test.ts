// Row 174 of kit/REQUESTS.md, ruling (1680), point 4 (c). Near the tree a click on the fir between two twigs hung
// nothing and the page said nothing (the rooms builder's walk of the 75th: the laptop size, 4.0x, four of four). The
// page now answers such a press at the toast's place: in the Ornaments step only, only where nothing is armed or
// chosen, only inside the scene's box of the tree; a press beside the tree stays silent; never in the film.
// The rule is src/ui/first.ts, noBranchWords; src/ui/mount.ts asks it in onTree. No browser is opened.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { copy } from '../src/ui/copy';
import { noBranchWords, type NoBranchAsk } from '../src/ui/first';

const words = copy.added;
/** The scene's box of the tree in a window of 1440 by 900: made-up numbers, a box as the scene gives it. */
const box = { left: 520, top: 60, right: 1180, bottom: 840 };
const press = (over: Partial<NoBranchAsk> = {}): NoBranchAsk => ({ film: false, step: 'Ornaments', held: false, box, x: 850, y: 450, pointer: 'mouse', ...over });
const mount = readFileSync(new URL('../src/ui/mount.ts', import.meta.url), 'utf8');

describe('row 174: a press on the fir that met no branch is answered', () => {
  it('the words are the ruled ones, to the letter', () => {
    expect(words.noBranch).toBe('No branch right here. Move until the white ring shows, then click.');
    expect(words.noBranchTouch).toBe('No branch right here. Tap a little to one side.');
    // Neither is the line of no free spot, nor a line that asks for a ball to come off.
    expect(words.noBranch).not.toBe(words.noneHere);
    expect(words.noBranchTouch).not.toBe(words.noneHere);
    for (const line of [words.noBranch, words.noBranchTouch]) expect(line).not.toMatch(/take one off|smaller|no room/i);
  });

  it('by mouse the line names the white ring; a finger and a pen, which have no ring before the tap, are told to tap beside', () => {
    expect(noBranchWords(press(), words)).toBe(words.noBranch);
    expect(noBranchWords(press({ pointer: 'touch' }), words)).toBe(words.noBranchTouch);
    expect(noBranchWords(press({ pointer: 'pen' }), words)).toBe(words.noBranchTouch);
    expect(words.noBranch).toMatch(/white ring/);
    expect(words.noBranchTouch).not.toMatch(/ring|click/i);
  });

  it('a press beside the tree stays silent on every side of the box; the box\'s own rim is the tree', () => {
    expect(noBranchWords(press({ x: box.left - 1 }), words)).toBeNull();
    expect(noBranchWords(press({ x: box.right + 1 }), words)).toBeNull();
    expect(noBranchWords(press({ y: box.top - 1 }), words)).toBeNull();
    expect(noBranchWords(press({ y: box.bottom + 1 }), words)).toBeNull();
    for (const [x, y] of [[box.left, box.top], [box.right, box.bottom], [box.left, box.bottom], [box.right, box.top]] as const) expect(noBranchWords(press({ x, y }), words)).toBe(words.noBranch);
    // A point that is no number is not on the tree.
    expect(noBranchWords(press({ x: Number.NaN }), words)).toBeNull();
  });

  it('where the scene gives no box the page says nothing: it does not guess where the fir stands', () => {
    expect(noBranchWords(press({ box: null }), words)).toBeNull();
  });

  it('in the Ornaments step only', () => {
    for (const step of ['Tree', 'Lights', 'Garland', 'Topper', 'Room', 'Share', '']) expect(noBranchWords(press({ step }), words)).toBeNull();
    expect(noBranchWords(press({ step: 'Ornaments' }), words)).not.toBeNull();
  });

  it('only where nothing was armed or chosen: the press that lets go says nothing, as before', () => {
    expect(noBranchWords(press({ held: true }), words)).toBeNull();
    expect(noBranchWords(press({ held: true, pointer: 'touch' }), words)).toBeNull();
  });

  it('never in the film', () => {
    expect(noBranchWords(press({ film: true }), words)).toBeNull();
    expect(noBranchWords(press({ film: true, pointer: 'touch' }), words)).toBeNull();
  });
});

describe('row 174: the page asks the rule in onTree, and changes nothing else of the press', () => {
  const from = mount.indexOf('function onTree(x: number, y: number): boolean {');
  const body = mount.slice(from, mount.indexOf('function selectHung(', from));

  it('the ask stands in the branch of a press that met no hang point, after the letting go and before its answer', () => {
    expect(from).toBeGreaterThan(0);
    const none = body.indexOf('if (at === null) {');
    const lets = body.indexOf('const did = armed !== null || view.selected !== null;');
    const ask = body.indexOf('const none = noBranchWords(');
    const says = body.indexOf('if (none !== null) say(none);');
    const back = body.indexOf('return did;');
    expect(none).toBeGreaterThan(0);
    expect(lets).toBeGreaterThan(none);
    expect(ask).toBeGreaterThan(lets);
    expect(says).toBeGreaterThan(ask);
    expect(back).toBeGreaterThan(says);
    // The one ask of the page.
    expect(mount.split('noBranchWords(').length - 1).toBe(1);
  });

  it('it is told the film, the step, whether the press let go, the scene\'s own box and the pointer of the press', () => {
    expect(body).toContain("noBranchWords({ film: !!host.film, step: view.step, held: did, box: host.treeBox?.() ?? null, x, y, pointer: lastPointer }, copy.added);");
  });

  it('the line goes to the toast, which has its clock and is spoken', () => {
    expect(mount).toContain('<div id="toast" role="status" aria-live="polite"></div>');
    expect(mount).toMatch(/function say\(text: string, link = ''\): void \{\s+toast\.innerHTML = esc\(text\)/);
  });

  it('the tap stays a half of a double tap: the press that met no branch still answers that it did nothing', () => {
    // src/app/input.ts: a click the host answers true is no half of a double tap, which comes closer.
    const after = body.slice(body.indexOf('if (none !== null) say(none);'));
    expect(after.trimStart().startsWith('if (none !== null) say(none);\n      return did;')).toBe(true);
  });

  it('a press that met a hang point is not asked: its own lines stand (no free spot, no room)', () => {
    const point = body.slice(body.indexOf('return did;'));
    expect(point).not.toContain('noBranchWords');
    expect(point).toContain("return onPoint(at) !== 'idle';");
  });
});
