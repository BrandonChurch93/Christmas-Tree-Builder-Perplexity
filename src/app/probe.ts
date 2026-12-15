// The probe page (?mode=probe, kit/REQUESTS.md row 52). A page that stands by itself: it draws the designed scene at
// each quality level in turn, the best first, times the frames, and ends with the result as plain text a person can
// select, one button that copies it and one line that says what to do with it. Nothing else of the interface is on it.
// Asked from the live page by its review control Measure this device (row 144), it offers the way back to that page.
// For each level it tells what the first picture cost and how many programs the renderer holds then, and the word
// roomPrograms as the address has it (row 146): read from the address alone, nothing of the rooms' folder is asked.
// With look=fraser in the address the real fir is drawn; every switch of the address is read as the live page reads it,
// since src/main.ts builds the scene before it hands over here.
//
// The arithmetic and the form of the result are pure and are tested in Node (tests/ui-probe.test.ts). The page itself
// is `runProbe`, the one call src/main.ts makes.
import type { Config, LevelName } from '../core/config';
import type { FrameRequest, FrameStats, FrameSource } from '../core/renderer';
import { lookOn } from '../core/lookSettings';
import { LEVEL_ORDER, LONGEST_FRAME_MS, WARM_UP_SHARE, barFor, canvasFor, fpsOf, ladder, pixelRatioFor, startLevel } from '../scenes/levels';
import { copy } from '../ui/copy';
import { backAddress } from './realUnits';

type Levels = Config['levels'];

/** The longest a level is timed for, in seconds of frames drawn in view. Not a number of the kit: the page's own bound. */
export const PROBE_BOUND_SECONDS = 15;

/** How many frames a level is timed for, and how long at the most. */
export interface ProbePlan {
  /** Frames drawn first and not counted: the share src/scenes/levels.ts leaves out of a probe. */
  warmUp: number;
  /** Frames counted after them: `levels.probeFrames`. */
  counted: number;
  /** The bound of one level, in milliseconds of frames drawn in view. */
  boundMs: number;
}

export function probePlan(levels: Levels, boundSeconds: number = PROBE_BOUND_SECONDS): ProbePlan {
  return { warmUp: Math.floor(levels.probeFrames * WARM_UP_SHARE), counted: levels.probeFrames, boundMs: boundSeconds * 1000 };
}

