// A render check of Dec 29, 2026: opens an address fresh
// (new profile, no account) in a browser that draws WebGL by the graphics card, keeps pictures from the moment the
// preloader goes, at rest, then after one press of an option, and tells how many samples a frame the page draws
// (read off the blend constant the page's renderer sets for its sample sum; nothing of the page is changed).
// env: CTB_OUT (folder), CTB_PLAN (JSON: { sites: {name: address | 'dir:<folder>'}, cases: [...] })
import { chromium, webkit, firefox } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';

const outDir = process.env.CTB_OUT || '/tmp/ctb-check-out';
const plan = JSON.parse(process.env.CTB_PLAN_FILE ? readFileSync(process.env.CTB_PLAN_FILE, 'utf8') : process.env.CTB_PLAN || '{}');
if (process.env.CTB_ONLY) plan.cases = (plan.cases || []).filter((c) => new RegExp(process.env.CTB_ONLY).test(c.key));
const forcedWay = process.env.CTB_WAY || '';
// CTB_ENGINE: chromium (default), webkit or firefox. CTB_CHANNEL: chromium (default), chrome, msedge, or none (the
// engine's own build). CTB_HEADED=1: with a window. CTB_VSYNC=1: frames held to the screen's rate, as on a visit.
const engineName = process.env.CTB_ENGINE || 'chromium';
const engine = { chromium, webkit, firefox }[engineName];
const channel = engineName !== 'chromium' || process.env.CTB_CHANNEL === 'none' ? undefined : process.env.CTB_CHANNEL || 'chromium';
const headed = process.env.CTB_HEADED === '1';
const vsync = process.env.CTB_VSYNC === '1';
const tagOf = process.env.CTB_TAG || '';
await mkdir(join(outDir, 'jpg'), { recursive: true });

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary',
  '.ktx2': 'image/ktx2', '.exr': 'application/octet-stream', '.hdr': 'application/octet-stream',
};
async function serve(dist) {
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
  return `http://127.0.0.1:${server.address().port}/`;
}

const COMMON = ['--ignore-gpu-blocklist', ...(vsync ? [] : ['--disable-gpu-vsync']), '--hide-scrollbars', '--disable-dev-shm-usage', '--enable-gpu'];
const WAYS = [
  ['angle-gl-egl', ['--use-gl=angle', '--use-angle=gl-egl']],
  ['angle-vulkan', ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface']],
  ['angle-gl', ['--use-gl=angle', '--use-angle=gl']],
  ['egl', ['--use-gl=egl']],
  ['default', []],
  ['swiftshader', ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']],
  ['metal', ['--use-angle=metal']],
  ['d3d11', ['--use-angle=d3d11']],
  ['d3d11-warp', ['--use-angle=d3d11-warp']],
  ['d3d11on12', ['--use-angle=d3d11on12']],
  ['d3d9', ['--use-angle=d3d9']],
  ['plain', []],
];
const launch = (name, args) =>
  engineName === 'chromium'
    ? engine.launch({ ...(channel ? { channel } : {}), headless: !headed, args: name === 'plain' ? [] : [...COMMON.filter((x) => name !== 'swiftshader' || x !== '--enable-gpu'), ...args] })
    : engine.launch({ headless: !headed });
const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render/i;
const within = (promise, ms, what) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error(`${what} did not end in ${ms} ms`)), ms))]);
const readRenderer = () => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2');
  if (!gl) return { webgl2: false };
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return {
    webgl2: true,
    renderer: String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)),
    vendor: String(ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)),
    maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE), floatLinear: !!gl.getExtension('OES_texture_float_linear'), floatBlend: !!gl.getExtension('EXT_float_blend'),
    ua: navigator.userAgent.slice(0, 160), screen: [screen.width, screen.height, devicePixelRatio],
    version: String(gl.getParameter(gl.VERSION)),
    halfFloat: !!gl.getExtension('EXT_color_buffer_half_float'), float: !!gl.getExtension('EXT_color_buffer_float'),
  };
};
const result = { at: new Date().toISOString(), tag: tagOf, engine: engineName, channel: channel || null, headed, vsync, platform: process.platform, arch: process.arch, ways: [], chosen: null, loads: [], notes: [] };
const save = () => writeFile(join(outDir, 'check.json'), `${JSON.stringify(result, null, 1)}\n`);

