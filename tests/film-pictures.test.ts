// Row 41 of kit/REQUESTS.md: how two pictures of the page are compared for the one line of the determinism tool
// that takes the page with the interface over a film frame (tools/lib/pictures.mjs). The same bytes are exact; a
// difference of 1 level on at most 0.6 percent of the pixels is the browser's dither; anything more differs.
import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { DITHER_MOST_LEVEL, DITHER_MOST_SHARE, comparePictures, decodePng, type Picture } from '../tools/lib/pictures.mjs';

// The size of the page picture the tool takes at the preview format: 960 by 540, 518,400 pixels.
const WIDTH = 960, HEIGHT = 540, PIXELS = WIDTH * HEIGHT;
/** A picture with something in every pixel, the same each time. */
const picture = (): Picture => {
  const data = new Uint8Array(PIXELS * 4);
  for (let p = 0; p < PIXELS; p++) data.set([(p * 7) % 200 + 20, (p * 13) % 200 + 20, (p * 29) % 200 + 20, 255], p * 4);
  return { width: WIDTH, height: HEIGHT, data };
};
/** The same picture with `count` pixels from pixel `from` on moved by `by` levels in one channel. */
const moved = (count: number, by: number, from = 271 * WIDTH, channel = 1): Picture => {
  const out = picture();
  for (let p = from; p < from + count; p++) out.data[p * 4 + channel]! += by;
  return out;
};

describe('two pictures of the page compared', () => {
  it('states the limits of the ruling: 1 level, and 0.6 percent of the pixels, which is 3,110 of 518,400', () => {
    expect(DITHER_MOST_LEVEL).toBe(1);
    expect(DITHER_MOST_SHARE).toBe(0.006);
    // 518,400 x 0.006 = 3,110.4, so 3,110 pixels pass and 3,111 do not.
    expect(PIXELS).toBe(518400);
    expect(Math.floor(PIXELS * DITHER_MOST_SHARE)).toBe(3110);
  });

  it('calls the same bytes exact', () => {
    expect(comparePictures(picture(), picture())).toEqual({ verdict: 'exact', pixels: 0, of: PIXELS, largest: 0, rows: null });
  });

  it('calls 1 level on a few pixels the dither, and says how many, how much and in which rows', () => {
    // 1,475 pixels from the start of row 271: one whole row of 960 and 515 of the next, so rows 271 to 272.
    expect(comparePictures(picture(), moved(1475, 1))).toEqual({ verdict: 'dither', pixels: 1475, of: PIXELS, largest: 1, rows: [271, 272] });
    // One level down counts as one level up, in any channel, the alpha too.
    expect(comparePictures(picture(), moved(3, -1, 0, 3))).toEqual({ verdict: 'dither', pixels: 3, of: PIXELS, largest: 1, rows: [0, 0] });
    // Whichever picture comes first.
    expect(comparePictures(moved(1475, 1), picture()).verdict).toBe('dither');
    // A pixel off in two channels is one pixel.
    const two = moved(1, 1, 5 * WIDTH, 0);
    two.data[5 * WIDTH * 4 + 2]! += 1;
    expect(comparePictures(picture(), two)).toEqual({ verdict: 'dither', pixels: 1, of: PIXELS, largest: 1, rows: [5, 5] });
  });

  it('fails 2 levels on one pixel', () => {
    expect(comparePictures(picture(), moved(1, 2))).toEqual({ verdict: 'differ', pixels: 1, of: PIXELS, largest: 2, rows: [271, 271] });
    // And one pixel of 2 levels among many of 1.
    const mixed = moved(1475, 1);
    mixed.data[300 * WIDTH * 4]! += 2;
    expect(comparePictures(picture(), mixed)).toMatchObject({ verdict: 'differ', pixels: 1476, largest: 2, rows: [271, 300] });
  });

  it('fails 1 level on more than 0.6 percent of the pixels, and passes it on exactly as many as the limit', () => {
    expect(comparePictures(picture(), moved(3110, 1, 0)).verdict).toBe('dither');
    expect(comparePictures(picture(), moved(3111, 1, 0))).toMatchObject({ verdict: 'differ', pixels: 3111, largest: 1 });
    expect(comparePictures(picture(), moved(PIXELS, 1, 0)).verdict).toBe('differ');
  });

  it('fails two pictures of two sizes', () => {
    const small: Picture = { width: 2, height: 2, data: new Uint8Array(16) };
    expect(comparePictures(picture(), small)).toMatchObject({ verdict: 'differ', pixels: null, sizes: ['960 by 540', '2 by 2'] });
  });
});

describe('a PNG read into its pixels', () => {
  // A PNG made here by the format's own rules: the header, the lines each behind its filter byte, deflated, the end.
  const chunk = (type: string, body: Buffer): Buffer => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4, 'latin1');
    // The reader does not check the sum at a chunk's end, so four bytes stand in its place.
    return Buffer.concat([head, body, Buffer.alloc(4)]);
  };
  const png = (width: number, height: number, colour: 2 | 6, lines: number[][]): Buffer => {
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(height, 4);
    header.set([8, colour, 0, 0, 0], 8);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(Buffer.from(lines.flat()))), chunk('IEND', Buffer.alloc(0))]);
  };

  it('reads colour without alpha as four bytes a pixel, through each of the five line filters', () => {
    // Two pixels a line, three bytes a pixel. Line 1 plain; line 2 "left"; line 3 "up"; line 4 "average"; line 5 "Paeth".
    const file = png(2, 5, 2, [
      [0, 10, 20, 30, 40, 50, 60],
      [1, 1, 2, 3, 4, 5, 6],
      [2, 1, 1, 1, 1, 1, 1],
      [3, 0, 0, 0, 10, 10, 10],
      [4, 1, 1, 1, 1, 1, 1],
    ]);
    const got = decodePng(file);
    expect([got.width, got.height]).toEqual([2, 5]);
    expect([...got.data]).toEqual([
      10, 20, 30, 255, 40, 50, 60, 255,
      // left: the first pixel as written, the second adds the first.
      1, 2, 3, 255, 5, 7, 9, 255,
      // up: each byte adds the one over it.
      2, 3, 4, 255, 6, 8, 10, 255,
      // average: the first pixel adds half of the one over it (1, 1, 2); the second adds half of left plus up, (1 + 6) / 2 = 3 and so on.
      1, 1, 2, 255, 13, 14, 16, 255,
      // Paeth: the first pixel has only the one over it (1 + 1, 1 + 1, 1 + 2). The second takes the nearest of left,
      // up and corner to left + up - corner: left 2, up 13, corner 1 give 14, nearest is up, so 1 + 13 = 14; then
      // 2, 14, 1 give 15, up again, 1 + 14 = 15; then 3, 16, 2 give 17, up again, 1 + 16 = 17.
      2, 2, 3, 255, 14, 15, 17, 255,
    ]);
  });

  it('reads colour with alpha as it stands, and refuses what the browser does not write', () => {
    const got = decodePng(png(1, 2, 6, [[0, 1, 2, 3, 4], [2, 1, 1, 1, 1]]));
    expect([...got.data]).toEqual([1, 2, 3, 4, 2, 3, 4, 5]);
    expect(() => decodePng(Buffer.from('not a picture'))).toThrow('not a PNG file');
    expect(() => decodePng(png(1, 1, 6, [[0, 1, 2, 3]]))).toThrow('another count of bytes');
  });
});
