// THE READY WORD (decision (896), point 2): the look word `finestready`, a trial that is OFF and outside the word
// all. A page that may rest under the mark finest says so once on the scene (scene.userData.finestWanted true).
// Held here: with the word the fir says scene.userData.finestReady false from the first time it is drawn in the
// scene, in any picture, before the page asks (decision (916), point 4); where it first sees the asking in a
// picture of the frame's own it draws every make of its paint once with no shoot, so each is compiled there and
// not in the first finest frame, and says true; it does so once; it draws no shoot more and no shoot less; it does so at a level
// under High too, where the rest's own makes are not made otherwise; a fir made anew says it again and a fir unmade
// takes back only its own word. Without the word nothing is set and nothing more is drawn.

import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookFromAddress, lookOn, setLook } from '../src/core/lookSettings';
import { sampleShare } from '../src/core/samplePattern';
import { buildFraserTwigs } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

afterEach(() => {
  sampleShare.value = 0;
  for (const word of [...LOOK_TRIALS, ...LOOK_KEPT, 'fraser', 'room', 'lights'] as const) setLook(word, false);
});

/** A fir with the word all and the words given, drawn by hand as the renderer draws it at 3840 by 2160. */
const harness = (words: readonly string[], scene = new THREE.Scene()) => {
  lookFromAddress(`?look=all${words.map((w) => `,${w}`).join('')}`);
  const tree = growTree('fraser', 7.5, config.seed);
  const built = buildFraserTwigs(tree, config.seed);
  built.mesh.updateMatrixWorld(true);
  // The makes of the paint drawn with no shoot, and the shoots drawn, in the frame last drawn.
  let premade: string[] = [];
  let drawn: string[] = [];
  const renderer = {
    info: { autoReset: false, render: { triangles: 0 } },
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(3840, 2160),
    getContextAttributes: () => ({ antialias: false }),
    render: () => undefined,
    renderBufferDirect: (_c: unknown, _s: unknown, geometry: THREE.InstancedBufferGeometry, material: THREE.ShaderMaterial) => {
      const make = Object.keys(material.defines ?? {}).join('+');
      if (geometry.instanceCount === 0) premade.push(make);
      else drawn.push(`${geometry.instanceCount}:${geometry.drawRange.count}:${make}`);
    },
  } as unknown as THREE.WebGLRenderer;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 60);
  camera.position.set(0, 1.2, 4.7);
  camera.lookAt(0, 1.15, 0);
  camera.updateMatrixWorld(true);
  camera.userData.frameOwn = true;
  const frame = (): { premade: string[]; drawn: string[] } => {
    premade = [];
    drawn = [];
    sampleShare.value = 0;
    built.mesh.onBeforeRender(renderer, scene, camera, built.mesh.geometry, built.mesh.material as THREE.Material, null as never);
    return { premade, drawn };
  };
  return { built, scene, camera, frame };
};

