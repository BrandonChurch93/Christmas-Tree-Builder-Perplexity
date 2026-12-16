// Row 94, a review control: the Real units switch. The address rule (src/app/realUnits.ts), the switch itself with a
// stand-in for the page (src/ui/units.ts), and where it is mounted: the live page only.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BACK_WORD, BACK_WORDS, MODE_PROBE, MODE_WORD, UNITS_ALL, UNITS_WORD, backAddress, probeAddress, unitsAddress, unitsOn } from '../src/app/realUnits';
import { LOOK_OPENS_REAL, LOOK_PLAIN } from '../src/core/lookSettings';
import { copy } from '../src/ui/copy';
import { UNDER_GAP, mountRealUnits, stepUnder } from '../src/ui/units';

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('the address of the Real units switch', () => {
  // The tests below that hand the lay as `false` speak of a page that opens on the stand-ins, whatever the
  // constant says: the constant is the lead's to turn (decision (439), point 3) and no test here pins it.
  it('reads the switch as on only when the look word names all, where a page opens on the stand-ins', () => {
    expect([UNITS_WORD, UNITS_ALL]).toEqual(['look', 'all']);
    expect(unitsOn('', false)).toBe(false);
    expect(unitsOn('?level=high', false)).toBe(false);
    expect(unitsOn('?look=fraser', false)).toBe(false);
    expect(unitsOn('?look=', false)).toBe(false);
    expect(unitsOn('?look=all', false)).toBe(true);
    expect(unitsOn('?level=high&look=all&scene=blockout', false)).toBe(true);
    expect(unitsOn('?look=fraser,all', false)).toBe(true);
  });

  it('adds look=all and keeps every other word, in its order and spelling, and what follows the #', () => {
    expect(unitsAddress('https://site.example/', true)).toBe('https://site.example/?look=all');
    expect(unitsAddress('https://site.example/tree/index.html', true)).toBe('https://site.example/tree/index.html?look=all');
    expect(unitsAddress('https://site.example/?level=high&still=2', true)).toBe('https://site.example/?level=high&still=2&look=all');
    expect(unitsAddress('https://site.example/?level=high#d=AbC_-9', true)).toBe('https://site.example/?level=high&look=all#d=AbC_-9');
    expect(unitsAddress('https://site.example/#d=AbC?x', true)).toBe('https://site.example/?look=all#d=AbC?x');
    // A word spelled in its own way is not written again in another.
    expect(unitsAddress('https://site.example/?busy=species:noble:40&a=%20b', true)).toBe('https://site.example/?busy=species:noble:40&a=%20b&look=all');
    // A look word that named some units is replaced by all, once.
    expect(unitsAddress('https://site.example/?look=fraser&level=low', true)).toBe('https://site.example/?level=low&look=all');
    expect(unitsAddress('https://site.example/?look=all', true)).toBe('https://site.example/?look=all');
  });

  it('takes the look word off and keeps every other word; with no word left the ? goes too, where a page opens on the stand-ins', () => {
    expect(unitsAddress('https://site.example/?look=all', false, false)).toBe('https://site.example/');
    expect(unitsAddress('https://site.example/?level=high&look=all&still=2#d=AbC', false, false)).toBe('https://site.example/?level=high&still=2#d=AbC');
    expect(unitsAddress('https://site.example/?look=fraser,room&look=all', false, false)).toBe('https://site.example/');
    expect(unitsAddress('https://site.example/?looks=1&look', false, false)).toBe('https://site.example/?looks=1');
    expect(unitsAddress('https://site.example/', false, false)).toBe('https://site.example/');
  });

  it('goes there and back to the address it started from, where a page opens on the stand-ins', () => {
    for (const address of ['https://site.example/', 'https://site.example/?level=high', 'https://site.example/a/?scene=blockout&level=low#d=Zz']) {
      const on = unitsAddress(address, true, false);
      expect(unitsOn(new URL(on).search, false), address).toBe(true);
      expect(unitsAddress(on, false, false), address).toBe(address);
      expect(unitsOn(new URL(unitsAddress(on, false, false)).search, false), address).toBe(false);
    }
  });

  it('follows the flip: on a page that opens real the switch reads on with no look word, and off writes look=plain', () => {
    // Decision (336): on and off come from the one call every reader of the look word asks (lookSearch), and while
    // the constant says a page with no look word opens real, off is written as look=plain. The constant is the
    // lead's to turn (decision (439), point 3): this test follows it and does not pin it.
    expect(unitsOn('')).toBe(LOOK_OPENS_REAL);
    expect(LOOK_PLAIN).toBe('plain');
    expect(read('src/app/realUnits.ts')).toContain('new URLSearchParams(lookSearch(search, opensReal)).get(UNITS_WORD)');
    // The page opens real: no look word is on, plain is off, a word that names some units is off, all is on.
    expect(unitsOn('', true)).toBe(true);
    expect(unitsOn('?level=high&scene=blockout', true)).toBe(true);
    expect(unitsOn('?look=', true)).toBe(true);
    expect(unitsOn('?look=plain', true)).toBe(false);
    expect(unitsOn('?look=fraser', true)).toBe(false);
    expect(unitsOn('?look=all', true)).toBe(true);
    // Off writes look=plain in the look word's place, once, and keeps every other word and what follows the #.
    expect(unitsAddress('https://site.example/', false, true)).toBe('https://site.example/?look=plain');
    expect(unitsAddress('https://site.example/?look=all', false, true)).toBe('https://site.example/?look=plain');
    expect(unitsAddress('https://site.example/?level=high&look=all&still=2#d=AbC', false, true)).toBe('https://site.example/?level=high&still=2&look=plain#d=AbC');
    expect(unitsAddress('https://site.example/?look=plain', false, true)).toBe('https://site.example/?look=plain');
    // On writes look=all as ever, so the address says what it draws whatever the constant says later.
    expect(unitsAddress('https://site.example/?look=plain&level=low', true, true)).toBe('https://site.example/?level=low&look=all');
    // There and back: each press changes what the switch reads, under either state of the constant.
    for (const opensReal of [false, true]) {
      for (const address of ['https://site.example/', 'https://site.example/?level=high', 'https://site.example/a/?scene=blockout&level=low#d=Zz', 'https://site.example/?look=plain', 'https://site.example/?look=all']) {
        const was = unitsOn(new URL(address).search, opensReal);
        const pressed = unitsAddress(address, !was, opensReal);
        expect(unitsOn(new URL(pressed).search, opensReal), `${address} ${opensReal}`).toBe(!was);
        const again = unitsAddress(pressed, was, opensReal);
        expect(unitsOn(new URL(again).search, opensReal), `${address} ${opensReal}`).toBe(was);
      }
    }
    // The way back from the probe may carry the word plain: it is a look word of the known form.
    expect(backAddress(probeAddress('https://site.example/?look=plain'))).toBe('https://site.example/?look=plain');
    // While the constant says no, nothing is written that was not written before.
    expect(unitsAddress('https://site.example/?look=all', false, false)).toBe('https://site.example/');
  });
});

