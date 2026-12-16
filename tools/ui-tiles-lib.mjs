// What tools/ui-tiles.mjs knows of the pictures' files without a browser: how a file is named, what a WebP file says
// of itself, and whether a list and a folder agree. Nothing here draws or writes a picture.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** A file's name as the page accepts it (src/ui/tiles.ts, TILE_FILE). */
export const TILE_FILE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.[0-9a-f]{8}\.webp$/;

/** Words as part of a file's name: small letters and digits, everything else a hyphen. */
export const slug = (words) => String(words).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** The eight hex a file's name carries: the start of the SHA-256 of its bytes. */
export const hash8 = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 8);

/** A picture's name: its words (the plain ball of a swatch is `ball`), eight hex of its bytes' hash, .webp. */
export function tileName(row, bytes) {
  const words = [row.design === '' ? 'ball' : row.design, row.finish, row.colour].filter((w) => w !== '').map(slug).join('-');
  return `${words}.${hash8(bytes)}.webp`;
}

/** The name of a look's picture on its tile of the Themes step: `look`, the look's id, eight hex of its bytes' hash, .webp. */
export const lookName = (look, bytes) => `look-${slug(look)}.${hash8(bytes)}.webp`;

/** The name of a garland's picture on its tile of the Garland step: `garland`, the garland's name, eight hex of its bytes' hash, .webp. */
export const garlandName = (garland, bytes) => `garland-${slug(garland)}.${hash8(bytes)}.webp`;

/** The width and height a WebP file names in its own head, or null when the bytes are no WebP file. */
export function webpSize(bytes) {
  if (bytes.length < 30 || bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.toString('latin1', 8, 12) !== 'WEBP') return null;
  const kind = bytes.toString('latin1', 12, 16);
  if (kind === 'VP8X') return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) };
  if (kind === 'VP8 ') return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') {
    const bits = bytes.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
  }
  return null;
}

/**
 * Sets a list beside a folder. Every row's file is there, is named as the page accepts, carries the hash and the
 * size the row says, and is a square WebP of the row's side; no row stands twice; nothing else lies in the folder.
 * `looks`: the looks' pictures (LOOK_TILES), held to the same but for the shape: the width and the height the row says.
 * `garlands`: the garlands' pictures (GARLAND_TILES), held as the rows are: square, of the row's side.
 * A folder that does not exist holds no file. Returns the faults in words, and what was counted.
 */
