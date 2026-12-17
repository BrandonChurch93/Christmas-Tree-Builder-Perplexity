// The cut: the shot list and cue sheet as data, and the checks that keep them on the grid.
// `npm run measure -- --cut` prints what checkCut returns (kit/07-QUALITY-BAR.md, Machine checks).
import type { Config } from '../core/config';
import { BLUR_LEAST, BLUR_MOST } from './lens';
import {
  type Grid,
  type Position,
  barSeconds,
  frameAt,
  framesOffBeat,
  framesPerBeat,
  parsePosition,
  positionBeats,
  positionFrame,
  positionSeconds,
  totalFrames,
  totalSeconds,
} from './grid';

export interface CutCue {
  at: string;
  do: string;
  expect: string;
  t?: number;
}

/** The camera plan for one shot. Numbers are a starting plan and open to tuning; each change is logged. */
export interface CutLens {
  focalMm: number;
  fStop: number;
  /**
   * The most the shot's focus blur may be, as a share of the frame's width (a radius), inside BLUR_LEAST to
   * BLUR_MOST: the opening is narrowed until neither a far point nor the shot's own aim is blurred by more
   * (decision (787), point 4). Left out: the opening is the lens's own.
   */
  blur?: number;
  /**
   * A close shot's nearness: how far the lens stands from the thing the shot is about, in metres. One number, so
   * the shot can move nearer when the near needle and the near bulb hold (the lead's decisions (800) and (807) of
   * Dec 16). Where the cut names none, the camera's own distance for the shot.
   */
  away?: number;
  /** The grip in a word or two: Slider, Crane, Dolly, Locked. */
  rig: string;
  move: string;
  framing: string;
  focus: string;
}

export interface CutShot {
  code: string;
  name: string;
  section: string;
  start: string;
  end: string;
  room: string | null;
  camera: string;
  transition: string;
  look: string[];
  shows: string;
  /** The end card's shot only: the line under the title's rule, word for word as the approved draft's card has it. */
  card?: { subLine: string };
  ui: string;
  light: string;
  cues: CutCue[];
  t0: number;
  t1: number;
  f0: number;
  f1: number;
  bars: number;
  lens?: CutLens;
}

export interface CutSection {
  id: string;
  name: string;
  bars: number[];
  music?: string;
  energy?: number;
  t0?: number;
  t1?: number;
}

export interface ShotsFile {
  project: string;
  draft: string;
  bpm: number;
  beats_per_bar: number;
  fps: number;
  bars: number;
  beat_s: number;
  bar_s: number;
  seconds: number;
  frames: number;
  width: number;
  height: number;
  sections: CutSection[];
  shots: CutShot[];
}

export interface CueSheet {
  schema: string;
  fps: number;
  note?: string;
  scenes: { id: number; name: string; cues: CutCue[] }[];
}

export type FilmConfig = Config['film'];

export interface CutCheck {
  name: string;
  ok: boolean;
  detail: string;
}

/**
 * The light show (the lead's decisions (784), point 4, and (790) of Dec 16, on Brandon's word of 11:59 AM MT): the
 * shots that stand where Film Draft 02's shots 13 to 18 stood, on the same bars and frames so that the music holds.
 * They show the colours and the motions of the release on the real tree in the living room, the lamps low; each
 * cue names a light colour and a motion in the catalogue's own words (src/film/looks.ts, showCue).
 */
export const LIGHT_SHOW_SHOTS: readonly string[] = ['S13', 'S14', 'S15', 'S16', 'S17', 'S18'];

/**
 * The shots of the draft whose name and cues the release has changed, on the draft's own beats: S04, which showed
 * four bulb styles and shows the one bulb of the release, Micro, in four states (the lead's decision (790), point 6).
 * S01, the prologue, whose spray is lit by its own strand and sharp from its first frame (decisions (800), point 4,
 * and (814), point 2).
 */
export const RELEASE_CUES: readonly string[] = ['S01', 'S04'];

