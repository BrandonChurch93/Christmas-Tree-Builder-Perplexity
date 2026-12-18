// The film's frames drawn on ONE graphics card by several browsers side by side (Brandon's word of 11:00 AM MT, Dec 16,
// 2026: a 60 fps 1080p render of the film on a card; the plan is kit/addenda/render-plan-preview-06.md).
// The way of starting the browser and of asking and saving a frame is the probe's (out/work/gpu/probe/probe.mjs), which
// drew by the card at 11:13 to 11:19 AM MT: a window of 1920 by 1080 at ratio 1, the address words mode=capture,
// format=hd, scene=blockout, look=all; a frame asked by window.__CTB.frame(n, tier); a clean frame saved from the
// canvas, a frame with the interface saved as a picture of the page.
// Each browser is a process of its own, so the processor's share of a frame runs side by side; the card is shared.
// Frames are dealt in blocks of consecutive frames from one queue. A frame is a function of its number, so which
// browser draws it does not matter (the page's own hash of each frame is kept in the record).
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat, writeFile, mkdir, access, unlink } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';

const dist = process.env.CTB_DIST || '/job/dist';
const outDir = process.env.CTB_OUT || '/tmp/ctb/frames';
const recFile = process.env.CTB_REC || '/tmp/ctb/render.json';
const tier = process.env.CTB_TIER || 'final';
const query = process.env.CTB_QUERY || 'format=hd&scene=blockout&look=all';
// The 4K film (the address word format=uhd): the same window of 1920 by 1080 at twice the density, since the page lays
// its canvas out at its pixels over the window's ratio (src/capture/api.ts, setFormat). Every other format: density 1.
const density = /(^|&)format=uhd(&|$)/.test(query) ? 2 : 1;
const from = Number(process.env.CTB_FROM || '0');
const to = Number(process.env.CTB_TO || '2040'); // the first frame not drawn
const step = Number(process.env.CTB_STEP || '1');
const pages = Number(process.env.CTB_PAGES || '6');
const block = Number(process.env.CTB_BLOCK || '24');
const perCallMs = Number(process.env.CTB_CALL_MS || '240000');
// How often one frame is tried (decision (1249), Dec 18, 2026). Not given: 3 tries and the last round, as it always
// was. At 1: one try, and the last round is left out, so a frame that hangs costs its bound once and no more.
const frameTries = Math.max(1, Math.floor(Number(process.env.CTB_FRAME_TRIES || '3')) || 3);
const expectFrames = Number(process.env.CTB_EXPECT_FRAMES || '0'); // the film's own count of frames, when it tells one
const label = process.env.CTB_LABEL || 'pass';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary',
  '.ktx2': 'image/ktx2', '.exr': 'application/octet-stream', '.hdr': 'application/octet-stream',
};

async function serveDist() {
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

// The way the probe found to draw by the card.
const ARGS = ['--ignore-gpu-blocklist', '--disable-gpu-vsync', '--hide-scrollbars', '--disable-dev-shm-usage', '--enable-gpu', '--use-gl=angle', '--use-angle=gl-egl'];
// More words for the browser's start, parted by spaces (Dec 16, 2026: the 4K trial u01 lost drawing contexts; a
// trial may add --disable-gpu-watchdog by CTB_ARGS).
const EXTRA = (process.env.CTB_ARGS || '').split(/\s+/).filter(Boolean);
const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render/i;

const within = (promise, ms, what) => Promise.race([
  promise,
  new Promise((_, no) => setTimeout(() => no(new Error(`${what} did not end in ${ms} ms`)), ms)),
]);

const readRenderer = () => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2');
  if (!gl) return { webgl2: false };
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return { webgl2: true, renderer: String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) };
};

const name = (n) => join(outDir, `f${String(n).padStart(5, '0')}.png`);
const exists = (file) => access(file).then(() => true, () => false);

const started = Date.now();
const rec = {
  label, at: new Date().toISOString(), tier, query, from, to, step, pages, block,
  film: null, renderer: null, loadMs: [], rows: [], failed: [], errors: [], reopened: 0, lostContexts: 0, seconds: null,
  browserLog: [], browserLost: [],
};
const save = () => writeFile(recFile, `${JSON.stringify(rec)}\n`);
const noteError = (text) => { if (rec.errors.length < 80) rec.errors.push(String(text).slice(0, 300)); };

