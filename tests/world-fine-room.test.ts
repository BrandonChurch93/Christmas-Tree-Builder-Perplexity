// THE ROOM READ FINELY (decisions (1072), point 3 a, and (1078), of Dec 17): the look word `fineroom`, on under the
// word all and by its own name; -fineroom takes it off, and a search with no look leaves it off. Off, the glass's text
// is the head's to the byte. On, the text holds one more picture of the room and reads a mirror's sharp share from it
// where a frame has one; which frame has one is the drawing's own (a frame drawn whole, over fineRoom.over lines).
import { afterEach, describe, expect, it } from 'vitest';
import { ballFragment } from '../src/world/ornaments/balls';
import { fineRoom, fineRoomFromAddress, fineRoomOn, ornamentSettings, setFineRoomLook } from '../src/world/ornaments/ornamentSettings';

afterEach(() => { setFineRoomLook(null); });

describe('the fine room stands under the word fineroom', () => {
  it('is on under all and by its name, off by -fineroom and with no look, and a hand sets it and hands it back', () => {
    expect(fineRoomFromAddress('')).toBe(false);
    expect(fineRoomFromAddress('?look=fraser,room,ornaments')).toBe(false);
    expect(fineRoomFromAddress('?look=all')).toBe(true);
    expect(fineRoomFromAddress('?look=all,nearneedle,quietbud,twigbrown')).toBe(true);
    expect(fineRoomFromAddress('?look=fineroom')).toBe(true);
    expect(fineRoomFromAddress('?look=all,-fineroom')).toBe(false);
    expect(fineRoomOn()).toBe(false);
    setFineRoomLook(true);
    expect(fineRoomOn()).toBe(true);
    setFineRoomLook(null);
    expect(fineRoomOn()).toBe(false);
  });

  it('adds nothing to the glass\'s text while it is off, and one picture and one read while it is on', () => {
    setFineRoomLook(false);
    const off = ballFragment();
    expect(off).not.toContain('tRoomFine');
    expect(off).not.toContain('uFineMore');
    setFineRoomLook(true);
    const on = ballFragment();
    expect(on).toContain('uniform samplerCube tRoomFine;');
    expect(on.split('textureLod(tRoomFine').length - 1).toBe(1);
    // The mend of Dec 29: the fine read is a function of its own, named once and called once, and the shared read
    // holds no switch between the two pictures (the text Windows' Direct3D compiler ran out of stack on).
    expect(on.split('roomFine(').length - 1).toBe(2);
    expect(on.split('textureLod(tRoom,').length - 1).toBe(off.split('textureLod(tRoom,').length - 1 + 1);
    expect(on).not.toContain('readFine');
    // Every line of the text that is off is in the text that is on but the three the word rewrites.
    const kept = new Set(on.split('\n'));
    const gone = off.split('\n').filter((line) => !kept.has(line));
    expect(gone.length).toBeLessThanOrEqual(3);
  });

  it('is taken over 1080 lines alone, four times as wide a face as the shared picture', () => {
    expect(fineRoom.over).toBe(1080);
    expect(fineRoom.faces).toBe(4 * ornamentSettings.picture.size);
  });
});
