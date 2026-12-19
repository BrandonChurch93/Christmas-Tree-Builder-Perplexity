// Row 174 of kit/REQUESTS.md, ruling (1680), point 4 (c). Near the tree a click on the fir between two twigs hung
// nothing and the page said nothing (the rooms builder's walk of the 75th: the laptop size, 4.0x, four of four). The
// page now answers such a press at the toast's place: in the Ornaments step only, only where nothing is armed or
// chosen, only inside the scene's box of the tree; a press beside the tree stays silent; never in the film.
// The rule is src/ui/first.ts, noBranchWords; src/ui/mount.ts asks it in onTree. No browser is opened.
import { readdirSync, readFileSync } from 'node:fs';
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

  it('it is told the film, the step, whether the press let go, the scene\'s own box, its answer for the fir and the pointer of the press', () => {
    expect(body).toContain("noBranchWords({ film: !!host.film, step: view.step, held: did, box: host.treeBox?.() ?? null, fir: () => host.firAt?.({ x, y }) ?? null, x, y, pointer: lastPointer }, copy.added);");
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

// Ruling (1711), 4. The box round the whole tree reaches past the fir at its upper corners (the fir is narrow at its
// top, the box as wide as its foot): a press on the wall there was told "No branch right here" ((1683) 2 (b): 401, 47
// at 1024 by 768; 540, 45 at 1280 by 720; 33, 110 at 390 by 844, the page's numbers). The scene now answers whether a
// point lies over the fir (firAt, its outline; tests/scene-fir-outline.test.ts), and the page asks that where it
// asked the box. Here the scene's answer is a stand-in: what the rule does with each answer.
describe('ruling (1711), 4: over the fir is the scene\'s answer; the box stands in where it gives none', () => {
  const corners = [{ x: box.left + 3, y: box.top + 3 }, { x: box.right - 3, y: box.top + 3 }];

  it('a press in an upper corner of the box beside the fir says nothing, by mouse, finger or pen', () => {
    for (const at of corners) {
      // By the box alone it was answered: the blemish.
      expect(noBranchWords(press(at), words)).toBe(words.noBranch);
      for (const pointer of ['mouse', 'touch', 'pen']) expect(noBranchWords(press({ ...at, pointer, fir: () => false }), words)).toBeNull();
    }
    // Beside the fir is beside the fir wherever in the box the press falls.
    expect(noBranchWords(press({ fir: () => false }), words)).toBeNull();
  });

  it('a press over the fir where no ball can hang says the line', () => {
    expect(noBranchWords(press({ fir: () => true }), words)).toBe(words.noBranch);
    expect(noBranchWords(press({ fir: () => true, pointer: 'touch' }), words)).toBe(words.noBranchTouch);
    expect(noBranchWords(press({ fir: () => true, pointer: 'pen' }), words)).toBe(words.noBranchTouch);
    // The scene's answer is the answer: it is not asked of the box a second time.
    expect(noBranchWords(press({ fir: () => true, box: null }), words)).toBe(words.noBranch);
    expect(noBranchWords(press({ fir: () => true, x: box.left - 40 }), words)).toBe(words.noBranch);
  });

  it('where the scene answers null, or a host has no such answer, the box stands in as before', () => {
    for (const fir of [() => null, undefined]) {
      expect(noBranchWords(press({ fir }), words)).toBe(words.noBranch);
      expect(noBranchWords(press({ fir, pointer: 'touch' }), words)).toBe(words.noBranchTouch);
      for (const at of corners) expect(noBranchWords(press({ ...at, fir }), words)).toBe(words.noBranch);
      expect(noBranchWords(press({ fir, x: box.left - 1 }), words)).toBeNull();
      expect(noBranchWords(press({ fir, y: box.bottom + 1 }), words)).toBeNull();
      expect(noBranchWords(press({ fir, box: null }), words)).toBeNull();
      expect(noBranchWords(press({ fir, x: Number.NaN }), words)).toBeNull();
    }
  });

  it('the scene is asked once, and only when the step and the hand are right: never in the film', () => {
    let asks = 0;
    const fir = (): boolean => {
      asks += 1;
      return true;
    };
    expect(noBranchWords(press({ fir, film: true }), words)).toBeNull();
    expect(noBranchWords(press({ fir, held: true }), words)).toBeNull();
    for (const step of ['Tree', 'Lights', 'Garland', 'Topper', 'Room', 'Share', '']) expect(noBranchWords(press({ fir, step }), words)).toBeNull();
    expect(asks).toBe(0);
    expect(noBranchWords(press({ fir }), words)).toBe(words.noBranch);
    expect(asks).toBe(1);
  });

  it('the page asks the scene at this one place, hands the press as it came, and keeps no outline of its own', () => {
    expect(mount.split('host.firAt').length - 1).toBe(1);
    expect(mount.split('firAt').length - 1).toBe(2);
    expect(mount).toContain('  firAt?(at: { x: number; y: number }): boolean | null;');
    // The places that need a rectangle keep the box: the hint's place and the look's name in photo mode.
    expect(mount.split('host.treeBox?.() ?? null').length - 1).toBe(3);
    // No second telling in src/ui ((1531), 4): no file of the interface names the outline's own rules.
    const ui = new URL('../src/ui/', import.meta.url);
    for (const f of readdirSync(ui).filter((n) => n.endsWith('.ts'))) {
      const text = readFileSync(new URL(f, ui), 'utf8');
      expect(text, f).not.toMatch(/\b(firOutline|firShapes|firOver|overFir|firBands)\b/);
      if (f !== 'mount.ts') expect(text, f).not.toContain('firAt');
    }
  });

  it('the page is handed the scene\'s own answer, and the film\'s host is handed none', () => {
    const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
    expect(main.split('firAt').length - 1).toBe(2);
    expect(main).toContain('      treeBox: () => page().treeBox?.() ?? null,\n      firAt: (at) => scene.firAt?.(at) ?? null,\n');
    const scene = readFileSync(new URL('../src/scenes/scene.ts', import.meta.url), 'utf8');
    expect(scene).toContain('  firAt?(at: { x: number; y: number }): boolean | null;');
    // The film's interface is mounted with a host of its own, which names no pick, no box and no such answer: no
    // press is ever told to it, and the rule answers null for the film before the scene is asked.
    const film = readFileSync(new URL('../src/ui/film.ts', import.meta.url), 'utf8');
    const host = film.slice(film.indexOf('    mountUi({'), film.indexOf('      film: FILM_WINDOW,'));
    expect(host.length).toBeGreaterThan(100);
    expect(host).not.toMatch(/firAt|treeBox|pick|outside/);
    expect(film).not.toContain('firAt');
  });
});
