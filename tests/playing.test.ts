// What is drawn while a change of design plays, and what becomes of a change asked for while one plays (src/scenes/playing.ts).
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import type { Design } from '../src/app/design';
import { changeTree } from '../src/scenes/placing';
import { advance, ask, momentAt, momentReport, partsAt, settledOn, wholeMoment, type Moment } from '../src/scenes/playing';
import { themeDesign } from '../src/scenes/themes';
import { COLOUR_RACE_S, TREE_TURN_S, changeBetween, changeLength, showing, type ChangeCause } from '../src/scenes/transitions';
import { aroundFor, hangRise, treeOf } from '../src/scenes/trees';
import { hangPoint } from '../src/world/tree/grow';

const config = raw as unknown as Config;
const cat = config.catalogue;
const seed = config.seed;
const rise = hangRise(seed);
const themes = ['classic', 'scandi', 'vintage', 'white', 'rustic', 'retro'].map((id) => themeDesign(id, cat, config.defaults, seed));
const classic = themes[0]!;
const cool: Design = { ...classic, lightColour: classic.lightColour === 'cool' ? 'warm' : 'cool' };
const cabin: Design = { ...classic, room: classic.room === 'cabin' ? 'studio' : 'cabin' };
const dimmer: Design = { ...classic, lamps: classic.lamps === 40 ? 60 : 40 };
const other = classic.species === 'noble' ? 'fraser' : 'noble';
const noble = changeTree(classic, treeOf(classic.species, classic.heightFt, seed), treeOf(other, 6, seed), aroundFor({ ...classic, species: other, heightFt: 6 }, seed), cat).design;
// The same tree in another dressing: a new ornament on every hang point the old design uses, other colours, no garland.
const redressed: Design = { ...classic, lightColour: cool.lightColour, ornaments: classic.ornaments.map((o) => ({ ...o })), garland: null };

const STEPS = 48;
function sweep(from: Design, to: Design, cause: ChangeCause, reduced = false): { t: number; m: Moment }[] {
  const change = changeBetween(from, to, cause, cat);
  const length = changeLength(change, reduced);
  return Array.from({ length: STEPS + 1 }, (_, i) => (length * i) / STEPS).map((t) => ({ t, m: partsAt(from, to, showing(change, t, reduced), rise) }));
}
const differ = (a: Design, b: Design): boolean => a.species !== b.species || a.heightFt !== b.heightFt;

