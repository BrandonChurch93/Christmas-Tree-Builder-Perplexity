#!/usr/bin/env node
// What Save writes in photo mode, measured: for each of the three frames at the desktop and at the phone, the saved
// file's size in pixels, its bytes, its type (read from the file's first bytes) and how long the save took, from the
// press to the file in hand. Beside it the size the frame's format has in config/showcase.json. Nothing is built.
// Run after npm run build, one browser job at a time:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-save.mjs
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openCapture as openPage, root } from './lib/browser.mjs';
import { openWhole } from './ui-review-lib.mjs';

// The live pages of this tool are asked for the whole catalogue (list=whole, read in a review build alone) and must
// hold it: a page that holds the release list stops the tool at once with a line that says so (./ui-review-lib.mjs).
const openCapture = openWhole(openPage);

const config = JSON.parse(await readFile(join(root, 'config', 'showcase.json'), 'utf8'));
const out = join(root, 'out', 'work', 'ui', 'save');
await mkdir(out, { recursive: true });
const SIZES = { desktop: [1920, 1080], phone: [390, 844] };
const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1920, height: 1080 }, mode: 'live' });
try {
  const page = cap.page;
  await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
  for (const [size, [width, height]] of Object.entries(SIZES)) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(500);
    await page.click('#hud-tr [data-a="photo"]');
    await page.waitForTimeout(600);
    for (const frame of config.catalogue.photoFrames ?? ['Wide', 'Square', 'Tall']) {
      const name = typeof frame === 'string' ? frame : (frame.name ?? frame.id);
      await page.click(`#frames [data-a="frame"][data-v="${name}"]`);
      await page.waitForTimeout(900);
      const t0 = Date.now();
      const [download] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.click('[data-a="save"]')]);
      const file = join(out, `${size}-${name.toLowerCase()}.png`);
      await download.saveAs(file);
      const ms = Date.now() - t0;
      const bytes = await readFile(file);
      const png = bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
      const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
      const w = png ? bytes.readUInt32BE(16) : 0, h = png ? bytes.readUInt32BE(20) : 0;
      console.log(`${size} ${width}x${height}, ${name}: saved "${download.suggestedFilename()}", ${png ? 'PNG' : jpeg ? 'JPEG' : 'unknown type'}, ${w} by ${h} px, ${bytes.length} bytes (${(bytes.length / 1048576).toFixed(2)} MB), ${ms} ms from the press to the file`);
    }
    await page.click('#btn-back');
  }
  console.log(`errors on the page: ${cap.errors.length}${cap.errors.length ? ': ' + cap.errors.slice(0, 2).join(' | ') : ''}`);
} finally {
  await cap.close();
}
