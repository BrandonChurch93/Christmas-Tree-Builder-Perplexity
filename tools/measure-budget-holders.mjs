// npm run measure -- --budget --holders [--record <file>] [--no-build]   (called by tools/measure-budget.mjs)
//
// Opens no browser and measures nothing: it reads the record of `measure --budget` and names what holds the texture
// memory at each level, thing by thing and summed by the folder of src that each belongs to.
//
// WHAT THE RECORD HOLDS OF A THING (src/app/budget.ts): its size, the lines of the built page's script that stood
// behind the call that first sized it (`made`, the nearest first), the shader's words it was read through at a draw
// (`readAs`), and whether a picture is drawn into it (`target`).
//
// HOW A THING IS GIVEN A FOLDER.
//   A thing a picture is drawn into (every render buffer; a texture set on a frame buffer) is sized when it is first
//   drawn into: the nearest of its lines that lies in src is the one that drew into it, and that file's folder is its
//   folder. The lines are those of the built script, so they are read back to the files of src through the build's
//   source map: the map beside the script where the page was built with one, else a second build of this tree with
//   maps. A build with maps gives its scripts other names (the name carries a sum of the script with the map's
//   line in it), so a script of the second build is taken for the built page's script of the same first name only
//   if the two are the same to the byte once the map's line and the scripts' names inside them are set aside.
//   Where the built page is gone, it is taken only if this tree stands at the record's revision, and the output
//   says that it is not proved to the byte. With no map that fits, the lines are told as they stand.
//   A texture that is only read is sized at the first draw that reads it, so its lines lead to that draw and not to
//   its maker. It is given the folder of its words: a word names a folder when every file of src that holds the word
//   lies in that one folder. Such a folder is the reader's; where the maker is another, the record cannot say so.
//   What neither names is summed as "not named".
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const MB = 1048576;
/** The file whose lines are the ledger's own and name no maker. */
const OWN = 'src/app/budget.ts';

/** The marks of a source map's `mappings`: for each line of the built script, [column, source, line, column] sorted by the first, all from 0. */
export function decodeMappings(mappings) {
  const lines = [];
  let source = 0;
  let line = 0;
  let column = 0;
  for (const text of mappings.split(';')) {
    const marks = [];
    let built = 0;
    for (const piece of text.split(',')) {
      if (!piece) continue;
      const v = [];
      let shift = 0;
      let value = 0;
      for (const ch of piece) {
        const digit = B64.indexOf(ch);
        value += (digit & 31) * 2 ** shift;
        if (digit & 32) shift += 5;
        else {
          v.push(value % 2 ? -Math.floor(value / 2) : value / 2);
          shift = 0;
          value = 0;
        }
      }
      built += v[0];
      if (v.length < 4) continue;
      source += v[1];
      line += v[2];
      column += v[3];
      marks.push([built, source, line, column]);
    }
    lines.push(marks);
  }
  return lines;
}

/** Where a place of the built script (line and column from 1, as a script tells them) stands in its sources: the last mark at or before it on its line. */
export function placeIn(map, line, column) {
  const marks = map.lines[line - 1];
  if (!marks || !marks.length || marks[0][0] > column - 1) return null;
  let low = 0;
  let high = marks.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (marks[mid][0] <= column - 1) low = mid;
    else high = mid - 1;
  }
  const [, source, at] = marks[low];
  const file = map.sources[source];
  return file ? { file, line: at + 1 } : null;
}

/** A source map read for use: its sources as paths from `root` (the map's own are from its folder), and its marks. */
export function readMap(text, mapFolder, root) {
  const raw = JSON.parse(text);
  const base = raw.sourceRoot ? resolve(mapFolder, raw.sourceRoot) : mapFolder;
  return { sources: (raw.sources ?? []).map((s) => relative(root, resolve(base, s)).split('\\').join('/')), lines: decodeMappings(raw.mappings ?? '') };
}

