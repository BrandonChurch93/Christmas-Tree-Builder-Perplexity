// The print (src/scenes/photoPrint.ts) is the approved Film Draft 02's photo print, stood in the scene. Its measures
// and times are the draft's own. They are read here against the draft's source, and the draft's own drawing is run
// from that source on a canvas that only writes down what it is asked, so the paper, the picture and the gloss are
// checked against what the draft draws and not against a copy of its numbers.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { viewOffset } from '../src/core/shift';
import type { ShotsFile } from '../src/film/cut';
import { CARD_LANDS_BEATS } from '../src/film/cameras';
import { FLASH_COLOUR, PHOTO_FLASH_RATE } from '../src/film/looks';
import { buildTimeline } from '../src/film/timeline';
import { BLOCKOUT_STANDINS, FLASH_BLEND, createBlockout, flashLight } from '../src/scenes/blockout';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { GLOSS_BLEND, PRINT, type GlossCorner, buildPhotoPrint, printAmount, printGloss, printGlossPieces, printLens, printPlace, printShape, printToFrame } from '../src/scenes/photoPrint';
import { firstView } from '../src/scenes/themes';

const config = raw as unknown as Config;
const tl = buildTimeline(shots as unknown as ShotsFile, config);
const fps = config.film.fps;
const marks = config.film.landmarks;
const driver = createFilmDriver(config, tl);
const shot = (code: string) => tl.shots.find((s) => s.code === code)!;
const ASPECT = PRINT.frame.width / PRINT.frame.height;

const read = (name: string): string => readFileSync(new URL(`../references/drafts/film-draft-02/src/${name}`, import.meta.url), 'utf8');
const ui = read('ui.js');
const util = read('util.js');
const film = read('film.js');
/** The draft's own drawing of the print. */
const source = ui.slice(ui.indexOf('export function drawPhoto'), ui.indexOf('let _tc = null;'));
const utilLine = (name: string): string => util.split('\n').find((l) => l.startsWith(`export const ${name} =`))!.replace('export const', 'const');

type Matrix = [number, number, number, number, number, number];
interface Drawn {
  kind: 'fill' | 'image' | 'clip';
  style: unknown;
  composite: string;
  /** Top left, top right, bottom right, bottom left, in the frame. */
  corners: { x: number; y: number }[];
  matrix: Matrix;
  rect: [number, number, number, number];
}
interface Gradient { from: [number, number]; to: [number, number]; stops: { at: number; colour: string }[] }

/** Runs the draft's `drawPhoto` from its source and writes down what it draws. */
function draftDraws(tau: number): Drawn[] {
  const drawn: Drawn[] = [];
  let m: Matrix = [1, 0, 0, 1, 0, 0];
  const stack: { m: Matrix; fillStyle: unknown; composite: string }[] = [];
  let path: [number, number, number, number] | null = null;
  const at = (x: number, y: number) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });
  const note = (kind: Drawn['kind'], x: number, y: number, w: number, h: number): void => {
    drawn.push({ kind, style: g.fillStyle, composite: g.globalCompositeOperation, corners: [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)], matrix: [...m] as Matrix, rect: [x, y, w, h] });
  };
  const g = {
    fillStyle: '' as unknown,
    globalCompositeOperation: 'source-over',
    shadowColor: '', shadowBlur: 0, shadowOffsetY: 0,
    save() { stack.push({ m: [...m] as Matrix, fillStyle: g.fillStyle, composite: g.globalCompositeOperation }); },
    restore() { const s = stack.pop()!; m = s.m; g.fillStyle = s.fillStyle; g.globalCompositeOperation = s.composite; },
    translate(x: number, y: number) { m = [m[0], m[1], m[2], m[3], m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; },
    rotate(a: number) { const c = Math.cos(a), s = Math.sin(a); m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, -m[0] * s + m[2] * c, -m[1] * s + m[3] * c, m[4], m[5]]; },
    scale(x: number, y: number) { m = [m[0] * x, m[1] * x, m[2] * y, m[3] * y, m[4], m[5]]; },
    fillRect(x: number, y: number, w: number, h: number) { note('fill', x, y, w, h); },
    drawImage(_src: unknown, x: number, y: number) { note('image', x, y, 960, 540); },
    beginPath() { path = null; },
    rect(x: number, y: number, w: number, h: number) { path = [x, y, w, h]; },
    clip() { note('clip', ...path!); },
    createLinearGradient(x0: number, y0: number, x1: number, y1: number): Gradient & { addColorStop(at: number, colour: string): void } {
      const gr = { from: [x0, y0] as [number, number], to: [x1, y1] as [number, number], stops: [] as { at: number; colour: string }[], addColorStop(a: number, colour: string) { gr.stops.push({ at: a, colour }); } };
      return gr;
    },
  };
  const run = new Function('g', 'src', 'tau', `${utilLine('clamp')}\n${utilLine('lerp')}\n${utilLine('easeOut')}\nconst W = 960, H = 540;\n${source.replace('export function', 'function')}\nreturn drawPhoto(g, src, tau);`);
  run(g, null, tau);
  return drawn;
}

const rgba = (s: string): [number, number, number, number] => { const v = s.slice(s.indexOf('(') + 1, s.indexOf(')')).split(',').map(Number); return [v[0]!, v[1]!, v[2]!, v[3] ?? 1]; };
const cornersOf = (shape: ReturnType<typeof printShape>, r: { left: number; right: number; top: number; bottom: number }) =>
  [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]].map(([x, y]) => printToFrame(shape, ASPECT, x!, y!));
