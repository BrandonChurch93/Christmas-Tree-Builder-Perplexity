// The twig painted at High on a live page (decision (1590), point 1, step (ii); lookSettings.ts, the trial word
// hightwig). With the stems clothed at High (highclothe) the limb's tube under a shoot still stood bare and
// red-brown. With the word, in the frames highclothe paints and in no other, the limbs are drawn as neartwig draws
// them at Medium: as two meshes, the tubes a shoot lies along in their paint. A kept frame (a film frame, a pin, a
// capture's still) and a frame no loop marked draw the limbs' one mesh, as without the word. Held here: the word off
// from the start and on with the word all (decision (1632), point 4), where it acts, and which of the two drawings each picture of a scene takes.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../config/showcase.json';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookLeftOut, lookOn, lookSettings, setLook } from '../src/core/lookSettings';
import { buildTree } from '../src/world/tree/build';
import { highTwigged } from '../src/world/tree/fraser';
import { growTree } from '../src/world/tree/grow';

const F = lookSettings.fraser;
const LOW = config.levels.low.maxTriangles / config.levels.high.maxTriangles;
const MEDIUM = config.levels.medium.maxTriangles / config.levels.high.maxTriangles;

afterEach(() => {
  for (const word of ['fraser', 'room', 'lights', ...LOOK_TRIALS, ...LOOK_KEPT] as const) setLook(word, false);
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

/** A fir with the words of the word all and the two trial words as said, in a scene, at a level's ask. */
const firWith = (clothe: boolean, twig: boolean, detail: number, lay: 'scene' | 'part' | 'late' = 'scene') => {
  setLook('fraser', true);
  for (const w of LOOK_WITH_ALL) setLook(w, true);
  setLook('highclothe', clothe);
  setLook('hightwig', twig);
  const built = buildTree(growTree('fraser', 7.5, config.seed));
  built.setDetail(detail);
  // Laid into the scene itself, under a part that is in the scene (as the page lays it), or under a part that is
  // laid into the scene after it.
  const scene = new THREE.Scene();
  const part = new THREE.Group();
  if (lay === 'scene') scene.add(built.group);
  if (lay === 'part') scene.add(part);
  if (lay !== 'scene') part.add(built.group);
  if (lay === 'late') scene.add(new THREE.Group().add(part));
  scene.updateMatrixWorld(true);
  const whole = built.group.getObjectByName('tree limbs') as THREE.Mesh;
  const old = built.group.getObjectByName('tree limbs (old wood)') as THREE.Mesh;
  const shoot = built.group.getObjectByName('tree limbs (shoot wood)') as THREE.Mesh;
  const needles = built.group.getObjectByName('fraser twigs') as THREE.Mesh;
  const camera = new THREE.PerspectiveCamera(30, 16 / 10, 0.05, 60);
  camera.position.set(0.4, 1.6, 1.1);
  camera.lookAt(0, 1.5, 0);
  camera.updateMatrixWorld(true);
  camera.userData.frameOwn = true;
  const draw = (mesh: THREE.Mesh): void => mesh.onBeforeRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, null as never);
  const drawn = (): Drawn => {
    expect(old.visible).toBe(shoot.visible);
    return whole.visible ? (old.visible ? 'both' : 'whole') : old.visible ? 'two' : 'none';
  };
  /**
   * One picture of the scene as the renderer goes through it: the scene is told first, then each mesh that is to
   * be drawn; the needles before the limbs or after them. With `marks` the page (or the capture) has set the
   * scene's marks for a new frame; without, it is a later picture of the frame before (a sample past the first).
   */
  const picture = (marks: Marks | null, needlesFirst = true): Drawn => {
    if (marks) {
      scene.userData.frameKept = marks.kept === true;
      scene.userData.frameRest = marks.rest;
    }
    scene.onBeforeRender(renderer, scene, camera, null as never, null as never, null as never);
    const takes = drawn();
    const limbs = [whole, old, shoot].filter((m) => m.visible);
    if (needlesFirst) draw(needles);
    for (const m of limbs) draw(m);
    if (!needlesFirst) draw(needles);
    // What a picture takes is not changed while it is drawn.
    expect(drawn()).toBe(takes);
    return takes;
  };
  return { built, picture, drawn, whole, old, shoot };
};

describe('the twig painted at High on a live page (decision (1590), point 1, step (ii))', () => {
  // RESTATED for the on state (decision (1632), point 4): the word was outside the word all; it is a word of it now.
  it('is a trial word, off from the start, and a word of the word all with highclothe (decision (1632), point 4)', () => {
    expect(LOOK_TRIALS).toContain('hightwig');
    expect(LOOK_WITH_ALL).toContain('hightwig');
    expect(LOOK_WITH_ALL).toContain('highclothe');
    expect(lookAsked(['all'])).toContain('hightwig');
    expect(lookAsked(['all'])).toContain('highclothe');
    expect(lookLeftOut(['all', '-highclothe'])).toEqual(['highclothe']);
    expect(lookOn('hightwig')).toBe(false);
  });

  it('with the word all less highclothe draws the one mesh at High in every frame, as before the two words (decision (1632), point 4 (c))', () => {
    const fir = firWith(false, true, 1);
    expect(fir.drawn()).toBe('whole');
    for (const marks of [{ rest: 'move' }, { rest: 'rest' }, { kept: true }, {}]) expect(fir.picture(marks)).toBe('whole');
    fir.built.dispose();
  });

  it('acts at High\'s ask alone, in a live frame alone, with its word, and only where highclothe is on too', () => {
    expect(highTwigged(1, true)).toBe(false);
    setLook('hightwig', true);
    expect(highTwigged(1, true)).toBe(false);
    setLook('highclothe', true);
    expect(highTwigged(1, true)).toBe(true);
    expect(highTwigged(F.needleFromDetail, true)).toBe(true);
    expect(highTwigged(1, false)).toBe(false);
    expect(highTwigged(MEDIUM, true)).toBe(false);
    expect(highTwigged(LOW, true)).toBe(false);
    setLook('hightwig', false);
    expect(highTwigged(1, true)).toBe(false);
  });

  it('draws the limbs\' one mesh at High in every frame without the word, and with highclothe alone', () => {
    for (const clothe of [false, true]) {
      const fir = firWith(clothe, false, 1);
      expect(fir.drawn()).toBe('whole');
      for (const marks of [{ rest: 'move' }, { rest: 'rest' }, { kept: true }, {}]) expect(fir.picture(marks)).toBe('whole');
      fir.built.dispose();
    }
  });

  it('draws the two meshes at High in a frame the loop marked, whichever of needles and limbs is drawn first', () => {
    for (const needlesFirst of [true, false]) {
      const fir = firWith(true, true, 1);
      for (const rest of ['move', 'rest', 'finest']) {
        expect(fir.picture({ rest }, needlesFirst)).toBe('two');
        // A later sample of the same frame, the marks read and taken off by the fir.
        expect(fir.picture(null, needlesFirst)).toBe('two');
      }
      fir.built.dispose();
    }
  });

  it('draws the first picture after the fir is laid into a scene like every later one (decision (1597), point 4a)', () => {
    for (const lay of ['scene', 'part', 'late'] as const) {
      const live = firWith(true, true, 1, lay);
      expect(live.picture({ rest: 'move' })).toBe('two');
      live.built.dispose();
      const rest = firWith(true, true, 1, lay);
      expect(rest.picture({ rest: 'finest' })).toBe('two');
      rest.built.dispose();
      const kept = firWith(true, true, 1, lay);
      expect(kept.picture({ kept: true })).toBe('whole');
      expect(kept.picture({ rest: 'move' })).toBe('two');
      kept.built.dispose();
    }
  });

  it('takes its teller off the scene when the fir is disposed of, and the next fir laid in tells in its place', () => {
    const fir = firWith(true, true, 1);
    expect(fir.picture({ rest: 'move' })).toBe('two');
    const scene = fir.built.group.parent as THREE.Scene;
    expect(scene.userData.treeLimbsShow).toBeDefined();
    scene.remove(fir.built.group);
    fir.built.dispose();
    expect(scene.userData.treeLimbsShow).toBeUndefined();
    const next = buildTree(growTree('fraser', 7.5, config.seed));
    next.setDetail(1);
    scene.add(next.group);
    const whole = next.group.getObjectByName('tree limbs') as THREE.Mesh;
    scene.userData.frameKept = false;
    scene.userData.frameRest = 'move';
    scene.onBeforeRender(renderer, scene, new THREE.PerspectiveCamera(), null as never, null as never, null as never);
    expect(whole.visible).toBe(false);
    next.dispose();
  });

  it('draws a kept frame and a frame no loop marked as without the word: the one mesh, in every picture of it', () => {
    for (const needlesFirst of [true, false]) {
      const fir = firWith(true, true, 1);
      // As on the capture page: kept frames alone, from the first.
      for (let k = 0; k < 3; k += 1) {
        expect(fir.picture({ kept: true }, needlesFirst)).toBe('whole');
        expect(fir.picture(null, needlesFirst)).toBe('whole');
      }
      // No mark at all: the autopilot, a study page.
      expect(fir.picture({}, needlesFirst)).toBe('whole');
      // A kept frame among live ones, as a still taken on a live page, and the live frame after it.
      expect(fir.picture({ rest: 'move' }, needlesFirst)).toBe('two');
      expect(fir.picture({ kept: true, rest: 'rest' }, needlesFirst)).toBe('whole');
      expect(fir.picture(null, needlesFirst)).toBe('whole');
      expect(fir.picture({ rest: 'rest' }, needlesFirst)).toBe('two');
      expect(fir.picture({ kept: true }, needlesFirst)).toBe('whole');
      fir.built.dispose();
    }
  });

  // RESTATED for the word lowlimb (decision (1744), point 6), no line looser: held with all less lowlimb. What that
  // word adds at Low's marked rest is held in look-lowlimb.test.ts.
  it('leaves Medium as neartwig has it and Low to the one mesh, with the word and without', () => {
    for (const twig of [false, true]) {
      const medium = firWith(twig, twig, MEDIUM);
      for (const marks of [{ rest: 'move' }, { kept: true }, {}, { rest: 'rest' }]) expect(medium.picture(marks)).toBe('two');
      medium.built.dispose();
      const low = firWith(twig, twig, LOW);
      setLook('lowlimb', false);
      for (const marks of [{ rest: 'move' }, { kept: true }, {}, { rest: 'rest' }]) expect(low.picture(marks)).toBe('whole');
      low.built.dispose();
    }
  });

  // RESTATED for the word lowmove (decision (1748), point 3), no line looser: held with all less lowmove. What that
  // word adds at Low's marked move is held in look-lowlimb.test.ts.
  it('goes back to the one mesh when the level is set anew, until the next picture says the frame\'s kind', () => {
    const fir = firWith(true, true, 1);
    expect(fir.picture({ rest: 'move' })).toBe('two');
    fir.built.setDetail(1);
    expect(fir.drawn()).toBe('whole');
    expect(fir.picture({ rest: 'move' })).toBe('two');
    fir.built.setDetail(MEDIUM);
    expect(fir.drawn()).toBe('two');
    fir.built.setDetail(LOW);
    expect(fir.drawn()).toBe('whole');
    setLook('lowmove', false);
    expect(fir.picture({ rest: 'move' })).toBe('whole');
    fir.built.dispose();
  });
});
