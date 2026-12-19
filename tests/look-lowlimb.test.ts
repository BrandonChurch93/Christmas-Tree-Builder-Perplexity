// The limbs and stems at Low's rest (decision (1744), point 6; lookSettings.ts, the word lowlimb). MEASURED Dec 19 in
// a software browser at a phone's size: at Low the stems and the limb's tubes under the shoots stood red-brown at
// rest, for Low's ask lies under the near band and under High's. With the word, the frame's own picture of a rest
// the page's loop marked takes High's ask for its limbs (build.ts) and High's paint for its stems (fraser.ts). Held
// here: the word a word of the word all; with it Low's marked rest alone changes, in both drawings together; a kept
// frame, a move, a frame no loop marked, a mirror's picture, Medium and High are as without it; and no triangle more.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookFromAddress, lookLeftOut, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { sampleShare } from '../src/core/samplePattern';
import { buildTree } from '../src/world/tree/build';
import { lowLimbed } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
  lookFromAddress('');
  sampleShare.value = 0;
});

type Marks = { kept?: boolean; rest?: string };
type Less = 'highclothe' | 'hightwig' | 'restlimb';
/** One picture: the limbs' drawing, the stems' wood colours and lamp share, and the triangles asked of the card. */
type Seen = { limbs: 'whole' | 'two' | 'both' | 'none'; wood: string; lamp: number; triangles: number };

const trianglesOf = (g: THREE.BufferGeometry): number => {
  const all = g.index ? g.index.count : g.getAttribute('position').count;
  const one = Math.min(all - g.drawRange.start, g.drawRange.count) / 3;
  return one * ((g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry ? (g as THREE.InstancedBufferGeometry).instanceCount : 1);
};

/** A fir with the words of the word all, the word lowlimb as said (null: as the word all has it) and less the words named, in a scene, at a level's ask. */
const firWith = (word: boolean | null, detail: number, less: readonly Less[] = []) => {
  setLook('fraser', true);
  for (const w of LOOK_WITH_ALL) setLook(w, true);
  for (const w of less) setLook(w, false);
  if (word !== null) setLook('lowlimb', word);
  const built = buildTree(growTree('fraser', 7.5, config.seed));
  built.setDetail(detail);
  const scene = new THREE.Scene();
  scene.add(built.group);
  scene.updateMatrixWorld(true);
  const whole = built.group.getObjectByName('tree limbs') as THREE.Mesh;
  const old = built.group.getObjectByName('tree limbs (old wood)') as THREE.Mesh;
  const shoot = built.group.getObjectByName('tree limbs (shoot wood)') as THREE.Mesh;
  const needles = built.group.getObjectByName('fraser twigs') as THREE.Mesh;
  const found = new Set<THREE.ShaderMaterial>();
  let triangles = 0;
  /** A renderer that draws nothing and keeps what the fir asks of it. */
  const renderer = {
    info: { autoReset: true, render: { triangles: 0 } },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(780, 1688),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial) => {
      found.add(material);
      triangles += trianglesOf(geometry);
    },
  } as unknown as THREE.WebGLRenderer;
  const own = new THREE.PerspectiveCamera(30, 390 / 844, 0.05, 60);
  own.position.set(0.4, 1.6, 1.1);
  own.lookAt(0, 1.5, 0);
  own.updateMatrixWorld(true);
  own.userData.frameOwn = true;
  const mirror = own.clone();
  mirror.userData.frameOwn = false;
  /**
   * One picture of the scene as the renderer goes through it: the scene is told first, then each mesh that is to be
   * drawn. With `marks` the page (or the capture) has set the scene's marks for a new frame, and the picture is its
   * first sample; without, it is a later sample of the frame before. `eye`: the frame's own camera or a mirror's.
   */
  const picture = (marks: Marks | null, needlesFirst = true, eye: 'own' | 'mirror' = 'own'): Seen => {
    const camera = eye === 'own' ? own : mirror;
    if (marks) {
      scene.userData.frameKept = marks.kept === true;
      scene.userData.frameRest = marks.rest;
    }
    sampleShare.value = marks ? 0 : 0.25;
    found.clear();
    triangles = 0;
    const draw = (mesh: THREE.Mesh): void => mesh.onBeforeRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, null as never);
    scene.onBeforeRender(renderer, scene, camera, null as never, null as never, null as never);
    expect(old.visible).toBe(shoot.visible);
    const limbs = whole.visible ? (old.visible ? 'both' : 'whole') : old.visible ? 'two' : 'none';
    const shown = [whole, old, shoot].filter((m) => m.visible);
    if (needlesFirst) draw(needles);
    for (const m of shown) draw(m);
    if (!needlesFirst) draw(needles);
    // No mesh of the limbs changes its mind while the picture is drawn.
    expect([whole, old, shoot].filter((m) => m.visible)).toEqual(shown);
    const all = [...found];
    expect(all.length).toBeGreaterThan(0);
    const first = all[0]!;
    for (const m of all) expect(m.uniforms.uStemLamp!.value).toBe(first.uniforms.uStemLamp!.value);
    const wood = [first.uniforms.uStem!.value, first.uniforms.uStemDark!.value, first.uniforms.uYoungWood!.value] as THREE.Vector3[];
    for (const m of shown) triangles += trianglesOf(m.geometry);
    return { limbs, wood: wood.map((c) => c.toArray().map((n) => n.toFixed(6)).join(',')).join(' '), lamp: first.uniforms.uStemLamp!.value as number, triangles };
  };
  return { built, picture, limbTriangles: { whole: trianglesOf(whole.geometry), old: trianglesOf(old.geometry), shoot: trianglesOf(shoot.geometry) } };
};

