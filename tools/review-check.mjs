// Opens the review page once in a browser, plays its film for two seconds and jumps ahead in it, and says what
// failed: page errors, console errors, answers of 400 and up, failed requests (tools/lib/requests.mjs says which of
// those is the browser ending its own request for the video), the video's own state, and pictures that did not load.
//   node tools/review-check.mjs [--page out/work/review/index.html] [--window 1280x900]
// One browser job: run it under the shared lock. Exit 1 on any fault.
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from './lib/load-ts.mjs';
import { requestFault, videoFault } from './lib/requests.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const file = resolve(root, arg('page', 'out/work/review/index.html'));
const [width, height] = arg('window', '1280x900').split('x').map(Number);
if (!existsSync(file)) {
  console.error(`reviewcheck: ${file} is missing. Run npm run review first.`);
  process.exit(1);
}

const browser = await chromium.launch({ channel: 'chromium', args: ['--hide-scrollbars'] });
const faults = [];
const passed = [];
try {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => faults.push(`page error: ${String(e)}`));
  page.on('console', (m) => { if (m.type() === 'error') faults.push(`console error: ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400) faults.push(`answer ${r.status()}: ${r.url()}`); });
  page.on('requestfailed', (r) => {
    const event = { url: r.url().replace(pathToFileURL(root).href, '.'), type: r.resourceType(), error: r.failure()?.errorText ?? '' };
    const fault = requestFault(event);
    if (fault) faults.push(fault);
    else passed.push(event);
  });
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
  const video = await page.evaluate(async () => {
    const v = document.querySelector('video');
    if (!v) return null;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 40 && v.readyState < 1 && !v.error; i += 1) await wait(250);
    let played = null;
    try {
      v.muted = true;
      await v.play();
      await wait(2000);
      played = { time: v.currentTime, paused: v.paused };
      v.pause();
      v.currentTime = Math.min(30, (v.duration || 0) / 2);
      await wait(1200);
      played.jumpedTo = v.currentTime;
    } catch (e) {
      played = { failed: String(e) };
    }
    return { readyState: v.readyState, duration: v.duration, width: v.videoWidth, height: v.videoHeight, error: v.error ? `${v.error.code} ${v.error.message}` : null, played };
  });
  const film = videoFault(video);
  if (film) faults.push(film);
  if (video?.played?.failed) faults.push(`the video did not play: ${video.played.failed}`);
  else if (video && !(video.played?.time > 0.5)) faults.push(`the video stood still: ${JSON.stringify(video.played)}`);
  // Scroll through, so the pictures that load lazily are asked for.
  const tall = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < tall; y += 700) {
    await page.evaluate((to) => scrollTo(0, to), y);
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(1200);
  const pictures = await page.evaluate(() => {
    const all = [...document.images];
    return { all: all.length, broken: all.filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.getAttribute('src')) };
  });
  for (const src of pictures.broken) faults.push(`picture did not load: ${src}`);
  console.log(JSON.stringify({ page: file.replace(root, '.'), video, pictures: pictures.all, passedAsTheBrowsersOwnEnding: passed, faults }, null, 1));
  console.log(`reviewcheck: ${faults.length === 0 ? 'green' : 'RED'}. ${passed.length} request(s) the browser ended itself for the video, ${faults.length} fault(s)`);
} finally {
  await browser.close();
}
process.exit(faults.length === 0 ? 0 : 1);
