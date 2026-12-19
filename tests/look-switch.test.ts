import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, LOOK_WITH_ALL, lookAsked, lookFromAddress, lookLeftOut, lookOn, lookSettings, setLook, setSparkDrawing } from '../src/core/lookSettings';

afterEach(() => {
  setLook('fraser', false);
  setLook('room', false);
});

describe('the look switch and its reader', () => {
  it('keeps every part off until it is asked for', () => {
    expect(lookOn('fraser')).toBe(false);
    expect(lookOn('room')).toBe(false);
    expect(lookSettings.fraser.real).toBe(false);
  });

  it('switches one part on and off without touching the other', () => {
    setLook('room', true);
    expect(lookOn('room')).toBe(true);
    expect(lookOn('fraser')).toBe(false);
    expect(lookSettings.fraser.real).toBe(false);
    setLook('fraser', true);
    expect(lookOn('fraser')).toBe(true);
    expect(lookSettings.fraser.real).toBe(true);
    setLook('room', false);
    expect(lookOn('room')).toBe(false);
    expect(lookOn('fraser')).toBe(true);
  });

  it('reads the parts from a page address: one name, a list, all, and nothing when no look is asked', () => {
    lookFromAddress('?frame=270');
    expect([lookOn('fraser'), lookOn('room')]).toEqual([false, false]);
    lookFromAddress('?look=room');
    expect([lookOn('fraser'), lookOn('room')]).toEqual([false, true]);
    setLook('room', false);
    lookFromAddress('?look=fraser, room');
    expect([lookOn('fraser'), lookOn('room')]).toEqual([true, true]);
    setLook('fraser', false);
    setLook('room', false);
    lookFromAddress('?look=all');
    expect([lookOn('fraser'), lookOn('room')]).toEqual([true, true]);
    for (const word of LOOK_WITH_ALL) setLook(word, false);
    setLook('fraser', false);
    setLook('room', false);
    lookFromAddress('?look=tree');
    expect([lookOn('fraser'), lookOn('room')]).toEqual([false, false]);
  });
});
describe('the kept list: what the word all switches on with the three real parts (decision (129))', () => {
  const PARTS = ['fraser', 'room', 'lights'] as const;
  // As the page starts: no part, and of the trials only the three that are on from the start (decision (95)).
  const start = (): void => {
    for (const word of PARTS) setLook(word, false);
    for (const word of LOOK_TRIALS) setLook(word, LOOK_KEPT.includes(word));
  };

  afterEach(start);

  // The pin was thirty-seven, ending in nearblade; the word nearfill is the thirty-eighth (decision (861), point 7).
  // The pin was thirty-eight, ending in nearfill; restneedle, roundblade and bladegreen are the thirty-ninth to the
  // forty-first (decisions (909), point 4 and (910), point 2).
  // The pin was forty-one, ending in bladegreen; toplay is the forty-second (decision (931), point 1).
  // The pin was forty-two, ending in toplay; glowlast is the forty-third (decision (940), point 3).
  // The pin was forty-four, ending in paleline; stipple is the forty-fifth (decision (961), point 3).
  // The pin was fifty-one, ending in twigbark; limbbark is the fifty-second (decision (1047), point 5).
  // The pin was fifty-two, ending in limbbark; restlift is the fifty-third (decisions (1179), point 2, and (1182), point A).
  // The pin was fifty-three, ending in restlift; nearclothe, neartwig and twigslim are the fifty-fourth to the fifty-sixth (decision (1536), point 5).
  // The pin was fifty-six, ending in twigslim; highclothe and hightwig are the fifty-seventh and the fifty-eighth (decision (1632), point 4).
  // The pin was fifty-eight, ending in hightwig; farpass and restlimb are the fifty-ninth and the sixtieth (decisions (1650), point 1, and (1654), points 1 and 3).
  // The pin was sixty-three, ending in farshare; lowlimb is the sixty-fourth (decision (1744), point 6) and lowmove
  // the sixty-fifth (decision (1748), point 3).
  it('is sixty-five trials: boughs, size, whorl, lowseat, tuft, topwood, onestem, poolgreen, bandpaint, comb, keen, spark, lamp, warm, grain, glint, facet, fuller, dot, phone, slim, spread, tips, finecard, thinfrom, lit, finewood, greencomb, finecut, mildsmooth, needlespair, needlesease, showmotion, microglass, quietbud, twigbrown, nearblade, nearfill, restneedle, roundblade, bladegreen, toplay, glowlast, paleline, stipple, lampbody, lampwash, bladetip, bladebody, lamphue, twigbark, limbbark, restlift, nearclothe, neartwig, twigslim, highclothe, hightwig, farpass, restlimb, sparkletwo, farscale, farshare, lowlimb, lowmove; none of them is on from the start', () => {
    expect([...LOOK_WITH_ALL]).toEqual(['boughs', 'size', 'whorl', 'lowseat', 'tuft', 'topwood', 'onestem', 'poolgreen', 'bandpaint', 'comb', 'keen', 'spark', 'lamp', 'warm', 'grain', 'glint', 'facet', 'fuller', 'dot', 'phone', 'slim', 'spread', 'tips', 'finecard', 'thinfrom', 'lit', 'finewood', 'greencomb', 'finecut', 'mildsmooth', 'needlespair', 'needlesease', 'showmotion', 'microglass', 'quietbud', 'twigbrown', 'nearblade', 'nearfill', 'restneedle', 'roundblade', 'bladegreen', 'toplay', 'glowlast', 'paleline', 'stipple', 'lampbody', 'lampwash', 'bladetip', 'bladebody', 'lamphue', 'twigbark', 'limbbark', 'restlift', 'nearclothe', 'neartwig', 'twigslim', 'highclothe', 'hightwig', 'farpass', 'restlimb', 'sparkletwo', 'farscale', 'farshare', 'lowlimb', 'lowmove']);
    for (const word of LOOK_WITH_ALL) {
      expect(LOOK_TRIALS).toContain(word);
      expect(LOOK_KEPT).not.toContain(word);
      expect(lookOn(word), word).toBe(false);
    }
    // The seat, the face and the spot are on from the start, and no other trial is.
    expect([...LOOK_KEPT]).toEqual(['seen', 'face', 'glow']);
    for (const word of LOOK_TRIALS) expect(lookOn(word), word).toBe(LOOK_KEPT.includes(word));
  });

  it("the bulb's form rides the word all at its third drawing, the standing one; the first and the second are asked by number (decision (306), point 4 (b))", () => {
    const S = lookSettings.lights.sparkTrial;
    // Before any word: the third stands, and with the word off the halo is the halo's own.
    expect(S.variant).toBe(3);
    expect(lookSettings.halo).toBe(lookSettings.haloOwn);
    lookFromAddress('?look=all');
    expect(lookOn('spark')).toBe(true);
    expect(S.variant).toBe(3);
    expect(lookSettings.halo).toEqual({ ...lookSettings.haloOwn, ...S.third.halo });
    // Left out by its name with a minus, as every word of the kept list.
    start();
    lookFromAddress('?look=all,-spark');
    expect(lookOn('spark')).toBe(false);
    expect(lookSettings.halo).toBe(lookSettings.haloOwn);
    // The first and the second by number, for a comparison; the third comes back by its own.
    try {
      lookFromAddress('?look=all,spark:1');
      expect([lookOn('spark'), S.variant]).toEqual([true, 1]);
      lookFromAddress('?look=all,spark:2');
      expect(S.variant).toBe(2);
      lookFromAddress('?look=all,spark:3');
      expect(S.variant).toBe(3);
    } finally {
      setSparkDrawing(3);
    }
  });

  it('all switches the three parts and the kept list on, and no other trial; the three on from the start stay on', () => {
    lookFromAddress('?look=all');
    for (const word of PARTS) expect(lookOn(word), word).toBe(true);
    for (const word of LOOK_TRIALS) expect(lookOn(word), word).toBe(LOOK_WITH_ALL.includes(word) || LOOK_KEPT.includes(word));
    // The trials that stay off under all, by name.
    for (const word of ['lap', 'pools', 'shoot', 'midrib', 'farlight', 'needle', 'carry', 'finebulb', 'gleam', 'blade', 'bowroll'] as const) expect(lookOn(word), word).toBe(false);
    // The seat, the face and the spot are on by the start and not by the word all.
    expect(lookAsked(['all']).sort()).toEqual([...PARTS, ...LOOK_WITH_ALL].sort());
    for (const word of ['seen', 'face', 'glow'] as const) expect(lookOn(word), word).toBe(true);
  });

  it('a kept word still answers to its own name, and so does every other trial, with all or without', () => {
    for (const word of LOOK_TRIALS) {
      start();
      lookFromAddress(`?look=${word}`);
      for (const other of [...PARTS, ...LOOK_TRIALS]) expect(lookOn(other), `${word}: ${other}`).toBe(other === word || LOOK_KEPT.includes(other));
    }
    start();
    lookFromAddress('?look=all,needle');
    expect(lookOn('needle')).toBe(true);
    for (const word of LOOK_WITH_ALL) expect(lookOn(word), word).toBe(true);
  });

  it('a word with a minus before it is left out, under all too: a part, a word of the kept list, a word on from the start', () => {
    lookFromAddress('?look=all,-size,-glow,-room');
    expect([lookOn('fraser'), lookOn('room'), lookOn('lights')]).toEqual([true, false, true]);
    for (const word of LOOK_WITH_ALL) expect(lookOn(word), word).toBe(word !== 'size');
    expect([lookOn('seen'), lookOn('face'), lookOn('glow')]).toEqual([true, true, false]);
    expect(lookLeftOut(['all', '-size', '-glow', '-room']).sort()).toEqual(['glow', 'room', 'size']);
  });

  it('with no look word, or with a word that names no part, nothing is switched on or off', () => {
    for (const address of ['', '?frame=270', '?look=', '?look=tree', '?look=ornaments,trim']) {
      lookFromAddress(address);
      for (const word of PARTS) expect(lookOn(word), `${address}: ${word}`).toBe(false);
      for (const word of LOOK_TRIALS) expect(lookOn(word), `${address}: ${word}`).toBe(LOOK_KEPT.includes(word));
    }
  });
});