/** The words a cue may expect of the music (the cue sheet's own list). */
export const EXPECT_WORDS = ['kick', 'snare', 'low', 'soft', 'hat', 'any', 'quiet', 'pickup', 'none'];

/**
 * Which shot each fixed landmark belongs to (kit/01-BRIEF.md, Shot by shot and Timing).
 * `starts` means the shot begins on the landmark frame; `inside` means a cue inside that shot falls on it.
 */
export const LANDMARK_SHOTS: Record<string, { shot: string; how: 'starts' | 'inside'; words: string }> = {
  firstBulbFrame: { shot: 'S03', how: 'starts', words: 'the first bulb lights' },
  grooveFrame: { shot: 'S06', how: 'starts', words: 'the groove enters' },
  dropFrame: { shot: 'S11', how: 'starts', words: 'the drop' },
  lightsOutFrame: { shot: 'S19', how: 'starts', words: 'the lights-out switch' },
  photoSnapFrame: { shot: 'S20', how: 'inside', words: 'the photo' },
  endCardFrame: { shot: 'S21', how: 'starts', words: 'the end title' },
};

/** The words of the end card, top to bottom: the small line over the title, the title, the line under the rule. */
export interface CardWords {
  kicker: string;
  title: string;
  subLine: string;
}

/**
 * The end card's words, none of them written here: the project's name (the config's `name`) over the title (the
 * config's `film.endTitle`), and under the rule the line the cut gives the shot the end card starts on (`card.subLine`
 * in cut/shots.json). A cut with no such line gives an empty one, and the card draws none.
 */
export function endCardWords(name: string, film: Pick<FilmConfig, 'endTitle'>, shots: Pick<ShotsFile, 'shots'>): CardWords {
  const shot = shots.shots.find((s) => s.code === LANDMARK_SHOTS.endCardFrame!.shot);
  return { kicker: name, title: film.endTitle, subLine: shot?.card?.subLine ?? '' };
}

export function gridOf(film: FilmConfig): Grid {
  return { bpm: film.bpm, beatsPerBar: film.beatsPerBar, fps: film.fps, bars: film.bars };
}

const near = (a: number, b: number, eps = 1e-6): boolean => Math.abs(a - b) <= eps;

