// Row 160 (decisions (393) and (396)): the scene tells the bulbs whether the picture is whole. In the frame's loop
// over the strands, before the bulbs are told the time, each strand's bulbs are told the scene's own word: true only
// inside a still or a film draw (src/capture/api.ts sets it round its draw), false in a frame of the live page, in
// the frame the capture's live() draws as the live app draws it, and where the frame interface sets the scene to a
// film frame's time before it draws it. The bulbs' door is wrapped here so the test hears
// what the scene tells them; the blockout and the frame interface are the real ones. Nothing is drawn.
import { describe, expect, it, vi } from 'vitest';
import raw from '../config/showcase.json';
import type { Config } from '../src/core/config';
import type { FrameRequest, FrameSource, Renderer } from '../src/core/renderer';
import { installApi, type CtbApi } from '../src/capture/api';
import { createBlockout } from '../src/scenes/blockout';
import { firstView } from '../src/scenes/themes';

/** What the scene told the bulbs, in the order it told it. */
const told = vi.hoisted(() => ({ words: [] as string[] }));

vi.mock('../src/world/lights/build', async (original) => {
  const real = await original<typeof import('../src/world/lights/build')>();
  return {
    ...real,
    buildBulbs: (...args: Parameters<typeof real.buildBulbs>) => {
      const part = real.buildBulbs(...args);
      const setTime = part.setTime.bind(part);
      // The part itself stands behind: only the two words the scene tells are heard on their way.
      return Object.create(part, {
        setWhole: { value: (on: boolean) => { told.words.push(on ? 'whole' : 'not whole'); part.setWhole?.(on); } },
        setTime: { value: (...time: Parameters<typeof part.setTime>) => { told.words.push('time'); setTime(...time); } },
      }) as typeof part;
    },
  };
});

const config = raw as unknown as Config;
const first = firstView(config.catalogue, config.defaults, config.seed);

/** The frame interface of a tool's page over a scene: the renderer only tells the scene the time of each frame. */
function tool(scene: ReturnType<typeof createBlockout>): CtbApi {
  const ctx = { drawingBufferWidth: 1, drawingBufferHeight: 1, RGBA: 0, UNSIGNED_BYTE: 0, readPixels: () => undefined, getParameter: () => 0, getExtension: () => null };
  const renderer = {
    gl: { getContext: () => ctx, setRenderTarget: () => undefined },
    size: { width: 960, height: 540 },
    setSize: () => undefined,
    render(src: FrameSource, req: FrameRequest) {
      src.setTime(req.time);
      return { width: 960, height: 540, samples: req.samples };
    },
    finish: () => undefined,
    graphics: 'none',
    software: true,
    smoothOne: false,
  } as unknown as Renderer;
  const canvas = { style: { width: '480px', height: '270px' }, toDataURL: () => 'data:image/png;base64,' } as unknown as HTMLCanvasElement;
  (globalThis as { window?: unknown }).window = { devicePixelRatio: 1 };
  return installApi({ config, canvas, renderer, scene, mode: 'capture', level: 'high' });
}

/** What was told since the last asking. */
const heard = (): string[] => told.words.splice(0);

describe('the scene tells the bulbs whether the picture is whole (row 160)', () => {
  it('tells whole in a still and in a film frame, and not whole in a frame of the live page, each time before the time', async () => {
    const scene = createBlockout(config, first);
    const api = tool(scene);
    // A strand is told from the frame after the one that winds it (the loop comes before the winding), so each kind
    // of frame is asked twice, at two times, and the second is heard: the first may wind the strand of its own design.
    const second = async (draw: (step: number) => unknown): Promise<string[]> => {
      await draw(0);
      heard();
      await draw(1);
      return heard();
    };
    /** Every telling of the time has the word just before it, and no other word is told. */
    const only = (words: string[], word: string): void => {
      expect(words).toContain('time');
      words.forEach((w, i) => {
        if (w === 'time') expect(words[i - 1]).toBe(word);
        else expect(w).toBe(word);
      });
    };

    // A frame of the live page.
    only(await second((step) => scene.setTime(step / 60)), 'not whole');
    // A still.
    only(await second((step) => api.still({ samples: 1, time: step / 2 })), 'whole');
    // A film frame, late in the film, where the tree is lit. The frame interface sets the scene to the frame's time
    // once before its draw (row 39: that builds the frame's room), outside the word: the bulbs hear not whole there
    // and whole in the draw, so what is drawn is told whole. The far light that waited is made at that telling.
    const film = await second((step) => api.frame(1990 + step, 'preview', 1));
    expect(film.slice(0, 2)).toEqual(['not whole', 'time']);
    only(film.slice(2), 'whole');
    // A frame as the live app draws it, by the capture's live(): one frame's share, so not whole (its own words).
    only(await second((step) => api.live({ time: 1 + step / 2 })), 'not whole');
    // And the live page again after the whole pictures: the word does not stick.
    only(await second((step) => scene.setTime((2 + step) / 60)), 'not whole');
    scene.dispose();
  });
});
