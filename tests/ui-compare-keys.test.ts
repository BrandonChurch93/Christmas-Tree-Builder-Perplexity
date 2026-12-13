// npm run compare -- --unit <id> (kit/REQUESTS.md row 84; tools/compare.mjs): which view stands for a key, the size
// it is asked for at, where the two pictures stand, the words on them and the form of the verdict. The pictures
// themselves are drawn in a browser by the unit's own tool.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { FORMAT, TIER, UNIT_TOOLS, atFormat, compareVerdict, fitInside, pairLayout, pairWords, pickView, whenSaid } from '../tools/compare.mjs';

const config = raw as unknown as { formats: Record<string, { width: number; height: number }>; tiers: Record<string, unknown>; units: { id: string; keys: string[] }[] };
const hd = config.formats[FORMAT];

describe('compare: the unit, its keys and its tool', () => {
  it('draws at the format and tier the quality bar names, and both are in the config', () => {
    expect(FORMAT).toBe('hd');
    expect(TIER).toBe('preview');
    expect(hd).toEqual({ width: 1920, height: 1080 });
    expect(config.tiers[TIER]).toBeTruthy();
  });

  it('has the command in package.json, and the look unit with its nine keys in the config', () => {
    const scripts = (JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }).scripts;
    expect(scripts.compare).toBe('node tools/compare.mjs');
    const look = config.units.find((u) => u.id === 'look');
    expect(look?.keys).toEqual(['S1e', 'S1-bare', 'S1-lights', 'S1-G', 'S1-out', 'M1', 'M2', 'T1', 'T1c']);
  });

  it('names for a unit a tool that is in the repo, and an approved picture stands for every key of every unit', () => {
    for (const [id, tool] of Object.entries(UNIT_TOOLS)) {
      expect(config.units.some((u) => u.id === id)).toBe(true);
      expect(existsSync(tool.file)).toBe(true);
    }
    for (const unit of config.units) for (const key of unit.keys) expect(existsSync(`references/approved/${key}.jpg`), key).toBe(true);
  });

  it('asks the tool for views by id, at the tier, at a scale, into a folder, with the look words when given', () => {
    const tool = UNIT_TOOLS.look;
    expect(tool.ask({ ids: ['hero', 'm1'], tier: TIER, scale: 1.2, dir: '/x', look: null })).toEqual(['--only', 'hero,m1', '--tier', 'preview', '--scale', '1.2', '--out', '/x']);
    expect(tool.ask({ ids: ['t1'], tier: TIER, scale: 0.9, dir: '/x', look: 'all' }).slice(-2)).toEqual(['--look', 'all']);
    expect(tool.picture('/x', 'hero')).toBe('/x/hero.png');
  });
});

describe('compare: the view of a key', () => {
  const views = [
    { id: 'hero', key: 'S1e', size: [1600, 893] as [number, number], note: 'the hero wide' },
    { id: 'tree-near', key: 'T1', size: [896, 1200] as [number, number], asked: true },
    { id: 't1', key: 'T1', size: [896, 1200] as [number, number] },
    { id: 'tree', key: 'T1', size: [896, 1200] as [number, number] },
    { id: 'faces', size: [448, 250] as [number, number] },
  ];

  it('is the first the list names for the key, views drawn only when asked for left out', () => {
    expect(pickView(views, 'S1e')?.id).toBe('hero');
    expect(pickView(views, 'T1')?.id).toBe('t1');
  });

  it('is none where the list names no view for the key', () => {
    expect(pickView(views, 'S1-G')).toBeNull();
    expect(pickView([], 'S1e')).toBeNull();
  });
});

describe('compare: the size a view is asked for at', () => {
  it('is the largest of the view\'s own shape inside the format', () => {
    expect(fitInside([1600, 893], hd)).toEqual({ scale: 1.2, width: 1920, height: 1072 });
    expect(fitInside([896, 1200], hd)).toEqual({ scale: 0.9, width: 806, height: 1080 });
    expect(fitInside([1920, 1080], hd)).toEqual({ scale: 1, width: 1920, height: 1080 });
    expect(fitInside([960, 540], hd)).toEqual({ scale: 2, width: 1920, height: 1080 });
  });

  it('never passes the format on either side', () => {
    for (const size of [[1600, 893], [896, 1200], [800, 1000], [448, 250], [1000, 1000], [333, 777]] as [number, number][]) {
      const fit = fitInside(size, hd);
      expect(fit.width).toBeLessThanOrEqual(hd.width);
      expect(fit.height).toBeLessThanOrEqual(hd.height);
      expect(fit.width === hd.width || fit.height === hd.height).toBe(true);
      // The whole pixels are those the unit's tool makes of the scale it is told.
      expect(fit.width).toBe(Math.round(size[0] * Number(String(fit.scale))));
      expect(fit.height).toBe(Math.round(size[1] * Number(String(fit.scale))));
    }
  });

  it('says whether a picture is at the format itself', () => {
    expect(atFormat({ width: 1920, height: 1080 }, hd)).toBe(true);
    expect(atFormat({ width: 1920, height: 1072 }, hd)).toBe(false);
    expect(atFormat({ width: 806, height: 1080 }, hd)).toBe(false);
  });
});

