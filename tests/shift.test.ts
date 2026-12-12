// The lens shift in the renderer (src/core/shift.ts): the window a frame is cut from in the lens's picture.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { viewOffset } from '../src/core/shift';
import { frameTree, placeInFrame, type FramedCamera } from '../src/scenes/framing';

/** Where three.js draws a point for a camera seen through the renderer's window, as shares of the frame from the top left. */
function drawnAt(camera: FramedCamera, width: number, height: number, point: readonly [number, number, number]): { x: number; y: number } {
  const cam = new THREE.PerspectiveCamera(camera.fov, width / height, 0.05, 60);
  cam.position.set(...camera.position);
  cam.lookAt(new THREE.Vector3(...camera.target));
  const [ox, oy] = viewOffset(width, height, [0, 0], camera.shift);
  cam.setViewOffset(width, height, ox, oy, width, height);
  cam.updateMatrixWorld(true);
  const p = new THREE.Vector3(...point).project(cam);
  return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
}

describe('the lens shift', () => {
  it('leaves a sample where the sampler put it when there is no shift', () => {
    expect(viewOffset(1920, 1080, [0.25, -0.125])).toEqual([0.25, -0.125]);
    expect(viewOffset(1920, 1080, [0.25, -0.125], [0, 0])).toEqual([0.25, -0.125]);
    expect(viewOffset(390, 844, [0, 0])).toEqual([0, 0]);
  });

  it('moves the window against the shift, by shares of the frame', () => {
    expect(viewOffset(400, 800, [0, 0], [0.25, -0.5])).toEqual([-100, 400]);
    expect(viewOffset(400, 800, [0.5, 0.25], [0.25, -0.5])).toEqual([-99.5, 400.25]);
  });

  it('draws every point where the framing rule says it lands, on all five screens', () => {
    const windows: [number, number][] = [[1920, 1080], [1440, 900], [1194, 834], [834, 1194], [390, 844]];
    const shifted: string[] = [];
    for (const treeHeight of [1.8288, 2.286]) {
      for (const [width, height] of windows) {
        const { camera } = frameTree(width, height, treeHeight);
        if (camera.shift[0] !== 0 || camera.shift[1] !== 0) shifted.push(`${width} by ${height}, ${treeHeight} m`);
        for (const point of [[0, treeHeight, 0], [0, 0, 0], [0, 0, 1], [0.7, 1, 0.3], [-1, 0, 0], [1, 2.6, -0.4]] as const) {
          const drawn = drawnAt(camera, width, height, point);
          const said = placeInFrame(camera, width / height, point);
          expect(drawn.x).toBeCloseTo(said.x, 9);
          expect(drawn.y).toBeCloseTo(said.y, 9);
        }
      }
    }
    // The two upright screens carry a shift, so its sign and its size are held here and not only its absence.
    // Brief 8, ruling 1: the three screens beside a panel carry one too, the raise of the first view. Its sum for the
    // two trees, from the one eye at 1.03 m: 0.5 - 0.7 * (1.8288 + 0.34 - 1.03) / 1.8288 - 0.03 = 0.034 of the height
    // upward and, with 2.286, 0.019 downward; neither is 0. So every screen is counted for both trees.
    expect(shifted).toEqual([
      '1920 by 1080, 1.8288 m', '1440 by 900, 1.8288 m', '1194 by 834, 1.8288 m', '834 by 1194, 1.8288 m', '390 by 844, 1.8288 m',
      '1920 by 1080, 2.286 m', '1440 by 900, 2.286 m', '1194 by 834, 2.286 m', '834 by 1194, 2.286 m', '390 by 844, 2.286 m',
    ]);
  });

  it('moves the picture and bends nothing: a shift adds the same step to every point', () => {
    const base: FramedCamera = { position: [0.3, 1.2, 4], target: [0.3, 1.2, 0], fov: 50, aperture: 0, shift: [0, 0] };
    const moved: FramedCamera = { ...base, shift: [0.1, -0.2] };
    for (const point of [[0, 2, 0], [0.5, 0.1, 1], [-1.2, 1, -2]] as const) {
      const a = drawnAt(base, 390, 844, point);
      const b = drawnAt(moved, 390, 844, point);
      expect(b.x - a.x).toBeCloseTo(0.1, 9);
      expect(b.y - a.y).toBeCloseTo(-0.2, 9);
    }
  });
});
