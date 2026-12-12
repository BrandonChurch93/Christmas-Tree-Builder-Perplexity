// The end card (src/scenes/endCard.ts) is the approved Film Draft 02's card: its words come from the config and the
// cut, and its measures, colours and times are the draft's own. All are read here against the draft's source, so
// nothing on the card is made up and nothing drifts from the approved picture unseen.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { LANDMARK_SHOTS, endCardWords, type ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { CARD, CARD_GLINT, CARD_LIGHTS, CARD_POINTS, CARD_RULE_SPARK, CARD_TIMES, buildEndCard, cardGlint, cardLightAt, cardLights, cardLayout, cardRule, cardSize, cardSwell } from '../src/scenes/endCard';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { firstView } from '../src/scenes/themes';
import { DISPLAY_FAMILY, FACES, UI_FAMILY } from '../src/ui/fonts';

const config = raw as unknown as Config;
const cut = shots as unknown as ShotsFile;
const words = endCardWords(config.name, config.film, cut);
/** The approved draft's own drawing of the card. */
const draft = readFileSync(new URL('../references/drafts/film-draft-02/src/ui.js', import.meta.url), 'utf8');
const card = draft.slice(draft.indexOf('export function drawCard'), draft.indexOf('// Review-only labels'));
/** The draft's own generator of numbers, run from its source, so the lights are checked against the draft and not against a copy. */
const util = readFileSync(new URL('../references/drafts/film-draft-02/src/util.js', import.meta.url), 'utf8');
const rngSource = util.slice(util.indexOf('export function rng(seed)'), util.indexOf('export const hash'));
const draftRng = new Function(`${rngSource.replace('export function rng', 'function rng')}; return rng;`)() as (seed: number) => () => number;

describe('the words of the end card', () => {
  it('come from the config and the cut: the project name, the end title, and the line of the shot the card starts on', () => {
    const shot = cut.shots.find((s) => s.code === LANDMARK_SHOTS.endCardFrame!.shot)!;
    expect(words).toEqual({ kicker: config.name, title: config.film.endTitle, subLine: shot.card!.subLine });
    expect(words.subLine.length).toBeGreaterThan(0);
    // No other shot carries a card line.
    expect(cut.shots.filter((s) => s.card !== undefined).map((s) => s.code)).toEqual([shot.code]);
    // A cut with no line gives none, and no shot gives none.
    expect(endCardWords('A', { endTitle: 'B' }, { shots: cut.shots.map((s) => ({ ...s, card: undefined })) }).subLine).toBe('');
    expect(endCardWords('A', { endTitle: 'B' }, { shots: [] })).toEqual({ kicker: 'A', title: 'B', subLine: '' });
  });

  it('are the approved draft card words, letter for letter', () => {
    expect(card.length).toBeGreaterThan(500);
    expect(card).toContain(`'${words.kicker.toUpperCase()}'`);
    expect(card).toContain(`'${words.title}'`);
    expect(card).toContain(`'${words.subLine}'`);
  });
});

