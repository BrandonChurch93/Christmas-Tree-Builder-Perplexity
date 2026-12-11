#!/usr/bin/env node
// npm run review. The working review page of the build, Phase 2 part (kit/05-ARCHITECTURE.md, "the review page":
// plain HTML where everything plays, never part of the app): the kept pictures of out/status/ with their names,
// newest first; the newest cut of the film as a video that plays (out/work/animatic/whole-film.mp4, no sound); and the
// newest sheet of the film (out/work/film/whole-film-sheet.jpg), shown in bands of seven shots with each shot's name
// and frames as text so they read at any width. Both are made by npm run film:check.
// It is a static folder of its own, out/work/review/, with every picture copied into it, so it opens from the disk or
// from any host. It is never committed (out/work/ is ignored) and it is not the public review page, which is made new
// at the end of the project from review/. It reads only, draws nothing, and uses no script and no fetched file: the
// typefaces are the reader's own, since the project's faces are fetched at build and are not in the repo.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { root } from './lib/load-ts.mjs';

const cfg = JSON.parse(readFileSync(join(root, 'config', 'showcase.json'), 'utf8'));
const PICTURE = /\.(jpe?g|png|webp)$/i;
const out = join(root, 'out', 'work', 'review');
const html = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The kept pictures, newest first: by the number in the name ("Screenshot 38"), then by the file's time. */
function pictures() {
  const dir = join(root, 'out', 'status');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => PICTURE.test(n))
    .map((name) => {
      const number = Number(name.match(/Screenshot (\d+)/i)?.[1] ?? NaN);
      const size = name.match(/(\d+)x(\d+)\.[a-z]+$/i);
      return { name, file: join(dir, name), number, time: statSync(join(dir, name)).mtimeMs, width: size ? Number(size[1]) : null, height: size ? Number(size[2]) : null };
    })
    .sort((a, b) => (Number.isNaN(a.number) || Number.isNaN(b.number) || a.number === b.number ? b.time - a.time : b.number - a.number));
}

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'pictures'), { recursive: true });

const kept = pictures();
const cards = kept.map((p, i) => {
  // A plain file name inside the folder: the picture's own name stays as the words under it.
  const ext = p.name.slice(p.name.lastIndexOf('.')).toLowerCase();
  const file = `pictures/${Number.isNaN(p.number) ? `picture-${String(i + 1).padStart(3, '0')}` : `screenshot-${String(p.number).padStart(3, '0')}`}${ext}`;
  copyFileSync(p.file, join(out, file));
  const title = p.name.slice(0, p.name.lastIndexOf('.'));
  const size = p.width ? ` width="${p.width}" height="${p.height}"` : '';
  return `    <figure>\n      <a href="${file}"><img src="${file}" alt="${html(title)}"${size} loading="lazy"></a>\n      <figcaption>${html(title)}</figcaption>\n    </figure>`;
});

// The newest cut of the film and its sheet, with what the film check wrote about them.
const sheetFile = join(root, 'out', 'work', 'film', 'whole-film-sheet.jpg');
const recordFile = join(root, 'out', 'work', 'animatic', 'whole-film.json');
const record = existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, 'utf8')) : null;
const stamp = (file) => new Date(statSync(file).mtimeMs).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';

// The film itself, as a video that plays on the page. It has no sound, so it carries none here either.
const filmFile = record?.out && existsSync(record.out) ? record.out : join(root, 'out', 'work', 'animatic', 'whole-film.mp4');
let film = '    <p class="none">No cut of the film yet: npm run film:check draws one.</p>';
const hasFilm = existsSync(filmFile);
if (hasFilm) {
  copyFileSync(filmFile, join(out, 'film.mp4'));
  const size = cfg.formats?.[record?.format];
  const box = size ? ` width="${size.width}" height="${size.height}"` : '';
  const long = record?.frames && record?.fps ? `${record.frames} frames at ${record.fps} a second, ${Math.round((record.frames / record.fps) * 10) / 10} s` : 'the whole film';
  const words = `The newest cut: ${long}${record?.shots?.length ? `, ${record.shots.length} shots` : ''}${record?.tier ? `, drawn at the ${record.tier} tier` : ''}${record?.format ? `, ${record.format} size` : ''}, no sound. Cut ${stamp(filmFile)}.`;
  film = `    <figure class="film">\n      <video src="film.mp4" controls muted loop playsinline preload="metadata"${box} aria-label="The newest cut of the film, no sound"></video>\n      <figcaption>${html(words)} <a href="film.mp4">The file</a>.</figcaption>\n    </figure>`;
}

/**
 * The sheet in bands of seven shots. The sheet is one picture, three pictures a shot; each shot is shown as its own
 * strip of the sheet with its name and its frames written under it as text, so the labels read at any width, a phone's
 * too. Nothing is drawn or cut here: a strip is the sheet itself, placed behind a window of the strip's size.
 */
