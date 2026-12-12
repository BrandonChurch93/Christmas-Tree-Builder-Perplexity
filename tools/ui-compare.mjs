#!/usr/bin/env node
// The built interface beside the approved pictures of the laptop and the phone (references/approved/UI-N1, UI-N2,
// UI-P1 to UI-P11). For each: our page at the same window size in the same state is pictured, and its boxes, type
// sizes and colours are measured beside the same boxes of the reference mock (references/drafts/mock/, the page the
// approved pictures show) opened at the same window size in the same state. The mock's scene pictures and icons are
// not in the repo: a plain picture and empty icons of the same size stand in, so only boxes, type and colours are read.
// Run after npm run build, one browser job at a time:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-compare.mjs [UI-P1 ...]
// Pictures and compare.json go to out/work/ui/compare/, which is not kept in the repo.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { openCapture, root } from './lib/browser.mjs';

const LAPTOP = [1440, 900];
const PHONE = [390, 844];
const text = (page, label) => page.locator('#content button, #content label', { hasText: label }).first();
// What each approved picture shows: the window, the mock's state, and the presses that bring our page to the same.
const PICTURES = [
  { key: 'UI-N1', size: LAPTOP, mock: 's=ornaments', step: 'Ornaments', press: ['Ribbed'], select: true },
  { key: 'UI-N2', size: LAPTOP, mock: 's=lights', step: 'Lights', press: [] },
  { key: 'UI-P1', size: PHONE, mock: 's=themes', step: 'Themes', press: ['Winter White'] },
  { key: 'UI-P2', size: PHONE, mock: 's=tree', step: 'Tree', press: [] },
  { key: 'UI-P3', size: PHONE, mock: 's=lights', step: 'Lights', press: [] },
  { key: 'UI-P4', size: PHONE, mock: 's=lights&v=retro', step: 'Lights', press: ['Classic C9', 'Multicolor', 'Twinkle'] },
  { key: 'UI-P5', size: PHONE, mock: 's=ornaments', step: 'Ornaments', press: ['Ribbed'], select: true },
  { key: 'UI-P6', size: PHONE, mock: 's=garland', step: 'Garland', press: ['Crystal Beads', 'Swag'] },
  { key: 'UI-P7', size: PHONE, mock: 's=topper', step: 'Topper', press: ['Gold Star'] },
  { key: 'UI-P8', size: PHONE, mock: 's=base', step: 'Base', press: ['Wood Crate'] },
  { key: 'UI-P9', size: PHONE, mock: 's=room', step: 'Room', press: ['Blue Hour Cabin'] },
  { key: 'UI-P10', size: PHONE, mock: 's=room&v=studio', step: 'Room', press: ['Dark Studio'] },
  { key: 'UI-P11', size: PHONE, mock: 's=photo', step: 'Photo', press: [] },
];
const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const list = wanted.length ? PICTURES.filter((p) => wanted.includes(p.key)) : PICTURES;
const out = join(root, 'out', 'work', 'ui', 'compare');
await mkdir(out, { recursive: true });

