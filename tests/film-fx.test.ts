// The light over the picture that no part draws yet (src/film/looks.ts, `fx`; cut/LIGHT-CUES.md): each cue's value on
// the timeline at every frame, as the approved Film Draft 02 has it. The numbers are read from the draft's own source
// and the values are worked out here again from the draft's words, with the plain Math of this test.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { BURST, STAR_RAYS, filmLookAt } from '../src/film/looks';
import { buildTimeline } from '../src/film/timeline';

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const fps = config.film.fps;
const beat = 60 / tl.grid.bpm;
const shot = (code: string) => tl.shots.find((s) => s.code === code)!;
const lookAt = (f: number) => filmLookAt(tl, f / fps, config);
const draft = readFileSync(new URL('../references/drafts/film-draft-02/src/film.js', import.meta.url), 'utf8');
const draftPlan = JSON.parse(readFileSync(new URL('../references/drafts/film-draft-02/shots.json', import.meta.url), 'utf8')) as { beat_s: number };
/** The draft's line of a shot: from its `case` to the next. */
const draftCase = (code: string): string => {
  const from = draft.indexOf(`case '${code}':`);
  return draft.slice(from, draft.indexOf("case 'S", from + 10));
};

describe('the rays out of the tree on the drop (S11)', () => {
  const s11 = shot('S11');

  it('have the approved draft\'s own numbers, read from its source', () => {
    const line = draftCase('S11');
    expect(line).toContain(`burst: { a: ${BURST.strength} * Math.exp(-lt * ${BURST.rate}) + ${BURST.pulse} * pu, rot: ${BURST.turn} + lt * ${BURST.turnRate} }`);
    expect(line).toContain(`pu = bi === 0 ? 0 : (bi % 2 === 0 ? ${BURST.strong} : ${BURST.weak}) * Math.exp(-(lt - bi * BEAT) * ${BURST.pulseRate})`);
    expect(line).toContain('bi = Math.floor(lt / BEAT + 1e-6)');
    // The draft's beat is the cut's: its plan gives the beat in seconds, and the cut's grid gives the same.
    expect(draft).toContain('BEAT = PLAN.beat_s');
    expect(draftPlan.beat_s).toBe(beat);
  });

  it('have a value at every frame of the film: the draft\'s on every frame of S11, nothing on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      expect(Number.isFinite(fx.burst) && Number.isFinite(fx.burstTurn), `frame ${f}`).toBe(true);
      if (f >= s11.startFrame && f < s11.endFrame) {
        // The draft's own sum, word for word, at the seconds into the shot.
        const lt = (f - s11.startFrame) / fps;
        const bi = Math.floor(lt / beat + 1e-6);
        const pu = bi === 0 ? 0 : (bi % 2 === 0 ? 0.55 : 0.26) * Math.exp(-(lt - bi * beat) * 7);
        expect(fx.burst, `frame ${f}`).toBeCloseTo(0.6 * Math.exp(-lt * 2.3) + 0.14 * pu, 12);
        expect(fx.burstTurn, `frame ${f}`).toBeCloseTo(0.2 + lt * 0.1, 12);
      } else {
        expect(fx.burst, `frame ${f}`).toBe(0);
        expect(fx.burstTurn, `frame ${f}`).toBe(0);
      }
    }
  });

  it('are strongest on the drop, and pulse on every beat after it: strongly where a cue lands, weakly between two cues', () => {
    // On the drop itself: the whole strength and no pulse yet.
    expect(lookAt(s11.startFrame).fx.burst).toBeCloseTo(0.6, 12);
    for (let f = s11.startFrame + 1; f < s11.endFrame; f += 1) expect(lookAt(f).fx.burst, `frame ${f}`).toBeLessThan(0.6);
    // The strong beats of the draft (every second beat) are the beats the cut's cues land on.
    const cueFrames = s11.cues.map((c) => c.frame);
    const perBeat = beat * fps;
    expect(cueFrames).toEqual([0, 2, 4, 6].map((b) => s11.startFrame + b * perBeat));
    const beats = Math.round(s11.frames / perBeat);
    expect(beats).toBe(8);
    for (let b = 1; b < beats; b += 1) {
      const f = s11.startFrame + b * perBeat;
      const dying = 0.6 * Math.exp(-(b * beat) * 2.3);
      // On the beat's own frame the pulse has its whole height: 0.14 of 0.55 on a cue, 0.14 of 0.26 between.
      expect(lookAt(f).fx.burst - dying, `beat ${b}`).toBeCloseTo(0.14 * (cueFrames.includes(f) ? 0.55 : 0.26), 12);
      // And the frame before it the rays are weaker: the pulse is a step up.
      expect(lookAt(f).fx.burst, `beat ${b}`).toBeGreaterThan(lookAt(f - 1).fx.burst);
    }
    // The rays turn on steadily through the shot, never back.
    for (let f = s11.startFrame + 1; f < s11.endFrame; f += 1) expect(lookAt(f).fx.burstTurn - lookAt(f - 1).fx.burstTurn, `frame ${f}`).toBeCloseTo(0.1 / fps, 12);
  });

});

