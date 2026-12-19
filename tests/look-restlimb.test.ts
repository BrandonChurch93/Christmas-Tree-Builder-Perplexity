// The limbs at a lower level's finest rest (decisions (1636), point 2, and (1654), points 1 and 3; lookSettings.ts, the word restlimb).
// A desk page at Low rests in High's make with its thin stems painted (fraser.highClothe.lowerRest), but the limb's
// tubes under the shoots stood red-brown there: the limbs' two drawings were chosen by the level's own ask. With the
// word, the frame's own picture at the finest rest takes High's ask for its limbs too. Held here: the word off from
// the start and a word of the word all (decision (1654), point 1); with the word off every picture draws the limbs as today, at every level and every kind of frame,
// and the fir is not even asked; with the word, Low's finest rest alone changes, and no kept frame, no move, no
// plain rest and no mirror's picture does.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookFromAddress, lookLeftOut, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { sampleShare } from '../src/core/samplePattern';
import { buildTree } from '../src/world/tree/build';
import { growTree } from '../src/world/tree/grow';

const H = lookSettings.fraser.highClothe as { lowerRest: number };
const LOWER_REST = H.lowerRest;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
  lookFromAddress('');
  H.lowerRest = LOWER_REST;
  sampleShare.value = 0;
});

type Marks = { kept?: boolean; rest?: string };
type Drawn = 'whole' | 'two' | 'both' | 'none';

/** A renderer that draws nothing. */
const renderer = {
  info: { autoReset: true, render: { triangles: 0 } },
  getRenderTarget: () => null,
  setRenderTarget: () => undefined,
  getDrawingBufferSize: (v: THREE.Vector2) => v.set(2880, 1800),
  getContextAttributes: () => ({ antialias: false }),
  render: () => undefined,
  renderBufferDirect: () => undefined,
} as unknown as THREE.WebGLRenderer;

/** A fir with the words of the word all, the word restlimb as said (null: as the word all has it) and less the words named, in a scene, at a level's ask. */
const firWith = (word: boolean | null, detail: number, less: readonly ('highclothe' | 'hightwig' | 'lowlimb')[] = []) => {
  setLook('fraser', true);
  for (const w of LOOK_WITH_ALL) setLook(w, true);
  for (const w of less) setLook(w, false);
  if (word !== null) setLook('restlimb', word);
  const built = buildTree(growTree('fraser', 7.5, config.seed));
  built.setDetail(detail);
  const scene = new THREE.Scene();
  scene.add(built.group);
  scene.updateMatrixWorld(true);
  const whole = built.group.getObjectByName('tree limbs') as THREE.Mesh;
  const old = built.group.getObjectByName('tree limbs (old wood)') as THREE.Mesh;
  const shoot = built.group.getObjectByName('tree limbs (shoot wood)') as THREE.Mesh;
  const needles = built.group.getObjectByName('fraser twigs') as THREE.Mesh;
  const own = new THREE.PerspectiveCamera(30, 16 / 10, 0.05, 60);
  own.position.set(0.4, 1.6, 1.1);
  own.lookAt(0, 1.5, 0);
  own.updateMatrixWorld(true);
  own.userData.frameOwn = true;
  const mirror = own.clone();
  mirror.userData.frameOwn = false;
  const drawn = (): Drawn => {
    expect(old.visible).toBe(shoot.visible);
    return whole.visible ? (old.visible ? 'both' : 'whole') : old.visible ? 'two' : 'none';
  };
  /**
   * One picture of the scene as the renderer goes through it: the scene is told first, then each mesh that is to be
   * drawn. With `marks` the page (or the capture) has set the scene's marks for a new frame, and the picture is
   * its first sample; without, it is a later sample of the frame before. `eye`: the frame's own camera or a mirror's.
   */
  const picture = (marks: Marks | null, needlesFirst = true, eye: 'own' | 'mirror' = 'own'): Drawn => {
    const camera = eye === 'own' ? own : mirror;
    if (marks) {
      scene.userData.frameKept = marks.kept === true;
      scene.userData.frameRest = marks.rest;
    }
    sampleShare.value = marks ? 0 : 0.25;
    const draw = (mesh: THREE.Mesh): void => mesh.onBeforeRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, null as never);
    scene.onBeforeRender(renderer, scene, camera, null as never, null as never, null as never);
    const takes = drawn();
    const limbs = [whole, old, shoot].filter((m) => m.visible);
    if (needlesFirst) draw(needles);
    for (const m of limbs) draw(m);
    if (!needlesFirst) draw(needles);
    expect(drawn()).toBe(takes);
    return takes;
  };
  return { built, picture };
};

/** Frames of every kind in a row, each with one later sample: what the limbs are drawn as in each picture. */
const ROW: readonly Marks[] = [{ rest: 'move' }, { rest: 'rest' }, { rest: 'finest' }, { rest: 'move' }, { kept: true }, { kept: true, rest: 'finest' }, {}, { rest: 'finest' }, { kept: true, rest: 'rest' }, { rest: 'rest' }];
const row = (word: boolean | null, detail: number, needlesFirst: boolean, less: readonly ('highclothe' | 'hightwig' | 'lowlimb')[] = []): Drawn[] => {
  const fir = firWith(word, detail, less);
  const out: Drawn[] = [];
  for (const marks of ROW) out.push(fir.picture(marks, needlesFirst), fir.picture(null, needlesFirst), fir.picture(null, needlesFirst));
  fir.built.dispose();
  return out;
};