/** In either page: the box, type and colours of the first piece in sight for every id, class and named place. */
function measure() {
  const app = document.getElementById('app');
  const seen = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0.5 && r.height > 0.5 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const one = (el, count) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const n = (v) => Math.round(v * 10) / 10;
    return { x: n(r.left), y: n(r.top), w: n(r.width), h: n(r.height), font: n(parseFloat(cs.fontSize)), weight: cs.fontWeight, family: cs.fontFamily.split(',')[0].replace(/"/g, ''), colour: cs.color, ground: cs.backgroundColor, radius: cs.borderTopLeftRadius, spacing: cs.letterSpacing, count, words: (el.childElementCount === 0 ? el.textContent.trim().slice(0, 40) : '') };
  };
  const out = {};
  const named = ['#panel', '.p-head h1', '#meta', '#rail', '#rail button', '#rail button.on', '#rail button svg', '#content', '#content .sec-h', '#content .sec-h h2', '#content .sec-h button', '#content .tiles', '#content .tiles > *', '#content .tiles > * + *', '#content .seg', '#content .seg button', '#content .sw button', '#content .fin button', '#content input[type="range"]', '#content .chips button', '.mk-bar', '.mk-bar button', '.mk-tag', '#marker .ring', '.hud .pill', '.hud .ib', '.hud .ib svg', '#hud-tl', '#hud-tr', '#hud-bl', '#hud-br', '#hint', '#btn-out', '#stats', '#photo .cap', '#frames', '#frames button', '#btn-back', '.grab'];
  for (const sel of named) {
    const all = [...app.querySelectorAll(sel)].filter(seen);
    if (all.length) out[sel] = one(all[0], all.length);
  }
  for (const el of app.querySelectorAll('*')) {
    if (!seen(el) || el.closest('#scene, canvas, svg')) continue;
    for (const c of el.classList) {
      const k = `.${c}`;
      if (!out[k]) out[k] = one(el, [...app.querySelectorAll(k)].filter(seen).length);
    }
    if (el.id && !out[`#${el.id}`]) out[`#${el.id}`] = one(el, 1);
  }
  // The share of the window the picture keeps above a sheet, and the tree where the page can say it.
  const panel = document.getElementById('panel');
  const info = { window: [innerWidth, innerHeight], layout: app.dataset.layout, state: app.dataset.state, sheetTop: panel ? Math.round(panel.getBoundingClientRect().top) : null };
  return { parts: out, info };
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const ICONS = `window.lucide = { createIcons() { document.querySelectorAll('i[data-lucide]').forEach((i) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'lucide'); s.setAttribute('width', '24'); s.setAttribute('height', '24'); s.setAttribute('viewBox', '0 0 24 24'); i.replaceWith(s); }); } };`;
// A plain picture for every scene and tile picture of the mock (eight pixels of grey).
const GREY = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAAIAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAf/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AJIAF//Z', 'base64');

const cap = await openCapture({ query: 'scene=blockout', viewport: { width: LAPTOP[0], height: LAPTOP[1] }, mode: 'live' });
const rows = [];
try {
  const page = cap.page;
  await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
  const mockWindow = await page.context().browser().newContext({ viewport: { width: LAPTOP[0], height: LAPTOP[1] } });
  const mock = await mockWindow.newPage();
  await mock.route('http://mock.test/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    try {
      if (path.endsWith('lucide.min.js')) return route.fulfill({ contentType: 'text/javascript', body: ICONS });
      if (path.startsWith('/assets/fonts/')) return route.fulfill({ contentType: TYPES[extname(path)] ?? 'text/css', body: await readFile(join(root, 'public', 'fonts', path.slice('/assets/fonts/'.length))) });
      if (path.startsWith('/mock/')) return route.fulfill({ contentType: TYPES[extname(path)] ?? 'text/plain', body: await readFile(join(root, 'references', 'drafts', 'mock', path.slice('/mock/'.length))) });
      return route.fulfill({ contentType: 'image/jpeg', body: GREY });
    } catch {
      return route.fulfill({ status: 404, body: '' });
    }
  });
  for (const p of list) {
    const [width, height] = p.size;
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(500);
    if (await page.evaluate(() => document.getElementById('app').dataset.state === 'photo')) await page.click('#btn-back');
    if (p.step === 'Photo') {
      await page.click('#rail [data-a="step"][data-v="Ornaments"]');
      await page.click('#hud-tr [data-a="photo"]');
      await page.waitForTimeout(500);
      await page.click('#frames [data-a="frame"][data-v="Tall"]');
      if ((await page.getAttribute('#photo [data-a="lightsOut"], [data-a="lightsOut"]', 'aria-checked')) !== 'true') await page.locator('[data-a="lightsOut"]:visible').first().click();
    } else {
      await page.click(`#rail [data-a="step"][data-v="${p.step}"]`);
      for (const label of p.press) {
        try {
          const b = text(page, label);
          if ((await b.getAttribute('aria-pressed')) !== 'true' && (await b.getAttribute('aria-checked')) !== 'true') await b.click({ timeout: 4000 });
          await page.waitForTimeout(250);
        } catch {
          console.log(`${p.key}: "${label}" was not found to press on our page`);
        }
      }
      if (p.select) {
        // The approved picture shows an ornament selected with its tag: the first one in sight on the tree.
        const at = await page.evaluate(() => {
          for (const o of window.__CTB.info().design.ornaments) {
            const q = window.__CTB.place(o.at);
            if (q && document.elementFromPoint(q.x, q.y)?.id === 'view' && window.__CTB.pick(q.x, q.y) === o.at && q.y > 220) return q;
          }
          return null;
        });
        if (at) await page.mouse.click(at.x, at.y);
        else console.log(`${p.key}: no ornament in sight to select on our page`);
      }
    }
    await page.mouse.move(width - 3, height / 2);
    await page.waitForTimeout(1200);
    const ours = await page.evaluate(measure);
    await page.screenshot({ path: join(out, `${p.key}-ours.jpg`), type: 'jpeg', quality: 88 });
    if (p.step === 'Photo') {
      if ((await page.getAttribute('[data-a="lightsOut"]:visible', 'aria-checked')) === 'true') await page.locator('[data-a="lightsOut"]:visible').first().click();
      await page.click('#btn-back');
    } else if (p.select) await page.keyboard.press('Escape');

    await mock.setViewportSize({ width, height });
    await mock.goto(`http://mock.test/mock/index.html?${p.mock}&i=1`, { waitUntil: 'load' });
    await mock.waitForFunction(() => window.__ready === true, null, { timeout: 20000 }).catch(() => console.log(`${p.key}: the mock did not say it was ready`));
    await mock.waitForTimeout(700);
    const theirs = await mock.evaluate(measure);
    await mock.screenshot({ path: join(out, `${p.key}-mock.jpg`), type: 'jpeg', quality: 80 });
    rows.push({ key: p.key, size: p.size, ours, mock: theirs });
  }
} finally {
  await cap.close();
}

