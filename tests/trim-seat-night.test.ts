// The cloth with the lamps out (decision (1066), point 4 (1)), behind the word seat=cloth: with no word the
// cloth's text and numbers are as they were, to the letter; with the word the bulbs' light falls toward the rim
// and a cool light comes, both only as the lamps go.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { growTree } from '../src/world/tree/grow';
import { buildBase } from '../src/world/trim/build';
import { SEAT_PIECES, clothNight, clothText, nightShare, yarnRuns } from '../src/world/trim/realSkirt';
import { setLinenDeep, setSeatCloth, setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

afterEach(() => {
  setTrimLook(null);
  setLinenDeep(null);
  setSeatCloth(null);
});

const N = trimSettings.skirt.seat.night;
const R = trimSettings.skirt.seat.room;
const Y = trimSettings.skirt.seat.yarn;
const C = trimSettings.cloth;

describe('the night\'s numbers (trimSettings.skirt.seat.night)', () => {
  it('begin on the cloth, end at or before the cloth\'s far reach, and take light, never give it', () => {
    expect(N.from).toBeGreaterThan(0);
    expect(N.to).toBeGreaterThan(N.from);
    expect(N.to).toBeLessThanOrEqual(R.far);
    expect(N.keep).toBeGreaterThan(0);
    expect(N.keep).toBeLessThan(1);
  });

  it('lay a cool light: more blue than green, more green than red, none below nothing', () => {
    expect(N.cool[0]).toBeGreaterThanOrEqual(0);
    expect(N.cool[1]).toBeGreaterThan(N.cool[0]);
    expect(N.cool[2]).toBeGreaterThan(N.cool[1]);
  });
});

describe('what the cloth keeps of the bulbs\' light (clothNight)', () => {
  it('is all of it while the lamps burn, at every distance', () => {
    for (const d of [0, N.from, 0.6, N.to, 1.45, R.far]) expect(clothNight(d, 0)).toBe(1);
  });

  it('is all of it by the trunk and `keep` from `to` outward with the lamps out, never rising on the way', () => {
    expect(clothNight(0, 1)).toBe(1);
    expect(clothNight(N.from, 1)).toBe(1);
    expect(clothNight(N.to, 1)).toBeCloseTo(N.keep, 12);
    expect(clothNight(R.far, 1)).toBeCloseTo(N.keep, 12);
    let last = 1;
    for (let d = 0; d <= R.far; d += 0.01) {
      const now = clothNight(d, 1);
      expect(now).toBeLessThanOrEqual(last + 1e-12);
      last = now;
    }
  });

  it('follows the lamps\' going evenly, and holds outside 0 to 1', () => {
    expect(clothNight(N.to, 0.5)).toBeCloseTo(1 + (N.keep - 1) * 0.5, 12);
    expect(clothNight(N.to, -1)).toBe(1);
    expect(clothNight(N.to, 2)).toBeCloseTo(N.keep, 12);
  });
});

describe('the yarn told from afar (trimSettings.skirt.seat.yarn)', () => {
  it('has a run of two pixels or more, a share over nothing, a fall between none and the fall of threads with nothing in common', () => {
    expect(Y.cell).toBeGreaterThanOrEqual(2);
    expect(Y.strength).toBeGreaterThan(0);
    expect(Y.fall).toBeGreaterThanOrEqual(0);
    expect(Y.fall).toBeLessThanOrEqual(0.5);
    expect(Y.along[0]).toBeGreaterThan(0);
    expect(Y.along[0]).toBeLessThan(Y.along[1]);
    // A drift along a thread is never drawn finer than two pixels.
    expect(Y.along[1]).toBeLessThanOrEqual(0.5);
  });

  it('is drawn in runs of one thread where a thread is wide enough, whole', () => {
    for (const perPixel of [0.01, 0.2, 1 / Y.cell]) {
      const r = yarnRuns(perPixel);
      expect(r.threads).toEqual([1, 2]);
      expect(r.larger).toBe(0);
      expect(r.keeps[0]).toBe(1);
    }
  });

  it('is never drawn finer than its least width in pixels, at any distance', () => {
    for (let perPixel = 0.05; perPixel < 200; perPixel *= 1.07) {
      const r = yarnRuns(perPixel);
      expect(r.threads[1]).toBe(2 * r.threads[0]);
      expect(r.larger).toBeGreaterThanOrEqual(0);
      expect(r.larger).toBeLessThan(1);
      // The smaller run in pixels: at least half the least width, and it has gone wholly by the time it is that narrow.
      const narrow = r.threads[0] / perPixel;
      if (perPixel > 1 / Y.cell) {
        expect(narrow).toBeGreaterThan(Y.cell / 2 - 1e-9);
        expect(narrow).toBeLessThanOrEqual(Y.cell + 1e-9);
      }
      expect(r.threads[1] / perPixel).toBeGreaterThanOrEqual(Y.cell - 1e-9);
    }
  });

  it('keeps less of the yarn\'s unevenness the more threads a run holds, and never more than the whole', () => {
    let last = 1;
    for (let perPixel = 0.5; perPixel < 200; perPixel *= 2) {
      const r = yarnRuns(perPixel);
      expect(r.keeps[0]).toBeLessThanOrEqual(last + 1e-12);
      expect(r.keeps[1]).toBeLessThan(r.keeps[0]);
      last = r.keeps[0];
    }
  });

  it('holds at the first view at 4K by the reckoning: a pixel of 1.7 mm on the cloth is a run of 2 and of 4 threads', () => {
    const r = yarnRuns(0.0017 / C.pitch);
    expect(r.threads).toEqual([2, 4]);
    expect(r.keeps[0]).toBeGreaterThan(0.8);
  });
});

describe('the cloth\'s text', () => {
  it('is the same to the letter where the night is not asked', () => {
    expect(clothText(false, false)).toBe(clothText(false));
    expect(clothText(true, false)).toBe(clothText(true));
    for (const text of [clothText(false), clothText(true)]) {
      expect(text).not.toContain('uNight');
    }
  });

  it('for the cloth drawn out is the cure\'s text and the named pieces more, and nothing else', () => {
    const deep = clothText(true);
    const seat = clothText(true, true);
    expect(seat).not.toBe(deep);
    expect(seat).toContain('uniform vec4 uNight;');
    expect(seat).toContain('uniform vec3 uNightCool;');
    expect(seat).toContain('uniform vec4 uYarn;');
    expect(seat).toContain('uniform vec2 uYarnAlong;');
    // Taken out again piece by piece, the text is the cure's.
    let back = seat;
    for (const piece of SEAT_PIECES) {
      expect(piece.length).toBeGreaterThan(0);
      expect(back.split(piece).length, piece).toBe(2);
      back = back.replace(piece, '');
    }
    expect(back).toBe(deep);
  });

  it('never has the plain cloth with the pieces: they stand on the cure alone', () => {
    for (const piece of SEAT_PIECES) expect(clothText(false).includes(piece), piece).toBe(false);
  });
});

describe('the cloth as it is built', () => {
  const tree = growTree('fraser', 7.5, 20261210);
  type Part = ReturnType<typeof buildBase>;
  type Room = { lamps: number; fire: number };
  // The built cloth takes the room's light as the scene tells it (TrimCalls.setRoomLight).
  const tell = (part: Part, room: Room): void => (part as Part & { setRoomLight(room: Room): void }).setRoomLight(room);
  function cloth(): { part: Part; material: THREE.ShaderMaterial; free(): void } {
    setTrimLook(true);
    const part = buildBase(tree, 'Linen Skirt');
    let material: THREE.ShaderMaterial | null = null;
    part.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && m.name === 'linen cloth') material = m;
    });
    expect(material).not.toBeNull();
    return { part, material: material!, free: () => part.dispose() };
  }

  it('with no word carries the cure\'s text and no number of the night', () => {
    setSeatCloth(false);
    const c = cloth();
    expect(c.material.fragmentShader).toBe(clothText(true));
    expect(c.material.uniforms.uNight).toBeUndefined();
    expect(c.material.uniforms.uNightCool).toBeUndefined();
    expect(c.material.uniforms.uYarn).toBeUndefined();
    expect(c.material.uniforms.uYarnAlong).toBeUndefined();
    tell(c.part, { lamps: 0, fire: 0 });
    expect(c.material.uniforms.uNight).toBeUndefined();
    c.free();
  });

  it('with the word and a hand\'s word against the cure stays the plain cloth', () => {
    setSeatCloth(true);
    setLinenDeep(false);
    const c = cloth();
    expect(c.material.fragmentShader).toBe(clothText(false));
    expect(c.material.uniforms.uNight).toBeUndefined();
    c.free();
  });

  it('with the word carries the night\'s text and numbers, and follows the lamps', () => {
    setSeatCloth(true);
    const c = cloth();
    const u = c.material.uniforms;
    expect(c.material.fragmentShader).toBe(clothText(true, true));
    const night = u.uNight!.value as THREE.Vector4;
    expect(night.toArray()).toEqual([0, N.from, N.to, N.keep]);
    expect((u.uNightCool!.value as THREE.Vector3).toArray()).toEqual([...N.cool]);
    expect((u.uYarn!.value as THREE.Vector4).toArray()).toEqual([Y.cell, Y.strength, Y.fall, 0.035]);
    expect((u.uYarnAlong!.value as THREE.Vector2).toArray()).toEqual([...Y.along]);
    tell(c.part, { lamps: 0, fire: 0 });
    expect(night.x).toBe(1);
    // The night comes on only under the lowest named level of the lamps (Dark, 8 in 100): none of it at any level a visitor names.
    expect(N.under).toBe(0.08);
    tell(c.part, { lamps: 0.04, fire: 1 });
    expect(night.x).toBe(0.5);
    for (const lamps of [0.08, 0.25, 0.62]) {
      tell(c.part, { lamps, fire: 1 });
      expect(night.x).toBe(0);
      expect(nightShare(lamps)).toBe(0);
    }
    // The side the night comes from: a way of length 1 on the floor, and from where to where it comes on.
    const side = (u.uNightSide!.value as THREE.Vector4).toArray();
    expect(Math.abs(side[0]! * side[0]! + side[1]! * side[1]! - 1)).toBeLessThan(1e-12);
    expect(side[0]! * N.side[1]).toBeCloseTo(side[1]! * N.side[0], 12);
    expect(side.slice(2)).toEqual([...N.across]);
    expect(N.across[1]).toBeGreaterThan(N.across[0]);
    expect(c.material.fragmentShader).toContain('uniform vec4 uNightSide;');
    // Both the bulbs' fall and the cool light go by the side.
    expect(c.material.fragmentShader.split('smoothstep(uNightSide.z, uNightSide.w,').length - 1).toBe(2);
    tell(c.part, { lamps: 1, fire: 0 });
    expect(night.x).toBe(0);
    tell(c.part, { lamps: 3, fire: 0 });
    expect(night.x).toBe(0);
    c.free();
  });
});
