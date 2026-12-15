// Decision (358): the closest view looking up, with the page's real units on. The brass star is seated low on the real
// fir's leader (topperSeat), its top 0.04 m over the tip of the 7.5 ft fir, so the middle of the room kept for the
// tallest topper stood 0.27 m over the star's middle and a wide window showed ceiling with the star cut at its foot.
// The view now looks at the middle of the star as drawn (lookTopOf). tests/view.test.ts holds the rule for the
// stand-ins; here it is held for what the page shows. The look is switched on before the scene's files are read.
import { afterAll, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import { lookAsked, setLook } from '../src/core/lookSettings';
import { setTrimLook } from '../src/world/trim/trimSettings';

const config = raw as unknown as Config;
const words = lookAsked(['all', 'boughs', 'size', 'whorl', 'lowseat', 'tuft']);

describe('the closest view looking up at the real star on the real fir', () => {
  afterAll(() => {
    for (const word of words) setLook(word, false);
    setTrimLook(null);
  });

  it('holds the star in the middle of a wide window and whole above a sheet, at both heights', async () => {
    for (const word of words) setLook(word, true);
    setTrimLook(true);
    const { TILT_MIN } = await import('../src/app/view');
    const { inFrame, viewCamera } = await import('../src/scenes/blockout');
    const { frameTree } = await import('../src/scenes/framing');
    const { firstView } = await import('../src/scenes/themes');
    const { treeOf } = await import('../src/scenes/trees');
    const { lookTopOf, photoWholeOf } = await import('../src/scenes/whole');
    const { topperBoxOf, topperIsReal } = await import('../src/world/trim/build');
    const { starOf } = await import('../src/world/trim/starShape');
    const design = firstView(config.catalogue, config.defaults, config.seed);
    expect(design.topper).toBe('Gold Star');
    expect(topperIsReal(design.topper)).toBe(true);
    const read: Record<string, number> = {};
    // Every size of the star the catalogue has, on both firs.
    for (const topperSize of config.catalogue.topperSizes) for (const heightFt of [7.5, 6]) {
      const on = { topper: design.topper, topperSize };
      const tree = treeOf('fraser', heightFt, config.seed);
      const box = topperBoxOf(tree, on.topper, on.topperSize);
      const star = starOf(on.topperSize);
      // The star is seated on the fir's own seat, under the tip of the leader (a Small one ends under it): its five points' middle.
      const centre = box.bottom - star.sleeveFoot + star.centre;
      expect(box.bottom).toBeLessThan(tree.height);
      const top = lookTopOf(tree, on);
      const whole = photoWholeOf(tree, on, { base: design.base, gifts: design.gifts }, config.seed);
      for (const [width, height] of [[1440, 900], [1600, 900], [390, 844], [834, 1194]] as const) {
        const framed = frameTree(width, height, tree.height, undefined, whole);
        const free = framed.free;
        const at = (camera: typeof framed.camera, p: readonly [number, number, number]): { x: number; y: number } => {
          const q = inFrame(camera, width / height, p);
          return { x: q.x + camera.shift[0], y: (q.y + camera.shift[1] - free.top) / (free.bottom - free.top) };
        };
        const c = viewCamera(tree.height, { tilt: TILT_MIN, closer: 1 }, { width, height }, null, whole, undefined, top);
        const before = viewCamera(tree.height, { tilt: TILT_MIN, closer: 1 }, { width, height }, null, whole);
        if (topperSize === design.topperSize) read[`${heightFt} ft ${width}x${height}`] = at(c, [0, centre, 0]).y;
        // As it was: looking at the middle of the tallest topper's room, the first view's star stood with its middle past 0.8 down the free part.
        if (topperSize === design.topperSize) expect(at(before, [0, centre, 0]).y).toBeGreaterThan(0.8);
        if (framed.layout !== 'sheet') {
          expect(at(c, [0, centre, 0]).y).toBeGreaterThan(0.4);
          expect(at(c, [0, centre, 0]).y).toBeLessThan(0.6);
        }
        // Whole in the free part in every window: its top tip, the foot of its sleeve and its two side tips.
        expect(at(c, [0, box.top, 0]).y).toBeGreaterThan(0);
        expect(at(c, [0, box.bottom, 0]).y).toBeLessThan(1);
        for (const side of [-1, 1]) {
          const x = at(c, [(side * box.width) / 2, centre, 0]).x;
          expect(x).toBeGreaterThan(free.left);
          expect(x).toBeLessThan(free.right);
        }
      }
    }
    // Eight numbers, as the measure of (358) asked them: two heights by four windows.
    expect(Object.keys(read)).toHaveLength(8);
  });
});
