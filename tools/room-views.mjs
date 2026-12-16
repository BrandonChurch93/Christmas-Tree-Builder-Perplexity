#!/usr/bin/env node
// npm run room:views -- [--only hero,hearth] [--tier preview] [--scale 1] [--look fraser,room] [--out out/work/rooms/views] [--size 1080x1920] [--frame window] [--set name=values;name=values] [--programs six] [--strand cool] [--lamps 100] [--glow 0.5] [--time 0.25] [--noflame] [--level medium] [--stance 0,-10,1] [--ratio 2]
// Draws the fixed study views of the Fireside Living Room (kit/shared/quality-bar.md, rule 51): one fixed design,
// the Classic Red and Gold theme, and fixed cameras. The hero, bare and lights out views take the camera and the
// design of the look unit's views of the same names (tools/look-views.mjs), so the two can be laid over each other.
// The cameras are in metres, the tree at the origin, y up. They do not follow the film's shots.
// One browser, one view after the other. Writes a PNG a view and views.json beside them.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openCapture, savePng, root } from './lib/browser.mjs';
import { VIEWS as LOOK_VIEWS, staleDist } from './look-views.mjs';
import { withModules } from './lib/load-ts.mjs';
import { keptWords } from './ui-review-lib.mjs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const cam = (position, target, fov, aperture = 0) => ({
  position, target, fov, aperture,
  focus: Math.hypot(position[0] - target[0], position[1] - target[1], position[2] - target[2]),
});
const same = (id) => {
  const v = LOOK_VIEWS.find((x) => x.id === id);
  if (!v) throw new Error(`room:views: the look views have no view named ${id}`);
  return { ...(v.design ? { design: v.design } : {}), ...(v.show ? { show: v.show } : {}), ...(v.camera ? { camera: v.camera } : {}), size: v.size };
};
const BARE = { lights: 0, ornaments: [], garland: null, gifts: 0 };

// The cameras of the room's own views are written in the room's frame (from the trunk, x right, z to the front). The
// room is turned about the trunk in the world (the plan's turn), so each is turned with it. With no turn nothing moves.
// The hearth close follows the plan: it stands 3.4 m out from the breast's face at 1.3 m up and looks at the breast's
// middle. Where the tree stands in front of the hearth it steps 1.4 m to the side away from the tree.
const { hearthCamera, withRoom } = await withModules(async (load) => {
  const { ROOM_PLANS, roomTurn } = await load('/src/world/rooms/plan.ts');
  const plan = ROOM_PLANS.living;
  const { cos: c, sin: s } = roomTurn(plan);
  const turn = (p) => (c === 1 ? p : [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s]);
  const withRoom = (camera) => ({ ...camera, position: turn(camera.position), target: turn(camera.target) });
  const hearth = plan.boxes.find((b) => b.name === 'hearth');
  if (!hearth) throw new Error('room:views: the living room plan has no box named hearth');
  const x = hearth.at[0] - plan.tree[0];
  const z = hearth.at[2] + hearth.size[2] / 2 - plan.tree[1];
  const near = Math.abs(x) < hearth.size[0] / 2 + 1;
  const side = near ? (x <= 0 ? -1.4 : 1.4) : 0.2;
  return { hearthCamera: withRoom(cam([x + side, 1.3, z + 3.4], [x, 1.25, z - 0.2], 44)), withRoom };
});

/**
 * The fixed views: the approved picture each is set beside, the part of it (crop: left, top, right, bottom as shares)
 * where the view is closer than the picture, the size, the design and the camera.
 * The scene cannot leave the tree out, so the room alone is seen from beside the tree, looking away from it.
 */