const TAUS = [0.05, 0.2, 0.3, 0.45, 0.55, 0.7, 0.9, 1.05, 1.3, 1.55, 1.7, 2];

describe('the numbers of the print', () => {
  it('are the approved draft\'s own, read from its source', () => {
    const G = PRINT.gloss;
    expect(ui).toContain(`W = ${PRINT.frame.width}, H = ${PRINT.frame.height}`);
    expect(source).toContain(`k = easeOut(clamp(tau / ${PRINT.settle})), sc = lerp(1, ${PRINT.scale}, k), bd = ${PRINT.border} * k;`);
    expect(source).toContain('g.fillStyle = `rgba(' + PRINT.ground.join(',') + ',${k})`; g.fillRect(0, 0, W, H);');
    expect(source).toContain(`g.translate(480, 270 - ${PRINT.rise} * k); g.rotate(-${PRINT.tilt} * k); g.scale(sc, sc);`);
    expect(source).toContain(`g.fillStyle = '${PRINT.paper}'; g.fillRect(-480 - bd, -270 - bd, 960 + 2 * bd, 540 + 2 * bd + ${PRINT.foot} * k);`);
    expect(source).toContain('g.drawImage(src, -480, -270);');
    expect(source).toContain(`const u = clamp((tau - ${G.from}) / ${G.over}); if (u > 0 && u < 1)`);
    expect(source).toContain(`g.translate(lerp(-${G.travel}, ${G.travel}, u), 0); g.rotate(${G.lean}); const gr = g.createLinearGradient(-${G.half}, 0, ${G.half}, 0), a = ${G.peak} * Math.sin(Math.PI * u);`);
    expect(source).toContain(`g.fillStyle = gr; g.fillRect(-${G.half}, -${G.reach}, ${2 * G.half}, ${2 * G.reach});`);
    const edge = `rgba(${G.edge.join(',')},`;
    const core = `rgba(${G.core.join(',')},`;
    expect(source).toContain(`gr.addColorStop(${G.stops[0]}, '${edge}0)'); gr.addColorStop(${G.stops[1]}, \`${edge}\${(a * ${G.shares[1]}).toFixed(3)})\`); gr.addColorStop(${G.stops[2]}, \`${core}\${a.toFixed(3)})\`); gr.addColorStop(${G.stops[3]}, \`${edge}\${(a * ${G.shares[3]}).toFixed(3)})\`); gr.addColorStop(${G.stops[4]}, '${edge}0)');`);
    expect([G.shares[0], G.shares[2], G.shares[4]]).toEqual([0, 1, 0]);
    // The way the picture eases onto its paper is the draft's cube.
    expect(util).toContain('export const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);');
    for (const tau of [-1, 0, 0.1, 0.225, 0.45, 3]) expect(printAmount(tau)).toBeCloseTo(1 - Math.pow(1 - Math.min(1, Math.max(0, tau / 0.45)), 3), 12);
  });

  it('put the paper, the picture and the ground where the draft draws them, at every time', () => {
    for (const tau of TAUS) {
      const drawn = draftDraws(tau);
      const shape = printShape(tau, ASPECT);
      const k = printAmount(tau);
      // The ground: the whole frame, as strong as the print has formed.
      const ground = drawn[0]!;
      expect(ground.rect).toEqual([0, 0, 960, 540]);
      const colour = rgba(String(ground.style));
      expect(colour.slice(0, 3)).toEqual([...PRINT.ground]);
      expect(colour[3]).toBeCloseTo(shape.amount, 12);
      expect(shape.amount).toBeCloseTo(k, 12);
      const close = (ours: { x: number; y: number }[], theirs: { x: number; y: number }[]): void => {
        ours.forEach((p, i) => { expect(p.x, `tau ${tau}`).toBeCloseTo(theirs[i]!.x, 9); expect(p.y, `tau ${tau}`).toBeCloseTo(theirs[i]!.y, 9); });
      };
      const picture = drawn.find((d) => d.kind === 'image')!;
      close(cornersOf(shape, shape.picture), picture.corners);
      const paper = drawn.find((d) => d.kind === 'fill' && d.style === PRINT.paper);
      // The draft draws no paper before the print is a hundredth formed; from then on ours is its.
      expect(paper !== undefined).toBe(k > 0.01);
      if (paper) close(cornersOf(shape, shape.paper), paper.corners);
    }
    // Settled: 84 percent of the frame, 14 of border, 30 more below, 8 up, the right side higher than the left.
    const s = printShape(2, ASPECT);
    expect([s.amount, s.scale, s.tilt, s.rise]).toEqual([1, 0.84, 0.035, 8]);
    expect(s.paper).toEqual({ left: -494, right: 494, top: -284, bottom: 314 });
    const [tl0, tr0] = cornersOf(s, s.picture);
    expect(tr0!.y).toBeLessThan(tl0!.y);
    // Not yet taken: the picture is the frame.
    const none = printShape(0, ASPECT);
    expect(cornersOf(none, none.picture).map((p) => [p.x, p.y])).toEqual([[0, 0], [960, 0], [960, 540], [0, 540]]);
    expect(none.paper).toEqual(none.picture);
  });

  it('carry a place of the photo to the same place on the print, on a frame of another shape too', () => {
    for (const aspect of [ASPECT, 4 / 3, 2.2]) {
      for (const tau of [0.2, 2]) {
        const shape = printShape(tau, aspect);
        const width = PRINT.frame.height * aspect;
        for (const [x, y] of [[0, 0], [1, 0], [0.5, 0.5], [0.3, 0.8]]) {
          const want = printToFrame(shape, aspect, (x! - 0.5) * width, (y! - 0.5) * PRINT.frame.height);
          const got = printPlace(tau, aspect, x!, y!);
          expect(got.x * width).toBeCloseTo(want.x, 9);
          expect(got.y * PRINT.frame.height).toBeCloseTo(want.y, 9);
        }
        // The middle of the photo is the middle of the frame, raised.
        expect(printPlace(tau, aspect, 0.5, 0.5)).toEqual({ x: 0.5, y: (PRINT.frame.height / 2 - shape.rise) / PRINT.frame.height });
        expect(shape.picture.right - shape.picture.left).toBeCloseTo(width, 9);
      }
    }
  });
});