describe('what is drawn while a change plays', () => {
  it('draws a design at rest whole', () => {
    const m = wholeMoment(classic);
    expect(m.tree).toBe(classic);
    expect(m.room).toBe(classic);
    expect(m.strands).toEqual([{ of: classic, from: 0, to: 1 }]);
    expect(m.ornaments).toBe(classic.ornaments);
    expect([m.garland, m.topper, m.base].every((p) => p === classic)).toBe(true);
    expect(m.come).toEqual({ lights: 1, ornaments: 1, garland: 1, topper: 1, base: 1 });
    expect([m.turn, m.dark, m.fade]).toEqual([0, 0, null]);
    expect(wholeMoment({ ...classic, lights: 0 }).strands).toEqual([]);
  });

  it('measures how high a hang point sits, from 0 at the foot of the crown to 1 at its top', () => {
    const tree = treeOf(classic.species, classic.heightFt, seed);
    const rises = Array.from({ length: tree.hangCount }, (_, at) => rise(classic, at));
    expect(Math.min(...rises)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...rises)).toBeLessThanOrEqual(1);
    expect(Math.max(...rises) - Math.min(...rises)).toBeGreaterThan(0.5);
    expect([rise(classic, -1), rise(classic, tree.hangCount), rise(classic, 1.5)]).toEqual([1, 1, 1]);
    const ys = rises.map((_, at) => hangPoint(tree, at).y);
    const byHeight = ys.map((_, at) => at).sort((a, b) => ys[a]! - ys[b]!);
    expect(byHeight.map((at) => rises[at]!)).toEqual([...rises].sort((a, b) => a - b));
    expect(rises[byHeight[0]!]).toBeLessThan(rises[byHeight[byHeight.length - 1]!]!);
  });

  it('draws every part from one design or the other, the new dressing never on the old tree and the old never on the new', () => {
    const cases: [Design, Design, ChangeCause][] = [[classic, cool, 'edit'], [classic, cabin, 'edit'], [classic, noble, 'edit'], [noble, classic, 'edit'], [classic, redressed, 'theme']];
    for (const a of themes) for (const b of themes) if (a !== b) cases.push([a, b, 'theme']);
    let moments = 0;
    let apart = 0;
    for (const [from, to, cause] of cases) {
      for (const reduced of [false, true]) {
        for (const { m } of sweep(from, to, cause, reduced)) {
          moments++;
          const own = m.tree;
          expect(own === from || own === to).toBe(true);
          expect(m.room === from || m.room === to).toBe(true);
          expect(m.strands.every((s) => (s.of === from || s.of === to) && s.of.lights > 0 && s.from >= 0 && s.to > s.from && s.to <= 1)).toBe(true);
          expect(m.ornaments.every((o) => from.ornaments.includes(o) || to.ornaments.includes(o))).toBe(true);
          expect([m.garland, m.topper, m.base].every((p) => p === null || p === from || p === to)).toBe(true);
          if (!differ(from, to)) continue;
          apart++;
          expect(m.strands.every((s) => s.of === own)).toBe(true);
          expect(m.ornaments.every((o) => own.ornaments.includes(o))).toBe(true);
          expect([m.garland, m.topper, m.base].every((p) => p === null || p === own)).toBe(true);
        }
      }
    }
    expect(moments).toBe(cases.length * 2 * (STEPS + 1));
    expect(apart).toBeGreaterThan(1000);
  });

  it('never hangs the dressing of one tree on the other, whatever the moment says', () => {
    const all = { lights: 1, ornaments: 1, garland: 1, topper: 1, base: 1 };
    const early = partsAt(classic, noble, { done: false, tree: 'old', room: 'old', come: all, old: true, turn: 0, dark: 0, fade: null }, rise);
    expect(early.strands).toEqual([{ of: classic, from: 0, to: 1 }]);
    expect(early.ornaments).toBe(classic.ornaments);
    expect([early.garland, early.topper, early.base].every((p) => p === classic)).toBe(true);
    expect(early.come).toEqual({ lights: 0, ornaments: 0, garland: 0, topper: 0, base: 0 });
    const late = partsAt(classic, noble, { done: false, tree: 'new', room: 'new', come: { ...all, lights: 0.5, ornaments: 0.5, topper: 0 }, old: true, turn: 0, dark: 0, fade: null }, rise);
    expect(late.strands).toEqual([{ of: noble, from: 0, to: 0.5 }]);
    expect(late.ornaments.length).toBeGreaterThan(0);
    expect(late.ornaments.every((o) => noble.ornaments.includes(o) && rise(noble, o.at) < 0.5)).toBe(true);
    expect([late.garland, late.topper, late.base]).toEqual([noble, null, noble]);
    const none = partsAt(classic, noble, { done: false, tree: 'new', room: 'new', come: { ...all, ornaments: 0 }, old: false, turn: 0, dark: 0, fade: null }, rise);
    expect(none.ornaments).toEqual([]);
  });

  it('ends on the new design whole, and starts a colour race with the old strand whole', () => {
    for (const [to, cause] of [[cool, 'edit'], [noble, 'edit'], [cabin, 'edit'], [redressed, 'theme']] as const) {
      expect(sweep(classic, to, cause)[STEPS]!.m).toEqual(wholeMoment(to));
    }
    const first = sweep(classic, cool, 'edit')[0]!.m;
    expect(first.strands).toEqual([{ of: classic, from: 0, to: 1 }]);
    expect(first.ornaments).toBe(cool.ornaments);
  });

  it('lets new colours climb the strand from the bottom, the old ones lit above them and never both on one bulb', () => {
    let last = 0;
    let both = 0;
    for (const { m } of sweep(classic, cool, 'edit').slice(0, -1)) {
      const fresh = m.strands.find((s) => s.of === cool);
      const line = fresh ? fresh.to : 0;
      expect(fresh ? fresh.from : 0).toBe(0);
      expect(m.strands.find((s) => s.of === classic)).toEqual({ of: classic, from: line, to: 1 });
      expect(m.strands.length).toBe(fresh ? 2 : 1);
      expect(line).toBeGreaterThanOrEqual(last);
      last = line;
      if (fresh) both++;
    }
    expect(both).toBe(STEPS - 1);
    expect(last).toBeGreaterThan(0.9);
  });

  it('brings the ornaments on from the bottom up and never hangs two on one hang point', () => {
    let fresh = 0;
    let mixed = 0;
    for (const { m } of sweep(classic, redressed, 'theme')) {
      const ats = m.ornaments.map((o) => o.at);
      expect(new Set(ats).size).toBe(ats.length);
      expect(ats).toEqual([...ats].sort((a, b) => a - b));
      const line = m.come.ornaments;
      const news = m.ornaments.filter((o) => redressed.ornaments.includes(o));
      const olds = m.ornaments.filter((o) => classic.ornaments.includes(o));
      expect(news.length + olds.length).toBe(classic.ornaments.length);
      if (line > 0 && line < 1) {
        expect(news.every((o) => rise(classic, o.at) < line) && olds.every((o) => rise(classic, o.at) >= line)).toBe(true);
        if (news.length > 0 && olds.length > 0) mixed++;
      }
      expect(news.length).toBeGreaterThanOrEqual(fresh);
      fresh = news.length;
    }
    expect(mixed).toBeGreaterThan(3);
    expect(fresh).toBe(redressed.ornaments.length);
  });

  it('swaps a part that is one piece when its turn begins, and keeps the old one until then on a tree that stays', () => {
    let kept = 0;
    for (const { m } of sweep(classic, redressed, 'theme').slice(0, -1)) {
      expect(m.tree).toBe(redressed);
      for (const part of ['garland', 'topper', 'base'] as const) {
        expect(m[part]).toBe(m.come[part] > 0 ? redressed : classic);
        if (m[part] === classic) kept++;
      }
    }
    expect(kept).toBeGreaterThan(STEPS);
  });

  it('turns the old tree away with all it carries and brings the new one round dressed, its lights racing back up', () => {
    const half = TREE_TURN_S / 2;
    let last = 0;
    for (const { t, m } of sweep(classic, noble, 'edit').slice(0, -1)) {
      const own = t < half ? classic : noble;
      expect(m.tree).toBe(own);
      expect(m.ornaments).toBe(own.ornaments);
      expect([m.garland, m.topper, m.base].every((p) => p === own)).toBe(true);
      if (t < half) {
        expect(m.strands).toEqual([{ of: classic, from: 0, to: 1 }]);
        continue;
      }
      expect(m.strands.every((s) => s.of === noble && s.from === 0)).toBe(true);
      const line = m.strands[0]?.to ?? 0;
      expect(line).toBeGreaterThanOrEqual(last);
      last = line;
    }
    expect(last).toBeGreaterThan(0.9);
    expect(partsAt(classic, noble, showing(changeBetween(classic, noble, 'edit', cat), half, false), rise).turn).toBeCloseTo(180, 6);
  });

  it('hands on the dip of a room change and the one cross-fade of reduced motion', () => {
    const dip = sweep(classic, cabin, 'edit');
    expect(Math.max(...dip.map(({ m }) => m.dark))).toBeCloseTo(1, 6);
    expect(dip.map(({ m }) => m.room === cabin)).toEqual(dip.map((_, i) => i >= STEPS / 2));
    for (const [to, cause] of [[cool, 'edit'], [noble, 'edit'], [cabin, 'edit'], [redressed, 'theme']] as const) {
      let last = -1;
      for (const { m } of sweep(classic, to, cause, true).slice(0, -1)) {
        expect({ ...m, fade: null }).toEqual(wholeMoment(to));
        expect(m.fade).toBeGreaterThan(last);
        last = m.fade ?? 2;
      }
      expect(last).toBeLessThan(1);
    }
  });
});