export function checkList(rows, folder, looks = [], garlands = []) {
  const faults = [];
  const there = existsSync(folder) ? readdirSync(folder).sort() : [];
  const keys = new Set();
  const named = new Set();
  let bytesInAll = 0;
  for (const r of rows) {
    const key = `${r.design}|${r.finish}|${r.colour}`;
    const say = `${r.design === '' ? 'the plain ball' : r.design}${r.finish ? `, ${r.finish}` : ''}${r.colour ? `, ${r.colour}` : ''}`;
    if (keys.has(key)) faults.push(`${say}: the row stands twice`);
    keys.add(key);
    if (named.has(r.file)) faults.push(`${say}: its file ${r.file} is named by another row too`);
    named.add(r.file);
    if (!TILE_FILE.test(r.file)) { faults.push(`${say}: its file's name "${r.file}" is not as the page accepts`); continue; }
    if (!there.includes(r.file)) { faults.push(`${say}: its file ${r.file} is not in the folder`); continue; }
    const bytes = readFileSync(join(folder, r.file));
    bytesInAll += bytes.length;
    if (bytes.length !== r.bytes) faults.push(`${say}: ${r.file} is ${bytes.length} bytes, the row says ${r.bytes}`);
    if (!r.file.endsWith(`.${hash8(bytes)}.webp`)) faults.push(`${say}: ${r.file} carries a hash that is not its bytes' (${hash8(bytes)})`);
    const size = webpSize(bytes);
    if (!size) faults.push(`${say}: ${r.file} is no WebP file`);
    else if (size.width !== r.px || size.height !== r.px) faults.push(`${say}: ${r.file} is ${size.width} by ${size.height}, the row says ${r.px} square`);
  }
  const seen = new Set();
  for (const r of looks) {
    const say = `the look ${r.look}`;
    if (seen.has(r.look)) faults.push(`${say}: the row stands twice`);
    seen.add(r.look);
    if (named.has(r.file)) faults.push(`${say}: its file ${r.file} is named by another row too`);
    named.add(r.file);
    if (!TILE_FILE.test(r.file)) { faults.push(`${say}: its file's name "${r.file}" is not as the page accepts`); continue; }
    if (!there.includes(r.file)) { faults.push(`${say}: its file ${r.file} is not in the folder`); continue; }
    const bytes = readFileSync(join(folder, r.file));
    bytesInAll += bytes.length;
    if (bytes.length !== r.bytes) faults.push(`${say}: ${r.file} is ${bytes.length} bytes, the row says ${r.bytes}`);
    if (r.file !== lookName(r.look, bytes)) faults.push(`${say}: ${r.file} is not the name of its look and its bytes (${lookName(r.look, bytes)})`);
    const size = webpSize(bytes);
    if (!size) faults.push(`${say}: ${r.file} is no WebP file`);
    else if (size.width !== r.width || size.height !== r.height) faults.push(`${say}: ${r.file} is ${size.width} by ${size.height}, the row says ${r.width} by ${r.height}`);
  }
  const strung = new Set();
  for (const r of garlands) {
    const say = `the garland ${r.garland}`;
    if (strung.has(r.garland)) faults.push(`${say}: the row stands twice`);
    strung.add(r.garland);
    if (named.has(r.file)) faults.push(`${say}: its file ${r.file} is named by another row too`);
    named.add(r.file);
    if (!TILE_FILE.test(r.file)) { faults.push(`${say}: its file's name "${r.file}" is not as the page accepts`); continue; }
    if (!there.includes(r.file)) { faults.push(`${say}: its file ${r.file} is not in the folder`); continue; }
    const bytes = readFileSync(join(folder, r.file));
    bytesInAll += bytes.length;
    if (bytes.length !== r.bytes) faults.push(`${say}: ${r.file} is ${bytes.length} bytes, the row says ${r.bytes}`);
    if (r.file !== garlandName(r.garland, bytes)) faults.push(`${say}: ${r.file} is not the name of its garland and its bytes (${garlandName(r.garland, bytes)})`);
    const size = webpSize(bytes);
    if (!size) faults.push(`${say}: ${r.file} is no WebP file`);
    else if (size.width !== r.px || size.height !== r.px) faults.push(`${say}: ${r.file} is ${size.width} by ${size.height}, the row says ${r.px} square`);
  }
  for (const f of there) if (!named.has(f)) faults.push(`${f} lies in the folder and no row names it`);
  return { faults, rows: rows.length + looks.length + garlands.length, files: there.length, bytes: bytesInAll };
}

// THE TINT (src/ui/tiles-list.ts). The numbers a design's picture is turned to the brush's colour by are measured
// off the swatches: the tool's browser gives each swatch's dots (red, green, blue, alpha, a byte each), and the
// lines below make the numbers of them. Nothing here opens a file.

/** A dot counts as the ball where its alpha is this or over, in both pictures. */
export const TINT_SOLID = 250;

/**
 * How a ball in a colour stands to the same ball in the colour the rows are told against: the mean of each channel
 * of `dots` over the mean of the same channel of `over`, over the dots that are solid in both, to three places.
 * Null where the two are not of one size or no dot is solid in both.
 */
export function tintBy(dots, over) {
  if (dots.length !== over.length || dots.length % 4 !== 0) return null;
  const a = [0, 0, 0];
  const b = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < dots.length; i += 4) {
    if (dots[i + 3] < TINT_SOLID || over[i + 3] < TINT_SOLID) continue;
    n++;
    for (let c = 0; c < 3; c++) { a[c] += dots[i + c]; b[c] += over[i + c]; }
  }
  if (!n || b.some((v) => v <= 0)) return null;
  return a.map((v, c) => Math.round((v / b[c]) * 1000) / 1000);
}

const hexChannels = (hex) => [1, 3, 5].map((i) => parseInt(String(hex).slice(i, i + 2), 16) / 255);

