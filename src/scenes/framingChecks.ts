// The framing checks (kit/02-SUBJECT.md, Framing checks; kit/07-QUALITY-BAR.md, Measures), as
// `npm run measure -- --framing` prints them. Measured from the config: every screen of `screens`, every species and
// height of the catalogue, with the tallest and the widest topper in every size and the widest base.
// Pure: nothing here reads the page or draws. A check whose subject is not built yet is reported as not measured
// (`ok: null`), never as green.
import type { Config } from '../core/config';
import * as exact from '../core/exact';
import { reachAt, SKIRT_DROP, type GrownTree } from '../world/tree/grow';
import { topperBoxOf } from '../world/trim/build';
import { baseEdge, baseProfile } from '../world/trim/standin';
import { freeArea, pickLayout } from '../ui/layout';
import { frameTree, placeInFrame, type Framed } from './framing';
import { treeOf } from './trees';
import { MACRO_SUBJECTS, placeInFilmFrame, whipFrames } from '../film/cameras';
import { SHOT_STEPS } from '../film/interfaceCues';
import { centredCrop, LOOP_ASPECT, loopFrame, loopOf } from '../film/loop';
import type { Timeline } from '../film/timeline';
import { createFilmDriver } from './filmDriver';
import { roomPlan } from '../world/rooms/plan';
import { between, hiddenFor, openedFor, pastFront, runs, sidesBehind, type RoomSide, type WallLine } from './walls';

/** Hero wide: the tree's height as a share of the frame's height, the least and the most (the kit's numbers). */
export const HERO_SHARE = [0.62, 0.78] as const;
/** Hero wide: where the trunk line stands across the frame, the least and the most (the kit's numbers). */
export const HERO_TRUNK = [0.55, 0.68] as const;
/** Macro shots: the focused subject stays this share of the frame's width from every edge (the kit's number). */
export const MACRO_EDGE = 0.08;

export interface FramingLine {
  name: string;
  /** true: measured and inside its limits. false: measured and outside them. null: not measured yet. */
  ok: boolean | null;
  detail: string;
}

/** What frames a tree of a height in a window. The framing rule, unless a test hands in another. */
export type Framer = (width: number, height: number, treeHeight: number) => Framed;

type P = readonly [number, number, number];
const EPS = 1e-9;
const pc = (v: number): string => (v * 100).toFixed(1);
const TURN = 2 * Math.PI;

/**
 * A dressed tree as a frame must hold it, at any turn: its outline all round at 41 heights, its tip, the foot of its
 * trunk, the tallest topper's top with the widest topper's reach round it, and the edge of the widest base on the floor.
 */
export function dressedShape(tree: GrownTree, toppers: readonly string[], sizes: readonly string[], bases: readonly string[], round = 24): P[] {
  const boxes = toppers.flatMap((t) => sizes.map((s) => topperBoxOf(tree, t, s)));
  const top = Math.max(tree.height, ...boxes.map((b) => b.top));
  const half = Math.max(0, ...boxes.map((b) => Math.max(b.width, b.depth) / 2));
  const edge = Math.max(0, ...bases.map((b) => baseEdge(baseProfile(b, tree))));
  const pts: P[] = [[0, top, 0], [0, tree.height, 0], [0, 0, 0]];
  const ring = (r: number, y: number): void => {
    for (let a = 0; a < round; a++) pts.push([r * exact.cos((a / round) * TURN), y, r * exact.sin((a / round) * TURN)]);
  };
  const lo = tree.lowest - SKIRT_DROP;
  for (let i = 0; i <= 40; i++) {
    const y = lo + ((tree.height - lo) * i) / 40;
    ring(reachAt(tree, y), y);
  }
  ring(half, top);
  ring(half, tree.height);
  ring(edge, 0);
  return pts;
}

interface Extent { x0: number; x1: number; y0: number; y1: number }

function extentOf(framed: Framed, aspect: number, pts: readonly P[]): Extent {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pts) {
    const at = placeInFrame(framed.camera, aspect, p);
    x0 = Math.min(x0, at.x); x1 = Math.max(x1, at.x); y0 = Math.min(y0, at.y); y1 = Math.max(y1, at.y);
  }
  return { x0, x1, y0, y1 };
}

