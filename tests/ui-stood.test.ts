import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { copy } from '../src/ui/copy';
import { DISPLAY_FAMILY, UI_FAMILY } from '../src/ui/fonts';
import { pickLayout } from '../src/ui/layout';
import { loaderHtml, stoodHtml, strandHtml, strandKind } from '../src/ui/loader';

// The preloader stands in index.html from the first paint, before the script is in (row of 12:47 PM MT, Dec 12): the
// same markup the script would make, at 0 with the first line. The page's first lines lay it out and decide which pages
// get it. Both rules are written a second time there, so this file holds each equal to its source.
const text = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = text('index.html');
const css = text('src/ui/ui.css');
const first = /<script>\n([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '';

interface Fake {
  dataset: Record<string, string>;
  style: Record<string, string>;
  isConnected: boolean;
  panel: boolean;
  filled: number;
  remove(): void;
  querySelector(sel: string): object | null;
  replaceChildren(): void;
  content: { cloneNode(): object };
}
const fake = (data: Record<string, string> = {}): Fake => ({
  dataset: { ...data },
  style: {},
  isConnected: true,
  panel: false,
  filled: 0,
  remove() {
    this.isConnected = false;
  },
  querySelector(sel: string) {
    return sel === '#panel' && this.panel ? {} : null;
  },
  replaceChildren() {
    this.filled += 1;
  },
  content: { cloneNode: () => ({}) },
});

/** The little of the tab's own store the first lines use. */
interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Runs the page's first lines on a made up page: the address after the question mark, the window, the fonts, and
 *  the tab's own store, which a visit keeps from one loading of the page to the next. */
function run(search: string, width: number, height: number, fonts?: { load(font: string): Promise<unknown> }, store?: Store, noteRead = true, early?: readonly object[]) {
  const full = strandHtml('full');
  const phone = strandHtml('phone');
  const els: Record<string, Fake> = {
    app: fake(),
    strand: fake(),
    'strand-full': fake({ w: full.width, h: full.height }),
    'strand-phone': fake({ w: phone.width, h: phone.height }),
  };
  const note = {
    textContent: '',
    attrs: {} as Record<string, string>,
    setAttribute(name: string, value: string) {
      this.attrs[name] = value;
    },
  };
  const timers: { fn: () => void; ms: number }[] = [];
  let loads = 0;
  // The note stands under the first lines in the page; `noteRead` false: the page is not read that far yet.
  const read = { note: noteRead };
  const root = { style: {} as Record<string, string> };
  const heard: Record<string, (e?: unknown) => void> = {};
  const dropped: string[] = [];
  // `early`: what the lines in the head kept, the files that failed before these lines listened.
  const win: { sessionStorage?: Store; __ctbFailed?: readonly object[] | null } = { ...(store ? { sessionStorage: store } : {}), ...(early ? { __ctbFailed: early } : {}) };
  const doc = { getElementById: (id: string) => (id === 'note' ? (read.note ? note : null) : els[id]), documentElement: root, fonts };
  new Function('document', 'location', 'innerWidth', 'innerHeight', 'addEventListener', 'removeEventListener', 'window', 'setTimeout', first)(
    doc,
    { search, reload: () => { loads += 1; } },
    width,
    height,
    (name: string, fn: (e?: unknown) => void) => {
      heard[name] = fn;
    },
    (name: string) => {
      dropped.push(name);
    },
    win,
    (fn: () => void, ms: number) => {
      timers.push({ fn, ms });
    },
  );
  return { app: els.app!, strand: els.strand!, rem: root.style.fontSize, heard, dropped, win, note, timers, loads: () => loads, read };
}

/** A tab's store as a visit keeps it: what one loading of the page wrote the next one reads. */
const tabStore = (): Store & { kept: Map<string, string> } => {
  const kept = new Map<string, string>();
  return { kept, getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v) };
};
const LINE = 'The page did not load. Please load it again.';
const SCRIPT = { tagName: 'SCRIPT' };
const SHEET = { tagName: 'LINK', rel: 'stylesheet', href: 'https://tree.example/assets/index-1a2b3c4d.css' };

describe('the preloader that stands in index.html', () => {
  it('is what the script would make, word for word, at 0 with the first line', () => {
    const stood = /<!--stood-->([\s\S]*?)<!--\/stood-->/.exec(html)?.[1];
    // Red here: run node tools/ui-stood.mjs, which writes it from src/ui/loader.ts.
    expect(stood).toBe(stoodHtml());
    expect(stoodHtml()).toContain(loaderHtml());
    expect(html.match(/id="loader"/g)?.length).toBe(1);
    // Not drawn before the first lines have laid it out: they set the state the style sheet draws it in, last.
    expect(stoodHtml().startsWith('<div id="app"><div id="loader"')).toBe(true);
    expect(css).toMatch(/#loader\{[^}]*display:none/);
    expect(css).toContain('#app[data-state="loading"] #loader{display:grid}');
    expect(first.indexOf("app.dataset.state = 'loading';")).toBeGreaterThan(first.indexOf('lay();'));
    expect(first.indexOf("app.dataset.state = 'loading';")).toBeGreaterThan(first.indexOf("app.dataset.words = 'wait';"));
    expect(loaderHtml()).toContain(`<span id="pct">0</span>`);
    expect(loaderHtml()).toContain(`id="status">${copy.loader.stages[0].text}</p>`);
    expect(loaderHtml()).toContain(`<h1>${copy.loader.heading}</h1>`);
    // The why and the thanks (decision (806)): three sentences under the stage line from the first paint, in the
    // words as ruled, by the copy rule. The part that speaks as it changes holds the count and its line and no more,
    // so the three are not said again at every number.
    const made = loaderHtml();
    expect(copy.loader.why).toBe('We are building a photorealistic Christmas tree right in your browser. That pushes it to its limits, so it takes a little time.');
    expect(copy.loader.thanks).toBe('Thank you for your patience.');
    expect(`${copy.loader.why} ${copy.loader.thanks}`).not.toMatch(/[!\u2014\u2013]/);
    expect(made).toContain(`</div><p class="why">${copy.loader.why} <span>${copy.loader.thanks}</span></p></div><p class="tip">`);
    const speaks = made.match(/<div class="now" role="status" aria-live="polite">(.*?)<\/div>/)?.[1] ?? '';
    expect(speaks).toBe(`<p class="pct"><span id="pct">0</span><small>${copy.loader.percentSign}</small></p><p class="st" id="status">${copy.loader.stages[0].text}</p>`);
    expect((made.match(/role="status"/g) ?? []).length).toBe(1);
    expect(made.startsWith('<div id="loader" data-v="tree"><div class="bg">')).toBe(true);
    // Decision (812), 4: in a short window the tip gives way first, the three sentences never go under 12 px, and no
    // rule of a short window names the count or the stage line.
    expect(css).toMatch(/\.ld \.why\{[^}]*max-width:33em;font-size:max\(12px,\.9375rem\);/);
    expect(css).toContain('[data-layout="sheet"] .ld .why{margin-top:1.3rem;font-size:max(12px,.875rem);line-height:1.55}');
    const short = [...css.matchAll(/@media \(max-height:(\d+)px\)\{([^{}]*)\{([^}]*)\}\}/g)].map((m) => `${m[1]} ${m[2]} ${m[3]}`);
    expect(short).toEqual(['540 #loader .tip display:none', '770 [data-layout="sheet"] #loader .tip display:none']);
  });

  it('holds both strands unlit and in rem, so one piece of markup is the strand at every window size', () => {
    for (const [kind, bulbs, width, height] of [['full', 31, '17.2', '21.4'], ['phone', 27, '13.6', '17.9']] as const) {
      const s = strandHtml(kind);
      expect(s.html.match(/class="bulb"/g)?.length).toBe(bulbs);
      expect([s.width, s.height]).toEqual([width, height]);
      expect(s.html).not.toMatch(/\d(px|em)[;"]/);
      expect(s.html.match(/\drem[;"]/g)?.length).toBe(bulbs * 2 + 4);
      expect(s.html).not.toMatch(/class="[^"]*\b(on|head)\b/);
      expect(stoodHtml()).toContain(`<template id="strand-${kind}" data-w="${width}" data-h="${height}">${s.html}</template>`);
    }
    // Decision (812), 3 (a): the lit bulbs breathe by the style sheet alone, so a long wait at one number does not
    // read as a page that hangs. Nothing else in the standing form is animated but the unlit glass (below): not the string, not
    // the star, not the preloader itself. Four beats are spread over the string; under reduced motion all is still.
    expect(css).not.toMatch(/#loader[^{]*\{[^}]*animation:/);
    const moved = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*\.(?:bulb|strand|star)[^{}]*)\{[^}]*animation[^}]*\}/g)].map((m) => m[1]!.trim());
    expect(moved).toEqual(['.bulb.on i', '.bulb.on:nth-child(4n+1) i', '.bulb.on:nth-child(4n+2) i', '.bulb.on:nth-child(4n+3) i', '.bulb.on i', '.bulb:first-of-type i', '.bulb:first-of-type i', '.bulb:not(.on):not(:first-of-type) i', '.bulb:not(.on):not(:first-of-type) i']);
    expect(css).toContain('@keyframes bulb-breathe{0%,100%{opacity:1}50%{opacity:.5}}');
    expect(css).toContain('.bulb.on i{animation:bulb-breathe 3.6s ease-in-out infinite}');
    expect(css).toContain('@media (prefers-reduced-motion:reduce){.bulb.on i{animation:none !important}}');
    // Decision (818), 3: life at 0. The standing form marks no bulb lit; the style sheet alone lights the first bulb
    // of the string from the first paint and lets it breathe, and it is still under reduced motion. It wears the
    // lit bulb's own look, in both forms of the string. No other unlit bulb is lit or moved by the sheet.
    expect(stoodHtml()).not.toMatch(/class="bulb (on|head)/);
    expect(css).toContain('\n.bulb.on i,.bulb:first-of-type i{background:radial-gradient(');
    expect(css).toContain('#loader[data-v="tree"] .bulb.on i,#loader[data-v="tree"] .bulb:first-of-type i{box-shadow:');
    expect(css).toContain('\n.bulb:first-of-type i{animation:bulb-breathe 3.6s ease-in-out infinite}');
    expect(css).toContain('@media (prefers-reduced-motion:reduce){.bulb:first-of-type i{animation:none !important}}');
    // Decision (833), 3: the whole unlit string breathes as one, softly and slowly, by the style sheet alone and on
    // opacity alone, and is still under reduced motion. No bulb is lit by it, the string and the star do not move,
    // and the lit bulbs keep their own breath.
    expect(css).toContain('\n@keyframes strand-breathe{0%,100%{opacity:1}50%{opacity:.35}}');
    expect(css).toContain('\n.bulb:not(.on):not(:first-of-type) i{animation:strand-breathe 5.4s ease-in-out infinite}');
    expect(css).toContain('@media (prefers-reduced-motion:reduce){.bulb:not(.on):not(:first-of-type) i{animation:none !important}}');
    expect([...css.matchAll(/@keyframes (?:bulb|strand)-breathe\{([^@]*?\})\}/g)].map((m) => m[1]!.replace(/[\d.%,]+\{opacity:[\d.]+\}/g, ''))).toEqual(['', '']);
    for (const kind of ['full', 'phone'] as const) expect(strandHtml(kind).html).toMatch(/<\/svg><span class="bulb" /);
  });

  it('is laid out by the rule of pickLayout at every window size', () => {
    const sizes: [number, number][] = [[1920, 1080], [1440, 900], [1194, 834], [834, 1194], [390, 844], [1600, 820], [1599, 820], [1600, 819], [1200, 1000], [1199, 1000], [600, 900], [599, 900], [0, 0], [320, 480], [3840, 2160]];
    for (let w = 200; w <= 4000; w += 37) for (let h = 200; h <= 2400; h += 41) sizes.push([w, h]);
    let n = 0;
    for (const [w, h] of sizes) {
      const want = pickLayout(w, h);
      const got = run('', w, h);
      const here = `${w} by ${h}`;
      expect([here, got.rem, got.app.dataset.layout, got.app.dataset.size]).toEqual([here, `${want.remPx}px`, want.layout, want.size]);
      expect([here, got.strand.dataset.strand, got.strand.filled]).toEqual([here, strandKind(want), 1]);
      const kept = strandHtml(strandKind(want));
      expect([got.strand.style.width, got.strand.style.height]).toEqual([`${kept.width}rem`, `${kept.height}rem`]);
      n += 1;
    }
    expect(n).toBeGreaterThan(5000);
  });

  it('stands only on the pages the interface is mounted on', () => {
    // The rule of src/main.ts, as it stands there. If these lines move, the page's first lines move with them.
    const main = text('src/main.ts');
    expect(main).toContain("const mode: Mode = asked === 'capture' || asked === 'autopilot' || asked === 'probe' ? asked : 'live';");
    expect(main).toContain("const blockout = params.get('scene') !== 'test';");
    expect(main).toContain("const withUi = blockout && mode === 'live';");
    for (const search of ['', '?mode=live', '?scene=blockout', '?scene=study', '?loader=62', '?busy=room:cabin:40', '?mode=film', '?d=abc'])
{
      const got = run(search, 1440, 900);
      expect([search, got.app.isConnected, got.app.dataset.state]).toEqual([search, true, 'loading']);
    }
    for (const search of ['?mode=capture', '?mode=autopilot', '?mode=probe', '?scene=test', '?mode=capture&format=hd', '?scene=test&mode=live']) {
      const got = run(search, 1440, 900);
      expect([search, got.app.isConnected, got.app.dataset.state, got.rem, Object.keys(got.heard)]).toEqual([search, false, undefined, undefined, []]);
    }
  });

  it('keeps every word out of sight until its four faces have settled, then shows all at once, a failed face among them', async () => {
    // Every piece of the standing form that holds a word, and no other, is hidden while the words wait.
    expect(css).toContain('#app[data-words="wait"] #loader :is(.ov,h1,.pct,.st,.why,.tip){visibility:hidden}');
    const worded = [...stoodHtml().split('<template')[0]!.matchAll(/<(p|h1) class="([a-z]+)"|<(h1)>/g)].map((m) => m[2] ?? m[3]);
    expect(worded).toEqual(['ov', 'h1', 'pct', 'st', 'why', 'tip']);
    // The four faces those words are set in (src/ui/ui.css).
    expect(css).toMatch(/\.ld h1\{font-family:var\(--font-display\);font-weight:300;/);
    expect(css).toMatch(/\.ld \.pct\{font-size:2rem;font-weight:300;/);
    // Decision (818), 4: the stage line and the small heading over the title never go under 10 px, in every window.
    expect(css).toMatch(/\.ld \.ov\{font-size:max\(10px,\.75rem\);font-weight:500;/);
    expect(css).toMatch(/\.ld \.st\{margin-top:\.75rem;font-size:max\(10px,\.8125rem\);font-weight:500;/);
    expect(css).toContain('[data-layout="sheet"] .ld .ov{font-size:max(10px,.75rem);');
    expect(css).toMatch(/\.ld \.st\{[^}]*font-weight:500;/);
    expect(css).not.toMatch(/#loader \.tip\{[^}]*font-weight/);
    const four = [`300 1em '${DISPLAY_FAMILY}'`, `300 1em '${UI_FAMILY}'`, `500 1em '${UI_FAMILY}'`, `400 1em '${UI_FAMILY}'`];
    // Each order of ending: all in, all failed, and one failed first among three that come.
    for (const ends of [['in', 'in', 'in', 'in'], ['failed', 'failed', 'failed', 'failed'], ['failed', 'in', 'in', 'in'], ['in', 'in', 'in', 'failed']] as const) {
      const asked: string[] = [];
      const settle: (() => void)[] = [];
      const fonts = {
        load: (font: string) => {
          const end = ends[asked.length];
          asked.push(font);
          return new Promise<unknown>((ok, no) => {
            settle.push(end === 'in' ? () => ok([]) : () => no(new Error('no face')));
          });
        },
      };
      const got = run('', 390, 844, fonts);
      expect(asked).toEqual(four);
      expect(got.app.dataset.words).toBe('wait');
      for (let i = 0; i < 4; i += 1) {
        // Still waiting until the last of the four has come or failed: no word shows while another may change its face.
        expect([ends.join(' '), i, got.app.dataset.words]).toEqual([ends.join(' '), i, 'wait']);
        settle[i]!();
        await new Promise((ok) => setTimeout(ok, 0));
      }
      expect([ends.join(' '), got.app.dataset.words]).toEqual([ends.join(' '), undefined]);
    }
    // A browser without the fonts' own promise draws the words at once.
    expect(run('', 390, 844).app.dataset.words).toBeUndefined();
  });

  it('asks in the head for the four faces the standing words are set in, and for no other', () => {
    const asked = [...html.matchAll(/<link rel="preload" href="([^"]+)" as="font" type="font\/woff2" crossorigin \/>/g)].map((m) => m[1]);
    expect(asked).toEqual([`./fonts/${DISPLAY_FAMILY}-300.woff2`, `./fonts/${UI_FAMILY}-300.woff2`, `./fonts/${UI_FAMILY}-500.woff2`, `./fonts/${UI_FAMILY}-400.woff2`]);
    expect(html.match(/rel="preload"/g)?.length).toBe(4);
    const faces = text('public/fonts/fonts.css');
    for (const href of asked) expect(faces).toContain(`url('./${href.slice('./fonts/'.length)}')`);
    // Asked for before the style sheets, so they come beside the script.
    expect(html.indexOf('rel="preload"')).toBeLessThan(html.indexOf('rel="stylesheet"'));
  });

  it('goes when the page fails before the interface is mounted, and is left alone once it is', () => {
    const before = run('', 1440, 900);
    expect(Object.keys(before.heard).sort()).toEqual(['error', 'resize', 'unhandledrejection']);
    // A picture or a face that cannot be had is no failure of the page.
    before.heard.error!({ target: { tagName: 'LINK' } });
    expect(before.app.isConnected).toBe(true);
    before.heard.error!({ target: { tagName: 'SCRIPT' } });
    expect(before.app.isConnected).toBe(false);
    const thrown = run('', 1440, 900);
    thrown.heard.error!({ target: thrown.win });
    expect(thrown.app.isConnected).toBe(false);
    const refused = run('', 1440, 900);
    refused.heard.unhandledrejection!({});
    expect(refused.app.isConnected).toBe(false);
    const after = run('', 1440, 900);
    after.app.panel = true;
    after.heard.unhandledrejection!({});
    after.heard.error!({ target: after.win });
    expect(after.app.isConnected).toBe(true);
    // Once the interface is mounted the first lines lay nothing out again: the interface's own rule does.
    after.app.dataset.layout = 'kept';
    after.heard.resize!();
    expect([after.app.dataset.layout, after.dropped]).toEqual(['kept', ['resize']]);
  });

  // DECISION (595) 9, Dec 15: a file of the page itself that the host does not give (a 502 in the first moments after
  // a deployment) is asked for again by loading the page again, twice at most in a visit.
  it('loads the page again after 2 seconds when its own script or its own style sheet does not come, twice at most in a visit', () => {
    for (const failed of [SCRIPT, SHEET]) {
      const store = tabStore();
      // The first loading and the second: each waits 2 seconds, loads again, and leaves the preloader standing.
      for (const nth of [1, 2]) {
        const page = run('', 1440, 900, undefined, store);
        page.heard.error!({ target: failed });
        expect([page.timers.map((t) => t.ms), page.loads(), page.app.isConnected, page.note.textContent]).toEqual([[2000], 0, true, '']);
        expect(store.kept.get('ctb-again')).toBe(String(nth));
        // A second file failing in the same 2 seconds, or an error thrown in them, asks for no second loading and
        // takes nothing away: the page is going.
        page.heard.error!({ target: failed === SCRIPT ? SHEET : SCRIPT });
        page.heard.error!({ target: page.win });
        page.heard.unhandledrejection!({});
        expect([page.timers.length, page.app.isConnected, store.kept.get('ctb-again')]).toEqual([1, true, String(nth)]);
        page.timers[0]!.fn();
        expect(page.loads()).toBe(1);
      }
      // The third loading: the count is spent. No loading again; one plain line in the note.
      const spent = run('', 1440, 900, undefined, store);
      spent.heard.error!({ target: failed });
      expect([spent.timers.length, spent.loads(), spent.note.textContent, store.kept.get('ctb-again')]).toEqual([0, 0, LINE, '2']);
      // The script that did not come leaves the page as before the preloader stood; a style sheet that did not come
      // leaves the page's nodes to the script, as it did before this rule.
      expect(spent.app.isConnected).toBe(failed !== SCRIPT);
    }
  });
  it('does not load again where the count cannot be kept, and says the line', () => {
    const refusing: Store = { getItem: () => { throw new Error('refused'); }, setItem: () => { throw new Error('refused'); } };
    const forgetting: Store = { getItem: () => null, setItem: () => undefined };
    const full: Store = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    const odd: Store = { getItem: () => 'many', setItem: () => undefined };
    for (const store of [undefined, refusing, forgetting, full, odd]) {
      const page = run('', 390, 844, undefined, store);
      page.heard.error!({ target: SCRIPT });
      expect([page.timers.length, page.loads(), page.app.isConnected, page.note.textContent]).toEqual([0, 0, false, LINE]);
    }
  });
  it('does not load again for a face, a picture, the study scene, an error inside a script that came, or once the interface is mounted', () => {
    const store = tabStore();
    const page = run('', 1440, 900, undefined, store);
    // The faces' own sheet and a face; a tile's picture; the study scene's script, which is asked for by the script
    // (a link that loads a module before it is needed), not by an element of the page.
    page.heard.error!({ target: { tagName: 'LINK', rel: 'stylesheet', href: 'https://tree.example/fonts/fonts.css' } });
    page.heard.error!({ target: { tagName: 'LINK', rel: 'preload', href: 'https://tree.example/fonts/Boska-300.woff2' } });
    page.heard.error!({ target: { tagName: 'IMG', src: 'https://tree.example/assets/tiles/ball-glitter-red.78c62a1e.webp' } });
    page.heard.error!({ target: { tagName: 'LINK', rel: 'modulepreload', href: 'https://tree.example/assets/study-1a2b3c4d.js' } });
    expect([page.timers.length, page.app.isConnected, page.note.textContent, store.kept.size]).toEqual([0, true, '', 0]);
    // An error thrown inside a script that came, and a promise refused: the preloader goes as before, no loading again,
    // no line of this rule.
    page.heard.error!({ target: page.win });
    expect([page.timers.length, page.app.isConnected, page.note.textContent, store.kept.size]).toEqual([0, false, '', 0]);
    const refused = run('', 1440, 900, undefined, store);
    refused.heard.unhandledrejection!({});
    expect([refused.timers.length, refused.app.isConnected, refused.note.textContent, store.kept.size]).toEqual([0, false, '', 0]);
    // The interface is mounted: a file that fails after that is not this rule's.
    const after = run('', 1440, 900, undefined, store);
    after.app.panel = true;
    after.heard.error!({ target: SCRIPT });
    after.heard.error!({ target: SHEET });
    expect([after.timers.length, after.app.isConnected, after.note.textContent, store.kept.size]).toEqual([0, true, '', 0]);
    // The page itself names the faces' sheet in the folder this rule passes by, and no other style sheet of its own.
    expect([...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1])).toEqual(['./fonts/fonts.css']);
  });
  it('writes the line when the note is not in the page yet, once the page is read whole', () => {
    // The note stands under the first lines in the page: a failure told before the page is read that far waits for it.
    expect(html.indexOf('<div id="note">')).toBeGreaterThan(html.indexOf("addEventListener('error', drop, true)"));
    const page = run('', 1440, 900, undefined, undefined, false);
    page.heard.error!({ target: SCRIPT });
    expect([page.note.textContent, page.app.isConnected, typeof page.heard.DOMContentLoaded]).toEqual(['', false, 'function']);
    page.read.note = true;
    page.heard.DOMContentLoaded!();
    expect(page.note.textContent).toBe(LINE);
  });
  // DECISION (600) 3 (b), Dec 15, the three debts of the rule above.
  it('hears a file of the page that failed before its first lines ran: the lines in the head kept it', () => {
    // The built page names its style sheet in the head. The browser holds the first lines back until it has come or
    // failed, so the failure is told before they listen (SEEN Dec 15, 1:13 PM MT). Looking at the link afterwards
    // does not tell it: in one browser a failed link bears an empty sheet (SEEN Dec 15, 2:56 PM MT).
    const store = tabStore();
    for (const nth of [1, 2]) {
      const page = run('', 1440, 900, undefined, store, true, [SHEET]);
      expect([page.timers.map((t) => t.ms), page.app.isConnected, page.note.textContent, store.kept.get('ctb-again')]).toEqual([[2000], true, '', String(nth)]);
      // The keeping ends when it is read.
      expect(page.win.__ctbFailed).toBeNull();
    }
    // The count is spent: the line, and the preloader is left as the rule for a sheet leaves it.
    const spent = run('', 1440, 900, undefined, store, true, [SHEET]);
    expect([spent.timers.length, spent.loads(), spent.app.isConnected, spent.note.textContent]).toEqual([0, 0, true, LINE]);
    // The script that failed early is heard the same way, once, though the sheet failed beside it.
    const both = tabStore();
    const two = run('', 1440, 900, undefined, both, true, [SCRIPT, SHEET]);
    expect([two.timers.map((t) => t.ms), both.kept.get('ctb-again')]).toEqual([[2000], '1']);
    // Where the count cannot be kept the page does not come again at all: the line at the first coming, no timer.
    for (const shut of [undefined, { getItem: () => { throw new Error('refused'); }, setItem: () => { throw new Error('refused'); } } as Store]) {
      const page = run('', 390, 844, undefined, shut, true, [SHEET]);
      expect([page.timers.length, page.loads(), page.app.isConnected, page.note.textContent]).toEqual([0, 0, true, LINE]);
    }
    // Not heard, DECISION (613) 3 (a): the faces' sheet, a face asked for ahead, a picture, though each was kept or
    // handed in: no count begun, no line. Nor where nothing was kept, nor on a page with no lines in the head at all.
    const fine = tabStore();
    const others = [
      { tagName: 'LINK', rel: 'stylesheet', href: 'https://tree.example/fonts/fonts.css' },
      { tagName: 'LINK', rel: 'preload', href: 'https://tree.example/fonts/Boska-300.woff2' },
      { tagName: 'IMG' },
    ];
    for (const page of [run('', 1440, 900, undefined, fine, true, others), run('', 1440, 900, undefined, fine, true, []), run('', 1440, 900, undefined, fine)]) {
      expect([page.timers.length, page.app.isConnected, page.note.textContent, fine.kept.size]).toEqual([0, true, '', 0]);
    }
    // It is read after the listening has begun, so no failure falls between the two.
    expect(first.indexOf('window.__ctbFailed')).toBeGreaterThan(first.indexOf("addEventListener('error', drop, true)"));
  });
  it('keeps in the head what fails to come, from before the first style sheet and the script are named', () => {
    const head = html.slice(0, html.indexOf('</head>'));
    const early = /<script id="early">\n([\s\S]*?)<\/script>/.exec(head)?.[1] ?? '';
    expect(early).not.toBe('');
    // Above every style sheet and every script the head names; what the build adds comes last in the head (READ in
    // the built page), so it stands above the page's own sheet and script too.
    const at = head.indexOf('<script id="early">');
    for (const m of head.matchAll(/<link rel="stylesheet"|<script /g)) expect(m.index === at || m.index! > at).toBe(true);
    expect(head.indexOf('<link rel="stylesheet"')).toBeGreaterThan(at);
    // Run on a made up window. It keeps nothing more once the first lines have read it.
    const win: { __ctbFailed?: unknown[] | null } = {};
    const heard: { name: string; fn: (e: unknown) => void; capture: unknown }[] = [];
    new Function('window', 'addEventListener', early)(win, (name: string, fn: (e: unknown) => void, capture: unknown) => {
      heard.push({ name, fn, capture });
    });
    expect(heard.map((h) => [h.name, h.capture])).toEqual([['error', true]]);
    expect(win.__ctbFailed).toEqual([]);
    // It keeps a style sheet and a script that failed, in their order, and nothing else: not a face asked for
    // ahead, not a picture, not an icon, not an error told to the window itself (DECISION (613) 3 (a)).
    const faces = { tagName: 'LINK', rel: 'stylesheet', href: 'https://tree.example/fonts/fonts.css' };
    heard[0]!.fn({ target: SHEET });
    heard[0]!.fn({ target: { tagName: 'LINK', rel: 'preload', href: 'https://tree.example/fonts/Boska-300.woff2' } });
    heard[0]!.fn({ target: { tagName: 'LINK', rel: 'icon' } });
    heard[0]!.fn({ target: { tagName: 'IMG' } });
    heard[0]!.fn({ target: win });
    heard[0]!.fn({});
    heard[0]!.fn({ target: faces });
    heard[0]!.fn({ target: SCRIPT });
    expect(win.__ctbFailed).toEqual([SHEET, faces, SCRIPT]);
    // The faces' sheet is kept and then passed by where it is read: no count, no line, the page stands without its faces.
    const none = tabStore();
    const read = run('', 1440, 900, undefined, none, true, [faces]);
    expect([read.timers.length, read.note.textContent, none.kept.size]).toEqual([0, '', 0]);
    win.__ctbFailed = null;
    heard[0]!.fn({ target: SCRIPT });
    expect(win.__ctbFailed).toBeNull();
  });
  it('marks the note for its line and tells it as an alert, and the interface leaves a marked note alone', () => {
    const page = run('', 1440, 900);
    page.heard.error!({ target: SCRIPT });
    expect([page.note.textContent, page.note.attrs]).toEqual([LINE, { 'data-told': '', role: 'alert' }]);
    // A page with nothing failed marks nothing.
    expect(run('', 1440, 900).note.attrs).toEqual({});
    // The guard: the interface's own notes are written by one function, and it writes nothing into a marked note.
    const main = text('src/main.ts');
    const say = /function say\(text: string\): void \{\n([\s\S]*?)\n\}/.exec(main)?.[1] ?? '';
    const lines = say.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('//'));
    expect(lines).toEqual(["if (note.hasAttribute('data-told')) return;", 'note.textContent = text;']);
    expect(main.match(/note\.textContent\s*=/g)?.length).toBe(1);
    expect(text('src/ui/mount.ts').includes("getElementById('note')")).toBe(false);
  });
  it('sets that line where a visitor sees it at once: the middle of the window, 20 px, full cream on a plate of the ground', () => {
    // My own bar, named to the lead before it was built (Dec 15, 1:37 PM MT): the middle of the window each way,
    // above all else, 20 px at weight 500 in the machine's own face, no wider than 88 percent of the window, and
    // 7 to 1 or more against its own plate, which is the page's ground.
    const rule = (selector: string): Record<string, string> => {
      const body = new RegExp(`${selector.replace(/[[\]]/g, '\\$&')} \\{([^}]*)\\}`).exec(html)?.[1] ?? '';
      return Object.fromEntries(body.split(';').map((d) => d.trim()).filter((d) => d !== '').map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]));
    };
    const told = rule('#note[data-told]');
    expect([told.left, told.top, told.bottom, told.transform]).toEqual(['50%', '50%', 'auto', 'translate(-50%, -50%)']);
    expect([told.font, told.width, told['max-width'], told['box-sizing'], told['text-align']]).toEqual(['500 20px/1.4 system-ui, sans-serif', 'max-content', '88vw', 'border-box', 'center']);
    expect([told.color, told.background]).toEqual(['#F4ECDD', '#0B0907']);
    // The plate is the page's own ground, so the line reads the same on the empty page and over anything else.
    expect(rule('html, body').background).toBe(told.background);
    // Contrast, as the web's rule counts it, from the two colours.
    const light = (hex: string): number => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * (r as number) + 0.7152 * (g as number) + 0.0722 * (b as number);
    };
    const contrast = (light(told.color as string) + 0.05) / (light(told.background as string) + 0.05);
    expect(contrast).toBeGreaterThanOrEqual(7);
    expect(Math.round(contrast * 10) / 10).toBe(16.9);
    // Above all else: over every layer the interface's style sheet names.
    const layers = [...css.matchAll(/z-index:\s*(-?\d+)/g)].map((m) => Number(m[1]));
    expect(Number(told['z-index'])).toBeGreaterThan(Math.max(...layers));
    // Every other note stays as it was: small and quiet at the lower left, and a marked note changes nothing else of it.
    const plain = rule('#note');
    expect([plain.position, plain.left, plain.bottom, plain.font, plain.color]).toEqual(['fixed', '12px', '10px', '500 12px/1.4 system-ui, sans-serif', 'rgba(244, 236, 221, 0.62)']);
    expect(told.position).toBeUndefined();
    expect(html.indexOf('#note[data-told] {')).toBeGreaterThan(html.indexOf('#note {'));
  });
  it('is taken over by the interface node for node', () => {
    const mount = text('src/ui/mount.ts');
    expect(mount).toContain("const kept = host.film ? null : (stood?.querySelector<HTMLElement>(':scope > #loader') ?? null);");
    expect(mount).toContain('const app = stood && kept ? stood : document.createElement(\'div\');');
    expect(mount).toContain('app.innerHTML = shell(!kept);');
    expect(mount).toContain('if (kept) app.appendChild(kept);');
    expect(mount).toContain("(withLoader ? loaderHtml() : '')");
    // A strand of the right kind that stands is not drawn again.
    expect(text('src/ui/loader.ts')).toContain('if (el.dataset.strand === kind && el.firstChild) return;');
    // The page that cannot draw the tree takes the standing preloader away.
    expect(mount).toMatch(/export function showCannotDraw\(doc: Document = document\): void \{\n[^\n]*\n\s+doc\.getElementById\('app'\)\?\.remove\(\);/);
  });
});

// THE WAIT BEFORE THE PAGE COMES AGAIN (DECISION (616) 6 and (617) 5, Dec 15). THE TEST ALONE: THE CURE IS NOT BUILT.
// MEASURED Dec 15 in one browser on one machine: when the interface's style sheet does not come, the script still builds
// the scene before the page comes again, about 14 s from one coming to the next, and the interface stands undressed
// for about 2.5 s of them; at the third coming it stands undressed behind the line for good. The cure, in three lines
// of the page (DECISION (619) 3, on this local branch alone): where the first lines keep a count and will load the page
// again they set one mark on the window; where they tell the line they set another, at once, for the note that bears
// the line may not be in the page yet when the script starts; and the script, at the first line of its start, builds
// nothing where either stands. Not pushed, not riding: the lead rules on the cure.
describe('the page that will come again builds nothing meanwhile', () => {
  const mark = (page: { win: object }): unknown => (page.win as { __ctbAgain?: unknown }).__ctbAgain;
  const told = (page: { win: object }): unknown => (page.win as { __ctbTold?: unknown }).__ctbTold;

  it('sets one mark on the window where it will load again and another where it tells the line, and nowhere else', () => {
    for (const failed of [SCRIPT, SHEET]) {
      const store = tabStore();
      // The first loading and the second: a count is kept, the page will come again, the mark stands at once.
      for (const nth of [1, 2]) {
        const page = run('', 1440, 900, undefined, store);
        expect(mark(page)).toBeUndefined();
        page.heard.error!({ target: failed });
        expect([page.timers.map((t) => t.ms), store.kept.get('ctb-again'), mark(page), told(page)]).toEqual([[2000], String(nth), true, undefined]);
      }
      // The third loading: the count is spent, the line stands, the page will not come again. The line's mark alone.
      const spent = run('', 1440, 900, undefined, store);
      spent.heard.error!({ target: failed });
      expect([spent.timers.length, spent.note.textContent, mark(spent), told(spent)]).toEqual([0, LINE, undefined, true]);
      // The same with the note not in the page yet, as it is when the head kept the failure: the line waits for the
      // page to be read whole, its mark does not.
      const ahead = run('', 1440, 900, undefined, store, false, [failed]);
      expect([ahead.timers.length, ahead.note.textContent, mark(ahead), told(ahead)]).toEqual([0, '', undefined, true]);
    }
    // The failure kept in the head: the mark stands when the first lines end, so before the script starts.
    const early = run('', 1440, 900, undefined, tabStore(), true, [SHEET]);
    expect([early.timers.map((t) => t.ms), mark(early), told(early)]).toEqual([[2000], true, undefined]);
    // Where the count cannot be kept the page does not come again: the line and its mark.
    const shut = run('', 1440, 900);
    shut.heard.error!({ target: SHEET });
    expect([shut.timers.length, shut.note.textContent, mark(shut), told(shut)]).toEqual([0, LINE, undefined, true]);
    // A good page, and a page where only a face, a face's sheet or a picture fails: no mark.
    const good = run('', 1440, 900, undefined, tabStore());
    good.heard.error!({ target: { tagName: 'LINK', rel: 'stylesheet', href: 'https://tree.example/fonts/fonts.css' } });
    good.heard.error!({ target: { tagName: 'LINK', rel: 'preload', href: 'https://tree.example/fonts/Boska-300.woff2' } });
    good.heard.error!({ target: { tagName: 'IMG', src: 'https://tree.example/assets/tiles/ball-glitter-red.78c62a1e.webp' } });
    expect([good.timers.length, good.note.textContent, mark(good), told(good)]).toEqual([0, '', undefined, undefined]);
    // An error thrown inside a script that came: the preloader goes as before, no loading again, no mark.
    good.heard.error!({ target: good.win });
    expect([good.timers.length, mark(good), told(good)]).toEqual([0, undefined, undefined]);
  });

  it('is read by the script, both marks, at the first line of its start, before anything is reached or built', () => {
    const main = text('src/main.ts');
    const start = main.slice(main.indexOf('\nfunction start(): void {'));
    expect(start.startsWith('\nfunction start(): void {')).toBe(true);
    const at = start.indexOf('__ctbAgain');
    expect(at).toBeGreaterThan(-1);
    // Nothing of the page is reached and nothing is built above it.
    for (const word of ['standingRun(', 'loadConfig(', 'document.', 'requestAnimationFrame(', 'new ', 'create']) {
      expect(start.indexOf(word)).toBeGreaterThan(at);
    }
    // And the same statement leaves the start.
    expect(/^[^\n;]*__ctbAgain[^\n;]*__ctbTold[^\n;]*\breturn;/m.test(start)).toBe(true);
    // The script is started in two places, both through start: the study scene's and the page's own.
    expect(main.match(/\bstart\(\);/g)?.length).toBe(2);
  });
});

// A SHEET THAT FAILS AFTER THE INTERFACE IS MOUNTED is not heard: the first lines leave a mounted page alone (DECISION
// (617) 4 (c) and (619) 5, Dec 15). Held not to arise for the page as built, REASONED: the build holds one style sheet
// of the page's own, named in the head, and a sheet named in the head holds the first lines and the script back until
// it has come or failed. This test holds the source's side of that; the built page's side was READ once (Dec 15, the
// review build of join 2439469: one sheet in its assets, named in the head) and no test builds the page.
describe('the page has one style sheet of its own, and the build names it in the head', () => {
  const files = (readdirSync(new URL('../src', import.meta.url), { recursive: true }) as string[])
    .map((f) => f.split('\\').join('/'))
    .filter((f) => /\.(ts|tsx|js|mjs)$/.test(f));

  it('is asked for in one place, by a file the script takes in from its first line', () => {
    const asking = files.filter((f) => /^\s*import\s+(?:[^'"\n]*\sfrom\s+)?['"][^'"\n]*\.css['"]/m.test(text(`src/${f}`)));
    expect(asking).toEqual(['ui/mount.ts']);
    expect(text('src/main.ts')).toMatch(/^import \{[^}]*\} from '\.\/ui\/mount';$/m);
    // No sheet is asked for by the script while it runs: it makes no link. A style written in place, as the probe's
    // page has (src/app/probe.ts), asks for nothing and cannot fail to come.
    for (const f of files) {
      const src = text(`src/${f}`);
      expect([f, /createElement\(\s*['"]link['"]/.test(src), /rel\s*=\s*['"]stylesheet['"]/.test(src)]).toEqual([f, false, false]);
    }
  });

  it('comes with no part of the script that is asked for later', () => {
    // What the script asks for after its start: the study scene alone. Nothing under it asks for a sheet (above: one
    // place in the whole source), so the build makes no second sheet that could fail once the interface stands.
    const later = files.flatMap((f) => [...text(`src/${f}`).matchAll(/(?<!typeof |as |: |<)\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => `${f}: ${m[1]}`));
    expect(later).toEqual(['main.ts: ./world/study/scene']);
  });

  it('is the only sheet the page names beside the faces\' own, which is passed by', () => {
    const sheets = [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)].map((m) => /href="([^"]*)"/.exec(m[0])?.[1]);
    expect(sheets).toEqual(['./fonts/fonts.css']);
    // And that one stands in the head, above the first lines.
    expect(html.indexOf('./fonts/fonts.css')).toBeLessThan(html.indexOf('</head>'));
  });
});
