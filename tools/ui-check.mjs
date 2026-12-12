#!/usr/bin/env node
// npm run uicheck. A walk through the controls of the built interface, as checks: one line for each, and exit 1
// when any fails. Run after npm run build, one browser job at a time:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-check.mjs
import { readFileSync } from 'node:fs';
import { openCapture } from './lib/browser.mjs';

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: String(detail) });

// node tools/ui-check.mjs --level runs only this: the step down of the quality level, seen in the page. The page is
// slowed by the frame times its loop is handed, set here and not by the machine: a probe's worth of quick frames,
// then slow ones, below levels.stepDownBelowFps. The scene's code is as built. Read from the page: the level the
// scene reports and the size the picture is drawn at, before and after.
// node tools/ui-check.mjs --labels runs only this. No name is cut: at each of the five sizes, on every step, every
// piece of text in the panel (or the sheet) and in the bars lies inside its own box, across and down.
const SIZES = { desktop: [1920, 1080], laptop: [1440, 900], 'tablet-landscape': [1194, 834], 'tablet-portrait': [834, 1194], phone: [390, 844] };
async function labels() {
  const steps = JSON.parse(readFileSync('config/showcase.json', 'utf8')).catalogue.steps;
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1920, height: 1080 }, mode: 'live' });
  try {
    const page = cap.page;
    await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
    const cut = [];
    let read = 0;
    for (const [size, [width, height]] of Object.entries(SIZES)) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(400);
      for (const step of steps) {
        await page.click(`#rail [data-a="step"][data-v="${step}"]`);
        await page.mouse.move(width / 2, 2);
        await page.waitForTimeout(250);
        const found = await page.evaluate(() => {
          const out = [];
          let n = 0;
          for (const el of document.querySelectorAll('#panel *, #hud-tl *, #hud-tr *, #hud-bl *, #hud-br *')) {
            if (!el.getClientRects().length || el.closest('.vh') || el.closest('svg')) continue;
            if (![...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
            let box = el;
            while (getComputedStyle(box).display === 'inline' && box.parentElement) box = box.parentElement;
            if (getComputedStyle(box).visibility === 'hidden') continue;
            const range = document.createRange();
            range.selectNodeContents(el);
            const t = range.getBoundingClientRect();
            const b = box.getBoundingClientRect();
            n += 1;
            const across = box.scrollWidth > box.clientWidth + 1 || t.left < b.left - 1 || t.right > b.right + 1;
            const down = getComputedStyle(box).overflowY !== 'visible' && getComputedStyle(box).overflowY !== 'auto' && box.scrollHeight > box.clientHeight + 1;
            if (across || down) out.push(`"${el.textContent.trim().slice(0, 40)}" (${across ? 'across' : 'down'}: text ${Math.round(t.width)} wide in a box of ${Math.round(b.width)})`);
          }
          return { out, n };
        });
        read += found.n;
        for (const f of found.out) cut.push(`${size}, ${step}: ${f}`);
      }
    }
    check('no name is cut: every piece of text lies inside its box at the five sizes, on every step', cut.length === 0, cut.length ? `${cut.length} cut: ${cut.slice(0, 12).join('; ')}` : `${read} pieces of text read on ${steps.length} steps at ${Object.keys(SIZES).length} sizes`);
    check('the page of the label check raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } finally {
    await cap.close();
  }
}

async function levelStep() {
  const levels = JSON.parse(readFileSync('config/showcase.json', 'utf8')).levels;
  const n = levels.probeFrames;
  const quick = 1000 / (levels.stepDownBelowFps * 1.5);
  const slow = 1000 / (levels.stepDownBelowFps * 0.6);
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 320, height: 240 }, mode: 'live' });
  try {
    await cap.page.addInitScript(({ n, quick, slow }) => {
      const real = window.requestAnimationFrame.bind(window);
      let frames = 0;
      let now = 0;
      let last = -1;
      window.__UICHECK_FRAMES = () => frames;
      window.requestAnimationFrame = (fn) =>
        real((at) => {
          if (at !== last) {
            last = at;
            frames += 1;
            now += frames <= n + 2 ? quick : slow;
          }
          fn(now);
        });
    }, { n, quick, slow });
    await cap.page.reload();
    await cap.page.waitForFunction(() => window.__CTB && typeof window.__UICHECK_FRAMES === 'function' && window.__UICHECK_FRAMES() > 2, null, { timeout: 120000 });
    const read = () =>
      cap.page.evaluate(() => {
        const c = document.querySelector('canvas');
        return { frames: window.__UICHECK_FRAMES(), level: window.__CTB.info().level, width: c.width, height: c.height };
      });
    const seen = [await read()];
    const until = Date.now() + 150000;
    while (Date.now() < until) {
      await cap.page.waitForTimeout(250);
      const r = await read();
      if (r.level !== seen[seen.length - 1].level) seen.push(r);
      if (r.frames > 3 * n + 12 || seen.length >= 3) { seen.push(r); break; }
    }
    const first = seen[0];
    const stepped = seen.find((r) => r.level !== first.level);
    const order = ['high', 'medium', 'low'];
    const say = (r) => `${r.level} (at most ${levels[r.level].maxTriangles} triangles, pixel ratio at most ${levels[r.level].pixelRatioMax}; picture ${r.width} by ${r.height}) at frame ${r.frames}`;
    check(
      'the quality level steps down once in a slow stretch of the visit, and not before it',
      !!stepped && order.indexOf(stepped.level) === order.indexOf(first.level) + 1 && stepped.frames > n && first.frames <= n + 2,
      `frames fed at ${(1000 / quick).toFixed(1)} a second for ${n + 2}, then at ${(1000 / slow).toFixed(1)}, under the ${levels.stepDownBelowFps} of the config; ${say(first)}${stepped ? `, then ${say(stepped)}` : `, and no step in ${seen[seen.length - 1].frames} frames`}`,
    );
    check('the page of the level check raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the level check ran to its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}
function finish() {
  for (const r of results) console.log(`${r.ok ? 'ok     ' : 'FAILED '} ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
  const failed = results.filter((r) => !r.ok).length;
  console.log(`uicheck: ${results.length - failed} of ${results.length} checks hold`);
  process.exit(failed ? 1 : 0);
}
if (process.argv.includes('--level')) {
  await levelStep();
  finish();
}
if (process.argv.includes('--labels')) {
  await labels();
  finish();
}

// node tools/ui-check.mjs --tiles, --caption, --menu, --nogl run only these, each read in the browser itself; the whole check
// runs all three in one window of their own.
// The tiles, at laptop and phone size: every tile of every group holds a drawn picture (not the plain glow), no two
// tiles of one group hold the same picture, and an ornament tile's picture changes with the brush colour. A group is
// one set of tiles in sight: on the Ornaments step each family chip is pressed, so every family is read as it shows.
// A light colour tile's picture is its band of bulb colours; the tile that opens the colour picker is not a choice.
async function tilesSeen(page, config) {
  const steps = config.catalogue.steps;
  for (const size of ['laptop', 'phone']) {
    const [width, height] = SIZES[size];
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    const groups = new Map();
    const read = async (step) => {
      const found = await page.evaluate(() => {
        const out = [];
        const picture = (t) => {
          const svg = t.querySelector('svg.art.pic');
          if (svg) {
            const r = svg.getBoundingClientRect();
            return svg.querySelectorAll('path, circle, rect, polygon, polyline, ellipse, line, text').length >= 2 && r.width >= 12 && r.height >= 12 ? svg.innerHTML : null;
          }
          const band = t.querySelector('span.art.band');
          return band && (band.getAttribute('style') ?? '').includes('#') ? `band ${band.getAttribute('style')}` : null;
        };
        document.querySelectorAll('#content .tiles, #content .fin').forEach((g, i) => {
          if (!g.getClientRects().length) return;
          const family = g.closest('[data-family]')?.dataset.family;
          const kind = g.querySelector('[data-a]')?.dataset.a ?? '';
          const tiles = [...g.querySelectorAll(':scope > button')].filter((t) => !t.classList.contains('custom'));
          if (!tiles.length) return;
          out.push({ key: family ? `family ${family}` : `${kind || `group ${i}`}`, tiles: tiles.map((t) => ({ name: t.dataset.v ?? '', pic: picture(t) })) });
        });
        return out;
      });
      for (const g of found) groups.set(`${step}, ${g.key}`, g.tiles);
    };
    for (const step of steps) {
      await page.click(`#rail [data-a="step"][data-v="${step}"]`);
      await page.mouse.move(width / 2, 2);
      await page.waitForTimeout(250);
      if (step === 'Ornaments') {
        for (const f of config.catalogue.ornamentFamilies) {
          await page.click(`#content [data-a="family"][data-v="${f.id}"]`);
          await page.waitForTimeout(200);
          await read(step);
        }
      } else await read(step);
    }
    const tiles = [...groups.values()].reduce((n, g) => n + g.length, 0);
    const plain = [];
    const alike = [];
    for (const [key, list] of groups) {
      for (const t of list) if (t.pic === null) plain.push(`${key}: "${t.name}"`);
      const by = new Map();
      for (const t of list) {
        if (t.pic === null) continue;
        if (by.has(t.pic)) alike.push(`${key}: "${by.get(t.pic)}" and "${t.name}"`);
        else by.set(t.pic, t.name);
      }
    }
    const families = [...groups.keys()].filter((k) => k.includes('family ')).length;
    const designs = config.catalogue.ornamentFamilies.reduce((n, f) => n + f.designs.length, 0);
    const readDesigns = [...groups].filter(([k]) => k.includes('family ')).reduce((n, [, g]) => n + g.length, 0);
    check(
      `${size}: every tile of every group holds a drawn picture, not the plain glow`,
      plain.length === 0 && families === config.catalogue.ornamentFamilies.length && readDesigns === designs,
      plain.length ? `${plain.length} with no picture: ${plain.slice(0, 10).join('; ')}` : `${tiles} tiles in ${groups.size} groups, ${readDesigns} of ${designs} ornament designs in ${families} families`,
    );
    check(`${size}: no two tiles of one group hold the same picture`, alike.length === 0, alike.length ? `${alike.length} alike: ${alike.slice(0, 10).join('; ')}` : `${groups.size} groups: ${[...groups].map(([k, g]) => `${k.replace(/^.*, /, '')} ${g.length}`).join(', ')}`);

    // The brush colour: every design of every family and every finish, read before and after another colour is pressed.
    await page.click('#rail [data-a="step"][data-v="Ornaments"]');
    await page.waitForTimeout(250);
    const brush = () =>
      page.evaluate(() => ({
        colour: document.querySelector('#content [data-a="brush-colour"].on')?.dataset.v ?? '',
        pics: [...document.querySelectorAll('#content [data-family] .tile, #content .fin button')].map((t) => ({ name: `${t.dataset.a === 'brush-finish' ? 'finish ' : ''}${t.dataset.v}`, pic: t.querySelector('svg.art.pic')?.innerHTML ?? null })),
      }));
    const before = await brush();
    const other = await page.evaluate(() => [...document.querySelectorAll('#content [data-a="brush-colour"]')].find((b) => !b.classList.contains('on'))?.dataset.v ?? null);
    await page.click(`#content [data-a="brush-colour"][data-v="${other}"]`);
    await page.waitForTimeout(250);
    const after = await brush();
    const same = before.pics.filter((t, i) => t.pic === null || t.pic === after.pics[i]?.pic).map((t) => `"${t.name}"`);
    check(
      `${size}: an ornament tile's picture changes with the brush colour`,
      before.pics.length >= designs && after.colour === other && before.colour !== other && same.length === 0,
      same.length ? `${same.length} did not change from ${before.colour} to ${other}: ${same.slice(0, 10).join(', ')}` : `${before.pics.length} pictures (designs and finishes) changed from ${before.colour} to ${after.colour}`,
    );
    if (before.colour) await page.click(`#content [data-a="brush-colour"][data-v="${before.colour}"]`);
    await page.click(`#rail [data-a="step"][data-v="${steps[0]}"]`);
  }
}

// Photo mode's name: at the five sizes and the three frames the look's name and its line lie inside the guide and over
// neither the tree nor its base. The tree is read from the page: every hang point with its radius, and the cone from
// the highest of them to the widest row. The base is not handed out by the scene, so it is taken as the box under the
// lowest hang points, as wide as the crown and 15 in 100 more, down by a quarter of the crown's height.
async function captionSeen(page, config) {
  const over = [];
  let read = 0;
  for (const [size, [width, height]] of Object.entries(SIZES)) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    await page.click('#hud-tr [data-a="photo"]');
    for (const frame of config.catalogue.photoFrames) {
      await page.click(`#frames [data-a="frame"][data-v="${frame}"]`);
      await page.mouse.move(width / 2, 2);
      // The camera eases to the frame: wait until the tree stands still.
      let last = null;
      for (let i = 0; i < 40; i++) {
        await page.waitForTimeout(150);
        const p = await page.evaluate(() => window.__CTB.place(0));
        if (last && p && Math.abs(p.x - last.x) < 0.25 && Math.abs(p.y - last.y) < 0.25 && Math.abs(p.r - last.r) < 0.05) break;
        last = p;
      }
      const found = await page.evaluate(() => {
        const photo = document.getElementById('photo');
        const css = (n) => parseFloat(photo.style.getPropertyValue(n));
        const guide = { x: css('--gx'), y: css('--gy'), w: css('--gw'), h: css('--gh') };
        const boxes = ['cap-b', 'cap-s'].map((id) => {
          const range = document.createRange();
          range.selectNodeContents(document.getElementById(id));
          return range.getBoundingClientRect();
        });
        const cap = { x0: Math.min(...boxes.map((b) => b.left)), y0: Math.min(...boxes.map((b) => b.top)), x1: Math.max(...boxes.map((b) => b.right)), y1: Math.max(...boxes.map((b) => b.bottom)) };
        const pts = [];
        for (let at = 0; at < 4000; at++) {
          const p = window.__CTB.place(at);
          if (p) pts.push(p);
        }
        const x0 = Math.min(...pts.map((p) => p.x - p.r));
        const x1 = Math.max(...pts.map((p) => p.x + p.r));
        const y0 = Math.min(...pts.map((p) => p.y - p.r));
        const y1 = Math.max(...pts.map((p) => p.y + p.r));
        const mid = (x0 + x1) / 2;
        const tall = y1 - y0;
        const base = { x0: mid - ((x1 - x0) / 2) * 1.15, x1: mid + ((x1 - x0) / 2) * 1.15, y0: y1, y1: y1 + tall * 0.25 };
        const onPoint = pts.filter((p) => p.x + p.r > cap.x0 && p.x - p.r < cap.x1 && p.y + p.r > cap.y0 && p.y - p.r < cap.y1).length;
        // The cone: at height y the crown is as wide as its share of the way down from the tip.
        let onCone = 0;
        let onBase = 0;
        for (let i = 0; i <= 12; i++) {
          for (let j = 0; j <= 6; j++) {
            const x = cap.x0 + ((cap.x1 - cap.x0) * i) / 12;
            const y = cap.y0 + ((cap.y1 - cap.y0) * j) / 6;
            if (y >= y0 && y <= y1 && Math.abs(x - mid) <= ((x1 - x0) / 2) * ((y - y0) / tall)) onCone += 1;
            if (x >= base.x0 && x <= base.x1 && y >= base.y0 && y <= base.y1) onBase += 1;
          }
        }
        const inGuide = cap.x0 >= guide.x - 1 && cap.x1 <= guide.x + guide.w + 1 && cap.y0 >= guide.y - 1 && cap.y1 <= guide.y + guide.h + 1;
        const r = (n) => Math.round(n);
        return {
          points: pts.length,
          onPoint,
          onCone,
          onBase,
          inGuide,
          words: document.getElementById('cap-b').textContent.length > 0 && cap.x1 - cap.x0 > 8,
          says: `name ${r(cap.x0)},${r(cap.y0)} to ${r(cap.x1)},${r(cap.y1)}; tree ${r(x0)},${r(y0)} to ${r(x1)},${r(y1)}; base to ${r(base.y1)}; guide ${r(guide.x)},${r(guide.y)} ${r(guide.w)}x${r(guide.h)}`,
        };
      });
      read += 1;
      const why = [];
      if (!found.words) why.push('no name drawn');
      if (found.points < 100) why.push(`only ${found.points} hang points read`);
      if (!found.inGuide) why.push('outside the guide');
      if (found.onPoint) why.push(`over ${found.onPoint} hang points`);
      if (found.onCone) why.push('over the crown');
      if (found.onBase) why.push('over the base');
      if (why.length) over.push(`${size}, ${frame}: ${why.join(', ')} (${found.says})`);
      else if (size === 'phone' || size === 'desktop') over.note = `${over.note ?? ''}${size} ${frame}: ${found.says}. `;
    }
    await page.click(`#frames [data-a="frame"][data-v="${config.catalogue.photoFrames[0]}"]`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
  check("photo mode: the look's name lies inside the guide and over neither the tree nor its base, at the five sizes and the three frames", over.length === 0 && read === 15, over.length ? `${over.length} of ${read}: ${over.slice(0, 8).join('; ')}` : `${read} read; ${over.note ?? ''}`);
}

// No WebGL: the plain page shows. The page is loaded again with the browser refusing a WebGL2 context.
async function noWebglSeen(page, cap) {
  const before = cap.errors.length;
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      return /webgl/.test(String(kind)) ? null : real.call(this, kind, ...rest);
    };
  });
  const bad = [];
  let said = '';
  for (const size of ['laptop', 'phone']) {
    const [width, height] = SIZES[size];
    await page.setViewportSize({ width, height });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('#nogl', { timeout: 60000 });
    await page.waitForTimeout(300);
    const f = await page.evaluate(() => {
      const box = document.getElementById('nogl');
      const r = box.getBoundingClientRect();
      const shown = (id) => !!document.getElementById(id) && document.getElementById(id).getClientRects().length > 0;
      return {
        title: box.querySelector('h1')?.textContent ?? '',
        line: box.querySelector('p')?.textContent ?? '',
        inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.width > 100,
        canvas: document.querySelectorAll('canvas').length,
        controls: ['panel', 'rail', 'hud-tr', 'loader'].filter(shown),
      };
    });
    said = `"${f.title}" | "${f.line}"`;
    if (!f.title || !f.line) bad.push(`${size}: no words`);
    if (!f.inside) bad.push(`${size}: the page does not fit the window`);
    if (f.canvas) bad.push(`${size}: ${f.canvas} canvas left`);
    if (f.controls.length) bad.push(`${size}: still shown: ${f.controls.join(', ')}`);
    if (process.env.CTB_NOGL_PICTURE) await page.screenshot({ path: `${process.env.CTB_NOGL_PICTURE}-${size}.jpg`, type: 'jpeg', quality: 86 });
  }
  const errors = cap.errors.slice(before);
  check('no WebGL: the plain page shows its title and its sentence, with no controls, at laptop and phone size', bad.length === 0 && errors.length === 0, bad.length || errors.length ? [...bad, ...errors.slice(0, 2)].join('; ') : said);
}

