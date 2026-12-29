// Dec 29, 2026: which module faults. Links one shader pair in Chrome with the browser's own crash keeper left on and
// a profile folder that stays, then reads the crash record the browser wrote: the fault's code and address, the
// module that address lies in, the size of the faulting thread's stack, and which modules' addresses fill that stack.
import { chromium } from 'playwright';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const out = process.env.CTB_OUT || 'out/win_dump';
mkdirSync(out, { recursive: true });
const profile = resolve(process.env.CTB_PROFILE || 'ctbprofile');
const crashDir = resolve(process.env.CTB_CRASH_DIR || 'ctbcrash');
mkdirSync(profile, { recursive: true });
mkdirSync(crashDir, { recursive: true });
const dir = process.env.CTB_PAIRS || 'pairs2';
const name = process.env.CTB_NAME || 'z9_whole_ball';
const way = process.env.CTB_WAY || 'd3d11';
const channel = process.env.CTB_CHANNEL === 'none' ? undefined : process.env.CTB_CHANNEL || 'chrome';
const log = { at: new Date().toISOString(), name, way, profile, crashDir, steps: [], dumps: [] };
const save = () => writeFileSync(join(out, 'dump.json'), `${JSON.stringify(log, (k, v) => (typeof v === 'bigint' ? `0x${v.toString(16)}` : v), 1)}\n`);

const walk = (d, found = [], deep = 0) => {
  if (!existsSync(d) || deep > 6) return found;
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    let st; try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) walk(p, found, deep + 1);
    else if (/\.dmp$/i.test(f)) found.push({ path: p, size: st.size, at: st.mtimeMs });
  }
  return found;
};

const hex = (v) => `0x${v.toString(16)}`;
// A crash record (minidump) read by hand: no debugger needed.
export const read = (file) => {
  const b = readFileSync(file);
  if (b.length < 32 || b.readUInt32LE(0) !== 0x504d444d) return { error: 'not a crash record' };
  const count = b.readUInt32LE(8); const at = b.readUInt32LE(12);
  const streams = {};
  for (let i = 0; i < count; i += 1) { const o = at + 12 * i; streams[b.readUInt32LE(o)] = { size: b.readUInt32LE(o + 4), rva: b.readUInt32LE(o + 8) }; }
  const u64 = (o) => b.readBigUInt64LE(o);
  const text = (rva) => { const len = b.readUInt32LE(rva); return b.subarray(rva + 4, rva + 4 + len).toString('utf16le'); };
  const mods = [];
  if (streams[4]) {
    const o = streams[4].rva; const n = b.readUInt32LE(o);
    for (let i = 0; i < n; i += 1) {
      const m = o + 4 + 108 * i;
      const ms = b.readUInt32LE(m + 32); const ls = b.readUInt32LE(m + 36);
      mods.push({ base: u64(m), size: BigInt(b.readUInt32LE(m + 8)), name: text(b.readUInt32LE(m + 20)).split('\\').pop(), version: `${ms >>> 16}.${ms & 0xffff}.${ls >>> 16}.${ls & 0xffff}` });
    }
  }
  mods.sort((x, y) => (x.base < y.base ? -1 : 1));
  const inMod = (v) => {
    let lo = 0; let hi = mods.length - 1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; const m = mods[mid]; if (v < m.base) hi = mid - 1; else if (v >= m.base + m.size) lo = mid + 1; else return m; }
    return null;
  };
  const where = (v) => { const m = inMod(v); return m ? `${m.name}+${hex(v - m.base)}` : hex(v); };
  const names = {};
  if (streams[24]) {
    const o = streams[24].rva; const n = b.readUInt32LE(o);
    for (let i = 0; i < n; i += 1) { const e = o + 4 + 12 * i; try { names[b.readUInt32LE(e)] = text(Number(u64(e + 4))); } catch { /* a name that cannot be read */ } }
  }
  const threads = [];
  if (streams[3]) {
    const o = streams[3].rva; const n = b.readUInt32LE(o);
    for (let i = 0; i < n; i += 1) { const t = o + 4 + 48 * i; threads.push({ id: b.readUInt32LE(t), stackAt: u64(t + 24), stackSize: b.readUInt32LE(t + 32), stackRva: b.readUInt32LE(t + 36), name: names[b.readUInt32LE(t)] || '' }); }
  }
  const got = { file, bytes: b.length, modules: mods.length, threads: threads.length };
  if (!streams[6]) return { ...got, error: 'no fault in the record' };
  const e = streams[6].rva;
  const threadId = b.readUInt32LE(e);
  const code = b.readUInt32LE(e + 8);
  const address = u64(e + 24);
  const ctxRva = b.readUInt32LE(e + 164);
  const rsp = u64(ctxRva + 0x98); const rip = u64(ctxRva + 0xf8);
  const thread = threads.find((t) => t.id === threadId);
  Object.assign(got, { code: hex(code), stackOverflow: code === 0xc00000fd, address: where(address), rip: where(rip), rsp: hex(rsp), threadId, threadName: thread?.name || '' });
  got.versions = Object.fromEntries(mods.filter((m) => /d3dcompiler|chrome\.dll|chrome\.exe|d3d11\.dll|d3d10warp|libglesv2|libegl|dxgi/i.test(m.name)).map((m) => [m.name, m.version]));
  if (thread && thread.stackSize > 0) {
    const byMod = new Map(); const byPlace = new Map(); const order = [];
    for (let o = 0; o + 8 <= thread.stackSize; o += 8) {
      const v = u64(thread.stackRva + o); const m = inMod(v);
      if (!m) continue;
      byMod.set(m.name, (byMod.get(m.name) || 0) + 1);
      const key = `${m.name}+${hex(v - m.base)}`;
      byPlace.set(key, (byPlace.get(key) || 0) + 1);
      order.push(key);
    }
    const top = (map, n) => [...map.entries()].sort((x, y) => y[1] - x[1]).slice(0, n);
    Object.assign(got, {
      stackBytes: thread.stackSize,
      stackMiB: Math.round((thread.stackSize / 1048576) * 100) / 100,
      stackFrom: hex(thread.stackAt),
      addressesInStack: order.length,
      byModule: top(byMod, 10),
      byPlace: top(byPlace, 40),
      innermost: order.slice(0, 60),
      outermost: order.slice(-70),
    });
    // The addresses a debugger should name: the fault and the places met most often.
    got.toName = [address, rip].map(hex).concat(top(byPlace, 16).map(([k]) => { const [mn, off] = k.split('+'); const m = mods.find((x) => x.name === mn); return hex(m.base + BigInt(off)); }));
  }
  got.otherThreads = threads.filter((t) => t.id !== threadId).map((t) => `${t.name || t.id}:${Math.round(t.stackSize / 1024)}k`).slice(0, 40);
  return got;
};