describe('a change asked for while another plays', () => {
  const rest = settledOn(classic);
  const end = 2 + COLOUR_RACE_S;

  it('changes nothing for the same design, shows a plain change at once and begins a played one when it is asked for', () => {
    expect(ask(rest, classic, 'edit', 1, cat)).toBe(rest);
    expect(ask(rest, { ...classic }, 'theme', 1, cat)).toBe(rest);
    const plain = ask(rest, dimmer, 'edit', 1, cat);
    expect(plain.from).toBeNull();
    expect(plain.to).toBe(dimmer);
    expect(momentAt(plain, 1, cat, rise)).toEqual(wholeMoment(dimmer));
    const p = ask(rest, cool, 'edit', 2, cat);
    expect(p.from).toBe(classic);
    expect(p.to).toBe(cool);
    expect([p.at, p.change.kind, p.next]).toEqual([2, 'colour', null]);
    expect(momentAt(p, 2.25, cat, rise)).toEqual(partsAt(classic, cool, showing(p.change, 0.25, false), rise));
    expect(momentAt(p, 1, cat, rise)).toEqual(partsAt(classic, cool, showing(p.change, 0, false), rise));
    expect(momentAt(p, end, cat, rise)).toEqual(wholeMoment(cool));
    expect(advance(p, end, cat)).toEqual(settledOn(cool));
    expect(advance(p, Number.NaN, cat)).toEqual(settledOn(cool));
    expect(advance(p, 2.25, cat)).toBe(p);
  });

  it('lets a change that shows at once go to the target of the change in play at once', () => {
    const p = ask(rest, cool, 'edit', 2, cat);
    const dim: Design = { ...cool, lamps: dimmer.lamps };
    const q = ask(p, dim, 'edit', 2.25, cat);
    expect(q.from).toBe(classic);
    expect(q.to).toBe(dim);
    expect(q.change).toBe(p.change);
    expect([q.at, q.next]).toEqual([2, null]);
    const m = momentAt(q, 2.25, cat, rise);
    expect(m.room).toBe(dim);
    expect(m.strands).toEqual([{ of: dim, from: 0, to: 0.25 / COLOUR_RACE_S }, { of: classic, from: 0.25 / COLOUR_RACE_S, to: 1 }]);
    expect(advance(q, 5, cat)).toEqual(settledOn(dim));
  });

  it('makes a played change wait for the end, keeps only the newest that waits and begins it where the first ended', () => {
    const p = ask(rest, cool, 'edit', 2, cat);
    const q = ask(ask(p, cabin, 'edit', 2.25, cat), noble, 'edit', 2.5, cat);
    expect(q.to).toBe(cool);
    expect(q.next).toEqual({ design: noble, cause: 'edit' });
    expect(momentAt(q, 2.5, cat, rise)).toEqual(momentAt(p, 2.5, cat, rise));
    const then = advance(q, end + 0.5, cat);
    expect(then.from).toBe(cool);
    expect(then.to).toBe(noble);
    expect([then.at, then.change.kind, then.next]).toEqual([end, 'tree', null]);
    expect(momentAt(q, end + 0.5, cat, rise)).toEqual(partsAt(cool, noble, showing(then.change, 0.5, false), rise));
    expect(advance(q, end + TREE_TURN_S, cat)).toEqual(settledOn(noble));
    // Any moment alone and in any order.
    const late = momentAt(q, end + 1, cat, rise);
    const early = momentAt(q, 2.25, cat, rise);
    expect(momentAt(q, 2.25, cat, rise)).toEqual(early);
    expect(momentAt(q, end + 1, cat, rise)).toEqual(late);
    // The one asked for last again changes nothing; going back to the design shown ends at rest; a theme among those that wait is played as one.
    expect(ask(q, noble, 'edit', 2.6, cat)).toBe(q);
    expect(advance(ask(q, cool, 'edit', 2.6, cat), end, cat)).toEqual(settledOn(cool));
    expect(ask(ask(p, themes[1]!, 'theme', 2.25, cat), noble, 'edit', 2.5, cat).next).toEqual({ design: noble, cause: 'theme' });
  });

  it('plays every change as one cross-fade with reduced motion', () => {
    const p = ask(settledOn(classic, true), noble, 'edit', 1, cat);
    const m = momentAt(p, 1.125, cat, rise);
    expect(m.tree).toBe(noble);
    expect(m.turn).toBe(0);
    expect(m.fade).toBeGreaterThan(0);
    expect(m.fade).toBeLessThan(1);
    expect(advance(p, 1 + changeLength(p.change, true), cat)).toEqual(settledOn(noble, true));
    expect(ask(settledOn(classic, true), dimmer, 'edit', 1, cat).reduced).toBe(true);
  });
});

