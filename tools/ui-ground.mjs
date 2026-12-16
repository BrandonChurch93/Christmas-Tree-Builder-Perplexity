// The preloader's ground: a small picture of our own room, carried in the page's own style sheet.
//
//   node tools/ui-ground.mjs            draws it anew and writes src/ui/loader-ground.css
//   node tools/ui-ground.mjs --look     only saves the first view and the small picture to out/work/ui/ground/
//
// The live page is opened at the desktop's window with the real room and the real fir (look=all), its lamps on, at
// its first view. The page draws that view as a picture of 480 by 270 px with no interface on it (the call its Save
// button uses), the picture is brought down to 48 by 27 px, and the small picture is written into the style sheet
// as its own data, so no request goes out for it. The preloader scales it up
// soft (src/ui/ui.css, #loader .bg). Run it again when the room changes: the build then carries the new picture.
// It needs a build (npm run build, or CTB_DIST=<folder>) and the browser, so it runs under the browser's lock.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openCapture as openPage, root } from './lib/browser.mjs';
import { openWhole } from './ui-review-lib.mjs';

// The live pages of this tool are asked for the whole catalogue (list=whole, read in a review build alone) and must
// hold it, so they open on the view its numbers were taken at: a page that holds the release list stops the tool at
// once with a line that says so (./ui-review-lib.mjs).
const openCapture = openWhole(openPage);

const WINDOW = { width: 1920, height: 1080 };
const SMALL = { width: 48, height: 27 };
const lookOnly = process.argv.includes('--look');
const out = join(root, 'out', 'work', 'ui', 'ground');
mkdirSync(out, { recursive: true });

const TAKEN = { width: 480, height: 270 };
// A quarter of the pixels for a page pixel: the page's own canvas is small, so the software renderer keeps up.
const cap = await openCapture({ query: 'look=all', viewport: WINDOW, mode: 'live', ratio: 0.25 });
let code = 0;
try {
  const page = cap.page;
  await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
  // The room's baked light sheets load after the page opens: wait until none is still on its way.
  await page.waitForFunction(() => !window.__CTB_ROOM_LIGHT || window.__CTB_ROOM_LIGHT.pending === 0, null, { timeout: 30000 }).catch(() => {});
  const taken = await page.evaluate(async (size) => (await window.__CTB.photo(size, 'look', 0)).png, TAKEN);
  const whole = Buffer.from(taken.slice(taken.indexOf(',') + 1), 'base64');
  writeFileSync(join(out, 'first-view.png'), whole);
  // Brought down by halves, so every pixel of the small picture is the mean of the ones it stands for.
  const small = await page.evaluate(
    async ({ data, to }) => {
      const img = new Image();
      img.src = data;
      await img.decode();
      let from = img;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      const step = (nw, nh) => {
        const c = document.createElement('canvas');
        c.width = nw;
        c.height = nh;
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(from, 0, 0, w, h, 0, 0, nw, nh);
        from = c;
        w = nw;
        h = nh;
      };
      while (w / 2 >= to.width * 2) step(Math.round(w / 2), Math.round(h / 2));
      step(to.width, to.height);
      const px = from.getContext('2d').getImageData(0, 0, w, h).data;
      let sum = 0;
      for (let i = 0; i < px.length; i += 4) sum += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      return { jpeg: from.toDataURL('image/jpeg', 0.82), png: from.toDataURL('image/png'), light: sum / (w * h) };
    },
    { data: `data:image/png;base64,${whole.toString('base64')}`, to: SMALL },
  );
  writeFileSync(join(out, 'small.png'), Buffer.from(small.png.split(',')[1], 'base64'));
  const bytes = Buffer.from(small.jpeg.split(',')[1], 'base64').length;
  const info = await page.evaluate(() => window.__CTB.info?.() ?? null).catch(() => null);
  console.log(`uiground: first view at ${WINDOW.width} by ${WINDOW.height} with look=all, taken at ${TAKEN.width} by ${TAKEN.height}, brought down to ${SMALL.width} by ${SMALL.height} px, ${bytes} bytes, mean light ${small.light.toFixed(1)} of 255`);
  if (info?.look) console.log(`uiground: the page says of its look: ${JSON.stringify(info.look).slice(0, 200)}`);
  if (cap.errors.length) console.log(`uiground: errors on the page: ${cap.errors.slice(0, 2).join(' | ')}`);
  if (!lookOnly) {
    const css =
      `/* Written by tools/ui-ground.mjs; do not edit by hand. The first view of our own room at ${WINDOW.width} by ${WINDOW.height} with its\n` +
      `   lamps on, ${SMALL.width} by ${SMALL.height} px, ${bytes} bytes. Drawn anew when the room, the look, the fir or the lens changes. */\n` +
      `#loader .bg{background-image:url("${small.jpeg}")}\n`;
    writeFileSync(join(root, 'src', 'ui', 'loader-ground.css'), css);
    console.log('uiground: src/ui/loader-ground.css written');
  }
} catch (err) {
  console.error(`uiground: ${err.message}`);
  code = 1;
} finally {
  await cap.close();
}
process.exit(code);