/** The light a point of the frame gets from pieces of the gloss: found in the triangles each piece is drawn as. */
function lightAt(pieces: GlossCorner[][], shape: ReturnType<typeof printShape>, x: number, y: number): [number, number, number] {
  for (const piece of pieces) {
    const p = piece.map((c) => ({ ...printToFrame(shape, ASPECT, c.x, c.y), light: c.light }));
    for (let j = 1; j + 1 < p.length; j += 1) {
      const [a, b, c] = [p[0]!, p[j]!, p[j + 1]!];
      const den = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
      if (Math.abs(den) < 1e-9) continue;
      const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / den;
      const v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / den;
      const w = 1 - u - v;
      if (u >= -1e-9 && v >= -1e-9 && w >= -1e-9) return [0, 1, 2].map((i) => u * a.light[i]! + v * b.light[i]! + w * c.light[i]!) as [number, number, number];
    }
  }
  return [0, 0, 0];
}

describe('the gloss on the print', () => {
  it('starts half a second after the photo, crosses in 1.1 seconds, and is brightest half way', () => {
    expect(printGloss(0.5)).toBeNull();
    expect(printGloss(0.49)).toBeNull();
    expect(printGloss(1.6)).toBeNull();
    expect(printGloss(2)).toBeNull();
    // Half way is 0.5 + 1.1 / 2 = 1.05 seconds: the half wave is at its top, 0.2.
    const top = printGloss(1.05)!;
    expect(top.across).toBeCloseTo(0.5, 12);
    expect(top.strength).toBeCloseTo(0.2, 12);
    for (const tau of [0.6, 0.8, 1.3, 1.5]) {
      const g = printGloss(tau)!;
      expect(g.across).toBeCloseTo((tau - 0.5) / 1.1, 12);
      expect(g.strength).toBeCloseTo(0.2 * Math.sin((Math.PI * (tau - 0.5)) / 1.1), 9);
      expect(g.strength).toBeLessThan(0.2);
    }
    for (const tau of [0, 0.5, 1.6, 2]) expect(printGlossPieces(tau, ASPECT)).toEqual([]);
  });

  it('adds the light the draft adds, where the draft adds it: its leaning band, cut to the paper', () => {
    let lit = 0;
    for (const tau of TAUS) {
      const drawn = draftDraws(tau);
      const shape = printShape(tau, ASPECT);
      const pieces = printGlossPieces(tau, ASPECT);
      const band = drawn.find((d) => d.kind === 'fill' && d.composite === 'lighter');
      expect(band !== undefined, `tau ${tau}`).toBe(printGloss(tau) !== null);
      expect(pieces.length > 0, `tau ${tau}`).toBe(band !== undefined);
      if (!band) continue;
      const clip = drawn.find((d) => d.kind === 'clip')!;
      // The draft cuts the gloss to the paper: its clip is our paper.
      cornersOf(shape, shape.paper).forEach((p, i) => { expect(p.x).toBeCloseTo(clip.corners[i]!.x, 9); expect(p.y).toBeCloseTo(clip.corners[i]!.y, 9); });
      const gr = band.style as Gradient;
      const stops = gr.stops.map((s) => ({ at: s.at, c: rgba(s.colour) }));
      /** The light the draft adds at a point of the frame: colour times strength, the gradient read across its band. */
      const draftLight = (x: number, y: number): [number, number, number] => {
        const inv = (m: Matrix): { x: number; y: number } => { const det = m[0] * m[3] - m[1] * m[2]; const dx = x - m[4], dy = y - m[5]; return { x: (m[3] * dx - m[2] * dy) / det, y: (-m[1] * dx + m[0] * dy) / det }; };
        const inBand = inv(band.matrix);
        const inPaper = inv(clip.matrix);
        const [bx, by, bw, bh] = band.rect;
        const [cx, cy, cw, ch] = clip.rect;
        if (inBand.x < bx || inBand.x > bx + bw || inBand.y < by || inBand.y > by + bh) return [0, 0, 0];
        if (inPaper.x < cx || inPaper.x > cx + cw || inPaper.y < cy || inPaper.y > cy + ch) return [0, 0, 0];
        const t = (inBand.x - gr.from[0]) / (gr.to[0] - gr.from[0]);
        let i = 0;
        while (i + 2 < stops.length && t > stops[i + 1]!.at) i += 1;
        const [a, b] = [stops[i]!, stops[i + 1]!];
        const f = (t - a.at) / (b.at - a.at);
        return [0, 1, 2].map((n) => a.c[n]! * a.c[3] + (b.c[n]! * b.c[3] - a.c[n]! * a.c[3]) * f) as [number, number, number];
      };
      // Every corner of ours lies on the paper, and none adds more than the gloss's strength in full white.
      const strength = printGloss(tau)!.strength;
      for (const piece of pieces) {
        for (const c of piece) {
          expect(c.x).toBeGreaterThanOrEqual(shape.paper.left - 1e-9);
          expect(c.x).toBeLessThanOrEqual(shape.paper.right + 1e-9);
          expect(c.y).toBeGreaterThanOrEqual(shape.paper.top - 1e-9);
          expect(c.y).toBeLessThanOrEqual(shape.paper.bottom + 1e-9);
          for (const v of c.light) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(255 * strength + 1e-9); }
        }
      }
      // Over the whole frame, every 12 units: the same light as the draft's. The draft writes its strengths to three
      // places (0.0005 at most off, 0.13 of 255), so a quarter of one step of 255 is allowed.
      for (let y = 3; y < 540; y += 12) {
        for (let x = 5; x < 960; x += 12) {
          const want = draftLight(x, y);
          const got = lightAt(pieces, shape, x, y);
          if (want[0] > 0) lit += 1;
          for (let n = 0; n < 3; n += 1) expect(Math.abs(got[n]! - want[n]!), `tau ${tau} at ${x}, ${y}`).toBeLessThan(0.25);
        }
      }
    }
    // The check looked at light, not only at dark.
    expect(lit).toBeGreaterThan(2000);
  });
});

