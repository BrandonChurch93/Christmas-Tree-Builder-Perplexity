#!/usr/bin/env node
// The pictures of the real ornaments on the tiles and the finish swatches of the Ornaments step (src/ui/tiles.ts,
// src/ui/tiles-list.ts, public/assets/tiles/).
//   node tools/ui-tiles.mjs --list      no browser: the list compiled into the page beside the folder's files. Every
//                                       row's file is there with the hash, the size and the side the row says, and
//                                       no file lies there unlisted. An empty list beside no folder holds.
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-tiles.mjs --slot
//                                       one sitting, after npm run build. First the slot's own code and style on a
//                                       bare page, with pictures made for the check and sent by the check (none is
//                                       written to disk): the drawn shape is seen until the file stands whole, a
//                                       failed or a broken file leaves the drawn shape, a picture that stood is shown
//                                       at once when the markup is written again, and one out of view is not asked
//                                       for. Then the built page at desktop and phone size: before the Ornaments step
//                                       and in it, no picture stands and no file of the folder is asked for while
//                                       the list is empty. Told beside: the hash of the step's markup on the page.
//                                       And at the five sizes: the box a look's tile gives its picture, the part of
//                                       a 7 to 8 file that box shows, and whether the tree's reach in the file stays
//                                       inside it. --reach top,foot,left,right names another reach, in the pixels
//                                       of a 560 by 640 file.
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-tiles.mjs --looks [ids] [--sizes 480x640,360x480] [--shape 3x4] [--tier preview]
//                                       one sitting, after npm run build: takes the pictures of the looks for the
//                                       tiles of the Themes step. Each is the page's own photo of the look (the
//                                       picture Save image saves, __CTB.photo: the whole tree framed by photo mode's
//                                       rule, no interface over it), a still at time 0 seen from the desktop's eye,
//                                       taken upright 1440 px tall in the shape named (3 to 4 unless --shape says
//                                       another, as 7x8) and scaled down to each size asked, of that shape,
//                                       WebP at quality 90. A look whose units are real (REAL_LOOKS) is taken with
//                                       look=all; every other is taken on stand-ins, only to prove the line, and is
//                                       written apart and named so. Written to out/work/ui/tiles/ alone: this line
//                                       puts no file into public/assets/tiles and no row into the list.
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-tiles.mjs --take <name> [--finish Glitter,Mercury] [--colour Forest,Navy] [--swatches | --designs] [--design Ribbed] [--in Pearl] [--witness] [--opaque Quilted,...] [--seconds 280]
//                                       one sitting or more, after npm run build: takes the pictures of the real
//                                       ornaments from the door for one ornament alone (kit/REQUESTS.md row 99;
//                                       ?scene=study&study=one, src/world/ornaments/door.ts). The tool ASKS THE DOOR
//                                       and takes a picture only where the door answers built; every other tile and
//                                       swatch keeps its drawn shape. Asked: for each of the catalogue's finishes
//                                       and colours the plain ball (a finish swatch, 96 px), and each design with no
//                                       other word, so in the show look the door tells back (a design tile, 256 px).
//                                       A design that is built but not in its show look's finish (Ribbed) is
//                                       asked once for each finish it stands in (ornamentSettings.built): a row
//                                       that names the finish. --design names the designs taken, the others left.
//                                       --in names a colour of the catalogue the designs are drawn in, in place
//                                       of their show look's (as --in Pearl, the colour the tints are told against).
//                                       --finish takes by finish: the swatches of the finishes named and the designs
//                                       whose show look is of one of them. --colour takes the swatches of the colours
//                                       named alone (the designs are not held back by it: say --swatches). --witness takes the first swatch of each
//                                       finish drawn and the first design alone. Each picture: square, taken at three
//                                       times its file's side (288 and 768 px) with half the final tier's samples
//                                       (16; 144 to a dot of the file) at time 0, the ornament's box at the share
//                                       the door's own settings say (80 per cent; read back off the picture and
//                                       told), scaled down in the page and written as WebP at quality 90.
//                                       THE CLEAR GROUND is made from two pictures: one on the door's own ground,
//                                       whose colours the file keeps (the ornament shows that dark paper at its
//                                       rim), and one on white, which says where the ornament is. A dot is ground
//                                       where both pictures show their paper; a dot of the ornament with ornament
//                                       all round it is opaque; a dot at the ornament's edge is clear by the share
//                                       the two pictures differ, its colour freed of the paper. --opaque names the
//                                       designs (or `ball`) taken in one picture on 343436 instead, opaque.
//                                       Written to out/work/ui/tiles/take-<name>/ with a record, taken.json; a
//                                       sitting stops whole before --seconds are spent and says what is left, and
//                                       the same line called again goes on where the record ends. Puts no file
//                                       into public/assets/tiles and no row into the list.
//   node tools/ui-tiles.mjs --enter <name> <name> [--owed]   no browser: THE ENTRY. Two takings of the same pictures are set
//                                       side by side; only if every file of the one is in the other, to the same
//                                       bytes, are the files put into public/assets/tiles and their rows into
//                                       src/ui/tiles-list.ts (TILES, in the catalogue's order: the swatches by
//                                       finish and colour, then the designs). A row that answered for the same
//                                       thing before is replaced and its file, if no row names it any more, taken
//                                       away; every other row stands. Then the list is read against the folder as
//                                       --list reads it. --owed: the second taking may hold fewer pictures than the
//                                       first (a --witness taking); each it holds must be the first's to the byte,
//                                       and every file of the first that it lacks is entered and named in the list's
//                                       file as owed its second taking (a line `// owed: <file>` each), until an
//                                       entry with both takings whole takes the lines away. --list tells the count.
//   flock -w 900 /tmp/ctb-browser.lock node tools/ui-tiles.mjs --tints
//                                       THE TINT, some seconds with the browser and no build: the numbers a design's
//                                       picture is turned to the brush's colour by (src/ui/tiles-list.ts, TINTS).
//                                       Node reads no WebP, so a bare page gives the dots of every swatch of the
//                                       list, twice, to the same bytes. For each finish that has a swatch in
//                                       TINT_OVER and each other colour: the mean of the ball in that colour over
//                                       the mean of the ball in TINT_OVER, a channel each, over the dots solid in
//                                       both. Told beside: how far one multiply stands off the real swatch, in
//                                       levels of 255, and each finish's rule for a colour of the visitor's own
//                                       (TINT_RULES), fitted to the rows. Writes both lines into the list's file.
//   flock -w 900 /tmp/ctb-browser.lock node tools/ui-tiles.mjs --garland <name> [--of "Crystal Beads"] [--samples 4] [--seconds 150] [--again]
//                                       one sitting, after npm run build: THE GARLAND'S TILE. Two stills of one
//                                       near view of the tree at time 0 (look=all, the classic look, no ornaments,
//                                       512 px square): with the string and with none. Where the two differ is the
//                                       string; the rest is made clear, so the tile shows the real string on the
//                                       tile's own ground. Kept at its 512 px, WebP at quality 90. The
//                                       garlands taken are the release list's unless --of names others. Written to
//                                       out/work/ui/tiles/take-<name>/ with both stills as PNG and a record,
//                                       garlands.json; each still is written as it comes, and the same line
//                                       called again takes only what is missing. --again takes no still: it makes the WebP anew from the two
//                                       PNG of the taking on a bare page (--low, --high, --reach, --share, --keep:
//                                       the cut). --small-parts, off unless given: every joined part of the cover
//                                       under --under dots (1000) is dropped before the closing, so loose bits of
//                                       the string's far turn seen between the needles leave the picture. The
//                                       file's bytes change with it: both takings are then made anew.
//   node tools/ui-tiles.mjs --garland-enter <name> <name>   no browser: the two takings set side by side; the same
//                                       to the byte, the file goes into public/assets/tiles and its row into
//                                       GARLAND_TILES. Then the list is read against the folder as --list reads it.
// Exit 0: every line holds. 1: one or more do not. 2: no part named.
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { checkList } from './ui-tiles-lib.mjs';
import { root, withModules } from './lib/load-ts.mjs';