/** Frames of every kind in a row, each with two later samples. */
const ROW: readonly Marks[] = [{ rest: 'move' }, { rest: 'rest' }, { rest: 'finest' }, { rest: 'move' }, { kept: true }, { kept: true, rest: 'rest' }, {}, { rest: 'rest' }, { kept: true, rest: 'finest' }, { rest: 'rest' }, {}, { rest: 'move' }];
/** The frames of the row the word is for: a rest the page's loop marked, plain or finest, and not a kept one. */
const RESTS = ROW.map((m) => m.kept !== true && (m.rest === 'rest' || m.rest === 'finest'));
const row = (word: boolean | null, detail: number, needlesFirst: boolean, less: readonly Less[] = []): Seen[] => {
  const fir = firWith(word, detail, less);
  const out: Seen[] = [];
  for (const marks of ROW) out.push(fir.picture(marks, needlesFirst), fir.picture(null, needlesFirst), fir.picture(null, needlesFirst));
  fir.built.dispose();
  return out;
};
const frameOf = (seen: readonly Seen[], i: number): Seen[] => seen.slice(3 * i, 3 * i + 3);

/** High's own drawing of a rest its loop marked: the paint and the limbs the word hands down. */
const highRest = (less: readonly Less[] = []): Seen => {
  const fir = firWith(null, 1, less);
  const seen = fir.picture({ rest: 'rest' });
  fir.built.dispose();
  return seen;
};
/** The level's bare make: a kept frame, which no paint of a live page reaches. */
const bare = (detail: number): Seen => {
  const fir = firWith(false, detail);
  const seen = fir.picture({ kept: true });
  fir.built.dispose();
  return seen;
};