/** One line of `made`: a function's name where it has one, a file, a line and a column. Null for a line with no place. */
export function madeLine(line) {
  const m = /^(?:(.*) )?(\S+?):(\d+):(\d+)$/.exec(line);
  return m ? { name: m[1] ?? '', file: m[2], line: Number(m[3]), column: Number(m[4]) } : null;
}

/** The folder a word names: the one folder that holds every file of `files` (path and text) with the word in it; null where none or several do. */
export function wordFolder(word, files) {
  const plain = word.replace(/\[\d+\]$/, '');
  if (!/^[A-Za-z_$][\w$]*$/.test(plain)) return null;
  const whole = new RegExp(`(^|[^\\w$])${plain.replace(/\$/g, '\\$')}($|[^\\w$])`);
  const folders = new Set();
  for (const f of files) if (f.path !== OWN && whole.test(f.text)) folders.add(dirname(f.path));
  return folders.size === 1 ? [...folders][0] : null;
}

/**
 * Whose a thing is. `where(line)` reads a line of `made` back to a file of src and its line (null where it cannot);
 * `folderOf(word)` is the folder a word names (null where none). The answer: the folder (null: not named), how it
 * was found, and the nearest line in src with the files of src behind it.
 */
export function ownerOf(thing, where, folderOf) {
  const places = (thing.made ?? []).map(where).filter((p) => p && p.file.startsWith('src/') && p.file !== OWN);
  const nearest = places[0] ?? null;
  const chain = [];
  for (const p of places) if (last(chain) !== p.file) chain.push(p.file);
  const at = nearest ? `${nearest.file}:${nearest.line}` : null;
  if (thing.target) return { folder: nearest ? dirname(nearest.file) : null, by: nearest ? 'drawn into' : 'none', at, chain };
  const named = (thing.readAs ?? []).map((w) => [w, folderOf(w)]);
  const folders = [...new Set(named.map(([, f]) => f).filter(Boolean))];
  if (folders.length === 1) return { folder: folders[0], by: 'read', at, chain, words: named };
  return { folder: null, by: folders.length > 1 ? 'several' : 'none', at, chain, words: named, folders };
}

const last = (list) => list[list.length - 1];
const mb = (bytes) => (bytes / MB).toFixed(2);

/** What a thing is, in words. */
export function thingText(t) {
  const size = `${t.width} by ${t.height}${t.layers > 1 ? ` by ${t.layers}` : ''}`;
  return t.kind === 'buffer' ? `buffer ${size} ${t.format}${t.levels > 1 ? ` of ${t.levels} samples` : ''}` : `texture ${size} ${t.format}${t.levels > 1 ? `, ${t.levels} levels` : ''}`;
}

/** The lines told of one reading's memory: the sums by folder, then every thing, the largest first. */
export function holdersLines(title, held, where, folderOf) {
  const out = [];
  const things = held.largest ?? [];
  const listed = things.reduce((n, t) => n + t.bytes, 0);
  out.push(`${title}: ${mb(held.bytes)} MB in ${held.textures} textures and ${held.buffers} render buffers.`);
  if (things.length < held.textures + held.buffers) out.push(`  the record lists ${things.length} of the ${held.textures + held.buffers} things (${mb(listed)} MB): it was written before every thing was kept. The rest is in no sum below.`);
  if (things.some((t) => t.made === undefined)) out.push('  the record keeps no lines and no words for its things: it was written before they were kept. Nothing is named.');
  const owned = things.map((t) => ({ t, o: ownerOf(t, where, folderOf) }));
  const sums = new Map();
  for (const { t, o } of owned) {
    const key = o.folder ? `${o.folder}  (${o.by})` : 'not named';
    const s = sums.get(key) ?? { bytes: 0, count: 0 };
    s.bytes += t.bytes;
    s.count += 1;
    sums.set(key, s);
  }
  out.push('  by folder (drawn into: the folder of the line that first drew into it; read: the folder of the shader\'s words that read it):');
  for (const [key, s] of [...sums].sort((a, b) => b[1].bytes - a[1].bytes)) out.push(`    ${mb(s.bytes).padStart(8)} MB  ${((100 * s.bytes) / Math.max(1, held.bytes)).toFixed(1).padStart(5)} %  ${String(s.count).padStart(3)} ${s.count === 1 ? 'thing ' : 'things'}  ${key}`);
  out.push('  every thing, the largest first:');
  for (const { t, o } of owned) {
    const said = [];
    if (o.by === 'drawn into') said.push(`drawn into first at ${o.at}`);
    else if (t.target) said.push(`drawn into, its line not read back${t.made?.length ? ` (${t.made.slice(0, 3).join(' < ')})` : ''}`);
    if (t.readAs?.length) said.push(`read as ${(o.words ?? t.readAs.map((w) => [w, folderOf(w)])).map(([w, f]) => `${w}${f ? ` (${f})` : ''}`).join(', ')}`);
    else if (!t.target && t.readAs) said.push('read by no draw');
    if (!t.target && o.at) said.push(`first read at ${o.at}`);
    if (o.chain?.length > 1) said.push(`behind it ${o.chain.slice(1, 4).join(' < ')}`);
    out.push(`    ${mb(t.bytes).padStart(8)} MB  ${thingText(t)}: ${said.join('; ') || 'nothing told'}  [${o.folder ?? 'not named'}]`);
  }
  return out;
}

