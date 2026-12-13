// The route of the visitor's pass (kit/07-QUALITY-BAR.md, Judged stills and frames; kit/REQUESTS.md row 85), as a
// list of steps, and the plain sums the recorder (tools/ui-pass.mjs) and its test share. Nothing here opens a
// browser or reads a file: the list is made from the catalogue of config/showcase.json and the words of
// src/ui/copy.ts, so a control is named by the words a visitor reads and by nothing else.
//
// The kit's route: open the live address; wait for the preloader; apply each theme; change species, height and snow;
// change bulb, colour, amount and motion; hang, move, copy and remove an ornament; fill the tree; set garland, topper,
// base and gifts; visit each room and flip its switches; lights out; photo; share link opened in a fresh browser.
//
// How the kit's words are read here:
//   "each"    every one of the list, in the catalogue's order, the one the walk began on last, so the walk goes on
//             from the tree it opened with (the themes, the rooms).
//   "change"  every other value in turn and then the first again (species, height, snow, bulb, colour, motion); the
//             amount is one press on its slider.
//   "set"     one other value (garland, topper, base), one gift more.

/** The parts of the route, in order. One part is one opening of the page (tools/ui-pass.mjs, --part). */
export const PARTS = ['open', 'themes', 'tree', 'lights', 'ornaments', 'trimmings', 'rooms', 'finish'];

/** How long the clip stays on a step after its press, in seconds of the page's clock. */
export const HOLD = {
  /** A press that changes one thing. */
  press: 1,
  /** A press inside a step of more than one press (select, then Move, then a branch). */
  between: 0.6,
  /** A theme plays for 0.8 s after a lead of 0.15 s (src/scenes/transitions.ts). */
  theme: 1.6,
  /** The tree turns for 1.5 s when its kind changes. */
  species: 2,
  /** A room dips for 0.5 s; its light may load. */
  room: 1.6,
  /** The lamps fade for 1 s. */
  lamps: 1.6,
  /** After the preloader has gone, and after the page opened by the link has shown its tree. */
  opened: 1,
  /** The most the preloader may take on the page's clock before the step is said not to have taken. */
  loaderMost: 30,
};

/** Where on its track the amount slider is pressed, as a share of its width from the left. */
export const AMOUNT_AT = 0.8;

/**
 * The three sizes of the pass, from `screens` of the config: the window, whether the browser has touch, and the
 * level named in the address. The level is the one the page itself picks on such a device (src/main.ts, pickLevel);
 * it is named so that the page's meter, which reads the time between frames, never steps the level down while the
 * recorder holds the clock.
 */
export function sizesOf(screens) {
  const at = (name) => {
    const s = screens?.[name];
    if (!Array.isArray(s) || !(s[0] >= 1) || !(s[1] >= 1)) throw new Error(`config/showcase.json has no screens.${name}`);
    return { width: s[0], height: s[1] };
  };
  return {
    desktop: { name: 'desktop', screen: 'desktop', ...at('desktop'), touch: false, level: 'high' },
    phone: { name: 'phone', screen: 'phone', ...at('phone'), touch: true, level: 'low' },
    tablet: { name: 'tablet', screen: 'tabletPortrait', ...at('tabletPortrait'), touch: true, level: 'medium' },
  };
}

/** The others of a list in its own order, then the one named: the order a "change" is walked in. */
export function othersThen(list, first) {
  return [...list.filter((x) => x !== first), ...(list.includes(first) ? [first] : [])];
}

const panel = (role, name, more = {}) => ({ within: 'panel', role, name, ...more });

/**
 * The route for a catalogue, in the words of `copy`. Every step:
 *   id      its name in the list.
 *   part    the part it belongs to.
 *   says    what a visitor does, in plain words.
 *   kind    how the recorder does it: open, press, slider, hang, move, copy, remove, save, link, fresh.
 *   control the control pressed, by role and words: { within, role, name, exact, group, pick }.
 *   expect  what the page's own info must say after it, for the step to have taken.
 *   hold    the seconds the clip stays on it.
 *   keeps   true where the page is left in a state a link cannot bring back (photo mode), so no sitting ends there.
 */