// What the kit asks of the review menu (kit/02-SUBJECT.md, line 126): opened by a key not in the tab order; frame
// rate, quality level, counts, and the film's shots. The jump to a shot is not built, and no line here says it is.
// The menu is open when this is called. node tools/ui-check.mjs --menu runs it alone.
async function menuSeen(page) {
  // What the kit asks of the menu (kit/02-SUBJECT.md, line 126): opened by a key not in the tab order; frame rate,
  // quality level, counts, and the film's shots. The jump to a shot is not built, and no line here says it is.
  const review = await page.evaluate(() => {
    const menu = document.getElementById('menu');
    const rows = [...menu.querySelectorAll('dt')].map((dt) => [dt.textContent, dt.nextElementSibling?.textContent ?? '']);
    const shots = [...menu.querySelectorAll('#menu-shots li')].map((li) => li.dataset.shot);
    const film = window.__CTB.film().shots.map((x) => x.code);
    const openers = [...document.querySelectorAll('[data-a="menu"], [aria-controls="menu"]')].length;
    const inTab = [...menu.querySelectorAll('a, button, input, select, textarea, [tabindex]')].filter((el) => el.tabIndex >= 0).length;
    const r = menu.getBoundingClientRect();
    return { rows, shots, film, openers, inTab, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
  });
  const menuRow = (re) => review.rows.find(([k]) => re.test(k))?.[1] ?? '';
  check(
    'the review menu shows frame rate, quality level, counts and every shot of the film, and no control opens it',
    /^\d+(\.\d+)?$/.test(menuRow(/frames a second/i)) && /^(high|medium|low)$/.test(menuRow(/quality/i)) && /\d/.test(menuRow(/triangles/i)) && /^\d+$/.test(menuRow(/ornaments/i)) && /^\d+$/.test(menuRow(/lights/i)) &&
      review.film.length > 0 && review.shots.join() === review.film.join() && review.openers === 0 && review.inside,
    `frame rate ${menuRow(/frames a second/i)}, level ${menuRow(/quality/i)}, triangles ${menuRow(/triangles/i)}, ornaments ${menuRow(/ornaments/i)}, lights ${menuRow(/lights/i)}; ${review.shots.length} of ${review.film.length} shots listed; ${review.openers} controls open it; ${review.inTab} stops in the tab order inside it`,
  );
  if (process.env.CTB_MENU_PICTURE) await page.screenshot({ path: process.env.CTB_MENU_PICTURE, type: 'jpeg', quality: 86 });
}

async function seen(parts) {
  const config = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
  const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1440, height: 900 }, mode: 'live' });
  try {
    const page = cap.page;
    await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
    for (const [name, part] of [['tiles', () => tilesSeen(page, config)], ['caption', () => captionSeen(page, config)]]) {
      if (!parts.includes(name)) continue;
      try {
        await part();
      } catch (err) {
        check(`the ${name} check ran to its end`, false, String(err).split('\n')[0]);
      }
    }
    if (parts.includes('menu')) {
      try {
        await page.setViewportSize({ width: SIZES.laptop[0], height: SIZES.laptop[1] });
        await page.keyboard.press('`');
        await page.waitForTimeout(900);
        await menuSeen(page);
        await page.keyboard.press('`');
      } catch (err) {
        check('the menu check ran to its end', false, String(err).split('\n')[0]);
      }
    }
    check('the page of the tile and photo name checks raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
    if (parts.includes('nogl')) {
      try {
        await noWebglSeen(page, cap);
      } catch (err) {
        check('the no WebGL check ran to its end', false, String(err).split('\n')[0]);
      }
    }
  } finally {
    await cap.close();
  }
}
const SEEN = ['tiles', 'caption', 'menu', 'nogl'].filter((n) => process.argv.includes(`--${n}`));
if (SEEN.length) {
  await seen(SEEN);
  finish();
}