const FOLDER = join(root, 'public', 'assets', 'tiles');
/** The files the list's own file names as owed their second taking. */
const owedOf = (source) => [...source.matchAll(/^\/\/ owed: (\S+)$/gm)].map((m) => m[1]);
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: String(detail) });
const done = (part) => {
  for (const r of results) console.log(`${r.ok ? 'ok    ' : 'NOT ok'} ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
  const bad = results.filter((r) => !r.ok).length;
  console.log(`uitiles ${part}: ${results.length - bad} of ${results.length} lines hold`);
  process.exit(bad ? 1 : 0);
};

if (process.argv.includes('--list')) {
  const { rows, looks, garlands } = await withModules(async (load) => { const m = await load('/src/ui/tiles-list.ts'); return { rows: m.TILES, looks: m.LOOK_TILES, garlands: m.GARLAND_TILES }; });
  const got = checkList(rows, FOLDER, looks, garlands);
  for (const f of got.faults) console.log(`fault: ${f}`);
  const owed = owedOf(await readFile(join(root, 'src/ui/tiles-list.ts'), 'utf8'));
  const strays = owed.filter((f) => !rows.some((r) => r.file === f));
  for (const f of strays) { got.faults.push(`owed: ${f} is named as owed its second taking and no row names it`); console.log(`fault: ${got.faults.at(-1)}`); }
  console.log(`uitiles list: ${got.rows} rows (${looks.length} of them looks), ${got.files} files in public/assets/tiles, ${got.bytes} bytes${owed.length ? `, ${owed.length} of the files entered on one taking and owed their second` : ''}, ${got.faults.length} faults`);
  process.exit(got.faults.length ? 1 : 0);
}

if (process.argv.includes('--looks')) {
  // The looks whose every chosen unit is real today, by the lead's word of Dec 13: one, Classic Red and Gold.
  const REAL_LOOKS = ['classic'];
  const config = JSON.parse(await readFile(join(root, 'config/showcase.json'), 'utf8'));
  const all = config.catalogue.themes.map((t) => t.id);
  const word = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
  const named = process.argv.slice(process.argv.indexOf('--looks') + 1).filter((w, i, list) => !w.startsWith('--') && !(i > 0 && list[i - 1].startsWith('--')));
  const ids = named.length ? named : all;
  const unknown = ids.filter((id) => !all.includes(id));
  if (unknown.length) { console.error(`ui-tiles: the catalogue holds no look named ${unknown.join(', ')}; it holds ${all.join(', ')}`); process.exit(2); }
  const sizes = word('--sizes', '480x640').split(',').map((w) => w.split('x').map(Number));
  if (sizes.some(([w, h]) => !(Number.isInteger(w) && Number.isInteger(h) && w >= 16 && h > w))) { console.error('ui-tiles: --sizes takes upright sizes in whole pixels, as 480x640,360x480'); process.exit(2); }
  const tier = word('--tier', 'preview');
  if (!config.tiers[tier]) { console.error(`ui-tiles: no tier named ${tier}`); process.exit(2); }
  // One size of taking whatever sizes are asked, so a file of one form is the same bytes from any run of the line.
  // The shape is 3 to 4 unless another is named (--shape 7x8); the taking is 1440 px tall in either.
  const shape = word('--shape', '3x4').split('x').map(Number);
  if (!(shape.length === 2 && Number.isInteger(shape[0]) && Number.isInteger(shape[1]) && shape[0] >= 1 && shape[1] > shape[0] && (1440 * shape[0]) % shape[1] === 0)) { console.error('ui-tiles: --shape takes an upright shape in whole numbers that divides 1440 px, as 3x4 or 7x8'); process.exit(2); }
  const taken = [(1440 * shape[0]) / shape[1], 1440];
  if (sizes.some(([w, h]) => w * taken[1] !== h * taken[0] || w > taken[0])) { console.error(`ui-tiles: --sizes takes sizes of the taking's own shape, ${shape[0]} to ${shape[1]}, no larger than ${taken[0]}x${taken[1]}`); process.exit(2); }
  const { lookName } = await import('./ui-tiles-lib.mjs');
  const { writeFile } = await import('node:fs/promises');
  const { openCapture } = await import('./lib/browser.mjs');
  const t0 = Date.now();
  const OUT = join(root, 'out/work/ui/tiles');
  let bad = 0;
  for (const real of [true, false]) {
    const group = ids.filter((id) => REAL_LOOKS.includes(id) === real);
    if (!group.length) continue;
    let cap = null;
    try {
      const t1 = Date.now();
      cap = await openCapture({ query: `scene=blockout${real ? '&look=all' : ''}`, viewport: { width: 1920, height: 1080 } });
      const page = cap.page;
      console.log(`${real ? 'the real units (look=all)' : 'stand-ins, to prove the line only'}: the page opened in ${((Date.now() - t1) / 1000).toFixed(1)} s`);
      for (const id of group) {
        const t2 = Date.now();
        const got = await page.evaluate(async ([look, size, sizes2, tier2]) => {
          const api = window.__CTB;
          api.setTheme(look);
          // The desktop's window, so the photo is seen from the eye a visitor at a desktop has.
          api.setWindow({ width: 1920, height: 1080 });
          const shot = await api.photo({ width: size[0], height: size[1] }, tier2, 0);
          const img = new Image();
          img.src = shot.png;
          await img.decode();
          const files = [];
          for (const [w, h] of sizes2) {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const g = c.getContext('2d');
            g.imageSmoothingEnabled = true;
            g.imageSmoothingQuality = 'high';
            g.drawImage(img, 0, 0, w, h);
            files.push({ w, h, webp: c.toDataURL('image/webp', 0.9) });
          }
          const info = api.info();
          return { files, hash: shot.hash, ms: shot.ms, width: shot.width, height: shot.height, real: info.lookSwitch ?? null, standins: info.standins ?? null, view: info.view ?? null, window: info.window ?? null, ornaments: info.design?.ornaments?.length ?? null, treeDetail: info.treeDetail ?? null, level: info.level ?? null, mode: info.mode ?? null };
        }, [id, taken, sizes, tier]);
        // The state each picture is taken in, said whole: the size, the tier, the time, the lights switch, and the rest.
        const v = got.view ?? {};
        console.log(`${id}: taken at ${got.width} by ${got.height} px, tier ${tier} (${config.tiers[tier].samples} samples), time 0 s on the app's clock, the lights switch ${v.lightsOut ? 'ON (the room lamps out)' : 'off (the room lamps lit)'}; level ${got.level}, the page in ${got.mode} mode, seen from the eye of a window of ${got.window ? `${got.window.width} by ${got.window.height}` : 'no size'}, turn ${v.turn}, tilt ${v.tilt}, closer ${v.closer}`);
        console.log(`  the look set by the page's own setTheme is ${id}, ${got.ornaments} ornaments hang; real units on by the page's own word: ${got.real ? Object.entries(got.real).filter(([, on]) => on === true).map(([k]) => k).join(', ') || 'none' : 'not told'}; the scene names ${Array.isArray(got.standins) ? got.standins.length : 'no'} stand-in parts of its own; the tree's detail ${JSON.stringify(got.treeDetail)}`);
        console.log(`  drawn in ${Math.round(got.ms)} ms, the still's hash ${String(got.hash).slice(0, 16)}, in all ${((Date.now() - t2) / 1000).toFixed(1)} s`);
        for (const f of got.files) {
          if (!f.webp.startsWith('data:image/webp;base64,')) { bad += 1; console.log(`  NOT ok ${f.w} by ${f.h}: the browser gave no WebP`); continue; }
          const bytes = Buffer.from(f.webp.slice(f.webp.indexOf(',') + 1), 'base64');
          const folder = join(OUT, `looks-${f.w}x${f.h}${real ? '' : '-stand-ins'}`);
          await mkdir(folder, { recursive: true });
          const name = lookName(id, bytes);
          await writeFile(join(folder, name), bytes);
          console.log(`  ${f.w} by ${f.h}: ${bytes.length} bytes, out/work/ui/tiles/looks-${f.w}x${f.h}${real ? '' : '-stand-ins'}/${name}`);
        }
      }
      if (cap.errors.length) { bad += 1; console.log(`NOT ok the page raised ${cap.errors.length} errors: ${cap.errors.slice(0, 2).join(' | ')}`); }
    } catch (err) {
      bad += 1;
      console.log(`NOT ok the taking ran to its end: ${String(err).split('\n')[0]}`);
    } finally {
      await cap?.close();
    }
  }
  console.log(`uitiles looks: ${ids.length} looks asked, ${bad} faults, ${((Date.now() - t0) / 1000).toFixed(0)} s; nothing written outside out/work/ui/tiles`);
  process.exit(bad ? 1 : 0);
}

// The words after a part's name that are no --word and no --word's value.
const wordsAfter = (part) => process.argv.slice(process.argv.indexOf(part) + 1).filter((w, i, list) => !w.startsWith('--') && !(i > 0 && ['--finish', '--opaque', '--seconds', '--design', '--colour', '--in'].includes(list[i - 1])));
const takeFolder = (name) => join(root, 'out/work/ui/tiles', `take-${name}`);
/** A row's place in the catalogue's order: the swatches by finish and colour, then the designs. */
const rowOrder = (cat) => {
  const designs = cat.ornamentFamilies.flatMap((f) => f.designs);
  const colours = cat.colours.map((c) => c[0]);
  // A design's own row comes first, then its rows that name a finish, in the catalogue's order of finishes.
  return (r) => (r.design === '' ? cat.finishes.indexOf(r.finish) * 100 + colours.indexOf(r.colour) : 100000 + designs.indexOf(r.design) * 100 + (r.finish === '' ? 0 : 1 + cat.finishes.indexOf(r.finish)));
};

if (process.argv.includes('--take')) {
  const [name] = wordsAfter('--take');
  if (!name || !/^[a-z0-9]+$/.test(name)) { console.error('ui-tiles: --take wants a name for the taking, of small letters and digits, as --take a'); process.exit(2); }
  const word = (w, fallback) => { const i = process.argv.indexOf(w); return i > 0 ? process.argv[i + 1] : fallback; };
  const config = JSON.parse(await readFile(join(root, 'config/showcase.json'), 'utf8'));
  const cat = config.catalogue;
  const finishes = word('--finish', null)?.split(',') ?? null;
  const unknown = (finishes ?? []).filter((f) => !cat.finishes.includes(f));
  if (unknown.length) { console.error(`ui-tiles: the catalogue holds no finish named ${unknown.join(', ')}; it holds ${cat.finishes.join(', ')}`); process.exit(2); }
  const opaque = word('--opaque', '').split(',').filter((w) => w !== '');
  const seconds = Number(word('--seconds', '280'));
  const witness = process.argv.includes('--witness');
  // Each picture is taken at three times the file's side, with half the final tier's samples: nine dots of the
  // picture, 144 samples, to a dot of the file. (At 768 px and 32 samples a plain ball took 60 to 68 s and Glitter
  // 117 s on the shared machine, twice that for the two grounds: the 44 files twice over would have been hours.)
  const TIMES = 3;
  const OPAQUE_GROUND = '343436';
  const samples = config.tiers.final.samples / 2;
  // What is asked of the door, and what it answers without a browser: the work is every ask it answers built.
  const { doorAnswer, share, built } = await withModules(async (load) => {
    const door = await load('/src/world/ornaments/door.ts');
    const set = await load('/src/world/ornaments/ornamentSettings.ts');
    return { doorAnswer: door.doorAnswer, share: set.ornamentSettings.door.fill, built: set.ornamentSettings.built.map((r) => ({ design: r.design, finishes: [...r.finishes] })) };
  });
  // --design names the designs taken, the others left: as --design Ribbed.
  const only = word('--design', null)?.split(',') ?? null;
  // --colour names the colours whose swatches are taken, the others left: as --colour Forest,Navy (row 156).
  const colours = word('--colour', null)?.split(',') ?? null;
  const inColour = word('--in', null);
  const strange = [...(colours ?? []), ...(inColour ? [inColour] : [])].filter((c) => !cat.colours.some(([n]) => n === c));
  if (strange.length) { console.error(`ui-tiles: the catalogue holds no colour named ${strange.join(', ')}; it holds ${cat.colours.map(([n]) => n).join(', ')}`); process.exit(2); }
  const asks = [];
  if (!process.argv.includes('--designs')) for (const finish of cat.finishes) for (const [colour] of cat.colours) if (!colours || colours.includes(colour)) asks.push({ row: { design: '', finish, colour }, words: { finish, colour }, px: 96 });
  if (!process.argv.includes('--swatches')) for (const design of cat.ornamentFamilies.flatMap((f) => f.designs)) {
    if (only && !only.includes(design)) continue;
    const own = doorAnswer({ design, finish: null, colour: null, size: null, ground: null }, cat);
    const stands = built.find((r) => r.design === design)?.finishes ?? [];
    // A design that is built, but not in the finish of its show look (Ribbed: its show look is Pearl and it stands in
    // Mirror and Satin), is asked once for each finish it stands in: a row that names the finish, the colour the
    // show look's. Every other design is asked with no other word, as before.
    // --in names the colour the designs are drawn in, in place of their show look's: as --in Pearl, the colour the
    // tints are told against (src/ui/tiles-list.ts, TINT_OVER), so that the one picture can be turned to any colour.
    // The row is the same row: it names no colour, and `drawn` says what the door drew.
    const tone = inColour ? { colour: inColour } : {};
    if (!own.built && stands.length) for (const finish of stands) asks.push({ row: { design, finish, colour: '' }, words: { design, finish, ...tone }, px: 256 });
    else asks.push({ row: { design, finish: '', colour: '' }, words: { design, ...tone }, px: 256 });
  }
  const work = [];
  const refused = { swatches: 0, designs: 0, why: new Map() };
  for (const ask of asks) {
    const answer = doorAnswer({ design: null, finish: null, colour: null, size: null, ground: null, ...ask.words }, cat);
    if (!answer.built) {
      refused[ask.row.design === '' ? 'swatches' : 'designs'] += 1;
      const why = `${answer.word}: ${answer.why}`;
      refused.why.set(why, [...(refused.why.get(why) ?? []), ask.row.design === '' ? `${ask.row.finish}` : ask.row.design]);
      continue;
    }
    if (finishes && !finishes.includes(answer.drew.finish)) continue;
    // --witness: the first swatch of each finish drawn and the first design alone, in the catalogue's order.
    if (witness && work.some((w) => (ask.row.design === '' ? w.row.design === '' && w.row.finish === ask.row.finish : w.row.design !== ''))) continue;
    work.push({ ...ask, drew: answer.drew, ground: opaque.includes(ask.row.design === '' ? 'ball' : ask.row.design) ? OPAQUE_GROUND : 'clear' });
  }
  const say = (r) => (r.design === '' ? `the plain ball, ${r.finish}, ${r.colour}` : r.finish === '' ? r.design : `${r.design} in ${r.finish}`);
  console.log(`the door answers built for ${asks.length - refused.swatches - refused.designs} of the ${asks.length} asked (${refused.swatches} swatches and ${refused.designs} designs refused${[...refused.why].map(([why, who]) => `; ${why}: ${[...new Set(who)].join(', ')}`).join('')})`);
  const folder = takeFolder(name);
  await mkdir(folder, { recursive: true });
  const { writeFile } = await import('node:fs/promises');
  const { existsSync } = await import('node:fs');
  const { tileName } = await import('./ui-tiles-lib.mjs');
  const record = existsSync(join(folder, 'taken.json')) ? JSON.parse(await readFile(join(folder, 'taken.json'), 'utf8')) : { rows: [] };
  const key = (r) => `${r.design}|${r.finish}|${r.colour}`;
  const left = work.filter((w) => !record.rows.some((r) => key(r) === key(w.row)));
  console.log(`taking ${name}: ${work.length} pictures asked${witness ? ' (--witness: one swatch of each finish drawn and one design)' : ''}${finishes ? ` (the finishes ${finishes.join(', ')})` : ''}, ${work.length - left.length} of them in the record already, ${left.length} to take; each at ${TIMES} times its file's side (${96 * TIMES} and ${256 * TIMES} px) with ${samples} samples, the box at ${share * 100} per cent by the door's settings`);
  let bad = 0;
  let took = 0;
  const t0 = Date.now();
  if (left.length) {
    const { openCapture } = await import('./lib/browser.mjs');
    let cap = null;
    try {
      cap = await openCapture({ query: `scene=study&study=one&finish=${encodeURIComponent(left[0].drew.finish)}&colour=${encodeURIComponent(left[0].drew.colour)}` });
      // The door is a review page: a release build closes it, and the tool stops with one line (./ui-review-lib.mjs).
      await (await import('./ui-review-lib.mjs')).keptWords(cap, { scene: 'study', study: 'one' });
      const page = cap.page;
      console.log(`the door's page opened in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
      let longest = 0;
      // A design tile is seven times a swatch's dots: until one is timed, it is reckoned at seven times the longest swatch.
      let longestTile = 0;
      for (const w of left) {
        // A sitting ends whole: no picture is begun that the longest one so far would carry past the time given.
        if ((Date.now() - t0) / 1000 + Math.max(longest * 1.5, w.px === 256 ? longestTile * 1.5 : 0) > seconds) break;
        const t1 = Date.now();
        const TAKEN = w.px * TIMES;
        const got = await page.evaluate(async ([words, S, n, px, opaqueGround]) => {
          const api = window.__CTB;
          api.setFormat({ width: S, height: S });
          const shot = async (ground) => {
            const answer = api.door(ground ? { ...words, ground } : words);
            if (!answer.built) return { answer };
            const still = await api.still({ time: 0, samples: n });
            const img = new Image();
            img.src = api.png();
            await img.decode();
            const c = document.createElement('canvas');
            c.width = S;
            c.height = S;
            const g = c.getContext('2d', { willReadFrequently: true });
            g.drawImage(img, 0, 0);
            return { answer, data: g.getImageData(0, 0, S, S), hash: still.hash, samples: still.samples, ms: still.ms };
          };
          // The picture whose colours are kept: on the door's own ground, or on the opaque ground.
          const main = await shot(opaqueGround);
          if (!main.answer.built) return { answer: main.answer };
          const K = [0, 2, 4].map((i) => parseInt(main.answer.drew.ground.slice(i, i + 2), 16));
          const C = main.data.data;
          const near = (i, to) => Math.abs(C[i] - to[0]) <= 2 && Math.abs(C[i + 1] - to[1]) <= 2 && Math.abs(C[i + 2] - to[2]) <= 2;
          const cover = new Uint8Array(S * S);
          let white = null;
          if (opaqueGround) for (let p = 0; p < S * S; p += 1) cover[p] = near(p * 4, K) ? 0 : 1;
          else {
            // The second picture, on white: a dot is ground where each picture shows its own paper.
            white = await shot('FFFFFF');
            if (!white.answer.built) return { answer: white.answer };
            const W = white.data.data;
            for (let p = 0; p < S * S; p += 1) cover[p] = near(p * 4, K) && W[p * 4] >= 253 && W[p * 4 + 1] >= 253 && W[p * 4 + 2] >= 253 ? 0 : 1;
            let edge = 0;
            for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) {
              const p = y * S + x;
              const i = p * 4;
              if (!cover[p]) { C[i] = 0; C[i + 1] = 0; C[i + 2] = 0; C[i + 3] = 0; continue; }
              let inside = x > 0 && y > 0 && x < S - 1 && y < S - 1;
              for (let dy = -1; inside && dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) if (!cover[p + dy * S + dx]) { inside = false; break; }
              if (inside) continue;
              // The ornament's edge: clear by the share the two pictures differ, the colour freed of the paper.
              edge += 1;
              const differ = Math.max((W[i] - C[i]) / (255 - K[0]), (W[i + 1] - C[i + 1]) / (255 - K[1]), (W[i + 2] - C[i + 2]) / (255 - K[2]));
              const a = Math.min(1, Math.max(0, 1 - differ));
              if (a <= 0) { C[i] = 0; C[i + 1] = 0; C[i + 2] = 0; C[i + 3] = 0; continue; }
              for (let c = 0; c < 3; c += 1) C[i + c] = Math.min(255, Math.max(0, Math.round((C[i + c] - (1 - a) * K[c]) / a)));
              C[i + 3] = Math.round(a * 255);
            }
            main.edge = edge;
          }
          // The ornament's box as the picture shows it.
          let x0 = S, x1 = -1, y0 = S, y1 = -1, dots = 0;
          for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) if (cover[y * S + x]) { dots += 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
          const big = document.createElement('canvas');
          big.width = S;
          big.height = S;
          big.getContext('2d').putImageData(main.data, 0, 0);
          const small = document.createElement('canvas');
          small.width = px;
          small.height = px;
          const g = small.getContext('2d');
          g.imageSmoothingEnabled = true;
          g.imageSmoothingQuality = 'high';
          g.drawImage(big, 0, 0, px, px);
          return { answer: main.answer, webp: small.toDataURL('image/webp', 0.9), hash: main.hash, hashWhite: white?.hash ?? null, samples: main.samples, ms: main.ms + (white?.ms ?? 0), box: [x0, y0, x1, y1], dots, edge: main.edge ?? 0 };
        }, [w.words, TAKEN, samples, w.px, w.ground === 'clear' ? null : w.ground]);
        const took1 = (Date.now() - t1) / 1000;
        longest = Math.max(longest, took1);
        longestTile = Math.max(longestTile, w.px === 256 ? took1 : took1 * 7);
        const d = got.answer.built ? got.answer.drew : null;
        if (!d) { bad += 1; console.log(`NOT ok ${say(w.row)}: the page's door refuses what the door answered built for (${got.answer.word}: ${got.answer.why})`); continue; }
        if (d.finish !== w.drew.finish || d.colour !== w.drew.colour || d.size !== w.drew.size || (d.design ?? '') !== w.row.design) { bad += 1; console.log(`NOT ok ${say(w.row)}: the page's door drew ${d.design ?? 'the plain ball'}, ${d.finish}, ${d.colour}, ${d.size}, the door without a browser said ${w.drew.finish}, ${w.drew.colour}, ${w.drew.size}`); continue; }
        if (!String(got.webp).startsWith('data:image/webp;base64,')) { bad += 1; console.log(`NOT ok ${say(w.row)}: the browser gave no WebP`); continue; }
        if (got.samples !== samples) { bad += 1; console.log(`NOT ok ${say(w.row)}: drawn with ${got.samples} samples, ${samples} asked`); continue; }
        const [x0, y0, x1, y1] = got.box;
        const wide = x1 - x0 + 1;
        const tall = y1 - y0 + 1;
        const longer = Math.max(wide, tall) / TAKEN;
        const off = [(x0 + x1 + 1) / 2 - TAKEN / 2, (y0 + y1 + 1) / 2 - TAKEN / 2];
        // The box: its longer side at the door's share of the frame, to a hundredth, and centred to a hundredth of the frame.
        if (!(Math.abs(longer - share) <= 0.01 && Math.abs(off[0]) <= TAKEN / 100 && Math.abs(off[1]) <= TAKEN / 100)) { bad += 1; console.log(`NOT ok ${say(w.row)}: the ornament's box is ${wide} by ${tall} of ${TAKEN}, its longer side ${(longer * 100).toFixed(1)} per cent of the frame (the door's settings say ${share * 100}), its middle ${off.map((v) => v.toFixed(1)).join(', ')} px off the frame's`); continue; }
        const bytes = Buffer.from(got.webp.slice(got.webp.indexOf(',') + 1), 'base64');
        const file = tileName(w.row, bytes);
        await writeFile(join(folder, file), bytes);
        record.rows.push({ ...w.row, drawn: `${d.finish}, ${d.colour}`, file, px: w.px, bytes: bytes.length, size: d.size, ground: w.ground, paper: d.ground, still: String(got.hash), stillOnWhite: got.hashWhite === null ? null : String(got.hashWhite), box: got.box, side: TAKEN, samples, longer: Number(longer.toFixed(4)) });
        await writeFile(join(folder, 'taken.json'), `${JSON.stringify(record, null, 1)}\n`);
        took += 1;
        console.log(`${say(w.row)}: drawn ${d.finish}, ${d.colour}, ${d.size}${w.ground === 'clear' ? ` on the door's ${d.ground} and on white, the ground clear (${got.edge} dots of edge)` : `, opaque on ${w.ground}`}; the box ${wide} by ${tall} of ${TAKEN} (${(longer * 100).toFixed(1)} per cent), ${w.px} px, ${bytes.length} bytes, ${file}; drawn in ${Math.round(got.ms)} ms, in all ${took1.toFixed(1)} s`);
      }
      if (cap.errors.length) { bad += 1; console.log(`NOT ok the page raised ${cap.errors.length} errors: ${cap.errors.slice(0, 2).join(' | ')}`); }
    } catch (err) {
      bad += 1;
      console.log(`NOT ok the taking ran to its end: ${String(err).split('\n')[0]}`);
    } finally {
      await cap?.close();
    }
  }
  const still = work.filter((w) => !record.rows.some((r) => key(r) === key(w.row)));
  const bytesInAll = record.rows.reduce((sum, r) => sum + r.bytes, 0);
  console.log(`uitiles take ${name}: ${took} taken in this sitting, ${record.rows.length} in the record (${bytesInAll} bytes), ${still.length} left${still.length ? ` (next: ${say(still[0].row)}); call the same line again` : ''}, ${bad} faults, ${((Date.now() - t0) / 1000).toFixed(0)} s; nothing written outside out/work/ui/tiles`);
  process.exit(bad ? 1 : 0);
}

if (process.argv.includes('--enter')) {
  const names = wordsAfter('--enter');
  const owedAllowed = process.argv.includes('--owed');
  if (names.length !== 2 || names[0] === names[1]) { console.error('ui-tiles: --enter wants the names of two takings, as --enter a b'); process.exit(2); }
  const { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync } = await import('node:fs');
  const { tileName } = await import('./ui-tiles-lib.mjs');
  const cat = JSON.parse(await readFile(join(root, 'config/showcase.json'), 'utf8')).catalogue;
  const read = (name) => (existsSync(join(takeFolder(name), 'taken.json')) ? JSON.parse(readFileSync(join(takeFolder(name), 'taken.json'), 'utf8')).rows : null);
  const [a, b] = names.map(read);
  const faults = [];
  const owedNow = [];
  const say = (r) => (r.design === '' ? `the plain ball, ${r.finish}, ${r.colour}` : r.finish === '' ? r.design : `${r.design} in ${r.finish}`);
  const key = (r) => `${r.design}|${r.finish}|${r.colour}`;
  if (!a || !b) faults.push(`no record of the taking ${!a ? names[0] : names[1]} (out/work/ui/tiles/take-<name>/taken.json)`);
  else {
    if (a.length === 0) faults.push(`the taking ${names[0]} holds no picture`);
    if (b.length === 0) faults.push(`the taking ${names[1]} holds no picture: nothing is entered on one taking alone`);
    for (const r of a) {
      const twin = b.find((x) => key(x) === key(r));
      if (!twin && owedAllowed) { owedNow.push(r.file); continue; }
      if (!twin) { faults.push(`${say(r)}: taken in ${names[0]} and not in ${names[1]} (--owed enters it with its second taking owed)`); continue; }
      const [one, two] = [join(takeFolder(names[0]), r.file), join(takeFolder(names[1]), twin.file)].map((f) => (existsSync(f) ? readFileSync(f) : null));
      if (!one || !two) { faults.push(`${say(r)}: its file is not in the folder of ${!one ? names[0] : names[1]}`); continue; }
      if (!one.equals(two)) faults.push(`${say(r)}: the two takings differ (${r.file}, ${one.length} bytes, and ${twin.file}, ${two.length} bytes)`);
      else if (r.file !== tileName(r, one) || one.length !== r.bytes) faults.push(`${say(r)}: ${r.file} is not the name of its words and its bytes (${tileName(r, one)}, ${one.length} bytes)`);
      else if (twin.drawn !== r.drawn || twin.ground !== r.ground) faults.push(`${say(r)}: drawn ${r.drawn} on ${r.ground} in ${names[0]} and ${twin.drawn} on ${twin.ground} in ${names[1]}`);
    }
    for (const r of b) if (!a.some((x) => key(x) === key(r))) faults.push(`${say(r)}: taken in ${names[1]} and not in ${names[0]}`);
  }
  if (faults.length) {
    for (const f of faults) console.log(`fault: ${f}`);
    console.log(`uitiles enter: nothing entered, ${faults.length} faults`);
    process.exit(1);
  }
  // Entered: the files into the folder, the rows into the list in the catalogue's order.
  const listFile = join(root, 'src/ui/tiles-list.ts');
  const { rows: before, looks, garlands } = await withModules(async (load) => { const m = await load('/src/ui/tiles-list.ts'); return { rows: m.TILES, looks: m.LOOK_TILES, garlands: m.GARLAND_TILES }; });
  const entered = a.map((r) => ({ design: r.design, finish: r.finish, colour: r.colour, drawn: r.drawn, file: r.file, px: r.px, bytes: r.bytes }));
  const kept = before.filter((r) => !entered.some((x) => key(x) === key(r)));
  const order = rowOrder(cat);
  const rows = [...kept, ...entered].sort((x, y) => order(x) - order(y));
  mkdirSync(FOLDER, { recursive: true });
  for (const r of a) writeFileSync(join(FOLDER, r.file), readFileSync(join(takeFolder(names[0]), r.file)));
  const named = new Set([...rows.map((r) => r.file), ...looks.map((r) => r.file)]);
  let gone = 0;
  for (const r of before) if (!named.has(r.file) && existsSync(join(FOLDER, r.file))) { rmSync(join(FOLDER, r.file)); gone += 1; }
  const q = (w) => `'${String(w).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  const text = rows.length ? `[\n${rows.map((r) => `  { design: ${q(r.design)}, finish: ${q(r.finish)}, colour: ${q(r.colour)}, drawn: ${q(r.drawn)}, file: ${q(r.file)}, px: ${r.px}, bytes: ${r.bytes} },\n`).join('')}]` : '[]';
  // The second taking: a file entered on one taking is named as owed its second, in the list's own file; a file that
  // was owed before and is not entered anew stays owed while its row stands.
  const sourceBefore = readFileSync(listFile, 'utf8');
  const owed = [...new Set([...owedOf(sourceBefore).filter((f) => kept.some((r) => r.file === f)), ...owedNow])].filter((f) => rows.some((r) => r.file === f));
  const note = owed.length
    ? `// THE SECOND TAKING. Each file is taken from the door twice and entered when the two are the same to the byte\n// (tools/ui-tiles.mjs --enter). The ${owed.length} files named below are entered on one taking and their second is owed\n// (the lead's DECISION (258), Dec 14); the other ${rows.length - owed.length} of the ${rows.length} were taken twice to the same bytes.\n${owed.map((f) => `// owed: ${f}\n`).join('')}`
    : `// THE SECOND TAKING. Each file is taken from the door twice and entered when the two are the same to the byte\n// (tools/ui-tiles.mjs --enter): so were all ${rows.length} files of TILES.\n`;
  const noteAt = sourceBefore.indexOf('// THE SECOND TAKING.');
  const lineAt = sourceBefore.indexOf('export const TILES: readonly TileRow[] = ');
  const source = noteAt >= 0 && noteAt < lineAt ? `${sourceBefore.slice(0, noteAt)}${sourceBefore.slice(lineAt)}` : sourceBefore;
  const at = source.indexOf('export const TILES: readonly TileRow[] = ');
  const end = source.indexOf('];\n', at) < 0 || (source.indexOf('[];\n', at) >= 0 && source.indexOf('[];\n', at) < source.indexOf('];\n', at)) ? source.indexOf('[];\n', at) + 4 : source.indexOf('];\n', at) + 3;
  if (at < 0 || end < at) { console.log('fault: src/ui/tiles-list.ts does not hold the line of TILES as this tool writes it'); process.exit(1); }
  writeFileSync(listFile, `${source.slice(0, at)}${note}export const TILES: readonly TileRow[] = ${text};\n${source.slice(end)}`);
  const got = checkList(rows, FOLDER, looks, garlands);
  for (const f of got.faults) console.log(`fault: ${f}`);
  const by = (px) => { const of = entered.filter((r) => r.px === px); return `${of.length} of ${px} px, ${of.reduce((sum, r) => sum + r.bytes, 0)} bytes`; };
  const twice = entered.filter((r) => !owedNow.includes(r.file));
  if (owedNow.length) console.log(`taken twice to the same bytes: ${twice.map((r) => r.file).join(', ')}`);
  console.log(`uitiles enter: ${entered.length} pictures entered, ${owedNow.length ? `${twice.length} of them taken twice to the same bytes and ${owedNow.length} on one taking, their second owed` : 'each taken twice to the same bytes'} (${by(96)}; ${by(256)}); ${before.length - kept.length} rows replaced, ${gone} files taken away; the list holds ${rows.length} rows of ornaments and ${looks.length} of looks, ${got.files} files in public/assets/tiles, ${got.bytes} bytes, ${got.faults.length} faults`);
  process.exit(got.faults.length ? 1 : 0);
}

if (process.argv.includes('--tints')) {
  // THE TINT (src/ui/tiles-list.ts): the numbers are measured off the swatches entered in the list, the rules fitted
  // to them, and both written into the list's file. Node reads no WebP: a bare page of the tool's browser gives each
  // swatch's dots, twice, and the two readings must be the same.
  const { readFileSync, writeFileSync } = await import('node:fs');
  const { tintBy, tintFit, TINT_SOLID } = await import('./ui-tiles-lib.mjs');
  const cat = JSON.parse(await readFile(join(root, 'config/showcase.json'), 'utf8')).catalogue;
  const { rows, over } = await withModules(async (load) => { const m = await load('/src/ui/tiles-list.ts'); return { rows: m.TILES, over: m.TINT_OVER }; });
  const hexOf = (name) => cat.colours.find(([n]) => n === name)?.[1];
  const swatch = (finish, colour) => rows.find((r) => r.design === '' && r.finish === finish && r.colour === colour);
  const files = rows.filter((r) => r.design === '').map((r) => [r.file, readFileSync(join(FOLDER, r.file)).toString('base64')]);
  const t0 = Date.now();
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ channel: 'chromium', args: ['--hide-scrollbars'] });
  let first;
  let second;
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 240 } });
    await page.setContent('<!doctype html><title>tints</title>');
    const read = () => page.evaluate(async (list) => {
      const out = {};
      for (const [name, b64] of list) {
        const img = new Image();
        img.src = `data:image/webp;base64,${b64}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let s = '';
        for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192));
        out[name] = btoa(s);
      }
      return out;
    }, files);
    first = await read();
    second = await read();
  } finally {
    await browser.close();
  }
  check('the swatches\' dots are read twice to the same bytes', files.length > 0 && files.every(([f]) => first[f] && first[f] === second[f]), `${files.length} swatches, ${((Date.now() - t0) / 1000).toFixed(1)} s with the browser`);
  const dots = (file) => Buffer.from(first[file], 'base64');
  const tints = [];
  const rules = [];
  for (const finish of cat.finishes) {
    const base = swatch(finish, over);
    // A finish with no swatch in TINT_OVER has nothing to be measured against: it has no tint, and that is no fault.
    if (!base) { console.log(`       ${finish}: no swatch in ${over} is in the list, so no tint is measured for it`); continue; }
    const b = dots(base.file);
    const fitted = [];
    let worst = { levels: 0, colour: '' };
    for (const [colour, hex] of cat.colours) {
      const row = colour === over ? null : swatch(finish, colour);
      if (!row) continue;
      const d = dots(row.file);
      const by = tintBy(d, b);
      if (!by) { check(`${finish}, ${colour}: the ball is told off its swatch`, false, 'the two pictures share no solid dot'); continue; }
      tints.push({ finish, colour, by });
      fitted.push({ hex, by });
      // How far one multiply stands off the real picture: the mean, over the ball's dots and the three channels, of
      // the levels of 255 between the swatch and the swatch of TINT_OVER multiplied.
      let sum = 0;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < TINT_SOLID || b[i + 3] < TINT_SOLID) continue;
        for (let c = 0; c < 3; c++) { sum += Math.abs(Math.min(255, b[i + c] * by[c]) - d[i + c]); n++; }
      }
      const levels = n ? sum / n : 0;
      if (levels > worst.levels) worst = { levels, colour };
    }
    const rule = fitted.length ? tintFit(fitted, hexOf(over)) : null;
    if (rule) rules.push({ finish, p: rule.p, q: rule.q, miss: rule.miss });
    check(`${finish}: ${fitted.length} colours measured against ${over}`, fitted.length > 0 && !!rule, rule ? `one multiply stands off the real swatch by ${worst.levels.toFixed(1)} levels of 255 at the most (${worst.colour}); the rule p ${rule.p}, q ${rule.q} misses the rows by ${rule.miss} in the mean and ${rule.worst} at the most` : '');
  }
  const listFile = join(root, 'src/ui/tiles-list.ts');
  let source = readFileSync(listFile, 'utf8');
  const setLine = (head, lines) => {
    const at = source.indexOf(head);
    const empty = source.indexOf('[];\n', at);
    const full = source.indexOf('];\n', at);
    const end = at < 0 ? -1 : empty >= 0 && empty + 1 === full ? empty + 4 : full + 3;
    if (at < 0 || end < at + head.length) return false;
    source = `${source.slice(0, at)}${head}${lines.length ? `[\n${lines.map((l) => `  ${l},\n`).join('')}]` : '[]'};\n${source.slice(end)}`;
    return true;
  };
  const q = (s) => `'${String(s).replace(/'/g, "\\'")}'`;
  const wrote =
    setLine('export const TINTS: readonly TintRow[] = ', tints.map((t) => `{ finish: ${q(t.finish)}, colour: ${q(t.colour)}, by: [${t.by.join(', ')}] }`)) &&
    setLine('export const TINT_RULES: readonly TintRule[] = ', rules.map((r) => `{ finish: ${q(r.finish)}, p: ${r.p}, q: ${r.q}, miss: ${r.miss} }`));
  check('src/ui/tiles-list.ts holds the lines of TINTS and TINT_RULES as this tool writes them', wrote, `${tints.length} rows and ${rules.length} rules`);
  if (wrote && !results.some((r) => !r.ok)) writeFileSync(listFile, source);
  done('tints');
}

