// The sparkle and what a strand gives the room (decision (792), points 4 and 5).
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { filmLookAt } from '../src/film/looks';
import { buildTimeline } from '../src/film/timeline';
import { lookSettings, setLook } from '../src/core/lookSettings';
import { buildBulbs } from '../src/world/lights/build';
import { shownLevel, sparkleLevel, strandLightAt } from '../src/world/lights/motion';
import { motionLevel, setColours } from '../src/world/lights/standin';
import { BULB_FLOATS, windStrand } from '../src/world/lights/strand';
import { growTree } from '../src/world/tree/grow';

const S = lookSettings.lights.sparkle;
const N = 800;

afterEach(() => {
  setLook('showmotion', false);
  setLook('fraser', false);
  setLook('lights', false);
});

/** The levels of N bulbs at frame `f` of a film of `fps` frames a second. */
const frame = (f: number, fps: number): number[] => Array.from({ length: N }, (_, i) => shownLevel('sparkle', i, i / N, f / fps));

describe('the sparkle', () => {
  it('is a function of the bulb and the time alone: the same frame gives the same levels, asked in any order', () => {
    const first = frame(137, 30);
    frame(12, 30);
    frame(999, 60);
    expect(frame(137, 30)).toEqual(first);
    for (let i = 0; i < N; i += 13) expect(sparkleLevel(i, 137 / 30)).toBe(first[i]);
  });

  it('the strand glows low and steady and a few bulbs flash to full, a different few each step', () => {
    let before = new Set<number>();
    let shared = 0;
    let flashes = 0;
    for (let step = 0; step < 60; step += 1) {
      const row = frame(step * 3, 30);
      const full = new Set(row.map((k, i) => (k === 1 ? i : -1)).filter((i) => i >= 0));
      // Every bulb is at the low level or at full on a step's first frame, and a few are at full.
      for (const k of row) expect(k === 1 || k === S.low).toBe(true);
      expect(full.size).toBeGreaterThan(N * S.share * 0.4);
      expect(full.size).toBeLessThan(N * S.share * 1.9);
      for (const i of full) if (before.has(i)) shared += 1;
      flashes += full.size;
      before = full;
    }
    // A different few: scarcely a bulb flashes two steps running.
    expect(shared / flashes).toBeLessThan(0.12);
    // Restated for decision (1661), point 2, and LOOSER, said aloud: the line stood as
    // `expect(S.low).toBeLessThan(1 / lookSettings.lights.micro.brightness + 1e-9)`, low under white on a strand
    // that burns 9 times its colour (under 0.111). The ruled 0.2 is over it: a resting bulb burns 1.8 times its
    // colour. What stands in its place: the ruled number to the bit, and a flash at least 5 times the rest.
    expect(S.low).toBe(0.2);
    expect(1 / S.low).toBeGreaterThanOrEqual(5);
    expect(S.low * lookSettings.lights.micro.brightness).toBeLessThan(2);
  });

  it('a flash is seen at 30 and at 60 frames a second: it stands whole on two frames of three, on four of six, and is gone by the next step', () => {
    for (const fps of [30, 60]) {
      const a = S.seconds * fps;
      expect(Number.isInteger(Math.round(a * 1e6) / 1e6)).toBe(true);
      const perStep = Math.round(a);
      let seen = 0;
      for (let step = 5; step < 25; step += 1) {
        const rows = Array.from({ length: perStep }, (_, k) => frame(step * perStep + k, fps));
        for (let i = 0; i < N; i += 1) {
          if (rows[0]![i] !== 1) {
            for (const row of rows) expect(row[i]).toBe(S.low);
            continue;
          }
          seen += 1;
          const whole = rows.filter((row) => row[i] === 1).length;
          expect(whole).toBeGreaterThanOrEqual(Math.floor(perStep * S.hold));
          for (let k = 1; k < perStep; k += 1) expect(rows[k]![i]!).toBeLessThanOrEqual(rows[k - 1]![i]!);
        }
      }
      expect(seen).toBeGreaterThan(200);
    }
  });

  it('steady, twinkle, fade and chase are untouched: with no word each is the stand-in\'s own number, to the bit', () => {
    for (const motion of ['steady', 'twinkle', 'fade', 'chase', 'no such motion']) {
      for (let i = 0; i < N; i += 7) for (const t of [0, 0.1, 1 / 30, 2.5, 10, 61.25, 300.7]) expect(shownLevel(motion, i, i / N, t)).toBe(motionLevel(motion, i, i / N, t));
    }
  });

  it('the real strand and the ball of a larger bulb both sparkle, and both draw the old motions as before', () => {
    setLook('fraser', true);
    setLook('lights', true);
    const tree = growTree('fraser', 7.5, config.seed);
    const strand = windStrand(tree, 400, config.seed);
    const set = setColours('multi', '#ffffff');
    for (const bulb of ['micro', 'c9']) {
      const bulbs = buildBulbs(tree, strand, bulb, set);
      const colours = (): Float32Array => Float32Array.from(bulbs.mesh.instanceColor!.array as Float32Array);
      bulbs.setTime(3.2, 'steady', 1);
      const steady = colours();
      bulbs.setTime(3.2, 'sparkle', 1);
      const sparkle = colours();
      let low = 0;
      let full = 0;
      for (let i = 0; i < strand.count; i += 1) {
        const share = sparkle[i * 3]! / steady[i * 3]!;
        if (Math.abs(share - S.low) < 1e-5) low += 1;
        else if (Math.abs(share - 1) < 1e-5) full += 1;
      }
      expect(low + full).toBe(strand.count);
      expect(full).toBeGreaterThan(3);
      expect(low).toBeGreaterThan(strand.count * 0.8);
      // The old motions: the colour of each bulb is the steady one times the stand-in's own level.
      for (const motion of ['twinkle', 'fade', 'chase']) {
        bulbs.setTime(7.3, motion, 1);
        const now = colours();
        for (let i = 0; i < strand.count; i += 5) expect(now[i * 3]!).toBeCloseTo(steady[i * 3]! * motionLevel(motion, i, strand.bulbs[i * BULB_FLOATS + 3]!, 7.3), 5);
      }
      bulbs.dispose();
    }
  });
});

