/**
 * Can the three buttons over a chosen ornament be pressed, wherever on the tree the ornament hangs?
 *
 *   node tools/ui-marker-reach.mjs [--size desktop|phone|tablet] [--step <px>] [--out <file>]
 *
 * The built page (dist/, or the copy CTB_DIST names) is opened at each size of the visitor's pass, on the Ornaments
 * step. One ornament is hung by a press near the middle of the tree, and the page's own bar over it is measured: how
 * far each of its buttons sits from the ring. Then every hang point a press can reach is taken in turn: where the
 * page says it is (place), where its ring would lie, where each button would lie. A button counts as out of reach
 * when its middle is outside the window or under a control that lies above the bar (the corner controls, the panel).
 * Last, the worst point is pressed for real and the page's own bar is read there, to hold the reckoning to the page.
 *
 * On a layout with a sheet the reading is made twice, with the sheet as the page brings it and after a press on its
 * handle. Exit 0 every button can be pressed at every point, 1 one cannot, 2 the reading could not be made.
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { root } from './lib/load-ts.mjs';
import { distRevision, serveDist } from './lib/browser.mjs';
import { sizesOf } from './ui-pass-route.mjs';

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? null : args[i + 1]; };
const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8'));
const sizes = sizesOf(config.screens);
const names = opt('size') ? [opt('size')] : Object.keys(sizes);
for (const n of names) if (!sizes[n]) { console.error(`marker reach: no size "${n}"; one of ${Object.keys(sizes).join(', ')}`); process.exit(2); }
const grid = Number(opt('step') ?? 6);
const outFile = opt('out') ?? join(root, 'out/work/marker-reach.json');
const stepName = config.catalogue?.steps?.find((s) => /^ornament/i.test(s)) ?? 'Ornaments';
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

const site = await serveDist();
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
const result = { build: distRevision(), grid, sizes: [] };
let bad = 0;
let failed = null;

/** Waits until the page says the same places twice in a row: the camera has come to rest. */
async function rest(page) {
  let last = '';
  for (let i = 0; i < 60; i++) {
    const now = await page.evaluate(() => [0, 40, 120, 200, 300].map((at) => { const p = window.__CTB?.place?.(at); return p ? `${p.x.toFixed(1)},${p.y.toFixed(1)}` : '-'; }).join(' '));
    if (now === last && !now.startsWith('- - -')) return true;
    last = now;
    await sleep(400);
  }
  return false;
}