/** Every file of src with its text, paths from `root`. */
function sourceFiles(root) {
  const out = [];
  const walk = (folder) => {
    for (const e of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, e.name);
      if (e.isDirectory()) walk(path);
      else if (/\.(ts|tsx|js|mjs|glsl|vert|frag)$/.test(e.name)) out.push({ path: relative(root, path).split('\\').join('/'), text: readFileSync(path, 'utf8') });
    }
  };
  walk(join(root, 'src'));
  return out;
}

/** A script with the map's line and the sums in the scripts' names set aside, and a script's name without its sum. */
const scriptOf = (text) => text.replace(/\n?\/\/# sourceMappingURL=[^\n]*\n?$/, '').replace(/-[\w-]{8}\.(m?js|css)\b/g, '-SUM.$1');
export const firstName = (script) => script.replace(/-[\w-]{8}(\.m?js)$/, '$1');

/**
 * The maps for the scripts named in the record's lines. First the map beside each script in the built page; then,
 * unless `build` is false, a build of this tree with maps: as `npm run build` makes it, then with names kept.
 */
function findMaps(root, dist, scripts, build, revision, say) {
  const maps = new Map();
  for (const script of scripts) {
    const beside = join(dist, `${script}.map`);
    if (existsSync(beside)) maps.set(script, { map: readMap(readFileSync(beside, 'utf8'), dirname(beside), root), how: 'the map beside the built script' });
  }
  const tries = [
    [[], 'a second build of this tree with maps, as npm run build makes it', 'as npm run build makes it'],
    [['--minify', 'false'], 'a second build of this tree with maps and names kept (--minify false)', 'with names kept, --minify false'],
  ];
  for (const [more, how, short] of tries) {
    const want = scripts.filter((s) => !maps.has(s));
    if (!want.length || !build) break;
    const out = mkdtempSync(join(tmpdir(), 'ctb-holders-'));
    try {
      say(`  building this tree with maps (${short}) to read the lines back ...`);
      // npm run build names its commit in the script (tools/build.mjs, VITE_CTB_COMMIT): the second build must name
      // the same one, or no script of it is the built page's to the byte. The record's revision is taken; where the
      // record tells none, this tree's HEAD, as tools/build.mjs takes it.
      const head = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' });
      const commit = revision || (head.status === 0 ? head.stdout.trim() : '');
      const made = spawnSync('npx', ['vite', 'build', '--sourcemap', '--outDir', out, '--emptyOutDir', ...more], { cwd: root, encoding: 'utf8', env: { ...process.env, VITE_CTB_COMMIT: commit } });
      if (made.status !== 0) {
        say(`  that build failed: ${(made.stderr || made.stdout || '').trim().split('\n').pop()}`);
        continue;
      }
      const here = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim();
      const clean = spawnSync('git', ['status', '--porcelain', '--', 'src'], { cwd: root, encoding: 'utf8' }).stdout.trim() === '';
      for (const script of want) {
        const folder = join(out, dirname(script));
        const name = existsSync(folder) ? readdirSync(folder).find((f) => /\.m?js$/.test(f) && firstName(join(dirname(script), f)) === firstName(script)) : undefined;
        const again = name ? join(folder, name) : null;
        if (!again || !existsSync(`${again}.map`)) continue;
        const built = join(dist, script);
        let proof;
        if (existsSync(built)) {
          if (scriptOf(readFileSync(built, 'utf8')) !== scriptOf(readFileSync(again, 'utf8'))) continue;
          proof = 'its script is the built page\'s to the byte, the map\'s line and the names\' sums set aside';
        } else {
          if (!revision || !clean || !here.startsWith(revision)) continue;
          proof = `the built page is gone; this tree stands at the record's revision ${revision} with src unchanged: NOT PROVED TO THE BYTE`;
        }
        maps.set(script, { map: readMap(readFileSync(`${again}.map`, 'utf8'), dirname(again), root), how: `${how}; ${proof}` });
      }
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  }
  return maps;
}

/** The word --holders of measure --budget. `root` is the tree, `record` the record's file. Returns the exit code: 0 told, 2 nothing to tell. */
export function runHolders(args, root, record) {
  const at = args.indexOf('--record');
  const file = at >= 0 && args[at + 1] ? resolve(args[at + 1]) : record;
  let rec;
  try {
    rec = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    console.error(`measure --budget --holders: no record to read at ${file}. Nothing was told.`);
    return 2;
  }
  const readings = [];
  for (const level of ['high', 'medium', 'low']) {
    if (rec.levels?.[level]?.held) readings.push([`${level}, as a card holds it`, rec.levels[level].held]);
    if (rec.plain?.[level]?.held) readings.push([`${level}, as this machine draws it`, rec.plain[level].held]);
  }
  if (!readings.length) {
    console.error(`measure --budget --holders: the record at ${file} holds no memory read at any level. Nothing was told.`);
    return 2;
  }
  console.log(`measure --budget --holders: read from ${relative(root, file) || file}; built page ${rec.built?.revision?.hash ?? 'of unknown revision'}${rec.look?.length ? `; look ${rec.look.join(',')}` : ''}. No browser was opened; nothing was measured anew.`);
  const scripts = new Set();
  for (const [, held] of readings) for (const t of held.largest ?? []) for (const l of t.made ?? []) {
    const m = madeLine(l);
    if (m && /\.m?js$/.test(m.file)) scripts.add(m.file);
  }
  const dist = rec.built?.dist ?? join(root, 'dist');
  const maps = findMaps(root, dist, [...scripts], !args.includes('--no-build'), rec.built?.revision?.hash ?? null, (line) => console.log(line));
  for (const script of scripts) console.log(`  ${script}: ${maps.has(script) ? `lines read back by ${maps.get(script).how}` : 'NO MAP FITS: its lines are told as they stand and name no folder'}`);
  const where = (line) => {
    const m = madeLine(line);
    if (!m) return null;
    // A page served from its sources tells the files of src themselves.
    if (!maps.has(m.file)) return m.file.startsWith('src/') ? { file: m.file.replace(/\?.*$/, ''), line: m.line } : null;
    return placeIn(maps.get(m.file).map, m.line, m.column);
  };
  const files = sourceFiles(root);
  const known = new Map();
  const folderOf = (word) => {
    if (!known.has(word)) known.set(word, wordFolder(word, files));
    return known.get(word);
  };
  for (const [title, held] of readings) for (const line of holdersLines(`THE HOLDERS OF THE TEXTURE MEMORY, ${title}`, held, where, folderOf)) console.log(line);
  return 0;
}
