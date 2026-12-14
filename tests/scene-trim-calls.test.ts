// What the blockout tells a trimming (kit/REQUESTS.md rows 106 and 107). The scene builds the base, the gifts and
// the topper by the trimmings' own doors (buildBase, buildGifts, buildTopper of src/world/trim/build.ts) and makes
// each of row 106's calls where a part carries the name: setQuality once after the build and on a change, then in
// every drawn moment setTurn, setRoomLight, setLevel and, on a topper that has it, setGlow; a garland that has
// the name is told setDrawn before its level (the film's share in S08, the whole of it else). A part that lacks a
// name is not called by it, so the stand-ins are told what they were told before. The doors are wrapped here:
// once as they are, with the level alone, and once with every name, so both sides are watched. Nothing is drawn.
import { describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { DRESSED_LIFT, STAR_BURST_FLOOR, TOPPER_GLOW_LEVEL, createBlockout, roomLevel, viewTurn } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { firstView } from '../src/scenes/themes';

type Call = [part: string, name: string, value: unknown];
const seen = vi.hoisted(() => ({ withCalls: false, glow: true, calls: [] as [string, string, unknown][], built: [] as string[] }));

vi.mock('../src/world/trim/build', async (original) => {
  const real = await original<typeof import('../src/world/trim/build')>();
  const watch = <T extends { setLevel(level: number): void }>(name: string, part: T): T => {
    seen.built.push(name);
    const level = part.setLevel.bind(part);
    const watched = Object.assign(part, {
      setLevel: (to: number) => {
        seen.calls.push([name, 'setLevel', to]);
        level(to);
      },
    });
    if (!seen.withCalls) return watched;
    return Object.assign(watched, {
      setTurn: (turn: number) => void seen.calls.push([name, 'setTurn', turn]),
      setRoomLight: (light: { lamps: number; fire: number }) => void seen.calls.push([name, 'setRoomLight', light]),
      setQuality: (to: string) => void seen.calls.push([name, 'setQuality', to]),
      ...(name === 'topper' && seen.glow ? { setGlow: (share: number) => void seen.calls.push([name, 'setGlow', share]) } : {}),
      ...(name === 'garland' ? { setDrawn: (share: number, from?: string) => void seen.calls.push([name, 'setDrawn', [share, from]]) } : {}),
    });
  };
  return {
    ...real,
    buildBase: (...args: Parameters<typeof real.buildBase>) => watch('base', real.buildBase(...args)),
    buildGifts: (...args: Parameters<typeof real.buildGifts>) => watch('gifts', real.buildGifts(...args)),
    buildTopper: (...args: Parameters<typeof real.buildTopper>) => watch('topper', real.buildTopper(...args)),
    buildGarland: (...args: Parameters<typeof real.buildGarland>) => watch('garland', real.buildGarland(...args)),
  };
});

const config = raw as unknown as Config;
const cat = config.catalogue;
const fps = config.film.fps;
const first = firstView(cat, config.defaults, config.seed);
const reset = (withCalls: boolean, glow = true): void => {
  seen.withCalls = withCalls;
  seen.glow = glow;
  seen.calls.length = 0;
  seen.built.length = 0;
};
/** The calls made since `from`, of one part, by name in the order they were made. */
const namesOf = (part: string, from = 0): string[] => (seen.calls.slice(from) as Call[]).filter((c) => c[0] === part).map((c) => c[1]);
const last = (part: string, name: string): unknown => (seen.calls as Call[]).filter((c) => c[0] === part && c[1] === name).at(-1)?.[2];
const PARTS = ['topper', 'base', 'gifts'] as const;
const MOMENT = ['setTurn', 'setRoomLight', 'setLevel'];
/** How many drawn moments a list of calls holds, each the same names in the same order; -1 where it is anything else. */
const momentsOf = (names: string[], moment: string[]): number => {
  if (names.length % moment.length !== 0) return -1;
  return names.every((n, i) => n === moment[i % moment.length]) ? names.length / moment.length : -1;
};

describe('the scene and the trimmings\' doors (row 107)', () => {
  it('builds the base, the gifts and the topper by the doors, each once for a design, and the stand-ins stand as they did', () => {
    reset(false);
    expect(first.topper).not.toBeNull();
    expect(first.gifts).toBeGreaterThan(0);
    const scene = createBlockout(config, first);
    scene.setTime(1);
    scene.setTime(2);
    // The garland's door is watched too, for what it is told by name (setDrawn): once for a design, as the others.
    expect([...seen.built].sort()).toEqual(['base', 'garland', 'gifts', 'topper']);
    const parts = new Map<string, string[]>();
    scene.scene.traverse((o) => {
      const part = o.userData.part as string | undefined;
      if (!part || !(PARTS as readonly string[]).includes(part) || !(o as { isMesh?: boolean }).isMesh) return;
      parts.set(part, [...(parts.get(part) ?? []), o.name]);
    });
    // With no look word the doors hand the stand-ins: every mesh carries the stand-in's name.
    for (const part of PARTS) {
      expect(parts.get(part)!.length, part).toBeGreaterThan(0);
      for (const name of parts.get(part)!) expect(name, part).toContain('(stand-in)');
    }
    scene.dispose();
  });
});

describe('the scene\'s calls to a trimming (row 106)', () => {
  it('tells a part that has only its level what it was told before: the floor\'s level to base and gifts, the one number with the glow in it to the topper', () => {
    reset(false);
    const scene = createBlockout(config, { ...first, topperGlow: true });
    scene.setTime(1);
    for (const part of PARTS) expect(new Set(namesOf(part)), part).toEqual(new Set(['setLevel']));
    // The topper with its glow on: at least TOPPER_GLOW_LEVEL, as before, and on the page no burst.
    expect(last('topper', 'setLevel')).toBeGreaterThanOrEqual(TOPPER_GLOW_LEVEL);
    expect(last('topper', 'setLevel')).toBeLessThanOrEqual(1);
    expect(last('base', 'setLevel')).toBe(last('gifts', 'setLevel'));
    scene.setDesign({ ...first, topperGlow: false });
    scene.setTime(2);
    const dressed = last('topper', 'setLevel') as number;
    expect(dressed).toBeLessThanOrEqual(1);
    // A topper that has every name but setGlow is still told the one number.
    scene.dispose();
    reset(true, false);
    const other = createBlockout(config, { ...first, topperGlow: true });
    expect(namesOf('topper')[0]).toBe('setQuality');
    expect(momentsOf(namesOf('topper').slice(1), MOMENT)).toBeGreaterThan(0);
    other.setTime(1);
    expect(last('topper', 'setLevel')).toBeGreaterThanOrEqual(TOPPER_GLOW_LEVEL);
    other.dispose();
  });

  it('calls a part that has the names in the agreed order: the quality once after the build, then the turn, the room\'s light, the level and the glow in every drawn moment', () => {
    reset(true);
    // The scene draws its first moment as it is made.
    const scene = createBlockout(config, { ...first, topperGlow: true });
    // The quality comes first and once; then each drawn moment tells the others in the one order.
    expect(namesOf('topper')[0]).toBe('setQuality');
    expect(momentsOf(namesOf('topper').slice(1), [...MOMENT, 'setGlow'])).toBeGreaterThan(0);
    for (const part of ['base', 'gifts']) {
      expect(namesOf(part)[0], part).toBe('setQuality');
      expect(momentsOf(namesOf(part).slice(1), MOMENT), part).toBeGreaterThan(0);
    }
    // The next drawn moment: the quality is not told again, the others are, once each.
    let from = seen.calls.length;
    scene.setTime(1.5);
    expect(namesOf('topper', from)).toEqual([...MOMENT, 'setGlow']);
    expect(namesOf('base', from)).toEqual(MOMENT);
    expect(namesOf('gifts', from)).toEqual(MOMENT);
    // A part built anew is told the quality again, before it is told anything else.
    from = seen.calls.length;
    scene.setDesign({ ...first, topperGlow: true, topperSize: first.topperSize === 'Large' ? 'Small' : 'Large' });
    scene.setTime(2);
    expect(namesOf('topper', from).slice(0, 2)).toEqual(['setQuality', 'setTurn']);
    expect(namesOf('base', from)).not.toContain('setQuality');
    scene.dispose();
  });

  it('tells the quality as the room is told it: the scene\'s level on the page, on a change once, and high while a capture of the maker\'s is on its way or the film is drawn', () => {
    reset(true);
    const scene = createBlockout(config, first);
    scene.setTime(1);
    for (const part of PARTS) expect(last(part, 'setQuality'), part).toBe('high');
    scene.setLevel('low');
    let from = seen.calls.length;
    scene.setTime(1.1);
    scene.setTime(1.2);
    for (const part of PARTS) {
      expect(namesOf(part, from).filter((n) => n === 'setQuality').length, part).toBe(1);
      expect(namesOf(part, from)[0], part).toBe('setQuality');
      expect(last(part, 'setQuality'), part).toBe('low');
    }
    scene.setLevel('medium');
    scene.setTime(1.3);
    for (const part of PARTS) expect(last(part, 'setQuality'), part).toBe('medium');
    // A capture of the maker's: high, whatever the level; the level again once it is over.
    scene.setCapture(true);
    scene.setTime(1.4);
    for (const part of PARTS) expect(last(part, 'setQuality'), part).toBe('high');
    scene.setCapture(false);
    scene.setTime(1.5);
    for (const part of PARTS) expect(last(part, 'setQuality'), part).toBe('medium');
    // The film: high on its frames.
    const tl = buildTimeline(shots as unknown as ShotsFile, config);
    scene.film = createFilmDriver(config, tl);
    const s11 = tl.shots.find((s) => s.code === 'S11')!;
    scene.setTime((s11.endFrame - 1) / fps);
    for (const part of PARTS) expect(last(part, 'setQuality'), part).toBe('high');
    scene.dispose();
  });

  it('hands the turn the tree is drawn at, in radians, and the room\'s lamps and its first switch as shares', () => {
    reset(true);
    const scene = createBlockout(config, first);
    scene.setTime(1);
    for (const part of PARTS) {
      expect(last(part, 'setTurn'), part).toBe(viewTurn(scene.view));
      expect(last(part, 'setRoomLight'), part).toEqual({ lamps: Math.min(1, Math.max(0, first.lamps / 100)), fire: first.switches[0] ? 1 : 0 });
    }
    // The view turned: the same radians the turned group stands at.
    scene.setView({ ...scene.view, turn: 37 });
    scene.setTime(1.1);
    for (const part of PARTS) expect(last(part, 'setTurn'), part).toBeCloseTo((37 * Math.PI) / 180, 12);
    let turned = 0;
    scene.scene.traverse((o) => { if (o.name === 'turned with the tree') turned = o.rotation.y; });
    expect(last('topper', 'setTurn')).toBe(turned);
    // Lights out: the lamps' share is 0 from the moment the switch is thrown (the view is set, not played); the fire stays.
    scene.setView({ ...scene.view, lightsOut: true });
    scene.setTime(1.2);
    for (const part of PARTS) expect((last(part, 'setRoomLight') as { lamps: number }).lamps, part).toBe(0);
    // The first switch off: the fire's share is 0. Each part is handed an object of its own.
    scene.setDesign({ ...first, switches: [false, first.switches[1]!] });
    scene.setTime(1.3);
    for (const part of PARTS) expect((last(part, 'setRoomLight') as { fire: number }).fire, part).toBe(0);
    expect(last('base', 'setRoomLight')).not.toBe(last('gifts', 'setRoomLight'));
    scene.dispose();
  });

  it('tells a topper with a glow of its own the room\'s light by its level and its glow apart: 0 off, 1 on the page, 1 and the burst in the film', () => {
    reset(true);
    const scene = createBlockout(config, { ...first, topperGlow: true });
    scene.setTime(1);
    // The level has no 0.95 and no burst in it: what hangs on the tree is told, as the garland is.
    const lit = last('topper', 'setLevel') as number;
    expect(lit).toBeLessThanOrEqual(1);
    expect(last('topper', 'setGlow')).toBe(1);
    scene.setDesign({ ...first, topperGlow: false });
    scene.setTime(1.1);
    expect(last('topper', 'setGlow')).toBe(0);
    expect(last('topper', 'setLevel')).toBe(lit);
    // With the lamps out the level falls and the glow does not.
    scene.setDesign({ ...first, topperGlow: true });
    scene.setView({ ...scene.view, lightsOut: true });
    scene.setTime(1.2);
    expect(last('topper', 'setLevel') as number).toBeLessThan(lit);
    expect(last('topper', 'setLevel') as number).toBeLessThan(TOPPER_GLOW_LEVEL);
    expect(last('topper', 'setGlow')).toBe(1);
    expect(roomLevel(0) + DRESSED_LIFT).toBeLessThan(TOPPER_GLOW_LEVEL);
    scene.dispose();
    // The film: before the star lights 0, on the frame it lights 1 and the burst, and 1 once the burst has died.
    reset(true);
    const tl = buildTimeline(shots as unknown as ShotsFile, config);
    const film = createBlockout(config, first);
    film.film = createFilmDriver(config, tl);
    const s09 = tl.shots.find((s) => s.code === 'S09')!;
    const seats = s09.cues[1]!.frame;
    film.setTime((seats - 1) / fps);
    expect(last('topper', 'setGlow')).toBe(0);
    let most = 0;
    for (let f = seats; f < s09.endFrame; f += 1) {
      film.setTime(f / fps);
      const burst = film.filmFrame!.look.fx.starBurst;
      const share = last('topper', 'setGlow') as number;
      expect(share, `frame ${f}`).toBe(burst >= STAR_BURST_FLOOR ? 1 + burst : 1);
      expect(last('topper', 'setLevel') as number, `frame ${f}`).toBeLessThanOrEqual(1);
      most = Math.max(most, share);
    }
    expect(most).toBeGreaterThan(1);
    film.dispose();
  });
  it('tells the garland by name how much of it is drawn: the film\'s share from the top while S08 draws it on, the whole of it at every other time', () => {
    // The app: the whole garland in every drawn moment, told before its level.
    reset(true);
    const scene = createBlockout(config, first);
    scene.setTime(1);
    expect(seen.built).toContain('garland');
    expect(last('garland', 'setDrawn')).toEqual([1, 'top']);
    const names = namesOf('garland');
    expect(names.lastIndexOf('setDrawn')).toBeLessThan(names.lastIndexOf('setLevel'));
    expect(names.lastIndexOf('setDrawn')).toBeGreaterThan(names.lastIndexOf('setRoomLight'));
    scene.dispose();
    // A garland that does not carry the name is not called by it: it is drawn whole, as it was.
    reset(false);
    const plain = createBlockout(config, first);
    plain.setTime(1);
    expect(namesOf('garland')).toContain('setLevel');
    expect(namesOf('garland')).not.toContain('setDrawn');
    plain.dispose();
    // The film: in S08 the share is the look's, frame for frame, from nothing on the shot's first frame to the
    // whole garland before its last, never falling; from the top.
    reset(true);
    const tl = buildTimeline(shots as unknown as ShotsFile, config);
    const film = createBlockout(config, first);
    film.film = createFilmDriver(config, tl);
    const s08 = tl.shots.find((s) => s.code === 'S08')!;
    let before = -1;
    for (let f = s08.startFrame; f < s08.endFrame; f += 1) {
      film.setTime(f / fps);
      const fx = film.filmFrame!.look.fx;
      expect(fx.head, `frame ${f}`).toBe('garland');
      const [share, from] = last('garland', 'setDrawn') as [number, string];
      expect(share, `frame ${f}`).toBe(Math.min(1, Math.max(0, fx.headAt)));
      expect(from).toBe('top');
      expect(share, `frame ${f}`).toBeGreaterThanOrEqual(before);
      before = share;
    }
    film.setTime(s08.startFrame / fps);
    expect((last('garland', 'setDrawn') as [number, string])[0]).toBe(0);
    film.setTime((s08.endFrame - 1) / fps);
    expect((last('garland', 'setDrawn') as [number, string])[0]).toBe(1);
    // Every other shot, at its first frame, its middle and its last: the whole garland. So no frame outside S08
    // is drawn otherwise than it was.
    for (const shot of tl.shots) {
      if (shot.code === 'S08') continue;
      for (const f of [shot.startFrame, Math.floor((shot.startFrame + shot.endFrame) / 2), shot.endFrame - 1]) {
        film.setTime(f / fps);
        const told = last('garland', 'setDrawn') as [number, string] | undefined;
        if (told) expect(told, `${shot.code} frame ${f}`).toEqual([1, 'top']);
      }
    }
    // A still's own camera, and the app after the film: the whole garland again.
    film.setTime(s08.startFrame / fps);
    expect((last('garland', 'setDrawn') as [number, string])[0]).toBe(0);
    film.film = null;
    film.setTime(2);
    expect(last('garland', 'setDrawn')).toEqual([1, 'top']);
    film.dispose();
  });
});
