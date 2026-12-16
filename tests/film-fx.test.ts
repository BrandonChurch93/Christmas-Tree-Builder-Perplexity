// The light over the picture that no part draws yet, but for the burst of the star's own light (src/film/looks.ts, `fx`; cut/LIGHT-CUES.md): each cue's value on
// the timeline at every frame, as the approved Film Draft 02 has it. The numbers are read from the draft's own source
// and the values are worked out here again from the draft's words, with the plain Math of this test.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { ALUMINUM_SWAP, AURA, FADES, BOOST, BREATH, BURST, DUST, FIRE_FLARE, FLASHES, BALL_GLINT, BULB_STAR, FOIL_MACRO, GLINTS, HAZE, HEADS, LEAKS, GLOW, RISER, SHAFTS, SNOW_SPARKLE, SPILL, STOVE, STREAK, LAMPS_DOWN, POPS, STAR_LATER, STAR_PULSE, STAR_RAYS, STUDIO_WIDE, SWEEP, WHEEL, WIPE, FIRE, S12_TWINKLE, TWINKLE, SPARK, WAVE, HALO, ORN_DIM, WHEEL_AMB, SILVER, BULB_POP, SWAP, filmLookAt } from '../src/film/looks';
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

/** The second the photo is taken: the draft's `SNAP`, 3 s into S20 (film.js line 262). */
const snap = shot('S20').startFrame / fps + 3.0;
/**
 * The shot and the film's second the draft asks its state at, for a frame: its own, and from the photo on S20 at
 * the photo's second, to the film's end (film.js, `tg = SNAP` in `frame`).
 */
const drawn = (f: number): { code: string; t: number } => (f / fps >= snap ? { code: 'S20', t: snap } : { code: lookAt(f).shot, t: f / fps });

describe('the star\'s rays and its streak across the lens (S09)', () => {
  const s09 = shot('S09');
  /** The draft's `tb`: the seconds of a bar and a beat of the grid, both counted from 1. */
  const tb = (bar: number, b = 1): number => ((bar - 1) * 4 + (b - 1)) * beat;
  /** The draft's `smooth` (its util.js): 3u² − 2u³ of u held between 0 and 1. */
  const smooth = (u: number): number => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };
  // The draft's own helpers and sums for the later shots, word for word (film.js line 58, 60 and the cases named).
  const hit = (x: number, x0: number, k: number): number => (x < x0 - 1e-9 ? 0 : Math.exp(-(x - x0) * k));
  const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
  const breath = (t: number): number => 1 + 0.16 * Math.cos((Math.PI * 2 * (t - tb(30, 3))) / 2) * smooth((t - tb(29, 3)) / 1.5);
  /** The strength of the star's rays on a later shot, by the seconds into the shot and the film's seconds. */
  const later: Record<string, (lt: number, t: number) => number> = {
    S11: (lt) => { const bi = Math.floor(lt / beat + 1e-6), pu = bi === 0 ? 0 : (bi % 2 === 0 ? 0.55 : 0.26) * Math.exp(-(lt - bi * beat) * 7), d0 = Math.exp(-lt * 3.5); return 1 + 1.2 * d0 + pu; },
    S12: (lt) => { const pk = Math.exp(-((lt / beat + 1e-6) % 1) * beat * 7); return 1.1 + 0.4 * pk; },
    S13: (lt) => { const i = Math.min(3, Math.floor(lt)), k = lt - i, kk = Math.exp(-k * 6); return 0.8 + 0.8 * kk; },
    S14: () => 0.8,
    S15: () => 1,
    S17: (lt) => { const kk = hit(lt, 0.2, 4); return 1 + 0.6 * kk; },
    S19: (lt, t) => { const lamp = 1 - 0.97 * smooth(lt / 1.3), D = 1 - lamp, br = breath(t); return lerp(0.8, 1.5, D) * br; },
    S20: (_lt, t) => { const br = breath(t); return 1.5 * br; },
  };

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

  it('have the approved draft\'s own numbers on the later shots, read from its source', () => {
    const L = STAR_LATER;
    expect(draftCase('S11')).toContain(`d0 = Math.exp(-lt * ${L.s11DropRate});`);
    expect(draftCase('S11')).toContain(`star: ${L.s11} + ${L.s11Drop} * d0 + pu, fire: 1.1, glints: 0.7 };`);
    expect(draftCase('S12')).toContain(`pk = Math.exp(-((lt / BEAT + 1e-6) % 1) * BEAT * ${L.s12BeatRate});`);
    expect(draftCase('S12')).toContain(`st.fx = { star: ${L.s12} + ${L.s12Beat} * pk, fire: 1.3, glints: 1 };`);
    expect(draftCase('S13')).toContain(`const i = Math.min(3, Math.floor(lt)), k = lt - i, TH = ['classic', 'winter', 'rustic', 'retro'], kk = Math.exp(-k * ${L.s13ThemeRate});`);
    expect(draftCase('S13')).toContain(`star: ${L.s13} + ${L.s13Theme} * kk, fire: 0.5 };`);
    expect(draftCase('S14')).toContain(`star: ${L.s14}, fire: 0.5 };`);
    expect(draftCase('S15')).toContain(`star: ${STUDIO_WIDE.star}, wheelFlare: 1 };`);
    expect(draftCase('S17')).toContain(`const kk = hit(lt, ${L.s17After}, ${L.s17Rate});`);
    expect(draftCase('S17')).toContain(`st.fx = { star: ${L.s17} + ${L.s17Hit} * kk, stove: 0.8, glints: 0.6 };`);
    expect(draftCase('S19')).toContain(`st.lamp = 1 - ${LAMPS_DOWN.depth} * smooth(lt / ${LAMPS_DOWN.seconds});`);
    expect(draftCase('S19')).toContain('const D = 1 - st.lamp, br = breath(t);');
    expect(draftCase('S19')).toContain(`st.fx = { star: lerp(${L.s19From}, ${L.s19To}, D) * br,`);
    expect(draftCase('S20')).toContain('const br = breath(t);');
    expect(draftCase('S20')).toContain(`st.fx = { star: ${L.s20} * br, fire: 1.3 };`);
    expect(draft).toContain(`const breath = (t) => 1 + ${BREATH.depth} * Math.cos(TAU * (t - tb(${BREATH.fullBar}, ${BREATH.fullBeat})) / ${BREATH.seconds}) * smooth((t - tb(${BREATH.fromBar}, ${BREATH.fromBeat})) / ${BREATH.ease});`);
    expect(draft).toContain('const TAU = Math.PI * 2;');
    // No other shot of the draft has the star's rays: its word `star:` stands in these cases and in S09's alone.
    const withStar = [...draft.matchAll(/case '(S\d\d)':/g)].map((m) => m[1]!).filter((code) => /\bstar: /.test(draftCase(code)));
    expect(withStar).toEqual(['S09', ...Object.keys(later)]);
    // The draft's shots start where the cut's do: every later shot on the same second.
    const plan = JSON.parse(readFileSync(new URL('../references/drafts/film-draft-02/shots.json', import.meta.url), 'utf8')) as { shots: { code: string; t0: number; t1: number }[] };
    for (const code of Object.keys(later)) {
      const theirs = plan.shots.find((x) => x.code === code)!;
      expect([shot(code).startFrame / fps, shot(code).endFrame / fps], code).toEqual([theirs.t0, theirs.t1]);
    }
  });

  it('have a value at every frame of the film: the draft\'s from the frame the star seats to the end of S09 and on every frame of the later shots the draft gives them, nothing on every other', () => {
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
      } else if (later[drawn(f).code]) {
        // A later shot has the same rays at the draft's own strength for it: the star seated seconds before, so
        // its light is whole (smooth of more than 1 is 1) and its burst, 1.5 exp(-5 tau), is next to nothing.
        // From the photo on the draft holds its state at the photo's second (`drawn`), and the rays with it.
        const { code, t } = drawn(f);
        const tau = t - tb(14, 3);
        expect(tau, `frame ${f}`).toBeGreaterThanOrEqual(5);
        expect(fx.star, `frame ${f}`).toBeCloseTo(later[code]!((f - shot(code).startFrame) / fps, t), 12);
        expect(fx.starBurst, `frame ${f}`).toBeCloseTo(1.5 * Math.exp(-5 * tau), 12);
        expect(fx.starBurst, `frame ${f}`).toBeLessThan(1e-10);
        expect(fx.starTurn, `frame ${f}`).toBeCloseTo(0.26 + t * 0.22, 12);
        if (code === 'S15') {
          // S15's own three lines stand as they stood before the other shots came in: the star seated 21 s
          // before (48 s less 27 s), its rays are 1 to the last bit, and 1.5 exp(-105) is under 1e-40.
          expect(tau, `frame ${f}`).toBeGreaterThanOrEqual(21);
          expect(fx.star, `frame ${f}`).toBe(1);
          expect(fx.starBurst, `frame ${f}`).toBeLessThan(1e-40);
        }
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
    // The burst only dies away. The star is drawn on every frame of the shot, coming down before it seats (the
    // lead's ruling of Dec 12, 12:48 PM MT), and its own glow is on on the frames that have the burst and no other.
    for (let f = lit + 1; f < s09.endFrame; f += 1) expect(lookAt(f).fx.starBurst, `frame ${f}`).toBeLessThan(lookAt(f - 1).fx.starBurst);
    for (let f = s09.startFrame; f < s09.endFrame; f += 1) {
      expect(lookAt(f).topper, `frame ${f}`).toBe(true);
      expect(lookAt(f).topperGlow, `frame ${f}`).toBe(lookAt(f).fx.starBurst > 0);
      expect(lookAt(f).fx.starBurst > 0, `frame ${f}`).toBe(f >= lit);
    }
  });
});

describe('the sparkle an ornament lands with (S07)', () => {
  const s07 = shot('S07');
  // When the groups land, by the cut: one an eighth from the first cue to the second, one a sixteenth from the second
  // to the third, and the last on the third (the Do lines of the three cues). In seconds of the film.
  const [c0, c1, c2] = s07.cues.map((c) => c.frame / fps) as [number, number, number];
  const landings = [
    ...Array.from({ length: Math.round((c1 - c0) / (beat / 2)) }, (_, k) => c0 + (k * beat) / 2),
    ...Array.from({ length: Math.round((c2 - c1) / (beat / 4)) }, (_, k) => c1 + (k * beat) / 4),
    c2,
  ];

  it('has the approved draft\'s own numbers, read from its source', () => {
    expect(draftCase('S07')).toContain(`st.fx = { pops: ${POPS.share}, fire: 0.5 };`);
    expect(draft).toContain(`if (fx.pops && tau < ${POPS.seconds}) { if (o.rnd < fx.pops) { const e = 1 - tau / ${POPS.seconds};`);
    // The draft lands its ornaments on the same grid: eighths (0.25 s) from bar 11, sixteenths (0.125 s) from bar 12.
    expect(draft).toContain('const T11 = tb(11), T12 = tb(12)');
    expect(draft).toContain('const ornAppear = (o) => o.order < 24 ? T11 + Math.floor(o.order / 3) * 0.25 : T12 + Math.floor((o.order - 24) * 16 / 86) * 0.125;');
    // Bars 11 and 12 start 40 and 44 beats in: 20 s and 22 s, the cut's first two cues.
    expect([c0, c1]).toEqual([(11 - 1) * 4 * beat, (12 - 1) * 4 * beat]);
    expect([beat / 2, beat / 4]).toEqual([0.25, 0.125]);
    expect(s07.cues.map((c) => c.do)).toEqual(['Ornaments start popping on, one group per eighth', 'Pops double to sixteenths', 'Last ornaments land']);
    // 8 groups an eighth apart, 14 a sixteenth apart, and the last: 23 landings, from 20 s to the third cue. That
    // cue is written at 23.75 s, which is frame 712.5: the timeline gives it frame 712, and the last group lands there.
    expect(landings.length).toBe(8 + 14 + 1);
    expect(23.75 * fps).toBe(712.5);
    expect(s07.cues[2]!.frame).toBe(712);
    expect([landings[0], landings[landings.length - 1]]).toEqual([20, 712 / fps]);
  });

  it('has a value at every frame of the film: the draft\'s line from the last landing on every frame of S07, nothing on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      expect(Number.isFinite(fx.pops) && Number.isFinite(fx.pop), `frame ${f}`).toBe(true);
      if (f >= s07.startFrame && f < s07.endFrame) {
        const t = f / fps;
        // The draft's `tau` for the ornaments that landed last, and its line: 1 - tau / 0.36, nothing after 0.36 s.
        const tau = t - Math.max(...landings.filter((at) => at <= t + 1e-9));
        expect(fx.pops, `frame ${f}`).toBe(1);
        expect(fx.pop, `frame ${f}`).toBeCloseTo(tau < 0.36 ? 1 - tau / 0.36 : 0, 9);
      } else {
        expect([fx.pops, fx.pop], `frame ${f}`).toEqual([0, 0]);
      }
    }
  });

  it('sparkles whole on the frame a group lands, and a new group lands as often as the tree gains ornaments', () => {
    // A landing that falls on a whole frame: the sparkle is 1 there. (An eighth is 7.5 frames, so every second one does.)
    const whole = landings.filter((at) => Number.isInteger(Math.round(at * fps * 1e6) / 1e6));
    expect(whole.length).toBeGreaterThan(4);
    for (const at of whole) expect(lookAt(Math.round(at * fps)).fx.pop, `${at} s`).toBeCloseTo(1, 9);
    // Between two frames the sparkle rises only when a group has landed, and then the tree shows more ornaments.
    for (let f = s07.startFrame + 1; f < s07.endFrame; f += 1) {
      const landed = landings.some((at) => at > (f - 1) / fps + 1e-9 && at <= f / fps + 1e-9);
      expect(lookAt(f).fx.pop > lookAt(f - 1).fx.pop, `frame ${f}`).toBe(landed);
      expect(lookAt(f).ornaments > lookAt(f - 1).ornaments, `frame ${f}`).toBe(landed);
    }
    // After the last landing nothing lands: the sparkle falls for 0.36 s, which is past the shot's last frame.
    const last = Math.round(landings[landings.length - 1]! * fps);
    expect(last).toBe(s07.cues[2]!.frame);
    for (let f = last + 1; f < s07.endFrame; f += 1) expect(lookAt(f).fx.pop).toBeLessThan(lookAt(f - 1).fx.pop);
    expect((s07.endFrame - last) / fps).toBeLessThan(0.36);
  });
});

describe('the band of light that wipes across the tree on a new theme (S13)', () => {
  const s13 = shot('S13');

  it('has the approved draft\'s own numbers, read from its source', () => {
    const line = draftCase('S13');
    expect(line).toContain('const i = Math.min(3, Math.floor(lt)), k = lt - i,');
    expect(line).toContain(`wipe: i > 0 ? { u: k / ${WIPE.seconds}, a: ${WIPE.strength} } : null`);
    // The drawing the values are for: the band stands u of the way from the tree's left to its right, as strong as a sin(pi u).
    expect(draft).toContain('if (fx.wipe) { const u = clamp(fx.wipe.u); if (u < 1) {');
    expect(draft).toContain('band(g, lerp(bl.x - 60, br.x + 60, u), (top.y + bl.y) / 2, 0.3, 80, col, fx.wipe.a * Math.sin(Math.PI * u));');
    // The draft changes the theme every whole second of the shot: the cut's four cues, a second (30 frames) apart.
    expect(s13.cues.map((c) => c.frame)).toEqual([0, 1, 2, 3].map((i) => s13.startFrame + i * fps));
    expect(s13.frames).toBe(4 * fps);
  });

  it('has a value at every frame of the film: the draft\'s on the first 0.45 s of each theme after the first, nothing on every other frame', () => {
    let frames = 0;
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      expect(Number.isFinite(fx.wipe) && Number.isFinite(fx.wipeAt), `frame ${f}`).toBe(true);
      // The draft's own sum, word for word, at the seconds into the shot.
      const lt = (f - s13.startFrame) / fps;
      const i = Math.min(3, Math.floor(lt));
      const u = (lt - i) / 0.45;
      if (f >= s13.startFrame && f < s13.endFrame && i > 0 && u < 1) {
        frames += 1;
        expect(fx.wipeAt, `frame ${f}`).toBeCloseTo(u, 12);
        expect(fx.wipe, `frame ${f}`).toBeCloseTo(0.26 * Math.sin(Math.PI * u), 12);
      } else {
        expect([fx.wipe, fx.wipeAt], `frame ${f}`).toEqual([0, 0]);
      }
    }
    // 0.45 s is 13.5 frames: the frames 0 to 13 after each of the three later cues, 14 a theme.
    expect(0.45 * fps).toBe(13.5);
    expect(frames).toBe(3 * 14);
  });

  it('crosses the tree once on each theme after the first, from its left to its right, strongest in the middle', () => {
    // The first theme is on the tree as the shot opens: no band.
    for (let f = s13.startFrame; f < s13.cues[1]!.frame; f += 1) expect(lookAt(f).fx.wipe, `frame ${f}`).toBe(0);
    for (const cue of s13.cues.slice(1)) {
      // On the cue's own frame the band stands at the left with no strength; it then moves right, frame by frame.
      expect([lookAt(cue.frame).fx.wipe, lookAt(cue.frame).fx.wipeAt]).toEqual([0, 0]);
      for (let f = cue.frame + 1; f <= cue.frame + 13; f += 1) {
        expect(lookAt(f).fx.wipeAt, `frame ${f}`).toBeGreaterThan(lookAt(f - 1).fx.wipeAt);
        expect(lookAt(f).fx.wipeAt, `frame ${f}`).toBeLessThan(1);
        expect(lookAt(f).fx.wipe, `frame ${f}`).toBeGreaterThan(0);
      }
      // Half way is 6.75 frames in: frame 7 is the nearest and the strongest, within a hundredth of 0.26.
      const strongest = Math.max(...Array.from({ length: 14 }, (_, k) => lookAt(cue.frame + k).fx.wipe));
      expect(lookAt(cue.frame + 7).fx.wipe).toBe(strongest);
      expect(strongest).toBeLessThanOrEqual(0.26);
      expect(strongest).toBeGreaterThan(0.25);
      // And the theme on the tree changes on the same frame the band starts.
      expect(lookAt(cue.frame).theme).not.toBe(lookAt(cue.frame - 1).theme);
    }
  });
});

describe('the colour wheel, its beam, the foil and the star in the studio (S15)', () => {
  const s15 = shot('S15');
  const s16 = shot('S16');
  // The draft's own helpers, word for word (its util.js and film.js line 42, 51 and 58).
  const clamp = (x: number): number => Math.min(1, Math.max(0, x));
  const smooth = (x: number): number => { const u = clamp(x); return u * u * (3 - 2 * u); };
  const WH = [[1, 0.22, 0.16], [1, 0.68, 0.16], [0.2, 1, 0.38], [0.25, 0.42, 1]] as const;
  const wheelCol = (t: number): number[] => {
    const p = t / 0.5 + 1e-4, i = Math.floor(p), k = smooth(clamp((p - i - 0.72) / 0.28));
    return [0, 1, 2].map((c) => WH[i % 4]![c]! + (WH[(i + 1) % 4]![c]! - WH[i % 4]![c]!) * k);
  };
  const hit = (x: number, x0: number, k: number): number => (x < x0 - 1e-9 ? 0 : Math.exp(-(x - x0) * k));

  it('have the approved draft\'s own numbers, read from its source', () => {
    const line = draftCase('S15');
    expect(line).toContain(`st.beam = 1 + ${STUDIO_WIDE.beamFlare} * hit(lt, ${STUDIO_WIDE.beamAfter}, ${STUDIO_WIDE.beamRate}); st.fx = { foil: ${STUDIO_WIDE.foil}, star: ${STUDIO_WIDE.star}, wheelFlare: ${STUDIO_WIDE.wheelFlare} };`);
    expect(line).toContain('st.wheel = wheelCol(t);');
    expect(draft).toContain(`const WH = ${JSON.stringify(WHEEL.colours).replace(/,/g, ', ')};`);
    expect(draft).toContain(`function wheelCol(t) { const p = t / ${WHEEL.seconds} + 1e-4, i = Math.floor(p), k = smooth(clamp((p - i - ${WHEEL.hold}) / ${(1 - WHEEL.hold).toFixed(2)})); return mix3(WH[i % 4], WH[(i + 1) % 4], k); }`);
    expect(draft).toContain('const hit = (x, x0, k = 8) => x < x0 - 1e-9 ? 0 : Math.exp(-(x - x0) * k);');
    // The beam's standing strength is 1 in the draft, on every shot that does not say otherwise.
    expect(draft).toMatch(/aura: 0\.5, haze: 0\.5, beam: 1, bulbPop: 1, fx: \{\} \};/);
    // The draft's S15 is the cut's: 2 s from bar 25, and the cut's S15 starts 48 s in and runs 2 s.
    expect(s15.startFrame / fps).toBe((25 - 1) * 4 * beat);
    expect(s15.frames).toBe(2 * fps);
  });

  it('have a value at every frame of the film: the draft\'s on every frame of S15 and, for the wheel\'s colour and the foil, on the aluminum tree of S14; nothing on every other', () => {
    const s14 = shot('S14');
    // The draft's S14 gives the aluminum tree, its fourth, the wheel's colour and a foil of 1; the cut brings that
    // tree in on its fourth cue, 3 s into the shot, as the draft does (`i = Math.min(3, Math.floor(lt))`).
    expect(draftCase('S14')).toContain('if (i === 3) { st.master = 0; st.wheel = wheelCol(t);');
    expect(draftCase('S14')).toContain(`foil: i === ${ALUMINUM_SWAP.swap} ? ${ALUMINUM_SWAP.foil} : 0,`);
    expect(s14.cues[ALUMINUM_SWAP.swap]!.do).toBe('Aluminum 1965');
    expect(s14.cues[ALUMINUM_SWAP.swap]!.frame).toBe(s14.startFrame + 3 * fps);
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      expect([...fx.wheel, fx.beamFlare, fx.wheelFlare, fx.foil].every(Number.isFinite), `frame ${f}`).toBe(true);
      if (f >= s15.startFrame && f < s15.endFrame) {
        // The draft's own sums, word for word: the wheel by the film's seconds, the beam by the shot's.
        const t = f / fps;
        const lt = (f - s15.startFrame) / fps;
        const wheel = wheelCol(t);
        for (const c of [0, 1, 2]) expect(fx.wheel[c], `frame ${f}, colour ${c}`).toBeCloseTo(wheel[c]!, 12);
        expect(fx.beamFlare, `frame ${f}`).toBeCloseTo(1 + 0.9 * hit(lt, 0.2, 4) - 1, 12);
        expect(fx.wheelFlare, `frame ${f}`).toBe(1);
        expect(fx.foil, `frame ${f}`).toBe(1.4);
      } else if (f >= s14.startFrame + 3 * fps && f < s14.endFrame) {
        // The aluminum tree of S14, the draft's own sums: the wheel by the film's seconds, the foil at 1, and no
        // beam and no glow at the wheel, which is not in the living room.
        const wheel = wheelCol(f / fps);
        for (const c of [0, 1, 2]) expect(fx.wheel[c], `frame ${f}, colour ${c}`).toBeCloseTo(wheel[c]!, 12);
        expect(fx.foil, `frame ${f}`).toBe(1);
        expect([fx.beamFlare, fx.wheelFlare], `frame ${f}`).toEqual([0, 0]);
      } else {
        // The wheel turns on through S16, the shot after (its own lines are below); it is black on every other frame.
        if (f < s16.startFrame || f >= s16.endFrame) expect(fx.wheel, `frame ${f}`).toEqual([0, 0, 0]);
        expect([fx.beamFlare, fx.wheelFlare, fx.foil], `frame ${f}`).toEqual([0, 0, 0]);
      }
    }
  });

  it('flares the beam as the whip pan lands, a fifth of a second in, and lets it die away', () => {
    // A fifth of a second is 6 frames at 30 a second: nothing before it, 0.9 on it, less on every frame after.
    expect(0.2 * fps).toBeCloseTo(6, 12);
    for (let f = s15.startFrame; f < s15.startFrame + 6; f += 1) expect(lookAt(f).fx.beamFlare, `frame ${f}`).toBe(0);
    expect(lookAt(s15.startFrame + 6).fx.beamFlare).toBeCloseTo(0.9, 9);
    for (let f = s15.startFrame + 7; f < s15.endFrame; f += 1) expect(lookAt(f).fx.beamFlare, `frame ${f}`).toBeLessThan(lookAt(f - 1).fx.beamFlare);
    // At the shot's last frame, 1.8 s less a frame after the flare: 0.9 exp(-4 (59 - 6) / 30), under a thousandth.
    expect(lookAt(s15.endFrame - 1).fx.beamFlare).toBeCloseTo(0.9 * Math.exp((-4 * 53) / 30), 12);
    expect(lookAt(s15.endFrame - 1).fx.beamFlare).toBeLessThan(0.001);
  });

  it('turns the wheel through its four colours, half a second each: red, amber, green, blue', () => {
    // S15 starts 48 s in, a whole number of half seconds: 96 of them, and 96 is 0 round four, so the wheel is on red.
    expect(s15.startFrame / fps / 0.5).toBe(96);
    const half = 0.5 * fps;
    expect(half).toBe(15);
    for (let n = 0; n < 4; n += 1) {
      // Held for 0.72 of the half second: 10.8 frames, so on frames 0 to 10 of each the colour is the wheel's own.
      for (let k = 0; k <= 10; k += 1) {
        const got = lookAt(s15.startFrame + n * half + k).fx.wheel;
        for (const c of [0, 1, 2]) expect(got[c], `colour ${n}, frame ${k}`).toBeCloseTo(WH[n]![c]!, 12);
      }
      // Then it eases to the next: on frames 11 to 14 every part lies between the two colours, ends counted.
      for (let k = 11; k <= 14; k += 1) {
        const got = lookAt(s15.startFrame + n * half + k).fx.wheel;
        for (const c of [0, 1, 2]) {
          const [lo, hi] = [WH[n]![c]!, WH[(n + 1) % 4]![c]!].sort((x, y) => x - y) as [number, number];
          expect(got[c], `colour ${n}, frame ${k}`).toBeGreaterThanOrEqual(lo - 1e-12);
          expect(got[c], `colour ${n}, frame ${k}`).toBeLessThanOrEqual(hi + 1e-12);
        }
        expect(got).not.toEqual([...WH[n]!]);
      }
    }
  });
});