describe('compare: where the two pictures stand', () => {
  it('sets the approved picture first and ours second, both of one width, from one top line', () => {
    const l = pairLayout({ width: 1920, height: 1072 }, { width: 2752, height: 1536 });
    expect(l.approved.x).toBeLessThan(l.ours.x);
    expect(l.approved.width).toBe(1920);
    expect(l.ours.width).toBe(1920);
    expect(l.approved.y).toBe(l.ours.y);
    expect(l.approved.height).toBe(1072);
    expect(l.ours.x).toBeGreaterThanOrEqual(l.approved.x + l.approved.width);
    expect(l.width).toBeGreaterThanOrEqual(l.ours.x + l.ours.width);
    expect(l.under).toBe(l.head + 1072);
    expect(l.height).toBeGreaterThanOrEqual(l.under + l.foot);
  });

  it('sets words that grow with the picture and never go under a size that is read', () => {
    const wide = pairLayout({ width: 1920, height: 1072 }, { width: 2752, height: 1536 });
    expect([wide.nameSize, wide.underSize]).toEqual([30, 22]);
    expect(wide.head).toBeGreaterThan(wide.nameSize);
    expect(wide.foot).toBeGreaterThan(wide.underSize);
    const narrow = pairLayout({ width: 806, height: 1080 }, { width: 1792, height: 2400 });
    expect([narrow.nameSize, narrow.underSize]).toEqual([16, 13]);
  });

  it('keeps the approved picture\'s own shape when ours is of another, and leaves room for the taller', () => {
    const l = pairLayout({ width: 1920, height: 1080 }, { width: 2752, height: 1536 });
    expect(l.approved.height).toBe(1072);
    expect(l.ours.height).toBe(1080);
    expect(l.under).toBe(l.head + 1080);
    const upright = pairLayout({ width: 806, height: 1080 }, { width: 1792, height: 2400 });
    expect(upright.approved).toMatchObject({ width: 806, height: 1079 });
    expect(upright.under).toBe(upright.head + 1080);
  });
});

describe('compare: the words on a pair', () => {
  const pair = {
    key: 'S1e',
    approved: { commit: '78cff70', date: '2026-12-11T00:48:33Z' },
    view: { id: 'hero', note: 'the hero wide, the first view of the scene' },
    tool: { command: 'npm run look:views' },
    drawn: { width: 1920, height: 1072, tier: 'preview', look: 'all', at: '2026-12-13T01:30:00Z', revision: { hash: 'ecb5703', changedSince: false } },
  };

  it('names each picture and gives its commit and its date under it', () => {
    const w = pairWords(pair);
    expect(w.approvedName).toBe('approved S1e');
    expect(w.approvedUnder).toBe('references/approved/S1e.jpg, commit 78cff70, Dec 10, 2026, 5:48 PM MT');
    expect(w.oursName).toBe('ours: hero, the hero wide, the first view of the scene');
    expect(w.oursUnder).toBe('commit ecb5703, drawn Dec 12, 2026, 6:30 PM MT, 1920 by 1072, preview tier, look all, by npm run look:views --only hero');
  });

  it('says so when the page was built with changes not committed, or its commit is not known', () => {
    expect(pairWords({ ...pair, drawn: { ...pair.drawn, revision: { hash: 'ecb5703', changedSince: true } } }).oursUnder).toContain('commit ecb5703, with changes not committed, drawn');
    expect(pairWords({ ...pair, drawn: { ...pair.drawn, look: null, revision: { hash: null } } }).oursUnder).toBe('commit unknown, drawn Dec 12, 2026, 6:30 PM MT, 1920 by 1072, preview tier, by npm run look:views --only hero');
    expect(whenSaid(null)).toBe('Dec 31, 1969, 5:00 PM MT');
    expect(whenSaid('no date')).toBe('date unknown');
  });

  it('holds no dash longer than a hyphen and no exclamation point', () => {
    const w = pairWords(pair);
    for (const line of Object.values(w)) expect(line).not.toMatch(/[\u2013\u2014!]/);
  });
});

describe('compare: the verdict', () => {
  it('is exit 0 with every key there', () => {
    const v = compareVerdict('look', [{ key: 'S1e', there: true, file: 'out/compare/look/S1e.jpg' }, { key: 'M1', there: true, file: 'out/compare/look/M1.jpg', said: 'made now' }]);
    expect(v.exit).toBe(0);
    expect(v.summary).toBe('compare --unit look: all 2 keys there.');
    expect(v.lines).toEqual(['ok       S1e        out/compare/look/S1e.jpg', 'ok       M1         out/compare/look/M1.jpg  (made now)']);
  });

  it('is exit 1 with one missing, and lists it with its reason', () => {
    const v = compareVerdict('look', [{ key: 'S1e', there: true, file: 'out/compare/look/S1e.jpg' }, { key: 'S1-G', there: false, why: 'the unit\'s tool names no view for this key (tools/look-views.mjs)' }]);
    expect(v.exit).toBe(1);
    expect(v.lines[1]).toBe('missing  S1-G       the unit\'s tool names no view for this key (tools/look-views.mjs)');
    expect(v.summary).toBe('compare --unit look: 1 of 2 keys missing (S1-G), 1 there.');
  });
});