if (process.argv.includes('--ramps')) {
  // THE RAMP (src/ui/tiles-list.ts), a trial and off: the three colours of every swatch of the list, the three greys
  // of every design's picture under its waist, and each finish's rule for a colour with no swatch, written into the
  // list's file. The dots are read as --tints reads them: by a bare page of the tool's browser, twice, to the same.
  const { readFileSync, writeFileSync } = await import('node:fs');
  const { rampStops, rampFit } = await import('./ui-tiles-lib.mjs');
  const cat = JSON.parse(await readFile(join(root, 'config/showcase.json'), 'utf8')).catalogue;
  const { rows, waists } = await withModules(async (load) => { const m = await load('/src/ui/tiles-list.ts'); return { rows: m.TILES, waists: m.TILE_WAISTS }; });
  const hexOf = (name) => cat.colours.find(([n]) => n === name)?.[1];
  const swatches = rows.filter((r) => r.design === '' && r.colour !== '');
  const designs = rows.filter((r) => r.design !== '' && r.colour === '');
  const files = [...swatches, ...designs].map((r) => [r.file, readFileSync(join(FOLDER, r.file)).toString('base64')]);
  const t0 = Date.now();
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ channel: 'chromium', args: ['--hide-scrollbars'] });
  let first;
  let second;
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 240 } });
    await page.setContent('<!doctype html><title>ramps</title>');
    const read = () => page.evaluate(async (list) => {
      const out = {};
      for (const [name, b64] of list) {
        const img = new Image();
        img.src = `data:image/webp;base64,${b64}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let s = '';
        for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192));
        out[name] = btoa(s);
      }
      return out;
    }, files);
    first = await read();
    second = await read();
  } finally {
    await browser.close();
  }
  check('the pictures\' dots are read twice to the same bytes', files.length > 0 && files.every(([f]) => first[f] && first[f] === second[f]), `${swatches.length} swatches and ${designs.length} designs, ${((Date.now() - t0) / 1000).toFixed(1)} s with the browser`);
  const dots = (file) => Buffer.from(first[file], 'base64');
  const ramps = [];
  const rules = [];
  for (const finish of cat.finishes) {
    const fitted = [];
    for (const [colour, hex] of cat.colours) {
      const row = swatches.find((r) => r.finish === finish && r.colour === colour);
      if (!row) continue;
      const got = rampStops(dots(row.file));
      if (!got) { check(`${finish}, ${colour}: the ball's three colours are read off its swatch`, false, 'not square, or fewer than 100 solid dots'); continue; }
      ramps.push({ finish, colour, stops: got.colours });
      fitted.push({ hex, colours: got.colours });
    }
    if (!fitted.length) { console.log(`       ${finish}: no swatch is in the list, so no ramp is measured for it`); continue; }
    const rule = rampFit(fitted);
    if (rule) rules.push({ finish, a: rule.a, b: rule.b, miss: rule.miss });
    check(`${finish}: ${fitted.length} colours measured`, !!rule, rule ? `the rule stands off the measured by ${rule.miss} levels of 255 in the mean, ${rule.worst} at the most` : 'the rows settle no rule');
  }
  const greys = [];
  for (const r of designs) {
    const got = rampStops(dots(r.file), waists.find((w) => w.file === r.file)?.waist ?? 0);
    const rising = got && got.at[0] < got.at[1] && got.at[1] < got.at[2];
    check(`${r.file}: its dark, middle and light are three greys that rise`, !!rising, got ? got.at.join(', ') : 'not square, or fewer than 100 solid dots');
    if (rising) greys.push({ file: r.file, at: got.at });
  }
  const listFile = join(root, 'src/ui/tiles-list.ts');
  let source = readFileSync(listFile, 'utf8');
  const setLine = (head, lines) => {
    const at = source.indexOf(head);
    const empty = source.indexOf('[];\n', at);
    const full = source.indexOf('];\n', at);
    const end = at < 0 ? -1 : empty >= 0 && empty + 1 === full ? empty + 4 : full + 3;
    if (at < 0 || end < at + head.length) return false;
    source = `${source.slice(0, at)}${head}${lines.length ? `[\n${lines.map((l) => `  ${l},\n`).join('')}]` : '[]'};\n${source.slice(end)}`;
    return true;
  };
  const q = (s) => `'${String(s).replace(/'/g, "\\'")}'`;
  const three = (list) => `[${list.map((c) => `[${c.join(', ')}]`).join(', ')}]`;
  const wrote =
    setLine('export const RAMPS: readonly RampRow[] = ', ramps.map((t) => `{ finish: ${q(t.finish)}, colour: ${q(t.colour)}, stops: ${three(t.stops)} }`)) &&
    setLine('export const RAMP_GREYS: readonly RampGrey[] = ', greys.map((g) => `{ file: ${q(g.file)}, at: [${g.at.join(', ')}] }`)) &&
    setLine('export const RAMP_RULES: readonly RampRule[] = ', rules.map((r) => `{ finish: ${q(r.finish)}, a: [${r.a.join(', ')}], b: [${r.b.join(', ')}], miss: ${r.miss} }`));
  check('src/ui/tiles-list.ts holds the lines of RAMPS, RAMP_GREYS and RAMP_RULES as this tool writes them', wrote, `${ramps.length} rows, ${greys.length} greys and ${rules.length} rules`);
  if (wrote && !results.some((r) => !r.ok)) writeFileSync(listFile, source);
  done('ramps');
}

