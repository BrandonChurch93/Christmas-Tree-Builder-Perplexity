// The interface cues: for any moment of the film, what the interface shows in an interface shot, read from the
// timeline (cut/cues.json): which step of the panel is open, which choice the newest cue picked, the Lights Out
// switch and the camera button. This is the reading only. The interface itself is built in src/ui/ and is drawn over
// the film from this reading (src/ui/film.ts): the scene hands `step`, `lightsOut` and `photo` to the view (src/scenes/filmDriver.ts).
import type { Config } from '../core/config';
import { frameOfTime } from './cameras';
import { namedIn } from './looks';
import { type TimedShot, type Timeline, shotAtFrame } from './timeline';

/** The parts of the register (parts/PARTS.json) this file stands in for. Read by `npm run parts`. */
export const STAND_IN_FOR = ['film-interface-cues'] as const;

export interface InterfaceState {
  shot: string;
  /** The open step of the panel, by the catalogue's name for it; null when the shot shows no panel. */
  step: string | null;
  /** The choice the newest cue picked: its place among the shot's cues, and the catalogue id it names when it names one. */
  /**
   * `at` is the hang point of the ornament the shot picks, for the shot that picks one (S07), so the interface can
   * put its tag on it; null where the shot picks no ornament. The scene fills it in: it knows the design.
   */
  picked: { index: number; id: string | null; words: string; ageSeconds: number; at: number | null } | null;
  /**
   * The catalogue id the pick before the newest named, so the interface can draw the card that is left (row 79 of
   * kit/REQUESTS.md); null before the shot's second cue, and where that earlier cue names no id.
   */
  pickedBefore: string | null;
  lightsOut: boolean;
  /** Photo mode, from the camera button's press on. */
  photo: boolean;
  /** Seconds since the camera button was pressed; null before it. */
  pressedFor: number | null;
}

/** The step each interface shot of the cut opens, by a word of the catalogue's step names (the shot sheet's Interface lines). */
export const SHOT_STEPS: Readonly<Record<string, string>> = { S05: 'light', S07: 'ornament', S13: 'theme', S14: 'tree' };

function stepNamed(word: string, steps: readonly unknown[]): string | null {
  for (const s of steps) {
    const name = typeof s === 'string' ? s : String((s as { name?: unknown; id?: unknown }).name ?? (s as { id?: unknown }).id ?? '');
    if (name.toLowerCase().includes(word)) return name;
  }
  return null;
}

/** What the interface shows `local` seconds into a shot; null for a clean shot. */
export function shotInterface(timeline: Timeline, shot: TimedShot, local: number, cat: Config['catalogue']): InterfaceState | null {
  if (shot.kind !== 'interface') return null;
  const fps = timeline.grid.fps;
  let picked: InterfaceState['picked'] = null;
  let pickedBefore: string | null = null;
  for (const cue of shot.cues) {
    const at = (cue.frame - shot.startFrame) / fps;
    if (at > local + 1e-9) break;
    const lists = [cat.lightColours, cat.themes, cat.species] as readonly (readonly { id: string; name: string }[])[];
    let id: string | null = null;
    for (const list of lists) id = id ?? namedIn(cue.do, list)?.id ?? null;
    pickedBefore = picked ? picked.id : null;
    picked = { index: cue.index, id, words: cue.do, ageSeconds: local - at, at: null };
  }
  const word = SHOT_STEPS[shot.code];
  const lightsOut = shot.code === 'S19' || shot.code === 'S20';
  // The camera button is pressed on the last cue of the photo shot.
  const last = shot.cues[shot.cues.length - 1];
  const pressedFor = shot.code === 'S20' && last && local >= (last.frame - shot.startFrame) / fps ? local - (last.frame - shot.startFrame) / fps : null;
  return { shot: shot.code, step: word ? stepNamed(word, cat.steps as readonly unknown[]) : null, picked, pickedBefore, lightsOut, photo: pressedFor !== null, pressedFor };
}

export function filmInterfaceAt(timeline: Timeline, seconds: number, cat: Config['catalogue']): InterfaceState | null {
  const shot = shotAtFrame(timeline, frameOfTime(timeline, seconds));
  return shotInterface(timeline, shot, Math.max(0, seconds - shot.startFrame / timeline.grid.fps), cat);
}
