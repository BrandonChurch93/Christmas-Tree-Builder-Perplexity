// The cloth with the lamps out (decision (1066), point 4 (1)), behind the word seat=cloth: with no word the
// cloth's text and numbers are as they were, to the letter; with the word the bulbs' light falls toward the rim
// and a cool light comes, both only as the lamps go.
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { growTree } from '../src/world/tree/grow';
import { buildBase } from '../src/world/trim/build';
import { clothNight, clothText } from '../src/world/trim/realSkirt';
import { setLinenDeep, setSeatCloth, setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

afterEach(() => {
  setTrimLook(null);
  setLinenDeep(null);
  setSeatCloth(null);
});

const N = trimSettings.skirt.seat.night;
const R = trimSettings.skirt.seat.room;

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

describe('the cloth\'s text', () => {
  it('is the same to the letter where the night is not asked', () => {
    expect(clothText(false, false)).toBe(clothText(false));
    expect(clothText(true, false)).toBe(clothText(true));
    for (const text of [clothText(false), clothText(true)]) {
      expect(text).not.toContain('uNight');
    }
  });

  it('with the night is the cure\'s text and three pieces more, and nothing else', () => {
    const deep = clothText(true);
    const night = clothText(true, true);
    expect(night).not.toBe(deep);
    expect(night).toContain('uniform vec4 uNight;');
    expect(night).toContain('uniform vec3 uNightCool;');
    // Taken out again piece by piece, the text is the cure's.
    const lines = night.split('\n');
    const kept = lines.filter((line) => !/^uniform vec[34] uNight/.test(line)).join('\n');
    const back = kept
      .replace(/ \* mix\(1\.0, mix\(1\.0, uNight\.w, smoothstep\(uNight\.y, uNight\.z, length\(\(uToTree \* vec4\(vWorld, 1\.0\)\)\.xz\)\)\), uNight\.x\)/, '')
      .replace(' + uNightCool * (uNight.x * shaded)', '');
    expect(back).toBe(deep);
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
    tell(c.part, { lamps: 0, fire: 0 });
    expect(night.x).toBe(1);
    tell(c.part, { lamps: 0.25, fire: 1 });
    expect(night.x).toBe(0.75);
    tell(c.part, { lamps: 1, fire: 0 });
    expect(night.x).toBe(0);
    tell(c.part, { lamps: 3, fire: 0 });
    expect(night.x).toBe(0);
    c.free();
  });
});