for (const [name, args] of WAYS) {
  if (forcedWay && name !== forcedWay) continue;
  const t = Date.now();
  try {
    const b = await launch(name, args);
    try {
      const p = await b.newPage();
      await p.goto('about:blank');
      result.ways.push({ name, ...(await within(p.evaluate(readRenderer), 60000, 'reading the renderer')), version_browser: b.version(), ms: Date.now() - t });
    } finally { await b.close(); }
  } catch (e) {
    result.ways.push({ name, error: String(e).slice(0, 300), ms: Date.now() - t });
  }
  const last = result.ways[result.ways.length - 1];
  if (last.webgl2 && last.renderer && (forcedWay || !SOFT.test(last.renderer))) { result.chosen = name; break; }
}
await save();
if (!result.chosen) {
  result.notes.push('no way of starting the browser drew by the card');
  await save();
  console.log(JSON.stringify({ chosen: null, ways: result.ways.map((w) => [w.name, w.renderer ?? w.error ?? 'no webgl2']) }));
  process.exit(3);
}
const way = WAYS.find(([n]) => n === result.chosen);
const sites = {};
for (const [name, where] of Object.entries(plan.sites || {})) sites[name] = where.startsWith('dir:') ? await serve(where.slice(4)) : where;

const init = (cfg) => {
  const w = (window.__w = { lost: [], csp: [], blend: [], blendCalls: 0, raf: 0, ctx: null, attrs: '', err: [] });
  window.addEventListener('webglcontextlost', () => w.lost.push('lost@' + Math.round(performance.now())), true);
  window.addEventListener('webglcontextrestored', () => w.lost.push('restored@' + Math.round(performance.now())), true);
  document.addEventListener('securitypolicyviolation', (e) => { if (w.csp.length < 20) w.csp.push(`${e.violatedDirective} | ${String(e.blockedURI).slice(0, 80)}`); });
  // Float pictures the page draws into (its scene, its sample sum, its glow levels) are noted as they are made, so a
  // scan can read them back and count values that are not finite or are at the top of a half float (65,504).
  const FLOATS = { 0x881a: 'RGBA16F', 0x8814: 'RGBA32F', 0x881b: 'RGB16F', 0x8815: 'RGB32F', 0x8c3a: 'R11G11B10F', 0x822d: 'R16F', 0x822f: 'RG16F', 0x822e: 'R32F', 0x8230: 'RG32F' };
  w.fbos = [];
  w.tex = new WeakMap();
  w.all = [];
  const hook = (c, canvas) => {
    w.all.push({ c, canvas });
    const bc = c.blendColor.bind(c);
    c.blendColor = (r, g, b, a) => { w.blendCalls += 1; w.blend.push(Math.round(a * 1000) / 1000); if (w.blend.length > 16) w.blend.shift(); return bc(r, g, b, a); };
    if (!c.texStorage2D) return;
    const ts = c.texStorage2D.bind(c);
    c.texStorage2D = (target, levels, fmt, width, height) => {
      if (target === c.TEXTURE_2D && FLOATS[fmt]) { const t = c.getParameter(c.TEXTURE_BINDING_2D); if (t) w.tex.set(t, { fmt, width, height }); }
      return ts(target, levels, fmt, width, height);
    };
    const ti = c.texImage2D.bind(c);
    c.texImage2D = (...a) => {
      if (a[0] === c.TEXTURE_2D && a[1] === 0 && a.length >= 9 && FLOATS[a[2]]) { const t = c.getParameter(c.TEXTURE_BINDING_2D); if (t) w.tex.set(t, { fmt: a[2], width: a[3], height: a[4] }); }
      return ti(...a);
    };
    const ft = c.framebufferTexture2D.bind(c);
    c.framebufferTexture2D = (target, att, textarget, tex, level) => {
      if (att === c.COLOR_ATTACHMENT0 && tex && textarget === c.TEXTURE_2D && w.tex.has(tex)) {
        const fb = c.getParameter(target === c.READ_FRAMEBUFFER ? c.READ_FRAMEBUFFER_BINDING : c.DRAW_FRAMEBUFFER_BINDING);
        if (fb) { let r = w.fbos.find((x) => x.fb === fb); if (!r) { r = { fb, n: w.fbos.length, c }; w.fbos.push(r); } r.tex = tex; r.level = level || 0; }
      }
      return ft(target, att, textarget, tex, level);
    };
  };
  w.scan = (most = 4.2e7) => {
    const out = [];
    for (const r of w.fbos) {
      const c = r.c;
      try {
        const info = w.tex.get(r.tex);
        if (!info || c.isContextLost() || !c.isFramebuffer(r.fb) || !c.isTexture(r.tex)) continue;
        const W = Math.max(1, info.width >> r.level);
        const H = Math.max(1, info.height >> r.level);
        const rec = { n: r.n, f: FLOATS[info.fmt], W, H };
        out.push(rec);
        if (W * H > most) { rec.skipped = 1; continue; }
        const wasRead = c.getParameter(c.READ_FRAMEBUFFER_BINDING);
        const wasPack = c.getParameter(c.PIXEL_PACK_BUFFER_BINDING);
        if (wasPack) c.bindBuffer(c.PIXEL_PACK_BUFFER, null);
        c.bindFramebuffer(c.READ_FRAMEBUFFER, r.fb);
        if (c.checkFramebufferStatus(c.READ_FRAMEBUFFER) !== c.FRAMEBUFFER_COMPLETE) rec.incomplete = 1;
        else {
          const buf = new Float32Array(W * H * 4);
          c.readPixels(0, 0, W, H, c.RGBA, c.FLOAT, buf);
          let nan = 0, inf = 0, big = 0, neg = 0, over = 0, max = 0, at = -1, bad = -1, sum = 0;
          for (let i = 0; i < buf.length; i += 4) {
            const a = buf[i], b = buf[i + 1], d = buf[i + 2];
            if (a !== a || b !== b || d !== d) { nan += 1; if (bad < 0) bad = i; continue; }
            const m = a > b ? (a > d ? a : d) : (b > d ? b : d);
            if (m === Infinity || a === -Infinity || b === -Infinity || d === -Infinity) { inf += 1; if (bad < 0) bad = i; continue; }
            if (m >= 65504) big += 1;
            if (m > 1000) over += 1;
            if (a < 0 || b < 0 || d < 0) neg += 1;
            if (m > max) { max = m; at = i; }
            sum += m;
          }
          const xy = (i) => (i < 0 ? null : [Math.round(((i / 4) % W) / W * 1000) / 1000, Math.round((1 - Math.floor(i / 4 / W) / H) * 1000) / 1000]);
          Object.assign(rec, { nan, inf, big, over, neg, max: Math.round(max * 100) / 100, maxAt: xy(at), badAt: xy(bad), mean: Math.round((sum / (W * H)) * 1000) / 1000, err: c.getError() });
        }
        c.bindFramebuffer(c.READ_FRAMEBUFFER, wasRead);
        if (wasPack) c.bindBuffer(c.PIXEL_PACK_BUFFER, wasPack);
      } catch (e) { out.push({ n: r.n, error: String(e).slice(0, 120) }); }
    }
    return out;
  };
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, attrs) {
    const c = gc.call(this, kind, attrs);
    if (c && /webgl/.test(kind) && !w.all.some((x) => x.c === c)) {
      if (!w.ctx) { w.ctx = c; w.attrs = JSON.stringify(attrs || {}); }
      hook(c, this);
    }
    return c;
  };
  const raf = window.requestAnimationFrame.bind(window);
  let fake = null;
  let lastReal = null;
  window.requestAnimationFrame = (cb) => raf((t) => {
    if (t !== lastReal) { lastReal = t; w.raf += 1; if (cfg.step > 0) fake = fake === null ? t : fake + cfg.step; }
    cb(cfg.step > 0 ? fake : t);
  });
};
const state = (doScan) => {
  const w = window.__w || {};
  let scan = null;
  if (doScan && w.scan) { try { const all = w.scan(); const top = [...all].sort((a, b) => b.W * b.H - a.W * a.H).slice(0, 3).map((x) => x.n); scan = { count: all.length, bad: all.filter((x) => x.nan || x.inf || x.big).length, list: all.filter((x) => x.nan || x.inf || x.big || x.error || top.includes(x.n) || x.over) .slice(0, 14) }; } catch (e) { scan = { error: String(e).slice(0, 160) }; } }
  const c = document.querySelector('canvas#view');
  const ld = document.querySelector('#loader');
  const cs = ld ? getComputedStyle(ld) : null;
  let rest = null;
  let meter = null;
  try { rest = window.__CTB_REST ? window.__CTB_REST.report() : null; } catch (e) { rest = String(e).slice(0, 80); }
  try { meter = window.__CTB_METER ? window.__CTB_METER() : null; } catch (e) { meter = String(e).slice(0, 80); }
  return {
    now: Math.round(performance.now()),
    loader: ld ? (cs.display === 'none' || cs.visibility === 'hidden' ? 'hidden' : `shown op ${cs.opacity}`) : 'gone',
    pct: ((document.querySelector('#loader .pct') || {}).textContent || '').trim().slice(0, 8),
    canvas: c ? [c.width, c.height, Math.round(c.getBoundingClientRect().width), Math.round(c.getBoundingClientRect().height)] : null,
    blend: (w.blend || []).slice(-8), blendCalls: w.blendCalls, raf: w.raf, lost: w.lost, csp: (w.csp || []).length,
    glError: w.ctx ? w.ctx.getError() : null, ctxLost: w.ctx ? w.ctx.isContextLost() : null, rest, meter,
    note: ((document.querySelector('#note') || {}).textContent || '').trim().slice(0, 80),
    dpr: window.devicePixelRatio, coarse: matchMedia('(pointer: coarse)').matches,
    ds: JSON.stringify({ ...document.documentElement.dataset, ...document.body.dataset }).slice(0, 200),
    contexts: (w.all || []).length, scan,
  };
};