// The differences of each picture, largest first.
const report = [];
for (const r of rows) {
  const lines = [];
  const keys = new Set([...Object.keys(r.ours.parts), ...Object.keys(r.mock.parts)]);
  for (const k of keys) {
    const a = r.ours.parts[k], b = r.mock.parts[k];
    if (!a || !b) {
      const one = a ?? b;
      lines.push({ k, size: 1000 + one.w * one.h / 1000, say: `${k}: ${a ? 'on our page only' : 'in the approved mock only'} (${one.w} by ${one.h} at ${one.x}, ${one.y}${one.words ? `, "${one.words}"` : ''})` });
      continue;
    }
    const d = { x: a.x - b.x, y: a.y - b.y, w: a.w - b.w, h: a.h - b.h };
    const big = Math.max(...Object.values(d).map(Math.abs));
    const parts = [];
    if (big >= 1) parts.push(`box ours ${a.w} by ${a.h} at ${a.x}, ${a.y}; approved ${b.w} by ${b.h} at ${b.x}, ${b.y} (${Object.entries(d).filter(([, v]) => Math.abs(v) >= 1).map(([n, v]) => `${n} ${v > 0 ? '+' : ''}${v.toFixed(1)}`).join(', ')} px)`);
    if (Math.abs(a.font - b.font) >= 0.3) parts.push(`type ours ${a.font} px, approved ${b.font} px`);
    if (a.weight !== b.weight) parts.push(`weight ours ${a.weight}, approved ${b.weight}`);
    if (a.family !== b.family) parts.push(`face ours ${a.family}, approved ${b.family}`);
    if (a.colour !== b.colour) parts.push(`colour ours ${a.colour}, approved ${b.colour}`);
    if (a.ground !== b.ground) parts.push(`ground ours ${a.ground}, approved ${b.ground}`);
    if (a.radius !== b.radius) parts.push(`corner ours ${a.radius}, approved ${b.radius}`);
    if (a.count !== b.count) parts.push(`count ours ${a.count}, approved ${b.count}`);
    if (a.words !== b.words && (a.words || b.words)) parts.push(`words ours "${a.words}", approved "${b.words}"`);
    if (parts.length) lines.push({ k, size: big + (parts.length > 1 || big < 1 ? 0.5 : 0), say: `${k}: ${parts.join('; ')}` });
  }
  lines.sort((x, y) => y.size - x.size);
  report.push({ key: r.key, window: r.size, ours: r.ours.info, mock: r.mock.info, same: [...keys].length - lines.length, differ: lines.map((l) => l.say) });
  console.log(`\n${r.key} at ${r.size.join(' by ')}: ours ${JSON.stringify(r.ours.info)}; approved mock ${JSON.stringify(r.mock.info)}; ${lines.length} of ${keys.size} parts differ`);
  for (const l of lines) console.log(`  ${l.say}`);
}
await writeFile(join(out, 'compare.json'), JSON.stringify({ rows, report }, null, 1));
console.log(`\nuicompare: ${rows.length} pictures written to ${out}`);