// The browser's own words on a lost context: with DEBUG=pw:browser in the environment the library prints each line
// of the browser's error stream. The lines that tell of the card's process are kept in the record (browserLost: a
// loss, a hang, a kill, memory; browserLog: other lines on the card, each kind once); the rest is dropped.
if ((process.env.DEBUG || '').includes('pw:browser')) {
  const write = process.stderr.write.bind(process.stderr);
  const seen = new Set();
  let launch = false;
  process.stderr.write = (chunk, ...rest) => {
    const text = String(chunk);
    if (!text.includes('pw:browser')) return write(chunk, ...rest);
    for (const raw of text.split('\n')) {
      const line = raw.replace(/\s+/g, ' ').trim();
      if (!line) continue;
      if (line.includes('<launching>')) {
        if (!launch) rec.browserLog.push(`started with the added words: ${EXTRA.filter((a) => line.includes(a)).join(' ') || 'none'}`);
        launch = true;
        continue;
      }
      if (/ReadPixels|GPU stall|exitCode=0/i.test(line)) continue;
      if (/watchdog|hang|exited unexpectedly|context lost|lost context|out of memory|OUT_OF_MEMORY|oom|crash|terminat|kill|Exiting GPU|signal=[A-Z]|exitCode=[1-9]/i.test(line)) {
        if (rec.browserLost.length < 40) rec.browserLost.push(line.slice(-300));
        continue;
      }
      if (/gpu|angle|egl|vulkan|memory/i.test(line)) {
        const kind = line.replace(/^.*?\[err\]/, '').replace(/\d+/g, '#').slice(0, 160);
        if (!seen.has(kind) && rec.browserLog.length < 30) { seen.add(kind); rec.browserLog.push(line.slice(-300)); }
      }
    }
    return true;
  };
}

await mkdir(outDir, { recursive: true });
const all = [];
for (let n = from; n < to; n += step) all.push(n);
const todo = [];
for (const n of all) if (!(await exists(name(n)))) todo.push(n);
const queue = [];
for (let i = 0; i < todo.length; i += block) queue.push(todo.slice(i, i + block));
const redone = new Map(); // how often a block was drawn again after a loss told at its end
const again = new Set(); // frames drawn again because their browser lost its context at the frame after them
let done = 0;
let lastTold = 0;
const tell = (force) => {
  if (!force && done - lastTold < 100) return;
  lastTold = done;
  const s = (Date.now() - started) / 1000;
  const rate = done / Math.max(s, 0.001);
  const left = todo.length - done;
  console.log(`[${label}] ${done}/${todo.length} frames in ${Math.round(s)} s, ${rate.toFixed(2)} frames a second, about ${Math.round(left / Math.max(rate, 0.001))} s left; errors ${rec.errors.length}, reopened ${rec.reopened}, failed ${rec.failed.length}`);
};

const site = await serveDist();

async function openPage(w) {
  const t = Date.now();
  const browser = await chromium.launch({ channel: 'chromium', args: [...ARGS, ...EXTRA] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: density });
  await page.addInitScript(() => {
    window.__LOST = 0;
    window.addEventListener('webglcontextlost', () => { window.__LOST += 1; }, true);
  });
  page.on('pageerror', (e) => noteError(`page ${w}: ${String(e)}`));
  await page.goto(`${site.url}?mode=capture&${query}`, { waitUntil: 'load', timeout: 300000 });
  await page.waitForFunction(() => !!window.__CTB, null, { timeout: 300000 });
  await within(page.evaluate(() => window.__CTB.ready), 300000, 'the frame interface');
  const r = await page.evaluate(readRenderer);
  if (!r.webgl2 || !r.renderer || SOFT.test(r.renderer)) throw new Error(`page ${w} does not draw by the card: ${JSON.stringify(r)}`);
  if (!rec.renderer) rec.renderer = r.renderer;
  if (!rec.film) {
    rec.film = await page.evaluate(() => {
      const f = window.__CTB.film();
      return { fps: f.fps ?? null, frames: f.frames ?? null, seconds: f.seconds ?? null };
    });
    console.log(`[${label}] the film as the page tells it: ${JSON.stringify(rec.film)}; drawn by ${r.renderer}`);
    if (expectFrames && rec.film.frames !== expectFrames) throw new Error(`the page's film has ${rec.film.frames} frames, not the ${expectFrames} expected: the build or the address words are not the ones meant`);
  }
  rec.loadMs.push(Date.now() - t);
  return { browser, page };
}