describe('the glints along the foil needles (S16)', () => {
  const s16 = shot('S16');
  // The draft's own helpers, word for word (its util.js and film.js line 50 and 51).
  const clamp = (x: number): number => Math.min(1, Math.max(0, x));
  const smooth = (x: number): number => { const u = clamp(x); return u * u * (3 - 2 * u); };
  const WH = [[1, 0.22, 0.16], [1, 0.68, 0.16], [0.2, 1, 0.38], [0.25, 0.42, 1]] as const;
  const wheelCol = (t: number): number[] => {
    const p = t / 0.5 + 1e-4, i = Math.floor(p), k = smooth(clamp((p - i - 0.72) / 0.28));
    return [0, 1, 2].map((c) => WH[i % 4]![c]! + (WH[(i + 1) % 4]![c]! - WH[i % 4]![c]!) * k);
  };

  it('have the approved draft\'s own numbers, read from its source', () => {
    const line = draftCase('S16');
    expect(line).toContain(`st.fx = { foilMacro: ${FOIL_MACRO.foilMacro} };`);
    expect(line).toContain('st.wheel = wheelCol(t);');
    // The draft's S16 is the cut's: 2 s from bar 26, and the cut's S16 starts 50 s in and runs 2 s.
    expect(s16.startFrame / fps).toBe((26 - 1) * 4 * beat);
    expect(s16.frames).toBe(2 * fps);
  });

  it('have a value at every frame of the film: the draft\'s on every frame of S16, nothing on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      expect(Number.isFinite(fx.foilMacro), `frame ${f}`).toBe(true);
      if (f >= s16.startFrame && f < s16.endFrame) {
        // The draft's own sum, word for word, at the film's seconds.
        const wheel = wheelCol(f / fps);
        for (const c of [0, 1, 2]) expect(fx.wheel[c], `frame ${f}, colour ${c}`).toBeCloseTo(wheel[c]!, 12);
        expect(fx.foilMacro, `frame ${f}`).toBe(1);
        // The close-up has none of the wide shot's light: no beam flare, no glow at the wheel, no sparkle over the tree.
        expect([fx.beamFlare, fx.wheelFlare, fx.foil, fx.star], `frame ${f}`).toEqual([0, 0, 0, 0]);
      } else {
        expect(fx.foilMacro, `frame ${f}`).toBe(0);
      }
    }
  });

  it('are red as the shot opens and green a second on, as the cut list says', () => {
    // S16 starts 50 s in: 100 half seconds, 0 round four, red. A second on is 102 half seconds, 2 round four, green.
    expect(s16.startFrame / fps / 0.5).toBe(100);
    for (const c of [0, 1, 2]) {
      expect(lookAt(s16.startFrame).fx.wheel[c]).toBeCloseTo(WH[0]![c]!, 12);
      expect(lookAt(s16.startFrame + fps).fx.wheel[c]).toBeCloseTo(WH[2]![c]!, 12);
    }
    // The frame before, the last of S15, is blue on its way to red: 14 frames of the 15 into its half second, so
    // (14 / 15 + 0.0001 - 0.72) / 0.28 of the ease, 0.762, which the smooth step takes to 0.857 of the way.
    const k = smooth((14 / 15 + 1e-4 - 0.72) / 0.28);
    expect(k).toBeGreaterThan(0.85);
    expect(k).toBeLessThan(0.86);
    const before = lookAt(s16.startFrame - 1).fx.wheel;
    for (const c of [0, 1, 2]) expect(before[c], `colour ${c}`).toBeCloseTo(WH[3]![c]! + (WH[0]![c]! - WH[3]![c]!) * k, 9);
  });
});

/** The draft's cases that give a word a value in their `st.fx`, in the film's order. */
const draftCasesWith = (word: string): string[] =>
  [...draft.matchAll(/case '(S\d\d)':/g)].map((m) => m[1]!).filter((code) => new RegExp(`[{ ]${word}: `).test(draftCase(code).split('st.fx = ')[1] ?? ''));
const smoothstep = (u: number): number => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };

describe('the flare of the fireplace through the lens (the living room)', () => {
  // The draft's own sums, word for word, by the seconds into the shot.
  const fire: Record<string, (lt: number) => number> = {
    S02: () => 0.9,
    S03: () => 0.6,
    S05: () => 0.4,
    S07: () => 0.5,
    S11: () => 1.1,
    S12: () => 1.3,
    S13: () => 0.5,
    S14: () => 0.5,
    S19: (lt) => { const lamp = 1 - 0.97 * smoothstep(lt / 1.3), D = 1 - lamp; return 0.5 + 0.8 * D; },
    S20: () => 1.3,
  };

  it('has the approved draft\'s own numbers, read from its source', () => {
    const by = FIRE_FLARE.by;
    expect(draftCase('S02')).toContain(`st.fx = { fire: ${by.S02}, dust: 0.5 };`);
    expect(draftCase('S03')).toContain(`fire: ${by.S03} };`);
    expect(draftCase('S05')).toContain(`st.fx = { fire: ${by.S05} };`);
    expect(draftCase('S07')).toContain(`st.fx = { pops: 1, fire: ${by.S07} };`);
    expect(draftCase('S11')).toContain(`fire: ${by.S11}, glints: 0.7 };`);
    expect(draftCase('S12')).toContain(`fire: ${by.S12}, glints: 1 };`);
    expect(draftCase('S13')).toContain(`kk, fire: ${by.S13} };`);
    expect(draftCase('S14')).toContain(`star: 0.8, fire: ${by.S14} };`);
    expect(draftCase('S19')).toContain(`fire: ${by.S19} + ${FIRE_FLARE.s19Lamps} * D,`);
    expect(draftCase('S19')).toContain('st.lamp = 1 - 0.97 * smooth(lt / 1.3);');
    expect(draftCase('S19')).toContain('const D = 1 - st.lamp,');
    expect(draftCase('S20')).toContain(`fire: ${by.S20} };`);
    // No other shot of the draft has the fire's flare, and the program's table has these shots and no other.
    expect(draftCasesWith('fire')).toEqual(Object.keys(fire));
    expect(Object.keys(by)).toEqual(Object.keys(fire));
    // The draft draws it in the living room alone (`st.room === 'fireside'`), and each of these shots is there.
    expect(draft).toContain("if (fx.fire && st.room === 'fireside')");
    const living = config.catalogue.rooms.find((r) => r.name === 'Fireside Living Room')!.id;
    for (const code of Object.keys(fire)) expect(shot(code).room, code).toBe(living);
  });

  it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft gives it, nothing on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const look = lookAt(f);
      // From the photo on the draft holds its state at the photo's second (`drawn`), and the flare with it.
      const { code, t } = drawn(f);
      const sum = fire[code];
      if (sum) expect(look.fx.fire, `frame ${f}`).toBeCloseTo(sum(t - shot(code).startFrame / fps), 12);
      else expect(look.fx.fire, `frame ${f}`).toBe(0);
    }
  });

  it('rises in S19 as the room\'s lamps go down: 0.5 as the shot opens, 0.5 and 0.8 times 0.97 once they are down', () => {
    const s19 = shot('S19');
    expect(lookAt(s19.startFrame).fx.fire).toBe(0.5);
    // The lamps are down 1.3 s in, which is frame 39 of the shot.
    expect(lookAt(s19.startFrame + 39).fx.fire).toBeCloseTo(0.5 + 0.8 * 0.97, 12);
    expect(lookAt(s19.endFrame - 1).fx.fire).toBeCloseTo(0.5 + 0.8 * 0.97, 12);
    for (let f = s19.startFrame + 1; f <= s19.startFrame + 39; f += 1) expect(lookAt(f).fx.fire, `frame ${f}`).toBeGreaterThan(lookAt(f - 1).fx.fire);
  });
});

describe('the glints on the ornaments', () => {
  // The draft's own sums, word for word, by the seconds into the shot.
  const glints: Record<string, (lt: number) => number> = {
    S08: () => 0.5,
    S11: () => 0.7,
    S12: () => 1,
    S13: () => 0.4,
    S14: (lt) => { const i = Math.min(3, Math.floor(lt)); return i === 3 ? 0 : 0.4; },
    S17: () => 0.6,
  };

  it('have the approved draft\'s own numbers, read from its source', () => {
    const by = GLINTS.by;
    expect(draftCase('S08')).toContain(`st.fx = { head: 'garland', glints: ${by.S08} };`);
    expect(draftCase('S11')).toContain(`fire: 1.1, glints: ${by.S11} };`);
    expect(draftCase('S12')).toContain(`fire: 1.3, glints: ${by.S12} };`);
    expect(draftCase('S13')).toContain(`pops: 0.38, glints: ${by.S13}, star:`);
    expect(draftCase('S14')).toContain(`st.fx = { glints: i === ${GLINTS.s14Trees} ? 0 : ${by.S14}, foil:`);
    expect(draftCase('S14')).toContain('const i = Math.min(3, Math.floor(lt)); st.species = [\'fraser\', \'noble\', \'spruce\', \'aluminum\'][i];');
    expect(draftCase('S17')).toContain(`stove: 0.8, glints: ${by.S17} };`);
    // No other shot of the draft has the glints, and the program's table has these shots and no other.
    expect(draftCasesWith('glints')).toEqual(Object.keys(glints));
    expect(Object.keys(by)).toEqual(Object.keys(glints));
  });

  it('have a value at every frame of the film: the draft\'s on every frame of the shots the draft gives them, nothing on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const look = lookAt(f);
      const sum = glints[look.shot];
      if (sum) expect(look.fx.glints, `frame ${f}`).toBe(sum((f - shot(look.shot).startFrame) / fps));
      else expect(look.fx.glints, `frame ${f}`).toBe(0);
    }
  });

  it('stand on the three green trees of S14 and are gone on the frame the aluminum tree comes in', () => {
    const s14 = shot('S14');
    // The cut brings each tree in on the same frames as the draft: a second apart, the aluminum one 3 s in.
    expect(s14.cues.slice(0, 4).map((c) => c.frame - s14.startFrame)).toEqual([0, 1 * fps, 2 * fps, 3 * fps]);
    expect(s14.cues[3]!.do).toBe('Aluminum 1965');
    expect(lookAt(s14.startFrame).fx.glints).toBe(0.4);
    expect(lookAt(s14.startFrame + 3 * fps - 1).fx.glints).toBe(0.4);
    expect(lookAt(s14.startFrame + 3 * fps).fx.glints).toBe(0);
    expect(lookAt(s14.endFrame - 1).fx.glints).toBe(0);
  });
});

/** The draft's plan of its shots, in seconds. */
const draftShots = (JSON.parse(readFileSync(new URL('../references/drafts/film-draft-02/shots.json', import.meta.url), 'utf8')) as { shots: { code: string; t0: number; t1: number }[] }).shots;
/** Whether a shot of the cut starts and ends on the draft's seconds. */
const onDraftSeconds = (code: string): boolean => {
  const theirs = draftShots.find((x) => x.code === code)!;
  return shot(code).startFrame / fps === theirs.t0 && shot(code).endFrame / fps === theirs.t1;
};

describe('the dust in the air and the band of firelight across the needles (S01, S02)', () => {
  const s01 = shot('S01');
  const s02 = shot('S02');

  it('have the approved draft\'s own numbers, read from its source', () => {
    expect(draftCase('S01')).toContain(`dust: ${DUST.S01}, sweep: { u: (lt - ${SWEEP.from}) / ${SWEEP.seconds}, col: [${SWEEP.colour.join(', ')}], a: ${SWEEP.strength} } };`);
    expect(draftCase('S02')).toContain(`st.fx = { fire: 0.9, dust: ${DUST.S02} };`);
    expect(draft).toContain('if (fx.sweep) { const u = clamp(fx.sweep.u); band(g, lerp(-220, 1180, u), 270, 0.42, 190, fx.sweep.col, fx.sweep.a * Math.sin(Math.PI * u)); }');
    // No other shot of the draft has dust or the band, and both shots are on the draft's seconds.
    expect(draftCasesWith('dust')).toEqual(['S01', 'S02']);
    expect(draftCasesWith('sweep')).toEqual(['S01']);
    expect(Object.keys(DUST)).toEqual(['S01', 'S02']);
    expect(onDraftSeconds('S01') && onDraftSeconds('S02')).toBe(true);
  });

  it('have a value at every frame of the film: the draft\'s on every frame of S01 and, for the dust, of S02; nothing on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      if (f >= s01.startFrame && f < s01.endFrame) {
        // The draft's own sums, word for word, at the seconds into the shot.
        const lt = (f - s01.startFrame) / fps;
        const u = Math.min(1, Math.max(0, (lt - 1.5) / 2.1));
        expect(fx.dust, `frame ${f}`).toBe(1.7);
        expect(fx.sweepAt, `frame ${f}`).toBeCloseTo(u, 12);
        expect(fx.sweep, `frame ${f}`).toBeCloseTo(0.26 * Math.sin(Math.PI * u), 12);
      } else {
        expect(fx.dust, `frame ${f}`).toBe(f >= s02.startFrame && f < s02.endFrame ? 0.5 : 0);
        expect([fx.sweep, fx.sweepAt], `frame ${f}`).toEqual([0, 0]);
      }
    }
  });

  it('brings the band in 1.5 s into S01, has it strongest half way over and gone 2.1 s on', () => {
    // 1.5 s is frame 45 of the shot and 3.6 s is frame 108; half way is 2.55 s, between frames 76 and 77.
    const at = (n: number) => lookAt(s01.startFrame + n).fx;
    for (let n = 0; n <= 45; n += 1) expect(at(n).sweep, `frame ${n}`).toBe(0);
    for (let n = 46; n <= 76; n += 1) expect(at(n).sweep, `frame ${n}`).toBeGreaterThan(at(n - 1).sweep);
    expect(at(76).sweep).toBeCloseTo(at(77).sweep, 12);
    expect(at(76).sweep).toBeGreaterThan(0.26 * 0.999);
    for (let n = 78; n <= 108; n += 1) expect(at(n).sweep, `frame ${n}`).toBeLessThan(at(n - 1).sweep);
    for (let n = 108; n < s01.frames; n += 1) { expect(at(n).sweep, `frame ${n}`).toBeCloseTo(0, 12); expect(at(n).sweepAt, `frame ${n}`).toBeCloseTo(1, 12); }
  });
});

describe('the spark that leads the chase up the string (S03) and the garland down the tree (S08)', () => {
  const s03 = shot('S03');
  const s08 = shot('S08');
  // The draft's own helpers, word for word (film.js line 58 and its util.js).
  const tb = (bar: number, b = 1): number => ((bar - 1) * 4 + (b - 1)) * beat;
  const clamp = (x: number): number => Math.min(1, Math.max(0, x));
  const easeInOut = (x: number): number => { const u = clamp(x); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const util = readFileSync(new URL('../references/drafts/film-draft-02/src/util.js', import.meta.url), 'utf8');

  it('have the approved draft\'s own numbers, read from its source', () => {
    expect(draft).toContain(`if (t >= tb(5)) { st.master = 1; st.chase = t < tb(6) ? (t - tb(5)) / ${HEADS.chaseSeconds} * ${HEADS.chaseLead} : 1.2; }`);
    expect(draft).toContain(`st.garland = t < tb(13) ? 0 : t < tb(14) ? easeInOut((t - tb(13)) / ${HEADS.garlandSeconds}) : 1;`);
    expect(draftCase('S03')).toContain("st.fx = { head: t < tb(6) ? 'chase' : null, fire: 0.6 };");
    expect(draftCase('S08')).toContain("st.fx = { head: 'garland', glints: 0.5 };");
    expect(draftCasesWith('head')).toEqual(['S03', 'S08']);
    expect(util).toContain('export const easeInOut = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };');
    // The draft's bars are the cut's shots: S03 from bar 5 with its second cue on bar 6, S08 from bar 13 to bar 14.
    expect(s03.startFrame / fps).toBe(tb(5));
    expect(s03.cues[1]!.frame / fps).toBe(tb(6));
    expect([s08.startFrame / fps, s08.endFrame / fps]).toEqual([tb(13), tb(14)]);
  });

  it('have a value at every frame of the film: the draft\'s in S03 until the chase is at the top and on every frame of S08, nothing on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      const t = f / fps;
      if (f >= s03.startFrame && t < tb(6)) {
        expect(fx.head, `frame ${f}`).toBe('chase');
        expect(fx.headAt, `frame ${f}`).toBeCloseTo(clamp(((t - tb(5)) / 2) * 1.06), 12);
      } else if (f >= s08.startFrame && f < s08.endFrame) {
        expect(fx.head, `frame ${f}`).toBe('garland');
        expect(fx.headAt, `frame ${f}`).toBeCloseTo(clamp(easeInOut((t - tb(13)) / 1.85)), 12);
      } else {
        expect(fx.head, `frame ${f}`).toBeNull();
        expect(fx.headAt, `frame ${f}`).toBe(0);
      }
    }
  });

  it('climb and come down once: the chase is at the top from 2 s over 1.06, the garland is whole 1.85 s in', () => {
    // The chase: nothing lit on the shot's first frame; at the top from 1.887 s, which is frame 57 of the shot (1.9 s).
    expect(lookAt(s03.startFrame).fx.headAt).toBe(0);
    for (let n = 1; n <= 57; n += 1) expect(lookAt(s03.startFrame + n).fx.headAt, `frame ${n}`).toBeGreaterThan(lookAt(s03.startFrame + n - 1).fx.headAt);
    expect(lookAt(s03.startFrame + 56).fx.headAt).toBeLessThan(1);
    for (let n = 57; n < 60; n += 1) expect(lookAt(s03.startFrame + n).fx.headAt, `frame ${n}`).toBe(1);
    // The garland: nothing drawn on the shot's first frame; whole from 1.85 s, which is frame 56 of the shot (1.867 s).
    expect(lookAt(s08.startFrame).fx.headAt).toBe(0);
    for (let n = 1; n <= 55; n += 1) expect(lookAt(s08.startFrame + n).fx.headAt, `frame ${n}`).toBeGreaterThan(lookAt(s08.startFrame + n - 1).fx.headAt);
    expect(lookAt(s08.startFrame + 55).fx.headAt).toBeLessThan(1);
    for (let n = 56; n < s08.frames; n += 1) expect(lookAt(s08.startFrame + n).fx.headAt, `frame ${n}`).toBe(1);
  });
});

