// The end card (src/scenes/endCard.ts) is the approved Film Draft 02's card: its words come from the config and the
// cut, and its measures and colours are the draft's own. Both are read here against the draft's source, so nothing
// on the card is made up and nothing drifts from the approved picture unseen.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import raw from '../config/showcase.json';
import shots from '../cut/shots.json';
import type { Config } from '../src/core/config';
import { LANDMARK_SHOTS, endCardWords, type ShotsFile } from '../src/film/cut';
import { buildTimeline } from '../src/film/timeline';
import { createBlockout } from '../src/scenes/blockout';
import { CARD, CARD_POINTS, buildEndCard, cardLayout, cardSize } from '../src/scenes/endCard';
import { createFilmDriver } from '../src/scenes/filmDriver';
import { firstView } from '../src/scenes/themes';
import { DISPLAY_FAMILY, FACES, UI_FAMILY } from '../src/ui/fonts';

const config = raw as unknown as Config;
const cut = shots as unknown as ShotsFile;
const words = endCardWords(config.name, config.film, cut);
/** The approved draft's own drawing of the card. */
const draft = readFileSync(new URL('../references/drafts/film-draft-02/src/ui.js', import.meta.url), 'utf8');
const card = draft.slice(draft.indexOf('export function drawCard'), draft.indexOf('// Review-only labels'));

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
    // The glow: where it lies, and its strength at the middle of the draft's swell (0.85 + 0.15 sin: from 0.70 to 1.00).
    const g = CARD.glow;
    expect(card).toContain(`g.createRadialGradient(${g.at.x}, ${g.at.y}, ${g.from}, ${g.at.x}, ${g.at.y}, ${g.to})`);
    expect(card).toContain('const swell = 0.85 + 0.15 * Math.sin(lt * 1.6);');
    expect(card).toContain('rgba(217,174,106,${(0.2 * swell).toFixed(3)})');
    expect(g.strength).toBeCloseTo(0.2 * 0.85, 12);
    expect([0xd9, 0xae, 0x6a]).toEqual([217, 174, 106]);
    expect(CARD.gold.toLowerCase()).toBe('#d9ae6a');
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
      expect(mesh.position.distanceTo(camera.position), String(after)).toBeCloseTo(ahead, 9);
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