export function routeFor(cat, copy) {
  const steps = [];
  const add = (part, id, says, kind, more = {}) => steps.push({ id, part, says, kind, hold: HOLD.press, keeps: false, ...more });
  const first = cat.themes[0];
  const rail = (name) => ({ within: 'rail', role: 'button', name, exact: true });
  const openStep = (part, name) => add(part, `step:${name}`, `open ${name}`, 'press', { control: rail(name), expect: [{ path: 'view.step', is: name }] });

  add('open', 'preloader', 'open the address and wait for the preloader', 'open', { hold: HOLD.opened });

  for (const id of othersThen(cat.themes.map((t) => t.id), first.id)) {
    const t = cat.themes.find((x) => x.id === id);
    add('themes', `theme:${t.id}`, `apply the theme ${t.name}`, 'press', {
      control: panel('button', t.name),
      expect: [
        { path: 'design.species', is: t.species },
        { path: 'design.heightFt', is: t.heightFt },
        { path: 'design.snow', is: t.snow },
        { path: 'design.room', is: t.room },
        { path: 'design.bulb', is: t.bulb },
        { path: 'design.lightColour', is: t.colour },
        { path: 'design.motion', is: t.motion },
        { path: 'design.garland', is: t.garland ?? null },
        { path: 'design.topper', is: t.topper },
        { path: 'design.base', is: t.base },
      ],
      hold: HOLD.theme,
    });
  }

  openStep('tree', 'Tree');
  for (const id of othersThen(cat.species.map((s) => s.id), first.species)) {
    const s = cat.species.find((x) => x.id === id);
    add('tree', `species:${s.id}`, `change the tree to ${s.name}`, 'press', { control: panel('button', s.name), expect: [{ path: 'design.species', is: s.id }], hold: HOLD.species });
  }
  for (const h of othersThen(cat.heightsFt, first.heightFt)) {
    add('tree', `height:${h}`, `change the height to ${copy.panel.height(h)}`, 'press', { control: panel('button', copy.panel.height(h), { group: copy.tree.height, exact: true }), expect: [{ path: 'design.heightFt', is: h }] });
  }
  for (const id of othersThen(cat.snow.map((s) => s.id), first.snow)) {
    const s = cat.snow.find((x) => x.id === id);
    add('tree', `snow:${s.id}`, `change the snow to ${s.name}`, 'press', { control: panel('button', s.name), expect: [{ path: 'design.snow', is: s.id }] });
  }

  openStep('lights', 'Lights');
  for (const id of othersThen(cat.bulbs.map((b) => b.id), first.bulb)) {
    const b = cat.bulbs.find((x) => x.id === id);
    add('lights', `bulb:${b.id}`, `change the bulb to ${b.name}`, 'press', { control: panel('button', b.name), expect: [{ path: 'design.bulb', is: b.id }] });
  }
  for (const id of othersThen(cat.lightColours.map((c) => c.id).filter((c) => c !== 'custom'), first.colour)) {
    const c = cat.lightColours.find((x) => x.id === id);
    add('lights', `colour:${c.id}`, `change the color to ${c.name}`, 'press', { control: panel('button', c.name), expect: [{ path: 'design.lightColour', is: c.id }] });
  }
  add('lights', 'amount', `change the amount: a press on the ${copy.lights.amount} slider`, 'slider', { control: panel('slider', copy.lights.amount, { exact: true }), at: AMOUNT_AT, expect: [{ path: 'design.lights', changes: true }] });
  for (const id of othersThen(cat.lightMotions.map((m) => m.id), first.motion)) {
    const m = cat.lightMotions.find((x) => x.id === id);
    add('lights', `motion:${m.id}`, `change the motion to ${m.name}`, 'press', { control: panel('button', m.name, { group: copy.lights.motion, exact: true }), expect: [{ path: 'design.motion', is: m.id }] });
  }

  const tag = (name) => ({ within: 'tag', role: 'button', name, exact: true });
  openStep('ornaments', 'Ornaments');
  add('ornaments', 'hang', 'hang an ornament: a press on a free branch', 'hang', { expect: [{ path: 'design.ornaments.length', by: 1 }] });
  add('ornaments', 'move', `move it: ${copy.ornaments.move}, then a press on another branch`, 'move', { control: tag(copy.ornaments.move), expect: [{ path: 'design.ornaments.length', by: 0 }] });
  add('ornaments', 'copy', `copy it: ${copy.ornaments.duplicate}, then a press on another branch`, 'copy', { control: tag(copy.ornaments.duplicate), expect: [{ path: 'design.ornaments.length', by: 1 }] });
  add('ornaments', 'remove', `remove it: ${copy.ornaments.remove}`, 'remove', { control: tag(copy.ornaments.remove), expect: [{ path: 'design.ornaments.length', by: -1 }] });
  add('ornaments', 'fill', `fill the tree: ${copy.ornaments.fill}`, 'press', { control: panel('button', copy.ornaments.fill, { exact: true }), expect: [{ path: 'design.ornaments.length', more: true }] });

  const other = (list, now) => list.find((x) => x !== now) ?? list[0];
  openStep('trimmings', 'Garland');
  const garland = other(cat.garlands, first.garland);
  add('trimmings', 'garland', `set the garland to ${garland}`, 'press', { control: panel('button', garland), expect: [{ path: 'design.garland', is: garland }] });
  openStep('trimmings', 'Topper');
  const topper = other(cat.toppers, first.topper);
  add('trimmings', 'topper', `set the topper to ${topper}`, 'press', { control: panel('button', topper), expect: [{ path: 'design.topper', is: topper }] });
  openStep('trimmings', 'Base');
  const base = other(cat.bases, first.base);
  add('trimmings', 'base', `set the base to ${base}`, 'press', { control: panel('button', base), expect: [{ path: 'design.base', is: base }] });
  add('trimmings', 'gifts', `set the gifts: ${copy.base.more}`, 'press', { control: panel('button', copy.base.more, { exact: true }), expect: [{ path: 'design.gifts', by: 1 }] });

  openStep('rooms', 'Room');
  for (const id of othersThen(cat.rooms.map((r) => r.id), first.room)) {
    const r = cat.rooms.find((x) => x.id === id);
    add('rooms', `room:${r.id}`, `visit the room ${r.name}`, 'press', { control: panel('button', r.name), expect: [{ path: 'design.room', is: r.id }], hold: HOLD.room });
    r.switches.forEach((name, i) => {
      add('rooms', `switch:${r.id}:${i}`, `flip the switch ${name}`, 'press', { control: panel('switch', name, { exact: true }), expect: [{ path: `design.switches.${i}`, flips: true }] });
    });
  }

  const page = (role, name, more = {}) => ({ within: 'page', role, name, exact: true, ...more });
  add('finish', 'lights-out', `lights out: ${copy.bar.lightsOutTurnOff}`, 'press', { control: page('switch', copy.added.lightsOutSwitch), expect: [{ path: 'view.lightsOut', is: true }], hold: HOLD.lamps });
  // The last step of Room carries the same words on its main button; the bar's own button comes after it in the page.
  add('finish', 'photo', `photo: ${copy.bar.photo}`, 'press', { control: page('button', copy.bar.photo, { pick: 'last' }), expect: [{ path: 'view.photo', is: true }], keeps: true });
  add('finish', 'save', `${copy.photo.shutter}`, 'save', { control: page('button', copy.photo.shutter), expect: [], keeps: true });
  add('finish', 'link', `share: ${copy.photo.copyLink}`, 'link', { control: page('button', copy.photo.copyLink), expect: [], keeps: true });
  add('finish', 'fresh', 'open the share link in a fresh browser', 'fresh', { expect: [], hold: HOLD.opened });
  return steps;
}

