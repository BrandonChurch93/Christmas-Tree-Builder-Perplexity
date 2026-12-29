// Dec 29, 2026. Links one pair of shader texts, and named variants of its fragment text, each on a blank page,
// and keeps for each: how long the compile and the link took, whether they passed, and whether the WebGL context
// was lost. A browser is kept until a context is lost, then a fresh one is started. It changes nothing anywhere.
import { chromium } from 'playwright';
import { readFileSync as readRaw, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

// A text is read with plain line ends, whatever the checkout made of them.
const readFileSync = (file, enc) => readRaw(file, enc).replace(/\r\n/g, '\n');

const out = process.env.CTB_OUT || 'out/bisect';
mkdirSync(out, { recursive: true });
const way = process.env.CTB_WAY || 'd3d11';
const channel = process.env.CTB_CHANNEL === 'none' ? undefined : process.env.CTB_CHANNEL || 'chrome';
const EXTRA = (process.env.CTB_ARGS || '').split(' ').filter(Boolean);
const only = (process.env.CTB_ONLY || '').split(',').filter(Boolean);
const group = process.env.CTB_GROUP || '';
const compileOnly = process.env.CTB_COMPILE_ONLY === '1';
const keepHlsl = (process.env.CTB_HLSL || 'asis,split_metal').split(',');
const dir = process.env.CTB_TEXTS || 'texts';
const vsBall = readFileSync(join(dir, 'ball_vs.glsl'), 'utf8');
const vsHook = readFileSync(join(dir, 'hook_vs.glsl'), 'utf8');
const fs0 = readFileSync(join(dir, 'ball_fs.glsl'), 'utf8');

const R = (from, to, all = false) => (t) => {
  if (!t.includes(from)) throw new Error(`missing: ${from.slice(0, 70)}`);
  return all ? t.split(from).join(to) : t.replace(from, to);
};
const pipe = (...f) => (t) => f.reduce((x, g) => g(x), t);
const C1 = 'if (vWhat.x < 0.5 && vWhat.z > 1.5 && vWhat.z < 2.5) {';
const C2 = '} else if (vWhat.x < 0.5 && vWhat.z > 0.5 && vWhat.z < 1.5) {';
const C3 = '} else if (vWhat.x < 0.5) {';
const no1 = R(C1, 'if (false) {');
const no2 = R(C2, '} else if (false) {');
const no3 = R(C3, '} else if (false) {');
const stub = (t) => `${t.slice(0, t.indexOf('void main() {'))}void main() {\n  gl_FragColor = vec4(vLacquer, 1.0);\n}\n`;
const head = (lines) => R('precision highp float;', `precision highp float;\n${lines}`);
const nograd = pipe(R('texture(tBulbFar, uvw)', 'textureLod(tBulbFar, uvw, 0.0)'), head('#define fwidth(x) (0.001 * abs(x))\n#define dFdx(x) (0.001 * (x))\n#define dFdy(x) (0.001 * (x))'));
const room1 = R('for (int i = 0; i < 8; i += 1) {', 'for (int i = 0; i < 1; i += 1) {');
const wide1 = R('for (int i = 0; i < 6; i += 1) {', 'for (int i = 0; i < 1; i += 1) {');
const bulbs1 = R('for (int j = 0; j < 16; j += 1) {', 'for (int j = 0; j < 1; j += 1) {', true);
const noOld = R('bool old = vWhat.z > 2.5;', 'bool old = false;');
const uni = pipe(
  head('uniform int uN8;\nuniform int uN6;\nuniform int uN16;'),
  R('for (int i = 0; i < 8; i += 1) {', 'for (int i = 0; i < uN8; i += 1) {'),
  R('for (int i = 0; i < 6; i += 1) {', 'for (int i = 0; i < uN6; i += 1) {'),
  R('for (int j = 0; j < 16; j += 1) {', 'for (int j = 0; j < uN16; j += 1) {', true),
);

// The body of a named function replaced by a return of zeros of its type (its out arguments left unset).
const stubFn = (...names) => (t) => names.reduce((x, name) => {
  const m = new RegExp(`^(float|vec2|vec3|vec4|int|void) ${name}\\(([^)]*)\\) \\{$`, 'm').exec(x);
  if (!m) throw new Error(`missing function: ${name}`);
  let i = m.index + m[0].length; let deep = 1;
  while (deep > 0) { const c = x[i]; if (c === '{') deep += 1; else if (c === '}') deep -= 1; i += 1; }
  const zero = { float: '0.0', vec2: 'vec2(0.0)', vec3: 'vec3(0.0)', vec4: 'vec4(0.0)', int: '0' }[m[1]];
  return `${x.slice(0, m.index)}${m[0]}\n  ${zero ? `return ${zero};` : ''}\n}${x.slice(i)}`;
}, t);
const vary = pipe(
  R('for (int i = 0; i < 8; i += 1) {', 'for (int i = 0; i < min(8, 8 + int(vId)); i += 1) {'),
  R('for (int i = 0; i < 6; i += 1) {', 'for (int i = 0; i < min(6, 6 + int(vId)); i += 1) {'),
  R('for (int j = 0; j < 16; j += 1) {', 'for (int j = 0; j < min(16, 16 + int(vId)); j += 1) {', true),
);
const uniAll = pipe(
  uni,
  head('uniform int uN1;\nuniform int uN4;'),
  R('for (int j = -1; j <= 1; j += 1) {', 'for (int j = -1; j <= uN1; j += 1) {', true),
  R('for (int i = -1; i <= 1; i += 1) {', 'for (int i = -1; i <= uN1; i += 1) {', true),
  R('for (int k = -1; k <= 1; k += 1) {', 'for (int k = -1; k <= uN1; k += 1) {', true),
  R('for (int k = 0; k < 4; k += 1) {', 'for (int k = 0; k < uN4; k += 1) {', true),
);
const GROUPS = {
  a: ['asis', 'stub_main', 'split_metal', 'split_glitter', 'split_satin', 'split_glass', 'split_glass_no_old', 'only_glitter', 'only_satin', 'only_glass', 'no_old', 'hook_vertex_asis', 'hook_vertex_metal'],
  b: ['stub_room', 'stub_cloud', 'stub_flake', 'stub_wideRoom', 'stub_wideBulbs', 'stub_bulbs', 'stub_fallsOn', 'stub_speck', 'stub_dusts', 'stub_bulbsAt', 'stub_scratch', 'stub_pitAt', 'stub_room_cloud', 'stub_lights'],
  c: ['uniform_bounds', 'uniform_all', 'varying_bounds', 'no_gradients', 'uniform_bounds_no_gradients', 'room_loop_1', 'wide_loop_1', 'room_1_wide_1', 'bulbs_loop_1', 'all_loops_short', 'no_discard', 'pragma_optimize_off'],
};
const VARIANTS = [
  ['asis', (t) => t],
  ['stub_main', stub],
  ['only_glitter', R(C1, 'if (true) {')],
  ['only_satin', pipe(no1, R(C2, '} else if (true) {'))],
  ['only_glass', pipe(no1, no2, R(C3, '} else if (true) {'))],
  ['only_glass_no_old', pipe(no1, no2, R(C3, '} else if (true) {'), noOld)],
  ['split_metal', pipe(no1, no2, no3)],
  ['split_glitter', pipe(no2, no3)],
  ['split_satin', pipe(no1, no3)],
  ['split_glass', pipe(no1, no2)],
  ['split_glass_no_old', pipe(no1, no2, noOld)],
  ['stub_room', stubFn('room')],
  ['stub_cloud', stubFn('cloud')],
  ['stub_flake', stubFn('flake')],
  ['stub_wideRoom', stubFn('wideRoom')],
  ['stub_wideBulbs', stubFn('wideBulbs')],
  ['stub_bulbs', stubFn('bulbs')],
  ['stub_fallsOn', stubFn('fallsOn')],
  ['stub_speck', stubFn('speck')],
  ['stub_dusts', stubFn('dustSpecks', 'dustHairs')],
  ['stub_bulbsAt', stubFn('bulbsAt', 'bulbGlowAt')],
  ['stub_scratch', stubFn('scratches', 'scuffLines')],
  ['stub_pitAt', stubFn('pitAt')],
  ['stub_room_cloud', stubFn('room', 'cloud')],
  ['stub_lights', stubFn('bulbs', 'wideBulbs', 'bulbsAt', 'bulbGlowAt', 'bulbFarAt')],
  ['uniform_all', uniAll],
  ['varying_bounds', vary],
  ['hook_vertex_metal', pipe(no1, no2, no3), vsHook],
  ['no_old', noOld],
  ['no_gradients', nograd],
  ['room_loop_1', room1],
  ['wide_loop_1', wide1],
  ['room_1_wide_1', pipe(room1, wide1)],
  ['bulbs_loop_1', bulbs1],
  ['all_loops_short', pipe(room1, wide1, bulbs1)],
  ['uniform_bounds', uni],
  ['uniform_bounds_no_gradients', pipe(uni, nograd)],
  ['no_discard', R('if (d < 0.0 && high < 0.7 * uTabs.w && gap > 1.5 * px) discard;', '')],
  ['pragma_optimize_off', R('#version 300 es\n', '#version 300 es\n#pragma optimize(off)\n')],
  ['hook_vertex_asis', (t) => t, vsHook],
];

const link = (page, vs, fs, opt) => page.evaluate(async ({ vs, fs, opt }) => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; document.body.appendChild(c);
  const gl = c.getContext('webgl2', { alpha: false, powerPreference: 'high-performance' });
  if (!gl) return { gl: false };
  const t0 = performance.now(); let lostAt = null;
  c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lostAt = Math.round(performance.now() - t0); });
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  const sh = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
  const a = sh(gl.VERTEX_SHADER, vs); const b = sh(gl.FRAGMENT_SHADER, fs);
  const tc = performance.now();
  const okV = gl.getShaderParameter(a, gl.COMPILE_STATUS); const okF = gl.getShaderParameter(b, gl.COMPILE_STATUS);
  const compileMs = Math.round(performance.now() - tc);
  const logF = okF ? '' : (gl.getShaderInfoLog(b) || '').slice(0, 500);
  const logV = okV ? '' : (gl.getShaderInfoLog(a) || '').slice(0, 300);
  let hlslText = null;
  let hlsl = null;
  try { const x = gl.getExtension('WEBGL_debug_shaders'); if (x) { const s = x.getTranslatedShaderSource(b) || ''; hlsl = s.length; if (opt.keep) hlslText = s; } } catch (e) { hlsl = String(e).slice(0, 80); }
  if (opt.compileOnly) return { gl: true, renderer, okV, okF, compileMs, logF, logV, hlsl, hlslText, lost: gl.isContextLost(), lostAt };
  const p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
  const tl = performance.now();
  const ok = gl.getProgramParameter(p, gl.LINK_STATUS);
  const linkMs = Math.round(performance.now() - tl);
  const log = ok ? '' : (gl.getProgramInfoLog(p) || '').slice(0, 500);
  // One draw of a single point, so a compile the browser leaves to the first draw is counted too.
  let drawMs = null; let drawErr = null;
  if (ok && !gl.isContextLost()) {
    const td = performance.now();
    gl.useProgram(p); gl.drawArrays(gl.POINTS, 0, 1); gl.finish();
    const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    drawMs = Math.round(performance.now() - td); drawErr = gl.getError();
  }
  await new Promise((r) => setTimeout(r, 700));
  return { gl: true, renderer, okV, okF, compileMs, ok, linkMs, drawMs, drawErr, log, logF, logV, hlsl, hlslText, lost: gl.isContextLost(), lostAt };
}, { vs, fs, opt });