/** The middle value of a list: half of it is smaller. Null for an empty list. */
export function middle(values: readonly number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/**
 * The frame time that at most one frame in twenty is slower than: of the times in order, the one at nineteen
 * twentieths of the way. Null for an empty list.
 */
export function slowestTwentieth(frameMs: readonly number[]): number | null {
  if (!frameMs.length) return null;
  const s = [...frameMs].sort((a, b) => a - b);
  return s[Math.max(0, Math.ceil((s.length * 19) / 20) - 1)]!;
}

/** Frames a second for a frame time in milliseconds. */
export const perSecond = (ms: number | null): number | null => (ms !== null && ms > 0 ? 1000 / ms : null);

/** The count of one level's frames while it is timed. */
export interface LevelCount {
  /** The times of the warm-up frames, in order. Not counted. */
  readonly warm: readonly number[];
  /** The times of the frames counted, in order. */
  readonly frameMs: readonly number[];
  /** Frames left out because the tab was hidden since the frame before. */
  readonly hiddenFrames: number;
  /** True when the level ended at the bound and not at its count. */
  readonly stopped: boolean;
  /**
   * One frame: its time since the frame before in milliseconds (null for the level's first frame, which has none)
   * and whether the tab was hidden since then. Returns true when the level has ended.
   */
  push(ms: number | null, hidden: boolean): boolean;
}

export function createLevelCount(plan: ProbePlan): LevelCount {
  const warm: number[] = [];
  const frameMs: number[] = [];
  let hiddenFrames = 0;
  let spent = 0;
  let stopped = false;
  return {
    warm,
    frameMs,
    get hiddenFrames() {
      return hiddenFrames;
    },
    get stopped() {
      return stopped;
    },
    push(ms, hidden) {
      if (hidden) {
        // A frame of a tab that was out of view says nothing of the device, and its time is not spent of the bound.
        hiddenFrames += 1;
        return false;
      }
      if (ms === null || !Number.isFinite(ms) || ms <= 0) return false;
      spent += ms;
      if (warm.length < plan.warmUp) warm.push(ms);
      else frameMs.push(ms);
      if (frameMs.length >= plan.counted) return true;
      if (spent >= plan.boundMs) {
        stopped = true;
        return true;
      }
      return false;
    },
  };
}

/** What the live page would start at, worked out by its own rule (`startLevel`) from this run's frames. */
export interface ProbeStart {
  /** The level, or null when the rule has no frame to go by. */
  level: LevelName | null;
  /** The level the frames were drawn at: the one the live page opens at on this device. */
  probed: LevelName;
  /** True when the address names a level: the live page then keeps it and probes nothing. */
  named: boolean;
  /** Frames the rule went by, the warm-up among them, and how many it asks for. */
  frames: number;
  wanted: number;
  /** Frames a second as the rule reads them. */
  fps: number | null;
  /** The floor the rule was read with: a fine pointer's or a coarse one's (row 157, (g)). Left out: the coarse one's. */
  floor?: number;
}

/**
 * The live page's sharp start on this device (row 157): the ratio and the canvas it starts at, its level's own
 * ratio, which this page timed the level at, and the first step it takes when its meter finds it slow.
 */
export interface ProbeSharp {
  level: LevelName;
  ratio: number;
  canvas: { width: number; height: number };
  own: number;
  /** Null where there is no step under the start. */
  next: { level: LevelName; ratio: number } | null;
}

/** The sharp start of a live page that opens at `level` in this window, for a pointer that is fine or not. */
export function probeSharp(levels: Levels, level: LevelName, devicePixelRatio: number, width: number, height: number, fine: boolean): ProbeSharp {
  const at = canvasFor(levels, level, devicePixelRatio, width, height, true);
  const under = ladder(levels, level, devicePixelRatio, fine, true)[1] ?? null;
  return {
    level,
    ratio: at.ratio,
    canvas: { width: at.width, height: at.height },
    own: pixelRatioFor(levels, level, devicePixelRatio),
    next: under ? { level: under.level, ratio: canvasFor(levels, under.level, devicePixelRatio, width, height, under.sharp).ratio } : null,
  };
}

/**
 * The start level by the live page's rule. The live page feeds its meter the first `levels.probeFrames` frames it
 * draws that took no longer than `LONGEST_FRAME_MS`, the warm-up among them. `frames` are this run's frames at the
 * level the live page opens at, in order, the warm-up first. With fewer frames than the rule asks for (a level that
 * ended at the bound) the rule is read on those there are, and `frames` says how many.
 */
export function probeStart(levels: Levels, frames: readonly number[], probed: LevelName, named: LevelName | null, fine = false): ProbeStart {
  const floor = barFor(levels, fine);
  if (named) return { level: named, probed: named, named: true, frames: 0, wanted: levels.probeFrames, fps: null };
  const live = frames.filter((ms) => ms <= LONGEST_FRAME_MS).slice(0, levels.probeFrames);
  const rule = live.length >= levels.probeFrames ? levels : { ...levels, probeFrames: live.length };
  const level = live.length ? startLevel(rule, live, probed, floor) : null;
  const fps = fpsOf(live.slice(Math.floor(rule.probeFrames * WARM_UP_SHARE)));
  return { level: fps === null ? null : level, probed, named: false, frames: live.length, wanted: levels.probeFrames, fps, ...(fine ? { floor } : {}) };
}

/** One level of the result. */
export interface ProbeLevel {
  level: LevelName;
  pixelRatio: number;
  canvas: { width: number; height: number };
  /** The times of the frames counted. */
  frameMs: readonly number[];
  /** How many frames were asked for. */
  wanted: number;
  /** Warm-up frames drawn before them and not counted. */
  warmUp: number;
  /** True when the level ended at the bound. */
  stopped: boolean;
  /** Triangles of the last frame: drawn by the scene pass and the shadow pass after culling, and held by the scene. */
  trianglesDrawn: number;
  trianglesScene: number;
  drawCalls: number;
  /** What the level's first picture cost (row 146). Null when the level ended before one was drawn. */
  first: FirstPicture | null;
  /** The longest of the warm-up frames, in milliseconds. Null when there was none. */
  longestWarmMs: number | null;
}

/**
 * What a level's first picture cost (kit/REQUESTS.md row 146). The time runs from the moment the level is set on the
 * ready scene (for the first level that is the moment the scene says it is ready for its first frame) to the end of
 * the first picture drawn at it, the wait for the browser's frame between them included. A card may finish after the
 * draw call returns, so one pixel is read back after the draw: the read waits for the card, and the time ends there.
 */
export interface FirstPicture {
  /** From the level set on the ready scene to the end of its first picture, in milliseconds. */
  ms: number;
  /** Of that, the draw call and the read back after it. */
  drawMs: number;
  /** True when one pixel was read back after the draw; false when the time ended as the draw call returned. */
  readBack: boolean;
  /** How many programs the renderer holds then, by its own info. Null when it does not tell. */
  programs: number | null;
  /**
   * Of those, how many were not held at the first picture of the level before, by the renderer's own ids: a program
   * made anew for this level has an id of its own. Null for the first level, which has none before it, and where
   * the renderer does not tell.
   */
  programsNew: number | null;
}

/** The whole result, as the text is made from it. */
export interface ProbeResult {
  /** The commit the build was made from, or null when the build was not told. */
  commit: string | null;
  /** The address's switches, as written: "?mode=probe&look=fraser". */
  address: string;
  /** The address's word roomPrograms as written, read from the address alone. Null when the address has none. */
  roomPrograms: string | null;
  /** True when the real fir is drawn (look=fraser). */
  realFir: boolean;
  /** The graphics card's name as the browser gives it. */
  graphics: string;
  /** The browser's own name line. */
  browser: string;
  window: { width: number; height: number; pixelRatio: number };
  levels: readonly ProbeLevel[];
  start: ProbeStart;
  /** The live page's sharp start (row 157); left out where the address names a level. */
  sharp?: ProbeSharp;
  /** How often the tab was hidden during the run, and how many frames were left out for it. */
  hidden: { times: number; frames: number };
  /** The run from its first frame to its last, in seconds. */
  seconds: number;
  /** The bound of one level, in seconds. */
  boundSeconds: number;
  /** What stopped the run early, in words; null for a run that ended by itself. */
  error: string | null;
}

/** The first line of every result. */
export const PROBE_HEAD = `${copy.product.name} probe`;

const one = (n: number | null): string => (n === null ? 'none' : n.toFixed(1));
const whole = (n: number): string => Math.round(n).toLocaleString('en-US');
/** A number as short as it reads: 2, 1.5, 1.25, 2.63. */
const short = (n: number): string => String(Math.round(n * 100) / 100);

/** The result as plain text: one fact a line, a label, a colon and its value, so it reads on a narrow screen. */
export function probeText(r: ProbeResult, levels: Levels): string {
  const lines: string[] = [
    PROBE_HEAD,
    `Build: ${r.commit ?? 'not told its commit'}`,
    `Address: ${r.address || 'no switches'}`,
    `Address word roomPrograms: ${r.roomPrograms === null ? 'not in the address' : r.roomPrograms || 'written with no value'}`,
    `Tree: ${r.realFir ? 'the real fir' : 'stand-in shapes'}`,
    `Graphics: ${r.graphics}`,
    `Browser: ${r.browser}`,
    `Window: ${r.window.width} by ${r.window.height}, pixel ratio ${short(r.window.pixelRatio)}`,
    `Tab hidden during the run: ${r.hidden.times ? `yes, ${r.hidden.times} ${r.hidden.times === 1 ? 'time' : 'times'}, ${r.hidden.frames} ${r.hidden.frames === 1 ? 'frame' : 'frames'} left out` : 'no'}`,
  ];
  for (const l of r.levels) {
    const mid = middle(l.frameMs);
    const slow = slowestTwentieth(l.frameMs);
    const f = l.first;
    lines.push(
      '',
      `Level: ${l.level}`,
      `Pixel ratio: ${short(l.pixelRatio)}, canvas ${l.canvas.width} by ${l.canvas.height}`,
      f
        ? `First picture: ${whole(f.ms)} ms from the level set to its first picture drawn, ${whole(f.drawMs)} ms of it the draw, ${f.readBack ? 'ended by one pixel read back after the draw' : 'ended as the draw call returned'}; ${f.programs === null ? 'programs held not told' : `${f.programs} ${f.programs === 1 ? 'program' : 'programs'} held${f.programsNew === null ? '' : `, ${f.programsNew} of them not held at the level before`}`}`
        : 'First picture: none drawn',
      `Longest frame not counted: ${l.longestWarmMs === null ? 'none, no warm-up frame was timed' : `${one(l.longestWarmMs)} ms, among the warm-up frames`}`,
      l.frameMs.length
        ? `Frames a second: ${one(perSecond(mid))} middle (${one(mid)} ms), ${one(perSecond(slow))} slowest twentieth (${one(slow)} ms)`
        : 'Frames a second: none counted',
      `Frames counted: ${l.frameMs.length} of ${l.wanted}, after ${l.warmUp} warm-up frames not counted${l.stopped ? `, stopped at ${short(r.boundSeconds)} seconds` : ''}`,
      `Triangles: ${whole(l.trianglesDrawn)} drawn, ${whole(l.trianglesScene)} in the scene`,
      `Draw calls: ${whole(l.drawCalls)}`,
    );
  }
  const s = r.start;
  const floor = `the floor is ${s.floor ?? levels.stepDownBelowFps}`;
  // The frames the live page's rule rests on: of the level's first frames of 500 ms or less, those after its warm-up share.
  const rests = `on frames ${Math.floor(s.frames * WARM_UP_SHARE) + 1} to ${s.frames} of that level`;
  const from = s.frames < s.wanted ? `, it asks for ${s.wanted} frames` : '';
  lines.push(
    '',
    s.named
      ? `Live page: stays at ${s.level}, the level named in the address`
      : s.level === null
        ? `Live page would start at: not decided, no frame of ${LONGEST_FRAME_MS} ms or less at ${s.probed}`
        : `Live page would start at: ${s.level} (timed at ${s.probed}: ${one(s.fps)} frames a second by its rule ${rests}, ${floor}${from})`,
  );
  // Row 157: the ratio the live page starts at. This page timed each level at the level's own ratio, and says so.
  const q = r.sharp;
  if (q && !s.named) {
    const step = q.next ? `found slow there it steps first to ${q.next.level} at ${short(q.next.ratio)} to 1` : 'there is no step under it';
    lines.push(
      q.ratio > q.own
        ? `Live page start ratio: ${short(q.ratio)} to 1 at ${q.level}, canvas ${q.canvas.width} by ${q.canvas.height} (the level's own is ${short(q.own)} to 1, and the timing above was taken at that); ${step}`
        : `Live page start ratio: ${short(q.ratio)} to 1 at ${q.level}, canvas ${q.canvas.width} by ${q.canvas.height}, the level's own; ${step}`,
    );
  }
  const stopped = r.levels.filter((l) => l.stopped).map((l) => l.level);
  const missing = LEVEL_ORDER.filter((name) => !r.levels.some((l) => l.level === name));
  lines.push(
    r.error !== null
      ? `Run: stopped early after ${one(r.seconds)} seconds${missing.length ? `, not timed: ${missing.join(', ')}` : ''}. ${r.error}`
      : stopped.length
        ? `Run: ended in ${one(r.seconds)} seconds, stopped at the bound of ${short(r.boundSeconds)} seconds on ${stopped.join(', ')}`
        : `Run: ended whole in ${one(r.seconds)} seconds`,
    'How to read it: middle means half the frames were quicker. Slowest twentieth means one frame in twenty was slower. Frames come at the rate of the screen, so 60 or 120 means the device kept up. First picture is the wait before a level shows, most of it the card making its programs.',
  );
  return lines.join('\n');
}

/** What the page knows of a browser that gave no WebGL2. */
export interface ProbeCannotDraw {
  commit: string | null;
  address: string;
  browser: string;
  window: { width: number; height: number; pixelRatio: number };
}

/** The result of a browser that gave no WebGL2: the same head, and one line that says nothing was measured. */
export function probeCannotDrawText(r: ProbeCannotDraw): string {
  return [
    PROBE_HEAD,
    `Build: ${r.commit ?? 'not told its commit'}`,
    `Address: ${r.address || 'no switches'}`,
    'Graphics: none, this browser gave no WebGL2',
    `Browser: ${r.browser}`,
    `Window: ${r.window.width} by ${r.window.height}, pixel ratio ${short(r.window.pixelRatio)}`,
    '',
    'Run: nothing was measured, this browser gave no WebGL2',
  ].join('\n');
}

/** What a result text holds, read back from it: for the tests and for the check in the browser. */
export interface ProbeRead {
  /** Every "Label: value" line before the first level. */
  head: Record<string, string>;
  /** Each level's lines, in the order they stand. */
  levels: { level: string; lines: Record<string, string> }[];
  /** The line on the live page and the line on the run. */
  live: string | null;
  run: string | null;
  /** The line on the live page's start ratio (row 157); left out of a result that has none. */
  startRatio?: string;
}

/** Reads a result text back. Null when it does not start as a result does. */
export function readProbeText(text: string): ProbeRead | null {
  const lines = text.split('\n');
  if (lines[0] !== PROBE_HEAD) return null;
  const read: ProbeRead = { head: {}, levels: [], live: null, run: null };
  let into = read.head;
  for (const line of lines.slice(1)) {
    const at = line.indexOf(': ');
    if (at < 0) continue;
    const label = line.slice(0, at);
    const value = line.slice(at + 2);
    if (label === 'Level') {
      const level = { level: value, lines: {} as Record<string, string> };
      read.levels.push(level);
      into = level.lines;
    } else if (label === 'Live page' || label === 'Live page would start at') read.live = line;
    else if (label === 'Live page start ratio') read.startRatio = line;
    else if (label === 'Run') read.run = line;
    else if (label !== 'How to read it') into[label] = value;
  }
  return read;
}

/** What the page is handed by src/main.ts: the scene it built from the address, and the means to draw and size it. */
export interface ProbeParts {
  config: Config;
  canvas: HTMLCanvasElement;
  renderer: {
    readonly graphics: string;
    readonly size: { width: number; height: number };
    setSize(width: number, height: number): void;
    render(src: FrameSource, req: FrameRequest): FrameStats;
    /** Waits for the graphics card to finish what was drawn (one pixel read back). */
    finish?(): void;
    /** The renderer's own info: the programs it holds. */
    readonly gl?: { readonly info: { readonly programs: readonly { readonly id?: number }[] | null } };
  };
  scene: FrameSource & { counts: { triangles: number }; setWindow?(size: { width: number; height: number } | null): void };
  /** Sets the quality level as the live page does. */
  setLevel(level: LevelName): unknown;
  /** The level the live page opens at on this device, before its own probe. */
  level: LevelName;
  /** Resolves when the scene is ready for its first frame. */
  ready: Promise<unknown>;
}

const STYLE = `
#probe{position:fixed;left:0;right:0;top:0;z-index:80;padding:calc(1rem + env(safe-area-inset-top)) calc(1rem + env(safe-area-inset-right)) 1.5rem calc(1rem + env(safe-area-inset-left));
  background:linear-gradient(180deg,rgba(11,9,7,.92),rgba(11,9,7,.72) 70%,rgba(11,9,7,0));color:var(--ink,#F4ECDD);font-family:var(--font-ui,system-ui,sans-serif)}
#probe[data-state="done"]{bottom:0;overflow:auto;background:#0B0907;padding-bottom:calc(1.5rem + env(safe-area-inset-bottom));touch-action:pan-y;-webkit-overflow-scrolling:touch}
#probe>*{max-width:44rem;margin-left:auto;margin-right:auto}
#probe h1{font-size:1rem;font-weight:400;letter-spacing:.17em;text-transform:uppercase}
#probe p{margin-top:.6rem;font-size:1rem;line-height:1.4;color:var(--ink-2,rgba(244,236,221,.7))}
#probe button{display:block;margin-top:1rem;padding:0 1.5rem;border-radius:999px;background:var(--gold,#D9AE6A);color:var(--on-gold,#1C140A);font-size:1rem;font-weight:500}
#probe button[data-way="back"]{background:none;border:1px solid var(--line,rgba(244,236,221,.15));color:var(--ink,#F4ECDD)}
#probe pre{margin-top:1rem;padding:1rem;border:1px solid var(--line,rgba(244,236,221,.15));border-radius:.75rem;background:rgba(244,236,221,.04);
  font:400 .8125rem/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text;-webkit-touch-callout:default;cursor:text}
`;

/** The commit the build was made from: the build names it in VITE_CTB_COMMIT. Null when it did not. */
function buildCommit(): string | null {
  const told: unknown = import.meta.env?.VITE_CTB_COMMIT;
  return typeof told === 'string' && told.trim() ? told.trim() : null;
}

/** The page's own pieces: the title and the one line. The canvas stays under them while the levels are timed. */
function probePage(): { box: HTMLDivElement; say: HTMLParagraphElement } {
  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);
  const box = document.createElement('div');
  box.id = 'probe';
  box.dataset.state = 'loading';
  const title = document.createElement('h1');
  title.textContent = copy.added.probe.title;
  const say = document.createElement('p');
  say.setAttribute('role', 'status');
  say.textContent = copy.added.probe.loading;
  box.append(title, say);
  document.body.appendChild(box);
  document.body.dataset.probe = 'loading';
  return { box, say };
}

