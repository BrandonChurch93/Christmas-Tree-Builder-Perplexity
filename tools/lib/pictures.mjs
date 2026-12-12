// Two pictures of the page compared pixel by pixel (row 41 of kit/REQUESTS.md), and a PNG read into its pixels.
// Used by tools/determinism.mjs for the page picture with the interface over a film frame, and by nothing else:
// every other line of that tool stays exact.
import { inflateSync } from 'node:zlib';

/** A page picture passes as "within the browser's dither" only if no channel of any pixel differs by more than this. */
export const DITHER_MOST_LEVEL = 1;
/** And only if at most this share of the picture's pixels differ: 0.6 percent, 3,110 of the 518,400 of 960 by 540. */
export const DITHER_MOST_SHARE = 0.006;

/**
 * Compares two pictures of one size, each `{ width, height, data }` with four bytes a pixel (red, green, blue, alpha).
 * `verdict` is 'exact' when every byte is the same; 'dither' when no channel differs by more than DITHER_MOST_LEVEL
 * and at most DITHER_MOST_SHARE of the pixels differ; 'differ' for anything more, and for two sizes.
 * `pixels` is how many pixels differ, `largest` the largest difference of a channel, `rows` the first and the last
 * row a differing pixel lies in (from 0 at the top), or null when none differs.
 */
export function comparePictures(a, b) {
  if (a.width !== b.width || a.height !== b.height || a.data.length !== b.data.length || a.data.length !== a.width * a.height * 4) {
    return { verdict: 'differ', pixels: null, of: null, largest: null, rows: null, sizes: [`${a.width} by ${a.height}`, `${b.width} by ${b.height}`] };
  }
  const of = a.width * a.height;
  let pixels = 0, largest = 0, first = -1, last = -1;
  for (let p = 0; p < of; p++) {
    let most = 0;
    for (let c = 0; c < 4; c++) {
      const d = Math.abs(a.data[p * 4 + c] - b.data[p * 4 + c]);
      if (d > most) most = d;
    }
    if (most === 0) continue;
    pixels++;
    if (most > largest) largest = most;
    const row = Math.floor(p / a.width);
    if (first < 0) first = row;
    last = row;
  }
  const verdict = pixels === 0 ? 'exact' : largest <= DITHER_MOST_LEVEL && pixels <= DITHER_MOST_SHARE * of ? 'dither' : 'differ';
  return { verdict, pixels, of, largest, rows: pixels ? [first, last] : null };
}

/** Reads a PNG as the browser writes a page picture (8 bits a channel, colour with or without alpha, not interlaced). */
export function decodePng(file) {
  const sign = [137, 80, 78, 71, 13, 10, 26, 10];
  if (file.length < 8 || sign.some((v, i) => file[i] !== v)) throw new Error('not a PNG file');
  let width = 0, height = 0, channels = 0;
  const parts = [];
  for (let at = 8; at + 8 <= file.length; ) {
    const length = file.readUInt32BE(at);
    const type = file.toString('latin1', at + 4, at + 8);
    const body = file.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      const depth = body[8], colour = body[9], interlace = body[12];
      if (depth !== 8 || (colour !== 2 && colour !== 6) || interlace !== 0) throw new Error(`a PNG of ${depth} bits, colour type ${colour}, interlace ${interlace} is not read here`);
      channels = colour === 6 ? 4 : 3;
    } else if (type === 'IDAT') parts.push(body);
    else if (type === 'IEND') break;
    at += 12 + length;
  }
  if (!channels) throw new Error('the PNG has no header');
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * channels;
  if (raw.length !== (stride + 1) * height) throw new Error('the PNG holds another count of bytes than its size says');
  const lines = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const from = y * (stride + 1) + 1, to = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? lines[to + x - channels] : 0;
      const up = y > 0 ? lines[to + x - stride] : 0;
      const corner = x >= channels && y > 0 ? lines[to + x - stride - channels] : 0;
      let add = 0;
      if (filter === 1) add = left;
      else if (filter === 2) add = up;
      else if (filter === 3) add = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - corner, pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - corner);
        add = pa <= pb && pa <= pc ? left : pb <= pc ? up : corner;
      } else if (filter !== 0) throw new Error(`a PNG line with filter ${filter} is not read here`);
      lines[to + x] = (raw[from + x] + add) & 255;
    }
  }
  if (channels === 4) return { width, height, data: lines };
  const data = Buffer.alloc(width * height * 4, 255);
  for (let p = 0; p < width * height; p++) lines.copy(data, p * 4, p * 3, p * 3 + 3);
  return { width, height, data };
}