/** The page's own ring and bar as drawn now, or null when no ornament is chosen. */
const drawn = (page) => page.evaluate(() => {
  const m = document.getElementById('marker');
  const ring = m?.querySelector('.ring')?.getBoundingClientRect();
  const buttons = [...(m?.querySelectorAll('.mk-bar button') ?? [])];
  if (!m || m.hidden || !ring || ring.width === 0 || buttons.length === 0) return null;
  return {
    ring: { x: ring.left + ring.width / 2, top: ring.top, r: ring.width / 2 },
    buttons: buttons.map((b) => {
      const r = b.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const top = document.elementFromPoint(x, y);
      return { name: b.getAttribute('aria-label') ?? b.textContent.trim(), x, y, pressable: !!top && (top === b || b.contains(top)), over: top ? ((c) => `${c.tagName.toLowerCase()}${c.id ? `#${c.id}` : ''}`)(top.closest('.hud > *, #panel, #toast') ?? top) : 'nothing' };
    }),
  };
});

/** Every hang point a press can reach, with where its ring and its three buttons would lie. */
const reckon = (page, offsets, step) => page.evaluate(([offs, by]) => {
  const api = window.__CTB;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const W = window.innerWidth, H = window.innerHeight;
  const cover = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return 'outside the window';
    const top = document.elementFromPoint(x, y);
    const c = top?.closest('.hud > *, #panel, #toast');
    return c ? `under ${c.id ? `#${c.id}` : c.className.split(' ')[0]}` : null;
  };
  const seen = new Map();
  for (let y = by / 2; y < H; y += by) {
    for (let x = by / 2; x < W; x += by) {
      const over = document.elementFromPoint(x, y);
      if (!over || over.closest('button, input, a, #panel, .hud, #marker, #toast')) continue;
      const at = api.pick(x, y);
      if (at !== null && at !== undefined && !seen.has(at)) seen.set(at, { x, y });
    }
  }
  const points = [];
  for (const [at, pressed] of seen) {
    const p = api.place(at);
    if (!p) continue;
    const r = Math.max(p.r * 1.4, 0.7 * rem);
    const buttons = offs.map((o) => ({ name: o.name, x: p.x + o.dx, y: p.y - r + o.dy }));
    const blocked = buttons.map((b) => ({ name: b.name, x: Math.round(b.x), y: Math.round(b.y), why: cover(b.x, b.y) })).filter((b) => b.why);
    points.push({ at, x: Math.round(p.x), y: Math.round(p.y), r: Number(r.toFixed(1)), pressed, blocked });
  }
  return { rem, window: [W, H], points };
}, [offsets, step]);

async function readSize(size) {
  const said = { size: size.name, window: [size.width, size.height], touch: size.touch, level: size.level, readings: [] };
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1, hasTouch: size.touch });
  const page = await context.newPage();
  const tap = async (x, y) => { if (size.touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await sleep(900); };
  try {
    await page.goto(`${site.url}?mode=live&level=${size.level}`, { waitUntil: 'commit', timeout: 170000 });
    await page.waitForFunction(() => !!window.__CTB && !document.querySelector('#app > #loader') && document.getElementById('app')?.dataset.state !== 'loading', null, { timeout: 170000, polling: 500 });
    const rail = page.locator('#rail').getByRole('button', { name: stepName, exact: true });
    await rail.first().evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }));
    const rb = await rail.first().boundingBox();
    await tap(rb.x + rb.width / 2, rb.y + rb.height / 2);
    if (!(await rest(page))) throw new Error('the camera did not come to rest in 24 s');
    const layout = await page.evaluate(() => ({ layout: document.getElementById('app')?.dataset.layout ?? null, sheet: document.getElementById('app')?.dataset.sheet ?? null }));
    said.layout = layout.layout;

    // One ornament by a press near the middle of the tree: the page draws its own bar, and the bar is measured.
    const first = await reckon(page, [], grid);
    const box = await page.evaluate(() => window.__CTB.treeBox());
    const cx = (Math.max(0, box.left) + Math.min(size.width, box.right)) / 2, cy = (Math.max(0, box.top) + Math.min(size.height, box.bottom)) / 2;
    const far = (p) => (p.pressed.x - cx) * (p.pressed.x - cx) + (p.pressed.y - cy) * (p.pressed.y - cy);
    const mid = [...first.points].sort((a, b) => far(a) - far(b))[0];
    if (!mid) throw new Error('no hang point can be reached by a press');
    await tap(mid.pressed.x, mid.pressed.y);
    const own = await drawn(page);
    if (!own) throw new Error(`a press at ${mid.pressed.x}, ${mid.pressed.y} brought no bar`);
    const offsets = own.buttons.map((b) => ({ name: b.name, dx: b.x - own.ring.x, dy: b.y - own.ring.top }));
    said.bar = { measuredAt: [Math.round(own.ring.x), Math.round(own.ring.top + own.ring.r)], ringRadius: own.ring.r, buttons: offsets.map((o) => ({ name: o.name, dx: Number(o.dx.toFixed(1)), dy: Number(o.dy.toFixed(1)) })) };

    const states = [layout.sheet];
    if (layout.sheet && (await page.locator('#grab').isVisible().catch(() => false))) states.push(layout.sheet === 'up' ? 'down' : 'up');
    for (const [i, sheet] of states.entries()) {
      if (i > 0) {
        const g = await page.locator('#grab').boundingBox();
        await tap(g.x + g.width / 2, g.y + g.height / 2);
        if (!(await rest(page))) throw new Error('the camera did not come to rest after the sheet moved');
      }
      const now = await page.evaluate(() => document.getElementById('app')?.dataset.sheet ?? null);
      const r = await reckon(page, offsets, grid);
      const blocked = r.points.filter((p) => p.blocked.length > 0);
      const reading = { sheet: now, asked: sheet, reached: r.points.length, blocked: blocked.length, points: blocked };
      // The worst point pressed for real: the page's own bar against the reckoning.
      const worst = [...blocked].sort((a, b) => b.blocked.length - a.blocked.length || a.y - b.y)[0];
      if (worst) {
        await tap(worst.pressed.x, worst.pressed.y);
        const real = await drawn(page);
        reading.proof = real
          ? { at: worst.at, pressed: worst.pressed, buttons: real.buttons.map((b) => ({ name: b.name, x: Math.round(b.x), y: Math.round(b.y), pressable: b.pressable, over: b.over })), reckoned: worst.blocked }
          : { at: worst.at, pressed: worst.pressed, note: 'the press brought no bar' };
      }
      said.readings.push(reading);
      bad += blocked.length;
    }
  } finally {
    await context.close();
  }
  return said;
}

try {
  for (const n of names) {
    const t = Date.now();
    const s = await readSize(sizes[n]);
    s.seconds = Number(((Date.now() - t) / 1000).toFixed(1));
    result.sizes.push(s);
    for (const r of s.readings) {
      const by = new Map();
      for (const p of r.points) for (const b of p.blocked) by.set(`${b.name} ${b.why}`, (by.get(`${b.name} ${b.why}`) ?? 0) + 1);
      console.log(`${s.size} ${s.window.join(' by ')}, layout ${s.layout}${s.layout === 'sheet' && r.sheet ? `, sheet ${r.sheet}` : ''}: ${r.reached} hang points reached by a press, ${r.blocked} with a button out of reach${by.size ? `: ${[...by].map(([k, v]) => `${k} ${v}`).join('; ')}` : ''}`);
      if (r.proof) console.log(`  pressed for real at ${r.proof.pressed.x}, ${r.proof.pressed.y} (hang point ${r.proof.at}): ${r.proof.buttons ? r.proof.buttons.map((b) => `${b.name} at ${b.x}, ${b.y} ${b.pressable ? 'can be pressed' : `lies under ${b.over}`}`).join('; ') : r.proof.note}`);
    }
    console.log(`  ${s.seconds} s`);
  }
} catch (err) {
  failed = err;
}
await browser.close();
await site.close();
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `${JSON.stringify(result, null, 1)}\n`);
if (failed) { console.error(`marker reach: the reading could not be made: ${failed.message}`); process.exit(2); }
console.log(`marker reach: ${bad === 0 ? 'every button can be pressed at every point read' : `${bad} readings of a hang point with a button out of reach`}; the record ${outFile}`);
process.exit(bad === 0 ? 0 : 1);
