// One way to open the built site in the workspace's own Chromium, for every helper command.
// A tiny static server on dist/, software WebGL, one page. One browser job at a time.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { root } from './load-ts.mjs';

export { root };
export const dist = join(root, 'dist');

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
export async function openCapture({ query = '', viewport = { width: 1280, height: 720 }, mode = 'capture', url = null } = {}) {
  const site = url ? { url, close: async () => {} } : await serveDist();
  const browser = await chromium.launch({
    channel: 'chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--hide-scrollbars'],
  });
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${site.url}${site.url.includes('?') ? '&' : '?'}mode=${mode}${query ? '&' + query : ''}`, { waitUntil: 'load' });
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