/** A value of an object by its path of names and numbers: 'design.ornaments.length'. */
export function valueAt(object, path) {
  let v = object;
  for (const key of path.split('.')) {
    if (v === null || v === undefined) return undefined;
    v = v[key];
  }
  return v;
}

const show = (v) => (v === undefined ? 'nothing' : JSON.stringify(v));

/**
 * Whether a step took, read from what the page's own info said before the press and after it. Each line of `expect`
 * is one reading; the step took when every one holds. A step that expects nothing here is judged by its own kind in
 * the recorder. Returns { took, said }: `said` gives each reading with what was found.
 */
export function judge(expect, before, after) {
  const said = [];
  let took = true;
  for (const e of expect) {
    const was = valueAt(before, e.path);
    const now = valueAt(after, e.path);
    let ok;
    let want;
    if ('is' in e) {
      ok = JSON.stringify(now) === JSON.stringify(e.is);
      want = `is ${show(e.is)}`;
    } else if ('by' in e) {
      ok = typeof was === 'number' && typeof now === 'number' && now - was === e.by;
      want = e.by === 0 ? 'stays' : `goes ${e.by > 0 ? 'up' : 'down'} by ${Math.abs(e.by)}`;
    } else if (e.more) {
      ok = typeof was === 'number' && typeof now === 'number' && now > was;
      want = 'goes up';
    } else if (e.flips) {
      ok = typeof was === 'boolean' && typeof now === 'boolean' && now !== was;
      want = 'flips';
    } else if (e.changes) {
      ok = JSON.stringify(now) !== JSON.stringify(was);
      want = 'changes';
    } else {
      ok = false;
      want = 'has a reading this tool knows';
    }
    if (!ok) took = false;
    said.push(`${e.path} ${want}: ${ok ? '' : 'NOT SO, '}${show(was)} then ${show(now)}`);
  }
  return { took, said: said.join('; ') };
}

