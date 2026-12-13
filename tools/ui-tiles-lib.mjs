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
 * A folder that does not exist holds no file. Returns the faults in words, and what was counted.
 */
export function checkList(rows, folder, looks = []) {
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
  for (const f of there) if (!named.has(f)) faults.push(`${f} lies in the folder and no row names it`);
  return { faults, rows: rows.length + looks.length, files: there.length, bytes: bytesInAll };
}