// A stand-in for the page: only what the switch asks of it.
interface El { tag: string; className: string; id: string; type: string; textContent: string; dataset: Record<string, string>; attrs: Record<string, string>; kids: El[]; heard: Record<string, () => void>; ownerDocument: { createElement(tag: string): El }; setAttribute(n: string, v: string): void; append(el: El): void; addEventListener(n: string, f: () => void): void }
const doc = { createElement: (tag: string): El => el(tag) };
function el(tag: string): El {
  const e: El = {
    tag, className: '', id: '', type: '', textContent: '', dataset: {}, attrs: {}, kids: [], heard: {}, ownerDocument: doc,
    setAttribute: (n, v) => { e.attrs[n] = v; },
    append: (k) => { e.kids.push(k); },
    addEventListener: (n, f) => { e.heard[n] = f; },
  };
  return e;
}
const mounted = (href: string): { root: El; button: El; went: string[] } => {
  const root = el('div');
  const went: string[] = [];
  const at = { href, search: new URL(href).search, assign: (a: string) => { went.push(a); } };
  const button = mountRealUnits(root as unknown as HTMLElement, at) as unknown as El;
  return { root, button, went };
};

describe('the Real units switch', () => {
  it('follows the lay on an address with no look word, and says Real units: off, and one press loads the page with look=all, where a page opens on the stand-ins; on, and one press loads it with look=plain, where it opens real', () => {
    const { root, button, went } = mounted('https://site.example/?level=high#d=AbC');
    expect(root.kids).toHaveLength(1);
    expect(root.kids[0]).toMatchObject({ tag: 'div', className: 'hud', id: 'hud-review' });
    // Row 144: Measure this device stands in the same holder, before the switch; the switch is last, at the right.
    expect(root.kids[0]!.kids).toHaveLength(2);
    expect(root.kids[0]!.kids[1]).toBe(button);
    expect(button).toMatchObject({ tag: 'button', type: 'button', className: 'pill review', attrs: { role: 'switch', 'aria-checked': LOOK_OPENS_REAL ? 'true' : 'false' }, dataset: { review: 'units' } });
    expect(button.kids.map((k) => k.textContent)).toEqual(['', 'Real units']);
    expect(copy.added.review.realUnits).toBe('Real units');
    button.heard.click!();
    expect(went).toEqual([LOOK_OPENS_REAL ? 'https://site.example/?level=high&look=plain#d=AbC' : 'https://site.example/?level=high&look=all#d=AbC']);
    // A second press while the page is on its way out loads nothing more.
    button.heard.click!();
    expect(went).toHaveLength(1);
  });

  it('is on where the address names all, and one press loads the page with the word taken off, or with look=plain in its place where a page opens real', () => {
    const { button, went } = mounted('https://site.example/?look=all&level=high');
    expect(button.attrs['aria-checked']).toBe('true');
    button.heard.click!();
    expect(went).toEqual([LOOK_OPENS_REAL ? 'https://site.example/?level=high&look=plain' : 'https://site.example/?level=high']);
  });

  it('reads and writes no saved copy, and keeps no time', () => {
    for (const file of ['src/app/realUnits.ts', 'src/ui/units.ts']) {
      const code = read(file).split('\n').filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*')).join('\n');
      for (const word of ['localStorage', 'sessionStorage', 'Storage', 'indexedDB', 'cookie', 'setTimeout', 'setInterval']) expect(code.includes(word), `${file}: ${word}`).toBe(false);
    }
  });

  it('is named a review control in the code, and is mounted by the live page alone: once, where the interface is mounted', () => {
    for (const file of ['src/app/realUnits.ts', 'src/ui/units.ts']) expect(read(file)).toMatch(/^\/\/ A REVIEW CONTROL \(row 94 of kit\/REQUESTS\.md\)/);
    const main = read('src/main.ts');
    expect(main.split('mountRealUnits(').length - 1).toBe(1);
    expect(main).toContain("const withUi = blockout && mode === 'live';");
    const branch = main.slice(main.indexOf('if (withUi && store && easer && scene.view) {'));
    expect(branch.indexOf('ui = mountUi({')).toBeGreaterThan(0);
    expect(branch.indexOf('mountRealUnits(ui.root, location);')).toBeGreaterThan(branch.indexOf('ui = mountUi({'));
    // The film's interface and the mount it shares with the live page do not know the switch.
    for (const file of ['src/ui/film.ts', 'src/ui/mount.ts', 'src/ui/steps.ts', 'src/ui/loader.ts']) {
      for (const word of ['mountRealUnits', 'hud-review', 'realUnits']) expect(read(file).includes(word), `${file}: ${word}`).toBe(false);
    }
    // And a film frame hides it by rule, should a page ever hold both.
    expect(read('src/ui/ui.css')).toContain('#app[data-state="photo"] #hud-review,#app.film #hud-review{display:none}');
  });
});