/** The frames a hold of so many seconds is at a frame rate: never fewer than one. */
export function framesOf(seconds, fps) {
  return Math.max(1, Math.round(seconds * fps));
}

/** The page's clock at a frame of the page, in milliseconds: the frame's number over the frame rate, with no sum that drifts. */
export function clockAt(frame, fps) {
  return (frame * 1000) / fps;
}

/**
 * The frames each step of a part is planned to take at a frame rate, before it is walked: the hold of each, and for
 * the steps of more than one press the holds between. The preloader and the page opened by the link take the frames
 * their loader needs, which is known only once walked; they are planned at the hold alone and marked `more`.
 */
export function planOf(steps, fps) {
  return steps.map((s) => {
    const presses = s.kind === 'move' || s.kind === 'copy' ? 2 : s.kind === 'remove' ? 1 : 0;
    const frames = framesOf(s.hold, fps) + presses * framesOf(HOLD.between, fps);
    return { id: s.id, part: s.part, frames, more: s.kind === 'open' || s.kind === 'fresh' };
  });
}

/** The verdict of a list of recorded steps against the route: the lines, the summary and the exit code. */
export function passVerdict(route, recorded) {
  const by = new Map(recorded.map((r) => [r.id, r]));
  const missing = route.filter((s) => !by.has(s.id));
  const took = recorded.filter((r) => r.verdict === 'took').length;
  const not = recorded.filter((r) => r.verdict === 'did not take');
  const unbuilt = recorded.filter((r) => r.verdict === 'not built');
  const whole = missing.length === 0;
  const frames = recorded.reduce((n, r) => n + r.frames, 0);
  let summary = `${recorded.length} of ${route.length} steps walked, ${frames} frames: ${took} took`;
  if (not.length) summary += `, ${not.length} did not take (${not.map((r) => r.id).join(', ')})`;
  if (unbuilt.length) summary += `, ${unbuilt.length} not built (${unbuilt.map((r) => r.id).join(', ')})`;
  if (!whole) summary += `; ${missing.length} not walked yet, the first ${missing[0].id}`;
  summary += '.';
  return { whole, summary, exit: !whole ? 2 : not.length || unbuilt.length ? 1 : 0 };
}

const cell = (text) => String(text).replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

/** The list of steps as a table in Markdown: each step with the frame it began at. */
export function stepsMd(head, recorded) {
  const lines = [...head, '', '| # | Part | Step | Began at frame | Frames | Verdict | What was read |', '| --- | --- | --- | --- | --- | --- | --- |'];
  recorded.forEach((r, i) => lines.push(`| ${i + 1} | ${cell(r.part)} | ${cell(r.says)} | ${r.frame} | ${r.frames} | ${cell(r.verdict)} | ${cell(r.said ?? '')} |`));
  return `${lines.join('\n')}\n`;
}
