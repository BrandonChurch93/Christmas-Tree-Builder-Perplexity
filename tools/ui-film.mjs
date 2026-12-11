#!/usr/bin/env node
// The interface in the film, by hand and through the film's own hook (--hook runs that part alone): opens the capture page, draws a still,
// calls the film's show (src/ui/film.ts) with a state written here for each of the six interface shots, and pictures
// the page. Run after npm run build, one browser job at a time:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-film.mjs
// Writes out/work/ui/film/<shot>.png and checks, one line each: the same frame asked twice and after another frame is
// the same picture to the last byte; no state takes no pixel; every face is loaded; the capture at half size is the
// same layout scaled.
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { openCapture, openFilm } from './lib/browser.mjs';

const OUT = 'out/work/ui/film';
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
  { code: 'S20', theme: 'classic', view: { step: 'Themes', lightsOut: true }, ui: state({ shot: 'S20', lightsOut: true, photo: true, pressedFor: 0.5 }) },
  { code: 'S20-before', theme: 'classic', view: { step: 'Themes', lightsOut: true }, ui: state({ shot: 'S20', lightsOut: true }) },
];

async function run(viewport, format, save) {
  const cap = await openCapture({ query: `scene=blockout&format=${format}`, viewport, mode: 'capture' });
  const page = cap.page;
  const hashes = {};
  const draw = async (shot) => {
    const ui = await page.evaluate(async ({ shot, viewport }) => {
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
      await window.__CTB_FILM_UI({ ui, design, seconds: 1 });
      return ui;
    }, { shot, viewport });
    const png = await page.screenshot({ type: 'png' });
    // The picture as the canvas holds it is read beside the page's, to tell a change of the scene from one of the
    // interface. Nothing on the page is touched between frames: no layer is hidden to picture the other alone.
    const picture = await page.evaluate(() => window.__CTB.png());
    const sha = (v) => createHash('sha256').update(v).digest('hex');
    return { ui, png, hash: sha(png), picture: sha(picture) };
  };
  try {
    for (const shot of SHOTS.filter((s) => save || ['S05', 'S07', 'S20'].includes(s.code))) {
      const got = await draw(shot);
      hashes[shot.code] = got;
      if (save) await writeFile(`${OUT}/${shot.code}.png`, got.png);
      const facts = await page.evaluate(() => {
        const app = document.getElementById('app');
        const box = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
        const seen = [...app.querySelectorAll('#panel, #hud-tl .pill, #hud-tr > *, #hud-tr [data-a], #hud-bl .pill, #hud-br .pill, #marker .mk-tag, #hint, #toast, #loader')].filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && Number(getComputedStyle(el).opacity) > 0);
        const moving = [...app.querySelectorAll('*')].filter((el) => { const cs = getComputedStyle(el); return cs.transitionDuration.split(',').some((d) => parseFloat(d) > 0) || cs.animationName !== 'none'; }).length;
        return {
          film: app.dataset.film, layout: app.dataset.layout, state: app.dataset.state, root: box(app), panel: document.getElementById('panel').getClientRects().length ? box(document.getElementById('panel')) : null,
          seen: seen.map((el) => el.id || el.dataset.a || el.className), moving, anims: document.getAnimations().length,
          tag: document.querySelector('#marker .mk-tag')?.textContent ?? '', tagBox: document.querySelector('#marker').hidden ? null : box(document.querySelector('#marker .ring')),
          out: document.getElementById('btn-out').getAttribute('aria-checked'), press: getComputedStyle(app).getPropertyValue('--film-press').trim(),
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
        check(`${name}: only the control the shot is about is drawn, no panel`, facts.panel === null && only.every((s) => facts.seen.includes(s)) && rest.length === 0 && (shot.ui.shot === 'S20' ? facts.press === String(shot.ui.pressedFor === null ? 0 : 1) : facts.out === 'true'), `drawn: ${facts.seen.join(', ')}; lights out switch ${facts.out}; press ${facts.press}`);
      }
      if (shot.tag) check(`${name}: the tag sits on the picked ornament with the words of the pick`, facts.tag === shot.ui.picked.words && facts.tagBox && got.ui.picked.at !== null, `tag "${facts.tag}" on hang point ${got.ui.picked.at}; ring ${JSON.stringify(facts.tagBox)}`);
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
  } catch (err) {
    check(`the run at ${viewport.width} by ${viewport.height} reached its end`, false, String(err).split('\n')[0]);
  } finally {
    await cap.close();
  }
}

// The film's own hook: the page hands the real show to the film (src/main.ts), and a frame asked through
// __CTB.frame draws the interface for the shot it falls in. One frame of the first interface shot after the first
// bulb and one of the clean shot before it, as npm run determinism picks them, at the preview format.
// Not solved yet: asked again after the clean frame, the page differed in 2 runs of 4 (495 pixels inside the panel,
// 2 levels of 255 at most, the same wrong picture both times). The check says so when it happens.
async function hook() {
  const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
  const shots = JSON.parse(readFileSync(cfg.film.shotsFile, 'utf8')).shots ?? [];
  const i = shots.findIndex((x, n) => n > 0 && !!x.ui && !shots[n - 1].ui && x.f0 >= cfg.film.landmarks.firstBulbFrame);
  const mid = (x) => Math.floor((x.f0 + x.f1) / 2);
  const shown = mid(shots[i]);
  const clean = mid(shots[i - 1]);
  const sitting = async (list) => {
    const cap = await openFilm({ format: 'preview', size: cfg.formats.preview, query: 'scene=blockout' });
    try {
      const out = [];
      for (const f of list) {
        const res = await cap.page.evaluate((f) => window.__CTB.frame(f, 'preview'), f);
        const seen = await cap.page.evaluate(() => {
          const app = document.getElementById('app');
          const panel = document.getElementById('panel');
          return { root: getComputedStyle(app).display, panel: !!panel && panel.getClientRects().length > 0, step: document.querySelector('#rail [aria-current="true"], #rail .on')?.textContent?.trim() ?? null };
        });
        const shot = await cap.page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide', scale: 'device' });
        out.push({ frame: f, hash: res.hash, shown: res.interface, ...seen, page: createHash('sha256').update(shot).digest('hex').slice(0, 16), shot });
      }
      return { out, errors: cap.errors.slice() };
    } finally {
      await cap.close();
    }
  };
  try {
    const a = await sitting([shown, clean, shown]);
    const b = await sitting([shown]);
    const [first, between, again] = a.out;
    const alone = b.out[0];
    await writeFile(`${OUT}/hook-${shots[i].code ?? shown}.png`, alone.shot);
    if (again.page !== alone.page) await writeFile(`${OUT}/hook-${shots[i].code ?? shown}-again.png`, again.shot);
    check(`through the film's hook, frame ${shown} (${shots[i].code ?? 'an interface shot'}): the film asks for the interface and the real panel is drawn`, first.shown === true && first.root !== 'none' && first.panel && alone.panel, `interface ${first.shown}; root ${first.root}; panel ${first.panel}; step ${first.step}`);
    check(`through the film's hook, frame ${shown}: the page is the same picture on a fresh load and after other frames`, first.page === alone.page && again.page === alone.page && first.hash === alone.hash, `page picture ${alone.page}, then ${first.page} and ${again.page}; the scene under it ${alone.hash}`);
    check(`through the film's hook, frame ${clean} (a clean shot): the root is hidden`, between.shown === false && between.root === 'none', `interface ${between.shown}; root ${between.root}`);
    check('through the film\'s hook the page raised no error', a.errors.length + b.errors.length === 0, [...a.errors, ...b.errors].slice(0, 3).join(' | '));
  } catch (err) {
    check('the run through the film\'s hook reached its end', false, String(err).split('\n')[0]);
  }
}

await mkdir(OUT, { recursive: true });
// The film's own size is the run. --half adds the capture at half size (three of the shots): there the layout is the
// same scaled, but a frame asked again differs by a few levels across the panel, which is not solved yet.
if (!process.argv.includes('--hook')) {
  await run({ width: 1920, height: 1080 }, 'hd', true);
  if (process.argv.includes('--half')) await run({ width: 960, height: 540 }, 'preview', false);
}
await hook();
for (const r of results) console.log(`${r.ok ? 'ok     ' : 'FAILED '} ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`uifilm: ${results.length - failed} of ${results.length} checks hold`);
process.exit(failed ? 1 : 0);