const cap = await openCapture({ query: 'scene=blockout', viewport: { width: 1194, height: 834 }, mode: 'live' });
const page = cap.page;
const facts = () =>
  page.evaluate(() => ({
    meta: document.getElementById('meta').textContent,
    stats: document.getElementById('stats').textContent,
    state: document.getElementById('app').dataset.state,
    undo: !document.querySelector('#hud-tr [data-a="undo"]').disabled,
    redo: !document.querySelector('#hud-tr [data-a="redo"]').disabled,
    toast: document.getElementById('toast').textContent,
    hint: document.getElementById('hint-t').textContent,
    zoom: document.getElementById('zv').textContent,
    design: window.__CTB.info().design,
    view: window.__CTB.info().view,
  }));
// A wait is never a guess at how fast the machine draws: after the time asked for, the page has drawn this many
// frames more (its own loop runs before this count in every frame). On a machine busy with another job a frame can
// take a third of a second or more, so the limit is generous.
const drawn = (frames = 2) =>
  page.evaluate(
    (n) =>
      new Promise((ok) => {
        let k = 0;
        const tick = () => (++k > n ? ok(k) : requestAnimationFrame(tick));
        requestAnimationFrame(tick);
      }),
    frames,
  );
const settle = async (ms = 250) => {
  await page.waitForTimeout(ms);
  await drawn(2);
};
// node tools/ui-check.mjs --pointing runs only the walk on the tree: hang, select, move, copy, remove.
const ONLY = process.argv.includes('--pointing');