/** The screens of the config by name, each with the layout the layout rule gives it. */
function screensOf(config: Config): { name: string; w: number; h: number; layout: string }[] {
  const out: { name: string; w: number; h: number; layout: string }[] = [];
  for (const [name, size] of Object.entries(config.screens as unknown as Record<string, unknown>)) {
    if (!Array.isArray(size) || size.length !== 2 || typeof size[0] !== 'number' || typeof size[1] !== 'number') continue;
    out.push({ name, w: size[0], h: size[1], layout: pickLayout(size[0], size[1]).layout });
  }
  return out;
}

/**
 * The framing checks, one line each, in the kit's order. Three are measured today: the hero wide on the wide screens,
 * the tree clear of the panel wherever a panel stands, and the whole tree above the sheet wherever a sheet lies. Three
 * wait for the film's cameras and say so.
 */
export function framingChecks(config: Config, frame: Framer = frameTree, timeline: Timeline | null = null): FramingLine[] {
  const cat = config.catalogue;
  const trees = cat.species.flatMap((s) => cat.heightsFt.map((h) => treeOf(s.id, h, config.seed)));
  const shapes = new Map(trees.map((t) => [t, dressedShape(t, cat.toppers, cat.topperSizes, cat.bases)]));
  const screens = screensOf(config);
  const lines: FramingLine[] = [];
  const name = (s: { name: string; w: number; h: number }): string => `${s.name} ${s.w} by ${s.h}`;
  /** What a measured check says when it has nothing to measure. Nothing measured is a failure, never a pass. */
  const nothing = (screensOfKind: unknown[], kind: string): string | null => {
    if (!trees.length) return 'the catalogue names no tree (species and heights), so nothing was measured';
    if (!screensOfKind.length) return `no screen of \`screens\` ${kind}, so nothing was measured`;
    return null;
  };

  // 1. Hero wide.
  {
    const wide = screens.filter((s) => s.layout === 'wide');
    const none = nothing(wide, 'takes the wide layout');
    let ok = none === null;
    const parts: string[] = [];
    for (const s of none === null ? wide : []) {
      let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity;
      for (const t of trees) {
        const f = frame(s.w, s.h, t.height);
        const tip = placeInFrame(f.camera, s.w / s.h, [0, t.height, 0]);
        const foot = placeInFrame(f.camera, s.w / s.h, [0, 0, 0]);
        const share = foot.y - tip.y;
        s0 = Math.min(s0, share); s1 = Math.max(s1, share);
        t0 = Math.min(t0, tip.x, foot.x); t1 = Math.max(t1, tip.x, foot.x);
      }
      if (!(s0 >= HERO_SHARE[0] - EPS && s1 <= HERO_SHARE[1] + EPS && t0 >= HERO_TRUNK[0] - EPS && t1 <= HERO_TRUNK[1] + EPS)) ok = false;
      parts.push(`${name(s)}, ${trees.length} trees: the tree fills ${pc(s0)} to ${pc(s1)} percent of the height, its trunk stands at ${pc(t0)} to ${pc(t1)} percent of the width`);
    }
    const asked = `asked: ${pc(HERO_SHARE[0])} to ${pc(HERO_SHARE[1])} of the height, ${pc(HERO_TRUNK[0])} to ${pc(HERO_TRUNK[1])} of the width`;
    lines.push({ name: 'hero wide', ok, detail: none ?? `${parts.join('; ')} (${asked})` });
  }

  // 2. The tree clear of the panel.
  {
    const panel = screens.filter((s) => s.layout !== 'sheet');
    const none = nothing(panel, 'has a panel');
    let ok = none === null;
    const parts: string[] = [];
    for (const s of none === null ? panel : []) {
      const free = freeArea(s.w, s.h);
      let least = Infinity;
      for (const t of trees) least = Math.min(least, extentOf(frame(s.w, s.h, t.height), s.w / s.h, shapes.get(t)!).x0);
      if (!(least >= free.left - EPS)) ok = false;
      parts.push(`${name(s)}: the panel ends at ${pc(free.left)} percent of the width and the nearest of any tree stands at ${pc(least)}`);
    }
    lines.push({ name: 'panel', ok, detail: none ?? `${parts.join('; ')} (asked: no part of a tree, its topper or its base under the panel)` });
  }

  // 3. The whole tree above the sheet at rest, and none of it under a pill.
  {
    const sheet = screens.filter((s) => s.layout === 'sheet');
    const none = nothing(sheet, 'has a sheet');
    let ok = none === null;
    const parts: string[] = [];
    for (const s of none === null ? sheet : []) {
      const free = freeArea(s.w, s.h);
      let top = Infinity, low = -Infinity, left = Infinity, right = -Infinity, pill = 0;
      for (const t of trees) {
        const f = frame(s.w, s.h, t.height);
        const e = extentOf(f, s.w / s.h, shapes.get(t)!);
        top = Math.min(top, e.y0); low = Math.max(low, e.y1); left = Math.min(left, e.x0); right = Math.max(right, e.x1);
        for (const p of shapes.get(t)!) {
          const at = placeInFrame(f.camera, s.w / s.h, p);
          if (at.y >= free.top - EPS) continue;
          if (!free.between || at.x < free.between[0] - EPS || at.x > free.between[1] + EPS) pill += 1;
        }
      }
      if (!(top >= -EPS && low <= free.bottom + EPS && left >= -EPS && right <= 1 + EPS && pill === 0)) ok = false;
      parts.push(`${name(s)}: the sheet begins at ${pc(free.bottom)} percent of the height; the highest of any topper stands at ${pc(top)}, the lowest of any base at ${pc(low)}, the sides at ${pc(left)} and ${pc(right)} percent of the width, ${pill} points under a pill`);
    }
    lines.push({ name: 'sheet', ok, detail: none ?? `${parts.join('; ')} (asked: the whole tree from topper to base in the frame above the sheet at rest)` });
  }

  // 4 and 5. The film's own cameras, on every frame of the shots they speak of. Without the film's timeline they wait.
  if (!timeline) {
    lines.push({ name: 'interface shots', ok: null, detail: 'not measured yet: no part of the tree under the panel in the film\'s interface shots; the film\'s timeline was not handed in' });
    lines.push({ name: 'macro shots', ok: null, detail: `not measured yet: the focused subject at least ${pc(MACRO_EDGE)} percent of the frame's width from every edge; the film's timeline was not handed in` });
  } else {
    const film = createFilmDriver(config, timeline);
    const { width, height } = config.formats.hd;
    const aspect = width / height;
    const free = freeArea(width, height);
    const fps = timeline.grid.fps;
    const filmShapes = new Map<string, P[]>();
    const panelParts: string[] = [];
    const macroParts: string[] = [];
    let panelOk = true, macroOk = true, panelShots = 0, macroShots = 0;
    for (const shot of timeline.shots) {
      const step = SHOT_STEPS[shot.code];
      const isMacro = shot.code in MACRO_SUBJECTS;
      if (!step && !isMacro) continue;
      let least = Infinity, edge = Infinity, behind = 0;
      for (let f = shot.startFrame; f < shot.endFrame; f++) {
        const fr = film(f / fps);
        if (step) {
          const key = `${fr.design.species}|${fr.design.heightFt}`;
          let shape = filmShapes.get(key);
          if (!shape) { shape = dressedShape(treeOf(fr.design.species, fr.design.heightFt, config.seed), cat.toppers, cat.topperSizes, cat.bases); filmShapes.set(key, shape); }
          for (const p of shape) {
            const at = placeInFilmFrame(fr.camera, aspect, [p[0], p[1], p[2]]);
            if (!at) { behind += 1; continue; }
            // A point above or below the frame is not in the picture, so it is under nothing.
            if (at.y < 0 || at.y > 1) continue;
            least = Math.min(least, at.x);
          }
        }
        // A macro that opens on a whip pan is measured from where the whip has landed (whipFrames).
        if (isMacro && f - shot.startFrame >= whipFrames(shot.code, timeline.grid)) {
          const at = fr.subject ? placeInFilmFrame(fr.camera, aspect, [fr.subject[0], fr.subject[1], fr.subject[2]]) : null;
          if (!at) { behind += 1; continue; }
          edge = Math.min(edge, at.x, 1 - at.x, at.y / aspect, (1 - at.y) / aspect);
        }
      }
      if (step) {
        panelShots += 1;
        if (!(least >= free.left - EPS)) panelOk = false;
        panelParts.push(`${shot.code} (${step}): nearest ${pc(least)}`);
      }
      if (isMacro) {
        macroShots += 1;
        if (!(edge >= MACRO_EDGE - EPS) || behind > 0) macroOk = false;
        macroParts.push(`${shot.code} (${MACRO_SUBJECTS[shot.code]}): ${behind > 0 ? `behind the lens on ${behind} frames` : pc(edge)}`);
      }
    }
    lines.push({
      name: 'interface shots',
      ok: panelShots > 0 && panelOk,
      detail: panelShots === 0 ? 'no shot of the film shows a panel, so nothing was measured' : `${width} by ${height}, every frame of the ${panelShots} shots that show a panel; the panel ends at ${pc(free.left)} percent of the width, and the nearest of the tree as a percent of the width: ${panelParts.join('; ')} (asked: no part of the tree, its topper or its base under the panel; the shots with a switch or a button and no panel, S19 and S20, are not in this check)`,
    });
    lines.push({
      name: 'macro shots',
      ok: macroShots > 0 && macroOk,
      detail: macroShots === 0 ? 'no shot of the film is a macro, so nothing was measured' : `${width} by ${height}, every frame of the ${macroShots} macro shots; the least distance of the focused subject from an edge, as a percent of the width: ${macroParts.join('; ')} (asked: at least ${pc(MACRO_EDGE)} percent; the subject is the stand-in's point, not a modelled twig)`,
    });
  }
  // 6. The card: every tree of the catalogue, turned as the loop turns it, on every frame of the loop. The loop is
  // the film's, so it waits with the film's other checks until the timeline is handed in.
  if (!timeline) {
    lines.push({ name: 'card', ok: null, detail: `not measured yet: the tree inside the centred ${config.card.crops.join(' and ')} crops for every frame of the loop; the film's timeline was not handed in` });
  } else {
    const loop = loopOf(config);
    const crops = config.card.crops.map((c) => ({ shape: c, box: centredCrop(c, LOOP_ASPECT) }));
    if (!loop || !trees.length || !crops.length || crops.some((c) => !c.box)) {
      lines.push({ name: 'card', ok: false, detail: !loop ? 'no whole number of the film\'s bars fits the seconds of `card.seconds`, so there is no loop and nothing was measured' : 'the catalogue names no tree or the config no crop of the card that can be read, so nothing was measured' });
    } else {
      let ok = true;
      const parts: string[] = [];
      for (const c of crops) {
        const box = c.box!;
        let room = Infinity;
        for (const t of trees) {
          const pts = shapes.get(t)!;
          for (let f = 0; f < loop.frames; f++) {
            const at = loopFrame(loop, f, t.height);
            const a = (at.turn * Math.PI) / 180;
            const co = exact.cos(a), si = exact.sin(a);
            for (const p of pts) {
              const q = placeInFilmFrame(at.camera, LOOP_ASPECT, [p[0] * co + p[2] * si, p[1], p[2] * co - p[0] * si]);
              if (!q) { room = -Infinity; continue; }
              room = Math.min(room, q.x - box.x0, box.x1 - q.x, (q.y - box.y0) / LOOP_ASPECT, (box.y1 - q.y) / LOOP_ASPECT);
            }
          }
        }
        if (!(room >= -EPS)) ok = false;
        parts.push(`${c.shape}: the least room between any tree and the crop's edge is ${pc(room)} percent of the frame's width`);
      }
      const again = loopFrame(loop, loop.frames, 1), first = loopFrame(loop, 0, 1);
      const closed = again.turn === first.turn && again.frame === first.frame;
      if (!closed) ok = false;
      lines.push({ name: 'card', ok, detail: `a loop of ${loop.bars} bars, ${loop.seconds} s, ${loop.frames} frames, ${trees.length} trees with the tallest and the widest topper and the widest base, every frame; ${parts.join('; ')}; the frame after the last ${closed ? 'is' : 'IS NOT'} the first (asked: the tree inside the centred ${config.card.crops.join(' and ')} crops for every frame of the loop; the loop's path is measured here, and no command draws it yet)` });
    }
  }
  return lines;
}