describe('the warm light that leaks into the lens (S01, S06, S10) and the streak of the riser (S10)', () => {
  const s01 = shot('S01');
  const s06 = shot('S06');
  const s10 = shot('S10');
  // The draft's own helpers, word for word (film.js line 58 and its util.js).
  const tb = (bar: number, b = 1): number => ((bar - 1) * 4 + (b - 1)) * beat;
  const clamp = (x: number): number => Math.min(1, Math.max(0, x));
  const hit = (x: number, x0: number, k = 8): number => (x < x0 - 1e-9 ? 0 : Math.exp(-(x - x0) * k));
  const list = (v: readonly number[]): string => v.join(', ');

  it('have the approved draft\'s own numbers, read from its source', () => {
    const { S01, S06, S10 } = LEAKS;
    expect(draft).toContain(`const W = ${LEAKS.frame[0]}, H = ${LEAKS.frame[1]}`);
    expect(draftCase('S01')).toContain(`leak: [[${list(S01.at)}, ${S01.radius}, [${list(S01.colour)}], ${S01.strength}]]`);
    expect(draftCase('S06')).toContain(`const seat = hit(lt, ${S06.seatAfter.toFixed(1)}, ${S06.seatRate});`);
    expect(draftCase('S06')).toContain(`leak: [[${list(S06.at)}, ${S06.radius}, [${list(S06.colour)}], ${S06.strength} + ${S06.seat} * seat]]`);
    expect(draftCase('S10')).toContain(`const sk = clamp((t - tb(${RISER.fromBar})) / ${RISER.seconds}), s2 = sk * sk;`);
    expect(draftCase('S10')).toContain(`const fl = ${1 - RISER.flicker} + ${RISER.flicker} * Math.sin(t * ${RISER.flickerRate});`);
    expect(draftCase('S10')).toContain(`leak: [[${list(S10.at)}, ${S10.radius}, [${list(S10.colour)}], ${S10.strength} * s2 * fl]]`);
    expect(draftCase('S10')).toContain(`streaks: [[${list(STREAK.at)}, ${STREAK.length} + ${STREAK.lengthMore} * s2, ${STREAK.thick} + ${STREAK.thickMore} * s2, [${list(STREAK.colour)}], ${STREAK.strength} * s2 * fl]]`);
    // The last two frames before every light goes out: 2 / 30 is RISER.outSeconds, 3.5 is RISER.outAt.
    expect(RISER.outSeconds).toBe(2 / 30);
    expect(draftCase('S10')).toContain(`if (lt >= ${RISER.outAt} - 2 / 30 - 1e-6) { const k = clamp((lt - ${RISER.outAt} + 2 / 30 + 1e-6) / (2 / 30));`);
    expect(draftCase('S10')).toContain('st.fx.leak[0][4] *= 1 - k; st.fx.streaks[0][5] *= 1 - k; }');
    // No other shot of the draft has a leak or a streak, and the three shots are on the draft's seconds.
    expect(draftCasesWith('leak')).toEqual(['S01', 'S06', 'S10']);
    expect(draftCasesWith('streaks')).toEqual(['S10']);
    expect(onDraftSeconds('S01') && onDraftSeconds('S06') && onDraftSeconds('S10')).toBe(true);
    expect(s10.startFrame / fps).toBe(tb(15));
  });

  it('have a value at every frame of the film: the draft\'s on every frame of S01, S06 and S10, nothing on every other', () => {
    const near = (got: readonly number[], want: number[], f: number) => want.forEach((w, i) => expect(got[i], `frame ${f}, number ${i}`).toBeCloseTo(w, 12));
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      const t = f / fps;
      // The draft's own sums, word for word; its pixels are over a frame 960 wide and 540 high.
      if (f >= s01.startFrame && f < s01.endFrame) {
        near([fx.leak, ...fx.leakAt, fx.leakRadius, ...fx.leakColour], [0.27, -60 / 960, 450 / 540, 560 / 540, 1, 0.55, 0.22], f);
        near([fx.streak, fx.streakLength, fx.streakThick], [0, 0, 0], f);
      } else if (f >= s06.startFrame && f < s06.endFrame) {
        const seat = hit(t - s06.startFrame / fps, 1.0, 4.5);
        near([fx.leak, ...fx.leakAt, fx.leakRadius, ...fx.leakColour], [0.1 + 0.1 * seat, 1040 / 960, 60 / 540, 460 / 540, 1, 0.68, 0.38], f);
        near([fx.streak, fx.streakLength, fx.streakThick], [0, 0, 0], f);
      } else if (f >= s10.startFrame && f < s10.endFrame) {
        const lt = t - s10.startFrame / fps;
        const sk = clamp((t - tb(16)) / 1.5);
        const s2 = sk * sk;
        const fl = 0.9 + 0.1 * Math.sin(t * 31);
        const k = lt >= 3.5 - 2 / 30 - 1e-6 ? clamp((lt - 3.5 + 2 / 30 + 1e-6) / (2 / 30)) : 0;
        near([fx.leak, ...fx.leakAt, fx.leakRadius, ...fx.leakColour], [0.3 * s2 * fl * (1 - k), 480 / 960, 290 / 540, 820 / 540, 1, 0.8, 0.5], f);
        near([fx.streak, fx.streakLength, fx.streakThick], [0.5 * s2 * fl * (1 - k), (300 + 760 * s2) / 960, (7 + 9 * s2) / 540], f);
      } else {
        expect([fx.leak, ...fx.leakAt, fx.leakRadius, ...fx.leakColour], `frame ${f}`).toEqual([0, 0, 0, 0, 0, 0, 0]);
        expect([fx.streak, fx.streakLength, fx.streakThick], `frame ${f}`).toEqual([0, 0, 0]);
      }
    }
  });

  it('grow where the draft has them grow: S06\'s pool doubles as the ball seats, S10\'s floods in with the riser and is out with the lights', () => {
    // S06: 0.1 before the seat, 1 s into the shot (frame 30 of it); 0.2 on it; back to within a hundredth of 0.1 by the end.
    for (let n = 0; n < 30; n += 1) expect(lookAt(s06.startFrame + n).fx.leak, `frame ${n}`).toBeCloseTo(0.1, 12);
    expect(lookAt(s06.startFrame + 30).fx.leak).toBeCloseTo(0.2, 12);
    for (let n = 31; n < s06.frames; n += 1) expect(lookAt(s06.startFrame + n).fx.leak, `frame ${n}`).toBeLessThan(lookAt(s06.startFrame + n - 1).fx.leak);
    expect(lookAt(s06.endFrame - 1).fx.leak).toBeLessThan(0.11);
    // S10: nothing through bar 15 and on bar 16's first frame (frame 60 of the shot); the streak grows longer and
    // thicker on every frame from there to 3.5 s (frame 105), at its longest 1.5 s into the bar (frame 105 itself);
    // the light is out from frame 105 on, where every light goes out.
    for (let n = 0; n <= 60; n += 1) expect([lookAt(s10.startFrame + n).fx.leak, lookAt(s10.startFrame + n).fx.streak], `frame ${n}`).toEqual([0, 0]);
    expect(lookAt(s10.startFrame + 60).fx.streakLength).toBeCloseTo(300 / 960, 12);
    for (let n = 61; n <= 105; n += 1) {
      expect(lookAt(s10.startFrame + n).fx.streakLength, `frame ${n}`).toBeGreaterThan(lookAt(s10.startFrame + n - 1).fx.streakLength);
      expect(lookAt(s10.startFrame + n).fx.streakThick, `frame ${n}`).toBeGreaterThan(lookAt(s10.startFrame + n - 1).fx.streakThick);
    }
    expect(lookAt(s10.startFrame + 105).fx.streakLength).toBeCloseTo((300 + 760) / 960, 12);
    for (let n = 61; n <= 103; n += 1) expect(lookAt(s10.startFrame + n).fx.streak, `frame ${n}`).toBeGreaterThan(0);
    for (let n = 105; n < s10.frames; n += 1) expect([lookAt(s10.startFrame + n).fx.leak, lookAt(s10.startFrame + n).fx.streak], `frame ${n}`).toEqual([0, 0]);
    // The riser's bar is the cut's own second cue of S10, and the lights go out on its third.
    expect(s10.cues[1]!.frame).toBe(s10.startFrame + 60);
    expect(s10.cues[2]!.frame).toBe(s10.startFrame + 105);
  });
});

describe('the glint off the glass of the red ball (S06, S19)', () => {
  const s06 = shot('S06');
  const s19 = shot('S19');
  // The draft's own helper, word for word (film.js line 58).
  const hit = (x: number, x0: number, k = 8): number => (x < x0 - 1e-9 ? 0 : Math.exp(-(x - x0) * k));

  it('has the approved draft\'s own numbers, read from its source', () => {
    const { S06, S19 } = BALL_GLINT;
    expect(draftCase('S06')).toContain(`const seat = hit(lt, ${LEAKS.S06.seatAfter.toFixed(1)}, ${LEAKS.S06.seatRate});`);
    expect(draftCase('S06')).toContain(`ballGlint: { a: ${S06.strength} + ${S06.seat} * seat, r: ${S06.radius} + ${S06.radiusSeat} * seat }`);
    expect(draftCase('S19')).toContain(`ballGlint: { a: ${S19.strength} * (1 - smooth(u / ${S19.over})), r: ${S19.radius} }`);
    // The draft's `u` is the share of the shot that has run, and its frame is 540 px high.
    expect(draft).toContain('const s = shotAt(t), dur = s.t1 - s.t0, lt = t - s.t0, u = lt / dur;');
    expect(draft).toContain(`const W = ${LEAKS.frame[0]}, H = ${LEAKS.frame[1]}`);
    // No other shot of the draft has it, and both shots are on the draft's seconds.
    expect(draftCasesWith('ballGlint')).toEqual(['S06', 'S19']);
    expect(onDraftSeconds('S06') && onDraftSeconds('S19')).toBe(true);
  });

  it('has a value at every frame of the film: the draft\'s on every frame of S06 and S19, nothing on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      // The draft's own sums, word for word, by the seconds into the shot.
      if (f >= s06.startFrame && f < s06.endFrame) {
        const seat = hit((f - s06.startFrame) / fps, 1.0, 4.5);
        expect(fx.ballGlint, `frame ${f}`).toBeCloseTo(0.3 + 0.9 * seat, 12);
        expect(fx.ballGlintRadius, `frame ${f}`).toBeCloseTo((20 + 46 * seat) / 540, 12);
      } else if (f >= s19.startFrame && f < s19.endFrame) {
        const u = (f - s19.startFrame) / fps / ((s19.endFrame - s19.startFrame) / fps);
        expect(fx.ballGlint, `frame ${f}`).toBeCloseTo(0.45 * (1 - smoothstep(u / 0.45)), 12);
        expect(fx.ballGlintRadius, `frame ${f}`).toBeCloseTo(30 / 540, 12);
      } else {
        expect([fx.ballGlint, fx.ballGlintRadius], `frame ${f}`).toEqual([0, 0]);
      }
    }
  });

  it('flares as the ball seats in S06 and dies away as the lens pulls back in S19', () => {
    // S06: 0.3 and 20 px before the seat, 1 s into the shot (frame 30 of it); 1.2 and 66 px on it; then down on every frame.
    for (let n = 0; n < 30; n += 1) expect(lookAt(s06.startFrame + n).fx.ballGlint, `frame ${n}`).toBeCloseTo(0.3, 12);
    expect(lookAt(s06.startFrame + 30).fx.ballGlint).toBeCloseTo(1.2, 12);
    expect(lookAt(s06.startFrame + 30).fx.ballGlintRadius).toBeCloseTo(66 / 540, 12);
    for (let n = 31; n < s06.frames; n += 1) expect(lookAt(s06.startFrame + n).fx.ballGlint, `frame ${n}`).toBeLessThan(lookAt(s06.startFrame + n - 1).fx.ballGlint);
    // The seat is the cut's own second cue of S06.
    expect(s06.cues[1]!.frame).toBe(s06.startFrame + 30);
    // S19 is 4 s long, so 0.45 of it is 1.8 s, frame 54 of the shot: 0.45 on its first frame, down on every frame to there, nothing after.
    expect(s19.frames / fps).toBe(4);
    expect(lookAt(s19.startFrame).fx.ballGlint).toBe(0.45);
    for (let n = 1; n <= 54; n += 1) expect(lookAt(s19.startFrame + n).fx.ballGlint, `frame ${n}`).toBeLessThan(lookAt(s19.startFrame + n - 1).fx.ballGlint);
    for (let n = 54; n < s19.frames; n += 1) expect(lookAt(s19.startFrame + n).fx.ballGlint, `frame ${n}`).toBeCloseTo(0, 12);
  });
});

describe('the star of light on each bulb as its cut lands (S04)', () => {
  const s04 = shot('S04');
  const list = (v: readonly number[]): string => v.join(', ');

  it('has the approved draft\'s own numbers, read from its source', () => {
    const { every, rate, colours, radii } = BULB_STAR;
    expect(draftCase('S04')).toContain(`const i = Math.min(3, Math.floor(lt / ${every})), k = (lt - i * ${every}) / ${every},`);
    // The draft's `k` is the share of the half second that has run, so `k * 0.5` is the seconds since the bulb's cut.
    expect(draftCase('S04')).toContain(`bulbStar: { a: Math.exp(-k * ${every} * ${rate}), col: [${colours.map((c) => `[${list(c)}]`).join(', ')}][i], r: [${list(radii)}][i] }`);
    expect(draftCasesWith('bulbStar')).toEqual(['S04']);
    expect(onDraftSeconds('S04')).toBe(true);
    // Four bulbs, a half second each, fill the shot, and each is one of the cut's own cues.
    expect(s04.frames / fps).toBe(4 * every);
    expect(s04.cues.map((c) => (c.frame - s04.startFrame) / fps)).toEqual([0, 0.5, 1, 1.5]);
  });

  it('has a value at every frame of the film: the draft\'s on every frame of S04, nothing on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      if (f >= s04.startFrame && f < s04.endFrame) {
        // The draft's own sums, word for word, by the seconds into the shot; its frame is 540 px high.
        const lt = (f - s04.startFrame) / fps;
        const i = Math.min(3, Math.floor(lt / 0.5));
        const k = (lt - i * 0.5) / 0.5;
        expect(fx.bulbStar, `frame ${f}`).toBeCloseTo(Math.exp(-k * 0.5 * 7), 12);
        expect(fx.bulbStarRadius, `frame ${f}`).toBeCloseTo([70, 120, 110, 120][i]! / 540, 12);
        expect(fx.bulbStarColour, `frame ${f}`).toEqual([[1, 0.8, 0.5], [1, 0.3, 0.2], [1, 0.84, 0.56], [1, 0.66, 0.26]][i]);
      } else {
        expect([fx.bulbStar, fx.bulbStarRadius, ...fx.bulbStarColour], `frame ${f}`).toEqual([0, 0, 0, 0, 0]);
      }
    }
  });

  it('is whole on each bulb\'s cut and dies away until the next', () => {
    // A half second is 15 frames: whole on frames 0, 15, 30 and 45 of the shot, down on each of the 14 frames after.
    for (let bulb = 0; bulb < 4; bulb += 1) {
      expect(lookAt(s04.startFrame + bulb * 15).fx.bulbStar, `bulb ${bulb}`).toBe(1);
      for (let n = 1; n < 15; n += 1) {
        expect(lookAt(s04.startFrame + bulb * 15 + n).fx.bulbStar, `bulb ${bulb}, frame ${n}`).toBeLessThan(lookAt(s04.startFrame + bulb * 15 + n - 1).fx.bulbStar);
      }
    }
  });
});

describe('the flare of the cabin\'s stove through the lens (S17)', () => {
  const s17 = shot('S17');

  it('has the approved draft\'s own number, read from its source', () => {
    expect(draftCase('S17')).toContain(`st.fx = { star: 1 + 0.6 * kk, stove: ${STOVE.S17}, glints: 0.6 };`);
    expect(draftCasesWith('stove')).toEqual(['S17']);
    expect(Object.keys(STOVE)).toEqual(['S17']);
    expect(onDraftSeconds('S17')).toBe(true);
    // The draft draws it only in the cabin, which is where S17 of the cut is set.
    expect(draft).toContain("if (fx.stove && st.room === 'cabin')");
    expect(s17.room).toBe(config.catalogue.rooms.find((r) => r.name === 'Blue Hour Cabin')!.id);
  });

  it('has a value at every frame of the film: 0.8 on every frame of S17, nothing on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      expect(lookAt(f).fx.stove, `frame ${f}`).toBe(f >= s17.startFrame && f < s17.endFrame ? 0.8 : 0);
    }
  });
});

describe('the sparkle of the snow as each level lands (S18)', () => {
  const s18 = shot('S18');
  // The draft's own helpers, word for word (film.js line 58 and its util.js).
  const hit = (x: number, x0: number, k = 8): number => (x < x0 - 1e-9 ? 0 : Math.exp(-(x - x0) * k));
  const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;

  it('has the approved draft\'s own numbers, read from its source', () => {
    const { every, dusting, heavy, ease, burstRate, rate, hushRate, hushAfter } = SNOW_SPARKLE;
    const two = (2 * every).toFixed(1);
    expect(draftCase('S18')).toContain(`const lv = lt < ${every} ? 0 : lt < ${two} ? ${dusting} * smooth((lt - ${every}) / ${ease}) : lerp(${dusting}, ${heavy}, smooth((lt - ${two}) / ${ease}));`);
    expect(draftCase('S18')).toContain(`snow: { level: lv, burst: hit(lt, ${every}, ${burstRate}) + hit(lt, ${two}, ${burstRate}), rate: lt < ${hushAfter} ? ${rate} : ${hushRate} }`);
    expect(draftCasesWith('snow')).toEqual(['S18']);
    expect(onDraftSeconds('S18')).toBe(true);
    // The dusting, the heavy snow and the hush are the cut's own second, third and fourth cues.
    expect(s18.cues.map((c) => (c.frame - s18.startFrame) / fps)).toEqual([0, every, 2 * every, hushAfter]);
  });

  it('has a value at every frame of the film: the draft\'s on every frame of S18, nothing on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      if (f >= s18.startFrame && f < s18.endFrame) {
        // The draft's own sums, word for word, by the seconds into the shot.
        const lt = (f - s18.startFrame) / fps;
        const lv = lt < 0.5 ? 0 : lt < 1.0 ? 0.45 * smoothstep((lt - 0.5) / 0.1) : lerp(0.45, 1, smoothstep((lt - 1.0) / 0.1));
        expect(fx.snowLevel, `frame ${f}`).toBeCloseTo(lv, 12);
        expect(fx.snowBurst, `frame ${f}`).toBeCloseTo(hit(lt, 0.5, 5) + hit(lt, 1.0, 5), 12);
        expect(fx.snowRate, `frame ${f}`).toBe(lt < 1.5 ? 1 : 0.3);
      } else {
        expect([fx.snowLevel, fx.snowBurst, fx.snowRate], `frame ${f}`).toEqual([0, 0, 0]);
      }
    }
  });

  it('lands the dusting and the heavy snow on their cuts, each with a burst, and slows for the hush', () => {
    const at = (n: number) => lookAt(s18.startFrame + n).fx;
    // Bare for the first half second (frames 0 to 14 of the shot), and still bare on the dusting's own cut, frame 15.
    for (let n = 0; n <= 15; n += 1) expect(at(n).snowLevel, `frame ${n}`).toBe(0);
    for (let n = 0; n < 15; n += 1) expect(at(n).snowBurst, `frame ${n}`).toBe(0);
    // The dusting is down a tenth of a second on, 3 frames, and holds to the heavy snow's cut, frame 30.
    for (let n = 18; n <= 30; n += 1) expect(at(n).snowLevel, `frame ${n}`).toBeCloseTo(0.45, 12);
    // The heavy snow is down 3 frames on and holds to the shot's end.
    for (let n = 33; n < s18.frames; n += 1) expect(at(n).snowLevel, `frame ${n}`).toBeCloseTo(1, 12);
    // The bursts: 1 on frame 15; on frame 30 the first has died for half a second at rate 5, and the second is 1.
    expect(at(15).snowBurst).toBeCloseTo(1, 12);
    expect(at(30).snowBurst).toBeCloseTo(1 + Math.exp(-0.5 * 5), 12);
    for (let n = 31; n < s18.frames; n += 1) expect(at(n).snowBurst, `frame ${n}`).toBeLessThan(at(n - 1).snowBurst);
    // The hush: the shimmer slows on the last beat, 1.5 s in, frame 45.
    expect(at(44).snowRate).toBe(1);
    expect(at(45).snowRate).toBe(0.3);
  });

  // The falling flakes (the lead's ruling of Dec 12, 12:48 PM MT): the draft shows them while snow lies on the
  // twig, and the timeline holds that as one value, for the snow's own unit to draw.
  it('has the flakes falling on the frames snow lies on the twig and on no other, as the draft\'s source has it', () => {
    // The draft's own word, in the close-up's subject and in no other shot, and the line that draws by it.
    expect(draftCase('S18')).toContain("st.hero = { cluster: 'fir', anchor: 'A', snow: lv, flakes: lv > 0 }");
    expect([...draft.matchAll(/case '(S\d\d)':/g)].map((m) => m[1]!).filter((code) => draftCase(code).includes('flakes:'))).toEqual(['S18']);
    expect(draft).toContain('flakes.visible = !!h.flakes;');
    let on = 0;
    for (let f = 0; f < tl.frames; f += 1) {
      const fx = lookAt(f).fx;
      if (f >= s18.startFrame && f < s18.endFrame) {
        // The draft's own sum for the level, word for word, by the seconds into the shot: the flakes are on where it is over nothing.
        const lt = (f - s18.startFrame) / fps;
        const lv = lt < 0.5 ? 0 : lt < 1.0 ? 0.45 * smoothstep((lt - 0.5) / 0.1) : lerp(0.45, 1, smoothstep((lt - 1.0) / 0.1));
        expect(fx.snowFlakes, `frame ${f}`).toBe(lv > 0);
        expect(fx.snowFlakes, `frame ${f}`).toBe(fx.snowLevel > 0);
        if (fx.snowFlakes) on += 1;
      } else {
        expect(fx.snowFlakes, `frame ${f}`).toBe(false);
      }
    }
    // Off through the bare half second and on the dusting's own cut, frame 15 of the shot, where the level is
    // 0.45 * smooth(0) = 0; on from the frame after it to the shot's end: 60 - 16 = 44 frames.
    const at = (n: number) => lookAt(s18.startFrame + n).fx;
    for (let n = 0; n <= 15; n += 1) expect(at(n).snowFlakes, `frame ${n}`).toBe(false);
    for (let n = 16; n < s18.frames; n += 1) expect(at(n).snowFlakes, `frame ${n}`).toBe(true);
    expect(s18.frames).toBe(60);
    expect(on).toBe(60 - 16);
    expect([s18.startFrame + 16, s18.endFrame - 1]).toEqual([1636, 1679]);
    // The cue list has its row, with those frames.
    const cueList = readFileSync(new URL('../cut/LIGHT-CUES.md', import.meta.url), 'utf8');
    expect(cueList.split('\n').filter((l) => l.startsWith('| S18 | 1636 to 1679 | Flakes fall') && l.includes('| `fx.snowFlakes` |')).length).toBe(1);
  });
});

describe('the light over the picture, from the photo on', () => {
  const s20 = shot('S20');
  const s21 = shot('S21');
  const photo = s20.cues[s20.cues.length - 1]!.frame;

  it('is held where the approved draft holds it: its state is asked at the photo\'s second to the film\'s end', () => {
    expect(draft).toContain('const thumbs = {}; const S20 = byCode.S20, SNAP = S20.t0 + 3.0;');
    expect(draft).toContain("if (s.code === 'S20' && t >= SNAP) { tg = SNAP; photo = t - SNAP; }");
    expect(draft).toContain("if (s.code === 'S21') { tg = SNAP; photo = 2;");
    expect(draft).toContain('const st = state(tg), needGL = card < 1;');
    expect(draft).toContain('drawFx(pctx, st, tg);');
    // The draft's photo is the cut's: the last cue of S20, 3 s into the shot, and S21 is the film's last shot.
    expect(onDraftSeconds('S20') && onDraftSeconds('S21')).toBe(true);
    expect(photo / fps).toBe(snap);
    expect(s21.startFrame).toBe(s20.endFrame);
    expect(s21.endFrame).toBe(tl.frames);
  });

  it('has, on every frame from the photo to the film\'s end, the values of the photo\'s own frame', () => {
    const held = lookAt(photo).fx;
    // The photo's frame is not empty: the star's rays and the fire's flare stand on it, at the draft's strengths
    // for S20 (1.5 times the breath, which is at its fullest, 1.16, on the photo; and 1.3).
    expect(held.star).toBeCloseTo(1.5 * 1.16, 3);
    expect(held.fire).toBe(1.3);
    for (let f = photo; f < tl.frames; f += 1) {
      expect(lookAt(f).heldAt, `frame ${f}`).toBe(snap);
      expect(lookAt(f).fx, `frame ${f}`).toEqual(held);
      expect(lookAt(f).roomLight, `frame ${f}`).toEqual(lookAt(photo).roomLight);
    }
    // Before the photo the light still runs: the star's rays turn on from frame to frame.
    for (let f = s20.startFrame + 1; f <= photo; f += 1) expect(lookAt(f).fx.starTurn, `frame ${f}`).toBeGreaterThan(lookAt(f - 1).fx.starTurn);
  });
});

/** The shots of the draft that set a word of its state, as `shaft` in `st.shaft = `. */
const draftCasesSetting = (word: string): string[] =>
  [...draft.matchAll(/case '(S\d\d)':/g)].map((m) => m[1]!).filter((code) => draftCase(code).includes(`st.${word} = `));

describe('the shafts of light through the window, shot by shot', () => {
  const clamp = (x: number): number => Math.min(1, Math.max(0, x));
  const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
  // The draft's own sums, word for word, by the seconds into the shot.
  const shaft: Record<string, (lt: number) => number> = {
    S02: () => 1.3,
    S10: (lt) => (lt >= 3.5 - 2 / 30 - 1e-6 ? 1 - clamp((lt - 3.5 + 2 / 30 + 1e-6) / (2 / 30)) : 1),
    S11: () => 1.2,
    S12: () => 1.2,
    S17: () => 1.4,
    S18: () => 1.3,
    S19: (lt) => { const lamp = 1 - 0.97 * smoothstep(lt / 1.3), D = 1 - lamp; return lerp(1.1, 1.6, D); },
    S20: () => 1.6,
  };

  it('have the approved draft\'s own numbers, read from its source', () => {
    const by = SHAFTS.by;
    for (const code of ['S02', 'S11', 'S12', 'S17', 'S18', 'S20'] as const) expect(draftCase(code), code).toContain(`st.shaft = ${by[code]};`);
    expect(Object.keys(by)).toEqual(['S02', 'S11', 'S12', 'S17', 'S18', 'S20']);
    expect(draftCase('S19')).toContain(`st.shaft = lerp(${SHAFTS.s19From}, ${SHAFTS.s19To}, D);`);
    expect(draftCase('S19')).toContain('st.lamp = 1 - 0.97 * smooth(lt / 1.3);');
    expect(draftCase('S19')).toContain('const D = 1 - st.lamp,');
    // S10: out with every light over the last two frames before 3.5 s, by the same `k` as the leak and the streak.
    expect(draftCase('S10')).toContain('if (lt >= 3.5 - 2 / 30 - 1e-6) { const k = clamp((lt - 3.5 + 2 / 30 + 1e-6) / (2 / 30));');
    expect(draftCase('S10')).toContain('st.shaft = 1 - k;');
    // No other shot of the draft sets them, they stand at 1 where none does, and they are the room's own light.
    expect(draftCasesSetting('shaft')).toEqual(Object.keys(shaft));
    expect(draft).toContain('spill: 1, fireK: 1, shaft: 1,');
    expect(draft).toContain('fireK: st.fireK, shaft: st.shaft, aura: st.aura');
    for (const code of Object.keys(shaft)) expect(onDraftSeconds(code), code).toBe(true);
  });

  it('have a value at every frame of the film: the draft\'s on every frame of the shots the draft sets them in, held from the photo on, 1 on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      // From the photo on the draft holds its state at the photo's second (`drawn`), and the shafts with it.
      const { code, t } = drawn(f);
      const sum = shaft[code];
      if (sum) expect(lookAt(f).roomLight.shafts, `frame ${f}`).toBeCloseTo(sum(t - shot(code).startFrame / fps), 12);
      else expect(lookAt(f).roomLight.shafts, `frame ${f}`).toBe(1);
    }
  });

  it('rise as the lamps go down in S19, and are out for the beat of black at the end of S10', () => {
    const s10 = shot('S10');
    const s19 = shot('S19');
    // S10: whole to frame 103 of the shot (3.433 s, where the draft's k is next to nothing), out from frame 105 (3.5 s) to its end.
    for (let n = 0; n < 103; n += 1) expect(lookAt(s10.startFrame + n).roomLight.shafts, `frame ${n}`).toBe(1);
    expect(lookAt(s10.startFrame + 103).roomLight.shafts).toBeGreaterThan(0.9999);
    expect(lookAt(s10.startFrame + 104).roomLight.shafts).toBeCloseTo(0.5, 4);
    for (let n = 105; n < s10.frames; n += 1) expect(lookAt(s10.startFrame + n).roomLight.shafts, `frame ${n}`).toBe(0);
    // S19: 1.1 as the shot opens; the lamps are down 1.3 s in, frame 39 of the shot, and there the shafts hold
    // 1.1 and 0.5 times 0.97, which is 1.585.
    expect(lookAt(s19.startFrame).roomLight.shafts).toBe(1.1);
    for (let n = 1; n <= 39; n += 1) expect(lookAt(s19.startFrame + n).roomLight.shafts, `frame ${n}`).toBeGreaterThan(lookAt(s19.startFrame + n - 1).roomLight.shafts);
    for (let n = 39; n < s19.frames; n += 1) expect(lookAt(s19.startFrame + n).roomLight.shafts, `frame ${n}`).toBeCloseTo(1.585, 12);
    // From the photo on, S20's 1.6 to the film's last frame.
    expect(lookAt(tl.frames - 1).roomLight.shafts).toBe(1.6);
  });
});