describe('a moment in a plain shape', () => {
  it('names every part by what it is made from, and tells a part that is not there from a design that has none', () => {
    const a = themeDesign('classic', cat, config.defaults, seed);
    const b = themeDesign('scandi', cat, config.defaults, seed);
    const [o1, o2] = [a.ornaments[0]!, b.ornaments[1]!];
    const m: Moment = {
      tree: a,
      room: b,
      strands: [
        { of: b, from: 0, to: 0.25 },
        { of: a, from: 0.25, to: 1 },
      ],
      ornaments: [o1, o2],
      garland: null,
      topper: a,
      base: b,
      come: { lights: 1, ornaments: 0.5, garland: 0.25, topper: 0.125, base: 0 },
      turn: 0.375,
      dark: 0.75,
      fade: 0.0625,
    };
    expect(momentReport(m)).toEqual({
      tree: `${a.species}|${a.heightFt}|${a.snow}`,
      room: `${b.room}|${b.switches[0]},${b.switches[1]}|${b.lamps}`,
      strands: [
        { of: `${b.species}|${b.heightFt}|${b.bulb}|${b.lightColour}|${b.customLight}|${b.lights}|${b.motion}`, from: 0, to: 0.25 },
        { of: `${a.species}|${a.heightFt}|${a.bulb}|${a.lightColour}|${a.customLight}|${a.lights}|${a.motion}`, from: 0.25, to: 1 },
      ],
      ornaments: [`${o1.at}|${o1.design}|${o1.finish}|${o1.colour}|${o1.size}`, `${o2.at}|${o2.design}|${o2.finish}|${o2.colour}|${o2.size}`],
      garland: null,
      topper: `${a.topper}|${a.topperSize}|${a.topperGlow}`,
      base: `${b.base}|${b.gifts}|${b.paper}`,
      come: { lights: 1, ornaments: 0.5, garland: 0.25, topper: 0.125, base: 0 },
      turn: 0.375,
      dark: 0.75,
      fade: 0.0625,
    });
    // A garland that is drawn, one that is not there yet, and a design that has none.
    expect(a.garland).not.toBeNull();
    expect(momentReport({ ...m, garland: a }).garland).toBe(`${a.garland}|${a.drape}|${a.rows}`);
    expect(momentReport({ ...m, garland: { ...a, garland: null } }).garland).toBe('none');
    expect(momentReport({ ...m, topper: null, base: null, fade: null })).toMatchObject({ topper: null, base: null, fade: null });
    // Every field a part is made from shows in its line, so two moments that differ in one never read the same.
    const whole = momentReport(wholeMoment(a));
    const other: Partial<Record<keyof Design, unknown>> = {
      species: 'noble', heightFt: 6, snow: 'heavy', bulb: 'globe', lightColour: 'cool', customLight: '#123456', lights: 150, motion: 'chase',
      garland: 'none of these', drape: 'x', rows: 99, topper: 'x', topperSize: 'x', topperGlow: !a.topperGlow, base: 'x', gifts: 99, paper: 'x',
      room: 'studio', switches: [!a.switches[0], a.switches[1]], lamps: 1,
    };
    for (const [key, value] of Object.entries(other)) {
      expect(JSON.stringify(momentReport(wholeMoment({ ...a, [key]: value }))), key).not.toBe(JSON.stringify(whole));
    }
    for (const key of ['at', 'design', 'finish', 'colour', 'size'] as const) {
      const changed = { ...a, ornaments: [{ ...o1, [key]: key === 'at' ? o1.at + 1000 : 'x' }, ...a.ornaments.slice(1)] };
      expect(JSON.stringify(momentReport(wholeMoment(changed))), key).not.toBe(JSON.stringify(whole));
    }
    // The report is a copy: changing it changes nothing in the moment.
    const report = momentReport(m);
    report.come.lights = 0;
    expect(m.come.lights).toBe(1);
  });
});
