// One way to open the built site in the workspace's own Chromium, for every helper command.
// A tiny static server on dist/, software WebGL, one page. One browser job at a time.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { root } from './load-ts.mjs';

export { root };
// CTB_DIST names another copy of the built site, so a long job keeps drawing the same build while dist/ is built again.
export const dist = process.env.CTB_DIST ? resolve(process.env.CTB_DIST) : join(root, 'dist');

/**
 * Which revision the built site that is drawn was built from, for the record of a drawn shot. A copy of dist/ does not
 * know: CTB_DIST_REVISION says it for the copy CTB_DIST names (a note beside the copy, <copy>.revision.json, may say in
 * words where it was built), and without it the revision of a copy is unknown. For
 * dist/ itself the checkout's own head is given, with whether a file the build reads has changed since that commit.
 */
export function distRevision() {
  if (process.env.CTB_DIST_REVISION) {
    // A note beside the copy (<copy>.revision.json: builtAt, said) says in words where the copy was built and why the revision named is right.
    let note = null;
    try { note = JSON.parse(readFileSync(`${dist}.revision.json`, 'utf8')); } catch { /* no note beside the copy */ }
    const said = 'stated for the copy of dist/ the job was given (CTB_DIST_REVISION)';
    return { hash: process.env.CTB_DIST_REVISION, said: note?.said ? `${said}; ${note.said}` : said, ...(note?.builtAt ? { builtAt: note.builtAt } : {}) };
  }
  if (process.env.CTB_DIST) return { hash: null, said: 'unknown: a copy of dist/ was drawn and CTB_DIST_REVISION did not say what it was built from' };
  const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  const head = git('rev-parse', '--short', 'HEAD');
  if (head.status !== 0) return { hash: null, said: 'unknown: no git here' };
  const changed = git('status', '--porcelain', '--', 'src', 'cut', 'config', 'index.html', 'public').stdout.trim() !== '';
  return { hash: head.stdout.trim(), said: 'the head of the checkout when the shot was drawn; dist/ is taken to be built from it', changedSince: changed };
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary',
  '.ktx2': 'image/ktx2', '.exr': 'application/octet-stream', '.hdr': 'application/octet-stream',
};

/** Serves dist/ on a free local port. */
export async function serveDist() {
  if (!existsSync(join(dist, 'index.html'))) throw new Error('dist/index.html is missing. Run npm run build first.');
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let file = normalize(join(dist, path));
      if (file !== dist && !file.startsWith(dist + sep)) { res.writeHead(403).end(); return; }
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const { port } = server.address();
  return { url: `http://127.0.0.1:${port}/`, close: () => new Promise((ok) => server.close(ok)) };
}

/**
 * Opens the app in capture mode and waits for the frame interface.
 * Returns { page, close, errors }. `query` adds to the address, for example 'format=hd'.
 * `url` opens a deployed copy instead of the local dist/ (the address of its index.html).
 */
export async function openCapture({ query = '', viewport = { width: 1280, height: 720 }, mode = 'capture', url = null, ratio = 1 } = {}) {
  const site = url ? { url, close: async () => {} } : await serveDist();
  const browser = await chromium.launch({
    channel: 'chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--hide-scrollbars'],
  });
  const page = await browser.newPage({ viewport, deviceScaleFactor: ratio });
  // Row 41: every page counts the resize events since its load, for the check that compares page pictures.
  await page.addInitScript(() => {
    window.__CTB_RESIZES = 0;
    window.addEventListener('resize', () => { window.__CTB_RESIZES += 1; });
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${site.url}${site.url.includes('?') ? '&' : '?'}mode=${mode}${query ? '&' + query : ''}`, { waitUntil: 'load', timeout: 180000 });
  try {
    await page.waitForFunction(() => !!window.__CTB, null, { timeout: 180000 });
    await page.evaluate(() => window.__CTB.ready);
  } catch (err) {
    await browser.close();
    await site.close();
    throw new Error(`the frame interface did not appear: ${err.message}\n${errors.join('\n')}`);
  }
  return {
    page,
    errors,
    async close() {
      await browser.close();
      await site.close();
    },
  };
}

/** Saves the page's canvas as a PNG file. */
export async function savePng(page, file) {
  const { writeFile, mkdir } = await import('node:fs/promises');
  const { dirname } = await import('node:path');
  const data = await page.evaluate(() => window.__CTB.png());
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
  return file;
}

/** The one layout the film's page is drawn at, in CSS pixels, for every format (kit/03-METHOD.md, The interface). */
export const FILM_WINDOW = { width: 1920, height: 1080 };

/**
 * Opens the capture page as the film is taken: the window is FILM_WINDOW for every format and the pixel ratio is the
 * format's width over the window's, so the canvas fills the window and the interface is laid out the same at each size.
 * `size` is the format's size in pixels.
 */
export function openFilm({ format, size, query = '', url = null }) {
  if (Math.abs(size.width / size.height - FILM_WINDOW.width / FILM_WINDOW.height) > 1e-6) throw new Error(`the film's page is ${FILM_WINDOW.width} by ${FILM_WINDOW.height}; format ${format} has another shape`);
  return openCapture({ query: `format=${format}${query ? '&' + query : ''}`, viewport: FILM_WINDOW, ratio: size.width / FILM_WINDOW.width, url });
}

/**
 * Saves a film frame that `__CTB.frame` has just drawn. `shown` is the `interface` of its result: with the interface
 * over the picture the page itself is taken, so a glass panel blurs what is behind it; a clean frame comes from the canvas.
 */
export async function saveFrame(page, file, shown) {
  if (!shown) return savePng(page, file);
  const { mkdir } = await import('node:fs/promises');
  const { dirname } = await import('node:path');
  await mkdir(dirname(file), { recursive: true });
  await page.screenshot({ path: file, type: 'png', animations: 'disabled', caret: 'hide', scale: 'device' });
  return file;
}

/**
 * A stand-in for the interface, for tries and checks of the capture route only: a plain box at the right with the
 * open step's name and the newest pick. STAND-IN: the real interface hands its own function to `setFilmInterface`.
 */
export async function installStubInterface(page) {
  await page.evaluate(() => {
    let box = document.getElementById('film-stub');
    if (!box) {
      box = document.createElement('div');
      box.id = 'film-stub';
      box.style.cssText = 'position:fixed;right:48px;top:48px;width:420px;bottom:48px;background:rgba(20,16,12,0.55);backdrop-filter:blur(24px);border:1px solid rgba(244,236,221,0.25);border-radius:24px;color:#F4ECDD;font:600 28px/1.3 sans-serif;padding:32px;box-sizing:border-box;display:none;';
      document.body.appendChild(box);
    }
    window.__CTB.setFilmInterface(({ ui }) => {
      box.style.display = ui ? 'block' : 'none';
      if (ui) box.textContent = `${ui.step ?? 'no step'}${ui.picked ? ` / pick ${ui.picked.index}${ui.picked.id ? ` ${ui.picked.id}` : ''}` : ''}${ui.lightsOut ? ' / lights out' : ''}${ui.photo ? ' / photo' : ''}`;
    });
  });
}
