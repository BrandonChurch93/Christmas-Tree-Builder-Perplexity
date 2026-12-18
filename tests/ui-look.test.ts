// THE FLIP AND THE INTERFACE'S TOOLS (the lead's decision (336)): once a live page with no look word opens on the
// real units, a tool that means the stand-ins says look=plain. The tools were written on the stand-ins, so the one
// way they open a live page says it for them, and a tool that names a look keeps its own.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { unitsAddress, unitsOn } from '../src/app/realUnits';
import { LOOK_PLAIN, lookSearch } from '../src/core/lookSettings';
import { PLAIN_WORD, openWhole, plainQuery, unitsPressedOff, unitsPressedOn, wholeQuery } from '../tools/ui-review-lib.mjs';

const root = new URL('..', import.meta.url);
const text = (path: string): string => readFileSync(new URL(path, root), 'utf8');

describe('the tools of the interface and the look word', () => {
  it('says look=plain once where a query names no look, before a design\'s code, and leaves a named look as written', () => {
    expect(PLAIN_WORD).toBe(`look=${LOOK_PLAIN}`);
    expect(plainQuery('scene=blockout')).toBe('scene=blockout&look=plain');
    expect(plainQuery('')).toBe('look=plain');
    expect(plainQuery()).toBe('look=plain');
    expect(plainQuery('scene=blockout&still=4&budget=1')).toBe('scene=blockout&still=4&budget=1&look=plain');
    expect(plainQuery('scene=blockout#d=AB&C')).toBe('scene=blockout&look=plain#d=AB&C');
    // An empty look word is none to the page (lookSearch sets it): the tool sets it too, once.
    expect(plainQuery('scene=blockout&look=')).toBe('scene=blockout&look=plain');
    expect(plainQuery('look&scene=blockout')).toBe('scene=blockout&look=plain');
    // A look that is named stays: every unit, some units, a word left out, the stand-ins said already.
    for (const q of ['scene=blockout&look=all', 'look=fraser,lights,-glow&scene=blockout', 'scene=blockout&look=plain', 'scene=blockout&look=all#d=AB']) expect(plainQuery(q)).toBe(q);
    expect(plainQuery(plainQuery('scene=blockout'))).toBe('scene=blockout&look=plain');
  });

  it('names the stand-ins in the page\'s own word: such a page reads as written and as off, whichever way the flip lies', () => {
    for (const opensReal of [false, true]) {
      const said = `?mode=live&${wholeQuery(plainQuery('scene=blockout'))}`;
      expect(lookSearch(said, opensReal)).toBe(said);
      expect(unitsOn(said, opensReal)).toBe(false);
    }
    // What the word is for: with the flip turned, the same page with no look word opens on every real unit.
    expect(lookSearch('?mode=live&scene=blockout&list=whole', true)).toBe('?mode=live&scene=blockout&list=whole&look=all');
    expect(unitsOn('?mode=live&scene=blockout&list=whole', true)).toBe(true);
    expect(unitsOn('?mode=live&scene=blockout&list=whole', false)).toBe(false);
  });

  it('opens a live page asked for the whole catalogue with its look said; the visitor\'s page and the other modes as written', async () => {
    const asked: string[] = [];
    const page = (held: string | null) => async (o: { query?: string; mode?: string }) => {
      asked.push(`${o.mode ?? 'capture'}:${o.query ?? ''}`);
      return { page: { evaluate: async <T,>(_run: () => T): Promise<T> => held as T }, close: async () => undefined };
    };
    const stop = (): void => undefined;
    const open = openWhole(page('whole'), { stop });
    await open({ query: 'scene=blockout', mode: 'live' });
    await open({ query: 'scene=blockout&look=all', mode: 'live' });
    await open({ query: 'scene=blockout#d=AB', mode: 'live' });
    await open({ mode: 'live' });
    expect(asked).toEqual(['live:scene=blockout&look=plain&list=whole', 'live:scene=blockout&look=all&list=whole', 'live:scene=blockout&look=plain&list=whole#d=AB', 'live:look=plain&list=whole']);
    // A capture, autopilot or probe page reads its address as written (lookSearch): nothing is added.
    await open({ query: 'scene=blockout&still=4' });
    await open({ query: 'look=fraser', mode: 'probe' });
    expect(asked.slice(-2)).toEqual(['capture:scene=blockout&still=4', 'probe:look=fraser']);
    // The visitor's sitting says no word at all: it opens as the build's own lay has it.
    await openWhole(page('release'), { whole: false, stop })({ query: 'scene=blockout', mode: 'live' });
    expect(asked.at(-1)).toBe('live:scene=blockout');
  });

  it('reads the Real units switch by the page\'s own rule, whichever way the flip lies', () => {
    const start = `http://h/app/?mode=live&${wholeQuery(plainQuery('scene=blockout&review=94'))}#d=AB`;
    for (const opensReal of [false, true]) {
      const on = unitsAddress(start, true, opensReal);
      expect(on).toBe('http://h/app/?mode=live&scene=blockout&review=94&list=whole&look=all#d=AB');
      expect(unitsPressedOn(start, on)).toBe(true);
      const off = unitsAddress(on, false, opensReal);
      expect(unitsPressedOff(start, off)).toEqual({ ok: true, written: opensReal ? 'look=plain' : 'taken off' });
      // What the page loads then says off, as the walk asks of the switch beside this.
      expect(unitsOn(off.slice(off.indexOf('?'), off.indexOf('#')), opensReal)).toBe(false);
    }
    // The walk says where it starts: on the stand-ins by name, the switch off.
    expect(text('tools/ui-units.mjs')).toContain("wordsOf(off.url).includes('look=plain') && off.checked === 'false'");
    // Red: a word lost, a word more, another look, another path, another tree, the look still all.
    expect(unitsPressedOn(start, 'http://h/app/?mode=live&scene=blockout&list=whole&look=all#d=AB')).toBe(false);
    expect(unitsPressedOn(start, 'http://h/app/?mode=live&scene=blockout&review=94&look=all&list=whole#d=AB')).toBe(false);
    expect(unitsPressedOn(start, start)).toBe(false);
    const stood = 'http://h/app/?mode=live&scene=blockout&review=94&list=whole';
    expect(unitsPressedOff(start, `${stood}#d=AB`).ok).toBe(true);
    expect(unitsPressedOff(start, `${stood}&look=plain#d=AB`).ok).toBe(true);
    expect(unitsPressedOff(start, `${stood}&look=all#d=AB`)).toEqual({ ok: false, written: 'look=all' });
    expect(unitsPressedOff(start, `${stood}&look=fraser#d=AB`).ok).toBe(false);
    expect(unitsPressedOff(start, 'http://h/app/?mode=live&scene=blockout&list=whole#d=AB').ok).toBe(false);
    expect(unitsPressedOff(start, `${stood}&smooth=off#d=AB`).ok).toBe(false);
    expect(unitsPressedOff(start, `${stood}#d=CD`).ok).toBe(false);
    expect(unitsPressedOff(start, 'http://h/other/?mode=live&scene=blockout&review=94&list=whole#d=AB').ok).toBe(false);
  });

  it('says a look in every address a tool writes for a live page by its own hand', () => {
    // A tool that launches its own browser writes its address itself: each line that writes mode=live names a look.
    const bare: string[] = [];
    for (const n of readdirSync(new URL('tools/', root)).filter((f) => /^ui-.*\.mjs$/.test(f))) {
      text(`tools/${n}`).split('\n').forEach((line, k) => {
        if (/\?mode=live/.test(line) && !/^\s*(\/\/|\*)/.test(line) && !/look=/.test(line)) bare.push(`${n}:${k + 1}`);
      });
    }
    expect(bare).toEqual([]);
    expect(text('tools/ui-pass.mjs')).toContain("?mode=live&level=${size.level}&look=${look || 'plain'}&${WHOLE_WORD}");
    expect(text('tools/ui-marker-reach.mjs')).toContain('?mode=live&level=${size.level}&look=plain`');
    // The two walks of the preloader open an address with no mode word, which is a live page: the stand-ins by name.
    expect(text('tools/ui-check.mjs')).toContain("open(width, height, 'loader=0&look=plain')");
    expect(text('tools/ui-check.mjs')).toContain("const query = room ? '?look=room' : '?look=plain';");
    // The framing tool calls a page that says look=plain what it is.
    expect(text('tools/ui-framing.mjs')).toContain("got.real && got.real !== 'plain' ? `look=${got.real}` : 'stand-ins'");
  });
});

describe('the tools of the interface and the wait at an address (decision (429), point 2)', () => {
  it('gives every address of the app that is waited on until its load three minutes, not the browser\'s own 30 s', () => {
    // On the real units and a busy machine the page's load came after the browser's own 30 s (the trial of (415)).
    // A page of a tool's own making (the mock, the tiles' sheet) is light and keeps the browser's wait; an address
    // that is only waited on until it is committed returns at once.
    const own = ['http://mock.test/', 'http://tiles.check/', 'about:blank'];
    const tools = readdirSync(new URL('tools/', root)).filter((f) => /^ui-.*\.mjs$/.test(f));
    let seen = 0;
    for (const tool of tools) {
      for (const line of text(`tools/${tool}`).split('\n')) {
        if (!/\.(goto|reload)\(/.test(line) || own.some((o) => line.includes(o)) || line.includes("waitUntil: 'commit'")) continue;
        seen += 1;
        expect(line, `${tool}: ${line.trim()}`).toContain("waitUntil: 'load', timeout: 180000 }");
      }
    }
    // 14 since tools/ui-rest-make.mjs (decision (850)): its one load anew, with the three minutes.
    expect(seen).toBe(14);
  });
});
