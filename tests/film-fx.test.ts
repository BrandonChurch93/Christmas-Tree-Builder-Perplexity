// The light over the picture that no part draws yet (src/film/looks.ts, `fx`; cut/LIGHT-CUES.md): each cue's value on
// the timeline at every frame, as the approved Film Draft 02 has it. The numbers are read from the draft's own source
// and the values are worked out here again from the draft's words, with the plain Math of this test.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { BURST, filmLookAt } from '../src/film/looks';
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

  it('are not drawn yet: no scene reads the value, so the picture is as it was', () => {
    for (const file of ['blockout.ts', 'filmDriver.ts', 'photoPrint.ts', 'endCard.ts']) {
      expect(readFileSync(new URL(`../src/scenes/${file}`, import.meta.url), 'utf8'), file).not.toMatch(/\.fx\b/);
    }
  });
});
