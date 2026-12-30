// A render check of Dec 29, 2026: opens an address fresh
// (new profile, no account) in a browser that draws WebGL by the graphics card, keeps pictures from the moment the
// preloader goes, at rest, then after one press of an option, and tells how many samples a frame the page draws
// (read off the blend constant the page's renderer sets for its sample sum; nothing of the page is changed).
// env: CTB_OUT (folder), CTB_PLAN (JSON: { sites: {name: address | 'dir:<folder>'}, cases: [...] })
import { chromium, webkit, firefox } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';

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
// CTB_DEEP=1: time the page's WebGL calls and keep what stood before a lost context. CTB_FRESH=1: a new browser
// for every load. CTB_ARGS: further words for the browser, parted by spaces.
const deep = process.env.CTB_DEEP === '1';
// CTB_PRESS_MS: how long a press on a button may take before the check gives it up (8 s unless said). On a software
// driver the page can hold its thread for longer than that right after it opens.
const PRESS_MS = Number(process.env.CTB_PRESS_MS || 8000);
const fresh = process.env.CTB_FRESH === '1';
// CTB_NAMED=1 (with CTB_DEEP=1): after every linkProgram of the page, read its link status at once, so each
// program is timed alone; keeps the name the page gives each program, and the text of the slow and failed ones.
const named = process.env.CTB_NAMED === '1';
const EXTRA = (process.env.CTB_ARGS || '').split(' ').filter(Boolean);
await mkdir(join(outDir, 'jpg'), { recursive: true });

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary',
  '.ktx2': 'image/ktx2', '.exr': 'application/octet-stream', '.hdr': 'application/octet-stream',
};
const SERVERS = [];
async function serve(folders) {
  // One folder, or several parted by '+': the first that holds the file serves it.
  const dists = folders.split('+').map((d) => resolve(d));
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    for (const dist of dists) {
      try {
        let file = normalize(join(dist, path));
        if (file !== dist && !file.startsWith(dist + sep)) { res.writeHead(403).end(); return; }
        if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
        const body = await readFile(file);
        res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
        res.end(body);
        return;
      } catch { /* the next folder */ }
    }
    res.writeHead(404).end('not found');
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  // The servers of dir: cases must not hold the process open once the plan is through (they did: every dir: job
  // ran to the workflow's limit with its record already written).
  server.unref();
  SERVERS.push(server);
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
    ? engine.launch({ ...(channel ? { channel } : {}), headless: !headed, args: name === 'plain' ? [...EXTRA] : [...COMMON.filter((x) => name !== 'swiftshader' || x !== '--enable-gpu'), ...args, ...EXTRA] })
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
  window.addEventListener('webglcontextlost', (e) => {
    w.lost.push('lost@' + Math.round(performance.now()) + (e && e.statusMessage ? ':' + String(e.statusMessage).slice(0, 80) : ''));
    if (w.gl && !w.gl.atLoss) w.gl.atLoss = { at: Math.round(performance.now()), ring: w.gl.ring.slice(), notable: w.gl.notable.slice(-60) };
  }, true);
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
  // CTB_DEEP: how long each WebGL call of the page held the page, which were slow, and the last calls before the
  // browser took the drawing surface away.
  const NAMES = ['compileShader', 'linkProgram', 'getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'texStorage3D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'generateMipmap', 'renderbufferStorage', 'renderbufferStorageMultisample', 'checkFramebufferStatus', 'blitFramebuffer', 'readPixels', 'finish', 'flush', 'getError', 'getExtension', 'fenceSync', 'clientWaitSync', 'getSyncParameter', 'bufferData', 'getUniformLocation', 'getActiveUniform', 'getActiveAttrib', 'getAttribLocation', 'copyTexSubImage2D', 'getParameter', 'getUniformBlockIndex', 'getBufferSubData'];
  const QUIET = { drawArrays: 1, drawElements: 1, drawArraysInstanced: 1, drawElementsInstanced: 1, drawRangeElements: 1, clear: 1, bufferData: 1, getUniformLocation: 1, getActiveUniform: 1, getActiveAttrib: 1, getAttribLocation: 1, getParameter: 1, flush: 1, texSubImage2D: 1, blitFramebuffer: 1, getExtension: 1 };
  const deepHook = (c) => {
    const g = w.gl || (w.gl = { calls: 0, byName: {}, slow: [], ring: [], notable: [], atLoss: null, fail: [], progs: { linked: 0, compiled: 0, statusReads: 0, completionReads: 0, failed: 0, first: null, lastLink: null, firstStatus: null }, parallel: null });
    const note = (name, ms, a, r) => {
      g.calls += 1;
      const b = g.byName[name] || (g.byName[name] = [0, 0, 0]);
      b[0] += 1; b[1] += ms; if (ms > b[2]) b[2] = ms;
      const at = Math.round(performance.now());
      let extra = '';
      if (name === 'getProgramParameter') extra = a[1] === 0x8b82 ? 'LINK_STATUS=' + r : a[1] === 0x91b1 ? 'COMPLETION=' + r : a[1] === 0x8b83 ? 'VALIDATE=' + r : '0x' + Number(a[1]).toString(16);
      else if (name === 'getShaderParameter') extra = a[1] === 0x8b81 ? 'COMPILE_STATUS=' + r : a[1] === 0x91b1 ? 'COMPLETION=' + r : '0x' + Number(a[1]).toString(16);
      else if (name === 'texStorage2D' || name === 'renderbufferStorageMultisample' || name === 'renderbufferStorage' || name === 'texImage2D' || name === 'texStorage3D' || name === 'texImage3D') extra = a.slice(0, 6).map((x) => (typeof x === 'number' ? x : typeof x)).join(',');
      else if (name === 'getError' || name === 'checkFramebufferStatus') extra = String(r);
      else if (name === 'getExtension') extra = String(a[0]) + '=' + (r ? 1 : 0);
      else if (name === 'readPixels') extra = a.slice(0, 4).join(',');
      else if (name === 'getParameter') extra = '0x' + Number(a[0]).toString(16);
      if (ms >= 25) { g.slow.push([at, name, Math.round(ms), extra]); if (g.slow.length > 90) { g.slow.sort((x, y) => y[2] - x[2]); g.slow.length = 60; } }
      if (!g.atLoss) {
        const row = [at, name, Math.round(ms * 10) / 10, extra];
        g.ring.push(row); if (g.ring.length > 50) g.ring.shift();
        if (!QUIET[name] || ms >= 8) { g.notable.push(row); if (g.notable.length > 400) g.notable.splice(0, 200); }
      }
      if (name === 'compileShader') g.progs.compiled += 1;
      if (name === 'linkProgram') { g.progs.linked += 1; g.progs.lastLink = at; if (g.progs.first === null) g.progs.first = at; }
      if (name === 'getProgramParameter') {
        if (a[1] === 0x8b82) {
          g.progs.statusReads += 1; if (g.progs.firstStatus === null) g.progs.firstStatus = at;
          if (r === false) { g.progs.failed += 1; if (g.fail.length < 5) { let log = ''; try { log = String(c.getProgramInfoLog(a[0])).slice(0, 700); } catch (e) { log = 'no log: ' + e; } g.fail.push({ at, lost: c.isContextLost(), log }); } }
        } else if (a[1] === 0x91b1) g.progs.completionReads += 1;
      }
    };
    if (cfg.named) {
      const src = new WeakMap(); const parts = new WeakMap();
      g.links = []; g.kept = []; g.failedKept = 0;
      const ss = c.shaderSource.bind(c); const att = c.attachShader.bind(c); const lp = c.linkProgram.bind(c); const gp = c.getProgramParameter.bind(c);
      c.shaderSource = (sh, text) => { src.set(sh, String(text)); return ss(sh, text); };
      c.attachShader = (pr, sh) => { const l = parts.get(pr) || []; l.push(sh); parts.set(pr, l); return att(pr, sh); };
      let prev = null;
      c.linkProgram = (pr) => {
        lp(pr);
        const t = performance.now();
        let ok = null; try { ok = gp(pr, 0x8b82); } catch (e) { ok = 'threw'; }
        const ms = performance.now() - t;
        const texts = (parts.get(pr) || []).map((sh) => src.get(sh) || '');
        const pick = (re) => { for (const x of texts) { const m = re.exec(x); if (m) return m[1].trim(); } return ''; };
        const row = { n: g.links.length, at: Math.round(performance.now()), ms: Math.round(ms), ok, lost: c.isContextLost(), name: pick(/#define SHADER_NAME ([^\n]*)/), type: pick(/#define SHADER_TYPE ([^\n]*)/), len: texts.map((x) => x.length) };
        g.links.push(row);
        const failed = ok !== true;
        if (failed && g.failedKept < 2) { g.failedKept += 1; if (prev && !g.kept.some((k) => k.n === prev.n)) g.kept.push({ ...prev, why: 'before the first failed' }); g.kept.push({ n: row.n, ms: row.ms, why: 'failed', texts }); }
        else if (!failed && ms >= 1200 && g.kept.length < 8) g.kept.push({ n: row.n, ms: row.ms, why: 'slow', texts });
        prev = { n: row.n, ms: row.ms, texts };
      };
    }
    for (const name of NAMES) {
      const f = c[name];
      if (typeof f !== 'function') continue;
      c[name] = function (...a) { const t = performance.now(); const r = f.apply(c, a); note(name, performance.now() - t, a, r); return r; };
    }
    try { g.parallel = !!c.getExtension('KHR_parallel_shader_compile'); } catch (e) { g.parallel = String(e).slice(0, 60); }
  };
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, attrs) {
    const c = gc.call(this, kind, attrs);
    if (c && /webgl/.test(kind) && !w.all.some((x) => x.c === c)) {
      if (!w.ctx) { w.ctx = c; w.attrs = JSON.stringify(attrs || {}); }
      hook(c, this);
      if (cfg.deep) deepHook(c);
      // A check's own forced loss while the page still loads: the picture's context is taken away cfg.loseAtStart.ms
      // after it is made, in the first cfg.loseAtStart.times loadings of this tab (counted in the tab's store under
      // the check's own key), and given back after .back ms where that is asked.
      if (cfg.loseAtStart && this.id === 'view') {
        let n = 0;
        try { n = Number(sessionStorage.getItem('__chk_forced') || 0); } catch (e) { n = 0; }
        if (n < cfg.loseAtStart.times) {
          try { sessionStorage.setItem('__chk_forced', String(n + 1)); } catch (e) { /* no store */ }
          setTimeout(() => {
            try {
              const x = c.getExtension('WEBGL_lose_context');
              x.loseContext();
              w.forced = (w.forced || 0) + 1;
              if (cfg.loseAtStart.back > 0) setTimeout(() => { try { x.restoreContext(); } catch (e) { w.forcedErr = String(e).slice(0, 80); } }, cfg.loseAtStart.back);
            } catch (e) { w.forcedErr = String(e).slice(0, 80); }
          }, cfg.loseAtStart.ms);
        }
      }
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
    ready: document.readyState, told: !!window.__ctbTold,
    tab: (() => { try { return sessionStorage.getItem('ctb-lost'); } catch (e) { return 'x'; } })(),
    canvasShown: c ? getComputedStyle(c).visibility : null, forced: w.forced || 0, forcedErr: w.forcedErr || null,
    forcedTab: (() => { try { return sessionStorage.getItem('__chk_forced'); } catch (e) { return 'x'; } })(),
    app: !!document.querySelector('#app'),
  };
};

let browser = fresh ? null : await launch(way[0], way[1]);
if (browser) result.browser = browser.version();
// What the browser itself says of its graphics: the page chrome://gpu, its feature list and its log lines.
const gpuText = async (b) => {
  const c = await b.newContext();
  try {
    const p = await c.newPage();
    await p.goto('chrome://gpu', { timeout: 30000 });
    await p.waitForTimeout(2500);
    const t = await p.evaluate(() => {
      const iv = document.querySelector('info-view');
      const root = iv && iv.shadowRoot ? iv.shadowRoot : document.body;
      return String(root.innerText || root.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n');
    });
    return t;
  } finally { await c.close().catch(() => {}); }
};
let gpuN = 0;
const keepGpu = async (b, name) => {
  if (!deep || engineName !== 'chromium') return;
  try {
    const t = await within(gpuText(b), 45000, 'reading chrome://gpu');
    const i = t.indexOf('Log Messages');
    const text = t.length > 30000 ? `${t.slice(0, 14000)}\n[...]\n${i >= 0 ? t.slice(i, i + 16000) : t.slice(-16000)}` : t;
    gpuN += 1;
    await writeFile(join(outDir, `gpu_${String(gpuN).padStart(2, '0')}_${name}.txt`), text);
  } catch (e) { result.notes.push(`chrome://gpu not read after ${name}: ${String(e).slice(0, 160)}`); }
};
const started = Date.now();
const budgetMs = Number(process.env.CTB_BUDGET_MS || 1700000);
try {
  for (const cs of plan.cases || []) {
    for (let load = 1; load <= (cs.loads || 1); load++) {
      if (Date.now() - started > budgetMs) { result.notes.push(`left out for time: ${cs.key} load ${load}`); continue; }
      const rec = { key: cs.key, site: cs.site, load, w: cs.w, h: cs.h, dpr: cs.dpr, touch: !!cs.touch, clock: cs.clock || 0, shots: [], log: [] };
      result.loads.push(rec);
      if (fresh) { browser = await launch(way[0], way[1]); result.browser = browser.version(); }
      const ctx = await browser.newContext({
        viewport: { width: cs.w, height: cs.h }, deviceScaleFactor: cs.dpr || 1, ...(engineName === 'firefox' ? {} : { isMobile: !!cs.touch }), hasTouch: !!cs.touch,
        reducedMotion: cs.reduced ? 'reduce' : 'no-preference',
        ...(cs.touch ? { userAgent: engineName === 'webkit' ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' : 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' } : {}),
      });
      try {
        await ctx.addInitScript(init, { step: cs.clock || 0, deep, named, loseAtStart: cs.loseAtStart || null });
        const page = await ctx.newPage();
        const seen = new Map();
        const add = (s) => {
          const k = s.slice(0, 200);
          if (seen.has(k)) { seen.set(k, seen.get(k) + 1); return; }
          seen.set(k, 1);
          if (rec.log.length < (deep ? 140 : 40)) rec.log.push(`${((Date.now() - t0) / 1000).toFixed(1)}s ${s}`);
        };
        page.on('console', (m) => { if (deep || m.type() === 'error' || m.type() === 'warning') add(`[${m.type()}] ${m.text().replace(/\s+/g, ' ').slice(0, deep ? 1200 : 260)}`); });
        page.on('pageerror', (e) => add('[pageerror] ' + String((e && e.stack) || e).replace(/\s+/g, ' ').slice(0, 300)));
        page.on('requestfailed', (r) => add(`[requestfailed] ${r.url().slice(-90)} ${r.failure() ? r.failure().errorText : ''}`));
        page.on('response', (r) => { if (r.status() >= 400) add(`[http ${r.status()}] ${r.url().slice(-110)}`); });
        page.on('crash', () => add('[page crashed]'));
        // every loading of the page itself: the first, and each time the page loads itself again
        rec.navs = 0; rec.lostSeen = []; rec.levelSeen = [];
        page.on('framenavigated', (f) => { if (f === page.mainFrame()) { rec.navs += 1; add(`[loaded ${rec.navs}] ${f.url().slice(-50)}`); } });
        const note = (st) => {
          if (!st) return;
          for (const x of st.lost || []) { const k = `n${rec.navs}:${x}`; if (!rec.lostSeen.includes(k)) rec.lostSeen.push(k); }
          const mv = st.rest && typeof st.rest === 'object' ? st.rest.moving : null;
          if (mv) { const k = `n${rec.navs}:${mv.level}${mv.sharp ? '+sharp' : ''}`; if (!rec.levelSeen.includes(k)) rec.levelSeen.push(k); }
        };
        const t0 = Date.now();
        const url = sites[cs.site] + (cs.query || '');
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 }).catch((e) => add('[goto] ' + String(e).slice(0, 200)));
        // until the preloader goes (or 150 s)
        let openAt = null;
        let fadeAt = null;
        let last = null;
        const shots = [];
        const scanMode = cs.scan === undefined ? 2 : cs.scan;
        const shoot = async (tag, at, lastOfSeries = false) => {
          const st = await page.evaluate(state, scanMode === 1 || (scanMode === 2 && lastOfSeries)).catch((e) => ({ error: String(e).slice(0, 120) }));
          note(st);
          const file = `${cs.key}_L${load}_${tag}.jpg`;
          const t = Date.now();
          const jpg = await page.screenshot({ path: join(outDir, 'jpg', file), type: 'jpeg', quality: Number(process.env.CTB_JPEG || 84), timeout: 60000, scale: 'css' }).catch((e) => { add('[screenshot] ' + String(e).slice(0, 160)); return null; });
          const shot = { tag, file, asked: at, s: (t - t0) / 1000, sinceOpen: openAt === null ? null : (t - openAt) / 1000, shotMs: Date.now() - t, navs: rec.navs, ...st };
          rec.shots.push(shot);
          if (jpg) shots.push([shot, jpg.toString('base64')]);
        };
        // What the page has saved of the design (length and a short mark of the saved code) and which tiles stand
        // chosen: to tell whether a changed design is still there after the page has loaded itself again.
        const mark = () => page.evaluate(() => {
          let saved = null;
          try { const v = localStorage.getItem('christmas-tree-builder.design'); if (v !== null) { let h = 5381; for (let i = 0; i < v.length; i++) h = ((h * 33) ^ v.charCodeAt(i)) >>> 0; saved = `${v.length}:${h.toString(16)}`; } } catch (e) { saved = 'x'; }
          const on = [...document.querySelectorAll('#app button[aria-pressed="true"][data-a]')].map((b) => `${b.dataset.a}=${b.dataset.v || ''}`).slice(0, 12);
          return { saved, on, hash: location.hash.length };
        }).catch((e) => ({ error: String(e).slice(0, 100) }));
        // Waits until the page stands open (its preloader gone on a page that is not still loading) or tells its one
        // line that it did not load; with cs.watch, keeps a picture every cs.watch seconds of the wait.
        const waitOpen = async (from, limitS, tagHead) => {
          let nextShot = cs.watch ? from + cs.watch * 1000 : Infinity;
          let n = 0;
          while (Date.now() - from < limitS * 1000) {
            last = await page.evaluate(state).catch((e) => ({ error: String(e).slice(0, 120) }));
            note(last);
            if (last.loader && last.loader.startsWith('shown op') && Number(last.loader.slice(9)) < 1 && fadeAt === null) fadeAt = Date.now();
            if (last.told) return { told: Date.now() };
            if ((last.loader === 'gone' || last.loader === 'hidden') && last.ready && last.ready !== 'loading') return { open: Date.now() };
            if (Date.now() >= nextShot && n < 40) { await shoot(`${tagHead}${n}`, (Date.now() - from) / 1000); n += 1; nextShot = Date.now() + cs.watch * 1000; }
            await page.waitForTimeout(60);
          }
          return {};
        };
        const openWithin = cs.openWithin || 150;
        const first = await waitOpen(t0, openWithin, 'w');
        if (first.told) { rec.toldS = (first.told - t0) / 1000; openAt = first.told; }
        else if (first.open) openAt = first.open;
        rec.openS = first.open ? (first.open - t0) / 1000 : null;
        rec.fadeS = fadeAt === null ? null : (fadeAt - t0) / 1000;
        if (openAt === null) { rec.failed = `the preloader did not go in ${openWithin} s`; openAt = Date.now(); }
        const afters = cs.after || [0.3, 1, 2, 4, 8];
        for (let i = 0; i < afters.length; i++) {
          const wait = openAt + afters[i] * 1000 - Date.now();
          if (wait > 0) await page.waitForTimeout(wait);
          await shoot(`a${i}`, afters[i], i === afters.length - 1);
        }
        rec.markOpen = await mark();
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
            await (cs.touch ? btn.tap({ timeout: PRESS_MS }) : btn.click({ timeout: PRESS_MS })).catch((e) => add('[press] ' + String(e).slice(0, 160)));
            const afterPress = cs.afterPress || [0.1, 0.5, 1.5, 4, 8];
            for (let i = 0; i < afterPress.length; i++) {
              const wait = tPress + afterPress[i] * 1000 - Date.now();
              if (wait > 0) await page.waitForTimeout(wait);
              await shoot(`c${i}`, afterPress[i], i === afterPress.length - 1);
            }
            rec.markPress = await mark();
          }
        }
        if (cs.lose && !rec.toldS) {
          // A loss after the page stands open. 'ext': by the context's own extension, and it stays lost. 'ext-back':
          // the same, given back after cs.loseBack seconds. 'crash': the browser's graphics process is ended.
          rec.saved = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, String(localStorage.getItem(k)).length]))).catch(() => null);
          const navsBefore = rec.navs;
          const tL = Date.now();
          if (cs.lose === 'crash') {
            const p2 = await ctx.newPage();
            await p2.goto('chrome://gpucrash', { timeout: 15000 }).catch((e) => add('[gpucrash] ' + String(e).slice(0, 120)));
            await p2.close().catch(() => {});
            await page.bringToFront().catch(() => {});
            rec.loseDid = 'crash asked';
          } else {
            rec.loseDid = await page.evaluate((back) => {
              const all = (window.__w || {}).all || [];
              const hit = all.find((x) => x.canvas && x.canvas.id === 'view') || all[0];
              if (!hit) return 'no context';
              const x = hit.c.getExtension('WEBGL_lose_context');
              if (!x) return 'no extension';
              x.loseContext();
              if (back > 0) setTimeout(() => { try { x.restoreContext(); } catch (e) { /* gone */ } }, back * 1000);
              return 'lost';
            }, cs.lose === 'ext-back' ? cs.loseBack || 1 : 0).catch((e) => String(e).slice(0, 120));
          }
          const during = cs.duringLose || [0.3, 2];
          for (let i = 0; i < during.length; i++) {
            const wait = tL + during[i] * 1000 - Date.now();
            if (wait > 0) await page.waitForTimeout(wait);
            await shoot(`d${i}`, during[i]);
          }
          // until the page has loaded itself again and stands open, or tells its line
          let back = {};
          const lim = cs.reopenWithin || 150;
          while (Date.now() - tL < lim * 1000) {
            if (rec.navs > navsBefore || (last && last.told)) { back = await waitOpen(Date.now(), Math.max(5, lim - (Date.now() - tL) / 1000), 'x'); break; }
            last = await page.evaluate(state).catch((e) => ({ error: String(e).slice(0, 120) }));
            note(last);
            await page.waitForTimeout(100);
          }
          rec.reloadsAfterLoss = rec.navs - navsBefore;
          if (back.told) rec.toldS = (back.told - t0) / 1000;
          rec.reopenS = back.open ? (back.open - tL) / 1000 : null;
          if (back.open) openAt = back.open; else if (back.told) openAt = back.told;
          const afterLose = cs.afterLose || [0.3, 2, 6, 12];
          const fromL = back.open || back.told || Date.now();
          for (let i = 0; i < afterLose.length; i++) {
            const wait = fromL + afterLose[i] * 1000 - Date.now();
            if (wait > 0) await page.waitForTimeout(wait);
            await shoot(`l${i}`, afterLose[i], i === afterLose.length - 1);
          }
          rec.savedAfter = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, String(localStorage.getItem(k)).length]))).catch(() => null);
          rec.markAfterLoss = await mark();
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
        rec.repeats = [...seen].filter(([, n]) => n > 1).map(([k, n]) => `${n}x ${k.slice(0, 110)}`).slice(0, 40);
        if (deep) {
          rec.gl = await page.evaluate(() => {
            const g = (window.__w || {}).gl;
            if (!g) return null;
            const r1 = (x) => Math.round(x * 10) / 10;
            return {
              calls: g.calls, parallel: g.parallel, progs: g.progs, fail: g.fail,
              byName: Object.fromEntries(Object.entries(g.byName).sort((a, b) => b[1][1] - a[1][1]).slice(0, 24).map(([k, v]) => [k, [v[0], r1(v[1]), r1(v[2])]])),
              slow: [...g.slow].sort((a, b) => a[0] - b[0]).slice(0, 70), atLoss: g.atLoss, lastNotable: g.atLoss ? null : g.notable.slice(-25),
              links: g.links || null,
            };
          }).catch((e) => ({ error: String(e).slice(0, 160) }));
          if (named) {
            const kept = await page.evaluate(() => ((window.__w || {}).gl || {}).kept || []).catch(() => []);
            for (const k of kept) {
              for (let i = 0; i < (k.texts || []).length; i += 1) await writeFile(join(outDir, `prog_${cs.key}_L${load}_n${k.n}_${k.why.replace(/[^a-z]+/g, '-')}_${k.ms}ms_${i}.glsl`), k.texts[i]);
            }
            rec.kept = kept.map((k) => ({ n: k.n, ms: k.ms, why: k.why, len: (k.texts || []).map((x) => x.length) }));
          }
        }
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
      if (fresh) { await keepGpu(browser, `${cs.key}_L${load}`); await browser.close().catch(() => {}); browser = null; }
      await save();
      console.log(`${rec.key} L${rec.load}: lost ${JSON.stringify(((rec.shots[rec.shots.length - 1] || {}).lost) || [])}; errors ${rec.log.length}; open ${rec.openS} s; ${rec.shots.map((s) => `${s.tag}:w${s.pic ? s.pic.white : '?'}/m${s.pic ? s.pic.mean : '?'}/n${s.rest && typeof s.rest === 'object' ? s.rest.asked : '?'}${s.rest && s.rest.make ? s.rest.make.mark[0] : '-'}/b${s.blendCalls}@${s.canvas ? s.canvas[0] : '?'}${s.scan && s.scan.bad ? '!BAD' + s.scan.bad : ''}`).join(' ')}${rec.failed ? ' FAILED ' + rec.failed : ''}${rec.error ? ' ERROR ' + rec.error.slice(0, 120) : ''}`);
    }
  }
} finally {
  if (browser) { await keepGpu(browser, 'end'); await browser.close().catch(() => {}); }
}
await save();
console.log(JSON.stringify({ chosen: result.chosen, renderer: (result.ways.find((w) => w.name === result.chosen) || {}).renderer, loads: result.loads.length }));
for (const server of SERVERS) server.close();
