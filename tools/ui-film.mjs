#!/usr/bin/env node
// The interface in the film, by hand and through the film's own hook (--hand and --hook run one part alone): opens the capture page, draws a still,
// calls the film's show (src/ui/film.ts) with a state written here for each of the six interface shots, and pictures
// the page. Run after npm run build, one browser job at a time:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-film.mjs
//   node tools/ui-film.mjs --land        the picked card's ring over its 0.16 s, by hand (alone)
//   node tools/ui-film.mjs --land-hook   the same through the film's hook, around a pick of the cut (alone), with the
//                                        card that is left giving its ring back over the same frames (row 79)
// Writes out/work/ui/film/<shot>.png and checks, one line each: the same frame asked twice and after another frame is
// the same picture to the last byte; no state takes no pixel; every face is loaded; the capture at half size is the
// same layout scaled.
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { openCapture, openFilm } from './lib/browser.mjs';
import { picturesWaiting } from './ui-pictures-lib.mjs';
import { filmPickFrame } from './ui-review-lib.mjs';
import { withModules } from './lib/load-ts.mjs';

const OUT = 'out/work/ui/film';
// The film's panel holds the release list (decision (791)). This tool's six shots are written against the whole
// catalogue (S13 opens the Themes step, which the release list has not), so its pages ask for the whole list by the
// panel's one word (src/app/release.ts). Turning its shots to the release list is owed.
const PANEL = 'panel=whole';
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: String(detail) });
const state = (more) => ({ shot: 'S05', step: null, picked: null, lightsOut: false, photo: false, pressedFor: null, ...more });
const pick = (words, ageSeconds, more = {}) => ({ index: 0, id: null, words, ageSeconds, ...more });

// The six interface shots: the theme shown, the view of the scene, and the film's state at one moment of each.
const SHOTS = [
  { code: 'S05', theme: 'classic', view: { step: 'Lights' }, ui: state({ shot: 'S05', step: 'light', picked: pick('Warm white', 0.6) }) },
  { code: 'S07', theme: 'classic', view: { step: 'Ornaments' }, tag: true, ui: state({ shot: 'S07', step: 'ornament', picked: pick('Mercury, red, mirror finish', 0.6) }) },
  { code: 'S13', theme: 'scandi', view: { step: 'Themes' }, ui: state({ shot: 'S13', step: 'theme', picked: pick('Scandinavian', 0.6) }) },
  { code: 'S14', theme: 'classic', view: { step: 'Tree' }, ui: state({ shot: 'S14', step: 'tree', picked: pick('Fraser Fir', 0.6) }) },
  { code: 'S19', theme: 'classic', view: { step: 'Themes', lightsOut: true }, ui: state({ shot: 'S19', lightsOut: true }) },
  { code: 'S20', theme: 'classic', view: { step: 'Themes', lightsOut: true }, ui: state({ shot: 'S20', lightsOut: true }) },
  // The first frame after the photo (row 58): the print stands in the picture and the interface draws nothing.
  { code: 'S20-after', theme: 'classic', view: { step: 'Themes', lightsOut: true }, nothing: true, ui: state({ shot: 'S20', lightsOut: true, photo: true, pressedFor: 1 / 30 }) },
];