export interface FramingVerdict {
  /** The exit code of `npm run measure -- --framing`: 0 green; 1 a check failed, or none ran; 3 none failed and some are not measured yet. */
  code: 0 | 1 | 3;
  green: boolean;
  measured: number;
  failed: number;
  notMeasured: number;
  /** The command's last line. */
  summary: string;
}

/** What the lines add up to. Green only when every check was measured and none failed. */
export function framingVerdict(lines: readonly FramingLine[]): FramingVerdict {
  const failed = lines.filter((c) => c.ok === false);
  const waiting = lines.filter((c) => c.ok === null);
  const measured = lines.length - waiting.length;
  const counts = { measured, failed: failed.length, notMeasured: waiting.length };
  if (!lines.length) return { code: 1, green: false, ...counts, summary: 'measure --framing FAILED: no check ran.' };
  if (failed.length) {
    return { code: 1, green: false, ...counts, summary: `measure --framing FAILED: ${failed.length} of ${measured} measured checks (${failed.map((c) => c.name).join(', ')}).` };
  }
  if (waiting.length) {
    return {
      code: 3,
      green: false,
      ...counts,
      summary: `measure --framing: NOT GREEN YET. ${measured} of ${lines.length} checks measured, all ${measured} inside their limits; ${waiting.length} not measured yet (${waiting.map((c) => c.name).join(', ')}).`,
    };
  }
  return { code: 0, green: true, ...counts, summary: `measure --framing: green, ${lines.length} of ${lines.length} checks (MEASURED from the config).` };
}