async function drawOne(page, n, w) {
  const row = { n, w };
  let t0 = Date.now();
  const res = await within(page.evaluate(({ n, tier }) => window.__CTB.frame(n, tier), { n, tier }), perCallMs, `frame ${n}`);
  row.drawMs = Date.now() - t0;
  row.hash = res.hash ?? null;
  row.ui = res.interface === true ? 1 : 0;
  if (typeof res.samples === 'number') row.samples = res.samples;
  t0 = Date.now();
  if (row.ui) {
    await page.screenshot({ path: name(n), type: 'png', animations: 'disabled', caret: 'hide', scale: 'device' });
  } else {
    const data = await within(page.evaluate(() => window.__CTB.png()), perCallMs, `the picture of frame ${n}`);
    await writeFile(name(n), Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
  }
  row.saveMs = Date.now() - t0;
  // A frame from a lost drawing context is a blank picture: it is not kept (Dec 16, 2026: three such stood among
  // the 24 of the 4K trial u01, kept as good). The page counts its lost contexts from its first script on.
  let lost = 0;
  try { lost = await page.evaluate(() => window.__LOST); } catch { lost = 1; }
  if (lost > 0) {
    await unlink(name(n)).catch(() => {});
    rec.lostContexts += 1;
    throw new Error(`the drawing context was lost at frame ${n}`);
  }
  return row;
}

async function worker(w) {
  let ctx;
  try {
    ctx = await openPage(w);
  } catch (e) {
    noteError(`worker ${w} could not open: ${String(e)}`);
    return;
  }
  for (;;) {
    const b = queue.shift();
    if (!b) break;
    let i = 0;
    while (i < b.length) {
      const n = b[i];
      let row = null;
      for (let attempt = 1; attempt <= frameTries && !row; attempt += 1) {
        try {
          row = await drawOne(ctx.page, n, w);
        } catch (e) {
          noteError(`worker ${w}, frame ${n}, attempt ${attempt}: ${String(e)}`);
          // The frame this browser drew just before a loss may be blank too (a loss can be told late): once again.
          if (/context was lost/.test(String(e)) && ctx.prev !== undefined && !again.has(ctx.prev)) {
            again.add(ctx.prev);
            rec.rows = rec.rows.filter((r) => r.n !== ctx.prev);
            await unlink(name(ctx.prev)).catch(() => {});
            done -= 1;
            queue.push([ctx.prev]);
          }
          try { await ctx.browser.close(); } catch { /* it is gone already */ }
          try {
            ctx = await openPage(w);
            rec.reopened += 1;
          } catch (e2) {
            noteError(`worker ${w} could not reopen: ${String(e2)}`);
            queue.unshift(b.slice(i)); // the rest of the block goes back for the other browsers
            return;
          }
        }
      }
      if (row) { rec.rows.push(row); ctx.prev = n; } else rec.failed.push(n);
      done += 1;
      i += 1;
      tell(false);
    }
    // A lost drawing context makes frames that cannot be trusted: the block is drawn again once by a fresh browser.
    let lost = 0;
    try { lost = await ctx.page.evaluate(() => window.__LOST); } catch { lost = 1; }
    if (lost > 0) {
      rec.lostContexts += 1;
      noteError(`worker ${w}: the drawing context was lost in the block from frame ${b[0]}`);
      try { await ctx.browser.close(); } catch { /* gone */ }
      const key = String(b[0]);
      const times = redone.get(key) || 0;
      rec.rows = rec.rows.filter((r) => !b.includes(r.n));
      for (const m of b) await unlink(name(m)).catch(() => {}); // nothing of a block with a loss at its end is kept
      done -= b.length;
      if (times < 2) {
        redone.set(key, times + 1);
        queue.unshift(b);
      } else {
        noteError(`the block from frame ${b[0]} lost its context a third time: its frames are left for the last round`);
      }
      try {
        ctx = await openPage(w);
        rec.reopened += 1;
      } catch (e2) {
        noteError(`worker ${w} could not reopen after a lost context: ${String(e2)}`);
        return;
      }
    }
    if (done % 500 < block) await save();
  }
  try { await ctx.browser.close(); } catch { /* gone */ }
}

console.log(`[${label}] ${todo.length} frames to draw of ${all.length} (from ${from} to ${to} by ${step}) at the tier ${tier}, ${pages} browsers, blocks of ${block}, density ${density}, added words ${EXTRA.join(' ') || 'none'}`);
await Promise.all(Array.from({ length: pages }, (_, w) => worker(w)));

// What is left (a browser that could not reopen, a frame that failed twice) is tried once more by one fresh browser.
const missing = [];
for (const n of all) if (!(await exists(name(n)))) missing.push(n);
if (missing.length && frameTries > 1) {
  console.log(`[${label}] ${missing.length} frames are missing after the first round; one fresh browser tries them once more`);
  rec.failed = [];
  try {
    const ctx = await openPage('last');
    for (const n of missing) {
      try {
        rec.rows.push(await drawOne(ctx.page, n, 'last'));
      } catch (e) {
        noteError(`the last round, frame ${n}: ${String(e)}`);
        rec.failed.push(n);
      }
    }
    await ctx.browser.close();
  } catch (e) {
    noteError(`the last round could not open: ${String(e)}`);
    rec.failed = missing;
  }
}
await site.close();
const still = [];
for (const n of all) if (!(await exists(name(n)))) still.push(n);
rec.failed = still;
rec.seconds = Math.round((Date.now() - started) / 100) / 10;
rec.rows.sort((a, b) => a.n - b.n);
await save();
tell(true);
const mean = (key) => (rec.rows.length ? Math.round(rec.rows.reduce((a, r) => a + (r[key] ?? 0), 0) / rec.rows.length) : null);
console.log(`[${label}] ended: ${JSON.stringify({ drawn: rec.rows.length, of: all.length, missing: still.length, meanDrawMs: mean('drawMs'), meanSaveMs: mean('saveMs'), reopened: rec.reopened, lostContexts: rec.lostContexts, errors: rec.errors.length, seconds: rec.seconds })}`);
process.exit(still.length ? 2 : 0);
