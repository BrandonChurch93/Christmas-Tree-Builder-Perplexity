// The film on the scene: for any time of the film, the moment the scene draws (the tree, what is on it, the room and
// its lamps), the view, the camera and what lies over the picture (the dark, the flash, the title). It joins the
// cameras, the light cues and the interface cues (src/film/) to a design, so the film is drawn from the same scene
// the app shows. A pure function of the time: any frame alone, in any order, the same on every run.
import type { Config } from '../core/config';
import type { Design, Ornament } from '../app/design';
import { openingView, type View } from '../app/view';
import { type FilmCamera, type FilmSubjects, type V3, frameOfTime, macroSubject, shotCamera } from '../film/cameras';
import { type InterfaceState, shotInterface } from '../film/interfaceCues';
import { type FilmLook, shotLook } from '../film/looks';
import { type Timeline, shotAtFrame } from '../film/timeline';
import { BULB_FLOATS } from '../world/lights/strand';
import { hangPoint, type GrownTree } from '../world/tree/grow';
import { firstViewCamera } from './blockout';
import { editDesign, type Edit } from './edits';
import { frameTree } from './framing';
import type { Moment, StrandShown } from './playing';
import { themeDesign } from './themes';
import { strandBulbs, strandOf, treeOf } from './trees';

export interface FilmFrame {
  /** The time the scene's own motion (the bulbs) is drawn at: the film's time, or the time the photo holds it at. */
  time: number;
  moment: Moment;
  view: View;
  camera: FilmCamera;
  look: FilmLook;
  /** What the interface shows in an interface shot; null in a clean one. */
  ui: InterfaceState | null;
  /** The design the frame shows whole, before the look takes ornaments or strands away. */
  design: Design;
  /** The thing a macro shot keeps sharp, in metres; null in any other shot. */
  subject: V3 | null;
}

export type FilmDriver = (seconds: number) => FilmFrame;

const ALL_ON = { lights: 1, ornaments: 1, garland: 1, topper: 1, base: 1 } as const;

/** The point of a list that reaches farthest toward the open side of the room, inside a band of heights. */
export function nearestToLens(points: readonly V3[], low: number, high: number): V3 | null {
  let best: V3 | null = null;
  for (const p of points) {
    if (p[1] < low || p[1] > high) continue;
    if (!best || p[2] > best[2]) best = p;
  }
  return best;
}

/** What the cameras look at on the tree a design stands on. */
export function filmSubjects(design: Design, config: Pick<Config, 'seed' | 'formats'>): FilmSubjects {
  const tree: GrownTree = treeOf(design.species, design.heightFt, config.seed);
  const h = tree.height;
  const hangs: V3[] = [];
  for (let i = 0; i < tree.hangCount; i += 1) { const p = hangPoint(tree, i); hangs.push([p.x, p.y, p.z]); }
  const hung: V3[] = design.ornaments.map((o) => { const p = hangPoint(tree, o.at); return [p.x, p.y, p.z]; });
  const bulbs: V3[] = [];
  const n = strandBulbs(design);
  if (n > 0) {
    const strand = strandOf(design.species, design.heightFt, n, config.seed);
    for (let i = 0; i < strand.count; i += 1) bulbs.push([strand.bulbs[i * BULB_FLOATS]!, strand.bulbs[i * BULB_FLOATS + 1]!, strand.bulbs[i * BULB_FLOATS + 2]!]);
  }
  const fallback: V3 = [0, h * 0.5, tree.reach * 0.5];
  const twig = nearestToLens(hangs, h * 0.45, h * 0.6) ?? fallback;
  const ornament = nearestToLens(hung, h * 0.4, h * 0.62) ?? twig;
  const ball = nearestToLens(hung.filter((p) => p !== ornament), h * 0.3, h * 0.55) ?? ornament;
  const bulb = nearestToLens(bulbs, h * 0.4, h * 0.6) ?? twig;
  const hero = firstViewCamera(h);
  // The interface shots are framed for the wide layout at the film's full size.
  const panel = frameTree(config.formats.hd.width, config.formats.hd.height, h).camera;
  return {
    treeHeight: h,
    hero: { position: hero.position, target: hero.target, shift: [0, 0] },
    panel: { position: panel.position, target: panel.target, shift: panel.shift },
    twig,
    bulb,
    ornament,
    ball,
  };
}

