// The cloth's cure for the first view (decision (725), point 2): behind the word linen=deep, which is OFF. Without
// the word the cloth's text, its colour and its shares of the light are as they were, to the letter and the bit.
// With it: a lower and warmer colour, more of the room's light and less of the bulbs', a lower hold of the fire's
// lamp, and the yarn's streaks in a text of its own.
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { growTree } from '../src/world/tree/grow';
import { buildBase } from '../src/world/trim/build';
import { clothText } from '../src/world/trim/realSkirt';
import { linenDeep, linenDeepFromAddress, setLinenDeep, setTrimLook, trimSettings } from '../src/world/trim/trimSettings';

afterEach(() => {
  setTrimLook(null);
  setLinenDeep(null);
});

const C = trimSettings.cloth;
const D = trimSettings.clothDeep;
const L = trimSettings.light;

describe('the word linen=deep', () => {
  it('is off where nothing says it', () => {
    expect(linenDeep()).toBe(false);
    expect(linenDeepFromAddress('')).toBe(false);
    expect(linenDeepFromAddress('?look=all')).toBe(false);
    expect(linenDeepFromAddress('?linen=')).toBe(false);
    expect(linenDeepFromAddress('?cloth=whole')).toBe(false);
    expect(linenDeepFromAddress('?wrap=lit')).toBe(false);
  });

  it('is read from an address, and the hand goes before the address', () => {
    expect(linenDeepFromAddress('?linen=deep')).toBe(true);
    expect(linenDeepFromAddress('?look=all&linen=deep&level=high')).toBe(true);
    try {
      vi.stubGlobal('location', { search: '?mode=capture&look=all&linen=deep' });
      expect(linenDeep()).toBe(true);
      setLinenDeep(false);
      expect(linenDeep()).toBe(false);
      setLinenDeep(null);
      vi.stubGlobal('location', { search: '?mode=capture&look=all' });
      expect(linenDeep()).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
    setLinenDeep(true);
    expect(linenDeep()).toBe(true);
  });
});

describe('the cloth\'s two texts', () => {
  const plain = clothText(false);
  const deep = clothText(true);

  it('has no streak without the word', () => {
    expect(plain).not.toContain('uStreak');
    expect(plain).not.toContain('streaks(');
    expect(plain).toContain('vec3 cloth = uCloth * woven * yarn * uneven;');
  });

  it('is the plain text with three pieces set in, and nothing else moved', () => {
    expect(deep).toContain('uniform vec4 uStreak;');
    expect(deep).toContain('uniform vec3 uStreakTold;');
    expect(deep).toContain('vec3 cloth = uCloth * woven * yarn * uneven * streaks(vCloth.xy);');
    const from = deep.indexOf('\nuniform vec4 uStreak;');
    const to = deep.indexOf('\nout vec4 colour;');
    const fn = deep.indexOf('\nfloat streaks(vec2 at) {');
    const main = deep.indexOf('\nvoid main() {');
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    expect(fn).toBeGreaterThan(to);
    expect(main).toBeGreaterThan(fn);
    const back = (deep.slice(0, from) + deep.slice(to, fn) + deep.slice(main)).replace(' * streaks(vCloth.xy)', '');
    expect(back).toBe(plain);
  });

  it('fades a streak to its mean before it is too narrow to be told, and keeps the cloth\'s mean', () => {
    expect(deep).toContain('float told = smoothstep(uStreakTold.x, uStreakTold.y, 1.0 / max(max(w.x, w.y), 1e-5));');
    expect(deep).toContain('return 1.0 + uStreak.x * told * ((weft - 0.5) + uStreak.y * (warp - 0.5));');
  });
});

describe('the cure\'s numbers', () => {
  it('lowers the colour in every part and warms it', () => {
    for (let i = 0; i < 3; i += 1) expect(D.colour[i]!).toBeLessThan(C.colour[i]!);
    expect(D.colour[0] / D.colour[2]).toBeGreaterThan(C.colour[0] / C.colour[2]);
    expect(D.colour[0]).toBeGreaterThan(D.colour[1]);
    expect(D.colour[1]).toBeGreaterThan(D.colour[2]);
  });

  it('gives the cloth more of the room\'s light and less of the bulbs\', and holds the fire\'s lamp lower', () => {
    expect(D.share).toBeGreaterThan(1);
    expect(D.bulbs).toBeLessThan(1);
    expect(D.bulbs).toBeGreaterThan(0);
    expect(D.fire).toBeLessThan(L.fire);
    expect(D.fire).toBeGreaterThanOrEqual(0);
  });

  it('never takes a streak below a third of the cloth\'s own brightness, and tells it at the first view', () => {
    const S = D.streak;
    expect(1 - S.strength * 0.5 * (1 + S.warp)).toBeGreaterThan(1 / 3);
    expect(S.long).toBeGreaterThan(4 * S.wide);
    // A streak is far wider than a thread, and whole where a thread is not yet told.
    expect(S.wide).toBeGreaterThan(10 * C.pitch);
    expect(S.told[1]).toBeGreaterThan(S.told[0]);
    expect(S.told[1]).toBeLessThanOrEqual(C.told[1]);
    expect(S.sharp).toBeGreaterThan(0);
    expect(S.sharp).toBeLessThanOrEqual(0.5);
  });
});

describe('the cloth as it is built', () => {
  const tree = growTree('fraser', 7.5, 20261210);
  const renderer = { getRenderTarget: () => null, getDrawingBufferSize: (v: THREE.Vector2) => v.set(1440, 900) } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(35, 1.6, 0.1, 50);
  camera.position.set(0, 1.2, 5);
  camera.updateMatrixWorld();

  type Part = ReturnType<typeof buildBase>;
  function cloth(): { part: Part; mesh: THREE.Mesh; material: THREE.ShaderMaterial; free(): void } {
    setTrimLook(true);
    const part = buildBase(tree, 'Linen Skirt');
    let mesh: THREE.Mesh | null = null;
    part.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (m && m.name === 'linen cloth') mesh = o as THREE.Mesh;
    });
    expect(mesh).not.toBeNull();
    return { part, mesh: mesh!, material: mesh!.material as THREE.ShaderMaterial, free: () => part.dispose() };
  }
  const draw = (mesh: THREE.Mesh): void => {
    const scene = new THREE.Scene();
    (mesh.onBeforeRender as unknown as (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera) => void)(renderer, scene, camera);
  };
  const three = (v: unknown): number[] => (v as THREE.Vector3).toArray();

  it('is as it was without the word: the plain text, the cloth\'s colour, the floor\'s share, the light\'s own lamps', () => {
    const c = cloth();
    const u = c.material.uniforms;
    expect(c.material.fragmentShader).toBe(clothText(false));
    expect(three(u.uCloth!.value)).toEqual(new THREE.Vector3(...C.colour).toArray());
    expect(u.uTrimShare!.value).toBe(L.share);
    expect(u.uStreak).toBeUndefined();
    expect(u.uStreakTold).toBeUndefined();
    draw(c.mesh);
    expect(u.uClothBulbs!.value).toBe(1);
    c.free();
  });

  it('carries the cure\'s numbers with the word, in the text with the streaks', () => {
    setLinenDeep(true);
    const c = cloth();
    const u = c.material.uniforms;
    expect(c.material.fragmentShader).toBe(clothText(true));
    expect(three(u.uCloth!.value)).toEqual(new THREE.Vector3(...D.colour).toArray());
    expect(u.uTrimShare!.value).toBeCloseTo(L.share * D.share, 12);
    // The lamps' part is a share of the whole and is not told anew, so it rises with the share and no more.
    expect(u.uTrimLamps!.value).toBeCloseTo(L.lamps / L.share, 12);
    expect((u.uStreak!.value as THREE.Vector4).toArray()).toEqual([D.streak.strength, D.streak.warp, D.streak.wide, D.streak.long]);
    expect(three(u.uStreakTold!.value)).toEqual([D.streak.told[0], D.streak.told[1], D.streak.sharp]);
    // Every name the text asks for is among the numbers.
    for (const name of /uniform \w+ (uStreak\w*|uCloth\w*|uWeave|uTold)/g[Symbol.matchAll](c.material.fragmentShader)) expect(u[name[1]!]).toBeDefined();
    draw(c.mesh);
    expect(u.uClothBulbs!.value).toBeCloseTo(D.bulbs, 12);
    c.free();
  });

  it('holds the fire\'s lamp at its own lower level with the lamps out, and leaves every lamp alone when they are up', () => {
    setLinenDeep(true);
    const c = cloth();
    const part = c.part as Part & { setRoomLight?(light: { lamps: number; fire: number }): void };
    const up = (): number[] => {
      draw(c.mesh);
      return [...(c.material.uniforms.uLampUp!.value as number[])];
    };
    part.setRoomLight?.({ lamps: 0.62, fire: 1 });
    part.setLevel(0.9);
    expect(up()).toEqual([1, 1, 1, 1]);
    // The lamps out: the floor's level is under the cloth's hold, so one lamp, the fire's, is drawn over the level.
    part.setLevel(0.2);
    const out = up();
    const over = out.filter((v) => v > 1);
    expect(over.length).toBe(1);
    expect(over[0]!).toBeCloseTo(D.fire / 0.2, 9);
    expect(over[0]!).toBeLessThan(L.fire / 0.2);
    // Between the cloth's hold and the floor's own the cloth lets the fire's lamp fall with the room.
    part.setLevel(0.5);
    expect(up()).toEqual([1, 1, 1, 1]);
    // The fire's switch off: no lamp is held.
    part.setRoomLight?.({ lamps: 0, fire: 0 });
    part.setLevel(0.2);
    expect(up()).toEqual([1, 1, 1, 1]);
    c.free();
  });

  it('keeps one material for the plain cloth and another for the cure, so neither text is made anew at a change', () => {
    const a = cloth();
    const plain = a.material;
    a.free();
    setLinenDeep(true);
    const b = cloth();
    const deep = b.material;
    expect(deep).not.toBe(plain);
    b.free();
    setLinenDeep(false);
    const again = cloth();
    expect(again.material).toBe(plain);
    expect(three(again.material.uniforms.uCloth!.value)).toEqual(new THREE.Vector3(...C.colour).toArray());
    expect(again.material.uniforms.uStreak).toBeUndefined();
    again.free();
  });
});