async function run(viewport, format, save) {
  const cap = await openCapture({ query: `scene=blockout&format=${format}&${PANEL}`, viewport, mode: 'capture' });
  const page = cap.page;
  const hashes = {};
  // THE PICTURES AT EACH ASKING. The tiles and swatches of a step carry pictures (img.pic, src/ui/tiles.ts) that the
  // page loads lazily; a picture is shown (class `in`) once its file has loaded whole and is taken out of the page
  // when its file fails. Counted by the one helper (tools/ui-pictures-lib.mjs) straight after the film's show has answered, before the page is pictured: how many
  // pictures stand in the markup, how many of them neither stand whole nor have failed, and how many of those take
  // place on the page. A frame taken while one in sight still waits shows the drawn shape in the picture's place.
  const asked = [];
  const draw = async (shot) => {
    const { ui, showMs, own } = await page.evaluate(async ({ shot, viewport }) => {
      const api = window.__CTB;
      api.setWindow(viewport);
      api.setTheme(shot.theme);
      api.setView({ ...api.info().view, selected: null, lightsOut: false, ...shot.view });
      const design = api.info().design;
      const ui = structuredClone(shot.ui);
      if (shot.tag) {
        // The picked ornament: one in sight, the nearest to the middle of what the panel leaves free.
        let best = null;
        for (const o of design.ornaments) {
          const p = api.place(o.at);
          if (!p) continue;
          const d = (p.x - viewport.width * 0.68) ** 2 + (p.y - viewport.height * 0.5) ** 2;
          if (!best || d < best.d) best = { at: o.at, d };
        }
        ui.picked.at = best ? best.at : null;
      }
      await api.still();
      // How long the show took by the page's own clock is told beside the count, and held to nothing.
      const from = performance.now();
      await window.__CTB_FILM_UI({ ui, design, seconds: 1 });
      const showMs = Math.round(performance.now() - from);
      // The picked ornament's own design name, for the label's check: the label is the ornament's name, never the pick's words.
      return { ui, showMs, own: ui.picked && typeof ui.picked.at === 'number' ? (design.ornaments.find((o) => o.at === ui.picked.at)?.design ?? null) : null };
    }, { shot, viewport });
    // Counted in the page by the one helper, straight after the show has answered and before the page is pictured.
    const pictures = { ...(await page.evaluate(picturesWaiting)), showMs };
    asked.push({ code: shot.code, ...pictures });
    const png = await page.screenshot({ type: 'png' });
    // The picture as the canvas holds it is read beside the page's, to tell a change of the scene from one of the
    // interface. Nothing on the page is touched between frames: no layer is hidden to picture the other alone.
    const picture = await page.evaluate(() => window.__CTB.png());
    const sha = (v) => createHash('sha256').update(v).digest('hex');
    return { ui, own, png, hash: sha(png), picture: sha(picture), pictures };
  };
  try {
    for (const shot of SHOTS.filter((s) => save || ['S05', 'S07', 'S20', 'S20-after'].includes(s.code))) {
      const got = await draw(shot);
      hashes[shot.code] = got;
      if (save) await writeFile(`${OUT}/${shot.code}.png`, got.png);
      if (shot.nothing) {
        const gone = await page.evaluate(() => {
          const app = document.getElementById('app');
          return { display: app ? getComputedStyle(app).display : 'none', rects: app ? app.getClientRects().length : 0, top: document.elementFromPoint(1800, 60)?.id ?? '' };
        });
        check(`${shot.code} at ${viewport.width} by ${viewport.height}: from the first frame after the photo the interface draws nothing, the camera button too`, gone.display === 'none' && gone.rects === 0, `display ${gone.display}; ${gone.rects} boxes; at the camera button's place the page has "${gone.top}"`);
        continue;
      }
      const facts = await page.evaluate(() => {
        const app = document.getElementById('app');
        const box = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
        const seen = [...app.querySelectorAll('#panel, #hud-tl .pill, #hud-tr > *, #hud-tr [data-a], #hud-bl .pill, #hud-br .pill, #marker .mk-tag, #hint, #toast, #loader')].filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && Number(getComputedStyle(el).opacity) > 0);
        const moving = [...app.querySelectorAll('*')].filter((el) => { const cs = getComputedStyle(el); return cs.transitionDuration.split(',').some((d) => parseFloat(d) > 0) || cs.animationName !== 'none'; }).length;
        return {
          film: app.dataset.film, layout: app.dataset.layout, state: app.dataset.state, root: box(app), panel: document.getElementById('panel').getClientRects().length ? box(document.getElementById('panel')) : null,
          seen: seen.map((el) => el.id || el.dataset.a || el.className), moving, anims: document.getAnimations().length,
          tag: document.querySelector('#marker .mk-tag')?.textContent ?? '', tagBox: document.querySelector('#marker').hidden ? null : box(document.querySelector('#marker .ring')),
          out: document.getElementById('btn-out').getAttribute('aria-checked'),
          fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/['"]/g, '')} ${f.weight}`).sort(), faces: [...new Set([...app.querySelectorAll('*')].filter((el) => el.getClientRects().length && el.textContent.trim()).map((el) => getComputedStyle(el).fontFamily.split(',')[0].replace(/['"]/g, '').trim()))],
        };
      });
      const scale = viewport.width / 1920;
      const name = `${shot.code} at ${viewport.width} by ${viewport.height}`;
      if (shot.ui.step) {
        check(`${name}: the wide panel is open on the step, scaled from 1920 by 1080`, facts.film === 'panel' && facts.layout === 'wide' && facts.state === shot.view.step.toLowerCase() && facts.panel && Math.abs(facts.panel.w - 592 * scale) <= 1 && facts.seen.includes('panel'), `layout ${facts.layout}; state ${facts.state}; panel ${JSON.stringify(facts.panel)}; drawn: ${facts.seen.join(', ')}`);
      } else {
        const only = shot.ui.shot === 'S20' ? ['photo'] : ['btn-out'];
        const rest = facts.seen.filter((s) => !only.includes(s) && !/^pill/.test(String(s)));
        check(`${name}: only the control the shot is about is drawn, no panel`, facts.panel === null && only.every((s) => facts.seen.includes(s)) && rest.length === 0 && (shot.ui.shot === 'S20' || facts.out === 'true'), `drawn: ${facts.seen.join(', ')}; lights out switch ${facts.out}`);
      }
      if (shot.tag) check(`${name}: the tag sits on the picked ornament with the ornament's own name, not the words of the pick (decision (1118))`, typeof got.own === 'string' && got.own !== '' && facts.tag.startsWith(`${got.own} `) && !facts.tag.includes(shot.ui.picked.words) && facts.tagBox && got.ui.picked.at !== null, `tag "${facts.tag}" on hang point ${got.ui.picked.at}, whose design is "${got.own}"; the pick's words "${shot.ui.picked.words}"; ring ${JSON.stringify(facts.tagBox)}`);
      check(`${name}: nothing is left moving`, facts.moving === 0 && facts.anims === 0, `${facts.moving} elements with a transition or an animation; ${facts.anims} animations running`);
      check(`${name}: every face it uses is loaded`, facts.faces.every((f) => facts.fonts.some((l) => l.startsWith(f))), `faces used: ${facts.faces.join(', ')}; loaded: ${facts.fonts.join(', ')}`);
    }
    // The same frame again, after other frames, and asked twice in a row.
    for (const code of ['S05', 'S07', 'S20']) {
      const shot = SHOTS.find((s) => s.code === code);
      const once = await draw(shot);
      const twice = await draw(shot);
      const was = hashes[code];
      const cut = (h) => h.slice(0, 10);
      check(`${code} at ${viewport.width} by ${viewport.height}: asked again after other frames, and twice in a row, the page is the same to the last byte, picture and interface`, once.hash === was.hash && twice.hash === was.hash, `page ${cut(was.hash)} then ${cut(once.hash)} and ${cut(twice.hash)}; the picture under it (the scene's, not the interface's) ${cut(was.picture)} then ${cut(once.picture)} and ${cut(twice.picture)}`);
    }
    // No state: the root is hidden and takes no pixel.
    const none = await page.evaluate(async () => {
      await window.__CTB.still();
      await window.__CTB_FILM_UI({ ui: null, design: window.__CTB.info().design, seconds: 2 });
      const app = document.getElementById('app');
      return { display: getComputedStyle(app).display, rects: app.getClientRects().length, top: document.elementFromPoint(40, 40)?.id };
    });
    if (save) await writeFile(`${OUT}/none.png`, await page.screenshot({ type: 'png' }));
    check(`no interface at ${viewport.width} by ${viewport.height}: the root is hidden and takes no pixel`, none.display === 'none' && none.rects === 0 && none.top === 'view', JSON.stringify(none));
    check(`the page raised no error at ${viewport.width} by ${viewport.height}`, cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
    // Held: the film's show waits for every picture in its markup (src/ui/film-pictures.ts), so none waits at any
    // asking, the first in a fresh page too. The line says, asking by asking in their order, what waited.
    check(`the interface's pictures at ${viewport.width} by ${viewport.height}, at each asking in its order: none waits when the frame is taken (those that neither stand whole nor have failed, of those in the markup, and how many of them in sight)`, asked.length > 0 && asked.every((a) => a.waiting === 0), asked.map((a) => `${a.code} ${a.waiting} of ${a.all} (${a.inSight} in sight), the show ${a.showMs} ms`).join('; '));
  } catch (err) {
    check(`the run at ${viewport.width} by ${viewport.height} reached its end`, false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}

// The film's own hook: the page hands the real show to the film (src/main.ts), and a frame asked through
// __CTB.frame draws the interface for the shot it falls in. One frame of the first interface shot after the first
// bulb and one of the clean shot before it, as npm run determinism picks them. A run is a fresh load that asks for
// the interface frame, then the clean frame and the interface frame again (--cycles times); every picture of the
// interface frame in every run must be the same to the last byte.
//   node tools/ui-film.mjs --hook                      one run at the preview format and one at hd
//   node tools/ui-film.mjs --hook --runs 10            ten runs at each
//   --formats preview  --cycles 3  --css "<rules>"     for looking into a fault (the rules are added to the page)
const argOf = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 && process.argv[at + 1] ? process.argv[at + 1] : fallback;
};
async function hook(format, runs, cycles, css) {
  const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
  const shots = JSON.parse(readFileSync(cfg.film.shotsFile, 'utf8')).shots ?? [];
  const i = shots.findIndex((x, n) => n > 0 && !!x.ui && !shots[n - 1].ui && x.f0 >= cfg.film.landmarks.firstBulbFrame);
  const mid = (x) => Math.floor((x.f0 + x.f1) / 2);
  // --frames 660,390 names another interface frame and clean frame.
  const given = argOf('frames', '').split(',').filter(Boolean).map(Number);
  const shown = given[0] ?? mid(shots[i]);
  const clean = given[1] ?? mid(shots[i - 1]);
  const code = shots.find((x) => x.f0 <= shown && shown <= x.f1)?.code ?? String(shown);
  const list = [shown];
  for (let n = 0; n < cycles; n += 1) list.push(clean, shown);
  const sitting = async () => {
    const cap = await openFilm({ format, size: cfg.formats[format], query: `scene=blockout&${PANEL}` });
    try {
      if (css) await cap.page.addStyleTag({ content: css });
      const out = [];
      for (const f of list) {
        const res = await cap.page.evaluate(({ f }) => window.__CTB.frame(f, 'preview'), { f });
        const seen = await cap.page.evaluate(() => {
          const app = document.getElementById('app');
          const panel = document.getElementById('panel');
          return { root: getComputedStyle(app).display, panel: !!panel && panel.getClientRects().length > 0, step: document.querySelector('#rail .on')?.textContent?.trim() ?? null };
        });
        const shot = await cap.page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide', scale: 'device' });
        out.push({ frame: f, hash: res.hash, shown: res.interface, ...seen, page: createHash('sha256').update(shot).digest('hex').slice(0, 16), shot });
      }
      return { out, errors: cap.errors.slice() };
    } finally {
      await cap.close();
    }
  };
  const at = `through the film's hook at ${format}, frame ${shown} (${code})`;
  try {
    const all = [];
    for (let n = 0; n < runs; n += 1) all.push(await sitting());
    const first = all[0].out[0];
    const want = first.page;
    const seen = new Map();
    let good = 0;
    let saved = false;
    for (const run of all) {
      const mine = run.out.filter((x) => x.frame === shown);
      const ok = mine.every((x) => x.page === want && x.hash === first.hash);
      if (ok) good += 1;
      for (const x of mine) {
        seen.set(x.page, (seen.get(x.page) ?? 0) + 1);
        if (x.page !== want && !saved) { await writeFile(`${OUT}/hook-${code}-${format}-other.png`, x.shot); saved = true; }
      }
    }
    await writeFile(`${OUT}/hook-${code}-${format}.png`, first.shot);
    const cleans = all.flatMap((run) => run.out.filter((x) => x.frame === clean));
    const errors = all.flatMap((run) => run.errors);
    check(`${at}: the film asks for the interface and the real panel is drawn`, first.shown === true && first.root !== 'none' && first.panel, `interface ${first.shown}; root ${first.root}; panel ${first.panel}; step ${first.step}`);
    check(`${at}: the page is the same picture on every fresh load and asked again after a clean frame`, good === runs, `${good} of ${runs} runs repeat (${cycles} time${cycles === 1 ? '' : 's'} asked again in each); page pictures seen: ${[...seen].map(([h, n]) => `${h} ${n} times`).join(', ')}; the scene under it ${first.hash}${css ? `; with the rules ${css}` : ''}`);
    check(`${at.replace(`frame ${shown} (${code})`, `frame ${clean} (a clean shot)`)}: the root is hidden`, cleans.every((x) => x.shown === false && x.root === 'none'), `${cleans.length} asked`);
    check(`${at}: the page raised no error`, errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (err) {
    check(`the run ${at} reached its end`, false, String(err).split('\n')[0]);
  }
}

// The picked card's ring (--land, by hand; --land-hook, through the film's hook). The ring lands over 0.16 s from the
// seconds since the pick: 1 px pale on the pick's frame, 2 px gold from 0.16 s on, and from then on the page is to the
// last byte the page with no landing (a pick that names no card, which marks nothing).
const shaOf = (v) => createHash('sha256').update(v).digest('hex');
const ringOf = (text) => {
  const m = /rgba?\(([^)]+)\)\s+0px 0px 0px ([\d.]+)px inset/.exec(text ?? '');
  if (!m) return null;
  const c = m[1].split(',').map((x) => Number(x));
  return { r: c[0], g: c[1], b: c[2], a: c[3] ?? 1, w: Number(m[2]) };
};
const nearRing = (got, want) => !!got && Math.abs(got.w - want.w) <= 0.002 && Math.abs(got.r - want.r) <= 1 && Math.abs(got.g - want.g) <= 1 && Math.abs(got.b - want.b) <= 1 && Math.abs(got.a - want.a) <= 0.01;
const readCards = () => {
  const app = document.getElementById('app');
  // The film's page mounts no interface until a frame first shows one (src/ui/film.ts): a frame read before that
  // has nothing to read, and says so.
  if (!app) return { none: true, on: [], marked: [], ring: null, rest: null, box: null, tick: null, name: null, w: '', c: '', left: [], rings: {}, lw: '', lc: '' };
  const on = [...app.querySelectorAll('#panel .tile.on')];
  const ring = (el) => (el ? getComputedStyle(el.querySelector('.ph'), '::after').boxShadow : null);
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const marked = [...app.querySelectorAll('[data-land]')];
  const card = on.find((el) => ['lightColour', 'theme', 'species'].includes(el.dataset.a));
  const other = app.querySelector('#panel .tile:not(.on)');
  return {
    on: on.map((el) => `${el.dataset.a} ${el.dataset.v}`), marked: marked.map((el) => `${el.dataset.a} ${el.dataset.v}`),
    ring: ring(card), rest: ring(other), box: card ? box(card.querySelector('.ph')) : null,
    tick: card ? getComputedStyle(card.querySelector('.ck')).opacity : null, name: card ? getComputedStyle(card.querySelector('.cp b, .nm')).color : null,
    w: app.style.getPropertyValue('--film-ring-w'), c: app.style.getPropertyValue('--film-ring-c'),
    // The card that is left (row 79): the cards marked as left, the ring of every card a cue can name, and the values set.
    left: [...app.querySelectorAll('[data-left]')].map((el) => `${el.dataset.a} ${el.dataset.v}`),
    rings: Object.fromEntries([...app.querySelectorAll('#panel .tile')].filter((el) => ['lightColour', 'theme', 'species'].includes(el.dataset.a)).map((el) => [`${el.dataset.a} ${el.dataset.v}`, ring(el)])),
    lw: app.style.getPropertyValue('--film-left-w'), lc: app.style.getPropertyValue('--film-left-c'),
  };
};

async function land() {
  const viewport = { width: 1920, height: 1080 };
  const cap = await openCapture({ query: `scene=blockout&format=hd&${PANEL}`, viewport, mode: 'capture' });
  const page = cap.page;
  const draw = async (id, ageSeconds) => {
    await page.evaluate(async ({ id, ageSeconds, viewport }) => {
      const api = window.__CTB;
      api.setWindow(viewport);
      api.setTheme('scandi');
      api.setView({ ...api.info().view, selected: null, lightsOut: false, step: 'Themes' });
      await api.still();
      await window.__CTB_FILM_UI({ ui: { shot: 'S13', step: 'theme', picked: { index: 0, id, words: 'Scandinavian', ageSeconds }, lightsOut: false, photo: false, pressedFor: null }, design: api.info().design, seconds: 1 });
    }, { id, ageSeconds, viewport });
    const png = await page.screenshot({ type: 'png' });
    return { ...(await page.evaluate(readCards)), png, hash: shaOf(png) };
  };
  // Where two pictures of the page differ: the box of the pixels that are not the same.
  const differs = (a, b, box) => page.evaluate(async ({ a, b, box }) => {
    const data = async (b64) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const g = c.getContext('2d');
      g.drawImage(bmp, 0, 0);
      return g.getImageData(0, 0, bmp.width, bmp.height);
    };
    const p = await data(a);
    const q = await data(b);
    let x0 = p.width, y0 = p.height, x1 = -1, y1 = -1, n = 0, deep = 0;
    for (let i = 0; i < p.data.length; i += 4) {
      if (p.data[i] === q.data[i] && p.data[i + 1] === q.data[i + 1] && p.data[i + 2] === q.data[i + 2]) continue;
      const x = (i / 4) % p.width, y = Math.floor(i / 4 / p.width);
      n += 1; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      // Deep: more than 5 pixels in from every edge of the card's picture. A ring of 2 px reaches 2 px in along a side
      // and just under 4 px in from both sides at once where the corner of .5rem turns.
      if (box && x > box.x + 5 && x < box.x + box.w - 6 && y > box.y + 5 && y < box.y + box.h - 6) deep += 1;
    }
    return { n, x0, y0, x1, y1, deep };
  }, { a: a.toString('base64'), b: b.toString('base64'), box });
  try {
    const plain = await draw(null, 0.6);
    const ages = [['0 s', 0], ['one frame', 1 / 30], ['0.08 s', 0.08], ['four frames', 4 / 30], ['0.16 s', 0.16], ['five frames', 5 / 30], ['0.6 s', 0.6]];
    const got = {};
    for (const [name, age] of ages) got[name] = await draw('scandi', age);
    const again = await draw('scandi', 0);
    const after = await draw('scandi', 0.6);
    await writeFile(`${OUT}/land-0.png`, got['0 s'].png);
    await writeFile(`${OUT}/land-008.png`, got['0.08 s'].png);
    await writeFile(`${OUT}/land-016.png`, got['0.16 s'].png);
    const gold = { w: 2, r: 217, g: 174, b: 106, a: 1 };
    const pale = { w: 1, r: 255, g: 255, b: 255, a: 0.08 };
    const say = (g) => `ring "${g.ring}", marked ${g.marked.join(', ') || 'none'}, width set "${g.w}", colour set "${g.c}"`;
    check('the landing at 0 s: the picked card\'s ring is 1 px pale, the ring of a card not picked', nearRing(ringOf(got['0 s'].ring), pale) && got['0 s'].ring === got['0 s'].rest && got['0 s'].marked.join() === 'theme scandi', say(got['0 s']));
    check('the landing at 0.08 s: the ring is 1.802 px, rgba(217.73, 175.56, 108.88, 0.8182)', nearRing(ringOf(got['0.08 s'].ring), { w: 1.802, r: 217.73, g: 175.56, b: 108.88, a: 0.8182 }) && got['0.08 s'].w === '1.802px', say(got['0.08 s']));
    const widths = ['0 s', 'one frame', '0.08 s', 'four frames'].map((n) => ringOf(got[n].ring)?.w ?? 0);
    check('the landing grows on each frame of the five: wider at one frame, at 0.08 s and at four frames', widths.every((w, i) => i === 0 || w > widths[i - 1]) && widths[3] < 2, `widths ${widths.join(', ')} px`);
    for (const name of ['0.16 s', 'five frames', '0.6 s']) {
      const g = got[name];
      check(`the landing at ${name}: the ring is the page's own 2 px gold, no card is marked, no value is left, and the page is to the last byte the page with no landing`, nearRing(ringOf(g.ring), gold) && g.marked.length === 0 && g.w === '' && g.c === '' && g.hash === plain.hash, `${say(g)}; page ${g.hash.slice(0, 10)}, with no landing ${plain.hash.slice(0, 10)}`);
    }
    check('the landing asked again after other frames is the same picture to the last byte, and leaves nothing on the frame after it', again.hash === got['0 s'].hash && after.hash === plain.hash && after.marked.length === 0, `0 s ${got['0 s'].hash.slice(0, 10)} then ${again.hash.slice(0, 10)}; 0.6 s after it ${after.hash.slice(0, 10)}, with no landing ${plain.hash.slice(0, 10)}`);
    check('the tick and the brighter name stand whole from the pick\'s own frame', got['0 s'].tick === got['0.6 s'].tick && got['0 s'].name === got['0.6 s'].name && got['0 s'].tick !== null, `tick opacity ${got['0 s'].tick} at 0 s and ${got['0.6 s'].tick} at 0.6 s; name ${got['0 s'].name} and ${got['0.6 s'].name}`);
    const box = got['0 s'].box;
    for (const name of ['0 s', '0.08 s']) {
      const d = await differs(got[name].png, plain.png, box);
      // The card's picture begins and ends inside a pixel, and that pixel is shared with what is beside it: one pixel of room.
      const inside = !!box && d.n > 0 && d.deep === 0 && d.x0 >= Math.floor(box.x) - 1 && d.y0 >= Math.floor(box.y) - 1 && d.x1 <= Math.ceil(box.x + box.w) && d.y1 <= Math.ceil(box.y + box.h);
      check(`the landing at ${name}: only the picked card's ring differs from the page with no landing (along the edge of the card's picture, none deeper than 5 pixels in)`, inside, `${d.n} pixels differ, from ${d.x0}, ${d.y0} to ${d.x1}, ${d.y1}, ${d.deep} of them deep inside; the card's picture is at ${box ? `${box.x.toFixed(2)}, ${box.y.toFixed(2)}, ${box.w.toFixed(2)} by ${box.h.toFixed(2)}` : 'none'}`);
    }
    check('the landing by hand raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the landing by hand reached its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}

// Through the film's hook: the frames around a pick of the cut, as the film itself gives them. The pick is found in
// the film's own cues (filmPick below); --frames names another frame by hand. A frame was written here once (the
// second theme of S13) and went stale when the light show took the place of shots 13 to 18 (decision (897)).
// The pick the land hook reads, from the film's own cues (decisions (897), (898)): the cut changes, so no frame is
// written here. Best a pick that takes the ring from another card; else the first pick of a card; else null.
async function filmPick() {
  const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
  return withModules(async (load) => {
    const { loadConfig } = await load('/src/core/config.ts');
    const { buildTimeline } = await load('/src/film/timeline.ts');
    const { filmInterfaceAt } = await load('/src/film/interfaceCues.ts');
    const config = loadConfig();
    const tl = buildTimeline(JSON.parse(readFileSync(cfg.film.shotsFile, 'utf8')), config);
    return filmPickFrame((f) => filmInterfaceAt(tl, f / tl.grid.fps, config.catalogue), tl.frames);
  });
}

async function landHook() {
  const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
  // --frames names the pick's frame by hand; without it the film's own cues say where a card is picked.
  const named = argOf('frames', '');
  const found = named ? null : await filmPick();
  if (!named && !found) {
    check("through the film's hook: the cut of today holds no pick of a card in an interface shot, so there is no landing to read", true, 'nothing read; --frames names a frame by hand');
    return;
  }
  const pick = named ? Number(named) : found.frame;
  const takes = named ? true : found.kind === 'takes';
  check(`through the film's hook: the pick read is frame ${pick}${found ? `, ${found.card} in ${found.shot}, found in the film's own cues` : ', named by hand'}`, Number.isInteger(pick) && pick > 0, takes ? (found ? `it takes the ring from ${found.left}` : 'taken as a pick that leaves another card') : 'THE CUT HOLDS NO PICK THAT TAKES THE RING FROM ANOTHER CARD: the three lines of the card that is left are not counted');
  const cap = await openFilm({ format: 'preview', size: cfg.formats.preview, query: `scene=blockout&${PANEL}` });
  try {
    const rows = [];
    for (const f of [pick - 1, pick, pick + 2, pick + 4, pick + 5, pick + 12, pick]) {
      const res = await cap.page.evaluate(({ f }) => window.__CTB.frame(f, 'preview'), { f });
      const shot = await cap.page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide', scale: 'device' });
      rows.push({ f, shown: res.interface, ...(await cap.page.evaluate(readCards)), page: shaOf(shot).slice(0, 12) });
    }
    const at = (f) => rows.find((r) => r.f === f);
    // Said plainly where a frame holds no interface: the film's page mounts none until a frame first shows one.
    const bare = rows.filter((r) => r.none);
    check(`through the film's hook, the pick of frame ${pick}: the pick's frame and the five read after it show the interface`, rows.filter((r) => r.f >= pick).every((r) => !r.none && r.shown), bare.length ? `no interface on the page at ${bare.map((r) => r.f).join(', ')}${bare.some((r) => r.f >= pick) ? ': this frame is no pick of a card in the cut of today' : ' (before the pick: nothing was mounted yet)'}` : 'the interface is on the page at every frame read');
    const say = rows.map((r) => `${r.f}: on ${r.on.join(', ') || 'none'}; marked ${r.marked.join(', ') || 'none'}; ring ${r.ring}; page ${r.page}`).join(' | ');
    check(`through the film's hook, the pick of frame ${pick}: the picked card is on and marked on the pick's frame and the four after it, and its ring grows`, [pick, pick + 2, pick + 4].every((f) => at(f).marked.length === 1 && at(f).on.includes(at(f).marked[0])) && (ringOf(at(pick).ring)?.w ?? 9) === 1 && (ringOf(at(pick + 2).ring)?.w ?? 0) > 1 && (ringOf(at(pick + 4).ring)?.w ?? 0) > (ringOf(at(pick + 2).ring)?.w ?? 9), say);
    check(`through the film's hook, the pick of frame ${pick}: from the fifth frame after it no card is marked and the ring is the page's own 2 px gold`, [pick + 5, pick + 12].every((f) => at(f).marked.length === 0 && nearRing(ringOf(at(f).ring), { w: 2, r: 217, g: 174, b: 106, a: 1 }) && at(f).w === ''), `${pick + 5}: ${at(pick + 5).ring}; ${pick + 12}: ${at(pick + 12).ring}`);
    check(`through the film's hook, the pick of frame ${pick}: the frame before the pick marks no card`, at(pick - 1).marked.length === 0, `on ${at(pick - 1).on.join(', ') || 'none'}; ring ${at(pick - 1).ring}`);
    // The card that is left: the card that was on the frame before the pick gives its ring back over the same frames.
    if (takes) {
      const was = at(pick - 1).on.find((c) => /^(lightColour|theme|species) /.test(c)) ?? '';
      const leftW = (f) => ringOf(at(f).rings[was])?.w ?? 0;
      const sayLeft = [pick - 1, pick, pick + 2, pick + 4, pick + 5, pick + 12].map((f) => `${f}: left ${at(f).left.join(', ') || 'none'}; ring ${at(f).rings[was]}; set "${at(f).lw}" "${at(f).lc}"`).join(' | ');
      check(`through the film's hook, the pick of frame ${pick}: the card that is left (${was}) is marked on the pick's frame and the four after it, is not on, and its ring goes from 2 px gold thinner on each`, was !== '' && [pick, pick + 2, pick + 4].every((f) => at(f).left.join() === was && !at(f).on.includes(was)) && nearRing(ringOf(at(pick).rings[was]), { w: 2, r: 217, g: 174, b: 106, a: 1 }) && leftW(pick + 2) < 2 && leftW(pick + 4) < leftW(pick + 2) && leftW(pick + 4) > 1, sayLeft);
      check(`through the film's hook, the pick of frame ${pick}: from the fifth frame after it no card is marked as left, no value is left, and that card's ring is the page's own 1 px pale`, [pick + 5, pick + 12].every((f) => at(f).left.length === 0 && at(f).lw === '' && at(f).lc === '' && nearRing(ringOf(at(f).rings[was]), { w: 1, r: 255, g: 255, b: 255, a: 0.08 })), sayLeft);
      check(`through the film's hook, the pick of frame ${pick}: the frame before the pick marks no card as left and the card is on with the 2 px gold ring`, at(pick - 1).left.length === 0 && nearRing(ringOf(at(pick - 1).rings[was]), { w: 2, r: 217, g: 174, b: 106, a: 1 }), sayLeft);
    }
    const twice = rows.filter((r) => r.f === pick);
    check(`through the film's hook, the pick of frame ${pick}: asked again after other frames the page is the same picture`, twice.length === 2 && twice[0].page === twice[1].page, twice.map((r) => r.page).join(' then '));
    check('the landing through the film\'s hook raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
  } catch (err) {
    check('the landing through the film\'s hook reached its end', false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}

await mkdir(OUT, { recursive: true });
const LAND = process.argv.includes('--land') || process.argv.includes('--land-hook');
if (process.argv.includes('--land')) await land();
if (process.argv.includes('--land-hook')) await landHook();
// The film's own size is the run. --half adds the capture at half size (three of the shots): there the layout is the
// same scaled, but a frame asked again differs by a few levels across the panel, which is not solved yet.
if (!LAND && !process.argv.includes('--hook')) {
  await run({ width: 1920, height: 1080 }, 'hd', true);
  if (process.argv.includes('--half')) await run({ width: 960, height: 540 }, 'preview', false);
}
// --hand runs the part by hand alone, so each half fits one short hold of the browser's lock on a loaded machine.
if (!LAND && !process.argv.includes('--hand')) for (const format of argOf('formats', 'preview,hd').split(',')) await hook(format, Number(argOf('runs', '1')), Number(argOf('cycles', '1')), argOf('css', ''));
for (const r of results) console.log(`${r.ok ? 'ok     ' : 'FAILED '} ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`uifilm: ${results.length - failed} of ${results.length} checks hold`);
process.exit(failed ? 1 : 0);