describe('the flash, by the gloss\'s rule', () => {
  /**
   * The picture value a light shows on a black ground, of 255: the screen's own curve (sRGB), 12.92 times the light
   * up to 0.0031308 and 1.055 * light ^ (1 / 2.4) - 0.055 above it.
   */
  const screen = (v: number): number => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  const shown = (light: THREE.Color): number[] => [screen(light.r), screen(light.g), screen(light.b)];
  const snap = marks.photoSnapFrame;
  const s20 = shot('S20');

  it('adds as much light as shows the draft\'s value on a black ground: white for the photo, the draft\'s warm white for a cue', () => {
    // The draft adds its flash to its finished picture ('lighter'), in these two colours, by the share `fl`.
    const line = film.split('\n').find((l) => l.includes('const fl = photo >= 0'))!;
    expect(line).toContain("ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = photo >= 0 ? `rgba(255,255,255,${fl})` : `rgba(255,236,200,${clamp(fl)})`; ctx.fillRect(0, 0, W, H);");
    expect(FLASH_COLOUR.photo).toEqual([255, 255, 255]);
    expect(FLASH_COLOUR.cue).toEqual([255, 236, 200]);
    const light = new THREE.Color();
    for (const share of [0.004, 0.05, 0.165, 0.3, 0.5, 0.9, 1]) {
      for (const photo of [true, false]) {
        const colour = photo ? FLASH_COLOUR.photo : FLASH_COLOUR.cue;
        const got = shown(flashLight(share, photo, light));
        // Kept in 64 bit numbers through one power and back, with the curve's constants written to ten places: a
        // ten thousandth of a step of 255 holds it.
        for (let n = 0; n < 3; n += 1) expect(Math.abs(got[n]! - colour[n]! * share), `share ${share}`).toBeLessThan(1e-4);
      }
    }
    // As light it is far less than the share: 0.165 of white, the photo's flash a fifth of a second on, is 0.165 as a
    // picture value and ((0.165 + 0.055) / 1.055) ^ 2.4 = 0.0232 as light, where the sheet before mixed in 0.165.
    expect(flashLight(0.165, true, light).r).toBeCloseTo(Math.pow((0.165 + 0.055) / 1.055, 2.4), 9);
    expect(flashLight(0.165, true, light).r).toBeLessThan(0.165 / 7);
    // Nothing asked for is nothing added, and more than the whole is the whole.
    expect(flashLight(0, true, light).toArray()).toEqual([0, 0, 0]);
    expect(flashLight(-1, false, light).toArray()).toEqual([0, 0, 0]);
    expect(flashLight(3, true, light).toArray()).toEqual([1, 1, 1]);
  });

  it('is drawn by the scene as light added over the picture, and the dark is still a black sheet laid over it', () => {
    const b = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
    b.film = driver;
    const sheet = (): THREE.Mesh | undefined => b.scene.children.find((o) => o.userData.part === 'dip') as THREE.Mesh | undefined;
    const material = (): THREE.MeshBasicMaterial => sheet()!.material as THREE.MeshBasicMaterial;
    const look = (f: number) => driver(f / fps).look;
    let flashes = 0;
    let darks = 0;
    // The photo and the frames after it, the drop, the flare from the star on the last two frames of its shot and
    // the first of the next, a theme's small flash; the fade
    // in, the beat of black and the fade out; and frames with neither.
    const s = (code: string) => shot(code);
    const frames = [snap - 1, snap, snap + 1, snap + 3, snap + 6, snap + 12, snap + 20, marks.dropFrame, marks.dropFrame + 4, s('S09').endFrame - 2, s('S09').endFrame - 1, s('S10').startFrame, s('S13').cues[1]!.frame, 0, 10, marks.dropFrame - 5, s('S21').endFrame - 3, s('S12').startFrame + 30];
    for (const f of frames) {
      b.setTime(f / fps);
      const l = look(f);
      if (l.dark > 0) {
        darks += 1;
        expect(material().blending, `frame ${f}`).toBe(THREE.NormalBlending);
        expect(material().color.toArray(), `frame ${f}`).toEqual([0, 0, 0]);
        expect(material().opacity, `frame ${f}`).toBe(Math.min(1, l.dark));
      } else if (l.flash > 0) {
        flashes += 1;
        // The photo's flash is the one drawn while the picture is held.
        const photo = f >= snap && f < s20.endFrame;
        expect(l.heldAt !== null, `frame ${f}`).toBe(photo);
        const colour = photo ? FLASH_COLOUR.photo : FLASH_COLOUR.cue;
        // Its light is added to the picture's colour as the library's adding blend adds it (the sheet's colour times
        // its alpha, over the picture's own), and the picture's alpha is left as it is (row 136): nothing of the
        // sheet's alpha is added to it, so a mark kept in the alpha stands through a frame with the flash.
        expect(material().blending, `frame ${f}`).toBe(THREE.CustomBlending);
        expect([material().blendEquation, material().blendSrc, material().blendDst], `frame ${f}`).toEqual([THREE.AddEquation, THREE.SrcAlphaFactor, THREE.OneFactor]);
        expect([material().blendEquationAlpha, material().blendSrcAlpha, material().blendDstAlpha], `frame ${f}`).toEqual([null, THREE.ZeroFactor, THREE.OneFactor]);
        expect(FLASH_BLEND).toEqual({ blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
        expect(material().opacity, `frame ${f}`).toBe(1);
        const got = shown(material().color);
        for (let n = 0; n < 3; n += 1) expect(Math.abs(got[n]! - colour[n]! * Math.min(1, l.flash)), `frame ${f}`).toBeLessThan(1e-4);
        // Over everything, as the dark is.
        expect(sheet()!.renderOrder).toBe(999);
      } else {
        expect(sheet(), `frame ${f}`).toBeUndefined();
      }
    }
    // The list held flashes of both colours and darks: the photo's five and six of the cues (the drop's two, the
    // flare's three, the theme's one), and four darks.
    expect(flashes).toBeGreaterThanOrEqual(11);
    expect(darks).toBeGreaterThanOrEqual(4);
    // With no film the sheet is the app's black dip again.
    b.film = null;
    b.setTime(0);
    expect(sheet()).toBeUndefined();
    b.dispose();
  });
});

/** A camera as the renderer sets it: the scene's camera, with the lens's picture shifted in a frame of this size. */
function framePlace(camera: THREE.PerspectiveCamera, shift: readonly [number, number], point: THREE.Vector3, width = 960, height = 540): { x: number; y: number } {
  const cam = camera.clone();
  cam.aspect = width / height;
  const [ox, oy] = viewOffset(width, height, [0, 0], shift);
  cam.setViewOffset(width, height, ox, oy, width, height);
  cam.updateMatrixWorld(true);
  const p = point.clone().project(cam);
  return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
}

describe('the lens that draws the print', () => {
  it('sees every point of the photo where the print puts it', () => {
    for (const shift of [[0, 0], [0.08, -0.05], [-0.12, 0.2]] as [number, number][]) {
      const taking = new THREE.PerspectiveCamera(37.8, ASPECT, 0.05, 60);
      taking.position.set(-2.1, 2.6, 4.4);
      taking.lookAt(0.2, 1.0, 0);
      taking.updateMatrixWorld(true);
      const points = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.4, 2.1, -0.3), new THREE.Vector3(-1.5, 0.2, 1.1), new THREE.Vector3(1.9, 1.4, -2.5), new THREE.Vector3(0.2, 1.0, 0)];
      for (const tau of [0.1, 0.3, 2]) {
        const lens = printLens(tau, ASPECT, { fov: taking.fov, shift });
        const printing = taking.clone();
        printing.fov = lens.fov;
        printing.rotateZ(lens.roll);
        // Wider by the print's scale: the tangent of half the angle grows as the picture shrinks.
        expect(Math.tan((lens.fov * Math.PI) / 360) * printShape(tau, ASPECT).scale).toBeCloseTo(Math.tan((taking.fov * Math.PI) / 360), 12);
        expect(lens.roll).toBe(-printShape(tau, ASPECT).tilt);
        for (const point of points) {
          const taken = framePlace(taking, shift, point);
          const want = printPlace(tau, ASPECT, taken.x, taken.y);
          const got = framePlace(printing, lens.shift, point);
          expect(got.x, `shift ${shift} tau ${tau}`).toBeCloseTo(want.x, 9);
          expect(got.y, `shift ${shift} tau ${tau}`).toBeCloseTo(want.y, 9);
        }
      }
      // No time gone: the taking lens itself.
      const same = printLens(0, ASPECT, { fov: taking.fov, shift });
      expect(same.fov).toBeCloseTo(taking.fov, 12);
      expect(same.roll).toBe(-0);
      expect(same.shift[0]).toBeCloseTo(shift[0], 12);
      expect(same.shift[1]).toBeCloseTo(shift[1], 12);
    }
  });

  it('sees the paper and its window where the draft draws the paper and the picture', () => {
    const print = buildPhotoPrint();
    const shift: [number, number] = [0.06, -0.09];
    let withGloss = 0;
    for (const tau of [0.15, 0.8, 2]) {
      const taking = new THREE.PerspectiveCamera(37.8, ASPECT, 0.05, 60);
      taking.position.set(1.4, 2.2, 5.1);
      taking.lookAt(-0.1, 1.1, 0);
      const ahead = 3.7;
      const lens = print.place(taking, ASPECT, ahead, shift, tau);
      print.group.updateMatrixWorld(true);
      const shape = printShape(tau, ASPECT);
      const [ground, paper, gloss] = print.group.children as THREE.Mesh[];
      const cornersIn = (mesh: THREE.Mesh, count: number): THREE.Vector3[] => {
        const at = mesh.geometry.getAttribute('position');
        return Array.from({ length: count }, (_, i) => new THREE.Vector3().fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld));
      };
      // The sheets stand in the plane `ahead` metres before the taking lens.
      const forward = taking.getWorldDirection(new THREE.Vector3());
      for (const p of [...cornersIn(paper!, 24), ...cornersIn(ground!, 24)]) expect(p.clone().sub(taking.position).dot(forward)).toBeCloseTo(ahead, 6);
      // Through the taking lens the paper's window is the frame itself, corner for corner, and the paper lies round it.
      const seen = cornersIn(paper!, 24).map((p) => framePlace(taking, shift, p));
      const xs = seen.map((p) => p.x * 960);
      const ys = seen.map((p) => p.y * 540);
      expect(Math.min(...xs)).toBeCloseTo(shape.paper.left + 480, 4);
      expect(Math.max(...xs)).toBeCloseTo(shape.paper.right + 480, 4);
      expect(Math.min(...ys)).toBeCloseTo(shape.paper.top + 270, 4);
      expect(Math.max(...ys)).toBeCloseTo(shape.paper.bottom + 270, 4);
      for (const p of seen) {
        // No corner of the paper stands inside the picture.
        const inside = p.x * 960 > 1e-4 && p.x * 960 < 960 - 1e-4 && p.y * 540 > 1e-4 && p.y * 540 < 540 - 1e-4;
        expect(inside).toBe(false);
      }
      // Through the lens that draws the print, the paper's outer corners are the draft's.
      const printing = taking.clone();
      printing.fov = lens.fov;
      printing.rotateZ(lens.roll);
      const drawnPaper = draftDraws(tau).find((d) => d.kind === 'fill' && d.style === PRINT.paper)!;
      const outer = cornersIn(paper!, 24).map((p) => framePlace(printing, lens.shift, p));
      for (const want of drawnPaper.corners) {
        const nearest = Math.min(...outer.map((p) => Math.hypot(p.x * 960 - want.x, p.y * 540 - want.y)));
        expect(nearest, `tau ${tau}`).toBeLessThan(1e-3);
      }
      // The ground covers the frame to its corners and beyond, all but the picture.
      const far = cornersIn(ground!, 24).map((p) => framePlace(printing, lens.shift, p));
      expect(Math.min(...far.map((p) => p.x))).toBeLessThan(-1);
      expect(Math.max(...far.map((p) => p.x))).toBeGreaterThan(2);
      expect(Math.min(...far.map((p) => p.y))).toBeLessThan(-1);
      expect(Math.max(...far.map((p) => p.y))).toBeGreaterThan(2);
      // The ground's colour is the draft's, as strong as the print has formed.
      const colour = (ground!.material as THREE.MeshBasicMaterial).color.clone().convertLinearToSRGB();
      // Kept as light and read back, so to a hundredth of a step of 255.
      [colour.r, colour.g, colour.b].forEach((v, i) => expect(v * 255).toBeCloseTo(PRINT.ground[i]! * shape.amount, 2));
      expect((paper!.material as THREE.MeshBasicMaterial).color.getHexString().toUpperCase()).toBe(PRINT.paper.slice(1));
      // The gloss is drawn only while it crosses, added to the picture, and its corners are on the paper.
      expect(gloss!.visible).toBe(printGloss(tau) !== null);
      if (gloss!.visible) {
        withGloss += 1;
        // Its light is added to the picture's colour as the library's adding blend adds it (the sheet's colour times
        // its alpha, over the picture's own), and the picture's alpha is left as it is: nothing of the sheet's alpha
        // is added to it, so a mark kept in the alpha stands under the band. The flash's five factors (row 136).
        const m = gloss!.material as THREE.MeshBasicMaterial;
        expect(m.blending).toBe(THREE.CustomBlending);
        expect([m.blendEquation, m.blendSrc, m.blendDst]).toEqual([THREE.AddEquation, THREE.SrcAlphaFactor, THREE.OneFactor]);
        expect([m.blendEquationAlpha, m.blendSrcAlpha, m.blendDstAlpha]).toEqual([null, THREE.ZeroFactor, THREE.OneFactor]);
        expect(GLOSS_BLEND).toEqual(FLASH_BLEND);
        expect(m.opacity).toBe(1);
        const n = gloss!.geometry.drawRange.count;
        // Each corner's light is the draft's value there, kept as light: read back as a picture value it is at most
        // the gloss's strength in full white, and at the band's middle line it is that strength in the core's colour.
        const lights = gloss!.geometry.getAttribute('color');
        let most = 0;
        for (let i = 0; i < n; i += 1) {
          const c = new THREE.Color().fromBufferAttribute(lights, i).convertLinearToSRGB();
          most = Math.max(most, c.r);
          // Kept in 32 bit numbers, so read back to a ten thousandth.
          expect(c.r).toBeLessThanOrEqual(printGloss(tau)!.strength + 1e-4);
          expect(c.g).toBeLessThanOrEqual(c.r + 1e-4);
          expect(c.b).toBeLessThanOrEqual(c.g + 1e-4);
        }
        // Red of the core is 255 of 255: the brightest corner shows the whole strength.
        expect(PRINT.gloss.core[0]).toBe(255);
        expect(most).toBeCloseTo(printGloss(tau)!.strength, 3);
        expect(n).toBeGreaterThan(0);
        expect(n % 3).toBe(0);
        for (const p of cornersIn(gloss!, n).map((q) => framePlace(taking, shift, q))) {
          expect(p.x * 960).toBeGreaterThanOrEqual(shape.paper.left + 480 - 1e-3);
          expect(p.x * 960).toBeLessThanOrEqual(shape.paper.right + 480 + 1e-3);
          expect(p.y * 540).toBeGreaterThanOrEqual(shape.paper.top + 270 - 1e-3);
          expect(p.y * 540).toBeLessThanOrEqual(shape.paper.bottom + 270 + 1e-3);
        }
      }
    }
    // The gloss was seen in one of the three, 0.8 seconds after the photo.
    expect(withGloss).toBe(1);
    // Drawn over the scene, the ground first, and under the end card (998) and the dip and the flash (999).
    expect(print.group.children.map((c) => c.renderOrder)).toEqual([990, 991, 992]);
    for (const c of print.group.children as THREE.Mesh[]) {
      const m = c.material as THREE.MeshBasicMaterial;
      expect([m.depthTest, m.depthWrite, m.transparent]).toEqual([false, false, true]);
    }
    print.dispose();
  });
});