describe('how hard the tree\'s light lands on the room, shot by shot', () => {
  // The draft's own helpers, word for word (film.js line 54, 58 and 60, and its util.js).
  const tb = (bar: number, b = 1): number => ((bar - 1) * 4 + (b - 1)) * beat;
  const clamp = (x: number): number => Math.min(1, Math.max(0, x));
  const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
  const hit = (x: number, x0: number, k = 8): number => (x < x0 - 1e-9 ? 0 : Math.exp(-(x - x0) * k));
  const breath = (t: number): number => 1 + 0.16 * Math.cos((Math.PI * 2 * (t - tb(30, 3))) / 2) * smoothstep((t - tb(29, 3)) / 1.5);
  const T11 = tb(11);
  const T12 = tb(12);
  // The draft's own sums, word for word, by the seconds into the shot and the film's seconds.
  const spill: Record<string, (lt: number, t: number) => number> = {
    S03: (_lt, t) => { const k61 = hit(t, tb(6), 4.5); return 1.15 + 1.0 * k61; },
    S05: (lt) => { const i = Math.min(3, Math.floor(lt / 0.5)), k = lt - i * 0.5, kk = Math.exp(-k * 7); return 1.3 + 0.8 * kk; },
    S07: (_lt, t) => {
      const pi = t < T12 ? Math.floor((t - T11) / 0.25) : 8 + Math.floor((t - T12) / 0.125), last = t < T12 ? T11 + pi * 0.25 : T12 + (pi - 8) * 0.125;
      const kk = Math.exp(-(t - last) * (t < T12 ? 9 : 14));
      return 1.1 + 0.45 * kk;
    },
    S08: (lt) => { const kk = hit(lt, 0, 6) + hit(lt, 1.0, 6); return 1.1 + 0.4 * kk; },
    S09: (_lt, t) => { const tau = t - tb(14, 3), bk = tau < 0 ? 0 : Math.exp(-tau * 4.5); return 1.1 + 1.1 * bk; },
    S10: (_lt, t) => { const sk = clamp((t - tb(16)) / 1.5), s2 = sk * sk; return 1.1 + 0.9 * s2; },
    S11: (lt) => { const bi = Math.floor(lt / beat + 1e-6), pu = bi === 0 ? 0 : (bi % 2 === 0 ? 0.55 : 0.26) * Math.exp(-(lt - bi * beat) * 7), d0 = Math.exp(-lt * 3.5); return 1.25 + 1.7 * d0 + 1.4 * pu; },
    S12: (lt) => { const pk = Math.exp(-((lt / beat + 1e-6) % 1) * beat * 7); return 1.3 + 0.6 * pk; },
    S13: (lt) => { const i = Math.min(3, Math.floor(lt)), k = lt - i, kk = Math.exp(-k * 6); return 1.3 + 1.0 * kk; },
    S14: (lt) => { const i = Math.min(3, Math.floor(lt)), k = lt - i, kk = i > 0 && i < 3 ? hit(k, 0.5, 6) : 0; return 1.3 + 0.8 * kk; },
    S17: (lt) => { const kk = hit(lt, 0.2, 4); return 1.5 + 0.8 * kk; },
    S19: (lt, t) => { const lamp = 1 - 0.97 * smoothstep(lt / 1.3), D = 1 - lamp, br = breath(t); return lerp(1.1, 1.45, D) * br; },
    S20: (_lt, t) => { const br = breath(t); return 1.45 * br; },
  };

  it('has the approved draft\'s own numbers, read from its source', () => {
    const P = SPILL;
    // Each shot's own line of `st.spill`, with the program's numbers in it.
    expect(draftCase('S03')).toContain(`st.spill = ${P.S03.base} + ${P.S03.more.toFixed(1)} * k61;`);
    expect(draftCase('S05')).toContain(`st.spill = ${P.S05.base} + ${P.S05.more} * kk;`);
    expect(draftCase('S07')).toContain(`st.spill = ${P.S07.base} + ${P.S07.more} * kk;`);
    expect(draftCase('S08')).toContain(`st.spill = ${P.S08.base} + ${P.S08.more} * kk;`);
    expect(draftCase('S09')).toContain(`st.spill = ${P.S09.base} + ${P.S09.more} * bk;`);
    expect(draftCase('S10')).toContain(`st.spill = ${P.S10.base} + ${P.S10.more} * s2;`);
    expect(draftCase('S11')).toContain(`st.spill = ${P.S11.base} + ${P.S11.drop} * d0 + ${P.S11.pulse} * pu;`);
    expect(draftCase('S12')).toContain(`st.spill = ${P.S12.base} + ${P.S12.more} * pk;`);
    expect(draftCase('S13')).toContain(`st.spill = ${P.S13.base} + ${P.S13.more.toFixed(1)} * kk;`);
    expect(draftCase('S14')).toContain(`st.spill = ${P.S14.base} + ${P.S14.more} * kk;`);
    expect(draftCase('S17')).toContain(`st.spill = ${P.S17.base} + ${P.S17.more} * kk;`);
    expect(draftCase('S19')).toContain(`st.spill = lerp(${P.S19.from}, ${P.S19.to}, D) * br;`);
    expect(draftCase('S20')).toContain(`st.spill = ${P.S20.base} * br;`);
    // The pulse each of those lines names, with the program's rate and place in it.
    expect(draftCase('S03')).toContain(`const k61 = hit(t, tb(${P.S03.bar}), ${P.S03.rate}),`);
    expect(draftCase('S05')).toContain(`const i = Math.min(3, Math.floor(lt / ${P.S05.every})), k = lt - i * ${P.S05.every},`);
    expect(draftCase('S05')).toContain(`kk = Math.exp(-k * ${P.S05.rate});`);
    expect(draft).toContain(`const T11 = tb(11), T12 = tb(${P.S07.fastBar}),`);
    expect(draftCase('S07')).toContain(`const pi = t < T12 ? Math.floor((t - T11) / ${P.S07.every}) : 8 + Math.floor((t - T12) / ${P.S07.everyFast}), last = t < T12 ? T11 + pi * ${P.S07.every} : T12 + (pi - 8) * ${P.S07.everyFast};`);
    expect(draftCase('S07')).toContain(`const kk = Math.exp(-(t - last) * (t < T12 ? ${P.S07.rate} : ${P.S07.rateFast}));`);
    expect(shot('S07').startFrame / fps).toBe(T11);
    expect(draftCase('S08')).toContain(`const kk = hit(lt, 0, ${P.S08.rate}) + hit(lt, ${P.S08.second.toFixed(1)}, ${P.S08.rate});`);
    expect(draftCase('S09')).toContain(`const tau = t - tb(${P.S09.bar}, ${P.S09.beat});`);
    expect(draftCase('S09')).toContain(`const bk = tau < 0 ? 0 : Math.exp(-tau * ${P.S09.rate});`);
    expect(draftCase('S10')).toContain('const sk = clamp((t - tb(16)) / 1.5), s2 = sk * sk;');
    expect(draftCase('S11')).toContain('const bi = Math.floor(lt / BEAT + 1e-6), pu = bi === 0 ? 0 : (bi % 2 === 0 ? 0.55 : 0.26) * Math.exp(-(lt - bi * BEAT) * 7),');
    expect(draftCase('S11')).toContain(`d0 = Math.exp(-lt * ${P.S11.dropRate});`);
    expect(draftCase('S12')).toContain(`pk = Math.exp(-((lt / BEAT + 1e-6) % 1) * BEAT * ${P.S12.rate});`);
    expect(draftCase('S13')).toContain('const i = Math.min(3, Math.floor(lt)), k = lt - i,');
    expect(draftCase('S13')).toContain(`kk = Math.exp(-k * ${P.S13.rate});`);
    expect(draftCase('S14')).toContain('const i = Math.min(3, Math.floor(lt));');
    expect(draftCase('S14')).toContain(`const k = lt - i, kk = i > 0 && i < 3 ? hit(k, ${P.S14.after}, ${P.S14.rate}) : 0;`);
    expect(draftCase('S17')).toContain(`const kk = hit(lt, ${P.S17.after}, ${P.S17.rate});`);
    expect(draftCase('S19')).toContain('const D = 1 - st.lamp, br = breath(t);');
    expect(draftCase('S20')).toContain('const br = breath(t);');
    expect(draft).toContain('const breath = (t) => 1 + 0.16 * Math.cos(TAU * (t - tb(30, 3)) / 2) * smooth((t - tb(29, 3)) / 1.5);');
    // No other shot of the draft sets it, it stands at 1 where none does, and the program's table has these shots and no other.
    expect(draftCasesSetting('spill')).toEqual(Object.keys(spill));
    expect(Object.keys(P)).toEqual(Object.keys(spill));
    expect(draft).toContain('glowK: 1, spill: 1, fireK: 1,');
    // The draft lands it on its room with its bulbs' boost; that product is the drawing's and is not on the timeline.
    expect(draft).toContain('spill: st.spill * (0.7 + 0.3 * st.boost),');
    for (const code of Object.keys(spill)) expect(onDraftSeconds(code), code).toBe(true);
  });

  it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft sets it in, held from the photo on, 1 on every other', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      // From the photo on the draft holds its state at the photo's second (`drawn`), and the spill with it.
      const { code, t } = drawn(f);
      const sum = spill[code];
      if (sum) expect(lookAt(f).roomLight.spill, `frame ${f}`).toBeCloseTo(sum(t - shot(code).startFrame / fps, t), 12);
      else expect(lookAt(f).roomLight.spill, `frame ${f}`).toBe(1);
    }
  });

  it('pulses where the cut\'s cues are: every bulb on in S03, each colour of S05, the star of S09, the drop of S11', () => {
    const at = (f: number): number => lookAt(f).roomLight.spill;
    const s03 = shot('S03');
    const s05 = shot('S05');
    const s09 = shot('S09');
    const s11 = shot('S11');
    // S03: 1.15 while the chase climbs, 2.15 on the frame every bulb is on (the second cue), dying from there.
    for (let f = s03.startFrame; f < s03.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(1.15);
    expect(at(s03.cues[1]!.frame)).toBeCloseTo(2.15, 12);
    for (let f = s03.cues[1]!.frame + 1; f < s03.endFrame; f += 1) expect(at(f), `frame ${f}`).toBeLessThan(at(f - 1));
    // S05: 2.1 on each colour's own cue, a half second apart.
    expect(s05.cues.length).toBe(4);
    for (const c of s05.cues) expect(at(c.frame), `frame ${c.frame}`).toBeCloseTo(1.3 + 0.8, 12);
    // S09: 1.1 until the star lights on the second cue, 2.2 on that frame.
    for (let f = s09.startFrame; f < s09.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(1.1);
    expect(at(s09.cues[1]!.frame)).toBeCloseTo(2.2, 12);
    // S11: 1.25 and 1.7 on the drop, the film's strongest; nowhere else is it as strong.
    expect(at(s11.startFrame)).toBeCloseTo(2.95, 12);
    for (let f = 0; f < tl.frames; f += 1) if (f !== s11.startFrame) expect(at(f), `frame ${f}`).toBeLessThan(2.95);
  });
});

describe('the soft discs of the close-ups: no value of the draft\'s, and the reason in the cue list', () => {
  // The draft's own numbers for its blur, shot by shot, and the cut's lens beside them, as cut/LIGHT-CUES.md has them.
  const blur: Record<string, { dof: string; aperture: string | null; row: string[]; focalMm: number; fStop: number; opening: string }> = {
    S01: { dof: '{ div: 8, spread: 1.6 }', aperture: null, row: ['div 8, spread 1.6', 'aperture not set (0)'], focalMm: 100, fStop: 2.8, opening: '35.7 mm' },
    S04: { dof: '{ div: 8, spread: 1.5 }', aperture: 'st.aperture = 0.03; st.focus = d;', row: ['div 8, spread 1.5', 'aperture 0.03'], focalMm: 100, fStop: 2.8, opening: '35.7 mm' },
    S06: { dof: '{ div: 8, spread: 1.4 }', aperture: 'st.aperture = 0.032; st.focus = d;', row: ['div 8, spread 1.4', 'aperture 0.032'], focalMm: 85, fStop: 2.8, opening: '30.4 mm' },
    S10: { dof: '{ div: 4, spread: 1.6 }', aperture: 'st.aperture = 0.03; st.focus = d;', row: ['div 4, spread 1.6', 'aperture 0.03'], focalMm: 60, fStop: 4, opening: '15 mm' },
    S16: { dof: '{ div: 8, spread: 1.5 }', aperture: 'st.aperture = 0.03; st.focus = 0.17;', row: ['div 8, spread 1.5', 'aperture 0.03', 'focus 17 cm'], focalMm: 100, fStop: 2.8, opening: '35.7 mm' },
    S18: { dof: '{ div: 8, spread: 1.5 }', aperture: 'st.aperture = 0.03; st.focus = 0.2;', row: ['div 8, spread 1.5', 'aperture 0.03', 'focus 20 cm'], focalMm: 100, fStop: 4, opening: '25 mm' },
  };
  const list = readFileSync(new URL('../cut/LIGHT-CUES.md', import.meta.url), 'utf8');
  const section = list.slice(list.indexOf('## Cues with no value of the draft\'s on the timeline, and the reason'));
  const rowOf = (code: string): string => section.split('\n').find((l) => l.startsWith(`| ${code} |`)) ?? '';

  it('the draft blurs these six shots and no other, with the numbers the list gives', () => {
    expect(draftCasesSetting('dof')).toEqual(Object.keys(blur));
    for (const [code, b] of Object.entries(blur)) {
      expect(draftCase(code), code).toContain(`st.dof = ${b.dof};`);
      if (b.aperture) expect(draftCase(code), code).toContain(b.aperture);
      else expect(draftCase(code), code).not.toContain('st.aperture');
      for (const words of b.row) expect(rowOf(code), code).toContain(words);
    }
    expect(draftCase('S01')).toContain('st.blur = 12 * (1 - smooth(lt / 2.0));');
    // The two tricks the list describes are the draft's own lines.
    expect(draft).toContain('const w = Math.round(W / st.dof.div), h = Math.round(H / st.dof.div);');
    expect(draft).toContain('qMat.uniforms.uPx.value.set(st.dof.spread / w, st.dof.spread / h);');
    const tree = readFileSync(new URL('../references/drafts/film-draft-02/src/tree.js', import.meta.url), 'utf8');
    expect(tree).toContain('float coc = uAperture * abs(d - uFocus) / max(d, 0.02);');
  });

  it('the list gives the cut\'s own lens for each, and the opening is the focal length over the f-number', () => {
    for (const [code, b] of Object.entries(blur)) {
      const lens = shot(code).lens;
      expect([lens.focalMm, lens.fStop], code).toEqual([b.focalMm, b.fStop]);
      expect(rowOf(code), code).toContain(`${b.focalMm} mm at f/${b.fStop}, opening ${b.opening}`);
      // The opening in the row is the sum to a tenth of a millimetre: 100 / 2.8 is 35.7, 85 / 2.8 is 30.4, 60 / 4 is 15, 100 / 4 is 25.
      expect(Number.parseFloat(b.opening), code).toBeCloseTo(b.focalMm / b.fStop, 1);
      expect([shot(code).startFrame, shot(code).endFrame - 1].join(' to '), code).toBe(rowOf(code).split('|')[2]!.trim());
    }
  });
});

describe('the flash of the whole frame: where the approved draft sets it, with its numbers, and nowhere else', () => {
  const F = FLASHES;
  const s09 = shot('S09');
  const lit = s09.cues[1]!.frame;
  const photo = Math.round(snap * fps);
  /** The draft's `easeIn` (its util.js): the cube of u held between 0 and 1. */
  const easeIn = (u: number): number => Math.pow(Math.min(1, Math.max(0, u)), 3);
  // The draft's own lines, word for word, by the seconds into the shot (lt) and the shot's length (dur).
  const sums: Record<string, (lt: number, dur: number) => number> = {
    S09: (lt, dur) => 0.85 * easeIn((lt - (dur - 0.14)) / 0.14),
    S10: (lt) => 0.85 * (1 - smoothstep(lt / 0.14)),
    S11: (lt) => 0.9 * Math.exp(-lt * 8),
    S13: (lt) => { const i = Math.min(3, Math.floor(lt)), k = lt - i; return i > 0 ? 0.07 * Math.exp(-k * 12) : 0; },
  };
  /** The draft's flash at a frame before the photo, as it is shown: nothing under one step of an 8 bit picture (the draft draws none under 0.004). */
  const want = (f: number): number => {
    const code = lookAt(f).shot;
    const s = shot(code);
    const v = sums[code] ? sums[code]!((f - s.startFrame) / fps, (s.endFrame - s.startFrame) / fps) : 0;
    return v < 1 / 255 ? 0 : v;
  };

  it('has the draft\'s own numbers, read from its source: these four shots set it and no other', () => {
    expect(draftCasesSetting('flash')).toEqual(Object.keys(sums));
    expect(draftCase('S09')).toContain(`st.flash = ${F.flare.strength} * easeIn((lt - (dur - ${F.flare.seconds})) / ${F.flare.seconds});`);
    expect(draftCase('S10')).toContain(`st.flash = ${F.flare.strength} * (1 - smooth(lt / ${F.flare.seconds}));`);
    expect(draftCase('S11')).toContain(`st.flash = ${F.drop.strength} * Math.exp(-lt * ${F.drop.rate});`);
    expect(draftCase('S13')).toContain('const i = Math.min(3, Math.floor(lt)), k = lt - i,');
    expect(draftCase('S13')).toContain(`st.flash = i > 0 ? ${F.theme.strength} * Math.exp(-k * ${F.theme.rate}) : 0;`);
    const util = readFileSync(new URL('../references/drafts/film-draft-02/src/util.js', import.meta.url), 'utf8');
    expect(util).toContain('export const easeIn = (u) => Math.pow(clamp(u), 3);');
    expect(util).toContain('export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };');
    // The one line that draws it: the photo's flash apart, the shot's own, and none under 0.004.
    expect(draft).toContain('const fl = photo >= 0 ? Math.exp(-photo * 9) : st.flash; if (fl > 0.004) {');
    // The four shots stand on the draft's own seconds, so a second into the shot is the same second.
    for (const code of Object.keys(sums)) expect(onDraftSeconds(code), code).toBe(true);
    // The cut's own words for the flare: it is the way into S10.
    expect(shot('S10').transition).toBe('Flare from the star');
  });

  it('is the draft\'s sum at every frame of the film before the photo, and nothing where the draft sets none', () => {
    for (let f = 0; f < photo; f += 1) expect(lookAt(f).flash, `frame ${f}`).toBeCloseTo(want(f), 12);
  });

  it('shows on these frames and no others before the photo', () => {
    const shown: number[] = [];
    for (let f = 0; f < photo; f += 1) if (lookAt(f).flash > 0) shown.push(f);
    const span = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);
    // The flare: 0.14 s is 4.2 frames. Up: on 836 the sum is 0.85 * (0.2 / 4.2)^3, about 0.0001, under a step, so
    // 837 to 839. Down: 0.85 on S10's first frame, 840, and on 844 still 0.85 * (1 - smooth(4 / 4.2)), about 0.006.
    // The drop: 0.9 * exp(-8 lt) is under 1 / 255 from lt = ln(0.9 * 255) / 8 = 0.68 s, 20.4 frames: 960 to 980.
    // A theme: 0.07 * exp(-12 k) is under 1 / 255 from k = ln(0.07 * 255) / 12 = 0.24 s, 7.2 frames: eight frames
    // from each of the second, third and fourth theme, a second apart.
    const s10 = shot('S10').startFrame, s11 = shot('S11').startFrame, s13 = shot('S13').startFrame;
    expect(shown).toEqual([...span(s10 - 3, s10 - 1), ...span(s10, s10 + 4), ...span(s11, s11 + 20), ...span(s13 + fps, s13 + fps + 7), ...span(s13 + 2 * fps, s13 + 2 * fps + 7), ...span(s13 + 3 * fps, s13 + 3 * fps + 7)]);
    // The flare rises to the cut and falls from it: its most is S10's first frame.
    expect(lookAt(s10 - 1).flash).toBeCloseTo(0.85 * Math.pow(3.2 / 4.2, 3), 9);
    expect(lookAt(s10).flash).toBe(0.85);
    expect(lookAt(s10 - 2).flash).toBeLessThan(lookAt(s10 - 1).flash);
    expect(lookAt(s10 + 1).flash).toBeLessThan(lookAt(s10).flash);
    expect(lookAt(s11).flash).toBe(0.9);
    expect(lookAt(s13 + fps).flash).toBe(0.07);
  });

  it('leaves the star\'s lighting to its rays, its streak and the pulse through the tree, each with a value from that frame', () => {
    // The cut's cue names those three and no flash of the whole frame.
    expect(s09.cues[1]!.do).toBe('Star seats and lights: rays, a streak across the lens, a pulse through the tree');
    expect(lookAt(lit - 1).flash).toBe(0);
    expect(lookAt(lit).flash).toBe(0);
    // The rays and the streak: one strength for both, and the burst on the frame (STAR_RAYS).
    expect(lookAt(lit - 1).fx.star).toBe(0);
    expect(lookAt(lit).fx.starBurst).toBe(STAR_RAYS.burst);
    expect(lookAt(lit + 3).fx.star).toBe(STAR_RAYS.strength);
    // The pulse through the tree: the bulbs' lift, from what is left of the shot's first touch (the draft's
    // 0.2 * exp(-6 * lt), 29 frames in) to its most on the frame.
    expect(lookAt(lit - 1).lift).toBeCloseTo(0.2 * Math.exp((-6 * (lit - 1 - s09.startFrame)) / fps), 12);
    expect(lookAt(lit).lift).toBeGreaterThan(0.9);
    for (let f = lit + 1; f < s09.endFrame; f += 1) expect(lookAt(f).lift, `frame ${f}`).toBeLessThanOrEqual(lookAt(f - 1).lift);
  });

  it('leaves the glint on the ball and the wheel\'s beam to their own values, drawn at their place', () => {
    // S06: the ball seats on the second cue. The glint is at its most there (BALL_GLINT) and the frame has no flash.
    const seats = shot('S06').cues[1]!.frame;
    expect(lookAt(seats).flash).toBe(0);
    expect(lookAt(seats).fx.ballGlint).toBeGreaterThan(lookAt(seats - 1).fx.ballGlint);
    // S15: the beam flares a fifth of a second in, as the pan lands (STUDIO_WIDE), and the frame has no flash.
    const lands = shot('S15').startFrame + Math.round(0.2 * fps);
    expect(lookAt(shot('S15').startFrame).flash).toBe(0);
    expect(lookAt(lands).flash).toBe(0);
    expect(lookAt(lands).fx.beamFlare).toBeGreaterThan(lookAt(lands - 1).fx.beamFlare);
  });
});