/** Every check on the cut. A check that fails says what it found, in words. Nothing here changes a file. */
export function checkCut(shots: ShotsFile, sheet: CueSheet, film: FilmConfig, draft?: ShotsFile): CutCheck[] {
  const g = gridOf(film);
  const perBeat = framesPerBeat(g);
  const out: CutCheck[] = [];
  const add = (name: string, problems: string[], pass: string): void => {
    out.push({ name, ok: problems.length === 0, detail: problems.length ? problems.join('; ') : pass });
  };
  const pos = (text: string): Position | null => parsePosition(text, g.beatsPerBar);
  const list = Array.isArray(shots.shots) ? shots.shots : [];

  // 1. The grid in the files is the grid in the config.
  {
    const p: string[] = [];
    const pairs: [string, number, number][] = [
      ['bpm', shots.bpm, film.bpm],
      ['beats_per_bar', shots.beats_per_bar, film.beatsPerBar],
      ['fps', shots.fps, film.fps],
      ['bars', shots.bars, film.bars],
      ['seconds', shots.seconds, film.seconds],
      ['frames', shots.frames, film.frames],
    ];
    for (const [key, have, want] of pairs) if (have !== want) p.push(`shots.json ${key} is ${have}, the config says ${want}`);
    if (sheet.fps !== film.fps) p.push(`cues.json fps is ${sheet.fps}, the config says ${film.fps}`);
    if (!near(totalSeconds(g), film.seconds)) p.push(`${film.bars} bars at ${film.bpm} beats a minute last ${totalSeconds(g)} s, the config says ${film.seconds}`);
    if (totalFrames(g) !== film.frames) p.push(`the grid holds ${totalFrames(g)} frames, the config says ${film.frames}`);
    if (film.seconds < film.minSeconds || film.seconds > film.maxSeconds) p.push(`${film.seconds} s is outside ${film.minSeconds} to ${film.maxSeconds} s`);
    if (!Number.isInteger(perBeat)) p.push(`a beat is ${perBeat} frames, not a whole number, so beats cannot all sit on frames`);
    add('grid', p, `${film.bars} bars, ${film.bpm} beats a minute, ${film.fps} frames a second, ${film.frames} frames, ${film.seconds} s; a beat is ${perBeat} frames`);
  }

  // 2. The shot list itself.
  {
    const p: string[] = [];
    if (list.length === 0) p.push('no shots');
    if (list.length > film.maxShots) p.push(`${list.length} shots, the most allowed is ${film.maxShots}`);
    list.forEach((s, i) => {
      const want = `S${String(i + 1).padStart(2, '0')}`;
      if (s.code !== want) p.push(`shot ${i + 1} is coded ${s.code}, expected ${want}`);
      if (!s.name) p.push(`${s.code} has no name`);
    });
    add('shots', p, `${list.length} shots, S01 to S${String(list.length).padStart(2, '0')}, in order (most allowed ${film.maxShots})`);
  }

  // 3. Every shot starts and ends on a whole beat, and its stored times and frames are the grid's.
  {
    const p: string[] = [];
    for (const s of list) {
      const a = pos(s.start);
      const b = pos(s.end);
      if (!a || !b) {
        p.push(`${s.code} has a position that does not read: ${s.start} to ${s.end}`);
        continue;
      }
      if (!Number.isInteger(a.beat) || !Number.isInteger(b.beat)) p.push(`${s.code} does not start and end on whole beats (${s.start} to ${s.end})`);
      if (positionBeats(b, g) <= positionBeats(a, g)) p.push(`${s.code} ends before it starts (${s.start} to ${s.end})`);
      if (s.f0 !== positionFrame(a, g)) p.push(`${s.code} f0 is ${s.f0}, ${s.start} is frame ${positionFrame(a, g)}`);
      if (s.f1 !== positionFrame(b, g)) p.push(`${s.code} f1 is ${s.f1}, ${s.end} is frame ${positionFrame(b, g)}`);
      if (!near(s.t0, positionSeconds(a, g))) p.push(`${s.code} t0 is ${s.t0}, ${s.start} is ${positionSeconds(a, g)} s`);
      if (!near(s.t1, positionSeconds(b, g))) p.push(`${s.code} t1 is ${s.t1}, ${s.end} is ${positionSeconds(b, g)} s`);
      const bars = (positionBeats(b, g) - positionBeats(a, g)) / g.beatsPerBar;
      if (!near(s.bars, bars)) p.push(`${s.code} says ${s.bars} bars, its positions span ${bars}`);
    }
    add('positions', p, 'every shot starts and ends on a whole beat; stored seconds and frames equal the grid');
  }

  // 4. No gap, no overlap, the whole length covered.
  {
    const p: string[] = [];
    if (list.length) {
      if (list[0].f0 !== 0) p.push(`the first shot starts on frame ${list[0].f0}, not 0`);
      for (let i = 1; i < list.length; i += 1) {
        const gap = list[i].f0 - list[i - 1].f1;
        if (gap > 0) p.push(`gap of ${gap} frames between ${list[i - 1].code} and ${list[i].code}`);
        if (gap < 0) p.push(`${list[i - 1].code} and ${list[i].code} overlap by ${-gap} frames`);
        if (list[i].start !== list[i - 1].end) p.push(`${list[i].code} starts at ${list[i].start}, ${list[i - 1].code} ends at ${list[i - 1].end}`);
      }
      const last = list[list.length - 1];
      if (last.f1 !== film.frames) p.push(`the last shot ends on frame ${last.f1}, the film is ${film.frames} frames`);
    }
    add('contiguous', p, `no gap and no overlap from frame 0 to frame ${film.frames}`);
  }

  // 5. No shot shorter than the shortest allowed; every cut within tolerance of a beat.
  {
    const p: string[] = [];
    let shortest = Infinity;
    let shortestCode = '';
    for (const s of list) {
      const beats = (s.f1 - s.f0) / perBeat;
      if (beats < shortest) {
        shortest = beats;
        shortestCode = s.code;
      }
      if (beats < film.minShotBeats) p.push(`${s.code} lasts ${beats} beats, the shortest allowed is ${film.minShotBeats}`);
      const off = framesOffBeat(s.f0, g);
      if (off > film.cutToleranceFrames) p.push(`the cut into ${s.code} is ${off} frames off a beat (tolerance ${film.cutToleranceFrames})`);
    }
    add('cuts', p, `every cut is on a beat (tolerance ${film.cutToleranceFrames} frame); the shortest shot is ${shortestCode} at ${shortest} beats (least allowed ${film.minShotBeats})`);
  }

  // 6. The fixed landmarks.
  {
    const p: string[] = [];
    const found: string[] = [];
    const byCode = new Map(list.map((s) => [s.code, s] as const));
    const cueFrames = (s: CutShot): number[] => s.cues.map((c) => { const q = pos(c.at); return q ? positionFrame(q, g) : -1; });
    for (const [key, rule] of Object.entries(LANDMARK_SHOTS)) {
      const frame = (film.landmarks as Record<string, number>)[key];
      const s = byCode.get(rule.shot);
      if (typeof frame !== 'number') {
        p.push(`film.landmarks.${key} is missing`);
        continue;
      }
      if (!s) {
        p.push(`${rule.shot} is missing, so ${rule.words} (frame ${frame}) has no shot`);
        continue;
      }
      if (rule.how === 'starts' && s.f0 !== frame) p.push(`${rule.words}: ${rule.shot} starts on frame ${s.f0}, the landmark is ${frame}`);
      if (rule.how === 'inside' && !(frame > s.f0 && frame < s.f1)) p.push(`${rule.words}: frame ${frame} is not inside ${rule.shot} (${s.f0} to ${s.f1})`);
      if (!cueFrames(s).includes(frame)) p.push(`${rule.words}: no cue of ${rule.shot} falls on frame ${frame}`);
      else found.push(`${rule.words} ${frame}`);
    }
    for (const key of Object.keys(film.landmarks)) if (!(key in LANDMARK_SHOTS)) p.push(`film.landmarks.${key} has no rule in LANDMARK_SHOTS`);
    // One beat of black and silence before the drop: a quiet cue one beat ahead of it, in the shot the drop cuts out of.
    const drop = film.landmarks.dropFrame;
    const before = list.find((s) => s.f1 === drop);
    const black = drop - perBeat;
    const quiet = before?.cues.find((c) => { const q = pos(c.at); return q !== null && positionFrame(q, g) === black; });
    if (!before) p.push(`no shot ends on the drop (frame ${drop})`);
    else if (!quiet) p.push(`${before.code} has no cue on frame ${black}, one beat before the drop`);
    else if (quiet.expect !== 'quiet') p.push(`the cue one beat before the drop expects "${quiet.expect}", not "quiet"`);
    else found.push(`one beat of black ${black}`);
    add('landmarks', p, `on their frames: ${found.join(', ')}`);
  }

  // 7. The cues.
  {
    const p: string[] = [];
    let count = 0;
    let offFrame = 0;
    for (const s of list) {
      let previous = -Infinity;
      if (!s.cues.length) p.push(`${s.code} has no cue`);
      for (const c of s.cues) {
        count += 1;
        const q = pos(c.at);
        if (!q) {
          p.push(`${s.code} cue "${c.at}" does not read as bar.beat`);
          continue;
        }
        const seconds = positionSeconds(q, g);
        const frame = frameAt(seconds, g.fps);
        if (frame < s.f0 || frame >= s.f1) p.push(`${s.code} cue at ${c.at} (frame ${frame}) is outside the shot (${s.f0} to ${s.f1})`);
        if (seconds < previous) p.push(`${s.code} cue at ${c.at} comes before the one above it`);
        previous = seconds;
        if (!EXPECT_WORDS.includes(c.expect)) p.push(`${s.code} cue at ${c.at} expects "${c.expect}", which is not a cue sheet word`);
        if (typeof c.t === 'number' && !near(c.t, seconds)) p.push(`${s.code} cue at ${c.at} stores ${c.t} s, the grid says ${seconds}`);
        if (!c.do) p.push(`${s.code} cue at ${c.at} does not say what happens`);
        if (!near(seconds * g.fps, frame, 1e-4)) offFrame += 1;
      }
    }
    add('cues', p, `${count} cues, each inside its shot, in order, on a beat or the eighth after it; ${offFrame} fall between two frames and take the earlier one`);
  }

  // 8. The cue sheet (cues.json) says the same as the shot list.
  {
    const p: string[] = [];
    if (sheet.schema !== 'beat-sync/cues 1') p.push(`cues.json schema is "${sheet.schema}"`);
    const scenes = Array.isArray(sheet.scenes) ? sheet.scenes : [];
    if (scenes.length !== list.length) p.push(`cues.json has ${scenes.length} scenes, shots.json has ${list.length} shots`);
    list.forEach((s, i) => {
      const scene = scenes[i];
      if (!scene) return;
      if (scene.id !== i + 1) p.push(`scene ${i + 1} has id ${scene.id}`);
      if (scene.name !== `${s.code} ${s.name}`) p.push(`scene ${i + 1} is named "${scene.name}", the shot is "${s.code} ${s.name}"`);
      if (scene.cues.length !== s.cues.length) {
        p.push(`${s.code}: ${scene.cues.length} cues in cues.json, ${s.cues.length} in shots.json`);
        return;
      }
      scene.cues.forEach((c, j) => {
        const d = s.cues[j];
        if (c.at !== d.at || c.do !== d.do || c.expect !== d.expect) p.push(`${s.code} cue ${j + 1} differs between the two files (${c.at} against ${d.at})`);
      });
    });
    add('cue sheet', p, `cues.json and shots.json carry the same ${list.length} scenes and the same cues, word for word`);
  }

  // 9. Sections cover the bars and every shot sits inside its own.
  {
    const p: string[] = [];
    const sections = Array.isArray(shots.sections) ? shots.sections : [];
    let next = 1;
    for (const sec of sections) {
      if (sec.bars[0] !== next) p.push(`section ${sec.id} starts at bar ${sec.bars[0]}, expected ${next}`);
      if (sec.bars[1] < sec.bars[0]) p.push(`section ${sec.id} ends before it starts`);
      next = sec.bars[1] + 1;
    }
    if (next !== film.bars + 1) p.push(`the sections end at bar ${next - 1}, the film has ${film.bars}`);
    for (const s of list) {
      const sec = sections.find((x) => x.id === s.section);
      const a = pos(s.start);
      const b = pos(s.end);
      if (!sec) {
        p.push(`${s.code} names section ${s.section}, which does not exist`);
        continue;
      }
      if (!a || !b) continue;
      const f0 = (sec.bars[0] - 1) * barSeconds(g);
      const f1 = sec.bars[1] * barSeconds(g);
      if (positionSeconds(a, g) < f0 - 1e-6 || positionSeconds(b, g) > f1 + 1e-6) p.push(`${s.code} (${s.start} to ${s.end}) is not inside section ${sec.id} (bars ${sec.bars[0]} to ${sec.bars[1]})`);
    }
    add('sections', p, `${sections.length} sections cover bars 1 to ${film.bars} with no gap; every shot sits inside its section`);
  }

  // 10. Soft transitions name real shots; every other cut is a hard cut.
  {
    const p: string[] = [];
    const codes = new Set(list.map((s) => s.code));
    const soft: string[] = [];
    for (const line of film.softTransitions) {
      const code = line.split(' ')[0];
      if (!codes.has(code)) p.push(`soft transition "${line}" names no shot`);
      else soft.push(code);
    }
    add('transitions', p, `soft transitions into ${soft.join(', ')}; every other cut is a hard cut`);
  }

  // 11. The hook: something has changed by the end of the hook window.
  {
    const p: string[] = [];
    const first = list[0];
    const second = first?.cues.map((c) => pos(c.at)).filter((q): q is Position => q !== null).map((q) => positionSeconds(q, g)).find((t) => t > 0);
    if (second === undefined) p.push('the first shot has no cue after frame 0');
    else if (second > film.hookSeconds + 1e-6) p.push(`the first change lands at ${second} s, after the ${film.hookSeconds} s hook window`);
    add('hook', p, `the first cue after frame 0 lands at ${second} s, by the end of the ${film.hookSeconds} s hook window`);
  }

  // 12. A camera plan for every shot.
  {
    const p: string[] = [];
    for (const s of list) {
      const l = s.lens;
      if (!l) {
        p.push(`${s.code} has no lens plan`);
        continue;
      }
      if (!(l.focalMm >= 12 && l.focalMm <= 200)) p.push(`${s.code} focal length ${l.focalMm} mm is outside 12 to 200`);
      if (!(l.fStop >= 1 && l.fStop <= 22)) p.push(`${s.code} f-stop ${l.fStop} is outside 1 to 22`);
      if (l.blur !== undefined && !(l.blur >= BLUR_LEAST && l.blur <= BLUR_MOST)) p.push(`${s.code} blur ${l.blur} is outside ${BLUR_LEAST} to ${BLUR_MOST}`);
      if (l.away !== undefined && !(l.away > 0 && l.away <= 2)) p.push(`${s.code} away ${l.away} is not a distance of a close shot, over 0 to 2 m`);
      for (const key of ['rig', 'move', 'framing', 'focus'] as const) if (!l[key]) p.push(`${s.code} lens plan has no ${key}`);
    }
    add('camera plan', p, `every shot has a lens, a move, a framing and a focus (cut/SHOTS.md)`);
  }

  // 13. What is not open to tuning still equals Film Draft 02.
  if (draft) {
    const p: string[] = [];
    const theirs = Array.isArray(draft.shots) ? draft.shots : [];
    if (theirs.length !== list.length) p.push(`the draft has ${theirs.length} shots, the working cut has ${list.length}`);
    list.forEach((s, i) => {
      const d = theirs[i];
      if (!d) return;
      // The light show stands where the draft's shots 13 to 18 stood, on their bars (LIGHT_SHOW_SHOTS): its names,
      // its room and its cues are its own, and its code and its place are still the draft's.
      const show = LIGHT_SHOW_SHOTS.includes(s.code);
      const own = RELEASE_CUES.includes(s.code);
      if (s.code !== d.code || (!show && !own && s.name !== d.name)) p.push(`shot ${i + 1} is "${s.code} ${s.name}", the draft has "${d.code} ${d.name}"`);
      if (s.start !== d.start || s.end !== d.end) p.push(`${s.code} runs ${s.start} to ${s.end}, the draft has ${d.start} to ${d.end}`);
      if (show) return;
      if (s.room !== d.room) p.push(`${s.code} is in ${s.room}, the draft has ${d.room}`);
      const mine = s.cues.map((c) => `${c.at}|${c.expect}|${own ? '' : c.do}`).join('\n');
      const their = d.cues.map((c) => `${c.at}|${c.expect}|${own ? '' : c.do}`).join('\n');
      if (mine !== their) p.push(`${s.code} cues differ from the draft`);
    });
    add('draft', p, `shot order, names, positions, rooms and cues equal ${draft.draft}, but for the light show on bars 21 to 28`);
  }

  return out;
}
