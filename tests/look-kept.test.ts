import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEPT, LOOK_TRIALS, laySeen, layStops, lookFromAddress, lookOn, lookSettings, setLook } from '../src/core/lookSettings';

afterEach(() => {
  for (const word of ['fraser', 'lights'] as const) setLook(word, false);
  for (const word of LOOK_TRIALS) setLook(word, LOOK_KEPT.includes(word));
});

describe("H8's three, the seat, the face and the spot, are kept and on (decision (95))", () => {
  it('has the three on from the start, and no other trial', () => {
    expect([...LOOK_KEPT]).toEqual(['seen', 'face', 'glow']);
    for (const word of LOOK_TRIALS) expect(lookOn(word), word).toBe(LOOK_KEPT.includes(word));
    // The lay reads the face's numbers on the seat's, and the walk the face's.
    expect(laySeen()).toEqual({ ...lookSettings.lights.lay.seen, ...lookSettings.lights.seenTrial, ...lookSettings.lights.faceTrial.seen });
    expect(layStops()).toBe(lookSettings.lights.faceTrial.walk);
  });

  it('leaves the real parts off: the page draws its stand-ins until a part is asked for', () => {
    expect([lookOn('fraser'), lookOn('room'), lookOn('lights')]).toEqual([false, false, false]);
    expect(lookSettings.lights.real).toBe(false);
  });

  it('switches a kept word off by a call, or by its name with a minus before it in the page address', () => {
    setLook('glow', false);
    expect([lookOn('seen'), lookOn('face'), lookOn('glow')]).toEqual([true, true, false]);
    setLook('glow', true);
    lookFromAddress('?look=fraser,lights,-face');
    expect([lookOn('fraser'), lookOn('lights'), lookOn('seen'), lookOn('face'), lookOn('glow')]).toEqual([true, true, true, false, true]);
    expect(layStops()).toBe(lookSettings.lights.walk);
    // A word named with and without the minus is off; a part can be left out the same way.
    lookFromAddress('?look=all,-lights,seen,-seen');
    expect([lookOn('lights'), lookOn('seen')]).toEqual([false, false]);
    // An address that asks for no look changes nothing.
    lookFromAddress('?frame=270');
    expect([lookOn('seen'), lookOn('face'), lookOn('glow')]).toEqual([false, false, true]);
  });
});