describe('the limbs at a lower level\'s finest rest stand behind the word restlimb (decision (1636), point 2)', () => {
  // RESTATED for the on state (decision (1654), points 1 and 3): the word was outside the word all; it is a word of it now.
  it('is a trial word, off from the start, not kept, and a word of the word all; all less the word takes it off', () => {
    expect(LOOK_TRIALS).toContain('restlimb');
    expect(LOOK_KEPT).not.toContain('restlimb');
    expect(LOOK_WITH_ALL).toContain('restlimb');
    expect(lookOn('restlimb')).toBe(false);
    expect(lookAsked(['all'])).toContain('restlimb');
    expect(lookLeftOut(['all', '-restlimb'])).toEqual(['restlimb']);
    lookFromAddress('?look=all');
    expect(lookOn('restlimb')).toBe(true);
    lookFromAddress('?look=all,-restlimb');
    expect(lookOn('restlimb')).toBe(false);
  });

  // ADDED for the on state: the word all alone, no word named, is the word on; and a kept frame, a move, a plain
  // rest and a frame with no mark under it are the pictures of all less the word, at every level.
  it('under the word all alone draws Low\'s finest rest as the two meshes, and every kept frame, move and plain rest as all less the word', () => {
    for (const needlesFirst of [true, false]) {
      const all = row(null, LOW, needlesFirst);
      const less = row(false, LOW, needlesFirst);
      expect(all).toEqual(row(true, LOW, needlesFirst));
      ROW.forEach((m, i) => {
        const live = m.rest === 'finest' && m.kept !== true;
        expect(all.slice(3 * i, 3 * i + 3)).toEqual(live ? ['two', 'two', 'two'] : less.slice(3 * i, 3 * i + 3));
      });
      for (const detail of [MEDIUM, 1]) expect(row(null, detail, needlesFirst)).toEqual(row(false, detail, needlesFirst));
    }
  });

  // RESTATED for the word lowlimb (decision (1744), point 6), no line looser: held with all less lowlimb. What that
  // word adds at Low's marked rest is held in look-lowlimb.test.ts.
  it('with the word off draws every picture as today: Low the one mesh and Medium the two, in every frame', () => {
    for (const needlesFirst of [true, false]) {
      expect(row(false, LOW, needlesFirst, ['lowlimb'])).toEqual(ROW.flatMap(() => ['whole', 'whole', 'whole']));
      expect(row(false, MEDIUM, needlesFirst)).toEqual(ROW.flatMap(() => ['two', 'two', 'two']));
    }
  });

  it('with the word off does not ask the fir which rest it is', () => {
    const build = readFileSync(new URL('../src/world/tree/build.ts', import.meta.url), 'utf8');
    expect(build.match(/real\.finest\(/g)).toHaveLength(1);
    expect(build).toContain("const ask = scene !== null && camera !== null && lookOn('restlimb') && lookSettings.fraser.highClothe.lowerRest > 0 && real.finest(scene, camera) ? 1 : asked;");
    expect(build).toContain('const acts = nearTwigged(ask) || (scene !== null && highTwigged(ask, real.live(scene)));');
  });

  // RESTATED for the word lowlimb (decision (1744), point 6), no line looser: held with all less lowlimb. What that
  // word adds at Low's marked rest is held in look-lowlimb.test.ts.
  it('with the word draws Low\'s finest rest as the two meshes, in every sample of it, and no other frame of Low', () => {
    const want = ROW.flatMap((m) => (m.rest === 'finest' && m.kept !== true ? ['two', 'two', 'two'] : ['whole', 'whole', 'whole']));
    expect(want.filter((d) => d === 'two')).toHaveLength(6);
    for (const needlesFirst of [true, false]) expect(row(true, LOW, needlesFirst, ['lowlimb'])).toEqual(want);
  });

  it('with the word leaves Medium and High as without it, picture for picture', () => {
    for (const detail of [MEDIUM, 1]) for (const needlesFirst of [true, false]) expect(row(true, detail, needlesFirst)).toEqual(row(false, detail, needlesFirst));
  });

  it('with the word leaves a mirror\'s picture of the finest rest to the level\'s ask', () => {
    const fir = firWith(true, LOW);
    expect(fir.picture({ rest: 'finest' }, true, 'mirror')).toBe('whole');
    expect(fir.picture({ rest: 'finest' }, true, 'own')).toBe('two');
    expect(fir.picture(null, true, 'mirror')).toBe('whole');
    expect(fir.picture(null, true, 'own')).toBe('two');
    fir.built.dispose();
  });

  // RESTATED for the word lowlimb (decision (1744), point 6), no line looser: held with all less lowlimb. What that
  // word adds at Low's marked rest is held in look-lowlimb.test.ts.
  it('with the word does nothing where lowerRest is 0, nor without highclothe, nor without hightwig', () => {
    const whole = ROW.flatMap(() => ['whole', 'whole', 'whole']);
    expect(row(true, LOW, true, ['highclothe', 'lowlimb'])).toEqual(whole);
    expect(row(true, LOW, true, ['hightwig', 'lowlimb'])).toEqual(whole);
    H.lowerRest = 0;
    expect(row(true, LOW, true, ['lowlimb'])).toEqual(whole);
  });
});
