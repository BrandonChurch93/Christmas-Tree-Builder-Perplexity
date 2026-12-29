// Reads the texts of every program a page links, in a local software browser, and writes those of the ornaments'
// ball program (the fragment text that reads tRoom and uCrown) to a folder.
// env: CTB_DIST (folder of the built site), CTB_TO (folder for the texts), CTB_W, CTB_H, CTB_DPR, CTB_QUERY
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { extname, join, normalize, sep } from 'node:path';

const dist = process.env.CTB_DIST;
const to = process.env.CTB_TO;
const W = Number(process.env.CTB_W || 1512), H = Number(process.env.CTB_H || 857), DPR = Number(process.env.CTB_DPR || 2);
await mkdir(to, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = normalize(join(dist, path));
    if (file !== dist && !file.startsWith(dist + sep)) { res.writeHead(403).end(); return; }
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end('not found'); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ headless: true, args: ['--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-vsync', '--hide-scrollbars', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
await ctx.addInitScript(() => {
  const w = (window.__cap = { progs: [], lost: 0 });
  const hook = (proto) => {
    if (!proto) return;
    const src = new WeakMap(); const of = new WeakMap();
    const ss = proto.shaderSource, att = proto.attachShader, lp = proto.linkProgram, cs = proto.createShader;
    const kind = new WeakMap();
    proto.createShader = function (type) { const sh = cs.call(this, type); if (sh) kind.set(sh, type); return sh; };
    proto.shaderSource = function (sh, text) { src.set(sh, String(text)); return ss.call(this, sh, text); };
    proto.attachShader = function (p, sh) { const list = of.get(p) || []; list.push(sh); of.set(p, list); return att.call(this, p, sh); };
    proto.linkProgram = function (p) {
      const list = of.get(p) || [];
      const v = list.find((sh) => kind.get(sh) === this.VERTEX_SHADER); const f = list.find((sh) => kind.get(sh) === this.FRAGMENT_SHADER);
      w.progs.push({ n: w.progs.length, vs: v ? src.get(v) || '' : '', fs: f ? src.get(f) || '' : '', at: Math.round(performance.now()) });
      return lp.call(this, p);
    };
  };
  hook(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype);
  hook(window.WebGLRenderingContext && WebGLRenderingContext.prototype);
  addEventListener('webglcontextlost', () => { w.lost += 1; }, true);
});
const page = await ctx.newPage();
const log = [];
page.on('pageerror', (e) => log.push('[pageerror] ' + String(e).slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') log.push('[error] ' + m.text().slice(0, 200)); });
const t0 = Date.now();
await page.goto(base + (process.env.CTB_QUERY || ''), { waitUntil: 'domcontentloaded', timeout: 120000 });
let open = null;
while (Date.now() - t0 < 240000) {
  const st = await page.evaluate(() => { const l = document.getElementById('loader'); return !l ? 'gone' : getComputedStyle(l).display === 'none' || getComputedStyle(l).visibility === 'hidden' || l.hidden ? 'hidden' : 'there'; }).catch(() => 'error');
  if (st === 'gone' || st === 'hidden') { open = Date.now(); break; }
  await page.waitForTimeout(200);
}
await page.waitForTimeout(Number(process.env.CTB_AFTER_MS || 20000));
const progs = await page.evaluate(() => window.__cap.progs);
const lost = await page.evaluate(() => window.__cap.lost);
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const rows = progs.map((p) => ({ n: p.n, at: p.at, v: Buffer.byteLength(p.vs), f: Buffer.byteLength(p.fs), vsha: sha(p.vs), fsha: sha(p.fs), ball: /tRoom/.test(p.fs) && /uCrown/.test(p.fs), roomFine: (p.fs.match(/roomFine\(/g) || []).length, readFine: (p.fs.match(/readFine/g) || []).length, tRoomFine: /tRoomFine/.test(p.fs) }));
const balls = rows.filter((r) => r.ball);
const seen = new Set();
for (const r of balls) {
  const key = r.vsha + r.fsha;
  if (seen.has(key)) continue;
  seen.add(key);
  await writeFile(join(to, `ball_n${r.n}_v${r.v}_f${r.f}_vs.glsl`), progs[r.n].vs);
  await writeFile(join(to, `ball_n${r.n}_v${r.v}_f${r.f}_fs.glsl`), progs[r.n].fs);
}
await writeFile(join(to, 'programs.json'), JSON.stringify({ dist, W, H, DPR, openS: open === null ? null : (open - t0) / 1000, lost, log: log.slice(0, 20), rows }, null, 1));
await page.screenshot({ path: join(to, 'page.jpg'), type: 'jpeg', quality: 80 });
console.log(JSON.stringify({ programs: rows.length, openS: open === null ? null : (open - t0) / 1000, lost, log: log.length, balls: balls.map((r) => [r.n, r.at, r.v, r.f, r.fsha, 'roomFine', r.roomFine, 'readFine', r.readFine, 'tRoomFine', r.tRoomFine]) }));
await browser.close();
server.close();
