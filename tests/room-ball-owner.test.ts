// Who owns the balls' own picture when a ball stands past a corner of the frame (src/world/ornaments/balls.ts).
// The film's push to the gold ball, frame 942 of 2,040, as the page printed it: the ball beside the lens is the
// widest of all (3,868 pixels of a frame 2,160 high) and stands inside each side of the frame taken alone, by
// 0.0437 m at the top and 0.0275 m at the right against a radius of 0.045 m, yet 0.0504 m from the corner where
// the two meet: none of its glass is in the frame. The picture of its own then goes to the gold ball in the middle
// of the frame. Thirty frames earlier the same ball still has glass in the frame, and it keeps the picture.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { sampleShare } from '../src/core/samplePattern';
import { buildRealBalls, disposePictures, outsideSight, type PlacedBall } from '../src/world/ornaments/balls';
import { ornamentSettings } from '../src/world/ornaments/ornamentSettings';
import { boxSpace } from '../src/world/ornaments/roomSpace';

/** A renderer that draws nothing: a frame of the film at its full size, 3840 by 2160. */
function renderer(): THREE.WebGLRenderer {
  let target: unknown = null;
  const r = {
    info: { render: { calls: 0, triangles: 0 } },
    coordinateSystem: THREE.WebGLCoordinateSystem,
    getRenderTarget: () => target,
    setRenderTarget: (t: unknown) => { target = t; },
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(3840, 2160),
    render: () => {},
    renderBufferDirect: () => {},
  };
  return r as unknown as THREE.WebGLRenderer;
}

const RADIUS = 0.045;
/** The ball beside the lens (the ninth of the film's tree, counted from none) and the gold ball, as the page printed them. */
const BESIDE: [number, number, number] = [-0.7273237705230713, 0.4011046132526829, 0.2281942367553711];
const GOLD: [number, number, number] = [-0.5427559614181519, 0.33461850139618243, 0.1424328237771988];
const ball = (centre: [number, number, number], seed: number): PlacedBall => ({ centre, radius: RADIUS, capRadius: 0.011, plainCap: false, colour: [0.6, 0.4, 0.1], stem: null, seed });

/** The film's lens: 19.16 degrees high, 16 to 9, from 0.05 m to 60 m. */
function lensOf(place: (lens: THREE.PerspectiveCamera) => void): THREE.PerspectiveCamera {
  const lens = new THREE.PerspectiveCamera(19.156845838921488, 16 / 9, 0.05, 60);
  place(lens);
  lens.updateMatrixWorld(true);
  lens.userData.frameOwn = true;
  return lens;
}
/** Frame 942 as it was drawn: the lens's own matrix in the tree's space, printed by the page. */
const AT_942 = lensOf((lens) => {
  new THREE.Matrix4().fromArray([
    0.11449431385043818, -3.469446951953614e-18, 0.9934239035255379, 0,
    -0.01966739648783055, 0.9998040085615922, 0.0022667111774815393, 0,
    -0.9932292009457373, -0.019797587332087946, 0.1144718739451771, 0,
    -0.850731075018289, 0.33461850139618243, 0.17792764043051285, 1,
  ]).decompose(lens.position, lens.quaternion, lens.scale);
});
/** Frame 900 of the same push, the film's camera as the page hands it out. */
const AT_900 = lensOf((lens) => {
  lens.position.set(-0.9107615894744299, 0.33461850139618243, 0.1848462907049352);
  lens.quaternion.set(0.00783128347916235, -0.6653601393117428, 0.006980550826326188, 0.7464488113221752);
});

const sightOf = (lens: THREE.PerspectiveCamera): THREE.Matrix4 => new THREE.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse);
/** How far a point is outside the side of the frame it is furthest outside of, each side asked by itself (under zero: inside them all). */
function pastOneSide(lens: THREE.PerspectiveCamera, at: [number, number, number]): number {
  const planes = new THREE.Frustum().setFromProjectionMatrix(sightOf(lens)).planes;
  return Math.max(...planes.map((p) => -p.distanceToPoint(new THREE.Vector3(...at))));
}
/** The ball that took the picture of its own in one whole frame through a lens: 0 the ball beside the lens, 1 the gold ball. */
function owner(lens: THREE.PerspectiveCamera): number {
  const real = buildRealBalls([ball(BESIDE, 1), ball(GOLD, 2)], { crown: null, pictureAt: [0, 1, 0], space: boxSpace('test', [-3, 0, -3], [3, 3, 3]) });
  real.setWhole(true);
  const scene = new THREE.Scene();
  scene.add(real.group);
  scene.updateMatrixWorld(true);
  const drawer = real.group.children[0] as THREE.Mesh;
  drawer.onBeforeRender(renderer(), scene, lens, drawer.geometry, drawer.material as THREE.Material, null as never);
  return real.stats.own;
}

describe('the owner of the balls\' own picture', () => {
  afterEach(() => {
    sampleShare.value = 0;
    disposePictures();
  });

  it('measures how far a point stands outside the frame as one solid', () => {
    const sight = sightOf(AT_942);
    expect(outsideSight(sight, new THREE.Vector3(...GOLD))).toBe(0);
    expect(outsideSight(sight, new THREE.Vector3(...BESIDE))).toBeCloseTo(0.05045, 4);
    // Past one side alone the two ways agree: a point 0.2 m behind the lens is that far and the near distance from the frame.
    const behind = new THREE.Vector3(0, 0, 0.2).applyMatrix4(AT_942.matrixWorld);
    expect(outsideSight(sight, behind)).toBeCloseTo(0.25, 9);
    expect(pastOneSide(AT_942, behind.toArray())).toBeCloseTo(0.25, 9);
  });

  it('is not a ball past a corner of the frame, though it is inside each side by itself', () => {
    const sight = sightOf(AT_942);
    // Inside by each side: the furthest it is past any one of them is under its radius, so the old test kept it.
    expect(pastOneSide(AT_942, BESIDE)).toBeCloseTo(0.0437, 3);
    expect(pastOneSide(AT_942, BESIDE)).toBeLessThan(RADIUS);
    expect(new THREE.Frustum().setFromProjectionMatrix(sight).intersectsSphere(new THREE.Sphere(new THREE.Vector3(...BESIDE), RADIUS))).toBe(true);
    // Outside by the corner: further from the frame as one solid than its radius, by 5 mm.
    expect(outsideSight(sight, new THREE.Vector3(...BESIDE)) - RADIUS).toBeGreaterThan(0.005);
    // It is the wider of the two by far, and both are wide enough for a picture of their own.
    const eye = AT_942.position;
    const wide = (c: [number, number, number]): number => (2 * RADIUS * 2160 * AT_942.projectionMatrix.elements[5]!) / 2 / eye.distanceTo(new THREE.Vector3(...c));
    expect(wide(BESIDE)).toBeCloseTo(3867.9, 0);
    expect(wide(GOLD)).toBeCloseTo(1858.0, 0);
    expect(wide(GOLD)).toBeGreaterThan(ornamentSettings.picture.ownFrom);
    expect(owner(AT_942)).toBe(1);
  });

  it('stays the widest ball while any of its glass is in the frame', () => {
    const out = outsideSight(sightOf(AT_900), new THREE.Vector3(...BESIDE));
    expect(out).toBeGreaterThan(0.03);
    expect(out).toBeLessThan(RADIUS);
    expect(owner(AT_900)).toBe(0);
  });
});