describe('the print in the film', () => {
  const s20 = shot('S20');
  const s21 = shot('S21');
  const snap = marks.photoSnapFrame;
  const lookAt = (f: number) => driver(f / fps).look;

  it('starts on the photo, three seconds into its shot as in the draft, under a flash that dies at the draft\'s rate', () => {
    expect(film).toContain('const S20 = byCode.S20, SNAP = S20.t0 + 3.0;');
    expect((snap - s20.startFrame) / fps).toBe(3);
    expect(film).toContain("if (s.code === 'S20' && t >= SNAP) { tg = SNAP; photo = t - SNAP; }");
    expect(film).toContain(`const fl = photo >= 0 ? Math.exp(-photo * ${PHOTO_FLASH_RATE}) : st.flash;`);
    expect(lookAt(snap - 1).print).toBeNull();
    expect(lookAt(snap - 1).flash).toBe(0);
    // On the photo's own frame the picture is whole and the flash is full white.
    expect(lookAt(snap).print).toBeNull();
    expect(lookAt(snap).flash).toBe(1);
    for (let f = snap + 1; f < s20.endFrame; f += 1) {
      const l = lookAt(f);
      expect(l.print, `frame ${f}`).toBeCloseTo((f - snap) / fps, 12);
      expect(l.heldAt).toBe(snap / fps);
      const flash = Math.exp((-(f - snap) / fps) * 9);
      // Below one step of an 8 bit picture the flash is not drawn.
      expect(l.flash, `frame ${f}`).toBeCloseTo(flash < 1 / 255 ? 0 : flash, 12);
    }
  });

  it('has settled 0.45 seconds after the photo, and the gloss is on it from 0.5 seconds to the end of the shot', () => {
    // 0.45 s at 30 frames a second is 13.5 frames: the 13th frame after the photo still moves, the 14th has settled.
    expect(fps).toBe(30);
    expect(printAmount(lookAt(snap + 13).print!)).toBeLessThan(1);
    expect(printAmount(lookAt(snap + 14).print!)).toBe(1);
    // 0.5 s is 15 frames: the gloss is first drawn on the 16th frame after the photo.
    expect(printGloss(lookAt(snap + 15).print!)).toBeNull();
    expect(printGloss(lookAt(snap + 16).print!)).not.toBeNull();
    // The shot ends one second after the photo, as the draft's does: its last frame is 29 frames after, the gloss
    // (29 / 30 - 0.5) / 1.1 = 0.424 of its way across. It does not finish its crossing inside S20.
    expect(s20.endFrame - snap).toBe(fps);
    const last = printGloss(lookAt(s20.endFrame - 1).print!)!;
    expect(last.across).toBeCloseTo((29 / 30 - 0.5) / 1.1, 12);
    expect(last.across).toBeLessThan(0.5);
  });

  it('stays under the end card while the card lands, its own time running on, and is gone from the frame the card is whole', () => {
    // The card lands over 1.5 beats of half a second: 22.5 frames, so it is whole on the 23rd frame of its shot.
    expect(CARD_LANDS_BEATS * (60 / tl.grid.bpm) * fps).toBe(22.5);
    const whole = s21.startFrame + 23;
    expect(lookAt(whole - 1).card).toBeLessThan(1);
    expect(lookAt(whole).card).toBe(1);
    for (let f = s21.startFrame; f < whole; f += 1) {
      const l = lookAt(f);
      // No break at the cut: the print's time is the time since the photo, as in S20.
      expect(l.print, `frame ${f}`).toBeCloseTo((f - snap) / fps, 12);
      expect(l.heldAt, `frame ${f}`).toBe(snap / fps);
      expect(l.flash, `frame ${f}`).toBe(0);
      // The camera is the photo's, whole, so the print's lens is worked out from the same numbers as in S20.
      expect(driver(f / fps).camera, `frame ${f}`).toEqual(driver(snap / fps).camera);
    }
    for (let f = whole; f < s21.endFrame; f += 1) expect(lookAt(f).print, `frame ${f}`).toBeNull();
    // The gloss ends its crossing under the landing title: 0.5 + 1.1 = 1.6 s after the photo is 48 frames, frame 1938
    // where the photo is frame 1890. It is on the print one frame before that and off it from that frame.
    expect(snap).toBe(1890);
    expect(printGloss((1937 - snap) / fps)).not.toBeNull();
    expect(printGloss((1938 - snap) / fps)).toBeNull();
    expect(1938).toBeLessThan(whole);
    expect(printGloss(lookAt(s21.startFrame).print!)).not.toBeNull();
    // The print has long settled, so under the card it does not move: the same shape on every frame of the landing.
    for (let f = s21.startFrame; f < whole; f += 1) expect(printShape(lookAt(f).print!, ASPECT)).toEqual(printShape(lookAt(s20.endFrame - 1).print!, ASPECT));
    // No other shot draws a print.
    for (const s of tl.shots) if (s.code !== 'S20' && s.code !== 'S21') expect(lookAt(s.startFrame + Math.floor(s.frames / 2)).print, s.code).toBeNull();
  });

  it('is drawn by the scene: the sheets stand before the taking lens and the camera becomes the print\'s', () => {
    expect(BLOCKOUT_STANDINS).toContain('print');
    const b = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
    b.film = driver;
    const sheet = (part: string) => b.scene.children.find((o) => o.userData.part === part);
    b.setTime((snap - 1) / fps);
    expect(sheet('print')).toBeUndefined();
    b.setTime(snap / fps);
    expect(sheet('print')).toBeUndefined();
    const taken = driver(snap / fps).camera;
    expect(b.camera.fov).toBe(taken.fov);
    const upright = b.camera.quaternion.clone();
    for (const f of [snap + 1, snap + 8, snap + 20, s20.endFrame - 1]) {
      b.setTime(f / fps);
      const cam = driver(f / fps).camera;
      // The camera of the film is the taking camera, still where the photo stopped it.
      expect(cam).toEqual(taken);
      const tau = (f - snap) / fps;
      const lens = printLens(tau, ASPECT, { fov: cam.fov, shift: cam.shift });
      expect(sheet('print'), `frame ${f}`).toBeDefined();
      expect(sheet('print')!.userData).toMatchObject({ standIn: true, part: 'print' });
      expect(b.camera.position.toArray()).toEqual(taken.position);
      expect(b.camera.fov).toBeCloseTo(lens.fov, 12);
      expect(b.camera.fov).toBeGreaterThan(taken.fov);
      expect(b.lens().shift![0]).toBeCloseTo(lens.shift[0], 12);
      expect(b.lens().shift![1]).toBeCloseTo(lens.shift[1], 12);
      expect(b.lens().focus).toBe(cam.focus);
      // Rolled about the way it looks by the print's tilt, and by nothing else.
      const rolled = upright.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), lens.roll));
      // An angle between two turns is read through a square root: 64 bit numbers tell it to about 3e-8, no finer.
      expect(b.camera.quaternion.angleTo(rolled)).toBeLessThan(1e-6);
      // The sheets stand in the plane of focus, upright as the taking camera was.
      const group = sheet('print')!;
      expect(group.quaternion.angleTo(upright)).toBeLessThan(1e-6);
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(upright);
      expect(group.position.clone().sub(b.camera.position).dot(forward)).toBeCloseTo(cam.focus, 9);
    }
    // While the end card lands the print is still drawn under it, through the print's own lens as it is by then.
    for (const f of [s21.startFrame, s21.startFrame + 3, s21.startFrame + 22]) {
      b.setTime(f / fps);
      const lens = printLens((f - snap) / fps, ASPECT, { fov: taken.fov, shift: taken.shift });
      expect(sheet('print'), `frame ${f}`).toBeDefined();
      // The card is over it from its second frame: on its first it has not begun to land (0 of it is shown).
      expect(sheet('title') !== undefined, `frame ${f}`).toBe(f > s21.startFrame);
      expect(b.camera.position.toArray()).toEqual(taken.position);
      expect(b.camera.fov, `frame ${f}`).toBeCloseTo(lens.fov, 12);
      expect(b.lens().shift![0], `frame ${f}`).toBeCloseTo(lens.shift[0], 12);
      expect(b.lens().shift![1], `frame ${f}`).toBeCloseTo(lens.shift[1], 12);
      expect(b.lens().focus, `frame ${f}`).toBe(taken.focus);
      const rolled = upright.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), lens.roll));
      expect(b.camera.quaternion.angleTo(rolled), `frame ${f}`).toBeLessThan(1e-6);
      // The gloss is drawn while it still crosses: on the first frames of the landing, gone by its last.
      expect((sheet('print')!.children[2] as THREE.Mesh).visible, `frame ${f}`).toBe(printGloss((f - snap) / fps) !== null);
      // In the film's own frames with the gloss on the print its sheet is drawn by the flash's five factors: the
      // picture's alpha is left as it is under the band.
      if (printGloss((f - snap) / fps) !== null) {
        const m = (sheet('print')!.children[2] as THREE.Mesh).material as THREE.MeshBasicMaterial;
        expect([m.blending, m.blendEquation, m.blendSrc, m.blendDst, m.blendEquationAlpha, m.blendSrcAlpha, m.blendDstAlpha], `frame ${f}`).toEqual([THREE.CustomBlending, THREE.AddEquation, THREE.SrcAlphaFactor, THREE.OneFactor, null, THREE.ZeroFactor, THREE.OneFactor]);
      }
    }
    expect(printGloss((s21.startFrame + 3 - snap) / fps)).not.toBeNull();
    expect(printGloss((s21.startFrame + 22 - snap) / fps)).toBeNull();
    // From the frame the card is whole the shot draws no print, and its camera is its own as it was.
    b.setTime((s21.startFrame + 23) / fps);
    expect(sheet('print')).toBeUndefined();
    expect(sheet('title')).toBeDefined();
    expect(b.camera.fov).toBe(driver((s21.startFrame + 23) / fps).camera.fov);
    expect(b.camera.fov).toBeLessThan(taken.fov);
    expect(b.lens().shift).toEqual([0, 0]);
    // Out of the film the print is gone and the camera is the app's own.
    b.setTime((snap + 20) / fps);
    expect(sheet('print')).toBeDefined();
    b.film = null;
    b.setTime(0);
    expect(sheet('print')).toBeUndefined();
    b.dispose();
  });
});