const ARGS = ['--ignore-gpu-blocklist', '--enable-gpu', `--use-angle=${way}`, ...EXTRA];
const start = (more = []) => chromium.launch({ ...(channel ? { channel } : {}), headless: true, args: [...ARGS, ...more] });
const within = (promise, ms, what) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error(`${what} did not end in ${ms} ms`)), ms))]);
const result = { at: new Date().toISOString(), way, channel: channel || null, platform: process.platform, args: ARGS, rows: [] };
const save = () => writeFileSync(join(out, 'bisect.json'), `${JSON.stringify(result, null, 1)}\n`);
let browser = null;
const one = async (name, fs, vs, more) => {
  const row = { name, len: [vs.length, fs.length] };
  const t = Date.now();
  try {
    if (!browser || more) { if (browser) await browser.close().catch(() => {}); browser = await start(more || []); result.browser = browser.version(); }
    const page = await browser.newPage();
    const plain = name.split('#')[0];
    const got = await within(link(page, vs, fs, { compileOnly, keep: keepHlsl.includes('all') || keepHlsl.includes(plain) }), 150000, name);
    if (got.hlslText) writeFileSync(join(out, `hlsl_${plain}.txt`), got.hlslText);
    delete got.hlslText;
    Object.assign(row, got);
    await page.close().catch(() => {});
  } catch (e) { row.error = String(e).slice(0, 300); }
  row.wallMs = Date.now() - t;
  if (row.lost || row.error || row.gl === false || more) { await browser?.close().catch(() => {}); browser = null; }
  result.rows.push(row); save();
  console.log(JSON.stringify({ name: row.name, okF: row.okF, ok: row.ok, lost: row.lost, compileMs: row.compileMs, linkMs: row.linkMs, drawMs: row.drawMs, lostAt: row.lostAt, hlsl: row.hlsl, error: row.error, log: (row.log || row.logF || row.logV || '').slice(0, 200) }));
};
// CTB_PAIRS: a folder of texts named <name>_vs.glsl and <name>_fs.glsl. Each pair is linked alone, CTB_REPEAT times
// (2 where not said), and nothing else is run. CTB_ONLY then names pairs.
const pairsDir = process.env.CTB_PAIRS || '';
if (pairsDir) {
  const names = readdirSync(pairsDir).filter((f) => f.endsWith('_fs.glsl')).map((f) => f.slice(0, -8)).sort();
  const repeat = Number(process.env.CTB_REPEAT || 2);
  const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
  result.pairs = [];
  for (let r = 1; r <= repeat; r += 1) {
    for (const name of names) {
      if (only.length && !only.includes(name)) continue;
      const fs = readFileSync(join(pairsDir, `${name}_fs.glsl`), 'utf8');
      const vs = readFileSync(join(pairsDir, `${name}_vs.glsl`), 'utf8');
      if (r === 1) result.pairs.push({ name, vs: [Buffer.byteLength(vs), sha(vs)], fs: [Buffer.byteLength(fs), sha(fs)] });
      await one(`${name}#${r}`, fs, vs);
    }
  }
}
const extra = !pairsDir && existsSync(join(dir, 'variants.mjs')) ? (await import(pathToFileURL(resolve(dir, 'variants.mjs')).href)).default({ R, pipe, head, fs0, vsBall, vsHook, C1, C2, C3 }) : [];
for (const [name, f, vs] of pairsDir ? [] : [...VARIANTS, ...extra]) {
  if (only.length && !only.includes(name)) continue;
  if (group && !(GROUPS[group] || []).includes(name)) continue;
  let fs;
  try { fs = f(fs0); } catch (e) { result.rows.push({ name, error: String(e).slice(0, 200) }); save(); console.log(name, String(e).slice(0, 200)); continue; }
  if (process.env.CTB_KEEP === '1') writeFileSync(join(out, `variant_${name}.glsl`), fs);
  await one(name, fs, vs || vsBall);
}
// Last: the text as it is with the browser's own crash reporter off, so the system keeps a record of the fault.
if (process.env.CTB_DUMP === '1') {
  await one('asis_reporter_off', fs0, vsBall, ['--disable-breakpad']);
  await one('asis_reporter_off_open', fs0, vsBall, ['--disable-breakpad', '--disable-gpu-sandbox']);
}
await browser?.close().catch(() => {});
save();