export const VIEWS = [
  // The lens read off S1e (the plan branch): it stands at the front left and looks into the corner where the tree stands.
  { id: 'corner', key: 'S1e', ...same('hero'), camera: withRoom(cam([-4.15, 1.03, 3.2], [0.272, 0.958, -0.856], 34.2)), note: 'the lens read off S1e' },
  { id: 'corner-out', key: 'S1-out', ...same('out'), camera: withRoom(cam([-4.15, 1.03, 3.2], [0.272, 0.958, -0.856], 34.2)), note: 'the lens read off S1e, lights out' },
  { id: 'corner-bare', key: 'S1-bare', ...same('bare'), camera: withRoom(cam([-4.15, 1.03, 3.2], [0.272, 0.958, -0.856], 34.2)), note: 'the lens read off S1e, the tree bare and dark' },
  { id: 'hero', key: 'S1e', ...same('hero'), note: 'the hero wide, the first view of the scene' },
  { id: 'bare', key: 'S1-bare', ...same('bare'), note: 'the bare tree in the room' },
  { id: 'out', key: 'S1-out', ...same('out'), note: 'lights out' },
  // A lens where the film sets its farthest outside the left wall's line (S03 frame 252: 1.87 m out, row 50), 1.57 m
  // short of the open front, looking at the tree: the left wall is left out for it, and the floor, the ceiling and
  // the back wall must go on under it. The height and the angle are this tool's, not the film's.
  { id: 'outside-left', key: 'S1e', ...same('hero'), camera: withRoom(cam([-6.37, 1.4, 1.28], [0, 1.1, 0], 40)), hide: 'left wall', note: 'from outside the left wall, where the shell goes on' },
  { id: 'outside-left-back', key: 'S1e', ...same('hero'), camera: withRoom(cam([-6.37, 1.4, 1.28], [-4.2, 1.2, -1.65], 60)), hide: 'left wall', note: 'from the same place, toward the back wall where it goes on under the left wall\'s line' },
  // The card's loop (src/film/loop.ts): a still lens on the hero's line, 7.79 m before the trunk for the
  // film's 7.5 ft tree, eye at half of 1.16 times the tree's height, 50 mm at 16 to 9 (22.9 degrees up and down).
  // By the plan it stands 6.91 m deep and 1.24 m outside the left wall's line, so the long left wall stands
  // between it and the tree. Drawn twice: with the walls as the scene's own rule leaves them for this lens (the rule
  // opens a wall a still lens stands behind, so this is the left wall left out once that rule is in), and with the
  // left wall left out by this tool whatever the rule says.
  { id: 'loop', key: 'S1e', ...same('hero'), size: [1600, 900], camera: cam([0, 1.326, 7.79], [0, 1.326, 0], 22.9), note: 'the loop\'s still lens, the walls as the scene\'s rule leaves them' },
  { id: 'loop-open', key: 'S1e', ...same('hero'), size: [1600, 900], camera: cam([0, 1.326, 7.79], [0, 1.326, 0], 22.9), hide: 'left wall', note: 'the loop\'s still lens, the left wall left out by this tool' },
  // No approved picture and no other lens here shows the left wall. This one stands 0.6 m right of the trunk and 3.2 m
  // before it and looks at the wall's middle, so the wall, its ceiling line and its corner at the shelves are in frame.
  { id: 'leftwall', key: 'S1e', ...same('hero'), size: [1600, 893], camera: withRoom(cam([0.6, 1.35, 3.2], [-4.5, 1.35, 0.4], 50)), note: 'the left wall, the one wall of bare plaster, and its corner with the back wall, from beside the tree' },
  { id: 'leftwall-bare', key: 'S1-bare', ...same('bare'), size: [1600, 893], camera: withRoom(cam([0.6, 1.35, 3.2], [-4.5, 1.35, 0.4], 50)), note: 'the left wall, the tree bare and dark' },
  // The far half past the open front, straight on with the tree behind the lens, lights out: the left wall's step
  // where the baked room ends and the far half's one level begins shows here (Decision (274) point 3).
  { id: 'far', key: 'S1e', ...same('hero'), camera: withRoom(cam([-0.8, 1.35, 1.2], [-0.8, 1.35, 9], 60)), note: 'the far wall straight on past the open front, lit' },
  { id: 'far-out', key: 'S1-out', ...same('out'), camera: withRoom(cam([-0.8, 1.35, 1.2], [-0.8, 1.35, 9], 60)), note: 'the far wall straight on past the open front, lights out' },
  { id: 'room', key: 'S1e', size: [1600, 893], design: BARE, camera: withRoom(cam([-0.8, 1.35, 6.3], [-0.8, 1.2, -1.2], 30)), note: 'the whole room from past its open front (the tree cannot be left out)' },
  { id: 'hearth', key: 'S1e', size: [748, 1200], design: BARE, camera: hearthCamera, crop: [0.16, 0, 0.48, 0.92], note: 'the hearth close, following the plan' },
  { id: 'hearth-out', key: 'S1-out', size: [748, 1200], design: BARE, show: { lightsOut: true }, camera: hearthCamera, crop: [0.16, 0, 0.48, 0.92], note: 'the hearth close, lights out' },
  // The window stands in the right wall (plan z 2.2 to 3.3, sill 0.55, head 2.3) since the plan followed S1e. This
  // lens stands 3.3 m in from that wall, square to it, at the window's middle.
  { id: 'window', key: 'S1e', size: [580, 1200], design: BARE, camera: withRoom(cam([-2.3, 1.43, 1.1], [1.0, 1.43, 1.1], 40)), crop: [0.74, 0.05, 0.91, 0.68], note: 'the window close' },
  // The floor close, where the fire's glow lies on the boards before the hearth (the hearth's middle stands 0.88 m
  // left of the trunk, its slab's front 0.75 m behind it): from above, low along the boards toward the fire, and
  // the boards between the lit tree and the hearth.
  { id: 'floor-hearth', key: 'S1e', size: [1200, 800], design: BARE, camera: withRoom(cam([-1.5, 0.9, 0.9], [-0.99, 0, -0.45], 42)), note: 'the boards before the hearth, from above' },
  { id: 'floor-low', key: 'S1e', size: [1200, 800], design: BARE, camera: withRoom(cam([-1.6, 0.2, 1.6], [-0.99, 0.1, -0.75], 36)), note: 'low along the boards toward the fire' },
  { id: 'floor-tree', key: 'S1e', ...same('hero'), size: [1200, 800], camera: withRoom(cam([-2.0, 1.0, 1.2], [-0.9, 0, 0.2], 40)), note: 'the boards between the lit tree and the hearth' },  // The armchair close, from the room's open front on the hearth's side: its front, its near arm and its back.
  // The boards under the window, between the tree and the armchair, from above beside the tree: where the window's
  // gleam lies on the boards. No approved picture has this lens, so its numbers serve before and after only.
  { id: 'floor-window', key: 'S1e', ...same('hero'), size: [1200, 800], camera: withRoom(cam([-0.9, 2.2, 1.1], [0.8, 0, 1.1], 40)), note: 'the boards under the window, from above; no approved picture has this lens, so its numbers serve before and after only' },
  { id: 'chair', key: 'S1e', ...same('hero'), size: [1200, 900], camera: withRoom(cam([-1.6, 1.1, 3.6], [0.3, 0.42, 1.8], 26)), note: 'the armchair close' },
];