describe('what a strand gives the room', () => {
  const tree = growTree('fraser', 7.5, config.seed);
  const strand = windStrand(tree, 400, config.seed);

  it('steady: the level is 1 and the colour the plain mean of the drawn bulbs\' colours', () => {
    const set = setColours('multi', '#ffffff');
    const { level, colour } = strandLightAt(strand, set, 'steady', 4.2);
    expect(level).toBe(1);
    const mean = new THREE.Color(0, 0, 0);
    for (let i = 0; i < strand.count; i += 1) mean.add(set[i % set.length]!);
    mean.multiplyScalar(1 / strand.count);
    expect(colour.r).toBeCloseTo(mean.r, 9);
    expect(colour.g).toBeCloseTo(mean.g, 9);
    expect(colour.b).toBeCloseTo(mean.b, 9);
  });

  it('a fade dims the level and keeps the colour; the same time gives the same numbers whatever was asked before', () => {
    setLook('showmotion', true);
    const set = setColours('candy', '#ffffff');
    const T = lookSettings.lights.motionTrial.fade;
    const whole = strandLightAt(strand, set, 'fade', 0);
    const least = strandLightAt(strand, set, 'fade', T.seconds / 2);
    expect(whole.level).toBeCloseTo(1, 12);
    expect(least.level).toBeCloseTo(T.least, 12);
    expect(least.colour.r).toBeCloseTo(whole.colour.r, 9);
    expect(least.colour.b).toBeCloseTo(whole.colour.b, 9);
    const again = strandLightAt(strand, set, 'fade', T.seconds / 2);
    expect(again.level).toBe(least.level);
    expect(again.colour.equals(least.colour)).toBe(true);
  });

  it('the level is the mean of the motion\'s levels over the drawn bulbs, the colour weighed by them, and only the drawn part counts', () => {
    const set = setColours('multi', '#ffffff');
    for (const [motion, t, range] of [['chase', 1.3, [0, 1]], ['twinkle', 9.1, [0.25, 0.7]], ['sparkle', 2.05, [0, 0.5]]] as const) {
      let n = 0;
      let sum = 0;
      const c = new THREE.Color(0, 0, 0);
      for (let i = 0; i < strand.count; i += 1) {
        const along = strand.bulbs[i * BULB_FLOATS + 3]!;
        if (along < range[0] || along >= range[1]) continue;
        const k = shownLevel(motion, i, along, t);
        n += 1;
        sum += k;
        c.r += set[i % set.length]!.r * k;
        c.g += set[i % set.length]!.g * k;
        c.b += set[i % set.length]!.b * k;
      }
      const got = strandLightAt(strand, set, motion, t, range);
      expect(n).toBeGreaterThan(0);
      expect(got.level).toBeCloseTo(sum / n, 12);
      expect(got.colour.r).toBeCloseTo(c.r / sum, 9);
      expect(got.colour.g).toBeCloseTo(c.g / sum, 9);
      expect(got.colour.b).toBeCloseTo(c.b / sum, 9);
    }
    // No bulb drawn: no light.
    const none = strandLightAt(strand, set, 'steady', 1, [0.4, 0.4]);
    expect(none.level).toBe(0);
    expect(none.colour.getHex()).toBe(0);
  });
});

describe('the film and the sparkle (decision (1661), point 2)', () => {
  const whole = config as unknown as Config;
  const tl = buildTimeline(shots as unknown as ShotsFile, whole);

  it('no kept frame of the film draws the motion sparkle, so its low level moves no dot of the film', () => {
    const themes = new Map(whole.catalogue.themes.map((t) => [t.id, t.motion]));
    // No theme the film can dress the tree in is on the sparkle.
    for (const motion of themes.values()) expect(motion).not.toBe('sparkle');
    expect(tl.frames).toBeGreaterThan(2000);
    const drawn = new Set<string>();
    for (let f = 0; f < tl.frames; f += 1) {
      const look = filmLookAt(tl, f / whole.film.fps, whole);
      // The motion a frame draws: the look's own, or its theme's where the look names none.
      const motion = look.motion ?? themes.get(look.theme);
      expect(motion, `frame ${f}`).toBeDefined();
      expect(motion, `frame ${f}`).not.toBe('sparkle');
      // Nor does a change of design laid over the theme bring it in.
      expect(Object.values(look.edit ?? {}), `frame ${f}`).not.toContain('sparkle');
      drawn.add(motion!);
    }
    // The film does draw the four motions of old, so the loop above read real frames.
    expect([...drawn].sort()).toEqual(['chase', 'fade', 'steady', 'twinkle']);
  });
});