const page1 = async (ctx) => {
  const page = await ctx.newPage();
  await page.goto('about:blank');
  const vs = readFileSync(join(dir, `${name}_vs.glsl`), 'utf8');
  const fs = readFileSync(join(dir, `${name}_fs.glsl`), 'utf8');
  return page.evaluate(async ({ vs, fs }) => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; document.body.appendChild(c);
    const gl = c.getContext('webgl2', { alpha: false, powerPreference: 'high-performance' });
    if (!gl) return { gl: false };
    const t0 = performance.now(); let lostAt = null;
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lostAt = Math.round(performance.now() - t0); });
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const sh = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
    const a = sh(gl.VERTEX_SHADER, vs); const b = sh(gl.FRAGMENT_SHADER, fs);
    const p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    const ok = gl.getProgramParameter(p, gl.LINK_STATUS);
    await new Promise((r) => setTimeout(r, 1500));
    return { gl: true, renderer, ok, lost: gl.isContextLost(), lostAt, ms: Math.round(performance.now() - t0) };
  }, { vs, fs });
};

if (process.argv[2] === 'read') {
  for (const f of process.argv.slice(3)) console.log(JSON.stringify(read(f), (k, v) => (typeof v === 'bigint' ? hex(v) : v), 1));
} else {
  let ctx = null;
  try {
    ctx = await chromium.launchPersistentContext(profile, {
      ...(channel ? { channel } : {}),
      headless: true,
      ignoreDefaultArgs: ['--disable-breakpad'],
      env: { ...process.env, BREAKPAD_DUMP_LOCATION: crashDir },
      args: ['--ignore-gpu-blocklist', '--enable-gpu', `--use-angle=${way}`, '--enable-crash-reporter', `--crash-dumps-dir=${crashDir}`],
    });
    log.browser = ctx.browser()?.version() || '';
    for (let round = 1; round <= 2; round += 1) {
      const got = await Promise.race([page1(ctx), new Promise((r) => setTimeout(() => r({ timeout: true }), 120000))]);
      log.steps.push({ round, ...got });
      console.log(JSON.stringify({ round, ...got }));
      save();
      await new Promise((r) => setTimeout(r, 7000));
      if (walk(crashDir).length + walk(profile).length > 0) break;
    }
  } catch (e) { log.error = String(e).slice(0, 400); console.log(log.error); }
  await ctx?.close().catch(() => {});
  await new Promise((r) => setTimeout(r, 3000));
  const roots = [crashDir, profile, process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'User Data', 'Crashpad') : '', 'C:\\ctbdumps'].filter(Boolean);
  const found = roots.flatMap((r) => walk(r)).sort((x, y) => x.at - y.at);
  log.found = found.map((f) => ({ path: f.path, size: f.size }));
  let n = 0; const cmds = [];
  for (const f of found.slice(0, 3)) {
    n += 1;
    const kept = join(out, `crash_${n}.dmp`);
    try { if (f.size < 80 * 1048576) copyFileSync(f.path, kept); } catch (e) { log.copyError = String(e).slice(0, 200); }
    let got; try { got = read(f.path); } catch (e) { got = { file: f.path, error: String(e).slice(0, 300) }; }
    log.dumps.push(got);
    if (got.toName) cmds.push({ dump: f.path, text: ['.ecxr', 'kc 0n90', '.echo ---- named', ...got.toName.map((a) => `ln ${a}`), '.echo ---- modules', 'lm', 'q'].join('\n') });
    const { innermost, outermost, byPlace, otherThreads, toName, ...short } = got;
    console.log(JSON.stringify(short, (k, v) => (typeof v === 'bigint' ? hex(v) : v)));
    if (byPlace) console.log('met most often:', byPlace.slice(0, 16).map(([k, c]) => `${k} x${c}`).join(' | '));
    if (innermost) console.log('innermost:', innermost.slice(0, 24).join(' < '));
    if (outermost) console.log('outermost:', outermost.slice(-24).join(' < '));
  }
  cmds.forEach((c, i) => { writeFileSync(join(out, `cdb_${i + 1}.txt`), `${c.text}\n`); writeFileSync(join(out, `cdb_${i + 1}_dump.txt`), c.dump); });
  save();
  console.log(`${found.length} crash record(s)`);
}