describe('the measures of the end card', () => {
  it('are the approved draft own numbers and colours', () => {
    const middle = CARD.frame.width / 2;
    // The frame and the three colours.
    expect(draft).toContain(`const INK = '${CARD.ink}', GOLD = '${CARD.gold}', BG = '${CARD.ground}', W = ${CARD.frame.width}, H = ${CARD.frame.height};`);
    // The draft letters a line in the interface face at weight 500 unless it says otherwise.
    expect(draft).toContain("g.font = `${o.w || 500} ${o.size || 10}px ${o.font || 'Satoshi'}`");
    expect(UI_FAMILY).toBe('Satoshi');
    expect(CARD.kicker.weight).toBe(500);
    // The four things on the card, each as the draft draws it.
    expect(card).toContain(`txt(g, '${words.kicker.toUpperCase()}', ${middle}, ${CARD.kicker.y}, { size: ${CARD.kicker.size}, ls: ${CARD.kicker.spacing}, align: 'center', col: GOLD });`);
    expect(card).toContain(`txt(g, '${words.title}', ${middle}, ${CARD.title.y}, { size: ${CARD.title.size}, align: 'center', font: '${DISPLAY_FAMILY}', w: ${CARD.title.weight} });`);
    expect(card).toContain(`g.fillStyle = GOLD; g.fillRect(${middle} - ${CARD.rule.width / 2} * rule, ${CARD.rule.y}, ${CARD.rule.width} * rule, ${CARD.rule.thick});`);
    expect(card).toContain(`txt(g, '${words.subLine}', ${middle}, ${CARD.subLine.y}, { size: ${CARD.subLine.size}, align: 'center', col: ink(${CARD.subLine.ink}), w: ${CARD.subLine.weight} });`);
    // The glow: where it lies, its full strength, and the draft's swell (0.85 + 0.15 sin: from 0.70 to 1.00).
    const g = CARD.glow;
    const w = CARD_TIMES.swell;
    expect(card).toContain(`g.createRadialGradient(${g.at.x}, ${g.at.y}, ${g.from}, ${g.at.x}, ${g.at.y}, ${g.to})`);
    expect(card).toContain(`const swell = ${w.mid} + ${w.span} * Math.sin(lt * ${w.rate});`);
    expect(card).toContain(`rgba(217,174,106,\${(${g.strength} * swell).toFixed(3)})`);
    for (const lt of [0, 0.4, 1, 2, 3.97]) expect(cardSwell(lt), String(lt)).toBeCloseTo(0.85 + 0.15 * Math.sin(lt * 1.6), 12);
    expect([0xd9, 0xae, 0x6a]).toEqual([217, 174, 106]);
    expect(CARD.gold.toLowerCase()).toBe('#d9ae6a');
  });

  it('has the soft lights of the draft: each where the draft puts it, as strong, drifting and twinkling as the draft has it', () => {
    const L = CARD_LIGHTS;
    const list = (c: readonly number[]): string => `[${c.join(', ')}]`;
    // The draft's lines, with our numbers written into them.
    expect(card).toContain(`const r = rng(${L.seed}), COL = [${L.colours.map(list).join(', ')}];`);
    expect(card).toContain(`for (let i = 0; i < ${L.count}; i++) { const x0 = r() * W, y0 = r() * H, s = ${L.size.least} + r() * ${L.size.span}, ph = r() * ${L.phaseSpan}, sp = ${L.speed.least} + r() * ${L.speed.span}, c = COL[i % ${L.colours.length}], near = Math.abs(y0 - ${L.quiet.at.y}) < ${L.quiet.halfHeight} && Math.abs(x0 - ${L.quiet.at.x}) < ${L.quiet.halfWidth} ? ${L.quiet.share} : 1;`);
    expect(card).toContain(`const al = (${L.strength.least} + r() * ${L.strength.span}) * near * (${L.twinkle.floor} + ${L.twinkle.span} * Math.pow(0.5 + 0.5 * Math.sin(lt * sp + ph), 2)), x = x0 + ${L.sway.reach} * Math.sin(lt * ${L.sway.rate} + i), y = y0 - lt * (${L.rise.least} + ${L.rise.span} * r());`);
    expect(card).toContain(`\${(al * ${L.ring}).toFixed(3)})\`; g.lineWidth = 1; g.stroke();`);
    expect(card).toContain(`if (i % ${L.flare.every} === ${L.flare.at}) glint(g, x, y, ${L.flare.reach} + ${L.flare.swing} * Math.sin(lt * sp + ph), c, al * ${L.flare.gain}, ${L.flare.turn});`);
    // The draft's own sum, run with the draft's own generator, beside ours at five times of the card.
    const lights = cardLights();
    expect(lights.length).toBe(44);
    for (const lt of [0, 0.5, 1.1, 2, 3.9]) {
      const r = draftRng(77);
      for (let i = 0; i < 44; i += 1) {
        const x0 = r() * 960, y0 = r() * 540, size = 9 + r() * 38, ph = r() * 6.28, sp = 0.7 + r() * 1.6;
        const near = Math.abs(y0 - 280) < 105 && Math.abs(x0 - 480) < 330 ? 0.35 : 1;
        const al = (0.05 + r() * 0.1) * near * (0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(lt * sp + ph), 2));
        const x = x0 + 7 * Math.sin(lt * 0.4 + i), y = y0 - lt * (1.5 + 3 * r());
        const ours = cardLightAt(lights[i]!, i, lt);
        const at = `light ${i} at ${lt}`;
        expect(lights[i]!.size, at).toBe(size);
        expect(lights[i]!.colour, at).toEqual([[1, 0.78, 0.47], [1, 0.47, 0.35], [0.78, 0.86, 1], [1, 0.86, 0.6]][i % 4]);
        expect(ours.x, at).toBeCloseTo(x, 9);
        expect(ours.y, at).toBeCloseTo(y, 9);
        expect(ours.strength, at).toBeCloseTo(al, 12);
        expect(ours.flare, at).toBeCloseTo(i % 9 === 4 ? 12 + 10 * Math.sin(lt * sp + ph) : 0, 9);
      }
    }
    // Five of the 44 flare (4, 13, 22, 31, 40), and a light behind the words is quieter than the brightest light can be dim.
    expect(lights.filter((l) => l.flares).length).toBe(5);
    expect(lights.some((l) => Math.abs(l.y - 280) < 105 && Math.abs(l.x - 480) < 330)).toBe(true);
    for (const l of lights) if (Math.abs(l.y - 280) < 105 && Math.abs(l.x - 480) < 330) expect(l.strength).toBeLessThanOrEqual((0.05 + 0.1) * 0.35);
  });

  it('draws the rule out from its middle and runs one glint through the title, at the draft times', () => {
    const middle = CARD.frame.width / 2;
    const T = CARD_TIMES;
    // The rule: eased from 0.35 s over 0.8 s, a spark at each end while it grows.
    expect(card).toContain(`const rule = smooth((lt - ${T.rule.from}) / ${T.rule.over});`);
    const K = CARD_RULE_SPARK;
    const spark = (sign: string): string => `glint(g, ${middle} ${sign} ${CARD.rule.width / 2} * rule, ${K.y}, ${K.reach}, [${K.colour.join(', ')}], ${K.strength}, ${K.turn});`;
    expect(card).toContain(`if (rule > ${K.from} && rule < ${K.to}) { g.globalCompositeOperation = 'lighter'; ${spark('+')} ${spark('-')}`);
    expect(cardRule(0)).toBe(0);
    expect(cardRule(0.35)).toBe(0);
    // Half way through its 0.8 s the eased rule is half drawn: 0.5 * 0.5 * (3 - 2 * 0.5) = 0.5.
    expect(cardRule(0.35 + 0.4)).toBeCloseTo(0.5, 12);
    expect(cardRule(0.35 + 0.8)).toBe(1);
    expect(cardRule(3.9)).toBe(1);
    // The glint: once, at an even pace, from 0.55 s over 1.25 s, so it has left by 1.8 s.
    const G = CARD_GLINT;
    expect(card).toContain(`const u = clamp((lt - ${T.glint.from}) / ${T.glint.over}); if (u > 0 && u < 1)`);
    expect(card).toContain(`tg.translate(lerp(${G.from}, ${G.to}, u), ${G.y}); tg.rotate(${G.lean}); const lg = tg.createLinearGradient(-${G.halfWidth}, 0, ${G.halfWidth}, 0);`);
    expect(card).toContain(`lg.addColorStop(0, 'rgba(${G.edge.join(',')},0)'); lg.addColorStop(0.5, 'rgba(${G.core.join(',')},${G.coreStrength})'); lg.addColorStop(1, 'rgba(${G.edge.join(',')},0)');`);
    expect(card).toContain(`glow(g, lerp(${G.from}, ${G.to}, u), ${G.glow.y}, ${G.glow.reach}, [${G.glow.colour.join(', ')}], ${G.glow.strength} * Math.sin(Math.PI * u));`);
    expect(cardGlint(0)).toBeNull();
    expect(cardGlint(0.55)).toBeNull();
    expect(cardGlint(0.55 + 1.25 / 4)).toBeCloseTo(0.25, 12);
    expect(cardGlint(0.55 + 1.25)).toBeNull();
    expect(cardGlint(3.9)).toBeNull();
  });

  it('is drawn at the seconds since it began to land, and begins on the end card landmark', () => {
    const tl = buildTimeline(cut, config);
    const driver = createFilmDriver(config, tl);
    const fps = config.film.fps;
    const start = config.film.landmarks.endCardFrame;
    expect(driver((start - 1) / fps).look.cardSeconds).toBe(0);
    for (const after of [0, 1, 17, 60, 119]) expect(driver((start + after) / fps).look.cardSeconds, String(after)).toBeCloseTo(after / fps, 9);
    // The glint and the rule are both over before the picture begins to fade: the fade starts on the shot's second cue.
    const fade = tl.shots.find((x) => x.code === LANDMARK_SHOTS.endCardFrame!.shot)!.cues[1]!.frame;
    expect((fade - start) / fps).toBeGreaterThanOrEqual(CARD_TIMES.glint.from + CARD_TIMES.glint.over);
    expect((fade - start) / fps).toBeGreaterThanOrEqual(CARD_TIMES.rule.from + CARD_TIMES.rule.over);
  });

  it('letters only in faces the app serves', () => {
    const served = (family: string, weight: number): boolean => FACES.some((f) => f.family === family && f.weight === weight);
    expect(served(UI_FAMILY, CARD.kicker.weight)).toBe(true);
    expect(served(DISPLAY_FAMILY, CARD.title.weight)).toBe(true);
    expect(served(UI_FAMILY, CARD.subLine.weight)).toBe(true);
    expect(DISPLAY_FAMILY).toBe(config.typefaces.display);
  });

  it('lays the draft card on a picture of any size: its own shape whole, and on another shape the words unbent about the middle', () => {
    // The draft's own frame: every measure where the draft has it.
    const own = cardLayout(960, 540);
    expect([own.scale, own.x(480), own.y(290), own.x(0), own.y(540)]).toEqual([1, 480, 290, 0, 540]);
    // The picture the card is drawn on for a film frame: 2560 by 1440, every measure 2560 / 960 as large.
    const film = cardLayout(CARD_POINTS, (CARD_POINTS * 9) / 16);
    expect(film.scale).toBeCloseTo(2560 / 960, 12);
    expect(film.x(0)).toBeCloseTo(0, 9);
    expect(film.x(960)).toBeCloseTo(2560, 9);
    expect(film.y(0)).toBeCloseTo(0, 9);
    expect(film.y(540)).toBeCloseTo(1440, 9);
    // An upright frame, 1080 by 1920: the width allows 1080 / 960, the height more, so the lesser holds; the card's
    // middle (480, 270) is the picture's middle and its sides are the picture's sides.
    const upright = cardLayout(1080, 1920);
    expect(upright.scale).toBeCloseTo(1080 / 960, 12);
    expect([upright.x(480), upright.y(270)]).toEqual([540, 960]);
    expect(upright.x(0)).toBeCloseTo(0, 9);
    expect(upright.x(960)).toBeCloseTo(1080, 9);
    // A wide frame, 2000 by 540: the height holds, scale 1.
    const wide = cardLayout(2000, 540);
    expect([wide.scale, wide.x(480), wide.y(348)]).toEqual([1, 1000, 348]);
  });
});