const browser = await launch(way[0], way[1]);
result.browser = browser.version();
const started = Date.now();
const budgetMs = Number(process.env.CTB_BUDGET_MS || 1700000);
try {
  for (const cs of plan.cases || []) {
    for (let load = 1; load <= (cs.loads || 1); load++) {
      if (Date.now() - started > budgetMs) { result.notes.push(`left out for time: ${cs.key} load ${load}`); continue; }
      const rec = { key: cs.key, site: cs.site, load, w: cs.w, h: cs.h, dpr: cs.dpr, touch: !!cs.touch, clock: cs.clock || 0, shots: [], log: [] };
      result.loads.push(rec);
      const ctx = await browser.newContext({
        viewport: { width: cs.w, height: cs.h }, deviceScaleFactor: cs.dpr || 1, ...(engineName === 'firefox' ? {} : { isMobile: !!cs.touch }), hasTouch: !!cs.touch,
        reducedMotion: cs.reduced ? 'reduce' : 'no-preference',
        ...(cs.touch ? { userAgent: engineName === 'webkit' ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' : 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' } : {}),
      });
      try {
        await ctx.addInitScript(init, { step: cs.clock || 0 });
        const page = await ctx.newPage();
        const add = (s) => { if (rec.log.length < 40) rec.log.push(`${((Date.now() - t0) / 1000).toFixed(1)}s ${s}`); };
        page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') add(`[${m.type()}] ${m.text().replace(/\s+/g, ' ').slice(0, 260)}`); });
        page.on('pageerror', (e) => add('[pageerror] ' + String((e && e.stack) || e).replace(/\s+/g, ' ').slice(0, 300)));
        page.on('requestfailed', (r) => add(`[requestfailed] ${r.url().slice(-90)} ${r.failure() ? r.failure().errorText : ''}`));
        page.on('response', (r) => { if (r.status() >= 400) add(`[http ${r.status()}] ${r.url().slice(-110)}`); });
        page.on('crash', () => add('[page crashed]'));
        const t0 = Date.now();
        const url = sites[cs.site] + (cs.query || '');
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 }).catch((e) => add('[goto] ' + String(e).slice(0, 200)));
        // until the preloader goes (or 150 s)
        let openAt = null;
        let fadeAt = null;
        let last = null;
        while (Date.now() - t0 < 150000) {
          last = await page.evaluate(state).catch((e) => ({ error: String(e).slice(0, 120) }));
          if (last.loader && last.loader.startsWith('shown op') && Number(last.loader.slice(9)) < 1 && fadeAt === null) fadeAt = Date.now();
          if (last.loader === 'gone' || last.loader === 'hidden') { openAt = Date.now(); break; }
          await page.waitForTimeout(60);
        }
        rec.openS = openAt === null ? null : (openAt - t0) / 1000;
        rec.fadeS = fadeAt === null ? null : (fadeAt - t0) / 1000;
        if (openAt === null) { rec.failed = 'the preloader did not go in 150 s'; openAt = Date.now(); }
        const shots = [];
        const scanMode = cs.scan === undefined ? 2 : cs.scan;
        const shoot = async (tag, at, lastOfSeries = false) => {
          const st = await page.evaluate(state, scanMode === 1 || (scanMode === 2 && lastOfSeries)).catch((e) => ({ error: String(e).slice(0, 120) }));
          const file = `${cs.key}_L${load}_${tag}.jpg`;
          const t = Date.now();
          const jpg = await page.screenshot({ path: join(outDir, 'jpg', file), type: 'jpeg', quality: Number(process.env.CTB_JPEG || 84), timeout: 60000, scale: 'css' }).catch((e) => { add('[screenshot] ' + String(e).slice(0, 160)); return null; });
          const shot = { tag, file, asked: at, s: (t - t0) / 1000, sinceOpen: (t - openAt) / 1000, shotMs: Date.now() - t, ...st };
          rec.shots.push(shot);
          if (jpg) shots.push([shot, jpg.toString('base64')]);
        };
        const afters = cs.after || [0.3, 1, 2, 4, 8];
        for (let i = 0; i < afters.length; i++) {
          const wait = openAt + afters[i] * 1000 - Date.now();
          if (wait > 0) await page.waitForTimeout(wait);
          await shoot(`a${i}`, afters[i], i === afters.length - 1);
        }
        if (cs.press !== 0) {
          const names = await page.evaluate(() => [...document.querySelectorAll('#app button')].filter((b) => b.offsetParent !== null && !b.disabled).map((b) => (b.getAttribute('aria-label') || b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 36))).catch(() => []);
          rec.buttons = names.slice(0, 60);
          const want = new RegExp(cs.pressName || 'cool white', 'i');
          let idx = names.findIndex((n) => want.test(n));
          if (idx < 0) idx = Math.min(4, names.length - 1);
          rec.pressed = idx >= 0 ? names[idx] : null;
          if (idx >= 0) {
            const btn = page.locator('#app button:visible:not([disabled])').nth(idx);
            const tPress = Date.now();
            await (cs.touch ? btn.tap({ timeout: 8000 }) : btn.click({ timeout: 8000 })).catch((e) => add('[press] ' + String(e).slice(0, 160)));
            const afterPress = cs.afterPress || [0.1, 0.5, 1.5, 4, 8];
            for (let i = 0; i < afterPress.length; i++) {
              const wait = tPress + afterPress[i] * 1000 - Date.now();
              if (wait > 0) await page.waitForTimeout(wait);
              await shoot(`c${i}`, afterPress[i], i === afterPress.length - 1);
            }
          }
        }
        if (cs.reload) {
          // the same profile again: what the page saved (the design, the marks) is there, as on a returning visit
          rec.saved = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, String(localStorage.getItem(k)).length]))).catch(() => null);
          const tR = Date.now();
          await page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 }).catch((e) => add('[reload] ' + String(e).slice(0, 200)));
          let again = null;
          while (Date.now() - tR < 150000) {
            const st = await page.evaluate(state).catch((e) => ({ error: String(e).slice(0, 120) }));
            if (st.loader === 'gone' || st.loader === 'hidden') { again = Date.now(); break; }
            await page.waitForTimeout(60);
          }
          rec.reopenS = again === null ? null : (again - tR) / 1000;
          openAt = again === null ? Date.now() : again;
          const afterReload = cs.afterReload || [0.3, 1, 2, 4, 8];
          for (let i = 0; i < afterReload.length; i++) {
            const wait = openAt + afterReload[i] * 1000 - Date.now();
            if (wait > 0) await page.waitForTimeout(wait);
            await shoot(`r${i}`, afterReload[i], i === afterReload.length - 1);
          }
        }
        rec.seconds = (Date.now() - t0) / 1000;
        try {
          const helper = await ctx.newPage();
          for (const [shot, b64] of shots) {
            shot.pic = await helper.evaluate(async (data) => {
              const img = new Image();
              img.src = 'data:image/jpeg;base64,' + data;
              await img.decode();
              const W = 240, H = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * 240));
              const c = document.createElement('canvas');
              c.width = W; c.height = H;
              const g = c.getContext('2d');
              g.drawImage(img, 0, 0, W, H);
              const d = g.getImageData(0, 0, W, H).data;
              let white = 0, dark = 0, sum = 0;
              for (let i = 0; i < d.length; i += 4) {
                const lo = Math.min(d[i], d[i + 1], d[i + 2]);
                const hi = Math.max(d[i], d[i + 1], d[i + 2]);
                if (lo >= 235) white += 1;
                if (hi <= 12) dark += 1;
                sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
              }
              const n = W * H;
              return { white: Math.round((white / n) * 10000) / 10000, dark: Math.round((dark / n) * 10000) / 10000, mean: Math.round((sum / n) * 10) / 10 };
            }, b64).catch((e) => ({ error: String(e).slice(0, 100) }));
          }
          await helper.close();
        } catch (e) { add('[measure] ' + String(e).slice(0, 160)); }
      } catch (e) {
        rec.error = String((e && e.stack) || e).slice(0, 400);
      } finally {
        await ctx.close().catch(() => {});
      }
      await save();
      console.log(`${rec.key} L${rec.load}: open ${rec.openS} s; ${rec.shots.map((s) => `${s.tag}:w${s.pic ? s.pic.white : '?'}/m${s.pic ? s.pic.mean : '?'}/n${s.rest && typeof s.rest === 'object' ? s.rest.asked : '?'}${s.rest && s.rest.make ? s.rest.make.mark[0] : '-'}/b${s.blendCalls}@${s.canvas ? s.canvas[0] : '?'}${s.scan && s.scan.bad ? '!BAD' + s.scan.bad : ''}`).join(' ')}${rec.failed ? ' FAILED ' + rec.failed : ''}${rec.error ? ' ERROR ' + rec.error.slice(0, 120) : ''}`);
    }
  }
} finally {
  await browser.close();
}
await save();
console.log(JSON.stringify({ chosen: result.chosen, renderer: (result.ways.find((w) => w.name === result.chosen) || {}).renderer, loads: result.loads.length }));
