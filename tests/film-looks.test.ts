import { describe, expect, it } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { ShotsFile } from '../src/film/cut';
import { filmInterfaceAt, motionNamed, shotInterface } from '../src/film/interfaceCues';
import { filmLookAt, namedIn } from '../src/film/looks';
import { buildTimeline } from '../src/film/timeline';

const config = raw as unknown as Config;
const cat = config.catalogue;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const fps = config.film.fps;
const marks = config.film.landmarks;
const lookAt = (frame: number) => filmLookAt(tl, frame / fps, config);
const shot = (code: string) => tl.shots.find((s) => s.code === code)!;

describe('the light cues, read from the timeline', () => {
  it('fade the picture in from black and out to black', () => {
    expect(lookAt(0).dark).toBe(1);
    expect(lookAt(shot('S01').cues[1]!.frame).dark).toBe(0);
    expect(lookAt(tl.frames - 1).dark).toBeCloseTo(1, 6);
    expect(lookAt(shot('S21').cues[1]!.frame - 1).dark).toBe(0);
  });

  it('light the first bulb on its landmark and reach the top by the next cue', () => {
    expect(lookAt(marks.firstBulbFrame - 1).strands).toEqual([]);
    const first = lookAt(marks.firstBulbFrame).strands;
    expect(first.length).toBe(1);
    expect(first[0]!.to).toBeGreaterThan(0);
    expect(first[0]!.to).toBeLessThan(0.05);
    // The chase runs at the approved draft's rate, 1.06 of the string in 2 s (film.js, `st.chase`), so it is at the
    // top ceil(2 / 1.06 * 30) = 57 frames in, three frames before the next cue, where every bulb pulses.
    const cue = shot('S03').cues[1]!.frame;
    const top = marks.firstBulbFrame + Math.ceil((2 / 1.06) * 30);
    expect(top).toBe(cue - 3);
    expect(lookAt(top - 1).strands[0]!.to).toBeLessThan(1);
    expect(lookAt(top).strands[0]!.to).toBe(1);
    expect(lookAt(cue).strands[0]!.to).toBe(1);
    expect(lookAt(cue).lift).toBeGreaterThan(0.5);
  });

  it('show the bulb, the colour set, the theme and the tree each cue names', () => {
    const ids = (code: string, read: (frame: number) => string | null): (string | null)[] => shot(code).cues.map((c) => read(c.frame + 14));
    // S04 keeps the design's own bulb and shows its strand in four states.
    expect(ids('S04', (f) => lookAt(f).bulb)).toEqual([null, null, null, null]);
    expect(ids('S04', (f) => lookAt(f).strands[0]!.colour)).toEqual(['warm', 'multi', 'candy', 'frost']);
    expect(ids('S04', (f) => lookAt(f).motion)).toEqual(['steady', 'twinkle', 'chase', 'fade']);
    expect(ids('S05', (f) => lookAt(f).strands[0]!.colour)).toEqual(['warm', 'cool', 'multi', 'candy']);
    // The light show (S13 to S18): the colour set and the motion each cue names, whole from 9 frames in.
    expect(ids('S13', (f) => lookAt(f).strands[0]!.colour)).toEqual(['multi', 'candy', 'frost', 'cool']);
    expect(ids('S13', (f) => lookAt(f).motion)).toEqual(['twinkle', 'chase', 'fade', 'twinkle']);
    expect(ids('S18', (f) => lookAt(f).strands[0]!.colour)).toEqual(['multi', 'frost', 'custom', 'warm']);
    expect(ids('S18', (f) => lookAt(f).motion)).toEqual(['twinkle', 'fade', 'chase', 'steady']);
  });

  it('race a new colour up the string from the bottom, the old one still lit above it', () => {
    const cue = shot('S05').cues[1]!;
    const racing = lookAt(cue.frame + 3).strands;
    expect(racing.length).toBe(2);
    expect(racing[0]).toMatchObject({ colour: 'cool', from: 0 });
    expect(racing[1]).toMatchObject({ colour: 'warm', to: 1 });
    expect(racing[0]!.to).toBe(racing[1]!.from);
  });

  it('hang the ornaments in step with the cues of S07 and never take one down', () => {
    const s = shot('S07');
    let before = 0;
    for (let f = s.startFrame; f < s.endFrame; f += 1) {
      const share = lookAt(f).ornaments;
      expect(share).toBeGreaterThanOrEqual(before);
      before = share;
    }
    expect(lookAt(s.startFrame).ornaments).toBeGreaterThan(0);
    expect(lookAt(s.cues[2]!.frame).ornaments).toBe(1);
  });

  it('go black for one beat before the drop, and flash on it', () => {
    const beat = (60 / config.film.bpm) * fps;
    // The beat is whole black ("one beat of black", kit/01-BRIEF.md), over a room with every light of its own at
    // nothing. The black is 1 less the lamps, which go out over two frames, so the frame before the beat stands
    // half way, 1 / 2, and the one before that is clear.
    for (let f = marks.dropFrame - beat; f < marks.dropFrame; f += 1) {
      expect(lookAt(f).dark).toBe(1);
      expect(lookAt(f).strands).toEqual([]);
      expect(lookAt(f).lamps).toBe(0);
    }
    expect(lookAt(marks.dropFrame - beat - 1).dark).toBeCloseTo(1 / 2, 4);
    expect(lookAt(marks.dropFrame - beat - 2).dark).toBe(0);
    expect(lookAt(marks.dropFrame).dark).toBe(0);
    expect(lookAt(marks.dropFrame).flash).toBeGreaterThan(0.8);
    expect(lookAt(marks.dropFrame).strands).toEqual([{ colour: null, from: 0, to: 1 }]);
  });

  it('fade the room lamps down from the lights-out landmark and keep them low', () => {
    expect(lookAt(marks.lightsOutFrame).lamps).toBe(1);
    // The approved draft takes the lamps down by 0.97 over 1.3 s and holds them at 0.03 (film.js, `st.lamp`).
    expect(lookAt(shot('S19').cues[1]!.frame).lamps).toBeCloseTo(1 - 0.97, 12);
    expect(lookAt(marks.lightsOutFrame + 30).lamps).toBeLessThan(1);
    expect(lookAt(shot('S20').startFrame + 5).lamps).toBe(0.03);
  });

  it('take the photo on its landmark, hold the picture from there and land the title on the end card', () => {
    expect(lookAt(marks.photoSnapFrame - 1).flash).toBe(0);
    expect(lookAt(marks.photoSnapFrame - 1).heldAt).toBeNull();
    expect(lookAt(marks.photoSnapFrame).flash).toBe(1);
    expect(lookAt(marks.photoSnapFrame + 20).heldAt).toBe(marks.photoSnapFrame / fps);
    expect(lookAt(marks.endCardFrame - 1).card).toBe(0);
    expect(lookAt(marks.endCardFrame + 29).card).toBeGreaterThan(0.9);
    expect(lookAt(marks.endCardFrame + 60).heldAt).toBe(marks.photoSnapFrame / fps);
  });

  it('keep every number of a look in its range on every frame', () => {
    for (let f = 0; f < tl.frames; f += 1) {
      const l = lookAt(f);
      for (const v of [l.dark, l.flash, l.lamps, l.ornaments, l.card]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
      expect(l.lift).toBeGreaterThanOrEqual(0);
      for (const s of l.strands) expect(s.to).toBeGreaterThan(s.from);
      expect(cat.rooms.some((r) => r.id === l.room)).toBe(true);
      expect(cat.themes.some((t) => t.id === l.theme)).toBe(true);
    }
  });

  it('find the catalogue entry a cue names', () => {
    expect(namedIn('C9 bulb flares on', cat.bulbs, true)?.id).toBe('c9');
    expect(namedIn('Cool White races up the string', cat.lightColours)?.id).toBe('cool');
    expect(namedIn('Whoosh starts into the room change', cat.species)).toBeNull();
  });
});

describe('the interface cues, read from the timeline', () => {
  it('say nothing in a clean shot and name the open step in an interface shot', () => {
    expect(filmInterfaceAt(tl, shot('S03').startFrame / fps, cat)).toBeNull();
    const steps = (code: string) => filmInterfaceAt(tl, (shot(code).startFrame + 1) / fps, cat)!.step;
    expect(steps('S05')).toBe('Lights');
    expect(steps('S07')).toBe('Ornaments');
    // The light show has no interface.
    expect(filmInterfaceAt(tl, (shot('S13').startFrame + 1) / fps, cat)).toBeNull();
  });

  it('pick one choice a cue, flip Lights Out in S19 and press the camera button on the photo landmark', () => {
    const s05 = shot('S05');
    expect(s05.cues.map((c) => filmInterfaceAt(tl, (c.frame + 2) / fps, cat)!.picked!.id)).toEqual(['warm', 'cool', 'multi', 'candy']);
    expect(filmInterfaceAt(tl, marks.lightsOutFrame / fps, cat)!.lightsOut).toBe(true);
    expect(filmInterfaceAt(tl, (marks.photoSnapFrame - 1) / fps, cat)!.photo).toBe(false);
    expect(filmInterfaceAt(tl, marks.photoSnapFrame / fps, cat)!.photo).toBe(true);
  });

  it('read the motion a cue names by " on <Motion>", and carry the one before it (decision (800), point 8, of the lead)', () => {
    expect(motionNamed('Candy Cane on Chase: red and white', cat.lightMotions)).toBe('chase');
    expect(motionNamed('Multicolor on Twinkle', cat.lightMotions)).toBe('twinkle');
    // A motion's word without "on" before it names no motion: the lamps fade, a chase of the eye.
    expect(motionNamed('The lamps fade down', cat.lightMotions)).toBeNull();
    expect(motionNamed('Cool White races up the string', cat.lightMotions)).toBeNull();
    // No cue of today's interface shots names a motion.
    const s05 = shot('S05');
    for (const c of s05.cues) {
      const at = filmInterfaceAt(tl, (c.frame + 2) / fps, cat)!;
      expect([at.picked!.motion, at.motionBefore]).toEqual([null, null]);
    }
    // S05 with motions in its words: a colour and a motion in one cue, then a motion alone, which keeps the colour.
    const words = ['Warm White', 'Candy Cane on Chase', 'on Twinkle', 'Cool White on Fade'];
    const tried = { ...s05, cues: s05.cues.map((c, i) => ({ ...c, do: words[i]! })) };
    const at = tried.cues.map((c) => shotInterface(tl, tried, (c.frame + 2 - tried.startFrame) / fps, cat)!);
    expect(at.map((a) => a.picked!.id)).toEqual(['warm', 'candy', 'candy', 'cool']);
    expect(at.map((a) => a.picked!.motion)).toEqual([null, 'chase', 'twinkle', 'fade']);
    expect(at.map((a) => a.pickedBefore)).toEqual([null, 'warm', 'warm', 'candy']);
    expect(at.map((a) => a.motionBefore)).toEqual([null, null, 'chase', 'twinkle']);
    // The colour is as old as the cue that named it (the interface builder's asking, decision (883), point 8): on a
    // cue of a motion alone the pick is new and the colour is not, so the colour's ring does not land a second time.
    const sinceCandy = (tried.cues[2]!.frame - tried.cues[1]!.frame + 2) / fps;
    expect(sinceCandy).toBeGreaterThan(2 / fps);
    const ages = [2 / fps, 2 / fps, sinceCandy, 2 / fps];
    at.forEach((a, i) => {
      expect(a.picked!.ageSeconds).toBeCloseTo(2 / fps, 9);
      expect(a.picked!.idAgeSeconds).toBeCloseTo(ages[i]!, 9);
    });
    // In the film as it stands every cue of S05 names its colour: the two ages are one.
    for (const c of s05.cues) {
      const p = filmInterfaceAt(tl, (c.frame + 7) / fps, cat)!.picked!;
      expect(p.idAgeSeconds).toBe(p.ageSeconds);
    }
  });

  it('carry the id of the pick before the newest, for the card that is left (row 79)', () => {
    // S05 picks Warm White, Cool White, Multicolor, Candy Cane in that order (the line above): each one leaves the one before it.
    const s05 = shot('S05');
    expect(s05.cues.map((c) => filmInterfaceAt(tl, (c.frame + 2) / fps, cat)!.pickedBefore)).toEqual([null, 'warm', 'cool', 'multi']);
    // Nothing is left before the shot's first pick, nor on it.
    expect(filmInterfaceAt(tl, s05.startFrame / fps, cat)!.pickedBefore).toBeNull();
    // In every interface shot the id carried is the one the cue before picked, to the frame the newest cue falls on.
    for (const s of tl.shots.filter((x) => x.kind === 'interface')) {
      s.cues.forEach((cue, i) => {
        const before = i === 0 ? null : filmInterfaceAt(tl, s.cues[i - 1]!.frame / fps, cat)!.picked!.id;
        if (i > 0 && cue.frame > s.cues[i - 1]!.frame) expect(filmInterfaceAt(tl, (cue.frame - 1) / fps, cat)!.picked!.index, `${s.code} cue ${i}, the frame before`).toBe(s.cues[i - 1]!.index);
        expect(filmInterfaceAt(tl, cue.frame / fps, cat)!.pickedBefore, `${s.code} cue ${i}`).toBe(before);
      });
    }
  });
});