/** The end of the page: the line, the Copy button and the block of text, with the canvas taken out of sight. */
function probeEnd(page: { box: HTMLDivElement; say: HTMLParagraphElement }, canvas: HTMLCanvasElement, text: string, line: string, touchPx: number): void {
  const words = copy.added.probe;
  const { box, say } = page;
  canvas.style.display = 'none';
  say.textContent = line;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = words.copy;
  button.style.minHeight = `${touchPx}px`;
  const block = document.createElement('pre');
  block.tabIndex = 0;
  block.textContent = text;
  const refused = (): void => {
    // The text stays on the page and is selected, so a person copies it by hand.
    const sel = window.getSelection();
    sel?.removeAllRanges();
    const range = document.createRange();
    range.selectNodeContents(block);
    sel?.addRange(range);
    say.textContent = words.refused;
  };
  button.addEventListener('click', () => {
    const clip = navigator.clipboard;
    if (!clip || typeof clip.writeText !== 'function') {
      refused();
      return;
    }
    clip.writeText(text).then(() => {
      button.textContent = words.copied;
    }, refused);
  });
  box.append(button);
  // Row 144: asked from the page by Measure this device, the probe offers the way back to that page as it was.
  const way = backAddress(location.href);
  if (way !== null) {
    const back = document.createElement('button');
    back.type = 'button';
    back.dataset.way = 'back';
    back.textContent = words.back;
    back.style.minHeight = `${touchPx}px`;
    let gone = false;
    back.addEventListener('click', () => {
      if (gone) return;
      gone = true;
      location.assign(way);
    });
    box.append(back);
  }
  box.append(block);
  box.dataset.state = 'done';
  // The one thing to do next is under the keys at once.
  button.focus({ preventScroll: true });
  document.body.dataset.probe = 'done';
}

