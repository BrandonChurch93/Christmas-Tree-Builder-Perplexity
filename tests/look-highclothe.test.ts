// The stem clothed at High on a live page (decision (1590), point 1; lookSettings.ts, the trial word highclothe,
// fraser.highClothe). Drawn Dec 18 at High at the nearest view: 720 near shoots stood with bare red-brown stems,
// since the paint of nearclothe is shut to Medium for the film's sake. With the word a frame that the page's live
// loop marked paints the stem by numbers of its own; a kept frame (a film frame, a pin, a capture's still) and a
// frame no loop marked are drawn as without the word. Held here: the word off from the start and on with the word all (decision (1632), point 4), which frame is a
// live one, where the word acts, and that a kept frame's wood and lamp share are the make's own again, to the bit.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildFraserTwigs, highClothed, liveFrameOf } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
});

type Marks = { kept?: boolean; rest?: string };

/** A fir with the words of the word all, and highclothe or not, drawn by a renderer that draws nothing. */
const firWith = (word: boolean, detail: number, less: readonly ('lowlimb' | 'lowmove')[] = []) => {
  setLook('fraser', true);
  for (const w of LOOK_WITH_ALL) setLook(w, true);
  setLook('highclothe', word);
  for (const w of less) setLook(w, false);
  const built = buildFraserTwigs(growTree('fraser', 7.5, config.seed), F.modelSeed);
  built.setDetail(detail);
  built.mesh.updateMatrixWorld(true);
  const found = new Set<THREE.ShaderMaterial>();
  const renderer = {
    info: { autoReset: true, render: { triangles: 0 } },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(2880, 1800),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, _g: unknown, material: THREE.ShaderMaterial) => {
      found.add(material);
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 10, 0.05, 60);
  camera.position.set(0.4, 1.6, 1.1);
  camera.lookAt(0, 1.5, 0);
  camera.updateMatrixWorld(true);
  camera.userData.frameOwn = true;
  const scene = new THREE.Scene();
  /** One frame with the scene's marks as a page would have set them; what the fir's materials then hold. */
  const frame = (marks: Marks): { lamp: number; wood: string } => {
    scene.userData.frameKept = marks.kept === true;
    scene.userData.frameRest = marks.rest;
    found.clear();
    built.mesh.onBeforeRender(renderer, scene, camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
    const all = [...found];
    expect(all.length).toBeGreaterThan(0);
    const first = all[0]!;
    for (const m of all) expect(m.uniforms.uStemLamp!.value).toBe(first.uniforms.uStemLamp!.value);
    const wood = [first.uniforms.uStem!.value, first.uniforms.uStemDark!.value, first.uniforms.uYoungWood!.value] as THREE.Vector3[];
    return { lamp: first.uniforms.uStemLamp!.value as number, wood: wood.map((c) => c.toArray().join(',')).join(' ') };
  };
  return { frame };
};

describe('the stem clothed at High on a live page (decision (1590), point 1)', () => {
  // RESTATED for the on state (decision (1632), point 4): the word was outside the word all; it is a word of it now.
  it('is a trial word, off from the start, and a word of the word all (decision (1632), point 4)', () => {
    expect(LOOK_TRIALS).toContain('highclothe');
    expect(LOOK_WITH_ALL).toContain('highclothe');
    expect(lookOn('highclothe')).toBe(false);
  });

  it('has numbers of its own: a paint and a shade as nearclothe has, and a share of a lamp\'s near light under the whole', () => {
    expect(F.highClothe.paint).toBeGreaterThan(0);
    expect(F.highClothe.paint).toBeLessThanOrEqual(1);
    expect(F.highClothe.shade).toBeGreaterThan(0);
    expect(F.highClothe.lamp).toBeGreaterThanOrEqual(0);
    expect(F.highClothe.lamp).toBeLessThan(1);
  });

  it('reads a frame as live only where the page\'s loop marked it, and never where it is a kept one', () => {
    const none = { marked: false, frame: 'move' as const };
    const live = { marked: true, frame: 'rest' as const };
    // The marks as they stand before the fir has read them.
    expect(liveFrameOf(false, 'move', none)).toBe(true);
    expect(liveFrameOf(false, 'rest', none)).toBe(true);
    expect(liveFrameOf(false, 'finest', none)).toBe(true);
    expect(liveFrameOf(false, 'a word the fir does not know', none)).toBe(true);
    expect(liveFrameOf(false, 'kept', live)).toBe(false);
    // A kept frame is never live, whatever else is said.
    expect(liveFrameOf(true, 'move', live)).toBe(false);
    expect(liveFrameOf(true, undefined, live)).toBe(false);
    // No mark stands: what the fir read at the frame's first sample.
    expect(liveFrameOf(false, undefined, live)).toBe(true);
    expect(liveFrameOf(undefined, undefined, { marked: true, frame: 'move' })).toBe(true);
    expect(liveFrameOf(false, undefined, { marked: true, frame: 'kept' })).toBe(false);
    expect(liveFrameOf(false, undefined, none)).toBe(false);
    expect(liveFrameOf(false, undefined, { marked: false, frame: 'rest' })).toBe(false);
    expect(liveFrameOf(false, null, { marked: false, frame: 'kept' })).toBe(false);
  });

  it('acts at High\'s ask alone, on the fir alone, in a live frame alone, and only with the word', () => {
    expect(highClothed(1, true, true)).toBe(false);
    setLook('highclothe', true);
    expect(highClothed(1, true, true)).toBe(true);
    expect(highClothed(F.needleFromDetail, true, true)).toBe(true);
    expect(highClothed(1, true, false)).toBe(false);
    expect(highClothed(1, false, true)).toBe(false);
    expect(highClothed(MEDIUM, true, true)).toBe(false);
    expect(highClothed(LOW, true, true)).toBe(false);
  });

  it('paints the stem and takes the lamp\'s near light from it in a frame the loop marked, at High', () => {
    const plain = firWith(false, 1).frame({ rest: 'move' });
    expect(plain.lamp).toBe(1);
    const fir = firWith(true, 1);
    for (const rest of ['move', 'rest', 'finest']) {
      const live = fir.frame({ rest });
      expect(live.lamp).toBe(F.highClothe.lamp);
      expect(live.wood).not.toBe(plain.wood);
    }
  });

  it('draws a kept frame and a frame no loop marked as without the word: the wood and the lamp\'s share to the bit', () => {
    const plain = firWith(false, 1);
    const own = plain.frame({ kept: true });
    expect(own.lamp).toBe(1);
    expect(plain.frame({}).wood).toBe(own.wood);
    const fir = firWith(true, 1);
    // A kept frame first, as on the capture page.
    expect(fir.frame({ kept: true })).toEqual(own);
    // No mark at all: a capture, the autopilot, a study page.
    expect(fir.frame({})).toEqual(own);
    // A kept frame after live ones, as a still taken on a live page: the paint is taken off again.
    expect(fir.frame({ rest: 'move' }).wood).not.toBe(own.wood);
    expect(fir.frame({ kept: true, rest: 'rest' })).toEqual(own);
    expect(fir.frame({ rest: 'rest' }).lamp).toBe(F.highClothe.lamp);
    expect(fir.frame({ kept: true })).toEqual(own);
    expect(fir.frame({})).toEqual(own);
  });

  // RESTATED for the word lowmove (decision (1748), point 3), no line looser: held with all less lowmove. What that
  // word adds at Low's marked move is held in look-lowlimb.test.ts.
  it('leaves Medium and Low to their own words: with it and without it they hold the same', () => {
    for (const detail of [MEDIUM, LOW]) {
      const without = firWith(false, detail, ['lowmove']).frame({ rest: 'move' });
      const withWord = firWith(true, detail, ['lowmove']).frame({ rest: 'move' });
      expect(withWord).toEqual(without);
    }
  });

  // RESTATED for the on state (decision (1632), point 4): lowerRest stood at 0 and stands at 1. What was held at 0 is
  // held at 0 still, set by hand; what 1 leaves as it is is held beside it.
  // RESTATED for the word lowlimb (decision (1744), point 6), no line looser: held with all less lowlimb. What that
  // word adds at Low's marked rest is held in look-lowlimb.test.ts.
  it('with lowerRest 0 leaves every frame of Medium and of Low as it is, the rest in High\'s make too (decision (1597), point 4e)', () => {
    const held = F.highClothe.lowerRest;
    try {
      (F.highClothe as { lowerRest: number }).lowerRest = 0;
      for (const detail of [MEDIUM, LOW]) {
        for (const marks of [{ rest: 'move' }, { rest: 'rest' }, { rest: 'finest' }, { kept: true }, {}]) {
          const without = firWith(false, detail, ['lowlimb']).frame(marks);
          const withWord = firWith(true, detail, ['lowlimb']).frame(marks);
          expect(withWord).toEqual(without);
        }
      }
    } finally {
      (F.highClothe as { lowerRest: number }).lowerRest = held;
    }
  });

  // RESTATED for the word lowlimb (decision (1744), point 6), no line looser: held with all less lowlimb. What that
  // word adds at Low's marked rest is held in look-lowlimb.test.ts.
  it('stands at lowerRest 1 (decision (1632), point 4), which leaves every frame of Medium and of Low but the rest in High\'s make as it is', () => {
    expect(F.highClothe.lowerRest).toBe(1);
    for (const detail of [MEDIUM, LOW]) {
      for (const marks of [{ rest: 'move' }, { rest: 'rest' }, { kept: true }, {}]) {
        const without = firWith(false, detail, ['lowlimb']).frame(marks);
        const withWord = firWith(true, detail, ['lowlimb']).frame(marks);
        expect(withWord).toEqual(without);
      }
    }
  });

  it('paints a lower level\'s rest in High\'s make only where lowerRest says so, and no other frame of that level', () => {
    const held = F.highClothe.lowerRest;
    try {
      (F.highClothe as { lowerRest: number }).lowerRest = 1;
      const high = firWith(true, 1).frame({ rest: 'finest' });
      // The word is read as each frame is drawn: the fir without it is drawn through before the fir with it is made.
      const others = [{ rest: 'move' }, { rest: 'rest' }, { kept: true }, {}];
      const without = firWith(false, MEDIUM);
      const bare = without.frame({ rest: 'finest' });
      const asItIs = others.map((marks) => without.frame(marks));
      const withWord = firWith(true, MEDIUM);
      const painted = withWord.frame({ rest: 'finest' });
      expect(painted.wood).not.toBe(bare.wood);
      expect(painted).toEqual(high);
      others.forEach((marks, k) => expect(withWord.frame(marks)).toEqual(asItIs[k]));
    } finally {
      (F.highClothe as { lowerRest: number }).lowerRest = held;
    }
  });
});