/** What the rule gives for a colour (src/ui/tiles.ts, tintOf): (c / M)^p * (M / P)^q for each channel, never over 1. */
export function tintRule(hex, overHex, p, q) {
  const c = hexChannels(hex);
  const most = Math.max(...c);
  const depth = Math.pow(most / Math.max(...hexChannels(overHex), 1e-6), q);
  return c.map((v) => Math.min(1, Math.pow(most > 0 ? v / most : 1, p) * depth));
}

/**
 * The rule of one finish, fitted to its measured rows (`rows`: each a colour's number `hex` and its three `by`):
 * p from 0.20 to 1.00 and q from 0.00 to 1.20 by steps of 0.02, the pair whose mean miss over all channels of all
 * rows is the least (the first such). `miss`: that mean; `worst`: the greatest single miss. Both to three places.
 */
export function tintFit(rows, overHex) {
  let best = null;
  for (let i = 10; i <= 50; i++) {
    for (let j = 0; j <= 60; j++) {
      const p = i / 50;
      const q = j / 50;
      let sum = 0;
      let worst = 0;
      let n = 0;
      for (const r of rows) {
        const got = tintRule(r.hex, overHex, p, q);
        for (let c = 0; c < 3; c++) { const e = Math.abs(got[c] - Math.min(1, r.by[c])); sum += e; n++; if (e > worst) worst = e; }
      }
      const miss = n ? sum / n : 0;
      if (!best || miss < best.miss - 1e-12) best = { p, q, miss, worst };
    }
  }
  return best ? { p: best.p, q: best.q, miss: Math.round(best.miss * 1000) / 1000, worst: Math.round(best.worst * 1000) / 1000 } : null;
}

// THE GARLAND'S SMALL PARTS (tools/ui-tiles.mjs --garland, the word --small-parts). Where the string's far turn
// shows between the needles, the cut-out holds loose bits of bead beside the string. They differ from the bare tree
// as much as the string does, so no threshold clears them; what tells them from the string is that they are small
// and joined to nothing.

/** A dot belongs to a part where its cover is over this. */
export const PART_FLOOR = 0.1;

/** A part of fewer dots than this is dropped, when the word is given (512 dots a side; the string's two parts hold thousands). */
export const PART_UNDER = 1000;

/**
 * Clears, in place, every joined part of `cover` (side by side dots, a row after a row) that holds fewer than
 * `under` dots. Dots are joined by a side, not by a corner; a dot at `floor` or under belongs to no part and is
 * left as it is. With `under` at 0 or less nothing is touched. Tells how many parts stood, how many were dropped
 * and how many dots went with them. The function names nothing outside itself, so that its own text can be sent
 * to the tool's page.
 */
export function dropSmallParts(cover, side, under, floor = 0.1) {
  const told = { parts: 0, dropped: 0, dots: 0 };
  if (!(under > 0)) return told;
  const n = side * side;
  const seen = new Uint8Array(n);
  const stack = new Int32Array(n);
  const part = new Int32Array(n);
  for (let start = 0; start < n; start += 1) {
    if (seen[start] || !(cover[start] > floor)) continue;
    let top = 0;
    let size = 0;
    stack[top++] = start;
    seen[start] = 1;
    while (top > 0) {
      const p = stack[--top];
      part[size++] = p;
      const x = p % side;
      if (x > 0 && !seen[p - 1] && cover[p - 1] > floor) { seen[p - 1] = 1; stack[top++] = p - 1; }
      if (x < side - 1 && !seen[p + 1] && cover[p + 1] > floor) { seen[p + 1] = 1; stack[top++] = p + 1; }
      if (p >= side && !seen[p - side] && cover[p - side] > floor) { seen[p - side] = 1; stack[top++] = p - side; }
      if (p < n - side && !seen[p + side] && cover[p + side] > floor) { seen[p + side] = 1; stack[top++] = p + side; }
    }
    told.parts += 1;
    if (size >= under) continue;
    told.dropped += 1;
    told.dots += size;
    for (let k = 0; k < size; k += 1) cover[part[k]] = 0;
  }
  return told;
}