const BAND = 7;
const PER_SHOT = 3;
let sheet = '    <p class="none">No sheet of the film yet: npm run film:check makes one.</p>';
if (existsSync(sheetFile)) {
  copyFileSync(sheetFile, join(out, 'film-sheet.jpg'));
  const made = stamp(sheetFile);
  const pics = record?.pictures?.pictures ?? [];
  const cols = record?.pictures?.columns ?? 0;
  const rows = record?.pictures?.rows ?? 0;
  const across = cols / PER_SHOT;
  const shotsOnSheet = [];
  for (let i = 0; i + PER_SHOT <= pics.length; i += PER_SHOT) shotsOnSheet.push(pics.slice(i, i + PER_SHOT));
  const laid = shotsOnSheet.length > 0 && Number.isInteger(across) && across >= 1 && rows >= 1 && shotsOnSheet.every((three) => three.every((p) => p.shot === three[0].shot));
  const count = pics.length || null;
  const words = `The film on one sheet${count ? `: ${count} pictures, three of each of the ${record.shots.length} shots, a quarter, a half and three quarters of the way through, each with its shot and its film frame` : ''}. Drawn at the ${record?.tier ?? 'look'} tier, ${record?.format ?? 'preview'} size, no sound. Sheet made ${made}.`;
  if (laid) {
    // Where a shot's strip lies on the sheet, as the shares a background is placed by.
    const place = (i) => {
      const col = i % across, row = Math.floor(i / across);
      return `${across > 1 ? (col / (across - 1)) * 100 : 0}% ${rows > 1 ? (row / (rows - 1)) * 100 : 0}%`;
    };
    const strip = (three, i) => {
      const frames = three.map((p) => `${p.frame}${p.flash > 0 ? ' (in a flash)' : ''}`).join(', ');
      const says = `${three[0].shot} ${three[0].name}: frames ${frames}`;
      return `      <figure class="shot">\n        <a href="film-sheet.jpg" class="strip" role="img" aria-label="${html(says)}" style="background-position: ${place(i)}"></a>\n        <figcaption><b>${html(three[0].shot)}</b> ${html(three[0].name)}<span>frames ${html(frames)}</span></figcaption>\n      </figure>`;
    };
    const bands = [];
    for (let b = 0; b < shotsOnSheet.length; b += BAND) {
      const part = shotsOnSheet.slice(b, b + BAND);
      bands.push(`    <h3>${html(part[0][0].shot)} to ${html(part[part.length - 1][0].shot)}</h3>\n    <div class="band" style="--across: ${across}; --rows: ${rows}">\n${part.map((three, k) => strip(three, b + k)).join('\n')}\n    </div>`);
    }
    sheet = `${bands.join('\n')}\n    <p>${html(words)} <a href="film-sheet.jpg">The whole sheet as one picture</a>.</p>`;
  } else {
    sheet = `    <figure class="sheet">\n      <a href="film-sheet.jpg"><img src="film-sheet.jpg" alt="The film on one sheet" loading="lazy"></a>\n      <figcaption>${html(words)}</figcaption>\n    </figure>`;
  }
}

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${html(cfg.name)}: working review page</title>
<style>
  :root { --ink: #F4ECDD; --ink-2: rgba(244,236,221,.70); --gold: #D9AE6A; --line: rgba(244,236,221,.15); --ground: #0D0B09; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 2rem clamp(1rem, 4vw, 3rem) 4rem; background: var(--ground); color: var(--ink); font: 16px/1.5 'Helvetica Neue', Arial, sans-serif; }
  h1, h2 { font-family: Georgia, 'Times New Roman', serif; font-weight: 400; margin: 0; }
  h1 { font-size: clamp(1.8rem, 4vw, 2.8rem); }
  h2 { font-size: 1.5rem; color: var(--gold); margin: 3rem 0 1rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }
  p { color: var(--ink-2); max-width: 60rem; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr)); gap: 1.5rem; }
  figure { margin: 0; }
  img { display: block; width: 100%; height: auto; border: 1px solid var(--line); border-radius: 6px; background: #000; }
  .grid img { aspect-ratio: 16 / 9; object-fit: contain; }
  figcaption { margin-top: .5rem; font-size: .875rem; color: var(--ink-2); overflow-wrap: anywhere; }
  a { color: var(--gold); }
  h3 { font: 600 .8125rem/1.2 'Helvetica Neue', Arial, sans-serif; letter-spacing: .12em; text-transform: uppercase; color: var(--ink-2); margin: 1.75rem 0 .75rem; }
  video { display: block; width: 100%; max-width: 60rem; height: auto; border: 1px solid var(--line); border-radius: 6px; background: #000; }
  .band { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 21rem), 1fr)); gap: 1.25rem 1.5rem; }
  .strip { display: block; width: 100%; aspect-ratio: 16 / 3; border: 1px solid var(--line); border-radius: 6px; background: #000 url(film-sheet.jpg) no-repeat; background-size: calc(var(--across) * 100%) calc(var(--rows) * 100%); }
  .shot figcaption { font-size: .9375rem; color: var(--ink); }
  .shot figcaption b { color: var(--gold); font-weight: 600; margin-right: .35em; }
  .shot figcaption span { display: block; font-size: .8125rem; color: var(--ink-2); }
  .none { font-style: normal; }
</style>
</head>
<body>
  <h1>${html(cfg.name)}</h1>
  <p>Working review page of the build, Phase 2: the newest cut of the film, its sheet and every kept picture, newest first. Everything on it is a stand-in until its part is built. Made ${new Date().toISOString().replace('T', ' ').slice(0, 16)} UTC by npm run review.</p>
  <h2>The film</h2>
${film}
  <h2>The film sheet</h2>
${sheet}
  <h2>Kept pictures, newest first (${kept.length})</h2>
  <div class="grid">
${cards.join('\n')}
  </div>
</body>
</html>
`;
writeFileSync(join(out, 'index.html'), page);
const record2 = { at: new Date().toISOString(), folder: relative(root, out), page: relative(root, join(out, 'index.html')), pictures: kept.length, newest: kept[0]?.name ?? null, sheet: existsSync(sheetFile), film: hasFilm };
writeFileSync(join(out, 'review.json'), JSON.stringify(record2, null, 2) + '\n');
console.log(`review: ${kept.length} kept pictures, newest first${kept[0] ? ` (first: ${kept[0].name})` : ''}; film ${record2.film ? 'on the page' : 'missing'}; film sheet ${record2.sheet ? 'on the page' : 'missing'}; page ${record2.page}`);
