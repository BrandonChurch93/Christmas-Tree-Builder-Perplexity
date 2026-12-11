// Entry. The frame interface in the four modes, over one of two scenes: the Phase 0 heavy test scene
// (the default until the blockout is whole) or, with ?scene=blockout, the scene built from a design on stand-ins.
import { loadConfig, type Config, type FormatName, type LevelName } from './core/config';
import { Renderer } from './core/renderer';
import { createTestScene } from './scenes/testScene';
import { createBlockout } from './scenes/blockout';
import type { AppScene } from './scenes/scene';
import { firstView } from './scenes/themes';
import { installApi } from './capture/api';
import { installGestures } from './app/input';
import { copy } from './ui/copy';

type Mode = 'live' | 'capture' | 'autopilot' | 'probe';

const params = new URLSearchParams(location.search);
const note = document.getElementById('note') as HTMLDivElement;
const canvas = document.getElementById('view') as HTMLCanvasElement;

function say(text: string): void {
  note.textContent = text;
}

function pickLevel(config: Config): LevelName {
  const asked = params.get('level');
  if (asked === 'high' || asked === 'medium' || asked === 'low') return asked;
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const small = Math.min(screen.width, screen.height) < 600;
  void config;
  return coarse ? (small ? 'low' : 'medium') : 'high';
}

function start(): void {
  let config: Config;
  try {
    config = loadConfig();
  } catch (err) {
    say(String(err instanceof Error ? err.message : err));
    throw err;
  }
  document.title = config.pageTitle;

  const asked = params.get('mode');
  const mode: Mode = asked === 'capture' || asked === 'autopilot' || asked === 'probe' ? asked : 'live';
  document.body.dataset.mode = mode;
  const level = mode === 'capture' ? 'high' : pickLevel(config);

  const renderer = new Renderer(canvas, { keepBuffer: mode === 'capture' });
  const blockout = params.get('scene') === 'blockout';
  const scene: AppScene = blockout ? createBlockout(config, firstView(config.catalogue, config.defaults, config.seed)) : createTestScene(renderer.gl, config.seed);

  // The test scene sheds twigs on lighter devices, in step with the triangle budgets in the config.
  const share = config.levels[level].maxTriangles / config.levels.high.maxTriangles;
  if (!blockout && share < 1) {
    scene.scene.traverse((o) => {
      const m = o as import('three').InstancedMesh;
      if (m.isInstancedMesh && m.count > 1000) m.count = Math.floor(m.count * share);
    });
  }

  const api = installApi({ config, canvas, renderer, scene, mode, level });

  if (mode === 'capture') {
    const f = params.get('format');
    api.setFormat(f && f in config.formats ? (f as FormatName) : 'preview');
    say('');
    return;
  }

  const fit = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, config.levels[level].pixelRatioMax);
    const w = Math.max(2, Math.floor(window.innerWidth * ratio));
    const h = Math.max(2, Math.floor(window.innerHeight * ratio));
    renderer.setSize(w, h);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    // The live page frames its tree for the window it is shown in. Every other mode keeps the first view's frame.
    if (mode === 'live') scene.setWindow?.({ width: window.innerWidth, height: window.innerHeight });
  };
  fit();
  window.addEventListener('resize', fit);

  // On the tree, a drag turns it, the wheel or two fingers move closer, and the keys do the same (src/app/gestures.ts).
  // A view moved by a gesture is played, not set, so a lamp fade that is under way carries on.
  if (mode === 'live' && scene.view) {
    installGestures(
      canvas,
      {
        view: () => scene.view ?? null,
        show: (v) => api.playView(v),
        size: () => ({ width: window.innerWidth, height: window.innerHeight }),
      },
      copy.added.treeLabel,
    );
  }

  const label = blockout ? 'Blockout. Stand-in shapes, not the look.' : 'Test scene. Stand-in shapes for measuring, not the look.';
  say(label);
  let first = -1;
  let frames = 0;
  let windowStart = -1;
  const loop = (now: number) => {
    if (first < 0) first = now;
    const t = (now - first) / 1000;
    renderer.render(scene, { time: t, shutter: 0, samples: 1, frameIndex: frames });
    frames++;
    if (mode === 'probe') {
      if (windowStart < 0) windowStart = now;
      if (frames % config.levels.probeFrames === 0) {
        const fps = (config.levels.probeFrames * 1000) / (now - windowStart);
        windowStart = now;
        const info = api.info();
        note.style.pointerEvents = 'auto';
        note.style.userSelect = 'all';
        const size = renderer.size;
        say(`Christmas Tree Builder probe | ${String(info.graphics)} | ${size.width}x${size.height} | level ${level} | ${scene.counts.triangles.toLocaleString('en-US')} triangles at high | ${fps.toFixed(1)} frames a second`);
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

start();
