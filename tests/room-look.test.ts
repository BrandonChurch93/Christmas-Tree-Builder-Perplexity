import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOOK_OPENS_REAL, lookSearch } from '../src/core/lookSettings';
import { realRoomOn, roomFromAddress, setRoomLook } from '../src/world/rooms/roomSettings';
import settingsText from '../src/world/rooms/roomSettings.ts?raw';

afterEach(() => {
  setRoomLook(null);
  vi.unstubAllGlobals();
});

/** The room's own switch as a page with this address would read it. */
function onPage(search: string): boolean {
  vi.stubGlobal('location', { search });
  return realRoomOn();
}

describe("the room's reader of the look word", () => {
  it('asks the one call for the page\'s look and never reads the address itself (decision (256), point 2)', () => {
    // The flip is one constant in src/core/lookSettings.ts. A reader that went to the address by itself would
    // leave the stand-in room standing on a page that opens on the real units.
    expect(settingsText).toContain('return roomFromAddress(lookSearch());');
    // The one address the settings still read by themselves is the word of the room's programs
    // (?roomPrograms=), which is no look word and a trial's alone.
    for (const line of settingsText.split('\n')) {
      if (line.includes('location.search')) expect(line).toContain('roomProgramsFromAddress(location.search)');
    }
    expect(settingsText).not.toContain('roomFromAddress(location');
  });

  it('follows the address where it carries a look word, whatever the constant says', () => {
    expect(onPage('?look=room')).toBe(true);
    expect(onPage('?look=fraser,room')).toBe(true);
    expect(onPage('?look=all')).toBe(true);
    expect(onPage('?look=fraser')).toBe(false);
    // The word that names the stand-ins whole: a tool or a test that means the stand-in room says it.
    expect(onPage('?look=plain')).toBe(false);
    expect(onPage('?scene=blockout&look=plain')).toBe(false);
  });

  it('opens a live page with no look word as the shared constant says, and a capture page as its address is written', () => {
    // Written against the constant and not against false, so that the turn of the constant does not turn this red.
    expect(onPage('')).toBe(LOOK_OPENS_REAL);
    expect(onPage('?scene=blockout')).toBe(LOOK_OPENS_REAL);
    for (const mode of ['capture', 'autopilot', 'probe']) expect(onPage(`?mode=${mode}`), mode).toBe(false);
    // What the room does once the constant is turned, read through the call's own second word.
    expect(roomFromAddress(lookSearch('', true))).toBe(true);
    expect(roomFromAddress(lookSearch('?scene=blockout', true))).toBe(true);
    expect(roomFromAddress(lookSearch('?look=plain', true))).toBe(false);
    expect(roomFromAddress(lookSearch('?mode=capture', true))).toBe(false);
    expect(roomFromAddress(lookSearch('?look=', true))).toBe(true);
  });

  it('is off where there is no page, and a hand on the switch outranks the address', () => {
    expect(realRoomOn()).toBe(false);
    setRoomLook(true);
    expect(realRoomOn()).toBe(true);
    setRoomLook(false);
    expect(onPage('?look=room')).toBe(false);
  });
});
