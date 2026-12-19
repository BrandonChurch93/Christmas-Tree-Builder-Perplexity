// The eight steps of the panel and the sheet, as markup. The structure and the class names are the approved mock's
// (references/drafts/mock/mock.js, VIEW), so its style sheet lays them out as on the approved screens; the names come
// from the catalogue and the words from ./copy. A control says what it does in `data-a` (the action) and `data-v` (the
// value); ./mount hands those to ./actions. Pure: nothing here reads the page, and tests/ui-steps.test.ts reads the markup.
import { colourHex, defaultCustomLight, familyOf, lampName, type Catalogue, type Design } from '../app/design';
import { THEMES_STEP, finishesFor, fitKind } from '../app/release';
import type { Kind } from '../scenes/placing';
import { countsOf, noStrand, themeOf, type Ctx } from './actions';
import { CANDLE, lightStops, stopOf } from './amount';
import { bulbArt, strandArt, themeArt } from './art';
import { baseArt, garlandArt, roomArt, snowArt, speciesArt, topperArt } from './choice-art';
import { finishArt, ornamentArt } from './ornament-art';
import { garlandPicture, lookPicture, tileDrawnColour, tileGains, tilePicture, tileRow, tintFilters, waistOf, type Gains, type Tints } from './tiles';
import { GARLAND_TILES, LOOK_TILES, TILES, TILE_WAISTS, TINTS, TINT_ON, TINT_OVER, TINT_RULES, type GarlandRow, type LookRow, type TileRow } from './tiles-list';
import { copy } from './copy';
import { icon, type IconName } from './icons';

// The pictures on the tiles are drawn from colours until the units that make the real ones exist; the finishes all
// show one ball. Until then the panel and the sheet stand in for the approved ones in that respect.
export const STAND_IN_FOR = ['ui-panel', 'ui-sheet'] as const;

export interface PanelState {
  design: Design;
  /** The open step, by its catalogue name. */
  step: string;
  /** The ornament family whose designs a sheet shows. */
  family: string;
  /** The ornament a visitor hangs next. */
  brush: Kind;
  /** The hang point of the selected ornament, or null. */
  selected: number | null;
  /**
   * True where an ornament is selected and is not the panel's (panelBall): it was just hung and the visitor has not
   * pressed it, or it has no place in the window. The panel then marks the ornament to hang next. Never in the film.
   */
  apart?: boolean;
}

/**
 * Start over as the last row of the Themes step. The wide layout has it at the foot of the rail; the compact and the
 * sheet layouts have no room there, so it is shown here on those two (src/ui/ui.css, .over-row).
 */
/** On the upright tablet the row would take its height from the previews, so there Start over is the last item of the tile row (.over-tile). */
const START_OVER_TILE = `<button type="button" class="over-tile" data-a="startOver">${icon('startOver')}<span>${esc(copy.panel.startOver)}</span></button>`;
const START_OVER_ROW = `<div class="over-row"><button type="button" class="quiet" data-a="startOver">${icon('startOver')}<span>${esc(copy.panel.startOver)}</span></button></div>`;

/** Each step's icon, by the step's name: a row that has lost a step (src/app/release.ts) keeps every other step's own. */
const STEP_ICON: Readonly<Record<string, IconName>> = { Themes: 'themes', Tree: 'tree', Lights: 'lights', Ornaments: 'ornaments', Garland: 'garland', Topper: 'topper', Base: 'base', Room: 'room' };
export const STEP_ICONS: readonly IconName[] = Object.values(STEP_ICON);

/**
 * Start over as the last row of the first step, where the Themes step has left the row (src/app/release.ts): the
 * compact and the sheet layouts have it nowhere else. Shown on those layouts alone, as the row of Themes is.
 */
