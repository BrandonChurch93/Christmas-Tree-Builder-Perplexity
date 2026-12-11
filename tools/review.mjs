#!/usr/bin/env node
// npm run review. The working review page of the build, Phase 2 part (kit/05-ARCHITECTURE.md, "the review page":
// plain HTML where everything plays, never part of the app): the kept pictures of out/status/ with their names,
// newest first, and the newest sheet of the film (out/work/film/whole-film-sheet.jpg, made by npm run film:check).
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

// The newest sheet of the film, with what the film check wrote about it.
const sheetFile = join(root, 'out', 'work', 'film', 'whole-film-sheet.jpg');
const recordFile = join(root, 'out', 'work', 'animatic', 'whole-film.json');
const record = existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, 'utf8')) : null;
let sheet = '    <p class="none">No sheet of the film yet: npm run film:check makes one.</p>';
if (existsSync(sheetFile)) {
  copyFileSync(sheetFile, join(out, 'film-sheet.jpg'));
  const made = new Date(statSync(sheetFile).mtimeMs).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const count = record?.pictures?.pictures?.length ?? null;
  const words = `The film on one sheet${count ? `: ${count} pictures, three of each of the ${record.shots.length} shots, a quarter, a half and three quarters of the way through, each with its shot and its film frame` : ''}. Drawn at the ${html(record?.tier ?? 'look')} tier, ${html(record?.format ?? 'preview')} size, no sound. Sheet made ${made}.`;
  sheet = `    <figure class="sheet">\n      <a href="film-sheet.jpg"><img src="film-sheet.jpg" alt="The film on one sheet" loading="lazy"></a>\n      <figcaption>${words}</figcaption>\n    </figure>`;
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
  .none { font-style: normal; }
</style>
</head>
<body>
  <h1>${html(cfg.name)}</h1>
  <p>Working review page of the build, Phase 2: the film on one sheet and every kept picture, newest first. Everything on it is a stand-in until its part is built. Made ${new Date().toISOString().replace('T', ' ').slice(0, 16)} UTC by npm run review.</p>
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
const record2 = { at: new Date().toISOString(), folder: relative(root, out), page: relative(root, join(out, 'index.html')), pictures: kept.length, newest: kept[0]?.name ?? null, sheet: existsSync(sheetFile) };
writeFileSync(join(out, 'review.json'), JSON.stringify(record2, null, 2) + '\n');
console.log(`review: ${kept.length} kept pictures, newest first${kept[0] ? ` (first: ${kept[0].name})` : ''}; film sheet ${record2.sheet ? 'on the page' : 'missing'}; page ${record2.page}`);