describe('the ready word: the fir says when the makes of a finest frame are made', () => {
  it('is a trial word that is off and outside the word all', () => {
    expect(LOOK_TRIALS).toContain('finestready');
    expect(LOOK_KEPT).not.toContain('finestready');
    expect(LOOK_WITH_ALL).not.toContain('finestready');
    expect(lookOn('finestready')).toBe(false);
    lookFromAddress('?look=all');
    expect(lookOn('finestready')).toBe(false);
    lookFromAddress('?look=all,finestready');
    expect(lookOn('finestready')).toBe(true);
  });

  it('without the word nothing is set and nothing more is drawn, wanted or not', () => {
    const h = harness([]);
    try {
      const first = h.frame();
      const second = h.frame();
      h.scene.userData.finestWanted = true;
      const wanted = h.frame();
      expect(h.scene.userData.finestReady).toBeUndefined();
      expect(h.scene.userData.finestReadyBy).toBeUndefined();
      expect(wanted.premade).toEqual([]);
      expect(wanted.drawn).toEqual(second.drawn);
      expect(first.drawn.length).toBeGreaterThan(0);
    } finally {
      h.built.dispose();
    }
  }, 120000);

  // The pin was: undefined until the page wants it (decision (896), point 2, as first built). By decision (916),
  // point 4 the fir says false from its first drawing, so a page that asks and reads before the next frame waits.
  it('with the word: false from the first drawing, then, the page wanting it, every make of the paint is drawn once with no shoot and the word is true', () => {
    const plain = harness([]);
    const before = [plain.frame(), plain.frame(), plain.frame()];
    plain.built.dispose();
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT, 'fraser', 'room', 'lights'] as const) setLook(word, false);
    const h = harness(['finestready']);
    try {
      expect(h.scene.userData.finestReady).toBeUndefined();
      const first = h.frame();
      expect(h.scene.userData.finestReady).toBe(false);
      const second = h.frame();
      expect(h.scene.userData.finestReady).toBe(false);
      expect([first.premade, second.premade]).toEqual([before[0]!.premade, []]);
      h.scene.userData.finestWanted = true;
      // The page asks and reads before the next frame: false, so it waits.
      expect(h.scene.userData.finestReady).toBe(false);
      const wanted = h.frame();
      expect(h.scene.userData.finestReady).toBe(true);
      // Every make: the shoot's own of the cards and of the needles, the pair's and the eased stop's.
      const makes = new Set(wanted.premade);
      expect(wanted.premade.length).toBeGreaterThanOrEqual(8);
      expect([...makes].some((m) => m.split('+').includes('CARD'))).toBe(true);
      expect([...makes].some((m) => !m.split('+').includes('CARD') && !m.split('+').includes('NEARLAMP'))).toBe(true);
      expect([...makes].some((m) => m.split('+').includes('NEARLAMP') && !m.split('+').includes('NEAR_EASE'))).toBe(true);
      expect([...makes].some((m) => m.split('+').includes('NEAR_EASE'))).toBe(true);
      // Every make the fir ever draws a shoot with is among them.
      for (const line of [...first.drawn, ...wanted.drawn]) expect(makes.has(line.split(':')[2]!), line).toBe(true);
      // No shoot more and no shoot less than without the word, frame for frame.
      expect([first.drawn, second.drawn, wanted.drawn]).toEqual(before.map((f) => f.drawn));
      // Once: the frames after make nothing again.
      expect(h.frame().premade).toEqual([]);
      expect(h.scene.userData.finestReady).toBe(true);
    } finally {
      h.built.dispose();
    }
  }, 120000);

  // The pin was: a mirror's picture sets nothing (undefined). By decision (916), point 4 it says false, and makes nothing.
  it('makes its paints in a picture of the frame\'s own alone: a mirror\'s picture says false and makes nothing', () => {
    const h = harness(['finestready']);
    try {
      h.scene.userData.finestWanted = true;
      h.camera.userData.frameOwn = false;
      const mirror = h.frame();
      expect(h.scene.userData.finestReady).toBe(false);
      expect(mirror.premade).toEqual([]);
      h.camera.userData.frameOwn = true;
      h.frame();
      expect(h.scene.userData.finestReady).toBe(true);
    } finally {
      h.built.dispose();
    }
  }, 120000);

  it('at a level under High the rest\'s own makes are made by the word alone', () => {
    const plain = harness([]);
    plain.built.setDetail(0.5);
    plain.scene.userData.finestWanted = true;
    expect([plain.frame().premade, plain.frame().premade]).toEqual([[], []]);
    plain.built.dispose();
    for (const word of [...LOOK_TRIALS, ...LOOK_KEPT, 'fraser', 'room', 'lights'] as const) setLook(word, false);
    const h = harness(['finestready']);
    try {
      h.built.setDetail(0.5);
      h.scene.userData.finestWanted = true;
      const wanted = h.frame();
      expect(h.scene.userData.finestReady).toBe(true);
      expect(wanted.premade.some((m) => m.split('+').includes('NEARLAMP'))).toBe(true);
      expect(wanted.premade.some((m) => m.split('+').includes('NEAR_EASE'))).toBe(true);
      expect(h.frame().premade).toEqual([]);
    } finally {
      h.built.dispose();
    }
  }, 120000);

  it('a fir unmade takes its true back, a fir made anew says it again, and an older fir unmade late leaves the newer word', () => {
    const scene = new THREE.Scene();
    scene.userData.finestWanted = true;
    const old = harness(['finestready'], scene);
    old.frame();
    expect(scene.userData.finestReady).toBe(true);
    old.built.dispose();
    expect(scene.userData.finestReady).toBe(false);
    const next = harness(['finestready'], scene);
    expect(scene.userData.finestReady).toBe(false);
    const made = next.frame();
    expect(scene.userData.finestReady).toBe(true);
    expect(made.premade.length).toBeGreaterThanOrEqual(8);
    // A third fir made and drawn before the second is unmade: the second's unmaking leaves the third's word.
    const third = harness(['finestready'], scene);
    third.frame();
    next.built.dispose();
    expect(scene.userData.finestReady).toBe(true);
    third.built.dispose();
    expect(scene.userData.finestReady).toBe(false);
    // A fir drawn but never asked, then unmade: false stays, and it was never true.
    const bare = new THREE.Scene();
    const fourth = harness(['finestready'], bare);
    fourth.frame();
    expect(bare.userData.finestReady).toBe(false);
    fourth.built.dispose();
    expect(bare.userData.finestReady).toBe(false);
  }, 120000);
});