/** The driver of the film for a config and its timeline. Designs, subjects and ornament lists are kept, so a frame asked for again costs nothing new. */
export function createFilmDriver(config: Config, timeline: Timeline): FilmDriver {
  const cat = config.catalogue;
  const designs = new Map<string, Design>();
  const subjects = new Map<string, FilmSubjects>();
  const lists = new Map<string, readonly Ornament[]>();
  const none: readonly Ornament[] = [];
  const view0 = openingView(cat);

  const designOf = (look: FilmLook): { key: string; design: Design } => {
    const key = `${look.theme}|${look.species ?? ''}|${look.snow ?? ''}|${look.bulb ?? ''}|${look.motion ?? ''}|${look.room}|${look.edit ? JSON.stringify(look.edit) : ''}`;
    let d = designs.get(key);
    if (!d) {
      d = themeDesign(look.theme, cat, config.defaults, config.seed);
      // Another tree is an edit as the app makes it: each ornament goes to where it hung.
      if (look.species && look.species !== d.species) d = editDesign(d, { species: look.species }, cat, config.defaults, config.seed).design;
      // A look the catalogue gives as a design and not as a theme goes through the same edit rule.
      if (look.edit) d = editDesign(d, look.edit as Edit, cat, config.defaults, config.seed).design;
      d = { ...d, snow: look.snow ?? d.snow, bulb: look.bulb ?? d.bulb, motion: look.motion ?? d.motion, room: look.room };
      designs.set(key, d);
    }
    return { key, design: d };
  };

  return (seconds: number): FilmFrame => {
    const shot = shotAtFrame(timeline, frameOfTime(timeline, seconds));
    const local = Math.max(0, seconds - shot.startFrame / timeline.grid.fps);
    const look = shotLook(timeline, shot, local, config);
    const { key, design } = designOf(look);
    let s = subjects.get(key);
    if (!s) { s = filmSubjects(design, config); subjects.set(key, s); }

    const all = design.ornaments;
    const count = look.ornaments >= 1 ? all.length : look.ornaments <= 0 ? 0 : Math.max(1, Math.round(look.ornaments * all.length));
    let ornaments: readonly Ornament[] = count >= all.length ? all : none;
    if (count > 0 && count < all.length) {
      const listKey = `${key}|${count}`;
      let list = lists.get(listKey);
      if (!list) {
        // The first ornament hung is the one the macro of S06 looks at; the rest follow from the bottom up.
        const first = all.find((o) => { const p = hangPoint(treeOf(design.species, design.heightFt, config.seed), o.at); return p.x === s!.ornament[0] && p.y === s!.ornament[1] && p.z === s!.ornament[2]; });
        const rest = all.filter((o) => o !== first);
        const picked = new Set<Ornament>(first ? [first, ...rest.slice(0, count - 1)] : rest.slice(0, count));
        list = all.filter((o) => picked.has(o));
        lists.set(listKey, list);
      }
      ornaments = list;
    }
    const strands: StrandShown[] = design.lights > 0 ? look.strands.filter((x) => x.to > x.from).map((x) => ({ of: x.colour && x.colour !== design.lightColour ? { ...design, lightColour: x.colour } : design, from: x.from, to: x.to })) : [];
    const moment: Moment = {
      tree: design,
      room: look.lamps >= 1 ? design : { ...design, lamps: design.lamps * Math.max(0, look.lamps) },
      strands,
      ornaments,
      garland: look.garland ? design : null,
      topper: look.topper ? (design.topperGlow === look.topperGlow ? design : { ...design, topperGlow: look.topperGlow }) : null,
      base: design,
      come: ALL_ON,
      turn: look.turn,
      dark: look.dark,
      fade: null,
    };
    const ui = shotInterface(timeline, shot, local, cat);
    // Where the interface is driven: the open step, lights out and photo mode go to the view. The lamps themselves
    // are drawn from the look, so the view's lights out stays off here and the room is not darkened twice.
    const view: View = ui ? { ...view0, step: ui.step ?? view0.step, photo: ui.photo } : view0;
    const held = look.heldAt;
    // The camera of S20 stops on the photo by itself, and S21 keeps its place, so the camera is asked at the film's own time.
    return { time: held ?? seconds, moment, view, camera: shotCamera(timeline, shot, local, s), look, ui, design, subject: macroSubject(shot.code, s) };
  };
}
