// The aims of the two close Twinkles (decision (845), point 8): in S04's second state and in the second state of
// "Light show, one bulb" a lit bulb holds the lens' aim. The cure is the cue's: both say "half as fast", so the
// strand's Twinkle runs there at half the show's pace and the bulb the lens stands on is not caught dark. No number
// of the app is changed: the lights' own function is read here as the scene hands it to the bulbs.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { lookFromAddress } from '../src/core/lookSettings';
import type { ShotsFile } from '../src/film/cut';
import { showCue } from '../src/film/looks';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { firstView } from '../src/scenes/themes';

type V = [number, number, number];
const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const fps = config.film.fps;
const driver = createFilmDriver(config, tl);
const shot = (code: string) => tl.shots.find((s) => s.code === code)!;
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };

/** One bulb in the picture at one frame: where it stands (shares of the half frame) and how bright against the strand's brightest. */
interface Seen { i: number; x: number; y: number; depth: number; level: number }

describe('the aims of the close Twinkles (decision (845), point 8)', () => {
  // The film is drawn with the look on (look=all and the words after it): the strand of the look, its bulbs and their
  // numbers, is another than the stand-in's, so the aims are measured on that one.
  lookFromAddress('?look=all');
  const b = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
  b.film = driver;
  /** The shot played from its first frame up to a frame, as the film plays it. */
  const playTo = (code: string, frame: number): void => { for (let fr = shot(code).startFrame; fr < frame; fr += 1) b.setTime(fr / fps); };
  /** The bulbs in the picture at a frame of the grid, from the strand the scene shows first. */
  const seenAt = (frame: number): Seen[] => {
    b.setTime(frame / fps);
    const cam = driver(frame / fps).camera;
    const f = unit(sub(cam.target as V, cam.position as V));
    const r = unit(cross(f, [0, 1, 0]));
    const u = cross(r, f);
    const tan = Math.tan((cam.fov * Math.PI) / 360);
    let mesh: THREE.InstancedMesh | null = null;
    b.scene.traverse((o) => { const m = o as THREE.InstancedMesh; if (!mesh && o.userData.part === 'bulbs' && m.isInstancedMesh && m.instanceColor) mesh = m; });
    const m = mesh! as THREE.InstancedMesh;
    m.updateWorldMatrix(true, false);
    const mat = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const c = new THREE.Color();
    const all: Seen[] = [];
    let top = 0;
    for (let i = 0; i < m.count; i += 1) {
      m.getColorAt(i, c);
      const level = Math.max(c.r, c.g, c.b);
      top = Math.max(top, level);
      m.getMatrixAt(i, mat);
      p.setFromMatrixPosition(mat).applyMatrix4(m.matrixWorld);
      const v = sub([p.x, p.y, p.z], cam.position as V);
      const depth = dot(v, f);
      if (depth <= 0) continue;
      const x = dot(v, r) / depth / tan / (16 / 9);
      const y = dot(v, u) / depth / tan;
      if (Math.abs(x) <= 1 && Math.abs(y) <= 1 && depth < cam.focus + 0.2) all.push({ i, x, y, depth, level });
    }
    return all.map((s) => ({ ...s, level: s.level / top }));
  };
  /** The bulb the lens stands on: the one nearest the plane of focus. */
  const subject = (frame: number): Seen => {
    const focus = driver(frame / fps).camera.focus;
    return seenAt(frame).reduce((best, s) => (Math.abs(s.depth - focus) < Math.abs(best.depth - focus) ? s : best));
  };
  /**
   * Every bulb's level through the frames of a state, each against its own greatest there (0 where it never lights),
   * by the bulb's own number, from the strand the scene shows first. Read by number and not by place: in some frames
   * of a colour's crossing a dark bulb of that strand does not read at its place (measured Dec 16, not explained).
   */
  const levelsThrough = (from: number, to: number): number[][] => {
    const rows: number[][] = [];
    for (let fr = from; fr < to; fr += 1) {
      b.setTime(fr / fps);
      let mesh: THREE.InstancedMesh | null = null;
      b.scene.traverse((o) => { const m = o as THREE.InstancedMesh; if (!mesh && o.userData.part === 'bulbs' && m.isInstancedMesh && m.instanceColor) mesh = m; });
      const m = mesh! as THREE.InstancedMesh;
      const c = new THREE.Color();
      const row: number[] = [];
      for (let i = 0; i < m.count; i += 1) { m.getColorAt(i, c); row.push(Math.max(c.r, c.g, c.b)); }
      rows.push(row);
    }
    const most = rows[0]!.map((_, i) => Math.max(...rows.map((r) => r[i]!)));
    return rows.map((r) => r.map((v, i) => (most[i]! > 0 ? v / most[i]! : 0)));
  };
  /** The bulbs that stand in the middle half of the picture at a frame, by their numbers. */
  const middleHalf = (frame: number): number[] => seenAt(frame).filter((s) => Math.abs(s.x) <= 0.5 && Math.abs(s.y) <= 0.6).map((s) => s.i);
  /** Lit: over a third of the bulb's own greatest in the state. */
  const LIT = 1 / 3;

  it('says "half as fast" in the two cues, and the cue reads it as half the pace', () => {
    for (const code of ['S04', 'S16']) {
      const cue = shot(code).cues[1]!;
      expect(cue.do, code).toContain('Twinkle, half as fast');
      const read = showCue(cue.do, config.catalogue);
      expect([read.motion, read.pace], code).toEqual(['twinkle', 0.5]);
    }
    // The first state of the one bulb keeps the show's own pace.
    expect(showCue(shot('S16').cues[0]!.do, config.catalogue).pace).toBe(1);
  });

  it('S04, second state: the bulb on its third is lit from the cut through 13 of the 15 frames', () => {
    const s04 = shot('S04');
    const from = s04.cues[1]!.frame;
    const to = s04.cues[2]!.frame;
    expect(to - from).toBe(15);
    playTo('S04', from);
    const who = subject(from);
    // On the right third, as the cut's framing says, at the lens' own height.
    expect(who.x).toBeCloseTo(1 / 3, 1);
    expect(Math.abs(who.y)).toBeLessThan(0.05);
    const near = middleHalf(from);
    const lit: number[] = [];
    levelsThrough(from, to).forEach((levels, k) => {
      if (levels[who.i]! > LIT) lit.push(from + k);
      // And at every frame a lit bulb stands in the middle half of the picture.
      expect(near.some((i) => levels[i]! > LIT), `frame ${from + k}`).toBe(true);
    });
    expect(lit.length).toBeGreaterThanOrEqual(13);
    expect(lit.slice(0, 13)).toEqual(Array.from({ length: 13 }, (_, k) => from + k));
  });

  it('the one bulb, second state: the bulb in the middle is lit as the colour changes and for ten frames on', () => {
    const s16 = shot('S16');
    const from = s16.cues[1]!.frame;
    const to = s16.endFrame;
    expect(to - from).toBe(30);
    playTo('S16', from);
    const who = subject(from);
    expect(Math.abs(who.x)).toBeLessThan(0.1);
    expect(Math.abs(who.y)).toBeLessThan(0.05);
    const near = middleHalf(from);
    const lit: number[] = [];
    levelsThrough(from, to).forEach((levels, k) => {
      if (levels[who.i]! > LIT) lit.push(from + k);
      expect(near.some((i) => levels[i]! > LIT), `frame ${from + k}`).toBe(true);
    });
    expect(lit.slice(0, 10)).toEqual(Array.from({ length: 10 }, (_, k) => from + k));
    expect(lit.length).toBeGreaterThanOrEqual(22);
    // The shot ends on the lit bulb.
    expect(lit[lit.length - 1]).toBe(to - 1);
  });
});