if (process.argv[1] && process.argv[1].endsWith('room-views.mjs')) {
  const only = arg('only', null)?.split(',');
  // A word this tool does not know, or a view after --only that is not in its list, ends the run with one line and
  // draws nothing: passed over in silence, a mistyped word left --only empty and the whole list was drawn.
  const WORDS = ['only', 'tier', 'scale', 'look', 'out', 'size', 'frame', 'set', 'strand', 'lamps', 'lights', 'glow', 'time', 'noflame', 'level', 'nudge', 'programs', 'stance', 'ratio'];
  const unknownWord = process.argv.slice(2).find((a) => a.startsWith('--') && !WORDS.includes(a.slice(2)));
  if (unknownWord) { console.error(`room:views: no word ${unknownWord}; it knows ${WORDS.map((w) => `--${w}`).join(' ')}. Nothing drawn.`); process.exit(1); }
  if (process.argv.includes('--only') && (!only || only[0].startsWith('--'))) { console.error('room:views: --only names no view. Nothing drawn.'); process.exit(1); }
  const unknownView = only?.find((id) => !VIEWS.some((v) => v.id === id));
  if (unknownView !== undefined) { console.error(`room:views: no view named ${unknownView}; it has ${VIEWS.map((v) => v.id).join(', ')}. Nothing drawn.`); process.exit(1); }
  const tier = arg('tier', 'preview');
  const scale = Number(arg('scale', '1'));
  const look = arg('look', 'fraser,room');
  // --programs six (or none, or all) draws the room with that many surface kinds on a program of their own, by the
  // address's word (src/world/rooms/roomSettings.ts, RoomPrograms). Left out, the settings' own value is drawn.
  const programs = arg('programs', null);
  if (programs && !['all', 'six', 'none'].includes(programs)) { console.error(`room:views: --programs knows all, six and none, not ${programs}. Nothing drawn.`); process.exit(1); }
  const programsWord = programs ? `&roomPrograms=${programs}` : '';
  // --set uSheetGain=1,0,0,0;uFireReach=1,2,0.1;uFirs.0=0.4,0.3,0.06 tries values on the room's uniforms for this run only. What is kept
  // is written into src/world/rooms/roomSettings.ts by hand.
  const tries = (arg('set', '') || '').split(';').filter(Boolean).map((t) => { const [name, v] = t.split('='); return { name, values: v.split(',').map(Number) }; });
  // --size 1080x1920 draws every view asked for at that size and not at its own, to see one view at the film's sizes.
  const sized = arg('size', '') ? arg('size', '').split('x').map(Number) : null;
  // --ratio 2 with --size draws the picture at twice the window's pixels each way while the app frames the view for
  // the window named by --size: what a screen of ratio 2 shows beside a screen of ratio 1, through one lens. Two
  // sizes asked by --size alone are two windows, and the app frames each its own way (pipeline/rooms/sharpness.md).
  const ratio = Number(arg('ratio', '1'));
  if (!(ratio >= 1)) throw new Error(`room:views: --ratio takes a number of 1 or more, not ${arg('ratio', '')}`);
  if (ratio !== 1 && !sized) throw new Error('room:views: --ratio needs --size, the window the app frames the view for');
  // With a size asked for, a view with no camera of its own is drawn as the visitor's photo of that size (the app's
  // Save image: the scene framed for a window that is the frame, and for a photo frame that is all of it), so the
  // tool shows what the photo shows. --frame window draws it as the app's window of that size, where an upright
  // window keeps room for the sheet that this tool does not draw; such a picture is named an app window in the
  // record and on the line it prints.
  const frame = arg('frame', 'photo');
  if (frame !== 'photo' && frame !== 'window') throw new Error(`room:views: --frame takes photo or window, not ${frame}`);
  // --strand cool draws every view asked for under that colour set of the lights and not under the design's own
  // (warm white), to see what a strand of another colour does to the room.
  const strand = arg('strand', '');
  // --lamps 100 draws every view asked for at that setting of the visitor's lamps (0 to 100; Dark 8, Evening 62,
  // Bright 100 in src/app/design.ts) and not at the design's own. A view with the lights out has no lamps at any setting.
  const lampsAsked = arg('lamps', '');
  const lamps = lampsAsked === '' ? null : Number(lampsAsked);
  if (lamps !== null && !(lamps >= 0 && lamps <= 100)) throw new Error(`room:views: --lamps takes a number from 0 to 100, not ${lampsAsked}`);
  // --lights 50 draws every view asked for with that many bulbs on the strand (a stop of the amount slider; 0 is
  // the strand taken off) and not the design's own, to see whether the room's light follows the strand.
  const lightsAsked = arg('lights', '');
  const lights = lightsAsked === '' ? null : Number(lightsAsked);
  if (lights !== null && !(lights >= 0)) throw new Error(`room:views: --lights takes a number of bulbs, not ${lightsAsked}`);
  const glow = arg('glow', '') === '' ? null : Number(arg('glow', ''));
  // --noflame draws every view asked for with the fire's flame sheets not drawn, for this run only: the brick and the
  // back behind the flame can then be read as painted, the fire's light on them unchanged. A study switch, not a
  // setting: nothing in the app asks for it.
  const noFlame = process.argv.includes('--noflame');
  // --stance 0,-10,1 draws every view that has no lens of its own as the visitor stands: the turn round the tree
  // and the tilt in degrees (src/app/view.ts: -10 looks up as far as it goes, 15 down) and how close (0 the first
  // view, 1 the closest). Left out, the first view. It needs --size, so that the app frames the view for a window.
  const stanceAsked = arg('stance', '');
  const stance = stanceAsked === '' ? null : stanceAsked.split(',').map(Number);
  if (stance && (stance.length !== 3 || stance.some((n) => !Number.isFinite(n)))) throw new Error(`room:views: --stance takes turn,tilt,closer, not ${stanceAsked}`);
  if (stance && !arg('size', '')) throw new Error('room:views: --stance needs --size, the window the app frames the view for');
  // --nudge 0.00175 moves the lens of every view that has its own so many metres to its right, the target with it, so
  // the whole picture slides by that much: two stills a part of a pixel apart show what crawls when the lens moves.
  const nudge = Number(arg('nudge', '0'));
  const sideways = (camera, by) => {
    const f = camera.target.map((t, i) => t - camera.position[i]);
    const r = [-f[2], 0, f[0]];
    const l = Math.hypot(r[0], r[2]) || 1;
    const move = (at) => [at[0] + (r[0] / l) * by, at[1], at[2] + (r[2] / l) * by];
    return { ...camera, position: move(camera.position), target: move(camera.target) };
  };
  const dir = arg('out', join(root, 'out', 'work', 'rooms', 'views'));
  mkdirSync(dir, { recursive: true });
  const stale = staleDist();
  if (stale) {
    console.error(`room:views: dist/ is older than ${stale}. It would draw the last build, not the code as it is. Run npm run build first.`);
    process.exit(1);
  }
  const record = [];
  // --level medium draws the views asked for at that level of the app (high, medium, low): the live page with the
  // level named in its address, and each view as the visitor's photo, which is drawn at the level. A maker's still
  // is drawn at high whatever the level (row 92), so it cannot show a level. Only views with no lens of their own.
  const level = arg('level', null);
  if (level && !['high', 'medium', 'low'].includes(level)) throw new Error(`room:views: no level named ${level}`);
  const cap = await openCapture(level ? { mode: 'live', query: `level=${level}&scene=blockout&look=${look}${programsWord}` } : { query: `format=preview&scene=blockout&look=${look}${programsWord}` });
  // The live page is opened by a look word, and by a programs word where one is asked. A release build closes both
  // on every page but the capture page (src/app/doors.ts) and goes to a visitor's page, which draws the release's
  // own of each: the views would then show another room than the one asked for, and say nothing. So the tool
  // reads the address the page stands at and stops with one line where a word is gone (./ui-review-lib.mjs).
  // The capture page keeps both, in every build.
  if (level) await keptWords(cap, { look: null, ...(programs ? { roomPrograms: null } : {}) });
  try {
    for (const view of VIEWS) {
      if (only && !only.includes(view.id)) continue;
      const v = nudge && view.camera ? { ...view, camera: sideways(view.camera, nudge) } : view;
      const size = sized ? { width: Math.round(sized[0] * ratio), height: Math.round(sized[1] * ratio) } : { width: Math.round(v.size[0] * scale), height: Math.round(v.size[1] * scale) };
      // The room's baked light sheets load after the page opens: wait until none is still on its way.
      await cap.page.waitForFunction(() => !window.__CTB_ROOM_LIGHT || window.__CTB_ROOM_LIGHT.pending === 0, { timeout: 15000 }).catch(() => {});
      if (glow !== null) {
        // --glow 0.5 holds the room's side of the tree's glow at that strength of the strand for this run only: the
        // room's light is drawn as under half the strand, while the tree in the picture keeps all its bulbs.
        await cap.page.evaluate((g) => {
          const u = window.__CTB_ROOM_UNIFORMS;
          if (!u) throw new Error('the room has no uniforms to set: is the switch on');
          Object.defineProperty(u.uTree, 'value', { get: () => g, set: () => {}, configurable: true });
        }, glow);
      }
      if (tries.length) {
        await cap.page.evaluate((tries) => {
          const u = window.__CTB_ROOM_UNIFORMS;
          if (!u) throw new Error('the room has no uniforms to set: is the switch on');
          // The window's own uniforms (the night, the flakes) and the flame's stand beside the room's; uFirs.2 names
          // the third of a list.
          const more = { ...(window.__CTB_ROOM_OUTSIDE ?? {}), ...(window.__CTB_ROOM_FLAME ?? {}) };
          for (const t of tries) {
            const [name, index] = t.name.split('.');
            const at = u[name] ?? more[name];
            if (!at) throw new Error(`the room has no uniform named ${name}`);
            if (index !== undefined) at.value[Number(index)].set(...t.values);
            else if (typeof at.value === 'number') at.value = t.values[0];
            else at.value.set(...t.values);
          }
        }, tries);
      }
      // A view may leave out every piece of the room whose name starts so (hide: 'left wall'), as the film leaves
      // out a wall its lens stands behind; a view without it has them all back.
      await cap.page.evaluate((hide) => {
        const g = window.__CTB_ROOM_GROUP;
        for (const child of window.__CTB_ROOM_LEFT_OUT ?? []) child.visible = true;
        window.__CTB_ROOM_LEFT_OUT = [];
        if (!hide) return;
        if (!g) throw new Error('the room hands over no pieces to leave out: is the switch on');
        for (const child of g.children) if (child.visible && child.name.startsWith(hide)) { child.visible = false; window.__CTB_ROOM_LEFT_OUT.push(child); }
        // A piece the scene's own rule has left out already (a wall the last view's lens stood behind) counts as
        // found: it is out, and the scene puts it back by its own rule, not this tool.
        if (!g.children.some((child) => child.name.startsWith(hide))) throw new Error(`the room has no piece whose name starts with ${hide}`);
      }, v.hide ?? null);
      if (noFlame) {
        const hidden = await cap.page.evaluate(() => {
          const g = window.__CTB_ROOM_GROUP;
          if (!g) throw new Error('the room hands over no pieces to leave out: is the switch on');
          let n = 0;
          g.traverse((child) => {
            const u = child.material && child.material.uniforms;
            if (u && u.uFlame && u.uSeed && u.uThin) { child.visible = false; n += 1; }
          });
          return n;
        });
        if (!hidden) throw new Error('room:views: --noflame found no flame sheet to leave out');
      }
      const started = Date.now();
      if (level && v.camera) throw new Error(`room:views: --level draws the app's own view; ${v.id} has a lens of its own`);
      const result = await cap.page.evaluate(async ({ v, size, tier, strand, lamps, lights, stance, windowed, at, level, pane }) => {
        const api = window.__CTB;
        if (!level) api.setFormat(size);
        // With a size asked for (--size, the formats) the scene is told its window too, and that the photo frame is
        // all of it, so that a view with no camera of its own is framed as the app's photo of that size is (as an
        // app window under --frame window). The study views at their own sizes keep the framing of the look unit's
        // views of the same names, so that the two can still be laid over each other.
        if (windowed) {
          api.setWindow(pane);
          api.setPhotoFrame(windowed === 'photo' ? { x: 0, y: 0, width: pane.width, height: pane.height } : null);
        }
        api.setDiagnostic('final');
        api.setTheme('classic');
        if (v.design || strand || lamps !== null || lights !== null) api.setDesign({ ...api.info().design, ...(v.design ?? {}), ...(strand ? { lightColour: strand } : {}), ...(lamps !== null ? { lamps } : {}), ...(lights !== null ? { lights } : {}) });
        // Under --level the view's photo word is set true: a photo being framed keeps the tree still
        // (src/app/easing.ts), where the live page left alone 6 s sways it up to 2 degrees each way. The word stops
        // the sway only over half a second of the app's clock, and the first frame after it still plays the sway
        // whole, so the photo waits on the page's own frames below, not on the wall (Decision (398)).
        api.setView({ ...(api.info().view ?? {}), lightsOut: false, turn: 0, tilt: 0, closer: 0, ...(v.show ?? {}), ...(stance && !v.camera ? { turn: stance[0], tilt: stance[1], closer: stance[2] } : {}), ...(level ? { photo: true } : {}) });
        if (level) {
          // The turn asked for is read here, before any frame of the page can play the sway onto the view.
          const asked = api.info().view.turn;
          // The room's swap to the level's files is waited for. Then frames of the page are waited for until the
          // view's turn reads the turn asked for on two frames in a row, after the first frame that followed the
          // word: the sway is out and the tree stands where the view says. 60 s at most, and no photo if it never
          // does. Then the photo is taken as the visitor takes it.
          // The stop stood at 15 s. On a busy machine (a load of 3.8 on 2 processors) a frame of the page took
          // near 4 s and the six frames the rest needs ran past it, three times on Dec 14. The rest's own rule is
          // unchanged; only the wall's patience is longer.
          await api.ready;
          const from = performance.now();
          let frames = 0;
          let still = 0;
          let last = asked;
          while (still < 2 || frames < 3) {
            if (performance.now() - from > 60000) throw new Error(`room:views: the tree did not come to rest in 60 s under --level: the view's turn reads ${last} where ${asked} was asked, after ${frames} frames`);
            await new Promise((done) => requestAnimationFrame(() => done()));
            frames += 1;
            last = api.info().view.turn;
            still = last === asked ? still + 1 : 0;
          }
          const waited = Math.round(performance.now() - from);
          const shot = await api.photo(size, tier, at);
          const { png, ...rest } = shot;
          window.__CTB_ROOM_SHOT = png;
          return { ...rest, treeShare: null, level: api.info().level, rest: { frames, ms: waited, turn: api.info().view.turn } };
        }
        const out = await api.still({ tier, time: at, ...(v.camera ? { camera: v.camera } : {}) });
        // How much of the picture's height the whole tree's box takes (the topper's tip to the base and the gifts),
        // where the scene can say (it can with a window).
        const box = windowed ? api.treeBox() : null;
        return { ...out, treeShare: box ? (box.bottom - box.top) / pane.height : null };
      }, { v, size, tier, strand, lamps, lights, stance, windowed: sized ? frame : '', at: Number(arg('time', '0')), level, pane: sized ? { width: sized[0], height: sized[1] } : size });
      const file = join(dir, `${v.id}.png`);
      if (level) {
        if (result.level !== level) throw new Error(`room:views: the page stands at ${result.level}, not at ${level}`);
        const data = await cap.page.evaluate(() => window.__CTB_ROOM_SHOT);
        writeFileSync(file, Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
      } else await savePng(cap.page, file);
      const seconds = (Date.now() - started) / 1000;
      // Framed as: the study view's own lens, the visitor's photo of the size asked for, or the app's window of it.
      const framed = !sized || v.camera ? 'own lens' : frame === 'photo' ? 'photo' : 'app window, the sheet\'s place empty';
      const share = result.treeShare === null ? '' : `  the tree ${result.treeShare.toFixed(3)} of the height`;
      record.push({ id: v.id, key: v.key, note: v.note, look, file: file.slice(root.length + 1), ...size, framed, treeShare: result.treeShare, tier, seconds, samples: result.samples, drawCalls: result.drawCalls, trianglesDrawn: result.trianglesDrawn, ...(level ? { rest: result.rest } : {}) });
      console.log(`${v.id.padEnd(7)} beside ${v.key.padEnd(9)} ${size.width}x${size.height}  ${seconds.toFixed(1)} s  ${result.drawCalls} draw calls  ${result.trianglesDrawn} triangles${sized ? `  ${framed}${share}` : ''}${level ? `  at rest after ${result.rest.frames} frames, ${result.rest.ms} ms, turn ${result.rest.turn}` : ''}`);
    }
  } finally {
    await cap.close();
  }
  if (cap.errors.length) console.log('errors on the page:\n' + cap.errors.join('\n'));
  writeFileSync(join(dir, 'views.json'), JSON.stringify(record, null, 1) + '\n');
  if (cap.errors.length) process.exit(1);
}