/**
 * The probe page of a browser that gave no WebGL2: the same page with the same Copy button, and a text that says
 * nothing was measured. Called by src/main.ts where the renderer could not be made.
 */
export function showProbeCannotDraw(config: Config, canvas: HTMLCanvasElement): void {
  const text = probeCannotDrawText({
    commit: buildCommit(),
    address: location.search,
    browser: navigator.userAgent,
    window: { width: window.innerWidth, height: window.innerHeight, pixelRatio: window.devicePixelRatio || 1 },
  });
  probeEnd(probePage(), canvas, text, copy.added.probe.cannotDraw, config.screens.minTouchPx);
}

/** Runs the probe on the page and shows its result. Called once, by src/main.ts, in place of the page's own loop. */
export function runProbe(parts: ProbeParts): void {
  const { config, canvas, renderer, scene } = parts;
  const words = copy.added.probe;
  const plan = probePlan(config.levels);
  const asked = new URLSearchParams(location.search).get('level');
  const named = (LEVEL_ORDER as readonly string[]).includes(asked ?? '') ? (asked as LevelName) : null;

  const page = probePage();
  const { box, say } = page;

  let hiddenSince = document.hidden;
  let hiddenTimes = 0;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    hiddenSince = true;
    hiddenTimes += 1;
  });

  const done: ProbeLevel[] = [];
  const timed = new Map<LevelName, readonly number[]>();
  let hiddenFrames = 0;
  let began = -1;

  // Row 157, (g): a fine pointer (a mouse, a trackpad) has its own floor and its own order of steps.
  const fine = !(typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
  const show = (error: string | null): void => {
    const probed = named ?? parts.level;
    const result: ProbeResult = {
      commit: buildCommit(),
      address: location.search,
      roomPrograms: new URLSearchParams(location.search).get('roomPrograms'),
      realFir: lookOn('fraser'),
      graphics: renderer.graphics,
      browser: navigator.userAgent,
      window: { width: window.innerWidth, height: window.innerHeight, pixelRatio: window.devicePixelRatio || 1 },
      levels: done,
      start: probeStart(config.levels, timed.get(probed) ?? [], probed, named, fine),
      ...(named ? {} : { sharp: probeSharp(config.levels, probed, window.devicePixelRatio || 1, window.innerWidth, window.innerHeight, fine) }),
      hidden: { times: hiddenTimes, frames: hiddenFrames },
      seconds: began < 0 ? 0 : (performance.now() - began) / 1000,
      boundSeconds: plan.boundMs / 1000,
      error,
    };
    probeEnd(page, canvas, probeText(result, config.levels), error === null ? words.done : words.failed, config.screens.minTouchPx);
  };

  let at = 0;
  let count = createLevelCount(plan);
  let last = -1;
  let frames = 0;
  let first = -1;
  // Row 146: when the level was set, and what its first picture cost.
  let levelSet = 0;
  let opened: FirstPicture | null = null;
  /** The ids of the programs held at the first picture of the level before. Null before the first level. */
  let heldBefore: ReadonlySet<number> | null = null;

  /** Sets a level as the live page does: the scene is told, and the canvas is sized by the level's pixel ratio. */
  const begin = (level: LevelName): number => {
    levelSet = performance.now();
    opened = null;
    parts.setLevel(level);
    const ratio = pixelRatioFor(config.levels, level, window.devicePixelRatio || 1);
    renderer.setSize(Math.max(2, Math.floor(window.innerWidth * ratio)), Math.max(2, Math.floor(window.innerHeight * ratio)));
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    scene.setWindow?.({ width: window.innerWidth, height: window.innerHeight });
    count = createLevelCount(plan);
    last = -1;
    say.textContent = words.running(at + 1, LEVEL_ORDER.length);
    return ratio;
  };

  let ratio = 1;
  const frame = (now: number): void => {
    try {
      if (first < 0) first = now;
      const opening = last < 0;
      const ms = opening ? null : now - last;
      last = now;
      const hidden = hiddenSince || document.hidden;
      hiddenSince = document.hidden;
      const drawFrom = opening ? performance.now() : 0;
      const stats = renderer.render(scene, { time: (now - first) / 1000, shutter: 0, samples: 1, frameIndex: frames });
      if (opening) {
        // The level's first picture: the read back waits for the card, so the time covers the work and not the call alone.
        const readBack = typeof renderer.finish === 'function';
        if (readBack) renderer.finish!();
        const end = performance.now();
        const held = renderer.gl?.info.programs ?? null;
        const ids = held ? new Set(held.map((p) => p.id).filter((id): id is number => typeof id === 'number')) : null;
        const told = held !== null && ids !== null && ids.size === held.length;
        opened = {
          ms: end - levelSet,
          drawMs: end - drawFrom,
          readBack,
          programs: held ? held.length : null,
          programsNew: told && heldBefore ? [...ids!].filter((id) => !heldBefore!.has(id)).length : null,
        };
        heldBefore = told ? ids : null;
      }
      frames += 1;
      if (count.push(ms, hidden)) {
        const level = LEVEL_ORDER[at]!;
        hiddenFrames += count.hiddenFrames;
        timed.set(level, [...count.warm, ...count.frameMs]);
        done.push({
          level,
          pixelRatio: ratio,
          canvas: renderer.size,
          frameMs: count.frameMs,
          wanted: plan.counted,
          warmUp: count.warm.length,
          stopped: count.stopped,
          trianglesDrawn: stats.trianglesDrawn,
          trianglesScene: scene.counts.triangles,
          drawCalls: stats.drawCalls,
          first: opened,
          longestWarmMs: count.warm.length ? Math.max(...count.warm) : null,
        });
        at += 1;
        if (at >= LEVEL_ORDER.length) {
          show(null);
          return;
        }
        ratio = begin(LEVEL_ORDER[at]!);
      }
      requestAnimationFrame(frame);
    } catch (err) {
      show(`An error while drawing: ${String(err instanceof Error ? err.message : err)}`);
    }
  };

  const go = (): void => {
    try {
      began = performance.now();
      box.dataset.state = 'running';
      document.body.dataset.probe = 'running';
      ratio = begin(LEVEL_ORDER[0]!);
      requestAnimationFrame(frame);
    } catch (err) {
      show(`An error before the first frame: ${String(err instanceof Error ? err.message : err)}`);
    }
  };
  parts.ready.then(go, go);
}