describe('the end card on the scene', () => {
  it('fills the frame in the plane of focus, square to the lens, as landed as the film says', () => {
    const tl = buildTimeline(cut, config);
    const driver = createFilmDriver(config, tl);
    const b = createBlockout(config, firstView(config.catalogue, config.defaults, config.seed));
    b.film = driver;
    const fps = config.film.fps;
    const sheet = (): THREE.Mesh | undefined => b.scene.children.find((o) => o.userData.part === 'title') as THREE.Mesh | undefined;
    b.setTime((config.film.landmarks.endCardFrame - 1) / fps);
    expect(sheet()).toBeUndefined();
    for (const after of [10, 40, 100]) {
      const t = (config.film.landmarks.endCardFrame + after) / fps;
      b.setTime(t);
      const mesh = sheet()!;
      const camera = b.camera as THREE.PerspectiveCamera;
      const ahead = b.lens().focus;
      const size = cardSize(camera.fov, camera.aspect, ahead);
      expect([mesh.scale.x, mesh.scale.y], String(after)).toEqual([size.width, size.height]);
      // As tall as the whole field of view at that distance.
      expect(mesh.scale.y, String(after)).toBeCloseTo(2 * ahead * Math.tan((camera.fov * Math.PI) / 360), 9);
      // In the plane of focus: that far before the lens along its line of sight.
      const forward = camera.getWorldDirection(new THREE.Vector3());
      const off = mesh.position.clone().sub(camera.position);
      expect(off.dot(forward), String(after)).toBeCloseTo(ahead, 9);
      // On the middle of the frame. From the frame the card is whole (the 23rd of its shot) the lens is not shifted,
      // so that is the lens's own line of sight, as far from the lens as the plane. While the card lands over the
      // print the lens is the print's, shifted, and the card's middle lies the shift's way off that line: left by the
      // shift across times the frame's width there, up by the shift down times its height.
      const shift = b.lens().shift ?? [0, 0];
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      expect(off.dot(right), String(after)).toBeCloseTo(-shift[0] * size.width, 9);
      expect(off.dot(up), String(after)).toBeCloseTo(shift[1] * size.height, 9);
      if (after >= 23) {
        expect(shift, String(after)).toEqual([0, 0]);
        expect(mesh.position.distanceTo(camera.position), String(after)).toBeCloseTo(ahead, 9);
      } else {
        expect(Math.hypot(shift[0], shift[1]), String(after)).toBeGreaterThan(1e-6);
      }
      // Square to the lens: the camera's own turn, number for number (an angle worked out from the two would carry its own rounding).
      expect(mesh.quaternion.toArray(), String(after)).toEqual(camera.quaternion.toArray());
      expect((mesh.material as THREE.MeshBasicMaterial).opacity, String(after)).toBe(Math.min(1, Math.max(0, driver(t).look.card)));
      expect(mesh.userData, String(after)).toMatchObject({ standIn: true, part: 'title', ...words });
    }
    // Landed whole well before the shot ends, so the card hides the room behind it.
    expect(driver((config.film.landmarks.endCardFrame + 60) / fps).look.card).toBe(1);
    b.dispose();
  });

  it('with no page to letter on is its plain dark ground, and lets go of what it made', () => {
    const made = buildEndCard(words);
    const material = made.mesh.material as THREE.MeshBasicMaterial;
    expect(material.map).toBeNull();
    expect(`#${material.color.getHexString(THREE.SRGBColorSpace)}`).toBe(CARD.ground.toLowerCase());
    made.dispose();
  });
});
