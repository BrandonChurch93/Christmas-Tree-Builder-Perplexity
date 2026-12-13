// The fine bulb in the film's close shots (the lead's ruling of 6:10 AM MT, Dec 13): the scene asks the strand's
// fine shapes in a macro shot of the film, under the lights' word, and the whole tree's shapes everywhere else.
// The strand's builder is wrapped here and what the scene asks of it is read. Nothing is drawn.
import type * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import type { LookPart } from '../src/core/lookSettings';
import type { ShotsFile } from '../src/film/cut';

const config = raw as unknown as Config;
const fps = config.film.fps;

/** Each strand the scene had built: was the fine shape asked, and is it the real strand. */
const built = new Map<THREE.Object3D, { fine: boolean; real: boolean }>();

/** The scene's own files, loaded anew under a look (the look's words are read as the tree and the strand are made). */
async function under(parts: readonly LookPart[]) {
  vi.resetModules();
  built.clear();
  const look = await import('../src/core/lookSettings');
  for (const p of ['fraser', 'room', 'lights'] as const) look.setLook(p, parts.includes(p));
  vi.doMock('../src/world/lights/build', async (original) => {
    const own = await original<typeof import('../src/world/lights/build')>();
    const buildBulbs: typeof own.buildBulbs = (tree, strand, bulb, colours, ask) => {
      const bulbs = own.buildBulbs(tree, strand, bulb, colours, ask);
      built.set(bulbs.mesh, { fine: ask?.fine === true, real: bulbs.real });
      return bulbs;
    };
    return { ...own, buildBulbs };
  });
  const { createBlockout, fineBulbs } = await import('../src/scenes/blockout');
  const { createFilmDriver } = await import('../src/scenes/filmDriver');
  const { buildTimeline } = await import('../src/film/timeline');
  const { firstView } = await import('../src/scenes/themes');
  const { MACRO_SUBJECTS } = await import('../src/film/cameras');
  const tl = buildTimeline(shots as unknown as ShotsFile, config);
  const scene = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
  scene.film = createFilmDriver(config, tl);
  /** The strands that stand in the scene at a frame of the film, each as the scene had it built. */
  const at = (frame: number): { fine: boolean; real: boolean }[] => {
    scene.setTime(frame / fps);
    const out: { fine: boolean; real: boolean }[] = [];
    scene.scene.traverse((o) => { const b = built.get(o); if (b) out.push(b); });
    return out;
  };
  return { scene, tl, at, fineBulbs, MACRO_SUBJECTS };
}
afterEach(() => { vi.doUnmock('../src/world/lights/build'); vi.resetModules(); });

describe('the fine bulb in the film\'s close shots', () => {
  it('is asked in a macro shot of the film, of a real strand, and nowhere else', async () => {
    const w = await under(['fraser', 'lights']);
    // The rule: a film frame that carries a subject to keep sharp. No frame, or a frame with none, is not close.
    expect(w.fineBulbs(null)).toBe(false);
    expect(w.fineBulbs({ subject: null })).toBe(false);
    expect(w.fineBulbs({ subject: [0, 1, 0] })).toBe(true);
    let fine = 0;
    let whole = 0;
    const closeWithReal: string[] = [];
    for (const shot of w.tl.shots) {
      const macro = shot.code in w.MACRO_SUBJECTS;
      // The whole shot draws one shape: its first frame, its middle and its last.
      for (const frame of [shot.startFrame, (shot.startFrame + shot.endFrame) >> 1, shot.endFrame - 1]) {
        const strands = w.at(frame);
        expect(w.fineBulbs(w.scene.filmFrame), `${shot.code} frame ${frame}`).toBe(macro);
        for (const strand of strands) {
          expect(strand.fine, `${shot.code} frame ${frame}`).toBe(macro && strand.real);
          if (strand.fine) fine += 1;
          else whole += 1;
          if (strand.fine && !closeWithReal.includes(shot.code)) closeWithReal.push(shot.code);
        }
      }
    }
    // The two macro shots at the dressed real fir: the first ball and the gold ball. The others look at a twig
    // with no strand lit, at a bulb of another kind's stand-in or at another tree.
    expect(closeWithReal).toContain('S06');
    expect(closeWithReal).toContain('S10');
    expect(fine).toBeGreaterThan(0);
    expect(whole).toBeGreaterThan(fine);
    w.scene.dispose();
  }, 480000);

  it('is never asked with the lights\' word off: the stand-in has one shape, and no strand is built twice for a close shot', async () => {
    const w = await under([]);
    for (const shot of w.tl.shots) for (const frame of [shot.startFrame, shot.endFrame - 1]) for (const strand of w.at(frame)) expect(strand, `${shot.code} frame ${frame}`).toEqual({ fine: false, real: false });
    for (const b of built.values()) expect(b).toEqual({ fine: false, real: false });
    w.scene.dispose();
  }, 480000);
});
