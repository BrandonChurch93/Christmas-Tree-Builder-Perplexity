// The route of the visitor's pass (kit/REQUESTS.md row 85; tools/ui-pass-route.mjs): the steps in the kit's order, each
// control named by the words of src/ui/copy.ts and of the catalogue, how a step is judged, and how frames are counted
// so that a clip is the same on a slow machine. The walk itself is done in a browser by tools/ui-pass.mjs.
import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import { copy } from '../src/ui/copy';
import { AMOUNT_AT, HOLD, PARTS, clockAt, framesOf, judge, othersThen, passVerdict, planOf, routeFor, sizesOf, stepsMd, valueAt } from '../tools/ui-pass-route.mjs';

const config = raw as unknown as { screens: Record<string, [number, number]>; catalogue: Record<string, unknown> & { steps: string[]; themes: { id: string; name: string }[]; rooms: { id: string; switches: string[] }[] } };
const cat = config.catalogue;
const route = routeFor(cat, copy);
const ids = route.map((s) => s.id);

describe('the pass: its route', () => {
  it('walks the parts in the order the quality bar gives, each part in one run', () => {
    const parts = route.map((s) => s.part).filter((p, i, all) => i === 0 || all[i - 1] !== p);
    expect(parts).toEqual(PARTS);
    expect(ids[0]).toBe('preloader');
    expect(ids.slice(-4)).toEqual(['photo', 'save', 'link', 'fresh']);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('applies each theme, the one the page opens on last, and visits each room with both its switches', () => {
    const themes = ids.filter((id) => id.startsWith('theme:'));
    expect(themes).toEqual([...cat.themes.slice(1).map((t) => `theme:${t.id}`), `theme:${cat.themes[0]!.id}`]);
    for (const room of cat.rooms) {
      expect(ids).toContain(`room:${room.id}`);
      room.switches.forEach((_, i) => expect(ids).toContain(`switch:${room.id}:${i}`));
    }
    expect(ids.filter((id) => id.startsWith('room:')).at(-1)).toBe(`room:${(cat.themes[0] as unknown as { room: string }).room}`);
  });

  it('opens every step of the catalogue but the first, which the page opens on, by its own name on the rail', () => {
    const opened = route.filter((s) => s.id.startsWith('step:')).map((s) => s.control?.name);
    expect(opened).toEqual(cat.steps.slice(1));
    for (const s of route.filter((x) => x.id.startsWith('step:'))) expect(s.expect).toEqual([{ path: 'view.step', is: s.control?.name }]);
  });

  it('has the ornament steps in the kit order and the words of the copy on their controls', () => {
    const at = ids.indexOf('hang');
    expect(ids.slice(at, at + 5)).toEqual(['hang', 'move', 'copy', 'remove', 'fill']);
    const by = (id: string) => route.find((s) => s.id === id)!;
    expect(by('move').control?.name).toBe(copy.ornaments.move);
    expect(by('copy').control?.name).toBe(copy.ornaments.duplicate);
    expect(by('remove').control?.name).toBe(copy.ornaments.remove);
    expect(by('fill').control?.name).toBe(copy.ornaments.fill);
    expect(by('gifts').control?.name).toBe(copy.base.more);
    expect(by('amount').control?.name).toBe(copy.lights.amount);
    expect(by('amount').at).toBe(AMOUNT_AT);
    expect(by('lights-out').control?.name).toBe(copy.added.lightsOutSwitch);
    expect(by('photo').control?.name).toBe(copy.bar.photo);
    expect(by('save').control?.name).toBe(copy.photo.shutter);
    expect(by('link').control?.name).toBe(copy.photo.copyLink);
  });

  it('gives every step a name, plain words, a hold above nothing, and a control or a kind that needs none', () => {
    for (const s of route) {
      expect(s.says.length).toBeGreaterThan(3);
      expect(s.says).not.toMatch(/undefined|\[object/);
      expect(s.hold).toBeGreaterThan(0);
      if (!['open', 'hang', 'fresh'].includes(s.kind)) expect(s.control?.name, s.id).toBeTruthy();
    }
    // No sitting may end in photo mode: a link cannot bring it back.
    expect(route.filter((s) => s.keeps).map((s) => s.id)).toEqual(['photo', 'save', 'link']);
  });

  it('reads the three sizes from the config, with touch on the two a hand holds', () => {
    const sizes = sizesOf(config.screens);
    expect(sizes.desktop).toMatchObject({ width: 1920, height: 1080, touch: false, level: 'high' });
    expect(sizes.phone).toMatchObject({ width: 390, height: 844, touch: true, level: 'low' });
    expect(sizes.tablet).toMatchObject({ width: 834, height: 1194, touch: true, level: 'medium', screen: 'tabletPortrait' });
    expect(() => sizesOf({})).toThrow(/screens\.desktop/);
  });
});

describe('the pass: how a step is judged', () => {
  it('walks a change through the others and ends on the first', () => {
    expect(othersThen(['a', 'b', 'c'], 'b')).toEqual(['a', 'c', 'b']);
    expect(othersThen(['a', 'b'], 'x')).toEqual(['a', 'b']);
  });

  it('reads a value by its path', () => {
    expect(valueAt({ design: { ornaments: [1, 2] } }, 'design.ornaments.length')).toBe(2);
    expect(valueAt({ design: { switches: [true, false] } }, 'design.switches.1')).toBe(false);
    expect(valueAt({}, 'design.species')).toBeUndefined();
  });

  it('says a step took only when every reading holds, and says what it found', () => {
    expect(judge([{ path: 'a', is: 'x' }], { a: 'w' }, { a: 'x' }).took).toBe(true);
    const not = judge([{ path: 'a', is: 'x' }], { a: 'w' }, { a: 'w' });
    expect(not.took).toBe(false);
    expect(not.said).toBe('a is "x": NOT SO, "w" then "w"');
    expect(judge([{ path: 'n', by: 1 }], { n: 3 }, { n: 4 }).took).toBe(true);
    expect(judge([{ path: 'n', by: 1 }], { n: 3 }, { n: 5 }).took).toBe(false);
    expect(judge([{ path: 'n', by: 0 }], { n: 3 }, { n: 3 }).said).toBe('n stays: 3 then 3');
    expect(judge([{ path: 'n', by: -1 }], { n: 3 }, { n: 2 }).said).toBe('n goes down by 1: 3 then 2');
    expect(judge([{ path: 'n', more: true }], { n: 3 }, { n: 9 }).took).toBe(true);
    expect(judge([{ path: 's', flips: true }], { s: true }, { s: false }).took).toBe(true);
    expect(judge([{ path: 's', flips: true }], { s: true }, { s: true }).took).toBe(false);
    expect(judge([{ path: 'l', changes: true }], { l: 400 }, { l: 400 }).took).toBe(false);
    expect(judge([{ path: 'a', is: 'x' }, { path: 'b', is: 1 }], {}, { a: 'x', b: 2 }).took).toBe(false);
    expect(judge([{ path: 'a' }], {}, {}).took).toBe(false);
  });
});

describe('the pass: frames and the verdict', () => {
  it('counts frames from the hold and the frame rate alone, so a slow machine makes the same clip', () => {
    expect(framesOf(1, 10)).toBe(10);
    expect(framesOf(1, 30)).toBe(30);
    expect(framesOf(0.01, 10)).toBe(1);
    expect(clockAt(7, 10)).toBe(700);
    expect(clockAt(90, 30)).toBe(3000);
    const plan = planOf(route, 10);
    expect(plan.map((p) => p.id)).toEqual(ids);
    expect(plan.find((p) => p.id === 'theme:scandi')?.frames).toBe(framesOf(HOLD.theme, 10));
    expect(plan.find((p) => p.id === 'move')?.frames).toBe(framesOf(HOLD.press, 10) + 2 * framesOf(HOLD.between, 10));
    expect(plan.filter((p) => p.more).map((p) => p.id)).toEqual(['preloader', 'fresh']);
    // Three times the frame rate is three times the frames, where no hold rounds.
    const sum = (fps: number) => planOf(route, fps).reduce((n, p) => n + p.frames, 0);
    expect(sum(30)).toBe(3 * sum(10));
  });

  it('exits 0 when every step took, 1 with one that did not or is not built, 2 while the walk is not whole', () => {
    const all = route.map((s, i) => ({ id: s.id, part: s.part, says: s.says, frame: i * 10, frames: 10, verdict: 'took' as const }));
    expect(passVerdict(route, all)).toMatchObject({ whole: true, exit: 0 });
    expect(passVerdict(route, all).summary).toBe(`${route.length} of ${route.length} steps walked, ${route.length * 10} frames: ${route.length} took.`);
    const one = all.map((r) => (r.id === 'fill' ? { ...r, verdict: 'did not take' as const } : r));
    expect(passVerdict(route, one)).toMatchObject({ whole: true, exit: 1 });
    expect(passVerdict(route, one).summary).toContain('1 did not take (fill)');
    const unbuilt = all.map((r) => (r.id === 'save' ? { ...r, verdict: 'not built' as const, frames: 0 } : r));
    expect(passVerdict(route, unbuilt)).toMatchObject({ exit: 1 });
    expect(passVerdict(route, unbuilt).summary).toContain('1 not built (save)');
    const part = all.slice(0, 5);
    expect(passVerdict(route, part)).toMatchObject({ whole: false, exit: 2 });
    expect(passVerdict(route, part).summary).toContain(`${route.length - 5} not walked yet, the first ${route[5]!.id}`);
  });

  it('writes the list of steps as a table with the frame each began at', () => {
    const md = stepsMd(['# The pass'], [{ id: 'preloader', part: 'open', says: 'open | wait', frame: 0, frames: 12, verdict: 'took', said: 'a\nb' }]);
    expect(md).toContain('| # | Part | Step | Began at frame | Frames | Verdict | What was read |');
    expect(md).toContain('| 1 | open | open / wait | 0 | 12 | took | a b |');
  });
});