describe('the lift of the bulbs in S09: a touch on the shot\'s first frame and the pulse through the tree as the star lights', () => {
  const s09 = shot('S09');
  const lit = s09.cues[1]!.frame;

  it('has the draft\'s own numbers: 0.2 on the shot\'s first frame dying at 6 a second, and 0.9 on the frame the star lights dying at 4.5', () => {
    expect(draftCase('S09')).toContain(`const bk = tau < 0 ? 0 : Math.exp(-tau * ${STAR_PULSE.rate});`);
    expect(draftCase('S09')).toContain(`st.boost = 1 + ${STAR_PULSE.first} * hit(lt, 0, ${STAR_PULSE.firstRate}) + ${STAR_PULSE.strength} * bk;`);
    expect(STAR_PULSE).toEqual({ first: 0.2, firstRate: 6, strength: 0.9, rate: 4.5 });
    // The draft's `hit` is 1 at its moment and dies by exp at its rate (film.js line 58).
    expect(draft).toContain('const hit = (x, x0, k = 8) => x < x0 - 1e-9 ? 0 : Math.exp(-(x - x0) * k);');
  });

  it('is the bulbs\' lift at every frame of the shot: the whole sum of the draft\'s line, boost less 1', () => {
    // No part of the sum is dropped, however small (the lead's ruling of Dec 12, 8:48 AM MT: every lift on the
    // timeline is the draft's sum whole).
    for (let f = s09.startFrame; f < s09.endFrame; f += 1) {
      // Seconds into the shot, and seconds since the star lit: boost - 1 = 0.2 * exp(-6 * lt) + 0.9 * bk, with
      // bk = exp(-4.5 * tau) from tau = 0 on and nothing before.
      const lt = (f - s09.startFrame) / fps;
      const tau = (f - lit) / fps;
      const first = Math.exp(-6 * lt);
      const bk = tau < 0 ? 0 : Math.exp(-4.5 * tau);
      expect(lookAt(f).lift, `frame ${f}`).toBeCloseTo(0.2 * first + 0.9 * bk, 12);
      // Against the draft's sum with nothing left out: no further off than the rounding of the sums.
      expect(Math.abs(lookAt(f).lift - (0.2 * first + 0.9 * bk)), `frame ${f}`).toBeLessThan(1e-12);
    }
    // The first frame has the 0.2 whole, and the frame the star lights the 0.9 whole with what is left of the 0.2:
    // 0.2 * exp(-6 * 30 / 30) = 0.0005, the star lighting 30 frames into the shot.
    expect(lookAt(s09.startFrame).lift).toBe(0.2);
    expect(lookAt(lit).lift).toBeCloseTo(0.9 + 0.2 * Math.exp((-6 * (lit - s09.startFrame)) / fps), 12);
    // The touch of the first frame is still in the sum when the star lights. exp(-6 * lt) is under 1 / 255 from
    // lt = ln(255) / 6 = 0.924 s on, 28 frames into the shot and before the star lights: on that frame the lift is
    // the draft's 0.2 * exp(-6 * 28 / 30) = 0.0007, and on the frame before the star lights 0.2 * exp(-6 * 29 / 30).
    const under = s09.startFrame + Math.ceil((Math.log(255) / 6) * fps);
    expect(lookAt(under).lift).toBeCloseTo(0.2 * Math.exp((-6 * (under - s09.startFrame)) / fps), 12);
    expect(under).toBeLessThan(lit);
    expect(lookAt(lit - 1).lift).toBeCloseTo(0.2 * Math.exp((-6 * (lit - 1 - s09.startFrame)) / fps), 12);
    expect(lookAt(lit - 1).lift).toBeGreaterThan(0);
    // On the shot's last frame the pulse is still there: 29 frames on, 0.9 * exp(-4.5 * 29 / 30) is a little over 0.01.
    expect(lookAt(s09.endFrame - 1).lift).toBeGreaterThan(0.01);
  });
});