describe('the limbs and stems at Low\'s rest stand behind the word lowlimb (decision (1744), point 6)', () => {
  it('is a trial word, off from the start, not kept, and a word of the word all; all less the word takes it off', () => {
    expect(LOOK_TRIALS).toContain('lowlimb');
    expect(LOOK_KEPT).not.toContain('lowlimb');
    expect(LOOK_WITH_ALL).toContain('lowlimb');
    expect(lookOn('lowlimb')).toBe(false);
    expect(lookAsked(['all'])).toContain('lowlimb');
    expect(lookLeftOut(['all', '-lowlimb'])).toEqual(['lowlimb']);
    lookFromAddress('?look=all');
    expect(lookOn('lowlimb')).toBe(true);
    lookFromAddress('?look=all,-lowlimb');
    expect(lookOn('lowlimb')).toBe(false);
  });

  it('acts on the fir alone, with the word, at an ask under the near band: Low, and neither Medium nor High', () => {
    expect(LOW).toBeLessThan(F.nearClothe.fromDetail);
    expect(MEDIUM).toBeGreaterThanOrEqual(F.nearClothe.fromDetail);
    expect(lowLimbed(LOW, true)).toBe(false);
    setLook('lowlimb', true);
    expect(lowLimbed(LOW, true)).toBe(true);
    expect(lowLimbed(LOW, false)).toBe(false);
    expect(lowLimbed(F.nearClothe.fromDetail, true)).toBe(false);
    expect(lowLimbed(MEDIUM, true)).toBe(false);
    expect(lowLimbed(1, true)).toBe(false);
  });

  // THE ROW THAT PINS IT. Under the word all alone, no word named, Low's marked rest is drawn with the two meshes
  // and with High's paint on the stems, in every sample of it; every other frame is the picture of all less the word.
  it('under the word all alone draws Low\'s marked rest with the two meshes and High\'s paint, and every other frame as all less the word', () => {
    const high = highRest();
    const low = bare(LOW);
    expect(high.limbs).toBe('two');
    expect(high.lamp).toBe(F.highClothe.lamp);
    expect(low.limbs).toBe('whole');
    expect(low.lamp).toBe(1);
    expect(high.wood).not.toBe(low.wood);
    expect(RESTS.filter((r) => r)).toHaveLength(4);
    for (const needlesFirst of [true, false]) {
      const all = row(null, LOW, needlesFirst);
      const less = row(false, LOW, needlesFirst);
      expect(all).toEqual(row(true, LOW, needlesFirst));
      ROW.forEach((_m, i) => {
        if (!RESTS[i]) return expect(frameOf(all, i)).toEqual(frameOf(less, i));
        for (const seen of frameOf(all, i)) {
          expect(seen.limbs).toBe('two');
          expect(seen.wood).toBe(high.wood);
          expect(seen.lamp).toBe(high.lamp);
        }
      });
    }
  });

  it('with the word off draws Low\'s plain rest as today: the one mesh and the bare stems, in every sample', () => {
    const low = bare(LOW);
    for (const needlesFirst of [true, false]) {
      const less = row(false, LOW, needlesFirst);
      ROW.forEach((m, i) => {
        if (m.rest === 'finest' && m.kept !== true) return;
        for (const seen of frameOf(less, i)) expect({ limbs: seen.limbs, wood: seen.wood, lamp: seen.lamp }).toEqual({ limbs: 'whole', wood: low.wood, lamp: 1 });
      });
    }
  });

  it('with the word leaves a move, a kept frame and a frame no loop marked bare, whatever stood before them', () => {
    const low = bare(LOW);
    const all = row(true, LOW, true);
    ROW.forEach((_m, i) => {
      if (RESTS[i]) return;
      for (const seen of frameOf(all, i)) expect({ limbs: seen.limbs, wood: seen.wood, lamp: seen.lamp }).toEqual({ limbs: 'whole', wood: low.wood, lamp: 1 });
    });
  });

  it('with the word draws no triangle more or less: the two meshes hold the whole mesh\'s, and the fir is asked the same', () => {
    const fir = firWith(true, LOW);
    expect(fir.limbTriangles.whole).toBeGreaterThan(0);
    expect(fir.limbTriangles.old + fir.limbTriangles.shoot).toBe(fir.limbTriangles.whole);
    fir.built.dispose();
    for (const needlesFirst of [true, false]) {
      const on = row(true, LOW, needlesFirst, ['restlimb']);
      const off = row(false, LOW, needlesFirst, ['restlimb']);
      expect(on.map((s) => s.triangles)).toEqual(off.map((s) => s.triangles));
      expect(on.every((s) => s.triangles > 0)).toBe(true);
      expect(on.some((s, i) => s.limbs !== off[i]!.limbs)).toBe(true);
    }
  });

  it('with the word leaves Medium and High as without it, picture for picture', () => {
    for (const detail of [MEDIUM, 1]) for (const needlesFirst of [true, false]) expect(row(true, detail, needlesFirst)).toEqual(row(false, detail, needlesFirst));
  });

  it('with the word leaves a mirror\'s picture of the marked rest to the level\'s ask, limbs and stems', () => {
    const low = bare(LOW);
    const high = highRest();
    const fir = firWith(true, LOW);
    const is = (seen: Seen, want: Seen | 'bare'): void => expect({ limbs: seen.limbs, wood: seen.wood, lamp: seen.lamp }).toEqual(want === 'bare' ? { limbs: 'whole', wood: low.wood, lamp: 1 } : { limbs: 'two', wood: want.wood, lamp: want.lamp });
    is(fir.picture({ rest: 'rest' }, true, 'mirror'), 'bare');
    is(fir.picture({ rest: 'rest' }, true, 'own'), high);
    is(fir.picture(null, true, 'mirror'), 'bare');
    is(fir.picture(null, true, 'own'), high);
    is(fir.picture(null, false, 'mirror'), 'bare');
    is(fir.picture(null, false, 'own'), high);
    fir.built.dispose();
  });

  it('with the word gives only what High\'s ask gives: nothing without highclothe, and without hightwig the paint and the one mesh', () => {
    const low = bare(LOW);
    for (const seen of row(true, LOW, true, ['highclothe'])) expect({ limbs: seen.limbs, wood: seen.wood, lamp: seen.lamp }).toEqual({ limbs: 'whole', wood: low.wood, lamp: 1 });
    const high = highRest(['hightwig']);
    expect(high.limbs).toBe('whole');
    const seen = row(true, LOW, true, ['hightwig']);
    ROW.forEach((_m, i) => {
      for (const s of frameOf(seen, i)) expect({ limbs: s.limbs, wood: s.wood }).toEqual(RESTS[i] ? { limbs: 'whole', wood: high.wood } : { limbs: 'whole', wood: low.wood });
    });
  });
});