describe('the Real units switch under a notice', () => {
  // The phone, as read on the page at 390 by 844: the switch 277 to 378 across, 66 to 98 down; a notice from 68 down.
  const pill = { left: 277, top: 66, right: 378, bottom: 98 };
  const noticeOf = (width: number, height = 43) => ({ left: 195 - width / 2, top: 68, right: 195 + width / 2, bottom: 68 + height });

  it('stays where it is with no notice, and with one that stands beside it', () => {
    expect(stepUnder(null, pill)).toBe(0);
    expect(stepUnder(noticeOf(120), pill)).toBe(0);
    expect(stepUnder(noticeOf(164), pill)).toBe(0); // its right end at 277: the two touch, none lies over the other
  });

  it('steps down under a notice that would lie over it, whatever its length and height', () => {
    for (const [width, height] of [[166, 43], [172, 43], [358, 43], [358, 64], [358, 120]] as const) {
      const n = noticeOf(width, height);
      const step = stepUnder(n, pill);
      expect(step, `${width} by ${height}`).toBe(n.bottom + UNDER_GAP - pill.top);
      // Where it stands then, the notice ends UNDER_GAP over it: the finger's room over the pill (6 px and 1, the
      // ::after of .pill.review in src/ui/ui.css) is clear of the notice too.
      expect(pill.top + step - n.bottom).toBe(UNDER_GAP);
      expect(UNDER_GAP).toBeGreaterThan(7);
    }
  });

  it('stays where a notice stands far over it or far under it', () => {
    expect(stepUnder({ left: 0, top: 0, right: 390, bottom: 50 }, pill)).toBe(0);
    expect(stepUnder({ left: 0, top: 700, right: 390, bottom: 743 }, pill)).toBe(0);
  });

  it('on the page: the step is marked while the notice stands and taken off after, and the place is read as laid out', () => {
    // A root that knows its notice, and a MutationObserver that keeps the call it was given.
    let seen: (() => void) | null = null;
    const was = (globalThis as { MutationObserver?: unknown }).MutationObserver;
    (globalThis as { MutationObserver?: unknown }).MutationObserver = class { constructor(call: () => void) { seen = call; } observe(): void {} };
    try {
      const shown = { on: false };
      const toast = { offsetLeft: 16, offsetTop: 68, offsetWidth: 358, offsetHeight: 64, classList: { contains: (c: string) => c === 'show' && shown.on } };
      const root = el('div') as El & { querySelector: (q: string) => unknown };
      root.querySelector = (q) => (q === '#toast' ? toast : null);
      const style: Record<string, string> = {};
      const made = doc.createElement;
      doc.createElement = (tag: string): El => Object.assign(made(tag), tag === 'div' ? { offsetLeft: 277, offsetTop: 66, offsetWidth: 101, offsetHeight: 32, style: { setProperty: (n: string, v: string) => { style[n] = v; } } } : {});
      try {
        mountRealUnits(root as unknown as HTMLElement, { href: 'https://site.example/', search: '', assign: () => {} });
      } finally {
        doc.createElement = made;
      }
      const holder = root.kids[0]!;
      expect(holder.dataset.under).toBeUndefined();
      shown.on = true;
      seen!();
      expect(holder.dataset.under).toBe('notice');
      expect(style['--under']).toBe(`${68 + 64 + UNDER_GAP - 66}px`);
      shown.on = false;
      seen!();
      expect(holder.dataset.under).toBeUndefined();
    } finally {
      (globalThis as { MutationObserver?: unknown }).MutationObserver = was;
    }
  });

  it('the style sheet moves the switch by that step and by nothing else, down at once and back after the fade', () => {
    const css = read('src/ui/ui.css');
    // Down at once, with no slide during which the notice would lie over it; back only after the notice's own fade.
    expect(css).toContain('#hud-review[data-under="notice"]{transform:translateY(var(--under,0px));transition:none}');
    expect(css).toContain('right:var(--inset);transition:transform .2s ease .2s}');
    expect(css).toMatch(/#toast\{[^}]*transition:opacity \.2s ease,transform \.2s ease;/);
    expect(css.split('data-under').length - 1).toBe(1);
  });
});

// Row 144, a second review control: Measure this device. Its address rule, the button, and the probe's way back.
describe('the address of Measure this device', () => {
  it('adds mode=probe and look=all, keeps every other word in its order and spelling, and carries the way back', () => {
    expect([MODE_WORD, MODE_PROBE, BACK_WORD]).toEqual(['mode', 'probe', 'back']);
    expect(probeAddress('https://site.example/')).toBe('https://site.example/?mode=probe&look=all&back=');
    expect(probeAddress('https://site.example/?level=high&still=2#d=AbC_-9')).toBe('https://site.example/?level=high&still=2&mode=probe&look=all&back=#d=AbC_-9');
    expect(probeAddress('https://site.example/?busy=species:noble:40&a=%20b')).toBe('https://site.example/?busy=species:noble:40&a=%20b&mode=probe&look=all&back=');
    // The look and mode words the page held are replaced once, and go along in the back word as they were.
    expect(probeAddress('https://site.example/?look=fraser,room&level=low')).toBe('https://site.example/?level=low&mode=probe&look=all&back=look%3Dfraser%2Croom');
    expect(probeAddress('https://site.example/?look=plain')).toBe('https://site.example/?mode=probe&look=all&back=look%3Dplain');
    expect(probeAddress('https://site.example/?mode=live&look=all&x=1')).toBe('https://site.example/?x=1&mode=probe&look=all&back=mode%3Dlive%26look%3Dall');
    // A back word already there is not carried twice.
    expect(probeAddress('https://site.example/?back=look%3Dtrim&level=low')).toBe('https://site.example/?level=low&mode=probe&look=all&back=');
    for (const address of ['https://site.example/', 'https://site.example/?look=fraser&level=low#d=Zz']) {
      const search = new URLSearchParams(new URL(probeAddress(address)).search);
      expect([search.get('mode'), search.get('look'), search.has('back')], address).toEqual(['probe', 'all', true]);
      expect(unitsOn(new URL(probeAddress(address)).search), address).toBe(true);
    }
  });

  it('gives the way back to the page as it was: the probe\'s words off, the page\'s own look and mode words back', () => {
    for (const address of [
      'https://site.example/',
      'https://site.example/?level=high',
      'https://site.example/a/?scene=blockout&level=low#d=Zz',
      'https://site.example/?level=low&look=all',
      'https://site.example/?level=low&look=plain#d=AbC-x_9',
      'https://site.example/?roomPrograms=six&smooth=off&look=fraser,room,-glow,spark:2',
      'https://site.example/?scene=test&mode=live&look=trim',
    ]) expect(backAddress(probeAddress(address)), address).toBe(address);
    // A look word that stood before other words comes back after them: the same words, the same page.
    expect(backAddress(probeAddress('https://site.example/?look=fraser&level=low'))).toBe('https://site.example/?level=low&look=fraser');
    // Words the way back does not know are dropped (decision (279), point 2): the page's own path, known words alone.
    expect(backAddress(probeAddress('https://site.example/?busy=species:noble:40&a=%20b&look=fraser,room'))).toBe('https://site.example/?look=fraser,room');
    expect(backAddress(probeAddress('https://site.example/?x=1&mode=live&look=trim&level'))).toBe('https://site.example/?mode=live&look=trim');
    expect(backAddress(probeAddress('https://site.example/?level=low#d=AbC?x'))).toBe('https://site.example/?level=low');
  });

  // Decision (279), point 2: the back word's value comes from an address anyone can write.
  it('builds the way back from the page\'s own path and known words alone, whatever the back word holds: a slash, a colon, another host, an unknown word', () => {
    const own = 'https://site.example/tree/';
    const from = (back: string, more = ''): string | null => backAddress(`${own}?${more}mode=probe&look=all&back=${encodeURIComponent(back)}`);
    // One with a slash, one with a colon, one naming another host, one with an unknown word: none of it comes back.
    for (const bad of [
      'mode=live/../../other',
      'mode=javascript:alert(1)',
      'https://other.example/steal',
      '//other.example/?mode=live',
      'look=//other.example',
      'still=9',
      'mode=capture',
      'look=All',
      'look=fraser:22',
      'mode',
      'look',
    ]) expect(from(bad), bad).toBe(own);
    // A good word beside a bad one: the good one alone.
    expect(from('mode=live&to=//other.example&look=fraser,-glow')).toBe(`${own}?mode=live&look=fraser,-glow`);
    expect(from('look=all&next=https://other.example/')).toBe(`${own}?look=all`);
    // The other words of the probe page's own address are held to the same lists.
    expect(from('mode=live', 'level=low&level=//other.example&scene=x/y&roomPrograms=six&next=https:%2F%2Fother.example&')).toBe(`${own}?level=low&roomPrograms=six&mode=live`);
    // What follows the # is kept only as a tree's share code.
    expect(backAddress(`${own}?mode=probe&look=all&back=#d=AbC`)).toBe(`${own}#d=AbC`);
    expect(backAddress(`${own}?mode=probe&look=all&back=#//other.example`)).toBe(own);
    expect(backAddress(`${own}?mode=probe&look=all&back=#d=a/b:c`)).toBe(own);
    // Every way back starts with the page's own path and holds nothing but known words.
    for (const back of ['mode=live', 'https://other.example/', 'look=all&x=1']) {
      const way = from(back)!;
      expect(way.startsWith(own)).toBe(true);
      expect(new URL(way).host).toBe('site.example');
      for (const [name] of new URL(way).searchParams) expect(Object.keys(BACK_WORDS)).toContain(name);
    }
  });

  it('offers no way back from a probe page opened by its own address, and gives back nothing but look and mode words', () => {
    expect(backAddress('https://site.example/?mode=probe')).toBeNull();
    expect(backAddress('https://site.example/?mode=probe&look=fraser&level=low')).toBeNull();
    expect(backAddress('https://site.example/?mode=probe&look=all&back')).toBe('https://site.example/');
    expect(backAddress('https://site.example/?mode=probe&look=all&back=')).toBe('https://site.example/');
    expect(backAddress('https://site.example/?level=low&mode=probe&look=all&back=level%3Dhigh%26look%3Dtrim%26still%3D9')).toBe('https://site.example/?level=low&look=trim');
    expect(backAddress('https://site.example/?mode=probe&look=all&back=%E0%A4%A')).toBe('https://site.example/');
  });
});

describe('Measure this device', () => {
  it('stands at the left of the switch as a plain button, says its name, and one press loads the probe page', () => {
    const { root, button, went } = mounted('https://site.example/?level=high&look=trim#d=AbC');
    const measure = root.kids[0]!.kids[0]!;
    expect(measure).not.toBe(button);
    expect(measure).toMatchObject({ tag: 'button', type: 'button', className: 'pill review', dataset: { review: 'measure' } });
    expect(measure.attrs.role).toBeUndefined();
    expect(measure.kids.map((k) => k.textContent)).toEqual(['Measure this device']);
    expect(copy.added.review.measure).toBe('Measure this device');
    measure.heard.click!();
    expect(went).toEqual(['https://site.example/?level=high&mode=probe&look=all&back=look%3Dtrim#d=AbC']);
    // One press, one load, whichever control is pressed next.
    measure.heard.click!();
    button.heard.click!();
    expect(went).toHaveLength(1);
  });

  it('does nothing once the switch has been pressed and the page is on its way out', () => {
    const { root, button, went } = mounted('https://site.example/');
    button.heard.click!();
    root.kids[0]!.kids[0]!.heard.click!();
    expect(went).toEqual([LOOK_OPENS_REAL ? 'https://site.example/?look=plain' : 'https://site.example/?look=all']);
  });

  it('is named a review control in the code, lives in the switch\'s holder, and so is drawn by the live page alone', () => {
    expect(read('src/app/realUnits.ts')).toContain('// A SECOND REVIEW CONTROL (row 144 of kit/REQUESTS.md)');
    expect(read('src/ui/units.ts')).toContain('// A SECOND REVIEW CONTROL (row 144)');
    // One mount for both: what keeps the switch off a film frame and a capture keeps this one off them too.
    const units = read('src/ui/units.ts');
    expect(units.split('holder.append(').length - 1).toBe(2);
    expect(units.indexOf('holder.append(measure);')).toBeLessThan(units.indexOf('holder.append(button);'));
    for (const file of ['src/ui/film.ts', 'src/ui/mount.ts', 'src/ui/steps.ts', 'src/ui/loader.ts']) expect(read(file).includes('probeAddress'), file).toBe(false);
  });

  it('the probe\'s last screen offers the way back only where its address holds one, by a button under Copy', () => {
    const probe = read('src/app/probe.ts');
    expect(probe).toContain("import { backAddress } from './realUnits';");
    const end = probe.slice(probe.indexOf('function probeEnd('), probe.indexOf('export function showProbeCannotDraw('));
    expect(end).toContain('const way = backAddress(location.href);');
    expect(end).toContain('if (way !== null) {');
    expect(end).toContain('location.assign(way);');
    expect(end.indexOf('box.append(button);')).toBeLessThan(end.indexOf('box.append(back);'));
    expect(end.indexOf('box.append(back);')).toBeLessThan(end.indexOf('box.append(block);'));
    // Both ends of the probe page go through it: the measured one and the one of a browser that cannot draw.
    expect(probe.split('probeEnd(').length - 1).toBe(3);
    expect(copy.added.probe.back).toBe('Back to my tree');
    // As tall as a finger needs, as Copy is.
    expect(end).toContain('back.style.minHeight = `${touchPx}px`;');
  });
});