describe('the light the tree\'s own bulbs throw, shot by shot', () => {
  // The draft's own helpers, word for word (film.js line 54, 58 and 60, and its util.js).
  const tb = (bar: number, b = 1): number => ((bar - 1) * 4 + (b - 1)) * beat;
  const clamp = (x: number): number => Math.min(1, Math.max(0, x));
  const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
  const hit = (x: number, x0: number, k = 8): number => (x < x0 - 1e-9 ? 0 : Math.exp(-(x - x0) * k));
  const breath = (t: number): number => 1 + 0.16 * Math.cos((Math.PI * 2 * (t - tb(30, 3))) / 2) * smoothstep((t - tb(29, 3)) / 1.5);
  // The draft's own pulses, word for word, by the seconds into the shot and the film's seconds: what its lines name
  // k61 (S03), kk (S05, S13, S14, S17), bk (S09), s2 (S10), d0 and pu (S11), pk (S12), D and br (S19), br (S20).
  const k61 = (t: number): number => hit(t, tb(6), 4.5);
  const kk05 = (lt: number): number => { const i = Math.min(3, Math.floor(lt / 0.5)), k = lt - i * 0.5; return Math.exp(-k * 7); };
  const bk = (t: number): number => { const tau = t - tb(14, 3); return tau < 0 ? 0 : Math.exp(-tau * 4.5); };
  const s2 = (t: number): number => { const sk = clamp((t - tb(16)) / 1.5); return sk * sk; };
  const pu = (lt: number): number => { const bi = Math.floor(lt / beat + 1e-6); return bi === 0 ? 0 : (bi % 2 === 0 ? 0.55 : 0.26) * Math.exp(-(lt - bi * beat) * 7); };
  const d0 = (lt: number): number => Math.exp(-lt * 3.5);
  const pk = (lt: number): number => Math.exp(-((lt / beat + 1e-6) % 1) * beat * 7);
  const kk13 = (lt: number): number => { const i = Math.min(3, Math.floor(lt)), k = lt - i; return Math.exp(-k * 6); };
  const kk14 = (lt: number): number => { const i = Math.min(3, Math.floor(lt)), k = lt - i; return i > 0 && i < 3 ? hit(k, 0.5, 6) : 0; };
  const kk17 = (lt: number): number => hit(lt, 0.2, 4);
  const T11 = tb(11);
  const T12 = tb(12);
  const kk07 = (t: number): number => {
    const pi = t < T12 ? Math.floor((t - T11) / 0.25) : 8 + Math.floor((t - T12) / 0.125), last = t < T12 ? T11 + pi * 0.25 : T12 + (pi - 8) * 0.125;
    return Math.exp(-(t - last) * (t < T12 ? 9 : 14));
  };
  const kk08 = (lt: number): number => hit(lt, 0, 6) + hit(lt, 1.0, 6);
  const D = (lt: number): number => { const lamp = 1 - 0.97 * smoothstep(lt / 1.3); return 1 - lamp; };
  /** The value the draft's `st` is born with, read off its own line (film.js line 66 to 68): what a word stands at where no shot's line sets it. */
  const born = (word: string): number => {
    const birth = draft.slice(draft.indexOf('const st = { s, lt, u,'), draft.indexOf('fx: {} };'));
    const found = birth.match(new RegExp(`\\b${word}: (-?\\d+(?:\\.\\d+)?),`));
    return found ? Number(found[1]) : NaN;
  };
  /** Every frame of the film against a table of the draft's sums: the sum where the draft sets the word, held from the photo on, the draft's birth value on every other frame. */
  const everyFrame = (read: (f: number) => number, sums: Record<string, (lt: number, t: number) => number>, born: number): void => {
    for (let f = 0; f < tl.frames; f += 1) {
      const { code, t } = drawn(f);
      const sum = sums[code];
      if (sum) expect(read(f), `frame ${f}`).toBeCloseTo(sum(t - shot(code).startFrame / fps, t), 12);
      else expect(read(f), `frame ${f}`).toBe(born);
    }
  };

  it('names each pulse as the draft does', () => {
    expect(draftCase('S03')).toContain('const k61 = hit(t, tb(6), 4.5),');
    expect(draftCase('S05')).toContain('const i = Math.min(3, Math.floor(lt / 0.5)), k = lt - i * 0.5,');
    expect(draftCase('S05')).toContain('kk = Math.exp(-k * 7);');
    expect(draft).toContain('const T11 = tb(11), T12 = tb(12),');
    expect(draftCase('S07')).toContain('const pi = t < T12 ? Math.floor((t - T11) / 0.25) : 8 + Math.floor((t - T12) / 0.125), last = t < T12 ? T11 + pi * 0.25 : T12 + (pi - 8) * 0.125;');
    expect(draftCase('S07')).toContain('const kk = Math.exp(-(t - last) * (t < T12 ? 9 : 14));');
    expect(draftCase('S08')).toContain('const kk = hit(lt, 0, 6) + hit(lt, 1.0, 6);');
    expect(draftCase('S09')).toContain('const tau = t - tb(14, 3);');
    expect(draftCase('S09')).toContain('const bk = tau < 0 ? 0 : Math.exp(-tau * 4.5);');
    expect(draftCase('S10')).toContain('const sk = clamp((t - tb(16)) / 1.5), s2 = sk * sk;');
    expect(draftCase('S11')).toContain('const bi = Math.floor(lt / BEAT + 1e-6), pu = bi === 0 ? 0 : (bi % 2 === 0 ? 0.55 : 0.26) * Math.exp(-(lt - bi * BEAT) * 7), d0 = Math.exp(-lt * 3.5);');
    expect(draftCase('S12')).toContain('pk = Math.exp(-((lt / BEAT + 1e-6) % 1) * BEAT * 7);');
    expect(draftCase('S13')).toContain('const i = Math.min(3, Math.floor(lt)), k = lt - i,');
    expect(draftCase('S13')).toContain('kk = Math.exp(-k * 6);');
    expect(draftCase('S14')).toContain('const k = lt - i, kk = i > 0 && i < 3 ? hit(k, 0.5, 6) : 0;');
    expect(draftCase('S17')).toContain('const kk = hit(lt, 0.2, 4);');
    expect(draftCase('S19')).toContain('st.lamp = 1 - 0.97 * smooth(lt / 1.3);');
    expect(draftCase('S19')).toContain('const D = 1 - st.lamp, br = breath(t);');
    expect(draftCase('S20')).toContain('const br = breath(t);');
    expect(draft).toContain('const hit = (x, x0, k = 8) => x < x0 - 1e-9 ? 0 : Math.exp(-(x - x0) * k);');
    expect(draft).toContain('const breath = (t) => 1 + 0.16 * Math.cos(TAU * (t - tb(30, 3)) / 2) * smooth((t - tb(29, 3)) / 1.5);');
  });

  describe('the lift of the bulbs above their steady glow (the draft\'s boost, less the 1 it is born with)', () => {
    // The draft's own sums, word for word (film.js, `st.boost = ` in each case, and `st.boost *= br` in S19 and S20).
    const boost: Record<string, (lt: number, t: number) => number> = {
      S03: (_lt, t) => { const tp = t - tb(6, 3), pass = tp < 0 ? 0 : smoothstep(tp / 0.12) * (1 - smoothstep((tp - 0.6) / 0.4)); return 1 + 0.9 * k61(t) + 0.25 * pass; },
      S04: (lt) => { const i = Math.min(3, Math.floor(lt / 0.5)), k = (lt - i * 0.5) / 0.5; return 1 + 0.3 * Math.exp(-k * 0.5 * 7); },
      S05: (lt) => 1 + 0.4 * kk05(lt),
      S06: (lt) => { const seat = hit(lt, 1.0, 4.5); return 1 + 0.12 * hit(lt, 0, 6) + 0.22 * seat + 0.1 * hit(lt, 2.0, 6) + 0.08 * hit(lt, 3.0, 6); },
      S07: (_lt, t) => 1 + (t < T12 ? 0.24 : 0.12) * kk07(t),
      S08: (lt) => 1 + 0.3 * kk08(lt),
      S09: (lt, t) => 1 + 0.2 * hit(lt, 0, 6) + 0.9 * bk(t),
      S10: (_lt, t) => 1 + 1.1 * s2(t),
      S11: (lt) => 1 + 1.3 * d0(lt) + pu(lt),
      S12: (lt) => 1.15 + 0.3 * pk(lt),
      S13: (lt) => 1 + 0.3 * kk13(lt),
      S14: (lt) => 1 + 0.5 * kk14(lt),
      S17: (lt) => 1.1 + 0.6 * kk17(lt),
      S19: (lt, t) => { const lamp = 1 - 0.97 * smoothstep(lt / 1.3); let b = lerp(1.35, 1, lamp); b *= breath(t); return b; },
      S20: (_lt, t) => { let b = 1.35; b *= breath(t); return b; },
    };
    /** The shots whose boost the draft multiplies by the breath of Fade. The bulbs breathe by their motion; the lift has the boost without it. */
    const breathes = ['S19', 'S20'];

    it('has the approved draft\'s own numbers, read from its source', () => {
      const B = BOOST;
      expect(draftCase('S03')).toContain(`tp = t - tb(${B.S03.passBar}, ${B.S03.passBeat}), pass = tp < 0 ? 0 : smooth(tp / ${B.S03.passIn}) * (1 - smooth((tp - ${B.S03.passHold}) / ${B.S03.passOut}));`);
      expect(draftCase('S03')).toContain(`st.boost = 1 + ${B.S03.more} * k61 + ${B.S03.pass} * pass;`);
      expect(draftCase('S04')).toContain(`const i = Math.min(3, Math.floor(lt / ${BULB_STAR.every})), k = (lt - i * ${BULB_STAR.every}) / ${BULB_STAR.every},`);
      expect(draftCase('S04')).toContain(`st.boost = 1 + ${B.S04.more} * Math.exp(-k * ${BULB_STAR.every} * ${BULB_STAR.rate});`);
      expect(draftCase('S05')).toContain(`st.boost = 1 + ${B.S05.more} * kk;`);
      expect(draftCase('S06')).toContain(`{ const seat = hit(lt, ${LEAKS.S06.seatAfter.toFixed(1)}, ${LEAKS.S06.seatRate});`);
      expect(draftCase('S06')).toContain(`st.boost = 1 + ${B.S06.first} * hit(lt, 0, ${B.S06.rate}) + ${B.S06.seat} * seat + ${B.S06.third} * hit(lt, ${B.S06.thirdAfter.toFixed(1)}, ${B.S06.rate}) + ${B.S06.fourth} * hit(lt, ${B.S06.fourthAfter.toFixed(1)}, ${B.S06.rate});`);
      expect(draftCase('S07')).toContain(`st.boost = 1 + (t < T12 ? ${B.S07.more} : ${B.S07.moreFast}) * kk;`);
      expect(draftCase('S08')).toContain(`st.boost = 1 + ${B.S08.more} * kk;`);
      expect(draftCase('S09')).toContain(`st.boost = 1 + ${STAR_PULSE.first} * hit(lt, 0, ${STAR_PULSE.firstRate}) + ${STAR_PULSE.strength} * bk;`);
      expect(draftCase('S10')).toContain(`st.boost = 1 + ${B.S10.more} * s2;`);
      expect(B.S11.pulse).toBe(1);
      expect(draftCase('S11')).toContain(`st.boost = 1 + ${B.S11.drop} * d0 + pu;`);
      expect(draftCase('S12')).toContain(`st.boost = ${(1 + B.S12.base).toFixed(2)} + ${B.S12.more} * pk;`);
      expect(draftCase('S13')).toContain(`st.boost = 1 + ${B.S13.more} * kk;`);
      expect(draftCase('S14')).toContain(`st.boost = 1 + ${B.S14.more} * kk;`);
      expect(draftCase('S17')).toContain(`st.boost = ${(1 + B.S17.base).toFixed(1)} + ${B.S17.more} * kk;`);
      expect(draftCase('S19')).toContain(`st.boost = lerp(${(1 + B.S19.to).toFixed(2)}, 1, st.lamp);`);
      expect(draftCase('S20')).toContain(`st.boost = ${(1 + B.S20.base).toFixed(2)};`);
      // The breath: the draft multiplies the boost by it in S19 and S20 and in no other shot.
      for (const code of Object.keys(boost)) expect(draftCase(code).includes('st.boost *= br;'), code).toBe(breathes.includes(code));
      // No other shot of the draft sets it, the 17 lines that set it are these, it is born at 1, and the program's
      // tables have these shots and no other (S09's is STAR_PULSE).
      expect(draftCasesSetting('boost')).toEqual(Object.keys(boost));
      expect((draft.match(/st\.boost\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(Object.keys(boost).length + breathes.length);
      expect([...Object.keys(B), 'S09'].sort()).toEqual(Object.keys(boost));
      expect(born('boost')).toBe(1);
      for (const code of Object.keys(boost)) expect(onDraftSeconds(code), code).toBe(true);
    });

    it('is the draft\'s boost at every frame of the film, each shot by its own line, held from the photo on, and nothing where the draft sets none', () => {
      const photo = Math.round(snap * fps);
      expect(photo).toBe(shot('S20').cues[shot('S20').cues.length - 1]!.frame);
      for (let f = 0; f < tl.frames; f += 1) {
        // Before the photo each frame is its own shot's line at its own second. From the photo on the draft holds its
        // state at the photo's second (`drawn`), and the boost with it.
        const { code, t } = drawn(f);
        if (f < photo) expect(code, `frame ${f}`).toBe(lookAt(f).shot);
        const sum = boost[code];
        const lift = lookAt(f).lift;
        if (!sum) { expect(lift, `frame ${f}`).toBe(born('boost') - 1); continue; }
        const theirs = sum(t - shot(code).startFrame / fps, t);
        // S19 and S20: the draft's boost is ours times its breath. S09 is the draft's sum whole as the others are
        // (STAR_PULSE, its own test), to the rounding of the sums.
        if (breathes.includes(code)) expect((1 + lift) * breath(t), `frame ${f}`).toBeCloseTo(theirs, 12);
        else if (code === 'S09') expect(Math.abs(1 + lift - theirs), `frame ${f}`).toBeLessThan(1e-12);
        else expect(1 + lift, `frame ${f}`).toBeCloseTo(theirs, 12);
      }
    });

    it('lifts where the cut\'s cues are, and not as the snow lands in S18', () => {
      const at = (f: number): number => lookAt(f).lift;
      const s03 = shot('S03');
      const s11 = shot('S11');
      const s18 = shot('S18');
      // S03: nothing while the chase climbs, 0.9 on the frame every bulb is on (the second cue).
      for (let f = s03.startFrame; f < s03.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0);
      expect(at(s03.cues[1]!.frame)).toBeCloseTo(0.9, 12);
      // S04: 0.3 as each bulb's cut lands, four cuts.
      expect(shot('S04').cues.length).toBe(4);
      for (const c of shot('S04').cues) expect(at(c.frame), `frame ${c.frame}`).toBeCloseTo(0.3, 12);
      // S10: nothing until the riser starts on the second cue.
      for (let f = shot('S10').startFrame; f <= shot('S10').cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0);
      // S11: 1.3 on the drop, the film's strongest.
      expect(at(s11.startFrame)).toBeCloseTo(1.3, 12);
      for (let f = 0; f < tl.frames; f += 1) if (f !== s11.startFrame) expect(at(f), `frame ${f}`).toBeLessThan(1.3);
      // S12 stands at 0.15 and over the whole shot, S17 at 0.1 and over, S20 at 0.35 to the film's last frame.
      for (let f = shot('S12').startFrame; f < shot('S12').endFrame; f += 1) expect(at(f), `frame ${f}`).toBeGreaterThan(0.15);
      for (let f = shot('S17').startFrame; f < shot('S17').endFrame; f += 1) expect(at(f), `frame ${f}`).toBeGreaterThanOrEqual(0.1);
      for (let f = shot('S20').startFrame; f < tl.frames; f += 1) expect(at(f), `frame ${f}`).toBe(0.35);
      // S18: the draft sets no boost, and the cut's cue there is the snow's sparkle (the lead's ruling of Dec 12, 8:06 AM MT).
      for (let f = s18.startFrame; f < s18.endFrame; f += 1) expect(at(f), `frame ${f}`).toBe(0);
      expect(draftCase('S18')).not.toContain('st.boost');
    });
  });

  describe('the glow the bulbs lay on the tree about them (the draft\'s glowK)', () => {
    // The draft's own sums, word for word (film.js, `st.glowK = ` in each case).
    const glowK: Record<string, (lt: number, t: number) => number> = {
      S03: (_lt, t) => 1 + 0.35 * k61(t),
      S05: (lt) => 1 + 0.2 * kk05(lt),
      S09: (_lt, t) => 1 + 0.3 * bk(t),
      S10: (_lt, t) => 1 + 0.35 * s2(t),
      S11: (lt) => 1 + 0.45 * d0(lt) + 0.4 * pu(lt),
      S12: (lt) => 1.05 + 0.15 * pk(lt),
      S13: (lt) => 1 + 0.1 * kk13(lt),
      S14: (lt) => 1 + 0.2 * kk14(lt),
      S17: (lt) => 1.05 + 0.2 * kk17(lt),
      S19: (lt, t) => lerp(1, 1.06, D(lt)) * breath(t),
      S20: (_lt, t) => 1.06 * breath(t),
    };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const P = GLOW;
      expect(draftCase('S03')).toContain(`st.glowK = ${P.S03.base} + ${P.S03.more} * k61;`);
      expect(draftCase('S05')).toContain(`st.glowK = ${P.S05.base} + ${P.S05.more} * kk;`);
      expect(draftCase('S09')).toContain(`st.glowK = ${P.S09.base} + ${P.S09.more} * bk;`);
      expect(draftCase('S10')).toContain(`st.glowK = ${P.S10.base} + ${P.S10.more} * s2;`);
      expect(draftCase('S11')).toContain(`st.glowK = ${P.S11.base} + ${P.S11.drop} * d0 + ${P.S11.pulse} * pu;`);
      expect(draftCase('S12')).toContain(`st.glowK = ${P.S12.base} + ${P.S12.more} * pk;`);
      expect(draftCase('S13')).toContain(`st.glowK = ${P.S13.base} + ${P.S13.more} * kk;`);
      expect(draftCase('S14')).toContain(`st.glowK = ${P.S14.base} + ${P.S14.more} * kk;`);
      expect(draftCase('S17')).toContain(`st.glowK = ${P.S17.base} + ${P.S17.more} * kk;`);
      expect(draftCase('S19')).toContain(`st.glowK = lerp(${P.S19.from}, ${P.S19.to}, D) * br;`);
      expect(draftCase('S20')).toContain(`st.glowK = ${P.S20.base} * br;`);
      // No other shot of the draft sets it, no line changes it but by `=`, it is born at 1, and the program's table has these shots and no other.
      expect(draftCasesSetting('glowK')).toEqual(Object.keys(glowK));
      expect(Object.keys(P)).toEqual(Object.keys(glowK));
      expect((draft.match(/st\.glowK\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(Object.keys(glowK).length);
      expect(draft).toContain('shift: 0, glowK: 1, spill: 1,');
      expect(born('glowK')).toBe(1);
      // The birth line is read whole: its first word and its last number are found, and a word it has not is not.
      expect(born('lamp')).toBe(1);
      expect(born('bulbPop')).toBe(1);
      expect(born('waveK')).toBe(31.4);
      expect(born('glowK2')).toBeNaN();
      for (const code of Object.keys(glowK)) expect(onDraftSeconds(code), code).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft sets it in, held from the photo on, the value it is born with on every other', () => {
      everyFrame((f) => lookAt(f).treeLight.glow, glowK, born('glowK'));
    });

    it('swells where the cut\'s cues are: every bulb on in S03, the star of S09, the drop of S11', () => {
      const at = (f: number): number => lookAt(f).treeLight.glow;
      const s03 = shot('S03');
      const s09 = shot('S09');
      const s11 = shot('S11');
      // S03: 1 while the chase climbs, 1 and 0.35 on the frame every bulb is on (the second cue), dying from there.
      for (let f = s03.startFrame; f < s03.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(1);
      expect(at(s03.cues[1]!.frame)).toBeCloseTo(1.35, 12);
      for (let f = s03.cues[1]!.frame + 1; f < s03.endFrame; f += 1) expect(at(f), `frame ${f}`).toBeLessThan(at(f - 1));
      // S09: 1 until the star lights on the second cue, 1 and 0.3 on that frame.
      for (let f = s09.startFrame; f < s09.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(1);
      expect(at(s09.cues[1]!.frame)).toBeCloseTo(1.3, 12);
      // S11: 1 and 0.45 on the drop, the film's strongest; nowhere else is it as strong.
      expect(at(s11.startFrame)).toBeCloseTo(1.45, 12);
      for (let f = 0; f < tl.frames; f += 1) if (f !== s11.startFrame) expect(at(f), `frame ${f}`).toBeLessThan(1.45);
    });
  });

  describe('the soft haze about the bulbs (the draft\'s haze)', () => {
    // The draft's own sums, word for word (film.js, `st.haze = ` in each case).
    const haze: Record<string, (lt: number, t: number) => number> = {
      S03: (_lt, t) => 0.6 + 1.0 * k61(t),
      S05: (lt) => 0.7 + 0.5 * kk05(lt),
      S07: () => 0.6,
      S08: () => 0.6,
      S09: (_lt, t) => 0.6 + 0.9 * bk(t),
      S11: (lt) => 0.8 + 1.1 * d0(lt) + 0.7 * pu(lt),
      S12: (lt) => 0.9 + 0.3 * pk(lt),
      S13: (lt) => 0.7 + 0.3 * kk13(lt),
      S14: (lt) => 0.7 + 0.5 * kk14(lt),
      S17: (lt) => 0.9 + 0.4 * kk17(lt),
      S19: (lt, t) => lerp(0.6, 1.1, D(lt)) * breath(t),
      S20: (_lt, t) => 1.1 * breath(t),
    };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const P = HAZE.by;
      expect(draftCase('S03')).toContain(`st.haze = ${P.S03.base} + ${P.S03.more.toFixed(1)} * k61;`);
      expect(draftCase('S05')).toContain(`st.haze = ${P.S05.base} + ${P.S05.more} * kk;`);
      expect(draftCase('S07')).toContain(`st.haze = ${P.S07.base};`);
      expect(draftCase('S08')).toContain(`st.haze = ${P.S08.base};`);
      expect(draftCase('S09')).toContain(`st.haze = ${P.S09.base} + ${P.S09.more} * bk;`);
      expect(draftCase('S11')).toContain(`st.haze = ${P.S11.base} + ${P.S11.drop} * d0 + ${P.S11.pulse} * pu;`);
      expect(draftCase('S12')).toContain(`st.haze = ${P.S12.base} + ${P.S12.more} * pk;`);
      expect(draftCase('S13')).toContain(`st.haze = ${P.S13.base} + ${P.S13.more} * kk;`);
      expect(draftCase('S14')).toContain(`st.haze = ${P.S14.base} + ${P.S14.more} * kk;`);
      expect(draftCase('S17')).toContain(`st.haze = ${P.S17.base} + ${P.S17.more} * kk;`);
      expect(draftCase('S19')).toContain(`st.haze = lerp(${P.S19.from}, ${P.S19.to}, D) * br;`);
      expect(draftCase('S20')).toContain(`st.haze = ${P.S20.base} * br;`);
      // No other shot of the draft sets it, no line changes it but by `=`, the program's table has these shots and no
      // other, and where none sets it the program has the value the draft's state is born with, read off its line.
      expect(draftCasesSetting('haze')).toEqual(Object.keys(haze));
      expect(Object.keys(P)).toEqual(Object.keys(haze));
      expect((draft.match(/st\.haze\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(Object.keys(haze).length);
      expect(HAZE.born).toBe(born('haze'));
      expect(born('haze')).toBe(0.5);
      for (const code of Object.keys(haze)) expect(onDraftSeconds(code), code).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft sets it in, held from the photo on, the value it is born with on every other', () => {
      everyFrame((f) => lookAt(f).treeLight.haze, haze, born('haze'));
    });

    it('swells where the cut\'s cues are, and stands at its birth value through the riser of S10, where the draft sets none', () => {
      const at = (f: number): number => lookAt(f).treeLight.haze;
      const s03 = shot('S03');
      const s09 = shot('S09');
      const s10 = shot('S10');
      const s11 = shot('S11');
      // S03: 0.6 while the chase climbs, 0.6 and 1.0 on the frame every bulb is on (the second cue).
      for (let f = s03.startFrame; f < s03.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0.6);
      expect(at(s03.cues[1]!.frame)).toBeCloseTo(1.6, 12);
      // S09: 0.6 until the star lights on the second cue, 0.6 and 0.9 on that frame.
      for (let f = s09.startFrame; f < s09.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0.6);
      expect(at(s09.cues[1]!.frame)).toBeCloseTo(1.5, 12);
      // S10: 0.5 on every frame.
      for (let f = s10.startFrame; f < s10.endFrame; f += 1) expect(at(f), `frame ${f}`).toBe(0.5);
      // S11: 0.8 and 1.1 on the drop, the film's strongest; nowhere else is it as strong.
      expect(at(s11.startFrame)).toBeCloseTo(1.9, 12);
      for (let f = 0; f < tl.frames; f += 1) if (f !== s11.startFrame) expect(at(f), `frame ${f}`).toBeLessThan(1.9);
    });
  });

  describe('the glow in the air round the tree (the draft\'s aura)', () => {
    // The draft's own sums, word for word (film.js, `st.aura = ` in each case, and `st.aura *= 1 - k` at the end of S10).
    const aura: Record<string, (lt: number, t: number) => number> = {
      S03: (_lt, t) => 0.6 + 0.8 * k61(t),
      S05: (lt) => 0.7 + 0.5 * kk05(lt),
      S09: (_lt, t) => 0.6 + 0.8 * bk(t),
      S10: (lt, t) => {
        let a = 0.6 + 0.8 * s2(t);
        if (lt >= 3.5 - 2 / 30 - 1e-6) { const k = clamp((lt - 3.5 + 2 / 30 + 1e-6) / (2 / 30)); a *= 1 - k; }
        return a;
      },
      S11: (lt) => 0.8 + 1.3 * d0(lt) + 0.7 * pu(lt),
      S12: () => 0.9,
      S13: (lt) => 0.7 + 0.6 * kk13(lt),
      S14: () => 0.7,
      S17: () => 0.9,
      S19: (lt, t) => lerp(0.6, 1.0, D(lt)) * breath(t),
      S20: (_lt, t) => 1.0 * breath(t),
    };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const P = AURA.by;
      expect(draftCase('S03')).toContain(`st.aura = ${P.S03.base} + ${P.S03.more} * k61;`);
      expect(draftCase('S05')).toContain(`st.aura = ${P.S05.base} + ${P.S05.more} * kk;`);
      expect(draftCase('S09')).toContain(`st.aura = ${P.S09.base} + ${P.S09.more} * bk;`);
      expect(draftCase('S10')).toContain(`st.aura = ${P.S10.base} + ${P.S10.more} * s2;`);
      expect(draftCase('S10')).toContain(`if (lt >= ${RISER.outAt} - 2 / 30 - 1e-6) { const k = clamp((lt - ${RISER.outAt} + 2 / 30 + 1e-6) / (2 / 30));`);
      expect(RISER.outSeconds).toBe(2 / 30);
      expect(draftCase('S10')).toContain('st.aura *= 1 - k;');
      expect(draftCase('S11')).toContain(`st.aura = ${P.S11.base} + ${P.S11.drop} * d0 + ${P.S11.pulse} * pu;`);
      expect(draftCase('S12')).toContain(`st.aura = ${P.S12.base};`);
      expect(draftCase('S13')).toContain(`st.aura = ${P.S13.base} + ${P.S13.more} * kk;`);
      expect(draftCase('S14')).toContain(`st.aura = ${P.S14.base};`);
      expect(draftCase('S17')).toContain(`st.aura = ${P.S17.base};`);
      expect(draftCase('S19')).toContain(`st.aura = lerp(${P.S19.from}, ${P.S19.to.toFixed(1)}, D) * br;`);
      expect(draftCase('S20')).toContain(`st.aura = ${P.S20.base.toFixed(1)} * br;`);
      // No other shot of the draft sets it, one line more changes it (the out of S10), the program's table has these
      // shots and no other, and where none sets it the program has the value the draft's state is born with.
      expect(draftCasesSetting('aura')).toEqual(Object.keys(aura));
      expect(Object.keys(P)).toEqual(Object.keys(aura));
      expect((draft.match(/st\.aura\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(Object.keys(aura).length + 1);
      expect(AURA.born).toBe(born('aura'));
      expect(born('aura')).toBe(0.5);
      for (const code of Object.keys(aura)) expect(onDraftSeconds(code), code).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft sets it in, held from the photo on, the value it is born with on every other', () => {
      everyFrame((f) => lookAt(f).treeLight.aura, aura, born('aura'));
    });

    it('swells where the cut\'s cues are, and goes out with every light at the end of S10', () => {
      const at = (f: number): number => lookAt(f).treeLight.aura;
      const s03 = shot('S03');
      const s10 = shot('S10');
      const s11 = shot('S11');
      // S03: 0.6 while the chase climbs, 0.6 and 0.8 on the frame every bulb is on (the second cue).
      for (let f = s03.startFrame; f < s03.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0.6);
      expect(at(s03.cues[1]!.frame)).toBeCloseTo(1.4, 12);
      // S10: 0.6 until the riser starts on the second cue, rising with it, and nothing from the frame every light
      // is out (the third cue) to the shot's end.
      for (let f = s10.startFrame; f <= s10.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0.6);
      for (let f = s10.cues[1]!.frame + 1; f < s10.cues[2]!.frame - 2; f += 1) expect(at(f), `frame ${f}`).toBeGreaterThan(at(f - 1));
      for (let f = s10.cues[2]!.frame; f < s10.endFrame; f += 1) expect(at(f), `frame ${f}`).toBe(0);
      // S11: 0.8 and 1.3 on the drop, the film's strongest; nowhere else is it as strong.
      expect(at(s11.startFrame)).toBeCloseTo(2.1, 12);
      for (let f = 0; f < tl.frames; f += 1) if (f !== s11.startFrame) expect(at(f), `frame ${f}`).toBeLessThan(2.1);
    });
  });

  describe('how strong the room\'s fire burns (the draft\'s fireK)', () => {
    // The draft's own sums, word for word (film.js, `st.fireK = ` in each case; in S10 it is set at the out alone).
    const fireK: Record<string, (lt: number, t: number) => number> = {
      S01: () => 1.3,
      S02: () => 1.2,
      S10: (lt) => {
        let v = born('fireK');
        if (lt >= 3.5 - 2 / 30 - 1e-6) { const k = clamp((lt - 3.5 + 2 / 30 + 1e-6) / (2 / 30)); v = 1 - k; }
        return v;
      },
      S11: (lt) => 1.15 + 0.5 * d0(lt),
      S12: () => 1.2,
      S19: (lt) => lerp(1.1, 1.0, D(lt)),
      S20: () => 1.0,
    };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const P = FIRE.by;
      expect(draftCase('S01')).toContain(`st.fireK = ${P.S01.base};`);
      expect(draftCase('S02')).toContain(`st.fireK = ${P.S02.base};`);
      expect(draftCase('S10')).toContain(`if (lt >= ${RISER.outAt} - 2 / 30 - 1e-6) { const k = clamp((lt - ${RISER.outAt} + 2 / 30 + 1e-6) / (2 / 30));`);
      expect(RISER.outSeconds).toBe(2 / 30);
      expect(draftCase('S10')).toContain('st.fireK = 1 - k;');
      expect(draftCase('S11')).toContain(`st.fireK = ${P.S11.base} + ${P.S11.drop} * d0;`);
      expect(draftCase('S12')).toContain(`st.fireK = ${P.S12.base};`);
      expect(draftCase('S19')).toContain(`st.fireK = lerp(${P.S19.from}, ${P.S19.to.toFixed(1)}, D);`);
      expect(draftCase('S20')).toContain(`st.fireK = ${P.S20.base.toFixed(1)};`);
      // No other shot of the draft sets it and no other line changes it; the program's table has these shots but
      // for S10, whose one line is the out; and where none sets it the program has the value the draft's state is
      // born with.
      expect(draftCasesSetting('fireK')).toEqual(Object.keys(fireK));
      expect([...Object.keys(P), 'S10'].sort()).toEqual(Object.keys(fireK));
      expect((draft.match(/st\.fireK\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(Object.keys(fireK).length);
      expect(FIRE.born).toBe(born('fireK'));
      expect(born('fireK')).toBe(1);
      for (const code of Object.keys(fireK)) expect(onDraftSeconds(code), code).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft sets it in, held from the photo on, the value it is born with on every other', () => {
      everyFrame((f) => lookAt(f).roomLight.fire, fireK, born('fireK'));
    });

    it('burns up on the drop and goes out with every light at the end of S10', () => {
      const at = (f: number): number => lookAt(f).roomLight.fire;
      const s10 = shot('S10');
      const s11 = shot('S11');
      // S10: as the room has it until the out, half on the frame after the out starts, nothing from the frame every
      // light is out (the third cue) to the shot's end.
      for (let f = s10.startFrame; f < s10.cues[2]!.frame - 2; f += 1) expect(at(f), `frame ${f}`).toBe(1);
      expect(at(s10.cues[2]!.frame - 1)).toBeCloseTo(0.5, 4);
      for (let f = s10.cues[2]!.frame; f < s10.endFrame; f += 1) expect(at(f), `frame ${f}`).toBe(0);
      // S11: 1.15 and 0.5 on the drop, the film's strongest; nowhere else is it as strong.
      expect(at(s11.startFrame)).toBeCloseTo(1.65, 12);
      for (let f = 0; f < tl.frames; f += 1) if (f !== s11.startFrame) expect(at(f), `frame ${f}`).toBeLessThan(1.65);
    });
  });

  // What the draft's twinkle and sparks ride, word for word: `pass` (S03), `sk` (S10), `e2` (S12).
  const pass = (t: number): number => { const tp = t - tb(6, 3); return tp < 0 ? 0 : smoothstep(tp / 0.12) * (1 - smoothstep((tp - 0.6) / 0.4)); };
  const sk = (t: number): number => clamp((t - tb(16)) / 1.5);
  const e2 = (lt: number): number => smoothstep((lt - 2.0) / 0.2);

  describe('how deep each bulb twinkles (the draft\'s twinkle)', () => {
    // The draft's own sums, word for word (film.js, `st.twinkle = ` in each case).
    const twinkle: Record<string, (lt: number, t: number) => number> = {
      S03: (_lt, t) => 0.28 + 0.4 * pass(t),
      S04: () => 0.45,
      S06: () => 0.5,
      S10: (_lt, t) => 0.5 + 0.3 * sk(t),
      S12: (lt) => 0.28 + 0.4 * e2(lt),
      S16: () => 0.85,
      S17: () => 0.45,
      S18: () => 0.45,
      S19: () => 0.2,
      S20: () => 0.2,
    };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const P = TWINKLE.by;
      expect(draftCase('S03')).toContain(`tp = t - tb(${BOOST.S03.passBar}, ${BOOST.S03.passBeat}), pass = tp < 0 ? 0 : smooth(tp / ${BOOST.S03.passIn}) * (1 - smooth((tp - ${BOOST.S03.passHold}) / ${BOOST.S03.passOut}));`);
      expect(draftCase('S10')).toContain(`const sk = clamp((t - tb(${RISER.fromBar})) / ${RISER.seconds}),`);
      expect(draftCase('S12')).toContain(`e2 = smooth((lt - ${S12_TWINKLE.at.toFixed(1)}) / ${S12_TWINKLE.over}),`);
      expect(draftCase('S03')).toContain(`st.twinkle = ${P.S03.base} + ${P.S03.more} * pass;`);
      expect(draftCase('S04')).toContain(`st.twinkle = ${P.S04.base};`);
      expect(draftCase('S06')).toContain(`st.twinkle = ${P.S06.base};`);
      expect(draftCase('S10')).toContain(`st.twinkle = ${P.S10.base} + ${P.S10.more} * sk;`);
      expect(draftCase('S12')).toContain(`st.twinkle = ${P.S12.base} + ${P.S12.more} * e2;`);
      expect(draftCase('S16')).toContain(`st.twinkle = ${P.S16.base};`);
      expect(draftCase('S17')).toContain(`st.twinkle = ${P.S17.base};`);
      expect(draftCase('S18')).toContain(`st.twinkle = ${P.S18.base};`);
      expect(draftCase('S19')).toContain(`st.twinkle = ${P.S19.base};`);
      expect(draftCase('S20')).toContain(`st.twinkle = ${P.S20.base};`);
      // No other shot of the draft sets it and no other line changes it, the program's table has these shots and no
      // other, and where none sets it the program has the value the draft's state is born with.
      expect(draftCasesSetting('twinkle')).toEqual(Object.keys(twinkle));
      expect(Object.keys(P)).toEqual(Object.keys(twinkle));
      expect((draft.match(/st\.twinkle\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(Object.keys(twinkle).length);
      expect(TWINKLE.born).toBe(born('twinkle'));
      expect(born('twinkle')).toBe(0.28);
      for (const code of Object.keys(twinkle)) expect(onDraftSeconds(code), code).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft sets it in, held from the photo on, the value it is born with on every other', () => {
      everyFrame((f) => lookAt(f).treeLight.twinkle, twinkle, born('twinkle'));
    });

    it('deepens where the cut\'s cues say Sparkle and Twinkle', () => {
      const at = (f: number): number => lookAt(f).treeLight.twinkle;
      const s03 = shot('S03');
      const s12 = shot('S12');
      // S03: 0.28 until the sparkle pass on the third cue, then deeper, 0.28 and 0.4 at the most.
      for (let f = s03.startFrame; f <= s03.cues[2]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0.28);
      expect(at(s03.cues[2]!.frame + 1)).toBeGreaterThan(0.28);
      expect(Math.max(...Array.from({ length: s03.frames }, (_, n) => at(s03.startFrame + n)))).toBeCloseTo(0.68, 12);
      // S12: 0.28 through the bar of Chase, to the second cue; 0.68 from a fifth of a second after it, 6 frames.
      for (let f = s12.startFrame; f <= s12.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0.28);
      for (let f = s12.cues[1]!.frame + 6; f < s12.endFrame; f += 1) expect(at(f), `frame ${f}`).toBeCloseTo(0.68, 12);
      // The film's deepest is the foil close-up, S16: 0.85.
      expect(Math.max(...Array.from({ length: tl.frames }, (_, f) => at(f)))).toBe(0.85);
      expect(at(shot('S16').startFrame)).toBe(0.85);
    });
  });

  describe('the sparks on the bulbs (the draft\'s spark)', () => {
    // The draft's own sums, word for word (film.js, `st.spark = ` in each case).
    const spark: Record<string, (lt: number, t: number) => number> = {
      S03: (_lt, t) => 1.4 * pass(t),
      S06: () => 0.22,
      S10: (_lt, t) => 0.5 + 1.5 * sk(t),
      S11: () => 0.7,
      S12: (lt) => 1.6 * e2(lt),
      S16: () => 1.0,
      S17: () => 1.0,
      S18: (lt) => (lt < 1.5 ? 0.8 : 0.2),
    };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const P = SPARK.by;
      expect(draftCase('S03')).toContain(`st.spark = ${P.S03.more} * pass;`);
      expect(P.S03.base).toBe(0);
      expect(draftCase('S06')).toContain(`st.spark = ${P.S06.base};`);
      expect(draftCase('S10')).toContain(`st.spark = ${P.S10.base} + ${P.S10.more} * sk;`);
      expect(draftCase('S11')).toContain(`st.spark = ${P.S11.base};`);
      expect(draftCase('S12')).toContain(`st.spark = ${P.S12.more} * e2;`);
      expect(P.S12.base).toBe(0);
      expect(draftCase('S16')).toContain(`st.spark = ${P.S16.base.toFixed(1)};`);
      expect(draftCase('S17')).toContain(`st.spark = ${P.S17.base.toFixed(1)};`);
      expect(draftCase('S18')).toContain(`st.spark = lt < ${SNOW_SPARKLE.hushAfter} ? ${P.S18.base} : ${P.S18.hush};`);
      // No other shot of the draft sets it and no other line changes it, the program's table has these shots and no
      // other, and where none sets it the program has the value the draft's state is born with.
      expect(draftCasesSetting('spark')).toEqual(Object.keys(spark));
      expect(Object.keys(P)).toEqual(Object.keys(spark));
      expect((draft.match(/st\.spark\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(Object.keys(spark).length);
      expect(SPARK.born).toBe(born('spark'));
      expect(born('spark')).toBe(0);
      for (const code of Object.keys(spark)) expect(onDraftSeconds(code), code).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft sets it in, held from the photo on, the value it is born with on every other', () => {
      everyFrame((f) => lookAt(f).treeLight.spark, spark, born('spark'));
    });

    it('comes with the sparkle pass, the riser and Twinkle, and falls to the hush in S18', () => {
      const at = (f: number): number => lookAt(f).treeLight.spark;
      const s03 = shot('S03');
      const s10 = shot('S10');
      const s12 = shot('S12');
      const s18 = shot('S18');
      // S03: none until the sparkle pass on the third cue, 1.4 at the most.
      for (let f = s03.startFrame; f <= s03.cues[2]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0);
      expect(Math.max(...Array.from({ length: s03.frames }, (_, n) => at(s03.startFrame + n)))).toBeCloseTo(1.4, 12);
      // S10: 0.5 until the riser starts on the second cue, 0.5 and 1.5 at the bar's end, the film's most.
      for (let f = s10.startFrame; f <= s10.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0.5);
      expect(at(s10.endFrame - 1)).toBe(2);
      expect(Math.max(...Array.from({ length: tl.frames }, (_, f) => at(f)))).toBe(2);
      // S12: none through the bar of Chase; 1.6 from a fifth of a second after the second cue, 6 frames.
      for (let f = s12.startFrame; f <= s12.cues[1]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0);
      for (let f = s12.cues[1]!.frame + 6; f < s12.endFrame; f += 1) expect(at(f), `frame ${f}`).toBeCloseTo(1.6, 12);
      // S18: 0.8 until the hush on the fourth cue, 0.2 from it.
      for (let f = s18.startFrame; f < s18.cues[3]!.frame; f += 1) expect(at(f), `frame ${f}`).toBe(0.8);
      for (let f = s18.cues[3]!.frame; f < s18.endFrame; f += 1) expect(at(f), `frame ${f}`).toBe(0.2);
    });
  });

  describe('the band of light that climbs the string on Chase (the draft\'s wave, waveK and waveP)', () => {
    // The draft's own sums, word for word (film.js line 116 and 117; its TAU is Math.PI * 2 and its BEAT the beat).
    const e1 = (lt: number): number => smoothstep(lt / 0.15) * (1 - smoothstep((lt - 1.85) / 0.15));
    const wave: Record<string, (lt: number, t: number) => number> = { S12: (lt) => 0.92 * e1(lt) };
    const waveK: Record<string, (lt: number, t: number) => number> = { S12: () => Math.PI * 2 * 5 };
    const waveP: Record<string, (lt: number, t: number) => number> = { S12: (lt) => (Math.PI * 2 * lt) / beat };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const W = WAVE.S12;
      expect(draftCase('S12')).toContain(`const e1 = smooth(lt / ${W.in}) * (1 - smooth((lt - ${W.outAt}) / ${W.out})),`);
      expect(draftCase('S12')).toContain(`st.wave = ${W.depth} * e1; st.waveK = TAU * ${W.bands}; st.waveP = TAU * lt / BEAT;`);
      expect(draft).toContain('const TAU = Math.PI * 2;');
      expect(draft).toContain('BEAT = PLAN.beat_s;');
      expect(draftPlan.beat_s).toBe(beat);
      // No other shot of the draft sets any of the three and no other line changes them, and where none sets them
      // the program has the values the draft's state is born with.
      for (const word of ['wave', 'waveK', 'waveP']) {
        expect(draftCasesSetting(word), word).toEqual(['S12']);
        expect((draft.match(new RegExp(`st\\.${word}\\s*[-+*/]?=(?!=)`, 'g')) ?? []).length, word).toBe(1);
      }
      expect(WAVE.born.wave).toBe(born('wave'));
      expect(born('wave')).toBe(0);
      expect(WAVE.born.waveK).toBe(born('waveK'));
      expect(born('waveK')).toBe(31.4);
      expect(WAVE.born.wavePhase).toBe(born('waveP'));
      expect(born('waveP')).toBe(0);
      expect(onDraftSeconds('S12')).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of S12, the values it is born with on every other', () => {
      everyFrame((f) => lookAt(f).treeLight.wave, wave, born('wave'));
      everyFrame((f) => lookAt(f).treeLight.waveK, waveK, born('waveK'));
      everyFrame((f) => lookAt(f).treeLight.wavePhase, waveP, born('waveP'));
    });

    it('stands through the bar of Chase, is gone as Twinkle comes, and climbs a band\'s length every beat', () => {
      const s12 = shot('S12');
      const at = (f: number) => lookAt(f).treeLight;
      // Nothing on the cut; whole from 0.15 s in, 5 frames, to 1.85 s in, the 55th frame; nothing from the second cue.
      expect(at(s12.startFrame).wave).toBe(0);
      for (let n = 5; n <= 55; n += 1) expect(at(s12.startFrame + n).wave, `frame ${n}`).toBeCloseTo(0.92, 12);
      for (let f = s12.cues[1]!.frame; f < s12.endFrame; f += 1) expect(at(f).wave, `frame ${f}`).toBe(0);
      // Five bands on the string; each climbs its own length, one whole turn, every beat.
      const beatFrames = beat * fps;
      for (let n = 0; n < 8; n += 1) expect(at(s12.startFrame + n * beatFrames).wavePhase, `beat ${n}`).toBeCloseTo(2 * Math.PI * n, 9);
      expect(at(s12.startFrame).waveK / (2 * Math.PI)).toBeCloseTo(5, 12);
    });
  });

  /** The draft's `st.lamp` in S19, word for word (film.js line 145). */
  const lamp19 = (lt: number): number => 1 - 0.97 * smoothstep(lt / 1.3);

  describe('how wide each bulb\'s glow stands (the draft\'s halo)', () => {
    // The draft's own sums, word for word (film.js line 145 and 150).
    const halo: Record<string, (lt: number, t: number) => number> = {
      S19: (lt) => lerp(3.9, 3, lamp19(lt)),
      S20: () => 3.9,
    };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const P = HALO.by;
      expect(draftCase('S19')).toContain(`st.lamp = 1 - ${LAMPS_DOWN.depth} * smooth(lt / ${LAMPS_DOWN.seconds});`);
      expect(draftCase('S19')).toContain(`st.halo = lerp(${P.S19.down}, ${P.S19.up}, st.lamp);`);
      expect(draftCase('S20')).toContain(`st.halo = ${P.S20.base};`);
      // No other shot of the draft sets it and no other line changes it, the program's table has these shots and no
      // other, and where none sets it the program has the value the draft's state is born with.
      expect(draftCasesSetting('halo')).toEqual(Object.keys(halo));
      expect(Object.keys(P)).toEqual(Object.keys(halo));
      expect((draft.match(/st\.halo\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(Object.keys(halo).length);
      expect(HALO.born).toBe(born('halo'));
      expect(born('halo')).toBe(3);
      for (const code of Object.keys(halo)) expect(onDraftSeconds(code), code).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft sets it in, held from the photo on, the value it is born with on every other', () => {
      everyFrame((f) => lookAt(f).treeLight.halo, halo, born('halo'));
    });

    it('widens as the room\'s lamps go down, and stands widest from S20 to the film\'s end', () => {
      const at = (f: number): number => lookAt(f).treeLight.halo;
      const s19 = shot('S19');
      // S19: 3 on the switch, wider every frame for 1.3 s, 39 frames, then 3.9 less 0.03 of the 0.9 between: 3.873.
      expect(at(s19.startFrame)).toBeCloseTo(3, 12);
      for (let n = 1; n <= 39; n += 1) expect(at(s19.startFrame + n), `frame ${n}`).toBeGreaterThan(at(s19.startFrame + n - 1));
      for (let n = 39; n < s19.frames; n += 1) expect(at(s19.startFrame + n), `frame ${n}`).toBeCloseTo(3.873, 12);
      for (let f = shot('S20').startFrame; f < tl.frames; f += 1) expect(at(f), `frame ${f}`).toBe(3.9);
    });
  });

  describe('how bright the ornaments stand (the draft\'s ornDim)', () => {
    // The draft's own sums, word for word (film.js line 145 and 150).
    const ornDim: Record<string, (lt: number, t: number) => number> = {
      S19: (lt) => lerp(0.62, 1, lamp19(lt)),
      S20: () => 0.62,
    };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const P = ORN_DIM.by;
      expect(draftCase('S19')).toContain(`st.ornDim = lerp(${P.S19.down}, ${P.S19.up}, st.lamp);`);
      expect(draftCase('S20')).toContain(`st.ornDim = ${P.S20.base};`);
      // No other shot of the draft sets it and no other line changes it, the program's table has these shots and no
      // other, and where none sets it the program has the value the draft's state is born with.
      expect(draftCasesSetting('ornDim')).toEqual(Object.keys(ornDim));
      expect(Object.keys(P)).toEqual(Object.keys(ornDim));
      expect((draft.match(/st\.ornDim\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(Object.keys(ornDim).length);
      expect(ORN_DIM.born).toBe(born('ornDim'));
      expect(born('ornDim')).toBe(1);
      for (const code of Object.keys(ornDim)) expect(onDraftSeconds(code), code).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft sets it in, held from the photo on, the value it is born with on every other', () => {
      everyFrame((f) => lookAt(f).treeLight.ornDim, ornDim, born('ornDim'));
    });

    it('dims as the room\'s lamps go down, and stands dimmest from S20 to the film\'s end', () => {
      const at = (f: number): number => lookAt(f).treeLight.ornDim;
      const s19 = shot('S19');
      // S19: 1 on the switch, dimmer every frame for 1.3 s, 39 frames, then 0.62 and 0.03 of the 0.38 between: 0.6314.
      expect(at(s19.startFrame)).toBeCloseTo(1, 12);
      for (let n = 1; n <= 39; n += 1) expect(at(s19.startFrame + n), `frame ${n}`).toBeLessThan(at(s19.startFrame + n - 1));
      for (let n = 39; n < s19.frames; n += 1) expect(at(s19.startFrame + n), `frame ${n}`).toBeCloseTo(0.6314, 12);
      for (let f = shot('S20').startFrame; f < tl.frames; f += 1) expect(at(f), `frame ${f}`).toBe(0.62);
    });
  });

  describe('the colour wheel\'s light on the aluminum tree (the draft\'s wheelAmb)', () => {
    // The draft's own sums, word for word (film.js line 124 and 125, 130 and 133): in S14 on the fourth tree alone.
    const wheelAmb: Record<string, (lt: number, t: number) => number> = {
      S14: (lt) => { const i = Math.min(3, Math.floor(lt)); return i === 3 ? 0.55 : 0; },
      S15: () => 0.6,
      S16: () => 0.6,
    };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const P = WHEEL_AMB.by;
      expect(draftCase('S14')).toContain('const i = Math.min(3, Math.floor(lt));');
      expect(ALUMINUM_SWAP.swap).toBe(3);
      expect(draftCase('S14')).toContain(`if (i === 3) { st.master = 0; st.wheel = wheelCol(t); st.wheelAmb = ${P.S14};`);
      expect(draftCase('S15')).toContain(`st.wheelAmb = ${P.S15};`);
      expect(draftCase('S16')).toContain(`st.wheelAmb = ${P.S16};`);
      // No other shot of the draft sets it and no other line changes it, and the program's table has these shots and
      // no other. The draft's state is not born with the word: where no shot sets it the draft reads it as 0, on
      // the one line that reads it, and so does the program.
      expect(draftCasesSetting('wheelAmb')).toEqual(Object.keys(wheelAmb));
      expect(Object.keys(P)).toEqual(Object.keys(wheelAmb));
      expect((draft.match(/st\.wheelAmb\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(Object.keys(wheelAmb).length);
      expect(born('wheelAmb')).toBeNaN();
      expect(draft).toContain('wa = st.wheelAmb || 0,');
      expect((draft.match(/st\.wheelAmb\b/g) ?? []).length).toBe(Object.keys(wheelAmb).length + 1);
      expect(WHEEL_AMB.none).toBe(0);
      for (const code of Object.keys(wheelAmb)) expect(onDraftSeconds(code), code).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft sets it in, and nothing on every other', () => {
      everyFrame((f) => lookAt(f).treeLight.wheelAmb, wheelAmb, 0);
    });

    it('comes in with the aluminum tree, three seconds into S14, and is gone with it at the end of S16', () => {
      const at = (f: number): number => lookAt(f).treeLight.wheelAmb;
      const s14 = shot('S14');
      // S14: nothing on the three green trees, a second each, 90 frames; 0.55 on the aluminum tree to the shot's end.
      for (let n = 0; n < 90; n += 1) expect(at(s14.startFrame + n), `frame ${n}`).toBe(0);
      for (let n = 90; n < s14.frames; n += 1) expect(at(s14.startFrame + n), `frame ${n}`).toBe(0.55);
      for (let f = shot('S15').startFrame; f < shot('S16').endFrame; f += 1) expect(at(f), `frame ${f}`).toBe(0.6);
      expect(at(shot('S16').endFrame)).toBe(0);
    });
  });

  describe('the silver light the aluminum tree stands in (the draft\'s silver)', () => {
    // The draft's own sums, word for word (film.js line 124 and 125, 130 and 133): in S14 on the fourth tree alone.
    const silver: Record<string, (lt: number, t: number) => number> = {
      S14: (lt) => { const i = Math.min(3, Math.floor(lt)); return i === 3 ? 0.25 : 0; },
      S15: () => 0.55,
      S16: () => 0.7,
    };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const P = SILVER.by;
      expect(draftCase('S14')).toContain('const i = Math.min(3, Math.floor(lt));');
      expect(ALUMINUM_SWAP.swap).toBe(3);
      expect(draftCase('S14')).toContain(`if (i === 3) { st.master = 0; st.wheel = wheelCol(t); st.wheelAmb = ${WHEEL_AMB.by.S14}; st.silver = ${P.S14}; }`);
      expect(draftCase('S15')).toContain(`st.silver = ${P.S15};`);
      expect(draftCase('S16')).toContain(`st.silver = ${P.S16};`);
      // No other shot of the draft sets it and no other line changes it, and the program's table has these shots and
      // no other. The draft's state is not born with the word: where no shot sets it the draft reads it as 0, on
      // the one line that reads it, and so does the program.
      expect(draftCasesSetting('silver')).toEqual(Object.keys(silver));
      expect(Object.keys(P)).toEqual(Object.keys(silver));
      expect((draft.match(/st\.silver\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(Object.keys(silver).length);
      expect(born('silver')).toBeNaN();
      expect(draft).toContain('si = st.silver || 0;');
      expect((draft.match(/st\.silver\b/g) ?? []).length).toBe(Object.keys(silver).length + 1);
      expect(SILVER.none).toBe(0);
      for (const code of Object.keys(silver)) expect(onDraftSeconds(code), code).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of the shots the draft sets it in, and nothing on every other', () => {
      everyFrame((f) => lookAt(f).treeLight.silver, silver, 0);
    });

    it('comes in with the aluminum tree, three seconds into S14, grows shot by shot, and is gone at the end of S16', () => {
      const at = (f: number): number => lookAt(f).treeLight.silver;
      const s14 = shot('S14');
      // S14: nothing on the three green trees, a second each, 90 frames; 0.25 on the aluminum tree to the shot's end.
      for (let n = 0; n < 90; n += 1) expect(at(s14.startFrame + n), `frame ${n}`).toBe(0);
      for (let n = 90; n < s14.frames; n += 1) expect(at(s14.startFrame + n), `frame ${n}`).toBe(0.25);
      for (let f = shot('S15').startFrame; f < shot('S15').endFrame; f += 1) expect(at(f), `frame ${f}`).toBe(0.55);
      for (let f = shot('S16').startFrame; f < shot('S16').endFrame; f += 1) expect(at(f), `frame ${f}`).toBe(0.7);
      expect(at(shot('S16').endFrame)).toBe(0);
    });
  });

  describe('the swell of the one bulb of the close-up as its cut lands (the draft\'s bulbPop)', () => {
    // The draft's own sum, word for word (film.js line 83 and 85).
    const bulbPop: Record<string, (lt: number, t: number) => number> = {
      S04: (lt) => { const i = Math.min(3, Math.floor(lt / 0.5)), k = (lt - i * 0.5) / 0.5; return 1 + 1.0 * Math.exp(-k * 0.5 * 8); },
    };

    it('has the approved draft\'s own numbers, read from its source', () => {
      const P = BULB_POP.S04;
      expect(draftCase('S04')).toContain(`const i = Math.min(3, Math.floor(lt / ${BULB_STAR.every})), k = (lt - i * ${BULB_STAR.every}) / ${BULB_STAR.every},`);
      expect(BULB_STAR.radii.length - 1).toBe(3);
      expect(draftCase('S04')).toContain(`st.bulbPop = ${BULB_POP.born} + ${P.more.toFixed(1)} * Math.exp(-k * ${BULB_STAR.every} * ${P.rate});`);
      // No other shot of the draft sets it and no other line changes it, and where none sets it the program has the
      // value the draft's state is born with.
      expect(draftCasesSetting('bulbPop')).toEqual(Object.keys(bulbPop));
      expect((draft.match(/st\.bulbPop\s*[-+*/]?=(?!=)/g) ?? []).length).toBe(1);
      expect(BULB_POP.born).toBe(born('bulbPop'));
      expect(born('bulbPop')).toBe(1);
      expect(onDraftSeconds('S04')).toBe(true);
    });

    it('has a value at every frame of the film: the draft\'s on every frame of S04, the value it is born with on every other', () => {
      everyFrame((f) => lookAt(f).treeLight.pop, bulbPop, born('bulbPop'));
    });

    it('swells to twice on each bulb\'s cut and dies before the next', () => {
      const at = (f: number): number => lookAt(f).treeLight.pop;
      const s04 = shot('S04');
      // Four bulbs, half a second each, 15 frames: 2 on each cut, falling every frame to the next; the last frame
      // before a cut is 14 frames on, 1 and e to the power of minus 8 times 14 over 30.
      for (let b = 0; b < 4; b += 1) {
        const cut = s04.startFrame + b * 15;
        expect(at(cut), `bulb ${b}`).toBe(2);
        for (let n = 1; n < 15; n += 1) expect(at(cut + n), `bulb ${b} frame ${n}`).toBeLessThan(at(cut + n - 1));
        expect(at(cut + 14), `bulb ${b}`).toBeCloseTo(1 + Math.exp((-8 * 14) / 30), 12);
      }
    });
  });

  describe('the spill and the shafts where no shot\'s line sets them', () => {
    it('stand at the value the draft\'s state is born with, read off its own line, on every frame of a shot that does not set them', () => {
      expect(born('spill')).toBe(1);
      expect(born('shaft')).toBe(1);
      const sets = { spill: draftCasesSetting('spill'), shaft: draftCasesSetting('shaft') };
      const frames = { spill: 0, shaft: 0 };
      for (let f = 0; f < tl.frames; f += 1) {
        const { code } = drawn(f);
        if (!sets.spill.includes(code)) { expect(lookAt(f).roomLight.spill, `frame ${f}`).toBe(born('spill')); frames.spill += 1; }
        if (!sets.shaft.includes(code)) { expect(lookAt(f).roomLight.shafts, `frame ${f}`).toBe(born('shaft')); frames.shaft += 1; }
      }
      // The shots that set no spill: S01, S02 and S06 of 120 frames, S04, S15, S16 and S18 of 60: 3 x 120 + 4 x 60.
      expect(frames.spill).toBe(3 * 120 + 4 * 60);
      // The shots that set no shaft: S01, S03, S06, S07, S13 and S14 of 120 frames, S04, S05, S08, S09, S15 and S16 of 60.
      expect(frames.shaft).toBe(6 * 120 + 6 * 60);
    });
  });
});

describe('the light over the picture', () => {
  it('is not drawn yet, but for the burst of the star\'s own light, the share of the garland S08 draws on and the strength of the glints, whose setting is off: no scene reads any other value, so the rest of the picture is as it was', () => {
    for (const file of ['blockout.ts', 'filmDriver.ts', 'photoPrint.ts', 'endCard.ts']) {
      const source = readFileSync(new URL(`../src/scenes/${file}`, import.meta.url), 'utf8');
      // The blockout reads the star's burst, once (the lead's ruling of Dec 12, 7:27 AM MT), and, once each, which
      // thing the spark leads and how far: the share of the garland that is drawn, told to the garland by name
      // (the lead's decision (241) point 2, Dec 14). The spark itself and the shimmer are not drawn. It reads the
      // strength of the glints, once, and hands it to the balls' glints, which are built only while their setting is
      // on, which it is not (listed by the lead at the fifty-first cut, Dec 16).
      const reads = source.match(/\.fx\b[.\w]*/g) ?? [];
      expect(reads, file).toEqual(file === 'blockout.ts' ? ['.fx.starBurst', '.fx.head', '.fx.headAt', '.fx.glints'] : []);
      expect(source, file).not.toMatch(/\.roomLight\b/);
      expect(source, file).not.toMatch(/\.treeLight\b/);
    }
  });
});

describe('every name of the draft\'s state has its line in the cue list', () => {
  const cues = readFileSync(new URL('../cut/LIGHT-CUES.md', import.meta.url), 'utf8');
  const section = cues.slice(cues.indexOf('## Every name of the draft\'s state'));
  /** Where the bracket that opens at `from` closes: the index after it. */
  const closes = (s: string, from: number): number => {
    let depth = 0;
    for (let j = from; j < s.length; j += 1) {
      if ('{[('.includes(s[j]!)) depth += 1;
      else if ('}])'.includes(s[j]!)) { depth -= 1; if (depth === 0) return j + 1; }
    }
    throw new Error('a bracket is left open');
  };
  /** The parts of an object's own level, split at its own commas. */
  const parts = (body: string): string[] => {
    const out: string[] = [];
    let depth = 0, start = 0;
    for (let j = 0; j < body.length; j += 1) {
      if ('{[('.includes(body[j]!)) depth += 1;
      else if ('}])'.includes(body[j]!)) depth -= 1;
      else if (body[j] === ',' && depth === 0) { out.push(body.slice(start, j)); start = j + 1; }
    }
    out.push(body.slice(start));
    return out.map((p) => p.split(/\s+/).join(' ').trim()).filter((p) => p !== '');
  };
  const lineOf = (at: number): number => draft.slice(0, at).split('\n').length;
  const note = (map: Map<string, number[]>, name: string, line: number): void => {
    const lines = map.get(name) ?? [];
    if (!lines.includes(line)) lines.push(line);
    map.set(name, lines);
  };

  // The names the state is born with, each with its value as the birth line writes it (a bare word is itself).
  const birth = draft.indexOf('const st = {');
  const born = new Map<string, string>();
  for (const p of parts(draft.slice(birth + 'const st = {'.length, closes(draft, birth + 'const st = '.length) - 1))) {
    const m = /^([A-Za-z_]\w*)\s*(?::\s*(.*))?$/.exec(p)!;
    born.set(m[1]!, m[2] ?? 'itself');
  }
  // The names a line sets, with the lines; `fx` apart.
  const set = new Map<string, number[]>();
  for (const m of draft.matchAll(/\bst\.([A-Za-z_]\w*)\s*[-+*/]?=(?!=)/g)) if (m[1] !== 'fx') note(set, m[1]!, lineOf(m.index));
  const names = [...new Set([...born.keys(), ...set.keys()])].filter((n) => n !== 'fx').sort();
  // The names under `fx`: the words of its own level wherever a line sets it whole, and the words set one by one.
  // A word inside the braces of one of those is not a name.
  const fx = new Map<string, number[]>();
  const inside = new Set<string>();
  for (const m of draft.matchAll(/\bst\.fx\s*=\s*\{/g)) {
    const open = m.index + m[0].length - 1;
    for (const p of parts(draft.slice(open + 1, closes(draft, open) - 1))) {
      const own = /^([A-Za-z_]\w*)\s*(?::\s*(.*))?$/.exec(p)!;
      note(fx, own[1]!, lineOf(m.index));
      if ((own[2] ?? '').includes('{')) for (const w of own[2]!.matchAll(/(?<![\w.?])([A-Za-z_]\w*)\s*:/g)) inside.add(w[1]!);
    }
  }
  for (const m of draft.matchAll(/\bst\.fx\.([A-Za-z_]\w*)\s*[-+*/]?=(?!=)/g)) note(fx, m[1]!, lineOf(m.index));
  const fxNames = [...fx.keys()].sort();
  const words = [...inside].filter((w) => !fx.has(w)).sort();

  const rows = section.split('\n').map((l) => /^\| `([A-Za-z_]\w*)` \| ([^|]*) \| ([^|]*) \| ([^|]*) \| ([^|]*) \| ([^|]*) \|$/.exec(l)).filter((m) => m !== null);
  const fxRows = section.split('\n').map((l) => /^\| `fx\.([A-Za-z_]\w*)` \| ([^|]*) \| ([^|]*) \|$/.exec(l)).filter((m) => m !== null);
  const kinds = ['Light', 'The cut\'s own cue', 'Lens', 'Picture', 'Interface', 'Constant', 'Worked out', 'Clock'];
  /** The timeline's value of a word such as `treeLight.aura`, on the film's first frame. */
  const valueAt = (path: string): unknown => path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | null | undefined)?.[k], lookAt(0));
  const paths = (cell: string): string[] => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);

  it('lists every name the draft\'s state is born with or a line sets, once each, and no other', () => {
    expect(rows.map((r) => r[1]!).sort()).toEqual(names);
    // The count the list states is the sweep's: the born names less `fx`, and those a line sets that are not born.
    expect(names.length).toBe(born.size - 1 + [...set.keys()].filter((n) => !born.has(n)).length);
    expect(section).toContain(`finds ${names.length} names on \`st\` beside \`fx\``);
  });

  it('gives each name the value the birth line gives it and the lines that set it, as the draft\'s source has them', () => {
    for (const r of rows) {
      const name = r[1]!;
      expect(r[2], name).toBe(born.has(name) ? `\`${born.get(name)}\`` : 'not born');
      expect(r[3], name).toBe(set.has(name) ? set.get(name)!.join(', ') : 'none');
      // A name is born, or set, or both.
      expect(born.has(name) || set.has(name), name).toBe(true);
    }
  });

  it('names for each a value of the timeline that is there, or says no and gives the reason', () => {
    let onTimeline = 0;
    for (const r of rows) {
      const name = r[1]!;
      expect(kinds, name).toContain(r[4]);
      if (r[5] === 'no') {
        expect(r[6]!.length, name).toBeGreaterThan(20);
        continue;
      }
      onTimeline += 1;
      expect(paths(r[5]!).length, name).toBeGreaterThan(0);
      for (const path of paths(r[5]!)) expect(valueAt(path), `${name}: ${path}`).not.toBe(undefined);
    }
    // No light of the draft's state and no cue of the cut's own is without a value.
    for (const r of rows) if (r[4] === 'Light' || r[4] === 'The cut\'s own cue') expect(r[5], r[1]).not.toBe('no');
    expect(section).toContain(`${onTimeline} of the ${names.length} have a value on the timeline`);
    for (const kind of ['Light', 'The cut\'s own cue']) expect(rows.filter((r) => r[4] === kind).length, kind).toBeGreaterThan(0);
    expect(section).toContain(`${rows.filter((r) => r[4] === 'Light').length} that are light, ${rows.filter((r) => r[4] === 'The cut\'s own cue').length} that are the cut's own cues`);
  });

  it('lists every name under fx with a value of the timeline that is there, and tells the words inside a name\'s braces apart', () => {
    expect(fxRows.map((r) => r[1]!)).toEqual(fxNames);
    for (const r of fxRows) {
      expect(r[2], r[1]).toBe(fx.get(r[1]!)!.join(', '));
      expect(paths(r[3]!).length, r[1]).toBeGreaterThan(0);
      for (const path of paths(r[3]!)) {
        expect(path.startsWith('fx.'), path).toBe(true);
        expect(valueAt(path), `${r[1]}: ${path}`).not.toBe(undefined);
      }
    }
    expect(section).toContain(`the sweep finds ${fxNames.length} names, each with a value on the timeline, and ${words.length} more words that are not names but stand inside a name's own braces (${words.join(', ')})`);
  });
});

describe('a new colour climbing over the old one', () => {
  const s13 = shot('S13');
  const themeColour = (id: string | null): string => config.catalogue.themes.find((t) => t.id === id)!.colour;
  /** How far up the string the new colour stands: the top of the first strand of two, the whole of one in the new colour, nothing of one in the old. */
  const lineOf = (f: number, old: string): number => {
    const strands = lookAt(f).strands;
    if (strands.length === 2) return strands[0]!.to;
    return strands[0]!.colour === old ? 0 : 1;
  };

  it('has the approved draft\'s own numbers for the themes of S13, read from its source', () => {
    expect(draftCase('S13')).toContain(`st.swap = i === 0 ? ${SWAP.over} : ${SWAP.over} * clamp(k / ${SWAP.s13})`);
    // The draft keeps the colour set of the theme before for the bulbs above the line.
    expect(draftCase('S13')).toContain('st.pal2 = THEMES[TH[Math.max(0, i - 1)]].lights');
  });

  it('S13: the line is the draft\'s on every frame, the old theme\'s colour lit above it, the tree lit whole', () => {
    let two = 0;
    for (let f = s13.startFrame; f < s13.endFrame; f += 1) {
      const lt = (f - s13.startFrame) / fps;
      const i = Math.min(3, Math.floor(lt + 1e-9));
      const k = lt - i;
      // The draft's own sum, word for word; a line past the top is the top.
      const swap = i === 0 ? 1.2 : 1.2 * Math.min(1, Math.max(0, k / 0.36));
      const look = lookAt(f);
      const old = themeColour(lookAt(s13.cues[Math.max(0, i - 1)]!.frame).theme);
      expect(lineOf(f, old), `frame ${f}`).toBeCloseTo(Math.min(1, swap), 12);
      // Lit whole: the strands of the frame cover the string from its foot to its top with no gap.
      expect(look.strands[0]!.from, `frame ${f}`).toBe(0);
      expect(look.strands[look.strands.length - 1]!.to, `frame ${f}`).toBe(1);
      if (look.strands.length === 2) {
        two += 1;
        expect(look.strands[1]!.from, `frame ${f}`).toBe(look.strands[0]!.to);
        // Below the line the theme's own colour (null), above it the colour of the theme before.
        expect(look.strands[0]!.colour, `frame ${f}`).toBe(null);
        expect(look.strands[1]!.colour, `frame ${f}`).toBe(old);
        expect(old, `frame ${f}`).not.toBe(themeColour(look.theme));
      }
    }
    // The line is between the foot and the top while 0 < 1.2 * k / 0.36 < 1: k of 1 to 8 frames, on each of the
    // three themes after the first: 3 x 8 frames with two colours.
    expect(two).toBe(3 * 8);
  });

  it('S13: the whole string is the old colour on the frame of each change and the new one from 9 frames in', () => {
    for (const cue of s13.cues.slice(1)) {
      const old = themeColour(lookAt(cue.frame - 1).theme);
      expect(lookAt(cue.frame).strands, cue.do).toEqual([{ colour: old, from: 0, to: 1 }]);
      // 1.2 * k / 0.36 reaches 1 at k = 0.3 s, which is 9 frames at 30 a second.
      const top = cue.frame + Math.ceil((0.36 / 1.2) * fps - 1e-9);
      expect(top - cue.frame).toBe(9);
      expect(lookAt(top - 1).strands.length, cue.do).toBe(2);
      expect(lookAt(top).strands, cue.do).toEqual([{ colour: null, from: 0, to: 1 }]);
    }
  });
});

describe('the room\'s lamps', () => {
  const s10 = shot('S10');
  const s19 = shot('S19');

  it('have the approved draft\'s own numbers, read from its source', () => {
    expect(draftCase('S19')).toContain(`st.lamp = 1 - ${LAMPS_DOWN.depth} * smooth(lt / ${LAMPS_DOWN.seconds});`);
    expect(draftCase('S20')).toContain(`case 'S20': { st.lamp = ${LAMPS_DOWN.held};`);
    // S21 is the draft's last line, which names no shot.
    expect(draft).toContain(`default: { st.lamp = ${LAMPS_DOWN.held};`);
    // The end of S10: every light out over two frames, the lamps among them.
    expect(draftCase('S10')).toContain(`if (lt >= ${RISER.outAt} - 2 / 30 - 1e-6) { const k = clamp((lt - ${RISER.outAt} + 2 / 30 + 1e-6) / (2 / 30)); st.master = 1 - k; st.lamp = 1 - k;`);
    expect(RISER.outSeconds).toBe(2 / 30);
    // The state is born with the lamps whole, and no other line sets them.
    expect(draft).toContain('lamp: 1,');
    expect(draft.split('st.lamp =').length - 1).toBe(4);
  });

  it('are the draft\'s on every frame of the film', () => {
    const smooth = (x: number): number => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
    for (let f = 0; f < tl.frames; f += 1) {
      const s = tl.shots.find((x) => f >= x.startFrame && f < x.endFrame)!;
      const lt = (f - s.startFrame) / fps;
      // The draft's own sums, word for word.
      const theirs = s.code === 'S10' ? 1 - Math.min(1, Math.max(0, (lt - 3.5 + 2 / 30 + 1e-6) / (2 / 30)))
        : s.code === 'S19' ? 1 - 0.97 * smooth(lt / 1.3)
        : s.code === 'S20' || s.code === 'S21' ? 0.03
        : 1;
      expect(lookAt(f).lamps, `frame ${f}`).toBeCloseTo(theirs, 12);
    }
  });

  it('go out with every light at the end of S10 and are whole again on the drop', () => {
    // 3.5 s less two frames is 103 frames into the shot: half on the next frame, nothing from the one after.
    const out = s10.startFrame + 3.5 * fps - 2;
    expect(lookAt(out - 1).lamps).toBe(1);
    expect(lookAt(out + 1).lamps).toBeCloseTo(0.5, 4);
    for (let f = out + 2; f < s10.endFrame; f += 1) expect(lookAt(f).lamps, `frame ${f}`).toBe(0);
    expect(lookAt(s10.endFrame).lamps).toBe(1);
  });

  it('go down in S19 on the one clock every light of the shot follows, and stand at their lowest from 1.3 s in', () => {
    expect(lookAt(s19.startFrame).lamps).toBe(1);
    // 1.3 s is 39 frames: from there the lamps stand 0.97 down.
    const low = s19.startFrame + Math.ceil(1.3 * fps);
    expect(low - s19.startFrame).toBe(39);
    for (let f = s19.startFrame + 1; f < low; f += 1) expect(lookAt(f).lamps, `frame ${f}`).toBeLessThan(lookAt(f - 1).lamps);
    for (let f = low; f < s19.endFrame; f += 1) expect(lookAt(f).lamps, `frame ${f}`).toBeCloseTo(1 - 0.97, 12);
    // The shafts of the same shot are a sum of the same going down: they rise as the lamps fall and stop with them.
    expect(lookAt(low - 1).roomLight.shafts).toBeLessThan(lookAt(low).roomLight.shafts);
    for (let f = low + 1; f < s19.endFrame; f += 1) expect(lookAt(f).roomLight.shafts, `frame ${f}`).toBe(lookAt(low).roomLight.shafts);
  });
});

describe('the strand as it is lit', () => {
  const tree = readFileSync(new URL('../references/drafts/film-draft-02/src/tree.js', import.meta.url), 'utf8');
  const s03 = shot('S03');
  const s05 = shot('S05');
  const s10 = shot('S10');
  const s14 = shot('S14');
  /** How far up the string the lit part runs, whatever its colours. */
  const top = (f: number): number => lookAt(f).strands.reduce((most, x) => Math.max(most, x.to), 0);
  /** The line between the new colour and the old one on a frame of a swap: 0 on a string all old, 1 on one all new. */
  const lineOf = (f: number, old: string | null): number => {
    const strands = lookAt(f).strands;
    if (strands.length === 2) return strands[0]!.to;
    return strands[0]!.colour === old ? 0 : 1;
  };

  it('has the approved draft\'s own numbers, read from its source', () => {
    // The chase of S03 and the string's master, which is 1 from the first bulb's frame.
    expect(draft).toContain(`if (t >= tb(5)) { st.master = 1; st.chase = t < tb(6) ? (t - tb(5)) / ${HEADS.chaseSeconds} * ${HEADS.chaseLead} : 1.2; }`);
    // The draft lights a bulb where its place on the string is at or under the chase, and its first bulb's place is
    // 0: so the first bulb is lit on the frame the chase stands at 0.
    expect(tree).toContain('const u = i / (N - 1)');
    expect(tree).toContain('float on = uMaster * step(aData.x, uChase);');
    // The swap of a colour: the new one under the line, the old one above it.
    expect(tree).toContain('vec3 base = aData.x <= uSwap ? uPal[ci] : uPal2[ci];');
    expect(draftCase('S05')).toContain(`st.swap = i === 0 ? ${SWAP.over} : ${SWAP.over} * clamp(k / ${SWAP.s05});`);
    expect(draftCase('S05')).toContain('st.pal2 = P5[Math.max(0, i - 1)];');
    // S14: the lights race back up the second and the third tree; the fourth, the aluminum tree, has its master at 0.
    expect(draftCase('S14')).toContain(`if (i > 0 && i < 3) st.chase = ${SWAP.over} * clamp(k / ${SWAP.s14});`);
    expect(draftCase('S14')).toContain(`if (i === ${ALUMINUM_SWAP.swap}) { st.master = 0;`);
    // S15: no bulb is lit. S16: the draft lights small points in the wheel's colour, which the timeline does not.
    expect(draftCase('S15')).toContain(`st.palette = 'off'; st.master = 0;`);
    expect(draftCase('S16')).toContain(`st.palette = 'wheel'; st.master = 1; st.size = 0.015; st.twinkle = ${TWINKLE.by.S16.base};`);
    // The end of S10: the string goes out over two frames with every light.
    expect(draftCase('S10')).toContain(`const k = clamp((lt - ${RISER.outAt} + 2 / 30 + 1e-6) / (2 / 30)); st.master = 1 - k;`);
  });

  it('S03: the first bulb on the shot\'s first frame, then the chase at the draft\'s rate, at the top 57 frames in', () => {
    expect(s03.startFrame).toBe(config.film.landmarks.firstBulbFrame);
    // One bulb of the string: the stand-in's smallest share, under any catalogue count of bulbs.
    expect(top(s03.startFrame)).toBe(0.0025);
    for (let f = s03.startFrame + 1; f < s03.endFrame; f += 1) {
      const lt = (f - s03.startFrame) / fps;
      // The draft's own sum, word for word, to the top of the string and no further.
      const theirs = Math.min(1, Math.max(0.0025, f < s03.cues[1]!.frame ? (lt / 2) * 1.06 : 1.2));
      expect(top(f), `frame ${f}`).toBeCloseTo(theirs, 12);
    }
    // 1.06 of the string in 2 s: the top after 2 / 1.06 s, which is 56.6 frames, so on the 57th.
    const at = s03.startFrame + Math.ceil((2 / 1.06) * fps);
    expect(at - s03.startFrame).toBe(57);
    expect(top(at - 1)).toBeLessThan(1);
    expect(top(at)).toBe(1);
  });

  it('S05: each colour after the first climbs over the one before at the draft\'s rate, at the top 8 frames in', () => {
    for (const cue of s05.cues.slice(1)) {
      const old = lookAt(cue.frame - 1).lightColour;
      const now = lookAt(cue.frame).lightColour;
      expect(now, cue.do).not.toBe(old);
      const end = s05.cues[cue.index + 1]?.frame ?? s05.endFrame;
      for (let f = cue.frame; f < end; f += 1) {
        const k = (f - cue.frame) / fps;
        // The draft's own sum, word for word.
        const theirs = Math.min(1, 1.2 * Math.min(1, Math.max(0, k / 0.3)));
        expect(lineOf(f, old), `frame ${f}`).toBeCloseTo(theirs, 12);
        // The string is lit whole on every frame, in one colour or in the two.
        expect(top(f), `frame ${f}`).toBe(1);
        expect(lookAt(f).strands.every((x) => x.colour === now || x.colour === old), `frame ${f}`).toBe(true);
      }
      // 1.2 times the share of 0.3 s: the top after 0.25 s, which is 7.5 frames, so on the 8th.
      expect(lineOf(cue.frame + 7, old), cue.do).toBeLessThan(1);
      expect(lineOf(cue.frame + 8, old), cue.do).toBe(1);
    }
    // The first colour is on the whole string from the shot's first frame.
    expect(lookAt(s05.startFrame).strands).toEqual([{ colour: lookAt(s05.startFrame).lightColour, from: 0, to: 1 }]);
  });

  it('S14: the lights race back up the second and the third tree at the draft\'s rate, and the aluminum tree has none', () => {
    for (let f = s14.startFrame; f < s14.endFrame; f += 1) {
      const lt = (f - s14.startFrame) / fps;
      const i = Math.min(3, Math.floor(lt + 1e-9));
      const k = lt - i;
      if (i === 3) {
        // The draft's master is 0: no strand, and the look's master with it.
        expect(lookAt(f).species, `frame ${f}`).toBe('aluminum');
        expect(lookAt(f).strands, `frame ${f}`).toEqual([]);
        expect(lookAt(f).master, `frame ${f}`).toBe(0);
        continue;
      }
      expect(lookAt(f).master, `frame ${f}`).toBe(1);
      // The draft's own sum, word for word; the first bulb is lit on the swap's frame, where the sum is 0.
      const theirs = i === 0 ? 1 : Math.min(1, Math.max(0.0025, 1.2 * Math.min(1, Math.max(0, k / 0.5))));
      expect(top(f), `frame ${f}`).toBeCloseTo(theirs, 12);
      expect(lookAt(f).strands.length, `frame ${f}`).toBe(1);
    }
    // 1.2 times the share of 0.5 s: the top after 0.4167 s, which is 12.5 frames, so on the 13th.
    for (const cue of [s14.cues[1]!, s14.cues[2]!]) {
      expect(top(cue.frame), cue.do).toBe(0.0025);
      expect(top(cue.frame + 12), cue.do).toBeLessThan(1);
      expect(top(cue.frame + 13), cue.do).toBe(1);
    }
    expect(s14.cues[ALUMINUM_SWAP.swap]!.frame).toBe(s14.startFrame + 3 * fps);
  });

  it('S10: the string goes out with every light, through a half on the one frame between', () => {
    for (let f = s10.startFrame; f < s10.endFrame; f += 1) {
      const lt = (f - s10.startFrame) / fps;
      // The draft's own sum, word for word.
      const theirs = 1 - Math.min(1, Math.max(0, (lt - 3.5 + 2 / 30 + 1e-6) / (2 / 30)));
      expect(lookAt(f).master, `frame ${f}`).toBeCloseTo(theirs, 12);
      expect(lookAt(f).strands, `frame ${f}`).toEqual(theirs > 0 ? [{ colour: null, from: 0, to: 1 }] : []);
    }
    // 3.5 s less two frames is frame 103 of the shot: whole there, a half on the next, nothing from the one after.
    const out = s10.startFrame + Math.round(3.5 * fps);
    expect(lookAt(out - 2).master).toBeCloseTo(1, 4);
    expect(lookAt(out - 1).master).toBeCloseTo(0.5, 4);
    expect(lookAt(out).master).toBe(0);
  });

  it('the master is the draft\'s on every frame of the film: S15 has no lit bulb, and S16 no bulb to light', () => {
    // The draft's state is born with the master at 0, and five lines set it.
    expect(draft).toContain(' master: 0,');
    expect(draft.split('st.master =').length - 1).toBe(5);
    const offIn = new Set<string>();
    for (let f = 0; f < tl.frames; f += 1) {
      const s = tl.shots.find((x) => f >= x.startFrame && f < x.endFrame)!;
      const lt = (f - s.startFrame) / fps;
      const look = lookAt(f);
      // Where the master is 0 no strand is lit.
      if (look.master === 0) { expect(look.strands, `frame ${f}`).toEqual([]); offIn.add(s.code); }
      // The draft's own lines: 0 as born, 1 from the first bulb (`t >= tb(5)`), then what a shot's case sets.
      const theirs = f < config.film.landmarks.firstBulbFrame ? 0
        : s.code === 'S10' ? 1 - Math.min(1, Math.max(0, (lt - 3.5 + 2 / 30 + 1e-6) / (2 / 30)))
        : s.code === 'S14' ? (Math.min(3, Math.floor(lt + 1e-9)) === 3 ? 0 : 1)
        : s.code === 'S15' ? 0
        : 1;
      expect(look.master, `frame ${f}`).toBeCloseTo(theirs, 12);
    }
    expect([...offIn].sort()).toEqual(['S01', 'S02', 'S10', 'S14', 'S15']);
    // S16: the draft's master is 1 and its small points are in the wheel's colour. The theme the shot shows, the
    // catalogue's own for the studio, carries no strand of lights (kit/02-SUBJECT.md, Aluminum 1965: "No strand
    // of lights; it is lit by a turning colour wheel"), so nothing is drawn; the twinkle for them stays.
    const s16 = shot('S16');
    for (let f = s16.startFrame; f < s16.endFrame; f += 1) {
      const theme = config.catalogue.themes.find((t) => t.id === lookAt(f).theme)!;
      expect(theme.species, `frame ${f}`).toBe('aluminum');
      expect(theme.lights, `frame ${f}`).toBe(0);
      expect(lookAt(f).treeLight.twinkle, `frame ${f}`).toBe(TWINKLE.by.S16.base);
    }
    expect(readFileSync(new URL('../kit/02-SUBJECT.md', import.meta.url), 'utf8')).toContain('No strand of lights; it is lit by a turning colour wheel');
  });
});

describe('the black over the picture', () => {
  const s01 = shot('S01');
  const s10 = shot('S10');
  const s21 = shot('S21');
  const smooth = (x: number): number => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };

  it('has the approved draft\'s own numbers, read from its source', () => {
    expect(draftCase('S01')).toContain(`st.fade = smooth(lt / ${FADES.inSeconds});`);
    expect(draftCase('S10')).toContain(`st.fade = lerp(1, ${FADES.riser}, k);`);
    expect(draft).toContain(`if (s.code === 'S21') { tg = SNAP; photo = 2; card = smooth(lt / 0.7); fadeOut = 1 - smooth((lt - ${FADES.outFrom.toFixed(1)}) / ${FADES.outSeconds}); }`);
    // The draft is born clear, and no other line sets either fade.
    expect(draft).toContain(' fade: 1,');
    expect(draft.split('st.fade =').length - 1).toBe(2);
    expect(draft.split('fadeOut =').length - 1).toBe(2);
    // The draft draws no black where its fade is 0.999 or more: 1 less the floor.
    expect(draft).toContain('if (st.fade < 0.999 && photo < 0) { ctx.fillStyle = `rgba(0,0,0,${1 - st.fade})`;');
    expect(draft).toContain('if (fadeOut < 0.999) { ctx.fillStyle = `rgba(0,0,0,${1 - fadeOut})`;');
    expect(1 - FADES.shown).toBe(0.999);
  });

  it('is the draft\'s on every frame of the film but the beat where every light goes out, where it is whole', () => {
    const whole: number[] = [];
    for (let f = 0; f < tl.frames; f += 1) {
      const s = tl.shots.find((x) => f >= x.startFrame && f < x.endFrame)!;
      const lt = (f - s.startFrame) / fps;
      // The draft's own sums, word for word: its fade in a shot's case, its fade out in S21. `k` is the draft's
      // own share of the way out for every light (its master, lamp, fireK and shaft are 1 less it).
      const k = s.code === 'S10' && lt >= 3.5 - 2 / 30 - 1e-6 ? Math.min(1, Math.max(0, (lt - 3.5 + 2 / 30 + 1e-6) / (2 / 30))) : 0;
      const fade = s.code === 'S01' ? smooth(lt / 1.6)
        : s.code === 'S10' && lt >= 3.5 - 2 / 30 - 1e-6 ? 1 + (0.22 - 1) * k
        : s.code === 'S21' ? 1 - smooth((lt - 2.0) / 1.9)
        : 1;
      // No black is drawn where the fade is 0.999 or more.
      const theirs = fade < 0.999 ? 1 - fade : 0;
      // The named difference: where the draft puts every light out, the black is that share itself and not 0.78
      // of it, so the beat is whole black (kit/01-BRIEF.md, "one beat of black"; FADES says why).
      const ours = k > 0.001 ? k : theirs;
      if (ours !== theirs) whole.push(f);
      expect(lookAt(f).dark, `frame ${f}`).toBeCloseTo(ours, 12);
      if (ours === 0) expect(lookAt(f).dark, `frame ${f}`).toBe(0);
    }
    // The frames that differ are the one frame between and the beat: from 3.5 s into S10, less one frame, to the
    // shot's end at 4 s. That is 1 and 0.5 s of frames, 16 at 30 a second.
    const s10At = shot('S10');
    expect(whole[0]).toBe(s10At.startFrame + Math.round(3.5 * fps) - 1);
    expect(whole[whole.length - 1]).toBe(s10At.endFrame - 1);
    expect(whole.length).toBe(1 + Math.round(0.5 * fps));
    expect(s10At.endFrame - s10At.startFrame).toBe(4 * fps);
  });

  it('S01 is clear 48 frames in; S21 is whole black from frame 117 of the shot to the film\'s end', () => {
    // 1.6 s is 48 frames.
    expect(1.6 * fps).toBe(48);
    expect(lookAt(s01.startFrame).dark).toBe(1);
    expect(lookAt(s01.startFrame + 47).dark).toBeGreaterThan(0);
    for (let f = s01.startFrame + 48; f < s01.endFrame; f += 1) expect(lookAt(f).dark, `frame ${f}`).toBe(0);
    // 2.0 s and 1.9 s more is 3.9 s, which is 117 frames.
    const black = s21.startFrame + Math.round((2.0 + 1.9) * fps);
    expect(black - s21.startFrame).toBe(117);
    expect(lookAt(black - 1).dark).toBeLessThan(1);
    for (let f = black; f < tl.frames; f += 1) expect(lookAt(f).dark, `frame ${f}`).toBe(1);
    // It starts on the frame after 2.0 s: on that frame's sum the draft draws nothing yet, nor on the next.
    expect(lookAt(s21.startFrame + 2 * fps).dark).toBe(0);
    expect(lookAt(s21.startFrame + 2 * fps + 1).dark).toBe(0);
    expect(lookAt(s21.startFrame + 2 * fps + 2).dark).toBeGreaterThan(0.001);
  });

  it('S10: the beat of black is whole, and under it every light of the room and the tree is at nothing', () => {
    const out = s10.startFrame + Math.round(3.5 * fps);
    expect(lookAt(out - 2).dark).toBe(0);
    // Half way on the one frame between: 1 less the lamps, which are a half there.
    expect(lookAt(out - 1).dark).toBeCloseTo(1 / 2, 4);
    expect(lookAt(out - 1).dark).toBe(1 - lookAt(out - 1).lamps);
    for (let f = out; f < s10.endFrame; f += 1) {
      const look = lookAt(f);
      expect(look.dark, `frame ${f}`).toBe(1);
      // What the draft puts out with it: its master, its lamp, its fireK, its shaft and its aura.
      expect(look.master, `frame ${f}`).toBe(0);
      expect(look.strands, `frame ${f}`).toEqual([]);
      expect(look.lamps, `frame ${f}`).toBe(0);
      expect(look.roomLight.fire, `frame ${f}`).toBe(0);
      expect(look.roomLight.shafts, `frame ${f}`).toBe(0);
      expect(look.treeLight.aura, `frame ${f}`).toBe(0);
    }
    expect(draftCase('S10')).toContain('st.master = 1 - k; st.lamp = 1 - k; st.fade = lerp(1, 0.22, k); st.fireK = 1 - k; st.shaft = 1 - k; st.aura *= 1 - k;');
    // The drop is clear.
    expect(lookAt(s10.endFrame).dark).toBe(0);
  });
});