if (process.argv.includes('--garland') || process.argv.includes('--garland-enter')) {
  // THE GARLAND'S TILE (src/ui/tiles-list.ts, GARLAND_TILES): a picture of the real string as the page draws it on
  // the tree, the tree taken out.
  const { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } = await import('node:fs');
  const { garlandName, hash8 } = await import('./ui-tiles-lib.mjs');
  const word = (w, fallback) => { const i = process.argv.indexOf(w); return i > 0 ? process.argv[i + 1] : fallback; };
  const config = JSON.parse(await readFile(join(root, 'config/showcase.json'), 'utf8'));
  const cat = config.catalogue;
  // (716) 3: the file is 512 px, for the sheet on dense screens (a phone of 3 dots a dot shows this tile at 138 dots,
  // 414 px). The still stays 512 px, so the file is the still itself, dot for dot, no longer halved.
  const PX = 512;
  // The still's side in file sides. (At 256 px the still was twice the file's side; at three times the side one
  // still took 90 s on the shared machine.)
  const TIMES = 1;
  const recordOf = (name) => { const f = join(takeFolder(name), 'garlands.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : { rows: [] }; };

  if (process.argv.includes('--garland-enter')) {
    const names = process.argv.slice(process.argv.indexOf('--garland-enter') + 1).filter((w) => !w.startsWith('--'));
    if (names.length !== 2 || names[0] === names[1]) { console.error('ui-tiles: --garland-enter wants the names of two takings, as --garland-enter a b'); process.exit(2); }
    const [a, b] = names.map(recordOf);
    const entered = [];
    for (const r of a.rows) {
      const other = b.rows.find((x) => x.garland === r.garland);
      const mine = join(takeFolder(names[0]), r.file);
      const same = !!other && other.file === r.file && existsSync(mine) && existsSync(join(takeFolder(names[1]), other.file)) && readFileSync(mine).equals(readFileSync(join(takeFolder(names[1]), other.file)));
      check(`${r.garland}: the two takings are the same to the byte`, same, other ? `${r.file} and ${other.file}` : `the taking ${names[1]} holds no picture of it`);
      if (same) entered.push({ garland: r.garland, file: r.file, px: r.px, bytes: r.bytes });
    }
    check('the first taking holds a picture', a.rows.length > 0, `${a.rows.length} in ${names[0]}, ${b.rows.length} in ${names[1]}`);
    if (!results.some((r) => !r.ok)) {
      const { before, tiles, looks } = await withModules(async (load) => { const m = await load('/src/ui/tiles-list.ts'); return { before: m.GARLAND_TILES, tiles: m.TILES, looks: m.LOOK_TILES }; });
      const rows = cat.garlands.map((g) => entered.find((r) => r.garland === g) ?? before.find((r) => r.garland === g)).filter(Boolean);
      mkdirSync(FOLDER, { recursive: true });
      for (const r of entered) copyFileSync(join(takeFolder(names[0]), r.file), join(FOLDER, r.file));
      for (const old of before) if (!rows.some((r) => r.file === old.file) && existsSync(join(FOLDER, old.file))) rmSync(join(FOLDER, old.file));
      const listFile = join(root, 'src/ui/tiles-list.ts');
      const source = readFileSync(listFile, 'utf8');
      const head = 'export const GARLAND_TILES: readonly GarlandRow[] = ';
      const at = source.indexOf(head);
      const empty = source.indexOf('[];\n', at);
      const full = source.indexOf('];\n', at);
      const end = at < 0 ? -1 : empty >= 0 && empty + 1 === full ? empty + 4 : full + 3;
      const q = (s) => `'${String(s).replace(/'/g, "\\'")}'`;
      const text = rows.length ? `[\n${rows.map((r) => `  { garland: ${q(r.garland)}, file: ${q(r.file)}, px: ${r.px}, bytes: ${r.bytes} },\n`).join('')}]` : '[]';
      check('src/ui/tiles-list.ts holds the line of GARLAND_TILES as this tool writes it', at >= 0 && end > at);
      if (at >= 0 && end > at) writeFileSync(listFile, `${source.slice(0, at)}${head}${text};\n${source.slice(end)}`);
      const got = checkList(tiles, FOLDER, looks, rows);
      check('the list and the folder agree', got.faults.length === 0, got.faults.length ? got.faults.join('; ') : `${got.rows} rows, ${got.files} files, ${got.bytes} bytes`);
    }
    done('garland-enter');
  }

  const [name] = process.argv.slice(process.argv.indexOf('--garland') + 1).filter((w) => !w.startsWith('--'));
  if (!name || !/^[a-z0-9]+$/.test(name)) { console.error('ui-tiles: --garland wants a name for the taking, of small letters and digits, as --garland a'); process.exit(2); }
  // The garlands taken: those of the release list unless --of names others. A garland the catalogue does not hold stops the tool.
  const release = await withModules(async (load) => (await load('/src/app/release.ts')).RELEASE.garlands);
  const of = word('--of', release.join(',')).split(',').filter((w) => w !== '');
  const unknown = of.filter((g) => !cat.garlands.includes(g));
  if (unknown.length || !of.length) { console.error(`ui-tiles: the catalogue holds no garland named ${unknown.join(', ')}; it holds ${cat.garlands.join(', ')}`); process.exit(2); }
  const seconds = Number(word('--seconds', '150'));
  // Four samples a dot of the still, nine dots of the still to a dot of the file. (At 8 samples the two stills were
  // not done in 170 s on the shared machine.)
  const samples = Number(word('--samples', '4'));
  const again = process.argv.includes('--again');
  // The eye: under a metre from one dip of the string (tools/trim-views.mjs, the view `beads`), turned left and a
  // little up so that the string's steep arm, its lowest bead and its rise to the right all stand in a square, and
  // opened from 22 to 27 degrees. (The first aim, at the dip's middle with 25 degrees, showed a flat row of ten
  // beads and the arm cut off at the picture's edge.)
  const position = [0.12, 1.2, 1.25];
  const target = [-0.075, 1.178, 0.42];
  const camera = { position, target, fov: 27, aperture: 0, focus: Math.hypot(position[0] - target[0], position[1] - target[1], position[2] - target[2]) };
  // --keep x0,y0,x1,y1: only the dots inside this box of the still are kept (a second string at the picture's edge is left out).
  const keep = word('--keep', `0,0,${PX * TIMES},${PX * TIMES}`).split(',').map(Number);
  const S = PX * TIMES;
  const folder = takeFolder(name);
  await mkdir(folder, { recursive: true });
  const record = recordOf(name);
  // THE TREE TAKEN OUT. Two pictures of the one view, with the string and with none: a dot is the string by how far
  // the two differ (the greatest of the three channels, levels of 255: clear at LOW and under, whole at HIGH and
  // over), and a dot inside a bead that hardly differs takes SHARE of the cover closed over REACH dots, so clear
  // glass over dark needles is not a hole. The colour is the first picture's.
  const LOW = Number(word('--low', '6'));
  const HIGH = Number(word('--high', '30'));
  const REACH = Number(word('--reach', '3'));
  const SHARE = Number(word('--share', '0.8'));
  // THE SMALL PARTS, off unless --small-parts is given: a joined part of the cover under UNDER dots is dropped
  // before the closing (tools/ui-tiles-lib.mjs, dropSmallParts). The rule's own text goes to the page with the cut.
  const { dropSmallParts, PART_FLOOR, PART_UNDER } = await import('./ui-tiles-lib.mjs');
  const UNDER = process.argv.includes('--small-parts') ? Number(word('--under', String(PART_UNDER))) : 0;
  const cut = ([withUrl, withoutUrl, side, px, low, high, reach, share, box, under, floor, partsText]) => (async () => {
    const dotsOf = async (url) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = side;
      c.height = side;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      return g.getImageData(0, 0, side, side);
    };
    const A = await dotsOf(withUrl);
    const B = (await dotsOf(withoutUrl)).data;
    const C = A.data;
    const cover = new Float32Array(side * side);
    for (let p = 0; p < side * side; p += 1) {
      const i = p * 4;
      const d = Math.max(Math.abs(C[i] - B[i]), Math.abs(C[i + 1] - B[i + 1]), Math.abs(C[i + 2] - B[i + 2]));
      const x = p % side;
      const y = (p - x) / side;
      cover[p] = x < box[0] || y < box[1] || x >= box[2] || y >= box[3] ? 0 : Math.min(1, Math.max(0, (d - low) / (high - low)));
    }
    const parts = under > 0 ? new Function(`return (${partsText})`)()(cover, side, under, floor) : null;
    // The cover closed over `reach` dots: the greatest within reach, then the least of those within reach, by rows
    // and by columns. It fills a gap inside a bead and adds nothing outside the string's own outline.
    const pass = (from, pick, start) => {
      const mid = new Float32Array(side * side);
      const out = new Float32Array(side * side);
      for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1) { let m = start; for (let k = Math.max(0, x - reach); k <= Math.min(side - 1, x + reach); k += 1) m = pick(m, from[y * side + k]); mid[y * side + x] = m; }
      for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1) { let m = start; for (let k = Math.max(0, y - reach); k <= Math.min(side - 1, y + reach); k += 1) m = pick(m, mid[k * side + x]); out[y * side + x] = m; }
      return out;
    };
    const closed = pass(pass(cover, Math.max, 0), Math.min, 1);
    let dots = 0;
    let x0 = side, x1 = -1, y0 = side, y1 = -1;
    for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1) {
      const p = y * side + x;
      const a = Math.max(cover[p], share * closed[p]);
      const i = p * 4;
      if (a <= 0.004) { C[i] = 0; C[i + 1] = 0; C[i + 2] = 0; C[i + 3] = 0; continue; }
      C[i + 3] = Math.round(a * 255);
      dots += 1;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    const big = document.createElement('canvas');
    big.width = side;
    big.height = side;
    big.getContext('2d').putImageData(A, 0, 0);
    const small = document.createElement('canvas');
    small.width = px;
    small.height = px;
    const g = small.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(big, 0, 0, px, px);
    return { webp: small.toDataURL('image/webp', 0.9), dots, box: [x0, y0, x1, y1], parts };
  })();
  const t0 = Date.now();
  const el = () => (Date.now() - t0) / 1000;
  const pngUrl = (file) => `data:image/png;base64,${readFileSync(file).toString('base64')}`;
  const bytesOf = (url) => Buffer.from(String(url).split(',')[1] ?? '', 'base64');
  let page = null;
  let close = async () => {};
  let errors = [];
  try {
    if (again) {
      const { chromium } = await import('playwright');
      const browser = await chromium.launch({ channel: 'chromium', args: ['--hide-scrollbars'] });
      close = () => browser.close();
      page = await browser.newPage({ viewport: { width: 320, height: 240 } });
      await page.setContent('<!doctype html><title>garland</title>');
    } else {
      const { openCapture } = await import('./lib/browser.mjs');
      const cap = await openCapture({ query: 'scene=blockout&look=all', viewport: { width: 1280, height: 800 } });
      close = () => cap.close();
      page = cap.page;
      errors = cap.errors;
      console.log(`the page opened in ${el().toFixed(1)} s`);
    }
    for (const garland of of) {
      const stem = join(folder, `garland-${garland.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
      let told = record.rows.find((r) => r.garland === garland) ?? null;
      if (!again) {
        if (told) { console.log(`       ${garland}: in the record of ${name} already, not taken anew`); continue; }
        // Each still is written as it comes, so a sitting that ends before the second leaves the first for the next.
        const meta = existsSync(`${stem}.stills.json`) ? JSON.parse(readFileSync(`${stem}.stills.json`, 'utf8')) : {};
        let spent = false;
        for (const [key, strung] of [['with', garland], ['without', null]]) {
          if (meta[key] && existsSync(`${stem}.${key}.png`)) { console.log(`       ${garland}: the still ${key} the string stands from a sitting before`); continue; }
          const left = seconds - el();
          if (left < 20) { spent = true; break; }
          const t1 = el();
          const still = await Promise.race([
            new Promise((yes) => setTimeout(() => yes(null), left * 1000)),
            page.evaluate(async ([g, side, n, cam]) => {
              const api = window.__CTB;
              api.setFormat({ width: side, height: side });
              api.setDiagnostic('final');
              api.setTheme('classic');
              api.setLevel('high');
              api.setDesign({ ...api.info().design, ornaments: [], garland: g, motion: 'steady' });
              api.setView({ ...(api.info().view ?? {}), lightsOut: false, turn: 0, tilt: 0, closer: 0 });
              const r = await api.still({ time: 0, samples: n, camera: cam });
              return { url: api.png(), hash: r.hash, samples: r.samples, garland: api.info().design.garland };
            }, [strung, S, samples, camera]),
          ]);
          if (!still) { spent = true; break; }
          if (still.garland !== strung || still.samples !== samples) { check(`${garland}: the still ${key} the string is as asked`, false, `the page drew the garland ${still.garland} at ${still.samples} samples`); spent = true; break; }
          writeFileSync(`${stem}.${key}.png`, bytesOf(still.url));
          meta[key] = { hash: still.hash, samples: still.samples, seconds: Math.round((el() - t1) * 10) / 10 };
          writeFileSync(`${stem}.stills.json`, `${JSON.stringify(meta)}\n`);
          console.log(`       ${garland}: the still ${key} the string in ${meta[key].seconds} s, done at ${el().toFixed(0)} s`);
        }
        if (spent || !meta.with || !meta.without) { check(`${garland}: both stills taken`, false, `NOT TAKEN whole: ${el().toFixed(0)} s of the sitting's ${seconds} are spent; the same line called again goes on`); continue; }
        told = { garland, hashWith: meta.with.hash, hashWithout: meta.without.hash, samples: meta.with.samples, seconds: Math.round((meta.with.seconds + meta.without.seconds) * 10) / 10 };
        check(`${garland}: two pictures of the one view, with the string and with none`, meta.with.hash !== meta.without.hash && meta.with.samples === meta.without.samples, `${S} px square, ${meta.with.samples} samples, ${meta.with.seconds} and ${meta.without.seconds} s`);
      }
      if (!existsSync(`${stem}.with.png`) || !existsSync(`${stem}.without.png`)) { check(`${garland}: its two pictures stand in ${name}`, false, 'take them first, without --again'); continue; }
      const got = await page.evaluate(cut, [pngUrl(`${stem}.with.png`), pngUrl(`${stem}.without.png`), S, PX, LOW, HIGH, REACH, SHARE, keep, UNDER, PART_FLOOR, dropSmallParts.toString()]);
      const webp = bytesOf(got.webp);
      const isWebp = String(got.webp).startsWith('data:image/webp;base64,');
      check(`${garland}: the browser gave a WebP`, isWebp);
      if (!isWebp) continue;
      const file = garlandName(garland, webp);
      if (told?.file && told.file !== file && existsSync(join(folder, told.file))) rmSync(join(folder, told.file));
      writeFileSync(join(folder, file), webp);
      const row = { ...(told ?? { garland }), file, px: PX, bytes: webp.length, cut: { low: LOW, high: HIGH, reach: REACH, share: SHARE, keep, ...(UNDER > 0 ? { under: UNDER } : {}) } };
      if (got.parts) console.log(`       ${garland}: small parts dropped: ${got.parts.dropped} of ${got.parts.parts} parts, ${got.parts.dots} dots (each under ${UNDER})`);
      record.rows = [...record.rows.filter((r) => r.garland !== garland), row];
      writeFileSync(join(folder, 'garlands.json'), `${JSON.stringify(record, null, 1)}\n`);
      const [x0, y0, x1, y1] = got.box;
      check(`${garland}: the string is in the picture and does not fill it`, got.dots > S * S * 0.01 && got.dots < S * S * 0.6, `${file}, ${webp.length} bytes (${hash8(webp)}); the string covers ${((got.dots / (S * S)) * 100).toFixed(1)} per cent, from ${x0}, ${y0} to ${x1}, ${y1} of ${S}`);
    }
    if (errors.length) check('the page told no error', false, String(errors[0]).replace(/\{[^}]*\}/g, '(state left out)').slice(0, 200));
  } catch (err) {
    check('the sitting ended whole', false, String(err.message).slice(0, 200));
  } finally {
    await close();
  }
  console.log(`       closed at ${el().toFixed(0)} s`);
  done('garland');
}