const START_OVER_FIRST = START_OVER_ROW.replace('class="over-row"', 'class="over-row first"');
/** That row for step `step`: drawn in the first step of a row that Themes has left, whichever step that is (Tree; Lights where Tree has left too, decision (1528), 5.b). */
const overFirst = (step: string, cat: Catalogue): string => (cat.steps.includes(THEMES_STEP) || step !== cat.steps[0] ? '' : START_OVER_FIRST);

/**
 * A chooser is drawn where there is something to choose: a row of one entry is not drawn (decision (273), B.3). The
 * whole catalogue has no such row, so with it every step reads as the approved sheets have it.
 */
const several = (list: readonly unknown[]): boolean => list.length > 1;

const HEX = /^#[0-9a-fA-F]{6}$/;

export function esc(text: string | number): string {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

interface TileOptions {
  a: string;
  v: string | number;
  cap?: boolean;
  desc?: string;
  cls?: string;
  art?: string;
  /** A stand-in picture, drawn by src/ui/art.ts, in place of the plain glow. */
  pic?: string;
  /** A picture of the real thing, laid over the drawn one (src/ui/tiles.ts); '' or left out for none. */
  over?: string;
}

function tile(name: string, on: boolean, o: TileOptions): string {
  const art = (o.over ?? '') + (o.pic || `<span class="art"${o.art ? ` style="${esc(o.art)}"` : ''}></span>`);
  const cap = o.cap ? `<span class="cp"><b>${esc(name)}</b>${o.desc ? `<small>${esc(o.desc)}</small>` : ''}</span>` : '';
  return (
    `<button class="tile${on ? ' on' : ''}${o.cls ? ` ${o.cls}` : ''}" type="button" aria-pressed="${on}" data-a="${esc(o.a)}" data-v="${esc(o.v)}">` +
    `<span class="ph">${art}${cap}<span class="ck">${icon('check')}</span></span>${o.cap ? '' : `<span class="nm">${esc(name)}</span>`}</button>`
  );
}

const tiles = (inner: string, cls = '', cols = 3): string => `<div class="tiles ${cls}" style="--cols:${cols}">${inner}</div>`;
const sub = (text: string, em = '', cls = '', key = ''): string =>
  `<p class="sub ${cls}">${esc(text)}${em || key ? `<em${key ? ` data-em="${key}"` : ''}>${esc(em)}</em>` : ''}</p>`;
const seg = (a: string, label: string, items: readonly { v: string | number; name: string }[], sel: string | number, more = ''): string =>
  `<div class="seg${more ? ` ${more}` : ''}" role="group" aria-label="${esc(label)}">${items
    .map((i) => `<button type="button" class="${i.v === sel ? 'on' : ''}" aria-pressed="${i.v === sel}" data-a="${a}" data-v="${esc(i.v)}">${esc(i.name)}</button>`)
    .join('')}</div>`;
const slider = (a: string, label: string, value: number, min: number, max: number, step: number, low: string, high: string, says?: string): string => {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return `<div class="sld"><span>${esc(low)}</span><input type="range" data-a="${a}" aria-label="${esc(label)}"${says === undefined ? '' : ` aria-valuetext="${esc(says)}"`} min="${min}" max="${max}" step="${step}" value="${value}" style="--pct:${pct.toFixed(2)}%;--f:${(pct / 100).toFixed(4)}"><span>${esc(high)}</span></div>`;
};
/** The amount in words: the lights, the candles, or that there are none. The slider on the Lights step runs over the stops of src/ui/amount.ts by their place. */
export const amountText = (d: Pick<Design, 'bulb' | 'lights'>): string => (d.bulb === CANDLE ? copy.lights.candleCount(d.lights) : copy.lights.count(d.lights));
const toggle = (a: string, v: string | number, text: string, on: boolean): string =>
  `<button class="tg" type="button" role="switch" aria-checked="${on}" data-a="${a}" data-v="${esc(v)}"><span>${esc(text)}</span><span class="switch${on ? ' on' : ''}"></span></button>`;
const acts = (label: string, a: string, next: string): string =>
  `<div class="acts"><button class="btn sec" type="button" data-a="${a}">${esc(label)}</button><button class="btn pri" type="button" data-a="next">${esc(next)}</button></div>`;
const head = (title: string, right: string, act?: { label: string; a: string }): string =>
  `<div class="sec-h"><h2>${esc(title)}</h2>${right ? `<span class="sec-r" data-em="head">${esc(right)}</span>` : ''}${act ? `<button class="sec-act" type="button" data-a="${act.a}">${esc(act.label)}</button>` : ''}</div>`;
/**
 * What a paper swatch is called for the ear: the design's own name of the paper (Kraft and red), as its title has it
 * for the eye. Only a paper with no name falls back to its place in the row (Wrapping 3). The walk of (479) 6 heard
 * Wrapping 1 to 4 where the design names all four; decision (493) 4.
 */
export const paperName = (name: string | null | undefined, place: number): string => (name && name.trim() ? name : copy.base.wrapping(place + 1));
// `stack` (decision (798), point 4; the Lights and the Ornaments steps): the fixed part stands straight under the
// list and the free space falls at the foot, over the buttons, where it would else stand between the two.
const wrap = (body: string, fixed: string, actions: string, stack = false): string =>
  `<div class="scroll-wrap${stack ? ' stack' : ''}"><div class="scroll">${body}</div><div class="sb"><i></i></div></div><div class="fixed">${fixed}</div>${actions}`;

const SURPRISE = { label: copy.panel.surprise, a: 'surprise' } as const;

/**
 * How the motion picker seats its names (decision (798), point 5): up to four in one row, as it was; more in rows of
 * three, so five sit three over two and six three over three. The picker seats whatever the list in hand holds.
 */
export const MOTION_ROW = 3;
export function motionSeats(names: number): string {
  return names > 4 ? 'motion rows' : 'motion';
}

/** Whether a visitor has chosen a custom light colour: the Custom card is on, or the colour it holds is no longer the one a design is born with. */
export function customLightChosen(d: Pick<Design, 'lightColour' | 'customLight'>, cat: Catalogue): boolean {
  return d.lightColour === 'custom' || d.customLight.toUpperCase() !== defaultCustomLight(cat).toUpperCase();
}

/** The name of an ornament colour as a visitor reads it: the catalogue's name, or Custom. */
export function colourName(colour: string, cat: Catalogue): string {
  return cat.colours.some((c) => c[0] === colour) ? colour : copy.ornaments.custom;
}

/** What the open step says at the right of its heading. */
export function headRight(s: PanelState, ctx: Ctx): string {
  const { cat } = ctx;
  const d = s.design;
  switch (s.step) {
    case 'Themes':
      return copy.themes.note;
    case 'Tree':
      return cat.species.find((x) => x.id === d.species)?.name ?? '';
    case 'Lights':
      return noStrand(d) ? copy.stats.colourWheel : amountText(d);
    case 'Ornaments':
      return copy.ornaments.count(d.ornaments.length);
    case 'Garland':
      return d.garland ?? copy.added.noGarland;
    case 'Topper':
      return d.topper;
    case 'Base':
      return d.base;
    case 'Room':
      return cat.rooms.find((r) => r.id === d.room)?.name ?? '';
    default:
      return '';
  }
}

/** The words a drag of a slider changes without the step being drawn again, by the name of their place in the markup. */
export function liveText(s: PanelState, ctx: Ctx): Record<string, string> {
  const d = s.design;
  return { head: headRight(s, ctx), lights: amountText(d), rows: copy.garland.rowsCount(d.rows), lamps: lampName(d.lamps) };
}

/**
 * Whether the selected ornament is the panel's: the panel marks its kind and a press on a design, a finish, a colour
 * or a size changes it (decisions (1514), 5 and (1519), 3 to 5). Three facts: an ornament is `chosen`; the visitor
 * `pressed` it (a press of its own on the hung ball, which also brings its bar: a ball just hung, or just put down
 * by a Move, is selected and wears its ring, but is not yet pressed); it has a place `inWindow` (it is not turned
 * behind the tree nor out of the window, so its ring shows). Else the panel is the brush's: it marks the ornament to
 * hang next and a press sets that.
 *
 * Why a ball just hung is not the panel's: three red, press Gold, three gold. Were it the panel's, the third red
 * turned gold at the press. In the film as it always was: the selected ornament is the panel's.
 */
export function panelBall(chosen: boolean, pressed: boolean, inWindow: boolean, film: boolean): boolean {
  return chosen && (film || (pressed && inWindow));
}

/**
 * The ornament the Ornaments step shows as chosen: the selected one on the tree where it is the panel's (`apart`
 * not set), else the one to hang next. Fill tree hangs what is shown here.
 */
export function shownKind(s: PanelState): Kind {
  const o = s.selected === null || s.apart ? undefined : s.design.ornaments.find((x) => x.at === s.selected);
  if (!o) return s.brush;
  const { at: _at, ...kind } = o;
  return kind;
}

/**
 * Whether a press on a design, a finish, a colour or a size sets that part of the ornament to hang next (decision
 * (1528), 3). THE BRUSH IS THE VISITOR'S OWN: it is what the visitor last pressed on the panel, part by part, and
 * nothing else moves it. Every tap that hangs, hangs it; a press on a hung ball does not move it; a press on the
 * panel always sets its part, also where that press changes a ball (`restyled`). So a colour chosen once is the
 * colour of every ball hung after, until another is pressed. In the film as it always was: a press with an ornament
 * selected changes that ornament alone.
 */
export function brushTakes(restyled: boolean, film: boolean): boolean {
  return !restyled || !film;
}

/**
 * The hang point of the ornament a press on a design, a finish, a colour or a size changes, or null where the press
 * sets the kind to hang next (decision (1519), 4): a press changes a ball only when the visitor pressed that ball
 * and it has a place in the window. In the film as it always was: the selected one where it hangs.
 */
export function restyles(s: PanelState, film: boolean): number | null {
  if (s.selected === null || (!film && s.apart)) return null;
  return s.design.ornaments.some((o) => o.at === s.selected) ? s.selected : null;
}

/**
 * The family the Ornaments step has in sight once the selection has gone to the hang point `at`: the family of the
 * ornament hung there, so its marked tile is seen and not behind the other family's name (decision (1314), 4.b).
 * With nothing hung there, the family that was in sight. The ornament to hang next is not touched by this.
 */
export function familyInSight(d: Design, at: number | null, was: string, cat: Catalogue): string {
  const o = at === null ? undefined : d.ornaments.find((x) => x.at === at);
  return o ? familyOf(o.design, cat) : was;
}

/** The label of the main button at the foot of a step: the next step, or the photo after the last. */
export function nextLabel(step: string, cat: Catalogue): string {
  const i = cat.steps.indexOf(step);
  const next = cat.steps[i + 1];
  return next ? copy.panel.next(next) : copy.room.takePhoto;
}

/** The numbers compiled into the page (src/ui/tiles-list.ts), where the tint is on; null where it is off (TINT_ON). */
const TINT_TABLE: Tints | null = TINT_ON ? { rows: TINTS, rules: TINT_RULES, over: TINT_OVER, waists: TILE_WAISTS } : null;

/**
 * The open step's markup. `pictures`: the pictures of the real ornaments that exist (src/ui/tiles-list.ts); with none
 * every tile and swatch of the Ornaments step is its drawn shape alone. `looks`, `garlands`: the pictures of the looks
 * and of the garlands on their tiles. `tints`: the numbers a design's picture is turned to the brush's colour by;
 * null, no picture is turned and the step holds nothing of a tint (the setting TINT_ON, off, gives null).
 */
export function stepHtml(
  s: PanelState,
  ctx: Ctx,
  pictures: readonly TileRow[] = TILES,
  looks: readonly LookRow[] = LOOK_TILES,
  garlands: readonly GarlandRow[] = GARLAND_TILES,
  tints: Tints | null = TINT_TABLE,
): string {
  const { cat } = ctx;
  const d = s.design;
  const next = nextLabel(s.step, cat);
  const right = headRight(s, ctx);
  switch (s.step) {
    case 'Themes': {
      const worn = themeOf(d, ctx);
      return (
        head(s.step, right, SURPRISE) +
        wrap(tiles(cat.themes.map((t) => tile(t.name, t.id === worn, { a: 'theme', v: t.id, cap: true, pic: themeArt(t), over: lookPicture(looks, t.id) })).join('') + START_OVER_TILE, 'portrait looks', 2) + START_OVER_ROW, '', acts(SURPRISE.label, SURPRISE.a, next))
      );
    }
    case 'Tree':
      return (
        head(s.step, right, SURPRISE) +
        wrap(
          (several(cat.species) ? tiles(cat.species.map((t) => tile(t.name, t.id === d.species, { a: 'species', v: t.id, cap: true, desc: t.blurb, pic: speciesArt(t.id) })).join(''), 'portrait', 2) : '') +
            (several(cat.heightsFt) && several(cat.snow) ? '<div class="pair">' : '') +
            (several(cat.heightsFt) ? `<div class="grp">${sub(copy.tree.height)}${seg('heightFt', copy.tree.height, cat.heightsFt.map((h) => ({ v: h, name: copy.panel.height(h) })), d.heightFt)}</div>` : '') +
            (several(cat.snow) ? `<div class="grp">${sub(copy.tree.snow, cat.snow.find((x) => x.id === d.snow)?.name ?? '')}${tiles(cat.snow.map((x) => tile(x.name, x.id === d.snow, { a: 'snow', v: x.id, cap: true, pic: snowArt(x.id) })).join(''), 'mini', 3)}</div>` : '') +
            (several(cat.heightsFt) && several(cat.snow) ? '</div>' : '') +
            overFirst(s.step, cat),
          '',
          acts(SURPRISE.label, SURPRISE.a, next),
        )
      );
    case 'Lights': {
      const colours = cat.lightColours.filter((c) => c.id !== 'custom');
      const custom = cat.lightColours.find((c) => c.id === 'custom');
      const bulbName = cat.bulbs.find((b) => b.id === d.bulb)?.name ?? '';
      const colourNameNow = cat.lightColours.find((c) => c.id === d.lightColour)?.name ?? '';
      // Once a custom colour is chosen the Custom card wears it, also after another card is taken; blank only before (decision (798), point 3).
      const own = customLightChosen(d, cat) ? d.customLight.toUpperCase() : null;
      return (
        head(s.step, right, SURPRISE) +
        wrap(
          (noStrand(d) ? `<p class="note">${esc(copy.added.noStrand)}</p>` : '') +
            (several(cat.bulbs) ? sub(copy.lights.bulb, bulbName, 'no-sheet') + tiles(cat.bulbs.map((b) => tile(b.name, b.id === d.bulb, { a: 'bulb', v: b.id, pic: bulbArt(b.id) })).join('')) : '') +
            `<div class="grp bleed">${sub(copy.lights.colour, colourNameNow)}${tiles(
              colours.map((c) => tile(c.name, c.id === d.lightColour, { a: 'lightColour', v: c.id, cap: true, pic: strandArt(c.id) })).join('') +
                (custom
                  ? `<label class="tile custom${d.lightColour === 'custom' ? ' on' : ''}${own ? ' own' : ''}"${own ? ` style="--own:${esc(own)}"` : ''}><span class="ph">${icon('palette')}<span>${esc(copy.lights.custom)}</span><span class="ck">${icon('check')}</span></span><input class="pick" type="color" data-a="customLight" value="${esc(d.customLight.toLowerCase())}" aria-label="${esc(`${copy.lights.custom} ${copy.lights.colour}`)}"></label>`
                  : ''),
              'strip',
              2,
            )}</div>` +
            // Start over, where Lights is the first step of the row: the last row of the list, reached by scrolling it.
            overFirst(s.step, cat),
          `<div class="grp">${sub(copy.lights.amount, amountText(d), '', 'lights')}${slider('lights', copy.lights.amount, stopOf(lightStops(cat, d.bulb), d.lights), 0, lightStops(cat, d.bulb).length - 1, 1, copy.lights.amountLow, copy.lights.amountHigh, amountText(d))}</div>` +
            `<div class="grp">${sub(copy.lights.motion)}${seg('motion', copy.lights.motion, cat.lightMotions.map((m) => ({ v: m.id, name: m.name })), d.motion, motionSeats(cat.lightMotions.length))}</div>`,
          acts(SURPRISE.label, SURPRISE.a, next),
          true,
        )
      );
    }
    case 'Ornaments': {
      const k = shownKind(s);
      const hex = colourHex(k.colour, cat);
      const fill = { label: copy.ornaments.fill, a: 'fill' };
      const customOn = !cat.colours.some((c) => c[0] === k.colour);
      // With a design chosen the panel offers only its own finishes (decision (273), B.1): every finish under the whole catalogue.
      const stands = finishesFor(k.design, cat);
      // A design's picture is turned to the brush's colour where its list has the numbers (src/ui/tiles.ts, THE TINT):
      // each tint stands once in the step's markup, and a tile's picture names it.
      const turned: Gains[] = [];
      const picture = (n: string): string => {
        const ask = { design: n, finish: fitKind({ ...k, design: n }, cat).finish, colour: k.colour };
        const row = pictures.length ? tileRow(pictures, ask) : null;
        const gains = row && tints ? tileGains(tints, row, k.colour, (c) => colourHex(c, cat)) : null;
        if (!gains) return tilePicture(pictures, ask);
        let at = turned.findIndex((g) => g[0] === gains[0] && g[1] === gains[1] && g[2] === gains[2]);
        if (at < 0) at = turned.push(gains) - 1;
        return tilePicture(pictures, ask, `tint-${at}`, row && tints ? waistOf(tints, row) : 0);
      };
      // Ruling (1730), 6. With the tint off a design's picture is shown as it was drawn, whatever the brush names.
      // The drawn shape under it is seen until the picture stands whole (ui.css, img.pic.in), so it is drawn in the
      // colour its picture was made in (./tiles.ts, tileDrawnColour: the picture's own row names it), not the
      // brush's: the tile no longer turns when its picture comes. With the tint on, as before: the brush's colour.
      // A design with no picture, or one whose row names no colour of the catalogue, keeps the brush's colour.
      const under = (n: string): string => {
        if (tints || !pictures.length) return hex;
        const row = tileRow(pictures, { design: n, finish: fitKind({ ...k, design: n }, cat).finish, colour: k.colour });
        const drawn = row ? tileDrawnColour(row) : null;
        return drawn !== null && cat.colours.some((c) => c[0] === drawn) ? colourHex(drawn, cat) : hex;
      };
      const design = (family: string, n: string): string => {
        const c = under(n);
        return tile(n, n === k.design, { a: 'brush-design', v: n, art: `--a:${c}66`, pic: ornamentArt(family, n, c), over: picture(n) });
      };
      return (
        head(s.step, right, fill) +
        `<div class="chips" role="group" aria-label="${esc(copy.panel.railLabel)}">${cat.ornamentFamilies
          .map((f) => `<button type="button" class="chip${f.id === s.family ? ' on' : ''}" aria-pressed="${f.id === s.family}" data-a="family" data-v="${esc(f.id)}">${esc(f.name)}</button>`)
          .join('')}</div>` +
        wrap(
          cat.ornamentFamilies
            .map((f, i) => {
              const shown = f.id === s.family ? '' : 'no-sheet';
              return (
                (i === 0 ? '' : sub(f.name, '', 'no-sheet')) +
                `<div class="fam ${shown}" data-family="${esc(f.id)}">${tiles(f.designs.map((n) => design(f.id, n)).join(''))}</div>`
              );
            })
            .join('') + tintFilters(turned),
          `<div class="grp">${sub(copy.ornaments.finish, k.finish)}<div class="fin" role="group" aria-label="${esc(copy.ornaments.finish)}">${cat.finishes
            .map((n, i) => !stands.includes(n) ? '' : `<button type="button" class="${n === k.finish ? 'on' : ''}" aria-pressed="${n === k.finish}" aria-label="${esc(n)}" title="${esc(n)}" data-a="brush-finish" data-v="${esc(n)}">${tilePicture(pictures, { design: '', finish: n, colour: k.colour })}${finishArt(n, hex) || `<span class="art" style="--c:${hex};--g:${(0.85 - i * 0.09).toFixed(2)}"></span>`}</button>`)
            .join('')}</div></div>` +
            `<div class="grp">${sub(copy.ornaments.colour, colourName(k.colour, cat))}<div class="sw" role="group" aria-label="${esc(copy.ornaments.colour)}">${cat.colours
              .map(([n, c]) => `<button type="button" class="${n === k.colour ? 'on' : ''}" aria-pressed="${n === k.colour}" style="--c:${esc(c ?? '')}" aria-label="${esc(n ?? '')}" title="${esc(n ?? '')}" data-a="brush-colour" data-v="${esc(n ?? '')}"></button>`)
              .join('')}<label class="any${customOn ? ' on' : ''}" title="${esc(copy.ornaments.customColour)}"><input class="pick" type="color" data-a="brush-custom" value="${esc((HEX.test(k.colour) ? k.colour : hex).toLowerCase())}" aria-label="${esc(copy.ornaments.customColour)}"></label></div></div>` +
            `<div class="grp no-sheet tab-ok">${sub(copy.ornaments.size)}${seg('brush-size', copy.ornaments.size, cat.ornamentSizes.map((n) => ({ v: n, name: n })), k.size)}</div>`,
          acts(fill.label, fill.a, next),
          true,
        )
      );
    }
    case 'Garland':
      return (
        head(s.step, right, SURPRISE) +
        wrap(
          // A chooser left with one entry is not drawn, unless the visitor may have none of that thing. A tree may wear
          // no garland (src/app/design.ts), so the one garland of a list keeps its tile: a press takes it off and a
          // second puts it on again, drape and rows kept (row 145 as the lead's decision (310), point 4, amends it).
          (cat.garlands.length > 0 ? tiles(cat.garlands.map((n) => tile(n, n === d.garland, { a: 'garland', v: n, pic: garlandArt(n), over: garlandPicture(garlands, n) })).join('')) : '') +
            `<div class="grp">${sub(copy.garland.drape)}${seg('drape', copy.garland.drape, cat.garlandDrapes.map((n) => ({ v: n, name: n })), d.drape)}</div>` +
            `<div class="grp">${sub(copy.garland.rows, copy.garland.rowsCount(d.rows), '', 'rows')}${slider('rows', copy.garland.rows, d.rows, cat.garlandRows.min, cat.garlandRows.max, 1, copy.garland.rowsLow, copy.garland.rowsHigh)}</div>`,
          '',
          acts(SURPRISE.label, SURPRISE.a, next),
        )
      );
    case 'Topper':
      return (
        head(s.step, right, SURPRISE) +
        wrap(
          (several(cat.toppers) ? tiles(cat.toppers.map((n) => tile(n, n === d.topper, { a: 'topper', v: n, pic: topperArt(n) })).join('')) : '') +
            `<div class="grp">${sub(copy.topper.size)}${seg('topperSize', copy.topper.size, cat.topperSizes.map((n) => ({ v: n, name: n })), d.topperSize)}</div>` +
            `<div class="grp no-sheet"><div class="tgs">${toggle('topperGlow', '', copy.topper.glow, d.topperGlow)}</div></div>`,
          '',
          acts(SURPRISE.label, SURPRISE.a, next),
        )
      );
    case 'Base':
      return (
        head(s.step, right, SURPRISE) +
        wrap(
          (several(cat.bases) ? tiles(cat.bases.map((n) => tile(n, n === d.base, { a: 'base', v: n, pic: baseArt(n) })).join('')) : '') +
            `<div class="row2"><div class="grp">${sub(copy.base.gifts)}<div class="step" role="group" aria-label="${esc(copy.base.gifts)}"><button type="button" aria-label="${esc(copy.base.fewer)}" data-a="gifts" data-v="-1"${d.gifts <= cat.gifts.min ? ' disabled' : ''}>${icon('minus')}</button><span aria-live="polite">${d.gifts}</span><button type="button" aria-label="${esc(copy.base.more)}" data-a="gifts" data-v="1"${d.gifts >= cat.gifts.max ? ' disabled' : ''}>${icon('plus')}</button></div></div>` +
            `<div class="grp">${sub(copy.base.paper)}<div class="sw paper" role="group" aria-label="${esc(copy.base.paper)}">${cat.papers
              .map(([n, c, r], i) => `<button type="button" class="${n === d.paper ? 'on' : ''}" aria-pressed="${n === d.paper}" style="--c:${esc(c ?? '')};--r:${esc(r ?? '')}" aria-label="${esc(paperName(n, i))}" title="${esc(n ?? '')}" data-a="paper" data-v="${esc(n ?? '')}"><i></i><b></b></button>`)
              .join('')}</div></div></div>`,
          '',
          acts(SURPRISE.label, SURPRISE.a, next),
        )
      );
    case 'Room': {
      const room = cat.rooms.find((r) => r.id === d.room) ?? cat.rooms[0]!;
      return (
        head(s.step, right) +
        wrap(
          (several(cat.rooms) ? tiles(cat.rooms.map((r) => tile(r.name, r.id === d.room, { a: 'room', v: r.id, cap: true, desc: r.blurb, pic: roomArt(r.id) })).join(''), 'room', 1) : '') +
            `<div class="grp">${sub(copy.room.lamps, lampName(d.lamps), '', 'lamps')}${slider('lamps', copy.room.lamps, d.lamps, 0, 100, 1, copy.room.lampsLow, copy.room.lampsHigh)}</div>` +
            `<div class="grp"><div class="tgs">${room.switches.map((name, i) => toggle('switch', i, name, d.switches[i] ?? true)).join('')}</div></div>`,
          '',
          acts(SURPRISE.label, SURPRISE.a, next),
        )
      );
    }
    default:
      return '';
  }
}

/** The steps along the rail (or along the foot of a sheet), and Start over. */
export function railHtml(cat: Catalogue, open: string): string {
  return (
    cat.steps
      .map((name) => {
        const on = name === open;
        return `<button type="button" class="${on ? 'on' : ''}" data-a="step" data-v="${esc(name)}" aria-current="${on ? 'page' : 'false'}">${icon(STEP_ICON[name] ?? 'themes')}<span>${esc(name)}</span></button>`;
      })
      .join('') + `<span class="sp"></span><button type="button" class="quiet" data-a="startOver">${icon('startOver')}<span>${esc(copy.panel.startOver)}</span></button>`
  );
}

/** The counts pill: ornaments, then the lights by what they are on this tree. */
export function statsHtml(design: Design): string {
  const c = countsOf(design);
  const unit = c.unit === 'candles' ? copy.stats.candles : c.unit === 'colourWheel' ? copy.stats.colourWheel : copy.stats.lights;
  return `${icon('ornaments')}<span><b>${c.ornaments}</b><span class="lb"> ${esc(copy.stats.ornaments)}</span></span><span class="dv"></span>${icon('lights')}<span><b>${c.lights}</b><span class="lb"> ${esc(unit)}</span></span>`;
}