describe('the star\'s rays and its streak across the lens (S09)', () => {
  const s09 = shot('S09');
  /** The draft's `tb`: the seconds of a bar and a beat of the grid, both counted from 1. */
  const tb = (bar: number, b = 1): number => ((bar - 1) * 4 + (b - 1)) * beat;
  /** The draft's `smooth` (its util.js): 3u² − 2u³ of u held between 0 and 1. */
  const smooth = (u: number): number => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };

  it('have the approved draft\'s own numbers, read from its source', () => {
    expect(draft).toContain('const tb = (bar, beat = 1) => ((bar - 1) * 4 + (beat - 1)) * BEAT;');
    expect(draft).toContain(`const tau = t - tb(14, 3); st.starY`);
    expect(draft).toContain(`st.starLit = tau < 0 ? 0 : smooth(tau / ${STAR_RAYS.rise}); st.starBurst = tau < 0 ? 0 : ${STAR_RAYS.burst} * Math.exp(-${STAR_RAYS.burstRate} * tau);`);
    expect(draftCase('S09')).toContain(`st.fx = { star: ${STAR_RAYS.strength} };`);
    // The drawing the values are for: the strength is the star's light times the shot's own measure, and the rays turn.
    expect(draft).toContain('b = st.starBurst || 0, a = st.starLit * fx.star');
    expect(draft).toContain(`${STAR_RAYS.turn} + t * ${STAR_RAYS.turnRate}`);
    expect(readFileSync(new URL('../references/drafts/film-draft-02/src/util.js', import.meta.url), 'utf8')).toContain('export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };');
    // The draft's moment the star lights, bar 14 beat 3, is the cut's cue: 13 bars and 2 beats in, 54 beats, 27 s.
    expect(tb(14, 3)).toBe(27);
    expect(s09.cues[1]!.do).toMatch(/^Star seats and lights/);
    expect(s09.cues[1]!.frame / fps).toBe(tb(14, 3));
  });

  it('have a value at every frame of the film: the draft\'s from the frame the star seats to the end of S09, nothing on every other', () => {
    const lit = s09.cues[1]!.frame;
    expect(lit).toBeGreaterThan(s09.startFrame);
    expect(lit).toBeLessThan(s09.endFrame);
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      expect([fx.star, fx.starBurst, fx.starTurn].every(Number.isFinite), `frame ${f}`).toBe(true);
      if (f >= lit && f < s09.endFrame) {
        // The draft's own sums, word for word, at the film's seconds.
        const t = f / fps;
        const tau = t - tb(14, 3);
        expect(fx.star, `frame ${f}`).toBeCloseTo(smooth(tau / 0.1) * 1.5, 12);
        expect(fx.starBurst, `frame ${f}`).toBeCloseTo(1.5 * Math.exp(-5 * tau), 12);
        expect(fx.starTurn, `frame ${f}`).toBeCloseTo(0.26 + t * 0.22, 12);
      } else {
        expect([fx.star, fx.starBurst, fx.starTurn], `frame ${f}`).toEqual([0, 0, 0]);
      }
    }
  });

  it('come up as the star seats: the burst whole on that frame, the rays at their whole strength a tenth of a second on', () => {
    const lit = s09.cues[1]!.frame;
    // On the cue's own frame the rays have no strength yet and the burst is whole: 1.5.
    expect(lookAt(lit).fx.star).toBe(0);
    expect(lookAt(lit).fx.starBurst).toBeCloseTo(1.5, 12);
    // A tenth of a second is 3 frames at 30 a second: from then on the rays hold 1.5.
    expect(0.1 * fps).toBeCloseTo(3, 12);
    for (let f = lit + 1; f < lit + 3; f += 1) { expect(lookAt(f).fx.star).toBeGreaterThan(lookAt(f - 1).fx.star); expect(lookAt(f).fx.star).toBeLessThan(1.5); }
    for (let f = lit + 3; f < s09.endFrame; f += 1) expect(lookAt(f).fx.star, `frame ${f}`).toBeCloseTo(1.5, 12);
    // The burst only dies away, and the star is on the tree on every frame that has rays.
    for (let f = lit + 1; f < s09.endFrame; f += 1) expect(lookAt(f).fx.starBurst, `frame ${f}`).toBeLessThan(lookAt(f - 1).fx.starBurst);
    for (let f = s09.startFrame; f < s09.endFrame; f += 1) expect(lookAt(f).topper, `frame ${f}`).toBe(lookAt(f).fx.starBurst > 0);
  });
});

describe('the light over the picture', () => {
  it('is not drawn yet: no scene reads the values, so the picture is as it was', () => {
    for (const file of ['blockout.ts', 'filmDriver.ts', 'photoPrint.ts', 'endCard.ts']) {
      expect(readFileSync(new URL(`../src/scenes/${file}`, import.meta.url), 'utf8'), file).not.toMatch(/\.fx\b/);
    }
  });
});