if (!process.argv.includes('--slot')) {
  console.error('ui-tiles: name a part: --list, --slot, --looks, --take, --enter, --tints, --ramps or --garland');
  process.exit(2);
}

const t0 = Date.now();
await mkdir(join(root, 'out/work/ui/tiles'), { recursive: true });
const { chromium } = await import('playwright');
// The live page of this part is asked for the whole catalogue and must hold it: every design the pictures stand for
// is pressed, on the list or off it (./ui-review-lib.mjs). A page that holds the release list stops the tool at once.
const { openWhole } = await import('./ui-review-lib.mjs');
const openCapture = openWhole((await import('./lib/browser.mjs')).openCapture);
const { transformWithOxc } = await import('vite');

// Part one: the slot's own code and style on a bare page. The page is made of the real style sheet and the real
// module, changed only from TypeScript to what a browser reads.
{
  const code = (await transformWithOxc(await readFile(join(root, 'src/ui/tiles.ts'), 'utf8'), 'tiles.ts')).code;
  const css = await readFile(join(root, 'src/ui/ui.css'), 'utf8');
  const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    page.on('pageerror', (e) => errors.push(String(e)));
    const asked = [];
    let picture = null;
    let hold = 0;
    await page.route('http://tiles.check/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><html><head><style>${css}</style></head><body><div id="app"><div id="content"></div></div><script type="module">import * as T from './tiles.js'; window.T = T; window.W = T.watchPictures(document.getElementById('content'));</script></body></html>` });
      if (path === '/tiles.js') return route.fulfill({ contentType: 'text/javascript', body: code });
      if (!path.startsWith('/assets/tiles/')) return route.fulfill({ status: 404, body: '' });
      asked.push(path.slice('/assets/tiles/'.length));
      if (path.includes('missing')) return route.fulfill({ status: 404, body: 'not found' });
      if (path.includes('broken')) return route.fulfill({ contentType: 'image/webp', body: Buffer.from('this is no picture') });
      if (hold) await new Promise((ok) => setTimeout(ok, hold));
      // Sent as a host that forbids keeping: the page must not need the browser's cache to show a picture again.
      return route.fulfill({ contentType: 'image/webp', headers: { 'cache-control': 'no-store' }, body: picture });
    });
    await page.goto('http://tiles.check/', { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.T && !!window.W, null, { timeout: 20000 });
    // The check's own picture: a WebP with a clear ground, made by this browser. Never written to disk.
    picture = Buffer.from(await page.evaluate(async () => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#C9A24B';
      g.beginPath(); g.arc(128, 140, 90, 0, 7); g.fill();
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.9));
      return [...new Uint8Array(await blob.arrayBuffer())];
    }));
    const rows = ['whole', 'missing', 'broken', 'far'].map((n) => ({ design: n, finish: '', colour: '', drawn: '', file: `${n}.0a1b2c3d.webp`, px: 256, bytes: 1 }));
    // The markup as the step writes it: the picture first, the drawn shape after it, inside a tile; one swatch too.
    const write = () => page.evaluate((list) => {
      const shape = '<svg viewBox="0 0 40 40"><circle cx="20" cy="23" r="11" fill="#B3121E"/></svg>';
      const tile = (n) => `<button class="tile" type="button" data-v="${n}"><span class="ph">${window.T.tilePicture(list, { design: n, finish: 'Mirror', colour: 'Gold' })}${shape}</span><span class="nm">${n}</span></button>`;
      const swatch = `<div class="fin"><button type="button" data-v="swatch">${window.T.tilePicture(list, { design: 'whole', finish: 'Mirror', colour: 'Gold' }).replace('whole.', 'whole-swatch.')}${shape}</button></div>`;
      document.getElementById('content').innerHTML = `<div class="tiles" style="--cols:3">${tile('whole')}${tile('missing')}${tile('broken')}${tile('none')}</div>${swatch}<div style="height:9000px"></div><div class="tiles" style="--cols:3">${tile('far')}</div>`;
      window.W.drawn();
      // Read in the same task as the writing, before the browser has drawn anything.
      const at = (n) => { const b = document.querySelector(`[data-v="${n}"]`); const img = b.querySelector('img.pic'); const svg = b.querySelector('svg'); return { img: !!img, in: !!img?.classList.contains('in'), seen: img ? getComputedStyle(img).opacity : '', shape: getComputedStyle(svg).visibility }; };
      return { whole: at('whole'), missing: at('missing'), broken: at('broken'), none: at('none'), far: at('far'), swatch: at('swatch') };
    }, rows);
    const read = () => page.evaluate(() => {
      const two = (v) => Math.round(v * 100) / 100;
      const at = (n) => {
        const b = document.querySelector(`[data-v="${n}"]`);
        const img = b.querySelector('img.pic');
        const svg = b.querySelector('svg');
        const over = b.querySelector('.ph') ?? b;
        const q = img?.getBoundingClientRect();
        const p = over.getBoundingClientRect();
        return { img: !!img, in: !!img?.classList.contains('in'), seen: img ? getComputedStyle(img).opacity : '', shape: getComputedStyle(svg).visibility, natural: img?.naturalWidth ?? 0, fits: !!q && Math.abs(q.left - p.left) <= 0.5 && Math.abs(q.top - p.top) <= 0.5 && Math.abs(q.width - p.width) <= 0.5 && Math.abs(q.height - p.height) <= 0.5, box: q ? `${two(q.width)} by ${two(q.height)}` : 'none', under: `${two(p.width)} by ${two(p.height)}` };
      };
      return { whole: at('whole'), missing: at('missing'), broken: at('broken'), none: at('none'), far: at('far'), swatch: at('swatch') };
    });
    const count = (name) => asked.filter((a) => a.startsWith(`${name}.`)).length;

    hold = 1200;
    check('the bare page: no file is asked for before the markup is written', asked.length === 0, `${asked.length} asked`);
    const first = await write();
    await page.waitForTimeout(500);
    const waiting = await read();
    check('while the file is on its way the picture is in the markup and not seen, and the drawn shape is seen',
      waiting.whole.img && !waiting.whole.in && waiting.whole.seen === '0' && waiting.whole.shape === 'visible' && !first.whole.in,
      `0.5 s after the writing, the file held back 1.2 s: picture ${waiting.whole.img ? 'there' : 'not there'}, opacity ${waiting.whole.seen}, the shape ${waiting.whole.shape}`);
    await page.waitForFunction(() => document.querySelector('[data-v="whole"] img.pic')?.classList.contains('in'), null, { timeout: 15000 }).catch(() => {});
    await page.waitForFunction(() => document.querySelector('[data-v="swatch"] img.pic')?.classList.contains('in'), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(300);
    const stood = await read();
    check('once the file stands whole the picture is seen and the drawn shape under it is hidden',
      stood.whole.in && stood.whole.seen === '1' && stood.whole.shape === 'hidden' && stood.whole.natural === 256,
      `opacity ${stood.whole.seen}, the shape ${stood.whole.shape}, the file ${stood.whole.natural} px`);
    check('the picture lies over the tile\'s picture box to half a pixel, and over the round swatch',
      stood.whole.fits && stood.swatch.fits && stood.swatch.in && stood.swatch.shape === 'hidden',
      `tile ${stood.whole.box} over ${stood.whole.under}; swatch ${stood.swatch.box} over ${stood.swatch.under}`);
    check('a file that is not there leaves the drawn shape: the picture is taken out', !stood.missing.img && stood.missing.shape === 'visible' && count('missing') === 1, `picture ${stood.missing.img ? 'there' : 'out'}, the shape ${stood.missing.shape}, asked ${count('missing')} time`);
    check('a file that is no picture leaves the drawn shape: the picture is taken out', !stood.broken.img && stood.broken.shape === 'visible' && count('broken') === 1, `picture ${stood.broken.img ? 'there' : 'out'}, the shape ${stood.broken.shape}, asked ${count('broken')} time`);
    check('a tile the list names no picture for carries none', !stood.none.img && stood.none.shape === 'visible', `picture ${stood.none.img ? 'there' : 'none'}, the shape ${stood.none.shape}`);
    check('a picture far out of view is not asked for', count('far') === 0 && stood.far.img && !stood.far.in && stood.far.shape === 'visible', `9000 px under the window: asked ${count('far')} times, the shape ${stood.far.shape}`);
    // The step's markup is written again at every change. Ten times: each time the picture that stood is shown in
    // the very task of the writing, and the files that failed are not asked for again.
    hold = 0;
    const again = [];
    for (let i = 0; i < 10; i += 1) { again.push(await write()); await page.waitForTimeout(120); }
    check('written again ten times, the picture that stood is shown at once each time, with no frame of the drawn shape between and no second fetch, on a host that forbids keeping',
      again.every((r) => r.whole.in && r.whole.seen === '1' && r.whole.shape === 'hidden' && r.swatch.in && r.swatch.shape === 'hidden') && count('whole') === 1 && count('whole-swatch') === 1,
      `${again.filter((r) => r.whole.in && r.whole.shape === 'hidden').length} of ${again.length} at once; the tile's file asked for ${count('whole')} time, the swatch's ${count('whole-swatch')} time`);
    check('written again ten times, the files that failed are not asked for again and their tiles keep the drawn shape',
      count('missing') === 1 && count('broken') === 1 && again.every((r) => !r.missing.img && !r.broken.img && r.missing.shape === 'visible' && r.broken.shape === 'visible'),
      `missing asked ${count('missing')} time, broken ${count('broken')} time`);
    await page.evaluate(() => document.querySelector('[data-v="far"]').scrollIntoView());
    await page.waitForFunction(() => document.querySelector('[data-v="far"] img.pic')?.classList.contains('in'), null, { timeout: 15000 }).catch(() => {});
    const near = await read();
    check('brought into view, it is asked for once and shown', count('far') === 1 && near.far.in && near.far.shape === 'hidden', `asked ${count('far')} time, opacity ${near.far.seen}`);
    await page.screenshot({ path: join(root, 'out/work/ui/tiles/slot-bare-page.png') }).catch(() => {});
    check('the bare page raised no error', errors.length === 0, errors.slice(0, 2).join(' | '));
  } catch (err) {
    check('the bare page ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await browser.close();
  }
}