/**
 * The walls and the film's cameras, shot by shot, through every frame: which sides of which room the lens stands
 * behind (those are not drawn in that frame, src/scenes/walls.ts), and what of the room still lies between the lens
 * and the point the shot looks at. A shot with nothing to say is left out.
 */
export function wallChecks(config: Config, timeline: Timeline): WallLine[] {
  const film = createFilmDriver(config, timeline);
  const fps = timeline.grid.fps;
  const out: WallLine[] = [];
  for (const shot of timeline.shots) {
    const behind = new Map<RoomSide, number[]>();
    const left = new Map<string, number[]>();
    const front: number[] = [];
    const opened = new Set<string>();
    const macro = new Map<string, number[]>();
    let room = '';
    for (let f = shot.startFrame; f < shot.endFrame; f++) {
      const fr = film(f / fps);
      const plan = roomPlan(fr.moment.room.room);
      room = plan.id;
      for (const side of sidesBehind(plan, fr.camera.position)) behind.set(side, [...(behind.get(side) ?? []), f]);
      if (pastFront(plan, fr.camera.position)) front.push(f);
      const walls = openedFor(plan, fr.camera.position);
      const gone = hiddenFor(plan, fr.camera.position, fr.camera.target, fr.subject, fr.moment.room.switches);
      for (const n of walls) opened.add(n);
      for (const n of gone) if (!walls.includes(n)) macro.set(n, [...(macro.get(n) ?? []), f]);
      for (const n of between(plan, fr.camera.position, fr.camera.target, fr.moment.room.switches)) {
        if (!gone.includes(n)) left.set(n, [...(left.get(n) ?? []), f]);
      }
    }
    if (!behind.size && !left.size && !front.length && !macro.size) continue;
    out.push({
      shot: shot.code,
      room,
      behind: [...behind].map(([side, frames]) => ({ side, frames: runs(frames) })),
      front: runs(front),
      opened: [...opened],
      macro: [...macro].map(([name, frames]) => ({ name, frames: runs(frames) })),
      left: [...left].map(([name, frames]) => ({ name, frames: runs(frames) })),
    });
  }
  return out;
}

/** A wall line in words, as `npm run measure -- --framing` prints it. */
export function wallWords(line: WallLine): string {
  const span = (r: [number, number][]): string => r.map(([a, b]) => (a === b ? `${a}` : `${a} to ${b}`)).join(', ');
  const parts: string[] = [];
  for (const b of line.behind) parts.push(`the lens stands ${b.side === 'ceiling' ? 'above the ceiling' : `behind the ${b.side} wall`} on frames ${span(b.frames)}`);
  if (line.front.length) parts.push(`past the open front on frames ${span(line.front)}`);
  if (line.opened.length) parts.push(`not drawn then: ${line.opened.join(', ')}`);
  for (const m of line.macro) parts.push(`not drawn, between the lens and the subject of the macro: ${m.name} on frames ${span(m.frames)}`);
  for (const l of line.left) parts.push(`still between the lens and what it looks at: ${l.name} on frames ${span(l.frames)}`);
  return `${line.shot} (${line.room}): ${parts.join('; ')}`;
}