// node tools/ui-check.mjs --lamps runs only the lights out switch.
const LAMPS = process.argv.includes('--lamps');
const WHOLE = !ONLY && !LAMPS;

// Lights out: the lamps are played, not switched at once. The fade runs on the app's clock, which is the time of each
// frame the page draws, so on a slow machine the whole fade can fall between two frames. The check does not hang on
// the frame rate. It makes three statements, all read inside the page, in step with the frames it draws:
//   1. right after the press, before a frame is drawn, the level reads what it read before the press;
//   2. once settled (the fade's length is up on the app's clock and two more frames are drawn) it reads 0, and the
//      switch says so;
//   3. every level read at a drawn frame in between lies between the two and none rises; where a frame fell inside
//      the fade a middle value is seen; where none did the line says so, with the widest gap between two frames.
async function lampFade() {
  const FADE_S = Number(/LAMPS_FADE_S\s*=\s*([\d.]+)/.exec(readFileSync(new URL('../src/scenes/transitions.ts', import.meta.url), 'utf8'))?.[1]);
  const read = await page.evaluate(
    (fadeS) =>
      new Promise((ok) => {
        const level = () => window.__CTB.moment?.()?.lamps ?? window.__CTB.info().lamps ?? null;
        requestAnimationFrame((ts0) => {
          // The page has drawn this frame. The press is made inside it, so no frame is drawn between the two reads.
          const before = level();
          document.getElementById('btn-out').click();
          const after = level();
          const frames = [];
          let last = ts0;
          let gap = 0;
          const tick = (ts) => {
            gap = Math.max(gap, ts - last);
            last = ts;
            frames.push({ e: (ts - ts0) / 1000, v: level() });
            if (frames.filter((f) => f.e > fadeS).length >= 2 || frames.length >= 900) ok({ before, after, frames, gap: gap / 1000 });
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      }),
    FADE_S,
  );
  const out = await page.evaluate(() => ({ checked: document.getElementById('btn-out').getAttribute('aria-checked'), view: window.__CTB.info().view.lightsOut }));
  const num = (v) => (typeof v === 'number' ? Number(v.toFixed(1)) : String(v));
  const { before, after, frames, gap } = read;
  const end = frames[frames.length - 1];
  const one = typeof before === 'number' && before > 0 && after === before;
  check('lights out, 1: right after the press, before a frame is drawn, the lamps read as before it', one, `${num(before)} before the press, ${num(after)} right after it`);
  const two = end && end.e > FADE_S && end.v === 0 && out.checked === 'true' && out.view === true;
  check('lights out, 2: once settled the lamps read 0 and the switch says so', two, `${num(end?.v)} at ${end?.e.toFixed(2)} s after the press, a fade of ${FADE_S} s; ${JSON.stringify(out)}`);
  const inside = frames.filter((f) => f.e > 0 && f.e < FADE_S);
  const between = frames.every((f, i) => typeof f.v === 'number' && f.v >= 0 && f.v <= before && (i === 0 || f.v <= frames[i - 1].v));
  const middle = inside.some((f) => f.v > 0 && f.v < before);
  const told = frames.map((f) => `${f.e.toFixed(2)} s ${num(f.v)}`).join(', ');
  check(
    'lights out, 3: every level read at a drawn frame lies between the two and none rises, with a middle value where a frame fell inside the fade',
    between && (inside.length > 0 ? middle : one && two),
    `${inside.length > 0 ? `${inside.length} of ${frames.length} frames fell inside the fade` : `no frame fell inside the fade: the page drew its frames up to ${gap.toFixed(2)} s apart and the fade is ${FADE_S} s, so this holds on 1 and 2`}; read ${told}; widest gap ${gap.toFixed(2)} s`,
  );
}

// Hang, select, move, copy and remove on the picture of the tree, each undone by one press of undo. The points come
// from the scene's own numbers (window.__CTB.place and pick), never from the picture.
async function pointing() {
  const ats = () => page.evaluate(() => window.__CTB.info().design.ornaments.map((o) => o.at));
  // Free hang points in sight, clear of the controls, each one the pick of its own middle, far from one another.
  const freeSpots = (n) =>
    page.evaluate((want) => {
      const taken = new Set(window.__CTB.info().design.ornaments.map((o) => o.at));
      const out = [];
      for (let at = 0; at < 4000 && out.length < want; at++) {
        if (taken.has(at)) continue;
        const p = window.__CTB.place(at);
        if (!p) continue;
        if (window.__CTB.pick(p.x, p.y) !== at) continue;
        if (document.elementFromPoint(p.x, p.y)?.id !== 'view') continue;
        // The first is the one the walk selects: the others keep clear of its tag and its buttons.
        if (out.some((q, i) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < (i === 0 ? 130 * 130 : 50 * 50))) continue;
        let near = false;
        for (const t of taken) {
          const q = window.__CTB.place(t);
          if (q && (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 34 * 34) near = true;
        }
        if (!near) out.push({ at, x: p.x, y: p.y });
      }
      return out;
    }, n);
  const placeOf = (at) => page.evaluate((a) => window.__CTB.place(a), at);
  const marker = () =>
    page.evaluate(() => {
      const m = document.getElementById('marker');
      const ring = m.querySelector('.ring').getBoundingClientRect();
      const tag = m.querySelector('.mk-tag');
      return { shown: m.classList.contains('show'), x: ring.left + ring.width / 2, y: ring.top + ring.height / 2, tag: tag.textContent, selected: window.__CTB.info().view.selected };
    });
  // How far, in CSS pixels, a hang point is from a point of the window. Out of sight counts as far.
  const NEAR = 80;
  const gap = async (at, p) => {
    const q = at === undefined ? null : await placeOf(at);
    return q ? Math.sqrt((q.x - p.x) ** 2 + (q.y - p.y) ** 2) : 9999;
  };
  const undo = async () => {
    await page.keyboard.press('Control+z');
    await settle();
  };

  const d0 = await ats();
  const spots = await freeSpots(4);
  check('the scene gives free hang points in sight to click on', spots.length === 4, `${spots.length} found; ${d0.length} ornaments on the tree`);
  if (spots.length < 4) return;
  const [a, b, c, e] = spots;

  // A press off the tree: outside the box round every hang point in sight by more than a finger's width (24 CSS
  // pixels), on the picture and clear of the controls. Nothing is hung and nothing is selected.
  const beside = await page.evaluate(() => {
    const places = [];
    for (let at = 0; at < 4000; at++) {
      const p = window.__CTB.place(at);
      if (p) places.push(p);
    }
    const x0 = Math.min(...places.map((p) => p.x)), x1 = Math.max(...places.map((p) => p.x));
    const y0 = Math.min(...places.map((p) => p.y)), y1 = Math.max(...places.map((p) => p.y));
    const mid = (y0 + y1) / 2;
    for (const [x, y] of [[x1 + 25, mid], [x1 + 40, mid], [x0 - 25, mid], [x1 + 25, y1 - 40], [x1 + 60, mid]]) {
      if (x < 0 || x >= innerWidth || document.elementFromPoint(x, y)?.id !== 'view') continue;
      return { x, y, pick: window.__CTB.pick(x, y), box: [x0, y0, x1, y1].map(Math.round) };
    }
    return null;
  });
  if (beside) {
    await page.mouse.click(beside.x, beside.y);
    await settle();
    const after = await ats();
    const sel = await page.evaluate(() => window.__CTB.info().view.selected);
    check('a press off the tree, a finger\'s width outside its hang points, hangs nothing', beside.pick === null && after.length === d0.length && sel === null, `pressed ${beside.x.toFixed(0)}, ${beside.y.toFixed(0)}, outside the box ${beside.box.join(', ')} of the hang points in sight; pick ${beside.pick}; ${d0.length} to ${after.length} ornaments; selected ${sel}`);
  } else check('a press off the tree, a finger\'s width outside its hang points, hangs nothing', false, 'no free place beside the tree was found to press');

  // Hang: a click on a free hang point hangs the current choice there, and one undo takes it off.
  await page.mouse.click(a.x, a.y);
  await settle();
  const d1 = await ats();
  const hungAt = d1.find((x) => !d0.includes(x));
  const offHang = await gap(hungAt, a);
  check('a click on a free hang point hangs the current choice there, or on the nearest where it fits', d1.length === d0.length + 1 && offHang < NEAR, `clicked hang point ${a.at}; hung on ${hungAt}, ${offHang.toFixed(0)} px from the click; ${d0.length} to ${d1.length}`);
  a.at = hungAt;
  await undo();
  check('the hang is one undo step', (await ats()).length === d0.length, `${(await ats()).length} after undo`);
  await page.keyboard.press('Control+Shift+z');
  await settle();

  // Select: a click on the ornament selects it; the tag sits on it and follows it as the tree turns.
  await page.keyboard.press('Escape');
  await settle();
  const pa = await placeOf(a.at);
  await page.mouse.click(pa.x, pa.y);
  await settle(900);
  const m1 = await marker();
  const p1 = await placeOf(a.at);
  check('a click on an ornament selects it and the tag sits on it', m1.selected === a.at && m1.shown && m1.tag.length > 3 && Math.abs(m1.x - p1.x) < 3 && Math.abs(m1.y - p1.y) < 3, `selected ${m1.selected}; tag "${m1.tag}"; ring ${m1.x.toFixed(1)},${m1.y.toFixed(1)}; ornament ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`);
  await page.locator('#view').focus();
  await page.keyboard.press('ArrowRight');
  await settle(1500);
  const m2 = await marker();
  const p2 = await placeOf(a.at);
  check('the tag follows the ornament as the tree turns', p2 && Math.abs(p2.x - p1.x) > 4 && Math.abs(m2.x - p2.x) < 3 && Math.abs(m2.y - p2.y) < 3, `ornament moved ${p2 ? (p2.x - p1.x).toFixed(1) : 'out of sight'} px; ring ${m2.x.toFixed(1)},${m2.y.toFixed(1)}; ornament ${p2 ? `${p2.x.toFixed(1)},${p2.y.toFixed(1)}` : ''}`);
  await page.keyboard.press('ArrowLeft');
  await settle(1500);

  // Move by a drag: the ornament goes to the hang point under the pointer, the tree does not turn, one undo step.
  const turn0 = (await facts()).view.turn;
  const from = await placeOf(a.at);
  const to = await placeOf(b.at);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) {
    await page.mouse.move(from.x + ((to.x - from.x) * i) / 6, from.y + ((to.y - from.y) * i) / 6);
    await settle(60);
  }
  await page.mouse.up();
  await settle();
  const d2 = await ats();
  const turn1 = (await facts()).view.turn;
  // The placing rule hangs it on the hang point under the pointer, or on the nearest one to it where it fits.
  const landed = d2.find((x) => !d0.includes(x));
  const off = await gap(landed, to);
  check('a drag moves an ornament to the hang point under the pointer, or the nearest where it fits, and does not turn the tree', landed !== undefined && landed !== a.at && d2.length === d1.length && off < NEAR && turn0 === turn1, `dragged from hang point ${a.at} to ${b.at}; it hangs on ${landed}, ${off.toFixed(0)} px from where it was let go; turn ${turn0} then ${turn1}`);
  await undo();
  const d2u = await ats();
  check('the move is one undo step', d2u.includes(a.at) && d2u.length === d1.length && !d2u.includes(landed), `after undo on ${d2u.filter((x) => !d0.includes(x)).join(', ')}`);

  // Move by the button: Move, then a click on a free hang point.
  const pa2 = await placeOf(a.at);
  await page.mouse.click(pa2.x, pa2.y);
  await settle(700);
  await page.click('#marker [data-a="sel-move"]');
  const moveHint = (await facts()).hint;
  const pe = await placeOf(e.at);
  await page.mouse.click(pe.x, pe.y);
  await settle();
  const d2b = await ats();
  const movedTo = d2b.find((x) => !d0.includes(x));
  const offMove = await gap(movedTo, pe);
  check('Move arms the next click, which moves the ornament there', /move/i.test(moveHint) && movedTo !== undefined && movedTo !== a.at && offMove < NEAR && d2b.length === d1.length, `hint "${moveHint}"; clicked hang point ${e.at}; it hangs on ${movedTo}, ${offMove.toFixed(0)} px from the click`);
  await undo();

  // Copy: arms the next click with the same ornament.
  const pa3 = await placeOf(a.at);
  await page.mouse.click(pa3.x, pa3.y);
  await settle(700);
  await page.click('#marker [data-a="sel-copy"]');
  const copyHint = (await facts()).hint;
  const d3a = await ats();
  const pc = await placeOf(c.at);
  await page.mouse.click(pc.x, pc.y);
  await settle();
  const all = (await facts()).design.ornaments;
  const src = all.find((o) => o.at === a.at);
  const dup = all.find((o) => !d1.includes(o.at));
  const offCopy = await gap(dup?.at, pc);
  const same = src && dup && Object.keys(src).every((k) => k === 'at' || JSON.stringify(src[k]) === JSON.stringify(dup[k]));
  check('Copy arms the next click with the same ornament', /copy/i.test(copyHint) && d3a.length === d1.length && all.length === d1.length + 1 && same && offCopy < NEAR, `hint "${copyHint}"; nothing hung on the press (${d3a.length}); then ${all.length}; the copy ${JSON.stringify(dup)} hangs ${offCopy.toFixed(0)} px from the click; the one copied ${JSON.stringify(src)}`);
  await undo();
  check('the copy is one undo step', (await ats()).length === d1.length, `${(await ats()).length} after undo`);

  // Remove: takes the selected ornament off.
  const pa4 = await placeOf(a.at);
  await page.mouse.click(pa4.x, pa4.y);
  await settle(700);
  await page.click('#marker [data-a="sel-remove"]');
  await settle();
  const d4 = await ats();
  check('Remove takes the selected ornament off', !d4.includes(a.at) && d4.length === d1.length - 1, `${d1.length} to ${d4.length}`);
  await undo();
  check('the removal is one undo step', (await ats()).includes(a.at), `${(await ats()).length} after undo`);
  await undo();
  check('undo once more leaves the tree as it was before the walk', JSON.stringify(await ats()) === JSON.stringify(d0), `${(await ats()).length} ornaments, ${d0.length} before`);
}
try {
  await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
  const start = await facts();
  check('the first view opens on Themes with nothing to undo', start.state === 'themes' && !start.undo && !start.redo, JSON.stringify(start.stats));

  if (WHOLE) {
  await page.click('#content [data-a="theme"][data-v="scandi"]');
  await settle();
  const theme = await facts();
  check('a theme sets the tree, the room and the counts', theme.meta !== start.meta && theme.stats !== start.stats && theme.undo, theme.meta);

  await page.click('#rail [data-v="Tree"]');
  await page.click('#content [data-a="heightFt"]:first-of-type');
  await settle();
  const tree = await facts();
  check('a height changes the heading', tree.meta !== theme.meta && tree.state === 'tree', tree.meta);

  // The amount slider: by keys the focus stays on it through the redraw; a drag is one undo step.
  await page.click('#rail [data-v="Lights"]');
  const slider = page.locator('#content input[data-a="lights"]');
  await slider.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await settle();
  const keyed = await facts();
  check('the amount slider moves by the arrow keys and keeps the focus', keyed.design.lights !== tree.design.lights && (await page.evaluate(() => document.activeElement?.dataset?.a)) === 'lights', `${tree.design.lights} to ${keyed.design.lights}`);
  const box = await slider.boundingBox();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
  await page.mouse.down();
  for (const share of [0.3, 0.45, 0.6, 0.75, 0.9]) {
    await page.mouse.move(box.x + box.width * share, box.y + box.height / 2);
    await settle(60);
  }
  await page.mouse.up();
  await settle();
  const dragged = await facts();
  await page.keyboard.press('Control+z');
  await settle();
  const back = await facts();
  check('a drag of the amount slider is one undo step', dragged.design.lights !== keyed.design.lights && back.design.lights === keyed.design.lights, `${keyed.design.lights}, dragged to ${dragged.design.lights}, one undo gives ${back.design.lights}`);

  // The stops come from the config: 0, which reads as no lights, then catalogue.lightAmount for a strand bulb, and
  // catalogue.candleAmount for the Candle bulb. A change between the two keeps the slider's place and the count follows.
  const amounts = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8')).catalogue;
  const amountSays = () => page.evaluate(() => ({ text: document.querySelector('#content [data-em="lights"]')?.textContent ?? '', at: Number(document.querySelector('#content input[data-a="lights"]').value), max: Number(document.querySelector('#content input[data-a="lights"]').max), says: document.querySelector('#content input[data-a="lights"]').getAttribute('aria-valuetext') }));
  const strand = amounts.bulbs.find((b) => b.id !== 'candle').id;
  await page.click(`#content [data-a="bulb"][data-v="${strand}"]`);
  await settle();
  await page.locator('#content input[data-a="lights"]').focus();
  await page.keyboard.press('Home');
  await settle();
  const none = { ...(await amountSays()), design: (await facts()).design };
  await page.click('#content [data-a="bulb"][data-v="candle"]');
  await settle();
  const fewest = { ...(await amountSays()), design: (await facts()).design };
  await page.locator('#content input[data-a="lights"]').focus();
  await page.keyboard.press('End');
  await settle();
  const most = { ...(await amountSays()), design: (await facts()).design };
  await page.click(`#content [data-a="bulb"][data-v="${strand}"]`);
  await settle();
  const lavish = { ...(await amountSays()), design: (await facts()).design };
  check(
    'the amount slider stands on the stops of the config: 0 reads as no lights, candles have their own, and a change of bulb keeps its place',
    none.design.lights === 0 && /no lights/i.test(none.text) && none.at === 0 && none.max === 1 + (amounts.lightAmount.max - amounts.lightAmount.min) / amounts.lightAmount.step &&
      fewest.design.lights === amounts.candleAmount.min && fewest.at === 0 && fewest.max === (amounts.candleAmount.max - amounts.candleAmount.min) / amounts.candleAmount.step && /candle/i.test(fewest.text) &&
      most.design.lights === amounts.candleAmount.max && most.at === most.max &&
      lavish.design.lights === amounts.lightAmount.max && lavish.at === lavish.max,
    `"${none.text}" at stop ${none.at} of ${none.max}; candles "${fewest.text}" at stop ${fewest.at} of ${fewest.max}; at the end "${most.text}"; back on ${strand} "${lavish.text}" at stop ${lavish.at} of ${lavish.max}`,
  );
  // Back to where the slider stood, by undo.
  for (let i = 0; i < 8 && ((await facts()).design.lights !== back.design.lights || (await facts()).design.bulb !== back.design.bulb); i++) {
    await page.keyboard.press('Control+z');
    await settle(120);
  }
  const restored = await facts();
  check('undo brings the amount and the bulb back', restored.design.lights === back.design.lights && restored.design.bulb === back.design.bulb, `${restored.design.lights} ${restored.design.bulb}`);

  }
  await page.click('#rail [data-v="Ornaments"]');
  const before = await facts();
  if (LAMPS) await lampFade();
  else {
    check('the hint on Ornaments says how to hang', /branch/i.test(before.hint), before.hint);
    await pointing();
  }
  if (WHOLE) {
  await page.click('#content [data-a="fill"]:visible');
  await settle();
  const fill = await facts();
  const added = fill.design.ornaments.length - before.design.ornaments.length;
  check('Fill tree adds ornaments and says how many', added > 0 && fill.toast.includes(String(added)), `${added} added, "${fill.toast}"`);
  await page.keyboard.press('Control+z');
  await settle();
  const undone = await facts();
  await page.keyboard.press('Control+Shift+z');
  await settle();
  const redone = await facts();
  check('undo and redo by the keys', undone.design.ornaments.length === before.design.ornaments.length && undone.redo && redone.design.ornaments.length === fill.design.ornaments.length && !redone.redo, `${fill.design.ornaments.length}, ${undone.design.ornaments.length}, ${redone.design.ornaments.length}`);

  await lampFade();
  await page.click('#btn-out');

  await page.locator('#view').focus();
  await page.keyboard.press('+');
  await settle(700);
  const zoom = await facts();
  check('the plus key moves closer and the zoom pill says so', zoom.view.closer > before.view.closer && zoom.zoom !== before.zoom, `${before.zoom} to ${zoom.zoom}`);

  await page.click('#rail [data-v="Tree"]');
  await page.click('#content [data-a="species"][data-v="aluminum"]');
  await page.click('#rail [data-v="Lights"]');
  await settle();
  const alu = await facts();
  const note = await page.evaluate(() => document.querySelector('#content .note')?.textContent ?? '');
  check('Aluminum keeps the Lights controls, says why nothing shows, and counts a color wheel', note.length > 0 && /color wheel/i.test(alu.stats) && (await page.locator('#content [data-a="bulb"]').count()) > 0, `"${note}" | ${alu.stats}`);

  await page.click('#hud-tr [data-a="photo"]');
  await settle();
  const caption = await page.evaluate(() => document.getElementById('cap-s').textContent);
  check('the photo caption on Aluminum names the color wheel', /color wheel/i.test(caption) && !/\b1 light\b/.test(caption), caption);
  // The three frames are formats of the config: the guide has the format's shape and stands clear of the controls,
  // nothing else covers the picture, and Save image saves the guide at the format's own size in pixels.
  const formats = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8')).formats;
  for (const [frame, format] of Object.entries({ Wide: 'hd', Square: 'square', Tall: 'tall' })) {
    await page.click(`#frames [data-v="${frame}"]`);
    await settle();
    const g = await page.evaluate(() => {
      const box = (el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom };
      };
      return {
        guide: box(document.querySelector('#photo .corners')),
        back: box(document.getElementById('btn-back')),
        bar: box(document.querySelector('#photo .bar')),
        over: [...document.querySelectorAll('#panel, .hud, #hint')].filter((el) => el.getClientRects().length > 0).length,
        win: { w: innerWidth, h: innerHeight },
      };
    });
    const want = formats[format];
    const clear = g.guide.y >= g.back.b && g.guide.b <= g.bar.y && g.guide.x >= 0 && g.guide.r <= g.win.w;
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.click('#photo .shutter')]);
    const file = readFileSync(await download.path());
    const png = file.subarray(1, 4).toString() === 'PNG';
    const size = { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
    const photo = await facts();
    check(
      `photo mode, ${frame}: the guide has the shape of formats.${format}, clear of the controls, and Save image saves it at ${want.width} by ${want.height}`,
      Math.abs(g.guide.w / g.guide.h - want.width / want.height) < 0.005 && clear && g.over === 0 && png && size.width === want.width && size.height === want.height && download.suggestedFilename() === `Christmas Tree Builder - Photo - ${want.width}x${want.height}.png` && photo.state === 'photo',
      `guide ${g.guide.w.toFixed(1)} by ${g.guide.h.toFixed(1)} at ${g.guide.x.toFixed(1)}, ${g.guide.y.toFixed(1)} in ${g.win.w} by ${g.win.h}, the pills end at ${g.back.b.toFixed(0)} and the bar begins at ${g.bar.y.toFixed(0)}; ${g.over} other parts over the picture; file "${download.suggestedFilename()}", ${size.width} by ${size.height} px inside`,
    );
  }
  await page.click('#photo [data-a="share"]');
  await settle();
  const share = await page.evaluate(() => ({ toast: document.getElementById('toast').textContent, link: document.querySelector('#toast input')?.value ?? '' }));
  check('copy link says the link was copied, or shows it', share.toast.length > 0 && (share.link === '' || share.link.includes('#')), `"${share.toast}" ${share.link.slice(0, 60)}`);
  await page.keyboard.press('Escape');
  check('Escape leaves photo mode', (await facts()).state === 'lights');

  await page.keyboard.press('`');
  await settle(700);
  const menu = await page.evaluate(() => (document.getElementById('menu').hidden ? '' : document.getElementById('menu').innerText.replace(/\n+/g, ' | ')));
  check('the backquote key opens the review menu', /\d/.test(menu) && menu.length > 40, menu.slice(0, 160));
  await menuSeen(page);
  await page.keyboard.press('`');

  // On the compact layout the rail has no room for Start over: it is the last row of the Themes step, and it can be reached.
  await page.click('#rail [data-v="Themes"]');
  await settle();
  const row = page.locator('#content .over-row [data-a="startOver"]');
  await row.scrollIntoViewIfNeeded();
  const reach = await page.evaluate(() => {
    const b = document.querySelector('#content .over-row [data-a="startOver"]');
    const r = b.getBoundingClientRect();
    const rail = document.querySelector('#rail [data-a="startOver"]');
    return { layout: document.getElementById('app').dataset.layout, railShown: rail.getClientRects().length > 0, h: Math.round(r.height), hit: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('[data-a]')?.dataset.a, last: b.closest('.over-row').nextElementSibling === null };
  });
  await row.click();
  const asked = await page.evaluate(() => !document.getElementById('ask').hidden);
  check('Start over is the last row of Themes where the rail has no room for it, and it asks first', reach.layout === 'compact' && !reach.railShown && reach.hit === 'startOver' && reach.h >= 44 && reach.last && asked, JSON.stringify(reach));
  await page.click('#ask [data-a="askNo"]');
  await page.evaluate(() => document.querySelector('#rail [data-a="startOver"]').click());
  const ask = await page.evaluate(() => ({ shown: !document.getElementById('ask').hidden, focus: document.activeElement?.dataset?.a }));
  check('Start over asks first, with the focus on the way back', ask.shown && ask.focus === 'askNo', JSON.stringify(ask));
  await page.click('#ask [data-a="askYes"]');
  await settle();
  const over = await facts();
  check('Start over gives the bare first tree on the Tree step', over.design.ornaments.length === 0 && over.state === 'tree', `${over.meta} | ${over.stats}`);

  await page.evaluate(() => document.activeElement?.blur());
  const stops = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    stops.push(await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      return { a: el.dataset.a ?? el.id, name: (el.getAttribute('aria-label') || el.textContent || '').trim(), ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 };
    }));
  }
  const real = stops.filter(Boolean);
  check('every stop of the Tab key has a name and shows the focus', real.length > 20 && real.every((s) => s.name && s.ring), `${real.length} stops; without a name: ${real.filter((s) => !s.name).map((s) => s.a).join(' ') || 'none'}; without a ring: ${real.filter((s) => !s.ring).map((s) => s.a).join(' ') || 'none'}`);

  // Reduced motion: the interface moves at once, and the tree does not sway when left alone.
  const free0 = (await facts()).view.turn;
  await settle(8500);
  const free1 = (await facts()).view.turn;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The switch is read by the next frame the page draws, so the first number is read only after frames were drawn.
  await settle(400);
  await drawn(3);
  const calm = await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById('toast')).transitionDuration) + parseFloat(getComputedStyle(document.querySelector('#rail button')).transitionDuration));
  const turn0 = (await facts()).view.turn;
  await settle(8500);
  const turn1 = (await facts()).view.turn;
  check('reduced motion: transitions end at once and the tree does not sway when left alone', calm < 0.001 && turn0 === turn1, `transition seconds ${calm}; turn ${turn0} then ${turn1} after 8.5 s; with motion allowed the turn went from ${free0} to ${free1} in the same time`);
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !document.getElementById('loader') && document.getElementById('meta')?.textContent, null, { timeout: 120000 });
  const again = await facts();
  check('a reload starts from the design that was kept', again.meta === over.meta && again.design.ornaments.length === 0, again.meta);
  }
  check('the page raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
} catch (err) {
  check('the walk ran to its end', false, String(err).split('\n')[0]);
} finally {
  await cap.close();
}
// The whole check ends on the labels, then on the tiles, photo mode's name and the page for no WebGL, in windows of their own.
if (WHOLE) {
  try {
    await labels();
  } catch (err) {
    check('the label check ran to its end', false, String(err).split('\n')[0]);
  }
  await seen(['tiles', 'caption', 'nogl']);
}
finish();