// The five sizes a look's tile is read at, the form of a look's file as the lead ruled it (7 to 8), and the tree's
// reach in such a file: rows 55 to 612, columns 145 to 425 of 560 by 640, MEASURED on the classic look taken at that
// form (look-classic.e91ae1c4.webp, Dec 13, 2026). Another look is read with --reach.
const FIVE = { desktop: [1920, 1080], laptop: [1440, 900], 'tablet-landscape': [1194, 834], 'tablet-portrait': [834, 1194], phone: [390, 844] };
const FORM = [560, 640];
const reachAt = process.argv.indexOf('--reach');
const REACH = reachAt > 0 ? String(process.argv[reachAt + 1]).split(',').map(Number) : [55, 612, 145, 425];

/**
 * The part of a file a box shows when the picture covers it from its middle (object-fit: cover, 50% 50%): the first
 * and the last column and row, in the file's pixels.
 */
function shownOf([bw, bh], [w, h]) {
  const scale = Math.max(bw / w, bh / h);
  const cols = bw / scale;
  const rows = bh / scale;
  return { c0: (w - cols) / 2, c1: (w + cols) / 2, r0: (h - rows) / 2, r1: (h + rows) / 2, scale };
}

// Part two: the built page with its own list.
{
  const { listed, looks } = await withModules(async (load) => { const m = await load('/src/ui/tiles-list.ts'); return { listed: m.TILES.length, looks: m.LOOK_TILES }; });
  for (const [size, [width, height]] of Object.entries(FIVE)) {
    // The whole walk is taken at the desktop and the phone; the three sizes between read the look's tile alone.
    const walk = size === 'desktop' || size === 'phone';
    let cap = null;
    try {
      cap = await openCapture({ query: 'scene=blockout', viewport: { width, height }, mode: 'live' });
      const page = cap.page;
      await page.waitForFunction(() => !!window.__CTB && !document.querySelector('#app > #loader') && document.getElementById('app')?.dataset.state !== 'loading', null, { timeout: 120000 });
      // The look's tile at this size: its picture box, and what a file of the ruled form shows in it.
      if (looks.length) await page.waitForFunction((n) => document.querySelectorAll('#content [data-a="theme"] .ph > img.pic.in').length === n, looks.length, { timeout: 20000 }).catch(() => {});
      const tile = await page.evaluate(() => {
        const ph = document.querySelector('#content [data-a="theme"] .ph');
        if (!ph) return null;
        const r = ph.getBoundingClientRect();
        const img = ph.querySelector('img.pic.in');
        return { box: [r.width, r.height], natural: img ? [img.naturalWidth, img.naturalHeight] : null, fit: img ? getComputedStyle(img).objectFit : '', place: img ? getComputedStyle(img).objectPosition : '', layout: document.getElementById('app').dataset.layout };
      });
      if (!tile || !(tile.box[0] > 0 && tile.box[1] > 0)) check(`${size}: a look's tile gives its picture a box on the Themes step`, false, 'no box read');
      else {
        // The reach is told in the pixels of a 560 by 640 file; a file of another size of the same form is read to scale.
        const file = tile.natural ?? FORM;
        const k = file[1] / FORM[1];
        const [top, foot, left, right] = REACH.map((v) => v * k);
        const sh = shownOf(tile.box, file);
        const whole = REACH.every(Number.isFinite) && sh.r0 <= top && sh.r1 >= foot && sh.c0 <= left && sh.c1 >= right && (!tile.natural || (tile.fit === 'cover' && tile.place === '50% 50%'));
        check(
          `${size} (${tile.layout}): a look's tile shows the tree whole, by the reach of the tree in a 7 to 8 file`,
          whole,
          `the tile's picture box ${tile.box[0].toFixed(1)} by ${tile.box[1].toFixed(1)} px (${(tile.box[0] / tile.box[1]).toFixed(3)} wide to tall); of ${tile.natural ? "the file's" : 'a file of'} ${file[0]} by ${file[1]} it shows columns ${sh.c0.toFixed(0)} to ${sh.c1.toFixed(0)} and rows ${sh.r0.toFixed(0)} to ${sh.r1.toFixed(0)}; the tree reaches columns ${left.toFixed(0)} to ${right.toFixed(0)}, rows ${top.toFixed(0)} to ${foot.toFixed(0)}; one px of the screen is ${(1 / sh.scale).toFixed(2)} px of the file; ${tile.natural ? `${tile.fit}, ${tile.place}` : 'no picture is listed, so the box is read against the form'}`,
        );
      }
      if (!walk) {
        check(`${size}: the page raised no error`, cap.errors.length === 0, cap.errors.slice(0, 2).join(' | '));
        continue;
      }
      const asked = () => page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('assets/tiles')).length);
      const themes = () => page.evaluate(() => [...document.querySelectorAll('#content [data-a="theme"]')].map((t) => {
        const img = t.querySelector('.ph > img.pic');
        const drawn = t.querySelector('.ph > svg');
        const ph = t.querySelector('.ph').getBoundingClientRect();
        const box = img?.getBoundingClientRect();
        return { look: t.dataset.v, file: img ? img.getAttribute('src').split('/').pop() : '', in: !!img && img.classList.contains('in'), seen: img ? getComputedStyle(img).opacity : '', natural: img ? [img.naturalWidth, img.naturalHeight] : null, fills: !!box && Math.abs(box.width - ph.width) < 1 && Math.abs(box.height - ph.height) < 1, fit: img ? getComputedStyle(img).objectFit : '', shape: drawn ? getComputedStyle(drawn).visibility : 'none', ph: [ph.width, ph.height] };
      }));
      const before = { asked: await asked(), imgs: await page.evaluate(() => document.querySelectorAll('#app img.pic').length) };
      if (looks.length === 0) check(`${size}: at the first view no picture of a tile stands in the page and no file of the folder has been asked for`, before.asked === 0 && before.imgs === 0, `${before.imgs} pictures, ${before.asked} asked`);
      else {
        // The Themes step is the first view: each look the list names has its picture there, every other its drawn tree.
        await page.waitForFunction((n) => document.querySelectorAll('#content [data-a="theme"] .ph > img.pic.in').length === n, looks.length, { timeout: 20000 }).catch(() => {});
        const got = await themes();
        const want = (t) => looks.find((r) => r.look === t.look);
        const wrong = got.filter((t) => { const r = want(t); return r ? !(t.file === r.file && t.in && t.seen === '1' && t.natural[0] === r.width && t.natural[1] === r.height && t.fills && t.fit === 'cover' && t.shape === 'hidden') : !(t.file === '' && t.shape === 'visible'); });
        check(`${size}: on the Themes step each of the ${looks.length} looks the list names shows its picture whole, cut to the tile's shape, with the drawn tree under it hidden, and every other look its drawn tree`, got.length > 0 && wrong.length === 0, wrong.length ? JSON.stringify(wrong.slice(0, 2)) : `${got.length} tiles, the tile's picture box ${got[0].ph.map((v) => v.toFixed(1)).join(' by ')} CSS px`);
        check(`${size}: each look's file was asked for once`, (await asked()) === looks.length, `${await asked()} asked for ${looks.length} rows`);
        await page.screenshot({ path: join(root, `out/work/ui/tiles/slot-themes-${size}.png`), animations: 'disabled', timeout: 120000 }).catch((e) => console.log(`told: no picture of the Themes step kept at ${size}: ${String(e).split('\n')[0]}`));
      }
      await page.evaluate(() => [...document.querySelectorAll('#rail button[data-a="step"]')].find((b) => b.dataset.v === 'Ornaments').click());
      await page.waitForFunction(() => document.getElementById('app')?.dataset.state === 'ornaments', null, { timeout: 20000 });
      await page.waitForTimeout(800);
      const html = await page.evaluate(() => document.getElementById('content').innerHTML);
      const inStep = { asked: await asked(), imgs: await page.evaluate(() => document.querySelectorAll('#app img.pic').length), tiles: await page.evaluate(() => document.querySelectorAll('#content .fam .tile .ph > svg, #content .fam .tile .ph > .art').length), swatches: await page.evaluate(() => document.querySelectorAll('#content .fin button > svg, #content .fin button > .art').length) };
      if (listed === 0) check(`${size}: in the Ornaments step, with the list empty, every tile and swatch is its drawn shape, no picture stands and no file is asked for`, inStep.asked === looks.length && inStep.imgs === 0 && inStep.tiles === 40 && inStep.swatches === 8, `${inStep.tiles} drawn tiles, ${inStep.swatches} drawn swatches, ${inStep.imgs} pictures, ${inStep.asked} asked`);
      else check(`${size}: in the Ornaments step every tile and swatch keeps its drawn shape under its picture`, inStep.tiles === 40 && inStep.swatches === 8, `${inStep.tiles} drawn tiles, ${inStep.swatches} drawn swatches, ${inStep.imgs} pictures, ${inStep.asked} files asked for`);
      if (looks.length) {
        const there = await asked();
        check(`${size}: in the Ornaments step no picture of a look stands`, (await page.evaluate(() => document.querySelectorAll('#app img.pic[src*="/look-"]').length)) === 0, `${inStep.imgs} pictures in the page`);
        await page.evaluate(() => [...document.querySelectorAll('#rail button[data-a="step"]')].find((b) => b.dataset.v === 'Themes').click());
        await page.waitForFunction(() => document.getElementById('app')?.dataset.state === 'themes', null, { timeout: 20000 });
        // Back on the Themes step the picture that stood is put back in the same task: read at once, no wait.
        const back = await themes();
        const shown = back.filter((t) => t.in && t.seen === '1').length;
        check(`${size}: back on the Themes step every picture stands at once and no file is asked for a second time`, shown === looks.length && (await asked()) === there, `${shown} of ${looks.length} shown, ${await asked()} asked in all`);
      }
      console.log(`told: ${size}, the Ornaments step's markup on the page: ${Buffer.byteLength(html)} bytes, sha256 ${createHash('sha256').update(html).digest('hex')}`);
      check(`${size}: the page raised no error`, cap.errors.length === 0, cap.errors.slice(0, 2).join(' | '));
    } catch (err) {
      check(`${size}: the check ran to its end`, false, String(err).split('\n')[0]);
    } finally {
      await cap?.close();
    }
  }
}
console.log(`the sitting took ${((Date.now() - t0) / 1000).toFixed(0)} s`);
done('slot');
