#!/usr/bin/env node
// npm run uicheck. A walk through the controls of the built interface, as checks: one line for each, and exit 1
// when any fails. Run after npm run build, one browser job at a time:
//   flock -w 1500 /tmp/ctb-browser.lock node tools/ui-check.mjs
import { openCapture } from './lib/browser.mjs';

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: String(detail) });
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
const settle = (ms = 250) => page.waitForTimeout(ms);
try {
  await page.waitForFunction(() => !document.getElementById('loader'), null, { timeout: 120000 });
  const start = await facts();
  check('the first view opens on Themes with nothing to undo', start.state === 'themes' && !start.undo && !start.redo, JSON.stringify(start.stats));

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

  await page.click('#rail [data-v="Ornaments"]');
  const before = await facts();
  check('the hint on Ornaments says how to hang', /branch/i.test(before.hint), before.hint);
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

  // Lights out: the switch says so and the room lamps fade over more than one frame.
  const lampsAt = () => page.evaluate(() => window.__CTB.moment?.()?.lamps ?? window.__CTB.info().lamps ?? null);
  const lamps = [await lampsAt()];
  await page.click('#btn-out');
  for (let i = 0; i < 6; i++) {
    await settle(350);
    lamps.push(await lampsAt());
  }
  const out = await page.evaluate(() => ({ checked: document.getElementById('btn-out').getAttribute('aria-checked'), view: window.__CTB.info().view.lightsOut }));
  check('lights out switches the view and the switch says so', out.checked === 'true' && out.view === true, JSON.stringify(out));
  const known = lamps.filter((v) => typeof v === 'number');
  check('the room lamps fade when the lights go out', known.length > 1 && known[known.length - 1] < known[0] && new Set(known).size > 2, `lamp levels read: ${lamps.join(', ')}`);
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
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('#photo .shutter')]);
  const photo = await facts();
  check('the shutter saves a PNG named for the app and its size', /^Christmas Tree Builder - Photo - \d+x\d+\.png$/.test(download.suggestedFilename()) && photo.state === 'photo', download.suggestedFilename());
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
  await page.keyboard.press('`');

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
  await settle(400);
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
  check('the page raised no error', cap.errors.length === 0, cap.errors.slice(0, 3).join(' | '));
} catch (err) {
  check('the walk ran to its end', false, String(err).split('\n')[0]);
} finally {
  await cap.close();
}
for (const r of results) console.log(`${r.ok ? 'ok     ' : 'FAILED '} ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`uicheck: ${results.length - failed} of ${results.length} checks hold`);
process.exit(failed ? 1 : 0);
