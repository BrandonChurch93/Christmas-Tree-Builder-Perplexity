// THE SOFT COPY, FINE (decisions (1072), points 3a and 4, and (1074), point 3, of Dec 17): the look word `softcopy`,
// ON WITHOUT BEING NAMED and outside the word all; -softcopy takes it off. Taken off, the glass's text and what is
// handed to it hold no line of it (the heads of tests/world-near-pits.test.ts and tests/world-cap-metal.test.ts stand
// with it off, to the byte). On, in a frame drawn whole where a square of the soft copy of the finish Mercury stands
// wide, the soft share is read as nine reads of a finer copy. It comes in by a ramp, with no step inside a shot,
// and it is nothing at 540 lines, where the look was approved and the pins are taken.
import { afterEach, describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { lookAsked } from '../src/core/lookSettings';
import { createFilmDriver, filmSubjects } from '../src/scenes/filmDriver';
import { BALL_FAMILY, filmBalls } from '../src/scenes/filmDriver';
import { OWN_PICTURE_FACES } from '../src/film/looks';
import { ownFaceShare } from '../src/film/lens';
import { buildTimeline } from '../src/film/timeline';
import { treeOf } from '../src/scenes/trees';
import { ballFragment, softCopyRead } from '../src/world/ornaments/balls';
import { ornamentSettings, setSoftCopyLook, softCopy, softCopyFromAddress, softCopyOn } from '../src/world/ornaments/ornamentSettings';
import { ornamentCentre, ornamentWidth } from '../src/world/ornaments/standin';

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const fps = config.film.fps;
const driver = createFilmDriver(config, tl);
const COPY = ornamentSettings.mercury.milk.copy;

afterEach(() => { setSoftCopyLook(null); });

/** S10's ball and, for each of its frames, how far the lens stands from its middle and the lens's upright measure. */
function s10(): { radius: number; frames: { f: number; far: number; cot: number }[] } {
  const shot = tl.shots.find((s) => s.code === 'S10')!;
  const fr = driver(shot.startFrame / fps);
  const subjects = filmSubjects(fr.design, config);
  const first = fr.design.ornaments.find((o) => o.at === subjects.ornamentAt) ?? null;
  const tree = treeOf(fr.design.species, fr.design.heightFt, config.seed);
  const ball = filmBalls(fr.design, config.catalogue, first).find((o) => ornamentCentre(tree, { at: o.at, family: BALL_FAMILY, size: o.size }).every((v, k) => v === subjects.ball[k]))!;
  const frames = [];
  for (let f = shot.startFrame; f < shot.endFrame; f += 1) {
    const c = driver(f / fps).camera;
    frames.push({ f, far: Math.hypot(c.position[0] - subjects.ball[0], c.position[1] - subjects.ball[1], c.position[2] - subjects.ball[2]), cot: 1 / Math.tan((c.fov * Math.PI) / 360) });
  }
  return { radius: ornamentWidth(ball.size) / 2, frames };
}

describe('the fine soft copy stands under the word softcopy', () => {
  it('is on without being named and under the word all, off by -softcopy, and a hand sets it and hands it back', () => {
    expect(softCopyOn()).toBe(true);
    expect(['', '?look=all', '?look=softcopy', '?look=all,-nearpits', '?look=-softcop'].map(softCopyFromAddress)).toEqual([true, true, true, true, true]);
    expect(['?look=-softcopy', '?look=all,-softcopy', '?look=all, -softcopy ,twigbrown'].map(softCopyFromAddress)).toEqual([false, false, false]);
    setSoftCopyLook(false);
    expect(softCopyOn()).toBe(false);
    setSoftCopyLook(null);
    expect(softCopyOn()).toBe(true);
    // The look's own list does not know the word: it switches no part of the look on or off.
    expect(lookAsked(['all', 'softcopy'])).toEqual(lookAsked(['all']));
    expect(lookAsked(['all', '-softcopy'])).toEqual(lookAsked(['all']));
  });

  it('writes no line into the glass when it is taken off, and when on only its own lines', () => {
    setSoftCopyLook(false);
    const off = ballFragment();
    expect(off).not.toContain('uSoftFine');
    expect(off).not.toContain('softRoom');
    setSoftCopyLook(true);
    const on = ballFragment();
    expect(on).toContain('uniform vec2 uSoftFine;');
    // Taken out again, line by line, the text is the one without the word.
    const own = on.split('\n').filter((l) => !off.split('\n').includes(l));
    expect(own.every((l) => /uSoftFine|softRoom|textureLod\(tRoom, way|apart|The word softcopy|Nine reads|aside of each other|^\s*vec3 (side|up|a|b) =|^\s*return sum \/ 16\.0;$/.test(l)), own.join('\n')).toBe(true);
    // The soft share is still read once where the nine are not asked: the read of before stands in the text.
    expect(on).toContain('if (old) seen = mix(seen, dim, uOldMilk.x);');
    expect(on).toContain('if (old && uOwn > 0.5 && uSoftFine.x > 0.0) dim = mix(dim, softRoom(');
  });

  it('measures a square of the soft copy in pixels as the film measures a face, and eases between its two widths', () => {
    // The measure is ownFaceShare's: a face of 1024, halved 3 times, a lens 0.31 m from a 90 mm ball, 19.16 degrees.
    const cot = 1 / Math.tan((19.16 * Math.PI) / 360);
    const at = (lines: number) => softCopyRead(0.31, 0.045, cot, lines, 1024, 3);
    expect(at(2160).px).toBeCloseTo(8 / (1024 * ownFaceShare(0.31, 0.045, 19.16, 2160)), 9);
    expect(at(2160).px).toBeCloseTo(7.82, 2);
    expect(at(540).px).toBeCloseTo(1.96, 2);
    expect([at(540).share, at(2160).share]).toEqual([0, 1]);
    // No step: under the lower width nothing, over the upper all, evenly eased between, never falling.
    let last = 0;
    for (let lines = 300; lines <= 2400; lines += 1) {
      const r = at(lines);
      expect(r.share).toBeGreaterThanOrEqual(last);
      expect(r.share - last).toBeLessThan(0.01);
      if (r.px <= softCopy.from) expect(r.share).toBe(0);
      if (r.px >= softCopy.to) expect(r.share).toBe(1);
      last = r.share;
    }
    // The nine reads lie softCopy.apart squares of the copy halved once less apart: 1.2 * 2 * 4 / 1024 of a length one.
    expect(at(2160).apart).toBeCloseTo((softCopy.apart * 8) / 1024, 12);
    expect(softCopy.from).toBeLessThan(softCopy.to);
  });

  it('is nothing on every frame of S10 at 540 lines, and comes in by a ramp along its push at 2160 lines', () => {
    const { radius, frames } = s10();
    const faces = OWN_PICTURE_FACES.S10!;
    // At the preview tier's size, where the look was approved and the pins are taken: no frame reads the nine.
    for (const { f, far, cot } of frames) expect(softCopyRead(far, radius, cot, config.formats.preview.height, faces, COPY).share, `frame ${f}`).toBe(0);
    // At 2160 lines: where the ramp begins and ends, and that no frame differs from its neighbour by a switch.
    const shares = frames.map(({ far, cot }) => softCopyRead(far, radius, cot, 2160, faces, COPY).share);
    const begins = frames[shares.findIndex((s) => s > 0)]!.f;
    const whole = frames[shares.findIndex((s) => s === 1)]!.f;
    let most = 0;
    for (let i = 1; i < shares.length; i += 1) most = Math.max(most, Math.abs(shares[i]! - shares[i - 1]!));
    expect([begins, whole]).toEqual(RAMP_2160);
    expect(most).toBeLessThan(0.2);
    expect(shares[shares.length - 1]).toBe(1);
    expect(softCopyRead(frames.find((x) => x.f === 942)!.far, radius, frames[0]!.cot, 2160, faces, COPY).px).toBeCloseTo(7.83, 1);
  });
});

/** S10 at 2160 lines: the first frame that reads any of the nine, and the first that reads them alone (of 2040). */
const RAMP_2160 = [848, 871];
