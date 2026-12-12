import { afterEach, describe, expect, it } from 'vitest';
import { lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';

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
    setLook('fraser', false);
    setLook('room', false);
    lookFromAddress('?look=tree');
    expect([lookOn('fraser'), lookOn('room')]).toEqual([false, false]);
  });
});
