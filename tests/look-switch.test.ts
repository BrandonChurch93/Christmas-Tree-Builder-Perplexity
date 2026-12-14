import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, lookAsked, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';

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
    for (const word of LOOK_KEPT) setLook(word, false);
    setLook('fraser', false);
    setLook('room', false);
    lookFromAddress('?look=tree');
    expect([lookOn('fraser'), lookOn('room')]).toEqual([false, false]);
  });
});
describe('the kept list: what the word all switches on with the three real parts (decision (129))', () => {
  const PARTS = ['fraser', 'room', 'lights'] as const;
  const clear = (): void => {
    for (const word of [...PARTS, ...LOOK_TRIALS]) setLook(word, false);
  };

  it('is seven trials: boughs, size, whorl, lowseat, tuft, topwood, onestem', () => {
    expect([...LOOK_KEPT]).toEqual(['boughs', 'size', 'whorl', 'lowseat', 'tuft', 'topwood', 'onestem']);
    for (const word of LOOK_KEPT) expect(LOOK_TRIALS).toContain(word);
  });

  it('all switches the three parts and the kept list on, and no other trial', () => {
    clear();
    lookFromAddress('?look=all');
    for (const word of PARTS) expect(lookOn(word), word).toBe(true);
    for (const word of LOOK_TRIALS) expect(lookOn(word), word).toBe(LOOK_KEPT.includes(word));
    // The trials that stay off under all, by name: none of them is kept.
    for (const word of ['lap', 'pools', 'shoot', 'midrib', 'farlight', 'needle', 'carry', 'seen', 'face', 'glow', 'finebulb', 'spark', 'gleam'] as const) expect(lookOn(word), word).toBe(false);
    expect(lookAsked(['all']).sort()).toEqual([...PARTS, ...LOOK_KEPT].sort());
    clear();
  });

  it('a kept word still answers to its own name, and so does every other trial, with all or without', () => {
    for (const word of LOOK_TRIALS) {
      clear();
      lookFromAddress(`?look=${word}`);
      for (const other of [...PARTS, ...LOOK_TRIALS]) expect(lookOn(other), `${word}: ${other}`).toBe(other === word);
    }
    clear();
    lookFromAddress('?look=all,needle');
    expect(lookOn('needle')).toBe(true);
    for (const word of LOOK_KEPT) expect(lookOn(word), word).toBe(true);
    clear();
  });

  it('with no look word, or with a word that names no part, nothing is switched on', () => {
    clear();
    for (const address of ['', '?frame=270', '?look=', '?look=tree', '?look=ornaments,trim']) {
      lookFromAddress(address);
      for (const word of [...PARTS, ...LOOK_TRIALS]) expect(lookOn(word), `${address}: ${word}`).toBe(false);
    }
  });
});

